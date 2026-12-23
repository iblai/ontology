import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * lib/iblai/session-check.ts — after a 403, one read tells a dead session
 * (401) from a refusal, and only the 401 signs in again.
 */

const DM = "https://api.example.test/dm";
const PERSON = JSON.stringify({ user_nicename: "ada" });
const SIGNED_IN: Record<string, string> = {
  dm_token: "tok",
  userData: PERSON,
  current_tenant: "acme",
};
const CHECK = `${DM}/api/ai-mentor/orgs/acme/users/ada/recently-accessed-mentors/`;

/** A fresh module (the ask in flight is module state) in a tab holding `stored`, the platform answering the check `answer`. */
async function tab(answer: number | Error, stored = SIGNED_IN) {
  vi.resetModules();
  vi.stubGlobal("window", { localStorage: { getItem: (k: string) => stored[k] ?? null } });
  const ask = vi.fn<typeof fetch>(async () => {
    if (answer instanceof Error) throw answer;
    return new Response(null, { status: answer });
  });
  vi.stubGlobal("fetch", ask);
  const signIn = vi.fn<() => void>();
  const { signInIfSessionEnded } = await import("./session-check");
  return { check: () => signInIfSessionEnded(DM, signIn), ask, signIn };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("signInIfSessionEnded", () => {
  it("signs in again when the check answers 401, asked with the session's token, no cookies and a 10 s limit", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    const { check, ask, signIn } = await tab(401);
    await expect(check()).resolves.toBe(true);
    expect(signIn).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledTimes(1);
    const [url, init] = ask.mock.calls[0];
    expect(url).toBe(CHECK);
    expect(init).toMatchObject({ credentials: "omit", headers: { Authorization: "Token tok" } });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(timeout).toHaveBeenCalledWith(10_000);
  });

  it("leaves the refusal standing on any other answer", async () => {
    for (const status of [200, 204, 403, 404, 429, 500]) {
      const { check, signIn } = await tab(status);
      await expect(check()).resolves.toBe(false);
      expect(signIn).not.toHaveBeenCalled();
    }
  });

  it("leaves the refusal standing when the check gets no answer or runs out of time", async () => {
    for (const failure of [
      new TypeError("Failed to fetch"),
      new DOMException("timed out", "TimeoutError"),
    ]) {
      const { check, signIn } = await tab(failure);
      await expect(check()).resolves.toBe(false);
      expect(signIn).not.toHaveBeenCalled();
    }
  });

  it("asks once for refusals that arrive together, and again for a later one", async () => {
    const { check, ask, signIn } = await tab(401);
    expect(await Promise.all([check(), check(), check()])).toEqual([true, true, true]);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(signIn).toHaveBeenCalledTimes(1);
    await check();
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it("names the person and the organization in the path, encoded, from either `current_tenant` shape or `tenant`", async () => {
    const person = JSON.stringify({ user_nicename: "a b/c" });
    const sessions: Record<string, string>[] = [
      { userData: person, current_tenant: "x&y" },
      { userData: person, current_tenant: JSON.stringify({ key: "x&y", is_admin: false }) },
      { userData: person, current_tenant: JSON.stringify("x&y") },
      { userData: person, current_tenant: JSON.stringify({ name: "no key" }), tenant: "x&y" },
      { userData: person, tenant: "x&y" },
    ];
    for (const stored of sessions) {
      const { check, ask } = await tab(200, stored);
      await check();
      expect(ask.mock.calls[0][0]).toBe(
        `${DM}/api/ai-mentor/orgs/x%26y/users/a%20b%2Fc/recently-accessed-mentors/`,
      );
    }
  });

  it("asks nothing without a person or an organization to name", async () => {
    const sessions: Record<string, string>[] = [
      { dm_token: "tok", current_tenant: "acme" },
      { dm_token: "tok", current_tenant: "acme", userData: "{not json" },
      { dm_token: "tok", userData: PERSON },
    ];
    for (const stored of sessions) {
      const { check, ask, signIn } = await tab(401, stored);
      await expect(check()).resolves.toBe(false);
      expect(ask).not.toHaveBeenCalled();
      expect(signIn).not.toHaveBeenCalled();
    }
  });

  it("sends no credential when the session holds no token, and signs in on the 401", async () => {
    const { check, ask, signIn } = await tab(401, { userData: PERSON, current_tenant: "acme" });
    await expect(check()).resolves.toBe(true);
    expect(ask.mock.calls[0][1]?.headers).toEqual({});
    expect(signIn).toHaveBeenCalledTimes(1);
  });
});
