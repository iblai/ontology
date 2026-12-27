// Documents read as text: what each kind gives back, and every hostile file refused or cut
// short. The parsing is the worker's (extract-worker.mjs); the tools are local.ts's.

import { mkdir, mkdtemp, realpath, rm, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { deflateRawSync } from "node:zlib";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { docx, odt, pdf, pptx, xlsx, zip } from "./documents.fixture";
import { DOCUMENT_MAX, documentKind, documentText, resetDocuments } from "./documents";
import {
  ENTRY_MAX,
  Out,
  TEXT_MAX,
  attribute,
  extract,
  tokens,
  unescape,
  zipEntries,
  zipText,
} from "./extract-worker.mjs";
import { callLocal, saveLocal } from "./local";
import { inPlatform } from "./platform";

const pdfjs = path.join(process.cwd(), "node_modules", "pdfjs-dist");
const text = async (kind: string, bytes: Buffer) => (await extract(kind, bytes, pdfjs)).text;
const run = <T>(work: () => Promise<T>) => inPlatform("acme", work);
const parsed = (result: { content: { text: string }[] }) => JSON.parse(result.content[0].text);
const tool = (verb: string, args: Record<string, unknown>) =>
  run(() => callLocal("docs-files", `docs_${verb}`, args));

describe("documents: what each kind gives back", () => {
  it("knows a document by its name, whatever the case, and nothing else", () => {
    expect(documentKind("Report.PDF")).toBe("pdf");
    expect(documentKind("a.docx")).toBe("docx");
    expect(documentKind("a.docm")).toBe("docx");
    expect(documentKind("a.xlsm")).toBe("xlsx");
    expect(documentKind("a.pptx")).toBe("pptx");
    expect(documentKind("a.ods")).toBe("odf");
    for (const other of ["a.doc", "a.xls", "a.txt", "a.zip", "pdf", "a.pdf.txt"]) {
      expect(documentKind(other)).toBeNull();
    }
  });

  it("reads a Word document a paragraph a line, entities turned back into characters", async () => {
    expect(await text("docx", docx(["Travel & expenses <2026>", "Approval over $500"]))).toBe(
      "Travel & expenses <2026>\nApproval over $500\n",
    );
  });

  it("leaves out text deleted with tracking on, and keeps tabs and line breaks", async () => {
    const file = zip([
      {
        name: "word/document.xml",
        data: "<w:document><w:body><w:p><w:r><w:t>kept</w:t><w:tab/><w:t>too</w:t><w:br/></w:r><w:del><w:r><w:delText>gone</w:delText></w:r></w:del><w:r><w:instrText>PAGE</w:instrText></w:r></w:p></w:body></w:document>",
      },
    ]);
    expect(await text("docx", file)).toBe("kept\ttoo\n\n");
  });

  it("reads a workbook sheet by sheet, a row a line, empty cells kept as tabs", async () => {
    const file = xlsx([
      {
        name: "Vendors",
        rows: [
          ["Name", "Total"],
          ["Acme", 12.5],
          [null, "gap"],
        ],
      },
      { name: "Notes", rows: [["Reviewed in March"]] },
    ]);
    expect(await text("xlsx", file)).toBe(
      "# Sheet: Vendors\nName\tTotal\nAcme\t12.5\n\tgap\n\n# Sheet: Notes\nReviewed in March\n\n",
    );
  });

  it("gives a formula's last value and never the formula, and reads inline text", async () => {
    const file = zip([
      {
        name: "xl/workbook.xml",
        data: '<workbook><sheets><sheet name="S" r:id="r1"/></sheets></workbook>',
      },
      {
        name: "xl/_rels/workbook.xml.rels",
        data: '<Relationships><Relationship Id="r1" Target="/xl/worksheets/s.xml"/></Relationships>',
      },
      {
        name: "xl/worksheets/s.xml",
        data: '<worksheet><sheetData><row><c r="A1"><f>WEBSERVICE("http://x.example")</f><v>42</v></c><c r="B1" t="inlineStr"><is><t>inline</t></is></c><c r="C1" t="b"><v>1</v></c></row></sheetData></worksheet>',
      },
    ]);
    expect(await text("xlsx", file)).toBe("# Sheet: S\n42\tinline\tTRUE\n\n");
  });

  it("reads a deck slide by slide in number order", async () => {
    const file = pptx([["Quarterly review", "Revenue up"], ["Next steps"]]);
    expect(await text("pptx", file)).toBe(
      "--- slide 1 ---\nQuarterly review\nRevenue up\n\n--- slide 2 ---\nNext steps\n\n",
    );
  });

  it("reads an OpenDocument file's body and none of its styles", async () => {
    expect(await text("odf", odt(["First", "Second"]))).toBe("First\nSecond\n");
  });

  it("reads a PDF page by page", async () => {
    const out = await text("pdf", pdf([["Expense policy", "Approval over $500"], ["Page two"]]));
    expect(out).toContain("--- page 1 ---\nExpense policy\nApproval over $500");
    expect(out).toContain("--- page 2 ---\nPage two");
  });
});

describe("documents: hostile files", () => {
  it("refuses a file whose bytes are not the kind its name says", async () => {
    await expect(text("pdf", Buffer.from("just text"))).rejects.toThrow("is not one");
    await expect(text("docx", Buffer.from("just text, long enough to look at"))).rejects.toThrow(
      "not a document this server can read",
    );
    await expect(text("docx", pdf([["x"]]))).rejects.toThrow("not a document");
    await expect(text("pdf", docx(["x"]))).rejects.toThrow("is not one");
    await expect(text("docx", xlsx([{ name: "S", rows: [["x"]] }]))).rejects.toThrow(
      "not a Word document",
    );
  });

  it("stops a zip bomb at the ceiling, whatever size the archive claims", async () => {
    // 64 MiB of one letter packs to about 64 KiB; the claimed size is rewritten to 10 bytes.
    const bomb = zip([{ name: "word/document.xml", data: Buffer.alloc(ENTRY_MAX * 2, 0x61) }]);
    expect(bomb.length).toBeLessThan(200000);
    bomb.writeUInt32LE(10, 22); // local header: unpacked size
    await expect(text("docx", bomb)).rejects.toThrow("unpacks to more than this server reads");
  });

  it("stops many parts that are each under the ceiling at the total", async () => {
    const big = Buffer.alloc(ENTRY_MAX - 1, 0x20);
    const sheets = [1, 2, 3].map((n) => ({ name: `xl/worksheets/s${n}.xml`, data: big }));
    const file = zip([
      {
        name: "xl/workbook.xml",
        data: `<workbook><sheets>${[1, 2, 3].map((n) => `<sheet name="s${n}" r:id="r${n}"/>`).join("")}</sheets></workbook>`,
      },
      {
        name: "xl/_rels/workbook.xml.rels",
        data: `<Relationships>${[1, 2, 3].map((n) => `<Relationship Id="r${n}" Target="worksheets/s${n}.xml"/>`).join("")}</Relationships>`,
      },
      ...sheets,
    ]);
    await expect(text("xlsx", file)).rejects.toThrow("unpacks to more than this server reads");
  });

  it("expands no entity a file defines: a billion laughs stays a few bytes", async () => {
    const laughs =
      '<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;"><!ENTITY xxe SYSTEM "file:///etc/passwd">]>' +
      "<w:document><w:body><w:p><w:r><w:t>a&lol2;b&xxe;c</w:t></w:r></w:p></w:body></w:document>";
    const out = await text("docx", zip([{ name: "word/document.xml", data: laughs }]));
    expect(out).toBe("a&lol2;b&xxe;c\n");
    expect(out).not.toContain("root:");
  });

  it("refuses a part marked encrypted, a packing it does not know and a damaged archive", async () => {
    const locked = zip([{ name: "word/document.xml", data: "<w:t>x</w:t>", flags: 1 }]);
    await expect(text("docx", locked)).rejects.toThrow("password protected");
    const odd = zip([{ name: "word/document.xml", data: "<w:t>x</w:t>" }]);
    odd.writeUInt16LE(14, odd.length - 22 - 46 - "word/document.xml".length + 10); // LZMA
    await expect(text("docx", odd)).rejects.toThrow("packed in a way not read");
    const cut = docx(["hello"]).subarray(0, 60);
    await expect(text("docx", cut)).rejects.toThrow("not a document this server can read");
    const garbage = zip([{ name: "word/document.xml", data: "x".repeat(500) }]);
    garbage.fill(0xff, 50, 60); // inside the packed bytes
    await expect(text("docx", garbage)).rejects.toThrow("is damaged");
  });

  it("refuses an archive that says it holds more parts than are read", () => {
    const many = zip([{ name: "a", data: "" }]);
    many.writeUInt16LE(0xffff, many.length - 22 + 10);
    expect(() => zipEntries(many)).toThrow("too many parts");
    const lying = zip([{ name: "a", data: "" }]);
    lying.writeUInt16LE(40, lying.length - 22 + 10); // 40 parts in room for one
    expect(() => zipEntries(lying)).toThrow("damaged");
  });

  it("never reads past the archive for a part whose header points outside it", () => {
    const file = zip([{ name: "a", data: "hello", store: true }]);
    const entries = zipEntries(file);
    entries.get("a")!.local = file.length - 4;
    expect(() => zipText(file, entries, "a", { left: 100 })).toThrow("damaged");
    const again = zipEntries(file);
    again.get("a")!.packed = 0x7fffffff;
    expect(() => zipText(file, again, "a", { left: 100 })).toThrow("damaged");
    expect(zipText(file, zipEntries(file), "missing", { left: 100 })).toBeNull();
  });

  it("walks XML in one pass: a megabyte of unclosed tags costs milliseconds", () => {
    const started = Date.now();
    expect([...tokens("<a".repeat(1000000))]).toEqual([]);
    expect([...tokens("<!--".repeat(300000))]).toEqual([]);
    expect([...tokens("<![CDATA[".repeat(200000))]).toEqual([]);
    expect(attribute(" a=".repeat(300000), "b")).toBeNull();
    expect(attribute(' x="1" r="B2" t=\'s\'', "r")).toBe("B2");
    expect(attribute(' xr="no" r = "yes"', "r")).toBe("yes");
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("turns back only the entities XML defines, and no character that is not one", () => {
    expect(unescape("&amp;&lt;&gt;&quot;&apos;&#65;&#x42;")).toBe("&<>\"'AB");
    expect(unescape("&#0;&#xD800;&#x110000;&#99999999;&custom;")).toBe("&#99999999;&custom;");
  });

  it("cuts text off at its ceiling and says so, and drops control characters", async () => {
    const out = new Out();
    out.add("a".repeat(TEXT_MAX - 1));
    out.add("bcd");
    expect(out.truncated).toBe(true);
    expect(out.text().length).toBe(TEXT_MAX);
    const controls = zip([
      { name: "word/document.xml", data: "<w:p><w:t>a&#27;[31mb&#7;c&#9;d</w:t></w:p>" },
    ]);
    expect(await text("docx", controls)).toBe("a[31mbc\td\n");
    const long = zip([
      {
        name: "word/document.xml",
        data: `<w:p><w:t>${"word ".repeat(TEXT_MAX / 4)}</w:t></w:p>`,
      },
    ]);
    const cut = await extract("docx", long, pdfjs);
    expect(cut.truncated).toBe(true);
    expect(cut.text.length).toBe(TEXT_MAX);
  });

  it("does not expand a sheet's far-away cell into a wall of tabs", async () => {
    const file = zip([
      {
        name: "xl/workbook.xml",
        data: '<workbook><sheets><sheet name="S" r:id="r1"/></sheets></workbook>',
      },
      {
        name: "xl/_rels/workbook.xml.rels",
        data: '<Relationships><Relationship Id="r1" Target="worksheets/s.xml"/></Relationships>',
      },
      {
        name: "xl/worksheets/s.xml",
        data: `<worksheet><sheetData>${'<row><c r="XFD1"><v>1</v></c></row>'.repeat(1000)}</sheetData></worksheet>`,
      },
    ]);
    expect((await text("xlsx", file)).length).toBeLessThan(5000);
  });

  it("runs nothing a PDF carries, and refuses a damaged one", async () => {
    // An open action with JavaScript: read for its text only.
    const scripted = pdf(
      [["Quiet page"]],
      "/OpenAction << /S /JavaScript /JS (app.alert\\('ran'\\); this.exportDataObject\\({}\\);) >> ",
    );
    expect(await text("pdf", scripted)).toContain("Quiet page");
    await expect(text("pdf", Buffer.from("%PDF-1.7\nnothing else"))).rejects.toThrow("damaged");
    const torn = pdf([["x"]]).subarray(0, 120);
    await expect(text("pdf", torn)).rejects.toThrow("damaged");
  });
});

describe("documents: through the file tools", () => {
  let root: string;

  beforeEach(async () => {
    const base = await realpath(await mkdtemp(path.join(tmpdir(), "ontology-docs-")));
    root = path.join(base, "root");
    await mkdir(path.join(root, "docs", "policies"), { recursive: true });
    await mkdir(path.join(base, "outside"));
    await writeFile(path.join(base, "outside", "secret.pdf"), pdf([["Outside secret"]]));
    const at = (name: string) => path.join(root, "docs", name);
    await writeFile(at("policies/expense.pdf"), pdf([["Expense policy", "Approval over $500"]]));
    await writeFile(at("handbook.docx"), docx(["Employee handbook", "Approval of leave"]));
    await writeFile(at("vendors.xlsx"), xlsx([{ name: "Vendors", rows: [["Acme", 12.5]] }]));
    await writeFile(at("review.pptx"), pptx([["Quarterly review"]]));
    await writeFile(at("minutes.odt"), odt(["Board minutes", "Approval of budget"]));
    await writeFile(at("notes.txt"), "plain approval note");
    await writeFile(at("fake.pdf"), "approval in a text file named pdf");
    await writeFile(
      at("bomb.docx"),
      zip([{ name: "word/document.xml", data: Buffer.alloc(ENTRY_MAX * 2, 0x61) }]),
    );
    await symlink(path.join(base, "outside", "secret.pdf"), at("link.pdf"));
    await writeFile(at(".hidden.pdf"), pdf([["Hidden approval"]]));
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

  it("reads each kind as text and says its format", async () => {
    const pdfRead = parsed(await tool("read_file", { path: "policies/expense.pdf" }));
    expect(pdfRead.format).toBe("pdf");
    expect(pdfRead.text).toContain("Approval over $500");
    expect(pdfRead.next).toBeNull();
    expect(pdfRead.truncated).toBe(false);
    expect(parsed(await tool("read_file", { path: "handbook.docx" })).text).toBe(
      "Employee handbook\nApproval of leave\n",
    );
    expect(parsed(await tool("read_file", { path: "vendors.xlsx" })).text).toContain("Acme\t12.5");
    expect(parsed(await tool("read_file", { path: "review.pptx" })).text).toContain(
      "Quarterly review",
    );
    expect(parsed(await tool("read_file", { path: "minutes.odt" })).format).toBe("odt");
    expect(parsed(await tool("read_file", { path: "notes.txt" })).format).toBeUndefined();
  });

  it("reads a document's text in pieces, offsets counting bytes of the text", async () => {
    const first = parsed(await tool("read_file", { path: "handbook.docx", limit: 8 }));
    expect(first).toMatchObject({ text: "Employee", next: 8, size: 36 });
    const rest = parsed(await tool("read_file", { path: "handbook.docx", offset: 8 }));
    expect(rest).toMatchObject({ text: " handbook\nApproval of leave\n", next: null });
    const past = parsed(await tool("read_file", { path: "handbook.docx", offset: 9999 }));
    expect(past).toMatchObject({ text: "", next: null });
  });

  it("searches inside documents, and never through a link, a dot name or a bad file", async () => {
    const found = parsed(await tool("search_files", { query: "APPROVAL" }));
    expect(found.matches.map((m: { path: string }) => m.path).sort()).toEqual([
      "handbook.docx",
      "minutes.odt",
      "notes.txt",
      "policies/expense.pdf",
    ]);
    expect(found.truncated).toBe(false);
    expect(JSON.stringify(found)).not.toContain("Outside secret");
    expect(JSON.stringify(found)).not.toContain("Hidden");
  });

  it("refuses a document through a link, a hidden one, one outside and a bomb, in plain words", async () => {
    await expect(tool("read_file", { path: "link.pdf" })).rejects.toThrow("outside the folder");
    await expect(tool("read_file", { path: ".hidden.pdf" })).rejects.toThrow("hidden");
    await expect(tool("read_file", { path: "../../outside/secret.pdf" })).rejects.toThrow(
      "outside the folder",
    );
    await expect(tool("read_file", { path: "fake.pdf" })).rejects.toThrow(
      "fake.pdf is named as a PDF and is not one.",
    );
    await expect(tool("read_file", { path: "bomb.docx" })).rejects.toThrow(
      "bomb.docx unpacks to more than this server reads.",
    );
    // No refusal carries the real path.
    const refusal = await tool("read_file", { path: "bomb.docx" }).then(
      () => "",
      (error: Error) => error.message,
    );
    expect(refusal).not.toContain(root);
  });

  it("refuses a document larger than it reads, before reading it", async () => {
    const big = path.join(root, "docs", "big.pdf");
    await writeFile(big, Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(DOCUMENT_MAX)]));
    await expect(tool("read_file", { path: "big.pdf" })).rejects.toThrow("larger than 32 MiB");
  });

  it("ends a document that takes too long, and the next one still reads", async () => {
    const slow = path.join(root, "docs", "policies", "expense.pdf");
    await expect(documentText(slow, 1)).rejects.toThrow("took too long");
    expect((await documentText(slow)).text.toString()).toContain("Expense policy");
  });

  it("reads a changed file again, and an unchanged one from what it kept", async () => {
    const file = path.join(root, "docs", "handbook.docx");
    const first = await documentText(file);
    expect(await documentText(file)).toBe(first);
    await writeFile(file, docx(["Rewritten"]));
    await utimes(file, new Date(), new Date(Date.now() + 5000));
    expect((await documentText(file)).text.toString()).toBe("Rewritten\n");
  });

  it("holds when many documents are asked for at once", async () => {
    const paths = [
      "policies/expense.pdf",
      "handbook.docx",
      "vendors.xlsx",
      "review.pptx",
      "bomb.docx",
      "fake.pdf",
    ];
    const results = await Promise.allSettled(
      Array.from({ length: 30 }, (_, i) => tool("read_file", { path: paths[i % paths.length] })),
    );
    expect(results.filter((r) => r.status === "fulfilled").length).toBe(20);
    expect(results.filter((r) => r.status === "rejected").length).toBe(10);
  });
});

describe("documents: a file that is noise", () => {
  afterAll(resetDocuments);
  it("costs one failed read, and the next document still reads", async () => {
    const base = await realpath(await mkdtemp(path.join(tmpdir(), "ontology-docs-")));
    try {
      const file = path.join(base, "noise.docx");
      await writeFile(file, deflateRawSync(Buffer.alloc(10)));
      await expect(documentText(file)).rejects.toThrow("not a document this server can read");
      const good = path.join(base, "good.docx");
      await writeFile(good, docx(["still here"]));
      expect((await documentText(good)).text.toString()).toBe("still here\n");
    } finally {
      await rm(base, { recursive: true, force: true });
    }
  });
});
