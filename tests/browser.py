"""Run the campaign in real time in Chromium using only visible controls.

Run from the repository root with Python, Playwright and Chromium installed.
No route data, clock changes, save injection, or special build required. Output
is written outside the game. See README for the shorter input smoke tests.
"""
import argparse
import json
import re
import sys
import time
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit, unquote

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent.parent
PREFIX = "/orchard-overdrive/"
STORE = "nearbycoder.orchard-overdrive.v4"
LAYOUT = (ROOT / "docs/play/layout.mjs").read_text().split("ENGINE = '")[1].split("'")[0].split()


class Site(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".mjs": "text/javascript", ".wasm": "application/wasm", ".vtt": "text/vtt"}

    def translate_path(self, path):
        url = unquote(urlsplit(path).path)
        root = ROOT / "docs"
        if url.startswith(PREFIX):
            target = (root / url[len(PREFIX):]).resolve()
            if target.is_relative_to(root):
                return str(target)
        return str(root / "_absent_")

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (ConnectionResetError, BrokenPipeError):
            # A video dialog may close while the browser is still buffering.
            pass

    def log_message(self, *args):
        pass


@contextmanager
def serve():
    httpd = ThreadingHTTPServer(("127.0.0.1", 0), Site)
    Thread(target=httpd.serve_forever, daemon=True).start()
    try:
        yield f"http://127.0.0.1:{httpd.server_port}{PREFIX}"
    finally:
        httpd.shutdown()
        httpd.server_close()


def saved(page):
    data = page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", STORE)
    return dict(zip(LAYOUT, data["engine"]))


def listen(page, errors):
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append((r.status, r.url)) if r.status >= 400 else None)
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.set_default_timeout(10000)
    return page


def expect(page, mode):
    page.wait_for_selector(f"body[data-mode='{mode}']")


def control(page, name):
    return page.locator(f'[data-action="{name}"]:visible').first


def read_hud(page):
    return page.evaluate("""()=>{
        const text = id => document.querySelector('#'+id)?.textContent || '';
        const lamp = id => document.querySelector('#b-'+id)?.classList.contains('ready');
        return {
            mode: document.body.dataset.mode,
            speed: +text('speed'), gear: text('gear'), cue: text('alert'),
            remaining: parseInt(text('rem')), boost: text('pressure') === 'READY',
            hose: lamp('hose'), tool: text('text-hose'), fork:text('text-switch'),
            fruit:+text('fruit'), water:+text('water'), dust:parseInt(text('lead')),
            waiting: !document.querySelector('#count').hidden,
        };
    }""")


class Player:
    """React to the HUD on screen. The save is inspected only at stops."""
    def __init__(self, page, output=None):
        self.page = page
        self.out = Path(output) if output else None
        if self.out:
            self.out.mkdir(parents=True, exist_ok=True)
        self.log = []
        self.shots = set()

    def snap(self, name):
        if self.out and name not in self.shots:
            self.shots.add(name)
            self.page.screenshot(path=self.out / f"{name}.png")

    def wait(self, seconds):
        self.page.wait_for_timeout(round(seconds * 1000))

    def action(self, name):
        control(self.page, name).click()

    def drive(self, leg, no_boost=False, omit=False):
        p = self.page
        expect(p, "drive")
        start = time.monotonic()
        low, high = 240, 0
        braking = holding = False
        switched = False
        last = 0
        inputs = 0
        while True:
            self.wait(.132)
            hud = read_hud(p)
            if hud["mode"] != "drive":
                break
            assert time.monotonic() - start < 185, (leg, hud)
            if hud["waiting"]:
                continue
            speed, cue, remaining = hud["speed"], hud["cue"], hud["remaining"]
            low = min(low, hud["dust"])
            high = max(high, speed)
            if hud["fork"] == "Lower" and not switched:
                if "↑ Jump" in cue or "↑ Rain" in cue or "↑ Low" in cue:
                    p.keyboard.press("x")
                    inputs += 1
                switched = True
            if hud["fork"] == "Switch":
                switched = False
            cap = re.search(r"(\d+)(?: MAX| km/h max)", cue)
            distance = re.search(r"(\d+) m$", cue)
            slow = cap and (not distance or int(distance[1]) <= 58)
            if slow and speed > int(cap[1]) - 2 and (hud["gear"] != "OVERDRIVE" or "PLANT" in cue):
                if not braking:
                    p.keyboard.down("s")
                    inputs += 1
                    braking = True
            else:
                if braking:
                    p.keyboard.up("s")
                    braking = False
                if not slow and hud["gear"] == "COAST":
                    p.keyboard.press("w")
                    inputs += 1
            if hud["boost"] and not no_boost and "PLANT" not in cue and not slow:
                p.keyboard.press("Shift")
                inputs += 1
            plant = hud["tool"] == "Plant"
            if hud["hose"] and not holding and not (plant and omit):
                p.keyboard.down("Space")
                inputs += 1
                holding = True
            elif holding and not hud["hose"]:
                p.keyboard.up("Space")
                holding = False
                last = time.monotonic()
            elif not hud["hose"] and not plant and hud["water"] > 1 and time.monotonic() - last > .81:
                p.keyboard.press("Space")
                last = time.monotonic()
                inputs += 1
            if 0 < leg < 9:
                if hud["hose"] and not plant:
                    self.snap(f"leg{leg}-rain")
                if hud["gear"] == "OVERDRIVE" and "Switch" in cue:
                    self.snap(f"leg{leg}-switch")
                if 10 < remaining < 64:
                    self.snap(f"leg{leg}-station")
                if plant:
                    self.snap(f"leg{leg}-plot")
                if "GUST" in cue or "JUMP" in cue:
                    self.snap(f"leg{leg}-board")
        p.keyboard.up("s")
        p.keyboard.up("Space")
        result = saved(p)
        entry = {k:result[k] for k in ["stage", "status", "tick", "hits", "caught", "perfect",
                                      "planted", "attempts", "close", "boosts", "prize", "bank",
                                      "order", "kit", "difficulty", "assists", "route", "gardens"]}
        entry.update(real=round(time.monotonic()-start, 2), seconds=round(result["tick"]/60, 2),
                     low=low, high=high, inputs=inputs)
        print(json.dumps(entry), flush=True)
        self.log.append(entry)
        self.snap(f"leg{leg}-{hud['mode']}")
        return hud["mode"]

    def stop(self, leg):
        self.wait(10 if leg == 4 else 5)
        self.action("shed")
        expect(self.page, "shed")
        self.wait(1)
        if leg == 1:
            self.action("car-0")
            self.wait(.7)
            self.action("car-1")
        if leg == 4:
            self.action("car-3")
            self.wait(.7)
            self.action("car-4")
        self.wait(1)
        self.snap(f"leg{leg}-cars")
        self.action("tab-shop")
        self.wait(1)
        for i in [0, 1, 2, 3, 5, 6, 4, 7, 8, 9]:
            button = control(self.page, f"buy-{i}")
            if button.get_attribute("aria-disabled") == "false":
                button.click()
                self.wait(1.3)
        self.snap(f"leg{leg}-parts")
        self.action("tab-route")
        self.wait(2.8)
        self.snap(f"leg{leg}-route")
        self.action("depart")

    def journey(self):
        p = self.page
        expect(p, "title")
        assert p.evaluate("(key)=>localStorage.getItem(key)", STORE) is None
        self.snap("fresh")
        start = time.monotonic()
        p.keyboard.press("Enter")
        for i in range(1, 9):
            for attempt in range(6):
                mode = self.drive(i)
                if mode == "arrival":
                    break
                assert mode in ["loss", "miss"], mode
                self.wait(2)
                self.action("retry" if mode == "loss" else "approach")
            assert mode == "arrival"
            s = saved(p)
            assert s["finished"] == i
            assert s["difficulty"] == 1 and s["assists"] == 0
            if i < 8:
                self.stop(i)
        self.wait(4)
        self.action("bloom")
        expect(p, "bloom")
        self.wait(5)
        self.snap("spring")
        expect(p, "ending")
        self.snap("ending")
        elapsed = round(time.monotonic() - start, 2)
        assert saved(p)["gardens"] == 8
        self.action("express")
        expect(p, "shed")
        self.snap("express")
        output = {"elapsed":elapsed, "runs":self.log}
        if self.out:
            (self.out / "log.json").write_text(json.dumps(output, indent=2))
        print("Finished in", elapsed, "s including reading and shopping.", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", help="Optional local directory for recordings and screenshots.")
    args = parser.parse_args()
    errors = []
    with serve() as base, sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = listen(browser.new_page(viewport={"width":1280, "height":720}), errors)
        page.goto(base + "play/")
        player = Player(page, args.output)
        try:
            player.journey()
        finally:
            if errors:
                print(errors, file=sys.stderr)
            browser.close()
        assert not errors, errors


if __name__ == "__main__":
    main()
