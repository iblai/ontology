# Oracle Health Millennium

Verified: live-all

## What the customer provides

- **The organization's Millennium FHIR R4 base URL**, ending `/r4/<tenant ID>`. Oracle's documented examples use the tenant `ec2458f2-1e24-41c8-b71b-0e701af7583d` on `https://fhir-open.cerner.com` (open, no auth) and `https://fhir-ehr-code.cerner.com` (secured sandbox). The production host for an organization comes from the organization; it was not taken from an Oracle page.
- **The token URL**, the `token` entry of the `oauth-uris` extension in `{base}/metadata`. Oracle's example is `https://authorization.cerner.com/tenants/<tenant ID>/protocols/oauth2/profiles/smart-v1/token`; the secured sandbox's metadata advertises `https://authorization.cerner.com/tenants/ec2458f2-…/hosts/fhir-ehr-code.cerner.com/protocols/oauth2/profiles/smart-v1/token`.
- **A system account's client ID and secret.** Oracle: "Confidential client applications are issued customer secrets, which are managed through Cerner Central system accounts. This system account is automatically generated and available in Cerner Central after you register your application in code Console." The organization must grant the app's system scopes.
- Source: Oracle Health Millennium Platform Authorization Framework, https://docs.oracle.com/en/industries/health/millennium-platform-apis/millennium-authorization-framework/ (redirects to https://wiki.cerner.com/display/APIDoc/Oracle+Health+Millennium+Platform+Authorization+Framework ), sections "Registering a System Account" and "Requesting Authorization on Behalf of a System".

## How sign-in works

- OAuth 2.0 client credentials with the system account's ID and secret in a **Basic** header, which the host supports (`grant: client_credentials, clientAuth: basic`). Oracle's example: `POST /tenants/<tenant>/protocols/oauth2/profiles/smart-v1/token` on `authorization.cerner.com`, `Authorization: Basic base64(id:secret)`, body `grant_type=client_credentials&scope=system%2FObservation.read%20system%2FPatient.read`.
- The prefilled scope is SMART v1 `system/<Resource>.read` for the twelve resources the tools read. Oracle's R4 overview says both SMART v1 and v2 scopes are supported; a customer on v2 edits the scope to `system/Patient.rs` and so on.
- Oracle also offers JWT client authentication ("the appropriate mode of authentication for Bulk Data Access"), which the host does not need here.
- System access "is only supported on resources where explicitly indicated". Each operation used here says "This operation supports the following authorization types: Provider Patient System" (or "Patient Provider System") on its page, checked for Patient search and read, Encounter, Observation, Condition, Procedure, Appointment (HTML pages) and for MedicationRequest, AllergyIntolerance, Immunization, DiagnosticReport, DocumentReference and Practitioner (in the swagger descriptions).

## Quirks

- **An Accept header is required.** The open sandbox answered **406** to `GET /Patient/12724067` with no Accept header and with `Accept: */*`; it answered 200 to `application/fhir+json`, `application/json` and `application/json, */*`, and to `?_format=json`. Oracle's R4 overview says a media type other than JSON returns 406. Every live call below sent `Accept: application/fhir+json`. The definition therefore sends `Accept: application/fhir+json` itself, as a fixed header on every tool.
- **Oracle's own document has a typo**: get-patient is written `GET /Patient{ID}` (no slash) in the swagger. `get_patient` is hand-written as `/Patient/{id}`, which answered 200.
- **Required combinations.** Most searches need `patient` (or `_id`, which the host cannot pass). Appointment needs `patient`, `practitioner` or `location`, and with them a `date` **with a time**: `date=ge2020-01-01` answered 400 "date: must have a time"; `date=ge2020-01-01T00:00:00Z&date=lt2021-01-01T00:00:00Z` answered 200. Patient search returns 422 when more than 1000 patients match; `given` requires `family`.
- **Slow, unpaged searches.** `Condition?patient=12724067` timed out with 504 twice; adding `clinical-status=active` answered 200 (389 entries). `Immunization?patient=12724067` took 45 s and returned 2,057 entries in one Bundle; one earlier attempt returned 504. Narrow searches by status, category or date.
- **No `_`-prefixed parameters** (`_id`, `_count`, `_lastUpdated`, `_revinclude`) and no following `next` links (Oracle's links carry `pageContext=…&direction=NEXT`), as for `fhir`.
- **IDs** are numeric strings (`12724067`), some prefixed (`VS-209160486`, `M206099108`, Condition `d…`/`p…`).
- **How it relates to `fhir`:** same FHIR R4 paths and the same client-credentials-with-Basic sign-in; this definition restricts parameters to those Oracle documents per operation (Oracle supports far fewer than the full R4 set) and carries Oracle's own parameter notes.

## Example call

- Tool: `search_observations`
- Arguments: `{"patient": "12724067", "category": "vital-signs"}`
- Answered: a FHIR Bundle of Observation entries from Oracle's open sandbox, called through the console's gateway (`tools/call`) on 2026-12-26.

## What was verified and how

- **Through the console's own path, 2026-12-26:** `lib/library/live.e2e.test.ts` with `LIVE_SYSTEM=oracle-health LIVE_OPEN=1` saved the definition against the open sandbox with no sign-in, deployed a server and called 13 of the 16 tools through the gateway (`get_capability_statement`, `search_patients`, `get_patient`, and the searches for encounters, observations, conditions, medication requests, allergies, immunizations, procedures, diagnostic reports and document references). Each answered 2xx with JSON, with the fixed `Accept` header the definition sends. `search_procedures` without a date timed out at the runtime's limit and answered once `date=ge2024-01-01` was added. Not called through the gateway: `get_encounter`, `get_observation`, `get_practitioner`, `search_appointments` (curl only, below).

- **Source document:** Oracle's own Swagger 2 document, https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/swagger.json (info.version 2026.04.23, 89 paths), linked from the reference pages at https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/ . Fifteen tools are picked from it; `get_patient` is hand-written because of the typo above and checked against https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/op-patientid-get.html .
- The open sandbox address is confirmed by Oracle's R4 overview, https://docs.oracle.com/en/industries/health/millennium-platform-apis/mfrap/r4_overview.html (`curl -i -H "Accept: application/fhir+json" https://fhir-open.cerner.com/r4/ec2458f2-1e24-41c8-b71b-0e701af7583d/metadata`).
- `node scripts/library.mjs oracle-health --check` passes (16 endpoints).
- **Live reads against the open sandbox, no credentials, `Accept: application/fhir+json`, 2026-12-26 — 16 of 16 tools returned data:**
  - `get_capability_statement`: `GET /metadata` answered a CapabilityStatement (FHIR 4.0.1).
  - `search_patients`: `family=smart&given=joe` answered 10 Patients.
  - `get_patient`: `Patient/12724067` answered 200.
  - `search_encounters`: `patient=12724067` answered 10.
  - `get_encounter`: `Encounter/97959225` answered 200 (participants include `Practitioner/12732062`).
  - `search_observations`: `patient=12724067&category=vital-signs` answered 50.
  - `get_observation`: `Observation/VS-209160486` answered 200.
  - `search_conditions`: `patient=12724067&clinical-status=active` answered 389 (without the status: 504).
  - `search_medication_requests`: `patient=12724067` answered 25; with `status=active`, 25.
  - `search_allergy_intolerances`: `patient=12724067` answered 84.
  - `search_appointments`: see "Example call".
  - `search_immunizations`: `patient=12724067` answered 2,057 (45 s; one attempt 504).
  - `search_procedures`: `patient=12724067` answered 1,020.
  - `search_diagnostic_reports`: `patient=12724067` answered 10.
  - `search_document_references`: `patient=12724067` answered 10.
  - `get_practitioner`: `Practitioner/12732062` answered 200 (`PWCrisp, PCP`).
- The secured sandbox answered **401** to `GET https://fhir-ehr-code.cerner.com/r4/ec2458f2-…/Patient/12724067` without a token, and its `/metadata` advertised the token URL above.

## Not verified

- No system-account token was obtained; the secured endpoint and the client-credentials request were not exercised. Only the open (read-only, no-auth) sandbox returned data.
- The tools through the console's gateway against the secured sandbox (the live reads above were made with curl, sending the same Accept header the definition sends).
- Parameters not exercised live: Patient `identifier`, `name`, `birthdate`, `gender`, `address-postalcode`, `phone`, `email`; Encounter `date`, `status`, `identifier`, `account`; Observation `code`, `date`; Condition `category`, `encounter`; MedicationRequest `intent`; Appointment `practitioner`, `location`, `status`; Immunization `date`, `target-disease`; Procedure `date`; DiagnosticReport `category`, `code`, `date`, `encounter`; DocumentReference `category`, `type`, `date`, `period`, `encounter`.
- The production FHIR host name for an organization.
- Whether the host can send one query parameter twice (a `ge`/`lt` date range); the gateway run sent single values only. An open-ended `Appointment?patient=12724067&date=ge2020-01-01T00:00:00Z` answered 504 (timed out) in the sandbox, so a closed range may be needed in practice.

## Free test access

- No account needed for reads: `https://fhir-open.cerner.com/r4/ec2458f2-1e24-41c8-b71b-0e701af7583d` (Oracle's open sandbox, test data).
- Oracle's authorization page says a system account is generated in Cerner Central after registering an application in code Console; the secured sandbox is `https://fhir-ehr-code.cerner.com/r4/ec2458f2-1e24-41c8-b71b-0e701af7583d`. Registration terms were not read and no account was created.

## Host support needed

1. **Query names starting with `_`** (`_id`, `_count`, `_lastUpdated`) and **following a Bundle's `next` link**, as for `fhir`.
