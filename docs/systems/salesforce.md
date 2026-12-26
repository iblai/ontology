# How to connect ibl.ai to Salesforce

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Salesforce as 10 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Salesforce with the credentials you gave the server, which stay on it.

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

## How does the server sign in?

OAuth 2.0 client credentials; token address `/services/oauth2/token`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: Your org’s My Domain address and the consumer key and secret of an External Client App (or Connected App) with the client credentials flow turned on and a run-as user whose access covers the objects the agent reads and writes.

## What the customer provides

- **An app with the client credentials flow.** A Salesforce admin creates an External Client App (or a Connected App) with OAuth on and Enable Client Credentials Flow ticked, and selects a run-as ("Run As") user.
  - In the External Client App Manager: open the app, enable OAuth, tick Enable Client Credentials Flow, choose the run-as user.
  - Source (search summary; the help page renders by JavaScript): https://help.salesforce.com/s/articleView?id=xcloud.configure_client_credentials_flow_for_external_client_apps.htm&type=5
- **The run-as user** is who every call acts as: give it object and field access only to what the agent should read (Account, Contact, Opportunity, Case, Lead, Task) and create/edit only where it writes. `get_limits` also needs View Setup and Configuration.
- **Hand over:** the consumer key (client ID), the consumer secret, and the org's My Domain address, e.g. `https://acme.my.salesforce.com`. `login.salesforce.com` does not serve this flow: a live token request there answered 400.
- **Scopes** are set on the app; the token request carries none.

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

## Quirks

- **The version is in the base address.** The example uses `v68.0`, the version in Salesforce's current REST examples; `/services/data/` lists the versions an org serves, and `latest` may stand in for a number. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-versions.md
- **Query paging:** a SOQL query returns up to 2,000 records a batch; `done: false` with `nextRecordsUrl` means more, fetched with `query_more` and the locator. Sources: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-query.md and https://developer.salesforce.com/docs/platform/api-rest/guide/resources-query-more-results.md
- **Recently viewed:** `list_recent` returns at most 200 records, the size of RecentlyViewed. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-recent-items.md
- **Writes:** `create_record` POSTs to `/sobjects/{object}/` and returns the new ID; `update_record` PATCHes `/sobjects/{object}/{id}` and returns no body on success. Sources: https://developer.salesforce.com/docs/platform/api-rest/guide/dome-sobject-create.md and https://developer.salesforce.com/docs/platform/api-rest/guide/dome-update-fields.md
- **Daily limits:** `get_limits` returns `DailyApiRequests` among others, accurate within five minutes, and needs View Setup and Configuration. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-limits.md. Past the daily cap calls fail with 403 `REQUEST_LIMIT_EXCEEDED` (as recorded in this repo's salesforce-education notes).
- **Generic by design.** One set of tools covers every object, standard or custom: `describe_object` first, then `query` and the record tools.

## What was verified and how

- **Every path and parameter** was written by hand from Salesforce's REST API Developer Guide, read on 2026-12-26 through its markdown pages (the HTML pages refuse automated fetchers; they were read in a browser pane): Query, Query More Results, Search (`q`), Recently Viewed Items (`limit`), Describe Global (`/sobjects/`), sObject Describe, sObject Rows (get, with its comma-delimited `fields` parameter, https://developer.salesforce.com/docs/platform/api-rest/guide/resources-sobject-retrieve-get.md), Create a Record, Update a Record, Limits, Versions. `node scripts/library.mjs salesforce --check` passes.
- **Live call:** `POST https://login.salesforce.com/services/oauth2/token` with `grant_type=client_credentials` answered 400, consistent with the flow requiring the My Domain host. `GET https://login.salesforce.com/services/data/` answered `URL_NOT_RESET`. No data was read.

## Not verified

- **No authenticated call**, so no response shape and neither write was exercised.
- **Setup menu wording** comes from search summaries of the help pages.

## Free test access

- **Developer Edition:** a free org that expires if not logged into, sign-up at https://developer.salesforce.com/signup (the page refused the fetcher).
