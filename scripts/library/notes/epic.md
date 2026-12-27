# Epic

Verified: sources

## What the customer provides

- **The organization's Epic FHIR R4 base URL**, e.g. `https://<host>/<instance>/api/FHIR/R4` (Epic's own sandbox is `https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4`). The organization's Epic team gives it; its token URL is in `{base}/.well-known/smart-configuration` (`token_endpoint`) and in the CapabilityStatement's `oauth-uris` extension.
- **A clinician-facing ("frontend") confidential client** built on fhir.epic.com (Build Apps), downloaded and activated by the organization, with a **client secret** provisioned for that organization ("Review & Manage Downloads" on the Build Apps tab), "Require Refresh Tokens" set, and the read APIs for Patient, Encounter, Observation, Condition, MedicationRequest, AllergyIntolerance, Appointment, Immunization, Procedure, DiagnosticReport, DocumentReference and Practitioner selected.
- **A refresh token**, obtained once outside the host by a standalone launch (authorization code grant) signed in as the Epic user the agent will act as. Every call then runs with that user's access.
- Source for all of the above: Epic's OAuth 2.0 specification page, https://fhir.epic.com/Documentation?docId=oauth2 (sections "Provisioning Client Credentials", "Standalone Launch", "Step 5: Use a Refresh Token to Obtain a New Access Token").

## How sign-in works

- **Epic backend (system) apps cannot use this host.** Epic's page says of client credentials: "For backend apps or frontend confidential client apps, Epic recommends using a JWK Set URL (JKU) but you may upload a public key or client secret (frontend confidential client apps only)." A Backend Systems app therefore authenticates with a signed JWT assertion (`client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer`, RS384 preferred), which the host does not support. See "Host support needed".
- **What the definition uses instead:** the host's `refresh_token` grant with `clientAuth: basic`. Epic documents exactly this request for a confidential client using a client secret: `POST {token URL}` with `Authorization: Basic base64(client_id:client_secret)` and body `grant_type=refresh_token&refresh_token=…`, with no `client_id` in the body (same page, "Use a Refresh Token to Obtain a New Access Token"). The host sends that form and no `scope` (the scope field is left empty).
- **This is user-context access, not system access.** The token carries the signed-in user's rights and the `user/…` or `patient/…` scopes granted at launch. It is the honest fit the host has for Epic; it is not Epic's backend services profile.
- The sandbox's smart-configuration (fetched 2026-12-26) lists `token_endpoint_auth_methods_supported: client_secret_post, client_secret_basic, private_key_jwt` and `grant_types_supported: authorization_code, refresh_token, client_credentials, urn:ietf:params:oauth:grant-type:jwt-bearer, urn:ietf:params:oauth:grant-type:token-exchange`.
- **The refresh token expires.** Its lifetime is set per app and by the user's choice of access duration at sign-in (Epic's page mentions "your app's refresh-token lifetime and the persistent access duration selected by a user during authorization"); when it lapses the customer repeats the standalone launch.

## Quirks

- **How Epic relates to the generic `fhir` system.** `scripts/library/fhir.json` is plain HL7 FHIR R4 with a client-credentials secret, and its notes already flag that SMART Backend Services servers refuse a secret. Epic is that case: its backend apps use JWT assertions only, so the `fhir` tile cannot reach an Epic backend app. This `epic` system differs from `fhir` in three ways: it signs in with a refresh token from a clinician-facing client, its search parameters are restricted to those Epic's own CapabilityStatement declares (e.g. `telecom`, `issued`, `vaccine-code`, Condition `health-concern` category), and it adds Immunization, Procedure, DiagnosticReport and DocumentReference searches. Paths are the same FHIR R4 paths.
- **XML by default.** `GET /metadata` with no Accept header answered XML (`<CapabilityStatement xmlns="http://hl7.org/fhir">`); with `Accept: application/fhir+json` it answered JSON. The definition therefore sends `Accept: application/fhir+json` itself, as a fixed header on every tool. Whether resource reads also default to XML was not tested (they need a token).
- **IDs are Epic FHIR IDs**, long opaque strings (e.g. the sandbox's `erXuFYUfucBZaryVksYEcMg3`), not MRNs. An MRN is searched with `identifier=<organization's MRN OID>|<MRN>`; the OID differs per organization (Epic's RPM section on the OAuth page gives the sandbox's as `urn:oid:1.2.840.114350.1.13.0.1.7.5.737384.14`).
- **No `_`-prefixed parameters** (`_count`, `_id`, `_lastUpdated`), as for `fhir`: the host's parameter rule rejects them. Paging links (`link[relation=next]`) cannot be followed.
- **Epic splits some resources into separate APIs by category** on its specifications site (e.g. Observation for labs, vital signs, social history), each selected on the app. A search for a category the app was not given answers with an authorization error or an OperationOutcome warning. The specifications site is rendered by JavaScript and was not read; this is from the OAuth page's troubleshooting notes on sub-resources.
- **Rights follow the user.** A search returns only what the signed-in Epic user may see.

## What was verified and how

- Sign-in facts: Epic's OAuth 2.0 specification page, https://fhir.epic.com/Documentation?docId=oauth2 , fetched 2026-12-26 (the quotes above).
- Paths and query parameters: Epic's own CapabilityStatement from its public sandbox, `GET https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4/metadata` with `Accept: application/fhir+json`, answered 200, software "Epic", version "November 2026", FHIR 4.0.1. Every query parameter of every tool was checked present in that statement's `searchParam` list for its resource (scripted comparison, no misses), and every resource has `read` and `search-type` interactions there.
- `GET {sandbox}/.well-known/smart-configuration` answered 200 with the token endpoint `https://fhir.epic.com/interconnect-fhir-oauth/oauth2/token` and the auth methods quoted above.
- Without a token, `GET {sandbox}/Patient?family=Lin` and `GET {sandbox}/Patient/erXuFYUfucBZaryVksYEcMg3` answered **401** with `WWW-Authenticate: Bearer`, confirming host and path.
- `node scripts/library.mjs epic --check` passes (16 endpoints).
- `get_capability_statement` is the only tool that returned data live (the `/metadata` call above). 1 of 16.

## Not verified

- No token was obtained and no clinical read was made: 15 of 16 tools are unverified live.
- That a refresh token issued to a clinician-facing confidential client is accepted with Basic auth in the sandbox or at a customer (documented, not exercised).
- Whether each organization enables every search parameter, Epic's per-category API split for each resource, and required parameter combinations (e.g. whether Observation search requires `category`).
- Value lists in the notes (statuses, classes) are FHIR R4's, not read from Epic per resource.

## Free test access

Epic's pages say developers can register on fhir.epic.com (Epic on FHIR) and build apps against the sandbox, with "Sandbox" (non-production) client IDs; the sandbox base is `https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4`. No account was created. The sandbox's `/metadata` and `/.well-known/smart-configuration` answer without credentials; every resource read needs a token.

## Host support needed

1. **SMART Backend Services sign-in** (private-key-signed JWT client assertion, RS384/ES384, key held by the host). This is what Epic Backend Systems apps require and what would give true system access instead of a user's refresh token. Same item as `fhir` #1.
2. **Query names starting with `_`** and **following a Bundle's `next` link**, as for `fhir`.
