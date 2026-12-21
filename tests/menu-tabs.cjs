// node tests/run.js tests/menu-tabs.cjs
// Check the whole touch target, including the scrollable tab strip and the close button.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const out=process.argv[3]||'.';
async function bounds(p){
  return p.evaluate(()=>{
    const box=selector=>document.querySelector(selector).getBoundingClientRect();
    const tabs=box('#gm-menu .gm-tabs'),header=box('#gm-menu .gm-head'),page=box('#gm-menu .gm-page');
    const tap=selector=>{
      const b=box(selector);
      const el=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      return el?.closest('button')?.id||el?.className||'';
    };
    const x=box('#gm-x'),book=box('#gm-menu .book');
    return {
      fits:x.right<=innerWidth+1&&x.left>=-1&&x.bottom<=innerHeight+1&&x.top>=-1&&book.right<=innerWidth+1&&book.left>=-1&&book.bottom<=innerHeight+1,
      tabs:[tabs.x,tabs.y,tabs.width,tabs.height].map(Math.round),
      page:[page.x,page.y,page.width,page.height].map(Math.round),
      separate:tabs.bottom<=header.top+1||tabs.right<=header.left+1,
      journey:tap('#gmt-journey'),close:tap('#gm-x')
    };
  });
}
async function exercise(browser,lang){
  const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(+process.env.TAP_TIMEOUT||90000);
  await p.goto(process.argv[2]+'?server=off&role=student&tut=0&gfx=low&lang='+lang,{waitUntil:'commit'});
  await p.waitForFunction(()=>window.__g&&window.__rpg?.started&&document.querySelector('#loading').hidden,
    null,{timeout:+process.env.BOOT_TIMEOUT||420000});
  for(let n=0;n<4&&await p.locator('#card').isVisible();n++)await p.locator('#cacts button.pri').first().tap();
  assert.equal(await p.evaluate(()=>I18N.lang),lang);
  for(const [width,height] of [[390,844],[320,568],[844,390]]){
    await p.setViewportSize({width,height});
    await p.locator('#hx-menu').tap();
    const journey=p.locator('#gmt-journey');
    await p.waitForFunction(()=>document.querySelector('#gm-menu .book')?.getAnimations().every(a=>a.playState!=='running'));
    await journey.scrollIntoViewIfNeeded();
    const b=await bounds(p);
    console.log('menu',lang,width,JSON.stringify(b));
    await p.screenshot({path:path.join(out,'menu-'+lang+'-'+width+'.png')});
    assert.ok(b.separate&&b.tabs[3]>=32&&b.page[3]>100,'the tab strip needs its own row or column');
    assert.ok(b.fits,'the menu and its close button must stay in the viewport');
    assert.equal(b.journey,'gmt-journey');
    assert.equal(b.close,'gm-x');
    await journey.tap();
    await p.locator('#gm-body .cl-tiers li').first().waitFor();
    assert.equal(await journey.getAttribute('aria-selected'),'true');
    await p.locator('#gm-body [data-t=album]').tap();
    await p.locator('#gm-body .cl-st').first().waitFor();
    await p.locator('#gmt-char').tap();
    assert.equal(await p.locator('#gmt-char').getAttribute('aria-selected'),'true');
    const wide=await p.evaluate(()=>{
      const st=document.documentElement.style,k='--font-scale',old=st.getPropertyValue(k);
      try{
        st.setProperty(k,'1.3');
        const x=document.getElementById('gm-x').getBoundingClientRect();
        return x.left>=-1&&x.right<=innerWidth+1&&x.bottom<=innerHeight+1&&x.top>=-1&&
          document.elementFromPoint(x.x+x.width/2,x.y+x.height/2)?.closest('button')?.id==='gm-x';
      }finally{if(old)st.setProperty(k,old);else st.removeProperty(k);}
    });
    assert.ok(wide,'large text must keep the close button on screen');
    await p.locator('#gm-x').tap();
    await p.locator('#gm-menu').waitFor({state:'hidden'});
  }
  assert.deepEqual(errors,[]);
  await c.close();
}
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    for(const lang of ['en','ko'])await exercise(browser,lang);
    console.log('PASS touch menu tabs, Journey, album and close in both languages');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
