# PTC Windchill

Verified: sources

## What the customer provides

- **The Windchill server's address**, the host that serves `/Windchill`, e.g. `https://windchill.example.com`. The tools add `/Windchill/servlet/odata/<domain>/...`. **Windchill REST Services** (WRS) must be installed; it ships with Windchill 12 and 13 (the help pages used here are in the Windchill 12.0.2 and 13 Help Centers).
- **A Windchill user** with read access to the products, libraries and change objects the agent should see, ideally a dedicated integration user, and the **base64 of `user:password`** for it, which goes in the host's key field. Windchill's own access control limits what the user, and so the agent, can read.

## How sign-in works

- **HTTP Basic**, one fixed header, which the host supports: `Authorization: Basic base64(user:password)`. Windchill's web server normally challenges with Basic for `/Windchill` paths; that is a site's own configuration (PTC's knowledge article CS409604, "applying basic authentication" for the Windchill REST API in 12.0 to 13.0, https://www.ptc.com/en/support/article/CS409604, was seen in a search result and not opened).
- Some sites front Windchill with single sign-on (e.g. PingFederate); PTC documents an OAuth 2.0 authorization-code set-up for WRS (https://support.ptc.com/help/windchill_rest_services/r2.2/en/windchill_rest_services/oauth_for_wrs.html, scope example `WINDCHILL_READ`). A site that offers no Basic sign-in would need that, which means a refresh token from a first browser sign-in; not set up here.

## Quirks

- **Collections only, no single-record reads by key.** Windchill reads one record as `Parts('OR:wt.part.WTPart:112022')`, a path segment with parentheses and quotes that a tool's path cannot carry. Read one record with `$filter=ID eq 'OR:wt.part.WTPart:112022'` instead, which PTC documents (OData query parameter examples). The same goes for functions and actions on an entity, such as `PTC.ProdMgmt.GetPartStructure` (a multi-level BOM) and navigations like `Parts('…')/Uses`.
- **One level of BOM** is reachable with `list_parts` and `$filter=ID eq '…'&$expand=Uses` (PTC example: `ProdMgmt/Parts?$expand=Uses($select=Quantity,TraceCode;$filter= Quantity gt 1)`).
- **Filtering** supports eq, ne, gt, lt, ge, le, and, or, not, `startswith`, `endswith`, `contains` (not on `ID`), on String, Int, Boolean, DateTimeOffset and floating types; some properties are not filterable (listed per entity set in the domain's EDM, e.g. `VersionID`, `ChangeStatus`, `CabinetName` on Parts). Wildcard `*` in `eq` needs a `PTC-WildcardSearch: true` header, which the host does not send.
- **`ptc.search.latestversion=true`** on `list_parts` returns only latest versions (PTC example).
- **Read-only.** Every create, update or delete in WRS needs a `CSRF_NONCE` header holding a value fetched first from `GET /Windchill/servlet/odata/PTC/GetCSRFToken()` (https://support.ptc.com/help/windchill/r13.1.2.0/en/Windchill_Help_Center/WCRESTFramework/WCCG_RESTAccessExamplesFetchNONCE.html). The host cannot fetch and send it, so no writes are offered. Several reads in WRS (for example GetPartStructure) are also POSTs on an entity key and are left out for the key reason above.
- **Domain versions.** Paths without a version use the domain's default version. PTC notes that WRS domain API versions 1 to 5 are deprecated from WRS 2.6 and versions 6 and 7 are deprecated from Windchill 13.1.0.0 (from a search-result summary of PTC's change management domain page, not confirmed on the page).
- **Example property names** in the notes beyond `ID`, `Number`, `Name`, `View` and `CreatedBy` were not confirmed; each domain's EDM, `/Windchill/servlet/odata/<domain>/$metadata`, lists them (a `$metadata` path segment cannot be a tool).

## What was verified and how

Every path was read on PTC's Windchill Help Center (support.ptc.com), fetched as plain HTML:

- `ProdMgmt/Parts` with `$filter`: https://support.ptc.com/help/windchill/r13.1.2.0/en/Windchill_Help_Center/WCRESTFramework/WCCG_RESTAccessExamplesQueryFilter.html and the OData query parameter examples, https://support.ptc.com/help/windchill/r13.0.1.0/en/Windchill_Help_Center/WCRESTFramework/examples_WCCG_RESTAPIsSupportedQueryOptions.html (also `PrincipalMgmt/Users`, `ptc.search.latestversion`, `$expand=Uses`, `$orderby`, `$top`).
- OData options supported: https://support.ptc.com/help/windchill/r13.0.1.0/en/Windchill_Help_Center/WCRESTFramework/WCCG_RESTAPIsSupportedQueryOptions.html .
- `DataAdmin/Containers` with `$filter`, `$select`, `$orderby`, `$top`, `$skip`, `$count`: `.../WCRESTFramework/WCCG_RESTAccessExamples_dataadmin_QueryFilter.html` (13.1.2.0).
- `ChangeMgmt/ChangeNotices`: https://support.ptc.com/help/wnc/r12.0.2.0/en/Windchill_Help_Center/wccg_restapiaccessexamplesgetchangenotice.html ; `ChangeMgmt/ProblemReports` and `ChangeMgmt/ChangeRequests`: `.../WCRESTFramework/changemanagement_domain_actions.html` (13.1.2.0); entities in `.../WCRESTFramework/changemgmtdomain.html`.
- `DocMgmt/Documents`: `.../WCRESTFramework/WCCG_RESTAccessExamplesCheckoutaDocument.html` and `docmgmtdomain.html` (13.1.2.0).
- `CADDocumentMgmt/CADDocuments`: `.../WCRESTFramework/wccg_restapisaccessPTCCADDocumentMgmtdomainfunction.html` (13.1.2.0; the page shows the entity set in function paths, not a plain list call).
- `node scripts/library.mjs ptc-windchill --check` passes.
- **No live call was made.** Windchill runs on the customer's server and PTC offers no public instance.

## Not verified

- Any answer from a real Windchill server.
- That `CADDocumentMgmt/CADDocuments` answers a plain GET as a collection (only its function paths were seen).
- How a site's web server is set up for Basic sign-in.

## Free test access

None found on the PTC pages read. Windchill is licensed software run by the customer or by PTC (Windchill+); the owner would need access to a customer's or partner's system.

## Host support needed

1. **A token fetched before a write and sent as a header** (`CSRF_NONCE`, from `GET /Windchill/servlet/odata/PTC/GetCSRFToken()`), for any create or update.
2. **Path values with OData key syntax**, `Parts('{id}')`, for single-record reads, navigations (`/Uses`, `/UsedBy`, `/Alternates`) and bound functions such as `PTC.ProdMgmt.GetPartStructure`.
3. Optional: a second fixed header `PTC-WildcardSearch: true` for wildcard name searches.
