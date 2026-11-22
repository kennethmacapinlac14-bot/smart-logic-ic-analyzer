# Smart Logic IC Analyzer: thesis manuscript

Manuscript sources for "Smart In-Circuit Logic Analyzer with Pin-Level Defect Mapping and
Integrated Encyclopedia" (BS ECE, Mapúa University).

The Word file is generated. Edit the sources in `src/` and `figures/html/`, then rebuild.

## Workflow

1. Pull before you start: `git pull`.
2. Edit the chapter sources (`src/ch1.js`, `src/ch2.js`, `src/ch3.js`, `src/appendix.js`),
   references (`src/refs.js`), or a figure page (`figures/html/*.html`).
3. Run the checks and build:
   ```bash
   python3 tools/style_check.py --fix     # US spelling, units, number format
   python3 tools/render_figs.py           # only if a figure changed
   tools/build.sh                         # writes manuscript/Thesis_Manuscript.docx
   ```
4. Commit and push every change: `git add -A && git commit -m "..." && git push`.
   Claude edits the local copy and always pushes when it finishes; nothing stays unpushed.

## Layout

| Path | Contents |
|---|---|
| `src/` | Chapter text, references, docx build script |
| `figures/html/` | One HTML page per custom figure (source of truth) |
| `figures/kit/` | Shared figure theme and layout helpers |
| `figures/png/` | Rendered figures used by the manuscript |
| `references/` | `references.csv` index, download script, and downloaded PDFs and pages |
| `manuscript/` | Latest built manuscript (.docx) |
| `tools/` | Style checker, figure renderer, build script |
| `STYLE.md` | House style for text, units, figures, tables, citations |

## Requirements

Node.js 18 or later (`npm install` once), Python 3 with Playwright (`pip install playwright`)
and Chrome or Chromium, LibreOffice (for page numbers), and Poppler (`pdftotext`, `pdfinfo`).
