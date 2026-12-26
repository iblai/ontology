// A number or boolean an agent sends for a query value reaches two public, no-credential systems
// (PubMed, ClinicalTrials.gov) through the host's own path: the console's save, a server, the
// gateway's tools/call and the real runtime. Models send `"retmax": 2`, not `"2"`; every http
// tool declares its query values as text, and the runtime alone refuses a number for one.
// Opt-in, as it reaches the internet: skipped unless PUBLIC_E2E is set and the runtime is
// installed.
//
//   PUBLIC_E2E=1 npx vitest run lib/library/numeric-args.e2e.test.ts

import { rm } from "node:fs/promises";
import { afterAll, describe, expect, it, vi } from "vitest";
import { requestOf } from "@/scripts/seed.mjs";
import { saveApi } from "@/lib/host/apis";
import type { Caller } from "@/lib/host/dm";
import { toolboxBin } from "@/lib/host/env";
import { handleMessage, type RpcContext } from "@/lib/host/mcp";
import { inPlatform } from "@/lib/host/platform";
import type { Reading } from "@/lib/host/reading";
import { saveServer, serving } from "@/lib/host/servers";
import { callTool, ensureRunning, stop } from "@/lib/host/toolbox";
import type { HostApiInput, McpToolResult } from "@/lib/host/types";
import { load } from "./index";
import { toolName } from "./types";

const home = vi.hoisted(() => {
  const dir = `${process.env.TMPDIR ?? "/tmp"}/ontology-numeric-e2e-${process.pid}-${Date.now()}`;
  process.env.ONTOLOGY_HOME = dir;
  return dir;
});

vi.mock("@/lib/host/reading", () => ({
  readEngine: async () =>
    ({ connections: [], databases: [], terms: [], pii: {}, status: {} }) as unknown as Reading,
}));

const installed = (() => {
  try {
    return Boolean(toolboxBin());
  } catch {
    return false;
  }
})();
const SLUG = "numeric-e2e";
const caller: Caller = {
  platform: "acme",
  scheme: "Token",
  subject: "ibl:ada",
  username: "ada",
  admin: true,
  scope: { everything: true, allToolsets: true, toolsets: [], tools: [], console: true },
  hash: "0".repeat(64),
};

type Reply = { result?: McpToolResult; error?: { message: string } };
const textOf = (reply: Reply) =>
  reply.error?.message ?? reply.result?.content.map((part) => part.text).join("\n") ?? "";

describe.skipIf(!installed || !process.env.PUBLIC_E2E)("numbers for text query values", () => {
  afterAll(async () => {
    await inPlatform("acme", () => stop(SLUG));
    await rm(home, { recursive: true, force: true });
  });

  it(
    "are refused by the runtime alone, and accepted through the gateway",
    () =>
      inPlatform("acme", async () => {
        for (const system of ["pubmed", "clinicaltrials-gov"]) {
          await saveApi(requestOf({ system }, await load[system](), {}) as HostApiInput);
        }
        const toolsets = ["pubmed-reads", "clinicaltrials-gov-reads"];
        await saveServer(
          SLUG,
          { toolsets, auth: { platform: true }, origins: [], hosts: [] },
          true,
        );
        const ctx: RpcContext = {
          slug: SLUG,
          caller,
          serving: (await serving(SLUG))!,
          origin: null,
          agent: null,
          forward: {},
        };
        const call = async (name: string, args: Record<string, unknown>) =>
          (await handleMessage(ctx, {
            jsonrpc: "2.0",
            id: 2,
            method: "tools/call",
            params: { name, arguments: args },
          })) as Reply;

        // The defect, as the runtime still has it: a JSON number for a text value is refused.
        const pubmed = toolName("pubmed", "search_articles");
        await ensureRunning(SLUG);
        const bare = await callTool(SLUG, "pubmed-reads", pubmed, { term: "asthma", retmax: 2 });
        expect(bare.isError).toBe(true);
        expect(bare.content.map((p) => p.text).join("\n")).toMatch(/not type "string"/);

        // Through the gateway: a number, a boolean and a string are all accepted.
        const search = await call(pubmed, { term: "asthma", retmax: 2, retstart: 0 });
        expect(search.error ?? (search.result?.isError ? textOf(search) : "ok")).toBe("ok");
        const found = JSON.parse(textOf(search)) as { esearchresult: { idlist: string[] } };
        expect(found.esearchresult.idlist).toHaveLength(2);

        const trials = toolName("clinicaltrials-gov", "search_studies");
        const studies = await call(trials, {
          "query.cond": "asthma",
          pageSize: 3,
          countTotal: true,
        });
        expect(studies.error ?? (studies.result?.isError ? textOf(studies) : "ok")).toBe("ok");
        const page = JSON.parse(textOf(studies)) as { studies: unknown[]; totalCount?: number };
        expect(page.studies).toHaveLength(3);
        expect(page.totalCount).toBeGreaterThan(0);

        const text = await call(trials, { "query.cond": "asthma", pageSize: "1" });
        expect(text.error ?? (text.result?.isError ? textOf(text) : "ok")).toBe("ok");

        // Null, a list or an object reaches the runtime as the caller sent it, as it did before
        // (the unit tests in lib/host/mcp.test.ts hold that): what the runtime makes of one is
        // its own, unchanged. PubMed allows three calls a second without a key, so none is made.
      }),
    120_000,
  );
});
