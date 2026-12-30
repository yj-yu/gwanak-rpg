// node tests/run.js tests/level-notices.js
// Trigger a level, including its queued perk choice, stat changes, skill points and badge.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const read=f=>fs.readFileSync(f,"utf8");
function part(f,a,b){const s=read(f),i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j);}
const line=(f,start)=>part(f,start,"\n");
const start=[
  line("index.html","function toast(t){"),
  line("index.html","function cardOpen(title,sub,html){"),
  line("index.html","function badge(id,label){")
].join("\n");
const core=part("core-loop.js","/* ───────── 손맛","function bump(");
const role=part("rpg.js","const PERKS=","/* ───────── 공용 효과")+part("rpg.js","const mulEff=","function pay(")+part("rpg.js","function levelUp(lv)","/* ───────── 사건 카드");
const world=line("rpg-world.js","const SN=")+"\n"+line("rpg-world.js","const MAIN=")+"\n"+part("rpg-world.js","X.levelUp=lv=>","X.staRefund=");
const deep=part("rpg-deep.js","const spSync=","X.xpMul=");
const tree=part("rpg-tree.js","function lvNote(lv)","/* ───────── 저장");
async function run(b,width,height,quiet){
 const p=await b.newPage({viewport:{width,height},isMobile:width<960,hasTouch:width<960});
 const errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("console",e=>{if(e.type()==="warning"&&e.text().includes("[Vitals]"))errors.push(e.text());});
 const url=process.argv[2]+"?server=off&rpg=1&fb=1";
 const body='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">'+part("index.html","<style>","</style>")+'</style><body><div id="toasts"></div>'+line("index.html",'<div id="card" class="panel"');
 await p.route(url,r=>r.fulfill({body,contentType:"text/html"}));
 await p.clock.install();await p.goto(url);
 await p.addStyleTag({content:read("ui.css")+line("rpg.js",".perks{")+line("rpg.js",".perks button{")});
 const mock=`(()=>{
   const $=id=>document.getElementById(id),pk=a=>a[0],T=(f,d)=>{try{return f()}catch{return d}},E=String,esc=String;
   const now=new Date();
   localStorage.setItem("gwanak.funboost.v1",JSON.stringify({day:[now.getFullYear(),now.getMonth()+1,now.getDate()].join("-")}));
   window.sounds=[];window.__audio={play:s=>sounds.push(s)};window.__net={on(){}};
   const P={pay:0,st:2,x:0,z:0,ateMeal:{},badges:new Set()},post=()=>{},G=window.__g={P,speed:0,toast,cardOpen,badge,closeCard:()=>$("card").hidden=true,dayIdx:()=>0,hourOf:()=>12};
   @@start@@
   const state=window.__rpg={lv:1,role:"student",xp:0,xpDay:0,started:true,queue:[],perks:new Set()};
   window.RPG={_:{R:state,ROLES:{student:{name:"새내기"}}}};window.RPGSave={register(){}};
   const D={spGot:0,sp:0},stats={STA:0,INT:0,CHA:0,LUK:0};
   const ext=window.RPGX={_:{stat:k=>stats[k]}};
   {
     const A=RPG._,X=ext,W={stats};
     @@world@@
   }
   const up=(()=>{
     const r=state,R=()=>r,started=()=>true,TEST=false,bump=()=>{},calm=()=>false,L=k=>k;
     @@core@@
     return watch;
   })();
   const R=state,h=()=>12,rr=()=>0,has=()=>false,cl=(x,a,b)=>Math.max(a,Math.min(b,x)),renderUI=()=>{};
   const points=()=>({left:R.lv-1}),MILE=[[50],[100],[150]],open=()=>{};
   @@tree@@
   const X=(k,...a)=>{const result=ext[k]?.(...a);if(k==="levelUp")setTimeout(()=>lvNote(a[0]),1200);return result;};
   @@deep@@
   @@role@@
   const shown=window.shown=[];
   window.ultimate=()=>lvNote(50);
   window.test={up,run(){
     new MutationObserver(ms=>{for(const m of ms)for(const e of m.addedNodes)if(e.classList?.contains("nt-t"))shown.push(e.querySelector("b")?.textContent);}).observe($("nt-stack"),{childList:true});
     Vitals.hp=1;Vitals.mp=1;
     xp(need());spSync();up();state.queue.shift()();
   },get:()=>({sp:D.sp,stats,badges:[...P.badges],lv:R.lv,perks:[...R.perks],hp:Vitals.hp,mp:Vitals.mp,st:P.st,max:[Vitals.max,Vitals.mpMax,Vitals.stMax]})};
 })();`;
 await p.addScriptTag({content:mock.replace(/@@(\w+)@@/g,(_,k)=>({core,deep,role,tree,world,start})[k])});
 for(const k of ["ui-notify","vitals","fun-boost","ui-phone","ui-refine"])await p.addScriptTag({content:read(k+".js")});
 await p.clock.runFor(1500);
 await p.evaluate(q=>{Notify.dnd(q);test.up();},quiet);
 await p.clock.fastForward(4400);await p.evaluate(()=>test.run());await p.clock.runFor(700);
 const snap=()=>p.evaluate(()=>{
   const rect=s=>{const el=document.querySelector(s);if(!el?.getClientRects().length)return null;const {x,y,width:w,height:h}=el.getBoundingClientRect();return [x,y,w,h].map(Math.round);};
   return {...test.get(),top:Array.from(document.querySelectorAll(".nt-t b"),el=>el.textContent),shown,log:Notify.list().map(n=>[n.title,n.read,n.text]),unread:Notify.unread,sounds,
     detail:document.querySelector('#cbody .note')?.textContent,grid:rect("#perkGrid"),card:rect("#card"),flash:rect("#vt-lvup"),line:rect("#vt-lvup small"),options:document.querySelectorAll("#perkGrid button").length};
 });
 const active=await snap();
 if(process.argv[3]&&process.argv[3]!==".")await p.screenshot({path:path.join(process.argv[3],width+(quiet?"-quiet":"")+".png")});
 await p.clock.runFor(850);const choice=await snap();
 const pick=p.locator("#perkGrid button").first();
 if(width<960)await pick.tap({timeout:4500});else await pick.press("Enter",{timeout:4500});
 await p.clock.fastForward(3800);
 const after=await snap();
 console.log(JSON.stringify({width,height,quiet,active,choice,after,errors}));
 assert.deepEqual(errors,[]);assert.equal(active.options,3);assert.equal(active.sp,1);assert.equal(active.lv,2);assert.deepEqual(active.badges,["lv2"]);
 assert.deepEqual([active.hp,active.mp,active.st],active.max);
 assert.equal(after.perks.length,1);assert.equal(after.card,null);
 assert.equal(active.flash,null);assert.deepEqual(choice.shown,[]);assert.equal(choice.unread,0);
 assert(active.grid[1]>=active.card[1]);assert(active.grid[1]+active.grid[3]<=height);
 assert.match(active.detail,/지능 \+1, 체력 \+1/);assert.deepEqual(choice.sounds,[]);
 assert(choice.log.some(([t,r,s])=>r&&t.includes("Lv 2")&&s.includes("+최대 HP 7")&&s.includes("모두 회복")));
 assert(choice.log.some(([t,r])=>r&&t.includes("스킬 포인트 +1")));
 assert(choice.log.some(([t,r])=>r&&t.includes("레벨 2")));
 assert(choice.log.some(([t,r])=>r&&t.includes("점수 1점")));
 assert(choice.log.some(([t,r,s])=>r&&t.includes("Lv 2")&&s.includes("다음 목표")));
 assert.deepEqual(choice.stats,{STA:1,INT:1,CHA:0,LUK:0});
 assert.equal(after.log[0][0],"특성: 튼튼한 다리");
 await p.clock.fastForward(2600);
 await p.evaluate(()=>{Notify.dnd(false);ultimate();});
 const milestone=await snap();assert.equal(milestone.top.length,1);assert.match(milestone.top[0],/Lv 50/);
 await p.clock.fastForward(8100);
 await p.evaluate(q=>{
   Notify.dnd(q);sounds.length=0;__rpg.lv=5;
   RPGX.levelUp(5);RPGX.levelUp(5);
 },quiet);
 const bonus=await p.evaluate(()=>({paid:__g.P.pay,sounds,notes:Notify.list().filter(n=>n.title.includes("이정표")).length}));
 assert.equal(bonus.paid,10000);assert.equal(bonus.notes,1);assert.equal(bonus.sounds.length,quiet?0:1);
 await p.close();
}
(async()=>{const b=await chromium.launch();try{
 for(const [w,h] of [[320,568],[844,390],[1080,720]])for(const q of [false,true])await run(b,w,h,q);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
