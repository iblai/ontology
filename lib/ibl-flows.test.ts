import { getUserName } from "@iblai/iblai-js/web-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { attachAgent, issueKey } from "./ibl-flows";
import {
  failed,
  holds,
  keyNameFor,
  keyRows,
  matchRegistration,
  readToolsets,
  reason,
  withServer,
  withUndo,
} from "./ibl-flows-pure";
import { NAME, TOOLSETS_HEADER } from "./ontology-rbac";

// ibl.ai as the SDK reaches it: every call is kept, by endpoint, and answered from here.
const { sent, refusing, slice } = vi.hoisted(() => {
  const sent: [string, unknown][] = [];
  const refusing = new Map<string, unknown>(); // endpoint → the error it answers with
  const endpoint = (name: string, answer: unknown) => ({
    initiate: (arg: unknown) => () => {
      sent.push([name, arg]);
      const unwrap = () =>
        refusing.has(name) ? Promise.reject(refusing.get(name)) : Promise.resolve(answer);
      return { unwrap, unsubscribe() {} };
    },
  });
  const slice = (answers: Record<string, unknown>) => ({
    endpoints: Object.fromEntries(
      Object.entries(answers).map(([name, answer]) => [name, endpoint(name, answer)]),
    ),
  });
  return { sent, refusing, slice };
});
vi.mock("@iblai/iblai-js/data-layer", () => ({
  apiKeysApiSlice: slice({ createApiKey: { key: "s3cret" } }),
  coreApiSlice: slice({
    getRbacRoles: { results: [] },
    createRbacRole: { id: 7 },
    deleteRbacRole: undefined,
    getRbacPolicies: { results: [] },
    createRbacPolicy: { id: 9 },
  }),
  mcpApiSlice: slice({ createMCPServer: { id: 12 }, deleteMCPServer: undefined }),
  mentorApiSlice: slice({ getMentorSettings: { tool_slugs: [], mcp_servers: [] } }),
  mentorCustomApiSlice: slice({ editMentorJson: {} }),
}));
vi.mock("@iblai/iblai-js/web-utils", () => ({ getUserName: vi.fn<() => string>(() => "ada") }));
vi.mock("@/lib/iblai/tenant", () => ({ currentTenantKey: () => "university" }));
vi.mock("@/store/iblai-store", () => ({
  iblaiStore: { dispatch: (thunk: () => unknown) => thunk() },
}));

describe("readToolsets", () => {
  it("names each toolset resource, with or without the trailing slash", () => {
    expect(
      readToolsets([
        "/custom/ontology/toolsets/advising/",
        "/custom/ontology/toolsets/enrollment",
        "/custom/ontology/tools/get_student/",
        "/mentors/",
      ]),
    ).toEqual({ toolsets: ["advising", "enrollment"], all: false });
  });

  it.each([["/custom/ontology/toolsets/"], ["/custom/ontology/"], ["/custom/"], ["/"]])(
    "%s grants every toolset",
    (resource) => {
      expect(readToolsets([resource, "/custom/ontology/toolsets/sis-raw/"])).toEqual({
        toolsets: ["sis-raw"],
        all: true,
      });
    },
  );

  it("skips a name a resource cannot spell", () => {
    expect(
      readToolsets(["/custom/ontology/toolsets/a.b/", "/custom/ontology/toolsets/x/y/"]),
    ).toEqual({ toolsets: [], all: false });
  });
});

describe("holds", () => {
  it("matches * as any run of characters", () => {
    expect(holds(["Ontology/*"], "Ontology/Toolsets/action")).toBe(true);
    expect(holds(["Ontology/Toolsets/action"], "Ontology/Toolsets/action")).toBe(true);
    expect(holds(["Ontology/Console/action"], "Ontology/Toolsets/action")).toBe(false);
    expect(holds(undefined, "Ontology/Toolsets/action")).toBe(false);
  });
});

describe("matchRegistration", () => {
  const origin = "https://ontology.example.edu";

  it("reads the slug and the agent label", () => {
    const url = `${origin}/university/advising/mcp?agent=advising-bot`;
    expect(matchRegistration(url, origin, "university")).toEqual({
      slug: "advising",
      label: "advising-bot",
    });
    const bare = `${origin}/university/advising/mcp`;
    expect(matchRegistration(bare, `${origin}/`, "university")).toEqual({
      slug: "advising",
      label: "",
    });
  });

  it.each([
    ["https://other.example.edu/university/advising/mcp"],
    ["https://ontology.example.edu.evil.com/university/advising/mcp"],
    ["https://ontology.example.edu/college/advising/mcp"],
    ["https://ontology.example.edu/advising/mcp"],
    ["https://ontology.example.edu/university/advising/sse"],
    ["https://ontology.example.edu/university/advising/mcp/"],
    ["https://ontology.example.edu/university/x/advising/mcp"],
    ["https://ontology.example.edu/university/mcp"],
  ])("refuses %s", (url) => {
    expect(matchRegistration(url, origin, "university")).toBeNull();
  });

  it("matches nothing without a platform", () => {
    expect(matchRegistration(`${origin}//advising/mcp`, origin, "")).toBeNull();
  });
});

describe("withServer", () => {
  it("adds mcp and the server to what the agent already has", () => {
    expect(
      withServer({ tool_slugs: ["web-search", "mcp"], mcp_servers: [{ id: 4 }, 9] }, 12),
    ).toEqual({ tool_slugs: ["mcp", "web-search"], can_use_tools: true, mcp_servers: [4, 9, 12] });
  });

  it("reads tools when tool_slugs is empty, and starts from nothing", () => {
    expect(withServer({ tool_slugs: [], tools: [{ slug: "code" }] }, 1).tool_slugs).toEqual([
      "code",
      "mcp",
    ]);
    expect(withServer(undefined, 7)).toEqual({
      tool_slugs: ["mcp"],
      can_use_tools: true,
      mcp_servers: [7],
    });
  });
});

describe("keyNameFor", () => {
  it("keeps to letters, digits and dashes", () => {
    expect(keyNameFor("advising", "Advising Bot (v2)")).toBe("ontology-advising-advising-bot-v2");
    expect(keyNameFor("sis_raw", "  ")).toBe("ontology-sis-raw-agent");
    expect(NAME.test(keyNameFor("x", "Ünïcode ✓ name"))).toBe(true);
  });
});

describe("keyRows", () => {
  it("keeps only keys with an ontology policy", () => {
    const rows = keyRows([
      {
        name: "ontology-advising-bot",
        created: "2026-10-02T10:00:00Z",
        expires: null,
        policies: [{ id: 1, name: "Ontology: advising" }],
        groups: [{ id: 2, name: "advisors" }],
      },
      { name: "other", created: null, expires: null, policies: [{ id: 3, name: "Admins" }] },
      { name: "listed", created: null, expires: null },
    ]);
    expect(rows).toEqual([
      {
        id: "ontology-advising-bot",
        name: "ontology-advising-bot",
        created: "2026-10-02",
        expires: "—",
        owner: false,
        policies: ["Ontology: advising"],
        groups: ["advisors"],
      },
    ]);
  });

  it("keeps the console’s own keys with Owner permissions, which carry no policy", () => {
    const key = { created: "2026-12-23T20:00:00Z", expires: null, policies: [], groups: [] };
    const rows = keyRows([
      { ...key, name: "ontology-campus-bot", mode: "owner" },
      { ...key, name: "made-elsewhere", mode: "owner" },
      { ...key, name: "ontology-campus-old", mode: "token_policies" },
    ]);
    expect(rows.map((row) => [row.name, row.owner])).toEqual([["ontology-campus-bot", true]]);
  });
});

describe("issueKey", () => {
  beforeEach(() => {
    sent.splice(0);
    refusing.clear();
  });
  const asked = () => sent.map(([name]) => name);

  it("gives Owner permissions by default, with no role or policy read or made", async () => {
    expect(await issueKey("ontology-campus-bot")).toEqual({
      name: "ontology-campus-bot",
      secret: "s3cret",
    });
    expect(sent).toEqual([
      ["createApiKey", { requestBody: { name: "ontology-campus-bot", mode: "owner" } }],
    ]);
  });

  it("asks ibl.ai nothing when no one is signed in", async () => {
    vi.mocked(getUserName).mockReturnValueOnce("");
    await expect(issueKey("ontology-campus-bot")).rejects.toThrow("no platform or signed-in user");
    expect(sent).toEqual([]);
  });

  it("limits a key to the toolsets it is given, through their policies", async () => {
    await issueKey("ontology-campus-bot", ["advising"]);
    expect(asked()).toEqual([
      "getRbacRoles",
      "createRbacRole",
      "getRbacPolicies",
      "createRbacPolicy",
      "createApiKey",
    ]);
    expect(sent.at(-1)?.[1]).toEqual({
      requestBody: { name: "ontology-campus-bot", mode: "token_policies", policies_to_add: [9] },
    });
  });

  it("points to Owner permissions when a policy cannot be made, and leaves no key", async () => {
    // What the SDK makes of a call Cloudflare blocks: the browser may not read its page.
    refusing.set("createRbacPolicy", { status: 500, data: "Failed to fetch" });
    await expect(issueKey("ontology-campus-bot", ["advising"])).rejects.toThrow(
      "Creating the policy “Ontology: advising” failed: ibl.ai did not answer, or a firewall " +
        "blocked the call. A key with Owner permissions needs no policy.",
    );
    expect(asked().slice(-2)).toEqual(["createRbacPolicy", "deleteRbacRole"]);
  });

  it("never turns a key limited to no toolset into one with Owner permissions", async () => {
    await expect(issueKey("ontology-campus-bot", [])).rejects.toThrow("at least one toolset");
    expect(sent).toEqual([]);
  });
});

describe("attachAgent", () => {
  beforeEach(() => {
    sent.splice(0);
    refusing.clear();
  });

  it("gives the agent an Owner key and names its toolsets to the gateway", async () => {
    const url = "https://ontology.example.edu/university/campus/mcp?agent=Bot";
    await attachAgent({
      agentId: "a-1",
      agentName: "Bot",
      slug: "campus",
      url,
      toolsets: ["advising", "enrollment"],
    });
    expect(sent.map(([name]) => name)).toEqual([
      "createApiKey",
      "createMCPServer",
      "getMentorSettings",
      "editMentorJson",
    ]);
    expect(sent[0][1]).toEqual({ requestBody: { name: "ontology-campus-bot", mode: "owner" } });
    expect(sent[1][1]).toMatchObject({
      body: {
        url,
        mentor: "a-1",
        auth_type: "none",
        credentials: "Api-Token s3cret",
        extra_headers: { [TOOLSETS_HEADER]: "advising,enrollment" },
      },
    });
  });

  it("refuses to attach an agent to no toolset", async () => {
    const none = { agentId: "a-1", agentName: "Bot", slug: "campus", url: "", toolsets: [] };
    await expect(attachAgent(none)).rejects.toThrow("at least one toolset");
    expect(sent).toEqual([]);
  });
});

describe("failed", () => {
  it("gives the platform's words, or says it gave none", () => {
    expect(failed("Creating the role", { status: 400, data: '{"name":["already exists"]}' })).toBe(
      "Creating the role failed: name: already exists (HTTP 400).",
    );
    expect(failed("Registering the MCP server", {})).toBe(
      "Registering the MCP server failed, and the platform gave no reason.",
    );
  });
});

describe("reason", () => {
  it.each([
    ["Failed to fetch"], // Chrome
    ["NetworkError when attempting to fetch resource."], // Firefox
    ["Load failed"], // Safari
  ])("does not pass “%s” off as ibl.ai’s own answer", (data) => {
    const why = "ibl.ai did not answer, or a firewall blocked the call";
    expect(reason({ status: 500, data })).toBe(why);
    expect(reason(new TypeError(data))).toBe(why);
  });

  it("keeps ibl.ai’s own words, a 500’s included", () => {
    expect(reason({ status: 500, data: { detail: "Failed to load the role" } })).toBe(
      "Failed to load the role (HTTP 500)",
    );
  });
});

describe("withUndo", () => {
  it("undoes the earlier steps in reverse and says which step failed", async () => {
    const calls: string[] = [];
    const step = (name: string, fail = false) => ({
      step: name,
      run: async () => {
        calls.push(name);
        if (fail) throw {};
        return { what: `the ${name}`, run: async () => void calls.push(`undo ${name}`) };
      },
    });
    await expect(withUndo([step("key"), step("server"), step("settings", true)])).rejects.toThrow(
      "settings failed, and the platform gave no reason. Undone: the server, the key.",
    );
    expect(calls).toEqual(["key", "server", "settings", "undo server", "undo key"]);
  });

  it("says what it could not undo", async () => {
    const steps = [
      {
        step: "key",
        run: async () => ({
          what: "the API key",
          run: () => Promise.reject({ status: 500, data: "boom" }),
        }),
      },
      { step: "Registering", run: () => Promise.reject(new Error("no")) },
    ];
    await expect(withUndo(steps)).rejects.toThrow(
      "Registering failed: no. Not undone, remove it on the platform: " +
        "the API key (boom (HTTP 500)).",
    );
  });

  it("undoes nothing when every step succeeds", async () => {
    const calls: string[] = [];
    await withUndo([
      { step: "a", run: async () => ({ what: "a", run: async () => calls.push("undo a") }) },
      { step: "b", run: async () => undefined },
    ]);
    expect(calls).toEqual([]);
  });
});
