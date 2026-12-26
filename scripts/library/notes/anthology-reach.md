# Anthology Reach (Microsoft Dataverse Web API)

Verified: sources

## What the customer provides

Anthology Reach runs inside the institution's own Microsoft Dynamics 365 / Dataverse environment, so the credentials are Microsoft's, issued by the institution's Microsoft administrators, not by Anthology.

1. The environment URL, e.g. `https://school.crm.dynamics.com` (Power Platform admin center, Environments, the Reach environment's details). The base address is that URL plus `/api/data/v9.2`.
2. An app registration in the institution's Microsoft Entra tenant with a client secret: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/walkthrough-register-app-azure-active-directory. For server-to-server use no delegated "Access Dynamics 365 as organization users" permission is needed (https://learn.microsoft.com/en-us/power-apps/developer/data-platform/authenticate-oauth, "Connect as an app").
3. A custom security role that may only read the tables the agent needs, then an application user in the Reach environment bound to that app registration and given that role: https://learn.microsoft.com/en-us/power-platform/admin/manage-application-users#create-an-application-user. The role is what keeps the agent read-only and away from tables it should not see.
4. The directory (tenant) ID, which goes in the token address, and the app's client ID and secret.

## How sign-in works

```
POST https://login.microsoftonline.com/<directory-id>/oauth2/v2.0/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&client_id=<client id>&client_secret=<secret>&scope=https://school.crm.dynamics.com/.default
```

Microsoft's Dataverse page says a confidential client uses the scope `<environment-url>/.default`. The scope differs per customer, so the pick file leaves `scope` empty and the hint says what to enter. Calls then carry `Authorization: Bearer <token>`:

```
GET https://school.crm.dynamics.com/api/data/v9.2/contacts?$select=fullname,emailaddress1&$top=10
```

This fits the host's `client_credentials` grant with `clientAuth: body`.

## Quirks

- Anthology's own tables are not publicly documented. `list_tables` (`GET /EntityDefinitions?$select=LogicalName,EntitySetName,DisplayName&$filter=IsCustomEntity eq true`) shows them in the customer's environment, and `list_rows` reads any of them by its EntitySetName. The other tools read Dataverse's standard tables (contact, lead, account, the activity tables, annotation, systemuser), which Microsoft documents.
- A single row cannot be fetched by key: Dataverse writes it as `/contacts(<guid>)`, and the host's paths take no parentheses. Use `$filter=contactid eq <guid>` on the list tool instead.
- Paging: without a limit Dataverse returns up to 5,000 rows, and an `@odata.nextLink` with a `$skiptoken` when there are more. Microsoft says not to change that link; the tools cannot follow it, so narrow with `$filter` and `$top`. `$skip` is not supported. `Prefer: odata.maxpagesize` cannot be sent by these tools.
- Option names are case-sensitive (`$select`, not `$Select`); column names are logical names, lower case. Lookup columns read as `_<name>_value`, e.g. `_regardingobjectid_value` on activities and `_objectid_value` on notes.
- Service protection limits per user per web server: 6,000 requests and 20 minutes of execution time in a 5-minute sliding window, and 52 concurrent requests; over them, 429 with a `Retry-After` header in seconds.
- Version: the pick file's example uses v9.2, the version in Microsoft's current examples.

## What was verified and how

- That Reach data sits in Dataverse and is read through the Dataverse Web API with an Azure (Entra) application: Anthology's own Reach deployment page (https://help.anthology.com/INT/Content/Integrations/Reach/Overview/Deployment.htm) lists configuring Azure applications to authenticate Dataverse API calls; this was seen only in a search engine's extract, because the page itself (now redirecting to anthology-help.ellucian.com) refused automated fetches with a 403.
- Query options, the 5,000-row default, unsupported `$skip`: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/overview
- Paging and `@odata.nextLink`: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query/page-results
- Application user, client secret, `<environment-url>/.default` scope: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/authenticate-oauth
- `EntityDefinitions` with `$select`/`$filter`, `EntitySetName`, no paging on metadata: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/query-metadata-web-api
- `WhoAmI` as a function returning the user's ID: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/reference/whoami and the `GetAsync("WhoAmI")` sample on the OAuth page.
- Entity set paths and lookup columns: the Web API entity reference, e.g. https://learn.microsoft.com/en-us/power-apps/developer/data-platform/webapi/reference/annotation and .../reference/activitypointer (same pattern for contact, lead, account, email, phonecall, task, appointment, systemuser).
- Limits: https://learn.microsoft.com/en-us/power-apps/developer/data-platform/api-limits
- No live read was made.

## Not verified

- Anthology Reach's own table names, columns and relationships: Anthology publishes them only behind its customer login, so no tool names a Reach-specific table.
- That a given Reach environment keeps prospects in `contacts` and inquiries in `leads`; the descriptions say what Dataverse's standard tables hold, and a Reach configuration may use its own tables instead.
- Whether a Reach customer's Microsoft tenant restricts app registrations or application users.

## Free test access

Microsoft offers a free Power Apps Developer Plan with a Dataverse developer environment: https://learn.microsoft.com/en-us/power-platform/developer/plan. It has the standard tables, not Anthology Reach; Anthology does not publish a free Reach sandbox. Nothing was signed up for here.
