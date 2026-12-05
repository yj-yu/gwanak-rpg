"""Isolated Chromium regression for real vehicle input handlers (no world/WebGL).
Run: CHROMIUM_PATH=/usr/bin/chromium python tests/vehicle-input-browser.py
Requires Python Playwright. Lifecycle events are injected to reproduce missing keyup.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

source = (Path(__file__).resolve().parents[1] / 'vehicles.js').read_text(encoding='utf-8')
keys = source.split('/* ───────── 입력 ───────── */', 1)[1].split('/* ───────── 운전 물리 ───────── */', 1)[0]
buttons = source.split('function buildUI(){css();', 1)[1].split('document.body.append(special);', 1)[0] + 'document.body.append(special);special.hidden=false;'
fixture = '''const D={on:true,role:"driver",id:"drone"},R={on:false},L=(a,b)=>b;
const $=id=>document.getElementById(id);''' + keys + buttons + '\nwindow.testKeys=KS;'
failed = []
count = 0

def check(name, condition):
    global count
    count += 1
    if not condition:
        failed.append(name)
    print(('PASS ' if condition else 'FAIL ') + name)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None, args=['--no-sandbox'])
    for mobile in (False, True):
        context = browser.new_context(has_touch=mobile, is_mobile=mobile, viewport={'width':390 if mobile else 1280,'height':844})
        page = context.new_page()
        page.set_content('<input id="text"><style>button{width:100px;height:60px}</style>')
        page.add_script_tag(content=fixture)
        active = lambda: page.evaluate('Object.keys(testKeys).filter(k=>testKeys[k]).sort()')
        hidden = lambda value: page.evaluate('v=>{Object.defineProperty(document,"hidden",{configurable:true,value:v});document.dispatchEvent(new Event("visibilitychange"));}', value)
        prefix = 'touch ' if mobile else 'desktop '
        page.keyboard.down('w'); page.keyboard.down('Space'); page.keyboard.down('Control')
        check(prefix+'flight controls pressed', active()==[' ', 'control', 'w'])
        hidden(True)
        check(prefix+'hidden clears all controls without keyup', not active())
        hidden(False)
        check(prefix+'visible does not restore controls', not active())
        for key in ('w','Space','Control'): page.keyboard.up(key)
        page.keyboard.down('a'); page.evaluate('window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:true}))')
        check(prefix+'pagehide clears controls', not active())
        page.keyboard.up('a'); page.keyboard.down('ArrowUp')
        check(prefix+'new input works', active()==['arrowup'])
        page.keyboard.up('ArrowUp')
        check(prefix+'normal keyup works', not active())
        page.keyboard.down('d'); page.evaluate('window.dispatchEvent(new Event("blur"))')
        check(prefix+'blur clears controls', not active())
        page.keyboard.up('d'); page.locator('#text').focus(); page.keyboard.press('w')
        check(prefix+'typing does not steer', not active())
        if mobile:
            cdp = context.new_cdp_session(page)
            button = page.locator('#vh-special button').first
            box = button.bounding_box()
            point = {'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
            check('touch ascend pressed', active()==[' '])
            hidden(True)
            check('touch hidden clears ascend before touchEnd', not active())
            hidden(False); cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
            check('touch ascend usable again', active()==[' '])
            cdp.send('Input.dispatchTouchEvent',{'type':'touchCancel','touchPoints':[]})
            check('touch cancellation clears ascend', not active())
        context.close()
    browser.close()
print(f'{count-len(failed)}/{count} checks passed')
if failed:
    raise SystemExit('Failed: '+', '.join(failed))
