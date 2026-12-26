# How to connect ibl.ai to ClinicalTrials.gov

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves ClinicalTrials.gov as 9 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read ClinicalTrials.gov with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_studies` | `GET /studies` | Searches registered clinical studies by condition, intervention, place, sponsor, outcome or free text, with filters on overall status and distance from a point; returns a page and a nextPageToken while more remain. |
| `get_study` | `GET /studies/{nctId}` | Returns one study by its NCT number (NCT01234567): its protocol, eligibility, locations, contacts and, where posted, results. |
| `get_data_model` | `GET /studies/metadata` | Returns the study data model: every field's name, piece name and type, which fields and sort may name. |
| `list_search_areas` | `GET /studies/search-areas` | Lists the search areas behind each query.* parameter and the fields each one searches. |
| `list_enums` | `GET /studies/enums` | Lists every enumerated field's allowed values, e.g. the overall statuses filter.overallStatus takes. |
| `get_size_stats` | `GET /stats/size` | Returns statistics on study record sizes: the total count, average size and the largest studies. |
| `get_field_value_stats` | `GET /stats/field/values` | Returns the most frequent values of given fields across all studies, with counts, e.g. fields=Phase or OverallStatus. |
| `get_field_size_stats` | `GET /stats/field/sizes` | Returns how many items list fields hold across studies, e.g. how many locations or conditions studies list. |
| `get_version` | `GET /version` | Returns the API version and the date the study data was last refreshed. |

In a deployment each tool's name starts with the system's, e.g. `clinicaltrials_gov_search_studies`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

The API takes no key.

What to have ready: No key: the ClinicalTrials.gov API is public and takes none.

## What the customer provides

Nothing. The ClinicalTrials.gov API v2 is public, takes no key and no account. The base URL is fixed: `https://clinicaltrials.gov/api/v2`. Reference: https://clinicaltrials.gov/data-api/api

## How sign-in works

There is no sign-in. The definition's auth is an empty header (`{"header": ""}`), so the host sends nothing extra.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **ClinicalTrials.gov** tile.
2. Enter the address (`https://clinicaltrials.gov/api/v2` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "clinicaltrials-gov"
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

- **Paging.** `search_studies` returns a page of studies and a `nextPageToken` while more remain; the next call passes it as `pageToken` with every other parameter unchanged except `countTotal`, `pageSize` and `pageToken` (stated in the OpenAPI document's description of `GET /studies`). The last page has no token.
- **countTotal=true** adds `totalCount` to the first page only.
- **fields** trims each study to the named pieces (e.g. `NCTId,BriefTitle,OverallStatus`); without it each study is the full record, which can be large (the average record is about 17 KB, per `get_size_stats`).
- **Query syntax.** `query.*` parameters take Essie expressions; if a query holds only NCT IDs, the filters are ignored (OpenAPI document).
- **filter.geo** takes `distance(lat,lon,radius)`, e.g. `distance(40.7,-74.0,10mi)`.
- **Rate limits:** none stated in the OpenAPI document; none hit during testing.
- **Version:** the document is API version 2.0.5; `get_version` returns the version and the data timestamp.

## What was verified and how

- **Source:** every tool is cut from the vendor's own OpenAPI 3.0.3 document, https://clinicaltrials.gov/api/oas/v2 (version 2.0.5). The document holds nine operations; the definition uses all nine. `node scripts/library.mjs clinicaltrials-gov --check` passes.
- **Live reads, no credentials, 2026-12-26, all against https://clinicaltrials.gov/api/v2 — 9 of 9 tools returned data:**
  - `search_studies`: `GET /studies?query.cond=asthma&filter.overallStatus=RECRUITING&pageSize=2&countTotal=true&fields=NCTId,BriefTitle` answered `totalCount: 381` and two studies; a second call with the returned `pageToken` returned the next page; `filter.geo=distance(40.7,-74.0,10mi)` answered `totalCount: 28208`.
  - `get_study`: `GET /studies/NCT04280705?fields=NCTId,BriefTitle,OverallStatus` answered the ACTT trial, status COMPLETED.
  - `get_data_model`: `GET /studies/metadata` answered the field tree (protocolSection and children).
  - `list_search_areas`: `GET /studies/search-areas` answered the areas (BasicSearch and others).
  - `list_enums`: `GET /studies/enums` answered enum types (OrgStudyIdType and others).
  - `get_size_stats`: `GET /stats/size` answered `totalStudies: 617293`, `averageSizeBytes`, `percentiles`, `ranges`, `largestStudies`.
  - `get_field_value_stats`: `GET /stats/field/values?fields=Phase` answered the phase counts.
  - `get_field_size_stats`: `GET /stats/field/sizes?fields=Condition` answered list-size counts.
  - `get_version`: `GET /version` answered `apiVersion 2.0.5`, `dataTimestamp 2026-12-22T10:00:05`.

## Not verified

- Parameters not exercised live: `query.locn`, `query.titles`, `query.intr`, `query.outc`, `query.spons`, `query.lead`, `query.id`, `filter.ids`, `filter.advanced`, `sort`, `markupFormat`, `includeIndexedOnly`, `includeHistoricOnly`, `types`. Their names come from the OpenAPI document.
- No published rate limit was found.

## Free test access

Free and open: https://clinicaltrials.gov/api/v2/version answers without any account.

## Vendor documents the tools were cut from

- https://clinicaltrials.gov/api/oas/v2 (version 2.0.5)
