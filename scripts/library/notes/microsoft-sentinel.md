# Microsoft Sentinel (Azure Resource Manager, Microsoft.SecurityInsights)

Verified: sources

## What the customer provides

- **An app registration in Microsoft Entra** (https://entra.microsoft.com, App registrations, New registration) with a client secret.
- **An Azure role for it on the Sentinel workspace**, assigned on the workspace's resource group (Microsoft's recommendation) or on the workspace itself: **Microsoft Sentinel Reader** ("View data, incidents, workbooks, recommendations and other resources") for a read-only connection, or **Microsoft Sentinel Responder** ("All Reader permissions, plus manage incidents") if the agent may add incident comments. Source: https://learn.microsoft.com/en-us/azure/sentinel/roles
- **The directory (tenant) ID**, which goes in the token address.
- **The base address with three names filled in**: `https://management.azure.com/subscriptions/<subscription-id>/resourceGroups/<resource-group>/providers/Microsoft.OperationalInsights/workspaces/<workspace-name>/providers/Microsoft.SecurityInsights`. All three are on the Log Analytics workspace's Overview page in the Azure portal. Every Sentinel operation in Microsoft's spec sits under that prefix, so putting it in the address keeps the subscription, resource group and workspace out of every tool call.

## How sign-in works

- `client_credentials` grant at `https://login.microsoftonline.com/<directory-id>/oauth2/v2.0/token`, client ID and secret in the body, scope `https://management.azure.com/.default` (the resource's identifier with `.default`, per https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow). The token goes in `Authorization: Bearer`. Same shape as the Microsoft Graph definitions here, with Azure Resource Manager's scope.
- Azure RBAC, not Graph application permissions, decides what the token may do: no API permission or admin consent is needed on the app registration, only the role assignment.

## Quirks

- **Relation to `microsoft-security`.** That definition reads incidents and alerts through Microsoft Graph, which returns Sentinel's only once the workspace is onboarded to the Microsoft Defender portal (https://learn.microsoft.com/en-us/graph/api/resources/security-api-overview), and runs KQL hunting queries. This one reads the workspace directly through Azure Resource Manager, onboarded or not, and adds what Graph does not have: incident entities, comments and tasks, analytics rules, automation rules, watchlists, threat intelligence indicators, data connectors and bookmarks. It has no KQL query tool (log queries go through the separate Log Analytics API, not included); `microsoft-security`'s `run_hunting_query` covers that for onboarded workspaces.
- **Portal change.** Microsoft's overview says: "After March 31, 2027, Microsoft Sentinel will no longer be supported in the Azure portal and will be available only in the Microsoft Defender portal" (https://learn.microsoft.com/en-us/azure/sentinel/overview). That is about the portal; the spec read here is the current stable `2025-09-01` version of the Resource Manager API.
- **api-version** is required on every Resource Manager call; each tool sends `api-version=2025-09-01` as a fixed value.
- **Incident IDs.** Paths take the incident's `name` (a GUID), not the `incidentNumber` shown in the portal.
- **Read-only POSTs.** `list_incident_alerts`, `list_incident_entities` and `query_threat_indicators` are POSTs that only read, listed in `ask`. The first two take no body.
- **Adding a comment is a PUT** to `/incidents/{incidentId}/comments/{incidentCommentId}` with a GUID the caller makes up; reusing an existing comment's GUID edits that comment. Body `{"properties": {"message": "..."}}` (example `CreateIncidentComment.json` in the spec's examples folder).
- **Paging.** Lists answer `nextLink`; the `$skipToken` in it is passed back on the next call.
- **Filters.** OData on `properties/...` fields; Microsoft's own example (`GetIncidents.json`) uses `$orderby=properties/createdTimeUtc desc` and `$top=1`.

## What was verified and how

- **Every path, method and query parameter** comes from Microsoft's spec in its own repository, https://raw.githubusercontent.com/Azure/azure-rest-api-specs/main/specification/securityinsights/resource-manager/Microsoft.SecurityInsights/SecurityInsights/stable/2025-09-01/openapi.json (info.version `2025-09-01`). The file is listed under `sources`, and `node scripts/library.mjs microsoft-sentinel --list` reads all its operations. The tools are written as `extra` only because the pick file cannot strip the `/subscriptions/{subscriptionId}/.../Microsoft.SecurityInsights` prefix that the address now holds; each path is the spec's path with that prefix removed, and each query list is the spec's parameters for that operation (operation IDs `Incidents_List`, `Incidents_Get`, `Incidents_ListAlerts`, `Incidents_ListEntities`, `IncidentComments_List`, `IncidentTasks_List`, `AlertRules_List`, `AlertRules_Get`, `AutomationRules_List`, `Watchlists_List`, `WatchlistItems_List`, `ThreatIntelligenceIndicator_QueryIndicators`, `DataConnectors_List`, `Bookmarks_List`, `IncidentComments_CreateOrUpdate`).
- The `query_threat_indicators` body keys come from the spec's `ThreatIntelligenceFilteringCriteria` definition (`pageSize`, `minConfidence`, `maxConfidence`, `minValidUntil`, `maxValidUntil`, `includeDisabled`, `sortBy`, `sources`, `patternTypes`, `threatTypes`, `ids`, `keywords`, `skipToken`) and Microsoft's example `QueryThreatIntelligence.json`.
- `node scripts/library.mjs microsoft-sentinel --check` passes with 15 endpoints.
- **Live, no credentials, 2026-12-26:** `GET https://management.azure.com/providers/Microsoft.SecurityInsights/operations?api-version=2025-09-01` answered **401** `AuthenticationFailed` ("The 'Authorization' header is missing"), which shows the host and the resource provider. A workspace-scoped path with a made-up subscription answered **404** `SubscriptionNotFound` before any sign-in check, so the workspace paths themselves could not be shown to exist without a subscription.
- **No call returned data.** No Azure tenant or token was used.

## Not verified

- Any response body or call with a token.
- That Microsoft Sentinel Reader is enough for `query_threat_indicators` and `list_data_connectors` (Microsoft's role page describes the roles in general terms only).
- Example field values in the descriptions (data connector kinds, alert rule kinds) were read from the spec's enums, not from a live workspace.

## Free test access

There is no public sandbox. Microsoft offers an Azure free account (https://azure.microsoft.com/free/); Sentinel's pricing page (https://azure.microsoft.com/en-us/pricing/details/microsoft-sentinel/) was fetched but no free-trial terms could be read from its server-rendered text. Nothing was signed up for. The owner would need an Azure subscription with a Log Analytics workspace that has Sentinel enabled.

## Host support needed

None. Client credentials with the client in the body is supported, and the address carries the workspace path.
