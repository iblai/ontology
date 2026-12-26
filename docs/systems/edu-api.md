# How to connect ibl.ai to 1EdTech Edu-API

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves 1EdTech Edu-API as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read 1EdTech Edu-API with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The 1EdTech Edu-API tile picked under Systems, beside the HTTP API form it fills: name `edu-api`, a base URL of the shape `https://sis.school.edu/1edtech/eduapi/base/v1p0`, the sign-in fields, the hint and the first endpoints](screenshots/edu-api.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_persons` | `GET /persons` | Lists people; filter finds one by a name or an identifier. |
| `get_person` | `GET /persons/{id}` | Returns one person. |
| `list_students` | `GET /students` | Lists students. |
| `list_staff` | `GET /staff` | Lists staff. |
| `list_academic_sessions` | `GET /academicSessions` | Lists terms and other academic sessions with their dates. |
| `list_session_course_offerings` | `GET /academicSessions/{id}/courseOfferings` | Lists the course offerings of one academic session. |
| `list_course_templates` | `GET /courseTemplates` | Lists catalog courses. |
| `list_course_offerings` | `GET /courseOfferings` | Lists course offerings: the sections taught in a session. |
| `get_course_offering` | `GET /courseOfferings/{id}` | Returns one course offering. |
| `list_course_offering_students` | `GET /courseOfferings/{id}/students` | Lists the students of one course offering. |
| `list_course_offering_staff` | `GET /courseOfferings/{id}/staff` | Lists the staff who teach one course offering. |
| `list_course_offering_enrollments` | `GET /courseOfferings/{id}/enrollments` | Lists the enrollments in one course offering. |
| `list_enrollments` | `GET /enrollments` | Lists enrollments; filter narrows to one person. |
| `list_organizations` | `GET /organizations` | Lists the institution's colleges, schools and departments. |
| `list_affiliations` | `GET /affiliations` | Lists people's affiliations with organizations. |

In a deployment each tool's name starts with the system's, e.g. `edu_api_list_persons`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `edu_api_list_persons`

`GET /persons` · reads

Lists people; filter finds one by a name or an identifier.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_get_person`

`GET /persons/{id}` · reads

Returns one person.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The sourcedId of the Person |

### `edu_api_list_students`

`GET /students` · reads

Lists students.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_staff`

`GET /staff` · reads

Lists staff.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_academic_sessions`

`GET /academicSessions` · reads

Lists terms and other academic sessions with their dates.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_session_course_offerings`

`GET /academicSessions/{id}/courseOfferings` · reads

Lists the course offerings of one academic session.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The sourcedId of the AcademicSession |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_course_templates`

`GET /courseTemplates` · reads

Lists catalog courses.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_course_offerings`

`GET /courseOfferings` · reads

Lists course offerings: the sections taught in a session.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_get_course_offering`

`GET /courseOfferings/{id}` · reads

Returns one course offering.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The sourcedId of the CourseOffering |

### `edu_api_list_course_offering_students`

`GET /courseOfferings/{id}/students` · reads

Lists the students of one course offering.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The sourcedId of the CourseOffering |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_course_offering_staff`

`GET /courseOfferings/{id}/staff` · reads

Lists the staff who teach one course offering.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The sourcedId of the CourseOffering |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_course_offering_enrollments`

`GET /courseOfferings/{id}/enrollments` · reads

Lists the enrollments in one course offering.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The sourcedId of the CourseOffering |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_enrollments`

`GET /enrollments` · reads

Lists enrollments; filter narrows to one person.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_organizations`

`GET /organizations` · reads

Lists the institution's colleges, schools and departments.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

### `edu_api_list_affiliations`

`GET /affiliations` · reads

Lists people's affiliations with organizations.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | Specifices the download segmentation value i.e. the maximum number of records to be contained in the response. Default: 100. |
| `offset` | query | no | Specifices the number of the first record to be supplied in the segmented response message. Default: 0. |
| `filter` | query | no | Specifies that the returned collection should be filtered using the supplied criteria. |
| `sort` | query | no | Specifies that the collection should be sorted on the given data field value. The form of ordering is implementation dependent if the 'orderBy' attribute is not used. |
| `orderBy` | query | no | Specifies whether the collection should be ordered ascending (asc) or descending (desc). |

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A client ID, secret and token address from a student system that serves Edu-API 1.0, such as PeopleSoft Campus Solutions.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**: the customer's own, of the shape `https://sis.school.edu/oauth2/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `EDU_API_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**, filled with `http://purl.1edtech.org/spec/eduapi/v1p0/scope/core.readonly`.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `edu_api_list_persons` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/edu-api/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"edu_api_list_persons","arguments":{}}}'
```

The server makes `GET /persons` on 1EdTech Edu-API with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<1EdTech Edu-API's JSON answer, as text>"
      }
    ]
  }
}
```

The text is 1EdTech Edu-API's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **What to ask the student system for:**
  - a client ID and secret;
  - the token address;
  - the Edu-API base address.
- **The spec requires client credentials.** All REST implementations MUST support OAuth 2.0 client credentials; the provider hosts the token endpoint. Source: https://standards.1edtech.org/edu-api/specifications/standards/v1p0
- **A certified provider: PeopleSoft.**
  - Oracle PeopleSoft Campus Solutions v9.2.35 is certified as an Edu-API v1.0 Education Service Provider (REST). Source: https://site.imsglobal.org/certifications/oracle-corporation/oracle-peoplesoft-campus-solutions
  - Its setup is in `peoplesoft-campus-solutions.md` in this folder.

## How sign-in works

- **The token request:** POST to the provider's token address with `grant_type=client_credentials` and the scopes. The pick file sends the client ID and secret in HTTP Basic. The spec defers the details to the 1EdTech Security Framework: https://www.imsglobal.org/spec/security/v1p1
- **Lifetime:** set by provider policy, with 3,600 seconds recommended. There is no refresh token; ask again.
- **Errors:** 401 means a bad or expired token; 403 means a missing scope (spec above).

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **1EdTech Edu-API** tile.
2. Enter the address, of the shape `https://sis.school.edu/1edtech/eduapi/base/v1p0` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "edu-api",
    "baseUrl": "https://sis.school.edu/1edtech/eduapi/base/v1p0",
    "tokenUrl": "https://sis.school.edu/oauth2/token",
    "clientId": "…",
    "clientSecret": "${EDU_API_SECRET}"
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

Once 1EdTech Edu-API's tools are in a deployed server (here named `edu-api`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/edu-api/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `edu_api_list_persons` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http edu-api https://ontology.school.edu/<platform>/edu-api/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"edu-api": {"type": "http", "url": "https://ontology.school.edu/<platform>/edu-api/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `1EdTech Edu-API` and the URL `https://ontology.school.edu/<platform>/edu-api/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "edu-api": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/edu-api/mcp",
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
  "input": "Which tools do you have from 1EdTech Edu-API?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "edu_api",
      "server_url": "https://ontology.school.edu/<platform>/edu-api/mcp",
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
    "edu-api": {
      "httpUrl": "https://ontology.school.edu/<platform>/edu-api/mcp",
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
      "edu-api": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/edu-api/mcp",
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
    "edu-api": {
      "url": "https://ontology.school.edu/<platform>/edu-api/mcp",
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
    "edu-api": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/edu-api/mcp",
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

- **The spec's base path.** The spec says all paths MUST include `/1edtech/eduapi/base/v1p0`, and the OpenAPI document's server is `https://example.org/1edtech/eduapi/base/v1p0`. The pick file's example base, `https://sis.school.edu/ims/eduapi/v1p0`, does not follow that; the customer enters their provider's real base.
- **Scope URI mismatch.**
  - The OpenAPI document's scope is `http://purl.1edtech.org/spec/eduapi/v1p0/scope/core.readonly`.
  - The pick file asks for `https://purl.imsglobal.org/spec/eduapi/v1p0/scope/core.readonly`, a different string.
  - A strict provider would refuse the pick file's scope. I checked this by reading the document on 2026-12-26; the pick file was not changed (out of scope for this task).
- **Person operations and scope.** The document's scope text says `core.readonly` covers all GETs "except those in PersonManagement". Yet the document's own per-operation security lists `core.readonly` on `/persons`, `/students` and `/staff`. Providers may differ on this.
- **Paging:**
  - `limit` and `offset`.
  - The spec text gives `limit` a default of 100, while the example schema says 50, maximum 50.
  - There is no count header; a short or empty page ends the list.
- **Filters:** use OneRoster's predicates. Providers may support only some, declared through `x-imssf-supported-expressions`.
- Source for paging and filters: the spec page above.

## What was verified and how

- **15 endpoints pass the builder's check** against the public 1EdTech document, https://purl.imsglobal.org/spec/eduapi/v1p0/schema/openapi/eduapi_v1p0_openapi3.json.

## Not verified

- **No live call.** Not checked against any provider.
- **Scope and base.** Whether a provider such as PeopleSoft accepts the pick file's scope URI, and what base path it serves.

## Free test access

- **No public sandbox.** 1EdTech's Edu-API page lists no public reference implementation; it points members to 1EdTech support: https://www.1edtech.org/standards/edu-api
- **Conformance testing** is for members.

## Vendor documents the tools were cut from

- https://purl.imsglobal.org/spec/eduapi/v1p0/schema/openapi/eduapi_v1p0_openapi3.json (version 1.0)
