// node tests/run.js tests/roofwalktest.js [screenshots]
// Exercise the real renderer on an isolated floor, without advancing a player's clock.
"use strict";
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const base=new URL(process.argv[2]),dir=process.argv[3];
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1240,height:790},hasTouch:true});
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
      window.floorData={dong:"62-1",k:"library"};
    });
    const draw=async name=>{
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))));
      if(dir&&dir!=="."){
        fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,name+".png")});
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
      const s=await page.evaluate(()=>Rooms.state());
      console.log(id,s.calls,s.saved);
      assert.ok(s.calls<160&&s.saved>600);
      assert.deepEqual(await page.evaluate(()=>Rooms.check().unreachable),[]);
      return s.avatar;
    };
    const roof="gw-roofwalk",lounge="gw-studygarden",reading="gw-kwanjeong";
    const start=async floor=>assert.ok(await page.evaluate(f=>IndoorAccess.visit(floorData,false,null,f),floor));
    const press=key=>page.keyboard.press(key);
    await start(1);
    await at("gw-maru");
    assert.ok(await page.evaluate(()=>!Rooms.defs["gw-roofwalk"]&&!window.KwanjeongVista));
    await page.evaluate(()=>{
      const proto=THREE.Scene.prototype,old=proto.onAfterRender;
      proto.onAfterRender=function(renderer,scene,...rest){
        const result=old.call(this,renderer,scene,...rest);
        if(renderer.domElement.id!=="rooms-cv"||Rooms.state().room!=="gw-roofwalk")return result;
        proto.onAfterRender=old;
        const ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),origin=new THREE.Vector3();
        let supported=0;
        // Probe under the plant rooms as well as the gap visible from the rail.
        for(const z of [38,46,53,61,67,71]){
          for(let x=-25;x<59;x+=3.8){
            ray.set(origin.set(x,.02,z),down);
            const hit=ray.intersectObjects(scene.children,true)[0];
            if(hit&&hit.point.y>=-.06)supported++;
          }
        }
        window.roofProbes=supported;
        return result;
      };
    });
    await press("7");
    await at(roof);await draw("gate9");
    assert.equal(await page.evaluate(()=>window.roofProbes),138,"full library roof below the service rooms");
    await press("1");await action("잔디 길");
    await draw("lawn");await press("e");await action("끝내기");
    await draw("down-the-lawn");await press("e");await action("잔디 길");
    await press("2");await action("앉기");await press("e");
    await action("일어서기");await draw("rest");
    await press("e");await action("앉기");
    await press("3");await action("내려다보기");
    await draw("deck");await press("e");await action("끝내기");
    await page.evaluate(()=>{PlayKit.hour=()=>18.23;});
    await draw("view-dusk");
    await press("e");await press("4");await action("9번 문");
    await draw("return-to-gate");await press("e");await at(lounge);
    await press("4");await at(reading);
    await press("6");await at(roof);
    await press("5");await at(reading);
    await page.locator("#rmExit").click();
    const tapView=async name=>{
      await page.locator("#rmAngles").tap();
      const button=page.locator('[data-cam="'+name+'"]');
      await button.tap();
    };
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>{window.GFX={tier:"low"};PlayKit.hour=()=>12;});
    await start(2);await at(lounge);
    await tapView("roof");await at(roof);
    await tapView("bench");await action("앉기");await use.tap();
    await action("일어서기");await draw("mobile-seat");
    await use.tap();await action("앉기");
    await tapView("gate9");await action("9번 문");await use.tap();await at(lounge);
    await page.locator("#rmExit").tap();
    await page.setViewportSize({width:320,height:568});
    await start(5);await at(roof);await draw("small");
    await tapView("read");await at(reading);await tapView("roof");await at(roof);
    await page.locator("#rmExit").tap();
    assert.ok(await page.evaluate(()=>!Rooms.isOpen()&&!window.__indoor));
    assert.deepEqual(errors,[]);
    console.log("PASS: four floors, lawn, bench, six steps up and back, keyboard and touch");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
