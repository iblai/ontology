# How to connect ibl.ai to Databricks

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Databricks as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Databricks with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The Databricks tile picked under Systems, beside the HTTP API form it fills: name `databricks`, a base URL of the shape `https://dbc-a1b2c3d4-e5f6.cloud.databricks.com`, the sign-in fields, the hint and the first endpoints](screenshots/databricks.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `execute_sql` | `POST /api/2.0/sql/statements` | Runs a SQL statement on a SQL warehouse and waits up to wait_timeout for its result; a statement still running returns its statement_id to poll. Body: {"warehouse_id", "statement": "SELECT … LIMIT 100", "catalog", "schema", "wait_timeout": "30s", "parameters": [{"name", "value"}]}. |
| `get_statement` | `GET /api/2.0/sql/statements/{statement_id}` | Returns a statement’s status and, once it has succeeded, the first chunk of its result. |
| `get_result_chunk` | `GET /api/2.0/sql/statements/{statement_id}/result/chunks/{chunk_index}` | Returns one later chunk of a statement’s result; the chunk before names the next in next_chunk_index. |
| `list_warehouses` | `GET /api/2.0/sql/warehouses` | Lists the workspace’s SQL warehouses with their IDs, sizes and states. |
| `list_query_history` | `GET /api/2.0/sql/history/queries` | Lists queries run on SQL warehouses and serverless compute, most recent first. |
| `list_catalogs` | `GET /api/2.1/unity-catalog/catalogs` | Lists the Unity Catalog catalogs the principal can see. |
| `list_schemas` | `GET /api/2.1/unity-catalog/schemas` | Lists the schemas in a catalog. |
| `list_tables` | `GET /api/2.1/unity-catalog/tables` | Lists the tables and views in a schema, with their columns unless omit_columns is true. |
| `get_table` | `GET /api/2.1/unity-catalog/tables/{full_name}` | Returns one table: its columns and their types, owner, comment and storage. |
| `list_jobs` | `GET /api/2.2/jobs/list` | Lists the workspace’s jobs; name matches a job’s name exactly. |
| `get_job` | `GET /api/2.2/jobs/get` | Returns one job’s settings: its tasks, schedule and owner. |
| `list_job_runs` | `GET /api/2.2/jobs/runs/list` | Lists job runs, newest first, for one job or all; start_time_from and start_time_to are milliseconds since the epoch. |
| `get_job_run` | `GET /api/2.2/jobs/runs/get` | Returns one job run: its state, result, timing and tasks. |
| `get_run_output` | `GET /api/2.2/jobs/runs/get-output` | Returns the output and any error of one task run; a job with several tasks takes a task’s run_id from get_job_run. |
| `list_clusters` | `GET /api/2.1/clusters/list` | Lists the workspace’s pinned and active clusters and those terminated in the last 30 days. |
| `run_job` | `POST /api/2.2/jobs/run-now` | Starts a run of an existing job now. Body: {"job_id", "job_parameters": {"name": "value"}}. |

In a deployment each tool's name starts with the system's, e.g. `databricks_execute_sql`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `databricks_execute_sql`

`POST /api/2.0/sql/statements` · writes: left unticked when the tile fills the form

Runs a SQL statement on a SQL warehouse and waits up to wait_timeout for its result; a statement still running returns its statement_id to poll. Body: {"warehouse_id", "statement": "SELECT … LIMIT 100", "catalog", "schema", "wait_timeout": "30s", "parameters": [{"name", "value"}]}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `body` | body | yes | The JSON body to send, as one object. |

### `databricks_get_statement`

`GET /api/2.0/sql/statements/{statement_id}` · reads

Returns a statement’s status and, once it has succeeded, the first chunk of its result.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `statement_id` | path | yes | The statement_id execute_sql returned. |

### `databricks_get_result_chunk`

`GET /api/2.0/sql/statements/{statement_id}/result/chunks/{chunk_index}` · reads

Returns one later chunk of a statement’s result; the chunk before names the next in next_chunk_index.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `statement_id` | path | yes | The statement’s ID. |
| `chunk_index` | path | yes | The chunk’s number, from 0. |

### `databricks_list_warehouses`

`GET /api/2.0/sql/warehouses` · reads

Lists the workspace’s SQL warehouses with their IDs, sizes and states.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `page_size` | query | no | — |
| `page_token` | query | no | — |

### `databricks_list_query_history`

`GET /api/2.0/sql/history/queries` · reads

Lists queries run on SQL warehouses and serverless compute, most recent first.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `filter_by.warehouse_ids` | query | no | — |
| `filter_by.user_ids` | query | no | — |
| `filter_by.statuses` | query | no | A query status, e.g. FINISHED, FAILED, RUNNING or CANCELED. |
| `filter_by.query_start_time_range.start_time_ms` | query | no | The earliest start time, in milliseconds since the epoch. |
| `filter_by.query_start_time_range.end_time_ms` | query | no | The latest start time, in milliseconds since the epoch. |
| `include_metrics` | query | no | — |
| `max_results` | query | no | At most 1000; 100 if left out. |
| `page_token` | query | no | — |

### `databricks_list_catalogs`

`GET /api/2.1/unity-catalog/catalogs` · reads

Lists the Unity Catalog catalogs the principal can see.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `max_results` | query | no | — |
| `page_token` | query | no | — |

### `databricks_list_schemas`

`GET /api/2.1/unity-catalog/schemas` · reads

Lists the schemas in a catalog.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `catalog_name` | query | no | The catalog’s name. |
| `max_results` | query | no | — |
| `page_token` | query | no | — |

### `databricks_list_tables`

`GET /api/2.1/unity-catalog/tables` · reads

Lists the tables and views in a schema, with their columns unless omit_columns is true.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `catalog_name` | query | no | The catalog’s name. |
| `schema_name` | query | no | The schema’s name. |
| `omit_columns` | query | no | — |
| `max_results` | query | no | — |
| `page_token` | query | no | — |

### `databricks_get_table`

`GET /api/2.1/unity-catalog/tables/{full_name}` · reads

Returns one table: its columns and their types, owner, comment and storage.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `full_name` | path | yes | catalog.schema.table |

### `databricks_list_jobs`

`GET /api/2.2/jobs/list` · reads

Lists the workspace’s jobs; name matches a job’s name exactly.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `name` | query | no | — |
| `limit` | query | no | 1 to 100; 20 if left out. |
| `page_token` | query | no | — |

### `databricks_get_job`

`GET /api/2.2/jobs/get` · reads

Returns one job’s settings: its tasks, schedule and owner.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `job_id` | query | no | — |

### `databricks_list_job_runs`

`GET /api/2.2/jobs/runs/list` · reads

Lists job runs, newest first, for one job or all; start_time_from and start_time_to are milliseconds since the epoch.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `job_id` | query | no | — |
| `active_only` | query | no | — |
| `completed_only` | query | no | — |
| `start_time_from` | query | no | — |
| `start_time_to` | query | no | — |
| `limit` | query | no | 1 to 25; 20 if left out. |
| `page_token` | query | no | — |

### `databricks_get_job_run`

`GET /api/2.2/jobs/runs/get` · reads

Returns one job run: its state, result, timing and tasks.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `run_id` | query | no | — |

### `databricks_get_run_output`

`GET /api/2.2/jobs/runs/get-output` · reads

Returns the output and any error of one task run; a job with several tasks takes a task’s run_id from get_job_run.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `run_id` | query | no | — |

### `databricks_list_clusters`

`GET /api/2.1/clusters/list` · reads

Lists the workspace’s pinned and active clusters and those terminated in the last 30 days.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `page_size` | query | no | — |
| `page_token` | query | no | — |

### `databricks_run_job`

`POST /api/2.2/jobs/run-now` · writes: left unticked when the tile fills the form

Starts a run of an existing job now. Body: {"job_id", "job_parameters": {"name": "value"}}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `body` | body | yes | The JSON body to send, as one object. |

## How does the server sign in?

OAuth 2.0 client credentials; token address `/oidc/v1/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A service principal’s client ID and OAuth secret from the workspace’s Identity and access settings, with CAN USE on a SQL warehouse and read grants on the catalogs the agent may see.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**, filled with `/oidc/v1/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `DATABRICKS_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**, filled with `sql unity-catalog jobs clusters query-history`.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `databricks_list_warehouses` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/databricks/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"databricks_list_warehouses","arguments":{}}}'
```

The server makes `GET /api/2.0/sql/warehouses` on Databricks with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<Databricks's JSON answer, as text>"
      }
    ]
  }
}
```

The text is Databricks's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **A service principal with an OAuth secret** (OAuth machine-to-machine), which Databricks recommends over personal access tokens for unattended use:
  1. Create the service principal (account console or workspace admin settings) and give it workspace access.
  2. In the workspace, click the user name, **Settings**, **Identity and access**, **Manage** next to **Service principals**; pick the principal, open **Secrets**, **Generate secret**, choose a lifetime (at most 365 days) and optionally restrict its scopes; copy the secret and the client ID, shown once.
  - Source: https://docs.databricks.com/aws/en/dev-tools/auth/oauth-m2m
- **Grant it only what it reads:**
  - **CAN USE** on one SQL warehouse, and the Databricks SQL entitlement (needed for `execute_sql`; source: https://docs.databricks.com/aws/en/dev-tools/sql-execution-tutorial).
  - Unity Catalog `USE CATALOG`, `USE SCHEMA` and `SELECT` only on the catalogs and schemas the agent may see.
  - **CAN VIEW** on jobs to read them; **CAN MANAGE RUN** only on jobs `run_job` may start.
- **Read-only SQL, if wanted.** Databricks offers the scope modifier `sql:restricted-query`, which allows only read-only SQL (`SELECT`, `DESCRIBE TABLE`) through the Statement Execution API, and `:read` on other scopes, which allows only GET and HEAD. A secret can be bound to scopes when generated. Source: https://docs.databricks.com/aws/en/dev-tools/auth/scope-modifiers
- **The workspace URL**, e.g. `https://dbc-a1b2c3d4-e5f6.cloud.databricks.com` on AWS (Azure and GCP workspaces have their own hosts).

## How sign-in works

- **OAuth 2.0 client credentials at the workspace**, which the host supports:

  ```
  POST https://<workspace-host>/oidc/v1/token
  Authorization: Basic base64(CLIENT_ID:OAUTH_SECRET)
  Content-Type: application/x-www-form-urlencoded

  grant_type=client_credentials&scope=sql unity-catalog jobs clusters query-history
  ```

- Each access token lasts one hour (`expires_in: 3600`); the host asks again near expiry. Source: https://docs.databricks.com/aws/en/dev-tools/auth/oauth-m2m
- **The scope.** The definition asks for the five scopes its tools need, by the names on Databricks' API scopes page: `sql` (Statement Execution, Warehouses), `unity-catalog` (catalogs, schemas, tables), `jobs`, `clusters`, `query-history`. Source: https://docs.databricks.com/api/workspace/scopes. For a read-only agent the customer can narrow it, e.g. `sql:restricted-query unity-catalog:read jobs:read clusters:read query-history`, and drop `run_job`.
- **Alternative:** a personal access token in `Authorization: Bearer <token>` also works (Databricks' REST docs), but it is tied to a user and Databricks recommends OAuth.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Databricks** tile.
2. Enter the address, of the shape `https://dbc-a1b2c3d4-e5f6.cloud.databricks.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "databricks",
    "baseUrl": "https://dbc-a1b2c3d4-e5f6.cloud.databricks.com",
    "clientId": "…",
    "clientSecret": "${DATABRICKS_SECRET}"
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

Once Databricks's tools are in a deployed server (here named `databricks`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/databricks/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `databricks_execute_sql` and so on, only those in the toolsets the key reaches.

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
claude mcp add --transport http databricks https://ontology.school.edu/<platform>/databricks/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"databricks": {"type": "http", "url": "https://ontology.school.edu/<platform>/databricks/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `Databricks` and the URL `https://ontology.school.edu/<platform>/databricks/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "databricks": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/databricks/mcp",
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
  "input": "Which tools do you have from Databricks?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "databricks",
      "server_url": "https://ontology.school.edu/<platform>/databricks/mcp",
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
    "databricks": {
      "httpUrl": "https://ontology.school.edu/<platform>/databricks/mcp",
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
      "databricks": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/databricks/mcp",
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
    "databricks": {
      "url": "https://ontology.school.edu/<platform>/databricks/mcp",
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
    "databricks": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/databricks/mcp",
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

- **Asynchronous SQL.** `execute_sql` waits `wait_timeout` (`0s`, or 5 to 50 seconds, default 10s); a statement still running returns a `statement_id` to poll with `get_statement`. Inline results are capped at 25 MiB; later chunks come from `get_result_chunk`. Source: https://docs.databricks.com/aws/en/dev-tools/sql-execution-tutorial
- **Paging varies by API:** `page_token` with `max_results` (Unity Catalog, query history: at most 1000, default 100), `limit` (jobs: 1 to 100, default 20; runs: 1 to 25, default 20) or `page_size` (warehouses, clusters). `offset` on jobs is deprecated in favour of `page_token`.
- **Run output** is cut at the first 5 MB, and runs are deleted after 60 days. A multi-task job's output is per task run.
- **Query-history filters** use dot notation in the URL (`filter_by.warehouse_ids=…`), as the SDK's docstring says.
- **Rate limits.** Databricks' limits page lists `/jobs/runs/list` at 30 requests per second and `/jobs/runs/get` at 100 per second per workspace; it lists no limit for the other endpoints here. A 429 should be retried with backoff. Source: https://docs.databricks.com/aws/en/resources/limits
- **Versions in the path:** SQL APIs are 2.0, Unity Catalog and clusters 2.1, Jobs 2.2.

## What was verified and how

- **No published OpenAPI document was found.** Databricks' REST reference (https://docs.databricks.com/api/workspace/introduction) is a rendered site with no downloadable document, so every tool is an `extra` entry.
- **Each path, method and query parameter** was checked against Databricks' own Python SDK, which is generated from Databricks' API definitions: https://github.com/databricks/databricks-sdk-py at commit `11f8ffdccefb1111f667d7cda6f14c93c2f57e33` (2026-12-22), files `databricks/sdk/service/sql.py`, `catalog.py`, `jobs.py`, `compute.py`. For each tool the SDK's `self._api.do("<METHOD>", "<path>")` call and the `query[...]` keys it sends match the definition. Limits quoted in notes (`limit` 1 to 25 for runs, 1 to 100 for jobs, `max_results` at most 1000 for history) come from the same docstrings.
- **`execute_sql` body fields** (`warehouse_id`, `statement`, `catalog`, `schema`, `wait_timeout`, `parameters`) are the body keys the SDK sends.
- **Token request, lifetime, secret steps:** https://docs.databricks.com/aws/en/dev-tools/auth/oauth-m2m
- **Scope names:** https://docs.databricks.com/api/workspace/scopes
- `node scripts/library.mjs databricks --check` passes.
- **No live read was made.**

## Not verified

- **No live call.** In particular, that a token asked for with these five space-separated scopes is accepted as is, and that the `:read` and `:restricted-query` forms combine as suggested.
- **Whether `execute_sql` should be counted as a question.** It can run any SQL the principal is allowed, so it is not listed in `ask`; with `sql:restricted-query` it can only read.
- The SDK is the vendor's own code, not its reference page; the reference pages themselves were not read one by one.

## Free test access

- **Databricks Free Edition** (no cost, no card) at https://www.databricks.com/learn/free-edition, and a **14-day free trial** of the full platform at https://www.databricks.com/try-databricks. Whether Free Edition allows service principals and OAuth secrets was not checked; a personal access token can be used there for testing.
