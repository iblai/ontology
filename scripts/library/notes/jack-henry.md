# Jack Henry Banno (Consumer API)

Verified: sources

## What the customer provides

- **The institution's Consumer API address**, without a path: e.g. `https://digital.garden-fi.com` (Jack Henry's Garden demo institution). For an institution with Banno Online it is the host of its Banno Online; for one with Banno Mobile only it is `https://api.banno.com`. The tools' paths start with `/a/consumer/api/v0/...`. Source: https://jackhenry.dev/open-api-docs/consumer-api/overview/baseurl/
- **An External Application's client ID and client secret.** The institution's back-office administrator creates it in Banno People (fintechs without an institution configure it in the jackhenry.dev developer portal), with a redirect URI and the scopes the tools need. Source: https://jackhenry.dev/open-api-docs/consumer-api/overview/configuration/
- **A refresh token**, obtained once by signing in as the user through the Authorization Code flow with the scope `https://api.banno.com/consumer/auth/offline_access` plus the read scopes (for these tools: `accounts.readonly`, `transactions.detail.readonly`, `user.profile.readonly`, `user.messages.readwrite`, `documents.readonly`, all under `https://api.banno.com/consumer/auth/`). Source: https://jackhenry.dev/open-api-docs/consumer-api/guides/refreshtokens/ and the scopes list in https://digital.garden-fi.com/.well-known/openid-configuration
- **The user's ID** (`userId`, the `sub` of the identity token) is a path value on every tool; the agent is told it, it is not a secret.

## How sign-in works

- **OAuth 2.0 refresh token grant, client ID and secret in the form body.** The host POSTs `grant_type=refresh_token&refresh_token=…&client_id=…&client_secret=…` to `https://{environment}/a/consumer/api/v0/oidc/token`, exactly as Jack Henry's guide shows, and sends the answer's `access_token` as a bearer. The answer has `token_type: "Bearer"`, `expires_in: 600` and a new `refresh_token`, which the host keeps. The institution's discovery document lists `refresh_token` among its grants and `client_secret_post` among its client auth methods.
- **This acts as ONE bank customer.** The Consumer API is the API behind Banno Online and Mobile, authenticated "on the user's behalf" (https://jackhenry.dev/open-api-docs/consumer-api/getting-started/). An agent built on it reads that one person's (or business user's) accounts, not the institution's whole book.
- **The Admin API does not fit.** Jack Henry's back-office API (base `https://banno.com`) uses client credentials "with a signed JSON Web Token (JWT) that uses a public key + private key pair", i.e. private_key_jwt: https://jackhenry.dev/open-api-docs/admin-api/overview/authentication/ . Jack Henry's shared security-scheme file says the same for its enterprise machine-to-machine sign-in ("Requires client_assertion (Private Key JWT)"): https://jackhenry.dev/authentication-framework/security-schemes.swagger.yaml
- **jXchange** (the core-processor SOAP/REST service) is reached through Jack Henry's partner programme, not a self-service public API; it was not built.

## Quirks

- **Refresh-token lifetime.** Jack Henry's Tokens page (https://jackhenry.dev/authentication-framework/concepts/tokens/) says each access token lasts 10 minutes ("may change without notice") and each refresh token 90 days; the chain of refresh tokens "can be extended out (one token at a time) until 1 year from the original issue date of the first Refresh Token", after which the user must sign in again. So the customer repeats the one-time sign-in yearly.
- **One write, `mark_message_read`** (PUT with `{"read": true}`). Everything else reads.
- **Paging:** `list_transactions` takes `offset` and `limit` (and `since`, `until`, `updatedSince`).
- **The institution-details document is malformed.** Jack Henry's `institutions/details/details.swagger.yaml` does not parse as YAML (an unclosed quote around line 468), so its endpoints were left out.
- **Generated names were replaced**: every tool has a hand-given name; the documents' paths and query parameters are unchanged.

## What was verified and how

- **Every path and query parameter** comes from Jack Henry's own OpenAPI documents on jackhenry.dev (the pages' Swagger viewers load them), read 2026-12-26:
  - https://jackhenry.dev/open-api-docs/consumer-api/api-reference/v0/accounts/details/accounts.swagger.yaml
  - https://jackhenry.dev/open-api-docs/consumer-api/api-reference/v0/transactions/details/details.swagger.yaml
  - https://jackhenry.dev/open-api-docs/consumer-api/api-reference/v0/user/details/details.swagger.yaml
  - https://jackhenry.dev/open-api-docs/consumer-api/api-reference/v0/messages/details/details.swagger.yaml
  - https://jackhenry.dev/open-api-docs/consumer-api/api-reference/v0/documents/details/documents.swagger.yaml
- `node scripts/library.mjs jack-henry --check` passes (12 endpoints).
- **Live, without credentials, against the Garden sandbox, 2026-12-26:**
  - `GET https://digital.garden-fi.com/.well-known/openid-configuration` answered 200: token endpoint `https://digital.garden-fi.com/a/consumer/api/v0/oidc/token`, grants `authorization_code`, `refresh_token`, token exchange; client auth `client_secret_basic`, `client_secret_post`, `private_key_jwt`; `offline_access` among the scopes.
  - `GET https://digital.garden-fi.com/a/consumer/api/v0/users/abc/accounts` answered 401: the path exists and wants a token.
  - `POST …/oidc/token` with `grant_type=refresh_token` and no client answered 400 `{"error":"invalid_request","error_description":"no client authentication mechanism provided"}`: the token address is live.

## Not verified

- **No authenticated call**, so no tool has returned data and the refresh-token round trip was not run.
- The exact scope each tool needs was matched from the scope names, not read endpoint by endpoint from each document's `security` block; check the scopes against each endpoint's definition before configuring the External Application.

## Free test access

Jack Henry offers a free developer account at https://jackhenry.dev/developer-programs/developer-account/ (sign-up with a Google account and a US phone number for 2FA), which gives access to the Digital Toolkit and the Garden demo institution (`digital.garden-fi.com`) for testing. Not signed up for here.

## Host support needed

- None for the Consumer API (refresh token, body client auth). The customer must run the Authorization Code flow once themselves to get the first refresh token.
- The Admin API (institution-wide, no user) would need private_key_jwt client assertions.
