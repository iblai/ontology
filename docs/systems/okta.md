# How to connect ibl.ai to Okta

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Okta as 14 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Okta with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_users` | `GET /api/v1/users` | Finds users: q matches the start of a name or email; search takes an expression, e.g. profile.department eq "Finance" and status eq "ACTIVE". Page with the after cursor in the Link header. |
| `get_user` | `GET /api/v1/users/{id}` | Returns one user by ID or login: status, profile, last login and password change dates. |
| `list_user_groups` | `GET /api/v1/users/{id}/groups` | Lists the groups a user belongs to. |
| `list_user_apps` | `GET /api/v1/users/{id}/appLinks` | Lists the apps assigned to a user, as their dashboard shows them. |
| `list_user_factors` | `GET /api/v1/users/{userId}/factors` | Lists the sign-in factors a user has enrolled, e.g. Okta Verify, SMS, WebAuthn. |
| `list_groups` | `GET /api/v1/groups` | Finds groups; q matches the start of a name, search takes an expression, e.g. type eq "OKTA_GROUP". |
| `get_group` | `GET /api/v1/groups/{groupId}` | Returns one group. |
| `list_group_members` | `GET /api/v1/groups/{groupId}/users` | Lists a group’s members. |
| `list_apps` | `GET /api/v1/apps` | Lists the org’s applications; q matches an app’s name or label. |
| `list_app_users` | `GET /api/v1/apps/{appId}/users` | Lists the users assigned to an application. |
| `list_log_events` | `GET /api/v1/logs` | Reads the System Log, e.g. a user’s failed sign-ins: filter takes an expression such as actor.alternateId eq "dana@acme.com" and outcome.result eq "FAILURE"; since and until are ISO times. |
| `unlock_user` | `POST /api/v1/users/{id}/lifecycle/unlock` | Unlocks a user locked out by failed sign-ins, returning them to ACTIVE. |
| `reset_password` | `POST /api/v1/users/{id}/lifecycle/reset_password` | Starts a password reset; with sendEmail true Okta emails the user a reset link, otherwise the link comes back to hand over. |
| `add_user_to_group` | `PUT /api/v1/groups/{groupId}/users/{userId}` | Adds a user to a group, and so to the apps the group grants. |

In a deployment each tool's name starts with the system's, e.g. `okta_list_users`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: SSWS <key>`.

What to have ready: Your Okta org’s address and an API token from the Admin Console (Security, API, Tokens, Create token), made by an admin whose role covers what the tools read and change.

## What the customer provides

- **The Okta org address**, e.g. `https://acme.okta.com` (or a custom domain on the Okta org).
- **An API token**, made in the Admin Console like this:
  1. Security, API, then the Tokens tab.
  2. Click Create token and name it.
  3. Choose where calls may come from: any IP, or a network zone holding the host's addresses (blocklist zones cannot be used).
  4. Click Create token again and copy the value: it is shown once.
  - Sources: https://help.okta.com/oie/en-us/Content/topics/security/api.htm (read as a search summary) and https://developer.okta.com/docs/guides/create-an-api-token/main/
- **Which admin makes it matters.** The token carries the privileges of the admin who created it, and changes when theirs do; if that admin is deactivated the token is too. Okta suggests a dedicated service account. For these tools that account needs a role that reads users, groups, apps and the System Log (Read-only Administrator covers reads) plus, for the three writes, a role that may unlock users, reset passwords and manage group membership (e.g. Help Desk or Group Membership Administrator, scoped to the right groups).

## How sign-in works

- **A fixed header:** `Authorization: SSWS <token>`. Source: https://developer.okta.com/docs/guides/create-an-api-token/main/
- **No refresh, but it lapses.** A token expires 30 days after its last use; each call resets the clock, so a token unused for 30 days dies. The period cannot be changed. Same source.
- **Okta prefers OAuth.** It "strongly recommends" OAuth 2.0 service apps over SSWS tokens. Those use the client credentials grant with `private_key_jwt` client authentication (a JWT signed with the app's key), which the host does not do today; see the last section.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Okta** tile.
2. Enter the address, of the shape `https://acme.okta.com` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "okta",
    "baseUrl": "https://acme.okta.com",
    "key": "${OKTA_KEY}"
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

- **Paging:** cursor-based through the `Link` header's `next` URL, whose `after` value the tools take; `limit` sets the page size, with per-endpoint maximums in Okta's document.
- **Two ways to find users.** `q` matches the start of first name, last name or email; `search` takes an expression (`profile.department eq "Finance"`) and is the recommended way. Okta's document describes both parameters.
- **Rate limits** are per endpoint bucket and per org, and tokens created in the Admin Console default to 50 percent of each bucket's limit (help page above). A limited call gets 429. Per-endpoint numbers are on the org's Rate Limit Dashboard; https://developer.okta.com/docs/reference/rl-global-mgmt/ points there and gives no per-endpoint figures.
- **`reset_password`** with `sendEmail=false` returns a one-time reset link in the response; with `true` Okta emails the user. A user on a federated or delegated-authentication password cannot be reset this way.

## What was verified and how

- **Every path and query parameter** comes from Okta's own OpenAPI document, https://raw.githubusercontent.com/okta/okta-management-openapi-spec/master/dist/current/management-minimal.yaml (version 2026.44.0, last changed 2026-11-03); `node scripts/library.mjs okta --check` passes.
- **Live call on 2026-12-26:** `GET https://acme.okta.com/api/v1/users` without a token answered 403 `E0000005 Invalid session`: the path exists and requires a credential. No data was read.
- **Token creation, header, expiry:** the Okta pages above.

## Not verified

- **No authenticated call**, so response shapes and the writes (`unlock_user`, `reset_password`, `add_user_to_group`) were not exercised.
- **Admin role names** for the least-privilege setup were not checked against Okta's role documentation.
- **Rate-limit headers** (`X-Rate-Limit-Limit`, `-Remaining`, `-Reset`) are Okta's usual ones but were not read on a page this round.

## Free test access

- **Okta Integrator Free Plan:** a free developer org, sign-up at https://developer.okta.com/signup/

## Host support needed

- Only for Okta's recommended OAuth service apps: the client credentials grant with `private_key_jwt` client authentication (a signed client assertion instead of a secret) and scopes such as `okta.users.read`, against `https://{org}/oauth2/v1/token`. The SSWS token fits the host's fixed header as it is.

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/okta/okta-management-openapi-spec/master/dist/current/management-minimal.yaml (version 2026.44.0)
