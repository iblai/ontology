// Ready-made API definitions: what the HTTP API form is filled with when a tile is picked.
// The definitions themselves are built by scripts/library.mjs.

import type { HostApiEndpoint, HostApiOAuth } from "@/lib/host/types";

/** A ready-made system's tile in the catalog. */
export type ReadyTile = { id: string; name: string; abbr: string; color: string };

/**
 * How a ready-made API signs in: a header to finish with the key, a query parameter the key goes
 * in, or an OAuth sign-in (OAuth 1.0a among them), perhaps with a second key in a header.
 */
export type ReadyAuth =
  | { header: string } // "Authorization: Bearer ", or "" when the API takes no key
  | { query: string } // "wstoken": the key's query parameter, sent on every call (Moodle)
  | {
      oauth: Pick<HostApiOAuth, "grant" | "tokenUrl" | "clientAuth" | "scope"> & {
        tokenExample?: string; // a token address of the shape, when each customer has their own
        header?: string; // "Bb-Api-Subscription-Key: ": a second key sent beside the token
      };
    };

export type ReadyApi = ReadyTile & {
  baseUrl: string; // "" when each customer has their own address
  example: string; // an address of that shape
  hint: string; // where the key or the client comes from, one line
  auth: ReadyAuth;
  ask?: string[]; // its POSTs that only ask a question: ticked as a read is
  sources: { url: string; version: string }[]; // the vendor documents it was cut from
  endpoints: HostApiEndpoint[]; // named without the API's name, which a save puts before each
};

/** A ready-made endpoint's name as a tool's: behind the API's own name. */
export const toolName = (api: string, endpoint: string) =>
  `${api.replaceAll("-", "_")}_${endpoint}`.slice(0, 64);
