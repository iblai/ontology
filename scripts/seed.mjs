// Adds ready-made systems to a running deployment, so they show under Systems beside the rest
// without anyone filling a form. It sends each one to the console's own save call, which checks
// it, signs in once and writes it exactly as a save from the form does.
//
//   node scripts/seed.mjs systems.json            add or replace every system in the file
//   node scripts/seed.mjs systems.json --dry      say what would be sent, with no secret shown
//
// The deployment comes from the environment, never from the file:
//   ONTOLOGY_URL        the console's address, e.g. https://ontology.school.edu
//   ONTOLOGY_PLATFORM   the platform key the systems belong to
//   ONTOLOGY_TOKEN      the session token (dm_token) of a signed-in admin of that platform
//
// Which token works: only a signed-in person's session token. The console's management calls
// (lib/host/guard.ts) take "Authorization: Token <dm_token>" and nothing else; a platform API key
// is refused there under every scheme (401), though an agent may use one on a server's /mcp. An
// admin gets the session token by signing in to the console: it is dm_token in the browser's
// localStorage for the console's origin. It expires, so it suits a run by hand, never a cron or
// an unattended install: those seed at the server's start instead (ONTOLOGY_SEED_SECTORS,
// lib/host/seed-start.ts), in-process, with no token at all.
//
// The file is a list. Each item names a system in lib/library/ and gives what its vendor issued;
// a value written "${NAME}" is read from the environment variable NAME, so no secret is kept in
// the file:
//   { "system": "clever", "key": "${CLEVER_TOKEN}" }
//   { "system": "ellucian-colleague", "clientSecret": "${ETHOS_API_KEY}" }
//   { "system": "brightspace", "baseUrl": "https://school.brightspace.com",
//     "clientId": "…", "clientSecret": "${D2L_SECRET}", "refreshToken": "${D2L_REFRESH}" }
//   { "system": "moodle", "baseUrl": "https://moodle.school.edu", "key": "${MOODLE_TOKEN}" }
//   { "system": "raisers-edge-nxt", "clientId": "…", "clientSecret": "${SKY_SECRET}",
//     "refreshToken": "${SKY_REFRESH}", "key": "${SKY_SUBSCRIPTION_KEY}" }
// "key" is the key a header or query parameter carries; beside OAuth, the second key's header.
// Optional on any item: "name" (the system's name in the deployment, its id otherwise),
// "tokenUrl" and "scope" (when each customer has their own), "only" (tool names to keep).
//
// A sector instead of a file: the systems of seeds/<sector>.json and one MCP server named after
// the sector with their toolsets, saved and deployed through the console's own server save.
//   node scripts/seed.mjs --list                         every sector and its systems
//   node scripts/seed.mjs --sector higher-education      save what has credentials, then the server
//   node scripts/seed.mjs --sector k-12 --dry            what would be sent, with no secret shown
//   node scripts/seed.mjs --sector enterprise --writes   the servers get each system's writes too
// A system whose ${NAME}s are not all set is skipped with a line saying which to set; systems
// that take no key always seed. docs/sectors/ lists each sector's names.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  filled,
  planSector,
  placeholders,
  requestOf,
  scrub,
  secretsOf,
  serverDraft,
  shown,
  skipLine,
} from "../lib/sectors/core.mjs";

export { filled, requestOf };

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const dry = args.includes("--dry");
const writes = args.includes("--writes");
const list = args.includes("--list");
const sectorAt = args.indexOf("--sector");
const sectorId = sectorAt >= 0 ? args[sectorAt + 1] : undefined;
// The file is the first word that is no flag and not the sector's name.
export const fileOf = (words) => {
  const at = words.indexOf("--sector");
  return words.find((word, i) => !word.startsWith("--") && !(at >= 0 && i === at + 1));
};
const file = fileOf(args);

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const readJson = async (at, missing) =>
  JSON.parse(
    await readFile(at, "utf8").catch(() => {
      throw new Error(missing);
    }),
  );

/** A ready-made system's definition in lib/library/. */
const readyOf = (id) =>
  readJson(
    path.join(root, "lib", "library", `${id}.json`),
    `${id}: no such system in lib/library/.`,
  );

/** Every sector of seeds/, by id. */
export async function sectors(dir = path.join(root, "seeds")) {
  const names = (await readdir(dir)).filter((name) => name.endsWith(".json")).sort();
  return Promise.all(names.map((name) => readJson(path.join(dir, name), name)));
}

// One call of the console's API, as the console makes it.
async function call(method, route, body) {
  const { ONTOLOGY_URL: url, ONTOLOGY_PLATFORM: platform, ONTOLOGY_TOKEN: token } = process.env;
  const answer = await fetch(`${url.replace(/\/+$/, "")}${route}`, {
    method,
    headers: {
      "content-type": "application/json",
      authorization: `Token ${token}`,
      "x-ontology-platform": platform,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(120_000),
  });
  const said = await answer.text();
  return { status: answer.status, ok: answer.ok, said };
}

function needDeployment() {
  const { ONTOLOGY_URL: url, ONTOLOGY_PLATFORM: platform, ONTOLOGY_TOKEN: token } = process.env;
  if (!dry && !(url && platform && token)) {
    stop("Set ONTOLOGY_URL, ONTOLOGY_PLATFORM and ONTOLOGY_TOKEN.");
  }
}

async function listSectors() {
  for (const sector of await sectors()) {
    console.log(`${sector.sector}: ${sector.name}. MCP server "${sector.sector}".`);
    for (const item of sector.systems) {
      const names = placeholders(item);
      console.log(`  ${item.system.padEnd(22)} ${names.length ? names.join(" ") : "(no key)"}`);
    }
  }
}

async function seedSector(id) {
  const sector = (await sectors()).find((s) => s.sector === id);
  if (!sector) stop(`There is no sector ${id}: node scripts/seed.mjs --list names them.`);
  needDeployment();
  const readies = {};
  for (const item of sector.systems) {
    readies[item.system] = await readyOf(item.system).catch(() => undefined);
  }
  const { saves, skipped } = planSector(sector, readies, process.env, writes);
  for (const skip of skipped) console.log(skipLine(id, skip));
  let failed = 0;
  const toolsets = [];
  for (const save of saves) {
    if (dry) {
      console.log(JSON.stringify(shown(save.body)));
      toolsets.push(...save.toolsets);
      continue;
    }
    const answer = await call("POST", "/api/host/apis", save.body);
    if (!answer.ok) {
      failed += 1;
      const said = scrub(answer.said.slice(0, 300), secretsOf(save.body));
      console.error(`${id}: ${save.system} was not saved: ${answer.status} ${said}`);
      continue;
    }
    console.log(`${id}: ${save.body.name} saved, ${JSON.parse(answer.said).tools} tools.`);
    toolsets.push(...save.toolsets);
  }
  if (toolsets.length === 0) {
    console.log(`${id}: no system was saved, so the server ${id} was left as it is.`);
    if (failed) process.exit(1);
    return;
  }
  const route = `/api/host/servers/${id}`;
  let existing = null;
  if (!dry) {
    const now = await call("GET", route);
    if (now.ok) existing = JSON.parse(now.said).draft ?? null;
    else if (now.status !== 404)
      stop(`${id}: the server could not be read: ${now.status} ${now.said.slice(0, 300)}`);
  }
  const body = { draft: serverDraft(existing, toolsets), start: true };
  if (dry) {
    console.log(`PUT ${route} ${JSON.stringify(body)}`);
    return;
  }
  const saved = await call("PUT", route, body);
  if (!saved.ok)
    stop(`${id}: the server was not deployed: ${saved.status} ${saved.said.slice(0, 300)}`);
  const server = JSON.parse(saved.said);
  console.log(
    `${id}: server ${id} deployed, revision ${server.revision}, ${server.tools} tools in ${server.toolsets} toolsets.`,
  );
  if (failed) process.exit(1);
}

async function main() {
  if (list) return listSectors();
  if (sectorAt >= 0) {
    if (!sectorId || sectorId.startsWith("--")) stop("--sector needs a sector: see --list.");
    return seedSector(sectorId);
  }
  if (!file) {
    stop(
      "Usage: node scripts/seed.mjs systems.json [--dry] | --sector <sector> [--dry] [--writes] | --list",
    );
  }
  const items = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(items)) stop(`${file} is not a list of systems.`);
  const { ONTOLOGY_URL: url, ONTOLOGY_PLATFORM: platform, ONTOLOGY_TOKEN: token } = process.env;
  if (!dry && !(url && platform && token)) {
    stop("Set ONTOLOGY_URL, ONTOLOGY_PLATFORM and ONTOLOGY_TOKEN.");
  }
  let failed = 0;
  for (const item of items) {
    try {
      const at = path.join(root, "lib", "library", `${item.system}.json`);
      const ready = JSON.parse(
        await readFile(at, "utf8").catch(() => {
          throw new Error(`${item.system}: no such system in lib/library/.`);
        }),
      );
      const body = requestOf(item, ready, process.env);
      if (dry) {
        console.log(JSON.stringify(shown(body)));
        continue;
      }
      const answer = await fetch(`${url.replace(/\/+$/, "")}/api/host/apis`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Token ${token}`,
          "x-ontology-platform": platform,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120_000),
      });
      const said = await answer.text();
      if (!answer.ok) throw new Error(`${item.system}: ${answer.status} ${said.slice(0, 300)}`);
      console.log(`${body.name}: added, ${JSON.parse(said).tools} tools.`);
    } catch (error) {
      failed += 1;
      console.error(error.message);
    }
  }
  if (failed) process.exit(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
