// Captures each ready-made system's tile and the HTTP API form it fills, for docs/systems/.
// Run with the console up in demo mode (no sign-in, no credentials typed anywhere):
//   NEXT_PUBLIC_DEMO=1 pnpm dev
//   node scripts/system-screenshots.mjs [baseUrl] [id …]
//
// For every system that has both a definition (lib/library/<id>.json) and a page
// (scripts/library/notes/<id>.md) it writes docs/systems/screenshots/<id>.png: the picked tile
// beside the form as the tile filled it (name, base URL, the sign-in fields, the hint and the
// first endpoints). A tile with Google or Microsoft setup steps (lib/library/setup.ts) also gets
// <id>-setup.png, the steps panel opened. Two shared images show what follows a save:
// _deployed-server.png (a deployed server and its tool count) and _playground.png (a tool run).
//
// The console's own pixels are kept; nothing on the page is changed. The tile and the form are
// cut out separately and set side by side, with a ring marking the tile that was picked.

import { chromium } from "playwright";
import { mkdirSync, readdirSync, existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const base = args[0]?.startsWith("http") ? args.shift() : "http://localhost:3000";
const only = new Set(args);
const out = path.join(root, "docs", "systems", "screenshots");
mkdirSync(out, { recursive: true });

// Which tiles have setup steps: the keys of `setup` in lib/library/setup.ts.
const setupIds = new Set(
  [
    ...readFileSync(path.join(root, "lib/library/setup.ts"), "utf8").matchAll(
      /^ {2}"?([a-z0-9-]+)"?: \{$/gm,
    ),
  ].map((m) => m[1]),
);

/** The systems that get a screenshot: a definition with tools and a page. */
export function systemsToShoot() {
  const ids = [];
  for (const f of readdirSync(path.join(root, "scripts/library/notes")).sort()) {
    if (!f.endsWith(".md")) continue;
    const id = f.slice(0, -3);
    const def = path.join(root, "lib/library", `${id}.json`);
    if (!existsSync(def)) continue;
    const api = JSON.parse(readFileSync(def, "utf8"));
    if (api.endpoints?.length) ids.push({ id, name: api.name });
  }
  return ids;
}

const FORM_ROWS = 5; // endpoints kept in the cut-out; the page lists every tool

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({
  viewport: { width: 1280, height: 1900 }, // tall, so an OAuth form fits unscrolled
  deviceScaleFactor: 1,
  colorScheme: "light",
});
const board = await browser.newPage({
  viewport: { width: 800, height: 600 },
  deviceScaleFactor: 1,
});

/** Sets captured images side by side on a plain board and saves the board. */
async function compose(file, parts) {
  const cells = parts
    .map(
      ({ png, ring, label }) =>
        `<figure><img src="data:image/png;base64,${png.toString("base64")}" class="${ring ? "ring" : ""}">` +
        (label ? `<figcaption>${label}</figcaption>` : "") +
        "</figure>",
    )
    .join("");
  await board.setContent(
    `<!doctype html><style>
      body{margin:0;background:#f6f7f9;font:12px -apple-system,system-ui,sans-serif;color:#555}
      #b{display:inline-flex;gap:20px;align-items:flex-start;padding:16px}
      figure{margin:0} img{display:block;border-radius:10px}
      img.ring{outline:2px solid #0058cc;outline-offset:3px}
      figcaption{margin-top:8px;text-align:center}
    </style><div id="b">${cells}</div>`,
  );
  await board.locator("#b").screenshot({ path: file });
}

/** The form panel: the card holding the HTTP API tab, a direct child of the page's grid. */
const formBox = () =>
  page.evaluate(() => {
    let el = [...document.querySelectorAll('[role="tab"]')].find((t) =>
      t.textContent?.includes("HTTP API"),
    );
    while (el?.parentElement && !el.parentElement.classList.contains("items-start"))
      el = el.parentElement;
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });

/** The form cut after its first few endpoints, so a 60-tool system still fits. */
async function formShot(rows) {
  const card = await formBox();
  const bottom = await page.evaluate((n) => {
    const labels = [...document.querySelectorAll("label")].filter((l) =>
      /^(GET|POST|PUT|PATCH|DELETE) /.test(l.querySelector("code")?.textContent ?? ""),
    );
    const last = labels[Math.min(n, labels.length) - 1];
    return last ? last.getBoundingClientRect().bottom : null;
  }, rows);
  const end = bottom ? Math.min(card.y + card.height, bottom + 8) : card.y + card.height;
  return page.screenshot({ clip: { ...card, height: end - card.y } });
}

// The console scrolls its <main>, not the window; back to the top before a cut-out.
const toTop = () =>
  page.evaluate(() => {
    document.querySelector("main").scrollTop = 0;
  });

async function pick(name) {
  await page.goto(`${base}/systems`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "APIs", exact: true }).click();
  const tile = page.locator("button", {
    has: page.locator("b", {
      hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`),
    }),
  });
  await tile.first().scrollIntoViewIfNeeded();
  await tile.first().click();
  // The definition loads on pick; wait until its name is in the form.
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll("label")].some((l) =>
        /^(GET|POST|PUT|PATCH|DELETE) /.test(l.querySelector("code")?.textContent ?? ""),
      ),
    null,
    { timeout: 15000 },
  );
  await page.waitForTimeout(300);
  await page.evaluate(() => document.fonts.ready);
  return tile.first();
}

let shot = 0;
for (const { id, name } of systemsToShoot()) {
  if (only.size && !only.has(id)) continue;
  const tile = await pick(name);
  const filled = await page.locator('input[placeholder="crm"]').inputValue();
  if (filled !== id) throw new Error(`${id}: the form's name reads "${filled}", not the tile's.`);
  const tilePng = await tile.screenshot();
  await toTop();
  const formPng = await formShot(FORM_ROWS);
  await compose(path.join(out, `${id}.png`), [
    { png: tilePng, ring: true, label: "Picked tile" },
    { png: formPng },
  ]);
  shot += 1;
  console.log("saved", id);

  if (setupIds.has(id)) {
    await page.getByRole("button", { name: `How to get these for ${name}` }).click();
    const pop = page.locator('[role="dialog"]').filter({ hasText: `Connect ${name}` });
    await pop.waitFor();
    await page.waitForTimeout(500); // the panel's opening motion
    const p = await pop.boundingBox();
    const card = await formBox();
    // The steps open left of the fields; keep the panel and the form beside it, no more.
    const clip = {
      x: p.x - 4,
      y: p.y - 8,
      width: card.x + card.width - p.x + 12,
      height: p.height + 16,
    };
    await page.screenshot({ path: path.join(out, `${id}-setup.png`), clip });
    await page.keyboard.press("Escape");
    shot += 1;
    console.log("saved", `${id}-setup`);
  }
}

// What follows a save: a deployed server's page, and a tool run in its playground.
if (!only.size || only.has("_shared")) {
  const wide = await browser.newPage({
    viewport: { width: 1280, height: 860 },
    deviceScaleFactor: 1,
  });
  await wide.goto(`${base}/mcp/institution`, { waitUntil: "networkidle" });
  await wide.waitForTimeout(800);
  // The page's own panel, without the sidebar; the tool count and the Connect tab are on top.
  const panel = async () => {
    const m = await wide.locator("main").boundingBox();
    return { x: m.x, y: m.y, width: m.width, height: Math.min(m.height, 740) };
  };
  await wide.screenshot({ path: path.join(out, "_deployed-server.png"), clip: await panel() });
  await wide.getByRole("tab", { name: "Playground" }).click();
  await wide.waitForTimeout(400);
  await wide.getByRole("button", { name: "Run" }).first().click();
  await wide.waitForTimeout(1500);
  await wide.screenshot({ path: path.join(out, "_playground.png"), clip: await panel() });
  shot += 2;
  console.log("saved _deployed-server, _playground");
}

await browser.close();
console.log(`${shot} screenshots in ${path.relative(root, out)}.`);
