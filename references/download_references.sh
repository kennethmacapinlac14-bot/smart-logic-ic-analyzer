#!/usr/bin/env bash
# Downloads every reference listed in references.csv into references/pdf and references/html.
# Run on a computer with normal internet access:  bash references/download_references.sh
# Paywalled papers (IEEE, ACM, Springer, Elsevier) save only the landing page; download those
# PDFs through the Mapúa library and save them under the same name in references/pdf.
set -u
cd "$(dirname "$0")"
mkdir -p pdf html
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"
python3 - <<'PY' | while IFS=$'\t' read -r url out; do
import csv
for r in csv.DictReader(open("references.csv", newline="", encoding="utf-8")):
    if r["link"] and r["saved_as"]:
        print(r["link"] + "\t" + r["saved_as"])
PY
  if [ -s "$out" ]; then echo "have  $out"; continue; fi
  if curl -sSL --max-time 60 -A "$UA" -o "$out" "$url"; then
    # a "PDF" link that returned a web page is kept as HTML instead
    if [[ "$out" == pdf/* ]] && ! head -c 5 "$out" | grep -q "%PDF"; then mv "$out" "html/$(basename "${out%.pdf}").html"; out="html/$(basename "${out%.pdf}").html"; fi
    echo "saved $out"
  else
    echo "FAILED $url"; rm -f "$out"
  fi
done
echo "Done. Missing files are listed as FAILED above."
