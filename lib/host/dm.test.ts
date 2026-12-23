import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAuthorization, platformGrants, resolveCaller, schemesFor } from "./dm";
import type { Grants } from "./grants";

const WHO = "/token/verify/";
const MEMBERSHIPS = "/users/platforms/";
const ADMIN = "/student-mentor-creation/status/";
const GRANTS = "/rbac/permissions/";

type Answer = (url: string, init: RequestInit) => Response;
const says = (body: unknown) => () => Response.json(body);
const refuses = (status: number, detail: string) => () => Response.json({ detail }, { status });
const DENIED = "You do not have permission to perform this action.";

// The DM's answers to a credential of acme. Its owner also administers beta.
const ofAcme = (grants: Grants, admin: boolean): Record<string, Answer> => ({
  [WHO]: says({ username: "ada", email: "" }),
  [MEMBERSHIPS]: says([
    { username: "ada", key: "acme", active: true, is_admin: admin },
    { username: "ada", key: "beta", active: true, is_admin: true },
  ]),
  [ADMIN]: (url) =>
    admin && new URL(url).searchParams.get("platform_key") === "acme"
      ? Response.json({ allow_students_to_create_mentors: false, platform_key: "acme" })
      : refuses(403, DENIED)(),
  [GRANTS]: (_url, init) =>
    new Headers(init.headers).get("iblai-org") === "acme"
      ? Response.json(grants)
      : refuses(403, "iblai-org does not match the token's platform.")(),
});
const held = (grant: string) => ({ [`/custom/ontology/${grant}/`]: { actions: ["Ontology/*"] } });
const AN_ADMIN = ofAcme({}, true);
const A_MEMBER = ofAcme(held("console"), false);
const A_TOOLSET_KEY = { ...ofAcme(held("toolsets/advising"), false), [WHO]: refuses(403, DENIED) };

/** Stands in for ibl.ai; the calls it gets, in order. */
function ibl(answers: Record<string, Answer>): string[] {
  const asked: string[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const call = Object.keys(answers).find((path) => url.includes(path)) ?? url;
    asked.push(call);
    return answers[call](url, init);
  });
  return asked;
}

// Answers are kept for the whole file, so each case brings a credential of its own.
let made = 0;
const fresh = (scheme = "Token") => `${scheme} credential-${++made}`;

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
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each(["Token", "Api-Token"])(
    "lends a platform admin’s own %s everything, without reading a grant",
    async (scheme) => {
      const asked = ibl(AN_ADMIN);
      await expect(resolveCaller(fresh(scheme), "acme")).resolves.toMatchObject({
        subject: "ibl:ada",
        admin: true,
        scope: { everything: true, allToolsets: true, console: true },
      });
      expect(asked).toEqual([WHO, MEMBERSHIPS, ADMIN]);
    },
  );

  it("lends a member and a toolset’s key what they are granted, and no more", async () => {
    let asked = ibl(A_MEMBER);
    await expect(resolveCaller(fresh(), "acme")).resolves.toMatchObject({
      subject: "ibl:ada",
      admin: false,
      scope: { everything: false, allToolsets: false, toolsets: [], console: true },
    });
    expect(asked).toEqual([WHO, MEMBERSHIPS, GRANTS]);
    asked = ibl(A_TOOLSET_KEY);
    await expect(resolveCaller(fresh("Api-Token"), "acme")).resolves.toMatchObject({
      subject: expect.stringMatching(/^ibl-key:[0-9a-f]{12}$/),
      admin: false,
      scope: { everything: false, allToolsets: false, toolsets: ["advising"], console: false },
    });
    expect(asked).toEqual([WHO, GRANTS]);
  });

  it("refuses the key of an owner who is no admin and holds no grant", async () => {
    // The DM's admin check passes any key of its platform that acts as its owner.
    const asked = ibl({ ...ofAcme({}, false), [ADMIN]: says({ platform_key: "acme" }) });
    await expect(resolveCaller(fresh("Api-Token"), "acme")).rejects.toMatchObject({
      status: 403,
      message: expect.stringContaining("no ontology grant"),
    });
    expect(asked).toEqual([WHO, MEMBERSHIPS, GRANTS]);
  });

  it("refuses a credential of another platform, though its owner administers this one", async () => {
    const asked = ibl(AN_ADMIN);
    await expect(resolveCaller(fresh(), "beta")).rejects.toMatchObject({
      status: 401,
      message: expect.stringContaining("does not match the token's platform"),
    });
    expect(asked).toEqual([WHO, MEMBERSHIPS, ADMIN, GRANTS]);
  });

  it.each([400, 403, 404, 500])(
    "lets an admin’s grants decide when the admin check answers %i",
    async (status) => {
      const no = () => Response.json({ detail: "No.", platform_key: "acme" }, { status });
      const asked = ibl({ ...AN_ADMIN, [ADMIN]: no });
      await expect(resolveCaller(fresh(), "acme")).resolves.toMatchObject({ admin: true });
      expect(asked).toEqual([WHO, MEMBERSHIPS, ADMIN, GRANTS]);
    },
  );

  it.each([
    ["a proxy’s page", () => new Response("<!doctype html><title>Blocked</title>")],
    ["another platform’s answer", says({ platform_key: "beta" })],
  ])("takes no 200 of the admin check for a yes when it is %s", async (_what, answer) => {
    const asked = ibl({ ...AN_ADMIN, [ADMIN]: answer, [GRANTS]: refuses(403, "Not yours.") });
    await expect(resolveCaller(fresh(), "acme")).rejects.toMatchObject({ status: 401 });
    expect(asked).toEqual([WHO, MEMBERSHIPS, ADMIN, GRANTS]);
  });

  it("asks again about an admin after a minute, and who they are after five", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const credential = fresh();
    const after = async (seconds: number) => {
      vi.advanceTimersByTime(seconds * 1000);
      const asked = ibl(AN_ADMIN);
      await expect(resolveCaller(credential, "acme")).resolves.toMatchObject({ admin: true });
      return asked;
    };
    expect(await after(0)).toEqual([WHO, MEMBERSHIPS, ADMIN]);
    expect(await after(59)).toEqual([]);
    expect(await after(1)).toEqual([ADMIN]);
    expect(await after(240)).toEqual([WHO, MEMBERSHIPS, ADMIN]);
  });
});

describe("a firewall in front of ibl.ai", () => {
  afterEach(() => {
    vi.useRealTimers();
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
  const blocks = (...calls: string[]) =>
    Object.fromEntries(calls.map((call) => [call, BLOCKS.Cloudflare]));

  it.each(["Token", "Api-Token", "Bearer"])(
    "that blocks the grants keeps no admin’s %s out",
    async (scheme) => {
      ibl({ ...AN_ADMIN, ...blocks(GRANTS) });
      await expect(resolveCaller(fresh(scheme), "acme")).resolves.toMatchObject({
        admin: true,
        scope: { everything: true, allToolsets: true, console: true },
      });
    },
  );

  it("that blocks the grants keeps no admin’s key out when it comes as a Bearer", async () => {
    const asToken = (init: RequestInit) =>
      new Headers(init.headers).get("authorization")?.startsWith("Token ");
    ibl({
      ...AN_ADMIN,
      ...blocks(GRANTS),
      [WHO]: (url, init) =>
        asToken(init) ? refuses(401, "Invalid token.")() : AN_ADMIN[WHO](url, init),
    });
    await expect(resolveCaller(fresh("Bearer"), "acme")).resolves.toMatchObject({
      scheme: "Api-Token",
      admin: true,
    });
  });

  it.each(
    Object.keys(BLOCKS).flatMap((by) => [WHO, MEMBERSHIPS, GRANTS].map((call) => [by, call])),
  )("is named to a member when %s blocks %s, and the next call asks again", async (by, call) => {
    vi.stubEnv("ONTOLOGY_DM_URL", "https://dm.example.test/dm");
    const credential = fresh();
    ibl({ ...A_MEMBER, [call]: BLOCKS[by] });
    await expect(resolveCaller(credential, "acme")).rejects.toMatchObject({
      status: 503,
      message: expect.stringContaining("a firewall in front of dm.example.test blocked"),
    });
    ibl(A_MEMBER);
    await expect(resolveCaller(credential, "acme")).resolves.toMatchObject({
      scope: { console: true },
    });
  });

  it.each([
    ["a toolset’s key", A_TOOLSET_KEY, blocks(GRANTS)],
    ["an admin blocked on both calls", AN_ADMIN, blocks(ADMIN, GRANTS)],
  ])("is named to %s, who gets in once it is lifted", async (_who, answers, blocked) => {
    const credential = fresh();
    ibl({ ...answers, ...blocked });
    await expect(resolveCaller(credential, "acme")).rejects.toMatchObject({ status: 503 });
    ibl(answers);
    await expect(resolveCaller(credential, "acme")).resolves.toBeTruthy();
  });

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

  it("is not blamed for an ended session, which ibl.ai is asked about once a minute", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const asked = ibl({ ...AN_ADMIN, ...blocks(GRANTS), [WHO]: refuses(401, "Invalid token.") });
    const credential = fresh();
    for (const seconds of [0, 59, 1]) {
      vi.advanceTimersByTime(seconds * 1000);
      await expect(resolveCaller(credential, "acme")).rejects.toMatchObject({
        status: 401,
        message: "The ibl.ai platform refused this token: Invalid token.",
      });
    }
    expect(asked).toEqual([WHO, WHO]);
  });

  it("is not blamed for an admin’s session that ends while who they are is still kept", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const credential = fresh();
    ibl(AN_ADMIN);
    await expect(resolveCaller(credential, "acme")).resolves.toMatchObject({ admin: true });
    vi.advanceTimersByTime(60_000);
    const ended = refuses(401, "Invalid token.");
    const asked = ibl({ [WHO]: ended, [MEMBERSHIPS]: ended, [ADMIN]: ended, ...blocks(GRANTS) });
    await expect(resolveCaller(credential, "acme")).rejects.toMatchObject({
      status: 401,
      message: "The ibl.ai platform refused this token: Invalid token.",
    });
    expect(asked).toEqual([ADMIN]);
  });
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
