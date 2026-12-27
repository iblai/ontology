# Fiserv Banking Hub

Verified: sources

**No pick file has been written for `fiserv`.** Fiserv documents Banking Hub on its Developer Studio portal, https://developer.fiserv.com/product/BankingHub, a single-page application that loads its content through the portal's own GraphQL calls. On 2026-12-26 a plain fetch received only the application shell, and in a real browser the page stayed on "Loading..." after the cookie choice (non-essential cookies declined), with a bot-detection script loaded (`stormcaster.js`). Per this library's rules nothing was done to get past it. Fiserv's GitHub organisation (https://github.com/Fiserv) holds Commerce Hub, Tap to Pay and Developer Studio support repositories, but no Banking Hub API document. So no path, parameter or sign-in for Banking Hub could be confirmed from a Fiserv source.

## What the customer provides

Not verified from a Fiserv source. Third-party write-ups describe an app's API key and secret and an organisation ID from a Fiserv developer workspace; this is not confirmed.

## How sign-in works

Not verified from a Fiserv source. Third-party write-ups (not usable under this library's rules) describe a client-credentials token request with the key and secret in a Basic header to a path under `/fts-apim/oauth2/`, then calls carrying the bearer token plus an `EfxHeader` JSON header with the organisation ID and a per-call transaction ID. If Fiserv's own pages confirm that, the token part fits the host's `client_credentials` grant with `clientAuth: "basic"`; but a per-call transaction ID that must change on every request does not fit a fixed second header, and would need checking (a fixed `EfxHeader` value entered once might or might not be accepted).

## Quirks

Not documented from a primary source.

## What was verified and how

- `https://developer.fiserv.com/product/BankingHub` answered with the portal's application shell only (plain fetch, 2026-12-26).
- The same page in a browser did not render past "Loading..." (2026-12-26); its network log showed only the portal's GraphQL and analytics calls.
- GitHub API: the `Fiserv` organisation's 17 public repositories include no Banking Hub specification (checked 2026-12-26).
- **No live API call was made.**

## Not verified

Everything: base URLs, token path, client auth placement, the `EfxHeader` format, every endpoint and parameter.

## Free test access

Not confirmed from a Fiserv page. Developer Studio offers sign-up for developer workspaces; whether Banking Hub sandbox access is free could not be read.

## What would unblock it

Someone signed in to developer.fiserv.com exports the Banking Hub OpenAPI documents (the portal's API explorer normally offers a download) and the authentication page. The endpoints can then be picked as usual and the sign-in checked against the host: in particular whether `EfxHeader` may be a fixed value.

## Host support needed

Possibly: a second header that carries a generated per-call value (a fresh transaction ID in a JSON header), if Fiserv requires one.
