"""Screenshot every figure page in figures/html to figures/png at print resolution.

Usage: python3 tools/render_figs.py [name ...]
Needs Python Playwright and a Chrome/Chromium build. Serves the repo over a local
HTTP server so the theme's web fonts load.
"""
import functools, http.server, pathlib, shutil, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
HTML = ROOT / "figures" / "html"
PNG = ROOT / "figures" / "png"
SCALE = 2  # 2x device pixels: a 1200px-wide figure prints at about 400 dpi at 6 in

def serve():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a, **k: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

def chrome():
    for exe in ("google-chrome", "chromium", "chromium-browser"):
        if shutil.which(exe):
            return shutil.which(exe)
    return None

def main(names):
    PNG.mkdir(parents=True, exist_ok=True)
    pages = sorted(HTML.glob("*.html"))
    if names:
        pages = [p for p in pages if p.stem in names]
    srv = serve()
    port = srv.server_address[1]
    with sync_playwright() as pw:
        exe = chrome()
        browser = pw.chromium.launch(executable_path=exe) if exe else pw.chromium.launch()
        page = browser.new_page(device_scale_factor=SCALE, viewport={"width": 1600, "height": 1200})
        for f in pages:
            page.goto(f"http://127.0.0.1:{port}/figures/html/{f.name}")
            page.wait_for_function("window.FIG_READY === true", timeout=15000)
            page.locator("#frame").screenshot(path=str(PNG / (f.stem + ".png")))
            print("rendered", f.stem)
        browser.close()
    srv.shutdown()

if __name__ == "__main__":
    main(sys.argv[1:])
