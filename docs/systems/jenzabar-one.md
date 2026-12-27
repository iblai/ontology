# Jenzabar One and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Jenzabar One has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file was written for this system.** Jenzabar publishes no public reference for the Jenzabar One (J1) Web API: no endpoint list, no OpenAPI document, no developer portal. Writing paths would mean guessing them.

## What the customer provides

- **What Jenzabar's help pages give.** The only public statement on how to address the J1 Web API comes from Jenzabar's own Campus Portal help, hosted on customer portals. It explains how to connect the portal to J1 Web: "take your school's J1 Web URL and add the following to the end of the URL: /api", for example `http://AnywhereUniversity.net/J1Web/api`. Source (Jenzabar help hub on a customer portal): https://my.gordon.edu/ics/help/j1/campus%20portal%20features/en/connect-the-campus-portal-to-j1-web.html
- **What the page leaves out.** It names no endpoints and no sign-in method.
- **What a customer would need from Jenzabar.** They would need to obtain the API documentation and credentials from their Jenzabar account team. Third parties would go through Jenzabar's partner programme. Neither process is documented on a public Jenzabar page.

## How sign-in works

Not documented publicly. No Jenzabar page I found states whether the J1 Web API uses Basic authentication, OAuth or a portal session.

## Quirks

- **Customer-hosted.** Each J1 installation sits at its own host and path, e.g. `.../J1Web/api`.
- **Unity Platform is not this API.** Jenzabar Unity Platform is described as a Boomi-based iPaaS with "Centralized API Management" and "Pre-Built Jenzabar One Integrations". It is an integration platform, not a published J1 API reference. Source: https://www.jenzabar.com/product-sheet/jenzabar-unity-platform
- **The public API is for another product.** Jenzabar's announced "public API" is for Campus Marketplace, a separate product. The announcement links no API documentation. Source: https://jenzabar.com/blog/jenzabar-unveils-public-api-for-campus-marketplace

## What was verified and how

- **The `/api` root.** Taken from the Campus Portal help page above (Jenzabar's help content).
- **Unity Platform.** Read on Jenzabar's product sheet above.
- **Campus Marketplace.** Read on Jenzabar's blog post above.
- **No developer portal.** Probes returned:
  - `https://www.jenzabar.com/developers`: 404 (2026-12-26).
  - `developer.jenzabar.com`, `developers.jenzabar.com`, `api.jenzabar.com`: no answer.
- **Searches came up empty.** Web searches for a J1 Web API reference, Swagger or OpenAPI document found no Jenzabar-published one.
- **Third-party pages set aside.** One integration vendor's guide lists paths such as `/api/students/{studentId}`. It is not a Jenzabar source and was not used.

## Not verified

- Any J1 Web API path, parameter, response shape or paging scheme.
- The sign-in method and token lifetime.
- Whether the API is the same across J1 versions, or across on-premises and Jenzabar-hosted deployments.

## Free test access

None public. Access is through a Jenzabar customer institution or Jenzabar's partner programme; neither offers a self-service sandbox that I found.

## Host support needed

Unknown until the sign-in method is documented.

- **If the customer's documentation shows Basic auth or a fixed bearer token,** the host's fixed header fits.
- **If it shows OAuth client credentials,** the host's `client_credentials` grant fits.
- **Either way,** a pick file needs the endpoint reference from a customer or from Jenzabar first.
