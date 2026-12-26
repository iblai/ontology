# Ellucian Colleague (through Ethos Integration)

Verified: sources

## What the customer provides

- **An API key** from an Ethos Integration application. That application must be allowed to read these resources from Colleague:
  - persons, students, academic-periods, subjects, courses, sections, section-registrations;
  - academic-programs, student-academic-programs, student-grade-point-averages, student-transcript-grades;
  - instructors, admission-applications, sites.
  - Ellucian's SDK says only that you need "an API key from an Ethos Integration application" and points to Ellucian's documentation for creating one. Source: https://www.github.com/ellucian-developer/integration-sdk-java
- **Where the key is made.** Ellucian's admin-UI steps are in its login-only documentation (Ellucian Customer Center / Ethos Integration). The app is created there, granted access to the resources, and its key copied. I could not read a public vendor page with the exact menu path: see "Not verified".
- **The region.** US tenants use `https://integrate.elluciancloud.com`; Canada `.ca`, Europe `.ie`, Australia `.com.au`. Source: https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/EthosIntegrationUrls.java

## How sign-in works

- **Trading the key for a token:**
  - POST `/auth` with `Authorization: Bearer <API key>` and an empty body.
  - The answer is the token as raw text, a JWT.
  - The host does this with its `api_key` grant and sends the token as a bearer on each call.
- **Token lifetime:**
  - "The JWT Access token expires after 5 minutes." Source: https://github.com/ellucianEthos/postman-ethos-integration
  - Ellucian's SDK source shows `/auth` also accepts `expirationMinutes` from 1 to 120. Source: https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/client/EthosClient.java
  - The host calls `/auth` without it and renews around the 5-minute default.

## Quirks

- **Resource paths:** `/api/<resource>`.
- **Versions** are chosen by the `Accept` header, e.g. `application/vnd.hedtech.integration.v16.1.0+json`. Ellucian's SDK sends plain `application/json` when no version is asked for. Sources:
  - https://www.github.com/ellucian-developer/integration-sdk-java
  - https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/client/proxy/EthosProxyClient.java
- **Paging and headers:**
  - Pages are set by `offset` and `limit`.
  - Responses carry `x-total-count`, `x-max-page-size`, `x-media-type` and `x-content-restricted`.
  - The SDK assumes 500 when `x-max-page-size` is missing.
  - Source: the EthosProxyClient source above.
- **Filters:** use `criteria`, a JSON object whose shape depends on the resource, e.g. `{"names":[{"lastName":"Rivera"}]}`.
- **Large reads time out.** Fetching every page in one call can time out (SDK README above).
- **IDs are GUIDs.** Colleague's own IDs, such as `colleaguePersonId`, are found through `credentials` criteria on `persons`.

## What was verified and how

- **Sources matched:** sign-in, the `/api/` prefix, all 14 resource names and every suggested criteria field. Sign-in means POST https://integrate.elluciancloud.com/auth with a Bearer API key, an empty body and a raw-text token. They were matched against:
  - Ellucian's public GitHub: ellucian-developer/integration-postman, integration-sdk-java-objects and integration-sdk-java-examples.
  - Unauthenticated probes of the live server.
- **No successful read** was made.

## Not verified

- **No real data.** No call returned data, so response shapes, and which resource versions this Colleague tenant serves, are unchecked.
- **Unversioned requests.** Which version the server returns when `Accept` names none.
- **Rate limits.** Not found on a public page.
- **The admin-UI path** to create the application and key, because Ellucian's docs require a login.

## Free test access

- **No public sandbox.** Test access is a customer's own test tenant or Ellucian's partner programme. In the Partner Network "Build" track, environment provisioning is one step of a signed, fee-bearing agreement. Source: https://www.ellucian.com/assets/en/ellucian-partner-network-faq.pdf
