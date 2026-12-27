import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

import { POST } from "@/app/[platform]/[slug]/mcp/route";
import type { McpTool } from "./types";

// A platform admin's key: it reaches every toolset.
vi.mock("./dm", () => ({
  resolveCaller: async () => ({
    scope: { everything: true, allToolsets: true, toolsets: [], tools: [], console: true },
    hash: "0".repeat(64),
  }),
}));
vi.mock("./servers", () => ({
  serving: async () => ({
    draft: { toolsets: ["docs-files", "hr-files"], auth: {}, origins: [], hosts: [] },
    members: {
      "docs-files": ["docs_list_files", "docs_read_file"],
      "hr-files": ["hr_list_files", "hr_read_file"],
    },
    writes: [],
    files: ["docs-files", "hr-files"],
    signed: {},
    dollars: {},
  }),
}));

/** The tools a call with these headers is shown. */
async function listed(headers: Record<string, string>): Promise<string[]> {
  const request = new NextRequest("https://ontology.test/main/campus/mcp", {
    method: "POST",
    headers: { authorization: "Api-Token made-up", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  const params = Promise.resolve({ platform: "main", slug: "campus" });
  const body = await (await POST(request, { params })).json();
  return body.result.tools.map((tool: McpTool) => tool.name);
}

it("serves a call only the toolsets its header names", async () => {
  vi.stubEnv("ONTOLOGY_PLATFORM", "main");
  const docs = ["docs_list_files", "docs_read_file", "docs_find_files", "docs_search_files"];
  expect(await listed({})).toEqual([
    ...docs,
    "hr_list_files",
    "hr_read_file",
    "hr_find_files",
    "hr_search_files",
  ]);
  expect(await listed({ "x-ontology-toolsets": "docs-files" })).toEqual(docs);
  expect(await listed({ "x-ontology-toolsets": "" })).toEqual([]);
  vi.unstubAllEnvs();
});
