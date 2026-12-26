# How to connect ibl.ai to Clever

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Clever as 14 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Clever with the credentials you gave the server, which stay on it.

**How it was checked:** Live, every tool: every tool was called against a live system and answered. Details under [What was verified and how](#what-was-verified-and-how).

![The Clever tile picked under Systems, beside the HTTP API form it fills: name `clever`, base URL `https://api.clever.com/v3.0`, the sign-in fields, the hint and the first endpoints](screenshots/clever.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_districts` | `GET /districts` | Returns the district this token belongs to. |
| `list_schools` | `GET /schools` | Lists the district’s schools. |
| `get_school` | `GET /schools/{id}` | Returns one school. |
| `list_school_users` | `GET /schools/{id}/users` | Lists a school’s staff, students and teachers; role picks one kind. |
| `list_users` | `GET /users` | Lists users: students, teachers, staff, district admins and contacts; role picks one kind. |
| `get_user` | `GET /users/{id}` | Returns one user. |
| `list_user_sections` | `GET /users/{id}/sections` | Lists the sections (classes) a student or teacher is in. |
| `list_students_of` | `GET /users/{id}/mystudents` | Lists the students of a teacher or a contact. |
| `list_teachers_of` | `GET /users/{id}/myteachers` | Lists a student’s teachers. |
| `list_sections` | `GET /sections` | Lists sections (classes). |
| `get_section` | `GET /sections/{id}` | Returns one section. |
| `list_section_users` | `GET /sections/{id}/users` | Lists a section’s students and teachers; role picks one kind. |
| `list_courses` | `GET /courses` | Lists courses. |
| `list_terms` | `GET /terms` | Lists terms. |

In a deployment each tool's name starts with the system's, e.g. `clever_list_districts`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `clever_list_districts`

`GET /districts` · reads

Returns the district this token belongs to.

It takes no parameters.

### `clever_list_schools`

`GET /schools` · reads

Lists the district’s schools.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_get_school`

`GET /schools/{id}` · reads

Returns one school.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |

### `clever_list_school_users`

`GET /schools/{id}/users` · reads

Lists a school’s staff, students and teachers; role picks one kind.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |
| `role` | query | no | — |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_list_users`

`GET /users` · reads

Lists users: students, teachers, staff, district admins and contacts; role picks one kind.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `role` | query | no | — |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_get_user`

`GET /users/{id}` · reads

Returns one user.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |

### `clever_list_user_sections`

`GET /users/{id}/sections` · reads

Lists the sections (classes) a student or teacher is in.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_list_students_of`

`GET /users/{id}/mystudents` · reads

Lists the students of a teacher or a contact.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_list_teachers_of`

`GET /users/{id}/myteachers` · reads

Lists a student’s teachers.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_list_sections`

`GET /sections` · reads

Lists sections (classes).

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_get_section`

`GET /sections/{id}` · reads

Returns one section.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |

### `clever_list_section_users`

`GET /sections/{id}/users` · reads

Lists a section’s students and teachers; role picks one kind.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | — |
| `role` | query | no | — |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_list_courses`

`GET /courses` · reads

Lists courses.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

### `clever_list_terms`

`GET /terms` · reads

Lists terms.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | — |
| `starting_after` | query | no | — |

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A district-app token from your Clever App Dashboard.

What the form asks for once the tile is picked:

- **Upstream Auth Header**, filled with `Authorization: Bearer `: add the key after it. On save the key goes to the platform's env file on the server (mode 0600) as `CLEVER_API_KEY`; the stored definition keeps only `Authorization: Bearer ${CLEVER_API_KEY}`.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `clever_list_districts` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/clever/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"clever_list_districts","arguments":{}}}'
```

The server makes `GET /districts` on Clever with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Clever's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Clever's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **A district-app token,** created when a district authorizes the app. Two ways to get it:
  - **From the App Dashboard:** take it from the district's overview.
  - **Programmatically (Clever recommends this):**
    - `GET https://clever.com/oauth/tokens` with the app's client ID and secret lists every district token granted to the app.
    - `?district=<id>` picks one district.
  - Source: https://dev.clever.com/docs/onboarding
- **Secure Sync.** Without it, a district token reaches only `/districts` and related endpoints. Section data needs Secure Sync. Source: https://dev.clever.com/docs/api-overview

## How sign-in works

- **A fixed header:** `Authorization: Bearer <district-app token>`.
- **No refresh.** The token stays valid until rotated or revoked.
- **Tokens can be rotated.** Clever advises storing the district ID, because `/oauth/tokens` "always returns the active token". Sources:
  - https://dev.clever.com/docs/onboarding
  - https://dev.clever.com/docs/build-district-roster-sync-events
- **A 401 means the token is invalid.** Fix it; do not retry. Source: https://dev.clever.com/docs/error-messages

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Clever** tile.
2. Enter the address (`https://api.clever.com/v3.0` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "clever",
    "key": "${CLEVER_KEY}"
  }
]
```

```bash
ONTOLOGY_URL=https://ontology.school.edu ONTOLOGY_PLATFORM=<platform> ONTOLOGY_TOKEN=<admin token> \
  node scripts/seed.mjs systems.json
```

It then shows under **Systems** beside every other system. More in [seeding systems](README.md#seeding-systems-into-a-deployment).

## Connect an agent on os.ibl.ai

Open the deployed server in the console and press **Attach** under **Connect**, pick the agent and the toolsets it may use, then ask the agent a question only this system can answer. The call shows under the server's **Activity** tab. Steps, and the same from the agent's own settings: [connecting agents](../guides/connect-agents.md).

![A deployed server's page, the demo's `institution` server: its endpoint, its tool count and the Connect tab's snippets](screenshots/_deployed-server.png)

![A tool run in the demo server's Playground, with the same sign-in a client would use](screenshots/_playground.png)

## Connect it to Claude, ChatGPT, Gemini and other clients

Once Clever's tools are in a deployed server (here named `clever`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/clever/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `clever_list_districts` and so on, only those in the toolsets the key reaches.

The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Keep the key in an environment variable where the client allows it.

| Client | Sends the header | Reaches a localhost server | Fits |
| --- | --- | --- | --- |
| Claude Code | yes | yes | yes |
| Claude Desktop, claude.ai (custom connector) | yes, as an API key | no: it connects from Anthropic's cloud | yes, on a public HTTPS address on port 443 |
| Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |
| ChatGPT (developer mode app) | no: OAuth or no sign-in only | no | no |
| OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: it connects from OpenAI | yes, on a public HTTPS address |
| Gemini CLI | yes | yes | yes |
| opencode | yes | yes | yes |
| Cursor | yes | yes | yes |
| VS Code (Copilot agent mode) | yes | yes | yes |

### Claude Code

```bash
claude mcp add --transport http clever https://ontology.school.edu/<platform>/clever/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"clever": {"type": "http", "url": "https://ontology.school.edu/<platform>/clever/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Clever` and the URL `https://ontology.school.edu/<platform>/clever/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "clever": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/clever/mcp",
        "--header",
        "Authorization:${AUTH_HEADER}"
      ],
      "env": {
        "AUTH_HEADER": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://github.com/geelen/mcp-remote

### ChatGPT

ChatGPT's developer-mode apps (custom MCP servers) offer OAuth, no authentication, or either; they cannot send this server's `Api-Token` header, so ChatGPT itself cannot connect to it today. Source: https://developers.openai.com/api/docs/guides/developer-mode

With the OpenAI API, the Responses API's `mcp` tool does send a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:

```json
{
  "model": "<model>",
  "input": "Which tools do you have from Clever?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "clever",
      "server_url": "https://ontology.school.edu/<platform>/clever/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      },
      "require_approval": "always"
    }
  ]
}
```

`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create

### Gemini CLI

`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP:

```json
{
  "mcpServers": {
    "clever": {
      "httpUrl": "https://ontology.school.edu/<platform>/clever/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://geminicli.com/docs/tools/mcp-server/

### opencode

`opencode.json` in the project, or the global config; current opencode puts servers under `mcp.servers` and needs `oauth: false` for a server signed in by a header, since it tries OAuth on remote servers otherwise:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "clever": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/clever/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Api-Token {env:ONTOLOGY_TOKEN}"
        }
      }
    }
  }
}
```

Source: https://opencode.ai/docs/mcp-servers/

### Cursor

`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (this project):

```json
{
  "mcpServers": {
    "clever": {
      "url": "https://ontology.school.edu/<platform>/clever/mcp",
      "headers": {
        "Authorization": "Api-Token ${env:ONTOLOGY_TOKEN}"
      }
    }
  }
}
```

Source: https://cursor.com/docs/mcp

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json` in the workspace, or the `mcp.json` of your user profile; VS Code asks for the key once and keeps it:

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "ontology-token",
      "description": "ibl.ai platform token",
      "password": true
    }
  ],
  "servers": {
    "clever": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/clever/mcp",
      "headers": {
        "Authorization": "Api-Token ${input:ontology-token}"
      }
    }
  }
}
```

Source: https://code.visualstudio.com/docs/agents/reference/mcp-configuration

More, with Codex CLI and your own code: [connecting agents and clients](../guides/connect-agents.md).
A worked run with a real client, with screenshots: [connecting opencode](../guides/connect-opencode.md).

## Quirks

- **Paging:**
  - `limit` defaults to 100, maximum 10,000.
  - Pages run by `starting_after` and `ending_before` in ascending ID order. Follow `links` `rel: next` until it is absent; a `next` page can be empty.
  - Paging works only with Secure Sync district tokens.
  - Source: https://dev.clever.com/docs/paging-and-limits
- **Users:**
  - v3 has one `/users` endpoint filtered by `role`: `student`, `teacher`, `staff` or `district_admin`.
  - Read the record's `roles` object.
  - Source: https://dev.clever.com/docs/api-v3-upgrade-guide
  - `list_students_of` needs a teacher's ID.
- **Rate limits:**
  - 1,200 requests per minute per token. Clever's example header shows 1,800, so the figure is inconsistent in its docs.
  - Over the limit you get an empty 429, with `X-RateLimit-*` headers.
  - Source: https://dev.clever.com/docs/error-messages

## What was verified and how

- **All 14 tools returned 200** against Clever's live API, using the public demo token Clever documents.
- **`list_students_of` needs a teacher's ID.**

## Not verified

- **District data.** Behaviour with a real district's token, as opposed to sandbox data, including which fields a district shares.
- **Token expiry.** Whether district tokens ever expire on their own; Clever's pages describe rotation, not expiry.

## Free test access

- **The sandbox district:**
  - Every developer app gets a sandbox district, "{app name} Sandbox". Source: https://dev.clever.com/docs/sync-testing
  - Its token is in App Dashboard > Data Sources > Sandbox District > API Token. Source: https://dev.clever.com/docs/secure-sync-rostering
- **Custom "#DEMO" districts** come from Clever Support: https://dev.clever.com/docs/custom-sandbox-districts
- **Sign-up:** developer sign-up at https://www.clever.com/developer-signup.
- **Live districts** need Clever certification.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/Clever/swagger-api/master/v3.0.yml (version 3.0.0)
