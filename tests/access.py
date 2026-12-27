"""Run an axe-core file supplied by the caller on both entry points.

Pass the path to a local copy of axe.min.js and an optional --report path.
This never embeds the audit script in the released site.
"""
import argparse
import json
from pathlib import Path
from browser import serve, listen, expect, control, sync_playwright


CHECK="""async name => {
  const result=await axe.run(document,{resultTypes:['violations']});
  return {name,violations: result.violations.map(issue=>({
    id:issue.id,impact:issue.impact,help:issue.helpUrl,
    nodes:issue.nodes.map(node=>[node.target.join(' '),node.failureSummary])
  }))};
}"""


def audit(p,base,axe,kind,steps):
    def inspect(name):
        p.wait_for_timeout(210)
        result=p.evaluate(CHECK,kind+' '+name)
        steps.append(result)
        print(result['name'], [v['id'] for v in result['violations']],flush=True)

    def select(key):
        target=control(p,key)
        target.tap() if kind=='touch' else target.click()

    p.goto(base)
    p.add_script_tag(path=axe)
    p.evaluate('document.fonts.ready')
    inspect('timetable')
    p.locator('#watch').click()
    p.wait_for_selector('#cinema[open]')
    inspect('trailer')
    p.keyboard.press('Escape')
    p.goto(base+'play/')
    expect(p,'title')
    p.add_script_tag(path=axe)
    inspect('title')
    select('settings')
    inspect('settings')
    select('back')
    select('guide')
    inspect('guide')
    select('back')
    if kind=='touch':
        select('continue')
    else:
        p.keyboard.press('Enter')
    expect(p,'drive')
    p.wait_for_selector('#b-hose.ready')
    if kind=='touch':
        p.locator('#b-hose').tap()
    else:
        p.keyboard.press('Space')
    p.wait_for_function("document.getElementById('fruit').textContent!=='0'")
    p.wait_for_timeout(100)
    inspect('after catching rain')
    assert p.locator('#hull').get_attribute('aria-label').startswith('Hull ')
    names=p.locator('[data-drive]').evaluate_all("a=>a.map(b=>b.innerText)")
    assert len(names)==5 and all(names)
    select('pause')
    expect(p,'pause')
    inspect('pause')
    select('abandon')
    select('leave')
    expect(p,'shed')
    inspect('shed')
    select('tab-shop')
    inspect('shop')
    select('tab-route')
    inspect('route')


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('axe',type=Path)
    parser.add_argument('--report',type=Path)
    options=parser.parse_args()
    steps,errors=[],[]
    with serve() as base,sync_playwright() as pw:
        b=pw.chromium.launch()
        for kind,(w,h) in [('keys',(1280,720)),('touch',(390,844))]:
            p=listen(b.new_page(viewport={'width':w,'height':h},
                     is_mobile=kind=='touch',has_touch=kind=='touch'),errors)
            audit(p,base,options.axe,kind,steps)
            p.close()
        b.close()
    issues=[s for s in steps if s['violations']]
    if options.report:
        options.report.write_text(json.dumps(steps,indent=2))
    elif issues:
        print(json.dumps(issues,indent=2))
    assert not errors,errors
    assert not issues,'Review axe violations'


if __name__=='__main__':
    main()
