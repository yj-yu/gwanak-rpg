// node tests/run.js tests/museum-visit.js [screenshots]
// The public room preview uses the live controls without a campus simulation, save or online session.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
const gallery="gw-museum";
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
      url.search="?interior=70&server=off&gfx=low";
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
        // Motion is still playing for a few frames as the jar turns.
        if(["jar","completed","rotated","sash","screen","screen-wide","workbench","celadon","ceramics"].includes(key)){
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
      assert(start.ok());assert.equal((await at(gallery)).x,-20);
      assert.equal(has("museum"),1);
      const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      const read=async text=>page.waitForFunction(t=>document.getElementById("rmNote").textContent.includes(t),text);
      await snap("foyer");
      if(!touch){
        await press("e");await settle();assert.equal(await page.evaluate(()=>Rooms.state().room),gallery);
      }
      // Approach in the public first-person mode, with no room API teleport.
      await page.keyboard.down("w");
      try{await page.waitForFunction(()=>Rooms.state().avatar.z<6.32);}
      finally{await page.keyboard.up("w");}
      const map=page.locator("#rmInspect");
      const byDesk=await page.evaluate(()=>Rooms.state().avatar);
      assert(byDesk.z>5.1&&Math.abs(byDesk.x+19.46)<.4);
      await page.waitForFunction(()=>document.getElementById("rmUse").textContent.includes("1층 안내도"));
      await snap("counter");
      await use();await map.waitFor();await settle();
      assert.deepEqual(await map.evaluate(a=>[a.width,a.height]),[780,960]);
      assert.equal(await page.evaluate(()=>Rooms.state().calls),0);
      await snap("guide");
      if(touch){
        await page.setViewportSize({width:568,height:320});
        await settle();await snap("guide-wide");
        await use();await map.waitFor({state:"detached"});
        await page.setViewportSize({width:320,height:568});await settle();
      }else{
        await use();await map.waitFor({state:"detached"});
      }
      await page.waitForFunction(()=>Rooms.state().calls>0);
      assert.deepEqual(await page.evaluate(()=>Rooms.state().avatar),byDesk);
      // A close-up used to activate the item at the walker's feet or do nothing.
      await choose(1,"jar");await use();await read("푸른 꽃가지");await settle();await snap("jar");
      if(touch){
        await page.setViewportSize({width:568,height:320});
        await settle();await snap("rotated");
        await page.locator("#rmAngles").tap();
        const count=await page.locator("#rmCams").evaluate(menu=>Array.from(menu.children).filter(b=>{
          const r=b.getBoundingClientRect();
          return r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&
            b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
        }).length);
        assert.equal(count,8);
        await page.locator("#rmAngles").tap();
        await page.setViewportSize({width:320,height:568});await settle();
      }
      await choose(2,"bench");await use();await read("비취색");await snap("celadon");
      await choose(3,"studio");await use();await read("첫 조각");await snap("workbench");
      await go(6,"painting","꽃 병풍");await use();await read("여섯 폭");await snap("screen");
      const expectUse=t=>page.waitForFunction(t=>document.getElementById("rmUse").textContent.includes(t),t);
      await expectUse("가까이 보기");
      if(touch){
        await page.setViewportSize({width:568,height:320});
        await settle();await snap("screen-wide");
        await page.setViewportSize({width:320,height:568});await settle();
      }
      await use();await expectUse("꽃 병풍");
      await go(7,"folk","한복 살펴보기");
      const lines=await page.locator("#rmUse").evaluate(button=>{
        const r=document.createRange();r.selectNodeContents(button);return r.getClientRects().length;
      });
      assert.equal(lines,1,"costume button text fits one line");
      await use();await read("옷고름");await snap("sash");
      await go(4,"ceramics","달항아리 돌리기");await use();await read("푸른 꽃가지");await snap("ceramics");
      await go(5,"table","토기 조각");await use();await read("마지막 조각");
      await use();await read("완성했어요");
      await use();await read("이음새");await snap("completed");
      await go(8,"outside","박물관 나가기");await snap("return");
      assert.equal(await page.evaluate(()=>Rooms.state().room),gallery);
      await use();await page.waitForSelector("#returned",{state:"attached"});
      assert.equal(page.url(),exit.href);assert.deepEqual(errors,[]);await page.close();
    }
    console.log("PASS: Museum 70 foyer, three galleries, jar and restoration, exit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
