# Okta

Verified: sources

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
