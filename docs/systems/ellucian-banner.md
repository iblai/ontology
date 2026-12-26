# How to connect ibl.ai to Ellucian Banner

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Ellucian Banner as 18 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Ellucian Banner with the credentials you gave the server, which stay on it.

Banner reaches these tools through the same Ethos Integration gateway as Colleague, with the same sign-in and the same resource names. Only the system of record behind Ethos differs.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_persons` | `GET /api/persons` | Lists people; criteria finds one by a credential or a name. |
| `get_person` | `GET /api/persons/{id}` | Returns one person: names, credentials, emails, phones and addresses. |
| `list_students` | `GET /api/students` | Lists students with their type, residency and level. |
| `get_student` | `GET /api/students/{id}` | Returns one student record. |
| `list_academic_periods` | `GET /api/academic-periods` | Lists terms and other academic periods with their dates. |
| `list_subjects` | `GET /api/subjects` | Lists subjects, such as MATH or ENGL. |
| `list_courses` | `GET /api/courses` | Lists catalog courses; criteria narrows by subject or number. |
| `get_course` | `GET /api/courses/{id}` | Returns one catalog course. |
| `list_sections` | `GET /api/sections` | Lists course sections; criteria narrows by academic period or course. |
| `get_section` | `GET /api/sections/{id}` | Returns one section: its course, period, dates, credits and status. |
| `list_section_registrations` | `GET /api/section-registrations` | Lists registrations; criteria narrows to one student or one section. |
| `list_academic_programs` | `GET /api/academic-programs` | Lists the programs of study the institution offers. |
| `list_student_programs` | `GET /api/student-academic-programs` | Lists students' programs of study; criteria narrows to one student. |
| `list_student_gpas` | `GET /api/student-grade-point-averages` | Lists grade point averages; criteria narrows to one student. |
| `list_transcript_grades` | `GET /api/student-transcript-grades` | Lists final grades on transcripts; criteria narrows to one student. |
| `list_instructors` | `GET /api/instructors` | Lists instructors; criteria narrows to one person. |
| `list_admission_applications` | `GET /api/admission-applications` | Lists admission applications; criteria narrows to one applicant. |
| `list_sites` | `GET /api/sites` | Lists campuses and other sites. |

In a deployment each tool's name starts with the system's, e.g. `ellucian_banner_list_persons`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

an API key traded for a short-lived token; token address `/auth`; the key as a bearer to the token address. The server signs in itself and renews the token; an agent never sees it.

What to have ready: The API key of an Ethos Integration application that may read these resources from Banner; Ethos trades it for a five-minute token. Outside the US, end the address in .ca, .ie or .com.au.

## What the customer provides

- **An API key** from an Ethos Integration application that may read these resources from Banner:
  - persons, students, academic-periods, subjects, courses, sections, section-registrations;
  - academic-programs, student-academic-programs, student-grade-point-averages, student-transcript-grades;
  - instructors, admission-applications, sites.
  - Ellucian's SDK says only that you need "an API key from an Ethos Integration application". Source: https://www.github.com/ellucian-developer/integration-sdk-java
- **Where the key is made.** The admin steps (create the application, grant its access to Banner's resources, copy the key) are in Ellucian's login-only documentation. I could not read a public page with the menu path: see "Not verified".
- **The region.** US `https://integrate.elluciancloud.com`; `.ca`, `.ie` and `.com.au` elsewhere. Source: https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/EthosIntegrationUrls.java

## How sign-in works

- **The token trade:** POST `/auth` with `Authorization: Bearer <API key>` and an empty body; the token comes back as raw text. The host uses its `api_key` grant.
- **Lifetime:** 5 minutes by default. Source: https://github.com/ellucianEthos/postman-ethos-integration
- **`expirationMinutes`:** the SDK source shows `/auth` accepting 1–120. Source: https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/client/EthosClient.java

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Ellucian Banner** tile.
2. Enter the address (`https://integrate.elluciancloud.com` is filled in) and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "ellucian-banner",
    "clientSecret": "${ELLUCIAN_BANNER_SECRET}"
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

- **Paths, versions, paging and filters** work as for Colleague:
  - `/api/<resource>`;
  - versioned media types in `Accept`;
  - `offset`/`limit` paging with `x-total-count` and `x-max-page-size`;
  - JSON `criteria` filters.
  - Sources: the SDK README and https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/client/proxy/EthosProxyClient.java
- **Banner-specific IDs.** The `credentials` type for a Banner ID differs from Colleague's `colleaguePersonId`. Check the type names the tenant returns before filtering by credential.
- **Coverage may differ.** Which resources and versions Banner publishes through Ethos can differ from Colleague's; a resource the application may not read returns an error.

## What was verified and how

- **Sources matched:** sign-in, the `/api/` prefix, all 14 resource names and every suggested criteria field. Sign-in means POST https://integrate.elluciancloud.com/auth with a Bearer API key, an empty body and a raw-text token. They were matched against:
  - Ellucian's public GitHub: ellucian-developer/integration-postman, integration-sdk-java-objects and integration-sdk-java-examples.
  - Unauthenticated probes of the live server.
- **No successful read** was made.

## Not verified

- **No real data.** No call returned data, so response shapes are unchecked.
- **Banner's coverage.** The resource versions Banner serves through Ethos, and Banner-specific credential type names.
- **Rate limits.**
- **The admin-UI path** for creating the application and key (login-only docs).

## Free test access

- **No public sandbox.** Test access is the customer's own test tenant or Ellucian's fee-bearing partner programme. Source: https://www.ellucian.com/assets/en/ellucian-partner-network-faq.pdf
