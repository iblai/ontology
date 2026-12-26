# How to connect ibl.ai to ServiceNow

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves ServiceNow as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read ServiceNow with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_incidents` | `GET /api/now/table/incident` | Lists incidents, filtered and sorted by an encoded query, e.g. active=true^assignment_group.name=Service Desk^ORDERBYDESCsys_created_on. |
| `get_incident` | `GET /api/now/table/incident/{sys_id}` | Returns one incident by its sys_id; to find one by number, list_incidents with number=INC0010001. |
| `list_requested_items` | `GET /api/now/table/sc_req_item` | Lists requested catalog items (RITMs): what people ordered and where each stands. |
| `list_change_requests` | `GET /api/now/table/change_request` | Lists change requests, e.g. state=-1 for those being implemented, or by start_date. |
| `list_problems` | `GET /api/now/table/problem` | Lists problem records: the root causes behind repeated incidents. |
| `search_knowledge` | `GET /api/now/table/kb_knowledge` | Finds knowledge articles, e.g. workflow_state=published^short_descriptionLIKEvpn; the article body is in the text field. |
| `list_users` | `GET /api/now/table/sys_user` | Finds users, e.g. email=dana@acme.com or nameLIKErivera; their sys_id is what caller_id and assigned_to take. |
| `list_groups` | `GET /api/now/table/sys_user_group` | Finds assignment groups, e.g. nameLIKEservice desk; their sys_id is what assignment_group takes. |
| `list_configuration_items` | `GET /api/now/table/cmdb_ci` | Finds configuration items in the CMDB: servers, applications, devices. |
| `list_journal_entries` | `GET /api/now/table/sys_journal_field` | Lists the comments and work notes on a record, e.g. element_id=<the record’s sys_id>^ORDERBYDESCsys_created_on; element is comments or work_notes. |
| `list_records` | `GET /api/now/table/{tableName}` | Lists the records of any table the account can read, e.g. sc_task, asset or a custom u_ table. |
| `create_incident` | `POST /api/now/table/incident` | Opens an incident. Body: {"short_description", "description", "caller_id" (a user’s sys_id), "urgency": "2", "impact": "2", "assignment_group" (a group’s sys_id)}. |
| `update_incident` | `PATCH /api/now/table/incident/{sys_id}` | Changes an incident or adds to it: "comments" are seen by the caller, "work_notes" only by agents. Body: {"state", "assigned_to", "comments", "work_notes", "close_code", "close_notes"}. |

In a deployment each tool's name starts with the system's, e.g. `servicenow_list_incidents`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `/oauth_token.do`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: Your instance’s address and the client ID and secret of an OAuth client (System OAuth, Application Registry) with the client credentials grant turned on and an OAuth Application User whose roles cover the tables below.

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

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **ServiceNow** tile.
2. Enter the address, of the shape `https://acme.service-now.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "servicenow",
    "baseUrl": "https://acme.service-now.com",
    "clientId": "…",
    "clientSecret": "${SERVICENOW_SECRET}"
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
