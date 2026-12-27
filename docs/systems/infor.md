# Infor CloudSuite (ION API Gateway) and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Infor CloudSuite (ION API Gateway) has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

Not built: no pick file. The ION API Gateway's backend sign-in does not fit any sign-in the host has, and the CloudSuite business APIs an agent would call are published per tenant inside the customer's ION API catalog, not on a public page. See "Host support needed".

## What the customer provides

- **An authorized app of type Backend Service** registered in the tenant's ION API Gateway, and **a service account** made for it in Infor Ming.le (Infor OS portal), downloaded together as an **`.ionapi` file**. The file holds `ci` (client ID), `cs` (client secret), `saak` (service account access key), `sask` (service account secret key), `pu` (the sign-in server's address), `ot` (the token path appended to `pu`), `or` (the revoke path) and `iu` (the gateway's address for API calls). Sources: Infor's "Working with the ION API download file", https://docs.infor.com/crm/10.1/en-us/webclient/upi1639111995644.html (as quoted in a search result: "The Access Token URL is a concatenation of values pu + ot, the Client ID is value ci and the Client Secret is cs, the Username is ... saak and the Password is ... sask"), and Infor's ION API Gateway administration guide, https://docs.infor.com/ionapi/2021-x/en-us/ionapiag_cloud/default.html (not opened: it needs JavaScript).
- **The API paths** for the CloudSuite product the tenant runs (M3, LN, CloudSuite Industrial / SyteLine and others each expose their own APIs through the gateway), read from the tenant's ION API catalog.

## How sign-in works

- **OAuth 2.0 resource owner password grant, with client authentication.** Infor's own SDK (Infor's `infor-cloud` GitHub organisation) signs a backend service in with `PasswordCredentialsToken(<Service Account AccessKey>, <Service Account SecretKey>)` on an OAuth client configured with the app's client ID and secret and `TokenURL: <pu> + <ot>`: https://github.com/infor-cloud/ion-api-sdk/blob/master/GolangBackendOAuth2/README.md and `GolangBackendOAuth2/src/infor.com/sample/BackendOAuth2.go`. The token request therefore carries four values: `username` (saak), `password` (sask), and the client's `client_id` and `client_secret`.
- **What the host's `password` grant sends** (`lib/host/oauth.ts`, `requestToken`): `grant_type=password`, `username` = the client ID field and `password` = the secret field, with **no client ID or secret** ("The client's ID and secret are the resource owner's name and password: no client header"). So the host can send the service account's keys or the client's credentials, never both. That does not match Infor's grant.
- The SDK notes that a refresh token, when the token answer carries one, can get a new access token "without requiring the service account credentials". The host's `refresh_token` grant sends the client ID and secret with a refresh token, so in principle a customer could do the first password grant by hand and paste the refresh token. Whether ION's answer to a backend password grant includes a refresh token, and how long one lasts, was not confirmed on an Infor page, so this was not offered.

## Quirks

- Each tenant has its own addresses (`pu`, `iu`, a tenant ID in the path such as `/TENANT_PRD/`), so a definition would have `baseUrl` `""` and an example.
- API calls go to the gateway at `iu`/`<tenant>/<product prefix>/...`; the product prefixes (e.g. `M3`, `LN`, `CSI`) and paths come from the tenant's catalog.

## What was verified and how

- The `.ionapi` field meanings and the password grant with client credentials, from Infor's documentation (via search-result quotes) and Infor's own SDK sources on GitHub (read in full).
- The host's password grant, from `lib/host/oauth.ts` in this repository.
- **No business API path was confirmed on a public Infor page** for this note; none was looked up in depth once the sign-in was found not to fit.
- No live call was made.

## Not verified

- Whether ION issues refresh tokens to a backend-service password grant, and their lifetime.
- Which CloudSuite APIs (M3 MI transactions, LN business object REST APIs, CloudSuite Industrial IDO REST) have public reference pages that could be used for tools.

## Free test access

None found. Infor's developer portal (https://developer.infor.com) has guides for calling ION APIs; using them needs an Infor OS tenant from a customer or partner. No free developer tenant was found on Infor's pages; not checked further.

## Host support needed

1. **A password grant that also authenticates the client**: send `client_id` and `client_secret` (in the form or a Basic header, by `clientAuth`) together with `username` and `password`. That takes four secrets, or two IDs and two secrets, where the form has one ID and one secret today. With it, Infor's `.ionapi` file maps field for field: token URL `pu + ot`, client ID `ci`, client secret `cs`, username `saak`, password `sask`.
2. Then a definition per CloudSuite product, from that product's API reference, which is mostly published inside the tenant's ION API catalog.
