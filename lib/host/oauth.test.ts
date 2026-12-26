import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiAddress } from "./address";
import { HostError } from "./errors";
import { readEnv, setEnv } from "./files";
import {
  forget,
  liveTokens,
  oauth1For,
  oauth1Header,
  requestToken,
  tokenFor,
  tokenUrlOf,
  type TokenAsk,
} from "./oauth";
import type { HostApiOAuth } from "./types";

vi.mock("./address", () => ({
  apiAddress: vi.fn<typeof import("./address").apiAddress>(async (base) => ({
    address: base,
    private: false,
    local: false,
  })),
}));
vi.mock("./platform", () => ({ currentPlatform: () => "acme" }));
vi.mock("./files", async (actual) => ({
  ...(await actual<typeof import("./files")>()),
  readEnv: vi.fn<typeof import("./files").readEnv>(),
  setEnv: vi.fn<typeof import("./files").setEnv>(async () => undefined),
}));

const oauth = (extra: Partial<HostApiOAuth> = {}): HostApiOAuth => ({
  grant: "client_credentials",
  tokenUrl: "/oauth2/token",
  clientId: "console",
  clientAuth: "basic",
  scope: "",
  ...extra,
});

const ask = (extra: Partial<HostApiOAuth> = {}, secrets: Partial<TokenAsk> = {}): TokenAsk => ({
  oauth: oauth(extra),
  baseUrl: "https://learn.example/api/",
  clientSecret: "s3cret-value",
  refreshToken: "",
  ...secrets,
});

const answering = (body: unknown, status = 200) =>
  vi.fn<typeof fetch>(
    async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status }),
  );

const sent = (fetcher: ReturnType<typeof answering>) => {
  const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
  return { url, init, headers: init.headers as Record<string, string>, form: String(init.body) };
};

const failure = async (run: () => Promise<unknown>) => {
  try {
    await run();
  } catch (error) {
    return error as Error;
  }
  throw new Error("it did not throw");
};

beforeEach(() => {
  vi.mocked(readEnv).mockResolvedValue({ CANVAS_OAUTH_CLIENT_SECRET: "s3cret-value" });
  vi.mocked(setEnv).mockClear();
  vi.mocked(apiAddress).mockClear();
});

describe("a token address", () => {
  it("stands on the base URL’s origin when it is a path", () => {
    expect(tokenUrlOf("/learn/oauth2/token", "https://learn.example/api/v1/")).toBe(
      "https://learn.example/learn/oauth2/token",
    );
  });

  it("is itself when it is an address, and refused when it is neither", () => {
    expect(tokenUrlOf(" https://login.example/t ", "https://a.example/")).toBe(
      "https://login.example/t",
    );
    expect(() => tokenUrlOf("login.example/t", "https://a.example/")).toThrow(HostError);
  });
});

describe("a token request", () => {
  it("is a form posted with the client’s ID and secret in a Basic header", async () => {
    const fetcher = answering({ access_token: "tok-1", expires_in: 3600 });
    const got = await requestToken(ask({ scope: "roster.readonly grades" }), fetcher);
    const { url, init, headers, form } = sent(fetcher);
    expect(url).toBe("https://learn.example/oauth2/token");
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("error");
    expect(headers["content-type"]).toBe("application/x-www-form-urlencoded");
    expect(headers.authorization).toBe(
      `Basic ${Buffer.from("console:s3cret-value").toString("base64")}`,
    );
    expect(form).toBe("grant_type=client_credentials&scope=roster.readonly+grades");
    expect(got).toEqual({ token: "tok-1", seconds: 3600, refreshToken: null });
    expect(apiAddress).toHaveBeenCalledWith("https://learn.example/oauth2/token");
  });

  it("puts them in the form instead when the API wants that", async () => {
    const fetcher = answering({ access_token: "tok-1" });
    await requestToken(ask({ clientAuth: "body" }), fetcher);
    const { headers, form } = sent(fetcher);
    expect(headers.authorization).toBeUndefined();
    expect(form).toBe("grant_type=client_credentials&client_id=console&client_secret=s3cret-value");
  });

  it("sends the refresh token for that grant, and gives back the one to use next", async () => {
    const fetcher = answering({ access_token: "tok-1", refresh_token: "next-refresh" });
    const got = await requestToken(
      ask({ grant: "refresh_token" }, { refreshToken: "first-refresh" }),
      fetcher,
    );
    expect(sent(fetcher).form).toBe("grant_type=refresh_token&refresh_token=first-refresh");
    expect(got.refreshToken).toBe("next-refresh");
  });

  it.each([
    [{ access_token: "t" }, 300],
    [{ access_token: "t", expires_in: "120" }, 120],
    [{ access_token: "t", expires_in: 999_999 }, 86_400],
    [{ access_token: "t", expires_in: -5 }, 300],
  ])("reads how long %j lasts as %i s", async (body, seconds) => {
    expect((await requestToken(ask(), answering(body))).seconds).toBe(seconds);
  });

  it("says why in the endpoint’s own words, with the secrets hidden", async () => {
    const refused = answering(
      { error: "invalid_client", error_description: "s3cret-value is not console’s secret" },
      401,
    );
    const error = await failure(() => requestToken(ask(), refused));
    expect(error.message).toBe(
      "learn.example refused the sign-in (401 invalid_client): ******** is not console’s secret",
    );
    expect(error).not.toBeInstanceOf(HostError);
  });

  it("hides a secret before it cuts long words, so none shows in part", async () => {
    const long = `${"x".repeat(295)}s3cret-value`;
    const refused = answering({ error: "invalid_client", error_description: long }, 401);
    const error = await failure(() => requestToken(ask(), refused));
    expect(error.message).not.toContain("s3cre");
    expect(error.message.endsWith(`${"x".repeat(295)}*****`)).toBe(true);
  });

  it("refuses an answer that is not JSON, holds no token, or is not a bearer token", async () => {
    const page = await failure(() => requestToken(ask(), answering("<html>", 500)));
    expect(page.message).toBe("learn.example refused the sign-in (500)");
    const empty = await failure(() => requestToken(ask(), answering({ token: "x" })));
    expect(empty.message).toBe("learn.example refused the sign-in (200)");
    const mac = await failure(() =>
      requestToken(ask(), answering({ access_token: "t", token_type: "mac" })),
    );
    expect(mac.message).toContain("only a bearer token is sent");
  });

  it("refuses an answer over 64 KB, and says when there was none", async () => {
    const huge = await failure(() => requestToken(ask(), answering("x".repeat(70_000))));
    expect(huge.message).toContain("more than 64 KB");
    const down = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed", { cause: new Error("connect ECONNREFUSED") });
    });
    const none = await failure(() => requestToken(ask(), down));
    expect(none.message).toBe("learn.example did not answer the sign-in: connect ECONNREFUSED");
  });

  it("asks nothing of an address the host may not call", async () => {
    vi.mocked(apiAddress).mockRejectedValueOnce(new HostError(400, "is this machine"));
    const fetcher = answering({ access_token: "t" });
    await expect(requestToken(ask(), fetcher)).rejects.toThrow("is this machine");
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("an API key traded for a token (Ellucian Ethos)", () => {
  const JWT = "eyJhbGciOiJSUzI1NiJ9.eyJ0ZW5hbnQiOiJjb2xsZWdlIn0.c2lnbmF0dXJl";
  const key = { grant: "api_key", tokenUrl: "/auth", clientId: "" } as const;
  const keyed = () =>
    ask(key, { baseUrl: "https://integrate.elluciancloud.com/", clientSecret: "ethos-api-key-1" });

  it("posts the key as a bearer with no body, and takes the plain-text answer as the token", async () => {
    const fetcher = answering(`${JWT}\n`);
    const got = await requestToken(keyed(), fetcher);
    const { url, init, headers } = sent(fetcher);
    expect(url).toBe("https://integrate.elluciancloud.com/auth");
    expect(init.method).toBe("POST");
    expect(init.redirect).toBe("error");
    expect(init.body).toBeUndefined();
    expect(headers).toEqual({
      authorization: "Bearer ethos-api-key-1",
      accept: "text/plain, application/json",
    });
    // Ethos gives no lifetime: five minutes, which is how long its tokens last.
    expect(got).toEqual({ token: JWT, seconds: 300, refreshToken: null });
    expect(apiAddress).toHaveBeenCalledWith("https://integrate.elluciancloud.com/auth");
  });

  it("takes a JSON answer too, with its lifetime", async () => {
    const got = await requestToken(keyed(), answering({ access_token: JWT, expires_in: 120 }));
    expect(got).toEqual({ token: JWT, seconds: 120, refreshToken: null });
  });

  it("says why it was refused, in the API’s words, with the key hidden", async () => {
    const json = await failure(() =>
      requestToken(keyed(), answering({ message: "Invalid API KEY ethos-api-key-1" }, 401)),
    );
    expect(json.message).toBe(
      "integrate.elluciancloud.com refused the sign-in (401): Invalid API KEY ********",
    );
    const plain = await failure(() => requestToken(keyed(), answering("Unauthorized", 401)));
    expect(plain.message).toBe(
      "integrate.elluciancloud.com refused the sign-in (401): Unauthorized",
    );
    expect(json).not.toBeInstanceOf(HostError);
  });

  it("refuses an answer that is no token: a page, nothing, or JSON without one", async () => {
    for (const body of ["<html><body>Sign in</body></html>", "", "two words", { ok: true }]) {
      const error = await failure(() => requestToken(keyed(), answering(body)));
      expect(error.message).toBe("integrate.elluciancloud.com answered the sign-in with no token.");
    }
    const huge = await failure(() => requestToken(keyed(), answering("x".repeat(70_000))));
    expect(huge.message).toContain("more than 64 KB");
  });

  it("says when the token address did not answer, and asks nothing of a refused address", async () => {
    const down = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed", { cause: new Error("connect ECONNREFUSED") });
    });
    const none = await failure(() => requestToken(keyed(), down));
    expect(none.message).toBe(
      "integrate.elluciancloud.com did not answer the sign-in: connect ECONNREFUSED",
    );
    vi.mocked(apiAddress).mockRejectedValueOnce(new HostError(400, "is this machine"));
    const fetcher = answering(JWT);
    await expect(requestToken(keyed(), fetcher)).rejects.toThrow("is this machine");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("is kept and renewed like any token: one trade until a minute before its end", async () => {
    vi.mocked(readEnv).mockResolvedValue({
      ELLUCIAN_COLLEAGUE_OAUTH_CLIENT_SECRET: "ethos-api-key-1",
    });
    const fetcher = answering(JWT);
    let clock = 1_000_000;
    const api = {
      name: "ellucian-colleague",
      baseUrl: "https://integrate.elluciancloud.com/",
      oauth: oauth(key),
    };
    expect(await tokenFor(api, fetcher, () => clock)).toBe(JWT);
    clock += 239_000; // under four minutes: the same token
    expect(await tokenFor(api, fetcher, () => clock)).toBe(JWT);
    expect(fetcher).toHaveBeenCalledTimes(1);
    clock += 2_000; // inside the last minute: traded again
    await tokenFor(api, fetcher, () => clock);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(sent(fetcher).headers.authorization).toBe("Bearer ethos-api-key-1");
    expect(setEnv).not.toHaveBeenCalled();
    expect(liveTokens()).toContain(JWT);
    forget("ellucian-colleague");
  });
});

describe("the token kept for an API", () => {
  const api = (name: string, extra: Partial<HostApiOAuth> = {}) => ({
    name,
    baseUrl: "https://learn.example/api/",
    oauth: oauth(extra),
  });

  it("is asked for once and given again until a minute before its end", async () => {
    const fetcher = answering({ access_token: "tok-a", expires_in: 3600 });
    let clock = 1_000_000;
    const now = () => clock;
    expect(await tokenFor(api("kept"), fetcher, now)).toBe("tok-a");
    clock += 3_539_000;
    expect(await tokenFor(api("kept"), fetcher, now)).toBe("tok-a");
    expect(fetcher).toHaveBeenCalledTimes(1);
    clock += 2_000; // 59 s left
    await tokenFor(api("kept"), fetcher, now);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("is one request for callers that come together", async () => {
    const fetcher = answering({ access_token: "tok-b", expires_in: 3600 });
    const all = await Promise.all(
      Array.from({ length: 10 }, () => tokenFor(api("crowd"), fetcher)),
    );
    expect(new Set(all)).toEqual(new Set(["tok-b"]));
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("is not kept when the request failed: the next call asks again", async () => {
    await expect(tokenFor(api("flaky"), answering({ error: "server_error" }, 503))).rejects.toThrow(
      "refused the sign-in (503 server_error)",
    );
    expect(await tokenFor(api("flaky"), answering({ access_token: "tok-c" }))).toBe("tok-c");
  });

  it("signs in with the secrets the env file holds for it", async () => {
    vi.mocked(readEnv).mockResolvedValue({
      WORKDAY_OAUTH_CLIENT_SECRET: "wd-secret-1",
      WORKDAY_OAUTH_REFRESH_TOKEN: "wd-refresh-1",
    });
    const fetcher = answering({ access_token: "tok-d", refresh_token: "wd-refresh-2" });
    await tokenFor(api("workday", { grant: "refresh_token", clientAuth: "body" }), fetcher);
    expect(sent(fetcher).form).toBe(
      "grant_type=refresh_token&refresh_token=wd-refresh-1&client_id=console&client_secret=wd-secret-1",
    );
    // Written over the one just used, and only over that one.
    expect(setEnv).toHaveBeenCalledWith(
      "WORKDAY_OAUTH_REFRESH_TOKEN",
      "wd-refresh-2",
      "wd-refresh-1",
    );
  });

  it("writes nothing back when the refresh token stayed the same", async () => {
    vi.mocked(readEnv).mockResolvedValue({ SAME_OAUTH_REFRESH_TOKEN: "same-refresh" });
    const fetcher = answering({ access_token: "tok-e", refresh_token: "same-refresh" });
    await tokenFor(api("same", { grant: "refresh_token" }), fetcher);
    expect(setEnv).not.toHaveBeenCalled();
  });

  it("is asked for again once forgotten, and stays masked: it may still be valid", async () => {
    await tokenFor(api("listed"), answering({ access_token: "tok-listed", expires_in: 3600 }));
    expect(liveTokens()).toContain("tok-listed");
    forget("listed");
    expect(liveTokens()).toContain("tok-listed");
    const again = answering({ access_token: "tok-new", expires_in: 3600 });
    expect(await tokenFor(api("listed"), again)).toBe("tok-new");
    expect(again).toHaveBeenCalledTimes(1);
    expect(liveTokens()).toEqual(expect.arrayContaining(["tok-listed", "tok-new"]));
  });

  it("gives a token asked for before its sign-in was forgotten to that call alone", async () => {
    let answer: (value: Response) => void = () => {};
    const slow = vi.fn<typeof fetch>(() => new Promise<Response>((done) => (answer = done)));
    const asked = tokenFor(api("changed"), slow);
    await vi.waitFor(() => expect(slow).toHaveBeenCalled());
    forget("changed"); // the sign-in changed while the request was out
    answer(new Response(JSON.stringify({ access_token: "tok-stale", expires_in: 3600 })));
    expect(await asked).toBe("tok-stale");
    expect(liveTokens()).toContain("tok-stale"); // masked, though no longer given out
    const again = answering({ access_token: "tok-fresh", expires_in: 3600 });
    expect(await tokenFor(api("changed"), again)).toBe("tok-fresh");
    expect(again).toHaveBeenCalledTimes(1);
  });

  it("keeps no token asked for with a count from before a forget", async () => {
    forget("counted"); // as when the gateway read the API just before its sign-in changed
    const fetcher = answering({ access_token: "tok-counted", expires_in: 3600 });
    expect(await tokenFor({ ...api("counted"), since: 0 }, fetcher)).toBe("tok-counted");
    expect(liveTokens()).toContain("tok-counted");
    await tokenFor(api("counted"), fetcher);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("keeps the token it replaced masked too", async () => {
    let clock = 5_000_000;
    const now = () => clock;
    await tokenFor(api("renewed"), answering({ access_token: "tok-old", expires_in: 90 }), now);
    clock += 60_000; // 30 s left: still valid, and replaced
    await tokenFor(api("renewed"), answering({ access_token: "tok-next", expires_in: 90 }), now);
    expect(liveTokens()).toEqual(expect.arrayContaining(["tok-old", "tok-next"]));
  });
});

describe("a token address under the base URL", () => {
  it("stands under the base URL’s own path when it starts with ./", () => {
    expect(tokenUrlOf("./token", "https://school.k12.state.us/api/")).toBe(
      "https://school.k12.state.us/api/token",
    );
    // Without the base URL's last slash, and with a query on it: still under its path.
    expect(tokenUrlOf(" ./token ", "https://skyward.iscorp.com/APIdistrictSTU?x=1")).toBe(
      "https://skyward.iscorp.com/APIdistrictSTU/token",
    );
    expect(() => tokenUrlOf("token", "https://a.example/api/")).toThrow(
      /starts with https:\/\/, \/ or \.\//,
    );
  });
});

describe("the password grant (Skyward)", () => {
  const owner = {
    grant: "password",
    tokenUrl: "./token",
    clientId: "sky-key",
    clientAuth: "body",
  } as const;

  it("sends the client ID and secret as username and password, with no client header", async () => {
    const fetcher = answering({ access_token: "tok-sky", expires_in: 1200, token_type: "bearer" });
    const got = await requestToken(
      ask(owner, { baseUrl: "https://school.k12.state.us/api/", clientSecret: "sky-secret-1" }),
      fetcher,
    );
    const { url, headers, form } = sent(fetcher);
    expect(url).toBe("https://school.k12.state.us/api/token");
    expect(headers.authorization).toBeUndefined();
    expect(headers["content-type"]).toBe("application/x-www-form-urlencoded");
    expect(Object.fromEntries(new URLSearchParams(form))).toEqual({
      grant_type: "password",
      username: "sky-key",
      password: "sky-secret-1",
    });
    expect(got).toEqual({ token: "tok-sky", seconds: 1200, refreshToken: null });
  });

  it("says why it was refused, the password hidden", async () => {
    const error = await failure(() =>
      requestToken(
        ask(owner, { clientSecret: "sky-secret-1" }),
        answering({ error: "invalid_grant", error_description: "bad sky-secret-1" }, 400),
      ),
    );
    expect(error.message).toBe(
      "learn.example refused the sign-in (400 invalid_grant): bad ********",
    );
  });
});

describe("two-legged OAuth 1.0a (Schoology)", () => {
  const fields = (header: string) =>
    Object.fromEntries(
      [...header.replace(/^OAuth /, "").matchAll(/(\w+)="([^"]*)"/g)].map((m) => [m[1], m[2]]),
    );

  it("signs with PLAINTEXT: no token, the time now, a fresh nonce, the secret and &", () => {
    const header = oauth1Header(
      "ck-1",
      "cs-secret",
      () => 1_766_000_000_123,
      () => "n0nce",
    );
    expect(header.startsWith("OAuth ")).toBe(true);
    expect(fields(header)).toEqual({
      oauth_consumer_key: "ck-1",
      oauth_token: "",
      oauth_nonce: "n0nce",
      oauth_timestamp: "1766000000",
      oauth_signature_method: "PLAINTEXT",
      oauth_version: "1.0",
      oauth_signature: "cs-secret%26",
    });
  });

  it("encodes a secret twice, as RFC 5849 writes it, and never repeats a nonce", () => {
    expect(fields(oauth1Header("k", "a b&c")).oauth_signature).toBe("a%2520b%2526c%26");
    const nonces = new Set(
      Array.from({ length: 50 }, () => fields(oauth1Header("k", "s")).oauth_nonce),
    );
    expect(nonces.size).toBe(50);
  });

  it("asks for no token, and signs from the secret in the env file", async () => {
    const signed = { grant: "oauth1", tokenUrl: "", clientId: "ck-1" } as const;
    const fetcher = answering({});
    await expect(requestToken(ask(signed), fetcher)).rejects.toThrow(/asks for no token/);
    expect(fetcher).not.toHaveBeenCalled();
    vi.mocked(readEnv).mockResolvedValue({ SCHOOLOGY_OAUTH_CLIENT_SECRET: "cs-secret" });
    const header = await oauth1For({ name: "schoology", oauth: oauth(signed) }, () => 2_000);
    expect(fields(header)).toMatchObject({ oauth_consumer_key: "ck-1", oauth_timestamp: "2" });
    expect(fields(header).oauth_signature).toBe("cs-secret%26");
    vi.mocked(readEnv).mockResolvedValue({});
    await expect(oauth1For({ name: "schoology", oauth: oauth(signed) })).rejects.toThrow(
      /schoology has no consumer secret/,
    );
  });
});
