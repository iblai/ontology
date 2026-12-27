// The text of a document, worked out away from the server's own thread. lib/host/documents.ts
// starts this file as a worker with a memory ceiling and ends it when a file takes too long, so
// a file made to be slow or huge costs one failed read and nothing else.
//
// This file gets a document's bytes and gives back text. It opens no file of its own choosing,
// makes no network call, runs nothing a document carries (no macro, no script, no formula) and
// expands no entity a document defines. Word, Excel, PowerPoint and OpenDocument files are zip
// archives of XML, read here with Node's own zlib under fixed ceilings; a PDF is read with
// Mozilla's pdf.js (pdfjs-dist), the reader Firefox ships, with script evaluation off. Pictures
// inside a PDF (a scanned page, a photographed letter) are read with Tesseract, the open-source
// OCR engine, compiled to WebAssembly: it runs in this thread on the processor alone, and is
// handed bare pixels, never an image file to parse.
//
// Plain JavaScript on purpose: the server image carries this one file as it is, unbundled.

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isMainThread, parentPort, workerData } from "node:worker_threads";
import { gunzipSync, inflateRawSync } from "node:zlib";

export const TEXT_MAX = 4194304; // characters of text one document answers; more is truncated
export const ZIP_ENTRIES = 5000; // files inside one archive
export const ENTRY_MAX = 33554432; // bytes one file inside an archive may unpack to
export const UNPACK_MAX = 67108864; // bytes one archive may unpack to in all
export const PDF_PAGES = 2000; // pages of a PDF read
export const SHEETS = 200; // sheets of a workbook read
export const SLIDES = 2000; // slides of a deck read
export const IMAGE_PIXELS = 25000000; // a picture in a PDF larger than this is not decoded
export const OCR_PIXELS = 6000000; // a picture is shrunk to this before its text is read
export const OCR_IMAGES = 200; // pictures of one PDF whose text is read
const PAD_COLUMNS = 256; // empty cells are kept as tabs up to this column

/** Text gathered up to TEXT_MAX; `truncated` says more was left out. */
export class Out {
  parts = [];
  size = 0;
  truncated = false;
  get full() {
    return this.size >= TEXT_MAX;
  }
  add(text) {
    if (!text) return;
    if (this.size + text.length > TEXT_MAX) {
      this.parts.push(text.slice(0, TEXT_MAX - this.size));
      this.size = TEXT_MAX;
      this.truncated = true;
    } else {
      this.parts.push(text);
      this.size += text.length;
    }
  }
  text() {
    // Control characters a document can carry in its text are dropped; tab and newline stay.
    // oxlint-disable-next-line no-control-regex
    return this.parts.join("").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
  }
}

// ---- zip ------------------------------------------------------------------------------------

/** The files an archive says it holds, by name. Throws when it is not a zip this reads. */
export function zipEntries(buf) {
  let end = -1;
  for (let i = buf.length - 22, stop = Math.max(0, buf.length - 65557); i >= stop; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error("is not a document this server can read.");
  const count = buf.readUInt16LE(end + 10);
  const size = buf.readUInt32LE(end + 12);
  const start = buf.readUInt32LE(end + 16);
  if (count === 0xffff || size === 0xffffffff || start === 0xffffffff || count > ZIP_ENTRIES) {
    throw new Error("holds too many parts to read.");
  }
  if (start + size > end) throw new Error("is damaged.");
  const entries = new Map();
  let at = start;
  for (let i = 0; i < count; i++) {
    if (at + 46 > end || buf.readUInt32LE(at) !== 0x02014b50) throw new Error("is damaged.");
    const nameLength = buf.readUInt16LE(at + 28);
    const next = at + 46 + nameLength + buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
    if (next > end) throw new Error("is damaged.");
    const name = buf.toString("utf8", at + 46, at + 46 + nameLength);
    // The first of two parts with one name is the one read, as Office itself does.
    if (!entries.has(name)) {
      entries.set(name, {
        flags: buf.readUInt16LE(at + 8),
        method: buf.readUInt16LE(at + 10),
        packed: buf.readUInt32LE(at + 20),
        local: buf.readUInt32LE(at + 42),
      });
    }
    at = next;
  }
  return entries;
}

/**
 * One part of an archive as text, or null when the archive has no part of that name. `budget`
 * is { left }: the bytes the whole archive may still unpack to. A part that would unpack past
 * the ceilings throws: the size a zip claims for a part is never trusted.
 */
export function zipText(buf, entries, name, budget) {
  const entry = entries.get(name);
  if (!entry) return null;
  if (entry.flags & 1) throw new Error("is password protected.");
  if (entry.method !== 0 && entry.method !== 8) throw new Error("is packed in a way not read.");
  const at = entry.local;
  if (at + 30 > buf.length || buf.readUInt32LE(at) !== 0x04034b50) throw new Error("is damaged.");
  const data = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28);
  if (entry.packed === 0xffffffff || data + entry.packed > buf.length) {
    throw new Error("is damaged.");
  }
  const most = Math.min(ENTRY_MAX, budget.left);
  const packed = buf.subarray(data, data + entry.packed);
  let plain;
  if (entry.method === 0) {
    if (packed.length > most) throw new Error("unpacks to more than this server reads.");
    plain = packed;
  } else {
    try {
      plain = inflateRawSync(packed, { maxOutputLength: Math.max(most, 1) });
    } catch (error) {
      if (error?.code === "ERR_BUFFER_TOO_LARGE") {
        throw new Error("unpacks to more than this server reads.");
      }
      throw new Error("is damaged.");
    }
    if (plain.length > most) throw new Error("unpacks to more than this server reads.");
  }
  budget.left -= plain.length;
  return plain.toString("utf8");
}

// ---- XML ------------------------------------------------------------------------------------

const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** The five entities XML itself defines and numbered characters. Nothing a file defines. */
export function unescape(text) {
  if (!text.includes("&")) return text;
  return text.replace(/&(#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|amp|lt|gt|quot|apos);/g, (whole, name) => {
    if (name[0] !== "#") return NAMED[name];
    const code = name[1] === "x" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    if (!(code > 0 && code <= 0x10ffff) || (code >= 0xd800 && code <= 0xdfff)) return "";
    return String.fromCodePoint(code);
  });
}

/**
 * The tags and text of an XML string, in order, in one pass: { text } or { name, close, empty,
 * rest }. Comments, declarations and a DOCTYPE are passed over, so nothing a file declares is
 * ever read as a definition. Each step moves forward with indexOf: no pattern to make slow.
 */
export function* tokens(xml) {
  let at = 0;
  while (at < xml.length) {
    const open = xml.indexOf("<", at);
    if (open < 0) {
      yield { text: xml.slice(at) };
      return;
    }
    if (open > at) yield { text: xml.slice(at, open) };
    if (xml.startsWith("<!--", open)) {
      const close = xml.indexOf("-->", open + 4);
      if (close < 0) return;
      at = close + 3;
      continue;
    }
    if (xml.startsWith("<![CDATA[", open)) {
      const close = xml.indexOf("]]>", open + 9);
      if (close < 0) return;
      yield { text: xml.slice(open + 9, close), raw: true };
      at = close + 3;
      continue;
    }
    const close = xml.indexOf(">", open + 1);
    if (close < 0) return;
    at = close + 1;
    const first = xml[open + 1];
    if (first === "?" || first === "!") continue;
    const closing = first === "/";
    const inner = xml.slice(open + (closing ? 2 : 1), close);
    const empty = !closing && inner.endsWith("/");
    let cut = 0;
    while (cut < inner.length && !" \t\r\n/".includes(inner[cut])) cut++;
    yield { name: inner.slice(0, cut), close: closing, empty, rest: inner.slice(cut) };
  }
}

/** One attribute's value from a tag's `rest`, or null. */
export function attribute(rest, name) {
  let from = 0;
  for (;;) {
    const at = rest.indexOf(name, from);
    if (at < 0) return null;
    from = at + name.length;
    if (at > 0 && !" \t\r\n".includes(rest[at - 1])) continue;
    let i = from;
    while (i < rest.length && " \t\r\n".includes(rest[i])) i++;
    if (rest[i] !== "=") continue;
    i++;
    while (i < rest.length && " \t\r\n".includes(rest[i])) i++;
    const quote = rest[i];
    if (quote !== '"' && quote !== "'") continue;
    const end = rest.indexOf(quote, i + 1);
    return end < 0 ? null : unescape(rest.slice(i + 1, end));
  }
}

const textOf = (token) => (token.raw ? token.text : unescape(token.text));

// ---- Word -----------------------------------------------------------------------------------

/** A Word document's paragraphs, one a line; a table's cells are separated by tabs. */
export function docxText(xml, out) {
  let inText = false;
  for (const t of tokens(xml)) {
    if (out.full) break;
    if (t.text !== undefined) {
      if (inText) out.add(textOf(t));
      continue;
    }
    // w:delText (text someone deleted with tracking on) and field codes are left out.
    if (t.name === "w:t") inText = !t.close && !t.empty;
    else if (t.name === "w:tab" && !t.close) out.add("\t");
    else if ((t.name === "w:br" || t.name === "w:cr") && !t.close) out.add("\n");
    else if (t.name === "w:p" && (t.close || t.empty)) out.add("\n");
  }
}

// ---- Excel ----------------------------------------------------------------------------------

function sharedStrings(xml) {
  const strings = [];
  let current = null;
  let inText = false;
  let phonetic = 0;
  for (const t of tokens(xml)) {
    if (t.text !== undefined) {
      if (inText && current !== null && phonetic === 0) current.push(textOf(t));
      continue;
    }
    if (t.name === "si") {
      if (t.empty) strings.push("");
      else if (t.close) {
        strings.push((current ?? []).join(""));
        current = null;
      } else current = [];
    } else if (t.name === "rPh" && !t.empty) phonetic += t.close ? -1 : 1;
    else if (t.name === "t") inText = !t.close && !t.empty;
  }
  return strings;
}

// "BC12" → 54 (0-based column), or -1.
function columnOf(ref) {
  let column = 0;
  let i = 0;
  for (; i < ref.length && i < 4; i++) {
    const code = ref.charCodeAt(i);
    if (code < 65 || code > 90) break;
    column = column * 26 + (code - 64);
  }
  return i === 0 ? -1 : column - 1;
}

function sheetText(xml, strings, out) {
  let cells = [];
  let column = -1;
  let type = "";
  let value = null; // parts of the cell's <v> or inline <t>
  let reading = false;
  for (const t of tokens(xml)) {
    if (out.full) break;
    if (t.text !== undefined) {
      if (reading && value !== null) value.push(textOf(t));
      continue;
    }
    if (t.name === "row" && t.close) {
      out.add(cells.join("\t").trimEnd() + "\n");
      cells = [];
    } else if (t.name === "c" && !t.close) {
      const at = columnOf(attribute(t.rest, "r") ?? "");
      column = at < 0 ? cells.length : at;
      type = attribute(t.rest, "t") ?? "";
      value = t.empty ? null : [];
    } else if (t.name === "c" && t.close) {
      const raw = (value ?? []).join("");
      let text = raw;
      if (type === "s") text = strings[Number(raw)] ?? "";
      else if (type === "b") text = raw === "1" ? "TRUE" : raw === "0" ? "FALSE" : raw;
      if (text !== "") {
        if (column < PAD_COLUMNS) while (cells.length < column) cells.push("");
        cells.push(text.replace(/[\t\n\r]+/g, " "));
      }
      value = null;
    } else if (t.name === "v" || t.name === "t") reading = !t.close && !t.empty;
  }
}

/** A workbook's sheets, each under its name, a row a line, cells separated by tabs. */
export function xlsxText(buf, entries, budget, out) {
  const strings = sharedStrings(zipText(buf, entries, "xl/sharedStrings.xml", budget) ?? "");
  const targets = new Map(); // relationship id → part
  for (const t of tokens(zipText(buf, entries, "xl/_rels/workbook.xml.rels", budget) ?? "")) {
    if (t.name !== "Relationship" || t.close) continue;
    const id = attribute(t.rest, "Id");
    const target = attribute(t.rest, "Target");
    if (id === null || target === null) continue;
    targets.set(id, target.startsWith("/") ? target.slice(1) : path.posix.join("xl", target));
  }
  const sheets = [];
  for (const t of tokens(zipText(buf, entries, "xl/workbook.xml", budget) ?? "")) {
    if (t.name !== "sheet" || t.close) continue;
    const part = targets.get(attribute(t.rest, "r:id") ?? "");
    if (part) sheets.push({ name: attribute(t.rest, "name") ?? "", part });
  }
  if (sheets.length === 0) throw new Error("has no sheets this server can read.");
  for (const sheet of sheets.slice(0, SHEETS)) {
    if (out.full) break;
    const xml = zipText(buf, entries, sheet.part, budget);
    if (xml === null) continue; // a chart sheet, or a part the workbook names and lacks
    out.add(`# Sheet: ${sheet.name.replace(/\s+/g, " ")}\n`);
    sheetText(xml, strings, out);
    out.add("\n");
  }
  if (sheets.length > SHEETS) out.truncated = true;
}

// ---- PowerPoint -----------------------------------------------------------------------------

/** A deck's slides in order, each under its number, a paragraph a line. */
export function pptxText(buf, entries, budget, out) {
  const slides = [];
  for (const name of entries.keys()) {
    const match = /^ppt\/slides\/slide([0-9]{1,6})\.xml$/.exec(name);
    if (match) slides.push({ n: Number(match[1]), name });
  }
  if (slides.length === 0) throw new Error("has no slides this server can read.");
  slides.sort((a, b) => a.n - b.n);
  for (const slide of slides.slice(0, SLIDES)) {
    if (out.full) break;
    out.add(`--- slide ${slide.n} ---\n`);
    let inText = false;
    for (const t of tokens(zipText(buf, entries, slide.name, budget) ?? "")) {
      if (out.full) break;
      if (t.text !== undefined) {
        if (inText) out.add(textOf(t));
      } else if (t.name === "a:t") inText = !t.close && !t.empty;
      else if (t.name === "a:br" && !t.close) out.add("\n");
      else if (t.name === "a:tab" && !t.close) out.add("\t");
      else if (t.name === "a:p" && (t.close || t.empty)) out.add("\n");
    }
    out.add("\n");
  }
  if (slides.length > SLIDES) out.truncated = true;
}

// ---- OpenDocument (LibreOffice: .odt, .ods, .odp) -------------------------------------------

/** An OpenDocument file's text: paragraphs a line, a sheet's row a line with tabbed cells. */
export function odfText(xml, out) {
  let body = false;
  let cell = 0;
  for (const t of tokens(xml)) {
    if (out.full) break;
    if (t.text !== undefined) {
      if (body) out.add(cell > 0 ? textOf(t).replace(/[\t\n\r]+/g, " ") : textOf(t));
      continue;
    }
    if (t.name === "office:body") body = !t.close;
    if (!body) continue;
    if (t.name === "table:table" && !t.close) {
      const name = attribute(t.rest, "table:name");
      if (name) out.add(`# Sheet: ${name.replace(/\s+/g, " ")}\n`);
    } else if (t.name === "draw:page" && !t.close) out.add("--- slide ---\n");
    else if (t.name === "table:table-cell" && !t.empty) {
      cell += t.close ? -1 : 1;
      if (t.close) out.add("\t");
    } else if (t.name === "table:table-cell") out.add("\t");
    else if (t.name === "table:table-row" && t.close) out.add("\n");
    else if ((t.name === "text:p" || t.name === "text:h") && (t.close || t.empty)) {
      out.add(cell > 0 ? " " : "\n");
    } else if (t.name === "text:tab" && !t.close) out.add(cell > 0 ? " " : "\t");
    else if (t.name === "text:line-break" && !t.close) out.add(cell > 0 ? " " : "\n");
    else if (t.name === "text:s" && !t.close) {
      const n = Number(attribute(t.rest, "text:c") ?? "1");
      out.add(" ".repeat(Number.isInteger(n) && n > 0 ? Math.min(n, 100) : 1));
    }
  }
}

// ---- PDF ------------------------------------------------------------------------------------

// ---- pictures in a PDF ----------------------------------------------------------------------

let engine = null; // Tesseract, started with the first picture and kept for the thread's life

async function tesseract(ocr) {
  if (engine) return engine;
  const load = createRequire(path.join(ocr.core, "index.js"));
  let wasm;
  try {
    wasm = await load("./tesseract-core-simd-lstm.js")({ print() {}, printErr() {} });
  } catch {
    wasm = await load("./tesseract-core-lstm.js")({ print() {}, printErr() {} });
  }
  // The language file is this server's own, never a document's.
  const data = gunzipSync(readFileSync(ocr.data), { maxOutputLength: 67108864 });
  wasm.FS.writeFile("eng.traineddata", data);
  const api = new wasm.TessBaseAPI();
  if (api.Init(null, "eng") !== 0) throw new Error("the OCR engine did not start");
  api.SetPageSegMode(3); // find the blocks of text on a page without help
  engine = { wasm, api };
  return engine;
}

/** One 8-bit grey picture from what pdf.js decoded, shrunk to OCR_PIXELS; null when unusable. */
export function grey(image) {
  const { width: w, height: h, kind, data } = image ?? {};
  if (!data || !Number.isInteger(w) || !Number.isInteger(h)) return null;
  if (w < 48 || h < 16 || w * h < 20000 || w * h > IMAGE_PIXELS) return null;
  let step = 1;
  while (Math.floor(w / step) * Math.floor(h / step) > OCR_PIXELS) step++;
  const ow = Math.floor(w / step);
  const oh = Math.floor(h / step);
  const line = kind === 1 ? (w + 7) >> 3 : w * (kind === 2 ? 3 : 4);
  if (kind !== 1 && kind !== 2 && kind !== 3) return null;
  if (data.length < line * h) return null;
  const at =
    kind === 1
      ? (x, y) => ((data[y * line + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0)
      : (x, y) => {
          const i = y * line + x * (kind === 2 ? 3 : 4);
          return (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
        };
  const out = new Uint8Array(ow * oh);
  for (let y = 0; y < oh; y++) {
    for (let x = 0; x < ow; x++) {
      if (step === 1) out[y * ow + x] = at(x, y);
      else {
        let sum = 0;
        for (let dy = 0; dy < step; dy++) {
          for (let dx = 0; dx < step; dx++) sum += at(x * step + dx, y * step + dy);
        }
        out[y * ow + x] = sum / (step * step);
      }
    }
  }
  return { data: out, width: ow, height: oh };
}

/** The text Tesseract reads in a grey picture, or "" when it reads nothing it trusts. */
async function pictureText(picture, ocr) {
  const { wasm, api } = await tesseract(ocr);
  const size = picture.width * picture.height;
  const at = wasm._malloc(size);
  try {
    wasm.HEAPU8.set(picture.data, at);
    api.SetImage(at, picture.width, picture.height, 1, picture.width);
    api.SetSourceResolution(200);
    const text = api.GetUTF8Text() ?? "";
    const sure = api.MeanTextConf();
    return sure >= 35 && /[\p{L}\p{N}]{2}/u.test(text) ? text.trim() : "";
  } catch {
    engine = null; // an engine that failed is not used again
    return "";
  } finally {
    if (engine) {
      api.Clear();
      wasm._free(at);
    }
  }
}

const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];

/** True when most of what a picture says is already in the page's own text (a scan with a text layer). */
export function repeats(read, pageText) {
  const said = words(read);
  if (said.length === 0) return true;
  const have = new Set(words(pageText));
  return said.filter((word) => have.has(word)).length / said.length >= 0.7;
}

/** The pictures one page paints, as pdf.js decoded them, each once. */
async function pictures(page, ops, seen) {
  const list = await page.getOperatorList();
  const found = [];
  for (let i = 0; i < list.fnArray.length; i++) {
    const fn = list.fnArray[i];
    const arg = list.argsArray[i]?.[0];
    if (fn === ops.paintInlineImageXObject) found.push(arg);
    else if (fn === ops.paintImageXObject || fn === ops.paintImageXObjectRepeat) {
      if (typeof arg !== "string" || seen.has(arg)) continue;
      seen.add(arg);
      const store = arg.startsWith("g_") ? page.commonObjs : page.objs;
      found.push(await new Promise((done) => store.get(arg, done)));
    }
  }
  return found;
}

/**
 * A PDF's text, each page under its number. `dir` is where pdfjs-dist is on this server. With
 * `ocr` (where Tesseract and its language file are, and `until`, the time to stop starting new
 * pictures), the text in a page's pictures follows the page's own text.
 * @param {Uint8Array} bytes
 * @param {string} dir
 * @param {Out} out
 * @param {{ core: string, data: string, until: number } | null} [ocr]
 */
export async function pdfText(bytes, dir, out, ocr = null) {
  const { getDocument, OPS } = await import(
    pathToFileURL(path.join(dir, "legacy", "build", "pdf.mjs")).href
  );
  const task = getDocument({
    data: new Uint8Array(bytes),
    isEvalSupported: false, // never build code from a file's contents
    enableXfa: false,
    disableFontFace: true,
    useSystemFonts: false,
    useWorkerFetch: false, // character maps come from this server's disk, never the network
    isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false,
    stopAtErrors: false,
    cMapUrl: path.join(dir, "cmaps") + path.sep,
    cMapPacked: true,
    standardFontDataUrl: path.join(dir, "standard_fonts") + path.sep,
    wasmUrl: path.join(dir, "wasm") + path.sep, // decoders for the image kinds scanners use
    maxImageSize: IMAGE_PIXELS, // a larger picture is not decoded at all
    verbosity: 0,
  });
  let doc;
  try {
    doc = await task.promise;
  } catch (error) {
    if (error?.name === "PasswordException") throw new Error("is password protected.");
    throw new Error("is damaged, or not a PDF this server can read.");
  }
  try {
    const pages = Math.min(doc.numPages, PDF_PAGES);
    if (doc.numPages > PDF_PAGES) out.truncated = true;
    const seen = new Set();
    let read = 0;
    for (let n = 1; n <= pages && !out.full; n++) {
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      out.add(`--- page ${n} ---\n`);
      let own = "";
      for (const item of content.items) {
        if (typeof item.str !== "string") continue;
        own += item.str + (item.hasEOL ? "\n" : "");
      }
      out.add(own);
      if (ocr) {
        for (const image of await pictures(page, OPS, seen).catch(() => [])) {
          const picture = grey(image);
          if (!picture) continue;
          if (read >= OCR_IMAGES || Date.now() >= ocr.until) {
            out.truncated = true; // pictures were left unread
            break;
          }
          read++;
          const said = await pictureText(picture, ocr);
          if (said && !repeats(said, own)) out.add(`\n[text read from a picture]\n${said}\n`);
        }
      }
      out.add("\n\n");
      page.cleanup();
    }
  } finally {
    await task.destroy().catch(() => undefined);
  }
}

// ---- one document ---------------------------------------------------------------------------

/**
 * The text of one document. `kind` is pdf, docx, xlsx, pptx or odf, chosen by the caller from
 * the file's name; the bytes must be that kind or this throws. Throws an Error whose message
 * finishes the sentence "<path> …".
 * @param {string} kind
 * @param {Uint8Array} bytes
 * @param {string} pdfjs
 * @param {{ core: string, data: string, until: number } | null} [ocr]
 */
export async function extract(kind, bytes, pdfjs, ocr = null) {
  const buf = Buffer.from(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength);
  const out = new Out();
  if (kind === "pdf") {
    if (!buf.subarray(0, 1024).includes("%PDF-")) {
      throw new Error("is named as a PDF and is not one.");
    }
    await pdfText(buf, pdfjs, out, ocr);
  } else {
    if (buf.length < 22 || buf.readUInt32LE(0) !== 0x04034b50) {
      // An Office file locked with a password is not a zip at all.
      throw new Error("is not a document this server can read; it may be password protected.");
    }
    const entries = zipEntries(buf);
    const budget = { left: UNPACK_MAX };
    if (kind === "docx") {
      const xml = zipText(buf, entries, "word/document.xml", budget);
      if (xml === null) throw new Error("is not a Word document this server can read.");
      docxText(xml, out);
    } else if (kind === "xlsx") xlsxText(buf, entries, budget, out);
    else if (kind === "pptx") pptxText(buf, entries, budget, out);
    else if (kind === "odf") {
      const xml = zipText(buf, entries, "content.xml", budget);
      if (xml === null) throw new Error("is not an OpenDocument file this server can read.");
      odfText(xml, out);
    } else throw new Error("is not a kind of document this server reads.");
  }
  return { text: out.text(), truncated: out.truncated };
}

if (!isMainThread && parentPort && workerData?.extractor === true) {
  parentPort.on("message", async ({ id, kind, bytes, ocrMs }) => {
    try {
      const ocr =
        workerData.ocr && ocrMs > 0 ? { ...workerData.ocr, until: Date.now() + ocrMs } : null;
      parentPort.postMessage({ id, ...(await extract(kind, bytes, workerData.pdfjs, ocr)) });
    } catch (error) {
      parentPort.postMessage({ id, error: String(error?.message ?? error).slice(0, 200) });
    }
  });
}
