// How each assistant family reaches a deployed server, written once and used twice: as a section
// of every system's page (scripts/system-docs.mjs) and as one guide per assistant
// (docs/guides/connect-<id>.md, written by this script). Every statement about a vendor's product
// is from that vendor's public documentation, linked beside it and read on 2026-12-26; what those
// pages do not say is written as not stated, never guessed.
//
//   node scripts/assistant-docs.mjs           write docs/guides/connect-<id>.md
//   node scripts/assistant-docs.mjs --check   fail when a guide is not what this builds

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const guides = path.join(root, "docs", "guides");

const KEY = "<ibl.ai platform token>";
const json = (v) => ["```json", JSON.stringify(v, null, 2), "```"];
const code = (lang, ...lines) => ["```" + lang, ...lines, "```"];

/** The summary table: one row per product, the same on every page. */
export const SUMMARY = [
  "| Assistant | Product | Sends the key | Reaches a localhost server | Fits |",
  "| --- | --- | --- | --- | --- |",
  "| Claude | Claude Code | yes, any header | yes | yes |",
  "| Claude | claude.ai, Claude Desktop and mobile (custom connector) | yes, as an API key | no: Anthropic's cloud connects | yes, on a public HTTPS address on port 443 |",
  "| Claude | Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |",
  "| Claude | Claude API (MCP connector) | a token only, no custom header | no | yes, with the key as the token |",
  "| ChatGPT | ChatGPT (custom MCP server) | no: OAuth or no sign-in only | no | no |",
  "| ChatGPT | OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: OpenAI connects | yes, on a public HTTPS address |",
  "| ChatGPT | Codex CLI | yes, in `http_headers` | yes | yes |",
  "| Gemini | Gemini CLI | yes, in `headers` | yes | yes |",
  "| Gemini | Gemini API (`mcp_server` tool) | yes, in `headers` | no: Google connects | yes, on a public HTTPS address |",
  "| Gemini | Gemini app (custom app) | not documented: dynamic registration or credentials | no | not confirmed |",
  "| Gemini | Gemini Enterprise (custom MCP data store) | no: OAuth 2.0 or no sign-in only | no | no |",
  "| Copilot | GitHub Copilot in VS Code, Copilot CLI | yes, in `headers` | yes | yes |",
  "| Copilot | GitHub Copilot coding agent | yes, from a `COPILOT_MCP_` secret | no: GitHub connects | yes, on a public HTTPS address |",
  "| Copilot | Microsoft Copilot Studio, and Microsoft 365 Copilot through it | yes, as an API key in a header you name | no: Microsoft connects | yes, on a public HTTPS address |",
  "| Copilot | Microsoft 365 Copilot (declarative-agent MCP plugin) | no: OAuth, Entra SSO or none | no | no |",
  "| Grok | xAI API (remote MCP tool) | yes, in `headers` | no: xAI connects | yes, on a public HTTPS address |",
  "| Grok | Grok Build CLI | yes, `--header` | yes | yes |",
  "| Grok | grok.com (custom connector) | not documented | no | not confirmed |",
];

/** What every client needs to know about the server, whatever the assistant. */
export function endpointFacts(slug, firstTool) {
  return [
    `- **Endpoint:** \`https://<your-ontology-host>/<platform>/${slug}/mcp\`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.`,
    `- **Header:** \`Authorization: Api-Token ${KEY}\`. The gateway also takes \`Authorization: Bearer <the same key>\` (measured: both answer 200 for a platform API key), which is what a client that can only send a bearer token uses. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.`,
    "- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.",
    "- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A product that can only do OAuth, or only call servers with no sign-in, cannot use it.",
    "- **Cloud or local.** A product that connects from its vendor's cloud needs the server on a public HTTPS address ([deploy it live](DEPLOY)); a product that runs on your machine also reaches a server at `http://localhost:3000`.",
    ...(firstTool
      ? [
          `- **What the client sees:** the tools named \`${firstTool}\` and so on, only those in the toolsets the key reaches.`,
        ]
      : []),
  ];
}

/**
 * The five families. `name` is what is being connected ("Salesforce"), `slug` the server's name,
 * `url` its endpoint, `h` the heading marks for a product ("###" on a system page).
 */
export function families({ name, slug, url, h = "###" }) {
  const label = slug.replaceAll("-", "_");
  const ask = `Which tools do you have from ${name}?`;

  const claude = [
    `${h} Claude Code`,
    "",
    ...code(
      "bash",
      `claude mcp add --transport http ${slug} ${url} \\`,
      '  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user',
    ),
    "",
    `\`--scope\` is \`local\` by default (this project, private), \`project\` (a \`.mcp.json\` shared through git) or \`user\` (every project). In \`.mcp.json\` the same server is \`"${slug}": {"type": "http", "url": "${url}", "headers": {"Authorization": "Api-Token \${ONTOLOGY_TOKEN}"}}\` under \`mcpServers\`; an entry with a \`url\` and no \`type\` is read as a local command, so keep \`"type": "http"\`. It runs on your machine, so a localhost server works. Source: https://code.claude.com/docs/en/mcp`,
    "",
    `${h} claude.ai, Claude Desktop and the mobile apps (custom connector)`,
    "",
    `Pro and Max: \`claude.ai/customize/connectors\`, **+ Add**, **Add custom connector**. Team and Enterprise: an Owner opens **Organization settings > Connectors**, **Add**, **Custom**, **Web**, and members then press **Connect**. Give the name \`${name}\` and the URL \`${url}\`, choose the **API key** sign-in, and under **Send as** pick **Authorization (no prefix)** with the value \`Api-Token ${KEY}\`, or **Authorization: Bearer** with the key alone. Free accounts get one custom connector.`,
    "",
    "Claude makes this connection from Anthropic's cloud for every app, desktop and mobile included, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp",
    "",
    `${h} Claude Desktop with a server only your computer reaches`,
    "",
    "Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` (the value goes in `env` because some clients do not escape spaces in arguments):",
    "",
    ...json({
      mcpServers: {
        [slug]: {
          command: "npx",
          args: ["mcp-remote", url, "--header", "Authorization:${AUTH_HEADER}"],
          env: { AUTH_HEADER: `Api-Token ${KEY}` },
        },
      },
    }),
    "",
    "Source: https://github.com/geelen/mcp-remote",
    "",
    `${h} Claude API (the Messages API's MCP connector)`,
    "",
    "The connector takes one `authorization_token` and no custom headers, and the server must be public. Anthropic documents the token as an OAuth token and does not say how it is put on the wire; this server accepts the key as a bearer token, so pass the key alone. Send one beta header, `anthropic-beta: mcp-client-2026-11-21`:",
    "",
    ...json({
      model: "<model>",
      max_tokens: 1024,
      messages: [{ role: "user", content: ask }],
      mcp_servers: [{ type: "url", url, name: slug, authorization_token: KEY }],
      tools: [{ type: "mcp_toolset", mcp_server_name: slug }],
    }),
    "",
    "Source: https://platform.claude.com/docs/en/agents-and-tools/mcp-connector",
    "",
  ];

  const chatgpt = [
    `${h} ChatGPT (custom MCP server)`,
    "",
    `ChatGPT's custom MCP servers offer **OAuth**, **No authentication**, or both; there is no API key or custom header. This server signs callers in by a header and offers no OAuth, so **ChatGPT itself cannot connect ${name} today**. OpenAI lists full MCP support for ChatGPT Business, Enterprise and Edu, on the web. Sources: https://developers.openai.com/api/docs/guides/developer-mode and https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt`,
    "",
    "Two ways to use GPT models with it all the same: the OpenAI API below, or an agent on os.ibl.ai set to a GPT model ([connect an agent on os.ibl.ai](AGENTS)).",
    "",
    `${h} OpenAI Responses API (the \`mcp\` tool)`,
    "",
    "The `mcp` tool sends a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:",
    "",
    ...json({
      model: "<model>",
      input: ask,
      tools: [
        {
          type: "mcp",
          server_label: label,
          server_url: url,
          headers: { Authorization: `Api-Token ${KEY}` },
          require_approval: "always",
        },
      ],
    }),
    "",
    "`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create",
    "",
    `${h} Codex CLI`,
    "",
    "`~/.codex/config.toml`, or `.codex/config.toml` in a trusted project. `env_http_headers` names the environment variable that holds a header's whole value, so set `ONTOLOGY_AUTH` to `Api-Token <key>`. It runs on your machine, so a localhost server works:",
    "",
    ...code(
      "toml",
      `[mcp_servers.${label}]`,
      `url = "${url}"`,
      'env_http_headers = { "Authorization" = "ONTOLOGY_AUTH" }',
    ),
    "",
    "Source: https://learn.chatgpt.com/docs/extend/mcp?surface=cli",
    "",
  ];

  const gemini = [
    `${h} Gemini CLI`,
    "",
    "`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP. It runs on your machine, so a localhost server works:",
    "",
    ...json({
      mcpServers: { [slug]: { httpUrl: url, headers: { Authorization: `Api-Token ${KEY}` } } },
    }),
    "",
    "Or from the command line:",
    "",
    ...code(
      "bash",
      `gemini mcp add --transport http --header "Authorization: Api-Token $ONTOLOGY_TOKEN" ${slug} ${url}`,
    ),
    "",
    "Source: https://geminicli.com/docs/tools/mcp-server/",
    "",
    `${h} Gemini API (the \`mcp_server\` tool)`,
    "",
    "The Interactions API takes a remote MCP server as a tool, with headers sent on every request. It works with streamable HTTP servers only, which this is, and a server's `name` may not hold a hyphen. Google makes the call, so the server must be on a public HTTPS address. `POST https://generativelanguage.googleapis.com/v1beta/interactions`:",
    "",
    ...json({
      model: "<model>",
      input: ask,
      tools: [
        {
          type: "mcp_server",
          name: label,
          url,
          headers: { Authorization: `Api-Token ${KEY}` },
        },
      ],
    }),
    "",
    "Source: https://aistudio.google.com/docs/function-calling (the Remote MCP section)",
    "",
    `${h} The Gemini app and Gemini Enterprise`,
    "",
    `The Gemini app adds a custom app by MCP server URL (**Settings > Connected Apps > Custom apps > Add a custom app**), for personal Google accounts in the United States, signed in by dynamic client registration or credentials entered under **Advanced features**; Google does not document a static header there, so connecting ${name} that way is not confirmed. Source: https://support.google.com/gemini/answer/17209137`,
    "",
    "Gemini Enterprise's custom MCP data store offers **OAuth 2.0** or **No authentication** only, so it cannot send this server's key. Source: https://docs.cloud.google.com/gemini/enterprise/docs/connectors/custom-mcp-server/set-up-custom-mcp-server",
    "",
    "For Gemini models with no such limit: the Gemini CLI or API above, or an agent on os.ibl.ai set to a Gemini model ([connect an agent on os.ibl.ai](AGENTS)).",
    "",
  ];

  const copilot = [
    `${h} GitHub Copilot in VS Code and Copilot CLI`,
    "",
    "Both read `~/.copilot/mcp-config.json` (every project) or `.mcp.json` at the workspace root, in the `mcpServers` format; `${NAME}` is read from the environment. They run on your machine, so a localhost server works:",
    "",
    ...json({
      mcpServers: {
        [slug]: {
          type: "http",
          url,
          headers: { Authorization: "Api-Token ${ONTOLOGY_TOKEN}" },
          tools: ["*"],
        },
      },
    }),
    "",
    "From the Copilot CLI:",
    "",
    ...code(
      "bash",
      `copilot mcp add --transport http ${slug} ${url} \\`,
      '  --header "Authorization: Api-Token $ONTOLOGY_TOKEN"',
    ),
    "",
    "VS Code's older `.vscode/mcp.json` (`servers`, with `inputs` that ask for the key once) still works and is now marked deprecated:",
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
    "Sources: https://code.visualstudio.com/docs/agents/reference/mcp-configuration and https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers",
    "",
    `${h} GitHub Copilot coding agent`,
    "",
    "In the repository: **Settings > Copilot > MCP servers**, the **MCP configuration** JSON. Add an Agents secret named `COPILOT_MCP_ONTOLOGY_AUTH` holding `Api-Token <key>`. The coding agent does not support OAuth servers, so a header is the fit; it runs tools without asking, so issue the key for read toolsets only. GitHub makes the call, so the server must be public:",
    "",
    ...json({
      mcpServers: {
        [slug]: {
          type: "http",
          url,
          headers: { Authorization: "$COPILOT_MCP_ONTOLOGY_AUTH" },
          tools: ["*"],
        },
      },
    }),
    "",
    "Source: https://docs.github.com/en/copilot/how-tos/use-copilot-agents/coding-agent/extend-coding-agent-with-mcp",
    "",
    `${h} Microsoft Copilot Studio and Microsoft 365 Copilot`,
    "",
    `In the agent: **Tools**, **Add a tool**, **New tool**, **Model Context Protocol**. Give the server name \`${name}\`, a description and the URL \`${url}\`; for authentication choose **API key**, type **Header**, header name \`Authorization\`; **Create**, **Add tool**, **Create a new connection**, where the key is entered, then **Add to agent**. Enter \`Api-Token <key>\` as the key; Microsoft does not say whether a value with a scheme in front is passed as typed, and \`Bearer <key>\` is the other form this server takes. Copilot Studio supports streamable HTTP only, which this is, and Microsoft makes the call, so the server must be public. Source: https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent`,
    "",
    "To use it in Microsoft 365 Copilot and Teams, publish that agent: **Channels**, **Microsoft 365 and Microsoft Teams**, **Make agent available in Microsoft Copilot**. Source: https://learn.microsoft.com/en-us/microsoft-copilot-studio/publication-add-bot-to-microsoft-teams",
    "",
    "A declarative agent's MCP plugin in Microsoft 365 Copilot signs in by OAuth, Entra SSO or nothing; an API key is listed as not supported for MCP plugins, so that route cannot send this server's key. Source: https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/plugin-authentication",
    "",
  ];

  const grok = [
    `${h} xAI API (remote MCP tools)`,
    "",
    "Grok calls a remote MCP server as a tool of the Responses API, over streaming HTTP, with headers of your choosing. xAI makes the call, so the server must be on a public HTTPS address:",
    "",
    ...json({
      model: "<model>",
      input: ask,
      tools: [
        {
          type: "mcp",
          server_url: url,
          server_label: label,
          headers: { Authorization: `Api-Token ${KEY}` },
        },
      ],
    }),
    "",
    "With the `xai-sdk` Python package the same tool is:",
    "",
    ...code(
      "python",
      "import os",
      "from xai_sdk.tools import mcp",
      "",
      "tool = mcp(",
      `    server_url="${url}",`,
      `    server_label="${label}",`,
      '    extra_headers={"Authorization": "Api-Token " + os.environ["ONTOLOGY_TOKEN"]},',
      ")",
    ),
    "",
    "`allowed_tools` (`allowed_tool_names` in the SDK) keeps the model to some tools; `require_approval` is not supported, so issue the key for read toolsets unless writes are meant. xAI also documents an `authorization` field, a token put in the Authorization header, without saying whether a scheme is added; the header above leaves no doubt. Source: https://docs.grok.com/docs/guides/tools/remote-mcp-tools",
    "",
    `${h} Grok Build (the \`grok\` CLI)`,
    "",
    "It runs on your machine, so a localhost server works:",
    "",
    ...code(
      "bash",
      `grok mcp add --transport http ${slug} ${url} \\`,
      '  --header "Authorization: Api-Token ${ONTOLOGY_TOKEN}"',
    ),
    "",
    `The same in \`~/.grok/config.toml\` (or \`.grok/config.toml\` with \`--scope project\`) is a \`[mcp_servers.${label}]\` table with \`url\` and \`headers\`. Source: https://docs.grok.com/build/features/mcp-servers`,
    "",
    `${h} grok.com (custom connector)`,
    "",
    `grok.com adds a custom MCP connector at \`grok.com/connectors\`, **New Connector**, **Custom**, for a server on the public internet. xAI's page says only to "complete any required authentication" and documents no static header, so connecting ${name} that way is not confirmed; the API and the CLI above are. Source: https://docs.grok.com/grok/connectors`,
    "",
  ];

  return [
    { id: "claude", title: "Claude", lines: claude },
    { id: "chatgpt", title: "ChatGPT", lines: chatgpt },
    { id: "gemini", title: "Gemini", lines: gemini },
    { id: "copilot", title: "Microsoft Copilot and GitHub Copilot", lines: copilot },
    { id: "grok", title: "Grok", lines: grok },
  ];
}

const link = (lines, deploy, agents) =>
  lines.map((l) =>
    l.replaceAll("](DEPLOY)", `](${deploy})`).replaceAll("](AGENTS)", `](${agents})`),
  );

/** The assistants' part of one system's page. */
export function assistantSections(api, firstTool) {
  const slug = api.id;
  const url = `https://ontology.school.edu/<platform>/${slug}/mcp`;
  const out = [
    `## Connect ${api.name} to Claude, ChatGPT, Gemini, Copilot and Grok`,
    "",
    `Once ${api.name}'s tools are in a deployed server (here named \`${slug}\`), any assistant that can send a header reaches it the way the server's **Connect** tab shows:`,
    "",
    ...endpointFacts(slug, firstTool),
    "",
    "The examples use the host `ontology.school.edu`; put your own host, platform and key in their place, and keep the key in an environment variable where the client allows it. Each statement about an assistant is from its vendor's public documentation, linked beside it; the local run of this repository was proven with a real client in [connecting opencode](../guides/connect-opencode.md).",
    "",
    ...SUMMARY,
    "",
  ];
  for (const f of families({ name: api.name, slug, url, h: "####" })) {
    out.push(`### How to connect ${api.name} to ${f.title}`, "", ...f.lines);
    out.push(`More on ${f.title}: [the ${f.title} guide](../guides/connect-${f.id}.md).`, "");
  }
  return link(
    out,
    "../guides/run-locally-and-deploy.md#6-deploy-to-a-live-system",
    "#connect-an-agent-on-osiblai",
  );
}

/** One guide per assistant, for any server. */
export function guideOf(id) {
  const slug = "higher-education";
  const url = `https://ontology.school.edu/<platform>/${slug}/mcp`;
  const f = families({ name: "your systems", slug, url, h: "##" }).find((x) => x.id === id);
  const others = families({ name: "", slug, url })
    .filter((x) => x.id !== id)
    .map((x) => `[${x.title}](connect-${x.id}.md)`);
  const out = [
    `# Guide: connecting ${f.title} to an ibl.ai/ontology MCP server`,
    "",
    "<!-- Built by scripts/assistant-docs.mjs: edit that script. -->",
    "",
    `How ${f.title} calls the tools of a server deployed from this repository: Salesforce, Canvas, Moodle, Workday or any other [ready-made system](../systems/README.md), or a whole [sector's server](../sectors/README.md). The example server is \`${slug}\`; every system's own page repeats these steps with its own name filled in.`,
    "",
    "## What the server expects",
    "",
    ...endpointFacts(slug, ""),
    "",
    "The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Each statement about a product is from its vendor's public documentation, linked beside it and read on 2026-12-26. Products change: when a step no longer matches the screen, the linked page is the authority.",
    "",
    "## Which product fits",
    "",
    SUMMARY[0],
    SUMMARY[1],
    ...SUMMARY.slice(2).filter((r) =>
      r.startsWith(`| ${f.title.split(" ")[0] === "Microsoft" ? "Copilot" : f.title} |`),
    ),
    "",
    ...f.lines,
    "## Check the connection",
    "",
    "Ask the assistant which tools it has from the server, then ask something only one system can answer. Each call shows on the server's **Activity** tab in the console with its caller, its tool and its status. To see what any client sees, ask the server directly:",
    "",
    ...code(
      "bash",
      `curl -sS -X POST ${url} \\`,
      '  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" \\',
      '  -H "Content-Type: application/json" -H "Accept: application/json, text/event-stream" \\',
      `  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'`,
    ),
    "",
    "| What you see | Why |",
    "| --- | --- |",
    "| `401 Authentication required.` | no header reached the server: the key is not set, or the product cannot send one |",
    "| The product says it cannot reach the server | it connects from its vendor's cloud and the server is on `localhost` or a private network |",
    "| The product starts an OAuth sign-in and fails | it expects OAuth; this server has none. Use a product from the table that sends a header |",
    "| A tool is missing | its toolset is not on the server, or the key was issued without it |",
    "",
    "## See also",
    "",
    `- Other assistants: ${others.join(" · ")} · [opencode, with screenshots of a real run](connect-opencode.md)`,
    "- [Agents on os.ibl.ai, Cursor and your own code](connect-agents.md)",
    "- [Run the app and the connectors locally, then deploy them live](run-locally-and-deploy.md)",
    "",
  ];
  return `${link(out, "run-locally-and-deploy.md#6-deploy-to-a-live-system", "connect-agents.md#iblai-os-agents").join("\n").trimEnd()}\n`;
}

export const GUIDES = ["claude", "chatgpt", "gemini", "copilot", "grok"];

async function main() {
  const check = process.argv.includes("--check");
  let stale = 0;
  for (const id of GUIDES) {
    const file = path.join(guides, `connect-${id}.md`);
    const text = guideOf(id);
    if (check) {
      if ((await readFile(file, "utf8").catch(() => "")) !== text) {
        stale += 1;
        console.error(`${path.relative(root, file)} is not what the script builds.`);
      }
    } else await writeFile(file, text);
  }
  if (check && stale) process.exit(1);
  console.log(`${GUIDES.length} assistant guides${check ? " checked" : " written"}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
