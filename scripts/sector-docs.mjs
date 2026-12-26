// Writes docs/sectors/: one page per sector of seeds/ and a README, with every tool count, toolset
// and environment variable read from seeds/ and lib/library/, never typed by hand.
//
//   node scripts/sector-docs.mjs           write the pages
//   node scripts/sector-docs.mjs --check   exit 1 if a page is not what this script writes

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { placeholders, requestOf, toolsetsOf } from "../lib/sectors/core.mjs";
import { sectors } from "./seed.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "docs", "sectors");
const check = process.argv.includes("--check");

const readyOf = async (id) =>
  JSON.parse(await readFile(path.join(root, "lib", "library", `${id}.json`), "utf8"));

// Where a system's own how-to is: its page under docs/systems/, else the guide that covers it.
function linkOf(ready) {
  if (existsSync(path.join(root, "docs", "systems", `${ready.id}.md`))) {
    return `[${ready.name}](../systems/${ready.id}.md)`;
  }
  if (/^(gmail|google-)/.test(ready.id)) {
    return `${ready.name} ([Google guide](../guides/connect-google-workspace.md))`;
  }
  if (/^(outlook|onedrive|sharepoint|teams|planner|entra-id|m365-)/.test(ready.id)) {
    return `${ready.name} ([Microsoft guide](../guides/connect-microsoft-365.md))`;
  }
  return ready.name;
}

// One system as a sector's page shows it: what it holds and what the server gets by default.
function rowOf(item, ready) {
  const names = placeholders(item);
  const env = Object.fromEntries(names.map((name) => [name, `https://x.example/${name}`]));
  const body = requestOf(item, ready, env);
  const reads = ready.endpoints.filter((e) => e.method === "GET").length;
  const others = ready.endpoints.length - reads;
  return {
    id: ready.id,
    link: linkOf(ready),
    reads,
    others,
    byDefault: toolsetsOf(body, ready, false),
    withWrites: toolsetsOf(body, ready, true),
    names,
  };
}

const code = (list) => list.map((x) => `\`${x}\``).join(", ");

function pageOf(sector, rows) {
  const slug = sector.sector;
  const needNone = rows.filter((r) => r.names.length === 0).map((r) => r.id);
  const total = rows.reduce((n, r) => n + r.reads + r.others, 0);
  const out = [
    `# ${sector.name}: the \`${slug}\` MCP server`,
    "",
    `${sector.summary}`,
    "",
    `Seeding this sector saves each of its ${rows.length} systems that has its credentials, then saves and deploys one MCP server named \`${slug}\` with their toolsets. Together the systems hold ${total} tools. A system whose credentials are not set is skipped with a line saying which to set, so you seed only what you have.${needNone.length ? ` ${code(needNone)} take${needNone.length === 1 ? "s" : ""} no key and always seed${needNone.length === 1 ? "s" : ""}.` : ""}`,
    "",
    "## What the server contains",
    "",
    "Tools that read are the system's GET calls. Other tools are POST, PUT, PATCH or DELETE calls; most change data, a few only ask a question (a search sent as a POST). By default the server gets each system's `-reads` toolset, and its `-writes` toolset only when every tool in it only asks a question. With writes asked for (`--writes`, or `ONTOLOGY_SEED_WRITES=1` at install) it gets every `-writes` toolset. The gateway treats any `-writes` toolset as writing: only a platform admin, or a grant that names it, reaches it ([permissions](../guides/permissions.md)).",
    "",
    "| System | Tools that read | Other tools | Toolsets by default | Environment variables |",
    "| --- | ---: | ---: | --- | --- |",
    ...rows.map(
      (r) =>
        `| ${r.link} | ${r.reads} | ${r.others} | ${code(r.byDefault)} | ${r.names.length ? code(r.names) : "none"} |`,
    ),
    "",
    "The names follow one rule: the system's id in capitals with `_` for `-`, then `_BASE_URL` (its address, when each customer has their own), `_TOKEN_URL`, `_CLIENT_ID`, `_SECRET`, `_REFRESH_TOKEN` or `_KEY`. Each system's page or guide says where its vendor issues them.",
    "",
    "## The environment variables to set",
    "",
    "Set the lines of the systems you have; leave out the rest.",
    "",
    "```bash",
    ...rows.flatMap((r) =>
      r.names.length ? [`# ${r.id}`, ...r.names.map((name) => `${name}=`)] : [],
    ),
    "```",
    "",
    "## Three ways to get it",
    "",
    "**1. In the console.** Open **Systems**, choose **HTTP API**, pick each system's tile and save it with what its vendor issued. Then make a server under **MCP servers**, tick the toolsets above and deploy it.",
    "",
    "**2. With the seed script, against a running deployment.** Set the variables above in the shell, then:",
    "",
    "```bash",
    `node scripts/seed.mjs --sector ${slug} --dry   # what would be sent, secrets hidden`,
    "ONTOLOGY_URL=https://ontology.example.edu ONTOLOGY_PLATFORM=<platform> ONTOLOGY_TOKEN=<session token> \\",
    `  node scripts/seed.mjs --sector ${slug}`,
    "```",
    "",
    `It saves each system that has its credentials through the console's own save (replacing one of the same name), then creates or updates the server \`${slug}\` and deploys it. A server already there keeps its sign-in, origins, hosts and toolsets and gains the new ones. \`ONTOLOGY_TOKEN\` must be the session token of a signed-in admin of the platform: \`dm_token\` in the browser's local storage for the console's address after signing in. A platform API key is refused by the console's management calls; it works only for agents calling a server. The session token expires, so this way suits a run by hand.`,
    "",
    "**3. At install, with no token.** Name the sector in the install's settings and the console seeds it in its own process each time it starts, for the platform it serves. See [seeding at install](README.md#seeding-at-install).",
    "",
    "```bash",
    `ONTOLOGY_SEED_SECTORS=${slug}`,
    "```",
    "",
    "## Attach it to an agent",
    "",
    `Once deployed, the server answers at \`https://<host>/<platform>/${slug}/mcp\`. On os.ibl.ai, open the server in the console, press **Attach** under **Connect**, pick the agent and the toolsets it may use, then ask the agent something only one of these systems can answer; the call shows under the server's **Activity** tab. Claude, Codex, Cursor and your own code connect to the same address: [connecting agents and clients](../guides/connect-agents.md).`,
    "",
  ];
  return out.join("\n");
}

function readmeOf(list) {
  const out = [
    "# Sectors: ready-made MCP servers",
    "",
    "A sector is a set of ready-made systems for one kind of organisation and one MCP server, named after the sector, that holds their toolsets. Each is defined in `seeds/<sector>.json`: a list of seed items, one per system, in which every value a customer has of their own is written `${NAME}` and read from the environment. The pages below are written by `node scripts/sector-docs.mjs` from those files and `lib/library/`.",
    "",
    "| Sector | Server | Systems | Tools | Systems that need no key |",
    "| --- | --- | ---: | ---: | --- |",
    ...list.map(
      ({ sector, rows }) =>
        `| [${sector.name}](${sector.sector}.md) | \`${sector.sector}\` | ${rows.length} | ${rows.reduce((n, r) => n + r.reads + r.others, 0)} | ${code(rows.filter((r) => r.names.length === 0).map((r) => r.id)) || "none"} |`,
    ),
    "",
    "`node scripts/seed.mjs --list` prints each sector's systems and the names each needs.",
    "",
    "## What seeding does",
    "",
    "For each system of the sector whose names are all set, it makes the same save the console's form makes: the address is checked, an OAuth system signs in once, the secrets go to the platform's env file (mode 0600) and the system to `apis.yaml`. A system whose names are not all set is skipped with a line naming them; one whose vendor refuses or does not answer is skipped with the vendor's reason. Then the sector's server is saved and deployed with the toolsets of the systems that are saved, reads by default. No line printed holds a secret.",
    "",
    "## Seeding with the script",
    "",
    "`node scripts/seed.mjs --sector <sector>` does this against a running deployment, through the console's own calls (`POST /api/host/apis`, then `PUT /api/host/servers/<sector>` with `start: true`). `--dry` prints what would be sent with secrets hidden; `--writes` gives the server each system's writes too.",
    "",
    "Which token it needs: `ONTOLOGY_TOKEN` is the session token of a signed-in admin of the platform, `dm_token` in the browser's local storage for the console's address. The console's management calls take `Authorization: Token <session token>` only; a platform API key is refused there (401), whatever the scheme, though agents use one to call a server's `/mcp`. A session token expires, so the script suits a run by hand, not an unattended install.",
    "",
    "## Seeding at install",
    "",
    "An install needs no token: the console seeds when it starts, in its own process, for the one platform it serves (`ONTOLOGY_PLATFORM`). It runs as the server itself, the way a console call runs once ibl.ai has confirmed its caller, on the authority of whoever set the install's settings; no ibl.ai user is involved and nothing is asked of ibl.ai. It goes through the same checks as a save from the form. The start never waits for it and never fails because of it: a missing credential or an unreachable vendor is a line in the log, and an engine still coming up is waited for, up to ten minutes.",
    "",
    "It reads three settings:",
    "",
    "- `ONTOLOGY_SEED_SECTORS`: the sectors, separated by commas or spaces, such as `higher-education` or `k-12,enterprise`.",
    "- `ONTOLOGY_SEED_WRITES=1`: each server gets its systems' writes too.",
    "- Each system's credentials, by the names on the sector's page.",
    "",
    "It runs at every start and is safe to: a system already saved is kept as it is (an admin may have changed it in the console), a server keeps what it has and only gains toolsets it lacks, and nothing is redeployed when nothing changed. To add a system later, set its names and restart the console.",
    "",
    "**Built from source and run by systemd** ([install.md](../install.md)): add the lines to `/opt/iblai-ontology/.env`, which the service reads, then `sudo systemctl restart iblai-ontology`.",
    "",
    "```bash",
    "sudo tee -a /opt/iblai-ontology/.env <<'EOF'",
    "ONTOLOGY_SEED_SECTORS=higher-education",
    "MOODLE_BASE_URL=https://moodle.example.edu",
    "MOODLE_KEY=<web service token>",
    "EOF",
    "sudo systemctl restart iblai-ontology",
    "sudo journalctl -u iblai-ontology | grep '\\[seed\\]'",
    "```",
    "",
    "**In Docker** ([install_docker_local.md](../install_docker_local.md), or `install.sh`): `compose.yaml` passes no env file to the console, so these lines go in `/opt/iblai-ontology/seed/env`, which is mounted read-only at `/seed/env`. The image runs as uid 1000, which must be able to read it.",
    "",
    "```bash",
    "sudo mkdir -p /opt/iblai-ontology/seed",
    "sudo tee /opt/iblai-ontology/seed/env <<'EOF'",
    "ONTOLOGY_SEED_SECTORS=higher-education",
    "MOODLE_BASE_URL=https://moodle.example.edu",
    "MOODLE_KEY=<web service token>",
    "EOF",
    "sudo chown 1000 /opt/iblai-ontology/seed/env && sudo chmod 600 /opt/iblai-ontology/seed/env",
    "cd /opt/iblai-ontology && sudo docker compose up -d --force-recreate ontology",
    "sudo docker compose logs ontology | grep '\\[seed\\]'",
    "```",
    "",
    "The values are kept in that file and, once saved, in the platform's env file under the console's data; in no other file. Each start prints one line per system and per server, beginning `[seed]`.",
    "",
  ];
  return out.join("\n");
}

async function main() {
  const list = [];
  for (const sector of await sectors()) {
    const rows = [];
    for (const item of sector.systems) rows.push(rowOf(item, await readyOf(item.system)));
    list.push({ sector, rows });
  }
  const pages = [
    ...list.map(({ sector, rows }) => [
      path.join(outDir, `${sector.sector}.md`),
      pageOf(sector, rows),
    ]),
    [path.join(outDir, "README.md"), readmeOf(list)],
  ];
  if (check) {
    let stale = 0;
    for (const [file, text] of pages) {
      const now = await readFile(file, "utf8").catch(() => null);
      if (now !== text) {
        stale += 1;
        console.error(`${path.relative(root, file)} is not what the script builds.`);
      }
    }
    if (stale) process.exit(1);
  } else {
    await mkdir(outDir, { recursive: true });
    for (const [file, text] of pages) await writeFile(file, text);
  }
  console.log(`${list.length} sectors${check ? " checked" : " written"}.`);
}

await main();
