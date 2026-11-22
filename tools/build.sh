#!/usr/bin/env bash
# Build the manuscript in two passes so the front-matter lists carry real page numbers.
# Usage: tools/build.sh            (writes manuscript/Thesis_Manuscript.docx)
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build manuscript
node src/build.js build/pass1.docx
soffice --headless --convert-to pdf --outdir build build/pass1.docx >/dev/null 2>&1
python3 src/pages.py build/pass1.pdf build/entries.json build/pages.json
node src/build.js manuscript/Thesis_Manuscript.docx build/pages.json
soffice --headless --convert-to pdf --outdir build manuscript/Thesis_Manuscript.docx >/dev/null 2>&1
echo "built manuscript/Thesis_Manuscript.docx ($(pdfinfo build/Thesis_Manuscript.pdf | awk '/Pages/{print $2}') pages)"
