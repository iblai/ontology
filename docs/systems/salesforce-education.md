# How to connect ibl.ai to Salesforce Education Cloud

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Salesforce Education Cloud as 7 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Salesforce Education Cloud with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `query` | `GET /query` | Runs a SOQL query and returns the matching records, e.g. Contact, LearnerProfile, AcademicTermEnrollment or CourseOfferingParticipant. |
| `query_more` | `GET /query/{locator}` | Returns the next page of a query, by the locator at the end of its nextRecordsUrl. |
| `search` | `GET /search` | Runs a SOSL search across objects. |
| `list_objects` | `GET /sobjects` | Lists every object the org holds, with its name and label. |
| `describe_object` | `GET /sobjects/{object}/describe` | Returns an object's fields, their types and its relationships. |
| `get_record` | `GET /sobjects/{object}/{id}` | Returns one record by its ID. |
| `get_limits` | `GET /limits` | Returns the org's API limits and what is left of each. |

In a deployment each tool's name starts with the system's, e.g. `salesforce_education_query`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `/services/oauth2/token`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An External Client App or Connected App with the client credentials flow turned on and a run-as user; its consumer key is the client ID and its consumer secret the client secret.

## What the customer provides

- **An External Client App with the client credentials flow.** This is the setup proven live on 2026-12-26 (a Connected App was not needed):
  - In Setup, External Client App Manager: create the app and enable OAuth.
  - OAuth scope: "Manage user data via APIs (api)" is enough for every tool.
  - Tick **Enable Client Credentials Flow** twice: in the app's OAuth settings, and again in its OAuth policies, where the run-as ("Run As") user is chosen.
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

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Salesforce Education Cloud** tile.
2. Enter the address, of the shape `https://school.my.salesforce.com/services/data/v62.0` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "salesforce-education",
    "baseUrl": "https://school.my.salesforce.com/services/data/v62.0",
    "clientId": "…",
    "clientSecret": "${SALESFORCE_EDUCATION_SECRET}"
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

- **Query paging:**
  - A SOQL `query` returns up to 2,000 records (live at v62.0: 1,972 a batch for a 21,922-row query, so do not count on exactly 2,000).
  - `done: false` with `nextRecordsUrl` means more; `query_more` fetches the locator.
  - The `Sforce-Query-Options: batchSize=` header accepts 200–2,000.
  - Sources:
    - https://developer.salesforce.com/docs/platform/api-rest/guide/resources-query.html
    - https://developer.salesforce.com/docs/platform/api-rest/guide/headers-queryoptions.html
- **Daily limits:**
  - `/limits` returns `DailyApiRequests`, among others. It needs the View Setup and Configuration permission. Source: https://developer.salesforce.com/docs/platform/api-rest/guide/resources-limits.html
  - Past the daily cap, calls return 403 `REQUEST_LIMIT_EXCEEDED`. Source: https://developer.salesforce.com/docs/platform/api/guide/implementation-considerations.html
- **Search lags writes.** SOSL reads a search index: a new record was not found by `search` for about a minute, while `query` found it at once.
- **The version is in the path.** The API version sits in the base address (`/services/data/v62.0`). Education Cloud objects, such as the ones under its data model, are queried like any other object through `query` and `describe_object`.

## What was verified and how

- **Live, on 2026-12-26, against a Developer Edition org** (not an Education Cloud org), through the host's own path (the console's save, a server with `salesforce-education-reads`, the gateway's `tools/list` and `tools/call`), with `lib/library/live.e2e.test.ts`. Base address `https://<my-domain>/services/data/v62.0`; `GET /services/data` listed 39 versions, 31.0 to 68.0, so **v62.0 is served**.
  - **Sign-in:** the save's token request to `/services/oauth2/token` (client credentials, ID and secret in the form) answered 200 (checked directly too); the token carried scope `api`. The secret was in the env file only, and neither it nor the token was in any other file or answer.
  - Every call below answered 2xx (the runtime turns any other status into an error, which the test fails on) with JSON.
  - **`tools/list`** listed exactly the 7 tools, none with a credential parameter.
  - **`list_objects`:** `sobjects` of 1,481 at v62.0. **`describe_object`** Contact: 67 fields. **`get_limits`:** the limits object.
  - **`query`:** `SELECT Id, Name FROM Account WHERE Name LIKE 'ibl.ai ontology live test%'` 2 records; `SELECT Id, Name, IsActive FROM User ORDER BY Name LIMIT 5` 5 records; `SELECT Id, Field FROM FieldPermissions` 1,972 of 21,922 with `done: false` and `nextRecordsUrl`.
  - **`query_more`** with that URL's last segment: the next 1,972 and a further locator.
  - **`get_record`** Account by the ID the query returned, `fields=Id,Name,Industry`: the record.
  - **`search`** `FIND {ontology live test} IN NAME FIELDS RETURNING Account(Id, Name)`: 2 records (0 right after the records were created).
- **Paths:** the 7 paths also match the simple-salesforce client library, which is third-party.

## Not verified

- **Education Cloud objects.** The org is a plain Developer Edition: `LearnerProfile`, `AcademicTerm`, `AcademicTermEnrollment`, `CourseOffering`, `CourseOfferingParticipant` and `LearningProgram` are not in its `list_objects`. The tools are generic, so in an Education Cloud org they are queried like any other object, but no such call was made.
- **Setup steps for a Connected App**, and whether the run-as user needs the "API Only User" permission: only an External Client App was tried.

## Free test access

- **Developer Edition:** free, and it expires if not logged into. Source: https://developer.salesforce.com/docs/platform/connect-rest-api/guide/quickstart_dev_org.html
- **Education Cloud trials:** 30 days, from Salesforce's developer free-trials page: https://developer.salesforce.com/free-trials/comparison/education-cloud. That page answered 403 to the fetcher, so the detail is from its search summary.
- **Trailhead:** its Education Cloud module uses a Developer Edition org with sample data: https://trailhead.salesforce.com/content/learn/modules/education-cloud-basics/see-education-cloud-in-action
