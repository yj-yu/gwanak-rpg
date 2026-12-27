// node tests/road-recovery.cjs
// During device recovery a backed-up position can temporarily read as zeros.
// A grade computed during that gap would outlive the recovery.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8"),src=read("roads.js"),diet=read("mem-diet.js");
async function check(initialLoss){
  const canvas=new EventTarget(),w={__isMobile:true},api={stats:{}};
  const gl={canvas,isContextLost:()=>false},g={renderer:{domElement:canvas,getContext:()=>gl}};
  const ground=new T.Mesh(new T.PlaneGeometry(36,36,2,2));
  new Function("window","THREE","location",read("pond-terrain.js"))(w,T,{search:"?lm=0"});
  const patch=w.PondTerrain.refine({bounds:[0,0,36,36],hm:{n:3}},ground,()=>23.375,
    [[1,1],[1,35],[35,35],[35,1]],0,(x,z,y)=>y,"test-ground",18);
  const pos=ground.children[0].geometry.attributes.position,data=pos.array;
  assert.equal(data.length,4107);
  const slim=new WeakMap([[pos,{ref:{deref:()=>undefined},n:data.length,K:data.constructor}]]);
  const wake=new Function("gl","slim","filling",
    diet.slice(diet.indexOf("function wakeA("),diet.indexOf("for(const P of [BA,IB]"))+"return wakeA;")(gl,slim,true);
  const heights=[],start=function*(){
    for(let j=0;j<3;j++){heights.push(patch.heightAt(8.2+j,10.5));yield;}
  };
  let transient=0,losses=0,published=0,clock=0;
  function interrupt(){
    losses++;
    // The physical context may be back while the application is still
    // filling it. The raw event is intercepted by mem-diet.js.
    gl.isContextLost=()=>initialLoss;
    w.__gwCtxLost=!initialLoss;
    Object.defineProperty(pos,"array",{configurable:true,get(){transient++;return wake(pos);}});
    setImmediate(()=>{
      gl.isContextLost=()=>false;w.__gwCtxLost=true;
      setImmediate(()=>{
        Object.defineProperty(pos,"array",{configurable:true,writable:true,value:data});
        w.__gwCtxLost=false;canvas.dispatchEvent(new Event("webglcontextrestored"));
      });
    });
  }
  w.scheduler={yield(){if(losses<2)interrupt();}};
  const prepare=new Function("window","performance","start","LOW","API","RQ",
    src.slice(src.indexOf("async function prepare(g)"),src.indexOf("(function wait(n)",src.indexOf("async function prepare(g)")))+"return prepare;")(
      w,{now:()=>clock+=10},start,true,api,[()=>published++]);
  await prepare(g);
  assert.equal(api.error,undefined);assert(api.ready);
  assert.equal(losses,2);assert.equal(published,1);
  assert.deepEqual(heights,[23.375,23.375,23.375]);assert.equal(transient,0);
}
const timer=setTimeout(()=>{throw Error("road builder did not resume");},3000);
check(false).then(()=>check(true)).then(()=>console.log("PASS grades and publication across repeated recovery"))
  .catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>clearTimeout(timer));