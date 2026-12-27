# Ready-made systems

<!-- Built by scripts/system-docs.mjs: edit lib/library, scripts/library/notes or this script. -->

Each system below is a set of MCP tools the console adds from a tile. Its page says which tools, what the customer provides, how the server signs in, how it was checked and what has not been checked.

**Verified** says how far each was checked, from the `Verified:` line of its notes: *Live, every tool* (every tool answered from a live system), *Live, partly* (some did), *Vendor sources only* (built from the vendor's documents, no live data yet).

| System | Tools | Verified | Checked against |
| --- | --- | --- | --- |
| [Accela Civic Platform](accela.md) | none yet | Vendor sources only | The three sign-in pages linked above were read (2026-12-26); the token endpoint, parameters, header and no-`Bearer` samples are quoted from them. |
| [Anthology Reach](anthology-reach.md) | 13 | Vendor sources only | That Reach data sits in Dataverse and is read through the Dataverse Web API with an Azure (Entra) application: Anthology's own Reach deployment page (https://he |
| [athenahealth athenaOne](athenahealth.md) | 16 | Vendor sources only | The definition sends `Accept: application/fhir+json` as a fixed header on every tool; athenahealth's answer to it with a token was not tested. |
| [Autodesk Fusion](autodesk-fusion.md) | 13 | Vendor sources only | **Source**: all 13 tools are cut from Autodesk's own OpenAPI 3 document for Data Management in its `autodesk-platform-services` GitHub organisation, https://raw |
| [AVEVA PI System](aveva-pi.md) | 14 | Vendor sources only | **Every path and parameter** was read on AVEVA's PI Web API Reference at docs.aveva.com. Its pages render with JavaScript, so their text was read from the same  |
| [Benchling](benchling.md) | 16 | Vendor sources only | **Every path and query parameter** comes from Benchling's own v3 OpenAPI document, https://docs.benchling.com/openapi/benchling-api.yaml (read 2026-12-26), and  |
| [Blackboard Learn](blackboard.md) | 15 | Vendor sources only | **Built from Anthology's published Swagger document**, the source the pick file names: https://developer.anthology.com/portal/docs/apis/learn-swagger.json. |
| [D2L Brightspace](brightspace.md) | 13 | Vendor sources only | **Routes:** all 13 routes and their parameters matched D2L's published reference (docs.valence.desire2learn.com). |
| [Canvas LMS](canvas.md) | 16 | Vendor sources only | **Built from Instructure's own OpenAPI document**, the source the pick file names: https://instructure.instructure.com/doc/openapi/canvas.openapi.yaml. |
| [ClassLink Roster Server](classlink.md) | 15 | Vendor sources only | Proxy base URL, bearer token from the console, token never expires: ClassLink "Accessing Data" (archived link above). |
| [Clever](clever.md) | 14 | Live, every tool | **All 14 tools returned 200** against Clever's live API, using the public demo token Clever documents. |
| [ClinicalTrials.gov](clinicaltrials-gov.md) | 9 | Live, every tool | **Source:** every tool is cut from the vendor's own OpenAPI 3.0.3 document, https://clinicaltrials.gov/api/oas/v2 (version 2.0.5). The document holds nine opera |
| [Confluence Cloud](confluence.md) | 15 | Vendor sources only | **Every path and query parameter** comes from Atlassian's own documents: REST v2, https://dac-static.atlassian.com/cloud/confluence/openapi-v2.v3.json (its serv |
| [CrowdStrike Falcon](crowdstrike-falcon.md) | 15 | Vendor sources only | **No public OpenAPI document.** CrowdStrike's Swagger is behind the Falcon console login, and the `specs/` folder of CrowdStrike's gofalcon repository holds no  |
| [Databricks](databricks.md) | 16 | Vendor sources only | **No published OpenAPI document was found.** Databricks' REST reference (https://docs.databricks.com/api/workspace/introduction) is a rendered site with no down |
| [DocuSign eSignature](docusign.md) | 13 | Vendor sources only | **Every path and query parameter** comes from DocuSign's published OpenAPI (Swagger 2) document, https://raw.githubusercontent.com/docusign/OpenAPI-Specificatio |
| [EAB Navigate360](eab-navigate.md) | none yet | Vendor sources only | https://eab.com/navigate (EAB's product page) answered 403 to an automated request; searches for an EAB developer portal, API reference or OpenAPI document for  |
| [1EdTech Edu-API](edu-api.md) | 15 | Vendor sources only | **15 endpoints pass the builder's check** against the public 1EdTech document, https://purl.imsglobal.org/spec/eduapi/v1p0/schema/openapi/eduapi_v1p0_openapi3.j |
| [Elastic Security](elastic-security.md) | 14 | Vendor sources only | **All 14 operations, paths and query parameters** come from Elastic's own Kibana OpenAPI document in its repository, https://raw.githubusercontent.com/elastic/k |
| [Ellucian Banner](ellucian-banner.md) | 18 | Vendor sources only | **Sources matched:** sign-in, the `/api/` prefix, all 14 resource names and every suggested criteria field. Sign-in means POST https://integrate.elluciancloud.c |
| [Ellucian Colleague](ellucian-colleague.md) | 18 | Vendor sources only | **Sources matched:** sign-in, the `/api/` prefix, all 14 resource names and every suggested criteria field. Sign-in means POST https://integrate.elluciancloud.c |
| [Epic](epic.md) | 16 | Vendor sources only | Sign-in facts: Epic's OAuth 2.0 specification page, https://fhir.epic.com/Documentation?docId=oauth2 , fetched 2026-12-26 (the quotes above). |
| [Epicor Kinetic](epicor-kinetic.md) | none yet | Vendor sources only | Searched Epicor's own sites (epicor.com) for public REST v2 reference material: none found beyond the product page above, which answered 403 to an automated fet |
| [Esri ArcGIS](esri-arcgis.md) | 9 | Live, partly | **No OpenAPI document.** Esri publishes the REST API as reference pages, so every tool is an `extra` entry checked against them: |
| [Everlaw](everlaw.md) | 13 | Vendor sources only | **Source:** all 13 tools are cut from Everlaw's own OpenAPI document, https://api.everlaw.com/docs/everlaw-openapi.yaml , which the docs page https://api.everla |
| [FactSet](factset.md) | 13 | Vendor sources only | **Every path and query parameter** comes from FactSet's own OpenAPI documents in its GitHub organisation, read 2026-12-26: |
| [HL7 FHIR R4](fhir.md) | 15 | Live, every tool | **No vendor OpenAPI document.** HL7 publishes the R4 search parameters as a machine-readable bundle, https://hl7.org/fhir/R4/search-parameters.json . Every quer |
| [Fiserv Banking Hub](fiserv.md) | none yet | Vendor sources only | `https://developer.fiserv.com/product/BankingHub` answered with the portal's application shell only (plain fetch, 2026-12-26). |
| [GitHub](github.md) | 18 | Live, partly | **Every path and query parameter** comes from GitHub's own OpenAPI description, https://raw.githubusercontent.com/github/rest-api-description/main/descriptions/ |
| [Google Classroom](google-classroom.md) | 16 | Vendor sources only | **Built from Google's Discovery document**, the source the pick file names: https://classroom.googleapis.com/$discovery/rest?version=v1. |
| [Granicus govDelivery](granicus.md) | 10 | Vendor sources only | **No OpenAPI document.** All 10 tools are hand-written, each checked against its Granicus reference page under https://developers.govdelivery.com/api/comm_cloud |
| [Gusto](gusto.md) | 15 | Vendor sources only | Gusto publishes no public OpenAPI document for the whole API (its partner spec repository is private), so all 15 tools are hand-written `extra` entries. |
| [Handshake](handshake.md) | none yet | Vendor sources only | Handshake's API developer portal is at https://edu-api.joinhandshake.com:444/. It answered 200 with a JavaScript application (a Boomi API Gateway developer port |
| [HubSpot CRM](hubspot.md) | 14 | Vendor sources only | **Every path and query parameter** comes from HubSpot's own OpenAPI documents, listed by HubSpot's spec catalog https://api.hubspot.com/public/api/spec/v1/specs |
| [IBM Maximo](ibm-maximo.md) | 12 | Vendor sources only | **Paths, parameters and sign-in** were read on IBM's own pages: |
| [iManage Work](imanage.md) | none yet | Vendor sources only | help.imanage.com redirects to its restricted page; GitHub has no `iManage` organization (API answered Not Found); the Power Platform connector's swagger (host ` |
| [Infinite Campus](infinite-campus.md) | 15 | Vendor sources only | **Paths, query parameters and operation names:** the official 1EdTech document https://purl.imsglobal.org/spec/or/v1p2/schema/openapi/onerosterv1p2rostersservic |
| [Infor CloudSuite (ION API Gateway)](infor.md) | none yet | Vendor sources only | The `.ionapi` field meanings and the password grant with client credentials, from Infor's documentation (via search-result quotes) and Infor's own SDK sources o |
| [Ironclad](ironclad.md) | 14 | Vendor sources only | **Source:** all 14 tools are cut from Ironclad's own OpenAPI document, https://developer.ironcladapp.com/openapi/ironclad-public-api.json , listed at https://de |
| [Jack Henry Banno](jack-henry.md) | 12 | Vendor sources only | **Every path and query parameter** comes from Jack Henry's own OpenAPI documents on jackhenry.dev (the pages' Swagger viewers load them), read 2026-12-26: |
| [Jenzabar One](jenzabar-one.md) | none yet | Vendor sources only | **The `/api` root.** Taken from the Campus Portal help page above (Jenzabar's help content). |
| [Jira Cloud](jira.md) | 18 | Live, partly | **Every path and query parameter** comes from Atlassian's own OpenAPI document, https://developer.atlassian.com/cloud/jira/platform/swagger-v3.v3.json, and `nod |
| [Mailchimp](mailchimp.md) | 16 | Vendor sources only | **All 16 operations, paths, parameters and enums** come from Mailchimp's own spec, https://raw.githubusercontent.com/mailchimp/mailchimp-client-lib-codegen/main |
| [Medidata Rave EDC](medidata-rave.md) | 13 | Live, partly | **Medidata's own API reference (learn.medidata.com, "Rave Web Services" bundle) is behind a Medidata sign-in**: `https://learn.medidata.com/en-US/bundle/rave-we |
| [MEDITECH Expanse](meditech.md) | none yet | Vendor sources only | https://ehr.meditech.com/ehr-solutions/how-to-work-in-the-greenfield-workspace read 2026-12-26 (quotes above). |
| [Microsoft Defender & Sentinel](microsoft-security.md) | 9 | Vendor sources only | **All 9 operations, paths and query parameters** come from Microsoft's Graph OpenAPI document for the security area, https://raw.githubusercontent.com/microsoft |
| [Microsoft Sentinel](microsoft-sentinel.md) | 15 | Vendor sources only | **Every path, method and query parameter** comes from Microsoft's spec in its own repository, https://raw.githubusercontent.com/Azure/azure-rest-api-specs/main/ |
| [Moodle](moodle.md) | 13 | Live, every tool | Token, function and format are read only from GET/POST parameters, never a header: `public/webservice/rest/locallib.php`, https://github.com/moodle/moodle/blob/ |
| [nCino](ncino.md) | none yet | Vendor sources only | https://developer.ncino.com (a ReadMe portal) answered 200 on 2026-12-26 and lists "U.S. Mortgage", "Platform APIs", "AI Platform", "Consumer Banking", "E-Vault |
| [NetDocuments](netdocuments.md) | none yet | Vendor sources only | The support article and the GitHub organization were checked as above (2026-12-26). The connector's `apiDefinition.swagger.json` and `apiProperties.json` were r |
| [Okta](okta.md) | 14 | Vendor sources only | **Every path and query parameter** comes from Okta's own OpenAPI document, https://raw.githubusercontent.com/okta/okta-management-openapi-spec/master/dist/curre |
| [OneRoster 1.2](oneroster.md) | 21 | Vendor sources only | **Built from 1EdTech's published OpenAPI documents**, the sources the pick file names: |
| [Oracle Health Millennium](oracle-health.md) | 16 | Live, every tool | **Through the console's own path, 2026-12-26:** `lib/library/live.e2e.test.ts` with `LIVE_SYSTEM=oracle-health LIVE_OPEN=1` saved the definition against the ope |
| [Oracle NetSuite](oracle-netsuite.md) | 15 | Vendor sources only | **No public OpenAPI document.** Each account serves its own (`GET /record/v1/metadata-catalog` with `Accept: application/swagger+json`), which needs a sign-in,  |
| [PACER Case Locator](pacer.md) | none yet | Vendor sources only | Both PDF guides were read (text extracted) on 2026-12-26; the hosts, paths, header name, token behaviour and fees above are from them. |
| [PagerDuty](pagerduty.md) | 16 | Vendor sources only | **Source:** all 16 tools are cut from the vendor's own OpenAPI 3 document, https://raw.githubusercontent.com/PagerDuty/api-schema/main/reference/REST/openapiv3. |
| [Palo Alto Networks Cortex XDR](palo-alto-cortex.md) | none yet | Vendor sources only | The two-header scheme and the Advanced-key hash were read from Palo Alto Networks' own integration code and README in `demisto/content` (links above), 2026-12-2 |
| [PayPal](paypal.md) | 15 | Vendor sources only | **Every path and query parameter** comes from PayPal's own OpenAPI documents in https://github.com/paypal/paypal-rest-api-specifications (files reporting_transa |
| [Oracle PeopleSoft Campus Solutions](peoplesoft-campus-solutions.md) | none yet | Vendor sources only | All from reading primary sources; nothing was called live. |
| [Plaid](plaid.md) | none yet | Vendor sources only | **All 11 operations, paths and body fields** come from Plaid's OpenAPI document, https://raw.githubusercontent.com/plaid/plaid-openapi/master/2020-09-14.yml (ve |
| [Plex Smart Manufacturing](plex.md) | 16 | Vendor sources only | **Every path and parameter** comes from Plex's own documentation data, the JSON the developer portal renders its API pages from: the catalog `https://developers |
| [PowerSchool SIS](powerschool-sis.md) | none yet | Vendor sources only | https://support.powerschool.com/developer/ answers by redirecting to `login.action`, PowerSource's sign-in page (checked 2026-12-26). |
| [PTC Windchill](ptc-windchill.md) | 8 | Vendor sources only | Every path was read on PTC's Windchill Help Center (support.ptc.com), fetched as plain HTML: |
| [PubMed (NCBI E-utilities)](pubmed.md) | 14 | Live, every tool | **No OpenAPI document exists**; every tool is an `extra` checked against the parameter reference. NCBI's own book (https://www.ncbi.nlm.nih.gov/books/NBK25499/) |
| [Qualys VMDR](qualys.md) | 9 | Vendor sources only | **Every path, action and parameter** was read in Qualys's own VM/PC API user guide (version 10.42, PDF linked above): Host List V6.0 (pp. 1082 ff.), Host List V |
| [QuickBooks Online](quickbooks-online.md) | 12 | Vendor sources only | **Base URLs, request URI patterns and headers:** https://developer.intuit.com/app/developer/qbo/docs/learn/rest-api-features (read in a browser; the page render |
| [Blackbaud Raiser's Edge NXT](raisers-edge-nxt.md) | 15 | Vendor sources only | **Routes, with a real subscription key, 2026-12-26.** With a SKY developer account's free-tier subscription key in `Bb-Api-Subscription-Key` and a dummy bearer  |
| [Rapid7 InsightVM](rapid7.md) | 8 | Vendor sources only | **All 8 operations, paths and query parameters** come from Rapid7's own OpenAPI 3.1 document, https://help.rapid7.com/insightvm/en-us/api/insightvm-api-v4.json  |
| [Relativity](relativity.md) | 12 | Vendor sources only | **Sources:** the tools are cut from three of Relativity's own OpenAPI 3.0.1 documents, linked from its REST reference pages (e.g. https://platform.relativity.co |
| [Salesforce](salesforce.md) | 10 | Live, every tool | **Live, on 2026-12-26, against a Developer Edition org**, through the host's own path (the console's save, a server with `salesforce-reads` and `salesforce-writ |
| [Salesforce Education Cloud](salesforce-education.md) | 7 | Live, every tool | **Live, on 2026-12-26, against a Developer Edition org** (not an Education Cloud org), through the host's own path (the console's save, a server with `salesforc |
| [SAP S/4HANA Cloud](sap-s4hana.md) | 12 | Vendor sources only | **No OpenAPI document could be read.** The SAP Business Accelerator Hub (https://api.sap.com) serves its OpenAPI and EDMX files only after sign-in (an anonymous |
| [Schoology](schoology.md) | 15 | Vendor sources only | All paths and parameters were read from Schoology's own REST API v1 reference pages, fetched on 2026-12-26: |
| [Seesaw](seesaw.md) | none yet | Vendor sources only | Checked on 2026-12-26: |
| [SentinelOne (Singularity Management API)](sentinelone.md) | none yet | Vendor sources only | `https://usea1-partners.sentinelone.net/web/api/v2.1/threats` with no token answered **401** `{"errors":[{"code":4010010,"title":"Authentication Failed"}]}` (20 |
| [ServiceNow](servicenow.md) | 13 | Vendor sources only | **Paths and parameters** were written by hand from ServiceNow's Table API reference, https://www.servicenow.com/docs/r/api-reference/rest-apis/c_TableAPI.html,  |
| [Shopify](shopify.md) | 13 | Vendor sources only | **All 13 paths and every query parameter** were read from the REST reference for version 2026-10 in a browser: https://shopify.dev/docs/api/admin-rest/2026-10/r |
| [Siemens Teamcenter](siemens-teamcenter.md) | none yet | Vendor sources only | `https://docs.plm.automation.siemens.com/data_services/resources/tc/12/tcrefs/custom/en_US/services_reference/Help.html` (Siemens' Teamcenter 12 services refere |
| [Skyward SMS 2.0](skyward.md) | 15 | Vendor sources only | **Endpoints, paths and query parameters:** read from Skyward's own Swagger 2.0 document, "Skyward API Version 1", served unauthenticated by Skyward's demo serve |
| [Slack](slack.md) | 15 | Vendor sources only | **Every path and query parameter** comes from Slack's own OpenAPI document, https://raw.githubusercontent.com/slackapi/slack-api-specs/master/web-api/slack_web_ |
| [Technolutions Slate](slate.md) | none yet | Vendor sources only | Endpoint URL form `/manage/service/api/{API KEY}/{ENDPOINT KEY}`, the grantee token in `Authorization: Bearer`, the steps to create the API, endpoint and grante |
| [Snowflake](snowflake.md) | 13 | Vendor sources only | **Every path and query parameter** comes from Snowflake's published OpenAPI documents, https://github.com/snowflakedb/snowflake-rest-api-specs (`specifications/ |
| [Splunk](splunk.md) | 13 | Vendor sources only | **No OpenAPI document.** Every tool is an `extra` checked against Splunk's REST API reference: |
| [Square](square.md) | 16 | Vendor sources only | **All 16 operations, paths, parameters and the permissions above** (each operation's `security` entry) come from Square's OpenAPI document, https://raw.githubus |
| [Stripe](stripe.md) | 16 | Vendor sources only | **Every path and query parameter** comes from Stripe's published OpenAPI document, https://raw.githubusercontent.com/stripe/openapi/master/openapi/spec3.json, r |
| [Temenos Transact](temenos.md) | none yet | Vendor sources only | https://developer.temenos.com/transact-apis answered 200 and lists the API catalogue (names and `/service/...` links only), 2026-12-26. |
| [Tenable Vulnerability Management](tenable.md) | 14 | Vendor sources only | **All 14 operations, paths and query parameters** come from Tenable's own OpenAPI 3.1 document, https://developer.tenable.com/openapi/vulnerability-management.j |
| [USAspending.gov](usaspending.md) | 13 | Live, every tool | **No OpenAPI document.** The API is documented as API Blueprint contracts in the vendor's repository, https://github.com/fedspendingtransparency/usaspending-api |
| [Veeva Vault](veeva-vault.md) | 16 | Vendor sources only | **Every path and parameter** was read from Veeva's own Vault API v26.3 reference at https://general.veevavault.dev/vault-api/api-reference/26.3/ on 2026-12-26:  |
| [Wiz](wiz.md) | none yet | Vendor sources only | **Live, no credentials, 2026-12-26:** |
| [Workday](workday.md) | 13 | Vendor sources only | **Built from Workday's published OpenAPI document**, the source the pick file names: the Staffing v7 OAS2 file at https://community.workday.com/sites/default/fi |
| [Xero](xero.md) | 15 | Vendor sources only | **All 15 operations, paths and parameters** come from Xero's own OpenAPI document, https://raw.githubusercontent.com/XeroAPI/Xero-OpenAPI/master/xero_accounting |

Each page's screenshots are the console itself in demo mode, captured by `scripts/system-screenshots.mjs` (start the console with `NEXT_PUBLIC_DEMO=1`, then `node scripts/system-screenshots.mjs http://localhost:3000`); run it again after a tile changes, then this script.

## Seeding systems into a deployment

A tile is in every deployment once its definition is in `lib/library/`: `node scripts/library.mjs <id>` builds it from `scripts/library/<id>.json`, and the next image carries it. A tile is only the form filled in; the system itself is added when someone saves it with the customer's address and credentials.

`scripts/seed.mjs` does that save for a list of systems, through the console's own save call, so each is checked and signed in once exactly as from the form:

```bash
export ONTOLOGY_URL=https://ontology.school.edu   # the console
export ONTOLOGY_PLATFORM=<platform>               # the platform the systems belong to
export ONTOLOGY_TOKEN=<token>                     # an ibl.ai token of an admin of it
node scripts/seed.mjs systems.json --dry           # what would be sent, secrets hidden
node scripts/seed.mjs systems.json
```

`systems.json` is a list; each item names a system and gives what its vendor issued. A value written `${NAME}` is read from the environment variable `NAME`. Optional on any item: `name`, `tokenUrl`, `scope`, and `only` (the tools to keep). Each system's page shows its own item.

Running it again replaces a system of the same name. It adds the system; putting its tools in a server and deploying that server is still done in the console.
