# Salesforce (core REST API)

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
