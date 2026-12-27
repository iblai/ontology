# Ellucian Banner (through Ethos Integration)

Verified: sources

Banner reaches these tools through the same Ethos Integration gateway as Colleague, with the same sign-in and the same resource names. Only the system of record behind Ethos differs.

## What the customer provides

- **An API key** from an Ethos Integration application that may read these resources from Banner:
  - persons, students, academic-periods, subjects, courses, sections, section-registrations;
  - academic-programs, student-academic-programs, student-grade-point-averages, student-transcript-grades;
  - instructors, admission-applications, sites.
  - Ellucian's SDK says only that you need "an API key from an Ethos Integration application". Source: https://www.github.com/ellucian-developer/integration-sdk-java
- **Where the key is made.** The admin steps (create the application, grant its access to Banner's resources, copy the key) are in Ellucian's login-only documentation. I could not read a public page with the menu path: see "Not verified".
- **The region.** US `https://integrate.elluciancloud.com`; `.ca`, `.ie` and `.com.au` elsewhere. Source: https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/EthosIntegrationUrls.java

## How sign-in works

- **The token trade:** POST `/auth` with `Authorization: Bearer <API key>` and an empty body; the token comes back as raw text. The host uses its `api_key` grant.
- **Lifetime:** 5 minutes by default. Source: https://github.com/ellucianEthos/postman-ethos-integration
- **`expirationMinutes`:** the SDK source shows `/auth` accepting 1–120. Source: https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/client/EthosClient.java

## Quirks

- **Paths, versions, paging and filters** work as for Colleague:
  - `/api/<resource>`;
  - versioned media types in `Accept`;
  - `offset`/`limit` paging with `x-total-count` and `x-max-page-size`;
  - JSON `criteria` filters.
  - Sources: the SDK README and https://raw.githubusercontent.com/ellucian-developer/integration-sdk-java/main/src/main/java/com/ellucian/ethos/integration/client/proxy/EthosProxyClient.java
- **Banner-specific IDs.** The `credentials` type for a Banner ID differs from Colleague's `colleaguePersonId`. Check the type names the tenant returns before filtering by credential.
- **Coverage may differ.** Which resources and versions Banner publishes through Ethos can differ from Colleague's; a resource the application may not read returns an error.

## What was verified and how

- **Sources matched:** sign-in, the `/api/` prefix, all 14 resource names and every suggested criteria field. Sign-in means POST https://integrate.elluciancloud.com/auth with a Bearer API key, an empty body and a raw-text token. They were matched against:
  - Ellucian's public GitHub: ellucian-developer/integration-postman, integration-sdk-java-objects and integration-sdk-java-examples.
  - Unauthenticated probes of the live server.
- **No successful read** was made.

## Not verified

- **No real data.** No call returned data, so response shapes are unchecked.
- **Banner's coverage.** The resource versions Banner serves through Ethos, and Banner-specific credential type names.
- **Rate limits.**
- **The admin-UI path** for creating the application and key (login-only docs).

## Free test access

- **No public sandbox.** Test access is the customer's own test tenant or Ellucian's fee-bearing partner programme. Source: https://www.ellucian.com/assets/en/ellucian-partner-network-faq.pdf
