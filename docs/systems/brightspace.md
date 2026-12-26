# How to connect ibl.ai to D2L Brightspace

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves D2L Brightspace as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read D2L Brightspace with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_api_versions` | `GET /d2l/api/versions/` | Lists the API versions this Brightspace site serves, by product (lp, le). |
| `list_users` | `GET /d2l/api/lp/{version}/users/` | Lists users; finds one by org-defined ID, username or email. |
| `get_user` | `GET /d2l/api/lp/{version}/users/{userId}` | Returns one user. |
| `list_user_enrollments` | `GET /d2l/api/lp/{version}/enrollments/users/{userId}/orgUnits/` | Lists the courses and org units a user is enrolled in, with the role in each. |
| `list_course_enrollments` | `GET /d2l/api/lp/{version}/enrollments/orgUnits/{orgUnitId}/users/` | Lists the users enrolled in a course or org unit. |
| `get_course` | `GET /d2l/api/lp/{version}/courses/{orgUnitId}` | Returns one course offering: its name, code, dates and whether it is active. |
| `list_org_units` | `GET /d2l/api/lp/{version}/orgstructure/` | Lists org units; narrows by type, name or code. |
| `list_classlist` | `GET /d2l/api/le/{version}/{orgUnitId}/classlist/paged/` | Lists a course's classlist a page at a time; the answer's Next address gives the following page. |
| `list_grade_items` | `GET /d2l/api/le/{version}/{orgUnitId}/grades/` | Lists a course's grade items. |
| `get_final_grade` | `GET /d2l/api/le/{version}/{orgUnitId}/grades/final/values/{userId}` | Returns a user's final grade in a course. |
| `list_user_grades` | `GET /d2l/api/le/{version}/{orgUnitId}/grades/values/{userId}/` | Lists a user's grade for every grade item in a course. |
| `get_course_contents` | `GET /d2l/api/le/{version}/{orgUnitId}/content/toc` | Returns a course's table of contents: its modules and topics. |
| `list_assignment_folders` | `GET /d2l/api/le/{version}/{orgUnitId}/dropbox/folders/` | Lists a course's assignment folders with their due dates. |

In a deployment each tool's name starts with the system's, e.g. `brightspace_list_api_versions`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://auth.brightspace.com/core/connect/token`; client details in the form body. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An OAuth 2.0 app registered in Brightspace (Manage Extensibility) and a refresh token signed in for by a service user; Brightspace gives a new refresh token on each renewal, which the server keeps.

## What the customer provides

- **The Brightspace site's address**, e.g. `https://school.brightspace.com`.
- **An OAuth 2.0 app registered by a Brightspace admin**, under Manage Extensibility > OAuth 2.0 > Register an app. Source: https://docs.valence.desire2learn.com/basic/oauth2.html
  - **Grant:** Authorization Code.
  - **Redirect URI:** a valid one, e.g. the one used to get the first refresh token.
  - **Scopes:** space-separated `<group>:<resource>:<action>`, e.g. `users:userdata:read`. `core:*:*` is a fallback scope that must be registered and requested explicitly.
  - **Access token lifetime:** chosen at registration.
  - **"Enable refresh tokens":** must be ticked.
  - **Agreement:** accept the Non-Commercial Developer Agreement.
- **A refresh token.** A dedicated service user signs in once through the authorization code flow with those scopes. The client ID, client secret and resulting refresh token are handed to us.

## How sign-in works

- **The token request:** OAuth 2.0 refresh-token grant at `https://auth.brightspace.com/core/connect/token`, client ID and secret in the form body.
- **Access token lifetime:** set at registration, between 1,800 and 72,000 seconds.
- **Refresh tokens rotate.** Each renewal exchanges "a single-use, unexpired refresh token" for a new access and refresh pair. The host must keep the new refresh token every time; reusing an old one fails. Source: https://docs.valence.desire2learn.com/basic/oauth2.html
- **Refresh token lifetime** is not given in D2L's reference; community posts say weeks. Source: https://community.d2l.com/brightspace/kb/articles/1196-how-to-obtain-an-oauth-2-0-refresh-token
- **Client-credentials grant not used.** D2L also offers one, with a signed JWT assertion and a JWKS URL. The host does not sign JWT assertions, so that grant is not used.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **D2L Brightspace** tile.
2. Enter the address, of the shape `https://school.brightspace.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "brightspace",
    "baseUrl": "https://school.brightspace.com",
    "clientId": "…",
    "clientSecret": "${BRIGHTSPACE_SECRET}",
    "refreshToken": "${BRIGHTSPACE_REFRESH_TOKEN}"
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

- **API versions in the path.** Each product (`lp`, `le`) has its own version in the path. `GET /d2l/api/versions/` lists what the site serves, and clients should check before calling. Source: https://docs.valence.desire2learn.com/basic/conventions.html
- **Paging takes two forms.** Source: https://docs.valence.desire2learn.com/basic/apicall.html
  - `PagedResultSet` returns `PagingInfo.Bookmark` and `HasMoreItems`; pass `bookmark` back for the next page.
  - `ObjectListPage`, as in the paged classlist, gives a `Next` URL.
- **Rate limiting** is a token bucket. Over the limit the site answers 429. Headers: `X-Rate-Limit-Remaining`, `X-Request-Cost`, `X-Rate-Limit-Reset`, `Retry-After`. Without them, rate limiting is off for that site (same page).

## What was verified and how

- **Routes:** all 13 routes and their parameters matched D2L's published reference (docs.valence.desire2learn.com).
- **Token endpoint:** the live token endpoint rejected a junk client ID as expected.
- **No successful read** was made.

## Not verified

- **No real data.** No call returned data, so response shapes and the version numbers a given site serves are unchecked.
- **Refresh token lifetime.** Not stated by D2L.

## Free test access

- **No public sandbox.** D2L provides test servers through its partner programme. Sources:
  - https://docs.valence.desire2learn.com/tools/index.html
  - https://www.d2l.com/partners/
- **Otherwise,** a customer's own test site is the realistic path.
