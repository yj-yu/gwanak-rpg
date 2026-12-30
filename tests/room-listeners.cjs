// node tests/room-listeners.cjs
// Switching rooms need not keep old renderer bookkeeping until retirement.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),TH=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../rooms.js"),"utf8");
function part(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i);
  assert(i>=0&&j>i);return src.slice(i,j);
}
function check(WeakRef){
  class EventDispatcher extends TH.EventDispatcher{}
  const window={THREE:{EventDispatcher}};
  const shared=new EventDispatcher(),untouched=new EventDispatcher(),cv={cloneNode:()=>({}),replaceWith(){}};
  const bind=(o,f)=>o.addEventListener("dispose",f);
  const done=()=>{},outside=()=>{};
  const renderer={
    render(o,f=done){bind(o,f);},compile(o){bind(o,done);},initTexture(o){bind(o,done);},
    dispose(){},forceContextLoss(){}
  };
  const run=Function("window","WeakRef","renderer","cv","setTimeout","clearTimeout",[
    "let camera,openFlag=false,preparingCount=0;function listen(){}",
    part("function dispose(r)","function prepareActor("),
    part("let retireT=","function ensureRenderer()"),
    "overhear(renderer);return {dispose,retire,size:()=>ears.length};"
  ].join("\n"))(window,WeakRef,renderer,cv,fn=>fn(),()=>{});
  bind(untouched,outside);bind(shared,outside);renderer.render(shared);
  function room(){
    const material=new EventDispatcher();
    function release(){material.removeEventListener("dispose",release);}
    material.dispose=()=>material.dispatchEvent({type:"dispose"});
    renderer.render(material,release);
    return {scene:{traverse:fn=>fn({material})},material,release};
  }
  const waiting=room();
  for(let i=0;i<48;i++){
    const current=room();
    assert(current.material.hasEventListener("dispose",current.release));
    run.dispose(current);
    assert(!current.material.hasEventListener("dispose",current.release));
    assert(waiting.material.hasEventListener("dispose",waiting.release));
    assert(shared.hasEventListener("dispose",done));
    assert.equal(run.size(),2,"only the next room and shared material");
  }
  run.dispose(waiting);assert.equal(run.size(),1);
  renderer.initTexture(shared);renderer.compile(shared);
  assert.equal(run.size(),1,"one listener across repeated uploads");
  run.retire(0);
  assert.equal(run.size(),0);
  assert(!shared.hasEventListener("dispose",done));
  assert(shared.hasEventListener("dispose",outside)&&untouched.hasEventListener("dispose",outside));
}
check(WeakRef);check(undefined);
console.log("ok room disposal with and without WeakRef, shared resources and overlapping visits");
