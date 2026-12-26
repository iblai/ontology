# How to connect ibl.ai to HL7 FHIR R4

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves HL7 FHIR R4 as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read HL7 FHIR R4 with the credentials you gave the server, which stay on it.

**How it was checked:** Live, every tool: every tool was called against a live system and answered. Details under [What was verified and how](#what-was-verified-and-how).

![The HL7 FHIR R4 tile picked under Systems, beside the HTTP API form it fills: name `fhir`, a base URL of the shape `https://fhir.example-hospital.org/r4`, the sign-in fields, the hint and the first endpoints](screenshots/fhir.png)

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

## Tools in detail

### `fhir_get_capability_statement`

`GET /metadata` · reads

Returns the server's CapabilityStatement: its FHIR version, the resources it serves, the search parameters each takes and its OAuth endpoints.

It takes no parameters.

### `fhir_search_patients`

`GET /Patient` · reads

Searches patients by name, birth date, gender, identifier (e.g. MRN) or contact details; returns a Bundle of Patient resources.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `identifier` | query | no | An identifier, as system\|value or value, e.g. an MRN. |
| `name` | query | no | Text matched against any part of the name. |
| `family` | query | no | The family name, matched from its start. |
| `given` | query | no | A given name, matched from its start. |
| `birthdate` | query | no | A date, e.g. 1970-01-01, or with a prefix such as ge1970. |
| `gender` | query | no | male, female, other or unknown. |
| `address-postalcode` | query | no | — |
| `phone` | query | no | — |
| `email` | query | no | — |
| `active` | query | no | true or false. |
| `general-practitioner` | query | no | The patient's primary care practitioner, e.g. Practitioner/123. |

### `fhir_get_patient`

`GET /Patient/{id}` · reads

Returns one patient: names, identifiers, birth date, gender, addresses, contacts and links.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The Patient's logical ID, as a search returns it in entry[].resource.id. |

### `fhir_search_encounters`

`GET /Encounter` · reads

Searches a patient's encounters (visits and admissions) by date, status, class or practitioner.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `patient` | query | no | The patient's logical ID, e.g. 123 or Patient/123. |
| `date` | query | no | A date with an optional prefix, e.g. ge2024-01-01 or 2024-03; repeat for a range. |
| `status` | query | no | planned, arrived, triaged, in-progress, onleave, finished or cancelled, among others. |
| `class` | query | no | The class's code, e.g. AMB (ambulatory), IMP (inpatient) or EMER. |
| `type` | query | no | A token: code, or system\|code, e.g. http://loinc.org\|8867-4. |
| `practitioner` | query | no | A participating practitioner, e.g. Practitioner/123. |
| `location` | query | no | A location, e.g. Location/45. |
| `service-provider` | query | no | The organization responsible, e.g. Organization/7. |
| `identifier` | query | no | — |

### `fhir_get_encounter`

`GET /Encounter/{id}` · reads

Returns one encounter: its class, type, status, period, participants, reasons, diagnoses and location.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The Encounter's logical ID, as a search returns it in entry[].resource.id. |

### `fhir_search_observations`

`GET /Observation` · reads

Searches a patient's observations, such as vital signs, lab results and social history, by category, code and date.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `patient` | query | no | The patient's logical ID, e.g. 123 or Patient/123. |
| `category` | query | no | vital-signs, laboratory, social-history, imaging, survey, exam or another category code. |
| `code` | query | no | A token: code, or system\|code, e.g. http://loinc.org\|8867-4. |
| `date` | query | no | A date with an optional prefix, e.g. ge2024-01-01 or 2024-03; repeat for a range. |
| `status` | query | no | registered, preliminary, final, amended, corrected, cancelled or entered-in-error. |
| `encounter` | query | no | An encounter, e.g. Encounter/789. |
| `performer` | query | no | Who made the observation, e.g. Practitioner/123. |
| `value-quantity` | query | no | A value with an optional prefix and unit, e.g. gt100 or 5.4\|http://unitsofmeasure.org\|mg. |

### `fhir_get_observation`

`GET /Observation/{id}` · reads

Returns one observation: its code, value, units, reference range, interpretation and effective time.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The Observation's logical ID, as a search returns it in entry[].resource.id. |

### `fhir_search_conditions`

`GET /Condition` · reads

Searches a patient's conditions (problems and diagnoses) by clinical status, category, code or dates.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `patient` | query | no | The patient's logical ID, e.g. 123 or Patient/123. |
| `clinical-status` | query | no | active, recurrence, relapse, inactive, remission or resolved. |
| `verification-status` | query | no | unconfirmed, provisional, differential, confirmed, refuted or entered-in-error. |
| `category` | query | no | problem-list-item or encounter-diagnosis. |
| `code` | query | no | A token, e.g. http://snomed.info/sct\|44054006 or an ICD-10-CM code. |
| `onset-date` | query | no | A date with an optional prefix, e.g. ge2024-01-01 or 2024-03; repeat for a range. |
| `recorded-date` | query | no | A date with an optional prefix, e.g. ge2024-01-01 or 2024-03; repeat for a range. |
| `encounter` | query | no | An encounter, e.g. Encounter/789. |

### `fhir_get_condition`

`GET /Condition/{id}` · reads

Returns one condition: its code, clinical and verification status, onset, abatement and severity.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The Condition's logical ID, as a search returns it in entry[].resource.id. |

### `fhir_search_medication_requests`

`GET /MedicationRequest` · reads

Searches a patient's medication orders and prescriptions by status, intent, medication or date written.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `patient` | query | no | The patient's logical ID, e.g. 123 or Patient/123. |
| `status` | query | no | active, on-hold, cancelled, completed, entered-in-error, stopped, draft or unknown. |
| `intent` | query | no | proposal, plan, order, original-order, reflex-order, filler-order, instance-order or option. |
| `code` | query | no | The medication's code, e.g. http://www.nlm.nih.gov/research/umls/rxnorm\|197361. |
| `authoredon` | query | no | A date with an optional prefix, e.g. ge2024-01-01 or 2024-03; repeat for a range. |
| `encounter` | query | no | An encounter, e.g. Encounter/789. |
| `requester` | query | no | Who ordered it, e.g. Practitioner/123. |

### `fhir_get_medication_request`

`GET /MedicationRequest/{id}` · reads

Returns one medication request: the medication, dosage instructions, status, intent, requester and dispense details.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The MedicationRequest's logical ID, as a search returns it in entry[].resource.id. |

### `fhir_search_allergy_intolerances`

`GET /AllergyIntolerance` · reads

Searches a patient's allergies and intolerances by clinical status, category, criticality or substance code.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `patient` | query | no | The patient's logical ID, e.g. 123 or Patient/123. |
| `clinical-status` | query | no | active, inactive or resolved. |
| `verification-status` | query | no | unconfirmed, confirmed, refuted or entered-in-error. |
| `type` | query | no | allergy or intolerance. |
| `category` | query | no | food, medication, environment or biologic. |
| `criticality` | query | no | low, high or unable-to-assess. |
| `code` | query | no | The substance's code, e.g. an RxNorm or SNOMED CT code. |
| `date` | query | no | When the record was made, e.g. ge2024-01-01. |

### `fhir_search_appointments`

`GET /Appointment` · reads

Searches appointments by patient, practitioner, date, status or service type.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `patient` | query | no | The patient's logical ID, e.g. 123 or Patient/123. |
| `practitioner` | query | no | A practitioner taking part, e.g. Practitioner/123. |
| `actor` | query | no | Any participant: patient, practitioner, location or device, e.g. Location/45. |
| `date` | query | no | A date with an optional prefix, e.g. ge2024-01-01 or 2024-03; repeat for a range. |
| `status` | query | no | proposed, pending, booked, arrived, fulfilled, cancelled, noshow, entered-in-error, checked-in or waitlist. |
| `service-type` | query | no | A token: code, or system\|code, e.g. http://loinc.org\|8867-4. |
| `location` | query | no | A location, e.g. Location/45. |
| `identifier` | query | no | An identifier, as system\|value or value. |

### `fhir_search_practitioners`

`GET /Practitioner` · reads

Searches practitioners by name or identifier, e.g. an NPI.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `identifier` | query | no | An identifier, e.g. http://hl7.org/fhir/sid/us-npi\|1234567893. |
| `name` | query | no | Text matched against any part of the name. |
| `family` | query | no | The family name, matched from its start. |
| `given` | query | no | A given name, matched from its start. |
| `active` | query | no | true or false. |

### `fhir_get_practitioner`

`GET /Practitioner/{id}` · reads

Returns one practitioner: names, identifiers such as the NPI, qualifications and contact details.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `id` | path | yes | The Practitioner's logical ID, as a search returns it in entry[].resource.id. |

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: The server's FHIR R4 base URL and a backend (system) client from the EHR's developer program, registered with read scopes for these resources; the host signs in with the client's ID and secret. Epic, Oracle Health (Cerner), athenahealth and MEDITECH each issue their own.

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Client credentials**.
- **Token URL**: the customer's own, of the shape `https://fhir.example-hospital.org/oauth2/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `FHIR_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**, filled with `system/Patient.read system/Encounter.read system/Observation.read system/Condition.read system/MedicationRequest.read system/AllergyIntolerance.read system/Appointment.read system/Practitioner.read`.
- **Refresh Token (optional)**: left empty for this sign-in.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `fhir_search_patients` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/fhir/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"fhir_search_patients","arguments":{"family":"smith","gender":"female","birthdate":"ge1950"}}}'
```

The server makes `GET /Patient` on HL7 FHIR R4 with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<HL7 FHIR R4's JSON answer, as text>"
      }
    ]
  }
}
```

Recorded answer: a FHIR Bundle of 20 Patient entries from the public HAPI FHIR R4 test server, in the live read of 2026-12-26 recorded below.

An answer other than 2xx from the vendor comes back as an error in place of the result.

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

![A deployed server's page, the demo's `institution` server: its endpoint, its tool count and the Connect tab's snippets](screenshots/_deployed-server.png)

![A tool run in the demo server's Playground, with the same sign-in a client would use](screenshots/_playground.png)

## Connect it to Claude, ChatGPT, Gemini and other clients

Once HL7 FHIR R4's tools are in a deployed server (here named `fhir`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/fhir/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `fhir_get_capability_statement` and so on, only those in the toolsets the key reaches.

The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Keep the key in an environment variable where the client allows it.

| Client | Sends the header | Reaches a localhost server | Fits |
| --- | --- | --- | --- |
| Claude Code | yes | yes | yes |
| Claude Desktop, claude.ai (custom connector) | yes, as an API key | no: it connects from Anthropic's cloud | yes, on a public HTTPS address on port 443 |
| Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |
| ChatGPT (developer mode app) | no: OAuth or no sign-in only | no | no |
| OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: it connects from OpenAI | yes, on a public HTTPS address |
| Gemini CLI | yes | yes | yes |
| opencode | yes | yes | yes |
| Cursor | yes | yes | yes |
| VS Code (Copilot agent mode) | yes | yes | yes |

### Claude Code

```bash
claude mcp add --transport http fhir https://ontology.school.edu/<platform>/fhir/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"fhir": {"type": "http", "url": "https://ontology.school.edu/<platform>/fhir/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `HL7 FHIR R4` and the URL `https://ontology.school.edu/<platform>/fhir/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "fhir": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/fhir/mcp",
        "--header",
        "Authorization:${AUTH_HEADER}"
      ],
      "env": {
        "AUTH_HEADER": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://github.com/geelen/mcp-remote

### ChatGPT

ChatGPT's developer-mode apps (custom MCP servers) offer OAuth, no authentication, or either; they cannot send this server's `Api-Token` header, so ChatGPT itself cannot connect to it today. Source: https://developers.openai.com/api/docs/guides/developer-mode

With the OpenAI API, the Responses API's `mcp` tool does send a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:

```json
{
  "model": "<model>",
  "input": "Which tools do you have from HL7 FHIR R4?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "fhir",
      "server_url": "https://ontology.school.edu/<platform>/fhir/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      },
      "require_approval": "always"
    }
  ]
}
```

`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create

### Gemini CLI

`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP:

```json
{
  "mcpServers": {
    "fhir": {
      "httpUrl": "https://ontology.school.edu/<platform>/fhir/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://geminicli.com/docs/tools/mcp-server/

### opencode

`opencode.json` in the project, or the global config; current opencode puts servers under `mcp.servers` and needs `oauth: false` for a server signed in by a header, since it tries OAuth on remote servers otherwise:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "fhir": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/fhir/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Api-Token {env:ONTOLOGY_TOKEN}"
        }
      }
    }
  }
}
```

Source: https://opencode.ai/docs/mcp-servers/

### Cursor

`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (this project):

```json
{
  "mcpServers": {
    "fhir": {
      "url": "https://ontology.school.edu/<platform>/fhir/mcp",
      "headers": {
        "Authorization": "Api-Token ${env:ONTOLOGY_TOKEN}"
      }
    }
  }
}
```

Source: https://cursor.com/docs/mcp

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json` in the workspace, or the `mcp.json` of your user profile; VS Code asks for the key once and keeps it:

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "ontology-token",
      "description": "ibl.ai platform token",
      "password": true
    }
  ],
  "servers": {
    "fhir": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/fhir/mcp",
      "headers": {
        "Authorization": "Api-Token ${input:ontology-token}"
      }
    }
  }
}
```

Source: https://code.visualstudio.com/docs/agents/reference/mcp-configuration

More, with Codex CLI and your own code: [connecting agents and clients](../guides/connect-agents.md).
A worked run with a real client, with screenshots: [connecting opencode](../guides/connect-opencode.md).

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
