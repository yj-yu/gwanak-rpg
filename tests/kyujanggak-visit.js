// node tests/run.js tests/kyujanggak-visit.js [screenshots]
// The public room preview uses the live controls without a campus simulation, save or online session.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
const gallery="gw-kyujanggak";
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage(touch?{viewport:{width:320,height:568},isMobile:true,hasTouch:true}:
        {viewport:{width:1230,height:760}});
      page.setDefaultTimeout(280000);
      const errors=[],requests=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(/THREE.WebGLProgram|\[rooms\]|Rooms spot/.test(m.text()))errors.push(m.text().slice(0,210));});
      page.on("request",req=>requests.push(new URL(req.url()).pathname));
      const url=new URL(base);
      url.search="?interior=103&server=off&gfx=low";
      const exit=new URL(url);exit.searchParams.delete("interior");exit.searchParams.delete("floor");
      await page.route(exit.href,r=>r.fulfill({contentType:"text/html",body:"<body id=returned></body>"}));
      const has=key=>requests.filter(f=>f.endsWith("/room-"+key+".js")).length;
      const press=k=>page.keyboard.press(k);
      const use=()=>touch?page.locator("#rmUse").tap():press("e");
      const at=async id=>{
        await page.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().calls>0,id);
        const s=await page.evaluate(()=>({check:Rooms.check(),...Rooms.state()}));
        assert(!s.check.spawnBlocked);
        assert.deepEqual(s.check.unreachable,[]);
        assert(s.calls<164);
        console.log(touch?"tap":"keyboard",id,s.avatar,s.calls);
        return s.avatar;
      };
      const snap=async key=>{
        if(!dir||dir===".")return;
        fs.mkdirSync(dir,{recursive:true});
        // Motion is still playing for a few frames after the book opens.
        if(["folio","stamped","screen","rotated"].includes(key)){
          await page.waitForFunction(()=>!document.getElementById("rmNote").classList.contains("show"));
          await page.evaluate(async()=>{
            for(let i=0;i<9;i++)await new Promise(requestAnimationFrame);
          });
        }
        await page.screenshot({path:path.join(dir,(touch?"touch-":"key-")+key+".png")});
      };
      const choose=async(n,key)=>{
        if(touch){
          await page.locator("#rmAngles").tap();
          await page.locator('[data-cam="'+key+'"]').tap();
        }else await press(String(n));
      };
      const go=async(n,key,label)=>{
        await choose(n,key);
        await page.waitForFunction(t=>{
          const b=document.getElementById("rmUse");
          return !b.hidden&&b.textContent.includes(t)&&document.getElementById("rmStop").hidden;
        },label);
        const result=await page.locator("#rmUse").evaluate(b=>{
          const a=b.getBoundingClientRect();
          return [a.left>=0&&a.right<=innerWidth+.5&&a.bottom<=innerHeight+.5,
            b.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2))];
        });
        assert.deepEqual(result,[true,true],key+" usable");
        console.log(key,label);
      };
      const start=await page.goto(url.href,{waitUntil:"commit"});
      assert(start.ok());assert.equal((await at(gallery)).x,-24.42);
      assert.equal(has("kyujanggak"),1);
      const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      const read=async text=>page.waitForFunction(t=>document.getElementById("rmNote").textContent.includes(t),text);
      await snap("foyer");
      if(!touch){
        await press("e");await settle();assert.equal(await page.evaluate(()=>Rooms.state().room),gallery);
      }
      // A close-up used to activate the item at the walker's feet or do nothing.
      await choose(1,"book");await use();await read("나뭇잎이");await settle();await snap("folio");
      if(touch){
        await page.setViewportSize({width:568,height:320});
        await settle();await snap("rotated");
        await page.locator("#rmAngles").tap();
        const count=await page.locator("#rmCams").evaluate(menu=>Array.from(menu.children).filter(b=>{
          const r=b.getBoundingClientRect();
          return r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&
            b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }).length);
        assert.equal(count,7);
        await page.locator("#rmAngles").tap();
        await page.setViewportSize({width:320,height:568});await settle();
      }
      await choose(2,"art");await use();await read("푸른빛");await settle();await snap("screen");
      await go(5,"read","그림책 넘기기");await settle();await snap("desk");
      await use();await read("눈을 이고");
      await go(6,"stamp","기념 도장");await settle();await snap("seal");
      await use();await read("찍었어요");await settle();await snap("stamped");
      await choose(4,"turn");await read("금실처럼");
      await go(7,"entrance","전시실 나가기");await snap("return");
      assert.equal(await page.evaluate(()=>Rooms.state().room),gallery);
      await use();await page.waitForSelector("#returned",{state:"attached"});
      assert.equal(page.url(),exit.href);assert.deepEqual(errors,[]);await page.close();
    }
    console.log("PASS: 103 B1 entry, gallery, illustrated pages, lighting, stamp, exit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
