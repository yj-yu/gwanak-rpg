// node tests/run.js tests/library-passage.js [screenshots]
// Start from both public library links. Walk and use the displayed door.
// No save, online session, direct movement calls or camera overrides.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
const wing="gw-studygarden",main="gw-heritage",reading="gw-library";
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
      url.search=touch?"?interior=62&floor=4&server=off&gfx=low":"?interior=62-1&floor=2&server=off&gfx=low";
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
        if(touch&&["lobby","stack","heritage","gate"].includes(key)){
          const lines=await page.locator("#rmUse").evaluate(b=>{
            const r=document.createRange();r.selectNodeContents(b);
            return new Set(Array.from(r.getClientRects(),x=>x.top)).size;
          });
          assert.equal(lines,1,key+" door fits the screen");
        }
        console.log(key,label);
      };
      await page.goto(url.href,{waitUntil:"commit"});
      await at(touch?main:wing);
      assert.equal(has("heritage"),Number(touch));
      assert.equal(has("studygarden"),Number(!touch));
      assert.equal(has("library"),0);
      if(!touch){
        await go(8,"heritage","본관 4층");await snap("passage");await use();
        const a=await at(main);assert(a.z<-2);
        await snap("entry");
        await go(1,"case","보이는 수장고");await snap("stacks");await use();
        await press("4");await snap("glass");await press("e");
        await go(2,"desk","박완서");await snap("study");await use();
      }
      await go(3,"drawing","단면");await snap("together");await use();
      await page.waitForFunction(()=>document.getElementById("rmNote").textContent.includes("1975"));
      await snap("original");
      await go(5,"lobby","관정관");await snap("lobby");await use();
      const a=await at(wing);assert(a.z<6.83&&a.z>6.61);
      await snap("back");
      await go(8,"heritage","본관 4층");if(touch)await snap("passage");await use();await at(main);
      if(touch){
        await go(1,"case","보이는 수장고");await snap("stacks");
        await go(6,"stack","본관 열람실");await snap("reading");await use();await at(reading);
        await go(4,"heritage","4층 전시");await snap("exhibit");await use();await at(main);
      }
      await go(3,"drawing","단면");await use();
      await page.waitForFunction(()=>document.getElementById("rmNote").textContent.includes("같은 높이"));
      assert.equal(has("studygarden"),1);assert.equal(has("heritage"),1);
      assert.equal(has("library"),Number(touch));
      // The browser can speculate on main-page preloads while following the
      // redirect. Only resources loaded by the actual room belong to its budget.
      const world=await page.evaluate(()=>({
        active:!!(window.__g||window.__rpg||window.RPGSave),
        assets:performance.getEntriesByType("resource").map(r=>new URL(r.name).pathname)
          .filter(f=>/campus\.json|terrain\/|room-kwanjeong|net\.js/.test(f))
      }));
      assert.deepEqual(world,{active:false,assets:[]});
      await go(7,"gate","밖으로");await use();await page.waitForSelector("#returned",{state:"attached"});
      assert.equal(page.url(),exit.href);assert.deepEqual(errors,[]);await page.close();
    }
    console.log("PASS: Main Library 4F, Kwanjeong 2F, reading room, interactive section, round trip and exit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
