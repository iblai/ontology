# Plex Smart Manufacturing Platform

Verified: sources

## What the customer provides

- **A Plex Developer Portal account.** Plex's Get Started guide says the company must have **Plex IAM** activated, and access to the portal is opened through a support case filed by the company's Plex Champion at https://plex.my.site.com/community/s/my-plex ; then the user signs in at https://developers.plex.com with the company code, email and password.
- **An app's Consumer Key.** In the portal, account name > **My Apps** > **Add a New App**, choose the API products (API categories) the app may use, **Create App**; the Consumer Key and Consumer Secret appear. Only the **Consumer Key** is used: it is the value of `X-Plex-Connect-Api-Key`. Choose only the products the tools below need (master data, engineering, purchasing, sales, scheduling, inventory, production, maintenance) and only those the agent should read.
- **Which environment**: production `https://connect.plex.com` (the base URL), or test `https://test.connect.plex.com` (Plex: "Tier represents the Product or Test environment").

## How sign-in works

One fixed header, which the host supports: `X-Plex-Connect-Api-Key: <Consumer Key>`. Plex: "All Plex API requests require a valid subscription key header. The request header X-Plex-Connect-Api-Key is a subscription key that provides access to the API." A missing or wrong key answers `{"code": "REQUEST_NOT_AUTHENTICATED", "message": "The request could not be authenticated."}`. Source: Plex's Get Started guide, served by the portal at https://developers.plex.com/api/Markdown/GETSTARTEDTEMPLATE.md (the page https://developers.plex.com/getstarted renders it).

## Quirks

- **One tenant per call.** Requests run against the key's default tenant (PCN). Plex documents `X-Plex-Connect-Tenant-Id` (a tenant ID) or `X-Plex-Connect-Customer-Id` (a PCN) to act on another tenant; the host sends neither, so a company with several PCNs needs one app (and one API definition) per default tenant, or host support.
- **List parameters** take several values by repeating the parameter (`?id=a&id=b`), per the Get Started guide. The tools pass one value each.
- **Dates** are `YYYY-MM-DDThh:mm:ss.fffffffZ`, UTC, with a time and a zone; dates without times are refused (Get Started guide).
- **`list_production_entries`** requires `beginDate` and `endDate`; `list_bom_components` requires `partId` (marked required in Plex's operation documents).
- **Parts** use `/mdm/v2/parts`, the newer of the two versions Plex documents (v1 and v2).
- **IDs are UUIDs**; find a record's ID with the list tool, then use the get tool.
- **Read-only.** No creates or updates are offered (Plex documents creates for parts, purchase orders and others).
- **"Try It"** in the portal works for GET only (Get Started guide).

## Example call

Without a key, to show the host and the path (2026-12-26):

```
curl -s https://connect.plex.com/mdm/v1/customers
```

answered `401` with

```json
{
  "code": "REQUEST_NOT_AUTHENTICATED",
  "message": "The request could not be authenticated.",
  "traceId": "…"
}
```

the response Plex's guide gives for a missing key. With a key the call carries `-H "X-Plex-Connect-Api-Key: <Consumer Key>"`.

## What was verified and how

- **Every path and parameter** comes from Plex's own documentation data, the JSON the developer portal renders its API pages from: the catalog `https://developers.plex.com/api/documentation/info` (73 APIs) and one operation document per tool, `https://developers.plex.com/api/documentation/<api>/<operation>`, e.g. `.../customers-api/list-customers`, `.../parts-api/list-parts` (v2 taken), `.../bom-api/list-bom-components`, `.../job-scheduling-api/list-jobs`, `.../production-operations-management-api/list-production-entries`, `.../inventory-operations-management-api/list-containers`, `.../equipment-api/list-equipment`, `.../tenant-directory-api/list-tenants`, `.../suppliers-api/list-suppliers`, `.../purchase-orders-api/list-purchase-orders` and `get-purchase-order`, `.../sales-orders-api/list-sales-orders` and `list-sales-order-lines`, `.../production-operations-management-api/list-workcenters`. Each operation's `BasePath` + `Path` gave the tool's path; its `QueryParams` gave the parameter names (long lists trimmed to the most used) and their notes, copied from Plex's descriptions.
- **Sign-in** from the Get Started guide above.
- `node scripts/library.mjs plex --check` passes.
- **Live, without a key** (2026-12-26): `GET https://connect.plex.com/mdm/v1/customers`, `/mdm/v2/parts`, `/scheduling/v1/jobs` and `/production/v1/production-definitions/workcenters`, and `GET https://test.connect.plex.com/mdm/v1/tenants`, each answered **401**; the first showed the `REQUEST_NOT_AUTHENTICATED` body. This proves the hosts and that the paths need the key. 0 of 16 tools returned data.

## Not verified

- Any tool's answer with a real key.
- Paging: no paging parameter appears on these list operations; whether Plex caps list sizes was not found.
- Whether a single API product selection covers all the collections used (`mdm`, `engineering`, `purchasing`, `sales`, `scheduling`, `inventory`, `production`, `maintenance`).

## Free test access

None. Plex's guide makes portal access depend on a Plex customer's IAM activation and a support case; there is no public sign-up or sandbox. The `test.connect.plex.com` tier is the customer's own test environment. The owner would need a Plex customer to create an app and share a Consumer Key.

## Host support needed

1. **A second fixed header** (`X-Plex-Connect-Tenant-Id` or `X-Plex-Connect-Customer-Id`) to act on a tenant other than the key's default. Optional: one definition per tenant works today.
2. **Repeated query parameters** for list filters (`jobStatuses`, `id`), if several values per call are wanted.
