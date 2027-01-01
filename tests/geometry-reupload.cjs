// node tests/geometry-reupload.cjs
// Run the real slim accessors, context restoration and rescan. A graphics
// upload is the first CPU read on a new device. Game reads still need a limit.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const text=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
function part(a,b){
  const i=text.indexOf(a),j=text.indexOf(b,i);
  assert(i>=0&&j>i,a);return text.slice(i,j);
}
function fixture(){
  return Function(`
    const T={StaticDrawUsage:35044},LEAN=true,fast=false,SMALL=4096,window={},
      gl={isContextLost:()=>false},ST={geo:0,wake:0},reg=null,V={back:0,db:null},
      slim=new WeakMap(),seenA=new WeakMap(),zOf=new WeakMap(),pend=new WeakMap(),
      all=new Set(),pics=new Set(),lazies=new Set(),recs=new Set();
    let list=[],time=1,round=1,arrB=0,jobs=0;
    const note=()=>{},now=()=>time,uploaded=()=>true,keepA=()=>jobs++;
    ${part("function wakeA(","for(const P of [BA,IB]")}
    ${part("function unpackA(","/* ───────── 백업")}
    ${part("let filling=", 'if(on("geo")||on("canvas"))addEventListener')}
    ${part("function lookA(","API.adopt=")}
    function scan(o){time+=3000;round++;lookA(o,2500,false,"position");}
    return {ST,scan,slim,seenA,jobs:()=>jobs,
      pack(o,read){scan(o);slimA(o,read,null,14753);},
      async restore(){time+=900;filling=true;return refill({dispatchEvent(){}});}};
  `)();
}
async function exercise(restore,changed=false){
  const h=fixture(),v=Float32Array.from({length:36000},(_,k)=>k%211-42);
  const o={array:v.slice(),version:1,itemSize:3,usage:35044};
  h.pack(o,()=>v.slice());
  let packed=0;
  for(let i=0;i<12;i++){
    const s=h.slim.get(o);
    if(s)s.ref={deref:()=>null};
    if(restore)assert(await h.restore());
    assert.deepEqual(o.array,v);
    if(changed)o.version++;
    h.scan(o);
    if(h.slim.has(o))packed++;
  }
  const hot=h.seenA.get(o).hot;
  return {packed,hot,jobs:h.jobs(),compressed:h.ST.foldTo,bytes:h.ST.geo};
}
(async()=>{
  const same=await exercise(false),next=await exercise(true),edit=await exercise(true,true);
  console.log(JSON.stringify({same,next,edit}));
  assert.equal(same.packed,3,"avoid repeated inflation within the same graphics session");
  assert.equal(edit.packed,0,"changed data may not reuse the old compressed copy");
  assert.equal(next.packed,12,"graphics recovery disabled reuse of a static attribute");
  assert.equal(next.jobs,0);assert.equal(next.compressed,14753);assert.equal(next.bytes,144000);
})().catch(e=>{console.error(e);process.exitCode=1;});
