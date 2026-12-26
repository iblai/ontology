# Esri ArcGIS

Verified: live-partly

## What the customer provides

- **The services address.** The tools call the ArcGIS REST services directory, so the base URL is the part before `/rest/services`:
  - ArcGIS Online hosted layers: `https://services<N>.arcgis.com/<orgId>/arcgis` (the host and org ID appear in any hosted layer's URL in the item page).
  - ArcGIS Enterprise or ArcGIS Server: `https://<host>/<web adaptor name>`, e.g. `https://gis.example.com/server`.
- **An API key** from **API key credentials** in the customer's portal:
  1. The creating account must be Creator or higher with the privileges "Assign privileges to OAuth 2.0 applications" and "Generate API keys" (ArcGIS Enterprise 11.4 or later).
  2. Create an API key credentials item, set no privileges beyond what is needed, and under **item access** add only the hosted layers the agent may read (at most 100 items the account owns).
  3. Set an expiration date (keys are valid for up to one year), generate the key and copy it at once: it is shown only when generated.
  - Changing the credential's privileges, item access or expiration invalidates every key generated from it.
  - Source: https://developers.arcgis.com/documentation/security-and-authentication/api-key-authentication/
- **Public layers need nothing.** A layer shared publicly answers without a key; the header is then ignored.

## How sign-in works

- **One fixed header**, which the host supports: `X-Esri-Authorization: Bearer <API key>`. Esri lists two headers, `Authorization` and `X-Esri-Authorization`, both taking `Bearer <access token>`; `X-Esri-Authorization` is the one for services behind web-tier authentication and avoids clashes with other systems that use `Authorization`. ArcGIS Server accepts header tokens from version 10.5.1. Source: https://developers.arcgis.com/documentation/security-and-authentication/reference/http-authorization-headers/
- If a server refuses the custom header, the customer can switch the definition's header to `Authorization: Bearer `. Esri's API key page shows the key as a `token` parameter instead (https://developers.arcgis.com/documentation/security-and-authentication/api-key-authentication/how-to-use-an-api-key/); the host does not add query parameters for sign-in, so the header is used.

## Quirks

- **`f=json` on every call.** Every resource answers HTML unless `f` says otherwise (`query` also takes `geojson` and `pbf`). Each tool sends `f=json` as a fixed query value the agent never sees, which relies on the `fixed` endpoint field newly added to `scripts/library.mjs` and the host in the same working tree; without it every answer would be an HTML page. Sources: the Query pages below.
- **Paging.** A query returns at most the layer's `maxRecordCount` (often 1000 or 2000; `get_layer` shows it) and sets `exceededTransferLimit: true` when more remain; page with `resultOffset` and `resultRecordCount`. `orderByFields` and `resultOffset` need the layer to support advanced queries and pagination. Source: https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service-layer/ and https://developers.arcgis.com/rest/services-reference/enterprise/query-map-service-layer/
- **Services in folders.** A service in a folder is named `folder/name`; the slash must reach the server as a path separator, and whether the host encodes it as `%2F` in a path parameter was not tested. ArcGIS Online hosted services sit at the root, with no folders.
- **Portal content is on another host.** Searching items, users and groups (`/sharing/rest/search` and the like) is the portal's API, on `www.arcgis.com` or the Enterprise portal, not on the services host, so it is not part of this definition; it would be a second definition with the portal as its base URL.
- **Rate limits:** no published numeric limit was found for querying hosted feature layers.

## What was verified and how

- **No OpenAPI document.** Esri publishes the REST API as reference pages, so every tool is an `extra` entry checked against them:
  - Catalog (`/rest/services`, `f`): https://developers.arcgis.com/rest/services-reference/enterprise/catalog/
  - Layer resource (fields, geometryType, relationships, maxRecordCount): https://developers.arcgis.com/rest/services-reference/enterprise/layer-feature-service/
  - Query (Feature Service/Layer) and every parameter name used: https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service-layer/
  - Query Related Records: https://developers.arcgis.com/rest/services-reference/enterprise/query-related-records-feature-service/
  - Query (Feature Service), `layerDefs` format: https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service/
  - Query (Map Service/Layer): https://developers.arcgis.com/rest/services-reference/enterprise/query-map-service-layer/
- **Live reads, no credentials,** against Esri's public sample organization on ArcGIS Online, `https://services.arcgis.com/P3ePLMYs2RVChkJx/arcgis`, on 2026-12-26:
  - `GET /rest/services?f=json` answered with `services[]` (name, type, url): confirms `list_services` and the hosted base-URL form.
  - `GET /rest/services/2020_Census_State_Apportionment/FeatureServer?f=json` answered with the service description: `get_feature_service`.
  - `GET …/FeatureServer/0?f=json` answered with `name`, `maxRecordCount` (2000), `fields` (22) and `geometryType`: `get_layer`.
  - `GET …/FeatureServer/0/query?where=1=1&returnCountOnly=true&f=json` answered `{"count": 52, …}`: `query_layer`.
  - A layer not shared publicly answered `{"error": {"code": 499, "message": "Token Required"}}`, which is what a missing or wrong key looks like.
- `node scripts/library.mjs esri-arcgis --check` passes.

## Not verified

- **No call with a key.** That ArcGIS Online hosted services accept `X-Esri-Authorization` (rather than only `Authorization` or `token`) was not tried.
- **No live call** to `list_folder_services`, `query_related_records`, `query_service`, `get_map_service` or `query_map_layer`.
- **The API key steps** are from Esri's overview page; the step-by-step tutorial it links was not read.

## Free test access

- **ArcGIS Location Platform** offers a free account with a monthly free tier, including hosted feature layers and API key credentials: https://location.arcgis.com/sign-up/
- **ArcGIS Online** has a 21-day free trial: https://www.esri.com/en-us/arcgis/products/arcgis-online/trial
- Many public layers need no account at all, as the live reads above show. The sign-up pages' current terms were not checked.

## Example call

- Tool: `query_layer`
- Arguments: `{"serviceName": "2020_Census_State_Apportionment", "layerId": "0", "where": "1=1", "returnCountOnly": "true"}`
- Answered: `{"count": 52, …}` from Esri's public sample organization, in the live read of 2026-12-26 recorded below.
