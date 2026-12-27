// node tests/trail-signs.cjs
// All three campus routes on a clear incline. Preserve the post geometry,
// face text and unique distance markers while sharing repeated directions.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const G={D:require("../campus.json")},src=read("nature-kit.js"),signs=read("trails.js");
function part(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);
}
const init=part(src,"K.resample=","return out;")+"return out;};\n"+part(src,"K.atlas=function","/* ───────── 나무, 덤불");
const build=part(signs,"const COURSES=","const t0=performance.now();")+part(signs,"const [BX0","const bld=")+
  part(signs,"const ends=new Map()","API.paths=LINES;")+`
    const atlas=K.atlas(1024,1024),propsAt=()=>0,M4=new T.Matrix4(),cube={},arrow={},box=()=>{};
    const gH=(x,z)=>z,paved=()=>false,bld=()=>false,streamDist=()=>999;
    function add(P,kind,m,c,uv){if(kind===cube&&uv)boards.push([uv,m.elements.slice(12,15)]);}
  `+part(signs,"/* 5) 이정표 */","// Show the signed path");
const generate=new Function("G","T","K","document","tr","boards",init+"\nreturn (function*(){"+build+"\n})()");
function load(tr){
  let reads=0,peak=0,rows=0;
  const boards=[],texts=[],noop=()=>{};
  const g={save:noop,restore:noop,rect:noop,clip:noop,fillRect:noop,strokeRect:noop,beginPath:noop,
    measureText(s){reads++;return {width:parseInt(this.font.split(" ")[1])*s.length};},
    fillText(s){rows++;texts.push(s);}};
  const K={WHITE_UV:[.001,.999]},doc={createElement:()=>({getContext:()=>g})};
  const job=generate(G,T,K,doc,tr,boards);
  for(;;){
    reads=0;const step=job.next();peak=Math.max(peak,reads);
    if(step.done)break;
  }
  const faces=new Set(boards.map(([uv])=>uv.join()));
  assert(boards.length>=22,"direction, entrance and stamp signs are all present");
  assert(boards.every(([[a,b,c,d],p])=>c>a&&d>b&&p.every(Number.isFinite)));
  assert.equal(texts.filter(s=>s===tr("연주대 방면")).length,1);
  assert.equal(texts.filter(s=>s===tr("자운암 능선")).length,1);
  assert(texts.filter(s=>s.endsWith("km")).length>=6);
  assert(faces.size<boards.length&&peak<=12);
  console.log(boards.length,"boards",faces.size,"faces",rows,"labels, max",peak,"measurements per step");
  return boards.map(([,p])=>p);
}
assert.deepEqual(load(s=>s),load(s=>"Long sign label "+s),"translation keeps positions");
