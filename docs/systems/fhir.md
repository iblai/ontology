# How to connect ibl.ai to HL7 FHIR R4

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves HL7 FHIR R4 as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read HL7 FHIR R4 with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `get_capability_statement` | `GET /metadata` | Returns the server's CapabilityStatement: its FHIR version, the resources it serves, the search parameters each takes and its OAuth endpoints. |
| `search_patients` | `GET /Patient` | Searches patients by name, birth date, gender, identifier (e.g. MRN) or contact details; returns a Bundle of Patient resources. |
| `get_patient` | `GET /Patient/{id}` | Returns one patient: names, identifiers, birth date, gender, addresses, contacts and links. |
| `search_encounters` | `GET /Encounter` | Searches a patient's encounters (visits and admissions) by date, status, class or practitioner. |
| `get_encounter` | `GET /Encounter/{id}` | Returns one encounter: its class, type, status, period, participants, reasons, diagnoses and location. |
| `search_observations` | `GET /Observation` | Searches a patient's observations, such as vital signs, lab results and social history, by category, code and date. |
| `get_observation` | `GET /Observation/{id}` | Returns one observation: its code, value, units, reference range, interpretation and effective time. |
| `search_conditions` | `GET /Condition` | Searches a patient's conditions (problems and diagnoses) by clinical status, category, code or dates. |
| `get_condition` | `GET /Condition/{id}` | Returns one condition: its code, clinical and verification status, onset, abatement and severity. |
| `search_medication_requests` | `GET /MedicationRequest` | Searches a patient's medication orders and prescriptions by status, intent, medication or date written. |
| `get_medication_request` | `GET /MedicationRequest/{id}` | Returns one medication request: the medication, dosage instructions, status, intent, requester and dispense details. |
| `search_allergy_intolerances` | `GET /AllergyIntolerance` | Searches a patient's allergies and intolerances by clinical status, category, criticality or substance code. |
| `search_appointments` | `GET /Appointment` | Searches appointments by patient, practitioner, date, status or service type. |
| `search_practitioners` | `GET /Practitioner` | Searches practitioners by name or identifier, e.g. an NPI. |
| `get_practitioner` | `GET /Practitioner/{id}` | Returns one practitioner: names, identifiers such as the NPI, qualifications and contact details. |

In a deployment each tool's name starts with the system's, e.g. `fhir_get_capability_statement`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: The server's FHIR R4 base URL and a backend (system) client from the EHR's developer program, registered with read scopes for these resources; the host signs in with the client's ID and secret. Epic, Oracle Health (Cerner), athenahealth and MEDITECH each issue their own.

## What the customer provides

- **The FHIR base URL** of the server, the address that `/metadata` and `/Patient` hang off, e.g. `https://fhir.example-hospital.org/r4`. Each EHR publishes its own per-organization base; the customer's EHR team or the vendor's endpoint directory gives it.
- **A backend (system-level) client** registered in the EHR vendor's developer program and approved by the customer's organization, with read access to Patient, Encounter, Observation, Condition, MedicationRequest, AllergyIntolerance, Appointment and Practitioner. The client ID, the secret (or key, see below) and the token endpoint come from that registration; the token endpoint is also advertised in the server's CapabilityStatement (`get_capability_statement`) and at `{base}/.well-known/smart-configuration`.
- **The scope** prefilled is SMART v1 syntax, `system/Patient.read …`. A server on SMART v2 syntax wants `system/Patient.rs` and so on; the customer edits the scope to match what the server advertises in `scopes_supported` in its smart-configuration.
- This is how Epic, Oracle Health (Cerner), athenahealth and MEDITECH are reached: each serves FHIR R4 at a per-customer base URL. Each vendor's registration steps differ and were not read for this definition.

## How sign-in works

- The definition uses the host's OAuth `client_credentials` grant with the client ID and secret sent by HTTP Basic to the token URL the customer enters, and the bearer token on every call.
- **SMART Backend Services, the HL7 profile for system-to-system FHIR access, does not use a client secret.** The client signs a one-time JWT with its private key and sends it as `client_assertion` with `client_assertion_type=urn:ietf:params:oauth:client-assertion-type:jwt-bearer`, `grant_type=client_credentials` and `scope`. Source: https://hl7.org/fhir/smart-app-launch/backend-services.html . A server that implements only that profile (Epic's backend services are an example the coordinator named; not checked here) will refuse a client secret. See "Host support needed".
- Honest fallback where the host cannot sign: a bearer token obtained outside the host, sent as a fixed header (`{"header": "Authorization: Bearer "}`); it expires (commonly within an hour) and must be replaced by hand.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **HL7 FHIR R4** tile.
2. Enter the address, of the shape `https://fhir.example-hospital.org/r4` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "fhir",
    "baseUrl": "https://fhir.example-hospital.org/r4",
    "tokenUrl": "https://fhir.example-hospital.org/oauth2/token",
    "clientId": "…",
    "clientSecret": "${FHIR_SECRET}"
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

- **Searches return a Bundle.** Matches are in `entry[].resource`; `total` may be absent (HAPI omitted it on larger searches). The next page is a full URL in `link[relation=next]` (on HAPI, `…?_getpages=…`), which no tool here can follow; see "Host support needed".
- **No `_`-prefixed parameters.** FHIR's common parameters `_id`, `_count`, `_lastUpdated`, `_sort`, `_include`, `_revinclude`, `_elements` and `_format` start with an underscore, which the host's parameter-name rule (`^\$?[A-Za-z]…`) rejects, so no tool takes them. Without `_count` the server's default page size applies (HAPI: 20).
- **No `$everything`.** `Patient/{id}/$everything` would return a patient's whole record, but `$` is not allowed in a path segment by the host.
- **Reference parameters** (`patient`, `practitioner`, `encounter`) take an ID (`123`) or `Patient/123`; token parameters take `system|code`; date parameters take prefixes such as `ge`, `le`, `gt`, `lt`. Source: https://hl7.org/fhir/R4/search.html
- **Format.** HAPI answered `application/fhir+json` to a request with `Accept: */*`. Some servers default to XML when no FHIR JSON type is asked for; the host cannot add an Accept header or `_format`. Not checked against any EHR.
- **Server-specific support.** Not every server supports every standard search parameter; `get_capability_statement` lists which ones each resource takes on that server.

## What was verified and how

- **No vendor OpenAPI document.** HL7 publishes the R4 search parameters as a machine-readable bundle, https://hl7.org/fhir/R4/search-parameters.json . Every query parameter in the definition was checked present there for its resource. Value sets in the notes (statuses, intents, categories, criticality) are R4's.
- `node scripts/library.mjs fhir --check` passes.
- **Live reads, no credentials, against the public HAPI FHIR R4 test server https://hapi.fhir.org/baseR4, 2026-12-26 — 15 of 15 tools returned data:**
  - `get_capability_statement`: `GET /metadata` answered a CapabilityStatement.
  - `search_patients`: `GET /Patient?family=smith&gender=female&birthdate=ge1950` answered a Bundle of 20; `identifier=P10001` answered 2.
  - `get_patient`: `GET /Patient/38032` answered 200.
  - `search_encounters`: `GET /Encounter?patient=15045` answered 1.
  - `get_encounter`: `GET /Encounter/15049` answered 200.
  - `search_observations`: `GET /Observation?patient=nhanes-112200&category=vital-signs` answered 10; `code=http://loinc.org|8867-4&value-quantity=gt100` answered 20.
  - `get_observation`: `GET /Observation/nhanes-112200-8867-4` answered 200.
  - `search_conditions`: `GET /Condition?patient=14766&clinical-status=active` answered 2.
  - `get_condition`: `GET /Condition/14785` answered 200.
  - `search_medication_requests`: `GET /MedicationRequest?patient=15121` answered 15.
  - `get_medication_request`: `GET /MedicationRequest/15129` answered 200.
  - `search_allergy_intolerances`: `GET /AllergyIntolerance?patient=15948` answered 1; `criticality=high` answered 20.
  - `search_appointments`: `GET /Appointment?date=ge2020-01-01` answered 20.
  - `search_practitioners`: `GET /Practitioner?identifier=http://hl7.org/fhir/sid/us-npi|1234567893` answered 12.
  - `get_practitioner`: `GET /Practitioner/38079` answered 200.
  - Unknown IDs answer 404 with an OperationOutcome (`Patient/15945`).

## Not verified

- No call with a token, and no call to any EHR vendor's server (Epic, Oracle Health, athenahealth, MEDITECH). Which of them accept a client secret for backend access, and their registration steps, were not checked.
- Whether each EHR supports each search parameter in the definition.
- Parameters not exercised live: `name`, `given`, `address-postalcode`, `phone`, `email`, `active`, `general-practitioner`, Encounter `date`, `class`, `type`, `practitioner`, `location`, `service-provider`; Observation `date`, `status`, `encounter`, `performer`; Condition `verification-status`, `category`, `code`, `onset-date`, `recorded-date`, `encounter`; MedicationRequest `status`, `intent`, `code`, `authoredon`, `encounter`, `requester`; AllergyIntolerance `clinical-status`, `verification-status`, `type`, `category`, `code`, `date`; Appointment `patient`, `practitioner`, `actor`, `status`, `service-type`, `location`, `identifier`; Practitioner `name`, `given`, `active`.

## Free test access

- Public, no account: https://hapi.fhir.org/baseR4 (HAPI FHIR R4; test data only, anyone can write to it).
- Vendor sandboxes (Epic on FHIR, Oracle Health code console, athenahealth developer portal) need sign-up; their URLs and terms were not checked.

## Host support needed

1. **SMART Backend Services sign-in:** a `client_credentials` grant whose client authenticates with a private-key-signed JWT (`client_assertion`; the SMART asymmetric profile, https://hl7.org/fhir/smart-app-launch/client-confidential-asymmetric.html, requires clients to support both RS384 and ES384) instead of a secret, with the key held by the host. Without it, only servers that accept a client secret work, or a hand-pasted bearer token.
2. **Query names starting with `_`** (`_count`, `_id`, `_lastUpdated`, `_sort`, `_include`, `_revinclude`, `_elements`), in the parameter-name rule and in `fixed`.
3. **`$` in a path segment**, for operations such as `Patient/{id}/$everything` and `Observation/$lastn`.
4. **Following a Bundle's `next` link** (a full URL on the same host), or a tool that takes one.
5. Optionally, **a fixed `Accept: application/fhir+json` header** for servers that default to XML.
