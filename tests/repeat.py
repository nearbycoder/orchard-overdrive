"""Race the same seed twice and recover a moving personal best after reload.

Supply an earned all-parts.json checkpoint produced by tests/browser.py.
"""
import argparse
import json
from pathlib import Path
from urllib.parse import urlsplit

from browser import STORE, Player, control, expect, listen, saved, serve, sync_playwright


def race(p,output):
    driver=Player(p,output)
    expect(p,'title')
    assert '2718' in control(p,'continue').text_content()
    driver.action('continue')
    expect(p,'shed')
    assert '2718' in control(p,'depart').text_content()
    driver.action('depart')
    assert driver.drive(14,no_boost=True)=='arrival'
    first=saved(p)['tick']
    assert 'First time here' in p.locator('.lead').last.text_content()
    driver.snap('first-record')
    driver.action('retry')
    expect(p,'drive')
    p.keyboard.press('w')
    p.keyboard.down('Space')
    p.wait_for_selector('#gap:visible')
    p.wait_for_function("parseInt(document.querySelector('#rem').textContent)<2050")
    p.keyboard.up('Space')
    assert p.locator('#best-dot').is_visible()
    driver.snap('on-pace')
    p.keyboard.press('Escape')
    expect(p,'pause')
    assert 'blue diamond' in p.locator('#screen').text_content().lower()
    before=saved(p)
    def checkpoint():
        return p.evaluate('(k)=>JSON.parse(localStorage.getItem(k))',STORE)
    marks=checkpoint()['pace']['pending']['times']
    assert len(marks)>=5
    p.reload()
    expect(p,'title')
    p.keyboard.press('Enter')
    expect(p,'drive')
    assert saved(p)['tick']==before['tick']
    assert checkpoint()['pace']['pending']['times']==marks
    assert p.locator('#best-dot').is_visible()
    assert driver.drive(15)=='arrival'
    second=saved(p)['tick']
    assert checkpoint()['records']['2718']==min(first,second)
    finished=checkpoint()['pace']
    assert finished['last']['before']==first
    best=next(t for t in finished['traces'] if t['name']=='2718')
    assert len(best['times'])==74 and best['times'][-1]==min(first,second)
    driver.snap('comparison')
    driver.action('shed')
    driver.snap('pace-info')
    print('Repeat and mid-ride recovery passed. Finish ticks',first,second,flush=True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('profile',type=Path)
    parser.add_argument('--output',type=Path)
    opt=parser.parse_args()
    errors=[]
    data=opt.profile.read_text()
    assert '2718' not in json.loads(data)['records']
    with serve() as base,sync_playwright() as pw:
        origin=urlsplit(base)
        state={'cookies':[],'origins':[{'origin':origin.scheme+'://'+origin.netloc,
            'localStorage':[{'name':STORE,'value':data}]}]}
        b=pw.chromium.launch()
        p=listen(b.new_page(viewport={'width':1280,'height':720},storage_state=state),errors)
        p.goto(base+'play/?seed=2718')
        try:
            race(p,opt.output)
        finally:
            b.close()
            if errors:
                print(errors,flush=True)
    assert not errors,errors


if __name__=='__main__':
    main()
