# EAB Navigate360 and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**EAB Navigate360 has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

No pick file was written: EAB publishes no API documentation that can be read without a customer login, so no path, parameter or sign-in method could be confirmed from a primary source.

## What the customer provides

Not confirmed. EAB says institutions can extract Navigate360 data through APIs and a bulk export (as reported by a search engine's extract of eab.com pages), but the credentials and the API's reference are arranged between the institution and its EAB partner contact. A customer who wants this definition should ask EAB for the API reference (ideally an OpenAPI document), the base address, and how a server-to-server client is issued credentials.

## How sign-in works

Not confirmed.

## Quirks

Not known.

## What was verified and how

- https://eab.com/navigate (EAB's product page) answered 403 to an automated request; searches for an EAB developer portal, API reference or OpenAPI document for Navigate360 on EAB's own domains found none (searched December 26, 2026).
- Pages that describe Navigate360's API in any detail were third-party pages, including ibl.ai's own connector page, which is not a primary source and was not used.
- No live read was made.

## Not verified

Everything about the API: base address, paths, parameters, paging, rate limits, authentication.

## Free test access

None found. EAB does not advertise a developer sandbox.

## Host support needed

Unknown until the API's sign-in method is known.
