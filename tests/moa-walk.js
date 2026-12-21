// node tests/run.js tests/moa-walk.js [screenshots]
// The public room preview uses the live controls without a campus simulation, save or online session.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
const foyer="gw-moalobby",gallery="gw-moa",upper="gw-moalight";
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage(touch?{viewport:{width:320,height:568},isMobile:true,hasTouch:true}:
        {viewport:{width:1230,height:760}});
      page.setDefaultTimeout(315000);
      const errors=[],requests=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(/THREE.WebGLProgram|\[rooms\]|Rooms spot/.test(m.text()))errors.push(m.text().slice(0,210));});
      page.on("request",req=>requests.push(new URL(req.url()).pathname));
      const url=new URL(base);
      url.search="?interior=151&floor=1&server=off&gfx=low";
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
        if(touch&&["climb","doors","down","ring","tiers"].includes(key)){
          const lines=await page.locator("#rmUse").evaluate(b=>{
            const r=document.createRange();r.selectNodeContents(b);
            return new Set(Array.from(r.getClientRects(),x=>x.top)).size;
          });
          assert.equal(lines,1,key+" door fits the screen");
        }
        console.log(key,label);
      };
      const start=await page.goto(url.href,{waitUntil:"commit"});
      assert(start.ok());assert.equal((await at(foyer)).x,8.17);await snap("foyer");
      const read=async text=>page.waitForFunction(t=>document.getElementById("rmNote").textContent.includes(t),text);
      const near=(a,x,z)=>assert(Math.hypot(a.x-x,a.z-z)<.04,JSON.stringify([a,x,z]));
      await go(1,"climb","2층 조각");await snap("stairs");
      await use();near(await at(gallery),15.05,6.68);await snap("second");
      await choose(2,"colour");await read("청록빛");
      console.log("palette at 2F");await go(5,"tiers","스크린");await snap("lecture");
      await use();await read("해 질 녘");
      await go(6,"climb","3층 빛");await snap("landing");
      await use();near(await at(upper),28.97,8.593);
      if(touch){
        await page.setViewportSize({width:568,height:320});
        await page.locator("#rmAngles").tap();
        const controls=await page.locator("#rmCams").evaluate(menu=>{
          const visible=Array.from(menu.children).filter(b=>{
            const r=b.getBoundingClientRect();
            return r.left>=0&&r.top>=0&&r.bottom<=innerHeight&&r.right<=innerWidth&&
              b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
          });
          return [visible.length,menu.scrollHeight<=menu.clientHeight+1];
        });
        assert.deepEqual(controls,[8,true],"every shortcut fits in landscape");
        await snap("landscape");
        await page.locator("#rmAngles").tap();
        await page.setViewportSize({width:320,height:568});
      }
      await go(5,"ring","정문");await snap("art");
      await use();
      await page.waitForFunction(()=>document.querySelector('[data-cam="focus"]').getAttribute("aria-pressed")==="true");
      await snap("aligned");
      await choose(2,"colour");await read("보랏빛");
      await choose(3,"motion");await read("멈춘");
      await go(6,"down","2층 조각");
      await use();near(await at(gallery),28.12,7.21);
      await go(8,"down","1층 중앙홀");
      await use();near(await at(foyer),-5.55,7.05);
      await snap("return");
      await choose(2,"second");near(await at(gallery),29.42,-4.224);
      await choose(4,"lift");near(await at(upper),5.768,-6.13);
      await choose(2,"colour");await read("노을빛");
      await choose(7,"home");near(await at(foyer),8.51,-3.98);
      assert.equal(has("moa"),1);
      const world=await page.evaluate(()=>({
        active:!!(window.__g||window.__rpg||window.RPGSave),
        assets:performance.getEntriesByType("resource").map(r=>new URL(r.name).pathname)
          .filter(f=>/campus\.json|terrain\/|room-kwanjeong|net\.js/.test(f))
      }));
      assert.deepEqual(world,{active:false,assets:[]});
      await go(4,"doors","미술관 나가기");await use();await page.waitForSelector("#returned",{state:"attached"});
      assert.equal(page.url(),exit.href);assert.deepEqual(errors,[]);await page.close();
    }
    console.log("PASS: MoA 1F entrance, both flights, lecture hall, hidden gate, lift and exit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
