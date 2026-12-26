// node tests/run.js tests/cafeteriatest.js [screenshots]
// Exercise the real renderer on an isolated floor, without advancing a player's clock.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    async function visit(mobile){
      const viewport=mobile?{width:390,height:844}:{width:1100,height:700};
      const page=await browser.newPage({viewport,hasTouch:mobile});
      page.setDefaultTimeout(120000);
      const errors=[];
      page.on("pageerror",e=>errors.push(e.message));
      page.on("console",m=>{if(m.type()==="error"||/THREE.WebGLProgram|\[rooms\]|Rooms spot/.test(m.text()))errors.push(m.text().slice(0,512));});
      const url=new URL("test-room.html?server=off",base);
      await page.route(url.href,r=>r.fulfill({contentType:"text/html",body:'<!doctype html><meta charset=utf-8><style>body{font-family:sans-serif}</style><body></body>'}));
      await page.goto(url.href);
      for(const src of ["three.min.js","play-kit.js","indoor-access.js","rooms.js"])await page.addScriptTag({url:new URL(src,base).href});
      await page.evaluate(()=>{
        window.__g={P:{},toast:console.warn};
        PlayKit.hour=()=>12;PlayKit.rain=()=>false;
        window.floorData={dong:"63",k:"food"};
      });
      const draw=async name=>{
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
        if(dir&&dir!=="."){
          fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,(mobile?"touch-":"keys-")+name+".png")});
        }
      };
      const use=page.locator("#rmUse");
      const action=async term=>{
        await page.waitForFunction(t=>{
          const b=document.getElementById("rmUse");
          return !b.hidden&&b.textContent.includes(t)&&document.getElementById("rmStop").hidden;
        },term);
      };
      const at=async id=>{
        await page.waitForFunction(id=>Rooms.state().room===id&&Rooms.state().calls>0,id);
        const s=await page.evaluate(()=>({...Rooms.state(),parts:Rooms.live().look?.parts.length||0}));
        console.log(id,s.calls,s.parts);
        // Tables, chairs and serving lines are kit parts, one draw per family.
        assert.ok(s.calls<80&&s.parts>800);
        assert.deepEqual(await page.evaluate(()=>Rooms.check().unreachable),[]);
        return s.avatar;
      };
      const key=k=>page.keyboard.press(k);
      const go=async (cmd,target)=>{
        if(mobile){
          await page.locator("#rmAngles").tap();
          await page.locator('[data-cam="'+cmd+'"]').tap();
        }else await key(String(["","hall","tray","menu","gimbap","seat","return","wing"].indexOf(cmd)));
        await action(target);
        const ok=await use.evaluate(b=>{
          const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
          return b===document.elementFromPoint(x,y)&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;
        });
        assert.ok(ok,"visible action for "+cmd);
        return page.evaluate(()=>Rooms.state().avatar);
      };
      const fire=async pattern=>{
        if(mobile)await use.tap();
        else await key("e");
        assert.match(await page.locator("#rmNote").textContent(),pattern);
      };
      const enter=async ()=>{
        assert.ok(await page.evaluate(()=>IndoorAccess.visit(floorData,false,null,1)));
        return at("gw-dining");
      };
      const start=await enter();
      await draw("first");
      if(!mobile){
        await key("1");await draw("hall");
        await key("7");await draw("side");
        await key("2");await page.locator("#rmStop").waitFor({state:"visible"});
        await key("e");await page.locator("#rmStop").waitFor({state:"hidden"});
      }
      const station=await go("tray","식판 받기");
      assert(Math.hypot(start.x-station.x,start.z-station.z)>16);
      await draw("tray");await fire(/비빔밥.*김밥/);
      await go(mobile?"gimbap":"menu",mobile?"김밥":"비빔밥");
      await fire(/63번/);
      if(mobile)await page.setViewportSize({width:320,height:568});
      await go("seat","63번");await draw("meal");
      await fire(mobile?/김밥과 따뜻한/:/고추장/);
      await draw("dishes");await go("return","식기 반납");
      await fire(/잘 먹었습니다/);
      const close=async ()=>{
        if(mobile)await page.locator("#rmExit").tap();else await key("Escape");
        await page.waitForFunction(()=>!Rooms.isOpen()&&!window.__indoor);
      };
      await close();
      await enter();
      await go("seat","63번");await fire(/먼저 식판/);
      await close();
      assert.deepEqual(errors,[]);
      await page.close();
    }
    await visit(false);await visit(true);
    console.log("PASS Student Center 63, keyboard and touch, bibimbap and gimbap, dishes, exit and fresh visit");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
