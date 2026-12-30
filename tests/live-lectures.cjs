// node tests/live-lectures.cjs
// Exercise the real campus table, clock and side panel, including stale sidebar frames.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
function part(a,b){
  const i=html.indexOf(a),j=html.indexOf(b,i);
  assert(i>=0&&j>i,a);return html.slice(i,j);
}
const B=require("../campus.json").b.filter(b=>b.p.length>=3).map(b=>({dong:b.d,al:b.al||[]}));
const data=require("../courses-v2.json");
const read=new Function("B","CRS",part("const BYDONG=","const roomName=")+"return COURSES;");
const C=read(B,data);
const create=new Function("COURSES",part("const TSCALE=","const bodyG=")+`
  const npcs=[],feed=[],NAMED=[],P={classes:[],quests:[],ateMeal:{},dexB:new Set(),dexC:new Set(),dexF:new Set(),badges:new Set()};
  let writes=0,label="";
  const live={set textContent(s){writes++;label=s;}};
  const $=k=>k==="liveLect"?live:{},activeRumor=()=>null,HK=()=>null,esc=String;
`+part("let sideDirty=true;","const drivingKeysHint=")+`
  return {count(t){tmin=t;return nowLectures();},
    draw(t,dirty=false){tmin=t;if(dirty)sideDirty=true;flushSide();return [label,writes];}};
`);
const ref=t=>C.filter(c=>c.slots.some(s=>s.d===Math.floor(t/1440)%7&&s.s<=t%1440&&s.e>t%1440)).length;
const a=create(C);
const prev=ref(644),curr=ref(645);
assert.notEqual(prev,curr);
let pre=a.draw(644),post=a.draw(645);
console.log("Monday 10:44 / 10:45",prev,curr,pre,post);
assert(pre[0].includes(prev+"개")&&post[0].includes(curr+"개"),"the clock advanced while the panel stayed clean");
assert.equal(a.count(644.99),prev,"a lecture must not end while the clock still reads 10:44");
assert.equal(a.count(645),curr);
assert.equal(a.draw(645.88,true)[1],2,"unrelated events must not rewrite the same count");
const week=new Uint16Array(7*1440);
let reads=0;
for(const c of C){
  for(const s of c.slots){
    assert(Number.isInteger(s.s)&&Number.isInteger(s.e)&&s.s>=0&&s.e<=1440&&s.e>s.s);
    for(let t=s.s;t<s.e;t++)week[s.d*1440+t]++;
  }
}
const b=create(C.map(c=>({get slots(){reads++;return c.slots;}})));
for(let t=0;t<week.length;t++){
  assert.equal(b.count(t),week[t]);
  assert.equal(b.count(t+.75),week[t],"between minutes "+t);
}
console.log("courses",C.length,"slot list reads in one week",reads);
assert(reads<=C.length*7);
for(const t of [10080,10080+645,2200,1440,1439.9,7000,645,510]){
  assert.equal(b.count(t),ref(t));
}
assert.deepEqual(create([]).draw(645),["",0]);
const edges=create([{slots:[{d:0,s:0,e:1},{d:0,s:1,e:3},{d:6,s:1438,e:1440}]}]);
assert.deepEqual([0,1,2.99,3,1440,10079.9,10080].map(t=>edges.count(t)),[1,1,1,0,0,1,1]);
console.log("PASS current counts, minute boundaries, backwards jumps and week rollover");
