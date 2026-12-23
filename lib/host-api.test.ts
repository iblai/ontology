import { configureStore } from "@reduxjs/toolkit";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hostApi } from "./host-api";

const renewIfEnded = vi.hoisted(() => vi.fn<() => Promise<boolean>>());
vi.mock("@/lib/iblai/auth-utils", () => ({ renewIfEnded }));

/** The answer to one host call the server answers `status`, or "nothing" when none comes. */
async function ask(status: number) {
  vi.stubGlobal("fetch", async () => Response.json({ error: "In its own words." }, { status }));
  const store = configureStore({
    reducer: { [hostApi.reducerPath]: hostApi.reducer },
    middleware: (defaults) => defaults().concat(hostApi.middleware),
  });
  const answer = store.dispatch(hostApi.endpoints.getSystems.initiate()).then((r) => r.error);
  return Promise.race([answer, new Promise((done) => setTimeout(done, 50, "nothing"))]);
}

beforeEach(() => {
  // Node's Request takes no relative address.
  const Real = Request;
  vi.stubGlobal(
    "Request",
    class extends Real {
      constructor(address: string, init?: RequestInit) {
        super(new URL(address, "http://console.test"), init);
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  renewIfEnded.mockReset();
});

describe("a host call that is refused", () => {
  it.each([401, 403])(
    "answers nothing on a %i while an ended session is renewed",
    async (status) => {
      renewIfEnded.mockResolvedValue(true);
      expect(await ask(status)).toBe("nothing");
    },
  );

  it.each([401, 403])("answers the refusal on a %i when the session is alive", async (status) => {
    renewIfEnded.mockResolvedValue(false);
    expect(await ask(status)).toEqual({ status, message: "In its own words." });
    expect(renewIfEnded).toHaveBeenCalledTimes(1);
  });

  it.each([400, 404, 500, 503])("does not question the session on a %i", async (status) => {
    expect(await ask(status)).toEqual({ status, message: "In its own words." });
    expect(renewIfEnded).not.toHaveBeenCalled();
  });
});
