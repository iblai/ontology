# PagerDuty

Verified: sources

## What the customer provides

A **read-only general access REST API key**. An account admin or the account owner goes to **Integrations > Developer Tools > API Access Keys**, clicks **Create New API Key**, enters a description, ticks **Read-only API Key** (which limits the key to GET calls), clicks **Create Key** and copies it at once: it is shown in full only once. Source: https://docs.pagerduty.com/account-admin/api-access-keys

A user API token (User Icon > My Profile > User Settings > API Access > Create API User Token) also works; it can do what that user can, with Advanced Permissions limiting it to the user's own permissions (same page).

## How sign-in works

One fixed header, which the host supports: `Authorization: Token token=<key>`. PagerDuty says the format must be followed exactly or the call answers 401. Source: https://docs.pagerduty.com/developer/authentication . Unauthenticated calls to `/incidents` and `/oncalls` answered 401 during testing.

## Quirks

- **Read-only by choice.** The definition has no writes. Adding a note (`POST /incidents/{id}/notes`) and acknowledging (`PUT /incidents/{id}`) both require a `From` header holding a PagerDuty user's email, marked required in the vendor's OpenAPI document; the host sends no such header, so those tools were left out (see "Host support needed").
- **Array filters are missing.** PagerDuty's filters by status, service, team, user and urgency are `statuses[]`, `service_ids[]`, `team_ids[]`, `user_ids[]`, `urgencies[]`, and `include[]` adds related objects. The host's parameter-name rule rejects `[]`, so the library's parser drops them and no tool takes them. `list_incidents` therefore cannot ask for only open incidents; it lists a time window (the last month by default, six months at most, `date_range=all` for all) and the agent reads `status` in the results.
- **Accept header.** The OpenAPI document marks `Accept: application/vnd.pagerduty+json;version=2` as required, as the versioning header; the authentication page does not say it is required and only shows it in an example. The host sends no such header; whether calls succeed without it was not tested with a key.
- **Paging.** `limit` and `offset`, with `more` in the answer telling whether records remain; `total` is null unless `total=true` is sent (OpenAPI `Pagination` schema and `total` parameter). Default and maximum page sizes are not stated in the document.
- **Add-ons.** `get_related_incidents` and `get_past_incidents` work only with the Event Intelligence package or Digital Operations plan (vendor OpenAPI descriptions).
- **Rate limits:** PagerDuty publishes them at https://docs.pagerduty.com/developer/rest-api-rate-limits (not read); `/oncalls` has its own operation-specific limits per the OpenAPI description.
- **Region:** the OpenAPI document names one server, https://api.pagerduty.com. EU-hosted accounts were not looked into.

## What was verified and how

- **Source:** all 16 tools are cut from the vendor's own OpenAPI 3 document, https://raw.githubusercontent.com/PagerDuty/api-schema/main/reference/REST/openapiv3.json (info.version 2.0.0). Each `says` was checked against that operation's description and parameter descriptions (e.g. since/until defaults, earliest, sort_by values).
- `node scripts/library.mjs pagerduty --check` passes.
- **Live:** no call with data was possible without a key. `GET https://api.pagerduty.com/incidents` and `/oncalls` answered 401 without credentials, confirming the host and that the paths require the key. 0 of 16 tools returned data.

## Not verified

- Every tool's response with a real key.
- Whether the API answers without the `Accept` versioning header.
- Whether PagerDuty accepts array filters without brackets (e.g. `statuses=triggered`); not tried.

## Free test access

PagerDuty offers a free trial and a free plan from https://www.pagerduty.com/sign-up/ ; their current terms, and whether the free plan includes REST API keys, were not checked.

## Host support needed

1. **Query names ending in `[]`** (`statuses[]`, `service_ids[]`, `team_ids[]`, `user_ids[]`, `urgencies[]`, `include[]`), repeated once per value. Without them incidents cannot be filtered to open ones or to a service.
2. **A second fixed header beside a header key** (today only OAuth carries one): `From: <user email>` for notes and acknowledgements, and optionally `Accept: application/vnd.pagerduty+json;version=2`.
