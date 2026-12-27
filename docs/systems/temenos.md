# Temenos Transact and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Temenos Transact has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file has been written for `temenos`.** Temenos lists its Transact APIs on https://developer.temenos.com, but each API's page and its OpenAPI document sit behind a sign-in. On 2026-12-26, https://developer.temenos.com/transact-apis answered 200 with the catalogue of API names (e.g. `/service/customer-management`, `/service/account-arrangements`, `/service/arrangement-details`), while an API page such as https://developer.temenos.com/service/customer-management answered 403 with the portal's "Log in" page. Temenos has no public GitHub repositories with API documents (https://github.com/temenos lists two unrelated repos). Under this library's rule, a page needing a login cannot confirm a path, a parameter or the sign-in, so nothing was built.

## What the customer provides

Not verified. A bank running Transact exposes its own API host (Temenos Transact's API layer is deployed with the bank's installation, on premises or in Temenos's cloud), so the base URL, the version path and the sign-in are those of the customer's deployment. The customer's Temenos team would supply them, with the OpenAPI documents of the APIs it has enabled.

## How sign-in works

Not verified from a page readable without logging in.

- For the **developer sandbox**, Temenos's public Sandbox Quick Guide (https://developer.temenos.com/article/sandbox-quick-guide) says: "Your unique API key gives you complete access to the sandbox for 30 days, and you can regenerate your key at any time in the My API Key page of this portal", and that the key is requested after logging in. The header the key goes in is shown only in an image on that page, so it was not confirmed.
- For a **bank's own Transact**, the sign-in depends on how the bank deployed the API layer (its identity provider in front of it); no public Temenos page states one scheme.

## Quirks

None documented from a readable source.

## What was verified and how

- https://developer.temenos.com/transact-apis answered 200 and lists the API catalogue (names and `/service/...` links only), 2026-12-26.
- https://developer.temenos.com/service/customer-management answered 403 with a login page, 2026-12-26.
- https://developer.temenos.com/article/sandbox-quick-guide and https://developer.temenos.com/article/welcome-developers read 2026-12-26 (sandbox key, 30 days, free registration with the Temenos Community).
- GitHub API: the `temenos` organisation holds no API documents.
- **No live API call was made.**

## Not verified

Every path, parameter, the sandbox's address and key header, and the production sign-in.

## Free test access

Temenos's own pages say the developer sandbox is free after registering with the Temenos Community ("If you're new to Temenos, register for free with the Temenos community on Basecamp"), and the sandbox key lasts 30 days: https://developer.temenos.com/article/sandbox-quick-guide . Not signed up for here.

## Host support needed

Unknown until the sign-in is known. A plain API-key header would fit; anything else would need checking.
