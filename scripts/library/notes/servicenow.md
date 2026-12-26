# ServiceNow

Verified: sources

## What the customer provides

- **The instance address**, e.g. `https://acme.service-now.com`.
- **An OAuth client with the client credentials grant**, set up by an admin (roles `oauth_admin`, `mi_admin` or `admin`):
  1. Turn the grant on: the system property `glide.oauth.inbound.client.credential.grant_type.enabled` set to `true`. It is false by default.
  2. In System OAuth, Application Registry, create an OAuth API endpoint for external clients. Copy its client ID and client secret.
  3. On that registry record, set the OAuth Application User: the account every call acts as. Give it only the roles the tools need (e.g. `itil` for incidents, requests, changes and problems; `knowledge` to read articles), and add the field to the form first if it is not shown.
  - Sources: https://www.servicenow.com/docs/r/platform-security/authentication/client-credentials-grant-workflow.html (read: token request and roles) and search summaries of https://www.servicenow.com/docs/r/platform-security/authentication/oauth-inbound.html and a ServiceNow developer blog on inbound client credentials (Washington DC release) for steps 1 to 3; the blog answered 403 to the fetcher.
- **Release:** the inbound client credentials grant arrived in the Washington DC release (2024). An older instance can only use basic auth or other grants.

## How sign-in works

- **The token request:** `POST https://<instance>/oauth_token.do` with form fields `grant_type=client_credentials`, `client_id`, `client_secret` (and an optional `scope`). Calls then send `Authorization: Bearer <access_token>`. Source: the client-credentials page above, which shows the ID and secret in the body.
- **No refresh token** in this grant; the host asks again when the token expires or a call answers 401.
- **Fallback:** basic auth with a dedicated integration user also works on the Table API and fits the host's fixed header (`Authorization: Basic base64(user:password)`), but stores a password.

## Quirks

- **One API, many tables.** Every tool is the Table API (`/api/now/table/{table}`); the tools differ only by table: `incident`, `sc_req_item`, `change_request`, `problem`, `kb_knowledge`, `sys_user`, `sys_user_group`, `cmdb_ci`, `sys_journal_field`, plus `list_records` for any other.
- **Always set `sysparm_limit`.** The default is 10,000 records. Page with `sysparm_offset` (add the limit each page) or follow the `Link` header; `X-Total-Count` gives the total. Source: https://www.servicenow.com/docs/r/api-reference/rest-apis/c_TableAPI.html
- **Encoded queries** filter and sort: `^` is AND, `^OR` is OR, `ORDERBY`/`ORDERBYDESC` sort, `LIKE` matches a substring (same page).
- **Reference fields** come back as sys_ids with API links unless `sysparm_display_value=true` (labels) or `all` (both); `sysparm_exclude_reference_link=true` drops the links. Display values can slow large reads (same page).
- **Comments vs work notes.** On an incident, `comments` are visible to the caller and `work_notes` only to agents; both are journal fields, written through `update_incident` and read through `list_journal_entries`.
- **State codes** are numbers stored per table (an incident's `state` 1 is New, 6 Resolved, 7 Closed in a default instance); `sysparm_display_value=true` shows the labels.
- **Rate limits:** the Table API page names none. Instances can define REST rate-limit rules; a limited call gets 429.
- **Access control** applies per table and field: a field the Application User cannot read is simply left out.

## What was verified and how

- **Paths and parameters** were written by hand from ServiceNow's Table API reference, https://www.servicenow.com/docs/r/api-reference/rest-apis/c_TableAPI.html, read on 2026-12-26: GET/POST on `/now/table/{tableName}`, GET/PATCH on `/now/table/{tableName}/{sys_id}`, under `/api`, and the six `sysparm_` parameters the tools use. `node scripts/library.mjs servicenow --check` passes. ServiceNow publishes no OpenAPI document for the Table API outside an instance.
- **Table names** are ServiceNow's standard ones; not read from a page this round.
- **No live call was made.** There is no public instance to try; a probe of a made-up instance did not resolve.

## Not verified

- **No call of any kind**, so the token request, response shapes and both writes are unexercised.
- **Setup steps 1 to 3** rest on search summaries and community posts; the official page read confirms only the token request and admin roles.
- **The role list** for the Application User and the incident state numbers are typical defaults, not checked on an instance.

## Free test access

- **Personal Developer Instance (PDI):** free, from the ServiceNow Developer Program at https://developer.servicenow.com/dev.do. Instances sleep when idle and are reclaimed after a period without use.
