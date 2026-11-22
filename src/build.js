// Usage: node build.js <out.docx> [pages.json]
const fs = require("fs");
const d = require("docx");
const { Document, Packer, Paragraph, TextRun, AlignmentType, Footer, PageNumber, TableOfContents, StyleLevel,
  LevelFormat, TabStopType, LeaderType, HeadingLevel } = d;
const lib = require("./lib");
const { S, REFMAP, runs, FONT } = lib;
const { ch1 } = require("./ch1");
const { ch2 } = require("./ch2");
const { ch3 } = require("./ch3");
const { appA } = require("./appendix");

const out = process.argv[2] || "out.docx";
const pages = process.argv[3] && fs.existsSync(process.argv[3]) ? JSON.parse(fs.readFileSync(process.argv[3])) : {};

const REFS = require("./refs");

// ---- pass 1 numbers every table, figure, and formula so the text can cite them by title
const content = () => [...ch1(), ...ch2(), ...ch3()];
content(); appA();
for (const [k, list] of [["T", S.tabs], ["F", S.figs], ["E", S.frms]])
  for (const it of list) REFMAP[k + ":" + it.title] = it.label.split(" ")[1];
Object.assign(S, { chapter: 0, fig: 0, tab: 0, frm: 0, refOrder: [], toc: [], figs: [], tabs: [], frms: [] });
// ---- pass 2: body first, so citation numbers are assigned in reading order
const body = content();
for (const k of S.refOrder) if (!REFS[k]) throw new Error("Missing reference " + k);
const unused = Object.keys(REFS).filter(k => !S.refOrder.includes(k));
if (unused.length) console.error("Unused references:", unused.join(", "));

S.toc.push({ level: 1, text: "REFERENCES" });
const refs = [
  new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, pageBreakBefore: true, spacing: { after: 360 },
    children: [new TextRun({ text: "REFERENCES", font: FONT, bold: true, size: 24 })] }),
  ...S.refOrder.map((k, i) => new Paragraph({
    style: "RefEntry",
    tabStops: [{ type: TabStopType.LEFT, position: 720 }],
    children: [new TextRun({ text: `[${i + 1}]\t`, font: "Aptos", size: 22 }), ...runs(REFS[k], { font: "Aptos", size: 22 })],
  })),
];

const apps = appA();

// ---- front matter lists with page numbers from the previous pass
const tabs = [{ type: TabStopType.RIGHT, position: 9350, leader: LeaderType.DOT }];
function entry(style, text, key) {
  const pg = pages[key] != null ? String(pages[key]) : "";
  return new Paragraph({ style, tabStops: tabs, children: [new TextRun({ text, font: "Aptos", size: 22 }), new TextRun({ text: `\t${pg}`, font: "Aptos", size: 22 })] });
}
function listTitle(t) {
  return new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 360 }, pageBreakBefore: t !== "TABLE OF CONTENTS",
    children: [new TextRun({ text: t, font: FONT, bold: true, size: 24 })] });
}
const front = [
  listTitle("TABLE OF CONTENTS"),
  new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3", beginDirty: false,
    contentChildren: [
      entry("TOC1", "TABLE OF CONTENTS", "front:toc"), entry("TOC1", "LIST OF FIGURES", "front:lof"),
      entry("TOC1", "LIST OF TABLES", "front:lot"), entry("TOC1", "LIST OF FORMULAS", "front:lofm"),
      ...S.toc.map(e => entry(`TOC${e.level}`, e.text, "h:" + e.text))] }),
  listTitle("LIST OF FIGURES"),
  new TableOfContents("List of Figures", { hyperlink: true, stylesWithLevels: [new StyleLevel("FigureCaption", 1)], beginDirty: false,
    contentChildren: S.figs.map(f => entry("TOC1", `${f.label}: ${f.title}`, "c:" + f.label)) }),
  listTitle("LIST OF TABLES"),
  new TableOfContents("List of Tables", { hyperlink: true, stylesWithLevels: [new StyleLevel("TableCaption", 1)], beginDirty: false,
    contentChildren: S.tabs.map(f => entry("TOC1", `${f.label}: ${f.title}`, "c:" + f.label)) }),
  listTitle("LIST OF FORMULAS"),
  new TableOfContents("List of Formulas", { hyperlink: true, stylesWithLevels: [new StyleLevel("FormulaCaption", 1)], beginDirty: false,
    contentChildren: S.frms.map(f => entry("TOC1", `${f.label}: ${f.title}`, "c:" + f.label)) }),
];

const tocStyle = (id, indent) => ({ id, name: id.replace("TOC", "toc "), basedOn: "Normal", next: "Normal",
  run: { font: "Aptos", size: 22 }, paragraph: { indent: { left: indent }, spacing: { before: 0, after: 100, line: 276 } } });
const capStyle = id => ({ id, name: id.replace(/([A-Z])/g, " $1").trim(), basedOn: "Normal", next: "Normal", quickFormat: true,
  run: { font: FONT, size: 24 }, paragraph: { alignment: AlignmentType.CENTER, spacing: { line: 240 } } });

const doc = new Document({
  creator: "Kenneth J. Macapinlac",
  title: "Smart Logic IC Analyzer with Pin-Level Defect Mapping and Integrated Encyclopedia",
  features: { updateFields: false },
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "000000" }, paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 360 }, keepNext: true, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "000000" }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 24, bold: true, color: "000000" }, paragraph: { spacing: { before: 240, after: 120 }, keepNext: true, outlineLevel: 2 } },
      tocStyle("TOC1", 0), tocStyle("TOC2", 360), tocStyle("TOC3", 720),
      capStyle("FigureCaption"), capStyle("TableCaption"), capStyle("FormulaCaption"),
      { id: "FigureCredit", name: "Figure Credit", basedOn: "Normal", next: "Normal", run: { font: FONT, size: 18, italics: true },
        paragraph: { alignment: AlignmentType.CENTER, spacing: { line: 240 } } },
      { id: "RefEntry", name: "Reference Entry", basedOn: "Normal", run: { font: "Aptos", size: 22 },
        paragraph: { indent: { left: 720, hanging: 720 }, spacing: { after: 160, line: 264 } } },
    ],
  },
  numbering: { config: [
    { reference: "bullets", levels: [
      { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } },
      { level: 1, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    { reference: "numbers", levels: [
      { level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 360 } } } }] },
  ] },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 }, pageNumbers: { start: 1 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24 })] })] }) },
    children: [...front, ...body, ...refs, ...apps],
  }],
});

// export entry keys for the page finder
fs.writeFileSync(require("path").join(__dirname, "..", "build", "entries.json"), JSON.stringify({
  headings: S.toc, figs: S.figs, tabs: S.tabs, frms: S.frms, refOrder: S.refOrder }, null, 1));
Packer.toBuffer(doc).then(b => { fs.writeFileSync(out, b); console.log("wrote", out, "refs", S.refOrder.length); });
