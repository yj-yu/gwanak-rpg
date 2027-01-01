// node tests/side-idle.cjs
// Repeated side-panel ticks must not reparse markup or wake the translator.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
function cut(file,start,end){
  const s=fs.readFileSync(require.resolve("../"+file),"utf8");
  const i=s.indexOf(start),j=s.indexOf(end,i);
  assert(i>=0&&j>i,file);return s.slice(i,j);
}
const els={},writes=[];
function make(id,opts={}){
  const el=els[id]={...opts};
  for(const key of ["innerHTML","textContent"]){
    let current;
    Object.defineProperty(el,key,{get:()=>current,set:value=>{writes.push(id);current=value;}});
  }
  return el;
}
for(const id of ["todo","feed","dex","rumors","goalSec","goalDaily","goalStars"])make(id);
make("card",{hidden:true});
make("exDet",{dataset:{pn:"ready"},querySelector:()=>els.signal});
make("signal");
const $=id=>els[id];
const P={classes:[],quests:[],ateMeal:{},dexB:new Set(),dexC:new Set(),dexF:new Set(),badges:new Set(),rum:new Set(),x:3,z:0};
const feed=[],npcs=[{rum:new Set()}],R={started:true,role:"student"};
const input={now:8,rumor:null,hook:null,stars:0};
const draw=new Function("$","P","feed","npcs","input",`
  const tmin=0,COURSES=[],NAMED=[],_hudPrev={},wday=()=>1,hourOf=()=>input.now;
  const activeRumor=()=>input.rumor,HK=()=>input.hook,esc=String,fmt=String;
`+cut("index.html","let sideDirty=true;","const _hudPrev=")+
  "return ()=>{sideDirty=true;flushSide();};")($,P,feed,npcs,input);
const Z={daily:{role:"student",items:[{done:false,v:0}]}};
const daily=new Function("$","R","Z","input",
  `
  const GOALS={student:true},E=String,RANKN=["A"];
  const rankOf=()=>0,starsOf=()=>input.stars,dailyProg=it=>[it.v,7,{n:"Class"}];
`+cut("rpg-goals.js","function sidePanel()","function addUI()")+"return sidePanel;")($,R,Z,input);
const S={frag:[]};
const detector=new Function("$","G","R","S",'const FR=[{id:1,c:[0,0]}];'+
  cut("explore.js","function detector()","function find()")+"return detector;")($,{P},R,S);
function tick(...expected){
  draw();daily();detector();
  assert.deepEqual(writes.splice(0).sort(),expected.sort());
}
tick("todo","feed","rumors","dex","goalStars","goalDaily","signal");
for(let n=0;n<1000;n++){P.x=n%6;tick();}
input.hook=["<li>New</li>"];tick("todo");assert.equal(els.todo.innerHTML,input.hook[0]);
input.hook=null;tick("todo");
input.now=22;tick("todo");
P.classes.push({name:"New class",room:"101",h:15});tick("todo");
P.classes[0].st="miss";tick("todo");
P.quests.push({title:"Walk",from:{name:"Prof"}});tick("todo");
P.quests[0].done=true;tick("todo","dex");
input.rumor={id:3,text:"Test"};tick("rumors");
npcs[0].rum.add(3);tick("rumors");
P.rum.add(3);tick("rumors");
input.rumor=null;tick("rumors");
feed.unshift({who:"A",txt:"News",t:"9"});tick("feed");
P.dexF.add("Meal");tick("dex");
Z.daily.items[0].v=7;tick("goalDaily");
Z.daily.items[0].done=true;tick("goalDaily");
input.stars++;tick("goalStars");
R.role="other";tick();assert.equal(els.goalSec.hidden,true);
R.role="student";tick();assert.equal(els.goalSec.hidden,false);
P.x=8;tick("signal");assert.match(els.signal.innerHTML,/▮▮▮▮▯/);
P.x=16;tick("signal");P.x=26;tick("signal");P.x=45;tick("signal");
P.x=46;tick();assert.equal(els.exDet.hidden,true);
P.x=45;tick();assert.equal(els.exDet.hidden,false);
els.card.hidden=false;tick();assert.equal(els.exDet.hidden,true);
els.card.hidden=true;S.frag.push(1);tick();assert.equal(els.exDet.hidden,true);
// New panels must receive the same values even after a previous one closed.
make("signal");make("feed");make("goalDaily");S.frag.pop();tick("signal","feed","goalDaily");
console.log("PASS 1,000 idle side-panel ticks, live feeds, dates, quests, goals, signal and element replacement");
