# How to connect ibl.ai to Skyward SMS 2.0

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Skyward SMS 2.0 as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Skyward SMS 2.0 with the credentials you gave the server, which stay on it.

The pick file reads Skyward's **LMS API, version 1**, the REST API Skyward's API Server installs beside SMS 2.0 (Student Management or the combined School Management database). The same server also serves a OneRoster 1.1 API at `{API URL}/ims/oneroster/v1p1/`. This file does not cover that API, and it does not cover Skyward Qmlativ.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_schools` | `GET /v1/schools` | Lists the district's schools. |
| `list_students` | `GET /v1/students` | Lists students; username finds one by sign-in name. |
| `find_students_by_last_name` | `GET /v1/studentsByLastName` | Lists students whose last names fall between lastNameLow and lastNameHigh. |
| `get_student` | `GET /v1/students/{nameId}` | Returns one student by Name ID. |
| `list_school_students` | `GET /v1/schools/{schoolId}/students` | Lists a school's students. |
| `list_staff` | `GET /v1/staffmembers` | Lists staff members; username or employeeId finds one. |
| `get_staff_member` | `GET /v1/staffmembers/{nameId}` | Returns one staff member by Name ID. |
| `list_school_sections` | `GET /v1/schools/{schoolId}/sections` | Lists a school's class sections for a school year (the current one if left out). |
| `get_section` | `GET /v1/sections/{sectionId}` | Returns one class section. |
| `list_section_enrollments` | `GET /v1/sections/{sectionId}/enrollments` | Lists the enrollments in a section: who is in the class. |
| `list_student_enrollments` | `GET /v1/students/{nameId}/enrollments` | Lists a student's section enrollments, i.e. their schedule; the school's current year if schoolYear is left out. |
| `list_grading_periods` | `GET /v1/schools/{schoolId}/gradingperiods` | Lists a school's grading periods for a school year. |
| `list_guardians` | `GET /v1/guardians` | Lists guardians; studentNameId gives one student's guardians. |
| `list_section_assignments` | `GET /v1/sections/{sectionId}/assignments` | Lists the gradebook assignments of a section. |
| `get_assignment_score` | `GET /v1/assignments/{assignmentId}/assignmentscores` | Returns one student's score on a gradebook assignment; studentNameId is required. |

In a deployment each tool's name starts with the system's, e.g. `skyward_list_schools`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 password grant, the key and secret as username and password; token address `./token`, under the system's own address; username and password in the form body, no client header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: The LMS API URL, and a Key and Secret generated for a secured Organization user (Product Setup > Skyward Contact Access > Security > Secured User > API), entered as the username and password; the host trades them at {API URL}/token. The API Server must be installed.

## What the customer provides

1. **The API Server must be installed.** It is a separate IIS web application. Self-hosted districts install it themselves from the Launch Kit. For cloud-hosted and Managed Services districts, Skyward IT Services installs it after the district opens a service call. Minimum version for the LMS API: 05.16.06.00.10 (2016 June Release + Addendum 10). Source: Skyward, _API Server Launch Kit_ (12.21.2023), https://support.skyward.com/DeptDocs/Corporate/IT%20Services/Public%20Website/Technical%20Information/system/current_requirements/Api%20Server%20Launch%20kit.pdf
2. **Create a secured user for the vendor.** Go to Product Setup > Skyward Contact Access > Security > Users > Secured User, then click Add. Choose the Organization radio button and enter the vendor's name. Save the address and demographic screens (both optional), then save the Security Info. The user must stay an Active Secured User.
3. **Generate the key and secret.** Highlight the new Organization user, click the **API** button in the lower right corner, and click **Generate a New Secret**. The key and secret on that screen are what we use. The password on the Security Information page is not used by the API. Source: the Launch Kit, pages 14–16, and Skyward, _API Quick Start Guide_ (05/21/2020), https://support.skyward.com/DeptDocs/Corporate/Documentation/Public%20Website/Tutorials/Software/4402515_API_Quick_Start_Guide.pdf
4. **Give us the API URL.** It is listed at Product Setup > Skyward Contact Access > District Setup > Configuration > API Configuration. Use the **LMS API URL**, not the OneRoster API URL. The Launch Kit's examples are `https://school.k12.state.us/api` (on premises) and `https://skyward.iscorp.com/APIdistrictnameSTU` (ISCorp hosted).

## How sign-in works

Skyward's own Swagger page gets a token like this (its `SAPI-SwaggerExtensions-onComplete` script, served at `{API URL}/swagger/ui/ext/SAPI-SwaggerExtensions-onComplete-js`):

```
POST {API URL}/token
Content-Type: application/x-www-form-urlencoded

grant_type=password&username=<Key>&password=<Secret>
```

The answer is JSON carrying `access_token`. Every call then sends `Authorization: Bearer <access_token>`.

This is the OAuth 2.0 resource-owner **password** grant, with the key and secret sent as username and password. The pick file uses the host's `password` grant with the token address `./token`, a path under the API URL, so the server signs in itself and renews the token.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Skyward SMS 2.0** tile.
2. Enter the address, of the shape `https://school.k12.state.us/api` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "skyward",
    "baseUrl": "https://school.k12.state.us/api",
    "clientId": "…",
    "clientSecret": "${SKYWARD_SECRET}"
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

- **Paging is cursor-based.** The parameters are `paging.limit` (items per page) and `paging.cursor` (the cursor to the next page). Where the next cursor is returned (response header or body) is not stated in the Swagger document.
- **Read-only unless licensed.** The LMS API is read-only unless the district buys the LMS/OneRoster API license. The pick file uses only GETs.
- **IDs.** People are keyed by a Skyward `nameId`. Sections, schools and assignments have their own unique IDs.
- **School year.** Year-scoped endpoints use the school's current year when `schoolYear` is left out (stated on the enrollment endpoints).
- **Per-district path.** A server hosting several districts serves one IIS application per district, e.g. `https://{DNSNAME}/DistrictOneAPI` (Launch Kit, "Advanced Configuration Options"). The API URL therefore differs per district, and the base URL is left blank.
- **State builds.** The demo document includes Florida-only endpoints (`/v1/students/florida`, …). A district's own build may differ. The district's own Swagger page at `{API URL}/swagger/ui/index` is authoritative.
- **Gradebook data.** `get_assignment_score` requires `studentNameId`. There is no attendance-record endpoint in the document; there are only absence reasons and absence types, which are not picked.

## What was verified and how

- **Endpoints, paths and query parameters:** read from Skyward's own Swagger 2.0 document, "Skyward API Version 1", served unauthenticated by Skyward's demo server at https://esdemo1.skyward.com/api/swagger/docs/1 (basePath `/API`). The builder checks every pick against this document. Fetched 2026-12-26.
- **The OneRoster 1.1 operation list** (not used here): https://esdemo1.skyward.com/api/swagger/docs/OneRoster. The demo URL `https://esdemo1.skyward.com/api/ims/oneroster/v1p1/` also appears in Google's Classroom SIS guide.
- **The token request:** Skyward's Swagger UI script at https://esdemo1.skyward.com/api/swagger/ui/ext/SAPI-SwaggerExtensions-onComplete-js.
- **Credential steps, API URL format, licensing and versions:** the Launch Kit and Quick Start Guide PDFs linked above.
- **What was fetched:** documentation only. No token was requested and no data endpoint was called. **No live read was made.** The host's password-grant request (form fields, no client header, `./token` resolved under the API URL) is checked by unit tests against a stub, not against Skyward.

## Not verified

- The token's lifetime, and whether `/token` also accepts `grant_type=client_credentials`.
- Rate limits: none are documented.
- How the next `paging.cursor` is handed back.
- Whether the OneRoster 1.1 endpoint signs in through the same `/token`.
- That a given district's build exposes every picked endpoint.
- Skyward Qmlativ, a separate product with its own API (Google's guide says Qmlativ offers OAuth 2.0 integration access).

## Free test access

There is no self-serve sandbox. Skyward's demo server publishes the Swagger documentation at https://esdemo1.skyward.com/api/swagger/ui/index, but a key and secret come only from a district (or from Skyward through its Partner Portal, per the Quick Start Guide).

## Host support needed

Uses the host's OAuth `password` grant (key and secret as username and password, form-encoded, no client header) with a token address under the API URL (`tokenUrl: "./token"`).

## Vendor documents the tools were cut from

- https://esdemo1.skyward.com/api/swagger/docs/1 (version 1)
