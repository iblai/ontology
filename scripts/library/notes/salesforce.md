# Salesforce (core REST API)

Verified: live-all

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

## Example call

- Tool: `query`
- Arguments: `{"q": "SELECT Id, Name, Industry FROM Account WHERE Name LIKE 'ibl.ai ontology live test%'"}`
- Answered: `totalSize` 2 and the two test Accounts, against a Developer Edition org on 2026-12-26, as recorded below.
