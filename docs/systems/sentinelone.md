# SentinelOne (Singularity Management API) and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**SentinelOne (Singularity Management API) has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `sentinelone`.** SentinelOne's Management API reference (every endpoint's query parameters, filters, paging and body shapes) is served only inside the customer's management console: `https://<console>/api-doc/overview` returns the console's single-page app, which needs a signed-in session, and `https://<console>/docs/` redirects to `/login` (checked on SentinelOne's partner console `usea1-partners.sentinelone.net`, 2026-12-26). SentinelOne publishes no OpenAPI document and no public reference page. Its own GitHub organisation (https://github.com/Sentinel-One) confirms a handful of paths and the sign-in header, but not the filter and paging parameters a useful tool needs (for threats, agents and alerts). Under this library's rule, guessing those parameters is not allowed, so this is notes only.

## What the customer provides

- **The console address**, e.g. `https://<tenant>.sentinelone.net`; the API sits under `/web/api/v2.1`.
- **An API token.** SentinelOne's own MCP server says to make one under Policy & Settings > User Management > Service Users, with Account or Site scope ("not Global") (https://github.com/Sentinel-One/purple-mcp, README). A service user with a viewer role would keep it read-only; the role names were not read from a SentinelOne page.

## How sign-in works

- One header: `Authorization: ApiToken <token>`. Confirmed in SentinelOne's own example code, `api-browser/server.py` in https://github.com/Sentinel-One/s1-integration-examples (`headers={'Authorization': f'ApiToken {api_token}'}`), and in its Ansible collection, `roles/s1_agent_download/tasks/main.yml` in https://github.com/Sentinel-One/ansible_collection_s1agents. The host supports this exactly (`{ "header": "Authorization: ApiToken " }`).
- SentinelOne's MCP server (purple-mcp) sends the same kind of token as `Authorization: Bearer <token>` to the console's GraphQL and `/web/api/v2.1/xdr/assets` endpoints (`src/purple_mcp/libs/graphql_client_base.py`).

## Quirks

- **Paths confirmed from SentinelOne's GitHub** (all GET, under `/web/api/v2.1`): `/accounts`, `/sites`, `/groups`, `/users`, `/rbac/roles`, `/agents`, `/agents/count`, `/threats`, `/cloud-detection/alerts`, `/restrictions`, `/unified-exclusions`, `/update/agent/packages` (`api-browser/public/main.html` in s1-integration-examples); `/update/agent/packages` with `limit`, `sortBy`, `sortOrder`, `platformTypes`, `status`, `version` and `/agents/passphrases` with `uuid`, `limit`, `isDecommissioned` (Ansible collection templates `packages_url.j2`, `passphrase_url.j2`); `/xdr/assets` with `limit` and `skip` (purple-mcp inventory client).
- **GraphQL endpoints** used by purple-mcp: `/web/api/v2.1/graphql` (Purple AI), `/web/api/v2.1/unifiedalerts/graphql` (alerts), `/web/api/v2.1/xspm/findings/vulnerabilities/graphql` and `/web/api/v2.1/xspm/findings/misconfigurations/graphql`.
- **SentinelOne ships its own MCP server**, purple-mcp (MIT, version 0.7.0 in its `pyproject.toml`, described in its README as read-only): alerts, vulnerabilities, misconfigurations, inventory and PowerQuery. A customer who wants SentinelOne tools today can run it beside the console; it is not a definition this library can carry.
- An agent's passphrase endpoint exists (`/agents/passphrases`); it returns uninstall passphrases and should never be a tool.

## What was verified and how

- `https://usea1-partners.sentinelone.net/web/api/v2.1/threats` with no token answered **401** `{"errors":[{"code":4010010,"title":"Authentication Failed"}]}` (2026-12-26), showing the path layout and that the API refuses unsigned calls.
- `https://usea1-partners.sentinelone.net/api-doc/overview` answered 200 with the console's JavaScript shell (`<mgmt-root>`, "SentinelOne Management Console requires Javascript"), no reference content; `/docs/` answered 302 to `/login`; `/web/api/v2.1/swagger.json` and `/web/api/v2.1/doc` answered 404.
- The GitHub API listed the public repositories of the `Sentinel-One` organisation; none holds an OpenAPI or Swagger document of the Management API.
- **No pick file, no --check, no call with a token.**

## Not verified

- The query parameters of `/threats`, `/agents`, `/cloud-detection/alerts` and the other list endpoints (filters such as resolved state, site or time range, `limit`, `cursor`), their defaults and maxima.
- Whether `ApiToken` and `Bearer` are interchangeable on every endpoint.
- Role names for a read-only service user.

## Free test access

None found on SentinelOne's public pages. SentinelOne offers demos and trials through sales (https://www.sentinelone.com/request-demo/ , not opened); there is no public sandbox console. Nothing was signed up for.

## Host support needed

None for sign-in: `Authorization: ApiToken <token>` is a single header the host supports. The blocker is the missing public reference, not the host.
