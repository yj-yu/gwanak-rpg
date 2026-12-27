// node tests/recovery-menu.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const file=fs.readFileSync(require.resolve("../perf.js"),"utf8");
const a=file.indexOf("function emergencySave()"),b=file.indexOf("if(!guardWebGLContext()",a);
assert(a>=0&&b>a);
for(const lang of ["ko","en"]){
  let saves=0,tries=0,loads=0,flag=null,shown=null;
  const cv=new EventTarget(),clock=[],window={__lean:true,MemDiet:{restores:false},RPGSave:{save(){saves++;}}};
  const document={
    getElementById:id=>id==="c"?cv:null,documentElement:{lang},body:{append(d){shown=d;}},
    createElement:()=>({style:{},children:[],setAttribute(){},append(c){this.children.push(c);},
      addEventListener(){},remove(){shown=null;},showModal(){this.open=true;}})
  };
  new Function("window","document","RPGSave","sessionStorage","location","setTimeout","console",
    file.slice(a,b)+"\nguardWebGLContext();")(
      window,document,window.RPGSave,{setItem:(k,v)=>flag=[k,v]},{reload:()=>loads++},
      fn=>clock.push(fn),{warn(){},info(){}});
  const loss=new Event("webglcontextlost",{cancelable:true});
  cv.dispatchEvent(loss);assert(loss.defaultPrevented);
  clock.splice(0).forEach(fn=>fn());
  console.log("automatic reloads",lang,loads);
  assert.equal(saves,1);assert.equal(loads,0);assert.equal(flag,null);assert(window.__gwCtxLost);
  const blocked=()=>cv.dispatchEvent(new CustomEvent("gwrestoreblocked",{detail:()=>tries++}));
  blocked();assert(shown.open);
  const go=shown.children[1];
  assert.equal(go.textContent,lang==="ko"?"다시 복구하기":"Try again");
  go.onclick();assert.equal(tries,1);assert(go.disabled);assert.equal(loads,0);
  cv.dispatchEvent(new Event("webglcontextrestored"));
  assert(!shown&&!window.__gwCtxLost);
  blocked();assert(!shown);
  cv.dispatchEvent(new Event("webglcontextlost"));blocked();
  shown.children[2].onclick();
  assert.equal(loads,1);assert.deepEqual(flag,["gwanak.title.cont","1"]);
}
console.log("PASS no timed reload, two languages, retry and explicit page restart");
