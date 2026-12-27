"""Check actual Web Audio events and captions without writing audio samples."""
import argparse
import json
from pathlib import Path
from browser import ROOT, serve, control, expect, listen, sync_playwright

# Observe the native engine. The page still has to fetch, decode and schedule
# its own recordings. Only source offsets and timing metadata leave the page.
MONITOR="""()=>{
    const context=window.AudioContext;
    window.plays=[];
    window.AudioContext=class extends context {
        constructor(...args) {
            super(...args);
            window.mixer=this;
        }
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(when,offset,length) {
        const event={
            time:this.context.currentTime, offset, length,
            duration:this.buffer.duration, loop:this.loop,
            caption:document.getElementById('caption')?.textContent,
        };
        window.plays.push(event);
        return start.apply(this,arguments);
    };
}"""

SHEET=json.loads((ROOT/'docs/assets/audio/clips.json').read_text())


def check(b,base,errors,delay):
    p=listen(b.new_page(),errors)
    p.add_init_script('('+MONITOR+')()')
    if delay:
        # Only delay the two sprite banks on an otherwise ordinary cold load.
        # Multiple requests can overlap while the driver presses Enter.
        def late(route):
            p.wait_for_timeout(delay)
            route.continue_()
        p.route('**/audio/crew.mp3',late)
        p.route('**/audio/foley.mp3',late)
    p.goto(base+'play/',wait_until='domcontentloaded')
    expect(p,'title')
    p.keyboard.press('Enter')
    expect(p,'drive')
    p.wait_for_function("window.plays.filter(p=>p.loop).length>=3")
    p.wait_for_function("document.getElementById('caption').textContent.includes('passengers')")
    p.wait_for_timeout(160)
    entries=p.evaluate('window.plays')
    def played(key):
        offset,length=SHEET[key][:2]
        return next((event for event in entries if not event['loop'] and
                     abs(event['offset']-offset)<.01 and abs(event['length']-length)<.01),None)
    print('Bank delay',delay,'ms',flush=True)
    for event in entries:
        if not event['loop']:
            print(round(event['time'],3),event['offset'],event['length'],event['caption'],flush=True)
    for key in ('whistle','fruit','passengers'):
        match=played(key)
        assert match,'Missing '+key
        if key!='whistle':
            assert SHEET[key][3] in match['caption']
    assert p.evaluate("window.mixer.state==='running'")
    p.keyboard.press('Escape')
    expect(p,'pause')
    p.wait_for_function("window.mixer.state==='suspended'")
    control(p,'resume').click()
    p.wait_for_function("window.mixer.state==='running'")
    p.keyboard.press('m')
    assert control(p,'mute').get_attribute('aria-label')=='Unmute'
    p.close()


def silent(b,base,errors):
    p=listen(b.new_page(),errors)
    p.add_init_script('window.AudioContext=undefined;window.webkitAudioContext=undefined;')
    p.goto(base+'play/')
    expect(p,'title')
    p.keyboard.press('Enter')
    expect(p,'drive')
    p.wait_for_function("document.getElementById('caption').textContent.includes('Hang on')")
    p.wait_for_function("document.getElementById('caption').textContent.includes('passengers')")
    p.close()


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--delay',type=int,default=520)
    args=parser.parse_args()
    errors=[]
    with serve() as base,sync_playwright() as pw:
        b=pw.chromium.launch()
        try:
            check(b,base,errors,0)
            if args.delay:
                check(b,base,errors,args.delay)
            silent(b,base,errors)
        finally:
            b.close()
    assert not errors,errors
    print('First whistle, crew lines, bank loading, mute, pause and silent captions passed.')


if __name__=='__main__':
    main()
