// node tests/kit-detail-lifetime.cjs
// The same material can be used by two renderers, or by two floors on one.
"use strict";
const assert=require("node:assert/strict"),T=require("../three.min.js"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit.js"),"utf8");
// Exercise the main renderer's real texture hook, pending count and
// background upload decision. The renderer has never seen the room.
function campusUploads(){
  const md=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
  const part=(a,b)=>{
    const i=md.indexOf(a),j=md.indexOf(b,i+1);assert(i>=0&&j>i);
    return md.slice(i,j);
  };
  return Function("T",`
    const API={},ST={},window={},canvasPacks=new WeakMap(),srcOf=new WeakMap();
    class HTMLCanvasElement{}
    let clock=0,early=0;
    const now=()=>clock,fast=false,LEAN=false,TIGHT=false,calm=10,packOK=true;
    const foldQ=[],folding=0,packing=0,requests=[];
    const R={properties:{get(){return {};}},
      initTexture(t){requests.push(t);}};
    ${part("const recs=new Set()","// The finalizer")}
    ${part("const prefetch=","/* ───────── 정점 배열")}
    return {
      pending:API.left,
      tries(t){
        clock+=5000;early=0;requests.length=0;
        const rec=recOf.get(t);if(rec)look(rec);
        return requests.length;
      }
    };
  `)(T);
}
const renderer=()=>({capabilities:{isWebGL2:true},getContext:()=>({getExtension:()=>null}),domElement:new EventTarget()});
const tick=()=>new Promise(k=>setImmediate(k));
async function run(){
  const uploads=campusUploads();
  const r=renderer(),room=renderer(),listeners={},issues=[];
  let decodes=0,closed=0,pause,fail=false;
  const w={__isMobile:true,Render:{tier:"low"},THREE:T,__g:{renderer:r,scene:new T.Scene()}};
  const doc={createElement:()=>({getContext:()=>({
    drawImage(){if(fail)throw Error("bad image");},
    getImageData:(x,y,width,height)=>({data:new Uint8Array(width*height*4).fill(83)})
  })})};
  const decode=async()=>{
    decodes++;if(pause)await pause;
    return {width:1152,height:6912,close(){closed++;}};
  };
  // Control reclamation without relying on the timing of a garbage collector.
  const refs=[];
  class Ref{constructor(v){refs.push(this);this.v=v;}deref(){return this.v;}}
  Function("window","location","document","setTimeout","setInterval","addEventListener","fetch","console","createImageBitmap","WeakRef",src)(
    w,{search:"",href:"https://local.invalid/"},doc,queueMicrotask,()=>{},(k,f)=>listeners[k]=f,
    async()=>({ok:true,blob:async()=>({})}),{warn:(msg,e)=>issues.push(String(e))},decode,Ref);
  const k=w.Kit,U=k.uniforms,blank=U.uKitD.value;
  const stage=(r,low=false)=>k.stage(r,new T.Scene(),{low});
  const quality=async q=>{w.Render.tier=q;listeners["gwanak:gfx"]();await tick();};
  const econ=stage(room,true);
  await tick();assert.equal(decodes,0,"no detail on a low budget");
  let go;pause=new Promise(k=>go=k);
  const a=stage(room),b=stage(room),cancel=stage(renderer());cancel.dispose();
  await quality("mid");assert.equal(decodes,1,"one shared decode");
  go();await tick();pause=null;
  const outside=U.uKitD.value,inside=a.U.uKitD.value;
  assert(inside!==blank&&outside!==blank);assert(inside!==outside,"each renderer needs its own texture");
  assert.equal(inside,b.U.uKitD.value);assert.equal(econ.U.uKitD.value,blank);
  assert.equal(econ.U.uKitS.value.w,0);assert.equal(cancel.U.uKitD.value,blank);
  assert.equal(inside.image.data,outside.image.data);
  assert.equal(uploads.tries(outside),1,"world prefetch is still available");
  assert.equal(uploads.tries(inside),0,"world must not upload room data first");
  assert.equal(uploads.pending(),1,"only the campus detail is pending");
  let freed=0;inside.addEventListener("dispose",()=>freed++);
  outside.onUpdate();assert.equal(outside.image.data,null);
  assert.equal(inside.image.data[0],83);inside.onUpdate();assert.equal(inside.image.data,null);
  assert.equal(uploads.tries(inside),0,"do not re-upload null pixels in the world");
  a.dispose();assert.equal(freed,0);assert.equal(a.U.uKitD.value,blank);b.dispose();assert.equal(freed,1);
  const back=stage(room);await tick();
  assert.equal(decodes,1);assert.equal(back.U.uKitD.value.image.data[0],83);
  back.U.uKitD.value.onUpdate();
  for(const ref of refs)ref.v=null;
  let staleDeletes=0;
  outside.addEventListener("dispose",()=>staleDeletes++);
  r.domElement.dispatchEvent(new Event("webglcontextrestored"));await tick();
  assert.equal(staleDeletes,0,"cannot delete a handle from the lost context");
  assert.equal(decodes,2);assert.equal(U.uKitD.value.image.data[0],83);
  assert.equal(back.U.uKitD.value.image.data,null);
  let currentDeletes=0;
  U.uKitD.value.addEventListener("dispose",()=>currentDeletes++);
  back.dispose();econ.dispose();await quality("low");
  assert.equal(currentDeletes,1,"live contexts must still free their texture");
  assert.equal(U.uKitD.value,blank);assert.equal(k.stats().detail,false);
  for(const ref of refs)ref.v=null;
  fail=true;await quality("high");
  assert.equal(closed,decodes);assert.equal(U.uKitD.value,blank);
  assert.deepEqual(issues,["Error: bad image"]);
  fail=false;await quality("high");
  assert.equal(U.uKitD.value.image.data[0],83);
  assert.equal(closed,decodes);
  console.log("PASS: independent uploads, room reuse, low tier, recovery and failed decode");
}
run().catch(e=>{console.error(e.message.slice(0,280),e.stack?.split("\n").at(-1));process.exitCode=1;});
