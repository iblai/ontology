# Siemens Teamcenter and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Siemens Teamcenter has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

Not built: no pick file. Siemens publishes no Teamcenter PLM REST reference readable without a Siemens customer login, so no path or sign-in could be confirmed from a Siemens page, as the brief requires.

## What the customer provides

Nothing yet. A future definition would need the Teamcenter web tier address (or the Active Workspace gateway) and an account; which sign-in those take could not be confirmed.

## How sign-in works

Not confirmed from a Siemens source. Teamcenter's client APIs are its SOA services (Siemens' Teamcenter blog lists full API references for ITK and SOA services as part of the documentation, https://blogs.sw.siemens.com/teamcenter/teamcenter-documentation-home/, seen in a search result); whether a site's SOA-over-HTTP/JSON calls take a single header, or only a session established by a log-in call, could not be read on a Siemens page. If it is a log-in call that returns a session cookie, the host does not support it.

## Quirks

- Siemens' developer catalog lists only two Teamcenter entries with public material: the **Teamcenter (X) Product Cost Management REST API** (https://developer.siemens.com/tcpcm/overview.html), a separate product for cost calculation, not the PLM data in Teamcenter, and the Mendix **Teamcenter Connector** module (https://developer.siemens.com/apis.html?tag=PLM, read 2026-12-26).
- A third-party integration guide says calls through the Active Workspace gateway need an extra XSRF token; that is not a vendor source and was not relied on.

## What was verified and how

- `https://docs.plm.automation.siemens.com/data_services/resources/tc/12/tcrefs/custom/en_US/services_reference/Help.html` (Siemens' Teamcenter 12 services reference) redirects (301) to `scredirect.docs.sws.siemens.com`, which sends the reader to the Siemens customer portal `https://customer.sw.siemens.com/`, and the fetch ended in a 403 (2026-12-26). The reference is not readable without a Siemens account.
- `https://developer.siemens.com/apis.html?tag=PLM` was read: no Teamcenter PLM REST reference or OpenAPI document is offered there.
- No live call was made.

## Not verified

Everything about Teamcenter's paths, parameters and sign-in.

## Free test access

None found. Teamcenter documentation and downloads sit behind Siemens Support Center sign-in (https://support.sw.siemens.com); a customer or partner account would be needed to read the reference, and a Teamcenter system to test against.

## Host support needed

1. Unknown until the reference can be read. If Teamcenter's web services need a session log-in call returning a cookie, the host would need a session sign-in: a log-in request with the user's name and password, its session cookie (and any XSRF token) sent on later calls.
2. A customer with Siemens Support Center access could share the Teamcenter REST/SOA reference for their version; a definition could then be written from it.
