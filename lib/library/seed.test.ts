// The seed script builds the console's save request for each way a system signs in, and the
// how-to script describes it. Both are plain .mjs files that vitest imports as they are.

import { describe, expect, it } from "vitest";
import { filled, requestOf } from "@/scripts/seed.mjs";
import { notesOf, pageOf } from "@/scripts/system-docs.mjs";
import type { HostApiInput } from "@/lib/host/types";
import type { ReadyApi, ReadyAuth } from "./types";

const ready = (auth: ReadyAuth, extra: Partial<ReadyApi> = {}): ReadyApi => ({
  id: "acme-sis",
  name: "Acme SIS",
  abbr: "Ac",
  color: "#000000",
  baseUrl: "",
  example: "https://sis.school.edu",
  hint: "A key from Settings.",
  auth,
  sources: [],
  endpoints: [
    {
      name: "list_students",
      method: "GET",
      path: "/students",
      description: "Lists students.",
      query: [],
    },
    {
      name: "get_site",
      method: "GET",
      path: "/rest/server.php",
      description: "Returns the site.",
      query: [],
      fixed: { wsfunction: "core_webservice_get_site_info", format: "json" },
    },
  ],
  ...extra,
});

const env = { KEY: "k-123456", SECRET: "s-123456", REFRESH: "r-123456", SUB: "sub-123456" };
const item = (extra: Record<string, unknown> = {}) => ({
  system: "acme-sis",
  baseUrl: "https://sis.school.edu/",
  ...extra,
});

describe("filled", () => {
  it("reads each ${NAME} from the environment, and stops on one that is not set", () => {
    expect(filled("Bearer ${KEY}", env, "x")).toBe("Bearer k-123456");
    expect(filled(undefined, env, "x")).toBe("");
    expect(() => filled("${MISSING}", env, "acme")).toThrow(
      "acme: the environment variable MISSING is not set.",
    );
  });
});

// What the console's save call is sent, typed as the call takes it.
const req = (...args: Parameters<typeof requestOf>) => requestOf(...args) as HostApiInput;

describe("requestOf", () => {
  it("names each tool behind the system's name, keeps fixed values, and trims the address", () => {
    const body = req(item({ key: "${KEY}" }), ready({ header: "X-Key: " }), env);
    expect(body.baseUrl).toBe("https://sis.school.edu");
    expect(body.authHeader).toBe("X-Key: k-123456");
    expect(body.endpoints.map((e: { name: string }) => e.name)).toEqual([
      "acme_sis_list_students",
      "acme_sis_get_site",
    ]);
    expect(body.endpoints[1].fixed).toEqual({
      wsfunction: "core_webservice_get_site_info",
      format: "json",
    });
  });

  it("puts the key in the query for a system that takes it there", () => {
    const body = req(item({ key: "${KEY}" }), ready({ query: "wstoken" }), env);
    expect(body).toMatchObject({ authHeader: "", authQuery: "wstoken=k-123456" });
    expect(body.oauth).toBeUndefined();
    expect(() => req(item(), ready({ query: "wstoken" }), env)).toThrow(/give a key/);
  });

  it("sends a second key beside a refresh-token sign-in", () => {
    const auth: ReadyAuth = {
      oauth: {
        grant: "refresh_token",
        tokenUrl: "https://oauth2.example/token",
        clientAuth: "basic",
        scope: "",
        header: "Bb-Api-Subscription-Key: ",
      },
    };
    const given = { clientId: "app", clientSecret: "${SECRET}", refreshToken: "${REFRESH}" };
    const body = req(item({ ...given, key: "${SUB}" }), ready(auth), env);
    expect(body.authHeader).toBe("Bb-Api-Subscription-Key: sub-123456");
    expect(body.oauth).toEqual({
      grant: "refresh_token",
      clientAuth: "basic",
      tokenUrl: "https://oauth2.example/token",
      clientId: "app",
      scope: "",
      clientSecret: "s-123456",
      refreshToken: "r-123456",
    });
    expect(() => req(item(given), ready(auth), env)).toThrow(
      /give a key, sent as Bb-Api-Subscription-Key:/,
    );
  });

  it("takes a password grant with the key and secret, and its token address under the API", () => {
    const auth: ReadyAuth = {
      oauth: { grant: "password", tokenUrl: "./token", clientAuth: "body", scope: "" },
    };
    const body = req(item({ clientId: "key", clientSecret: "${SECRET}" }), ready(auth), env);
    expect(body.oauth).toMatchObject({
      grant: "password",
      tokenUrl: "./token",
      clientId: "key",
      clientSecret: "s-123456",
    });
    expect(body.authHeader).toBe("");
    expect(() => req(item({ clientSecret: "x" }), ready(auth), env)).toThrow(/give a clientId/);
  });

  it("takes OAuth 1.0a with no token address", () => {
    const auth: ReadyAuth = {
      oauth: { grant: "oauth1", tokenUrl: "", clientAuth: "body", scope: "" },
    };
    const body = req(item({ clientId: "ck", clientSecret: "${SECRET}" }), ready(auth), env);
    expect(body.oauth).toMatchObject({ grant: "oauth1", tokenUrl: "", clientId: "ck" });
    const traded: ReadyAuth = {
      oauth: { grant: "client_credentials", tokenUrl: "", clientAuth: "body", scope: "" },
    };
    expect(() => req(item({ clientId: "ck", clientSecret: "x" }), ready(traded), env)).toThrow(
      /give a tokenUrl/,
    );
  });

  it("asks for an API key alone when the key is traded for a token", () => {
    const auth: ReadyAuth = {
      oauth: { grant: "api_key", tokenUrl: "/auth", clientAuth: "basic", scope: "" },
    };
    const body = req(item({ clientSecret: "${KEY}" }), ready(auth), env);
    expect(body.oauth).toMatchObject({ grant: "api_key", clientId: "", clientSecret: "k-123456" });
  });
});

describe("the how-to pages", () => {
  const notes = notesOf(
    [
      "# Acme SIS",
      "",
      "Lead line.",
      "",
      "Verified: live-partly",
      "",
      "## How sign-in works",
      "",
      "It works.",
      "",
      "## Host support needed",
      "",
      "Uses the host's key in the query.",
    ].join("\n"),
  );

  it("reads a notes file as its title, lead, verified line and sections", () => {
    expect(notes).toEqual({
      title: "Acme SIS",
      lead: "Lead line.",
      verified: "live-partly",
      sections: {
        "How sign-in works": "It works.",
        "Host support needed": "Uses the host's key in the query.",
      },
    });
    expect(notesOf(null)).toEqual({ title: "", lead: "", verified: "", sections: {} });
  });

  it("says the key goes in the query, shows each fixed value, and seeds the key", () => {
    const page = pageOf("acme-sis", ready({ query: "wstoken" }), notes);
    expect(page).toContain("`wstoken=<key>`");
    expect(page).toContain("never a tool parameter");
    expect(page).toContain(
      "`GET /rest/server.php?wsfunction=core_webservice_get_site_info&format=json`",
    );
    expect(page).toContain('"key": "${ACME_SIS_KEY}"');
  });

  it("describes OAuth 1.0a, the password grant and a second key, each with its seed fields", () => {
    const signed = pageOf(
      "acme-sis",
      ready({ oauth: { grant: "oauth1", tokenUrl: "", clientAuth: "body", scope: "" } }),
      notes,
    );
    expect(signed).toContain("Two-legged OAuth 1.0a with the PLAINTEXT signature");
    expect(signed).not.toContain('"tokenUrl"');
    expect(signed).toContain('"clientId": "…"');

    const owner = pageOf(
      "acme-sis",
      ready({ oauth: { grant: "password", tokenUrl: "./token", clientAuth: "body", scope: "" } }),
      notes,
    );
    expect(owner).toContain("password grant");
    expect(owner).toContain("`./token`, under the system's own address");
    expect(owner).toContain("username and password in the form body");

    const both = pageOf(
      "acme-sis",
      ready({
        oauth: {
          grant: "refresh_token",
          tokenUrl: "https://oauth2.example/token",
          clientAuth: "basic",
          scope: "",
          header: "Bb-Api-Subscription-Key: ",
        },
      }),
      notes,
    );
    expect(both).toContain("a second key, `Bb-Api-Subscription-Key: <key>`");
    expect(both).toContain('"refreshToken": "${ACME_SIS_REFRESH_TOKEN}"');
    expect(both).toContain('"key": "${ACME_SIS_KEY}"');
  });

  it("gives a system with notes and no definition a page that says why", () => {
    const page = pageOf("acme-sis", null, notes);
    expect(page).toContain("# Acme SIS and ibl.ai: not built yet, and why");
    expect(page).toContain("has no ready-made tools yet");
    expect(page).not.toContain("## Seed it into a deployment");
  });
});
