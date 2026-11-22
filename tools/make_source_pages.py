"""Writes one framed HTML page per figure taken from a source (figures/html/src_<name>.html)."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
TPL = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>{name}</title>
<link rel="stylesheet" href="../kit/theme.css">
<style>#fig{{background:#fff;padding:20px;}} #fig img{{display:block;width:{w}px;height:auto}}</style></head>
<body><div id="frame"><div id="fig"><img src="../sources/{file}" alt=""></div></div>
<script>Promise.all([...document.images].map(i => i.decode())).then(() => {{ window.FIG_READY = true; }});</script>
</body></html>
"""
for f in sorted((ROOT / "figures/sources").glob("*.png")):
    (ROOT / "figures/html" / f"src_{f.stem}.html").write_text(TPL.format(name=f.stem, file=f.name, w=1100), encoding="utf-8")
    print(f.stem)
