// The pictures inside a PDF, read with Tesseract: a scanned page gives its text, and a picture
// made to be huge, noisy or late costs nothing but itself.

import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Scan, pdf, scanPdf } from "./documents.fixture";
import { resetDocuments } from "./documents";
import { IMAGE_PIXELS, OCR_PIXELS, extract, grey, repeats } from "./extract-worker.mjs";
import { callLocal, saveLocal } from "./local";
import { inPlatform } from "./platform";

const modules = path.join(process.cwd(), "node_modules");
const pdfjs = path.join(modules, "pdfjs-dist");
const files = {
  core: path.join(modules, "tesseract.js-core"),
  data: path.join(modules, "@tesseract.js-data", "eng", "4.0.0_best_int", "eng.traineddata.gz"),
};
const ocr = (ms = 60000) => ({ ...files, until: Date.now() + ms });

// A 900 by 240 grey picture of three typed lines, as a scanner would give.
const W = 900;
const H = 240;
const pixels = gunzipSync(readFileSync(path.join(__dirname, "fixtures", "scan-900x240.gray.gz")));
const memo: Scan = { width: W, height: H, bits: 8, data: pixels };
const SAYS = "Scanned memo 4471";

function oneBit(): Scan {
  const line = (W + 7) >> 3;
  const data = Buffer.alloc(line * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (pixels[y * W + x] >= 128) data[y * line + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  return { width: W, height: H, bits: 1, data };
}

describe("pictures in a PDF: what is read", () => {
  it("reads the text of a scanned page, under the page it is on", async () => {
    const read = await extract("pdf", scanPdf([memo]), pdfjs, ocr());
    expect(read.text).toContain("--- page 1 ---");
    expect(read.text).toContain("[text read from a picture]");
    expect(read.text).toContain(SAYS);
    expect(read.text).toContain("Travel over 500 dollars needs approval");
    expect(read.truncated).toBe(false);
  });

  it("reads a black-and-white scan the right way round", async () => {
    expect((await extract("pdf", scanPdf([oneBit()]), pdfjs, ocr())).text).toContain(SAYS);
  });

  it("keeps a page's own text and adds the picture's after it", async () => {
    const read = await extract(
      "pdf",
      scanPdf([{ ...memo, lines: ["Filed by records"] }]),
      pdfjs,
      ocr(),
    );
    expect(read.text.indexOf("Filed by records")).toBeLessThan(read.text.indexOf(SAYS));
  });

  it("does not say twice what a scan's own text layer already says", async () => {
    const layer = [
      SAYS,
      "Travel over 500 dollars needs approval",
      "from the finance office before booking.",
    ];
    const read = await extract("pdf", scanPdf([{ ...memo, lines: layer }]), pdfjs, ocr());
    expect(read.text).not.toContain("[text read from a picture]");
    expect(read.text.split(SAYS)).toHaveLength(2);
    expect(repeats("totally different words here", layer.join(" "))).toBe(false);
  });

  it("reads no picture when it is not asked to", async () => {
    const read = await extract("pdf", scanPdf([memo]), pdfjs);
    expect(read.text).not.toContain(SAYS);
  });
});

describe("pictures in a PDF: hostile ones", () => {
  it("refuses a picture too small to hold words, too large, or shorter than it claims", () => {
    expect(grey({ width: 20, height: 20, kind: 2, data: new Uint8Array(1200) })).toBeNull();
    expect(grey({ width: 6000, height: 6000, kind: 1, data: new Uint8Array(8) })).toBeNull();
    expect(IMAGE_PIXELS).toBeLessThan(6000 * 6000);
    expect(grey({ width: 900, height: 240, kind: 2, data: new Uint8Array(100) })).toBeNull();
    expect(
      grey({ width: 900, height: 240, kind: 9, data: new Uint8Array(900 * 240 * 4) }),
    ).toBeNull();
    expect(grey(null)).toBeNull();
  });

  it("shrinks a large picture before reading it", () => {
    const small = grey({ width: 4000, height: 3000, kind: 1, data: new Uint8Array(500 * 3000) });
    expect(small).not.toBeNull();
    expect(small!.width * small!.height).toBeLessThanOrEqual(OCR_PIXELS);
    expect(small!.data).toHaveLength(small!.width * small!.height);
  });

  it("does not decode a picture that claims to be enormous, and still answers the page", async () => {
    const huge: Scan = {
      width: 40000,
      height: 40000,
      bits: 1,
      data: Buffer.alloc(64),
      lines: ["Cover sheet"],
    };
    const started = Date.now();
    const read = await extract("pdf", scanPdf([huge, memo]), pdfjs, ocr());
    expect(read.text).toContain("Cover sheet");
    expect(read.text).toContain(SAYS);
    expect(Date.now() - started).toBeLessThan(15000);
  });

  it("reads nothing in noise, and the next picture still reads", async () => {
    const noise = Buffer.alloc(W * H);
    for (let i = 0, seed = 7; i < noise.length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      noise[i] = seed & 0xff;
    }
    const read = await extract("pdf", scanPdf([{ ...memo, data: noise }, memo]), pdfjs, ocr());
    expect(read.text.split("[text read from a picture]")).toHaveLength(2);
    expect(read.text).toContain(SAYS);
  });

  it("starts no picture after its time is up, and says pictures were left unread", async () => {
    const read = await extract(
      "pdf",
      scanPdf([{ ...memo, lines: ["Cover sheet"] }]),
      pdfjs,
      ocr(-1),
    );
    expect(read.text).toContain("Cover sheet");
    expect(read.text).not.toContain(SAYS);
    expect(read.truncated).toBe(true);
  });

  it("reads each picture of a longer scan", async () => {
    const many = Array.from({ length: 3 }, () => memo);
    const read = await extract("pdf", scanPdf(many), pdfjs, ocr());
    expect(read.text.split(SAYS)).toHaveLength(4);
  });
});

describe("pictures in a PDF: through the file tools", () => {
  let root: string;
  const run = <T>(work: () => Promise<T>) => inPlatform("acme", work);
  const parsed = (result: { content: { text: string }[] }) => JSON.parse(result.content[0].text);
  const tool = (verb: string, args: Record<string, unknown>) =>
    run(() => callLocal("docs-files", `docs_${verb}`, args));

  beforeEach(async () => {
    const base = await realpath(await mkdtemp(path.join(tmpdir(), "ontology-ocr-")));
    root = path.join(base, "root");
    await mkdir(path.join(root, "docs"), { recursive: true });
    await writeFile(path.join(root, "docs", "scan.pdf"), scanPdf([memo]));
    await writeFile(path.join(root, "docs", "typed.pdf"), pdf([["Typed memo 4471"]]));
    vi.stubEnv("ONTOLOGY_LOCAL_ROOT", root);
    vi.stubEnv("ONTOLOGY_HOME", path.join(root, "server"));
    vi.stubEnv("ONTOLOGY_PLATFORM", "acme");
    await run(() => saveLocal({ name: "docs", url: `local://${path.join(root, "docs")}` }));
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await resetDocuments();
    await rm(path.dirname(root), { recursive: true, force: true });
  });
  afterAll(resetDocuments);

  it("reads a scanned PDF as text", async () => {
    const read = parsed(await tool("read_file", { path: "scan.pdf" }));
    expect(read.format).toBe("pdf");
    expect(read.text).toContain(SAYS);
  });

  it("searches a scan's pictures once the scan has been read, and its typed text always", async () => {
    const before = parsed(await tool("search_files", { query: "memo 4471" }));
    expect(before.matches.map((m: { path: string }) => m.path)).toEqual(["typed.pdf"]);
    await tool("read_file", { path: "scan.pdf" });
    const after = parsed(await tool("search_files", { query: "memo 4471" }));
    expect(after.matches.map((m: { path: string }) => m.path).sort()).toEqual([
      "scan.pdf",
      "typed.pdf",
    ]);
  });

  it("reads the pictures even when a search saw the file first", async () => {
    await tool("search_files", { query: "anything" });
    expect(parsed(await tool("read_file", { path: "scan.pdf" })).text).toContain(SAYS);
  });

  it("reads no picture with ONTOLOGY_OCR=0", async () => {
    vi.stubEnv("ONTOLOGY_OCR", "0");
    const read = parsed(await tool("read_file", { path: "scan.pdf" }));
    expect(read.text).not.toContain(SAYS);
    expect(read.text).toContain("--- page 1 ---");
  });
});
