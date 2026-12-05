"""Actual browser keyboard regression, isolated from game boot and player data.
Run: CHROMIUM_PATH=/usr/bin/chromium python tests/walk-keyboard-browser.py
"""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

html = (Path(__file__).resolve().parents[1] / "index.html").read_text(encoding="utf-8")
source = html[html.index("const keys={};"):html.index("let camYaw=")]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH") or None,
                                args=["--no-sandbox"])
    page = browser.new_page()
    page.set_content('<input id="field">')
    page.evaluate("""s=>{window.keysFixture=new Function('SM',s+';return keys;')({on:false});}""", source)
    result = page.evaluate("""()=>{
      const keys=keysFixture, fire=(type,key,target=window)=>target.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
      const result={},idle=()=>!keys.w&&!keys.arrowup&&!keys.shift&&!keys.d;
      fire('keydown','w');fire('keydown','Shift');result.walkAndRun=keys.w&&keys.shift;
      fire('keyup','w');fire('keyup','Shift');result.normalRelease=idle();
      fire('keydown','ArrowUp');fire('keydown','Shift');window.dispatchEvent(new Event('blur'));result.blurClears=idle();
      fire('keyup','ArrowUp');fire('keyup','Shift');
      fire('keydown','d');fire('keydown','Shift');Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));result.hiddenClears=idle();
      fire('keyup','d');fire('keyup','Shift');delete document.hidden;
      fire('keydown','w');result.freshKey=keys.w;fire('keyup','w');result.freshRelease=idle();
      fire('keydown','w',document.querySelector('input'));result.inputIgnored=idle();
      return result;
    }""")
    print(browser.version,json.dumps(result,sort_keys=True))
    browser.close()
assert all(result.values()), "Failed: "+", ".join(k for k,v in result.items() if not v)
print(f"PASS: {len(result)} browser walking keyboard checks")
