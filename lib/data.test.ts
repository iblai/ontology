import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useActions, type Actions } from "./data";
import { TOOLSETS_HEADER } from "./ontology-rbac";

const attached = vi.hoisted(() => vi.fn<typeof import("./ibl-flows").attachAgent>());
vi.mock("./ibl-flows", () => ({
  attachAgent: attached,
  useAgentOptions: vi.fn<() => void>(),
  useAgentRows: vi.fn<() => void>(),
  useKeyRows: vi.fn<() => void>(),
  useRoleRows: vi.fn<() => void>(),
}));
vi.mock("./iblai/auth-utils", () => ({ signOutIfEnded: async () => false }));
vi.mock("./iblai/session", () => ({ isDemo: () => false }));
vi.mock("./iblai/tenant", () => ({ currentTenantKey: () => "main" }));
vi.mock("react-redux", () => ({ useDispatch: () => () => undefined }));

/** The actions a page gets. */
function actions(): Actions {
  let given: Actions | undefined;
  renderToString(
    createElement(() => {
      given = useActions();
      return null;
    }),
  );
  return given as Actions;
}

describe("attaching an agent from pages hosted elsewhere", () => {
  const input = { agentId: "a", agentName: "Bot", slug: "campus", toolsets: ["sis"] };
  const fetched = vi.fn<typeof fetch>();
  /** The deployed server's answer to initialize. */
  const answers = (experimental?: object) =>
    fetched.mockResolvedValue(
      Response.json({
        jsonrpc: "2.0",
        id: 1,
        result: { capabilities: { tools: {}, experimental } },
      }),
    );
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ONTOLOGY_RELAY", "1");
    vi.stubGlobal("fetch", fetched);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });

  it("goes ahead when the server lends a call that names no toolset none", async () => {
    answers({ [TOOLSETS_HEADER]: { toolsets: [] } });
    await actions().attachAgent(input);
    expect(attached).toHaveBeenCalledWith(expect.objectContaining({ toolsets: ["sis"] }));
    const sent = fetched.mock.calls[0][1];
    expect(sent?.headers).toMatchObject({ [TOOLSETS_HEADER]: "(none)" });
  });

  it.each([
    ["does not say, being older", undefined],
    ["lends it some all the same", { [TOOLSETS_HEADER]: { toolsets: ["sis"] } }],
  ])("makes no key when the server %s", async (_, experimental) => {
    answers(experimental);
    await expect(actions().attachAgent(input)).rejects.toThrow(
      "This platform’s ontology server does not keep an agent to its toolsets: update the server, then attach the agent again.",
    );
    expect(attached).not.toHaveBeenCalled();
  });

  it("makes no key when the server refuses the question, and says why", async () => {
    fetched.mockResolvedValue(Response.json({ error: "no server named campus" }, { status: 404 }));
    await expect(actions().attachAgent(input)).rejects.toThrow(
      "Checking the deployed server failed: no server named campus",
    );
    expect(attached).not.toHaveBeenCalled();
  });

  it("asks nothing when the pages come with the server", async () => {
    vi.stubEnv("NEXT_PUBLIC_ONTOLOGY_RELAY", "");
    await actions().attachAgent(input);
    expect(fetched).not.toHaveBeenCalled();
    expect(attached).toHaveBeenCalledTimes(1);
  });
});
