"""Writes one framed HTML page per component photo (figures/html/comp_<id>.html) from figures/photos/credits.json."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[1]
parts = json.loads((ROOT / "figures/photos/credits.json").read_text(encoding="utf-8"))
TPL = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>{title}</title>
<link rel="stylesheet" href="../kit/theme.css">
<style>#fig{{background:#fff;padding:22px;display:flex;gap:22px;align-items:center}} #fig img{{height:{h}px;width:auto;display:block;border-radius:4px}}</style></head>
<body><div id="frame"><div id="fig">{imgs}</div></div>
<script>Promise.all([...document.images].map(i => i.decode())).then(() => {{ window.FIG_READY = true; }});</script>
</body></html>
"""
for pid, p in parts.items():
    h = 300 if len(p["files"]) > 1 else (560 if pid == "pico2" else 400)
    imgs = "".join(f'<img src="../photos/src/{f}" alt="">' for f in p["files"])
    (ROOT / "figures/html" / f"comp_{pid}.html").write_text(TPL.format(title=p["title"], imgs=imgs, h=h), encoding="utf-8")
print(len(parts), "pages")
