import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/host/platform/route";
import { entryTo, fetchServedPlatform, SWITCH_AGAIN_MS } from "./served-platform";

const now = 1_000_000;
const session = { current: "acme", platforms: ["acme", "beta"], switchedAt: 0, now };

describe("entryTo", () => {
  it("opens the served platform to its member", () => {
    expect(entryTo("acme", session)).toBe("open");
  });

  it("switches a member who is signed in to another platform", () => {
    expect(entryTo("beta", session)).toBe("switch");
  });

  it("signs out a person who does not belong to the served platform", () => {
    expect(entryTo("gamma", session)).toBe("logout");
    expect(entryTo("gamma", { ...session, current: "gamma" })).toBe("logout");
  });

  it("does not switch twice in a row", () => {
    const switchedAt = now - SWITCH_AGAIN_MS + 1;
    expect(entryTo("beta", { ...session, switchedAt })).toBe("stuck");
    expect(entryTo("beta", { ...session, switchedAt: now - SWITCH_AGAIN_MS })).toBe("switch");
  });
});

describe("the served platform", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const serve = (platform: string, engine = "") => {
    vi.stubEnv("ONTOLOGY_PLATFORM", platform);
    vi.stubEnv("AO_URL", engine);
    vi.stubGlobal("fetch", async () => GET());
  };

  it("is the one ONTOLOGY_PLATFORM names", async () => {
    serve("acme", "http://127.0.0.1:3100");
    expect(await fetchServedPlatform()).toBe("acme");
  });

  it("is null on a server that serves any", async () => {
    serve("");
    expect(await fetchServedPlatform()).toBeNull();
  });

  it("fails in the server's words when the setting is missing", async () => {
    serve("", "http://127.0.0.1:3100");
    await expect(fetchServedPlatform()).rejects.toThrow(/^ONTOLOGY_PLATFORM is not set/);
  });

  it("fails on an answer that is not the server's", async () => {
    vi.stubGlobal("fetch", async () => new Response("<html>", { status: 502 }));
    await expect(fetchServedPlatform()).rejects.toThrow("did not name its platform (502)");
  });
});
