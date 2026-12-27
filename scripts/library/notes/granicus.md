# Granicus govDelivery

Verified: sources

## What the customer provides

- **The account's API address**: `https://api.govdelivery.com/api/account/` followed by the account code (production), or `https://stage-api.govdelivery.com/api/account/<code>` for the stage environment, which Granicus recommends for building and testing (Base URLs, https://developers.govdelivery.com/api/comm_cloud_v1/Content/API/Comm%20Cloud%20V1/API_CommCloudV1_BaseURL.htm ). The account code is on the Account Settings page of the Communications Cloud admin (Landing page, below).
- **A dedicated web services administrator** created in the Communications Cloud admin, with a dedicated email address and the least role that works; Granicus suggests the web services topic administrator role when account-level changes are not needed (https://developers.govdelivery.com/api/comm_cloud_v1/Content/API/Comm%20Cloud%20V1/API_CommCloudV1_Landing.htm ).
- **The Base64 of `user:password`** for that administrator, entered as the key (e.g. `printf 'user@agency.gov:password' | base64`).
- Granicus says API access starts by contacting Customer Support (support@granicus.com), who provide "an authorization token, a development environment, and other necessary information" (Landing page).

## How sign-in works

HTTP Basic, one fixed header, which the host supports: `Authorization: Basic <base64(user:password)>`. "The GovDelivery Web Service API uses basic HTTP authentication" (https://developers.govdelivery.com/api/comm_cloud_v1/Content/API/Comm%20Cloud%20V1/API_CommCloudV1_Authentication.htm ). The same page warns that API administrators' passwords expire under the organization's password policy, so the key must be replaced when the password changes. Unauthenticated `GET /api/account/TEST/topics.xml` answered 401 `HTTP Basic: Access denied.` on both api.govdelivery.com and stage-api.govdelivery.com (2026-12-26).

## Quirks

- **XML.** Every path ends in `.xml` and answers XML.
- **The account code is in the base URL**, so tool paths start after it (`/topics.xml`).
- **Subscriber IDs are Base64.** `encoded_subscriber_id` is the Base64 of the email address, or of country code + `+` + digits for a phone (e.g. `1+5555555555`) (Read a Subscriber page).
- **Paging.** Sent bulletins come 25 at a time, newest first; `start_at` takes the last `to-param` of the page (List Sent Bulletins page).
- **No writes.** Creating, sending and scheduling bulletins, and changing subscribers and subscriptions, reach the public, so none was included.
- **Docs address.** https://developer.govdelivery.com/api/comm_cloud_v1/ redirects to Granicus's support site; the reference itself is served at developers.govdelivery.com (plural).

## What was verified and how

- **No OpenAPI document.** All 10 tools are hand-written, each checked against its Granicus reference page under https://developers.govdelivery.com/api/comm_cloud_v1/Content/API/Comm%20Cloud%20V1/ : `API_CommCloudV1_Topics_ListTopics.htm`, `_Topics_ReadTopic.htm`, `_Topics_ListTopicCategories.htm`, `_Categories_ListCategories.htm`, `_Categories_ReadCategory.htm`, `_Subscribers_ReadSubscriber1.htm`, `_Subscribers_ListTopics.htm`, `_Bulletins_ListSentBulletins.htm`, `_Bulletins_ListDraftBulletins.htm`, `_Bulletins_ReadBulletin.htm`. Descriptions list the fields in each page's example output.
- `node scripts/library.mjs granicus --check` passes (10 endpoints).
- **Live:** only the unauthenticated 401s above. 0 of 10 tools returned data.

## Not verified

- Every tool's response with real credentials.
- Whether the API also answers JSON (the pages show only `.xml`).
- Rate limits: none found on the pages read.
- Which role is the least one that can read subscribers and bulletins.

## Free test access

None self-serve. Granicus's Landing page says Customer Support provides a development (stage) environment to customers who ask; stage-api.govdelivery.com is that environment's address.

## Host support needed

None. Nice to have: a sign-in that takes a user name and password and builds the Basic header, so the customer does not have to Base64-encode it.
