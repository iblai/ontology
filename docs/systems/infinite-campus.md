# How to connect ibl.ai to Infinite Campus

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Infinite Campus as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Infinite Campus with the credentials you gave the server, which stay on it.

The pick file reads Infinite Campus through its **OneRoster 1.2 rostering API (OAuth 2)**. This is the route Infinite Campus documents for third-party systems; it has no other public REST API. The paths and parameters come from the official 1EdTech OneRoster 1.2 rostering OpenAPI document, and Infinite Campus's documentation confirms them (below). The pick file covers rostering only, not gradebook (see Quirks).

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_schools` | `GET /rostering/v1p2/schools` | Lists the district's schools; filter finds one by name, e.g. name~'Plainview'. |
| `get_school` | `GET /rostering/v1p2/schools/{sourcedId}` | Returns one school; its sourcedId is the Campus School GUID. |
| `list_school_classes` | `GET /rostering/v1p2/schools/{schoolSourcedId}/classes` | Lists a school's classes (Campus sections). |
| `list_school_students` | `GET /rostering/v1p2/schools/{schoolSourcedId}/students` | Lists a school's students. |
| `list_students` | `GET /rostering/v1p2/students` | Lists students; filter finds one, e.g. familyName~'Smi' or email='a@school.org'. |
| `get_student` | `GET /rostering/v1p2/students/{sourcedId}` | Returns one student; in 1.2 the sourcedId is the Campus Person GUID. |
| `list_teachers` | `GET /rostering/v1p2/teachers` | Lists teachers; filter finds one by name, email or username. |
| `get_teacher` | `GET /rostering/v1p2/teachers/{sourcedId}` | Returns one teacher by Person GUID. |
| `list_users` | `GET /rostering/v1p2/users` | Lists users of every role (students, teachers, staff, guardians, relatives); filter narrows them. |
| `list_classes` | `GET /rostering/v1p2/classes` | Lists classes; filter finds one by course and section number, e.g. title~'1001 3a'. |
| `get_class` | `GET /rostering/v1p2/classes/{sourcedId}` | Returns one class; its sourcedId is the Campus Section ID. |
| `list_class_students` | `GET /rostering/v1p2/classes/{classSourcedId}/students` | Lists the students in a class. |
| `list_class_teachers` | `GET /rostering/v1p2/classes/{classSourcedId}/teachers` | Lists the teachers of a class. |
| `list_enrollments` | `GET /rostering/v1p2/enrollments` | Lists who is in which class and in which role; filter e.g. userSourcedId='<Person GUID>' AND role='student' gives a student's schedule. |
| `list_terms` | `GET /rostering/v1p2/terms` | Lists terms with their dates; filter finds one by name, e.g. title~'Q1'. |

In a deployment each tool's name starts with the system's, e.g. `infinite_campus_list_schools`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 client credentials; token address `the customer's own`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: The Client ID, Client Secret, Token URL and Base URL from a OneRoster 1.2 (OAuth 2) connection's Information to Share, in Campus's Digital Learning Applications Configuration tool.

## What the customer provides

A district administrator with rights to **Digital Learning Applications Configuration** (formerly Learning Interoperability) does the following:

1. Open Digital Learning Applications Configuration. Choose the application, or click **Add Application**, then click **Generate New OneRoster Connection** (or **Add OneRoster Connection**).
2. In the pop-up, choose **OneRoster 1.2 with OAuth 2**. OAuth 1 connections can no longer be created.
3. Leave Grade Book off; this tool only reads rosters. Mark Demographics only if the district intends to share it.
4. Optional: limit the connection to some schools with **Use School Scoping**.
5. Copy every field in **Information to Share**: the **Client ID**, **Client Secret**, **Token URL** and **Base URL**.

Infinite Campus supports connections only for its Digital Learning Partners. A non-partner may still receive a **roster-sync-only** connection, which is all this tool needs, but Campus Support will not troubleshoot it.

Sources: "Configuring OneRoster Connections" https://kb.infinitecampus.com/help/configuring-oneroster-connections and "OneRoster API" https://kb.infinitecampus.com/help/oneroster-api

## How sign-in works

The connection uses the OAuth 2.0 client-credentials grant. The district's Token URL has the form `https://<district host>/campus/oauth2/token` (Infinite Campus, "Verifying OneRoster Assessments Connections", which gives `Oauth2 Endpoint: https://{{EXTERNAL_URL_LINK}}.infinitecampus.com/campus/oauth2/token` and points to the 1EdTech security framework). The request the host sends is:

```
POST <Token URL>
Authorization: Basic base64(<Client ID>:<Client Secret>)
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&scope=https://purl.imsglobal.org/spec/or/v1p2/scope/roster.readonly
```

Calls then carry `Authorization: Bearer <access_token>` and go to `<Base URL>/rostering/v1p2/...`. Infinite Campus writes every OneRoster endpoint as beginning with `/api/oneroster/v1p2/{appName}/ims/oneroster`, followed by `rostering` or `gradebook`, then `v1p2`, then the endpoint. The pick file's example base URL puts that path behind the district's host and `/campus`. **Use the Base URL from Information to Share exactly as Campus shows it.**

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Infinite Campus** tile.
2. Enter the address, of the shape `https://district.infinitecampus.org/campus/api/oneroster/v1p2/district/ims/oneroster` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "infinite-campus",
    "baseUrl": "https://district.infinitecampus.org/campus/api/oneroster/v1p2/district/ims/oneroster",
    "tokenUrl": "https://district.infinitecampus.org/campus/oauth2/token",
    "clientId": "…",
    "clientSecret": "${INFINITE_CAMPUS_SECRET}"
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

- **Paging.** `limit` defaults to 100, and values of 50,000 or more are refused. `offset` must be a multiple of `limit`, or the call fails with a 422. The response header `x-total-count` gives the total. The Consumer Guidelines recommend a page size of 10,000 for bulk pulls.
- **Filters.** The form is `field='value'`; `~` means contains, and clauses join with `AND`/`OR`. Field names are case-sensitive and values are not. `fields` limits the returned fields.
- **Load rules (Consumer Guidelines).** Serial requests only during peak hours, at most 5 concurrent requests off-peak, and full syncs weekly with nightly `dateLastModified` deltas.
- **IDs.** In 1.2, a user's sourcedId is the **Person GUID**, a class's is the **Section ID**, and a school's is the **School GUID**.
- **Scope of the data.** Only the **active school year** is served. Records marked External LMS Exclude are left out. Data refreshes on a daily cache, so changes may appear the next day.
- **Gradebook is not picked.** Grade-book endpoints require a second header, `x-vendor-authorization: {vendorKey}:{vendorSecret}`, issued only to Digital Learning Partners. Without it they answer 401. The host cannot send an OAuth token and a second secret header together.
- **Infinite Campus-only endpoints** (`/studentEnrollments`, `/teacherEnrollments`, `/guardians`, `/relatives`, `/administrators`) are named in the Consumer Guidelines, but they are not in the 1EdTech document the builder checks against, so they are left out.

## What was verified and how

- **Paths, query parameters and operation names:** the official 1EdTech document https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservice_openapi3_v1p0.json. The builder checks every pick against it.
- **That Campus serves these 1.2 endpoints, the URL prefix, parameter behaviour, defaults, the 50,000 limit, the offset rule, `x-total-count` and the ID meanings:** "OneRoster API Documentation (OAuth 2)" https://kb.infinitecampus.com/help/oneroster-12-api-documentation (Last Modified 11/20/2026).
- **The token endpoint form and client-credentials grant:** "Verifying OneRoster Assessments Connections" (PDF export) https://kb.infinitecampus.com/help/pdfexport/id/627c1cbbaa5981160848bb3c
- **The vendor-authorization header for gradebook:** "Connecting to OneRoster Grade Book Endpoints" https://kb.infinitecampus.com/help/pdfexport/id/5f3ee90f8e121c791e743fcb
- **Load guidance and Campus-specific endpoints:** "OneRoster API Consumer Guidelines" https://kb.infinitecampus.com/help/oneroster-api-consumer-guidelines
- **Credential steps, OAuth 2 only, and non-partner limits:** the two articles under "What the customer provides".
- **No live read was made.**

## Not verified

- Whether the Basic header is the only client-authentication method Campus accepts. Basic is what the OneRoster 1.2 spec recommends, and Campus cites the 1EdTech security framework.
- Whether Campus requires, or rejects, the `roster.readonly` scope in the token request. Campus's Swagger asks the user to "check the scopes", so scopes exist, but their exact names on Campus are not published.
- Whether the Token URL carries an `appName` query.
- That the example base URL (`…/campus/api/oneroster/v1p2/<appName>/ims/oneroster`) matches the exact string Campus prints. It is assembled from two Campus documents, which spell the prefix differently (one omits `oneroster/v1p2/{appName}`).
- Rate limits beyond the concurrency guidance.

## Free test access

There is none. Credentials come only from a district's Campus site. Each connection's **Troubleshooting Documentation** section links a per-district Swagger page (`https://<host>/campus/interactive-documentation/?url=/campus/api/ims/oneroster/rostering/v1p2/openapi.json?appName=<appName>`) where an administrator can try GET requests.

## Vendor documents the tools were cut from

- https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservice_openapi3_v1p0.json (version 1.2)
