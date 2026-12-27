// Small real documents made in memory, for tests and for the sample folder: a zip writer and a
// PDF writer. Nothing here is read by the server.

import { deflateRawSync, deflateSync } from "node:zlib";

export type ZipPart = {
  name: string;
  data: string | Buffer;
  /** Store instead of deflate. */
  store?: boolean;
  /** Bits for the general-purpose flags; 1 marks a part as encrypted. */
  flags?: number;
};

/** A zip archive of the parts given. Sizes written are the real ones. */
export function zip(parts: ZipPart[]): Buffer {
  const locals: Buffer[] = [];
  const central: Buffer[] = [];
  let at = 0;
  for (const part of parts) {
    const name = Buffer.from(part.name, "utf8");
    const plain = typeof part.data === "string" ? Buffer.from(part.data, "utf8") : part.data;
    const packed = part.store ? plain : deflateRawSync(plain);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(part.flags ?? 0, 6);
    local.writeUInt16LE(part.store ? 0 : 8, 8);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(plain.length >>> 0, 22);
    local.writeUInt16LE(name.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(part.flags ?? 0, 8);
    entry.writeUInt16LE(part.store ? 0 : 8, 10);
    entry.writeUInt32LE(packed.length, 20);
    entry.writeUInt32LE(plain.length >>> 0, 24);
    entry.writeUInt16LE(name.length, 28);
    entry.writeUInt32LE(at, 42);
    locals.push(local, name, packed);
    central.push(entry, name);
    at += 30 + name.length + packed.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(parts.length, 8);
  end.writeUInt16LE(parts.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...locals, directory, end]);
}

const esc = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** A Word document with one paragraph for each string. */
export function docx(paragraphs: string[]): Buffer {
  const body = paragraphs
    .map((p) => `<w:p><w:r><w:t xml:space="preserve">${esc(p)}</w:t></w:r></w:p>`)
    .join("");
  return zip([
    { name: "[Content_Types].xml", data: '<?xml version="1.0"?><Types/>' },
    {
      name: "word/document.xml",
      data: `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
    },
  ]);
}

const column = (n: number) => {
  let name = "";
  for (let i = n + 1; i > 0; i = Math.floor((i - 1) / 26)) {
    name = String.fromCharCode(65 + ((i - 1) % 26)) + name;
  }
  return name;
};

/** A workbook: each sheet is a name and rows of cells; a number is kept as a number. */
export function xlsx(sheets: { name: string; rows: (string | number | null)[][] }[]): Buffer {
  const strings: string[] = [];
  const index = (text: string) => {
    const at = strings.indexOf(text);
    return at >= 0 ? at : strings.push(text) - 1;
  };
  const parts: ZipPart[] = sheets.map((sheet, s) => ({
    name: `xl/worksheets/sheet${s + 1}.xml`,
    data: `<?xml version="1.0"?><worksheet><sheetData>${sheet.rows
      .map(
        (row, r) =>
          `<row r="${r + 1}">${row
            .map((cell, c) =>
              cell === null
                ? ""
                : typeof cell === "number"
                  ? `<c r="${column(c)}${r + 1}"><v>${cell}</v></c>`
                  : `<c r="${column(c)}${r + 1}" t="s"><v>${index(cell)}</v></c>`,
            )
            .join("")}</row>`,
      )
      .join("")}</sheetData></worksheet>`,
  }));
  return zip([
    {
      name: "xl/workbook.xml",
      data: `<?xml version="1.0"?><workbook><sheets>${sheets
        .map(
          (sheet, s) => `<sheet name="${esc(sheet.name)}" sheetId="${s + 1}" r:id="rId${s + 1}"/>`,
        )
        .join("")}</sheets></workbook>`,
    },
    {
      name: "xl/_rels/workbook.xml.rels",
      data: `<?xml version="1.0"?><Relationships>${sheets
        .map((_, s) => `<Relationship Id="rId${s + 1}" Target="worksheets/sheet${s + 1}.xml"/>`)
        .join("")}</Relationships>`,
    },
    {
      name: "xl/sharedStrings.xml",
      data: `<?xml version="1.0"?><sst>${strings.map((t) => `<si><t>${esc(t)}</t></si>`).join("")}</sst>`,
    },
    ...parts,
  ]);
}

/** A deck: each slide is its lines of text. */
export function pptx(slides: string[][]): Buffer {
  return zip(
    slides.map((lines, s) => ({
      name: `ppt/slides/slide${s + 1}.xml`,
      data: `<?xml version="1.0"?><p:sld><p:cSld><p:spTree><p:sp><p:txBody>${lines
        .map((line) => `<a:p><a:r><a:t>${esc(line)}</a:t></a:r></a:p>`)
        .join("")}</p:txBody></p:sp></p:spTree></p:cSld></p:sld>`,
    })),
  );
}

/** An OpenDocument text file with one paragraph for each string. */
export function odt(paragraphs: string[]): Buffer {
  return zip([
    { name: "mimetype", data: "application/vnd.oasis.opendocument.text", store: true },
    {
      name: "content.xml",
      data: `<?xml version="1.0"?><office:document-content><office:automatic-styles><style:style>not text</style:style></office:automatic-styles><office:body><office:text>${paragraphs
        .map((p) => `<text:p>${esc(p)}</text:p>`)
        .join("")}</office:text></office:body></office:document-content>`,
    },
  ]);
}

/** A PDF with one page for each list of lines, set in Helvetica. `extra` adds raw objects. */
export function pdf(pages: string[][], catalogExtra = ""): Buffer {
  const quote = (text: string) => text.replace(/[\\()]/g, (c) => `\\${c}`);
  const objects: string[] = [];
  const kids = pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ");
  objects.push(`<< /Type /Catalog /Pages 2 0 R ${catalogExtra}>>`);
  objects.push(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  pages.forEach((lines, i) => {
    const stream = `BT /F1 12 Tf 72 720 Td 14 TL ${lines.map((l) => `(${quote(l)}) Tj T*`).join(" ")} ET`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
    );
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(out.length);
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) out += `${String(offset).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

export type Scan = { width: number; height: number; bits: 1 | 8; data: Buffer; lines?: string[] };

/** A PDF whose pages are pictures (grey, deflated), as a scanner makes; `lines` adds real text. */
export function scanPdf(pages: Scan[]): Buffer {
  const quote = (text: string) => text.replace(/[\\()]/g, (c) => `\\${c}`);
  const objects: Buffer[] = [];
  const kids = pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ");
  objects.push(Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"));
  objects.push(Buffer.from(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`));
  objects.push(Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"));
  pages.forEach((page, i) => {
    const text = (page.lines ?? []).map((l) => `(${quote(l)}) Tj T*`).join(" ");
    const stream = `q 540 0 0 144 36 600 cm /Im Do Q BT /F1 12 Tf 72 500 Td 14 TL ${text} ET`;
    const packed = deflateSync(page.data);
    objects.push(
      Buffer.from(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> /XObject << /Im ${6 + i * 3} 0 R >> >> /Contents ${5 + i * 3} 0 R >>`,
      ),
    );
    objects.push(Buffer.from(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`));
    objects.push(
      Buffer.concat([
        Buffer.from(
          `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceGray /BitsPerComponent ${page.bits} /Filter /FlateDecode /Length ${packed.length} >>\nstream\n`,
        ),
        packed,
        Buffer.from("\nendstream"),
      ]),
    );
  });
  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n")];
  let size = parts[0].length;
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(size);
    const whole = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), body, Buffer.from("\nendobj\n")]);
    parts.push(whole);
    size += whole.length;
  });
  let tail = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) tail += `${String(offset).padStart(10, "0")} 00000 n \n`;
  tail += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${size}\n%%EOF\n`;
  parts.push(Buffer.from(tail));
  return Buffer.concat(parts);
}
