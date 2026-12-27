# PowerSchool SIS

Verified: sources

**No pick file has been written for `powerschool-sis`.** PowerSchool does not publish its SIS REST API reference publicly. It sits on PowerSource, PowerSchool's customer portal (https://support.powerschool.com/developer/ redirects to a sign-in page), and only a district's PowerSchool technical contact can open it. PowerSchool has no public GitHub repositories (https://github.com/PowerSchool lists none) and publishes no OpenAPI document. The pages that turn up in search for `/ws/v1/...` paths and `/oauth/access_token` are third-party reconstructions (apis.io, Jentic, community posts, client libraries). Under this library's rule (only the vendor's own docs, its own GitHub or an official spec), none of them can confirm a path, a parameter or the token request. A pick file built from them would be a guess.

## What the customer provides

Not verified from a PowerSchool source. Partner documentation (not PowerSchool's own) describes the usual route like this: a district installs a plugin (a `plugin.xml` declaring OAuth and the fields it may read) under System > System Settings > Plugin Management Configuration. Once the plugin is enabled, PowerSchool shows its client ID and secret. Before relying on this, have a district technical contact download PowerSchool's own API documentation from PowerSource.

## How sign-in works

Not verified from a PowerSchool source. Secondary sources agree on an OAuth 2.0 client-credentials grant: POST to `https://<district server>/oauth/access_token`, with the client ID and secret in a Basic header, `grant_type=client_credentials` in the body, and a bearer token in the answer. The host could express that as `grant: client_credentials, clientAuth: basic`, so the blocker is the missing primary source, not host support.

## Quirks

Not documented from a primary source. What a plugin may read is limited to the fields declared in its `access_request`, which makes the readable data per-district and per-plugin. This comes from secondary sources.

## What was verified and how

- https://support.powerschool.com/developer/ answers by redirecting to `login.action`, PowerSource's sign-in page (checked 2026-12-26).
- The GitHub API reports 0 public repositories for the `PowerSchool` organization (checked 2026-12-26).
- Google's Classroom SIS guide (https://support.google.com/edu/classroom/answer/9356588) says PowerSchool's OneRoster 1.1 route runs through PowerSchool's paid "Universal Connector" plugin. That plugin is set up with an 18-digit Opportunity ID, and the guide gives the host URL `https://sis.powerschool.com/api/ims/oneroster/v1p1`. This is Google's documentation, not PowerSchool's, and it names no token URL.
- Microsoft's OneRoster provider list for School Data Sync does not list PowerSchool (https://learn.microsoft.com/en-us/schooldatasync/oneroster-provider-overview).
- **No live read was made.**

## Not verified

All of the following: every `/ws/v1` path and its parameters, paging (`page`/`pagesize`), the token URL and client-auth placement, rate limits, the OneRoster (Universal Connector) token endpoint and scopes, and the admin-UI steps.

## Free test access

None found. PowerSchool offers no public sandbox. Secondary sources say partners get a non-production instance from a district or through PowerSchool's partner program.

## What would unblock it

Either of these:

1. A PowerSchool district technical contact exports the PowerSchool API reference from PowerSource. The `/ws/v1` endpoints can then be written as `extra` entries, each line checked against that document.
2. The customer uses PowerSchool's OneRoster route, the Universal Connector. They supply its documented base URL, token URL and scopes, and the system is read through the existing `oneroster` pick (OneRoster 1.2) or a 1.1 equivalent.

## Host support needed

None identified. As far as secondary sources describe it, the sign-in is client credentials with Basic auth, which the host already supports.
