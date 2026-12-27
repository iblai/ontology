# Oracle PeopleSoft Campus Solutions and ibl.ai: not built yet, and why

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

**Oracle PeopleSoft Campus Solutions has no ready-made tools yet.** The reason is below; nothing here was guessed.

**How it was checked:** Vendor sources only: read from the vendor's public pages; there are no tools to call yet. Details under [What was verified and how](#what-was-verified-and-how).

There is no tile to pick yet, so this page has no screenshot.

**No pick file was written for this system.** Oracle documents that Campus Solutions serves the 1EdTech Edu-API 1.0 through one Integration Broker REST service, and it names the operations it certified. It does not publish the URI templates that service answers on. Without those, every path after `/PSIGW/RESTListeningConnector/<node>/` would be a guess. Until a customer's own system confirms the paths, use the `edu-api` system (see "Host support needed").

## What the customer provides

From Oracle's "Setting Up Edu-API" (Campus Solutions 9.2, PeopleBooks image 36): https://docs.oracle.com/cd/G40826_01/cs92pbr36/eng/cs/lscc/SettingUpEduApi.html

- **Turn the service on.**
  - Go to PeopleTools > Integration Broker > Integration Setup > Service Definitions.
  - Open `SCC_EDUAPI_SERVER_R` (a REST service) and confirm the GET operation `SCC_EDUAPI_SERVER_R_GET.v1` is active.
  - On the Handlers page, check that the `REQUESTHDLR` handler is active.
  - Set up routing: choose "Generate Any-to-Local" if no routing exists yet.
  - `SCC_EDUAPI_SERVER_R_POST.v1` is reserved for future use.
- **Publish it.** Under PeopleTools > Integration Broker > Web Services > Provide Web Services, choose REST Service, select `SCC_EDUAPI_SERVER_R_GET.v1`, then click Next and Finish. Ignore the WADL warning.
- **Create a user.**
  - Under PeopleTools > Security > User Profiles > User Profiles, create a user with the `PeopleSoft User` role.
  - Add `Scc_EduApi_All_Access` for full access, or `Scc_EduApi_Get` for GET only, scoped to an organization.
  - Row security comes from permission list `HCCPCSSA7000` (all) or `HCCPCSSA7002` (organization-specific) and from the `SCC_EDUAPI_AUTH` tree.
- **Set page limits.** Go to Set Up SACR > System Administration > Integrations > Configure Integrations, section "Campus Community - EduApi", and set the Default Limit (e.g. 100) and Maximum Limit (e.g. 1000).
- **Hand over** to us:
  - The gateway address, `https://<machine>:<port>/PSIGW/RESTListeningConnector/<defaultlocalnode>`. Oracle documents this format in PeopleTools "Defining REST Base URLs": https://docs.oracle.com/cd/G10809_01/pt861pbr4/eng/pt/tibr/DefiningRestBaseUrls.html
  - The user's credentials, or OAuth client credentials (see below).
  - The URI templates of `SCC_EDUAPI_SERVER_R_GET.v1` as configured in their system.

## How sign-in works

The security level is set per REST service operation, in "Req Verification" on the Service Operations page. PeopleTools 8.59 "Managing Provider REST Service Operations" lists the options: None (the default), SSL, Basic Authentication, Basic Authentication and SSL, OAuth2 Authentication, OAuth2 Authentication and SSL, PeopleSoft Token, and PeopleSoft Token and SSL. Source: https://docs.oracle.com/cd/F86650_01/pt859pbr5/eng/pt/tibr/ManagingProviderRESTServiceOperations-627ffd.html

How these fit the host:

- **Basic Authentication** fits the host's fixed header, `Authorization: Basic <base64 user:password>`.
- **OAuth2** in PeopleTools uses an external authorization server. If that server issues client-credentials tokens, it would fit the host's `client_credentials` grant. That is unconfirmed: see "Not verified".

## Quirks

- **Customer-configured, customer-hosted.**
  - The node name, port and routing alias differ in every installation.
  - PeopleTools docs spell the connector both `RestListeningConnector` (in the format) and `RESTListeningConnector` (in the example).
- **One operation serves the whole spec.** A single service operation, `SCC_EDUAPI_SERVER_R_GET.v1`, carries every Edu-API GET. How Edu-API resource paths map onto its URI templates is not published.
- **Row security limits the data.** Which records come back depends on the user's Edu-API organization security (`SCC_EDUAPI_AUTH` tree), not only on the endpoint called.
- **Certified operations.** Oracle's list of certified endpoints names 47 operations: persons, staff and students, education/course/component/collection templates and offerings, academic sessions, organizations and enrollments. Oracle also says Campus Solutions "supports all the endpoints listed in the Edu-API specification as required". Source: https://docs.oracle.com/cd/G40826_01/cs92pbr36/eng/cs/lscc/EduApiCertifiedEndpoints.html

## What was verified and how

All from reading primary sources; nothing was called live.

- **Service and setup.** The service name, operation name, roles, permission lists and setup steps come from Oracle's "Setting Up Edu-API": https://docs.oracle.com/cd/G40826_01/cs92pbr36/eng/cs/lscc/SettingUpEduApi.html
- **GET only.** `SCC_EDUAPI_SERVER_R_GET.v1` supports GET, per Oracle's "Edu-API Scope": https://docs.oracle.com/en/applications/peoplesoft/campus-solutions/9.2.038/campus-community-fundamentals/edu-api-scope.html
- **Certified operations.** The 47 operation names come from Oracle's "Edu-API Certified Endpoints": https://docs.oracle.com/cd/G40826_01/cs92pbr36/eng/cs/lscc/EduApiCertifiedEndpoints.html
- **Certification.** 1EdTech certifies Campus Solutions v9.2.35 as "Edu-API v1.0 Education Service Provider - REST", dated June 13, 2025, registration IMST1oe2025W1: https://site.imsglobal.org/certifications/oracle-corporation/oracle-peoplesoft-campus-solutions
- **Gateway address.** The REST base URL format comes from PeopleTools 8.61 "Defining REST Base URLs": https://docs.oracle.com/cd/G10809_01/pt861pbr4/eng/pt/tibr/DefiningRestBaseUrls.html
- **Security options.** The list of options comes from PeopleTools 8.59 "Managing Provider REST Service Operations": https://docs.oracle.com/cd/F86650_01/pt859pbr5/eng/pt/tibr/ManagingProviderRESTServiceOperations-627ffd.html
- **What Oracle does not publish.** No Oracle page I found, in Campus Solutions or PeopleTools, gives the URI templates for `SCC_EDUAPI_SERVER_R_GET.v1`. Oracle's "Delivered REST API Endpoints" pages cover HCM, FSCM and common endpoints, not Campus Solutions.

## Not verified

- **The URL path** after the node and routing alias, and whether it follows the Edu-API paths (`/persons`, `/courseOfferings/{id}`, …) with or without the spec's `/1edtech/eduapi/base/v1p0` base.
- **Query parameters:** whether `limit`, `offset`, `filter`, `sort` and `fields` behave as the Edu-API spec says.
- **OAuth2 in PeopleTools:**
  - Which authorization server it uses. A search summary named Oracle IDCS; I did not read that on a page.
  - Whether that server offers client credentials.
- **No live call was made.** No Campus Solutions system is reachable without a customer login.

## Free test access

None that is public.

- PeopleSoft runs on the customer's own infrastructure or cloud.
- Oracle distributes PeopleSoft Update Images (PUM) to licensed customers through My Oracle Support, which needs a support login.
- 1EdTech conformance testing is for members.

## Host support needed

None for sign-in: Basic Authentication fits the fixed header. What is missing is documentation, not host support.

- **Meanwhile:** a customer can try the existing `edu-api` system with their gateway address as the base URL, but only if:
  - their Edu-API operation is set to OAuth2 with a client-credentials token server, because `edu-api` signs in with OAuth `client_credentials`, not Basic;
  - their URI templates follow the Edu-API paths.
- **To write this pick file:** obtain the URI templates from one real Campus Solutions system, e.g. its Integration Broker service operation page. A Basic-header variant of the Edu-API tools could then be added.
