# Accela Civic Platform and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Accela Civic Platform has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `accela`.** Accela documents the Construct API publicly (https://developer.accela.com/docs/ ), but its sign-in does not fit any sign-in the host supports, for three reasons below. The endpoints were therefore not cut.

## What the customer provides

An app registered on the Accela Developer Portal (My Apps), giving an app ID and app secret, and either an agency user who signs in once (authorization code) or the user's name and password (password flow), plus the agency name and environment (e.g. PROD, TEST). Sources: https://developer.accela.com/docs/construct-loggingInAuthServer.html , https://developer.accela.com/docs/construct-passwordCredentialLogin.html , https://developer.accela.com/docs/construct-authCodeFlow.html

## How sign-in works

- **Token endpoint:** `POST https://auth.accela.com/oauth2/token`, form-encoded.
- **Password flow:** `grant_type=password`, `client_id`, `client_secret`, `username`, `password`, `scope`, `agency_name` (required for agency apps) and `environment` in the form (password credential page).
- **Authorization code and refresh:** `grant_type=authorization_code` or `refresh_token` with `client_id` and `client_secret` in the form, **and an `x-accela-appid: <app id>` header on the token request** (authorization code page).
- **Calling the API:** the token goes in the `Authorization` header **with no `Bearer` prefix** in Accela's samples ("assign the value of the token to the "Authorization" header"), and `x-accela-appid` is sent on calls too (authorization code page, "Invoke APIs using user access token").
- **Lifetimes:** since May 31, 2024 access tokens last 15 minutes and refresh tokens 8 hours (logging-in page).

Why it does not fit:

1. The host's `password` grant sends only `username` and `password`; Accela also needs `client_id`, `client_secret`, `agency_name`, `environment` and `scope` in the form.
2. The host's `refresh_token` grant sends no extra header on the token request; Accela's page lists `x-accela-appid` on it. Whether the request works without it was not tested (no token request was sent). An 8-hour refresh-token lifetime also means a definition that sits idle longer than 8 hours would need a new sign-in, unless refreshing renews it, which the pages read do not say.
3. The host sends `Authorization: Bearer <token>`; Accela's samples send the bare token. With a made-up token, `GET https://apis.accela.com/v4/records` answered the same 401 `invalid_token` "Signature is invalid." with and without `Bearer`, so whether Accela accepts the prefix is unknown.

## Quirks

- Without any credentials, `GET https://apis.accela.com/v4/records` answered 400: "App ID or access token is required. Please set App ID to request HTTP header 'x-accela-appid' for anonymous access, or set access token to request HTTP header 'Authorization' for authenticated access." (2026-12-26). So some endpoints can be read anonymously with the app ID header; Accela's docs say anonymous (citizen) access also identifies the agency and environment, which would mean more headers (`x-accela-agency`, `x-accela-environment`; not confirmed on a page read here).
- The API reference pages are under https://developer.accela.com/docs/api_reference/ (e.g. `v4.get.agencies.html`). Accela's docs site started answering 403 / "The request is blocked" to further automated fetches during this work, so the record, inspection and permit endpoint pages were not read; no endpoint list was made.

## What was verified and how

- The three sign-in pages linked above were read (2026-12-26); the token endpoint, parameters, header and no-`Bearer` samples are quoted from them.
- The unauthenticated and made-up-token calls above. No token request was sent and no data was read.

## Not verified

- Every endpoint path and parameter (not cut).
- Whether `Authorization: Bearer <token>` is accepted.
- Whether the refresh request works without `x-accela-appid`.
- The anonymous-access headers.

## Free test access

Accela's getting-started page (https://developer.accela.com/docs/construct-gettingStarted.html ) says a developer can "Get a test API token and access to a test environment", linking to `construct-appSandbox.html`, which was blocked to automated fetching and not read. Registering apps needs a free Accela Developer Portal account; its terms were not checked.

## Host support needed

Any one of these would make Accela buildable:

1. A `password` grant that also sends the client ID and secret and fixed extra form fields from the definition (`agency_name`, `environment`, `scope`), with the token sent bare.
2. A `refresh_token` grant that can send a fixed extra header on the token request (`x-accela-appid`), plus an option to send the token without the `Bearer` prefix.
3. For anonymous reads: several fixed headers on a header sign-in (`x-accela-appid`, and the agency and environment headers if confirmed).
