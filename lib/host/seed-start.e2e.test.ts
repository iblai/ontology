// The public sectors seeded as a fresh install's start seeds them, against the real vendors and
// the real runtime: healthcare-life-sciences and government with no credential at all, so
// ClinicalTrials.gov, PubMed and USAspending are saved and the two servers deployed; then one
// tool of each is called through the gateway. Opt-in: skipped unless LIVE_SECTORS=1 and the
// runtime is installed. A temporary ONTOLOGY_HOME; nothing of a running console is touched.

import { rm } from "node:fs/promises";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { Caller } from "@/lib/host/dm";
import { toolboxBin } from "@/lib/host/env";
import { handleMessage, type RpcContext } from "@/lib/host/mcp";
import { inPlatform } from "@/lib/host/platform";
import type { Reading } from "@/lib/host/reading";
import { serving } from "@/lib/host/servers";
import { stop } from "@/lib/host/toolbox";
import type { McpToolResult } from "@/lib/host/types";
import { seedAtStart } from "./seed-start";

const home = vi.hoisted(() => {
  const dir = `${process.env.TMPDIR ?? "/tmp"}/ontology-seed-e2e-${process.pid}-${Date.now()}`;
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
const caller: Caller = {
  platform: "acme",
  scheme: "Token",
  subject: "ibl:ada",
  username: "ada",
  admin: true,
  scope: { everything: true, allToolsets: true, toolsets: [], tools: [], console: true },
  hash: "0".repeat(64),
};

async function call(slug: string, name: string, args: Record<string, unknown>) {
  const ctx: RpcContext = {
    slug,
    caller,
    serving: (await serving(slug))!,
    origin: null,
    agent: null,
    forward: {},
  };
  const reply = (await handleMessage(ctx, {
    jsonrpc: "2.0",
    id: 1,
    method: "tools/call",
    params: { name, arguments: args },
  })) as { result?: McpToolResult; error?: { message: string } };
  expect(reply.error).toBeUndefined();
  const text = reply.result!.content.map((part) => part.text).join("\n");
  expect([name, reply.result!.isError ? text.slice(0, 300) : null]).toEqual([name, null]);
  return text;
}

describe.skipIf(!installed || process.env.LIVE_SECTORS !== "1")("public sectors, live", () => {
  afterAll(async () => {
    await inPlatform("acme", async () => {
      await stop("healthcare-life-sciences");
      await stop("government");
    });
    await rm(home, { recursive: true, force: true });
  });

  it("seeds the no-key systems at start and answers one call of each", async () => {
    process.env.ONTOLOGY_PLATFORM = "acme";
    const lines: string[] = [];
    const reports = await seedAtStart({
      env: {
        ONTOLOGY_PLATFORM: "acme",
        ONTOLOGY_SEED_SECTORS: "healthcare-life-sciences,government",
      },
      log: (line) => lines.push(line),
      tries: 2,
      waitMs: 1000,
    });
    console.log(lines.join("\n"));
    expect(reports.map((r) => [r.sector, r.saved, r.server])).toEqual([
      ["healthcare-life-sciences", ["clinicaltrials-gov", "pubmed"], "deployed"],
      ["government", ["usaspending"], "deployed"],
    ]);

    await inPlatform("acme", async () => {
      const trials = JSON.parse(
        await call("healthcare-life-sciences", "clinicaltrials_gov_search_studies", {
          "query.cond": "asthma",
          pageSize: "1",
        }),
      ) as { studies: { protocolSection: { identificationModule: { nctId: string } } }[] };
      const nct = trials.studies[0].protocolSection.identificationModule.nctId;
      expect(nct).toMatch(/^NCT\d{8}$/);

      const pubmed = await call("healthcare-life-sciences", "pubmed_search_articles", {
        term: "asthma",
        retmax: "1",
      });
      expect(pubmed).toMatch(/"idlist"|<IdList>|"count"/i);

      const agencies = JSON.parse(await call("government", "usaspending_list_agencies", {})) as {
        results: { agency_name: string }[];
      };
      expect(agencies.results.length).toBeGreaterThan(10);
      console.log(
        `ClinicalTrials.gov: ${nct}; PubMed answered ${pubmed.length} bytes; ` +
          `USAspending: ${agencies.results.length} agencies, first ${agencies.results[0].agency_name}.`,
      );
    });

    // A second start changes nothing.
    const again = await seedAtStart({
      env: {
        ONTOLOGY_PLATFORM: "acme",
        ONTOLOGY_SEED_SECTORS: "healthcare-life-sciences,government",
      },
      log: () => undefined,
    });
    expect(again.map((r) => r.server)).toEqual(["unchanged", "unchanged"]);
  }, 180_000);
});
