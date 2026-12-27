# athenahealth athenaOne

Verified: sources

## What the customer provides

- **A 2-legged OAuth app's client ID and secret** from the athenahealth Developer Portal, with system read scopes for the twelve FHIR R4 resources the tools read, and access to the athenaOne practice(s) the agent will read. athenahealth's own repository says: "See athenahealth API Onboarding Overview (https://docs.athenahealth.com/api/guides/onboarding-overview) for details on how to register a new athenahealth Developer Portal account and get an OAuth client ID and secret pair", and "Currently only 2-Legged OAuth apps are permitted…" for its event APIs. Source: https://github.com/athenahealth/aone-fhir-subscriptions (README, section 2.2).
- **The practice ID**, which most searches take as `ah-practice=Organization/a-1.Practice-<practice ID>` (format from the same README, e.g. `a-1.Practice-195000`).
- **The environment.** The base URL is prefilled with production, `https://api.platform.athenahealth.com`; the Preview (sandbox) environment is `https://api.preview.platform.athenahealth.com`. The FHIR paths sit under `/fhir/r4` on either (README: "Preview: https://api.preview.platform.athenahealth.com/fhir/r4, Production: https://api.platform.athenahealth.com/fhir/r4").

## How sign-in works

- OAuth 2.0 **client credentials with the client ID and secret in a Basic header**, which the host supports (`grant: client_credentials, clientAuth: basic`, `tokenUrl: /oauth2/v1/token` relative to the base URL).
- Confirmed from athenahealth's own sample code: `samplecode/java/src/main/resources/application.yaml` sets `iam.host: https://api.preview.platform.athenahealth.com/oauth2/v1/token`, `grantType: client_credentials` and `scopes: athena/service/Athenanet.MDP.* system/Patient.read`; `IAMServiceImpl.java` sends `Authorization: Basic base64(clientId:clientSecret)`, `Content-Type: application/x-www-form-urlencoded`, and `grant_type` and `scope` in the form. https://github.com/athenahealth/aone-fhir-subscriptions/tree/main/samplecode/java
- The production smart-configuration (`GET https://api.platform.athenahealth.com/fhir/r4/.well-known/smart-configuration`, 2026-12-26) lists `token_endpoint: https://api.platform.athenahealth.com/oauth2/v1/token`, `grant_types_supported: authorization_code, client_credentials` and `token_endpoint_auth_methods_supported: client_secret_basic, client_secret_post, client_secret_jwt, private_key_jwt, none`.
- The prefilled scope is `system/<Resource>.read` for the twelve resources. Whether athenahealth refuses a token request naming a scope the app was not granted was not tested; the customer trims the scope to what the portal granted.

## Quirks

- **FHIR R4 only.** athenaOne's proprietary REST API (`/v1/{practiceid}/…`) is documented at docs.athenahealth.com, a JavaScript-rendered portal whose pages return an empty shell to a plain fetch (checked: `/api/`, `/api/guides/authorization-overview`). Only two proprietary paths appear in athenahealth's GitHub sample (`/v1/{practiceid}/appointments/{id}`, `/v1/{practiceid}/patients/{patientid}/documents/order/{id}`), too few to build on, so no proprietary endpoint is included.
- **`ah-practice` on searches.** athenahealth's CapabilityStatement lists `ah-practice` ("Search by Athena Practice…") on every resource used; for a 2-legged app that may span several practices it is the practice filter. Whether a search without it is refused was not tested.
- **No Appointment search.** athenahealth's Appointment search takes only `_id`, `_query`, `base-appointment-id`, `group-appointment-id`, `ah-practice` and `_security`; `_`-prefixed names are not allowed by the host, so only `get_appointment` (read by ID) is offered.
- **Paging by `cursor`.** athenahealth's searches take a `cursor` token ("An identifier for the first resource to return"); the tools expose it so an agent can pass the value from the previous Bundle's `next` link.
- **Search parameters are narrower than R4.** Patient search has no address or phone parameter; Observation `date` searches `Observation.issued` (per the CapabilityStatement).
- **How it relates to `fhir`:** same FHIR R4 paths under `/fhir/r4`, same client-credentials-with-Basic sign-in; this definition fixes athenahealth's host and token URL and uses only parameters athenahealth declares, plus its `ah-practice`, `ah-department` and `cursor`.
- **Unauthenticated answers.** FHIR paths answer 401 with an OperationOutcome (`"details":"Not Authorized","code":"login"`); proprietary `/v1/…` paths answer 401 `{"error":"Access Token Missing"}`.

## What was verified and how

- The definition sends `Accept: application/fhir+json` as a fixed header on every tool; athenahealth's answer to it with a token was not tested.

- Paths and query parameters: athenahealth's own CapabilityStatement, `GET https://api.platform.athenahealth.com/fhir/r4/metadata` (and the same on the Preview host), answered 200 without credentials: "athenahealth FHIR Server", instantiating US Core 3.1.1 and 6.1.0. Every query parameter of every tool was checked present in its resource's `searchParam` list (scripted comparison, no misses); each resource has `read` and `search-type`.
- Sign-in: athenahealth's GitHub sample (above) and the production smart-configuration.
- Without a token, `GET {prod or preview}/fhir/r4/Patient/123` answered **401** and `GET {prod or preview}/v1/195900/patients/1` answered **401**, confirming hosts and paths.
- `node scripts/library.mjs athenahealth --check` passes (16 endpoints).
- `get_capability_statement` is the only tool that returned data live. 1 of 16.

## Not verified

- No token was obtained and no clinical read was made: 15 of 16 tools are unverified live.
- docs.athenahealth.com could not be read (client-rendered); nothing here was taken from it. Rate limits, required parameter combinations, the scope names the portal grants, and the meaning of `ah-chart-sharing-group` were not confirmed.
- Whether `ah-practice` is required on each search, and the FHIR ID format of patients and other resources (only Organization/practice and department ID formats appear in athenahealth's README).
- Whether the token endpoint accepts the prefilled scope list unchanged.

## Free test access

athenahealth's README points to the Developer Portal onboarding guide (https://docs.athenahealth.com/api/guides/onboarding-overview) for registering an account and getting a client ID and secret, and names the Preview environment `https://api.preview.platform.athenahealth.com`. The guide itself is client-rendered and was not read; whether a Preview account is free was not confirmed. No account was created.

## Host support needed

1. **Query names starting with `_`**, for Appointment search (`_query`), `_id`, `_count` and `_lastUpdated`.
