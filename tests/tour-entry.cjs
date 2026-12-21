// Course guidance can start while the player is still choosing a role.
"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),fs=require("node:fs"),path=require("node:path");
function section(file,first,next) {
  const src=fs.readFileSync(path.resolve(__dirname,"..",file),"utf8");
  const start=src.indexOf(first),end=src.indexOf(next,start+first.length);
  assert(start>=0&&end>start,file);
  return src.slice(start,end);
}
const game=section("rpg.js","function startRole(","function addHikeQuest(");
const guide=section("tour.js","let activeRoute=null;","function postcard(");
function campus() {
  const p={quests:[{kind:"npc"},{kind:"job",rpg:true},{kind:"tour",rpg:true,done:true}],dexB:new Set(),obj:{children:[],add(){}}};
  const noop=()=>{};
  const scope={G:{P:p,npcs:[],t:0,makeLabel:()=>({scale:{multiplyScalar:noop},position:{}}),markSide:noop,post:noop,toast:noop,newDayClasses:noop},
    R:{},RPG:{},ROLES:{student:{},staff:{}},X:noop,renderUI:noop,rr:()=>.1,window:{},P:()=>p,
    S:{stamps:{}},ROUTES:[{id:"first",name:"Campus",stops:["gate","library"]}],
    POS:{gate:{c:[1,2]},library:{c:[3,4]}},lmById:id=>({id,name:id}),save:noop};
  return new Function(...Object.keys(scope),game+"\n"+guide+"\nreturn {startRole,startRoute,S,updateQuest,p:G.P};")(...Object.values(scope));
}
for(const routeFirst of [true,false])test(routeFirst?"Tour starts before role selection":"Tour starts after role selection",()=>{
  const {p,S,startRole,startRoute,updateQuest}=campus();
  const targets=()=>p.quests.filter(q=>q.kind==="tour"&&!q.done).map(q=>q.lm);
  if(routeFirst)startRoute("first");
  startRole("student");
  if(!routeFirst)startRoute("first");
  assert.deepEqual(targets(),["gate"]);
  assert.deepEqual(p.quests.map(q=>q.kind),["tour","npc"]);
  S.stamps.gate={};updateQuest();
  assert.deepEqual(targets(),["library"]);
  startRole("staff");updateQuest();
  assert.deepEqual(targets(),["library"]);
  startRoute(null);startRole("student");
  assert.deepEqual(targets(),[]);
  assert.deepEqual(p.quests.map(q=>q.kind),["npc"]);
});
test("stopping or advancing a route never counts as completing an NPC request",()=>{
  const {p,S,startRole,startRoute,updateQuest}=campus();
  startRole("student");
  const npc=p.quests[0];
  npc.done=true;
  for(let i=0;i<3;i++){
    startRoute("first");
    const previous=p.quests[0];
    assert.equal(previous.lm,"gate");
    startRoute(null);
    assert.equal(previous.done,true);
    assert.deepEqual(p.quests,[npc]);
  }
  startRoute("first");
  S.stamps.gate={};
  updateQuest();
  assert.equal(p.quests[0].lm,"library");
  assert.deepEqual(p.quests.filter(q=>q.done),[npc]);
  S.stamps.library={};
  updateQuest();
  assert.deepEqual(p.quests,[npc]);
});
