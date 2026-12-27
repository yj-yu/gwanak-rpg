// node tests/run.js tests/batch-replacement.js
// Swap out a preview between frames of the real incremental builder.
"use strict";
const assert=require("node:assert/strict");
const path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
  const results=[];
  try{
    for(const phase of ["scan","count","copy","detach","change"]){
      const p=await browser.newPage({viewport:{width:320,height:180}});
      await p.addScriptTag({path:path.resolve("three.min.js")});
      await p.evaluate(()=>{
        const T=THREE,s=new T.Scene(),c=new T.PerspectiveCamera(55,16/9,.1,100);
        const r=new T.WebGLRenderer({antialias:false});
        r.setSize(320,180);c.position.set(0,0,7);
        const mat=new T.MeshBasicMaterial({color:0x66aa55});
        window.boxes=[];
        for(let i=-3;i<=3;i++){
          const b=new T.Mesh(new T.BoxGeometry(.85,1,1),mat);
          b.position.x=i*1.02;s.add(b);boxes.push(b);
        }
        r.render(s,c);window.__g={renderer:r,scene:s,camera:c};
        // Deliberately pause between items, even on a very fast GPU.
        let clock=0;
        Object.defineProperty(performance,"now",{value:()=>++clock});
        window.queue=[];
        window.requestAnimationFrame=f=>queue.push(f);
        window.setInterval=()=>0;
        const gl=r.getContext(),alloc=gl.bufferData;
        gl.bufferData=function(...a){
          if(a[0]===gl.COPY_WRITE_BUFFER)window.gpuStarted=true;
          return alloc.apply(this,a);
        };
      });
      await p.addScriptTag({path:path.resolve("static-batch.js")});
      const r=await p.evaluate(async phase=>{
        const {renderer,scene,camera}=__g,api=StaticBatch,gl=renderer.getContext();
        api.slice=.5;
        const step=()=>queue.shift()();
        async function finish(){
          for(let k=0;k<600&&api.stats().busy;k++){
            step();
            if(k%12===11)await new Promise(f=>setTimeout(f,3));
          }
        }
        api.scan();await finish();
        api.scan();step();
        if(phase!=="scan")step();
        if(phase==="copy"||phase==="detach"){
          for(let i=0;i<60&&!window.gpuStarted&&api.stats().busy;i++)step();
          if(!window.gpuStarted)throw Error("did not reach GPU copy");
        }
        // Remove the first item after its buffers have been copied. Other
        // items still refer to their original rows in the transform texture.
        if(phase==="detach")for(let i=0;i<10;i++)step();
        const m=boxes[phase==="detach"?6:1],old=m.geometry;
        if(phase==="change")old.attributes.position.needsUpdate=true;
        else if(phase==="detach"){scene.remove(m);old.dispose();}
        else { m.geometry=new THREE.BufferGeometry();old.dispose(); }
        await finish();
        // A replacement keeps its own draw and must never receive the old veil.
        renderer.render(scene,camera);renderer.render(scene,camera);
        const changed=!!m.layers.__veiled;
        const original=api.stats(),error=api.fail||api.err?.message;
        const stable=boxes.filter(b=>b!==m&&b.layers.__veiled).length;
        const retained=api.groups.some(g=>g.items.some(it=>it.r.o===m));
        const result={phase,changed,stable,retained,busy:original.busy,tri:renderer.info.render.triangles,gl:gl.getError(),error:error?.split("\n")[0]};
        return result;
      },phase);
      console.log(JSON.stringify(r));results.push(r);await p.close();
    }
    for(const q of results){
      assert(!q.error,q.phase+": "+q.error);
      assert(!q.changed&&q.stable===6,q.phase+": only stable boxes enter a batch");
      if(q.phase!=="change")assert(!q.retained,q.phase+": old preview released");
      assert.equal(q.busy,0);assert.equal(q.gl,0);
      assert.equal(q.tri,q.phase==="change"?84:72);
    }
    console.log("PASS: changed geometry stays independent and stable neighbours still batch");
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
