# ClinicalTrials.gov

Verified: live-all

## What the customer provides

Nothing. The ClinicalTrials.gov API v2 is public, takes no key and no account. The base URL is fixed: `https://clinicaltrials.gov/api/v2`. Reference: https://clinicaltrials.gov/data-api/api

## How sign-in works

There is no sign-in. The definition's auth is an empty header (`{"header": ""}`), so the host sends nothing extra.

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

## Example call

- Tool: `get_study`
- Arguments: `{"nctId": "NCT04280705", "fields": "NCTId,BriefTitle,OverallStatus"}`
- Answered: the ACTT trial, NCT04280705, with status COMPLETED, in the live read of 2026-12-26 recorded below.
