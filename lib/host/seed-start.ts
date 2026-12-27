// Sectors seeded as the server starts, so a fresh install comes up with its systems and one MCP
// server per sector already in place, with no one signed in and no token.
//
//   ONTOLOGY_SEED_SECTORS    the sectors of seeds/, e.g. "higher-education" or "k-12,enterprise"
//   ONTOLOGY_SEED_WRITES     "1": each server gets its systems' writes too (reads only otherwise)
//   ONTOLOGY_SEED_ENV_FILE   a KEY=value file read beside the environment (the Docker image's
//                            /seed/env); the environment wins on a name both set
//
// Each system's credentials are the ${NAME}s of its seed item, read from the same environment.
// This runs in the server's own process for the one platform it serves (ONTOLOGY_PLATFORM), the
// way a console call runs once ibl.ai has confirmed its caller: the operator who set these names
// is the one who set the platform. It goes through what a save from the form goes through (the
// body's shape check, then saveApi and saveServer with all their rules), so nothing is written
// that the form would refuse.
//
// It is safe to run at every start: a system already saved is kept as it is (an admin may have
// changed it in the console), a server keeps its sign-in, origins, hosts and toolsets and only
// gains the ones it lacks, and nothing is redeployed when nothing changed. A system whose names
// are not set, or whose vendor refuses or does not answer, is skipped with a line; the server's
// start never waits for this and never fails because of it. No line holds a secret.

import { readFile } from "node:fs/promises";
import { apiInput, draft as draftOf } from "@/app/api/host/body";
import { load } from "@/lib/library";
import type { ReadyApi } from "@/lib/library/types";
import {
  parseEnv,
  planSector,
  scrub,
  secretsOf,
  sectorList,
  serverDraft,
  skipLine,
  toolsetsOf,
} from "@/lib/sectors/core.mjs";
import { sectors, type Sector } from "@/lib/sectors";
import { relaying } from "@/lib/server-address";
import { listApis, saveApi } from "./apis";
import { ownPlatform } from "./env";
import { inPlatform } from "./platform";
import { readFlags, saveServer } from "./servers";
import type { HostApiEndpoint } from "./types";

type Env = Record<string, string | undefined>;

export type SectorReport = {
  sector: string;
  saved: string[]; // systems saved now
  kept: string[]; // systems already saved, left as they are
  skipped: string[]; // systems not saved, each with its reason
  server: "deployed" | "unchanged" | "failed" | "none";
};

export type SeedOptions = {
  env?: Env;
  log?: (line: string) => void;
  /** How many times the server's save is tried while the engine is not up yet. */
  tries?: number;
  /** The wait between two tries, in ms. */
  waitMs?: number;
  sectors?: Sector[];
};

const sleep = (ms: number) => new Promise((resume) => setTimeout(resume, ms));
const said = (error: unknown) => (error instanceof Error ? error.message : String(error));
const yes = (value: string | undefined) => value === "1" || value?.toLowerCase() === "true";

/** The names seeding reads: the env file's, then the environment's over them. */
export async function seedEnv(env: Env): Promise<Record<string, string>> {
  const file = env.ONTOLOGY_SEED_ENV_FILE;
  const fromFile: Record<string, string> = file
    ? parseEnv(await readFile(file, "utf8").catch(() => ""))
    : {};
  const set = Object.entries(env).filter((entry): entry is [string, string] => !!entry[1]);
  return { ...fromFile, ...Object.fromEntries(set) };
}

/** Seeds the sectors ONTOLOGY_SEED_SECTORS names. Never throws: every outcome is a line. */
export async function seedAtStart(options: SeedOptions = {}): Promise<SectorReport[]> {
  const log = options.log ?? ((line: string) => console.log(`[seed] ${line}`));
  try {
    const env = await seedEnv(options.env ?? process.env);
    const ids = sectorList(env.ONTOLOGY_SEED_SECTORS);
    if (ids.length === 0) return [];
    if (relaying()) {
      log("this console relays to another server, which seeds its own sectors: nothing seeded.");
      return [];
    }
    let platform: string | null;
    try {
      platform = ownPlatform();
    } catch (error) {
      log(`nothing seeded: ${said(error)}`);
      return [];
    }
    if (!platform) {
      log("nothing seeded: ONTOLOGY_PLATFORM is not set, so there is no platform to seed for.");
      return [];
    }
    const known = options.sectors ?? sectors;
    const writes = yes(env.ONTOLOGY_SEED_WRITES);
    const reports: SectorReport[] = [];
    for (const id of ids) {
      const sector = known.find((s) => s.sector === id);
      if (!sector) {
        log(`${id}: no such sector (there are ${known.map((s) => s.sector).join(", ")}).`);
        continue;
      }
      reports.push(
        await inPlatform(platform, () =>
          seedSector(sector, env, writes, log, options.tries ?? 20, options.waitMs ?? 30_000),
        ),
      );
    }
    return reports;
  } catch (error) {
    log(`seeding stopped: ${said(error)}`);
    return [];
  }
}

async function seedSector(
  sector: Sector,
  env: Record<string, string>,
  writes: boolean,
  log: (line: string) => void,
  tries: number,
  waitMs: number,
): Promise<SectorReport> {
  const id = sector.sector;
  const report: SectorReport = { sector: id, saved: [], kept: [], skipped: [], server: "none" };
  const readies: Record<string, ReadyApi> = {};
  for (const item of sector.systems) {
    const ready = await load[item.system]?.();
    if (ready) readies[item.system] = ready;
  }
  const plan = planSector(sector, readies, env, writes);
  for (const skip of plan.skipped) {
    log(skipLine(id, skip));
    report.skipped.push(`${skip.system}: ${skip.why}`);
  }
  const toolsets: string[] = [];
  for (const save of plan.saves) {
    const ready = readies[save.system];
    const stored = (await listApis()).find((api) => api.name === save.body.name);
    if (stored) {
      // An admin may have changed it in the console: kept, and its toolsets as it now has them.
      const now = { name: stored.name, endpoints: stored.endpoints as HostApiEndpoint[] };
      toolsets.push(...toolsetsOf(now, ready, writes));
      report.kept.push(save.system);
      log(`${id}: ${save.body.name} is already saved, kept as it is.`);
      continue;
    }
    try {
      const saved = await saveApi(apiInput(save.body));
      toolsets.push(...save.toolsets);
      report.saved.push(save.system);
      log(`${id}: ${saved.name} saved, ${saved.tools} tools.`);
    } catch (error) {
      const why = scrub(said(error), secretsOf(save.body));
      report.skipped.push(`${save.system}: ${why}`);
      log(`${id}: ${save.system} skipped (${why}).`);
    }
  }
  if (toolsets.length === 0) {
    log(`${id}: no system is saved, so there is no server ${id} to deploy.`);
    return report;
  }

  const flags = await readFlags(id);
  const draft = draftOf(serverDraft(flags?.draft ?? null, toolsets));
  const lacking = draft.toolsets.filter((t) => !flags?.draft.toolsets.includes(t));
  if (flags?.enabled && lacking.length === 0) {
    report.server = "unchanged";
    log(`${id}: the server ${id} already serves these systems.`);
    return report;
  }
  for (let attempt = 1; ; attempt++) {
    try {
      const server = await saveServer(id, draft, true);
      report.server = "deployed";
      log(
        `${id}: server ${id} deployed, revision ${server.revision}, ` +
          `${server.tools} tools in ${server.toolsets} toolsets.`,
      );
      return report;
    } catch (error) {
      const why = said(error);
      if (attempt >= tries) {
        report.server = "failed";
        log(
          `${id}: the server ${id} was not deployed (${why}). The systems are saved: deploy it ` +
            "from the console, or restart the console to try again.",
        );
        return report;
      }
      // At an install's first start the engine is often still coming up.
      if (attempt === 1) log(`${id}: the server waits for the engine (${why}); trying again.`);
      await sleep(waitMs);
    }
  }
}
