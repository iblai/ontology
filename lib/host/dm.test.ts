import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAuthorization, platformGrants, resolveCaller, schemesFor } from "./dm";

// As the DM answers a credential with no ontology grant, whose owner administers acme or not.
const ownedBy = (admin: boolean) => async (url: string) => {
  if (url.includes("/rbac/permissions/")) return Response.json({});
  if (url.includes("/token/verify/")) return Response.json({ username: "ada", email: "" });
  return Response.json([{ username: "ada", key: "acme", active: true, is_admin: admin }]);
};

describe("platformGrants", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("asks ibl.ai for each platform and never answers one with another's grants", async () => {
    // As the DM: grants for the token's own platform, a 403 for any other iblai-org.
    const denied = { detail: "iblai-org does not match the token's platform." };
    const fetch = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async (_url, init) =>
      new Headers(init.headers).get("iblai-org") === "acme"
        ? Response.json({ "/platforms/acme/": { actions: ["*"] } })
        : Response.json(denied, { status: 403 }),
    );
    vi.stubGlobal("fetch", fetch);
    await expect(platformGrants("Token", "one", "acme")).resolves.toHaveProperty([
      "/platforms/acme/",
    ]);
    await expect(platformGrants("Token", "one", "beta")).rejects.toThrow(/does not match/);
    await expect(platformGrants("Token", "one", "acme")).resolves.toBeTruthy();
    await expect(platformGrants("Token", "one", "beta")).rejects.toThrow(/does not match/);
    expect(fetch.mock.calls.map(([, init]) => new Headers(init.headers).get("iblai-org"))).toEqual([
      "acme",
      "beta",
    ]);
  });

  it("refuses a call that names no platform before asking anyone", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    vi.stubGlobal("fetch", fetch);
    await expect(resolveCaller("Token one", "../acme")).rejects.toThrow(/platform’s key/);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("resolveCaller", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lends a platform admin’s own API key everything, with no grant", async () => {
    vi.stubGlobal("fetch", ownedBy(true));
    await expect(resolveCaller("Api-Token admin-key", "acme")).resolves.toMatchObject({
      subject: "ibl:ada",
      admin: true,
      scope: { everything: true, allToolsets: true, console: true },
    });
  });

  it("refuses the key of an owner who is no admin and holds no grant", async () => {
    vi.stubGlobal("fetch", ownedBy(false));
    await expect(resolveCaller("Api-Token member-key", "acme")).rejects.toThrow(
      /no ontology grant/,
    );
  });
});

describe("a firewall in front of ibl.ai", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  // The 403 of each firewall seen on api.iblai.app. None of them read the credential.
  const BLOCKS: Record<string, () => Response> = {
    Cloudflare: () =>
      new Response("<!doctype html><title>403 Access Forbidden</title>", {
        status: 403,
        headers: { "content-type": "text/html", "cf-ray": "a6e9-EWR" },
      }),
    "the gateway": () => Response.json({ error: "forbidden" }, { status: 403 }),
    "Oracle Cloud": () =>
      Response.json({ code: "403", message: "Forbidden", RequestId: "1" }, { status: 403 }),
  };
  const CALLS = ["/rbac/permissions/", "/token/verify/", "/users/platforms/"];

  it.each(Object.keys(BLOCKS).flatMap((by) => CALLS.map((call) => [by, call])))(
    "is named when %s blocks %s, and the next call asks again",
    async (by, call) => {
      let blocked = true;
      vi.stubEnv("ONTOLOGY_DM_URL", "https://dm.example.test/dm");
      vi.stubGlobal("fetch", async (url: string) =>
        blocked && url.includes(call) ? BLOCKS[by]() : ownedBy(true)(url),
      );
      const ask = () => resolveCaller(`Token ${by}${call}`, "acme");
      await expect(ask()).rejects.toMatchObject({
        status: 503,
        message: expect.stringContaining("a firewall in front of dm.example.test blocked"),
      });
      blocked = false;
      await expect(ask()).resolves.toMatchObject({ admin: true });
    },
  );

  it("is named with Cloudflare’s ray, which finds the rule", async () => {
    vi.stubGlobal("fetch", async () => BLOCKS.Cloudflare());
    await expect(resolveCaller("Token ray", "acme")).rejects.toThrow("(cf-ray a6e9-EWR)");
  });

  it.each([[{ detail: "Invalid token." }], [{}]])(
    "is not blamed for ibl.ai’s own %j",
    async (own) => {
      vi.stubGlobal("fetch", async () => Response.json(own, { status: 403 }));
      const credential = `Token own-${Object.keys(own).length}`;
      await expect(resolveCaller(credential, "acme")).rejects.toMatchObject({ status: 401 });
    },
  );
});

describe("parseAuthorization", () => {
  it("takes the three schemes in any case", () => {
    expect(parseAuthorization("Token abc")).toEqual({ scheme: "Token", credential: "abc" });
    expect(parseAuthorization("api-token k1")).toEqual({ scheme: "Api-Token", credential: "k1" });
    expect(parseAuthorization("BEARER  x ")).toEqual({ scheme: "Bearer", credential: "x" });
  });

  it("refuses no header, no credential and any other scheme", () => {
    expect(parseAuthorization(null)).toBeNull();
    expect(parseAuthorization("")).toBeNull();
    expect(parseAuthorization("Token")).toBeNull();
    expect(parseAuthorization("Token   ")).toBeNull();
    expect(parseAuthorization("Basic abc")).toBeNull();
    expect(parseAuthorization("constructor abc")).toBeNull();
    expect(parseAuthorization(" Token abc")).toBeNull();
  });
});

describe("schemesFor", () => {
  it("tries Bearer as a token, then as an API key", () => {
    expect(schemesFor("Bearer")).toEqual(["Token", "Api-Token"]);
    expect(schemesFor("Token")).toEqual(["Token"]);
    expect(schemesFor("Api-Token")).toEqual(["Api-Token"]);
  });
});
