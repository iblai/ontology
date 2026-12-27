# Jira Cloud (Atlassian)

Verified: live-partly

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
