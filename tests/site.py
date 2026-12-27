"""Exercise the release site as a Pages project, including media playback."""
import argparse
from pathlib import Path
from browser import serve, listen, expect, sync_playwright


def capture(p, output, name):
    if output:
        p.screenshot(path=output/(name+'.jpg'),quality=94)


def check_assets(p):
    p.evaluate("""async()=>{
      await document.fonts.ready;
      await Promise.all([...document.images].filter(i=>i.hasAttribute('src')).map(img=>{
        img.loading='eager';
        return img.decode();
      }));
    }""")
    assert p.evaluate("document.body.scrollWidth <= innerWidth")
    assert p.locator('a[href="play/"]').count()>=2
    assert p.locator('a[href="https://buymeacoffee.com/nearbycoder"]').count()
    assert p.locator('a[href="https://github.com/nearbycoder/orchard-overdrive"]').count()
    assert p.locator('a[href$="/LICENSE"]').count()
    assert p.locator('a[href*="creativecommons.org"]').count()
    assert p.locator('#watch').is_visible()


def movie(p, name, output, full):
    more = p.locator('#watch')
    more.focus()
    p.keyboard.press('Enter')
    p.wait_for_selector('#cinema[open]')
    p.wait_for_function("""()=>{
        const v=document.querySelector('#film');
        return v.readyState>=2 && v.currentTime>.2 && v.videoWidth===1280 &&
               v.textTracks[0].mode==='showing' && v.textTracks[0].cues.length>=19;
    }""",timeout=18000)
    assert p.evaluate("document.querySelector('#film').duration===50")
    if full:
        p.evaluate("""()=>{
            window.lines=[];
            const t=document.querySelector('#film').textTracks[0];
            t.oncuechange=()=>window.lines.push(...[...t.activeCues].map(c=>c.text));
        }""")
        for time in [5.9,15.1,22,25.6,37,42.5,47.2]:
            p.wait_for_function("time=>document.querySelector('#film').currentTime>=time",arg=time,timeout=19000)
            capture(p,output,name+'-'+str(time))
        p.wait_for_function("document.querySelector('#film').ended")
        cues=p.evaluate("window.lines")
        assert any('Orchard Overdrive' in c for c in cues)
        assert any('ticket home' in c for c in cues)
        stats=p.evaluate("""()=>{
            const q=document.querySelector('#film').getVideoPlaybackQuality();
            return [q.totalVideoFrames,q.droppedVideoFrames];
        }""")
        print('Full trailer',stats,'frames total and dropped,',len(cues),'caption changes',flush=True)
    else:
        p.wait_for_function("document.querySelector('#film').currentTime>1")
        capture(p,output,name+'-film')
    p.locator('#cinema summary').click()
    assert 'ticket home' in p.locator('#cinema details').inner_text()
    p.keyboard.press('Escape')
    p.wait_for_function("document.querySelector('#film').paused && !document.querySelector('#cinema').open")


def details(p,name,output,mobile):
    def press(sel):
        if mobile:
            p.locator(sel).tap()
        else:
            p.locator(sel).click()
    press('#whistle')
    p.wait_for_selector('#whistle.playing')
    press('#nell')
    assert not p.locator('#whistle.playing').count()
    p.wait_for_selector('#nell.playing')
    p.wait_for_selector('#nell.playing',state='detached',timeout=4500)
    assert 'Hang on to your fruit!' in p.locator('#audio-status').text_content()
    for i,img in enumerate(('needle-wells','bellwater','sunspoke','crown-nursery','homeward','moonrise')):
        press(f'[data-stop="{i}"]')
        assert img in p.locator('#shot').get_attribute('src')
        p.locator('#shot').evaluate('img=>img.decode()')
    press('#enlarge')
    p.wait_for_selector('#gallery[open]')
    assert p.locator('#gallery-title').inner_text()=='Seed Express'
    p.keyboard.press('ArrowRight')
    assert p.locator('#gallery-title').inner_text()=='Needle Wells'
    press('#gallery [data-step="-1"]')
    assert p.locator('#gallery-title').inner_text()=='Seed Express'
    p.keyboard.press('Escape')
    for i,key in [(1,'Space'),(2,'RT'),(0,'Hold Brake')]:
        press(f'[data-scheme="{i}"]')
        assert p.locator('#guide .operation').count()==7
        assert key in p.locator('#guide').text_content()
    for i in [2,1,4]:
        press(f'[data-fruit="{i}"]')
    assert not p.locator('#reward').is_visible()
    for i in [2,3,5]:
        press(f'[data-fruit="{i}"]')
        assert p.locator('#car').get_attribute('src').endswith(f'/{i}.webp')
    assert p.locator('.holes .cut').count()==3
    p.wait_for_selector('#reward')
    p.evaluate("document.querySelector('#orchard').scrollIntoView({behavior:'instant'})")
    p.wait_for_timeout(250)
    capture(p,output,name+'-ticket')
    p.reload()
    p.wait_for_selector('#reward')
    press('#reward')
    expect(p,'title')
    assert p.url.endswith('/play/') and 'Sunbird' in p.locator('.save-note').inner_text()
    press('[data-action="continue"]')
    expect(p,'drive')
    p.wait_for_timeout(1400)
    capture(p,output,name+'-paint')


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path)
    parser.add_argument('--full',action='store_true',help='Play the full 50-second film on desktop.')
    opt=parser.parse_args()
    if opt.output:
        opt.output.mkdir(exist_ok=True,parents=True)
    errors=[]
    with serve() as base, sync_playwright() as pw:
        b=pw.chromium.launch()
        for w,h in [(1440,900),(390,844),(844,390),(320,568),(768,1024),(1920,1080)]:
            name=str(w)
            print('Viewport',w,h,flush=True)
            mobile=w<=844
            p=listen(b.new_page(viewport={'width':w,'height':h},
                has_touch=mobile,is_mobile=mobile),errors)
            p.goto(base)
            check_assets(p)
            capture(p,opt.output,name+'-front')
            if opt.output:
                p.screenshot(path=opt.output/(name+'-sheet.jpg'),full_page=True,quality=91)
            if w in [1440,390,844,320]:
                movie(p,name,opt.output,opt.full and w==1440)
            if w in [1440,390]:
                details(p,name,opt.output,mobile)
            else:
                p.locator('a[href="play/"]').first.click()
                expect(p,'title')
            p.close()
        b.close()
    assert not errors,errors
    print('Timetable, gallery, media, controls and Sunbird ticket passed.')


if __name__=='__main__':
    main()
