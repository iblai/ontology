# Blackboard Learn (Anthology)

Verified: sources

## What the customer provides

- **The Learn site's address**, e.g. `https://learn.school.edu`.
- **A REST application registered by us**, the integrator:
  - We register at the Anthology developer portal, which gives an Application ID, a key and a secret.
  - "Signing up is free, and you can develop your integration at no cost".
  - Source: https://docs.blackboard.com/docs/blackboard/rest-apis/getting-started/first-steps
- **The school's Learn administrator enables the app:**
  1. Open System Admin > REST API Integrations, add an integration and enter our Application ID.
  2. Pick a Learn user for it to act as.
  3. Set **End User Access** to **No**, so the app always acts as that user. That is what client credentials need.
  - Anthology advises against choosing a user with the System Administrator role; use a user whose role grants only the entitlements the tools need.
  - Source: https://help.anthology.com/blackboard/administrator/en/integrations/three-legged-oauth.html, with the steps also on the first-steps page above.

## How sign-in works

- **The token request:**
  - OAuth 2.0 client credentials: POST `/learn/api/public/v1/oauth2/token` on the Learn host.
  - Key and secret go in HTTP Basic, with `grant_type=client_credentials`.
  - Source: https://docs.blackboard.com/docs/blackboard/rest-apis/getting-started/basic-authentication
- **No refresh token.** The example answer shows `expires_in: 3600`; read the value each time. There is no refresh token and no revoke.
- **One token per site.** Asking again returns the same token with a later expiry (same page).

## Quirks

- **A daily request limit:**
  - Anthology's framework page gives "10,000 requests per 24 hour period" per institution integration.
  - Past the limit, all requests with that token fail.
  - Developers ask Anthology for higher limits.
  - The figure dates from the technical preview, so the current default may differ.
  - Source: https://docs.blackboard.com/docs/blackboard/rest-apis/getting-started/framework
- **Results are scoped.** Records come back limited by the entitlements of the Learn user the integration acts as.
- **The pick file also writes.** It holds three tools that change data: `set_grade`, `create_assignment` and `create_announcement`.

## What was verified and how

- **Built from Anthology's published Swagger document**, the source the pick file names: https://developer.anthology.com/portal/docs/apis/learn-swagger.json.
- **No live read was made this round.**

## Not verified

- **No live call.** Paging fields such as `paging.nextPage`, and current rate and site limits for developer apps, were not checked against a live site or a page I could read.

## Free test access

- **Developer portal:** registration is free (first-steps page above).
- **Learn instance:** the old local developer VM is retired. A Learn developer image is offered as a VMDK to run in your own AWS account. Its licence expires and it cannot be upgraded. Sources:
  - https://docs.blackboard.com/docs/blackboard/sandbox-envs/ami-config/config-overview
  - https://docs.blackboard.com/docs/blackboard/sandbox-envs/ami-config/faq
- **AWS charges** for running that image are yours.
