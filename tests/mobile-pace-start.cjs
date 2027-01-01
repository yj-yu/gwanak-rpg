// node tests/mobile-pace-start.cjs
// Drive the real slow-frame decision before and after renderer installation.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
function part(file,a,b){
  const s=fs.readFileSync(require.resolve("../"+file),"utf8");
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const make=Function(`
  const MOBILE=true,QS=new URLSearchParams(),navigator={webdriver:false},document={hidden:false};
  let time=0,cb=null;
  const window={requestAnimationFrame:f=>{cb=f;}},now=()=>time,performance={now};
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  ${part("perf.js","const PACE=window.Pace=","/* ───────── 타이머")}
  const Pace=window.Pace;
  const API={mode:"auto",ready:false,tier:null},TIERS={low:{pr:1,shadow:512}},ST={},DPR=2;
  const T={PCFShadowMap:1},ENV={},paneCoating={},SU={uOct:{}},PP={},TREES={meshes:[]};
  const ratios=[],resetResolution=()=>{},snowInit=()=>{},bootQualitySource="default";
  let G=null,R=null,SUN=null,tier=null,P=null;
  ${part("render.js","function pipelineTier()","function govStep(")}
  ${part("render.js","let qualityChosen=","let tierChange=")}
  return {Pace,GOV,API,ratios,run(){
    window.requestAnimationFrame(function frame(){window.requestAnimationFrame(frame);});
    for(let i=0;i<320;i++){time+=40;cb(time);}
  },install(){
    R={setPixelRatio(v){ratios.push(v);},shadowMap:{type:1}};
    SUN={shadow:{mapSize:{x:512}}};
    setTier("low","init");API.ready=true;
  }};
`);
const slow=make();
slow.run();
assert(slow.Pace.div>1,"did not simulate slow startup");
assert.equal(slow.GOV.i,2);
assert.equal(slow.GOV.block,0);
assert.deepEqual(slow.GOV.log,[]);
assert.equal(slow.API.tier,null);
assert.deepEqual(slow.ratios,[]);
slow.install();
assert.deepEqual(slow.ratios,[1],"initial renderer configuration lost");
assert.equal(slow.Pace.lower(),true);
assert.equal(slow.GOV.i,1);
assert.equal(slow.API.sub,1);
assert.equal(slow.Pace.lower(),false);
slow.Pace.slowed();
assert.equal(slow.GOV.i,2);
assert.deepEqual(slow.ratios,[1,.85,1]);
slow.API.mode="low";
assert.equal(slow.Pace.lower(),false);
assert.equal(slow.GOV.i,2);
const active=make();
active.install();active.run();
assert.equal(active.GOV.log[0][2],"pace");
console.log("PASS slow boot before renderer, initial ratio, adaptive lowering, recovery and manual quality");
