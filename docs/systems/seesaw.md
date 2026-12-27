# Seesaw and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Seesaw has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

No pick file was written: Seesaw publishes no read API that a customer can issue credentials for.

## What the customer provides

Nothing that this host can use. Seesaw receives rosters (Clever, ClassLink, Wonde or CSV) and is launched from other systems (SSO, LTI); it does not document an outbound REST API for districts or partners.

## How sign-in works

Not applicable.

## Quirks

Seesaw data reaches other systems only indirectly. A district that rosters Seesaw through Clever or ClassLink already has the same roster in those systems, which this library reads (`clever`, `classlink`, `oneroster`). Student work and family messages stay inside Seesaw.

## What was verified and how

Checked on 2026-12-26:

- `developers.seesaw.me`, `developer.seesaw.me` and `api.seesaw.me` do not resolve in DNS.
- `github.com/seesaw` belongs to an unrelated company (seesaw.it); no Seesaw Learning GitHub organization holding an API or SDK was found.
- Seesaw's help center, section "Rostering" (https://help.seesaw.me/hc/en-us/sections/4525936519309-Rostering) and the articles "Using Clever or ClassLink with Seesaw" (https://help.seesaw.me/hc/en-us/articles/115005962523-Using-Clever-or-ClassLink-with-Seesaw) and "Rostering with ClassLink FAQs" (https://help.seesaw.me/hc/en-us/articles/360038475112) describe data flowing into Seesaw from Clever, ClassLink, Wonde or CSV, as part of the Seesaw District product, once a day. Their content was read from search-engine summaries: seesaw.com and help.seesaw.me answered automated fetches with 403.
- A web search for a Seesaw developer portal or REST API documentation found none from Seesaw itself.

## Not verified

- Whether Seesaw offers a private partner API under contract. If a customer has one, its documentation would be needed before writing a definition.
- The help-center articles were not read in full (403 to automated fetches).

## Free test access

Not applicable: there is no API to test, and Seesaw documents no API access for any kind of account.
