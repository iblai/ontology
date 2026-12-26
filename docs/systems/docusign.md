# How to connect ibl.ai to DocuSign eSignature

<!-- Built by scripts/system-docs.mjs from lib/library and scripts/library/notes: edit those. -->

ibl.ai/ontology serves DocuSign eSignature as 13 MCP tools from a server you run. An agent on os.ibl.ai, on any model (Claude, GPT, Gemini or an open-weight model on your own hardware), calls them to read DocuSign eSignature with the credentials you gave the server, which stay on it.

**How it was checked:** Vendor sources only: built from the vendor's own documents; no tool has returned data from a live system yet. Details under [What was verified and how](#what-was-verified-and-how).

![The DocuSign eSignature tile picked under Systems, beside the HTTP API form it fills: name `docusign`, a base URL of the shape `https://na3.docusign.net/restapi`, the sign-in fields, the hint and the first endpoints](screenshots/docusign.png)

## Which tools does it give an agent?

| Tool | Request | What it does |
| --- | --- | --- |
| `list_envelopes` | `GET /v2.1/accounts/{accountId}/envelopes` | Lists envelopes whose status changed since from_date (required, ISO 8601); status narrows to e.g. sent,delivered,completed,declined,voided, and search_text is free text. |
| `get_envelope` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}` | Returns one envelope: its status, subject, sender and the times it was sent, delivered and completed; include adds e.g. recipients,documents,custom_fields. |
| `list_recipients` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/recipients` | Lists an envelope’s recipients and where each stands: sent, delivered, signed, declined, with times and any decline reason. |
| `list_documents` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/documents` | Lists an envelope’s documents: their IDs, names and order. |
| `get_form_data` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/form_data` | Returns the values recipients entered into an envelope’s fields. |
| `get_envelope_custom_fields` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/custom_fields` | Returns an envelope’s custom fields: the sender’s own metadata, such as a contract or deal number. |
| `list_audit_events` | `GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/audit_events` | Lists an envelope’s history: who sent, viewed, signed or changed it, and when. |
| `list_templates` | `GET /v2.1/accounts/{accountId}/templates` | Lists the account’s templates; search_text matches a template’s name. |
| `get_template` | `GET /v2.1/accounts/{accountId}/templates/{templateId}` | Returns one template with its roles and documents. |
| `list_folders` | `GET /v2.1/accounts/{accountId}/folders` | Lists the account’s folders: inbox, sent items, drafts and the ones users made. |
| `list_users` | `GET /v2.1/accounts/{accountId}/users` | Lists the account’s users; email_substring matches part of an address. |
| `get_account` | `GET /v2.1/accounts/{accountId}` | Returns the account: its name, plan and envelope usage. |
| `create_envelope` | `POST /v2.1/accounts/{accountId}/envelopes` | Creates an envelope from a template; status created keeps it a draft, status sent emails it to the signers at once. Body: {"templateId", "templateRoles": [{"roleName", "name", "email"}], "emailSubject", "status": "created"}. |

In a deployment each tool's name starts with the system's, e.g. `docusign_list_envelopes`. Leave out any tool the agents should not have when you add the system.

## Tools in detail

### `docusign_list_envelopes`

`GET /v2.1/accounts/{accountId}/envelopes` · reads

Lists envelopes whose status changed since from_date (required, ISO 8601); status narrows to e.g. sent,delivered,completed,declined,voided, and search_text is free text.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `from_date` | query | no | Specifies the date and time to start looking for status changes. This parameter is required unless `envelopeIds` or `transactionIds` are set. Although you can use any date format supported by the .NET system library's [`DateTime.Parse()`][msoft] function, Docusign recommends using [ISO 8601][] forma |
| `to_date` | query | no | Specifies the date and time to stop looking for status changes. The default is the current date and time. Although you can use any date format supported by the .NET system library's [`DateTime.Parse()`][msoft] function, Docusign recommends using [ISO 8601][] format dates with an explicit time zone o |
| `status` | query | no | A comma-separated list of current envelope statuses to be included in the response. Valid values: * `completed` * `created` * `declined` * `deleted` * `delivered` * `processing` * `sent` * `signed` * `timedout` * `voided` The `any` value is equivalent to any status. |
| `search_text` | query | no | Free text search criteria that you can use to filter the list of envelopes that is returned. |
| `folder_types` | query | no | Returns the envelopes from folders of a specific type. Enter as a comma-separated list of the following values: - `normal` - `inbox` - `sentitems` - `draft` - `templates` |
| `include` | query | no | Specifies additional information to return about the envelopes. Use a comma-separated list, such as `folders, recipients` to specify information. Valid values are: - `custom_fields`: The custom fields associated with the envelope. - `documents`: The documents associated with the envelope. - `attachm |
| `order` | query | no | Returns envelopes in either ascending (`asc`) or descending (`desc`) order. |
| `order_by` | query | no | Sorts results according to a specific property. Valid values: - `last_modified` - `action_required` - `created` - `completed` - `envelope_name` - `expire` - `sent` - `signer_list` - `status` - `subject` - `user_name` - `status_changed` - `last_modified` |
| `count` | query | no | The maximum number of results to return. The maximum value is 1000. To get the next or previous set of envelopes, use `nextUri` or `previousUri` from the response. |
| `start_position` | query | no | The zero-based index of the result from which to start returning results. Use with `count` to limit the number of results. The default value is `0`. |

### `docusign_get_envelope`

`GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}` · reads

Returns one envelope: its status, subject, sender and the times it was sent, delivered and completed; include adds e.g. recipients,documents,custom_fields.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `envelopeId` | path | yes | The envelope's GUID. Example: `93be49ab-xxxx-xxxx-xxxx-f752070d71ec` |
| `include` | query | no | Specifies additional information about the envelope to return. Enter a comma-separated list, such as `tabs,recipients`. Valid values are: - `custom_fields`: The custom fields associated with the envelope. - `documents`: The documents associated with the envelope. - `attachments`: The attachments ass |

### `docusign_list_recipients`

`GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/recipients` · reads

Lists an envelope’s recipients and where each stands: sent, delivered, signed, declined, with times and any decline reason.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `envelopeId` | path | yes | The envelope's GUID. Example: `93be49ab-xxxx-xxxx-xxxx-f752070d71ec` |
| `include_tabs` | query | no | When **true,** the tab information associated with the recipient is included in the response. |
| `include_extended` | query | no | When **true,** the extended properties are included in the response. |

### `docusign_list_documents`

`GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/documents` · reads

Lists an envelope’s documents: their IDs, names and order.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `envelopeId` | path | yes | The envelope's GUID. Example: `93be49ab-xxxx-xxxx-xxxx-f752070d71ec` |

### `docusign_get_form_data`

`GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/form_data` · reads

Returns the values recipients entered into an envelope’s fields.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `envelopeId` | path | yes | The envelope's GUID. Example: `93be49ab-xxxx-xxxx-xxxx-f752070d71ec` |

### `docusign_get_envelope_custom_fields`

`GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/custom_fields` · reads

Returns an envelope’s custom fields: the sender’s own metadata, such as a contract or deal number.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `envelopeId` | path | yes | The envelope's GUID. Example: `93be49ab-xxxx-xxxx-xxxx-f752070d71ec` |

### `docusign_list_audit_events`

`GET /v2.1/accounts/{accountId}/envelopes/{envelopeId}/audit_events` · reads

Lists an envelope’s history: who sent, viewed, signed or changed it, and when.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `envelopeId` | path | yes | The envelope's GUID. Example: `93be49ab-xxxx-xxxx-xxxx-f752070d71ec` |

### `docusign_list_templates`

`GET /v2.1/accounts/{accountId}/templates` · reads

Lists the account’s templates; search_text matches a template’s name.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `search_text` | query | no | The text to use to search the names of templates. Limit: 48 characters. |
| `folder_ids` | query | no | A comma-separated list of folder ID GUIDs. |
| `order` | query | no | Specifies the sort order of the search results. Valid values are: - `asc`: Ascending (A to Z) - `desc`: Descending (Z to A) |
| `order_by` | query | no | Specifies how the search results are listed. Valid values are: - `name`: template name - `modified`: date/time template was last modified - `used`: date/time the template was last used. |
| `count` | query | no | The maximum number of results to return. Use `start_position` to specify the number of results to skip. **Note:** If the `count` parameter is not used, `listTemplates` has a default limit of 2,000 templates. If the account has more than 2,000 templates, `listTemplates` will return the first 2,000 te |
| `start_position` | query | no | The zero-based index of the result from which to start returning results. Use with `count` to limit the number of results. The default value is `0`. |

### `docusign_get_template`

`GET /v2.1/accounts/{accountId}/templates/{templateId}` · reads

Returns one template with its roles and documents.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `templateId` | path | yes | The ID of the template. |
| `include` | query | no | A comma-separated list of additional template attributes to include in the response. Valid values are: - `powerforms`: Includes information about PowerForms. - `tabs`: Includes information about tabs. - `documents`: Includes information about documents. - `favorite_template_status`: : Includes the t |

### `docusign_list_folders`

`GET /v2.1/accounts/{accountId}/folders` · reads

Lists the account’s folders: inbox, sent items, drafts and the ones users made.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `include` | query | no | A comma-separated list of folder types to include in the response. Valid values are: - `envelope_folders`: Returns a list of envelope folders. (Default) - `template_folders`: Returns a list of template folders. - `shared_template_folders`: Returns a list of shared template folders. |
| `count` | query | no | The maximum number of results to return. |
| `start_position` | query | no | The zero-based index of the result from which to start returning results. The default value is `0`. |

### `docusign_list_users`

`GET /v2.1/accounts/{accountId}/users` · reads

Lists the account’s users; email_substring matches part of an address.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | (Required) The external account number (int) or account ID GUID. |
| `email` | query | no | Filters results based on the email address associated with the user that you want to return. **Note:** You can use either this parameter or the `email_substring` parameter, but not both. For older accounts, this parameter might return multiple users who are associated with a single email address. |
| `email_substring` | query | no | Filters results based on a fragment of an email address. For example, you could enter `gmail.com` to return all users who have Gmail addresses. **Note:** You do not use a wildcard character with this parameter. You can use either this parameter or the `email` parameter, but not both. |
| `status` | query | no | Filters results by user account status. A comma-separated list of any of the following: * `ActivationRequired` * `ActivationSent` * `Active` * `Closed` * `Disabled` |
| `count` | query | no | The maximum number of results to return. Use `start_position` to specify the number of results to skip. Valid values: `1` to `100` |
| `start_position` | query | no | The zero-based index of the result from which to start returning results. Use with `count` to limit the number of results. The default value is `0`. |

### `docusign_get_account`

`GET /v2.1/accounts/{accountId}` · reads

Returns the account: its name, plan and envelope usage.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |

### `docusign_create_envelope`

`POST /v2.1/accounts/{accountId}/envelopes` · writes: left unticked when the tile fills the form

Creates an envelope from a template; status created keeps it a draft, status sent emails it to the signers at once. Body: {"templateId", "templateRoles": [{"roleName", "name", "email"}], "emailSubject", "status": "created"}.

| Parameter | Where it goes | Required | Note |
| --- | --- | --- | --- |
| `accountId` | path | yes | The external account number (int) or account ID GUID. |
| `body` | body | yes | The JSON body to send, as one object. |

## How does the server sign in?

OAuth 2.0 with a refresh token the server keeps and renews; token address `https://account.docusign.com/oauth/token`; client details in the Basic header. The server signs in itself and renews the token; an agent never sees it.

What to have ready: An integration key and its secret, a refresh token granted with the signature and extended scopes, and the account’s ID and base URI (the base_uri from /oauth/userinfo, plus /restapi).

What the form asks for once the tile is picked:

- **Upstream Auth** set to **OAuth**, **Sign-in** set to **Refresh token**.
- **Token URL**, filled with `https://account.docusign.com/oauth/token`.
- **Client ID**: kept in the definition; it is not a secret.
- **Client Secret**: it goes to the platform's env file on the server (mode 0600) as `DOCUSIGN_OAUTH_CLIENT_SECRET`, which only the gateway reads, never the tool runtime.
- **Scope (optional)**.
- **Refresh Token**: required; it goes to the platform's env file on the server (mode 0600) as `DOCUSIGN_OAUTH_REFRESH_TOKEN`, read by the gateway alone, which renews it.
- **Credentials in the body** unticked: the client ID and secret go in a Basic header.
- **Second Key Header (optional)**: left empty.

No secret is ever a tool parameter: an agent never sends, sees or receives one.

## Example

An agent calling `docusign_list_envelopes` sends the server this, with the platform key in the header:

```bash
curl -sS -X POST https://ontology.school.edu/<platform>/docusign/mcp \
  -H "Authorization: Api-Token $ONTOLOGY_TOKEN" -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"docusign_list_envelopes","arguments":{"accountId":"<accountId>"}}}'
```

The server makes `GET /v2.1/accounts/{accountId}/envelopes` on DocuSign eSignature with its own credentials and answers:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "<DocuSign eSignature's JSON answer, as text>"
      }
    ]
  }
}
```

The text is DocuSign eSignature's own answer, its fields as the vendor documents them (see the sources at the end); this page names none it has not seen. A value in angle brackets is one you supply.

An answer other than 2xx from the vendor comes back as an error in place of the result.

## What the customer provides

- **An integration key (app) with a secret.** A DocuSign account administrator opens eSignature Settings, **Apps and Keys**, chooses **Add App and Integration Key**, adds a **secret key** and a **redirect URI**, and saves. Source: https://developers.docusign.com/platform/configure-app/
- **A refresh token from the Authorization Code grant**, granted by the DocuSign user the agent should act as, with the scopes `signature extended`:
  1. The user opens `https://account.docusign.com/oauth/auth?response_type=code&scope=signature%20extended&client_id=<integration key>&redirect_uri=<redirect URI>` and consents.
  2. The `code` DocuSign sends to the redirect URI is traded once for tokens: `POST https://account.docusign.com/oauth/token` with `Authorization: Basic base64(integration_key:secret)` and `grant_type=authorization_code&code=<code>`.
  3. The answer's `refresh_token` is what the customer hands over.
  - `extended` matters: with it each refresh token issued on renewal gets a full lifetime (typically about 30 days); without it the chain expires about 30 days after the first login.
  - Source: https://developers.docusign.com/platform/auth/confidential-authcode-get-token/
- **The account ID and base URI.** `GET https://account.docusign.com/oauth/userinfo` with the access token returns `accounts[]`, each with `account_id` and `base_uri`. The tool base URL is `base_uri` plus `/restapi`, e.g. `https://na3.docusign.net/restapi`; every tool takes the `account_id` as `accountId`. Same source.
- **Least privilege.** DocuSign scopes are not read-only: `signature` reaches the whole eSignature API with the consenting user's rights. Use a dedicated DocuSign user whose permission profile allows only what the agent should do (for example, no sending, if the customer does not want `create_envelope` used).

## How sign-in works

- **OAuth 2.0 refresh-token grant**, which the host supports:

  ```
  POST https://account.docusign.com/oauth/token
  Authorization: Basic base64(INTEGRATION_KEY:SECRET)
  Content-Type: application/x-www-form-urlencoded

  grant_type=refresh_token&refresh_token=<refresh token>
  ```

- The answer carries `access_token`, `expires_in` (the example shows 28800 seconds, 8 hours) and a **new** `refresh_token`; the host keeps the new one for next time.
- For the developer (demo) environment the token URL is `https://account-d.docusign.com/oauth/token` and base URIs are `https://demo.docusign.net/restapi`; the customer must change the definition's token URL.
- Sources: https://developers.docusign.com/platform/auth/confidential-authcode-get-token/ and https://developers.docusign.com/platform/auth/reference/obtain-access-token/

## Add it from the console

1. Open **Systems**, choose **HTTP API** and pick the **DocuSign eSignature** tile.
2. Enter the address, of the shape `https://na3.docusign.net/restapi` and what the vendor issued.
3. Untick the tools agents should not have, then **Save**. The server checks the address and signs in once before it keeps anything.
4. Put the tools in a server and deploy it: [adding data sources](../guides/connect-data-sources.md).

## Seed it into a deployment

To add it with no form, for a new deployment or many at once, put it in a seed file and run the seed script against the deployment. Secrets are read from the environment, never from the file:

```json
[
  {
    "system": "docusign",
    "baseUrl": "https://na3.docusign.net/restapi",
    "clientId": "…",
    "clientSecret": "${DOCUSIGN_SECRET}",
    "refreshToken": "${DOCUSIGN_REFRESH_TOKEN}"
  }
]
```

```bash
ONTOLOGY_URL=https://ontology.school.edu ONTOLOGY_PLATFORM=<platform> ONTOLOGY_TOKEN=<admin token> \
  node scripts/seed.mjs systems.json
```

It then shows under **Systems** beside every other system. More in [seeding systems](README.md#seeding-systems-into-a-deployment).

## Connect an agent on os.ibl.ai

Open the deployed server in the console and press **Attach** under **Connect**, pick the agent and the toolsets it may use, then ask the agent a question only this system can answer. The call shows under the server's **Activity** tab. Steps, and the same from the agent's own settings: [connecting agents](../guides/connect-agents.md).

![A deployed server's page, the demo's `institution` server: its endpoint, its tool count and the Connect tab's snippets](screenshots/_deployed-server.png)

![A tool run in the demo server's Playground, with the same sign-in a client would use](screenshots/_playground.png)

## Connect it to Claude, ChatGPT, Gemini and other clients

Once DocuSign eSignature's tools are in a deployed server (here named `docusign`), any MCP client that can send a header reaches it the way the server's **Connect** tab shows:

- **Endpoint:** `https://<your-ontology-host>/<platform>/docusign/mcp`, MCP over streamable HTTP: JSON-RPC in a POST, one message or a batch. A GET answers 405, as the spec allows a server with no stream to offer.
- **Header:** `Authorization: Api-Token <ibl.ai platform token>`. The gateway also takes `Token <token>`, and `Bearer <token>`, which it tries as a token and then as an API key. A key comes from **Issue Token** on the server (or **API** in the console); a key for someone else should be issued for **Only the ticked toolsets**.
- **HTTPS or this machine only.** The gateway takes a credential only over HTTPS (behind a proxy, one that sends `X-Forwarded-Proto: https`) or from the machine it runs on. A browser-based client's `Origin` must be on the server's **Allowed Origins**.
- **No OAuth.** The server signs callers in by that header alone; it offers no OAuth sign-in to MCP clients. A client that can only do OAuth, or only call servers with no sign-in, cannot use it.
- **What the client sees:** the tools named `docusign_list_envelopes` and so on, only those in the toolsets the key reaches.

The examples use the host `ontology.school.edu`; put your own host, platform and key in their place. Keep the key in an environment variable where the client allows it.

| Client | Sends the header | Reaches a localhost server | Fits |
| --- | --- | --- | --- |
| Claude Code | yes | yes | yes |
| Claude Desktop, claude.ai (custom connector) | yes, as an API key | no: it connects from Anthropic's cloud | yes, on a public HTTPS address on port 443 |
| Claude Desktop (local config, through `mcp-remote`) | yes | yes | yes |
| ChatGPT (developer mode app) | no: OAuth or no sign-in only | no | no |
| OpenAI Responses API (`mcp` tool) | yes, in `headers` | no: it connects from OpenAI | yes, on a public HTTPS address |
| Gemini CLI | yes | yes | yes |
| opencode | yes | yes | yes |
| Cursor | yes | yes | yes |
| VS Code (Copilot agent mode) | yes | yes | yes |

### Claude Code

```bash
claude mcp add --transport http docusign https://ontology.school.edu/<platform>/docusign/mcp \
  --header "Authorization: Api-Token $ONTOLOGY_TOKEN" --scope user
```

`--scope` is `local` by default (this project, private), `project` (a `.mcp.json` shared through git) or `user` (every project). In `.mcp.json` the same server is `"docusign": {"type": "http", "url": "https://ontology.school.edu/<platform>/docusign/mcp", "headers": {"Authorization": "Api-Token ${ONTOLOGY_TOKEN}"}}` under `mcpServers`. Source: https://code.claude.com/docs/en/mcp

### Claude Desktop and claude.ai (custom connector)

Pro and Max: the connectors page, **+ Add**, **Add custom connector**. Team and Enterprise: **Organization settings > Connectors**, **Add**, **Custom**, **Web** (Owners only). Give the name `DocuSign eSignature` and the URL `https://ontology.school.edu/<platform>/docusign/mcp`, choose the **API key** sign-in, and send it as a **Custom header** named `Authorization` with the value `Api-Token <ibl.ai platform token>` (or as `Authorization: Bearer` with the key alone, which the gateway also takes).

Claude makes this connection from Anthropic's cloud, not from your computer, so the server must be reachable from the internet over HTTPS on port 443; a localhost or VPN-only server will not work this way. Source: https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp

For a server only your computer reaches, Claude Desktop runs the `mcp-remote` bridge from `claude_desktop_config.json` instead (the value goes in `env` because some clients do not escape spaces in arguments):

```json
{
  "mcpServers": {
    "docusign": {
      "command": "npx",
      "args": [
        "mcp-remote",
        "https://ontology.school.edu/<platform>/docusign/mcp",
        "--header",
        "Authorization:${AUTH_HEADER}"
      ],
      "env": {
        "AUTH_HEADER": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://github.com/geelen/mcp-remote

### ChatGPT

ChatGPT's developer-mode apps (custom MCP servers) offer OAuth, no authentication, or either; they cannot send this server's `Api-Token` header, so ChatGPT itself cannot connect to it today. Source: https://developers.openai.com/api/docs/guides/developer-mode

With the OpenAI API, the Responses API's `mcp` tool does send a header. OpenAI calls the server from its own side, so it must be on a public HTTPS address:

```json
{
  "model": "<model>",
  "input": "Which tools do you have from DocuSign eSignature?",
  "tools": [
    {
      "type": "mcp",
      "server_label": "docusign",
      "server_url": "https://ontology.school.edu/<platform>/docusign/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      },
      "require_approval": "always"
    }
  ]
}
```

`require_approval` is `always` by default; `never`, or a list of tool names, relaxes it, and `allowed_tools` keeps the model to some tools. Sources: https://developers.openai.com/api/docs/guides/tools-connectors-mcp and https://developers.openai.com/api/reference/resources/responses/methods/create

### Gemini CLI

`~/.gemini/settings.json` (every project) or `.gemini/settings.json` (this project); `httpUrl` is streamable HTTP:

```json
{
  "mcpServers": {
    "docusign": {
      "httpUrl": "https://ontology.school.edu/<platform>/docusign/mcp",
      "headers": {
        "Authorization": "Api-Token <ibl.ai platform token>"
      }
    }
  }
}
```

Source: https://geminicli.com/docs/tools/mcp-server/

### opencode

`opencode.json` in the project, or the global config; current opencode puts servers under `mcp.servers` and needs `oauth: false` for a server signed in by a header, since it tries OAuth on remote servers otherwise:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "docusign": {
        "type": "remote",
        "url": "https://ontology.school.edu/<platform>/docusign/mcp",
        "oauth": false,
        "headers": {
          "Authorization": "Api-Token {env:ONTOLOGY_TOKEN}"
        }
      }
    }
  }
}
```

Source: https://opencode.ai/docs/mcp-servers/

### Cursor

`~/.cursor/mcp.json` (every project) or `.cursor/mcp.json` (this project):

```json
{
  "mcpServers": {
    "docusign": {
      "url": "https://ontology.school.edu/<platform>/docusign/mcp",
      "headers": {
        "Authorization": "Api-Token ${env:ONTOLOGY_TOKEN}"
      }
    }
  }
}
```

Source: https://cursor.com/docs/mcp

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json` in the workspace, or the `mcp.json` of your user profile; VS Code asks for the key once and keeps it:

```json
{
  "inputs": [
    {
      "type": "promptString",
      "id": "ontology-token",
      "description": "ibl.ai platform token",
      "password": true
    }
  ],
  "servers": {
    "docusign": {
      "type": "http",
      "url": "https://ontology.school.edu/<platform>/docusign/mcp",
      "headers": {
        "Authorization": "Api-Token ${input:ontology-token}"
      }
    }
  }
}
```

Source: https://code.visualstudio.com/docs/agents/reference/mcp-configuration

More, with Codex CLI and your own code: [connecting agents and clients](../guides/connect-agents.md).
A worked run with a real client, with screenshots: [connecting opencode](../guides/connect-opencode.md).

## Quirks

- **Paging.** Lists take `count` and `start_position` (zero-based); `list_envelopes` allows `count` up to 1000 and returns `nextUri`. `from_date` is required on `list_envelopes` unless envelope or transaction IDs are given. Source: the parameter descriptions in the OpenAPI document.
- **Rate limits.** 3,000 API calls per hour per account by default (all integrations together), resetting on the hour; a burst cap of 500 calls per 30 seconds in production (200 in the developer environment); and **one status GET per envelope per 15 minutes** per app. Document downloads have their own small caps. Source: https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/
- **Version** is in the path (`/v2.1/`). The OpenAPI document's version is `v2.1`.
- **Refresh-token expiry.** If no call is made for the refresh token's lifetime (about 30 days), it expires and the user must consent again. JWT Grant avoids this; see "Host support needed".

## What was verified and how

- **Every path and query parameter** comes from DocuSign's published OpenAPI (Swagger 2) document, https://raw.githubusercontent.com/docusign/OpenAPI-Specifications/master/esignature.rest.swagger-v2.1.json, read by `node scripts/library.mjs docusign --check`, which passes.
- **12 of 13 tools read.** `create_envelope` writes: with `status: "sent"` it emails signers. The task did not require eSignature to be read-only; remove that tool if the customer wants no writes.
- **Token requests, scopes, userinfo:** https://developers.docusign.com/platform/auth/confidential-authcode-get-token/
- **Refresh token lifetime and renewal:** https://developers.docusign.com/platform/auth/reference/obtain-access-token/
- **Limits:** https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/
- **No live read was made.**

## Not verified

- **No live call.** The Apps and Keys steps are as the configure-app page names them; the page was not fetched for this note.
- **The example base URI** `na3.docusign.net` is illustrative; each account's comes from userinfo.

## Free test access

- **Free developer account** with a demo environment (envelopes there are not legally binding), sign-up at https://developers.docusign.com/ ("Create Developer Account"; the form is at https://go.docusign.com/o/sandbox/). Demo token host `account-d.docusign.com`, API host `demo.docusign.net`.

## Host support needed

- **Optional, for unattended use: JWT Grant.** DocuSign's recommended sign-in for a service acting as a user is the JWT Grant: the integration holds an RSA key pair, signs a JWT (`iss` integration key, `sub` user ID, `aud` `account.docusign.com`, `scope` `signature impersonation`) with RS256, and posts it as `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=<jwt>` to `/oauth/token`. It needs no refresh token and does not lapse after 30 days idle. The host does not support signing a JWT today, so this definition uses the refresh-token grant instead. Source: https://developers.docusign.com/platform/auth/jwt-get-token/ (not fetched for this note; the grant type is the one named on https://developers.docusign.com/platform/auth/reference/obtain-access-token/).

## Vendor documents the tools were cut from

- https://raw.githubusercontent.com/docusign/OpenAPI-Specifications/master/esignature.rest.swagger-v2.1.json (version v2.1)
