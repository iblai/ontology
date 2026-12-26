// Writes the how-to for each ready-made system, docs/systems/<id>.md, and their index.
// A how-to is built from two places so that it cannot drift from what the console serves:
// the tools come from lib/library/<id>.json (what scripts/library.mjs built), and everything a
// person had to find out (what the customer provides, how sign-in works, what was checked and
// how) comes from scripts/library/notes/<id>.md. A system with notes and no definition gets a
// page too, saying why it has no tools yet.
//
//   node scripts/system-docs.mjs            write every page
//   node scripts/system-docs.mjs --check    fail when a page on disk differs from what is built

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

const read = (file) => readFile(file, "utf8").catch(() => null);
const cell = (text) => String(text).replaceAll("|", "\\|").replaceAll("\n", " ");

/** A notes file as its title, the prose before the first section, and each section's body. */
export function notesOf(text) {
  const parts = { title: "", lead: "", sections: {} };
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
  parts.lead = lines.lead.join("\n").trim();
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

/** One system's how-to. `api` is null when the system has notes and no definition. */
export function pageOf(id, api, notes) {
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
    out.push(
      "## How does the server sign in?",
      "",
      signIn(api),
      "",
      `What to have ready: ${api.hint}`,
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
    pages.push({ id, api, notes, text: pageOf(id, api, notes) });
  }

  const index = [
    "# Ready-made systems",
    "",
    "<!-- Built by scripts/system-docs.mjs: edit lib/library, scripts/library/notes or this script. -->",
    "",
    "Each system below is a set of MCP tools the console adds from a tile. Its page says which tools, what the customer provides, how the server signs in, how it was checked and what has not been checked.",
    "",
    "| System | Tools | Checked against |",
    "| --- | --- | --- |",
    ...pages.map(({ id, api, notes }) => {
      const first = (notes.sections["What was verified and how"] ?? "")
        .split("\n")
        .find((l) => l.trim());
      return `| [${api?.name ?? notes.title ?? id}](${id}.md) | ${api ? api.endpoints.length : "none yet"} | ${cell((first ?? "").replace(/^[-*] /, "").slice(0, 160))} |`;
    }),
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
