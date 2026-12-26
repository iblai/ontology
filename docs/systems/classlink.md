# How to connect ibl.ai to ClassLink Roster Server

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves ClassLink Roster Server as 15 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read ClassLink Roster Server with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_schools` | `GET /schools` | Lists the district's schools. |
| `get_school` | `GET /schools/{id}` | Returns one school. |
| `list_school_classes` | `GET /schools/{id}/classes` | Lists the classes taught at a school. |
| `list_users` | `GET /users` | Lists users of every role; filter narrows them, e.g. role='teacher' or email='a@school.org'. |
| `get_user` | `GET /users/{id}` | Returns one user: name, role, email, identifiers and the orgs they belong to. |
| `list_user_classes` | `GET /users/{id}/classes` | Lists the classes a user attends or teaches. |
| `list_students` | `GET /students` | Lists students. |
| `list_student_classes` | `GET /students/{id}/classes` | Lists the classes a student is taking. |
| `list_classes` | `GET /classes` | Lists classes (sections). |
| `get_class` | `GET /classes/{id}` | Returns one class: title, course, school, terms and periods. |
| `list_class_students` | `GET /classes/{id}/students` | Lists the students in a class. |
| `list_class_teachers` | `GET /classes/{id}/teachers` | Lists the teachers of a class. |
| `list_enrollments` | `GET /enrollments` | Lists enrollments: who is in which class, in which role; filter narrows them, e.g. role='student'. |
| `list_academic_sessions` | `GET /academicSessions` | Lists terms, semesters, grading periods and school years with their dates. |
| `list_courses` | `GET /courses` | Lists courses. |

In a deployment each tool's name starts with the system's, e.g. `classlink_list_schools`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Bearer <key>`.

What to have ready: The access token and application ID from the OneRoster module of the ClassLink Developer Console, once the district has granted your application access to its Roster Server.

## What the customer provides

The definition reads a district's OneRoster 1.1 data through the ClassLink OneRoster proxy, which takes a plain bearer token. Two things are needed, both from the ClassLink Developer Console:

1. A OneRoster application. ClassLink's guide: "Create the application from Manage Applications in the developer console." The district then provisions access to that application in its Roster Server and chooses the REST API (not CSV) as the delivery method.
2. In the console's OneRoster module, the application ID and the access token. ClassLink: "You can get your application id from the developer console under OneRoster. This has an access token which is used in the API request as a bearer token." The token does not expire; it can be refreshed from the console.

The base URL is `https://oneroster-proxy.classlink.io/<application id>/ims/oneroster/v1p1`. `GET https://oneroster-proxy.classlink.io/applications`, with the same bearer token, lists the districts that have provisioned the application and their `oneroster_application_id`.

Sources: ClassLink's former developer reference, "Accessing Data" and "Obtaining a List of Applications" and "Getting Started with OneRoster", as archived on 2023-12-11: https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/accessing-data, https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/obtaining-list-of-districts-and-servers, https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/getting-started-with-oneroster-1. The live addresses now redirect to ClassLink's partner help site (https://help.classlink.com/s/classlink-partners-home), which renders only with JavaScript and could not be read.

## How sign-in works

A fixed header on every request; no token exchange:

```
GET https://oneroster-proxy.classlink.io/<application id>/ims/oneroster/v1p1/classes?limit=100&offset=0
Authorization: Bearer <access token from the console>
```

The proxy routes the call to the district's own Roster Server and signs it there with OAuth 1. The alternative, calling the district's Roster Server directly, uses the server URL, client ID and secret shown under the key icon in the console and needs an OAuth 1.0a signature on every request; the host cannot make those (see Quirks), which is why the proxy was chosen.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **ClassLink Roster Server** tile.
2. Enter the address, of the shape `https://oneroster-proxy.classlink.io/YOUR_APP_ID/ims/oneroster/v1p1` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "classlink",
    "baseUrl": "https://oneroster-proxy.classlink.io/YOUR_APP_ID/ims/oneroster/v1p1",
    "key": "${CLASSLINK_KEY}"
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

- Paging is OneRoster 1.1's: `limit` (default 100) and `offset` (default 0); servers should return the total in `X-Total-Count` and next/prev links in the `Link` header.
- `filter` takes `field<predicate>'value'`, joined by `AND` or `OR`, e.g. `role='student' AND status='active'`; `sort` and `orderBy=asc|desc`; `fields` picks the fields returned.
- Rate limits: ClassLink says Roster Servers limit requests and answer 429 when exceeded, and asks for exponential backoff with jitter on 429 and 5xx (https://web.archive.org/web/20231211002448/https://developer.classlink.com/reference/oneroster-api-request-limits).
- Only OneRoster 1.1 (`v1p1`) is routed by the proxy; `v1p2` answers "No Endpoint registered".
- The proxy does not route the gradebook: `lineItems`, `results` and class line items and results all answered "No Endpoint registered", so no grades tool is included. Grades would need the direct OAuth 1 route, if the district's server serves them.
- An unknown or deprovisioned application ID answers 400 "Tenant Inactive".

## What was verified and how

- Proxy base URL, bearer token from the console, token never expires: ClassLink "Accessing Data" (archived link above).
- `/applications` listing and its response shape: ClassLink "Obtaining a List of Applications" (archived link above).
- 429 behaviour: ClassLink "OneRoster API Request Limits" (archived link above).
- Paths, `limit`/`offset` defaults, `filter`, `sort`, `orderBy`, `fields`: the 1EdTech OneRoster 1.1 specification, https://www.imsglobal.org/oneroster-v11-final-specification (endpoint tables 3.1a and 3.1b; paging, sorting and filtering sections).
- Which paths the proxy routes: on 2026-12-26, unauthenticated GETs to `https://oneroster-proxy.classlink.io/test/ims/oneroster/v1p1/<path>` for every path in the pick file answered 422 with `routeSignature` `GET /:appId/ims/oneroster/v1p1/<path>` (the route exists, the header is missing), while the gradebook paths and `v1p2` answered 404 "No Endpoint registered". One request with a dummy bearer token answered 400 "Tenant Inactive". No authenticated read was made.

## Not verified

- No read with a real token, so the answers' shapes were not seen.
- ClassLink's current documentation could not be read (JavaScript-only help site); the steps above are from the archived developer reference, dated before April 2024. The console labels may have changed.
- Whether the application ID in the proxy URL is the same value as `oneroster_application_id` from `/applications` (that value is shown URL-encoded, e.g. `MoYPlyQWmG0%3D`).
- Whether query parameters (`filter`, `fields`, …) pass through the proxy unchanged; the routes were confirmed, their parameters only from the OneRoster standard.
- ClassLink's OneClick API (`/v2/my/info` and similar) uses per-user OAuth 2.0 authorization-code sign-in at launchpad.classlink.com and was left out: it reads the signed-in person, not the district.
- The tile colour.

## Free test access

ClassLink's guide: "After you create your OneRoster application, click 'Request Sandbox Access' in the OneRoster section of the Dev Console to receive credentials for our developer Sandbox." The Developer Console is reached from https://help.classlink.com/s/classlink-partners-home; a partner account is required and whether it is free was not confirmed.
