# How to connect ibl.ai to Jira Cloud

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves Jira Cloud as 18 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read Jira Cloud with the credentials you gave the server, which stay on it.

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `search_issues` | `GET /rest/api/3/search/jql` | Searches issues with JQL, e.g. project = OPS AND status != Done ORDER BY updated DESC. Only the issue IDs come back unless fields names more, e.g. summary,status,assignee,priority,updated; page with nextPageToken. |
| `get_issue` | `GET /rest/api/3/issue/{issueIdOrKey}` | Returns one issue by its key (OPS-123) or ID, with its fields. |
| `list_comments` | `GET /rest/api/3/issue/{issueIdOrKey}/comment` | Lists an issue’s comments, oldest first unless orderBy is -created. |
| `get_changelog` | `GET /rest/api/3/issue/{issueIdOrKey}/changelog` | Lists an issue’s change history: who changed which field, when, from what to what. |
| `list_transitions` | `GET /rest/api/3/issue/{issueIdOrKey}/transitions` | Lists the workflow transitions an issue can take now, with each one’s ID, for transition_issue. |
| `list_worklogs` | `GET /rest/api/3/issue/{issueIdOrKey}/worklog` | Lists the time logged against an issue. |
| `search_projects` | `GET /rest/api/3/project/search` | Lists the projects the account can see, filtered by a word in the name or key. |
| `get_project` | `GET /rest/api/3/project/{projectIdOrKey}` | Returns one project, with its lead and issue types. |
| `list_project_statuses` | `GET /rest/api/3/project/{projectIdOrKey}/statuses` | Lists a project’s statuses, grouped by issue type. |
| `list_issue_types` | `GET /rest/api/3/issue/createmeta/{projectIdOrKey}/issuetypes` | Lists the issue types that can be created in a project, with each one’s ID. |
| `get_create_fields` | `GET /rest/api/3/issue/createmeta/{projectIdOrKey}/issuetypes/{issueTypeId}` | Lists the fields an issue of one type takes when it is created in a project, required ones marked. |
| `find_users` | `GET /rest/api/3/user/search` | Finds users by name or email; each one’s accountId is what assignee and mentions take. |
| `get_myself` | `GET /rest/api/3/myself` | Returns the user this token acts as. |
| `create_issue` | `POST /rest/api/3/issue` | Creates an issue. Body: {"fields": {"project": {"key"}, "issuetype": {"id"}, "summary", "description" (Atlassian Document Format), "assignee": {"accountId"}, "priority": {"name"}}}. |
| `edit_issue` | `PUT /rest/api/3/issue/{issueIdOrKey}` | Changes an issue’s fields. Body: {"fields": {"summary", "priority": {"name"}, …}}; returns nothing on success. |
| `add_comment` | `POST /rest/api/3/issue/{issueIdOrKey}/comment` | Adds a comment. Body: {"body": {"type": "doc", "version": 1, "content": [{"type": "paragraph", "content": [{"type": "text", "text": "…"}]}]}}. |
| `transition_issue` | `POST /rest/api/3/issue/{issueIdOrKey}/transitions` | Moves an issue through its workflow, e.g. to Done. Body: {"transition": {"id"}}, the ID from list_transitions. |
| `assign_issue` | `PUT /rest/api/3/issue/{issueIdOrKey}/assignee` | Assigns an issue. Body: {"accountId"}; null unassigns it. |

In a deployment each tool's name starts with the system's, e.g. `jira_search_issues`. Leave out any tool the agents should not have when you add the system.

## How does the server sign in?

One fixed header on every call: `Authorization: Basic <key>`.

What to have ready: Your site’s address and an API token from id.atlassian.com (Security, Create and manage API tokens) for an integration account, given as the Base64 of email:token.

## What the customer provides

- **The site address**, e.g. `https://acme.atlassian.net`.
- **An API token for an integration account**, made like this:
  1. Sign in as the account the agent will act as, at https://id.atlassian.com/manage-profile/security/api-tokens.
  2. Click "Create API token" (unscoped). Name it and pick an expiry date: 1 to 365 days, one year at most.
  3. Click "Create" and copy the token at once: Atlassian does not show it again.
  - Source: https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/
- **The credential the host stores** is the Base64 of `email:token`, e.g. `printf 'bot@acme.com:TOKEN' | base64`. The host sends it after `Authorization: Basic `.
- **Which account matters.** The token carries that user's Jira permissions. A dedicated integration user with browse rights on the projects the agent needs, and create/comment/transition rights where it writes, is the intended case. It uses a Jira licence seat.
- **Scoped tokens** ("Create API token with scopes") are Atlassian's recommendation, but they are only accepted on the gateway `https://api.atlassian.com/ex/jira/{cloudId}`, not on the site address. To use one, the base URL becomes that gateway address (same paths after it). Same source.

## How sign-in works

- **A fixed header:** `Authorization: Basic base64(email:api_token)`. Source: https://developer.atlassian.com/cloud/jira/platform/basic-auth-for-rest-apis/
- **No refresh.** The token lasts until its expiry date (one year at most) or until it is revoked; plan a renewal.

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **Jira Cloud** tile.
2. Enter the address, of the shape `https://acme.atlassian.net` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "jira",
    "baseUrl": "https://acme.atlassian.net",
    "key": "${JIRA_KEY}"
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

- **Search moved.** `GET /rest/api/3/search` is marked "Currently being removed" in Atlassian's document; the tool uses `GET /rest/api/3/search/jql`. It pages with `nextPageToken` and `isLast`, not `startAt`, and returns only issue IDs unless `fields` is given (confirmed live, below).
- **Rich text is ADF.** Descriptions and comment bodies in API v3 are Atlassian Document Format JSON, not plain text or Markdown; the `add_comment` description shows the smallest valid body.
- **People are accountIds.** Assignee, reporter and mentions take an `accountId` (from `find_users`), never a username or email.
- **Other lists** page with `startAt` and `maxResults`.
- **Rate limits:** Atlassian's points-based hourly quotas (enforced from 2026-03-02) apply to Forge, Connect and OAuth apps; API-token traffic is "not covered" and stays under the burst limits. A limited request gets 429 with `Retry-After`. Source: https://developer.atlassian.com/cloud/jira/platform/rate-limiting/
- **Transitions are per workflow.** `transition_issue` needs an ID from `list_transitions` for that issue; names like "Done" are not accepted.

## What was verified and how

- **Every path and query parameter** comes from Atlassian's own OpenAPI document, https://developer.atlassian.com/cloud/jira/platform/swagger-v3.v3.json, and `node scripts/library.mjs jira --check` passes against it.
- **Live, unauthenticated reads** against a public Jira Cloud site (hibernate.atlassian.net, which allows anonymous browsing), on 2026-12-26:
  - 200 with data: `search_issues` (without `fields` it returned only `{"id"}` per issue plus `nextPageToken`), `get_issue`, `list_comments`, `get_changelog`, `list_transitions` (empty for an anonymous user), `list_worklogs`, `search_projects`, `get_project`, `list_project_statuses`, `find_users` (empty list anonymously).
  - `list_issue_types` answered 404 "You cannot create issues in this project": the path exists, an anonymous user lacks create permission.
  - `get_myself` answered 401 "Client must be authenticated", as expected without a token.
- **Token steps, expiry and the scoped-token gateway rule:** the Atlassian support page above, read on 2026-12-26.

## Not verified

- **No authenticated call** was made, so `get_create_fields` and all five writes (`create_issue`, `edit_issue`, `add_comment`, `transition_issue`, `assign_issue`) were not exercised.
- **Scoped tokens through the gateway** were not tried.

## Free test access

- **Jira Free plan:** up to 10 users, https://www.atlassian.com/software/jira/free
- **Atlassian developer site:** a free cloud instance for building integrations, https://go.atlassian.com/cloud-dev (redirects to the sign-up with `developer=true`).

## Host support needed

- None strictly: the fixed header fits. The customer must Base64-encode `email:token` themselves; a host field that takes email and token separately and builds the Basic header would remove that step.

## Vendor documents the tools were cut from

- https://developer.atlassian.com/cloud/jira/platform/swagger-v3.v3.json (version 1001.0.0-SNAPSHOT-b645a4b125af27868e93be51f0205cb9f3c1026d)
