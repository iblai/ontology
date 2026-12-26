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
//   ONTOLOGY_TOKEN      an ibl.ai token of an admin of that platform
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

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const dry = args.includes("--dry");
const file = args.find((arg) => !arg.startsWith("--"));

const stop = (message) => {
  console.error(message);
  process.exit(1);
};

// A value with every ${NAME} read from the environment; a name that is not set stops the run.
export function filled(value, env, where) {
  return String(value ?? "").replace(/\$\{([A-Z][A-Z0-9_]*)\}/g, (_, name) => {
    if (!env[name]) throw new Error(`${where}: the environment variable ${name} is not set.`);
    return env[name];
  });
}

// A tool's name as a save from the form gives it: behind the system's own name.
const toolName = (api, endpoint) => `${api.replaceAll("-", "_")}_${endpoint}`.slice(0, 64);

/** What the console's save call takes for one item of the file. */
export function requestOf(item, ready, env) {
  const where = item.system;
  const name = item.name ?? ready.id;
  const baseUrl = filled(item.baseUrl ?? ready.baseUrl, env, where).replace(/\/+$/, "");
  if (!baseUrl) throw new Error(`${where}: give a baseUrl, like ${ready.example}.`);
  const kept = item.only
    ? ready.endpoints.filter((e) => item.only.includes(e.name))
    : ready.endpoints;
  if (kept.length === 0) throw new Error(`${where}: "only" keeps no tool.`);
  const body = {
    name,
    baseUrl,
    authHeader: "",
    endpoints: kept.map((endpoint) => ({ ...endpoint, name: toolName(name, endpoint.name) })),
  };
  if ("oauth" in ready.auth) {
    const { grant, clientAuth, scope, header } = ready.auth.oauth;
    // OAuth 1.0a signs each call and asks for no token: it has no token address.
    const tokenUrl =
      grant === "oauth1" ? "" : filled(item.tokenUrl ?? ready.auth.oauth.tokenUrl, env, where);
    if (!tokenUrl && grant !== "oauth1") throw new Error(`${where}: give a tokenUrl.`);
    body.oauth = {
      grant,
      clientAuth,
      tokenUrl,
      clientId: filled(item.clientId, env, where),
      scope: filled(item.scope ?? scope, env, where),
      clientSecret: filled(item.clientSecret, env, where),
      refreshToken: filled(item.refreshToken, env, where),
    };
    if (!body.oauth.clientSecret) throw new Error(`${where}: give a clientSecret.`);
    if (grant !== "api_key" && !body.oauth.clientId) throw new Error(`${where}: give a clientId.`);
    if (grant === "refresh_token" && !body.oauth.refreshToken) {
      throw new Error(`${where}: give a refreshToken.`);
    }
    if (header) {
      // A second key beside the token, in a header of its own (Bb-Api-Subscription-Key).
      const key = filled(item.key, env, where);
      if (!key) throw new Error(`${where}: give a key, sent as ${header.trim()}`);
      body.authHeader = `${header}${key}`;
    }
  } else if ("query" in ready.auth) {
    const key = filled(item.key, env, where);
    if (!key) throw new Error(`${where}: give a key.`);
    body.authQuery = `${ready.auth.query}=${key}`;
  } else if (ready.auth.header) {
    const key = filled(item.key, env, where);
    if (!key) throw new Error(`${where}: give a key.`);
    body.authHeader = `${ready.auth.header}${key}`;
  }
  return body;
}

// The same request with every secret hidden, for --dry and for what a run prints.
const shown = (body) => ({
  ...body,
  authHeader: body.authHeader ? body.authHeader.replace(/(:\s*(?:\S+\s+)?).*/, "$1…") : "",
  ...(body.authQuery ? { authQuery: body.authQuery.replace(/=.*/, "=…") } : {}),
  ...(body.oauth
    ? { oauth: { ...body.oauth, clientSecret: "…", refreshToken: body.oauth.refreshToken && "…" } }
    : {}),
  endpoints: body.endpoints.length,
});

async function main() {
  if (!file) stop("Usage: node scripts/seed.mjs systems.json [--dry]");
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
