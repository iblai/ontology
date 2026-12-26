# How to connect ibl.ai to Esri ArcGIS

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Esri ArcGIS as 9 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Esri ArcGIS with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_services` | `GET /rest/services?f=json` | Lists the folders and services at the server’s root, each service with its name and type (FeatureServer, MapServer and others). |
| `list_folder_services` | `GET /rest/services/{folder}?f=json` | Lists the services in one folder. |
| `get_feature_service` | `GET /rest/services/{serviceName}/FeatureServer?f=json` | Describes a feature service: its layers and tables with their IDs, its spatial reference and what it supports. |
| `get_layer` | `GET /rest/services/{serviceName}/FeatureServer/{layerId}?f=json` | Describes one layer or table: its fields and their types, geometry type, relationships and maxRecordCount. |
| `query_layer` | `GET /rest/services/{serviceName}/FeatureServer/{layerId}/query?f=json` | Returns the features or rows of a layer or table that match where (SQL, e.g. STATUS = 'Open'), a geometry or a time; returnCountOnly counts them, and outStatistics with groupByFieldsForStatistics sums or averages them; page with resultOffset and resultRecordCount while exceededTransferLimit is true. |
| `query_related_records` | `GET /rest/services/{serviceName}/FeatureServer/{layerId}/queryRelatedRecords?f=json` | Returns the records related to given features through one of the layer’s relationships, e.g. the inspections of a hydrant. |
| `query_service` | `GET /rest/services/{serviceName}/FeatureServer/query?f=json` | Queries several layers of a feature service at once, each with its own where clause in layerDefs, optionally within a geometry. |
| `get_map_service` | `GET /rest/services/{serviceName}/MapServer?f=json` | Describes a map service: its layers and tables with their IDs, extent and spatial reference. |
| `query_map_layer` | `GET /rest/services/{serviceName}/MapServer/{layerId}/query?f=json` | Returns the features of a map service layer that match where; returnCountOnly counts them. |

In a deployment each tool's name starts with the system's, e.g. `esri_arcgis_list_services`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `X-Esri-Authorization: Bearer <key>`.

What to have ready: Your ArcGIS Server or hosted-services address (up to /arcgis or the web adaptor’s name) and an API key from API key credentials in your portal, granted access to the layers the agent may read.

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

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Esri ArcGIS** tile.
2. Enter the address, of the shape `https://services3.arcgis.com/AbC123xyz/arcgis` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "esri-arcgis",
    "baseUrl": "https://services3.arcgis.com/AbC123xyz/arcgis",
    "key": "${ESRI_ARCGIS_KEY}"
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
