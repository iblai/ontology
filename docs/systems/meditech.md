# MEDITECH Expanse and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**MEDITECH Expanse has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `meditech`.** MEDITECH's API documentation (OAuth2 documentation, FHIR DSTU2/R4 specs, sample requests) sits behind a Google sign-in that MEDITECH grants only after a Greenfield Workspace registration and EULA. https://home.meditech.com/restapiresources/index.html, the documentation link on MEDITECH's resources page, redirected to a Google Cloud IAP sign-in page (checked 2026-12-26). MEDITECH's public pages confirm no FHIR path, parameter, token URL or backend grant, so under this library's rule (only the vendor's own docs, GitHub or an official spec) a pick file would be a guess. The token and base URLs that turn up in search come from third parties (integration platforms, blog guides) and were not used.

## What the customer provides

Not verified from a MEDITECH source beyond the following. MEDITECH's page "How to work in the Greenfield Workspace" (https://ehr.meditech.com/ehr-solutions/how-to-work-in-the-greenfield-workspace) says registered developers get "Client ID and secret provided for OAuth2 testing and Authorization Code Grant Type testing", after providing "a redirect/callback URI to generate an OAuth client ID and secret". A production integration would need the MEDITECH customer's own FHIR endpoint and an approved client; how that is issued is in the gated documentation.

## How sign-in works

Not verified. The only grant MEDITECH's public pages name is the **authorization code** grant, with a client ID and secret, and with the patient's Patient Portal (or, in Greenfield, a Google ID) as the identity provider: "MEDITECH customers typically use MEDITECH's Patient Portal as our IDP." That is patient-facing, user-context access. No public MEDITECH page mentions client credentials, SMART Backend Services or system scopes. If MEDITECH issues refresh tokens to confidential clients and accepts the secret on refresh, the host's `refresh_token` grant could fit, as for Epic; that cannot be confirmed without the gated docs.

## Quirks

- MEDITECH's Greenfield page notes the Workspace "is temporarily down for maintenance" (2026-12-26), and `https://greenfield.meditech.com/` answered 500.
- The same page lists public test patients (e.g. "Abigail Francis", ID `925293E8-3491-4E2B-9FE1-46310EE776C2`), usable only inside Greenfield with credentials.
- **Relation to `fhir`:** MEDITECH serves FHIR R4, so the generic `fhir` system is the likely route once a customer has a base URL and a client that accepts client credentials; whether any MEDITECH deployment offers such a client is not documented publicly.

## What was verified and how

- https://ehr.meditech.com/ehr-solutions/how-to-work-in-the-greenfield-workspace read 2026-12-26 (quotes above).
- https://ehr.meditech.com/ehr-solutions/greenfield-resources redirects to https://ehr.meditech.com/ehr-solutions/greenfield-workspace-resources; its documentation links (https://home.meditech.com/restapiresources/index.html, https://greenfield.meditech.com/explorer/…) lead to a Google sign-in or a 500.
- No live API call was made: no public MEDITECH FHIR host is named on MEDITECH's pages.

## Not verified

All of: FHIR base URLs, paths and supported search parameters, the token URL, client authentication placement, refresh-token behaviour, any backend/system grant, scopes, rate limits.

## Free test access

MEDITECH's page offers Greenfield Workspace registration (a Google ID, a EULA, then a welcome packet from the Greenfield support team), with sandbox client credentials for authorization-code testing: https://ehr.meditech.com/ehr-solutions/how-to-work-in-the-greenfield-workspace . No registration was made.

## Host support needed

Unknown until the sign-in is confirmed. If MEDITECH backend access follows SMART Backend Services, the same JWT client-assertion support as `fhir` #1 and `epic` #1.
