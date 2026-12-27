// What seeding a ready-made system or a sector means, with no file, network or process in it:
// scripts/seed.mjs (over HTTP, as the console's save) and lib/host/seed-start.ts (in-process, at
// the server's start) both build their requests here, so the two can never disagree.
//
// A sector (seeds/<sector>.json) is a list of seed items, one per system, and one MCP server
// named after the sector. An item is what a systems.json item is: the system's library id and
// what its vendor issued, each value a customer has written "${NAME}", read from the
// environment. A system whose names are not all set is skipped, never an error.

/** The environment variable names a seed item reads, in order, each once. */
export function placeholders(item) {
  const names = [];
  for (const value of Object.values(item)) {
    if (typeof value !== "string") continue;
    for (const [, name] of value.matchAll(/\$\{([A-Z][A-Z0-9_]*)\}/g)) {
      if (!names.includes(name)) names.push(name);
    }
  }
  return names;
}

/** The names of `item` that `env` does not set (an empty value is not set). */
export const missingFrom = (item, env) => placeholders(item).filter((name) => !env[name]);

// A value with every ${NAME} read from the environment; a name that is not set stops the run.
export function filled(value, env, where) {
  return String(value ?? "").replace(/\$\{([A-Z][A-Z0-9_]*)\}/g, (_, name) => {
    if (!env[name]) throw new Error(`${where}: the environment variable ${name} is not set.`);
    return env[name];
  });
}

// A tool's name as a save from the form gives it: behind the system's own name.
const toolName = (api, endpoint) => `${api.replaceAll("-", "_")}_${endpoint}`.slice(0, 64);

/** The prefix of a system's environment variables: its id, upper case, - as _. */
export const envPrefix = (id) => id.toUpperCase().replaceAll("-", "_");

/**
 * The seed item a sector lists for a ready-made system: every value a customer has of their own
 * as a ${NAME}. The address and the token address only when the definition has none, the client
 * ID beside a secret, the refresh token for that grant, the key for a header or query sign-in or
 * a second key. A system that takes no key asks for nothing.
 */
export function seedItemOf(ready) {
  const env = envPrefix(ready.id);
  const item = { system: ready.id };
  if (!ready.baseUrl) item.baseUrl = `\${${env}_BASE_URL}`;
  if ("oauth" in ready.auth) {
    const { grant, tokenUrl, header } = ready.auth.oauth;
    if (!tokenUrl && grant !== "oauth1") item.tokenUrl = `\${${env}_TOKEN_URL}`;
    if (grant !== "api_key") item.clientId = `\${${env}_CLIENT_ID}`;
    item.clientSecret = `\${${env}_SECRET}`;
    if (grant === "refresh_token") item.refreshToken = `\${${env}_REFRESH_TOKEN}`;
    if (header) item.key = `\${${env}_KEY}`;
  } else if (ready.auth.query || ready.auth.header) {
    item.key = `\${${env}_KEY}`;
  }
  return item;
}

/** What the console's save call takes for one item of a seed file. */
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

/** The same request with every secret hidden, for --dry and for what a run prints. */
export const shown = (body) => ({
  ...body,
  authHeader: body.authHeader ? body.authHeader.replace(/(:\s*(?:\S+\s+)?).*/, "$1…") : "",
  ...(body.authQuery ? { authQuery: body.authQuery.replace(/=.*/, "=…") } : {}),
  ...(body.oauth
    ? { oauth: { ...body.oauth, clientSecret: "…", refreshToken: body.oauth.refreshToken && "…" } }
    : {}),
  endpoints: body.endpoints.length,
});

/** The secret values a request carries, so a message can be cleared of them. */
export function secretsOf(body) {
  const found = [];
  const afterColon = (header) => header.slice(header.indexOf(":") + 1).trim();
  if (body.authHeader) {
    const value = afterColon(body.authHeader);
    found.push(value, value.replace(/^\S+\s+/, ""));
  }
  if (body.authQuery) found.push(body.authQuery.slice(body.authQuery.indexOf("=") + 1));
  if (body.oauth) found.push(body.oauth.clientSecret, body.oauth.refreshToken);
  return found.filter((value) => typeof value === "string" && value.length >= 4);
}

/** A message with each secret replaced by "…". */
export function scrub(message, secrets) {
  let text = String(message);
  for (const secret of [...secrets].sort((a, b) => b.length - a.length)) {
    text = text.replaceAll(secret, "…");
  }
  return text;
}

/**
 * The toolsets a saved system gives its sector's server: `<name>-reads` when it has a GET, and
 * `<name>-writes` when writes are asked for, or when every other tool of it only asks a question
 * (a search sent as a POST, which its definition lists in `ask`). The gateway still treats
 * `<name>-writes` as writing: only an admin, or a grant that names it, reaches it.
 */
export function toolsetsOf(body, ready, writes = false) {
  const prefix = `${body.name.replaceAll("-", "_")}_`;
  const short = (endpoint) => endpoint.name.slice(prefix.length);
  const gets = body.endpoints.filter((e) => e.method === "GET");
  const others = body.endpoints.filter((e) => e.method !== "GET");
  const asks = new Set(ready.ask ?? []);
  const sets = [];
  if (gets.length) sets.push(`${body.name}-reads`);
  if (others.length && (writes || others.every((e) => asks.has(short(e))))) {
    sets.push(`${body.name}-writes`);
  }
  return sets;
}

/**
 * The plan for one sector: the request of each system whose names are all set, and the systems
 * skipped with the names they lack. `readies` maps a library id to its definition; an id with
 * none is skipped too, so a sector file never stops a run.
 */
export function planSector(sector, readies, env, writes = false) {
  const saves = [];
  const skipped = [];
  for (const item of sector.systems) {
    const ready = readies[item.system];
    if (!ready) {
      skipped.push({ system: item.system, why: "no such system in lib/library/" });
      continue;
    }
    const missing = missingFrom(item, env);
    if (missing.length) {
      skipped.push({ system: item.system, why: `set ${missing.join(", ")}`, missing });
      continue;
    }
    try {
      const body = requestOf(item, ready, env);
      saves.push({ system: item.system, body, toolsets: toolsetsOf(body, ready, writes) });
    } catch (error) {
      skipped.push({ system: item.system, why: error.message });
    }
  }
  return { saves, skipped };
}

/** One line for a skipped system, the same from the script and from the server's start. */
export const skipLine = (sector, skip) => `${sector}: ${skip.system} skipped (${skip.why}).`;

/**
 * The draft the sector's server is saved with: a new server answers ibl.ai's platform tokens
 * (as a server made in the console does), with no extra origins or hosts; a server already there
 * keeps its sign-in, origins and hosts and every toolset it has, and gains the ones given.
 */
export function serverDraft(existing, toolsets) {
  const kept = existing?.toolsets ?? [];
  return {
    toolsets: [...kept, ...toolsets.filter((t) => !kept.includes(t))],
    auth: existing?.auth ?? { platform: true },
    origins: existing?.origins ?? [],
    hosts: existing?.hosts ?? [],
  };
}

/** A list of sectors as an admin writes it: commas or spaces, "" for none. */
export const sectorList = (text) =>
  String(text ?? "")
    .split(/[\s,]+/)
    .map((word) => word.trim().toLowerCase())
    .filter(Boolean);

/** KEY=value lines as an env file has them: # comments, blank lines, optional quotes. */
export function parseEnv(text) {
  const out = {};
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    let value = match[2].trim();
    if (value.length >= 2 && /^(["']).*\1$/.test(value)) value = value.slice(1, -1);
    out[match[1]] = value;
  }
  return out;
}
