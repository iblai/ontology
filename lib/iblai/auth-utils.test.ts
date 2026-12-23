import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  leaveForSignIn,
  redirectToAuthSpa,
  REFUSED_AGAIN_MS,
  renewIfEnded,
  renewSession,
  safeRedirectPath,
  SIGNED_IN_AT,
  tokenRefreshUrl,
} from "./auth-utils";

vi.mock("@iblai/iblai-js/web-utils", () => ({
  clearCurrentTenantCookie: () => {},
  handleTenantSwitch: async () => {},
}));

const NOW = Date.parse("2026-12-23T12:00:00Z");
const PAST = "2026-12-23T11:59:59Z";
const LATER = "2026-12-24T12:00:00Z";
const SESSION = {
  axd_token: "axd",
  axd_token_expires: LATER,
  dm_token: "dm",
  dm_token_expires: LATER,
  userData: JSON.stringify({ user_nicename: "ada" }),
  current_tenant: JSON.stringify({ key: "acme" }),
};

function storage(entries: Record<string, string>) {
  const kept = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
}

/** A tab on /map?dissect=1 holding `stored`; ibl.ai answers `answer` when asked about its session. */
function tab(
  stored: Record<string, string> = {},
  { answer = 200, signedInAt = 0 }: { answer?: number; signedInAt?: number } = {},
) {
  const local = storage(stored);
  const location = {
    origin: "https://console.example.test",
    pathname: "/map",
    search: "?dissect=1",
    href: "",
  };
  const ask = vi.fn<typeof fetch>(async () => new Response(null, { status: answer }));
  vi.stubGlobal("window", {
    localStorage: local,
    location,
    __ENV__: {
      NEXT_PUBLIC_AUTH_URL: "https://login.example.test",
      NEXT_PUBLIC_API_BASE_URL: "https://api.example.test",
    },
  });
  vi.stubGlobal("localStorage", local);
  vi.stubGlobal("sessionStorage", storage(signedInAt ? { [SIGNED_IN_AT]: `${signedInAt}` } : {}));
  vi.stubGlobal("fetch", ask);
  return { local, ask, went: () => location.href };
}

const RENEWAL =
  "https://login.example.test/login/complete?redirect-to=https%3A%2F%2Fconsole.example.test" +
  "&redirect-path=%2Fmap%3Fdissect%3D1&tenant=acme";
const SIGN_IN =
  "https://login.example.test/login?app=custom&redirect-to=https://console.example.test";
const SIGN_OUT = `${SIGN_IN}&logout=1`;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("tokenRefreshUrl", () => {
  it("renews for the session's platform and returns to this page with its query", () => {
    tab(SESSION);
    expect(tokenRefreshUrl()).toBe(RENEWAL);
  });

  it("names no platform when the session holds none", () => {
    tab();
    expect(new URL(tokenRefreshUrl()).searchParams.has("tenant")).toBe(false);
  });
});

describe("renewSession", () => {
  it("goes to the renewal, past a return path left by an earlier trip", () => {
    const { went, local } = tab({ ...SESSION, redirectTo: "/catalog" });
    renewSession();
    expect(went()).toBe(RENEWAL);
    expect(local.getItem("redirectTo")).toBeNull();
  });

  it("signs out instead when the session was refused right after a sign-in, and keeps the page", () => {
    const { went, local } = tab(SESSION, { signedInAt: NOW - REFUSED_AGAIN_MS + 1 });
    renewSession();
    expect(went()).toBe(SIGN_OUT);
    expect(local.getItem("redirectTo")).toBe("/map?dissect=1");
  });

  it("renews again once that sign-in is a minute old", () => {
    const { went } = tab(SESSION, { signedInAt: NOW - REFUSED_AGAIN_MS });
    renewSession();
    expect(went()).toBe(RENEWAL);
  });
});

describe("renewIfEnded", () => {
  it.each(["axd_token_expires", "dm_token_expires"])(
    "renews on a passed %s, unasked",
    async (key) => {
      const { went, ask } = tab({ ...SESSION, [key]: PAST });
      await expect(renewIfEnded()).resolves.toBe(true);
      expect(went()).toBe(RENEWAL);
      expect(ask).not.toHaveBeenCalled();
    },
  );

  it("renews when ibl.ai says the session has ended", async () => {
    const { went, ask } = tab(SESSION, { answer: 401 });
    await expect(renewIfEnded()).resolves.toBe(true);
    expect(went()).toBe(RENEWAL);
    expect(String(ask.mock.calls[0][0])).toMatch(/^https:\/\/api\.example\.test\/dm\/api\//);
  });

  it("stays on the page when the session is alive", async () => {
    const { went } = tab(SESSION);
    await expect(renewIfEnded()).resolves.toBe(false);
    expect(went()).toBe("");
  });
});

describe("leaveForSignIn", () => {
  it("renews an expired session the SDK would sign out", async () => {
    const { went } = tab({ ...SESSION, axd_token_expires: PAST });
    await leaveForSignIn(undefined, undefined, true);
    expect(went()).toBe(RENEWAL);
  });

  it("signs a live session out when the SDK asks", async () => {
    const { went } = tab(SESSION);
    await leaveForSignIn(undefined, undefined, true);
    expect(went()).toBe(SIGN_OUT);
  });

  it("takes a first visit straight to the sign-in", async () => {
    const { went } = tab();
    await leaveForSignIn(undefined, undefined, false);
    expect(went()).toBe(SIGN_IN);
  });

  it("does not question the session on a sign-in to another platform", async () => {
    const { went, ask } = tab(SESSION);
    await leaveForSignIn(undefined, "beta", false);
    expect(went()).toBe(`${SIGN_IN}&tenant=beta`);
    expect(ask).not.toHaveBeenCalled();
  });
});

describe("redirectToAuthSpa", () => {
  it("saves the page with its query when asked to", async () => {
    const { local } = tab(SESSION);
    await redirectToAuthSpa(undefined, undefined, true, true);
    expect(local.getItem("redirectTo")).toBe("/map?dissect=1");
  });
});

describe("safeRedirectPath", () => {
  it.each([
    ["/map?dissect=1", "/map?dissect=1"],
    ["/", "/"],
    ["@evil.example/x", "/"],
    [".evil.example/x", "/"],
    ["//evil.example", "/"],
    ["/\\evil.example", "/"],
    ["https://evil.example", "/"],
    ["", "/"],
  ])("lands %j on %j", (path, expected) => {
    expect(safeRedirectPath(path)).toBe(expected);
  });
});
