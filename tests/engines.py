"""Run the first rain catch, brake and reload on other browser engines.

The first part of the trailer is tested when the engine exposes AVC and AAC.
A project-local Playwright executable wrapper can be supplied for WebKit.
"""
import argparse
from pathlib import Path

from browser import serve, listen, expect, saved, control, sync_playwright


def smoke(browser, kind, base, errors, output):
    touch=kind=='webkit'
    viewport={'width':390,'height':844} if touch else {'width':1280,'height':720}
    context=browser.new_context(viewport=viewport,has_touch=touch,is_mobile=touch)
    p=listen(context.new_page(),errors)
    def activate(el):
        el.tap() if touch else el.click()

    def shot(name):
        if output:
            p.screenshot(path=output/(kind+'-'+name+'.jpg'),quality=92)
    p.goto(base)
    p.evaluate('document.fonts.ready')
    assert p.evaluate('document.body.scrollWidth<=innerWidth')
    assert p.locator('#watch').is_visible()
    shot('station')
    avc=p.evaluate("""document.createElement('video').canPlayType(
        'video/mp4; codecs="avc1.64001f, mp4a.40.2"')""")
    if avc:
        activate(p.locator('#watch'))
        p.wait_for_selector('#cinema[open]')
        p.wait_for_function("""()=>{
            const v=document.querySelector('#film');
            return v.currentTime>.6 && v.videoWidth===1280 &&
              v.textTracks[0].mode==='showing' && v.textTracks[0].cues?.length===20;
        }""",timeout=16000)
        shot('trailer')
        p.keyboard.press('Escape')
        p.wait_for_selector('#cinema[open]',state='detached')
    print(kind,browser.version,'trailer:', 'playing' if avc else 'no AVC/AAC support',flush=True)
    activate(p.locator('a[href="play/"]').first)
    expect(p,'title')
    shot('title')
    activate(control(p,'continue'))
    expect(p,'drive')
    if touch:
        p.locator('#b-power').tap()
    else:
        p.keyboard.press('w')
    p.wait_for_function("document.getElementById('gear').textContent==='POWER'")
    p.wait_for_selector('#b-hose.ready')
    if touch:
        p.locator('#b-hose').tap()
    else:
        p.keyboard.press('Space')
    p.wait_for_function("document.getElementById('fruit').textContent!=='0'")
    shot('drive')
    p.keyboard.down('s')
    p.wait_for_function("Number(document.getElementById('speed').textContent)<90")
    p.keyboard.up('s')
    activate(control(p,'pause'))
    expect(p,'pause')
    before=saved(p)
    assert before['caught']==1 and before['distance']>0,before
    p.reload()
    expect(p,'title')
    activate(control(p,'continue'))
    expect(p,'drive')
    assert saved(p)['distance']==before['distance']
    p.wait_for_timeout(2150)
    activate(control(p,'pause'))
    expect(p,'pause')
    assert saved(p)['distance']>before['distance']
    activate(control(p,'settings'))
    expect(p,'settings')
    shot('options')
    activate(control(p,'back'))
    activate(control(p,'retry'))
    expect(p,'drive')
    assert saved(p)['tick']==0
    context.close()
    print(kind,'power, hose, brake, pause, reload, settings, retry passed',flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path)
    parser.add_argument('--only',nargs='+',default=['firefox','webkit'],
                        choices=['chromium','firefox','webkit'])
    parser.add_argument('--webkit-executable',type=Path)
    opt=parser.parse_args()
    if opt.output:
        opt.output.mkdir(parents=True,exist_ok=True)
    errors=[]
    with serve() as base,sync_playwright() as pw:
        for engine in opt.only:
            options={}
            if engine=='webkit' and opt.webkit_executable:
                options['executable_path']=opt.webkit_executable
            browser=getattr(pw,engine).launch(**options)
            try:
                smoke(browser,engine,base,errors,opt.output)
            finally:
                browser.close()
                if errors:
                    print(errors,flush=True)
            assert not errors,errors


if __name__=='__main__':
    main()
