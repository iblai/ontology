# How to connect ibl.ai to HubSpot CRM

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves HubSpot CRM as 14 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read HubSpot CRM with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_records` | `POST /crm/objects/2026-09/{objectType}/search` | Searches CRM records of one type (contacts, companies, deals, tickets, notes) by text or filters. Body: {"query": "acme", "filterGroups": [{"filters": [{"propertyName": "dealstage", "operator": "EQ", "value"}]}], "properties": ["dealname", "amount"], "sorts": [{"propertyName": "hs_lastmodifieddate", "direction": "DESCENDING"}], "limit": 100, "after"}. |
| `get_contact` | `GET /crm/objects/2026-09/contacts/{contactId}` | Returns one contact; only a few default properties come back unless properties names more, e.g. firstname,lastname,email,phone,jobtitle,hubspot_owner_id. associations names types to list alongside, e.g. companies,deals. |
| `get_company` | `GET /crm/objects/2026-09/companies/{companyId}` | Returns one company; properties names the fields, e.g. name,domain,industry,numberofemployees,annualrevenue. |
| `get_deal` | `GET /crm/objects/2026-09/0-3/{dealId}` | Returns one deal; properties names the fields, e.g. dealname,amount,dealstage,pipeline,closedate,hubspot_owner_id. |
| `get_ticket` | `GET /crm/objects/2026-09/tickets/{ticketId}` | Returns one ticket; properties names the fields, e.g. subject,content,hs_pipeline_stage,hs_ticket_priority. |
| `list_records` | `GET /crm/objects/2026-09/{objectType}` | Lists the records of one type (contacts, companies, deals, tickets), a page at a time; page with the after value of the response’s paging.next. |
| `list_associations` | `GET /crm/objects/2026-09/{objectType}/{objectId}/associations/{toObjectType}` | Lists the records of another type linked to one record, e.g. a company’s contacts or a contact’s deals. |
| `list_owners` | `GET /crm/owners/2026-09` | Lists the users who can own records, with the IDs that hubspot_owner_id holds. |
| `list_pipelines` | `GET /crm/pipelines/2026-09/{objectType}` | Lists the pipelines of deals or tickets, with each stage’s ID and label: what dealstage and hs_pipeline_stage hold. |
| `list_properties` | `GET /crm/properties/2026-09/{objectType}` | Lists the properties a record type has, built-in and custom, with their internal names and options. |
| `create_contact` | `POST /crm/objects/2026-09/contacts` | Creates a contact. Body: {"properties": {"email", "firstname", "lastname", "company", "phone"}}. |
| `update_record` | `PATCH /crm/objects/2026-09/{objectType}/{objectId}` | Changes a record’s properties, e.g. a deal’s stage. Body: {"properties": {"dealstage": "closedwon"}}. |
| `create_ticket` | `POST /crm/objects/2026-09/tickets` | Creates a ticket. Body: {"properties": {"subject", "content", "hs_pipeline": "0", "hs_pipeline_stage": "1", "hs_ticket_priority"}}. |
| `create_note` | `POST /crm/objects/2026-09/notes` | Logs a note on records. Body: {"properties": {"hs_note_body", "hs_timestamp"}, "associations": [{"to": {"id"}, "types": [{"associationCategory": "HUBSPOT_DEFINED", "associationTypeId": 202}]}]} (202 is note to contact). |

In a deployment each tool's name starts with the system's, e.g. `hubspot_search_records`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: A service key from Development, Keys, Service keys in your HubSpot account, with the CRM read scopes (and write scopes for contacts, tickets and notes) the tools need; an existing legacy private app’s token works too.

## What the customer provides

- **A service key**, HubSpot's credential for single-account integrations, made like this by a super admin or a user with Developer tools access:
  1. In the HubSpot account, go to Development, then Keys, Service keys, and click Create service key.
  2. Name it, click Add new scope, and tick the scopes the tools need, then Update:
     - reading: `crm.objects.contacts.read`, `crm.objects.companies.read`, `crm.objects.deals.read`, `tickets`, `crm.objects.owners.read`, `crm.schemas.*.read` as offered for properties and pipelines;
     - writing: `crm.objects.contacts.write`, `crm.objects.deals.write` (for `update_record` on deals), `tickets`, and the notes write scope.
  3. Review, click Create and confirm. On the key's page click Show, then Copy.
  - A key can only hold scopes its creator has. Source: https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/account-service-keys
- **Legacy private apps** can no longer be created as of 2026-10-26; an existing one's access token (Development, Legacy apps, the app, Auth, Show token) works the same way. Source: https://developers.hubspot.com/docs/apps/legacy-apps/private-apps/overview
- The scope names above are HubSpot's usual CRM scope names; pick them by name in the scope picker, which searches them.

## How sign-in works

- **A fixed header:** `Authorization: Bearer <service key>`, base URL `https://api.hubapi.com` (same service-key page).
- **No refresh.** Keys last until rotated. Manual rotation can expire the old key now or in 7 days; automatic rotation (3, 6 or 12 months) can be turned on and would break a stored key without notice to the host, so leave it off or plan to re-enter the key. HubSpot recommends rotating every six months.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **HubSpot CRM** tile.
2. Enter the address (`https://api.hubapi.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "hubspot",
    "key": "${HUBSPOT_KEY}"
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

- **Date-based versions.** HubSpot now versions the CRM API by date in the path (`/crm/objects/2026-09/...`). The pick file uses `2026-09`, the version HubSpot's spec catalog marks LATEST and the one the service-key page's example calls. The older `/crm/v3/...` paths still answer (a live call gave an authentication error, not 404) but are not what these tools call.
- **Deals by type ID.** The deals document writes its paths with the object type ID `0-3` instead of `deals`; the generic tools take either the name (`deals`) or the ID.
- **Properties must be named.** Reads return a few default properties unless `properties` lists more; `list_properties` gives the internal names.
- **Search is a POST that only asks**, marked in `ask`. It returns at most 200 per page; page with `after`.
- **Notes need an association type ID.** 202 is note-to-contact, as HubSpot's 2026-03 notes guide uses: https://developers.hubspot.com/docs/api-reference/2026-03/crm/activities/notes/guide.md. Other pairs (note to company, deal, ticket) have their own IDs, readable from the associations labels endpoint.
- **Rate limits** for privately distributed apps: 100 requests per 10 seconds on Free and Starter, 190 on Professional and Enterprise; 250,000 to 1,000,000 a day per account. Service keys are subject to "the same limits" as privately distributed apps. Sources: https://developers.hubspot.com/docs/developer-tooling/platform/usage-guidelines and the service-key page. The CRM Search API has separate, stricter limits and sends no rate-limit headers.

## What was verified and how

- **Every path and query parameter** comes from HubSpot's own OpenAPI documents, listed by HubSpot's spec catalog https://api.hubspot.com/public/api/spec/v1/specs: Associations (also holding the generic objects paths), Contacts, Companies, Deals, Tickets, Notes, Owners, Pipelines and Properties, each at version 2026-09. `node scripts/library.mjs hubspot --check` passes.
- **Live, unauthenticated calls on 2026-12-26:** `GET /crm/objects/2026-09/contacts` answered 401 "Authentication credentials not found", while `/crm/objects/2026-99/contacts` answered 404: the 2026-09 path is live. No data was read.
- **Service keys, legacy private app sunset and rate limits:** the HubSpot pages above, read on 2026-12-26.

## Not verified

- **No authenticated call**, so no response shape and none of the three writes (`create_contact`, `create_ticket`, `create_note`) or `update_record` were exercised.
- **Exact scope names** for notes, pipelines and properties were not confirmed against the scope picker.
- **Search API numbers** (requests per second, the 10,000-result ceiling commonly cited) were not read from a HubSpot page.
- **Ticket pipeline defaults** (`hs_pipeline` "0", stage "1") are the usual defaults of a new account, not checked; `list_pipelines` gives the real IDs.

## Free test access

- **HubSpot's free CRM**: https://app.hubspot.com/signup-hubspot/crm. Whether a free account shows Development, Keys, Service keys was not checked.
- **A developer account** with test accounts: https://app.hubspot.com/signup-hubspot/developers (redirects to the CRM sign-up with `intent=developer`).

## Vendor documents the tools were cut from

- https://api.hubspot.com/public/api/spec/v2/specs/release/165139/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165147/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165146/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165150/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165172/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165161/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/211252/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/165192/version/2026-09 (version 2026-09)
- https://api.hubspot.com/public/api/spec/v2/specs/release/211231/version/2026-09 (version 2026-09)
