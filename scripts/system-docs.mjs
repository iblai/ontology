// Writes the how-to for each ready-made system, docs/systems/<id>.md, and their index.
// A how-to is built from two places so that it cannot drift from what the console serves:
// the tools come from lib/library/<id>.json (what scripts/library.mjs built), and everything a
// person had to find out (what the customer provides, how sign-in works, what was checked and
// how) comes from scripts/library/notes/<id>.md. A system with notes and no definition gets a
// page too, saying why it has no tools yet.
//
//   node scripts/system-docs.mjs            write every page
//   node scripts/system-docs.mjs --check    fail when a page on disk differs from what is built

import { existsSync } from "node:fs";
import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const libDir = path.join(root, "lib", "library");
const notesDir = path.join(root, "scripts", "library", "notes");
const outDir = path.join(root, "docs", "systems");
const check = process.argv.includes("--check");

const SECTIONS = [
  "What the customer provides",
  "How sign-in works",
  "Quirks",
  "What was verified and how",
  "Not verified",
  "Free test access",
  "Host support needed",
];

/** How far a system was checked, as its notes' `Verified:` line names it. */
export const VERIFIED = {
  "live-all": "Live, every tool",
  "live-partly": "Live, partly",
  sources: "Vendor sources only",
};
const VERIFIED_SAYS = {
  "live-all": "every tool was called against a live system and answered",
  "live-partly":
    "some tools were called against a live system and answered; the others stand on the vendor's documents",
  sources:
    "built from the vendor's own documents; no tool has returned data from a live system yet",
};

const read = (file) => readFile(file, "utf8").catch(() => null);
const cell = (text) => String(text).replaceAll("|", "\\|").replaceAll("\n", " ");

/** A notes file as its title, the prose before the first section, and each section's body. */
export function notesOf(text) {
  const parts = { title: "", lead: "", verified: "", sections: {} };
  if (!text) return parts;
  let at = "lead";
  const lines = { lead: [] };
  for (const line of text.split("\n")) {
    const h1 = /^# (.+)$/.exec(line);
    const h2 = /^## (.+)$/.exec(line);
    if (h1 && !parts.title) parts.title = h1[1].trim();
    else if (h2) lines[(at = h2[1].trim())] = [];
    else lines[at].push(line);
  }
  // "Verified: live-all", the one line that says how far the system was checked.
  const said = lines.lead.find((line) => line.startsWith("Verified: "));
  if (said) {
    parts.verified = said.slice("Verified: ".length).trim();
    if (!VERIFIED[parts.verified]) throw new Error(`${parts.title}: unknown "${said}".`);
  }
  parts.lead = lines.lead
    .filter((line) => line !== said)
    .join("\n")
    .trim();
  for (const [name, body] of Object.entries(lines)) {
    if (name !== "lead") parts.sections[name] = body.join("\n").trim();
  }
  return parts;
}

// What a seed file's item looks like for this system: the fields its sign-in takes.
function seedItem(api) {
  const item = { system: api.id };
  const env = api.id.toUpperCase().replaceAll("-", "_");
  if (!api.baseUrl) item.baseUrl = api.example;
  if ("oauth" in api.auth) {
    const { grant, tokenUrl, tokenExample, header } = api.auth.oauth;
    // OAuth 1.0a asks for no token, so it has no token address to give.
    if (!tokenUrl && grant !== "oauth1") item.tokenUrl = tokenExample ?? "https://…/token";
    if (grant !== "api_key") item.clientId = "…";
    item.clientSecret = `\${${env}_SECRET}`;
    if (grant === "refresh_token") item.refreshToken = `\${${env}_REFRESH_TOKEN}`;
    if (header) item.key = `\${${env}_KEY}`;
  } else if (api.auth.query || api.auth.header) {
    item.key = `\${${env}_KEY}`;
  }
  return item;
}

const signIn = (api) => {
  if ("query" in api.auth) {
    return (
      `The key as a query parameter on every call: \`${api.auth.query}=<key>\`. The server adds it ` +
      "from its own secrets; it is never a tool parameter, so an agent never sees it."
    );
  }
  if (!("oauth" in api.auth)) {
    return api.auth.header
      ? `One fixed header on every call: \`${api.auth.header}<key>\`.`
      : "The API takes no key.";
  }
  const { grant, tokenUrl, clientAuth, header } = api.auth.oauth;
  const beside = header
    ? ` Every call also carries a second key, \`${header}<key>\`, from the server's secrets.`
    : "";
  if (grant === "oauth1") {
    return (
      "Two-legged OAuth 1.0a with the PLAINTEXT signature: the server signs every call itself " +
      "from the consumer key and secret, with a fresh nonce and timestamp, and asks for no token; " +
      `an agent never sees the key or the secret.${beside}`
    );
  }
  const how = {
    client_credentials: "OAuth 2.0 client credentials",
    refresh_token: "OAuth 2.0 with a refresh token the server keeps and renews",
    api_key: "an API key traded for a short-lived token",
    password: "OAuth 2.0 password grant, the key and secret as username and password",
  }[grant];
  const where =
    {
      api_key: "the key as a bearer to the token address",
      password: "username and password in the form body, no client header",
    }[grant] ?? `client details in the ${clientAuth === "basic" ? "Basic header" : "form body"}`;
  const address = tokenUrl.startsWith("./")
    ? `\`${tokenUrl}\`, under the system's own address`
    : `\`${tokenUrl || "the customer's own"}\``;
  return `${how}; token address ${address}; ${where}. The server signs in itself and renews the token; an agent never sees it.${beside}`;
};

// A tool's name in a deployment, as lib/library/types.ts toolName makes it.
const toolName = (api, endpoint) => `${api.replaceAll("-", "_")}_${endpoint}`.slice(0, 64);
const BODIES = ["POST", "PUT", "PATCH"]; // lib/host/openapi.ts: the methods a JSON body goes with
const places = (p) => [...new Set([...p.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]))];
const envOf = (id) => id.toUpperCase().replace(/[^A-Z0-9]/g, "_"); // lib/host/files.ts envName

/** Each parameter a tool takes, as lib/host/apis.ts builds it: path, then query, then body. */
export function paramsOf(e) {
  const said = (n) => (e.notes && Object.hasOwn(e.notes, n) ? e.notes[n] : "");
  return [
    ...places(e.path).map((name) => ({ name, at: "path", required: true, note: said(name) })),
    ...e.query.map((name) => ({ name, at: "query", required: false, note: said(name) })),
    ...(BODIES.includes(e.method)
      ? [
          {
            name: "body",
            at: "body",
            required: true,
            note: "The JSON body to send, as one object.",
          },
        ]
      : []),
  ];
}

/** Whether a tool reads or writes: a GET reads, and so does a POST the definition marks a question. */
export const readsOf = (api, e) => e.method === "GET" || (api.ask ?? []).includes(e.name);

// The fields the HTTP API form shows for this sign-in, as app/(app)/systems/page.tsx draws them,
// each with what it holds and where a secret is kept once saved (lib/host/apis.ts, files.ts).
function formFields(api) {
  const env = envOf(api.id);
  const file = "the platform's env file on the server (mode 0600)";
  if ("query" in api.auth) {
    return [
      `**Upstream Auth**, set to **Query** and filled with \`${api.auth.query}=\`: add the key after the \`=\`. On save the key goes to ${file} as \`${env}_API_KEY\`; the stored definition keeps only \`${api.auth.query}=\${${env}_API_KEY}\`.`,
    ];
  }
  if (!("oauth" in api.auth)) {
    if (!api.auth.header) return ["**Upstream Auth Header** stays empty: the API takes no key."];
    return [
      `**Upstream Auth Header**, filled with \`${api.auth.header}\`: add the key after it. On save the key goes to ${file} as \`${env}_API_KEY\`; the stored definition keeps only \`${api.auth.header}\${${env}_API_KEY}\`.`,
    ];
  }
  const { grant, tokenUrl, tokenExample, scope, clientAuth, header } = api.auth.oauth;
  const label = {
    client_credentials: "Client credentials",
    refresh_token: "Refresh token",
    api_key: "API key traded for a token",
    password: "Password grant",
    oauth1: "OAuth 1.0a, signed per call",
  }[grant];
  const secretAt = (what) =>
    `${what} goes to ${file} as \`${env}_OAUTH_CLIENT_SECRET\`, which only the gateway reads, never the tool runtime`;
  const out = [`**Upstream Auth** set to **OAuth**, **Sign-in** set to **${label}**.`];
  if (grant !== "oauth1") {
    out.push(
      tokenUrl
        ? `**Token URL**, filled with \`${tokenUrl}\`.`
        : `**Token URL**: the customer's own, of the shape \`${tokenExample ?? "https://…/token"}\`.`,
    );
  }
  if (grant === "api_key") out.push(`**API Key**: the key the vendor issued; ${secretAt("it")}.`);
  else if (grant === "password") {
    out.push("**Username**: the vendor's key (kept in the definition; it is not a secret).");
    out.push(`**Password**: the vendor's secret; ${secretAt("it")}.`);
    out.push(`**Scope (optional)**${scope ? `, filled with \`${scope}\`` : ""}.`);
  } else if (grant === "oauth1") {
    out.push("**Consumer Key**: kept in the definition; it is not a secret.");
    out.push(`**Consumer Secret**: ${secretAt("it")}.`);
  } else {
    out.push("**Client ID**: kept in the definition; it is not a secret.");
    out.push(`**Client Secret**: ${secretAt("it")}.`);
    out.push(`**Scope (optional)**${scope ? `, filled with \`${scope}\`` : ""}.`);
    out.push(
      grant === "refresh_token"
        ? `**Refresh Token**: required; it goes to ${file} as \`${env}_OAUTH_REFRESH_TOKEN\`, read by the gateway alone, which renews it.`
        : "**Refresh Token (optional)**: left empty for this sign-in.",
    );
    out.push(
      `**Credentials in the body** ${clientAuth === "body" ? "ticked: the client ID and secret go in the form body" : "unticked: the client ID and secret go in a Basic header"}.`,
    );
  }
  out.push(
    header
      ? `**Second Key Header**, filled with \`${header}\`: add the key after it. It goes to ${file} as \`${env}_API_KEY\`.`
      : "**Second Key Header (optional)**: left empty.",
  );
  return out;
}

const parseExample = (body) => {
  if (!body) return null;
  const line = (k) => new RegExp(`^- ${k}: (.+)$`, "m").exec(body)?.[1].trim();
  const tool = line("Tool")?.replace(/^`|`$/g, "");
  const args = line("Arguments")?.replace(/^`|`$/g, "");
  return tool
    ? { tool, args: args ? JSON.parse(args) : {}, answered: line("Answered") ?? "" }
    : null;
};

/** The example call: the notes' recorded one, else the first read that needs the fewest values. */
export function exampleOf(api, notes) {
  const given = parseExample(notes.sections["Example call"]);
  if (given) {
    const e = api.endpoints.find((x) => x.name === given.tool);
    if (!e)
      throw new Error(`${api.id}: the example's tool ${given.tool} is not in the definition.`);
    const names = new Set(paramsOf(e).map((p) => p.name));
    for (const k of Object.keys(given.args)) {
      if (!names.has(k)) throw new Error(`${api.id}: ${given.tool} takes no parameter ${k}.`);
    }
    return { e, args: given.args, answered: given.answered };
  }
  const reads = api.endpoints.filter((e) => readsOf(api, e) && e.method === "GET");
  const pool = reads.length ? reads : api.endpoints;
  const e = [...pool].sort((a, b) => places(a.path).length - places(b.path).length)[0];
  const args = Object.fromEntries(places(e.path).map((n) => [n, `<${n}>`]));
  if (BODIES.includes(e.method)) args.body = {};
  return { e, args, answered: "" };
}

/** How any MCP client reaches the system's server, with each client's own config. */
export function clientsSection(api, shots = {}) {
  const slug = api.id;
  const url = `https://ontology.school.edu/<platform>/${slug}/mcp`;
  const header = "Authorization: Api-Token <ibl.ai platform token>";
  const json = (v) => ["```json", JSON.stringify(v, null, 2), "```"];
  const out = [
    "## Connect it to Claude, ChatGPT, Gemini and other clients",
    "",
    `Once ${api.name}'s tools are in a deployed server (here named \`${slug}\`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:`,
    "",
    `- **Endpoint:** \`https://<your-ontology-host>/<platform>/${slug}/mcp\`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.`,
    `- **Header:** \`${header}\`. The gateway also takes \`Token <token>\`, and \`Bearer <token>\`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.`,
    "- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.",
    "- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.",
    `- **What the client sees:** the tools named \`${toolName(api.id, api.endpoints[0].name)}\` and so on, only those in the toolsets the key reaches.`,
    "",
    "The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Keep the key in an environment variable where the client allows it.",
    "",
  ];
  if (shots.opencode) {
    out.push(
      "![opencode on this machine listing and calling a deployed server's tools](screenshots/_opencode.png)",
      "",
    );
  }
  out.push(
    "| Client | Sends the header | Reaches a localhost server | Fits |",
    "| --- | --- | --- | --- |",
    "| Claude Code | yes | yes | yes |",
    "| Claude Desktop, claude.ai (custom connector) | yes, as an API key | no: it connects from Anthropic's cloud | yes, on a public HTTPS address on port 443 |",
    "| Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |",
    "| ChatGPT (developer mode app) | no: OAuth or no sign-in only | no | no |",
    "| OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: it connects from OpenAI | yes, on a public HTTPS address |",
    "| Gemini CLI | yes | yes | yes |",
    "| opencode | yes | yes | yes |",
    "| Cursor | yes | yes | yes |",
    "| VS Code (Copilot agent mode) | yes | yes | yes |",
    "",
    "### Claude Code",
    "",
    "```bash",
    `claude mcp add --transport http ${slug} ${url} \\`,
    '  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user',
    "```",
    "",
    `\`--scope\` is \`local\` by default (this project, private), \`project\` (a \`.mcp.json\` shared through git) or \`user\` (every project). In \`.mcp.json\` the same server is \`"${slug}": {"type": "http", "url": "${url}", "headers": {"Authorization": "Api-Token \${ONTOLOGY_TOKEN}"}}\` under \`mcpServers\`. Source: https://code.claude.com/docs/en/mcp`,
    "",
    "### Claude Desktop and claude.ai (custom connector)",
    "",
    `Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name \`${api.name}\` and the URL \`${url}\`, choose the **API key** sign-in, and send it as a **Custom header** named \`Authorization\` with the value \`Api-Token <ibl.ai platform token>\` (or as \`Authorization: Bearer\` with the key alone, which the gateway also takes).`,
    "",
    "Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp",
    "",
    "For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):",
    "",
    ...json({
      mcpServers: {
        [slug]: {
          command: "npx",
          args: ["mcp-remote", url, "--header", "Authorization:${AUTH_HEADER}"],
          env: { AUTH_HEADER: "Api-Token <ibl.ai platform token>" },
        },
      },
    }),
    "",
    "Source: https://github.com/geelen/mcp-remote",
    "",
    "### ChatGPT",
    "",
    "ChatGPT's developer-mode apps (custom MCP servers) offer OAuth, no authentication, or either; they cannot send this server's `Api-Token` header, so ChatGPT itself cannot connect to it today. Source: https://developers.openai.com/api/docs/guides/developer-mode",
    "",
    "With the OpenAI API, the Responses API's `mcp` tool does send a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:",
    "",
    ...json({
      model: "<model>",
      input: `Which tools do you have from ${api.name}?`,
      tools: [
        {
          type: "mcp",
          server_label: slug.replaceAll("-", "_"),
          server_url: url,
          headers: { Authorization: "Api-Token <ibl.ai platform token>" },
          require_approval: "always",
        },
      ],
    }),
    "",
    "`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create",
    "",
    "### Gemini CLI",
    "",
    "`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP:",
    "",
    ...json({
      mcpServers: {
        [slug]: { httpUrl: url, headers: { Authorization: "Api-Token <ibl.ai platform token>" } },
      },
    }),
    "",
    "Source: https://geminicli.com/docs/tools/mcp-server/",
    "",
    "### opencode",
    "",
    "`opencode.json` in the project, or the global config; current opencode puts servers under `mcp.servers` and needs `oauth: false` for a server signed in by a header, since it tries OAuth on remote servers otherwise:",
    "",
    "```json",
    JSON.stringify(
      {
        $schema: "https://opencode.ai/config.json",
        mcp: {
          servers: {
            [slug]: {
              type: "remote",
              url,
              oauth: false,
              headers: { Authorization: "Api-Token {env:ONTOLOGY_TOKEN}" },
            },
          },
        },
      },
      null,
      2,
    ),
    "```",
    "",
    "Source: https://opencode.ai/docs/mcp-servers/",
    "",
    "### Cursor",
    "",
    "`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (this project):",
    "",
    ...json({
      mcpServers: {
        [slug]: { url, headers: { Authorization: "Api-Token ${env:ONTOLOGY_TOKEN}" } },
      },
    }),
    "",
    "Source: https://cursor.com/docs/mcp",
    "",
    "### VS Code (GitHub Copilot agent mode)",
    "",
    "`.vscode/mcp.json` in the workspace, or the `mcp.json` of your user profile; VS Code asks for the key once and keeps it:",
    "",
    ...json({
      inputs: [
        {
          type: "promptString",
          id: "ontology-token",
          description: "ibl.ai platform token",
          password: true,
        },
      ],
      servers: {
        [slug]: {
          type: "http",
          url,
          headers: { Authorization: "Api-Token ${input:ontology-token}" },
        },
      },
    }),
    "",
    "Source: https://code.visualstudio.com/docs/agents/reference/mcp-configuration",
    "",
    "More, with Codex CLI and your own code: [connecting agents and clients](../guides/connect-agents.md).",
    "A worked run with a real client, with screenshots: [connecting opencode](../guides/connect-opencode.md).",
    "",
  );
  return out;
}

/** One system's how-to. `api` is null when the system has notes and no definition. */
export function pageOf(id, api, notes, shots = {}) {
  const name = api?.name ?? notes.title ?? id;
  const out = [`# How to connect ibl.ai to ${name}`, ""];
  out.push(
    "<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->",
    "",
  );
  if (!api) {
    out.push(
      `**${name} has no ready-made tools yet.** The reason is below; nothing here was guessed.`,
      "",
    );
  } else {
    out.push(
      `ibl.ai/ontology serves ${name} as ${api.endpoints.length} MCP tools from a server you run. ` +
        "An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), " +
        `calls them to read ${name} with the credentials you gave the server, which stay on it.`,
      "",
    );
  }
  if (notes.verified) {
    const says = api
      ? VERIFIED_SAYS[notes.verified]
      : "read from the vendor's public pages; there are no tools to call yet";
    const more = notes.sections["What was verified and how"]
      ? " Details under [What was verified and how](#what-was-verified-and-how)."
      : "";
    out.push(`**How it was checked:** ${VERIFIED[notes.verified]}: ${says}.${more}`, "");
  }
  if (api && shots.form) {
    out.push(
      `![The ${name} tile picked under Systems, beside the HTTP API form it fills: name \`${api.id}\`, ${api.baseUrl ? `base URL \`${api.baseUrl}\`` : `a base URL of the shape \`${api.example}\``}, the sign-in fields, the hint and the first endpoints](screenshots/${id}.png)`,
      "",
    );
    if (shots.setup) {
      out.push(
        `![The steps behind the form's question mark for ${name}, opened beside the sign-in fields](screenshots/${id}-setup.png)`,
        "",
      );
    }
  } else if (!api) {
    out.push("There is no tile to pick yet, so this page has no screenshot.", "");
  }
  if (notes.lead) out.push(notes.lead, "");

  if (api) {
    out.push("## Which tools does it give an agent?", "");
    out.push("| Tool | Request | What it does |", "| --- | --- | --- |");
    for (const e of api.endpoints) {
      // Fixed query values are part of the request (Moodle's wsfunction); an agent never sets them.
      const fixed = Object.entries(e.fixed ?? {})
        .map(([k, v]) => `${k}=${v}`)
        .join("&");
      const line = `${e.method} ${e.path}${fixed ? `?${fixed}` : ""}`;
      out.push(`| \`${e.name}\` | \`${cell(line)}\` | ${cell(e.description)} |`);
    }
    out.push(
      "",
      `In a deployment each tool's name starts with the system's, e.g. \`${api.id.replaceAll("-", "_")}_${api.endpoints[0].name}\`. ` +
        "Leave out any tool the agents should not have when you add the system.",
      "",
    );
    out.push("## Tools in detail", "");
    for (const e of api.endpoints) {
      const fixed = Object.entries(e.fixed ?? {})
        .map(([k, v]) => `${k}=${v}`)
        .join("&");
      const kind = readsOf(api, e)
        ? e.method === "GET"
          ? "reads"
          : "reads (a question sent as a POST, ticked as a read)"
        : "writes: left unticked when the tile fills the form";
      out.push(
        `### \`${toolName(api.id, e.name)}\``,
        "",
        `\`${e.method} ${e.path}${fixed ? `?${fixed}` : ""}\` · ${kind}`,
        "",
        e.description,
        "",
      );
      const params = paramsOf(e);
      if (!params.length) {
        out.push("It takes no parameters.", "");
        continue;
      }
      out.push("| Parameter | Where it goes | Required | Note |", "| --- | --- | --- | --- |");
      for (const p of params) {
        out.push(
          `| \`${p.name}\` | ${p.at} | ${p.required ? "yes" : "no"} | ${cell(p.note || "—")} |`,
        );
      }
      out.push("");
    }
    out.push(
      "## How does the server sign in?",
      "",
      signIn(api),
      "",
      `What to have ready: ${api.hint}`,
      "",
      "What the form asks for once the tile is picked:",
      "",
      ...formFields(api).map((f) => `- ${f}`),
      "",
      "No secret is ever a tool parameter: an agent never sends, sees or receives one.",
      "",
    );
    const { e, args, answered } = exampleOf(api, notes);
    const name = toolName(api.id, e.name);
    out.push(
      "## Example",
      "",
      `An agent calling \`${name}\` sends the server this, with the platform key in the header:`,
      "",
      "```bash",
      `curl -sS -X POST https://ontology.school.edu/<platform>/${api.id}/mcp \\`,
      '  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \\',
      `  -d '${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }).replaceAll("'", "'\\''")}'`,
      "```",
      "",
      `The server makes \`${e.method} ${e.path}\` on ${api.name} with its own credentials and answers:`,
      "",
      "```json",
      JSON.stringify(
        {
          jsonrpc: "2.0",
          id: 1,
          result: { content: [{ type: "text", text: `<${api.name}'s JSON answer, as text>` }] },
        },
        null,
        2,
      ),
      "```",
      "",
      answered
        ? `Recorded answer: ${answered}`
        : `The text is ${api.name}'s own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.`,
      "",
      "An answer other than 2xx from the vendor comes back as an error in place of the result.",
      "",
    );
  }

  for (const section of SECTIONS) {
    const body = notes.sections[section];
    if (!body) continue;
    out.push(`## ${section}`, "", body, "");
    if (section === "How sign-in works" && api) {
      out.push(
        "## Add it from the console",
        "",
        `1. Open **Systems**, choose **HTTP API** and pick the **${name}** tile.`,
        `2. Enter the address${api.baseUrl ? ` (\`${api.baseUrl}\` is filled in)` : `, of the shape \`${api.example}\``} and what the vendor issued.`,
        "3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.",
        "4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).",
        "",
        "## Seed it into a deployment",
        "",
        "To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:",
        "",
        "```json",
        JSON.stringify([seedItem(api)], null, 2),
        "```",
        "",
        "```bash",
        "ONTOLOGY_URL=https://ontology.school.edu ONTOLOGY_PLATFORM=<platform> ONTOLOGY_TOKEN=<admin token> \\",
        "  node scripts/seed.mjs systems.json",
        "```",
        "",
        `It then shows under **Systems** beside every other system. More in [seeding systems](README.md#seeding-systems-into-a-deployment).`,
        "",
        "## Connect an agent on os.ibl.ai",
        "",
        "Open the deployed server in the console and press **Attach** under **Connect**, pick the agent and the toolsets it may use, then ask the agent a question only this system can answer. The call shows under the server's **Activity** tab. Steps, and the same from the agent's own settings: [connecting agents](../guides/connect-agents.md).",
        "",
        ...(shots.form
          ? [
              "![A deployed server's page, the demo's `institution` server: its endpoint, its tool count and the Connect tab's snippets](screenshots/_deployed-server.png)",
              "",
              "![A tool run in the demo server's Playground, with the same sign-in a client would use](screenshots/_playground.png)",
              "",
            ]
          : []),
        ...clientsSection(api, shots),
      );
    }
  }

  if (api?.sources?.length) {
    out.push("## Vendor documents the tools were cut from", "");
    for (const s of api.sources)
      out.push(`- ${s.url}${s.version ? ` (version ${s.version})` : ""}`);
    out.push("");
  }
  return `${out.join("\n").trimEnd()}\n`;
}

async function main() {
  const ids = new Set();
  for (const f of await readdir(notesDir).catch(() => [])) {
    if (f.endsWith(".md")) ids.add(f.slice(0, -3));
  }
  const pages = [];
  for (const id of [...ids].sort()) {
    const built = await read(path.join(libDir, `${id}.json`));
    const api = built ? JSON.parse(built) : null;
    const notes = notesOf(await read(path.join(notesDir, `${id}.md`)));
    const shot = (file) => existsSync(path.join(outDir, "screenshots", file));
    const shots = {
      form: Boolean(api) && shot(`${id}.png`),
      setup: shot(`${id}-setup.png`),
      opencode: shot("_opencode.png"),
    };
    pages.push({ id, api, notes, text: pageOf(id, api, notes, shots) });
  }

  const index = [
    "# Ready-made systems",
    "",
    "<!-- Built by scripts/system-docs.mjs: edit lib/library, scripts/library/notes or this script. -->",
    "",
    "Each system below is a set of MCP tools the console adds from a tile. Its page says which tools, what the customer provides, how the server signs in, how it was checked and what has not been checked.",
    "",
    "**Verified** says how far each was checked, from the `Verified:` line of its notes: *Live, every tool* (every tool answered from a live system), *Live, partly* (some did), *Vendor sources only* (built from the vendor's documents, no live data yet).",
    "",
    "| System | Tools | Verified | Checked against |",
    "| --- | --- | --- | --- |",
    ...pages.map(({ id, api, notes }) => {
      const first = (notes.sections["What was verified and how"] ?? "")
        .split("\n")
        .find((l) => l.trim());
      return `| [${api?.name ?? notes.title ?? id}](${id}.md) | ${api ? api.endpoints.length : "none yet"} | ${VERIFIED[notes.verified] ?? "not recorded"} | ${cell((first ?? "").replace(/^[-*] /, "").slice(0, 160))} |`;
    }),
    "",
    "Each page's screenshots are the console itself in demo mode, captured by `scripts/system-screenshots.mjs` (start the console with `NEXT_PUBLIC_DEMO=1`, then `node scripts/system-screenshots.mjs http://localhost:3000`); run it again after a tile changes, then this script.",
    "",
    "## Seeding systems into a deployment",
    "",
    "A tile is in every deployment once its definition is in `lib/library/`: `node scripts/library.mjs <id>` builds it from `scripts/library/<id>.json`, and the next image carries it. A tile is only the form filled in; the system itself is added when someone saves it with the customer's address and credentials.",
    "",
    "`scripts/seed.mjs` does that save for a list of systems, through the console's own save call, so each is checked and signed in once exactly as from the form:",
    "",
    "```bash",
    "export ONTOLOGY_URL=https://ontology.school.edu   # the console",
    "export ONTOLOGY_PLATFORM=<platform>               # the platform the systems belong to",
    "export ONTOLOGY_TOKEN=<token>                     # an ibl.ai token of an admin of it",
    "node scripts/seed.mjs systems.json --dry           # what would be sent, secrets hidden",
    "node scripts/seed.mjs systems.json",
    "```",
    "",
    "`systems.json` is a list; each item names a system and gives what its vendor issued. A value written `${NAME}` is read from the environment variable `NAME`. Optional on any item: `name`, `tokenUrl`, `scope`, and `only` (the tools to keep). Each system's page shows its own item.",
    "",
    "Running it again replaces a system of the same name. It adds the system; putting its tools in a server and deploying that server is still done in the console.",
    "",
  ].join("\n");

  let stale = 0;
  await mkdir(outDir, { recursive: true });
  for (const [file, text] of [
    ...pages.map((p) => [path.join(outDir, `${p.id}.md`), p.text]),
    [path.join(outDir, "README.md"), index],
  ]) {
    if (check) {
      if ((await read(file)) !== text) {
        stale += 1;
        console.error(`${path.relative(root, file)} is not what the script builds.`);
      }
    } else await writeFile(file, text);
  }
  if (check && stale) process.exit(1);
  console.log(`${pages.length} systems${check ? " checked" : " written"}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
