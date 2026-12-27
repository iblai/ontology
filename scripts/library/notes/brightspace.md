# D2L Brightspace

Verified: sources

## What the customer provides

- **The Brightspace site's address**, e.g. `https://school.brightspace.com`.
- **An OAuth 2.0 app registered by a Brightspace admin**, under Manage Extensibility > OAuth 2.0 > Register an app. Source: https://docs.valence.desire2learn.com/basic/oauth2.html
  - **Grant:** Authorization Code.
  - **Redirect URI:** a valid one, e.g. the one used to get the first refresh token.
  - **Scopes:** space-separated `<group>:<resource>:<action>`, e.g. `users:userdata:read`. `core:*:*` is a fallback scope that must be registered and requested explicitly.
  - **Access token lifetime:** chosen at registration.
  - **"Enable refresh tokens":** must be ticked.
  - **Agreement:** accept the Non-Commercial Developer Agreement.
- **A refresh token.** A dedicated service user signs in once through the authorization code flow with those scopes. The client ID, client secret and resulting refresh token are handed to us.

## How sign-in works

- **The token request:** OAuth 2.0 refresh-token grant at `https://auth.brightspace.com/core/connect/token`, client ID and secret in the form body.
- **Access token lifetime:** set at registration, between 1,800 and 72,000 seconds.
- **Refresh tokens rotate.** Each renewal exchanges "a single-use, unexpired refresh token" for a new access and refresh pair. The host must keep the new refresh token every time; reusing an old one fails. Source: https://docs.valence.desire2learn.com/basic/oauth2.html
- **Refresh token lifetime** is not given in D2L's reference; community posts say weeks. Source: https://community.d2l.com/brightspace/kb/articles/1196-how-to-obtain-an-oauth-2-0-refresh-token
- **Client-credentials grant not used.** D2L also offers one, with a signed JWT assertion and a JWKS URL. The host does not sign JWT assertions, so that grant is not used.

## Quirks

- **API versions in the path.** Each product (`lp`, `le`) has its own version in the path. `GET /d2l/api/versions/` lists what the site serves, and clients should check before calling. Source: https://docs.valence.desire2learn.com/basic/conventions.html
- **Paging takes two forms.** Source: https://docs.valence.desire2learn.com/basic/apicall.html
  - `PagedResultSet` returns `PagingInfo.Bookmark` and `HasMoreItems`; pass `bookmark` back for the next page.
  - `ObjectListPage`, as in the paged classlist, gives a `Next` URL.
- **Rate limiting** is a token bucket. Over the limit the site answers 429. Headers: `X-Rate-Limit-Remaining`, `X-Request-Cost`, `X-Rate-Limit-Reset`, `Retry-After`. Without them, rate limiting is off for that site (same page).

## What was verified and how

- **Routes:** all 13 routes and their parameters matched D2L's published reference (docs.valence.desire2learn.com).
- **Token endpoint:** the live token endpoint rejected a junk client ID as expected.
- **No successful read** was made.

## Not verified

- **No real data.** No call returned data, so response shapes and the version numbers a given site serves are unchecked.
- **Refresh token lifetime.** Not stated by D2L.

## Free test access

- **No public sandbox.** D2L provides test servers through its partner programme. Sources:
  - https://docs.valence.desire2learn.com/tools/index.html
  - https://www.d2l.com/partners/
- **Otherwise,** a customer's own test site is the realistic path.
