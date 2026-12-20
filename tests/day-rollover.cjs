// Replay the shipped clock, class schedules, dorm sleep and Continue path with a tiny campus.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),test=require("node:test");
const read=file=>fs.readFileSync(path.resolve(__dirname,"..",file),"utf8");
const html=read("index.html"),more=read("rpg-more.js");
function part(a,b,source=html){
  const i=source.indexOf(a),j=source.indexOf(b,i+a.length);
  assert(i>=0&&j>i,a);
  return source.slice(i,j);
}
function campus(){
  const home={occ:1},mon={occ:0},tue={occ:0};
  const tt=[{name:"A",code:"a",slots:[{d:0,s:600,e:680,b:mon}]},{name:"B",code:"b",slots:[{d:1,s:620,e:690,b:tue}]}];
  const P={tt,ateMeal:{"점심":true}},n={tt,home,arch:"fresh",loc:home,obj:{},path:[]};
  const special={arch:"prof",fixed:true,sched:[{h0:0,h1:24,b:home}],loc:home,obj:{},path:[]};
  const noop=()=>{},mem=new Map();
  const env={
    P,npcs:[n,special],COURSES:tt,roomName:()=>"",rnd:()=>0,pick:a=>a[0],LIB:mon,OUT_E:home,OUT_GATE:home,FOODS:[mon],CLUBS:[],SU:tue,
    STMAX:()=>100,window:{},localStorage:{getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)},$:()=>({}),toast:noop,
    HK:noop,post:noop,seedRumor:noop,activeRumor:()=>null,autoPost:noop,attendCheck:noop,npcMinute:noop,prepareOccupiedOrigins:noop,
    buses:[],CATS:[],A:{ROLES:{student:{name:"Student"}},startRole:noop,renderUI:noop},
    R:{cnt:{}},M:{},S:{},W:{},setTitle:noop,noop
  };
  const code=[
    "let rumAcc=0,sideDirty=false;",
    part("let tmin=","const dateOf="),"const dateOf=String;let lastMin=Math.floor(tmin);",
    part("function mkSched(","function npcTT("),part("function slotTarget(","for(const a in ARCH)"),
    part("function newDayClasses(){","function ttHTML("),
    part("function sleep(wake,","/* ───────── 시뮬레이션"),
    part("function simStep(","function clearBubble("),part("function onMinute(","function autoPost("),
    part("function restore(j)","/* ─",more),
    "const G={P,npcs,COURSES,dayIdx,wday,toast,closeCard:noop,markSide:noop,simStep,sleep,restore,newDayClasses,mkSched,"+part("get t(){return tmin}",",simStep,enterBuilding")+"};",
    "npcs[0].sched=mkSched('fresh',npcs[0]);newDayClasses();return G;"
  ].join("\n");
  return {g:new Function(...Object.keys(env),code)(...Object.values(env)),n,P,mon,tue,special,window:env.window};
}
function nextDay({g,n,P,tue,mon}){
  assert.equal(g.wday(),1);
  assert(n.sched.some(s=>s.b===tue&&s.h1===690/60),"no Tuesday lecture");
  assert(!n.sched.some(s=>s.b===mon&&s.h1===680/60),"Monday lecture still scheduled");
  assert.deepEqual(P.classes.map(c=>c.code),["b"]);
  assert.deepEqual(P.ateMeal,{});
}
test("Dorm sleep crosses midnight once, refreshing both timetables and meals",()=>{
  const ctx=campus(),fixed=ctx.special.sched;
  ctx.g.t=21*60;
  ctx.g.sleep();
  assert.equal(ctx.special.sched,fixed);
  nextDay(ctx);
});
test("Continue into another day restores the student and NPC timetable together",()=>{
  const ctx=campus(),{g}=ctx;
  g.restore({role:"student",t:1440+9*60,lv:4,xp:2,P:{tt:["a","b"],x:60,z:-71,pay:7600},S:{},W:{}});
  assert.deepEqual([g.P.x,g.P.z,g.P.pay],[60,-71,7600]);
  nextDay(ctx);
});
test("Same-day clock adjustments preserve schedules, meals and attendance",()=>{
  const {g,n,P}=campus(),before=n.sched;
  P.classes[0].st="done";g.t=20*60;
  assert.equal(n.sched,before);
  assert.equal(P.classes[0].st,"done");
  assert(P.ateMeal["점심"]);
});
test("Ordinary midnight still switches day. Shared-clock sleep never skips ahead",()=>{
  const ctx=campus(),{g,n,P,window}=ctx;
  g.t=1439;window.__mclock={speed:1};
  const before=n.sched;g.sleep();
  assert.equal(g.t,1439);assert.equal(n.sched,before);assert(P.ateMeal["점심"]);
  g.simStep(1,true);
  nextDay(ctx);
});
test("A 4am wake-up changes the day. Waking again at 8am keeps that morning's progress",()=>{
  const ctx=campus(),{g,n,P}=ctx;
  g.t=23*60;g.sleep(4);
  nextDay(ctx);
  const plan=n.sched;
  P.ateMeal["아침"]=true;g.sleep();
  assert.equal(g.dayIdx(),1);assert.equal(n.sched,plan);assert(P.ateMeal["아침"]);
});
test("A jump to Sunday clears classes, and Monday restores only the new week's lecture",()=>{
  const {g,P,n,mon,tue}=campus();
  g.t=6*1440+9*60;
  assert.deepEqual(P.classes,[]);
  assert(!n.sched.some(s=>s.h1===680/60||s.h1===690/60));
  g.t=7*1440+9*60;
  assert.deepEqual(P.classes.map(c=>c.code),["a"]);
  assert(n.sched.some(s=>s.b===mon&&s.h1===680/60));
  assert(!n.sched.some(s=>s.b===tue&&s.h1===690/60));
});
