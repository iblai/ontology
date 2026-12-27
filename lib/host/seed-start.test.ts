// Seeding at the server's start, in a temporary ONTOLOGY_HOME, with the engine and the runtime
// stood in for: a missing credential skips its system, a second run changes nothing, a vendor
// that refuses or an engine still starting never stops it, and no secret is in a line or in any
// file but the env file.

import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const home = vi.hoisted(() => {
  const dir = `${process.env.TMPDIR ?? "/tmp"}/ontology-seed-start-${process.pid}-${Date.now()}`;
  process.env.ONTOLOGY_HOME = dir;
  return dir;
});

const engine = vi.hoisted(() => ({ down: 0 }));
vi.mock("@/lib/host/reading", () => ({
  readEngine: async () => {
    if (engine.down > 0) {
      engine.down -= 1;
      throw new Error("The engine did not answer.");
    }
    return { connections: [], databases: [], terms: [], pii: {}, status: {} };
  },
}));
vi.mock("@/lib/host/address", () => ({
  apiAddress: async (base: string) => {
    if (base.includes("refused.example")) throw new Error("refused.example does not resolve.");
    return { address: `${base.trim().replace(/\/+$/, "")}/`, private: false, local: false };
  },
}));
const runtime = vi.hoisted(() => ({ starts: 0 }));
vi.mock("@/lib/host/toolbox", () => ({
  status: async () => ({ running: runtime.starts > 0, port: runtime.starts > 0 ? 5001 : null }),
  launchChanged: async () => false,
  start: async () => {
    runtime.starts += 1;
  },
  confirmLoaded: async () => undefined,
  stop: async () => undefined,
}));

import { listApis } from "./apis";
import { inPlatform } from "./platform";
import { seedAtStart } from "./seed-start";
import { readFlags } from "./servers";

const KEY = "sam-key-1234567890";
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );

async function run(env: Record<string, string | undefined>) {
  const lines: string[] = [];
  const reports = await seedAtStart({
    env: { ONTOLOGY_PLATFORM: "acme", ...env },
    log: (line) => lines.push(line),
    tries: 3,
    waitMs: 1,
  });
  return { lines, reports };
}

describe("seedAtStart", () => {
  beforeEach(() => {
    process.env.ONTOLOGY_PLATFORM = "acme";
    engine.down = 0;
  });
  afterAll(() => rmSync(home, { recursive: true, force: true }));

  it("does nothing when no sector is named", async () => {
    expect(await run({})).toEqual({ lines: [], reports: [] });
  });

  it("does nothing, with a line, when the server serves no platform", async () => {
    delete process.env.ONTOLOGY_PLATFORM;
    const lines: string[] = [];
    const reports = await seedAtStart({
      env: { ONTOLOGY_SEED_SECTORS: "government" },
      log: (line) => lines.push(line),
    });
    expect(reports).toEqual([]);
    expect(lines).toEqual([
      "nothing seeded: ONTOLOGY_PLATFORM is not set, so there is no platform to seed for.",
    ]);
  });

  it("skips what lacks credentials, saves what needs none, deploys the sector's server", async () => {
    engine.down = 1; // the engine is still starting: the server's save is tried again
    const { lines, reports } = await run({ ONTOLOGY_SEED_SECTORS: "government, nowhere" });
    expect(lines).toContain(
      "nowhere: no such sector (there are cybersecurity, enterprise, financial-services, government, healthcare-life-sciences, higher-education, k-12, legal, manufacturing, nonprofit, small-business).",
    );
    expect(lines).toContain("government: sam-gov skipped (set SAM_GOV_KEY).");
    expect(reports).toEqual([
      {
        sector: "government",
        saved: ["usaspending"],
        kept: [],
        skipped: [
          "sam-gov: set SAM_GOV_KEY",
          "socrata: set SOCRATA_BASE_URL, SOCRATA_KEY",
          "esri-arcgis: set ESRI_ARCGIS_BASE_URL, ESRI_ARCGIS_KEY",
          "granicus: set GRANICUS_BASE_URL, GRANICUS_KEY",
        ],
        server: "deployed",
      },
    ]);
    expect(lines.some((l) => l.startsWith("government: the server waits for the engine"))).toBe(
      true,
    );
    const flags = await inPlatform("acme", () => readFlags("government"));
    expect(flags).toMatchObject({
      enabled: true,
      revision: 1,
      draft: {
        toolsets: ["usaspending-reads", "usaspending-writes"],
        auth: { platform: true },
        origins: [],
        hosts: [],
      },
    });
  });

  it("adds a system once its credential is set, through an env file, and keeps the rest", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "seed-env-"));
    const file = path.join(dir, "env");
    writeFileSync(file, `ONTOLOGY_SEED_SECTORS=government\nSAM_GOV_KEY=${KEY}\n`, { mode: 0o600 });
    const { lines, reports } = await run({ ONTOLOGY_SEED_ENV_FILE: file });
    expect(reports[0]).toMatchObject({
      saved: ["sam-gov"],
      kept: ["usaspending"],
      server: "deployed",
    });
    const flags = await inPlatform("acme", () => readFlags("government"));
    expect(flags?.revision).toBe(2);
    expect(flags?.draft.toolsets).toEqual([
      "usaspending-reads",
      "usaspending-writes",
      "sam-gov-reads",
    ]);
    // The key is in no line, and in no file the host wrote but the env file, which is 0600.
    expect(lines.join("\n")).not.toContain(KEY);
    const holding = files(home).filter((f) => readFileSync(f, "utf8").includes(KEY));
    expect(holding.map((f) => path.relative(home, f))).toEqual([
      path.join("platforms", "acme", "env"),
    ]);
    expect(statSync(holding[0]).mode & 0o777).toBe(0o600);
    rmSync(dir, { recursive: true, force: true });
  });

  it("changes nothing when run again", async () => {
    const before = readFileSync(path.join(home, "platforms", "acme", "apis.yaml"), "utf8");
    const { lines, reports } = await run({
      ONTOLOGY_SEED_SECTORS: "government",
      SAM_GOV_KEY: KEY,
    });
    expect(reports[0]).toMatchObject({
      saved: [],
      kept: ["usaspending", "sam-gov"],
      server: "unchanged",
    });
    expect(lines).toContain("government: the server government already serves these systems.");
    expect(readFileSync(path.join(home, "platforms", "acme", "apis.yaml"), "utf8")).toBe(before);
    expect((await inPlatform("acme", () => readFlags("government")))?.revision).toBe(2);
  });

  it("skips a system its vendor refuses, and still deploys the others", async () => {
    const { lines, reports } = await run({
      ONTOLOGY_SEED_SECTORS: "cybersecurity",
      SPLUNK_BASE_URL: "https://refused.example:8089",
      SPLUNK_KEY: "splunk-secret-123456",
      PAGERDUTY_KEY: "pd-secret-123456",
    });
    expect(reports[0]).toMatchObject({ saved: ["pagerduty"], server: "deployed" });
    expect(lines).toContain("cybersecurity: splunk skipped (refused.example does not resolve.).");
    expect(lines.join("\n")).not.toMatch(/splunk-secret|pd-secret/);
    const names = (await inPlatform("acme", () => listApis())).map((a) => a.name);
    expect(names).not.toContain("splunk");
  });

  it("reports a server the engine never let it deploy, without failing", async () => {
    engine.down = 99;
    const { lines, reports } = await run({
      ONTOLOGY_SEED_SECTORS: "healthcare-life-sciences",
    });
    expect(reports[0]).toMatchObject({
      saved: ["clinicaltrials-gov", "pubmed"],
      server: "failed",
    });
    expect(lines.at(-1)).toMatch(/the server healthcare-life-sciences was not deployed/);
    engine.down = 0;
  });
});
