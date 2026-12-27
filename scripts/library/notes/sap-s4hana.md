# SAP S/4HANA Cloud

Verified: sources

## What the customer provides

- **A communication user, system and arrangement** in S/4HANA Cloud (Public Edition), set up by an administrator in the Fiori launchpad:
  1. **Maintain Communication Users**: create a user with a long generated password.
  2. **Communication Systems**: create a system for the agent and add that user as its inbound user, authentication method User ID and Password.
  3. **Communication Arrangements**: for each API below, create an arrangement from the communication scenario the SAP Business Accelerator Hub names for that API (on each API's page at https://api.sap.com, "Configuration Details"), pointing at the system. Where the arrangement offers a read-only or restricted access option for an inbound service, choose it.
  - The base64 of `user:password` is what goes into the host (the hint says so).
  - These app names are from SAP's standard Fiori apps for communication management; not confirmed on a page fetched for this note.
- **The API host**, e.g. `https://my123456-api.s4hana.cloud.sap`; each arrangement's overview shows the service URL (older tenants use `https://my123456-api.s4hana.ondemand.com`). Not confirmed on a page fetched for this note.
- **Read-only.** All 12 tools are GET. What really keeps the agent from posting is the arrangements: only arrange the APIs listed here and, where offered, restrict them to read access.

## How sign-in works

- **One fixed header**, which the host supports: `Authorization: Basic base64(user:password)` on every request. No token exchange.
- S/4HANA Cloud also accepts client certificates and OAuth 2.0 (authorization code or SAML bearer) for inbound communication; none of those is used here.

## Quirks

- **OData v2.** Each tool is an entity set of an OData v2 service under `/sap/opu/odata/sap/<SERVICE>/`. Query options are `$filter`, `$select`, `$orderby`, `$top`, `$skip`, `$inlinecount=allpages` and `$format=json` (the default answer is XML unless JSON is asked for). Date literals look like `datetime'2026-01-01T00:00:00'`.
- **No get-by-key tools.** An OData v2 key read is `A_BusinessPartner('17100001')`, a path segment with parentheses and quotes that a tool's path cannot carry, so a single record is read by `$filter` on its key with `$top=1`.
- **Always `$select` and `$top`.** Entity sets such as `A_JournalEntryItemBasic` are very large; ask for few properties and page with `$skip`.
- **Rate limits:** SAP publishes no per-API numeric limit for S/4HANA Cloud inbound OData; not checked.

## What was verified and how

- **No OpenAPI document could be read.** The SAP Business Accelerator Hub (https://api.sap.com) serves its OpenAPI and EDMX files only after sign-in (an anonymous request is redirected to the login page), so every tool is an `extra` entry.
- **Service paths, entity sets and property names** were checked against SAP's own Virtual Data Model packages for the SAP Cloud SDK for JavaScript, which SAP generated from the Business Accelerator Hub's service definitions, version 2.1.0 on npm:
  - `@sap/cloud-sdk-vdm-business-partner-service`: path `/sap/opu/odata/sap/API_BUSINESS_PARTNER`, entity sets `A_BusinessPartner`, `A_Customer`, `A_Supplier`; properties used in the examples (`BusinessPartnerFullName`, `BusinessPartnerCategory`, `LastChangeDate`, `CustomerName`, `SupplierName`, `CreationDate`).
  - `@sap/cloud-sdk-vdm-journal-entry-item-basic-service` (published 2026-05-21): path `/sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV`, entity sets `A_JournalEntryItemBasic`, `A_GLAccountInChartOfAccounts`, `A_CompanyCode`, `A_ProfitCenter`; properties `CompanyCode`, `LedgerFiscalYear`, `GLAccount`, `GLAccountName`, `CostCenter`, `FiscalYearPeriod`, `AmountInCompanyCodeCurrency`, `CompanyCodeCurrency`, `CompanyCodeName`, `ChartOfAccounts`, `ControllingArea`, `ProfitCenter`, `ValidityEndDate`.
  - `@sap/cloud-sdk-vdm-cost-center-service`: `/sap/opu/odata/sap/API_COSTCENTER_SRV`, `A_CostCenter`.
  - `@sap/cloud-sdk-vdm-sales-order-service`: `/sap/opu/odata/sap/API_SALES_ORDER_SRV`, `A_SalesOrder`, `A_SalesOrderItem`.
  - `@sap/cloud-sdk-vdm-billing-document-service`: `/sap/opu/odata/sap/API_BILLING_DOCUMENT_SRV`, `A_BillingDocument`.
  - `@sap/cloud-sdk-vdm-purchase-order-service`: `/sap/opu/odata/sap/API_PURCHASEORDER_PROCESS_SRV`, `A_PurchaseOrder`.
  - Each package's `*Api.js` sets `_defaultServicePath` and each entity class `_entityName`; property names were matched in the `*Api.js` field lists.
- **The sandbox exists and needs a key:** `GET https://sandbox.api.sap.com/s4hanacloud/sap/opu/odata/sap/API_BUSINESS_PARTNER/$metadata` without a key answered 401 on 2026-12-26.
- `node scripts/library.mjs sap-s4hana --check` passes (it checks names and path shapes, not SAP).
- **No live read with data was made.**

## Not verified

- **Whether each API is still active, not deprecated,** on the current Business Accelerator Hub. All but one of the npm packages date from November 2022; in particular SAP has been moving purchase orders to an OData v4 API, and `API_PURCHASEORDER_PROCESS_SRV` may be marked deprecated for S/4HANA Cloud Public Edition. Check each API's state on its Hub page before offering the definition.
- **The communication scenario IDs** for each API, and whether each offers read-only inbound access.
- **The API host format** and the Fiori app names above.
- **Example values** in the notes (company code `1010`, chart of accounts `YCOA`, controlling area `A000`, partner numbers) are typical of SAP's preconfigured content, not checked against a system.

## Free test access

- **SAP Business Accelerator Hub sandbox:** with a free SAP account, every S/4HANA Cloud API page offers "Try Out" against SAP's sandbox at `https://sandbox.api.sap.com/s4hanacloud` with an API key sent as the header `APIKey: <key>` (the key is shown under the account's settings on the Hub). That fits the host's one fixed header: base URL `https://sandbox.api.sap.com/s4hanacloud`, header `APIKey: `. The sandbox is read-mostly sample data. Sign-up: https://api.sap.com (Log On, then Register).
- **SAP S/4HANA Cloud Public Edition trial:** a free 14-day guided trial at https://www.sap.com/products/erp/s4hana/trial.html; whether a trial lets an administrator create communication arrangements was not checked.
