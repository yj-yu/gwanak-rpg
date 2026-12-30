// node tests/run.js tests/mobile-context.js
// Real WebGL, IndexedDB and Three attributes in a separate mobile profile.
// Exercise the same loss guard as the game, including the no-storage case.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const code=fs.readFileSync("perf.js","utf8"),i=code.indexOf("function emergencySave()"),j=code.indexOf("if(!guardWebGLContext()",i);
  assert(i>=0&&j>i);
  try{
    for(const mode of ["disk","offline","reconnect","retry"]){
      const disk=mode!=="offline";
      const page=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true});
      const errors=[];let pages=0;
      page.on("pageerror",e=>errors.push(e.message));
      page.on("framenavigated",f=>{if(f===page.mainFrame())pages++;});
      page.on("console",m=>{if(/INVALID_|wrong context|WebGLProgram/.test(m.text()))errors.push(m.text().slice(0,130));});
      await page.route("**/phone-local.html*",r=>r.fulfill({contentType:"text/html",body:"<canvas id=c></canvas>"}));
      await page.goto(new URL("phone-local.html?server=off&diet=canvas,geo",process.argv[2]).href);
      await page.addScriptTag({path:path.resolve("three.min.js")});
      await page.evaluate(enabled=>{
        Object.defineProperty(navigator,"deviceMemory",{get:()=>2});
        if(!enabled)Object.defineProperty(window,"indexedDB",{get:()=>undefined});
        window.__isMobile=window.__lean=true;window.__saved=0;
        window.RPGSave={save:()=>++window.__saved};
        const open=IDBFactory.prototype.open,read=IDBObjectStore.prototype.get;
        window.__opens=0;
        IDBFactory.prototype.open=function(...args){
          const q=open.apply(this,args);
          if(args[0]==="gwanak-geo")q.addEventListener("success",()=>{window.__db=q.result;window.__opens++;});
          return q;
        };
        IDBObjectStore.prototype.get=function(k){return read.call(this,window.__blocked?"test-key-missing":k);};
        const write=IDBObjectStore.prototype.put;
        window.__size=0;
        IDBObjectStore.prototype.put=function(v,...args){
          if(this.name==="g")window.__size=Math.max(window.__size,v.buffer?.byteLength||0);
          return write.call(this,v,...args);
        };
      },disk);
      await page.addScriptTag({content:code.slice(i,j)+"\nguardWebGLContext();"});
      await page.evaluate(()=>{
        const r=new THREE.WebGLRenderer({canvas:document.getElementById("c")});
        r.setSize(180,180);
        const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,15);
        camera.position.z=3;
        window.__g={renderer:r,camera,scene:new THREE.Scene(),P:{x:0,z:0}};
      });
      await page.addScriptTag({path:path.resolve("mem-diet.js")});
      await page.waitForFunction(()=>window.TexPack&&window.MemDiet&&!MemDiet.off,null,{timeout:20000});
      const check=await page.evaluate(async({enabled,mode})=>{
        const {renderer:r,camera,scene}=__g,gl=r.getContext(),c=r.domElement;
        const canvas=document.createElement("canvas");canvas.width=canvas.height=512;
        const ctx=canvas.getContext("2d");ctx.fillStyle="#d23319";ctx.fillRect(0,0,512,256);
        ctx.fillStyle="#357b96";ctx.fillRect(0,256,512,256);
        const geom=new THREE.PlaneGeometry(2,2),t=new THREE.CanvasTexture(canvas);
        const a=new THREE.BufferAttribute(new Float32Array(360080),1);
        a.array[2]=1.5;a.array[134763]=21;a.array[360079]=.25;
        geom.setAttribute("survey",a);
        scene.add(new THREE.Mesh(geom,new THREE.MeshBasicMaterial({map:t})));
        const frame=()=>new Promise(r=>requestAnimationFrame(r));
        const paint=()=>{
          r.render(scene,camera);
          const pixels=new Uint8Array(8);
          gl.readPixels(40,30,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels,0);
          gl.readPixels(40,150,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels,4);
          return Array.from(pixels);
        };
        const spare=document.createElement("canvas");
        spare.width=512;spare.height=384;
        const brush=spare.getContext("2d");
        brush.fillStyle="#78485d";brush.fillRect(0,0,512,384);
        brush.translate(2,7);
        const before=paint(),until=performance.now()+12000;
        while(enabled&&!MemDiet.stats().vault.ready&&performance.now()<until)await frame();
        MemDiet.adopt(geom,{survey(){throw Error("retired geometry buffer");}});
        const until2=performance.now()+14000;
        while(enabled&&(!MemDiet.slim(a)||!MemDiet._.held.has(canvas)||!MemDiet._.held.has(spare))&&performance.now()<until2)await frame();
        if(!enabled)await new Promise(done=>setTimeout(done,7300));
        const start=MemDiet.stats(),safe=MemDiet.restores,held=MemDiet._.held.has(canvas);
        const slim=MemDiet._.slim.get(a);
        const info={safe,held,sketch:MemDiet._.held.has(spare),packed:start.pack?.kind,slim:!!slim,saved:0,before,maxBytes:window.__size,vault:start.vault};
        if(!safe||enabled&&(!held||!slim))return info;
        // The same geometry can reuse its key. A thawed picture cannot.
        const keys=()=>new Promise((resolve,reject)=>{
          const q=window.__db.transaction("g").objectStore("g").getAllKeys();
          q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);
        });
        const prior=enabled?await keys():[],picture=k=>k.includes("/t");
        const other=(Date.now()-30000)+"-12/t1/0";
        if(enabled)window.__db.transaction("g","readwrite").objectStore("g").put(new Uint8Array(1),other);
        let blocked;
        if(mode==="retry")c.addEventListener("gwrestoreblocked",()=>{blocked=keys();},{once:true});
        if(slim)slim.ref={deref:()=>undefined};
        if(mode==="reconnect"){
          // Keep the data, invalidate just the connection as a mobile OS can.
          window.__db.close();window.__db.dispatchEvent(new Event("close"));
        }
        if(mode==="retry")window.__blocked=true;
        let retried=false;
        c.addEventListener("gwrestoreblocked",()=>{
          const dialog=document.querySelector("#gw-restore[open]");
          if(!dialog||mode!=="retry"||retried)return;
          const b=dialog.querySelector("button"),rect=b.getBoundingClientRect();
          if(rect.width<44||rect.height<44||rect.left<0||rect.right>innerWidth||rect.bottom>innerHeight)return;
          retried=true;window.__blocked=false;
          setTimeout(()=>b.click(),1700);
        });
        const ext=gl.getExtension("WEBGL_lose_context");
        await new Promise((done,reject)=>{
          const timer=setTimeout(()=>reject(Error("no context restore")),18000);
          c.addEventListener("webglcontextlost",()=>setTimeout(()=>ext.restoreContext(),140),{once:true});
          c.addEventListener("webglcontextrestored",()=>{clearTimeout(timer);done();},{once:true});
          ext.loseContext();
        });
        await new Promise(done=>setTimeout(done,1660));
        const after=paint(),pix=ctx.getImageData(2,425,1,1).data;
        const point=brush.getImageData(387,340,1,1);
        if(enabled){
          const left=new Set(await keys());
          info.pictures=prior.filter(picture).length;
          info.stale=prior.filter(k=>picture(k)&&left.has(k)).length;
          if(blocked){const pending=new Set(await blocked);info.retryKeys=prior.every(k=>pending.has(k));}
          info.kept=left.has(other)&&prior.some(k=>!picture(k))&&prior.every(k=>picture(k)||left.has(k));
        }
        return {...info,after,retried,opens:window.__opens,modal:!!document.getElementById("gw-restore"),spare:Array.from(point.data),shift:brush.getTransform().f,tex:pix[2],vertex:[a.array[2],a.array[134763],a.array[360079]],saved:window.__saved,
          gl:gl.getError(),lost:window.__gwCtxLost,end:MemDiet.stats().vault};
      },{enabled:disk,mode});
      console.log(JSON.stringify({mode,check,pages,errors:errors.slice(0,3)}));
      assert(check.safe,"never discard the only recoverable copy");
      if(disk){
        assert(check.held&&check.slim);
        assert(check.pictures>=2&&check.kept);
        if(mode!=="reconnect")assert.equal(check.stale,0);
        if(mode==="retry")assert(check.retryKeys);
        assert(check.maxBytes>0&&check.maxBytes<=524288);
        assert(check.end.back>=(check.sketch?3:2));
      }
      if(mode==="reconnect")assert.equal(check.opens,2);
      assert.equal(check.retried,mode==="retry");assert(!check.modal);
      assert.deepEqual(check.spare,[120,72,93,255]);assert.equal(check.shift,7);
      assert.notEqual(check.before[2],check.before[6]);assert.deepEqual(check.after,check.before);
      assert.deepEqual(check.vertex,[1.5,21,.25]);assert.equal(check.tex,150);
      assert.equal(check.end.bad,0);assert.equal(check.saved,1);assert.equal(check.lost,false);
      assert.equal(check.gl,0);assert.equal(pages,1);assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log("PASS mobile restore with and without storage");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
