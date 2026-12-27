// Any ready-made system against its real vendor, through the host's own path: the console's save,
// a server with the system's toolsets, the gateway's tools/list and tools/call. Opt-in: skipped
// unless LIVE_SYSTEM is set and the runtime is installed. Driven by the environment alone:
//
//   LIVE_SYSTEM          the library id, e.g. salesforce
//   LIVE_BASE_URL        the API's address, e.g. https://acme.my.salesforce.com/services/data/v68.0
//   LIVE_CLIENT_ID, LIVE_CLIENT_SECRET, LIVE_REFRESH_TOKEN, LIVE_TOKEN_URL, LIVE_SCOPE
//                        what an OAuth sign-in needs (the token address only to override)
//   LIVE_KEY             the key of a header or query sign-in
//   LIVE_SECOND_KEY      the second key an OAuth system sends in a header of its own
//   LIVE_OPEN            1 for a vendor's open sandbox: the system is saved with no sign-in, so
//                        its paths, parameters and fixed headers are proved without an account
//                        (Oracle Health's fhir-open.cerner.com)
//   LIVE_SHOW            record fields to print from each answer, e.g. Name,Industry
//   LIVE_ARGS            a JSON file: short tool name -> its arguments; a tool absent from it is
//                        not called; a list of argument sets calls it once with each. A string
//                        may name a value of an earlier answer: "{{create_record.id}}", or
//                        "{{query#0.nextRecordsUrl|last}}" for its last path segment.
//
// It proves each called tool answers 2xx with JSON, and that no secret is in a tool, an answer or
// any file the host wrote but the env file.

import { readdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { requestOf } from "@/scripts/seed.mjs";
import { saveApi } from "@/lib/host/apis";
import type { Caller } from "@/lib/host/dm";
import { toolboxBin } from "@/lib/host/env";
import { handleMessage, type RpcContext } from "@/lib/host/mcp";
import { inPlatform } from "@/lib/host/platform";
import type { Reading } from "@/lib/host/reading";
import { saveServer, serving } from "@/lib/host/servers";
import { stop } from "@/lib/host/toolbox";
import type { HostApiInput, McpTool, McpToolResult } from "@/lib/host/types";
import { load } from "./index";
import { toolName, type ReadyApi } from "./types";

const home = vi.hoisted(() => {
  const dir = `${process.env.TMPDIR ?? "/tmp"}/ontology-live-e2e-${process.pid}-${Date.now()}`;
  process.env.ONTOLOGY_HOME = dir;
  return dir;
});

vi.mock("@/lib/host/reading", () => ({
  readEngine: async () =>
    ({ connections: [], databases: [], terms: [], pii: {}, status: {} }) as unknown as Reading,
}));

const installed = (() => {
  try {
    return Boolean(toolboxBin());
  } catch {
    return false;
  }
})();
const env = process.env;
const SYSTEM = env.LIVE_SYSTEM ?? "";
const SLUG = "live-e2e";
const caller: Caller = {
  platform: "acme",
  scheme: "Token",
  subject: "ibl:ada",
  username: "ada",
  admin: true,
  scope: { everything: true, allToolsets: true, toolsets: [], tools: [], console: true },
  hash: "0".repeat(64),
};
// A parameter an agent must never be asked for: the sign-in is the host's.
const CREDENTIAL =
  /^(authorization|access_?token|refresh_?token|token|client_?id|client_?secret|secret|password|api_?key|key|wstoken)$/i;

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((e) =>
      e.isDirectory() ? filesUnder(path.join(dir, e.name)) : [path.join(dir, e.name)],
    ),
  );
  return nested.flat();
}

// "{{create_record.id}}" -> that value of an earlier answer; "{{query#0.nextRecordsUrl|last}}"
// -> the last path segment of the first query's value. A string that is one such reference takes
// the value as it is; one inside other text is replaced by it as text.
const REF = /\{\{([a-z0-9_]+(?:#\d+)?)((?:\.[A-Za-z0-9_]+)*)(\|last)?\}\}/g;
function valueOf(answers: Record<string, unknown>, tool: string, steps: string, last: boolean) {
  let at: unknown = answers[tool];
  for (const step of steps.split(".").filter(Boolean)) {
    at = (at as Record<string, unknown> | undefined)?.[step];
  }
  if (at === undefined || at === null) {
    throw new Error(`{{${tool}${steps}}}: no such value in an earlier answer.`);
  }
  return last ? String(at).split("/").filter(Boolean).pop() : at;
}
function resolved(value: unknown, answers: Record<string, unknown>): unknown {
  if (typeof value === "string") {
    const whole = new RegExp(`^${REF.source}$`).exec(value);
    if (whole) return valueOf(answers, whole[1], whole[2], Boolean(whole[3]));
    return value.replace(REF, (_, tool: string, steps: string, last?: string) =>
      String(valueOf(answers, tool, steps, Boolean(last))),
    );
  }
  if (Array.isArray(value)) return value.map((v) => resolved(v, answers));
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolved(v, answers)]));
  }
  return value;
}

// A short, non-secret account of an answer: its keys and how many records it holds.
function summary(body: unknown): string {
  if (body === null) return "empty";
  if (Array.isArray(body)) return `list of ${body.length}`;
  if (typeof body === "string") return body ? `text of ${body.length} characters` : "no content";
  if (typeof body !== "object") return typeof body;
  const o = body as Record<string, unknown>;
  const keys = Object.keys(o);
  const list = ["records", "searchRecords", "sobjects", "fields", "items", "data", "value"].find(
    (k) => Array.isArray(o[k]),
  );
  const count = list ? `, ${list}: ${(o[list] as unknown[]).length}` : "";
  // LIVE_SHOW: record fields worth seeing, e.g. Name,Industry (never a credential).
  const shown = (env.LIVE_SHOW ?? "")
    .split(",")
    .filter((k) => k && Object.hasOwn(o, k) && typeof o[k] !== "object")
    .map((k) => `${k}=${String(o[k]).slice(0, 80)}`);
  const fields = shown.length ? `, ${shown.join(", ")}` : "";
  return `keys ${keys.slice(0, 8).join(",")}${keys.length > 8 ? ",…" : ""}${count}${fields}`;
}

describe.skipIf(!installed || !SYSTEM)(`${SYSTEM || "a system"} against its live vendor`, () => {
  afterAll(async () => {
    await inPlatform("acme", () => stop(SLUG));
    await rm(home, { recursive: true, force: true });
  });

  it(
    "saves as the console does, lists its tools without a credential, and answers each call",
    () =>
      inPlatform("acme", async () => {
        if (!Object.hasOwn(load, SYSTEM))
          throw new Error(`${SYSTEM}: no such system in lib/library/.`);
        const ready: ReadyApi = await load[SYSTEM]();
        const open = env.LIVE_OPEN === "1";
        const item = {
          system: SYSTEM,
          baseUrl: env.LIVE_BASE_URL || undefined,
          clientId: open ? "open" : env.LIVE_CLIENT_ID,
          clientSecret: open ? "open-sandbox" : env.LIVE_CLIENT_SECRET,
          refreshToken: env.LIVE_REFRESH_TOKEN,
          tokenUrl: env.LIVE_TOKEN_URL || (open ? "https://open.invalid/token" : undefined),
          scope: env.LIVE_SCOPE || undefined,
          key: env.LIVE_KEY || env.LIVE_SECOND_KEY,
        };
        const body = requestOf(item, ready, {}) as HostApiInput;
        // An open sandbox asks for no token: the same endpoints, saved with no sign-in.
        if (open) {
          delete body.oauth;
          body.authHeader = "";
        }
        await saveApi(body);
        const sides = [
          ...(body.endpoints.some((ep) => ep.method === "GET") ? [`${SYSTEM}-reads`] : []),
          ...(body.endpoints.some((ep) => ep.method !== "GET") ? [`${SYSTEM}-writes`] : []),
        ];
        await saveServer(
          SLUG,
          { toolsets: sides, auth: { platform: true }, origins: [], hosts: [] },
          true,
        );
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
        const listed = list.result.tools;
        expect(listed.map((t) => t.name).sort()).toEqual(
          ready.endpoints.map((ep) => toolName(SYSTEM, ep.name)).sort(),
        );
        const authQuery = "query" in ready.auth ? ready.auth.query : "";
        const credentials = listed.flatMap(({ name, inputSchema }) =>
          Object.keys(inputSchema.properties ?? {})
            .filter((p) => CREDENTIAL.test(p) || p === authQuery)
            .map((p) => `${name}: ${p}`),
        );
        expect(credentials).toEqual([]);

        const args = env.LIVE_ARGS
          ? (JSON.parse(await readFile(env.LIVE_ARGS, "utf8")) as Record<string, unknown>)
          : {};
        const unknown = Object.keys(args).filter(
          (k) => !ready.endpoints.some((ep) => ep.name === k),
        );
        expect(unknown).toEqual([]);

        const secrets = [
          env.LIVE_CLIENT_SECRET,
          env.LIVE_REFRESH_TOKEN,
          env.LIVE_KEY,
          env.LIVE_SECOND_KEY,
        ].filter((s): s is string => Boolean(s && s.length >= 6));
        const answers: Record<string, unknown> = {};
        const outcome: Record<string, string> = {};
        const leaked: string[] = [];
        // In the file's order, so a later call can read an earlier answer. A list of argument
        // sets calls the tool once with each; the i-th answer is "<tool>#i", the last "<tool>".
        for (const [short, given] of Object.entries(args)) {
          const calls = Array.isArray(given) ? given : [given];
          const said: string[] = [];
          for (const [i, raw] of calls.entries()) {
            const name = toolName(SYSTEM, short);
            const reply = (await handleMessage(ctx, {
              jsonrpc: "2.0",
              id: 2,
              method: "tools/call",
              params: { name, arguments: resolved(raw, answers) },
            })) as { result?: McpToolResult; error?: { message: string } };
            const parts = reply.result?.content.map((part) => part.text) ?? [];
            const text = parts.join("\n");
            if (secrets.some((s) => text.includes(s))) leaked.push(short);
            if (reply.error || reply.result?.isError) {
              let why = (reply.error?.message ?? text).slice(0, 300);
              for (const s of secrets) why = why.split(s).join("********");
              said.push(`failed: ${why}`);
              continue;
            }
            // No body (a 204) is an empty answer; a JSON list is one part per item.
            let parsed: unknown;
            try {
              parsed =
                text.trim() === "" || text.trim() === "null"
                  ? null
                  : parts.length === 1
                    ? JSON.parse(parts[0])
                    : parts.map((part) => JSON.parse(part));
            } catch {
              said.push(`failed: not JSON: ${text.slice(0, 120)}`);
              continue;
            }
            answers[`${short}#${i}`] = parsed;
            answers[short] = parsed;
            said.push(`ok, ${summary(parsed)}`);
          }
          outcome[short] = said.join(" | ");
        }
        for (const ep of ready.endpoints) outcome[ep.name] ??= "not called";
        console.log(
          `${SYSTEM} at ${body.baseUrl}:\n${Object.entries(outcome)
            .map(([k, v]) => `  ${k}: ${v}`)
            .join("\n")}`,
        );
        expect(leaked).toEqual([]);
        expect(Object.entries(outcome).filter(([, v]) => v.includes("failed:"))).toEqual([]);

        // The access token the host holds in memory is a secret too.
        const held = (
          globalThis as { ontologyApiTokens?: { kept: Map<string, { token: string }> } }
        ).ontologyApiTokens?.kept;
        const tokens = [...(held?.values() ?? [])].map((k) => k.token).filter((t) => t.length >= 6);
        const inAnswers = tokens.filter((t) =>
          Object.values(answers).some((a) => JSON.stringify(a ?? "").includes(t)),
        );
        expect(inAnswers).toEqual([]);

        // Each secret is in the env file and in no other file the host wrote; a token in none.
        const holding: string[] = [];
        for (const file of await filesUnder(home)) {
          const text = await readFile(file, "utf8").catch(() => "");
          const base = path.basename(file);
          if (tokens.some((t) => text.includes(t))) holding.push(`${base} (token)`);
          if (base !== "env" && secrets.some((s) => text.includes(s))) holding.push(base);
        }
        expect(holding).toEqual([]);
      }),
    300_000,
  );
});
