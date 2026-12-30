// node tests/room-actor-cancel.cjs
// Leave or change floors while the indoor visitor and player wait on shared clothes.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
function section(file,start,end){
  const s=fs.readFileSync(require.resolve("../"+file),"utf8");
  const a=s.indexOf(start),b=s.indexOf(end,a);
  assert(a>=0&&b>a,start);return s.slice(a,b);
}
const rooms=(a,b)=>section("rooms.js",a,b);
const makeAdapter=Function("core",'return {attached:true,'+
  section("campus-avatar.js"," roomActor("," apply(raw)")+'};');
const makeCore=Function("mgr","T",`
  const batchOutfit=()=>{},agentFor=p=>({avatar:p});
  ${section("koop/campus.js","  async function roomActor(","  let wasOpen =")}
  return {roomActor};
`);
const hooks=Function("window",`
  const tr=x=>x;
  const contactShade=()=>({position:{set(){}}});
  ${rooms("function dispose(r)","function prepareActor(")}
  ${rooms("function prepareActor(","function contactShade(")}
  ${rooms("function hostStep(","function buildAvatar(")}
  return {dispose, enter(r){prepareActor(r);hostStep(r,0);}};
`);
// Use the real early return after downloads, stopping at the first private clone.
const check=Function("shared",`
  const bodies={get:()=>({})},parts=bodies,hairIdOf=()=>null,PARTS=[],nf=()=>{};
  const fGltf=()=>shared;let bT;
  ${section("koop/avatar/avatar.js","  async function buildInst(","    const model = base.scene.clone")}
    return base.scene.clone(true);
  }
  return still=>buildInst({},still);
`);
function room(){
  return {scene:new T.Scene(),avatar:{grp:{}},spots:[],def:{},
    person:{role:"prof",x:1,z:2,dir:0,key:"class",lines:["hello","bye"]}};
}
async function trial(mode){
  let complete,clones=0,asked=0,drops=0,done=0;
  const faces=[];
  const shared=new Promise(ok=>{complete=()=>ok({scene:{clone(){clones++;return new T.Group();}}});});
  const allocate=check(shared);
  const mgr={async makeDouble(p,opts){
    asked++;
    const obj=await allocate(opts.stillNeeded);
    if(!obj)return null;
    faces.push([p?.key,opts.deferFace]);
    if(mode==="late"&&done++===0)dispose(old);
    return {obj,step(){},dispose(){drops++;}};
  }};
  const {enter,dispose}=hooks({CampusAvatar:makeAdapter(makeCore(mgr,T))});
  const old=room(),next=room();
  enter(old);enter(old);
  if(mode!=="late")dispose(old);
  if(mode==="floor")enter(next);
  complete();
  await new Promise(ok=>setImmediate(ok));
  assert(!old.actor&&!old.person.actor&&!old.spots.length);
  assert.equal(asked,mode==="floor"?4:2);
  if(mode==="late")assert.equal(drops,2,"finished actors must still be released");
  else assert.equal(clones,mode==="floor"?2:0,"built a private rig for a closed room");
  if(mode==="floor"){
    assert(next.actor&&next.person.actor&&!next.avatar.grp.visible);
    // The outdoor render target cannot be sampled by the indoor WebGL context.
    assert.deepEqual(faces,[[undefined,true],["class",true]],"keep both local face meshes");
    assert.equal(next.spots[0].fn(),"hello");
    assert.equal(next.scene.children.length,2);
    dispose(next);assert.equal(next.scene.children.length,0);
  }
  assert.equal(drops,clones);
}
(async()=>{
  for(const mode of ["close","floor","late"])await trial(mode);
  console.log("PASS indoor actor cancellation: leave, change floor, late release");
})().catch(e=>{console.error(e);process.exitCode=1;});
