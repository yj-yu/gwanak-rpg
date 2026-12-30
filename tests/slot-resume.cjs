// node tests/slot-resume.cjs
// Connect the real slot reader, v2 apply and the older role restore.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=file=>fs.readFileSync(require.resolve("../"+file),"utf8");
function part(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>0&&j>i,a);return s.slice(i,j);
}
const more=src("rpg-more.js"),api=src("rpg-deep.js");
const code=part(more,"function restore(","/* ─")+
  part(api,"const EXT={};","function serQuest(")+
  part(api,"function validate(o)","function exportFile(");
const mem=new Map(),events=[],R={cnt:{}},D={party:[]},P={quests:[],dexB:new Set()};
const G={P,t:0,npcs:[],dayIdx:()=>Math.floor(G.t/1440),simStep(){},newDayClasses(){},markSide(){},
  closeCard(){},toast:m=>events.push(m)};
const A={ROLES:{student:{name:"새내기"}},startRole(k){R.role=k;},renderUI(){}};
const X={_story:{syncQuest(){}},_more:{}},w={__g:G};
const scope={localStorage:{getItem:k=>mem.get(k)||null},window:w,X,G,A,R,W:{},M:{},S:{},D,setTitle(){}};
w.RPGSave=Function(...Object.keys(scope),code+
  "X._more.restore=restore;return {apply,load,register,v1toV2};")(...Object.values(scope));
const sv=w.RPGSave;
sv.register("test",{apply(){events.push("ext");}});
const old={v:1,role:"student",t:1440+615,lv:7,xp:9,perks:["legs"],P:{x:86.7,z:-73.2,pay:7600},S:{},W:{boss:[]}};
const sample=sv.v1toV2(old);
sample.character.roleName="새내기";sample.character.sp=4;
const raw=JSON.stringify(sample);
mem.set("gwanak.rpg.v2.1",raw);
mem.set("gwanak.rpg.v1",JSON.stringify(old));
const take=()=>events.splice(0);
const first=sv.load("1"),slot=take();
assert.equal(mem.get("gwanak.rpg.v2.1"),raw);
assert.deepEqual([R.role,R.lv,R.xp,D.sp,P.x,P.z,P.pay,R.day],["student",7,9,4,86.7,-73.2,7600,1]);
assert(R.perks.has("legs"));
const auto=sv.load("auto"),converted=take();
const direct=sv.apply(sample),applied=take();
X._more.restore(old);const legacy=take();
w.Yeongeon={active:true};
const guarded=sv.load("1"),blocked=take();
w.Yeongeon.active=false;
const empty=sv.load("2"),absent=take();
console.log(JSON.stringify({slot,converted,applied,legacy,blocked,absent}));
assert(first&&auto&&direct&&!guarded&&!empty);
assert.deepEqual(slot,["ext","불러왔어요: 새내기 Lv 7"]);
assert.deepEqual(converted,slot);
assert.deepEqual(legacy,["이어하기: 새내기 Lv 7"]);
assert.equal(applied.filter(s=>s.startsWith("이어하기")).length,1);
assert.deepEqual(blocked,["관악 셔틀로 돌아온 뒤 저장을 불러와 주세요."]);
assert.deepEqual(absent,["빈 슬롯이에요"]);
console.log("PASS manual, legacy auto, direct apply, resume, region guard and empty slot");
