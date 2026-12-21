// node tests/run.js tests/administration.js [screenshots]
// Enter the public lobby and walk to the ticket machine and the Commons.
// No save, online session, direct movement calls or camera overrides.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage(touch?{viewport:{width:320,height:568},isMobile:true,hasTouch:true}:
        {viewport:{width:1230,height:760}});
      page.setDefaultTimeout(230000);
      const errors=[],requests=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(/THREE.WebGLProgram|\[rooms\]|Rooms spot/.test(m.text()))errors.push(m.text().slice(0,210));});
      page.on("request",req=>requests.push(new URL(req.url()).pathname));
      const url=new URL(base);
      url.search="?interior=60&server=off&gfx=low";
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
        await page.screenshot({path:path.join(dir,(touch?"touch-":"key-")+key+".png")});
      };
      const go=async(n,key,label)=>{
        if(touch){
          await page.locator("#rmAngles").tap();
          await page.locator('[data-cam="'+key+'"]').tap();
        }else await press(String(n));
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
      await page.goto(url.href,{waitUntil:"commit"});
      const start=await at("gw-admin");
      assert.equal(start.x,-1.494);assert.equal(start.z,2.802);
      await page.waitForFunction(()=>Rooms.state().resident);
      await snap("lobby");
      const run=async note=>{
        await use();
        await page.waitForFunction(t=>document.getElementById("rmNote").innerText.includes(t),note);
      };
      await go(2,"ticket","번호표 뽑기");await run("A060");await snap("ticket");
      await go(1,"desk","방문 도장");await run("도장을 찍었어요");await snap("stamp");await run("도장이 찍힌");
      if(!touch){
        await go(7,"guide","산책길");await run("계단 광장");await snap("board");
        await go(5,"forum","회의실");await run("12인실");await snap("meeting");
      }
      await go(3,"seats","창가");await snap("windows");
      await go(4,"lecture","슬라이드");await snap("hall");
      await run("계단 광장");await snap("slide");await run("120명");await run("반대편");
      assert.equal(has("admin"),1);
      // The browser can speculate on main-page preloads while following the
      // redirect. Only resources loaded by the actual room belong to its budget.
      const world=await page.evaluate(()=>({
        active:!!(window.__g||window.__rpg||window.RPGSave),
        assets:performance.getEntriesByType("resource").map(r=>new URL(r.name).pathname)
          .filter(f=>/campus\.json|terrain\/|room-kwanjeong|net\.js/.test(f))
      }));
      assert.deepEqual(world,{active:false,assets:[]});
      await go(touch?8:6,touch?"gate":"entry","나가기");await snap("door");await use();await page.waitForSelector("#returned",{state:"attached"});
      assert.equal(page.url(),exit.href);assert.deepEqual(errors,[]);await page.close();
    }
    console.log("PASS public lobby, ticket, stamp, meeting, lounge, lecture and both doors");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
