# FactSet

Verified: sources

## What the customer provides

- **Nothing for the address.** It is fixed: `https://api.factset.com/content`. The two APIs chosen sit under it: FactSet Fundamentals v2 (`/factset-fundamentals/v2/...`) and FactSet Global Prices v1 (`/factset-global-prices/v1/...`). These two were picked as the most used content APIs for company financials and market data; FactSet's other content APIs (Estimates, Ownership, People, Entity, Symbology and more) have their own OpenAPI documents in the same folder and can be added the same way.
- **A FactSet API key** for a FactSet user name and serial number (a machine account is usual) whose subscription includes Fundamentals and Global Prices. API keys are made in the FactSet Developer Portal; FactSet's README links the steps at https://developer.factset.com/learn/authentication-api-key (that page renders only with JavaScript and could not be read by a plain fetch).
- **The credential the host stores** is the Base64 of `USERNAME-SERIAL:API-KEY`, e.g. `printf 'ACME-123456:KEY' | base64`. The host sends it after `Authorization: Basic `.

## How sign-in works

- **HTTP Basic with the API key.** Every FactSet document declares a `FactSetApiKey` scheme of type `http`, scheme `basic`, and FactSet's generated SDK README shows the pair as `username='USERNAME-SERIAL'`, `password='API-KEY'` (https://github.com/factset/enterprise-sdk/blob/main/code/python/FactSetFundamentals/v2/README.md). This fits the host's fixed header.
- **FactSet's preferred OAuth 2.0 route does not fit.** The documents name a client-credentials flow at `https://auth.factset.com/as/token.oauth2`, but FactSet's own helper library authenticates with a signed JWT client assertion (`client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer`, an RSA JWK in `app-config.json`), i.e. private_key_jwt: https://github.com/factset/enterprise-sdk-utils-python (`src/fds/sdk/utils/authentication/confidential.py`, README). The host does not support signed client assertions, so the API key is used.

## Quirks

- **Identifiers** (`ids`) are tickers with a region (`AAPL-US`), CUSIPs, SEDOLs, ISINs or FactSet permanent IDs, comma-separated. The GET forms take a limited list; FactSet's documents offer POST forms and a `batch` mode for large lists, which were left out (batch answers asynchronously through batch-status and batch-result).
- **Metric codes**: `get_fundamentals` and `get_segments` need FactSet metric codes (e.g. `FF_SALES`); `list_metrics` lists them.
- **No writes**: both APIs are read-only content.
- **A call without credentials and without `Accept: application/json` is redirected (303) to FactSet's browser sign-in**, not refused with 401; with a JSON `Accept` or with any Basic header it answers 401 (see below).
- **Entitlement**: a key can only read the content its FactSet subscription covers; an unentitled API answers 403, per FactSet's documents' error responses (not observed).

## What was verified and how

- **Every path and query parameter** comes from FactSet's own OpenAPI documents in its GitHub organisation, read 2026-12-26:
  - https://raw.githubusercontent.com/factset/enterprise-sdk/main/specs/FactSetFundamentals.v2.yaml (version 2.5.0, server `https://api.factset.com/content/factset-fundamentals/v2`, so the pick file adds that prefix)
  - https://raw.githubusercontent.com/factset/enterprise-sdk/main/specs/FactSetGlobalPrices.v1.yaml (version 1.12.0, server `https://api.factset.com/content`)
- `node scripts/library.mjs factset --check` passes (13 endpoints).
- **Live, without a key, 2026-12-26:**
  - `GET https://api.factset.com/content/factset-global-prices/v1/prices?ids=AAPL-US` with `Accept: application/json` answered 401.
  - The same with a deliberately wrong Basic pair answered 401 "Authentication Failed": the host and path exist and want the key.
  - `GET https://api.factset.com/content/factset-fundamentals/v2/metrics` with no headers answered 303 to `auth.factset.com` (browser sign-in).

## Not verified

- **No call with a real key**, so no tool has returned data.
- The Developer Portal steps for making an API key (and whether a key is IP-restricted or expires) could not be read: the page needs JavaScript. Confirm with the customer's FactSet account team.
- Whether the gateway's requests carry `Accept: application/json`; with a Basic header present FactSet answered 401 rather than redirecting, so this should not matter.

## Free test access

FactSet's developer site says trials are requested through its contact form (https://developer.factset.com/contact; API catalog pages carry a "Try for Free" button leading there), after which FactSet's team sets up credentials. No self-service free account.

## Host support needed

None strictly: the Basic header fits, with the customer Base64-encoding `USERNAME-SERIAL:API-KEY` themselves. FactSet's preferred OAuth route needs private_key_jwt client assertions, which the host does not support.
