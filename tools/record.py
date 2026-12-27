"""Film the regular game in Chromium. Run from the repository root.

Drive on the public HUD. Use a stepped requestAnimationFrame to take a still
of every frame, regardless of encoder speed. No game API or saved profile is
used. Wides are screen recordings, clean plates are the game's own canvas.
"""
import argparse
from base64 import b64decode
import json
from pathlib import Path
import re
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tests"))
from browser import serve, listen, read_hud

FPS = 30
# Metres from departure. Each interval names a take and its camera.
SHOTS = {
    1: [(0, 231, 'leave', 'plate'), (253, 399, 'brake', 'screen'),
        (498, 665, 'switch', 'screen'), (647, 836, 'scoop', 'plate')],
    2: [(8, 236, 'pears', 'plate'), (380, 662, 'double', 'screen')],
    3: [(138, 400, 'jump', 'plate'), (969, 1287, 'fork', 'plate')],
    4: [(498, 793, 'gust', 'screen'), (1264, 1557, 'salt', 'plate'),
        (1725, 1930, 'crown', 'plate')],
    5: [(0, 189, 'return', 'plate'), (261, 556, 'down', 'screen'),
        (1659, 1890, 'root', 'plate')],
    6: [(388, 701, 'leap', 'screen')],
    7: [(272, 611, 'blow', 'plate'), (1204, 1423, 'wells', 'screen')],
    8: [(87, 367, 'wall', 'screen'), (510, 803, 'dash', 'plate'),
        (942, 1159, 'home', 'plate')],
}

CLOCK = """
(() => {
  let callbacks=new Map(), id=0, now=100;
  window.requestAnimationFrame=f=>{callbacks.set(++id,f);return id;};
  window.cancelAnimationFrame=n=>callbacks.delete(n);
  window.advance=ms=>{
    now+=ms;
    const list=[...callbacks.values()];
    callbacks.clear();
    for (const cb of list) cb(now);
    for (const a of document.getAnimations()) {
      if(!a._frame){ a.pause(); a._frame=now; }
      a.currentTime=now-a._frame;
    }
  };
})();
"""


class Camera:
    def __init__(self, page, output, include):
        self.p = page
        self.cdp = page.context.new_cdp_session(page)
        self.out = Path(output)
        self.out.mkdir(parents=True, exist_ok=True)
        self.shots = {leg:[s for s in takes if not include or s[2] in include]
                      for leg,takes in SHOTS.items()}
        self.log = {}
        self.include = include

    def click(self, name):
        self.p.evaluate("""name=>{
            const button=document.querySelector('[data-action="'+name+'"]');
            if(!button || button.disabled)throw new Error(name);
            button.click();
        }""", name)

    def advance(self, frames=1):
        self.p.evaluate('t=>window.advance(t)', frames*1000/FPS)

    def still(self, name, kind, data):
        if name not in self.log:
            print("Filming",name,flush=True)
            (self.out/name).mkdir(exist_ok=True)
            self.log[name] = []
        if kind == 'screen':
            b64 = self.cdp.send('Page.captureScreenshot', {'format':'jpeg','quality':96})['data']
        else:
            b64 = self.p.evaluate("""() => document.getElementById('view')
                               .toDataURL('image/jpeg',.97).split(',')[1]""")
        n = len(self.log[name])
        (self.out/name/f'{n:04}.jpg').write_bytes(b64decode(b64))
        self.log[name].append(data)
        if n%60 == 0:
            self.save(name)

    def save(self, name):
        (self.out/name/'frames.json').write_text(json.dumps(self.log[name],indent=1))

    def drive(self, leg):
        length = [0,1160,1440,1660,1930,1930,1660,1440,1160][leg]
        self.advance()
        f = 0
        brake = False
        boosts = {1:[410, 862],2:[596,1025],3:[396,1067],4:[518,951,1328],
                  5:[389,927,1372],6:[480,1136],7:[458,910],8:[242,554,830]}[leg][:]
        water = 40 if leg==1 else -100
        last_dust = 1000
        presses = {}
        while f < 3000:
            hud = read_hud(self.p)
            if hud['mode'] != 'drive':
                break
            cue, speed = hud['cue'], hud['speed']
            x = length-hud['remaining']
            active = [s for s in self.shots[leg] if s[0]<=x<s[1]]
            if hud['waiting']:
                self.advance(2)
                continue
            actions = []
            def key(code):
                if code not in presses:
                    self.p.keyboard.down(code)
                    actions.append(code)
                    presses[code] = f+4
            for code, deadline in list(presses.items()):
                if f>=deadline:
                    self.p.keyboard.up(code)
                    del presses[code]
            # Throw quite late on purpose, with the points in view.
            distance = re.search(r'(\d+) m$',cue)
            d = int(distance[1]) if distance else 0
            want_upper = any(t in cue for t in ['↑ Jump','↑ Rain','↑ Low'])
            if leg==3 and x<445:
                want_upper = False
            if hud['fork']=='Lower' and want_upper and d<=49:
                key('x')
            cap = re.search(r'(\d+)( MAX| km/h max)',cue)
            slow = cap and (not distance or d<=38)
            steady = slow and (hud['gear']!='OVERDRIVE' or 'km/h max' in cue)
            need_brake = steady and speed>int(cap[1])-3
            if bool(need_brake)!=brake:
                brake = bool(need_brake)
                if brake:
                    actions.append('brake')
                    self.p.keyboard.down('s')
                else:
                    self.p.keyboard.up('s')
            # Keep the first stretch of the last run in coast to film the dust.
            coast = (leg==5 and x<105) or (leg==8 and x<151)
            if not slow and not coast and hud['gear']=='COAST':
                key('w')
            if boosts and x>=boosts[0] and hud['boost'] and not slow and 'PLANT' not in cue:
                key('Shift')
                boosts.pop(0)
            if hud['hose'] and hud['tool']=='Plant':
                key('Space')
                water=f
            elif hud['hose'] and hud['tool']=='Catch':
                # One deliberate pause to show a perfect catch.
                if 'PERFECT' in cue or 'CATCH RAIN' not in cue:
                    key('Space')
                    water=f
            elif not hud['hose'] and hud['tool']=='Water' and hud['water']>0 and f-water>=34:
                key('Space')
                water=f
            last_dust=min(last_dust,hud['dust'])
            step = 1 if active else 2
            self.advance(step)
            f+=step
            for lo,hi,name,kind in active:
                current = read_hud(self.p)
                if current['mode']=='drive':
                    self.still(name,kind,[f,x,speed,hud['dust'],cue,actions])
        for code in list(presses)+['s']:
            self.p.keyboard.up(code)
        for lo,hi,name,kind in self.shots[leg]:
            if name in self.log:self.save(name)
        print('Leg',leg,hud['mode'],'min lead',last_dust,'time',round(f/FPS,2),flush=True)
        if hud['mode']=='miss':
            raise RuntimeError('Missed plot')
        assert hud['mode']=='arrival',hud

    def shed(self, leg):
        self.click('shed')
        self.advance()
        if leg==1:
            self.click('car-0')
            self.click('car-1')
        if leg==4:
            if not self.include or 'shed' in self.include:
                for i in range(111):
                    if i==26:self.click('car-3')
                    if i==59:self.click('car-4')
                    self.advance()
                    self.still('shed','screen',[i])
                self.save('shed')
            else:
                self.click('car-3')
                self.click('car-4')
        self.click('tab-shop')
        for idx in [0,1,2,3,5,6,7,8,9]:
            if self.p.locator(f'[data-action="buy-{idx}"]').get_attribute('aria-disabled')=='false':
                self.click('buy-'+str(idx))
        self.click('depart')

    def record(self):
        self.p.wait_for_function("document.body.dataset.mode==='title'",polling=50)
        self.advance()
        for key in ['settings','performance','hints','captions','back','continue']:
            self.click(key)
        for leg in range(1,9):
            self.drive(leg)
            if leg<8:self.shed(leg)
            if self.include and all(name in self.log for name in self.include):
                return
        if not self.include or 'spring' in self.include:
            self.click('bloom')
            for i in range(238):
                self.advance()
                self.still('spring','plate',[i])
            self.save('spring')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--only',nargs='+')
    parser.add_argument('--scale',type=float,default=1.5)
    opt=parser.parse_args()
    errors=[]
    with serve() as url, sync_playwright() as pw:
        browser=pw.chromium.launch()
        page=listen(browser.new_page(viewport={'width':1280,'height':720},
                    device_scale_factor=opt.scale),errors)
        page.add_init_script(CLOCK)
        page.goto(url+'play/')
        start=time.monotonic()
        try:
            Camera(page,opt.output,opt.only).record()
        finally:
            print('Total capture',round(time.monotonic()-start,1),'s',errors,flush=True)
            browser.close()
        assert not errors
