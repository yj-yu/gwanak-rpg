// node tests/run.js tests/snupi-layout.js
// Exercise the room overlay against the game's touch styles, without loading the campus.
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict"),fs=require("node:fs");
const css=fs.readFileSync(require.resolve("../index.html"),"utf8").match(/<style>([\s\S]*?)<\/style>/)[1];
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:360,height:720},hasTouch:true,isMobile:true});
    const errors=[];
    p.on("pageerror",e=>errors.push(e.message));
    await p.route("**/snupi-check.html",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:
      '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style>'+
      '<body class="phone touch"><script src="three.min.js"></script><script src="play-kit.js"></script><script src="snupi-lab.js"></script>'}));
    await p.goto(new URL("snupi-check.html",process.argv[2]).href);
    assert(await p.evaluate(()=>SnupiLab.open("512","day")));
    const tap=selector=>p.locator(selector).tap();
    const exit=await p.locator("#snExit").boundingBox();
    await tap("#snHide");
    await p.touchscreen.tap(exit.x+exit.width/2,exit.y+exit.height/2);
    assert(await p.evaluate(()=>SnupiLab.isOpen()&&SnupiLab.state().hideUI),"hidden Exit intercepted a tap");
    await tap("#snUnhide");
    for(const [width,height] of [[360,720],[320,568],[568,320],[960,720]]){
      await p.setViewportSize({width,height});
      for(const room of ["512","hall"]){
        await tap('[data-rm="'+room+'"]');
        const result=await p.evaluate(()=>{
          const top=document.querySelector(".sn-top").getBoundingClientRect();
          const bot=document.querySelector(".sn-bot .sn-pill").getBoundingClientRect();
          const buttons=Array.from(document.querySelectorAll("#snupi-ov .sn-pill button"));
          const missed=buttons.filter(b=>{
            const {x,y,width:w,height:h}=b.getBoundingClientRect();
            return x<0||y<0||x+w>innerWidth||y+h>innerHeight||document.elementFromPoint(x+w/2,y+h/2)!==b;
          });
          return [SnupiLab.state().room,buttons.length,missed.map(b=>b.textContent),top.bottom<bot.top,
            document.elementFromPoint(innerWidth/2,innerHeight/2).id];
        });
        assert.deepEqual(result,[room,14,[],true,"snupi-cv"],width+" x "+height+" "+room);
      }
    }
    const screen=await p.locator('[data-cam="screen"]').elementHandle();
    await tap('[data-md="night"]');
    await tap("#snView");
    assert(await screen.evaluate(b=>b.isConnected),"mood and view changes rebuilt the camera buttons");
    await screen.tap();
    await p.keyboard.press("h");
    assert(await p.evaluate(()=>SnupiLab.state().hideUI));
    await p.keyboard.press("h");
    await tap("#snExit");
    assert(!(await p.evaluate(()=>SnupiLab.isOpen())));
    assert.deepEqual(errors,[]);
    console.log("PASS room layout, touch and photo mode");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
