// node tests/npc-timetables.cjs
// Use the game's course loader, RNG, NPC order and full daily schedule. Skip
// the three visual objects attached after the last scheduling decision.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
function part(a,b){
  const i=html.indexOf(a),j=html.indexOf(b,i);
  assert(i>=0&&j>i,a);return html.slice(i,j);
}
const B=require("../campus.json").b.filter(b=>b.p.length>=3).map(b=>({dong:b.d,al:b.al||[]}));
const data=require("../courses-v2.json");
const read=new Function("B","CRS",part("const BYDONG=","const roomName=")+"return COURSES;");
const courses=read(B,data);
assert(courses.length>1000);
// Reference the old per-person filters, with the player's regular buildTT.
function single(a){
  if(!COURSES.length)return [];
  if(a==="fresh")return buildTT(c=>isUG(c)&&(c.year<=1||c.college==="학부대학"),17,6);
  if(a==="senior"||a==="club")return buildTT(c=>isUG(c)&&c.year>=3,15,5);
  if(a==="grad")return buildTT(c=>isGrad(c)&&c.cat!=="논문",6,2);
  if(a==="prof"){
    const c0=pick(COURSES.filter(c=>c.slots.length&&c.cap>=20));
    return buildTT(c=>c.dept===c0.dept&&c.cap>=10,6,2);
  }
  return [];
}
function assemble(reference){
  const loop=part("for(const a in ARCH)","const CATS=").replace(part("n.obj=person(ARCH","npcs.push(n);"),"");
  const refLoop="for(const a in ARCH)"+loop.slice(loop.indexOf("for(let i=0;i<ARCH[a].n;i++"),loop.indexOf("npcs.push(n);")).replace(/n\.tt=[^;]+;/,"n.tt=single(a);")+"npcs.push(n);}";
  return new Function("COURSES","initial","day",[
    part("let seed=20260302;","const pick=a=>"),"seed=initial;","const pick=a=>a[Math.floor(rnd()*a.length)];",
    "const wday=()=>day,FOODS=[11,12],OUT_GATE=13,OUT_E=14,DORMS=[15,16],LABS=[17,18],LECTS=[19,20],CLUBS=[21,22],SU=23,LIB=24;",
    part("const clash=(tt,","const MAJORS="),part("const ARCH=","function npcTT("),
    reference?single.toString():part("function npcTT(","const npcs=[];"),
    "const npcs=[];let nid=0;",reference?refLoop:loop,
    "return {npcs,seed};",
  ].join("\n"));
}
const old=assemble(true),make=assemble(false);
function run(fn,seed,day){
  let scans=0,entries=0;
  const list=courses.slice();
  list.filter=function(f){scans++;const out=Array.prototype.filter.call(this,f);entries+=out.length;return out;};
  const {npcs,seed:end}=fn(list,seed,day);
  return {scans,entries,result:[end,npcs.map(n=>[n.id,n.arch,n.name,n.tt.map(c=>c.code),n.home,n.lab,n.office,n.sched])]};
}
for(const [seed,d] of [[20260302,0],[12,4],[0xffffffff,5],[731,6]]){
  const a=run(old,seed,d),b=run(make,seed,d);
  assert.deepEqual(b.result,a.result,"course, office, schedule and next random draw");
  assert(b.scans<=a.scans/4,"repeated full course filters "+b.scans+" of "+a.scans);
  assert(b.entries<a.entries/4,"too many candidate references");
  console.log(d,courses.length,a.scans,b.scans,a.entries,b.entries);
}
for(const list of [[],[{...courses[0],cap:1}]]){
  const {npcs}=make(list,22,0);
  assert(npcs.some(n=>n.arch==="prof"));
  for(const n of npcs.filter(n=>n.arch==="prof"))assert.deepEqual(n.tt,[]);
}
console.log("PASS npc timetables");
