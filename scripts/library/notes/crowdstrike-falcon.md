# CrowdStrike Falcon

Verified: sources

## What the customer provides

- **The API address of the customer's Falcon cloud**: `https://api.crowdstrike.com` (US-1), `https://api.us-2.crowdstrike.com`, `https://api.us-3.crowdstrike.com`, `https://api.eu-1.crowdstrike.com` or `https://api.laggar.gcw.crowdstrike.com` (US-GOV-1). Source: CrowdStrike's FalconPy SDK, https://github.com/CrowdStrike/falconpy/blob/main/src/falconpy/_enum/_base_url.py
- **An API client** (client ID and secret) made by a Falcon administrator on the **API Clients and Keys** page of the Falcon console (FalconPy README: "Use the API Clients and Keys page within your Falcon console to generate credentials"), with **Read** scope only on Hosts, Host groups, Alerts and Vulnerabilities (Spotlight), and on Indicators and Actors if the customer licenses Falcon Intelligence. The secret is shown once. CrowdStrike's own step-by-step documentation is inside the Falcon console and was not read.

## How sign-in works

OAuth 2 client credentials, which the host supports: the host posts the client ID and secret to `{base}/oauth2/token` and sends the bearer token on each call. The server's own metadata, `GET https://api.crowdstrike.com/.well-known/oauth-authorization-server` (read live, no credentials), lists `client_credentials` among `grant_types_supported` and `client_secret_basic` among `token_endpoint_auth_methods_supported`, so the definition sends the client by HTTP Basic (`clientAuth: basic`). FalconPy itself sends `client_id` and `client_secret` in the form body, which the operation's definition (`oauth2AccessToken`, formData parameters) also allows. Scopes belong to the API client, so no `scope` is requested. The host requests a new token when one expires.

## Quirks

- **IDs are a repeated parameter.** `get_hosts`, `get_online_state` and `get_remediations` take `ids` as a multi-value query parameter (`ids=a&ids=b`, collectionFormat `multi`); the host sends one value, so each call reads one ID. `get_hosts` accepts up to 100 IDs upstream.
- **FQL.** Filters are Falcon Query Language: `field:'value'`, `+` for AND, `,` for OR, `>=` and the like on ranges, `!` for negation, `*` wildcards where a field allows them. Spotlight's `filter` is required and takes no wildcards.
- **Paging.** Hosts and alerts IDs page by `offset`; `search_alerts`, vulnerabilities and installed patches page by an `after` token from `meta.pagination`.
- **Alerts replaced detections.** The definition uses the Alerts API (`/alerts/...`). The Incidents API (`/incidents/...`) was marked "DEPRECATED: the incidentapi will be removed in March 2026" in FalconPy's endpoint map, and `GET https://api.crowdstrike.com/incidents/queries/incidents/v1` answered 404 on 2026-12-26 (live paths answer 401), so incidents, behaviors and CrowdScore are not included.
- **Read-only POSTs.** `get_alerts`, `search_alerts`, `get_network_address_history` and `get_login_history` are POSTs that only read, listed in `ask`; each description carries the body.
- **Intelligence tools** (`search_indicators`, `search_actors`) need a Falcon Intelligence subscription.
- **Rate limits:** CrowdStrike documents them inside the console; not read.

## What was verified and how

- **No public OpenAPI document.** CrowdStrike's Swagger is behind the Falcon console login, and the `specs/` folder of CrowdStrike's gofalcon repository holds no Swagger file (checked through the GitHub API). Every tool is an `extra` checked against CrowdStrike's own FalconPy SDK endpoint maps, which carry each operation's ID, method, path and parameters as generated from the Swagger: https://github.com/CrowdStrike/falconpy/tree/main/src/falconpy/_endpoint (`_hosts.py`, `_host_group.py`, `_alerts.py`, `_spotlight_vulnerabilities.py`, `_intel.py`, `_oauth2.py`). Body keys come from FalconPy's service classes: `composite_ids` (`alerts.py`, `get_alerts_v2`), `filter`/`sort`/`limit`/`after` (`alerts.py`, combined alerts), `ids` (`hosts.py`).
- `node scripts/library.mjs crowdstrike-falcon --check` passes.
- **Live route checks, no credentials, 2026-12-26.** Every tool's path on `https://api.crowdstrike.com` answered **401 Unauthorized** (GETs as GET, the four POSTs as POST with `{}`), while made-up paths (`/devices/nonexistent/zzz/v1`, `/alerts/zzz/alerts/v9`) answered **404**: so all 15 routes exist with the method given. 0 of 15 tools returned data; none can without a client.

## Not verified

- Any response body; any call with a token.
- That a single `ids` value is accepted where several are expected (it is in FalconPy usage, but not tried here).
- Rate limits and the console's API-client steps.
- FQL field examples in the notes come from the parameter descriptions in FalconPy's maps (`last_seen`, `status`, `severity`, `product`, `cve.severity`, `target_industries`); none were run.

## Free test access

CrowdStrike offers a Falcon trial from https://www.crowdstrike.com/products/trials/ ; whether a trial includes API clients was not checked. There is no public sandbox API.

## Host support needed

Not for sign-in. Optional: repeated query parameters (`ids=a&ids=b`) so one call can read many hosts or remediations.
