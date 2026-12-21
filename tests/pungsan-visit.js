// node tests/run.js tests/pungsan-visit.js [screenshots]
// The public room preview uses the live controls without a campus simulation, save or online session.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
const gallery="gw-pungsan";
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    for(const touch of [false,true]){
      const page=await browser.newPage(touch?{viewport:{width:320,height:568},isMobile:true,hasTouch:true}:
        {viewport:{width:1230,height:760}});
      page.setDefaultTimeout(280000);
      const errors=[],requests=[];
      page.on("pageerror",e=>{console.log(e.message);errors.push(e.message);});
      page.on("console",m=>{if(m.type()==="error"||m.type()==="warning")console.log(m.text().slice(0,160));if(/THREE.WebGLProgram|\[rooms\]|Rooms spot/.test(m.text()))errors.push(m.text().slice(0,210));});
      page.on("request",req=>requests.push(new URL(req.url()).pathname));
      const url=new URL(touch?"interior.html":"index.html",base);
      url.search="?interior=100&server=off&gfx=low";
      const exit=new URL("index.html",base);exit.search=url.search;exit.searchParams.delete("interior");exit.searchParams.delete("floor");
      await page.route(exit.href,r=>r.fulfill({contentType:"text/html",body:"<body id=returned></body>"}));
      const has=key=>requests.filter(f=>f.endsWith("/room-"+key+".js")).length;
      const press=k=>page.keyboard.press(k);
      const use=()=>touch?page.locator("#rmUse").tap():press("e");
      const at=async id=>{
        await page.waitForFunction(id=>window.Rooms?.state().room===id&&Rooms.state().calls>0,id);
        const s=await page.evaluate(()=>({check:Rooms.check(),...Rooms.state()}));
        assert(!s.check.spawnBlocked);
        assert.deepEqual(s.check.unreachable,[]);
        assert(s.calls<240);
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
        console.log(key,label);
      };
      const start=await page.goto(url.href,{waitUntil:"commit"});
      assert(start.ok());assert.equal((await at(gallery)).x,2.1);
      assert.equal(has("pungsan"),1);
      const settle=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      const read=async text=>page.waitForFunction(t=>document.getElementById("rmNote").textContent.includes(t),text);
      await snap("foyer");
      await go(1,"rack","사운드 체크");await settle();await snap("rack");
      for(const msg of ["드럼으로 시작","베이스 합류","세 악기가 함께","연주 멈춤"]){
        await use();await read(msg);
        if(msg.includes("함께"))await snap("band");
      }
      await go(2,"drum","드럼 한 마디");await use();await read("드럼 한 마디 연주 중");await snap("drum");
      await go(3,"program","공연 안내");await settle();await snap("program");await use();await read("2015");
      await go(4,"exit","출구");await settle();await snap("return");
      assert.equal(await page.evaluate(()=>Rooms.state().room),gallery);
      // The preload scanner can emit cancelled requests while leaving index.html.
      assert(!requests.some(k=>/\/room-(atrium|lecture|museum)\.js$/.test(k)));
      if(touch)assert(!requests.some(k=>k.endsWith("/campus.json")));
      await use();await page.waitForSelector("#returned",{state:"attached"});
      assert.equal(page.url(),exit.href);assert.deepEqual(errors,[]);await page.close();
    }
    console.log("PASS: Pungsan Madang 100, mix, drum fill, programme, exit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
