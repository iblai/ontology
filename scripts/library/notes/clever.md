# Clever (API v3.0)

Verified: live-all

## What the customer provides

- **A district-app token,** created when a district authorizes the app. Two ways to get it:
  - **From the App Dashboard:** take it from the district's overview.
  - **Programmatically (Clever recommends this):**
    - `GET https://clever.com/oauth/tokens` with the app's client ID and secret lists every district token granted to the app.
    - `?district=<id>` picks one district.
  - Source: https://dev.clever.com/docs/onboarding
- **Secure Sync.** Without it, a district token reaches only `/districts` and related endpoints. Section data needs Secure Sync. Source: https://dev.clever.com/docs/api-overview

## How sign-in works

- **A fixed header:** `Authorization: Bearer <district-app token>`.
- **No refresh.** The token stays valid until rotated or revoked.
- **Tokens can be rotated.** Clever advises storing the district ID, because `/oauth/tokens` "always returns the active token". Sources:
  - https://dev.clever.com/docs/onboarding
  - https://dev.clever.com/docs/build-district-roster-sync-events
- **A 401 means the token is invalid.** Fix it; do not retry. Source: https://dev.clever.com/docs/error-messages

## Quirks

- **Paging:**
  - `limit` defaults to 100, maximum 10,000.
  - Pages run by `starting_after` and `ending_before` in ascending ID order. Follow `links` `rel: next` until it is absent; a `next` page can be empty.
  - Paging works only with Secure Sync district tokens.
  - Source: https://dev.clever.com/docs/paging-and-limits
- **Users:**
  - v3 has one `/users` endpoint filtered by `role`: `student`, `teacher`, `staff` or `district_admin`.
  - Read the record's `roles` object.
  - Source: https://dev.clever.com/docs/api-v3-upgrade-guide
  - `list_students_of` needs a teacher's ID.
- **Rate limits:**
  - 1,200 requests per minute per token. Clever's example header shows 1,800, so the figure is inconsistent in its docs.
  - Over the limit you get an empty 429, with `X-RateLimit-*` headers.
  - Source: https://dev.clever.com/docs/error-messages

## What was verified and how

- **All 14 tools returned 200** against Clever's live API, using the public demo token Clever documents.
- **`list_students_of` needs a teacher's ID.**

## Not verified

- **District data.** Behaviour with a real district's token, as opposed to sandbox data, including which fields a district shares.
- **Token expiry.** Whether district tokens ever expire on their own; Clever's pages describe rotation, not expiry.

## Free test access

- **The sandbox district:**
  - Every developer app gets a sandbox district, "{app name} Sandbox". Source: https://dev.clever.com/docs/sync-testing
  - Its token is in App Dashboard > Data Sources > Sandbox District > API Token. Source: https://dev.clever.com/docs/secure-sync-rostering
- **Custom "#DEMO" districts** come from Clever Support: https://dev.clever.com/docs/custom-sandbox-districts
- **Sign-up:** developer sign-up at https://www.clever.com/developer-signup.
- **Live districts** need Clever certification.
