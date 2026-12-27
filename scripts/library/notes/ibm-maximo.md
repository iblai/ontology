# IBM Maximo

Verified: sources

## What the customer provides

- **The Manage address**: the host that serves `/maximo`, e.g. `https://main.manage.mas.example.com` on Maximo Application Suite (MAS) 8 or 9, or the host of a Maximo 7.6 server. The tools add `/maximo/api/...` themselves. The address format above is an illustration, not taken from an IBM page.
- **An API key** created in the Manage **API Keys** application under **Integration** (IBM: https://www.ibm.com/docs/SSLPL8_cd/com.ibm.mif.doc/gp_intfrmwk/c_api_keys_comp.html). A key acts as the user it was made for, so make it for an integration user whose security groups may read assets, work orders, service requests and locations, and create service requests if that tool is wanted.

## How sign-in works

- One fixed header, which the host supports: `apikey: <key>`. IBM says the key may go in an `apikey` request header or an `apikey` query parameter and recommends the header (https://ibm-maximo-dev.github.io/maximo-restapi-documentation/authentication/apikey, the Maximo REST API guide in IBM's `ibm-maximo-dev` GitHub organisation; and the IBM Docs page above).
- Calls go to the `/maximo/api` context, which takes the API key. IBM's guide names `/oslc` and `/api` as the two API roots and shows `x-public-uri: http://host:port/maximo/api`; without that header, hrefs in answers point at `/oslc` rather than `/api` (same apikey page). The host does not send `x-public-uri`, so hrefs in answers may name `/maximo/oslc/...`; the REST id at their end is what the get tools need, and it is the same under either root.

## Quirks

- **No OpenAPI document is published.** Each Manage instance describes its own object structures (`GET /oslc/apimeta`, JSON schemas under `/oslc/jsonschemas/<os>`), so every tool is written by hand under `extra`.
- **REST id, not the record number.** A single record is read at `/os/<object structure>/{restid}`, where the REST id is a generated identifier, "not the Mbo's unique ID" (IBM guide, create and update page). Read it from the end of a record's `href` in a list answer. To find a record by its number, list with `oslc.where`, e.g. `wonum="1001"`.
- **`lean=1` is sent on every call** (a `fixed` value) as in every example of IBM's guide; it gives plain JSON property names without OSLC prefixes.
- **`oslc.orderBy` uses `+` and `-`**; IBM notes the `+` must be URL-encoded as `%2B` and calls forgetting that "a common mistake" (sort and paging page). Whether the gateway encodes a literal `+` was not checked; the note tells the agent to send `%2B`.
- **Paging.** `oslc.pageSize` caps records per page and the answer's `responseInfo` carries `nextPage`, `pagenum` and optionally `totalCount`. The next page is reached through the `nextPage` href, whose query parameter IBM's guide does not name; no page-number parameter is offered (see "Not verified"). Narrow with `oslc.where` instead. An administrator may cap page size with `mxe.oslc.maxpagesize`.
- **`create_service_request`** POSTs a JSON body to `/os/mxapisr`, IBM's documented create pattern for an object structure (POST to the collection; the new record's URI comes back in the `location` header; optional `properties` header, which the host does not send). The attribute names in the example (`description`, `siteid`) are standard Maximo ticket attributes but were not checked on an IBM page for MXAPISR.
- **Object structures used**: MXAPIASSET and MXAPIWODETAIL (IBM guide, selecting and filtering pages), MXAPISR (IBM Support, https://www.ibm.com/support/pages/node/6857315, which notes IBM was trimming its child objects in 8.11 to 8.12), MXAPIOPERLOC (IBM Docs, https://www.ibm.com/docs/SSLPL8_cd/com.ibm.mam.doc/datadictionary/c_monitor_to_manage_sync_locations.html). A customer may have customised or restricted any of them; `list_object_structures` shows what the instance exposes.
- No deletes, no status changes, no updates (`x-method-override: PATCH` would need a second header the definition does not send).

## What was verified and how

- **Paths, parameters and sign-in** were read on IBM's own pages:
  - Maximo REST API guide (IBM's `ibm-maximo-dev` GitHub organisation): https://ibm-maximo-dev.github.io/maximo-restapi-documentation/ , pages `authentication/apikey` (apikey header, `/api` context, `lean=1`), `apihome/apihome` (`whoami`, `apimeta`, `systeminfo` under `/oslc` or `/api`), `query/selecting` (`oslc.select`, `/os/mxapiasset/{rest id}/openwo.mxapiwodetail`), `query/filtering` (`oslc.where`, `tlrange`, `tlattribute` on `mxapiwodetail`), `query/sort_and_paging` (`oslc.orderBy`, `oslc.pageSize`, `stablepaging`), `crud/create_and_update` (POST create, location header, REST id).
  - IBM Docs, object structure query: https://www.ibm.com/docs/en/SSLPL8_cd/com.ibm.mbs.doc/autoscript/c_object_structure_query.html (a `GET /maximo/oslc/os/mxapiwodetail` with `oslc.select`, `oslc.pageSize` and `savedQuery`, as quoted in a search result; the page itself was not fetched).
  - IBM Docs, API keys application (above).
- `node scripts/library.mjs ibm-maximo --check` passes (it checks names and path shapes, not IBM).
- **No live call was made.** IBM runs no public Maximo instance, so not even an unauthenticated 401 could be recorded.

## Not verified

- Every tool's answer against a real Manage instance.
- That `/maximo/api/whoami`, `/maximo/api/systeminfo` and `/maximo/api/apimeta` answer under `/api` as they do under `/oslc` (IBM's page says both roots exist; the examples use `/oslc`).
- The next-page parameter (community posts show `pageno`; no IBM page read for this note names it).
- MXAPISR's attribute names for a create, and whether a site's MXAPISR allows creates by API.
- Whether the gateway encodes `+` in `oslc.orderBy`.

## Free test access

IBM's pages read for this note offer no free Maximo developer instance or sandbox. IBM markets a Maximo Application Suite trial from https://www.ibm.com/products/maximo ; whether it includes Manage with API Keys was not checked.

## Host support needed

1. **A second fixed header**, `x-public-uri: https://<host>/maximo/api`, so hrefs in answers point at the API-key context. Optional.
2. **`x-method-override: PATCH`** sent on a chosen POST, for updates (e.g. adding a work log or changing a work order's status). Not needed for the reads here, and left out on purpose.
