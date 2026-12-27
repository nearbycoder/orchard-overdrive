"""Play the first crossing and workshop on each input path, then test saves."""
import argparse
import time
from pathlib import Path

from browser import (STORE, control, expect, listen, read_hud, saved,
                     serve, sync_playwright)

PAD = """()=>{
    const buttons = Array.from({length:17},()=>({pressed:false,value:0,touched:false}));
    const pad = {id:"QA standard pad", index:0, connected:true, mapping:"standard",
                 axes:[0,0,0,0], buttons};
    Object.defineProperty(navigator,'getGamepads',{value:()=>[pad,null,null,null]});
    window.padInput = (index,on)=>{
        buttons[index]={pressed:on,value:on?1:0,touched:on};
    };
}"""

KEYS = {'hose':'Space', 'power':'w', 'boost':'Shift', 'brake':'s', 'switch':'x', 'pause':'Escape'}
BUTTONS = {'hose':0, 'power':7, 'boost':3, 'brake':6, 'switch':2, 'pause':9}
SIZES = {'keys':(1280,720),'mouse':(1024,768),'touch':(390,844),'pad':(1016,572)}


class Controller:
    def __init__(self, browser, base, kind, errors, output, size=None, state=None):
        self.kind = kind
        self.output = output
        w, h = size or SIZES[kind]
        self.viewport = {"width":w,"height":h}
        self.page = p = listen(browser.new_page(
            viewport=self.viewport, has_touch=kind=='touch',
            is_mobile=kind=='touch', device_scale_factor=1, storage_state=state), errors)
        if kind=='pad':
            p.add_init_script(f"({PAD})()")
        self.cdp = p.context.new_cdp_session(p) if kind=='touch' else None
        self.touches = {}
        p.goto(base+'play/')
        expect(p, 'title')

    def snap(self, name):
        if self.output:
            self.page.screenshot(path=self.output / f"{self.kind}-{name}.png")

    def pad(self, button, pressed):
        self.page.evaluate("""([button,pressed])=>{
           window.padInput(button,pressed);
           return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
        }""",[button,pressed])

    def tap_pad(self, button):
        self.pad(button,True)
        self.pad(button,False)

    def select(self, action):
        p = self.page
        field = control(p, action)
        if self.kind == 'touch':
            field.tap()
        elif self.kind == 'mouse':
            field.click()
        else:
            for _ in range(35):
                if p.evaluate("document.activeElement?.dataset.action") == action:
                    break
                if self.kind == 'keys':
                    p.keyboard.press('Tab')
                else:
                    self.tap_pad(5)
            else:
                raise AssertionError("Menu item inaccessible: " + action)
            if self.kind == 'keys':
                p.keyboard.press('Enter')
            else:
                self.tap_pad(0)

    def back(self):
        if self.kind=='pad':
            self.tap_pad(1)
        elif self.kind=='keys':
            self.page.keyboard.press('Escape')
        else:
            self.select('back')

    def press(self, key, down=True):
        p = self.page
        if self.kind=='keys':
            (p.keyboard.down if down else p.keyboard.up)(KEYS[key])
        elif self.kind=='pad':
            self.pad(BUTTONS[key],down)
        elif self.kind=='mouse':
            if down:
                field = control(p,'pause') if key=='pause' else p.locator('#b-'+key)
                box = field.bounding_box()
                p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
                p.mouse.down()
            else:
                p.mouse.up()
        elif self.kind=='touch':
            if down:
                box = (control(p,'pause') if key=='pause' else p.locator('#b-'+key)).bounding_box()
                self.touches[key]={'x':box['x']+box['width']/2,
                                   'y':box['y']+box['height']/2,'id':BUTTONS[key]+1}
            else:
                del self.touches[key]
            self.cdp.send('Input.dispatchTouchEvent', {
                'type':'touchStart' if down else 'touchEnd',
                'touchPoints':list(self.touches.values()),
            })

    def tap(self, key):
        self.press(key)
        self.press(key, False)

    def exercise(self):
        p = self.page
        print(self.kind, 'guide/options', flush=True)
        self.select('guide')
        expect(p,'guide')
        if self.kind=='pad':
            self.tap_pad(13)
            assert p.locator('#screen .body').evaluate("el=>el.scrollTop") > 0
        elif self.kind=='keys':
            p.keyboard.press('PageDown')
            assert p.locator('#screen .body').evaluate("el=>el.scrollTop") > 0
        self.back()
        self.select('settings')
        self.select('reduced')
        self.select('performance')
        self.select('performance')
        self.select('difficulty-0')
        self.select('aid-2')
        assert saved(p)['difficulty'] == 0 and saved(p)['assists'] & 4
        self.select('difficulty-1')
        self.select('aid-2')
        self.select('captions')
        self.select('captions')
        assert saved(p)['assists']==0
        self.snap('settings')
        self.back()
        self.select('mute')
        self.select('mute')
        self.select('continue')
        expect(p,'drive')
        self.tap('power')
        p.wait_for_function("document.querySelector('#gear').textContent==='POWER'")
        p.wait_for_timeout(1930)
        self.tap('hose')
        p.wait_for_timeout(220)
        self.press('brake')
        p.wait_for_timeout(650)
        assert read_hud(p)['speed'] < 91, read_hud(p)
        self.press('brake',False)
        self.tap('pause')
        expect(p,'pause')
        assert saved(p)['caught']==1
        assert p.evaluate("document.body.dataset.input")==self.kind
        self.snap('pause')
        self.select('resume')
        expect(p,'drive')
        p.wait_for_timeout(1710)
        self.tap('pause')
        self.select('retry')
        expect(p,'drive')
        assert saved(p)['tick']==0
        self.tap('power')
        print(self.kind, 'first crossing', flush=True)
        start=time.monotonic()
        active=set()
        while True:
            p.wait_for_timeout(130)
            h=read_hud(p)
            if h['mode']!='drive':
                break
            assert time.monotonic()-start<84
            if h['fork']=='Lower' and 'switch' not in active:
                self.tap('switch')
                active.add('switch')
            if h['hose']:
                self.tap('hose')
            if h['boost'] and 'boost' not in active:
                self.tap('boost')
                active.add('boost')
            if 600<h['remaining']<680 and 'shot' not in active:
                self.snap('switch')
                active.add('shot')
        expect(p,'arrival')
        assert saved(p)['route']==1
        assert saved(p)['caught']==7, saved(p)
        assert saved(p)['boosts']>0, saved(p)
        assert saved(p)['stamps']&16
        self.snap('arrival')
        print(self.kind, 'shed/swap/upgrade', flush=True)
        self.select('shed')
        self.select('car-0')
        self.select('car-1')
        assert saved(p)['order']==12
        self.select('tab-shop')
        self.select('buy-0')
        assert saved(p)['kit']&1
        self.snap('parts')
        self.select('tab-route')
        self.select('leg-1')
        self.select('depart')
        expect(p,'drive')
        self.tap('power')
        p.wait_for_timeout(1860)
        if self.kind=='touch':
            # A held brake and a live target share no pointer IDs.
            self.press('brake')
            self.tap('hose')
            self.press('brake',False)
            p.wait_for_timeout(265)
            p.set_viewport_size({'width':844,'height':390})
            p.wait_for_timeout(320)
            self.snap('landscape')
        if self.kind=='pad':
            p.evaluate("window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'),{gamepad:{index:0}}))")
        else:
            self.tap('pause')
        expect(p,'pause')
        current=saved(p)
        assert current['finished']==1 and current['distance']>0
        if self.kind=='touch':
            assert current['caught']==1
        self.select('home')
        p.reload()
        expect(p,'title')
        self.select('continue')
        expect(p,'drive')
        assert saved(p)['distance']==current['distance']
        assert saved(p)['order']==12
        assert saved(p)['kit']&1
        remaining=read_hud(p)['remaining']
        p.wait_for_function("d=>parseInt(document.getElementById('rem').textContent)<d-5", arg=remaining)
        p.evaluate("window.dispatchEvent(new Event('blur'))")
        expect(p,'pause')
        assert saved(p)['distance']>current['distance'], (saved(p),current)
        self.snap('saved')
        p.close()
        print(self.kind, 'passed',flush=True)


def storage(browser, base, errors):
    p=listen(browser.new_page(),errors)
    p.add_init_script("""Object.defineProperty(window,'localStorage',{
      get(){throw new DOMException('blocked for test','SecurityError')}
    })""")
    p.goto(base+'play/')
    expect(p,'title')
    assert 'Storage unavailable' in p.locator('.save-note').inner_text()
    control(p,'continue').click()
    expect(p,'drive')
    p.keyboard.press('Escape')
    expect(p,'pause')
    p.close()
    p=listen(browser.new_page(reduced_motion='reduce'),errors)
    p.goto(base+'play/?ticket=sunbird')
    expect(p,'title')
    assert p.evaluate("document.body.dataset.reduced")=='true'
    assert 'Sunbird' in p.locator('.save-note').inner_text()
    control(p,'continue').click()
    p.wait_for_timeout(1500)
    p.keyboard.press('Escape')
    control(p,'home').click()
    # Overwrite after pagehide has written its last healthy save.
    p.add_init_script(f"localStorage.setItem('{STORE}', 'invalid')")
    p.reload()
    expect(p,'title')
    assert 'Restored' in p.locator('.save-note').inner_text()
    control(p,'continue').click()
    expect(p,'drive')
    p.keyboard.press('Escape')
    control(p,'settings').click()
    control(p,'livery').click()
    assert 'Coral' in control(p,'livery').text_content()
    p.close()
    print('Blocked and corrupted storage, reduced motion and ticket paint passed.',flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path)
    parser.add_argument('--only',nargs='+',choices=list(SIZES)+['storage'],default=list(SIZES)+['storage'])
    args=parser.parse_args()
    if args.output:
        args.output.mkdir(exist_ok=True,parents=True)
    errors=[]
    with serve() as base, sync_playwright() as pw:
        b=pw.chromium.launch()
        for kind in args.only:
            if kind=='storage':
                storage(b,base,errors)
            else:
                player=Controller(b,base,kind,errors,args.output)
                try:
                    player.exercise()
                except Exception:
                    player.snap('error')
                    raise
        b.close()
    assert not errors, errors


if __name__=='__main__':
    main()
