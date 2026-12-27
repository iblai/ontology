import { execFileSync } from "node:child_process";
import { chmod, link, mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  browse,
  callLocal,
  filesNotes,
  filesTools,
  isFilesToolset,
  listLocals,
  saveLocal,
} from "./local";
import { inPlatform } from "./platform";

let root: string;
let outside: string;

const run = <T>(work: () => Promise<T>) => inPlatform("acme", work);
const parsed = (result: { content: { text: string }[] }) => JSON.parse(result.content[0].text);
const list = (toolset: string, at?: string) =>
  run(() =>
    callLocal(
      toolset,
      `${toolset.replace(/-files$/, "").replaceAll("-", "_")}_list_files`,
      at === undefined ? {} : { path: at },
    ),
  );
const tool = (toolset: string, verb: string, args: Record<string, unknown>) =>
  run(() =>
    callLocal(toolset, `${toolset.replace(/-files$/, "").replaceAll("-", "_")}_${verb}`, args),
  );
const find = (toolset: string, args: Record<string, unknown>) => tool(toolset, "find_files", args);
const search = (toolset: string, args: Record<string, unknown>) =>
  tool(toolset, "search_files", args);
const read = (toolset: string, args: Record<string, unknown>) =>
  run(() =>
    callLocal(toolset, `${toolset.replace(/-files$/, "").replaceAll("-", "_")}_read_file`, args),
  );

describe("filesystems", () => {
  beforeEach(async () => {
    const base = await realpath(await mkdtemp(path.join(tmpdir(), "ontology-local-")));
    root = path.join(base, "root");
    outside = path.join(base, "outside");
    await mkdir(path.join(root, "docs", "sub"), { recursive: true });
    await mkdir(outside);
    await writeFile(path.join(root, "docs", "a.txt"), "hello");
    await writeFile(path.join(outside, "secret.txt"), "nope");
    vi.stubEnv("ONTOLOGY_LOCAL_ROOT", root);
    vi.stubEnv("ONTOLOGY_HOME", path.join(root, "server"));
    vi.stubEnv("ONTOLOGY_PLATFORM", "acme");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(path.dirname(root), { recursive: true, force: true });
  });

  const save = (name: string, at: string) => run(() => saveLocal({ name, url: `local://${at}` }));

  it("names the four tools from the toolset", () => {
    expect(filesTools("docs-2026-files").map((tool) => tool.name)).toEqual([
      "docs_2026_list_files",
      "docs_2026_read_file",
      "docs_2026_find_files",
      "docs_2026_search_files",
    ]);
    expect(filesNotes("docs-files")[1].sig).toBe("docs_read_file(path, offset?, limit?)");
    expect(isFilesToolset("docs-files")).toBe(true);
    expect(isFilesToolset("-files")).toBe(false);
    expect(isFilesToolset("docs")).toBe(false);
  });

  it("saves a folder and lists it back", async () => {
    const docs = path.join(root, "docs");
    expect(await save("docs", docs)).toEqual({ name: "docs", url: `local://${docs}` });
    expect(await run(listLocals)).toEqual([{ name: "docs", path: docs }]);
  });

  it("refuses a bad name, an address that is not local:// and a path, and a path outside", async () => {
    await expect(save("Docs", path.join(root, "docs"))).rejects.toThrow("name starts with");
    for (const url of ["file:///srv", "local://docs", "local://~/docs"]) {
      await expect(run(() => saveLocal({ name: "docs", url }))).rejects.toThrow("absolute path");
    }
    await expect(save("out", outside)).rejects.toMatchObject({ status: 400 });
  });

  it("refuses a path that leaves its source: .., an absolute path, a symlink out", async () => {
    await symlink(outside, path.join(root, "docs", "out"));
    await save("docs", path.join(root, "docs"));
    await expect(list("docs-files", "..")).rejects.toThrow("leaves");
    await expect(read("docs-files", { path: path.join(outside, "secret.txt") })).rejects.toThrow(
      "outside",
    );
    await expect(read("docs-files", { path: "out/secret.txt" })).rejects.toThrow("outside");
  });

  it("never lists or reads a dot name, nor the server’s own folder", async () => {
    await writeFile(path.join(root, "docs", ".env"), "KEY=1");
    await mkdir(path.join(root, "server"));
    await save("docs", path.join(root, "docs"));
    expect(parsed(await list("docs-files")).entries.map((e: { name: string }) => e.name)).toEqual([
      "sub",
      "a.txt",
    ]);
    await expect(read("docs-files", { path: ".env" })).rejects.toThrow("hidden");
    await expect(save("server", path.join(root, "server"))).rejects.toThrow("own folder");
  });

  it("refuses a root of / and a server with no platform", async () => {
    vi.stubEnv("ONTOLOGY_LOCAL_ROOT", "/");
    await expect(run(() => browse())).rejects.toMatchObject({ status: 503 });
    vi.stubEnv("ONTOLOGY_LOCAL_ROOT", root);
    vi.stubEnv("ONTOLOGY_PLATFORM", "");
    await expect(run(() => browse())).rejects.toThrow("ONTOLOGY_PLATFORM");
  });

  it("skips a symlink, lists folders first and is not truncated under the cap", async () => {
    await symlink(path.join(root, "docs", "a.txt"), path.join(root, "docs", "link.txt"));
    await writeFile(path.join(root, "docs", "0.txt"), "");
    await save("docs", path.join(root, "docs"));
    const listed = parsed(await list("docs-files"));
    expect(listed.entries.map((e: { name: string; type: string }) => [e.name, e.type])).toEqual([
      ["sub", "folder"],
      ["0.txt", "file"],
      ["a.txt", "file"],
    ]);
    expect(listed.truncated).toBe(false);
  });

  it("reads a file in pieces that each end on a whole character", async () => {
    const text = "aé日本語";
    await writeFile(path.join(root, "docs", "u.txt"), text);
    await save("docs", path.join(root, "docs"));
    const first = parsed(await read("docs-files", { path: "u.txt", limit: 5 }));
    expect(first).toMatchObject({ text: "aé", next: 3, size: Buffer.byteLength(text) });
    const second = parsed(await read("docs-files", { path: "u.txt", offset: 3, limit: 100 }));
    expect(second).toMatchObject({ text: "日本語", next: null });
  });

  it("refuses a file with a NUL byte and a named pipe", async () => {
    await writeFile(path.join(root, "docs", "bin"), Buffer.from([65, 0, 66]));
    execFileSync("mkfifo", [path.join(root, "docs", "pipe")]);
    await save("docs", path.join(root, "docs"));
    await expect(read("docs-files", { path: "bin" })).rejects.toThrow("bin is not a text file.");
    await expect(read("docs-files", { path: "pipe" })).rejects.toThrow("not a file");
    // The disk's own failure names the path as given, never the real one.
    await expect(list("docs-files", "pipe")).rejects.toThrow(/^pipe: ENOTDIR$/);
  });

  it("lists and reads a source that is one file", async () => {
    await save("one", path.join(root, "docs", "a.txt"));
    expect(parsed(await list("one-files")).entries.map((e: { name: string }) => e.name)).toEqual([
      "a.txt",
    ]);
    expect(parsed(await read("one-files", { path: "" })).text).toBe("hello");
    expect(parsed(await read("one-files", { path: "a.txt" })).text).toBe("hello");
  });

  it("finds files by name and lines by text, below the folder too, whatever the case", async () => {
    await writeFile(path.join(root, "docs", "sub", "Budget-2026.txt"), "one\nTotal BUDGET: 12\n");
    await save("docs", path.join(root, "docs"));
    const found = parsed(await find("docs-files", { query: "budget" }));
    expect(found.matches.map((m: { path: string }) => m.path)).toEqual(["sub/Budget-2026.txt"]);
    expect(found).toMatchObject({ truncated: false, matches: [{ type: "file", size: 21 }] });
    const hits = parsed(await search("docs-files", { query: "budget:" }));
    expect(hits.matches).toEqual([
      { path: "sub/Budget-2026.txt", line: 2, text: "Total BUDGET: 12" },
    ]);
    // A match's path is one the read tool takes as it is.
    expect(parsed(await read("docs-files", { path: hits.matches[0].path })).text).toContain("one");
    // Under a subfolder, paths stay relative to the filesystem, not to where the look started.
    const under = parsed(await find("docs-files", { query: "budget", path: "sub" }));
    expect(under.matches[0].path).toBe("sub/Budget-2026.txt");
  });

  it("takes a query as plain text, never a pattern, and checks its length", async () => {
    await writeFile(
      path.join(root, "docs", "p.txt"),
      "aaaaaaaaaaaaaaaaaaaaaaaaaaaa!\nsay a.*b here\n",
    );
    await save("docs", path.join(root, "docs"));
    expect(parsed(await search("docs-files", { query: "(a+)+$" })).matches).toEqual([]);
    expect(parsed(await search("docs-files", { query: "a.*b" })).matches).toMatchObject([
      { line: 2 },
    ]);
    expect(parsed(await find("docs-files", { query: "*" })).matches).toEqual([]);
    await expect(search("docs-files", { query: "a" })).rejects.toThrow("query is text of 2 to 200");
    await expect(find("docs-files", { query: "" })).rejects.toThrow("query is text of 1 to 200");
    await expect(find("docs-files", {})).rejects.toThrow("query is text");
    await expect(find("docs-files", { query: 7 })).rejects.toThrow("query is text");
    await expect(search("docs-files", { query: "x".repeat(201) })).rejects.toThrow("query is text");
  });

  it("finds and searches nothing through a link, a dot name, the server’s folder, a pipe or a binary", async () => {
    await writeFile(path.join(outside, "leak.txt"), "leakword");
    await symlink(outside, path.join(root, "out"));
    await symlink(path.join(outside, "leak.txt"), path.join(root, "docs", "leak-link.txt"));
    await mkdir(path.join(root, ".ssh"));
    await writeFile(path.join(root, ".ssh", "leak-key"), "leakword");
    await writeFile(path.join(root, "docs", ".env"), "leakword");
    await mkdir(path.join(root, "server"), { recursive: true });
    await writeFile(path.join(root, "server", "leak.env"), "leakword");
    await writeFile(path.join(root, "docs", "leak.bin"), Buffer.from("leakword\0"));
    execFileSync("mkfifo", [path.join(root, "docs", "leak-pipe")]);
    await writeFile(path.join(root, "docs", "ok.txt"), "leakword is fine here");
    await save("all", root);
    // A binary's name is found, as a listing shows it; its bytes are never searched.
    expect(
      parsed(await find("all-files", { query: "leak" })).matches.map(
        (m: { path: string }) => m.path,
      ),
    ).toEqual(["docs/leak.bin"]);
    expect(parsed(await search("all-files", { query: "leakword" })).matches).toEqual([
      { path: "docs/ok.txt", line: 1, text: "leakword is fine here" },
    ]);
  });

  it("refuses a find or a search that leaves its filesystem", async () => {
    await symlink(outside, path.join(root, "docs", "out"));
    await save("docs", path.join(root, "docs"));
    for (const at of ["..", "../..", "/etc", outside, "out", "sub/../.."]) {
      await expect(find("docs-files", { query: "secret", path: at })).rejects.toThrow(
        /leaves this filesystem|outside the folder|is hidden/,
      );
      await expect(search("docs-files", { query: "nope", path: at })).rejects.toThrow(
        /leaves this filesystem|outside the folder|is hidden/,
      );
    }
    await expect(find("docs-files", { query: "a", path: 3 })).rejects.toThrow("path is text.");
  });

  it("stops at its caps and says truncated", async () => {
    const many = path.join(root, "docs", "many");
    await mkdir(many);
    await Promise.all(
      Array.from({ length: 205 }, (_, i) => writeFile(path.join(many, `note-${i}.txt`), "")),
    );
    await writeFile(
      path.join(root, "docs", "long.txt"),
      "hit\n".repeat(50) + "x".repeat(500) + " hit",
    );
    await save("docs", path.join(root, "docs"));
    const found = parsed(await find("docs-files", { query: "note-" }));
    expect([found.matches.length, found.truncated]).toEqual([200, true]);
    const hits = parsed(await search("docs-files", { query: "hit", path: "long.txt" }));
    expect(hits.matches.length).toBe(10); // ten lines from one file at most
    expect(hits.matches.every((m: { text: string }) => m.text.length <= 240)).toBe(true);
  });

  it("finds and searches a source that is one file", async () => {
    await save("one", path.join(root, "docs", "a.txt"));
    expect(parsed(await find("one-files", { query: "a.t" })).matches).toMatchObject([
      { path: "a.txt" },
    ]);
    expect(parsed(await search("one-files", { query: "hell" })).matches).toEqual([
      { path: "a.txt", line: 1, text: "hello" },
    ]);
  });

  it("walks past a link that loops and a folder it cannot open, and comes back", async () => {
    const docs = path.join(root, "docs");
    await symlink(docs, path.join(docs, "sub", "loop"));
    await symlink("..", path.join(docs, "up"));
    await mkdir(path.join(docs, "locked"));
    await writeFile(path.join(docs, "locked", "a-inside.txt"), "hello");
    await chmod(path.join(docs, "locked"), 0o000);
    await writeFile(path.join(docs, "unreadable.txt"), "hello");
    await chmod(path.join(docs, "unreadable.txt"), 0o000);
    await save("docs", docs);
    try {
      const names = parsed(await find("docs-files", { query: "a" })).matches.map(
        (m: { path: string }) => m.path,
      );
      expect(names).toEqual(["a.txt", "unreadable.txt"]);
      const hits = parsed(await search("docs-files", { query: "hello" }));
      expect(hits.matches.map((m: { path: string }) => m.path)).toEqual(["a.txt"]);
      expect(hits.truncated).toBe(false);
    } finally {
      await chmod(path.join(docs, "locked"), 0o700);
    }
  });

  it("stops 24 folders down, at 32 MiB read and at five seconds, each time saying truncated", async () => {
    const docs = path.join(root, "docs");
    const deep = path.join(docs, ...Array.from({ length: 26 }, (_, i) => `d${i}`));
    await mkdir(deep, { recursive: true });
    await writeFile(path.join(deep, "bottom.txt"), "needle");
    await save("docs", docs);
    const found = parsed(await find("docs-files", { query: "bottom" }));
    expect([found.matches, found.truncated]).toEqual([[], true]);

    // Only a file's first mebibyte is read.
    await writeFile(path.join(docs, "big.txt"), "x".repeat(1048576) + "\nneedle-late\n");
    expect(
      parsed(await search("docs-files", { query: "needle-late", path: "big.txt" })).matches,
    ).toEqual([]);

    const bulk = path.join(docs, "bulk");
    await mkdir(bulk);
    const mebibyte = "y".repeat(1048576);
    await Promise.all(
      Array.from({ length: 34 }, (_, i) => writeFile(path.join(bulk, `f${i}.txt`), mebibyte)),
    );
    const read34 = parsed(await search("docs-files", { query: "needle", path: "bulk" }));
    expect([read34.files, read34.truncated]).toEqual([32, true]);

    const clock = vi.spyOn(Date, "now");
    let now = 1_000_000;
    clock.mockImplementation(() => (now += 2000)); // every look at the clock is two seconds on
    const late = parsed(await find("docs-files", { query: "a" }));
    clock.mockRestore();
    expect(late.truncated).toBe(true);
  });

  it("matches accents whatever the case, trims a line’s ending and survives bytes that are not text", async () => {
    const docs = path.join(root, "docs");
    await writeFile(path.join(docs, "École.txt"), "Rentrée À L’ÉCOLE\r\nfin\r\n");
    await writeFile(
      path.join(docs, "latin1.txt"),
      Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a, 0x6f, 0x6b]),
    );
    await save("docs", docs);
    expect(parsed(await find("docs-files", { query: "école" })).matches).toMatchObject([
      { path: "École.txt" },
    ]);
    expect(parsed(await search("docs-files", { query: "à l’école" })).matches).toEqual([
      { path: "École.txt", line: 1, text: "Rentrée À L’ÉCOLE" },
    ]);
    expect(parsed(await search("docs-files", { query: "ok" })).matches).toEqual([
      { path: "latin1.txt", line: 2, text: "ok" },
    ]);
  });

  it("answers no real path and no path outside, whatever is asked", async () => {
    await save("docs", path.join(root, "docs"));
    const text = JSON.stringify([
      parsed(await find("docs-files", { query: "a" })),
      parsed(await search("docs-files", { query: "hello" })),
    ]);
    expect(text).not.toContain(root);
    expect(text).not.toContain("..");
    await expect(search("docs-files", { query: "he", path: "missing" })).rejects.toThrow(
      /^missing: no such file or folder\.$/,
    );
  });

  // The one known gap, shared with read_file and written in the code: a hard link made inside
  // the shared folder to a file outside it is a file inside. Making one takes write access to
  // the shared folder and the same disk. This test records the behaviour so a change is seen.
  it("treats a hard link as the file it is", async () => {
    await link(path.join(outside, "secret.txt"), path.join(root, "docs", "hard.txt"));
    await save("docs", path.join(root, "docs"));
    expect(parsed(await search("docs-files", { query: "nope" })).matches).toMatchObject([
      { path: "hard.txt" },
    ]);
  });

  it("browses the root with no parent and a subfolder with its parent", async () => {
    expect(await run(() => browse())).toMatchObject({ root, path: root, parent: null });
    const docs = path.join(root, "docs");
    expect(await run(() => browse(docs))).toMatchObject({ path: docs, parent: root });
  });
});
