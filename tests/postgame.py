"""Supplemental input and layout tests on an earned all-parts.json profile.

Generate the checkpoint with browser.py --postgame --output PATH. The normal
campaign test above always runs on a blank browser. Here each viewport opens
its own copy of that unmodified save in a new local browser context.
"""
import argparse
from pathlib import Path
from urllib.parse import urlsplit

from access import CHECK
from browser import STORE, control, expect, saved, serve, sync_playwright
from controls import Controller


def exercise(b,base,kind,size,state,errors,opt):
    c=Controller(b,base,kind,errors,None,size,state)
    p=c.page
    label=kind+'-'+str(size[0])
    print(label,flush=True)
    if opt.axe:
        p.add_script_tag(path=opt.axe)

    def inspect(name):
        p.wait_for_timeout(150)
        if opt.output:
            p.screenshot(path=opt.output/(label+'-'+name+'.jpg'),quality=94)
        # The outer ticket has two decorative 11 px notches outside the paper.
        overflow=p.evaluate("""()=>[...document.querySelectorAll(
          '#screen, .ticket .bar, .ticket .body, .ticket .tail, .shed-nav, .couplers, .seed-picker, .digits, .punchboard'
        )].filter(el=>el.scrollWidth>el.clientWidth+4)
           .map(el=>[el.className,el.clientWidth,el.scrollWidth])
        """)
        assert not overflow,(label,name,overflow)
        if opt.axe and kind in ['pad','touch'] and size[0] in [1100,390]:
            result=p.evaluate(CHECK,label+'-'+name)
            assert not result['violations'],result

    assert saved(p)['kit']==16383 and saved(p)['finished']==8
    c.select('continue')
    expect(p,'shed')
    inspect('express')
    c.select('number')
    expect(p,'keypad')
    inspect('keypad')
    c.select('digit-0')
    c.select('accept')
    assert p.locator('#notice').is_visible()
    c.select('clear')
    c.select('digit-3')
    c.select('rub')
    assert p.locator('.seed-read').text_content()=='––––'
    if kind=='keys':
        p.keyboard.type('1706')
        p.keyboard.press('Enter')
    else:
        for n in '1706':
            c.select('digit-'+n)
        if kind=='pad':
            assert p.evaluate("document.activeElement.dataset.action")=='accept'
        c.select('accept')
    expect(p,'shed')
    assert '1706' in control(p,'depart').text_content()
    assert 'Best on this seed' in p.locator('.express-grid').text_content()
    c.select('seed-up')
    assert '1707' in control(p,'depart').text_content()
    c.select('seed-down')
    assert '1706' in control(p,'depart').text_content()
    c.select('tab-shop')
    c.select('fittings')
    assert '1706' in control(p,'depart').text_content()
    inspect('fittings')
    assert p.locator('.parts .fitted').count()==4
    c.select('tab-cars')
    c.select('car-0')
    c.select('car-1')
    assert 'Power 154' in p.locator('.traits').text_content()
    assert '1706' in p.locator('.brief').text_content()
    inspect('cars')
    c.select('tab-route')
    assert 'Chalk Bend' in control(p,'depart').text_content()
    inspect('route')
    c.select('tab-express')
    c.select('trial-4')
    assert 'Sun Medal' in control(p,'depart').text_content()
    inspect('special')
    c.select('tab-cars')
    assert 'Sun Medal' in control(p,'depart').text_content()
    assert '63 seconds' in p.locator('.brief').text_content()
    c.select('tab-express')
    c.select('no-trial')
    c.select('depart')
    expect(p,'drive')
    assert saved(p)['seed']==1706 and not saved(p)['trial']
    c.tap('power')
    p.wait_for_selector('#b-hose.ready')
    c.tap('hose')
    p.wait_for_timeout(320)
    inspect('ride')
    has_trace=p.evaluate("""k=>JSON.parse(localStorage.getItem(k)).pace?.traces
          ?.some(t=>t.name==='1706')||false""",STORE)
    assert p.locator('#best-dot').is_visible()==has_trace
    assert p.locator('#gap').is_visible()==has_trace
    assert p.evaluate("""()=>{
        const timer=document.getElementById('runtime').getBoundingClientRect();
        return ['#alert','.cargo-plate'].every(selector=>{
            const r=document.querySelector(selector).getBoundingClientRect();
            return timer.right<=r.left || timer.bottom<=r.top || r.bottom<=timer.top;
        });
    }"""), (label, 'timer overlap')
    c.tap('pause')
    expect(p,'pause')
    assert saved(p)['caught']==1
    c.select('retry')
    expect(p,'drive')
    assert saved(p)['seed']==1706
    p.close()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('profile',type=Path)
    parser.add_argument('--output',type=Path)
    parser.add_argument('--axe',type=Path)
    parser.add_argument('--only',nargs='+',choices=['touch','mouse','keys','pad'])
    opt=parser.parse_args()
    if opt.output:
        opt.output.mkdir(exist_ok=True,parents=True)
    errors=[]
    with serve() as base, sync_playwright() as pw:
        origin=urlsplit(base)
        state={'cookies':[],'origins':[{'origin':origin.scheme+'://'+origin.netloc,
            'localStorage':[{'name':STORE,'value':opt.profile.read_text()}]}]}
        b=pw.chromium.launch()
        for kind,size in [('touch',(320,568)),('touch',(390,844)),('touch',(568,320)),
                          ('touch',(844,390)),('mouse',(1024,768)),
                          ('keys',(1280,720)),('pad',(1100,660))]:
            if not opt.only or kind in opt.only:
                exercise(b,base,kind,size,state,errors,opt)
        b.close()
    assert not errors,errors
    print('Fittings, seed controls, express start and retry passed.')


if __name__=='__main__':
    main()
