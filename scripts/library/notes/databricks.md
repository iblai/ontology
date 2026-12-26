# Databricks

Verified: sources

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
