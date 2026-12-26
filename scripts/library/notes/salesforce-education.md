# Salesforce Education Cloud

## What the customer provides

- **An app with the client credentials flow.** A Salesforce admin creates an External Client App, or a Connected App, with OAuth on and **Enable Client Credentials Flow** ticked.
  - In the External Client App Manager: open the app, enable OAuth, then tick "Enable Client Credentials Flow".
  - Source (read only as a search summary; the page renders by JavaScript): https://help.salesforce.com/s/articleView?id=xcloud.configure_client_credentials_flow_for_external_client_apps.htm&type=5
- **A run-as user.** The admin selects an execution ("Run As") user. Every call acts as that user, so give it only the object and field access the tools need.
- **Scopes:** set on the app. The token request carries none, and `refresh_token`/`offline_access` are dropped for this flow.
- **Hand over** to us:
  - the consumer key (client ID) and consumer secret;
  - the org's **My Domain** address, e.g. `https://school.my.salesforce.com`. `login.salesforce.com` and `test.salesforce.com` do not serve this flow.
  - Source (search summary): https://help.salesforce.com/s/articleView?language=en_US&id=xcloud.remoteaccess_oauth_client_credentials_flow.htm&type=5

## How sign-in works

- **The token request:** POST `/services/oauth2/token` on the My Domain host with `grant_type=client_credentials`, client ID and secret in the form body.
- **No refresh token.** The host asks again when the token expires or a call answers 401.
- **Lifetime** follows the org's session settings and is not returned as a fixed number.

## Quirks

- **Query paging:**
  - A SOQL `query` returns up to 2,000 records.
  - `done: false` with `nextRecordsUrl` means more; `query_more` fetches the locator.
  - The `Sforce-Query-Options: batchSize=` header accepts 200–2,000.
  - Sources:
    - https://developer.salesforce.com/docs/platform/api-rest/guide/resources-query.html
    - https://developer.salesforce.com/docs/platform/api-rest/guide/headers-queryoptions.html
- **Daily limits:**
  - `/limits` returns `DailyApiRequests`, among others. It needs the View Setup and Configuration permission. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-limits.html
  - Past the daily cap, calls return 403 `REQUEST_LIMIT_EXCEEDED`. Source: https://developer.salesforce.com/docs/platform/api/guide/implementation-considerations.html
- **The version is in the path.** The API version sits in the base address (`/services/data/v62.0`). Education Cloud objects, such as the ones under its data model, are queried like any other object through `query` and `describe_object`.

## What was verified and how

- **Paths:** the 7 paths match the simple-salesforce client library, which is third-party.
- **Token endpoint:** the live token endpoint accepted the request format and rejected a fake client ID.
- **API version** v62.0 is not confirmed.
- **No successful read** was made.

## Not verified

- **No real data.** No call returned data.
- **API version:** v62.0 as the example base.
- **Setup steps:** the exact Setup menu wording, and whether the run-as user needs the "API Only User" permission. The help pages are readable only by JavaScript; I saw only search summaries of them.

## Free test access

- **Developer Edition:** free, and it expires if not logged into. Source: https://developer.salesforce.com/docs/platform/connect-rest-api/guide/quickstart_dev_org.html
- **Education Cloud trials:** 30 days, from Salesforce's developer free-trials page: https://developer.salesforce.com/free-trials/comparison/education-cloud. That page answered 403 to the fetcher, so the detail is from its search summary.
- **Trailhead:** its Education Cloud module uses a Developer Edition org with sample data: https://trailhead.salesforce.com/content/learn/modules/education-cloud-basics/see-education-cloud-in-action
