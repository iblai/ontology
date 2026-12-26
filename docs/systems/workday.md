# How to connect ibl.ai to Workday

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Workday as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Workday with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The Workday tile picked under Systems, beside the HTTP API form it fills: name `workday`, a base URL of the shape `https://wd2-impl-services1.workday.com/ccx/api/staffing/v7/acme`, the sign-in fields, the hint and the first endpoints](screenshots/workday.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_workers` | `GET /workers` | Lists workers with their current job; search matches a name. |
| `get_worker` | `GET /workers/{ID}` | Returns one worker and their current staffing information. |
| `list_service_dates` | `GET /workers/{ID}/serviceDates` | Lists a worker’s service dates: hire date, continuous service and the like. |
| `list_worker_skills` | `GET /workers/{ID}/skillItems` | Lists a worker’s skills. |
| `list_supervisory_orgs` | `GET /supervisoryOrganizations` | Lists supervisory organizations. |
| `get_supervisory_org` | `GET /supervisoryOrganizations/{ID}` | Returns one supervisory organization. |
| `list_org_members` | `GET /supervisoryOrganizations/{ID}/members` | Lists the members of a supervisory organization. |
| `get_org_chart` | `GET /supervisoryOrganizations/{ID}/orgChart` | Returns the organization chart under a supervisory organization. |
| `list_jobs` | `GET /jobs` | Lists jobs. |
| `get_job` | `GET /jobs/{ID}` | Returns one job. |
| `list_job_profiles` | `GET /jobProfiles` | Lists job profiles. |
| `get_job_profile` | `GET /jobProfiles/{ID}` | Returns one job profile. |
| `list_job_families` | `GET /jobFamilies` | Lists job families. |

In a deployment each tool's name starts with the system's, e.g. `workday_list_workers`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `workday_list_workers`

`GET /workers` · reads

Lists workers with their current job; search matches a name.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `search` | query | no | Searches workers by name or worker ID. The search is case-insensitive. You can include space-delimited search strings for an OR search. |
| `email` | query | no | Only return workers whose email matches. |
| `includeTerminatedWorkers` | query | no | Include terminated workers in the output |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_get_worker`

`GET /workers/{ID}` · reads

Returns one worker and their current staffing information.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Employee_ID, Contingent_Worker_ID - **Named entry**: Valid values: `me`. |

### `workday_list_service_dates`

`GET /workers/{ID}/serviceDates` · reads

Lists a worker’s service dates: hire date, continuous service and the like.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Employee_ID, Contingent_Worker_ID - **Named entry**: Valid values: `me`. |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_list_worker_skills`

`GET /workers/{ID}/skillItems` · reads

Lists a worker’s skills.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Employee_ID, Contingent_Worker_ID - **Named entry**: Valid values: `me`. |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_list_supervisory_orgs`

`GET /supervisoryOrganizations` · reads

Lists supervisory organizations.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_get_supervisory_org`

`GET /supervisoryOrganizations/{ID}` · reads

Returns one supervisory organization.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Organization_Reference_ID |

### `workday_list_org_members`

`GET /supervisoryOrganizations/{ID}/members` · reads

Lists the members of a supervisory organization.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Organization_Reference_ID |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_get_org_chart`

`GET /supervisoryOrganizations/{ID}/orgChart` · reads

Returns the organization chart under a supervisory organization.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Organization_Reference_ID |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_list_jobs`

`GET /jobs` · reads

Lists jobs.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_get_job`

`GET /jobs/{ID}` · reads

Returns one job.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Position_ID |

### `workday_list_job_profiles`

`GET /jobProfiles` · reads

Lists job profiles.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

### `workday_get_job_profile`

`GET /jobProfiles/{ID}` · reads

Returns one job profile.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `ID` | path | yes | The Workday ID of the resource. Accepts: - **Workday ID**: Workday ID (32-character lowercase hexadecimal string). - **Reference ID**: Workday reference ID (Type=Value). Valid types: Job_Profile_ID |

### `workday_list_job_families`

`GET /jobFamilies` · reads

Lists job families.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | The maximum number of objects in a single response. The default is 20. The maximum is 100. |
| `offset` | query | no | The zero-based index of the first object in a response collection. The default is 0. Use offset with the limit parameter to control paging of a response collection. Example: If limit is 5 and offset is 9, the response returns a collection of 5 objects starting with the 10th object. |

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An API client for integrations and its refresh token; View API Clients in Workday shows both addresses.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Refresh token**.
- **Token URL**: the customer's own, of the shape `https://wd2-impl-services1.workday.com/ccx/oauth2/acme/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `WORKDAY_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token**: required; it goes to the platform's env file on the server (mode 0600) as `WORKDAY_OAUTH_REFRESH_TOKEN`, read by the gateway alone, which renews it.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `workday_list_workers` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/workday/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"workday_list_workers","arguments":{}}}'
```

The server makes `GET /workers` on Workday with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Workday's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Workday's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **Register an API client.** A Workday security administrator runs the **Register API Client for Integrations** task:
  - Leave **Non-Expiring Refresh Tokens** ticked; it is the default and "Prevents the refresh token from timing out".
  - Choose the functional areas to cover as the scope. Staffing is the one these tools use.
  - Workday recommends **Include Workday Owned Scope**.
- **Make a refresh token.**
  1. From the client's related actions, choose API Client > **Manage Refresh Tokens for Integrations**.
  2. Pick the Workday account (an integration system user).
  3. Click **Generate New Refresh Token** and copy it.
  - Workday notes "You can't perform these steps as an Integration System User".
  - Source: https://doc.workday.com/admin-guide/en-us/workday-studio/integration-design/common-components/the-prismanalytics-subassembly/tzr1533120600898.html
  - Another example of the same flow: https://doc.workday.com/admin-guide/en-us/workday-data-cloud/data-out/workday-data-lake/register-api-client-for-data-lake--refresh-token-g.html
- **Find the addresses.** The **View API Clients** report shows the "Workday REST API Endpoint" and the token endpoint. Source: https://doc.workday.com/admin-guide/en-us/workday-studio/integration-design/common-components/the-prismanalytics-subassembly/qjw1533213809425.html
- **Hand over** to us:
  - the client ID and secret;
  - the refresh token;
  - the token endpoint;
  - the Staffing REST base, e.g. `https://<host>/ccx/api/staffing/v7/<tenant>`.

## How sign-in works

- **The token request:** OAuth 2.0 refresh-token grant at the tenant's token endpoint, client ID and secret in HTTP Basic.
- **Token rotation:** with non-expiring refresh tokens, the same refresh token keeps working.
- **Access token lifetime:** not stated on a public page I found for integration clients. The host renews when a token is near expiry, or on a 401.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Workday** tile.
2. Enter the address, of the shape `https://wd2-impl-services1.workday.com/ccx/api/staffing/v7/acme` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "workday",
    "baseUrl": "https://wd2-impl-services1.workday.com/ccx/api/staffing/v7/acme",
    "tokenUrl": "https://wd2-impl-services1.workday.com/ccx/oauth2/acme/token",
    "clientId": "…",
    "clientSecret": "${WORKDAY_SECRET}",
    "refreshToken": "${WORKDAY_REFRESH_TOKEN}"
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

Once Workday's tools are in a deployed server (here named `workday`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/workday/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `workday_list_workers` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http workday https://ontology.school.edu/<platform>/workday/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"workday": {"type": "http", "url": "https://ontology.school.edu/<platform>/workday/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Workday` and the URL `https://ontology.school.edu/<platform>/workday/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "workday": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/workday/mcp",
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
  "input": "Which tools do you have from Workday?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "workday",
      "server_url": "https://ontology.school.edu/<platform>/workday/mcp",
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
    "workday": {
      "httpUrl": "https://ontology.school.edu/<platform>/workday/mcp",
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
      "workday": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/workday/mcp",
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
    "workday": {
      "url": "https://ontology.school.edu/<platform>/workday/mcp",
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
    "workday": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/workday/mcp",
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
  - `limit` defaults to 20, maximum 100; `offset` defaults to 0.
  - Answers carry `data` and `total`.
  - Source: https://developer.workday.com/documentation/GUID-85810465-bcfb-4fdf-a26d-55eaff3968a8-enHYPHENus/WorkdayRESTAPIFundamentals
- **Throttling:** Workday may answer 429 under load; back off and retry. Source: https://developer.workday.com/documentation/dan1370797408285/ReferenceIntegrationsEIBandWebServiceLimits
- **Versions in the URL:**
  - The service and its version are in the base address (`staffing/v7`).
  - The tenant name is the last segment.
  - Hosts differ by data centre and environment, e.g. `wd2-impl-services1` for an implementation tenant.
- **Results are scoped.** What comes back depends on the security groups of the Workday account the refresh token belongs to.

## What was verified and how

- **Built from Workday's published OpenAPI document**, the source the pick file names: the Staffing v7 OAS2 file at https://community.workday.com/sites/default/files/file-hosting/restapi/staffing_v7_20261121_oas2.json.
- **No live read was made this round.**

## Not verified

- **No live call.**
- **The token endpoint path** `/ccx/oauth2/<tenant>/token` used as the example is not confirmed on a public Workday page.
- **Access token lifetime** for integration clients.

## Free test access

- **No public sandbox.** Workday's documentation assumes a customer tenant; customers test in their implementation or sandbox tenants. No self-service developer tenant was found.

## Vendor documents the tools were cut from

- https://community.workday.com/sites/default/files/file-hosting/restapi/staffing_v7_20261121_oas2.json (version v7)
