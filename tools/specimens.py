"""Render a still of each animated car for the catalogue and crop the nursery."""
from base64 import b64decode
from pathlib import Path
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tests"))
from browser import serve, sync_playwright

ASSETS = ROOT / "docs/assets"
out = ASSETS / "cars"
out.mkdir(exist_ok=True)
with serve() as base, sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page()
    # Export cards at two times their maximum display size.
    page.goto(base+"play/")
    page.wait_for_selector("body[data-mode=title]")
    urls = page.evaluate("""async ()=>{
      const {loadArt}=await import('./paint.mjs');
      const {RollingStock}=await import('./rolling.mjs');
      const stock=new RollingStock(await loadArt());
      return [1,2,3,4,5].map(i=>stock.icon(i,372).toDataURL('image/webp',.94))
    }""")
    for i, url in enumerate(urls):
        assert url.startswith("data:image/webp;base64,")
        (out/f"{i+1}.webp").write_bytes(b64decode(url.split(",")[1]))
    browser.close()
im=Image.open(ASSETS/"stops.webp")
im.crop((0,4*im.height//5,im.width,im.height)).resize(
    (832,246),Image.Resampling.LANCZOS).save(ASSETS/"nursery.webp",quality=88)
