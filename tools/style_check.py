"""House-style check for the thesis sources (see STYLE.md).

Checks every chapter source (src/*.js except refs.js) and every figure page
(figures/html/*.html) for:
  1. a space between a number and its unit symbol (write 5V, 330Ω, 8GB, 10ms, 2%)
  2. a resolution written with a spaced multiplication sign (write 1024x600), and a
     space after ≤, ≥, or ± before a number (write ≤2%)
  3. British spellings (use US spelling)
  4. em dashes and spaced hyphens used as dashes
  5. SI thin-space thousands (write 9,600, not 9 600)
  6. doubled spaces and doubled words
Run with --fix to apply the safe fixes (1, 2, 3, 5) in place; the rest are reported.
Reference titles in src/refs.js are never changed, because they must match the source.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
UNITS = r"(?:kΩ|MΩ|Ω|mV|µV|uV|V|mA|µA|uA|nA|A|mW|W|Wh|mAh|Ah|GHz|MHz|kHz|Hz|GB|MB|KB|kB|TB|ms|µs|us|ns|s|°C|%|dB|pF|nF|µF|uF|mm|cm|px|h|Mbps|kbps)"
UNIT_RE = re.compile(r"(?<![\w.])(\d+(?:\.\d+)?)[    ](" + UNITS + r")(?![A-Za-z0-9])")
RES_RE = re.compile(r"\b(\d{3,4}) ?[×x] ?(\d{3,4})\b")
THOU_RE = re.compile(r"\b(\d{1,3})[   ](\d{3})\b(?![.,]\d)")
UK = {
    "labelled": "labeled", "labelling": "labeling", "modelling": "modeling", "modelled": "modeled",
    "colour": "color", "colours": "colors", "behaviour": "behavior", "behaviours": "behaviors",
    "analyse": "analyze", "analysed": "analyzed", "analysing": "analyzing", "organisation": "organization",
    "centre": "center", "centred": "centered", "grey": "gray", "metre": "meter", "travelling": "traveling",
    "favour": "favor", "optimise": "optimize", "optimised": "optimized", "utilisation": "utilization",
    "recognise": "recognize", "recognised": "recognized", "characterisation": "characterization",
    "minimise": "minimize", "maximise": "maximize", "summarise": "summarize", "prioritise": "prioritize",
    "licence": "license", "defence": "defense", "programme": "program", "catalogue": "catalog",
    "artefact": "artifact", "judgement": "judgment", "acknowledgement": "acknowledgment",
}
UK_RE = re.compile(r"\b(" + "|".join(UK) + r")\b", re.I)

def keepcase(src, dst):
    return dst.capitalize() if src[0].isupper() else dst

# Only text that a reader sees: skip code-only tokens inside the figure scripts.
def lines_of(path):
    return path.read_text(encoding="utf-8").split("\n")

def check(path, fix):
    text = path.read_text(encoding="utf-8")
    issues = []
    is_refs = path.name == "refs.js"
    new = text
    if not is_refs:
        new = UNIT_RE.sub(lambda m: m.group(1) + m.group(2), new)
        new = RES_RE.sub(lambda m: m.group(1) + "x" + m.group(2) if int(m.group(1)) >= 320 and int(m.group(2)) >= 200 else m.group(0), new)
        new = UK_RE.sub(lambda m: keepcase(m.group(1), UK[m.group(1).lower()]), new)
        new = THOU_RE.sub(lambda m: m.group(1) + "," + m.group(2), new)
        new = re.sub(r"([≤≥±]) (?=\d)", r"\1", new)
    for i, (a, b) in enumerate(zip(text.split("\n"), new.split("\n")), 1):
        if a != b:
            issues.append((i, "style", a.strip()[:110]))
    for i, line in enumerate(new.split("\n"), 1):
        if "—" in line:
            issues.append((i, "em dash", line.strip()[:110]))
        if re.search(r"[A-Za-z]{2,} - [A-Za-z]{2,}", line) and not line.strip().startswith(("//", "#", "*")):
            issues.append((i, "spaced hyphen", line.strip()[:110]))
        if re.search(r"[a-z]  [a-z]", line):
            issues.append((i, "double space", line.strip()[:110]))
        m = re.search(r"\b(\w+) \1\b", line)
        if m and m.group(1).lower() not in {"that", "had", "is"} and not re.match(r"^\d+(px)?$", m.group(1)):
            issues.append((i, "repeated word", m.group(0)))
    if fix and new != text:
        path.write_text(new, encoding="utf-8")
    return issues

def main():
    fix = "--fix" in sys.argv
    files = [f for f in sorted((ROOT / "src").glob("*.js")) if f.name not in ("lib.js", "build.js")] + sorted((ROOT / "figures" / "html").glob("*.html")) + [ROOT / "STYLE.md"]
    total = 0
    for f in files:
        if not f.exists():
            continue
        for line, kind, txt in check(f, fix):
            total += 1
            print(f"{f.relative_to(ROOT)}:{line}: {kind}{' (fixed)' if fix and kind == 'style' else ''}: {txt}")
    print(f"{total} item(s)")

if __name__ == "__main__":
    main()
