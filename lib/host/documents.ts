// Documents: the text of a PDF, Word, Excel, PowerPoint or OpenDocument file, for the
// filesystem tools. The parsing is done by lib/host/extract-worker.mjs in a worker thread that
// has a memory ceiling, no environment and no file of its own to open; a file that takes too
// long ends the worker. One document at a time, so hostile files cannot add up.
//
// Pictures inside a PDF are read with Tesseract when a tool reads the file (not while a search
// walks a folder: that would spend the search's seconds on one scan). ONTOLOGY_OCR=0 turns it off.

import { constants, existsSync } from "node:fs";
import { open } from "node:fs/promises";
import path from "node:path";
import { Worker } from "node:worker_threads";

export type DocumentKind = "pdf" | "docx" | "xlsx" | "pptx" | "odf";
export type DocumentText = { text: Buffer; truncated: boolean; format: string };

// The kind is chosen by the name and then checked against the bytes. Macro-enabled Office
// files are read as their plain kind: a macro is a part this never opens.
const KINDS: Record<string, DocumentKind> = {
  ".pdf": "pdf",
  ".docx": "docx",
  ".docm": "docx",
  ".xlsx": "xlsx",
  ".xlsm": "xlsx",
  ".pptx": "pptx",
  ".pptm": "pptx",
  ".odt": "odf",
  ".ods": "odf",
  ".odp": "odf",
};

export const DOCUMENT_MAX = 33554432; // bytes of a document on disk; a larger one is refused
export const DOCUMENT_MS = 10000; // one document's parsing
export const OCR_MS = 30000; // more, for the pictures in one PDF: no new picture starts after it
const OCR_GRACE_MS = 20000; // for the picture being read when OCR_MS ran out
const TEXT_BYTES = 4194304; // bytes of text one document answers
const CACHE_BYTES = 67108864; // text kept for files that have not changed
const IDLE_MS = 30000; // an idle worker is ended
const MEMORY_MB = 384;

/** The kind of document a file's name says it is, or null for anything else. Pure. */
export const documentKind = (name: string): DocumentKind | null =>
  KINDS[path.extname(name).toLowerCase()] ?? null;

const workerFile = () =>
  process.env.ONTOLOGY_EXTRACT_WORKER ||
  path.join(/* turbopackIgnore: true */ process.cwd(), "lib", "host", "extract-worker.mjs");
const pdfjsDir = () =>
  process.env.ONTOLOGY_PDFJS ||
  path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules", "pdfjs-dist");

/** Where Tesseract and its language file are, or null when pictures are not read. */
function ocrFiles(): { core: string; data: string } | null {
  if (process.env.ONTOLOGY_OCR === "0") return null;
  const modules = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules");
  const core = process.env.ONTOLOGY_TESSERACT || path.join(modules, "tesseract.js-core");
  const data =
    process.env.ONTOLOGY_OCR_DATA ||
    path.join(modules, "@tesseract.js-data", "eng", "4.0.0_best_int", "eng.traineddata.gz");
  return existsSync(path.join(core, "tesseract-core-lstm.js")) && existsSync(data)
    ? { core, data }
    : null;
}

type Reply = { id: number; text?: string; truncated?: boolean; error?: string };
type Job = { resolve: (reply: Reply) => void; reject: (error: Error) => void };

let worker: Worker | null = null;
let current: Job | null = null;
let idle: NodeJS.Timeout | null = null;
let line: Promise<unknown> = Promise.resolve(); // one document at a time
let ids = 0;

function ended(error: Error) {
  worker = null;
  const job = current;
  current = null;
  job?.reject(error);
}

function started(): Worker {
  if (worker) return worker;
  const made = new Worker(workerFile(), {
    workerData: { extractor: true, pdfjs: pdfjsDir(), ocr: ocrFiles() },
    env: {}, // nothing of the server's environment
    execArgv: [],
    stdout: true, // a parser's own chatter is not the server's log
    stderr: true,
    resourceLimits: { maxOldGenerationSizeMb: MEMORY_MB, maxYoungGenerationSizeMb: 48 },
  });
  made.stdout.resume();
  made.stderr.resume();
  made.unref();
  made.on("message", (reply: Reply) => {
    const job = current;
    current = null;
    job?.resolve(reply);
  });
  made.on("error", () => {
    if (worker === made) ended(new Error("could not be read: it needs more memory than allowed."));
  });
  made.on("exit", () => {
    if (worker === made) ended(new Error("could not be read."));
  });
  worker = made;
  return made;
}

function parsed(kind: DocumentKind, bytes: Buffer, ms: number, ocrMs = 0): Promise<Reply> {
  const run = () =>
    new Promise<Reply>((resolve, reject) => {
      if (idle) clearTimeout(idle);
      const thread = started();
      const timer = setTimeout(() => {
        // The only way to stop a parser that is stuck: end its thread. The next file gets a new one.
        if (worker === thread) worker = null;
        current = null;
        void thread.terminate();
        reject(new Error("took too long to read."));
      }, ms);
      current = {
        resolve: (reply) => {
          clearTimeout(timer);
          resolve(reply);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      };
      // A copy with its own memory, handed over rather than shared.
      const copy = new Uint8Array(bytes);
      thread.postMessage({ id: ++ids, kind, bytes: copy, ocrMs }, [copy.buffer]);
    }).finally(() => {
      idle = setTimeout(() => {
        const thread = worker;
        worker = null;
        void thread?.terminate();
      }, IDLE_MS);
      idle.unref();
    });
  const next = line.then(run, run);
  line = next.catch(() => undefined);
  return next;
}

// `unread` marks text kept from a search, with a PDF's pictures still unread: a read does better.
type Kept = {
  stamp: string;
  value?: DocumentText;
  error?: string;
  bytes: number;
  unread?: boolean;
};
const kept = new Map<string, Kept>(); // by real path, oldest first
let keptBytes = 0;

function keep(real: string, entry: Kept) {
  const old = kept.get(real);
  if (old) keptBytes -= old.bytes;
  kept.delete(real);
  kept.set(real, entry);
  keptBytes += entry.bytes;
  for (const [key, other] of kept) {
    if (keptBytes <= CACHE_BYTES || key === real) break;
    kept.delete(key);
    keptBytes -= other.bytes;
  }
}

/**
 * The text of the document at `real`, a path the caller has already confined. The last name is
 * never followed as a link. Throws an Error whose message finishes the sentence "<path> …".
 */
export async function documentText(real: string, ms?: number): Promise<DocumentText> {
  const kind = documentKind(real);
  if (kind === null) throw new Error("is not a document.");
  // A read (no `ms`) reads the pictures in a PDF too; a search's short patience does not.
  const pictures = ms === undefined && kind === "pdf" && ocrFiles() !== null;
  const patience = ms ?? DOCUMENT_MS;
  const unread = ms !== undefined && kind === "pdf" && ocrFiles() !== null;
  const handle = await open(real, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  let bytes: Buffer;
  let stamp: string;
  try {
    const info = await handle.stat();
    if (!info.isFile()) throw new Error("is not a file.");
    if (info.size > DOCUMENT_MAX) {
      throw new Error(`is larger than ${DOCUMENT_MAX / 1048576} MiB: too large to read.`);
    }
    stamp = `${info.ino}:${info.size}:${info.mtimeMs}`;
    const had = kept.get(real);
    if (had && had.stamp === stamp && !(had.unread && pictures)) {
      if (had.value) return had.value;
      throw new Error(had.error ?? "could not be read.");
    }
    bytes = Buffer.alloc(Number(info.size));
    const { bytesRead } = await handle.read(bytes, 0, bytes.length, 0);
    bytes = bytes.subarray(0, bytesRead);
  } finally {
    await handle.close();
  }
  let reply: Reply;
  try {
    reply = pictures
      ? await parsed(kind, bytes, patience + OCR_MS + OCR_GRACE_MS, OCR_MS).catch(async () => ({
          // Its pictures could not be read in time: the text of its pages still can be.
          ...(await parsed(kind, bytes, patience)),
          truncated: true,
        }))
      : await parsed(kind, bytes, patience);
  } catch (error) {
    // A file that was slow or too big once is not tried again until it changes. A search's
    // shorter patience does not count: a read may still have the time.
    if (patience >= DOCUMENT_MS) keep(real, { stamp, error: (error as Error).message, bytes: 256 });
    throw error;
  }
  if (reply.error !== undefined || reply.text === undefined) {
    const message = reply.error ?? "could not be read.";
    keep(real, { stamp, error: message, bytes: 256 });
    throw new Error(message);
  }
  let text = Buffer.from(reply.text, "utf8");
  let truncated = reply.truncated === true;
  if (text.length > TEXT_BYTES) {
    text = text.subarray(0, TEXT_BYTES);
    truncated = true;
  }
  const value = { text, truncated, format: path.extname(real).slice(1).toLowerCase() };
  keep(real, { stamp, value, bytes: text.length + 256, unread });
  return value;
}

/** Ends the worker and forgets kept text. For tests. */
export async function resetDocuments() {
  kept.clear();
  keptBytes = 0;
  const thread = worker;
  worker = null;
  await thread?.terminate();
}
