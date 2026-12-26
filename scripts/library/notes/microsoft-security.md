# Microsoft Defender & Sentinel (Microsoft Graph security API)

Verified: sources

## What the customer provides

- **An app registration in Microsoft Entra** (https://entra.microsoft.com, App registrations, New registration) with a client secret, and these **application** permissions on Microsoft Graph, granted admin consent:
  - `SecurityAlert.Read.All` (alerts)
  - `SecurityIncident.Read.All` (incidents)
  - `ThreatHunting.Read.All` (advanced hunting)
  - `SecurityEvents.Read.All` (Secure Score)
  - `AttackSimulation.Read.All` (attack simulation training)
  - `SecurityIncident.ReadWrite.All` only if the agent may update incidents; leave it out for a read-only connection, and `update_incident` will then be refused by Graph.
- **The directory (tenant) ID**, which goes in the token address.
- **Sentinel data needs onboarding.** Graph returns Microsoft Sentinel alerts and incidents only once the Sentinel workspace is connected to the Microsoft Defender portal. Source: https://learn.microsoft.com/en-us/graph/api/resources/security-api-overview

## How sign-in works

- `client_credentials` grant at `https://login.microsoftonline.com/<directory-id>/oauth2/v2.0/token`, client ID and secret in the body, scope `https://graph.microsoft.com/.default`, the same as the other Microsoft Graph definitions here. The token goes in `Authorization: Bearer`.

## Quirks

- **Paging.** Lists take `$top` and `$skip` and return `@odata.nextLink` when there are more; attack simulations page with a skip token instead.
- **Filters.** `$filter` takes OData, e.g. `status eq 'active'` on incidents or `severity eq 'high'` on alerts. `$expand=alerts` on incidents brings each incident's alerts.
- **Advanced hunting** is a POST that only reads, listed in `ask`. The body is `Query` (KQL), optional `Timespan` (ISO 8601, 30 days by default; the shorter of it and the query's own time filter applies) and optional `workspaceId` (a Log Analytics workspace; without it the caller's primary workspace). The spec names the action `/security/microsoft.graph.security.runHuntingQuery`; Microsoft's page shows the short form `/security/runHuntingQuery`. Graph accepts the qualified name for any action, so the spec's path is used.
- **Incident updates** take `status` (active, resolved, redirected), `assignedTo`, `classification`, `determination`, `customTags`, `resolvingComment`, `severity`, `displayName`, `description` and `summary`.

## What was verified and how

- **All 9 operations, paths and query parameters** come from Microsoft's Graph OpenAPI document for the security area, https://raw.githubusercontent.com/microsoftgraph/msgraph-sdk-powershell/main/openApiDocs/v1.0/Security.yml, filtered with the builder. `node scripts/library.mjs microsoft-security --check` passes with 9 endpoints.
- **Each permission** was read from the operation's page on Microsoft Learn, for example https://learn.microsoft.com/en-us/graph/api/security-list-incidents, https://learn.microsoft.com/en-us/graph/api/security-list-alerts_v2, https://learn.microsoft.com/en-us/graph/api/security-security-runhuntingquery, https://learn.microsoft.com/en-us/graph/api/security-list-securescores, https://learn.microsoft.com/en-us/graph/api/attacksimulationroot-list-simulations and https://learn.microsoft.com/en-us/graph/api/security-incident-update.
- **One write:** `update_incident` (PATCH). It changes triage fields only; no tool isolates a device, deletes anything or changes a policy.
- `lib/library/setup.ts` has a `microsoft-security` entry listing the five read permissions and the one write permission, each named in the hint.
- **No live read was made.** No Microsoft tenant or token was used.

## Not verified

- That `$expand=alerts` works on a single incident: the spec lists it, but Microsoft's page for getting one incident documents no query parameters.
- That the qualified action path answers the same as `/security/runHuntingQuery`.
- Graph throttling limits for the security endpoints were not read.

## Free test access

- The Microsoft 365 Developer Program (https://developer.microsoft.com/en-us/microsoft-365/dev-program) has offered a sandbox tenant to qualifying members; whether it includes Defender data was not checked. Microsoft Sentinel and Defender trials are otherwise per-tenant. The sign-up flow itself was not opened.
