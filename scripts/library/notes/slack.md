# Slack

Verified: sources

## What the customer provides

- **A Slack app installed in the workspace, and its bot token (`xoxb-…`)**, made like this:
  1. At https://api.slack.com/apps, click Create New App, give it a name and pick the workspace, then create it.
  2. Open OAuth & Permissions. Under Scopes, Bot Token Scopes, add what the tools need:
     - reading: `channels:read`, `groups:read`, `channels:history`, `groups:history`, `users:read`, `users:read.email` (for `find_user_by_email`), `pins:read`;
     - writing: `chat:write`, `reactions:write`.
  3. Click Install to Workspace, then Allow (a workspace admin may have to approve).
  4. Back on OAuth & Permissions, copy the token under OAuth Tokens.
  - Source: https://docs.slack.dev/app-management/quickstart-app-settings
- **Invite the bot** to every channel it should read or post in (`/invite @appname`); history reads fail with `not_in_channel` otherwise.
- **Search needs a user token.** `search_messages` accepts only a user token (`xoxp-…`) with the `search:read` user scope, which acts as and sees what the installing user sees. Source: https://docs.slack.dev/reference/methods/search.messages. A definition holds one token, so a customer who wants search supplies a user token (with the read scopes as user scopes) instead of the bot token, accepting that posts then appear as that person.

## How sign-in works

- **A fixed header:** `Authorization: Bearer xoxb-…`. Slack prefers the header and does not take the token as a query parameter. Source: https://docs.slack.dev/apis/web-api/
- **No refresh** unless the app turns on token rotation, which cannot be turned off again and which the host's fixed header does not handle. Source: https://docs.slack.dev/authentication/tokens

## Quirks

- **Errors come back as HTTP 200.** Every response is JSON with `ok`; a failure is `{"ok": false, "error": "…"}`. Live calls without a token returned HTTP 200 with `{"ok":false,"error":"not_authed"}`. An agent must read `ok`, not the status.
- **Writes take JSON.** "Most write methods allow arguments with application/json", and Slack recommends JSON for `chat.postMessage` (same web-api page). Reads take query parameters.
- **Paging:** cursor-based: pass `response_metadata.next_cursor` back as `cursor`; `limit` under 1000, 200 or fewer recommended. Source: https://docs.slack.dev/reference/methods/conversations.history
- **History limits for unlisted apps.** For apps created, or newly installed, after 2025-05-29 that are not internal and not Marketplace-approved, `conversations.history` and `conversations.replies` drop to 1 request a minute with at most 15 messages. A customer's own internal app keeps Tier 3 (50+ a minute) and up to 999. Sources: the conversations.history page above and https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps
- **Timestamps are IDs.** A message is identified by channel plus `ts` (e.g. `1712345678.123456`); threads hang off the parent's `ts`.
- **`search.messages` is legacy.** Slack's page recommends `assistant.search.context` instead; it is Tier 2 (20+ a minute), `count` up to 100.

## What was verified and how

- **Every path and query parameter** comes from Slack's own OpenAPI document, https://raw.githubusercontent.com/slackapi/slack-api-specs/master/web-api/slack_web_openapi_v2.json; `node scripts/library.mjs slack --check` passes. That repository was archived by Slack in 2021, so the document is old; each method the pick file uses was checked as still current on docs.slack.dev where noted above (conversations.history, search.messages), and the rest are long-standing methods.
- **Live, unauthenticated calls on 2026-12-26:** `auth.test`, `conversations.list`, `conversations.history`, `users.lookupByEmail` and a JSON `chat.postMessage` each answered HTTP 200 `{"ok":false,"error":"not_authed"}`: the methods exist; nothing was read.

## Not verified

- **No call with a token**, so no response shape was checked and no message was posted.
- **The archived document's parameter lists** were not compared one by one with today's method pages, beyond the two pages read. Newer parameters (e.g. `cursor` on `search.messages`) are missing from it and so from the tools.

## Free test access

- **A free Slack workspace**, created at https://slack.com/get-started (the page refused the fetcher). Free workspaces can install custom apps.
- **Slack Developer Program:** sandboxes for building apps, https://api.slack.com/developer-program

## Host support needed

- Only for apps that turn on token rotation (12-hour tokens with a refresh token at `oauth.v2.access`); a non-rotating bot or user token fits the fixed header.
