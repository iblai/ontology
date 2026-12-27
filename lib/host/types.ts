// Every payload that crosses /api/host/*. Types only: the browser and the host both import this.
//
//   GET  /api/host/systems                    → HostSystem[]
//   POST /api/host/systems                    HostSystemInput → HostSystem
//   POST /api/host/systems/test               HostSystemInput → HostSystemTest
//   GET  /api/host/apis                       → HostApi[]
//   POST /api/host/apis                       HostApiInput → HostApi
//   POST /api/host/apis/spec                  HostSpecInput → HostSpec
//   GET  /api/host/locals                     → HostLocal[]
//   POST /api/host/locals                     HostLocalInput → HostLocal
//   GET  /api/host/locals/browse?path=        → HostFolder
//   GET  /api/host/graph                      → HostGraph
//   GET  /api/host/toolsets                   → HostToolset[]
//   GET  /api/host/servers                    → HostServer[]
//   POST /api/host/servers/preview            { slug, draft } → HostPreview
//   GET  /api/host/servers/[slug]             → HostServerDetail, 404 when there is none
//   PUT  /api/host/servers/[slug]             { draft, start } → HostServerDetail
//   POST /api/host/servers/[slug]/rollback    → HostServerDetail
//   GET  /api/host/servers/[slug]/activity    → HostServerActivity
//   GET  /api/host/activity                   → HostEvent[]
//   ANY  /api/host/ao/[...path]               → the engine's own answer (lib/ao-types.ts)
//   POST /[platform]/[slug]/mcp               the gateway, JSON-RPC 2.0
//
// Every /api/host/* call names its platform in `x-ontology-platform`, beside its ibl.ai token.
// A failure is always { error } with the status that fits; `error` is the words to show.

export type HostErrorBody = { error: string };

/* ---------- systems (engine connections) ---------- */

export type HostSystemStatus = "ingested" | "ingesting" | "compiling";

export type HostSystem = {
  name: string; // the engine's connection name, which is its database's name
  label: string; // what the admin calls it; the name when they gave none
  engine: string; // the engine's connector type, e.g. "postgresql"
  url: string; // scheme://user@host:port/database, never a password
  tables: number | null; // tables the engine read; null before the first ingest
  scoped: boolean; // the connection names schemas or a table pattern
  piiColumns: number | null;
  terms: number | null; // terms mapped to its tables
  status: HostSystemStatus;
  serve: boolean; // the runtime has a source kind for it and the host holds its password
};

// The engine names a connection after its database, so a system's name is the URL's database.
export type HostSystemInput = {
  url: string; // scheme://user:password@host:port/database?options
  scope: string[]; // "SCHEMA" or "SCHEMA.TABLE"; empty means everything
  pii: boolean; // engine switch: PII detection
  probing: boolean; // engine switch: distinct-value probing
  label?: string; // what to call it; empty keeps the database's name
};

export type HostSystemTest = {
  ok: boolean;
  message: string; // the engine's words
  ms: number;
  tables: number | null; // tables visible to the login, when the engine says
};

/* ---------- what the engine read and inferred, in one answer ---------- */

export type HostGraphTable = {
  id: string; // the engine's table id
  name: string;
  system: string; // HostSystem.name
  schema: string | null;
  columns: number | null;
};

export type HostGraphMetric = { id: string; name: string; certified: boolean; expression: string };

export type HostGraphTerm = {
  id: string;
  name: string;
  description: string;
  synonyms: string[];
  certified: boolean; // its name and its description are both certified
  tags: string[];
  tables: string[]; // ids of the tables that represent it
  metrics: HostGraphMetric[]; // its SQL attributes
  properties: number; // its column attributes
};

export type HostCompile = {
  calculated: boolean; // a semantic layer exists
  running: boolean;
  lastSuccessAt: string | null; // ISO time
  lastFailureAt: string | null;
};

export type HostGraph = {
  systems: string[]; // HostSystem names, in the engine's order
  tables: HostGraphTable[];
  foreignKeys: [string, string][]; // table ids
  terms: HostGraphTerm[];
  termLinks: [string, string][]; // term ids
  compile: HostCompile;
};

/* ---------- custom HTTP APIs ---------- */

export type HostApiMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type HostApiEndpoint = {
  name: string; // the tool's name
  method: HostApiMethod;
  path: string; // "/v3/objects/{id}"
  description: string;
  query: string[]; // query parameter names
  notes?: Record<string, string>; // what a path or query parameter means, by its name
  // Query values sent on every call and never a parameter the agent sees: Moodle's wsfunction.
  fixed?: Record<string, string>;
  // Headers sent on every call with a plain value, never a key: Accept, Kibana's kbn-xsrf.
  headers?: Record<string, string>;
};

/** How the host signs in to an API for a token, in place of an auth header. */
export type HostApiOAuth = {
  // api_key: an API key traded for a short-lived token, as Ellucian Ethos does; the key is kept
  // where a client secret is, and there is no client ID.
  // password: the resource-owner password grant, the client ID and secret sent as username and
  // password in the form, with no client header (Skyward's key and secret).
  // oauth1: no token at all: two-legged OAuth 1.0a, PLAINTEXT, a header the gateway makes on
  // every call from the client ID (the consumer key) and secret; tokenUrl is "".
  grant: "client_credentials" | "refresh_token" | "api_key" | "password" | "oauth1";
  // an address, a path on the base URL's origin ("/token"), or one under the base URL ("./token")
  tokenUrl: string;
  clientId: string;
  clientAuth: "basic" | "body"; // where the client ID and secret go
  scope: string; // may be empty
};

/** The same with its secrets, as entered: "" keeps the one the host holds. */
export type HostApiOAuthInput = HostApiOAuth & { clientSecret: string; refreshToken: string };

export type HostApiInput = {
  name: string;
  baseUrl: string;
  // "Authorization: Bearer <secret>" or "… ${NAME}"; may be empty. With oauth, a second key sent
  // beside the token on every call, in any header but Authorization (Bb-Api-Subscription-Key).
  authHeader: string;
  // "wstoken=<secret>" or "wstoken=${NAME}": the key as a query parameter on every call, in place
  // of a header and of OAuth (Moodle). Never a parameter the agent sees.
  authQuery?: string;
  endpoints: HostApiEndpoint[];
  oauth?: HostApiOAuthInput;
};

export type HostApi = {
  name: string;
  baseUrl: string;
  authHeader: string; // with ${NAME} where the secret was
  authQuery?: string; // the same: "wstoken=${NAME}"
  endpoints: HostApiEndpoint[];
  tools: number;
  oauth?: HostApiOAuth;
};

/** What Fetch Spec asks with: the document's address, and how the API signs in. */
export type HostSpecInput = {
  url: string;
  baseUrl: string;
  authHeader: string;
  oauth?: HostApiOAuthInput;
};

export type HostSpec = {
  title: string;
  endpoints: HostApiEndpoint[];
  withoutAuth?: string; // why the request with the auth header failed, when it came without it
  left?: { operations: number; parameters: number }; // what a tool cannot carry, left out
};

/* ---------- filesystems (local://) ---------- */

export type HostLocalInput = {
  name: string; // names the toolset <name>-files and its four tools
  url: string; // local:///absolute/path, a folder or one file
};

export type HostLocal = { name: string; url: string };

export type HostFolderEntry = {
  name: string;
  dir: boolean;
  size: number; // bytes; 0 for a folder
  modified: string; // ISO time
};

/** One folder under ONTOLOGY_LOCAL_ROOT, as the file picker shows it. */
export type HostFolder = {
  root: string; // the root's real path: nothing above it is shown
  path: string; // the folder listed
  parent: string | null; // null at the root
  entries: HostFolderEntry[]; // folders first, then by name
  truncated: boolean; // it holds more than were listed
};

/* ---------- toolsets the host can offer ---------- */

export type HostTool = { name: string; sig: string; note?: string };

export type HostToolsetKind = "terms" | "raw" | "api" | "semantic" | "actions" | "files";

export type HostToolset = {
  name: string;
  summary: string;
  tools: HostTool[];
  defaultOn: boolean;
  risk?: "writes" | "unrestricted";
  kind: HostToolsetKind;
};

/* ---------- MCP servers ---------- */

export type HostAuth = {
  platform: boolean; // ibl.ai tokens and API keys, checked by the gateway
  entra?: { tenant: string; audience: string };
  google?: { audience: string };
  oidc?: { issuer: string; audience: string };
};

export type HostServerDraft = {
  toolsets: string[];
  auth: HostAuth;
  origins: string[];
  hosts: string[];
};

export type HostRevision = {
  n: number; // 1 for the first save
  id: string; // the twelve hex characters of the config's loaded- mark
  at: string; // ISO time
  tools: number;
  toolsets: number;
  bytes: number;
};

export type HostServer = {
  slug: string;
  revision: number; // the current revision's n; 0 when nothing was saved
  enabled: boolean; // deployed: the runtime should be up
  running: boolean; // the runtime process answers
  toolsets: number;
  tools: number;
  bytes: number; // size of tools.yaml
  port: number | null;
  deployedAt: string | null; // ISO time of the last deploy
  calls24h: number;
  top: string | null; // most called tool in the last 24 h
  draft: HostServerDraft; // what the builder last saved
};

export type HostServerDetail = HostServer & {
  yaml: string; // tools.yaml as written
  revisions: HostRevision[]; // newest first
};

export type HostPreview = { yaml: string; tools: number; toolsets: number };

/* ---------- what the gateway saw ---------- */

export type HostCall = {
  at: string; // ISO time
  tool: string;
  agent: string; // the label the agent's connection carries, or "—"
  user: string; // the ibl.ai username behind a session, or "—"
  session: string; // "—" until the platform sends one
  status: "ok" | "error";
  ms: number;
};

export type HostServerActivity = {
  calls: HostCall[]; // newest first
  log: string[]; // runtime log tail, oldest first, "HH:MM:SS LEVEL  text"
  calls24h: number;
  top: string | null;
  spark: { calls: number[]; top: number[] }; // 16 hourly buckets, oldest first
  byAgent: Record<string, number>; // calls in the last 24 h per agent label
};

export type HostEvent = {
  tag: "deploy" | "certify" | "compile" | "agent";
  tone: "green" | "blue" | "gray";
  text: string;
  at: string; // ISO time
  source: "TB" | "AO" | "IBL";
};

/* ---------- whether a server answers ---------- */

/** GET /api/host/health: a server answers here. */
export type HostHealth = { ok: true };

/** GET /api/host/platform: the one platform this server serves, or null for any. */
export type HostPlatform = { platform: string | null };

/* ---------- the gateway's tools, as an MCP client sees them ---------- */

export type McpTool = {
  name: string;
  description?: string;
  inputSchema: { type: "object"; properties?: Record<string, unknown>; required?: string[] };
};

export type McpToolResult = {
  content: { type: "text"; text: string }[];
  isError?: boolean;
};
