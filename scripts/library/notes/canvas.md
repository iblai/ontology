# Canvas LMS (Instructure)

Verified: sources

## What the customer provides

- **The school's Canvas address**, e.g. `https://school.instructure.com`.
- **A personal access token**, made like this:
  1. In Canvas, go to Account > Settings.
  2. Under "Approved Integrations", click "+ New Access Token".
  3. Give it a purpose and an expiry, then generate it.
  4. Copy the token at once: Canvas shows it a single time.
  - Instructure calls these tokens "password equivalent". Source: https://canvas.instructure.com/doc/api/file.oauth.html
- **Which account makes it matters.** The token carries the access of the user who made it. An account with an admin role, or one dedicated to the integration, sees the whole sub-account; a teacher's token sees only their own courses.
- **Canvas policy limits this setup.** Canvas's API policy says an app used by many people must use OAuth, not ask each user to paste a token (same page). One integration account holding one token is the case this setup covers.

## How sign-in works

- **A fixed header:** `Authorization: Bearer <token>`.
- **No refresh.** The token lasts until it expires or is deleted.
- **Expiry rules are tightening.** Instructure's community notes say a purpose is now required, instructor tokens default to 90 days, student tokens must expire, and existing user tokens for non-admin roles expired on 2026-07-18. These notes come from search summaries of https://community.instructure.com/en/en/kb/articles/662901-how-do-i-manage-api-access-tokens-in-my-user-account; the page did not render for me.
- **User tokens are being phased out.** Instructure plans to "move beyond user-generated access tokens" toward API keys in Canvas Apps, with early 2027 targeted: https://community.instructure.com/en/instructure/discussion/667667/security-first-api-access-our-plans-to-move-beyond-user-generated-access-tokens
- **Plan for renewal.** Expect to renew the token, and watch for the change to Canvas Apps keys.

## Quirks

- **Pagination:**
  - Default page size is 10; raise it with `per_page`.
  - The maximum is unspecified.
  - Always follow the `Link` header (`next`, `prev`, `first`, `last`) as opaque URLs; `last` may be absent.
  - Source: https://canvas.instructure.com/doc/api/file.pagination.html
- **Throttling:**
  - Each response carries `X-Request-Cost`.
  - `X-Rate-Limit-Remaining` appears when throttling applies, and a throttled request gets 429.
  - The quota is per token, and parallel requests pay a pre-flight penalty.
  - Source: https://canvas.instructure.com/doc/api/file.throttling.html
- **The pick file also writes.** It holds five tools that change data: `create_assignment`, `update_assignment`, `grade_submission`, `enroll_user` and `send_message`. A token from an account without those permissions makes them fail; the read tools still work.

## What was verified and how

- **Built from Instructure's own OpenAPI document**, the source the pick file names: https://instructure.instructure.com/doc/openapi/canvas.openapi.yaml.
- **No live read was made this round.**

## Not verified

- **No live call.** Response shapes and permissions were not checked against a real Canvas instance.
- **Token rules.** The current default and maximum token lifetimes come from community search summaries, not a page I could read.

## Free test access

- **Canvas Lite:** a free sign-up at https://www.instructure.com/try-canvas (it replaced Free-for-Teacher), logged in at canvaslite.instructure.com. A teacher account can make a token for its own courses.
- **Self-hosted:** open-source Canvas, AGPLv3: https://github.com/instructure/canvas-lms
