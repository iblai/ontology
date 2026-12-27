# HubSpot CRM

Verified: sources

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
