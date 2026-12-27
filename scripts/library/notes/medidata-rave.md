# Medidata Rave EDC (Rave Web Services)

Verified: live-partly

## What the customer provides

- **The Rave URL with the Rave Web Services directory**, e.g. `https://innovate.mdsol.com/RaveWebServices` (Medidata's developer host) or the customer's own `https://{name}.mdsol.com/RaveWebServices`. Medidata's client library builds the base URL exactly so: "the domain name to end with 'mdsol.com' and the virtual directory to be 'RaveWebServices'" (https://github.com/mdsol/rwslib/blob/develop/docs/source/getting_started.rst).
- **A dedicated Rave integration user** with read rights on the studies the agent needs. The same page: "Requests can be authenticated through Basic Authentication by providing a Rave (not iMedidata) username and password."
- **The credential the host stores** is the Base64 of `username:password`, e.g. `printf 'rws_agent:PASSWORD' | base64`, sent after `Authorization: Basic `.

## How sign-in works

- **HTTP Basic with a Rave user name and password**, a fixed header. Calls run with that user's rights in Rave.
- **Passwords expire.** Medidata's page notes that "a user account associated with MAuth App ID does not have password expiry so MAuth is a better approach to long-term integrations". With Basic, the customer must renew the stored credential whenever Rave forces a password change.
- **MAuth does not fit.** Medidata's preferred machine sign-in signs each request with an app UUID and an RSA private key (`requests_mauth`). The host does not sign requests.

## Quirks

- **Answers are ODM XML (CDISC), not JSON**, except `get_version` (plain text). The agent receives the XML as text.
- **Study and environment are one value**: `project(environment)`, e.g. `Mediflex(Prod)`, both in the path (`study_env`) and in the `studyoid` query parameter, as rwslib writes it (`"%s(%s)" % (project_name, environment_name)`). The parentheses are sent URL-encoded as `%28`/`%29` by most clients; whether Rave accepts both forms was not confirmed (both answered 401 unauthenticated).
- **Clinical data extracts can be large.** `get_study_data` returns a whole study environment; use `start` for an incremental extract, or the form or subject tools.
- **Audit records page by ID**: `startid` and `per_page` (100 by default).
- **No writes.** Rave's data-posting endpoint (`webservice.aspx?PostODMClinicalData`) was left out on purpose.

## What was verified and how

- **Medidata's own API reference (learn.medidata.com, "Rave Web Services" bundle) is behind a Medidata sign-in**: `https://learn.medidata.com/en-US/bundle/rave-web-services/page/odm_operational_data_model_adapter.html` answered 302 to `/login` on 2026-12-26. So every path and parameter was taken from **Medidata's own open-source RWS client in its GitHub organisation**, https://github.com/mdsol/rwslib (branch `develop`, last pushed 2026-11-04): `rwslib/rws_requests/__init__.py` (`VersionRequest`, `ClinicalStudiesRequest`, `MetadataStudiesRequest`, `StudyVersionsRequest`, `StudyVersionRequest`, `StudyDraftsRequest`, `StudySubjectsRequest`, `StudyDatasetRequest`, `SubjectDatasetRequest`), `rwslib/rws_requests/odm_adapter.py` (`AuditRecordsRequest`, `SitesMetadataRequest`, `UsersRequest`) and `docs/source/getting_started.rst` (base URL and sign-in).
- `node scripts/library.mjs medidata-rave --check` passes (13 endpoints).
- **Live, without credentials, against `https://innovate.mdsol.com/RaveWebServices`, 2026-12-26:**
  - `GET /version` answered 200 `1.16.0` (text/plain) and `GET /version/build` answered `2026.1.0.0`: `get_version` works with no sign-in.
  - `GET /studies`, `GET /metadata/studies`, `GET /metadata/studies/Mediflex/versions`, `GET /studies/Mediflex(Prod)/subjects`, `GET /studies/Mediflex%28Prod%29/datasets/regular`, `GET /datasets/Sites.odm` and `GET /datasets/ClinicalAuditRecords.odm?studyoid=Mediflex(Prod)` each answered 401 "Authorization Header not provided": the paths exist and want the Basic header.

## Not verified

- **No authenticated call**, so no tool except `get_version` has returned data.
- The paths come from Medidata's client library, not from the signed-in reference; a Medidata customer with learn.medidata.com access should compare them with the "Rave Web Services" bundle, in particular the query options (`status`, `include`, `subjectKeyType`, `links`, the dataset suffixes, `mode`).
- Whether the gateway passes an XML answer through unchanged.

## Free test access

None self-service. Medidata's rwslib page says integration access to a Rave environment comes through Medidata's _Developer Central_ programme, by application: https://www.mdsol.com/en/who-we-are/clients-partners/developer-central/ . Customers use their own Rave URL and a test study environment.

## Host support needed

- None for Basic sign-in (the customer Base64-encodes `username:password` themselves).
- MAuth (Medidata's non-expiring machine sign-in) would need request signing with an RSA key.
