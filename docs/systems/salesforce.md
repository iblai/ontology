# How to connect ibl.ai to Salesforce

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Salesforce as 10 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Salesforce with the credentials you gave the server, which stay on it.

**How it was checked:** Live, every tool: every tool was called against a live system and answered. Details under [What was verified and how](#what-was-verified-and-how).

![The Salesforce tile picked under Systems, beside the HTTP API form it fills: name `salesforce`, a base URL of the shape `https://acme.my.salesforce.com/services/data/v68.0`, the sign-in fields, the hint and the first endpoints](screenshots/salesforce.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `query` | `GET /query` | Runs a SOQL query and returns the matching records, e.g. open opportunities, an account’s contacts or a customer’s cases. |
| `query_more` | `GET /query/{locator}` | Returns the next batch of a query, by the locator at the end of its nextRecordsUrl. |
| `search` | `GET /search` | Runs a SOSL search across objects, e.g. a name that might be an account, a contact or a lead. |
| `list_recent` | `GET /recent` | Lists the records the run-as user viewed or referenced most recently. |
| `list_objects` | `GET /sobjects` | Lists every object the org holds, standard and custom, with its name and label. |
| `describe_object` | `GET /sobjects/{object}/describe` | Returns an object’s fields, their types and picklist values, and its relationships: what a query or a write must name. |
| `get_record` | `GET /sobjects/{object}/{id}` | Returns one record by its ID. |
| `create_record` | `POST /sobjects/{object}` | Creates a record and returns its ID. Body: the fields, e.g. for a Case {"Subject", "Description", "AccountId", "ContactId", "Priority": "High", "Origin": "Web"}; for a Task {"Subject", "WhatId", "WhoId", "ActivityDate"}. |
| `update_record` | `PATCH /sobjects/{object}/{id}` | Changes a record’s fields, e.g. an opportunity’s stage. Body: the fields to change, e.g. {"StageName": "Closed Won"}; returns nothing on success. |
| `get_limits` | `GET /limits` | Returns the org’s API limits and what is left of each, e.g. DailyApiRequests. |

In a deployment each tool's name starts with the system's, e.g. `salesforce_query`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `salesforce_query`

`GET /query` · reads

Runs a SOQL query and returns the matching records, e.g. open opportunities, an account’s contacts or a customer’s cases.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `q` | query | no | The SOQL, e.g. SELECT Id, Name, StageName, Amount, CloseDate FROM Opportunity WHERE IsClosed = false ORDER BY CloseDate LIMIT 50. |

### `salesforce_query_more`

`GET /query/{locator}` · reads

Returns the next batch of a query, by the locator at the end of its nextRecordsUrl.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `locator` | path | yes | The last part of nextRecordsUrl from the batch before. |

### `salesforce_search`

`GET /search` · reads

Runs a SOSL search across objects, e.g. a name that might be an account, a contact or a lead.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `q` | query | no | The SOSL, e.g. FIND {Rivera} IN NAME FIELDS RETURNING Contact(Id, Name, Email), Lead(Id, Name, Company). |

### `salesforce_list_recent`

`GET /recent` · reads

Lists the records the run-as user viewed or referenced most recently.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `limit` | query | no | How many records to return; at most 200. |

### `salesforce_list_objects`

`GET /sobjects` · reads

Lists every object the org holds, standard and custom, with its name and label.

It takes no parameters.

### `salesforce_describe_object`

`GET /sobjects/{object}/describe` · reads

Returns an object’s fields, their types and picklist values, and its relationships: what a query or a write must name.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `object` | path | yes | The object’s API name, e.g. Account, Opportunity, Case or a custom Invoice__c. |

### `salesforce_get_record`

`GET /sobjects/{object}/{id}` · reads

Returns one record by its ID.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `object` | path | yes | The object’s API name, e.g. Account or Case. |
| `id` | path | yes | The record’s 15- or 18-character ID. |
| `fields` | query | no | The fields to return, separated by commas; leave out for all. |

### `salesforce_create_record`

`POST /sobjects/{object}` · writes: left unticked when the tile fills the form

Creates a record and returns its ID. Body: the fields, e.g. for a Case {"Subject", "Description", "AccountId", "ContactId", "Priority": "High", "Origin": "Web"}; for a Task {"Subject", "WhatId", "WhoId", "ActivityDate"}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `object` | path | yes | The object’s API name, e.g. Case, Task, Lead or Contact. |
| `body` | body | yes | The JSON body to send, as one object. |

### `salesforce_update_record`

`PATCH /sobjects/{object}/{id}` · writes: left unticked when the tile fills the form

Changes a record’s fields, e.g. an opportunity’s stage. Body: the fields to change, e.g. {"StageName": "Closed Won"}; returns nothing on success.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `object` | path | yes | The object’s API name. |
| `id` | path | yes | The record’s 15- or 18-character ID. |
| `body` | body | yes | The JSON body to send, as one object. |

### `salesforce_get_limits`

`GET /limits` · reads

Returns the org’s API limits and what is left of each, e.g. DailyApiRequests.

It takes no parameters.

## How does the server sign in?

OAuth 2.0 client credentials; token address `/services/oauth2/token`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: Your org’s My Domain address and the consumer key and secret of an External Client App (or Connected App) with the client credentials flow turned on and a run-as user whose access covers the objects the agent reads and writes.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**, filled with `/services/oauth2/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `SALESFORCE_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** ticked: the client ID and secret go in the form body.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `salesforce_query` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/salesforce/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"salesforce_query","arguments":{"q":"SELECT Id, Name, Industry FROM Account WHERE Name LIKE '\''ibl.ai ontology live test%'\''"}}}'
```

The server makes `GET /query` on Salesforce with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Salesforce's JSON answer, as text>"
      }
    ]
  }
}
```

Recorded answer: `totalSize` 2 and the two test Accounts, against a Developer Edition org on 2026-12-26, as recorded below.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **An External Client App with the client credentials flow.** This is the setup proven live on 2026-12-26 (a Connected App was not needed):
  - In Setup, External Client App Manager: create the app and enable OAuth.
  - OAuth scope: "Manage user data via APIs (api)" is enough for every tool.
  - Tick **Enable Client Credentials Flow** twice: in the app's OAuth settings, and again in its OAuth policies, where the run-as ("Run As") user is chosen.
  - Source (search summary; the help page renders by JavaScript): https://help.salesforce.com/s/articleView?id=xcloud.configure_client_credentials_flow_for_external_client_apps.htm&type=5
- **The run-as user** is who every call acts as: give it object and field access only to what the agent should read (Account, Contact, Opportunity, Case, Lead, Task) and create/edit only where it writes. `get_limits` also needs View Setup and Configuration.
- **Hand over:** the consumer key (client ID), the consumer secret, and the org's My Domain address, e.g. `https://acme.my.salesforce.com`. `login.salesforce.com` does not serve this flow: a live token request there answered 400.
- **Scopes** are set on the app; the token request carries none. Live, the token answered with scope `api`.

## How sign-in works

- **The token request:** `POST https://<my-domain>/services/oauth2/token` with `grant_type=client_credentials`, `client_id` and `client_secret` in the form body. Calls then send `Authorization: Bearer <token>`.
- **No refresh token.** The host asks again on expiry or on a 401; the lifetime follows the org's session settings.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Salesforce** tile.
2. Enter the address, of the shape `https://acme.my.salesforce.com/services/data/v68.0` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "salesforce",
    "baseUrl": "https://acme.my.salesforce.com/services/data/v68.0",
    "clientId": "…",
    "clientSecret": "${SALESFORCE_SECRET}"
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

Once Salesforce's tools are in a deployed server (here named `salesforce`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/salesforce/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `salesforce_query` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http salesforce https://ontology.school.edu/<platform>/salesforce/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"salesforce": {"type": "http", "url": "https://ontology.school.edu/<platform>/salesforce/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Salesforce` and the URL `https://ontology.school.edu/<platform>/salesforce/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "salesforce": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/salesforce/mcp",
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
  "input": "Which tools do you have from Salesforce?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "salesforce",
      "server_url": "https://ontology.school.edu/<platform>/salesforce/mcp",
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
    "salesforce": {
      "httpUrl": "https://ontology.school.edu/<platform>/salesforce/mcp",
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
      "salesforce": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/salesforce/mcp",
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
    "salesforce": {
      "url": "https://ontology.school.edu/<platform>/salesforce/mcp",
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
    "salesforce": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/salesforce/mcp",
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

- **The version is in the base address.** The example uses `v68.0`, the version in Salesforce's current REST examples; `/services/data/` lists the versions an org serves, and `latest` may stand in for a number. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-versions.md
- **Query paging:** a SOQL query returns up to 2,000 records a batch (live: 2,000 at v68.0, 1,972 at v62.0 for the same query, so do not count on exactly 2,000); `done: false` with `nextRecordsUrl` means more, fetched with `query_more` and the locator. Sources: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-query.md and https://developer.salesforce.com/docs/platform/api-rest/guide/resources-query-more-results.md
- **Recently viewed:** `list_recent` returns at most 200 records, the size of RecentlyViewed. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-recent-items.md
- **Writes:** `create_record` POSTs to `/sobjects/{object}/` and returns the new ID; `update_record` PATCHes `/sobjects/{object}/{id}` and returns no body on success (live: 204, which the tool hands the agent as an empty answer).
- **Search lags writes.** SOSL reads a search index: a record created through `create_record` was not found by `search` for about a minute, while `query` found it at once. Sources: https://developer.salesforce.com/docs/platform/api-rest/guide/dome-sobject-create.md and https://developer.salesforce.com/docs/platform/api-rest/guide/dome-update-fields.md
- **Daily limits:** `get_limits` returns `DailyApiRequests` among others, accurate within five minutes, and needs View Setup and Configuration. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-limits.md. Past the daily cap calls fail with 403 `REQUEST_LIMIT_EXCEEDED` (as recorded in this repo's salesforce-education notes).
- **Generic by design.** One set of tools covers every object, standard or custom: `describe_object` first, then `query` and the record tools.

## What was verified and how

- **Live, on 2026-12-26, against a Developer Edition org**, through the host's own path (the console's save, a server with `salesforce-reads` and `salesforce-writes`, the gateway's `tools/list` and `tools/call`), with `lib/library/live.e2e.test.ts`. Base address `https://<my-domain>/services/data/v68.0`; `GET /services/data` listed 39 versions, 31.0 to 68.0, v68.0 and v62.0 among them.
  - **Sign-in:** the save's token request to `/services/oauth2/token` (client credentials, ID and secret in the form) answered 200 (checked directly too). The secret was in the env file only, and neither it nor the token was in any other file the host wrote or in any answer.
  - Every call below answered 2xx (the runtime turns any other status into an error, which the test fails on) with JSON.
  - **`tools/list`** listed exactly the 10 tools, none with a credential parameter.
  - **`list_objects`:** `sobjects` of 1,740. **`describe_object`** Account: 70 fields. **`get_limits`:** the limits object (`DailyApiRequests` among them), so the run-as user had View Setup and Configuration.
  - **`create_record`** Account `{"Name": "ibl.ai ontology live test 2026-12-26", "Description": …}`: created, answering `id`, `success`, `errors`. **`update_record`** of that ID with `Description` and `Industry: "Education"`: no body, as Salesforce's 204. **`get_record`** with `fields=Id,Name,Description,Industry,CreatedDate`: `Industry` read back as Education.
  - **`query`** `SELECT Id, Name, Industry FROM Account WHERE Name LIKE 'ibl.ai ontology live test%'`: `totalSize` 2 (a first run, whose output was hidden, had created one too). **`query`** `SELECT Id, Field, PermissionsRead FROM FieldPermissions`: 2,000 records of 21,922, `done: false` and a `nextRecordsUrl`; **`query_more`** with that URL's last segment: the next 2,000 and a further locator.
  - **`search`** `FIND {ontology live test} IN NAME FIELDS RETURNING Account(Id, Name)`: no records right after the create, 2 records about a minute later.
  - **`list_recent`** `limit=10`: a list of 3.
  - The org held no sample Accounts, Contacts, Opportunities, Cases or Leads visible to the run-as user (each `COUNT()` was 0 before the test), so the reads ran on the test records and `FieldPermissions` (and `User`, in the Education Cloud run).
  - Two test Accounts named "ibl.ai ontology live test 2026-12-26" were left in the org: the system has no delete tool.
- **Every path and parameter** was written by hand from Salesforce's REST API Developer Guide, read on 2026-12-26 through its markdown pages (the HTML pages refuse automated fetchers; they were read in a browser pane): Query, Query More Results, Search (`q`), Recently Viewed Items (`limit`), Describe Global (`/sobjects/`), sObject Describe, sObject Rows (get, with its comma-delimited `fields` parameter, https://developer.salesforce.com/docs/platform/api-rest/guide/resources-sobject-retrieve-get.md), Create a Record, Update a Record, Limits, Versions. `node scripts/library.mjs salesforce --check` passes.
- **`login.salesforce.com`:** a client credentials token request there answered 400; the flow needs the My Domain host.

## Not verified

- **A Connected App** in place of the External Client App: the same flow is documented for it, but only the External Client App was tried.
- **Custom objects:** none was read or written; the tools are generic, so `describe_object` then `query` is the path.

## Free test access

- **Developer Edition:** a free org that expires if not logged into, sign-up at https://developer.salesforce.com/signup (the page refused the fetcher).
