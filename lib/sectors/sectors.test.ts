// The sectors of seeds/ and what seeding one means: each item is what its system asks for, a
// system without its credentials is skipped, the server keeps what it had, and no secret shows.

import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fileOf, sectors as onDisk } from "@/scripts/seed.mjs";
import { library } from "@/lib/library";
import type { ReadyApi } from "@/lib/library/types";
import {
  missingFrom,
  parseEnv,
  placeholders,
  planSector,
  requestOf,
  scrub,
  secretsOf,
  sectorList,
  seedItemOf,
  serverDraft,
  shown,
  toolsetsOf,
} from "./core.mjs";
import { sectors } from "./index";

const root = path.resolve(__dirname, "../..");
const readyOf = (id: string) =>
  JSON.parse(readFileSync(path.join(root, "lib", "library", `${id}.json`), "utf8")) as ReadyApi;
const SEED = path.join(root, "scripts", "seed.mjs");

describe("seeds/", () => {
  it("is what lib/sectors/index.ts bundles, file for file", async () => {
    const files = readdirSync(path.join(root, "seeds")).filter((f) => f.endsWith(".json"));
    expect(files.map((f) => f.replace(/\.json$/, "")).sort()).toEqual(
      sectors.map((s) => s.sector).sort(),
    );
    expect((await onDisk()).map((s: { sector: string }) => s.sector)).toEqual(
      sectors.map((s) => s.sector).sort(),
    );
  });

  it("holds the eleven sectors, each a server's valid name", () => {
    expect(sectors.map((s) => s.sector).sort()).toEqual(
      [
        "cybersecurity",
        "enterprise",
        "financial-services",
        "government",
        "healthcare-life-sciences",
        "higher-education",
        "k-12",
        "legal",
        "manufacturing",
        "nonprofit",
        "small-business",
      ].sort(),
    );
    for (const s of sectors) expect(s.sector).toMatch(/^[a-z0-9][a-z0-9-]{0,62}$/);
  });

  it("lists only systems that exist with tools, once each, as their definition asks", () => {
    const ids = new Set(library.map((tile) => tile.id));
    for (const sector of sectors) {
      const seen = sector.systems.map((item) => item.system);
      expect([sector.sector, new Set(seen).size]).toEqual([sector.sector, seen.length]);
      for (const item of sector.systems) {
        expect([item.system, ids.has(item.system)]).toEqual([item.system, true]);
        const ready = readyOf(item.system);
        expect(ready.endpoints.length).toBeGreaterThan(0);
        // Every value a customer has of their own is a ${NAME}: none is typed in the file.
        expect(item).toEqual(seedItemOf(ready));
      }
    }
  });

  it("gives every system at least one toolset, reads by default", () => {
    for (const sector of sectors) {
      for (const item of sector.systems) {
        const ready = readyOf(item.system);
        const env = Object.fromEntries(
          placeholders(item).map((n) => [n, `https://x.example/${n}`]),
        );
        const sets = toolsetsOf(requestOf(item, ready, env), ready);
        expect([item.system, sets.length > 0]).toEqual([item.system, true]);
      }
    }
  });
});

describe("seedItemOf", () => {
  it("asks a public system for nothing, and an OAuth one for its own address and client", () => {
    expect(seedItemOf(readyOf("pubmed"))).toEqual({ system: "pubmed" });
    expect(seedItemOf(readyOf("workday"))).toEqual({
      system: "workday",
      baseUrl: "${WORKDAY_BASE_URL}",
      tokenUrl: "${WORKDAY_TOKEN_URL}",
      clientId: "${WORKDAY_CLIENT_ID}",
      clientSecret: "${WORKDAY_SECRET}",
      refreshToken: "${WORKDAY_REFRESH_TOKEN}",
    });
    expect(seedItemOf(readyOf("raisers-edge-nxt"))).toMatchObject({
      key: "${RAISERS_EDGE_NXT_KEY}",
    });
    expect(seedItemOf(readyOf("moodle"))).toEqual({
      system: "moodle",
      baseUrl: "${MOODLE_BASE_URL}",
      key: "${MOODLE_KEY}",
    });
  });
});

describe("planSector", () => {
  const sector = {
    sector: "government",
    systems: [{ system: "usaspending" }, seedItemOf(readyOf("sam-gov"))],
  };
  const readies = { usaspending: readyOf("usaspending"), "sam-gov": readyOf("sam-gov") };

  it("skips a system whose names are not set, and always seeds one that needs none", () => {
    const plan = planSector(sector, readies, {});
    expect(plan.saves.map((s: { system: string }) => s.system)).toEqual(["usaspending"]);
    expect(plan.skipped).toEqual([
      { system: "sam-gov", why: "set SAM_GOV_KEY", missing: ["SAM_GOV_KEY"] },
    ]);
    expect(missingFrom(sector.systems[1], { SAM_GOV_KEY: "" })).toEqual(["SAM_GOV_KEY"]);
  });

  it("skips an id the library lacks instead of stopping", () => {
    const plan = planSector({ systems: [{ system: "nowhere" }] }, {}, {});
    expect(plan.skipped[0]).toMatchObject({ system: "nowhere" });
  });

  it("gives reads alone, and a question-only POST toolset; writes only when asked", () => {
    const env = { SAM_GOV_KEY: "sam-123456" };
    const plan = planSector(sector, readies, env);
    // USAspending's POSTs are searches its definition lists as questions.
    expect(plan.saves[0].toolsets).toEqual(["usaspending-reads", "usaspending-writes"]);
    expect(plan.saves[1].toolsets).toEqual(["sam-gov-reads"]);
    const hubspot = readyOf("hubspot");
    const body = requestOf(seedItemOf(hubspot), hubspot, { HUBSPOT_KEY: "h-123456" });
    expect(toolsetsOf(body, hubspot)).toEqual(["hubspot-reads"]);
    expect(toolsetsOf(body, hubspot, true)).toEqual(["hubspot-reads", "hubspot-writes"]);
  });
});

describe("serverDraft", () => {
  it("makes a new server on ibl.ai's sign-in, and keeps an existing one's settings", () => {
    expect(serverDraft(null, ["a-reads"])).toEqual({
      toolsets: ["a-reads"],
      auth: { platform: true },
      origins: [],
      hosts: [],
    });
    const before = {
      toolsets: ["mine", "a-reads"],
      auth: { platform: true, google: { audience: "x" } },
      origins: ["https://app.example"],
      hosts: ["*.example"],
    };
    expect(serverDraft(before, ["a-reads", "b-reads"])).toEqual({
      ...before,
      toolsets: ["mine", "a-reads", "b-reads"],
    });
  });
});

describe("secrets", () => {
  it("are hidden from what is shown, and cleared from a message", () => {
    const ready = readyOf("workday");
    const env = {
      WORKDAY_BASE_URL: "https://wd.example/ccx/api",
      WORKDAY_TOKEN_URL: "https://wd.example/token",
      WORKDAY_CLIENT_ID: "client-1",
      WORKDAY_SECRET: "secret-abcdef",
      WORKDAY_REFRESH_TOKEN: "refresh-abcdef",
    };
    const body = requestOf(seedItemOf(ready), ready, env);
    const text = JSON.stringify(shown(body));
    expect(text).not.toContain("secret-abcdef");
    expect(text).not.toContain("refresh-abcdef");
    expect(scrub("bad: secret-abcdef and refresh-abcdef", secretsOf(body))).toBe("bad: … and …");
    const sam = readyOf("sam-gov");
    const keyed = requestOf(seedItemOf(sam), sam, { SAM_GOV_KEY: "key-abcdef" });
    expect(scrub("X-Api-Key: key-abcdef", secretsOf(keyed))).toBe("X-Api-Key: …");
  });
});

describe("helpers", () => {
  it("reads a sector list and an env file", () => {
    expect(sectorList(" k-12, Enterprise  government ")).toEqual([
      "k-12",
      "enterprise",
      "government",
    ]);
    expect(sectorList(undefined)).toEqual([]);
    expect(parseEnv("# c\nA=1\nexport B='two'\n\nC=\"x=y\"\nnot a line\n")).toEqual({
      A: "1",
      B: "two",
      C: "x=y",
    });
  });
});

describe("scripts/seed.mjs", () => {
  it("takes the first plain word as the file, with or without --sector", () => {
    expect(fileOf(["systems.json"])).toBe("systems.json");
    expect(fileOf(["systems.json", "--dry"])).toBe("systems.json");
    expect(fileOf(["--dry", "systems.json"])).toBe("systems.json");
    expect(fileOf(["--sector", "k-12", "--dry"])).toBeUndefined();
  });

  it("runs a plain systems file, not the usage line", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "seed-file-"));
    const file = path.join(dir, "systems.json");
    writeFileSync(file, JSON.stringify([{ system: "sam-gov", key: "${SAM_GOV_KEY}" }]));
    const out = execFileSync("node", [SEED, file, "--dry"], {
      env: { ...process.env, SAM_GOV_KEY: "key-abcdef" },
      encoding: "utf8",
    });
    expect(JSON.parse(out.trim())).toMatchObject({ name: "sam-gov", authHeader: "X-Api-Key: …" });
    expect(out).not.toContain("key-abcdef");
  });

  it("plans a sector dry: skips without credentials, hides secrets, names the server's save", () => {
    const out = execFileSync("node", [SEED, "--sector", "government", "--dry"], {
      env: { ...process.env, SAM_GOV_KEY: "key-abcdef", SOCRATA_KEY: "", ESRI_ARCGIS_KEY: "" },
      encoding: "utf8",
    });
    expect(out).toContain("government: socrata skipped (set SOCRATA_BASE_URL, SOCRATA_KEY).");
    expect(out).toContain('"name":"sam-gov"');
    expect(out).toContain(
      'PUT /api/host/servers/government {"draft":{"toolsets":["usaspending-reads","usaspending-writes","sam-gov-reads"],"auth":{"platform":true},"origins":[],"hosts":[]},"start":true}',
    );
    expect(out).not.toContain("key-abcdef");
  });

  it("lists every sector with its systems and names", () => {
    const out = execFileSync("node", [SEED, "--list"], { encoding: "utf8" });
    for (const s of sectors) expect(out).toContain(`${s.sector}: ${s.name}.`);
    expect(out).toMatch(/pubmed\s+\(no key\)/);
  });
});
