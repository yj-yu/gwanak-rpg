// node tests/run.js tests/campus-map-fit.js
// Open a building from the actual map, then rotate with the card still open.
"use strict";
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
  try{
    const p=await browser.newPage({viewport:{width:728,height:464},hasTouch:true,isMobile:true,deviceScaleFactor:1});
    p.setDefaultTimeout(+(process.env.BOOT_TIMEOUT||480000));
    const url=new URL(process.argv[2]);
    url.search="?server=off&gfx=low&clife=1&lean=1";
    if(process.env.MAP_EN)url.searchParams.set("lang","en");
    await p.goto(url.href,{waitUntil:"commit"});
    await p.waitForFunction(()=>window.__g&&document.getElementById("loading").hidden);
    await p.locator("#roleGrid button[data-role=student]").tap();
    await p.waitForFunction(()=>window.__rpg?.started&&__rpg.role==="student"&&window.__ui);
    if(await p.locator("#card").isVisible())await p.keyboard.press("e");
    await p.locator("#mini").tap();
    await p.locator("#ui-search").fill("143");
    await p.locator("#ui-results button").first().tap();
    await p.locator("#ui-go").waitFor();
    await p.locator("#tx-go").waitFor();
    await p.locator("#ui-map .ui-sheet").evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
    const bad=[];
    for(const [width,height] of [[728,464],[720,540],[320,568],[568,320]]){
      await p.setViewportSize({width,height});
      await p.waitForFunction(w=>innerWidth===w,width);
      const clipped=await p.evaluate(async()=>{
        await new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(f)));
        return ["#ui-mapX","#ui-search","#ui-pick","#ui-go","#tx-go","#ui-close2",
          "#ui-mapc","#ui-me","#ui-zi","#ui-zo"].filter(id=>{
          const el=document.querySelector(id),r=el.getBoundingClientRect();
          return r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
            !el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        });
      });
      console.log(width,height,clipped);
      if(clipped.length)bad.push([width,height,clipped]);
      if(process.argv[3]&&process.argv[3]!==".")await p.screenshot({path:process.argv[3]+"/map-"+width+".png"});
    }
    assert.deepEqual(bad,[],"map controls must fit at the default text scale");
    const canvas=p.locator("#ui-mapc");
    await p.locator("#ui-search").fill("3");
    await p.locator("#ui-results button").first().waitFor();
    const pick=await p.locator("#ui-pick h3").textContent();
    for(let i=0;i<3;i++){
      await p.locator("#ui-mapX").tap();
      await p.locator("#ui-map").waitFor({state:"hidden"});
      assert.equal(await canvas.evaluate(c=>c.width*c.height),0);
      assert.equal(await p.locator("#ui-results button").count(),0);
      await p.locator("#mini").tap();
      await p.locator("#ui-mapX").waitFor();
      assert.equal(await p.locator("#ui-pick h3").textContent(),pick);
      assert.ok(await canvas.evaluate(c=>c.width>0&&c.height>0&&c.getContext("2d").getImageData(5,5,1,1).data[3]>0));
    }
    await p.locator("#ui-close2").tap();
    await p.locator("#ui-map").waitFor({state:"hidden"});
    assert.equal(await canvas.evaluate(c=>c.width*c.height),0);
    assert.equal(await p.evaluate(()=>__g.speed),1);
    console.log("map controls fit in both orientations");
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
