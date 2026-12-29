// node tests/landing-floor.cjs
// Many banks share the same sloping sidewalk. Read each source once even
// when worker-compressed positions are available only as a borrowed view.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../real-details.js"),"utf8");
const fn=src.slice(src.indexOf("function* layWarningTiles(){"),src.indexOf("const waitForPaving="));
const place=Function("window","R","chunk","CNT",`
  const API={},tile=0,bAt=()=>false,onRoad=()=>false;
  const face=()=>({points:[],get attributes(){return {position:{setXYZ:(i,...p)=>this.points[i]=p}}}});
  ${fn}
  let yields=0;
  for(const _ of layWarningTiles())yields++;
  return yields;
`);
function run(cold,legacy=false){
  const data=new Map(),meshes=[],faces=[],cnt={};
  let reads=0,views=0;
  function attr(a){
    const t={get array(){assert(!cold,"forced a mutable array");reads++;return a;}};
    data.set(t,a);return t;
  }
  function surface(name,f,far=false){
    const p=[];
    for(const [x,z] of [[-80,-12],[80,-12],[80,12],[-80,12]])p.push(x,f(x,z),z);
    const a=far?{get array(){throw Error("read a far mesh");}}:attr(Float32Array.from(p));
    const g={index:attr(new Uint16Array([0,1,2,0,2,3])),attributes:{position:a}};
    if(far)g.boundingSphere={center:{x:200,z:-300},radius:3};
    meshes.push({name,isMesh:true,geometry:g});
  }
  const height=(x,z)=>2+x/160+z/16;
  surface("roads-sidewalk",height);surface("roads-asphalt",()=>.25);
  surface("roads-sidewalk",height,true);surface("roads-plain",()=>20);
  // The road centre lies inside the old five metre search. No corner
  // reaches it even at the last setback. Ignore it before copying heights.
  const median=[-2,0,-.5,2,0,-.5,0,0,.5];
  Object.defineProperty(median,1,{get(){throw Error("stored the road centre");}});
  meshes.push({name:"roads-asphalt",isMesh:true,geometry:{
    attributes:{position:attr(median)},index:attr(new Uint16Array([0,1,2]))
  }});
  const cw=Array.from({length:64},(_,i)=>{
    const x=i*2-63;
    return {x,z:0,banks:[[x,-4],[x,4]],width:1.2,dir:[1,0],length:8,tactile:legacy?undefined:true};
  });
  cw.push({...cw[0],tactile:false});
  const w=cold?{MemDiet:{batchView(a){views++;return data.get(a);}}}:{};
  const R={root:{traverse:f=>meshes.forEach(f)},groundHeight:()=>0,crossings:()=>cw,isSidewalk:(x,z)=>z<0};
  const c={faces};
  const yields=place(w,R,()=>c,cnt);
  assert.equal(faces.length,(legacy?64:128)*4);
  assert.equal(Object.values(cnt)[0]*4,faces.length);
  for(const f of faces){
    assert.equal(f.points.length,6);
    for(const [x,y,z] of f.points)assert(Math.abs(y-height(x,z)-.009)<1e-6);
  }
  console.log({legacy,cold,reads,views,yields,tiles:faces.length});
  assert(yields>0);
  assert.equal(reads+views,6,"only the three local meshes need views");
  return faces.map(f=>f.points);
}
for(const legacy of [false,true])assert.deepEqual(run(false,legacy),run(true,legacy));
