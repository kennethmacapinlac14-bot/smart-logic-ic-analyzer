// Helpers for the thesis manuscript (docx-js)
const fs = require("fs");
const path = require("path");
const FIGDIR = path.join(__dirname, "..", "figures", "png") + path.sep;
const PHOTODIR = path.join(__dirname, "..", "figures", "photos");
// A photo saved as figures/photos/<id>.png or .jpg replaces the drawn figure figures/png/<id>.png
// (component drawings are figures/png/comp_<id>.png and use the same <id> without "comp_").
function pickImage(file) {
  const id = path.basename(file).replace(/\.png$/, "").replace(/^comp_/, "");
  for (const ext of [".png", ".jpg", ".jpeg"]) {
    const p = path.join(PHOTODIR, id + ext);
    if (fs.existsSync(p)) return p;
  }
  return file;
}
function imageSize(buf) {
  if (buf[0] === 0x89) return [buf.readUInt32BE(16), buf.readUInt32BE(20), "png"];
  let i = 2; // JPEG: walk markers to the frame header
  while (i < buf.length) {
    const m = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5), "jpg"];
    i += 2 + len;
  }
  throw new Error("unknown image size");
}
const d = require("docx");
const {
  Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, BorderStyle,
  ImageRun, HeadingLevel, PageBreak, VerticalAlign, TabStopType, LeaderType,
  Math: OMath, MathRun, MathFraction, MathSubScript, MathSuperScript, MathRadical, MathSum,
  MathSubSuperScript,
} = d;

const FONT = "Times New Roman";
const TEXT_W = 9360; // 6.5 in

// ---------- state
const S = {
  chapter: 0, fig: 0, tab: 0, frm: 0,
  refOrder: [], // keys in order of first citation
  toc: [],      // {level, text}
  figs: [], tabs: [], frms: [],
};

// ---------- inline markup: **bold**, *italic*, _{sub}, ^{sup}, [@key,key]
const REFMAP = {}; // "T:title" -> "3.4", filled by a first build pass
function runs(str, base = {}) {
  str = str.replace(/\{([TFE]):([^}]+)\}/g, (m, k, t) => REFMAP[k + ":" + t] || "?.?");
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|_\{[^}]+\}|\^\{[^}]+\}|\[@[^\]]+\])/g;
  let last = 0, m;
  while ((m = re.exec(str)) !== null) {
    if (m.index > last) out.push(new TextRun({ text: str.slice(last, m.index), font: FONT, ...base }));
    const t = m[0];
    if (t.startsWith("**")) out.push(...runs(t.slice(2, -2), { ...base, bold: true }));
    else if (t.startsWith("*")) out.push(...runs(t.slice(1, -1), { ...base, italics: true }));
    else if (t.startsWith("_{")) out.push(new TextRun({ text: t.slice(2, -1), subScript: true, font: FONT, ...base }));
    else if (t.startsWith("^{")) out.push(new TextRun({ text: t.slice(2, -1), superScript: true, font: FONT, ...base }));
    else {
      const keys = t.slice(2, -1).split(",").map(s => s.trim());
      const nums = keys.map(k => {
        let i = S.refOrder.indexOf(k);
        if (i < 0) { S.refOrder.push(k); i = S.refOrder.length - 1; }
        return `[${i + 1}]`;
      });
      out.push(new TextRun({ text: nums.join(", "), font: FONT, ...base }));
    }
    last = re.lastIndex;
  }
  if (last < str.length) out.push(new TextRun({ text: str.slice(last), font: FONT, ...base }));
  return out;
}

// ---------- paragraphs
const BODY = { line: 480, before: 0, after: 0 };
function p(str, o = {}) {
  return new Paragraph({
    alignment: o.align || AlignmentType.JUSTIFIED,
    indent: o.noIndent ? undefined : { firstLine: 720 },
    spacing: o.spacing || BODY,
    keepNext: o.keepNext,
    children: runs(str),
  });
}
function lead(str) { return p(str, { noIndent: true }); }
function chapter(n, title) {
  S.chapter = n; S.fig = 0; S.tab = 0; S.frm = 0;
  S.toc.push({ level: 1, text: title });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { after: 240 },
      children: [new TextRun({ text: `CHAPTER ${n}`, font: FONT, size: 24 })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { after: 360 },
      children: [new TextRun({ text: title, font: FONT, bold: true, size: 24 })] }),
  ];
}
function appendix(letter, title) {
  S.chapter = letter; S.fig = 0; S.tab = 0; S.frm = 0;
  S.toc.push({ level: 1, text: `APPENDIX ${letter}: ${title}` });
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { after: 240 },
      children: [new TextRun({ text: `APPENDIX ${letter}`, font: FONT, size: 24 })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { after: 360 },
      children: [new TextRun({ text: title, font: FONT, bold: true, size: 24 })] }),
  ];
}
function h2(text) {
  S.toc.push({ level: 2, text });
  return new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 240, after: 120 }, keepNext: true,
    children: [new TextRun({ text, font: FONT, bold: true, size: 24 })] });
}
function h3(text) {
  S.toc.push({ level: 3, text });
  return new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 240, after: 120 }, keepNext: true,
    children: [new TextRun({ text, font: FONT, bold: true, size: 24 })] });
}
// credit: small italic source line placed under a table taken from a source
function credit(str, keep) {
  return new Paragraph({ style: "FigureCredit", alignment: AlignmentType.CENTER, spacing: { before: 0, after: 300, line: 240 }, keepNext: !!keep, children: runs(str) });
}
// h4: run-in source heading inside Chapter 2 (bold italic, not in the table of contents)
function h4(text) {
  return new Paragraph({ spacing: { before: 200, after: 80 }, keepNext: true,
    children: [new TextRun({ text, font: FONT, bold: true, italics: true, size: 24 })] });
}
function bullets(items, o = {}) {
  return items.map(t => new Paragraph({
    numbering: { reference: "bullets", level: o.level || 0 },
    alignment: AlignmentType.JUSTIFIED,
    spacing: o.tight ? { line: 276, after: 80 } : { line: 480 },
    children: runs(t),
  }));
}
let numInstance = 0;
function numbered(items, o = {}) {
  numInstance++;
  const inst = numInstance;
  return items.map(t => new Paragraph({
    numbering: { reference: "numbers", level: 0, instance: inst },
    alignment: AlignmentType.JUSTIFIED,
    spacing: o.tight ? { line: 276, after: 80 } : { line: 480 },
    children: runs(t),
  }));
}
// material entry like the DOST manuscript: "1. Name" then a bullet description
let matInstance = 0;
function materials(list) {
  matInstance++;
  const out = [];
  list.forEach(([name, desc]) => {
    out.push(new Paragraph({ numbering: { reference: "numbers", level: 0, instance: 900 + matInstance },
      spacing: { line: 480 }, keepNext: true, children: runs(`**${name}**`) }));
    out.push(new Paragraph({ numbering: { reference: "bullets", level: 1 }, alignment: AlignmentType.JUSTIFIED,
      spacing: { line: 480 }, children: runs(desc) }));
  });
  return out;
}

// ---------- captions
function capRuns(label, title, italicTitle = false) {
  return [new TextRun({ text: `${label}: `, bold: true, italics: true, font: FONT, size: 24 }),
    ...runs(title, { italics: italicTitle, size: 24 })];
}
function figure(file, widthIn, title, credit, o = {}) {
  S.fig++;
  const label = `Figure ${S.chapter}.${S.fig}`;
  S.figs.push({ label, title });
  const buf = fs.readFileSync(pickImage(file));
  const [w, h, type] = imageSize(buf);
  const wpx = widthIn * 96, hpx = Math.round(wpx * h / w);
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 240, after: 120 },
      children: [new ImageRun({ type, data: buf, transformation: { width: wpx, height: hpx },
        altText: { title: label, description: title, name: label } })] }),
    new Paragraph({ style: "FigureCaption", alignment: AlignmentType.CENTER, spacing: { after: credit ? 60 : 360 }, keepNext: !!credit || !!o.keepAfter,
      children: capRuns(label, title) }),
    ...(credit ? [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360, line: 240 }, keepNext: !!o.keepAfter,
      style: "FigureCredit", children: runs(credit) })] : []),
  ];
}
function nextTableLabel(title) {
  S.tab++;
  const label = `Table ${S.chapter}.${S.tab}`;
  S.tabs.push({ label, title });
  return label;
}
// table: headers [..], rows [[..]], widths (twips, sum = total), opts {align:[...], total}
function table(title, headers, rows, widths, o = {}) {
  const label = nextTableLabel(title);
  const total = widths.reduce((a, b) => a + b, 0);
  const border = { style: BorderStyle.SINGLE, size: 6, color: "000000" };
  const borders = { top: border, bottom: border, left: border, right: border };
  const fs_ = o.size || 22;
  const nRows = rows.length;
  const cell = (txt, i, isHead, rowOpts = {}) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    borders,
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    shading: isHead ? { type: "clear", color: "auto", fill: "F2F2F2" } : undefined,
    children: String(txt).split("\n").map(line => new Paragraph({
      alignment: isHead ? AlignmentType.CENTER : ((o.align && o.align[i]) || AlignmentType.CENTER),
      spacing: { line: 240, before: 0, after: 0 },
      keepNext: isHead || rowOpts.keep,
      children: runs(line, { bold: isHead || rowOpts.bold, size: fs_ }),
    })),
  });
  const trs = [new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, i, true)) })];
  rows.forEach((r, ri) => {
    const bold = r.__bold;
    const keep = nRows <= 14 || ri === nRows - 1 || !!o.keepAfter;
    trs.push(new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, i, false, { bold, keep })) }));
  });
  return [
    new Paragraph({ spacing: { before: 120, after: 0 }, keepNext: true, children: [] }),
    new Table({ width: { size: total, type: WidthType.DXA }, columnWidths: widths, alignment: AlignmentType.CENTER, rows: trs }),
    new Paragraph({ style: "TableCaption", alignment: AlignmentType.CENTER, spacing: { before: 160, after: o.keepAfter ? 120 : 360 }, keepNext: !!o.keepAfter,
      children: capRuns(label, title) }),
  ];
}
const L = AlignmentType.LEFT, Cn = AlignmentType.CENTER;

// ---------- math
const mr = s => new MathRun(s);
const arr = x => typeof x === "string" ? [mr(x)] : (Array.isArray(x) ? x : [x]);
const msub = (b, s) => new MathSubScript({ children: arr(b), subScript: arr(s) });
const msup = (b, s) => new MathSuperScript({ children: arr(b), superScript: arr(s) });
const mfrac = (n, dd) => new MathFraction({ numerator: n, denominator: dd });
const msum = (ch, sub, sup) => new MathSum({ children: ch, subScript: sub, superScript: sup });
const mrad = ch => new MathRadical({ children: ch });
function formula(children, name, where) {
  S.frm++;
  const label = `Formula ${S.chapter}.${S.frm}`;
  S.frms.push({ label, title: name });
  const out = [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 240, after: 120 },
      children: [new OMath({ children })] }),
    new Paragraph({ style: "FormulaCaption", alignment: AlignmentType.CENTER, keepNext: !!where, spacing: { after: 240 },
      children: capRuns(label, name, true) }),
  ];
  if (where) {
    out.push(new Paragraph({ spacing: { line: 480 }, keepNext: true, children: runs("Where:") }));
    where.forEach(w => out.push(new Paragraph({ numbering: { reference: "bullets", level: 0 },
      spacing: { line: 360 }, children: runs(w) })));
  }
  return out;
}

module.exports = { S, REFMAP, FIGDIR, appendix, runs, p, lead, chapter, h2, h3, h4, credit, bullets, numbered, materials, figure, table, L, Cn,
  mr, msub, msup, mfrac, msum, mrad, formula, FONT, TEXT_W };
