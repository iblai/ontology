import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  redirectToAuthSpa,
  safeRedirectPath,
  signInWithoutPlatform,
  signOutIfEnded,
} from "./auth-utils";

const lock = vi.hoisted(() => ({ held: false }));
vi.mock("@iblai/iblai-js/web-utils", () => ({
  clearCurrentTenantCookie: () => {},
  handleTenantSwitch: async () => {},
  isTenantSwitchInProgress: () => lock.held,
}));

const SESSION = {
  axd_token: "axd",
  axd_token_expires: "2026-12-24T12:00:00Z",
  dm_token: "dm",
  dm_token_expires: "2026-12-24T12:00:00Z",
  edx_jwt_token: "jwt",
  userData: JSON.stringify({ user_nicename: "ada" }),
  current_tenant: JSON.stringify({ key: "acme" }),
  tenant: "acme",
};
const TOKENS = [
  "axd_token",
  "axd_token_expires",
  "dm_token",
  "dm_token_expires",
  "edx_jwt_token",
] as const;

function storage(entries: Record<string, string>) {
  const kept = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
}

/** A tab on /map?dissect=1 holding `stored`; ibl.ai answers `answer` when asked about its session. */
function tab(stored: Record<string, string> = {}, { answer = 200 } = {}) {
  const local = storage(stored);
  const location = {
    origin: "https://console.example.test",
    pathname: "/map",
    search: "?dissect=1",
    href: "",
    reload: vi.fn<() => void>(),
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
  vi.stubGlobal("fetch", ask);
  return { local, ask, went: () => location.href, reload: location.reload };
}

const SIGN_IN =
  "https://login.example.test/login?app=custom&redirect-to=https://console.example.test";
const SIGN_OUT = `${SIGN_IN}&tenant=acme&logout=1`;

beforeEach(() => {
  lock.held = false;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("redirectToAuthSpa", () => {
  it("signs out for the session's platform and keeps this page to come back to", async () => {
    const { went, local } = tab(SESSION);
    await redirectToAuthSpa(undefined, undefined, true);
    expect(went()).toBe(SIGN_OUT);
    expect(local.getItem("redirectTo")).toBe("/map?dissect=1");
  });

  it("leaves no token behind a sign-out, and keeps the platform's server", async () => {
    const { local } = tab({ ...SESSION, "ontology_server:acme": "https://acme.example/iblai" });
    await redirectToAuthSpa(undefined, undefined, true);
    expect(TOKENS.filter((key) => local.getItem(key) !== null)).toEqual([]);
    expect(local.getItem("ontology_server:acme")).toBe("https://acme.example/iblai");
  });

  it("goes to the same address again when a join is refused on the way out", async () => {
    const { went, reload } = tab(SESSION);
    await redirectToAuthSpa(undefined, undefined, true);
    lock.held = true;
    void redirectToAuthSpa(undefined, undefined, true);
    lock.held = false;
    await new Promise((done) => setTimeout(done, 600));
    expect(went()).toBe(SIGN_OUT);
    expect(reload).not.toHaveBeenCalled();
  });

  it("takes a first visit to the sign-in and keeps the page asked for", async () => {
    const { went, local } = tab();
    await redirectToAuthSpa(undefined, undefined, false);
    expect(went()).toBe(SIGN_IN);
    expect(local.getItem("redirectTo")).toBe("/map?dissect=1");
  });

  it("signs in to another platform without a sign-out", async () => {
    const { went, local } = tab(SESSION);
    await redirectToAuthSpa(undefined, "beta", false, false);
    expect(went()).toBe(`${SIGN_IN}&tenant=beta`);
    expect(local.getItem("dm_token")).toBe("dm");
    expect(local.getItem("redirectTo")).toBeNull();
  });

  it("waits for a switch of platform in another tab, and opens again with its session", async () => {
    vi.useFakeTimers();
    lock.held = true;
    const { went, local, reload } = tab({ tenant: "beta" });
    const left = redirectToAuthSpa(undefined, undefined, true);
    await vi.advanceTimersByTimeAsync(3000);
    expect(reload).not.toHaveBeenCalled();
    local.setItem("dm_token", "beta's");
    local.setItem("userData", SESSION.userData);
    await vi.advanceTimersByTimeAsync(500);
    await left;
    expect(reload).toHaveBeenCalledTimes(1);
    expect(went()).toBe("");
    expect(local.getItem("dm_token")).toBe("beta's");
  });

  it("signs out under the lock of a join, which clears no token", async () => {
    lock.held = true;
    const { went } = tab(SESSION);
    await redirectToAuthSpa(undefined, undefined, true);
    expect(went()).toBe(SIGN_OUT);
  });
});

describe("signOutIfEnded", () => {
  it("signs out when ibl.ai says the session has ended", async () => {
    const { went, ask } = tab(SESSION, { answer: 401 });
    await expect(signOutIfEnded()).resolves.toBe(true);
    expect(went()).toBe(SIGN_OUT);
    expect(String(ask.mock.calls[0][0])).toMatch(/^https:\/\/api\.example\.test\/dm\/api\//);
  });

  it.each([200, 403, 500])("stays on the page when it answers %i", async (answer) => {
    const { went, local } = tab(SESSION, { answer });
    await expect(signOutIfEnded()).resolves.toBe(false);
    expect(went()).toBe("");
    expect(local.getItem("dm_token")).toBe("dm");
  });
});

describe("signInWithoutPlatform", () => {
  it("forgets the platform that refused the person", async () => {
    const { went, local } = tab(SESSION);
    await signInWithoutPlatform();
    expect(went()).toBe(`${SIGN_IN}&logout=1`);
    expect(local.getItem("tenant")).toBeNull();
    expect(local.getItem("current_tenant")).toBeNull();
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
