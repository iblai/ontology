// Moodle's ready-made tools against a real Moodle, through the host's own path: the save, the
// runtime's config and the gateway's tools/call. Opt-in: skipped unless MOODLE_WS_TOKEN is set
// (a web-service token of the site at MOODLE_URL, http://localhost:8085 by default) and the
// runtime is installed. The token goes in as the query key a save keeps in the env file; this
// test proves it reaches Moodle, and that it is in no other file, no tool and no answer.

import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";
import { saveApi } from "@/lib/host/apis";
import type { Caller } from "@/lib/host/dm";
import { toolboxBin } from "@/lib/host/env";
import { handleMessage, type RpcContext } from "@/lib/host/mcp";
import { inPlatform } from "@/lib/host/platform";
import type { Reading } from "@/lib/host/reading";
import { saveServer, serving } from "@/lib/host/servers";
import { stop } from "@/lib/host/toolbox";
import type { HostApiEndpoint, McpTool, McpToolResult } from "@/lib/host/types";
import { toolName } from "./types";

const home = vi.hoisted(() => {
  const dir = `${process.env.TMPDIR ?? "/tmp"}/ontology-moodle-e2e-${process.pid}-${Date.now()}`;
  process.env.ONTOLOGY_HOME = dir;
  return dir;
});

vi.mock("@/lib/host/reading", () => ({
  readEngine: async () =>
    ({ connections: [], databases: [], terms: [], pii: {}, status: {} }) as unknown as Reading,
}));
// The site is on this machine: let the runtime reach loopback, as a save of a local API does.
vi.mock("@/lib/host/address", () => ({
  apiAddress: vi.fn<typeof import("@/lib/host/address").apiAddress>(async (base: string) => ({
    address: `${base.trim().replace(/\/+$/, "")}/`,
    private: false,
    local: true,
  })),
}));

const installed = (() => {
  try {
    return Boolean(toolboxBin());
  } catch {
    return false;
  }
})();
const TOKEN = process.env.MOODLE_WS_TOKEN ?? "";
const SITE = process.env.MOODLE_URL ?? "http://localhost:8085";
const SLUG = "moodle-e2e";
const caller: Caller = {
  platform: "acme",
  scheme: "Token",
  subject: "ibl:ada",
  username: "ada",
  admin: true,
  scope: { everything: true, allToolsets: true, toolsets: [], tools: [], console: true },
  hash: "0".repeat(64),
};

// The test site's course 2, its student 3, and its assignment (instance 1, course module 1).
const ARGS: Record<string, Record<string, string>> = {
  get_site_info: {},
  search_users: { query: "student" },
  get_courses: { field: "id", value: "2" },
  search_courses: { criterianame: "search", criteriavalue: "a" },
  get_course_contents: { courseid: "2" },
  get_course_module: { cmid: "1" },
  list_user_courses: { userid: "3" },
  list_enrolled_users: { courseid: "2" },
  list_course_groups: { courseid: "2" },
  list_grade_items: { courseid: "2", userid: "3" },
  get_course_grades: { userid: "3" },
  get_submission_status: { assignid: "1", userid: "3" },
  get_completion_status: { courseid: "2", userid: "3" },
};
// A Moodle refusal that still proves the call reached the function with the token.
const REACHED = new Set(["nocriteriaset"]);

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) =>
      e.isDirectory() ? filesUnder(path.join(dir, e.name)) : [path.join(dir, e.name)],
    ),
  );
  return nested.flat();
}

describe.skipIf(!installed || !TOKEN)("Moodle through the host, against a live site", () => {
  afterAll(async () => {
    await inPlatform("acme", () => stop(SLUG));
    await rm(home, { recursive: true, force: true });
  });

  it(
    "sends every tool with the token in the query and its fixed function, and reads JSON back",
    () =>
      inPlatform("acme", async () => {
        const pick = JSON.parse(
          await readFile(
            fileURLToPath(new URL("../../scripts/library/moodle.json", import.meta.url)),
            "utf8",
          ),
        ) as { id: string; auth: { query: string }; extra: HostApiEndpoint[] };
        const endpoints = pick.extra.map((ep) => ({ ...ep, name: toolName(pick.id, ep.name) }));
        await saveApi({
          name: pick.id,
          baseUrl: SITE,
          authHeader: "",
          authQuery: `${pick.auth.query}=${TOKEN}`,
          endpoints,
        });
        const draft = {
          toolsets: [`${pick.id}-reads`],
          auth: { platform: true },
          origins: [],
          hosts: [],
        };
        await saveServer(SLUG, draft, true);
        const ctx: RpcContext = {
          slug: SLUG,
          caller,
          serving: (await serving(SLUG))!,
          origin: null,
          agent: null,
          forward: {},
        };

        const list = (await handleMessage(ctx, {
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
        })) as {
          result: { tools: McpTool[] };
        };
        const listed = new Map(list.result.tools.map((t) => [t.name, t]));
        expect([...listed.keys()].sort()).toEqual(endpoints.map((ep) => ep.name).sort());
        // The agent sees the function's own parameters, never the token or a fixed value.
        for (const tool of listed.values()) {
          const params = Object.keys(tool.inputSchema.properties ?? {});
          expect(params).not.toContain("wstoken");
          expect(params).not.toContain("wsfunction");
          expect(params).not.toContain("moodlewsrestformat");
        }

        const outcome: Record<string, string> = {};
        // The functions the token's external service holds, as get_site_info (called first) says.
        let held: string[] | null = null;
        const OFF_SERVICE = "not on the token's service (accessexception)";
        for (const ep of pick.extra) {
          const name = toolName(pick.id, ep.name);
          const call = { name, arguments: ARGS[ep.name] ?? {} };
          const reply = (await handleMessage(ctx, {
            jsonrpc: "2.0",
            id: 2,
            method: "tools/call",
            params: call,
          })) as { result?: McpToolResult; error?: { message: string } };
          expect([name, reply.error?.message]).toEqual([name, undefined]);
          const parts = reply.result!.content.map((part) => part.text);
          const text = parts.join("\n");
          expect(text.includes(TOKEN)).toBe(false);
          // The tool's name beside its answer, so a failure says which and why.
          expect([name, reply.result!.isError ? text.slice(0, 300) : null]).toEqual([name, null]);
          // The runtime answers a JSON list one item per part; an object is one part.
          const body: unknown =
            parts.length === 1 ? JSON.parse(parts[0]) : parts.map((part) => JSON.parse(part));
          const code =
            typeof body === "object" && body !== null && "errorcode" in body
              ? String((body as { errorcode: unknown }).errorcode)
              : "";
          if (ep.name === "get_site_info") {
            held = (body as { functions: { name: string }[] }).functions.map((f) => f.name);
          }
          // A function the site's service leaves out is refused before it runs: the token was
          // taken, the function was not, and the call says nothing of the definition.
          const off = held !== null && !held.includes(ep.fixed?.wsfunction ?? "");
          outcome[ep.name] =
            off && code === "accessexception" ? OFF_SERVICE : code ? `errorcode ${code}` : "ok";
        }
        console.log(`Moodle at ${SITE}:`, outcome);
        const failed = Object.entries(outcome).filter(
          ([, said]) =>
            said !== "ok" && said !== OFF_SERVICE && !REACHED.has(said.replace("errorcode ", "")),
        );
        expect(failed).toEqual([]);

        // The token is in the env file and in no other file the host wrote.
        const holding = [];
        for (const file of await filesUnder(home)) {
          if ((await readFile(file, "utf8")).includes(TOKEN)) holding.push(path.basename(file));
        }
        expect(holding).toEqual(["env"]);
      }),
    120_000,
  );
});
