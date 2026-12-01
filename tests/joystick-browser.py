"""Isolated actual browser DOM regression; no game boot or player storage.
Run: python tests/joystick-browser.py (Playwright + Chromium installed).
SNU's real joystick handlers, synthetic pointer/focus/visibility events.
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

src = (Path(__file__).resolve().parents[1] / 'index.html').read_text(encoding='utf-8')
a = src.index('const joy=')
b = src.index('$("runBtn").onclick', a)
source = src[a:b]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,
                                args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1"><div id="joy" style="position:fixed;left:30px;top:650px;width:100px;height:100px"><div id="knob"></div></div>')
    page.evaluate('''src=>{
      const $=id=>document.getElementById(id), P={mt:[1,2]}, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
      window.fixture=new Function('$','P','clamp',src+';return {joy,P};')($,P,clamp);
    }''', source)
    result = page.evaluate('''()=>{
      const {joy,P}=fixture,J=document.getElementById('joy'),K=document.getElementById('knob');
      const fire=(target,type,id=1,x=80,y=700)=>target.dispatchEvent(new PointerEvent(type,{pointerId:id,clientX:x,clientY:y,pointerType:'touch',bubbles:true,cancelable:true}));
      const start=(id=1)=>{fire(J,'pointerdown',id);fire(window,'pointermove',id,120);};
      const neutral=()=>!joy.on&&joy.id===null&&joy.x===0&&joy.y===0&&!J.classList.contains('joy-active')&&!J.style.transform&&!K.style.transform;
      const idle=()=>neutral()&&!document.body.classList.contains('mob-moving');
      const checks={};
      start();checks.drag=joy.on&&joy.x>0&&P.mt===null;
      fire(window,'pointerup',2);checks.otherPointer=joy.on;
      fire(window,'pointerup');checks.release=neutral();
      start();fire(window,'pointercancel');checks.cancel=neutral();
      start();window.dispatchEvent(new Event('blur'));checks.blur=idle();
      fire(window,'pointermove',1,130);checks.staleMoveAfterBlur=idle();
      fire(window,'pointercancel'); // isolate the next case on the unfixed baseline
      start();Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));checks.hidden=idle();
      fire(window,'pointermove',1,130);checks.staleMoveAfterHidden=idle();
      fire(window,'pointercancel');
      delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
      start(7);checks.freshTouch=joy.on&&joy.id===7&&joy.x>0;
      fire(window,'pointerup',1);checks.oldReleaseIgnored=joy.on&&joy.id===7;
      fire(window,'pointerup',7);checks.freshRelease=neutral();
      window.dispatchEvent(new Event('blur'));checks.pendingStyleCleared=idle();
      return checks;
    }''')
    print(browser.version, json.dumps(result, sort_keys=True))
    browser.close()
assert all(result.values()), 'Failed: '+', '.join(k for k,v in result.items() if not v)
print(f'PASS: {len(result)} browser joystick checks')
