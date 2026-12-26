# How to connect ibl.ai to Snowflake

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Snowflake as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Snowflake with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `run_sql` | `POST /api/v2/statements` | Runs a SQL statement and returns the first partition of its result, or a statementHandle to poll if it takes longer than about 45 seconds or async is true. Body: {"statement": "SELECT … LIMIT 100", "warehouse", "database", "schema", "role", "timeout": 60, "bindings": {"1": {"type": "TEXT", "value": "…"}}}. |
| `get_statement` | `GET /api/v2/statements/{statementHandle}` | Returns a statement’s status and, once it has finished, one partition of its result; partition picks a later one. |
| `cancel_statement` | `POST /api/v2/statements/{statementHandle}/cancel` | Cancels a running statement. |
| `list_databases` | `GET /api/v2/databases` | Lists the databases the role can see. |
| `get_database` | `GET /api/v2/databases/{name}` | Returns one database: its owner, comment and retention time. |
| `list_schemas` | `GET /api/v2/databases/{database}/schemas` | Lists the schemas in a database. |
| `get_schema` | `GET /api/v2/databases/{database}/schemas/{name}` | Returns one schema. |
| `list_tables` | `GET /api/v2/databases/{database}/schemas/{schema}/tables` | Lists the tables in a schema; deep=true adds dependency information. |
| `get_table` | `GET /api/v2/databases/{database}/schemas/{schema}/tables/{name}` | Returns one table with its columns and their types. |
| `list_views` | `GET /api/v2/databases/{database}/schemas/{schema}/views` | Lists the views in a schema; deep=true adds dependency information. |
| `get_view` | `GET /api/v2/databases/{database}/schemas/{schema}/views/{name}` | Returns one view with its columns and its SQL. |
| `list_warehouses` | `GET /api/v2/warehouses` | Lists the warehouses the role can see, with their size and state. |
| `get_warehouse` | `GET /api/v2/warehouses/{name}` | Returns one warehouse: its size, state and auto-suspend setting. |

In a deployment each tool's name starts with the system's, e.g. `snowflake_run_sql`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A programmatic access token for a service user, restricted to a read-only role, and your account URL; the user needs a network policy allowing the host’s address.

## What the customer provides

- **A service user with a read-only role.** An administrator creates a role that has `USAGE` on one warehouse and on the databases and schemas the agent may see, and `SELECT` on their tables and views, and nothing else; then a user of `TYPE = SERVICE` granted that role as its default.
- **A network policy** on that user allowing the host's outbound address. Snowflake requires one before a service user can generate or use a programmatic access token. Source: https://docs.snowflake.com/en/user-guide/programmatic-access-tokens
- **A programmatic access token (PAT)**, restricted to the read-only role:

  ```sql
  ALTER USER agent_svc ADD PROGRAMMATIC ACCESS TOKEN agent_token
    ROLE_RESTRICTION = 'AGENT_READONLY'
    DAYS_TO_EXPIRY = 90;
  ```

  The `token_secret` column of the answer is the only place the token is shown. In Snowsight: Governance & security, Users & roles, pick the user, Programmatic access tokens, Generate new token, choose the role restriction. A role restriction is required for service users. Same source.

- **The account URL**, e.g. `https://myorg-myaccount.snowflakecomputing.com`.

## How sign-in works

- **One fixed header**, which the host supports: `Authorization: Bearer <PAT>`. Snowflake's own example:

  ```
  POST https://<org>-<account>.snowflakecomputing.com/api/v2/statements
  Authorization: Bearer <token_secret>
  Content-Type: application/json

  {"statement": "select 1"}
  ```

  The `X-Snowflake-Authorization-Token-Type: PROGRAMMATIC_ACCESS_TOKEN` header is optional, so the host need not send it. Source: https://docs.snowflake.com/en/user-guide/programmatic-access-tokens

- **The token does not renew.** A PAT lasts 15 days by default and at most 365 days, and its expiry cannot be changed; the customer must issue a new one before it lapses. Same source.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Snowflake** tile.
2. Enter the address, of the shape `https://myorg-myaccount.snowflakecomputing.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "snowflake",
    "baseUrl": "https://myorg-myaccount.snowflakecomputing.com",
    "key": "${SNOWFLAKE_KEY}"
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

- **Synchronous up to 45 seconds.** `run_sql` returns the result if the statement finishes within 45 seconds, otherwise a 202 with a `statementHandle` to poll with `get_statement`; `async=true` returns the handle at once. Results come in partitions listed in `resultSetMetaData.partitionInfo`; `get_statement` with `partition=N` fetches the others. `timeout` in the body is in seconds; 0 means the maximum, 604800. Source: the `async` parameter and body descriptions in https://raw.githubusercontent.com/snowflakedb/snowflake-rest-api-specs/main/specifications/sqlapi.yaml
- **Unsupported statements:** PUT, GET, USE, ALTER SESSION, BEGIN, COMMIT, ROLLBACK, setting session variables, and temporary tables and stages; set `warehouse`, `database`, `schema` and `role` in the body instead of `USE`. Same source. Multiple statements separated by semicolons are allowed but take no bind variables. Source: https://docs.snowflake.com/en/developer-guide/sql-api/submitting-requests
- **429 under load.** Snowflake says to retry; it publishes no numeric limit for the SQL API. Same source.
- **List filters left out.** The database, schema, table, view and warehouse documents take `like`, `startsWith`, `showLimit` and `fromName` from a shared `common.yaml` by external reference, which the console does not follow, so those tools carry only `deep`. A narrower search goes through `run_sql` (`SHOW TABLES LIKE '…' IN SCHEMA …`, or `INFORMATION_SCHEMA`).
- **`deep=true`** on tables and views adds dependency information, not columns (the parameter's description); `get_table` and `get_view` return columns.

## What was verified and how

- **Every path and query parameter** comes from Snowflake's published OpenAPI documents, https://github.com/snowflakedb/snowflake-rest-api-specs (`specifications/sqlapi.yaml`, `database.yaml`, `schema.yaml`, `table.yaml`, `view.yaml`, `warehouse.yaml`), read by `node scripts/library.mjs snowflake --check`, which passes.
- **What the answers contain** (columns on Table and View, `query` on View, `data_retention_time_in_days` on Database, `warehouse_size`, `state`, `auto_suspend` on Warehouse) was read from those documents' schemas.
- **PAT use, network policy, expiry, creation:** https://docs.snowflake.com/en/user-guide/programmatic-access-tokens
- **Token-type header optional for OAuth and key-pair JWT:** https://docs.snowflake.com/en/developer-guide/sql-api/authenticating
- **No live read was made.**

## Not verified

- **No live call.** In particular, that the REST resource endpoints (`/api/v2/databases` and the rest) accept a PAT exactly as the SQL API does; Snowflake's PAT page says "REST/SQL API endpoints" generally.
- **`run_sql` can write** if the role allows it. It is not in `ask`; the read-only role is what keeps it to reads. `cancel_statement` is the only other POST.

## Free test access

- **30-day free trial** with credits, no card: https://signup.snowflake.com/

## Host support needed

- **None for the PAT path**, which fits one fixed header. Its cost is a manual renewal at most every 365 days.
- **For a credential that renews itself, either of these would need host work:**
  - **Key-pair JWT** (Snowflake's recommended service sign-in): the host holds an RSA private key, whose public key is set on the user (`ALTER USER … SET RSA_PUBLIC_KEY`), and for each hour signs a JWT with RS256: `iss` = `<ACCOUNT>.<USER>.SHA256:<public key fingerprint>`, `sub` = `<ACCOUNT>.<USER>`, `iat`, `exp` at most one hour later; it is sent as `Authorization: Bearer <jwt>` with no token request. The host cannot sign a JWT today. Source: https://docs.snowflake.com/en/developer-guide/sql-api/authenticating (method listed there; claim layout from Snowflake's key-pair guide, not fetched for this note).
  - **Snowflake OAuth with a refresh token** may already fit: the token endpoint is `<account URL>/oauth/token-request`, client ID and secret in HTTP Basic, `grant_type=refresh_token`. Source: https://docs.snowflake.com/en/user-guide/oauth-custom. Not used as the default because getting the first refresh token needs an interactive authorization-code consent, refresh tokens expire after the integration's `OAUTH_REFRESH_TOKEN_VALIDITY`, and whether a refresh returns a new refresh token was not confirmed. Snowflake OAuth offers no client-credentials grant on that page.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/snowflakedb/snowflake-rest-api-specs/main/specifications/sqlapi.yaml (version 2.0.0)
- https://raw.githubusercontent.com/snowflakedb/snowflake-rest-api-specs/main/specifications/database.yaml (version 0.0.1)
- https://raw.githubusercontent.com/snowflakedb/snowflake-rest-api-specs/main/specifications/schema.yaml (version 0.0.1)
- https://raw.githubusercontent.com/snowflakedb/snowflake-rest-api-specs/main/specifications/table.yaml (version 0.0.1)
- https://raw.githubusercontent.com/snowflakedb/snowflake-rest-api-specs/main/specifications/view.yaml (version 0.0.1)
- https://raw.githubusercontent.com/snowflakedb/snowflake-rest-api-specs/main/specifications/warehouse.yaml (version 0.0.1)
