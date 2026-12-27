// The how-to pages under docs/systems carry what scripts/system-screenshots.mjs captured, and say
// how far each system was checked from an explicit line in its notes, never a guess.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { VERIFIED, exampleOf, notesOf, paramsOf } from "@/scripts/system-docs.mjs";
import { catalog } from "@/lib/view/catalog";
import { setup } from "./setup";
import type { ReadyApi } from "./types";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const notesDir = path.join(root, "scripts/library/notes");
const docs = path.join(root, "docs/systems");
const shots = path.join(docs, "screenshots");

const ids = readdirSync(notesDir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => f.slice(0, -3));
const definition = (id: string): ReadyApi | null => {
  const file = path.join(root, "lib/library", `${id}.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as ReadyApi) : null;
};
const withTools = ids.filter((id) => (definition(id)?.endpoints.length ?? 0) > 0);
const page = (id: string) => readFileSync(path.join(docs, `${id}.md`), "utf8");
const notes = (id: string) => notesOf(readFileSync(path.join(notesDir, `${id}.md`), "utf8"));

describe("system screenshots", () => {
  it("has a screenshot for every ready-made system with tools, and its page shows it", () => {
    expect(withTools.length).toBeGreaterThan(40);
    expect(withTools.filter((id) => !existsSync(path.join(shots, `${id}.png`)))).toEqual([]);
    expect(withTools.filter((id) => !page(id).includes(`](screenshots/${id}.png)`))).toEqual([]);
  });

  it("shows the opened setup steps for every documented tile that has them", () => {
    const steps = withTools.filter((id) => id in setup);
    expect(steps.filter((id) => !existsSync(path.join(shots, `${id}-setup.png`)))).toEqual([]);
    expect(steps.filter((id) => !page(id).includes(`](screenshots/${id}-setup.png)`))).toEqual([]);
  });

  it("gives a system with notes and no definition no page", () => {
    const bare = ids.filter((id) => definition(id) === null);
    expect(bare.filter((id) => existsSync(path.join(docs, `${id}.md`)))).toEqual([]);
  });

  it("keeps every image small and every referenced image on disk", () => {
    const big = readdirSync(shots).filter((f) => statSync(path.join(shots, f)).size >= 180_000);
    expect(big).toEqual([]);
    const missing = withTools.flatMap((id) =>
      [...page(id).matchAll(/\]\(screenshots\/([^)]+)\)/g)]
        .map((m) => m[1])
        .filter((file) => !existsSync(path.join(shots, file)))
        .map((file) => `${id} → ${file}`),
    );
    expect(missing).toEqual([]);
  });
});

describe("system pages", () => {
  it("names how every system was verified, from its notes, and shows it in the index", () => {
    const index = readFileSync(path.join(docs, "README.md"), "utf8");
    const wrong = ids.filter((id) => {
      // A system with notes and no definition is not built: it has no page and no row.
      if (definition(id) === null) {
        return index.includes(`](${id}.md)`) || existsSync(path.join(docs, `${id}.md`));
      }
      const verified = notes(id).verified as keyof typeof VERIFIED;
      if (!Object.hasOwn(VERIFIED, verified)) return true;
      const row = new RegExp(`\\]\\(${id}\\.md\\) \\| [^|]+ \\| ${VERIFIED[verified]} \\|`);
      return !row.test(index);
    });
    expect(wrong).toEqual([]);
  });

  it("details every tool's parameters and connects it to other clients", () => {
    const gaps: string[] = [];
    for (const id of withTools) {
      const text = page(id);
      for (const head of [
        "## Tools in detail",
        "## Example",
        "## Connect ",
        " to Claude, ChatGPT, Gemini, Copilot and Grok",
        ...["Claude", "ChatGPT", "Gemini", "Microsoft Copilot and GitHub Copilot", "Grok"].map(
          (a) => `### How to connect ${definition(id)!.name} to ${a}`,
        ),
      ]) {
        if (!text.includes(head)) gaps.push(`${id}: ${head}`);
      }
      for (const e of definition(id)!.endpoints) {
        for (const p of paramsOf(e)) {
          if (!text.includes(`| \`${p.name}\` |`)) gaps.push(`${id} ${e.name} ${p.name}`);
        }
      }
    }
    expect(gaps).toEqual([]);
  });

  it("calls an example tool with only parameters the tool takes", () => {
    const stray = withTools.flatMap((id) => {
      const { e, args } = exampleOf(definition(id)!, notes(id));
      const names = paramsOf(e).map((p) => p.name);
      return Object.keys(args)
        .filter((k) => !names.includes(k))
        .map((k) => `${id} ${e.name} ${k}`);
    });
    expect(stray).toEqual([]);
  });
});

describe("the catalog's tiles", () => {
  // Snowflake and Databricks are a warehouse tile and an API tile: keyed by name, React kept
  // the warehouse tile under the APIs filter, and picking the API one opened the database form.
  it("keys every tile uniquely", () => {
    const keys = catalog.map((c) => c.ready ?? c.name);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("the assistant guides", () => {
  it("are what scripts/assistant-docs.mjs builds, one per assistant", async () => {
    const { GUIDES, guideOf } = await import("@/scripts/assistant-docs.mjs");
    expect(GUIDES).toEqual(["claude", "chatgpt", "gemini", "copilot", "grok"]);
    const stale = GUIDES.filter(
      (id: string) =>
        readFileSync(path.join(docs, "..", "guides", `connect-${id}.md`), "utf8") !== guideOf(id),
    );
    expect(stale).toEqual([]);
  });
});
