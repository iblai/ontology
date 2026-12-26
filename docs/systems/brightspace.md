# How to connect ibl.ai to D2L Brightspace

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves D2L Brightspace as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read D2L Brightspace with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The D2L Brightspace tile picked under Systems, beside the HTTP API form it fills: name `brightspace`, a base URL of the shape `https://school.brightspace.com`, the sign-in fields, the hint and the first endpoints](screenshots/brightspace.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_api_versions` | `GET /d2l/api/versions/` | Lists the API versions this Brightspace site serves, by product (lp, le). |
| `list_users` | `GET /d2l/api/lp/{version}/users/` | Lists users; finds one by org-defined ID, username or email. |
| `get_user` | `GET /d2l/api/lp/{version}/users/{userId}` | Returns one user. |
| `list_user_enrollments` | `GET /d2l/api/lp/{version}/enrollments/users/{userId}/orgUnits/` | Lists the courses and org units a user is enrolled in, with the role in each. |
| `list_course_enrollments` | `GET /d2l/api/lp/{version}/enrollments/orgUnits/{orgUnitId}/users/` | Lists the users enrolled in a course or org unit. |
| `get_course` | `GET /d2l/api/lp/{version}/courses/{orgUnitId}` | Returns one course offering: its name, code, dates and whether it is active. |
| `list_org_units` | `GET /d2l/api/lp/{version}/orgstructure/` | Lists org units; narrows by type, name or code. |
| `list_classlist` | `GET /d2l/api/le/{version}/{orgUnitId}/classlist/paged/` | Lists a course's classlist a page at a time; the answer's Next address gives the following page. |
| `list_grade_items` | `GET /d2l/api/le/{version}/{orgUnitId}/grades/` | Lists a course's grade items. |
| `get_final_grade` | `GET /d2l/api/le/{version}/{orgUnitId}/grades/final/values/{userId}` | Returns a user's final grade in a course. |
| `list_user_grades` | `GET /d2l/api/le/{version}/{orgUnitId}/grades/values/{userId}/` | Lists a user's grade for every grade item in a course. |
| `get_course_contents` | `GET /d2l/api/le/{version}/{orgUnitId}/content/toc` | Returns a course's table of contents: its modules and topics. |
| `list_assignment_folders` | `GET /d2l/api/le/{version}/{orgUnitId}/dropbox/folders/` | Lists a course's assignment folders with their due dates. |

In a deployment each tool's name starts with the system's, e.g. `brightspace_list_api_versions`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `brightspace_list_api_versions`

`GET /d2l/api/versions/` · reads

Lists the API versions this Brightspace site serves, by product (lp, le).

It takes no parameters.

### `brightspace_list_users`

`GET /d2l/api/lp/{version}/users/` · reads

Lists users; finds one by org-defined ID, username or email.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgDefinedId` | query | no | The student or staff number the institution set. |
| `userName` | query | no | The sign-in name. |
| `externalEmail` | query | no | The user's email address. |
| `bookmark` | query | no | The bookmark the page before gave, for the next page. |

### `brightspace_get_user`

`GET /d2l/api/lp/{version}/users/{userId}` · reads

Returns one user.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `userId` | path | yes | The user's Brightspace ID. |

### `brightspace_list_user_enrollments`

`GET /d2l/api/lp/{version}/enrollments/users/{userId}/orgUnits/` · reads

Lists the courses and org units a user is enrolled in, with the role in each.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `userId` | path | yes | The user's Brightspace ID. |
| `orgUnitTypeId` | query | no | — |
| `roleId` | query | no | — |
| `bookmark` | query | no | The bookmark the page before gave, for the next page. |

### `brightspace_list_course_enrollments`

`GET /d2l/api/lp/{version}/enrollments/orgUnits/{orgUnitId}/users/` · reads

Lists the users enrolled in a course or org unit.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |
| `roleId` | query | no | — |
| `bookmark` | query | no | The bookmark the page before gave, for the next page. |

### `brightspace_get_course`

`GET /d2l/api/lp/{version}/courses/{orgUnitId}` · reads

Returns one course offering: its name, code, dates and whether it is active.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |

### `brightspace_list_org_units`

`GET /d2l/api/lp/{version}/orgstructure/` · reads

Lists org units; narrows by type, name or code.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitType` | query | no | — |
| `orgUnitCode` | query | no | — |
| `orgUnitName` | query | no | — |
| `bookmark` | query | no | The bookmark the page before gave, for the next page. |

### `brightspace_list_classlist`

`GET /d2l/api/le/{version}/{orgUnitId}/classlist/paged/` · reads

Lists a course's classlist a page at a time; the answer's Next address gives the following page.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |
| `searchTerm` | query | no | Text to find in a person's name, username or org-defined ID. |
| `roleId` | query | no | Keep only the people who hold this role in the course. |

### `brightspace_list_grade_items`

`GET /d2l/api/le/{version}/{orgUnitId}/grades/` · reads

Lists a course's grade items.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |

### `brightspace_get_final_grade`

`GET /d2l/api/le/{version}/{orgUnitId}/grades/final/values/{userId}` · reads

Returns a user's final grade in a course.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |
| `userId` | path | yes | The user's Brightspace ID. |

### `brightspace_list_user_grades`

`GET /d2l/api/le/{version}/{orgUnitId}/grades/values/{userId}/` · reads

Lists a user's grade for every grade item in a course.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |
| `userId` | path | yes | The user's Brightspace ID. |

### `brightspace_get_course_contents`

`GET /d2l/api/le/{version}/{orgUnitId}/content/toc` · reads

Returns a course's table of contents: its modules and topics.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |

### `brightspace_list_assignment_folders`

`GET /d2l/api/le/{version}/{orgUnitId}/dropbox/folders/` · reads

Lists a course's assignment folders with their due dates.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `version` | path | yes | The API version the site serves, e.g. 1.49 for lp and 1.82 for le; GET /d2l/api/versions/ lists them. |
| `orgUnitId` | path | yes | The course offering's or org unit's ID. |

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://auth.brightspace.com/core/connect/token`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An OAuth 2.0 app registered in Brightspace (Manage Extensibility) and a refresh token signed in for by a service user; Brightspace gives a new refresh token on each renewal, which the server keeps.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Refresh token**.
- **Token URL**, filled with `https://auth.brightspace.com/core/connect/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `BRIGHTSPACE_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token**: required; it goes to the platform's env file on the server (mode 0600) as `BRIGHTSPACE_OAUTH_REFRESH_TOKEN`, read by the gateway alone, which renews it.
- **Credentials in the body** ticked: the client ID and secret go in the form body.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `brightspace_list_api_versions` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/brightspace/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"brightspace_list_api_versions","arguments":{}}}'
```

The server makes `GET /d2l/api/versions/` on D2L Brightspace with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<D2L Brightspace's JSON answer, as text>"
      }
    ]
  }
}
```

The text is D2L Brightspace's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **The Brightspace site's address**, e.g. `https://school.brightspace.com`.
- **An OAuth 2.0 app registered by a Brightspace admin**, under Manage Extensibility > OAuth 2.0 > Register an app. Source: https://docs.valence.desire2learn.com/basic/oauth2.html
  - **Grant:** Authorization Code.
  - **Redirect URI:** a valid one, e.g. the one used to get the first refresh token.
  - **Scopes:** space-separated `<group>:<resource>:<action>`, e.g. `users:userdata:read`. `core:*:*` is a fallback scope that must be registered and requested explicitly.
  - **Access token lifetime:** chosen at registration.
  - **"Enable refresh tokens":** must be ticked.
  - **Agreement:** accept the Non-Commercial Developer Agreement.
- **A refresh token.** A dedicated service user signs in once through the authorization code flow with those scopes. The client ID, client secret and resulting refresh token are handed to us.

## How sign-in works

- **The token request:** OAuth 2.0 refresh-token grant at `https://auth.brightspace.com/core/connect/token`, client ID and secret in the form body.
- **Access token lifetime:** set at registration, between 1,800 and 72,000 seconds.
- **Refresh tokens rotate.** Each renewal exchanges "a single-use, unexpired refresh token" for a new access and refresh pair. The host must keep the new refresh token every time; reusing an old one fails. Source: https://docs.valence.desire2learn.com/basic/oauth2.html
- **Refresh token lifetime** is not given in D2L's reference; community posts say weeks. Source: https://community.d2l.com/brightspace/kb/articles/1196-how-to-obtain-an-oauth-2-0-refresh-token
- **Client-credentials grant not used.** D2L also offers one, with a signed JWT assertion and a JWKS URL. The host does not sign JWT assertions, so that grant is not used.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **D2L Brightspace** tile.
2. Enter the address, of the shape `https://school.brightspace.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "brightspace",
    "baseUrl": "https://school.brightspace.com",
    "clientId": "…",
    "clientSecret": "${BRIGHTSPACE_SECRET}",
    "refreshToken": "${BRIGHTSPACE_REFRESH_TOKEN}"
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

Once D2L Brightspace's tools are in a deployed server (here named `brightspace`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/brightspace/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `brightspace_list_api_versions` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http brightspace https://ontology.school.edu/<platform>/brightspace/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"brightspace": {"type": "http", "url": "https://ontology.school.edu/<platform>/brightspace/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `D2L Brightspace` and the URL `https://ontology.school.edu/<platform>/brightspace/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "brightspace": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/brightspace/mcp",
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
  "input": "Which tools do you have from D2L Brightspace?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "brightspace",
      "server_url": "https://ontology.school.edu/<platform>/brightspace/mcp",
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
    "brightspace": {
      "httpUrl": "https://ontology.school.edu/<platform>/brightspace/mcp",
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
      "brightspace": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/brightspace/mcp",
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
    "brightspace": {
      "url": "https://ontology.school.edu/<platform>/brightspace/mcp",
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
    "brightspace": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/brightspace/mcp",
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

- **API versions in the path.** Each product (`lp`, `le`) has its own version in the path. `GET /d2l/api/versions/` lists what the site serves, and clients should check before calling. Source: https://docs.valence.desire2learn.com/basic/conventions.html
- **Paging takes two forms.** Source: https://docs.valence.desire2learn.com/basic/apicall.html
  - `PagedResultSet` returns `PagingInfo.Bookmark` and `HasMoreItems`; pass `bookmark` back for the next page.
  - `ObjectListPage`, as in the paged classlist, gives a `Next` URL.
- **Rate limiting** is a token bucket. Over the limit the site answers 429. Headers: `X-Rate-Limit-Remaining`, `X-Request-Cost`, `X-Rate-Limit-Reset`, `Retry-After`. Without them, rate limiting is off for that site (same page).

## What was verified and how

- **Routes:** all 13 routes and their parameters matched D2L's published reference (docs.valence.desire2learn.com).
- **Token endpoint:** the live token endpoint rejected a junk client ID as expected.
- **No successful read** was made.

## Not verified

- **No real data.** No call returned data, so response shapes and the version numbers a given site serves are unchecked.
- **Refresh token lifetime.** Not stated by D2L.

## Free test access

- **No public sandbox.** D2L provides test servers through its partner programme. Sources:
  - https://docs.valence.desire2learn.com/tools/index.html
  - https://www.d2l.com/partners/
- **Otherwise,** a customer's own test site is the realistic path.
