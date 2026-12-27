// node tests/road-start.cjs
// Wait on the real startup code. A held WebGL context stops the generator
// just after preparation begins, before it needs any terrain.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const source=fs.readFileSync(require.resolve("../roads.js"),"utf8");
function test(ms,off=false){
  let t=0,started=0;
  const timers=[];
  const w={navigator:{userAgent:"test"},THREE:{},__isMobile:true,URLSearchParams,
    location:{search:off?"?roads=0":""},console,performance:{now:()=>t},
    setTimeout(fn,delay){timers.push([fn,t+delay]);}};
  w.window=w;
  vm.runInNewContext(source,w);
  const tick=()=>{const [fn,at]=timers.shift();t=at;fn();};
  if(off){assert.equal(timers.length,0);assert(w.Roads.off);return;}
  while(timers.length&&timers[0][1]<ms){assert.equal(timers.length,1);tick();}
  const canvas={addEventListener(name){assert.equal(name,"webglcontextrestored");started++;}};
  const gl={canvas,isContextLost:()=>true};
  w.__g={scene:{},D:{},NODES:[],hAt:()=>0,renderer:{getContext:()=>gl}};
  assert.equal(started,0);
  assert.equal(timers.length,1,"road initialization abandoned after "+ms+" ms");
  tick();
  assert(t>=ms&&t<=ms+1000);assert.equal(started,1);
  assert.equal(timers.length,0,"should stop polling once the game is ready");
}
test(1);test(59999);test(81000);test(91000,true);
console.log("PASS short load, delayed game initialization and roads=0");
