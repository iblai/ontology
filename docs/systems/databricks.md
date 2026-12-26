# How to connect ibl.ai to Databricks

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Databricks as 16 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Databricks with the credentials you gave the server, which stay on it.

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

## How does the server sign in?

OAuth 2.0 client credentials; token address `/oidc/v1/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: A service principal’s client ID and OAuth secret from the workspace’s Identity and access settings, with CAN USE on a SQL warehouse and read grants on the catalogs the agent may see.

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
