// node tests/run.js tests/batch-restore.js
// Lose a real WebGL2 context both mid-upload and with a visible static batch.
"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{chromium}=require("playwright");
(async()=>{
  const b=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  try{
    const p=await b.newPage({viewport:{width:320,height:180}}),errs=[];
    p.on("pageerror",e=>errs.push(e.message));p.on("console",m=>{if(m.type()==="error"||/INVALID_|\[static-batch\]/.test(m.text()))errs.push(m.text().slice(0,180));});
    await p.addScriptTag({path:path.resolve("three.min.js")});
    await p.evaluate(()=>{
      const T=THREE,s=new T.Scene(),c=new T.PerspectiveCamera(55,16/9,.1,300),r=new T.WebGLRenderer({antialias:false});
      const canvas=r.domElement;canvas.id="c";document.body.appendChild(canvas);r.setSize(320,180);c.position.z=7;
      const mat=new T.MeshBasicMaterial({color:0x247dcb});
      for(let i=-4;i<5;i++){
        const o=new T.Mesh(new T.BoxGeometry(.86,.86,.86),mat);
        o.position.x=i*1.03;s.add(o);
      }
      const distant=new T.Mesh(new T.BoxGeometry(4,4,4),new T.MeshBasicMaterial());distant.position.set(24,0,-78);
      distant.userData.noBatch=true;s.add(distant);
      r.render(s,c);window.__g={scene:s,camera:c,renderer:r};
      window.steps=[];window.requestAnimationFrame=f=>steps.push(f);
      window.setInterval=()=>0;window.uploads=0;
      const gl=r.getContext(),alloc=gl.bufferData;
      gl.bufferData=function(...a){if(a[0]===gl.COPY_WRITE_BUFFER)uploads++;return alloc.apply(this,a);};
    });
    for(const f of ["draw-gate.js","static-batch.js"])await p.addScriptTag({path:path.resolve(f)});
    const v=await p.evaluate(async()=>{
      const {scene:s,camera:c,renderer:r}=__g,api=StaticBatch,cv=r.domElement,gl=r.getContext();
      const wait=ms=>new Promise(f=>setTimeout(f,ms));
      const event=name=>new Promise((resolve,reject)=>{
        const t=setTimeout(()=>reject(Error("no "+name)),7000);
        cv.addEventListener(name,()=>{clearTimeout(t);resolve();},{once:true});
      });
      function draw(){
        const held=DrawGate.stats().held;
        DrawGate.begin(r,s,c);r.render(s,c);DrawGate.end();
        return [r.info.render.triangles,DrawGate.stats().held-held];
      }
      async function finish(){
        for(let i=0;i<300&&api.stats().busy;i++){steps.shift()();if(i%10===9)await wait(4);}
      }
      async function check(){
        for(let i=0;i<2;i++){api.scan();await finish();}
        await wait(50);
        for(let i=0;i<5;i++){draw();await wait(12);}
        const result=draw();
        return {result,stats:api.stats(),off:api.off,err:api.fail||api.err?.message||null,error:gl.getError()};
      }
      async function bounce(){
        const ext=gl.getExtension("WEBGL_lose_context");
        if(!ext)throw Error("WEBGL_lose_context unavailable");
        const lost=event("webglcontextlost");ext.loseContext();await lost;
        api.scan();
        const during=api.stats();
        await wait(75);
        const recovered=event("webglcontextrestored");ext.restoreContext();await recovered;
        const first=draw();
        return {during,first,after:await check()};
      }
      draw();draw();
      api.scan();await finish();api.scan();
      for(let i=0;!uploads&&i<40;i++)steps.shift()();
      if(!uploads||!api.stats().busy)throw Error("buffer upload did not yield");
      const half=await bounce(),ready=await bounce();
      // A building which was drawn but was still moving when the previous scan ran.
      const o=s.children.find(o=>o.isMesh&&!o.userData.noBatch);
      o.geometry=new THREE.BoxGeometry(.86,.86,.86);
      for(let i=0;i<12;i++)draw();
      const recent=await bounce();
      return [half,ready,recent];
    });
    console.log(JSON.stringify({v,errs}));
    for(const {during,first,after} of v){
      assert.equal(during.busy,0,"old jobs must be cancelled while the context is lost");
      assert.equal(during.meshes,0);assert.equal(during.groups,0);
      assert.deepEqual(first,[108,1],"close objects are visible before distant ones");
      assert(!after.off);assert.equal(after.stats.veiled,9);
      assert.equal(after.stats.groups,1);assert.equal(after.stats.busy,0);
      assert.deepEqual(after.result,[120,0]);assert.equal(after.error,0);assert(!after.err);
    }
    assert.deepEqual(errs,[]);console.log("PASS: recovered mid-upload, while visible and just after geometry replacement");
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
