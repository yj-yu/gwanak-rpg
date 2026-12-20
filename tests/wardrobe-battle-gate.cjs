// Replay the real encounter and UI gates. Only entry into battle is recorded.
// No account, live server, renderer or saved data.
'use strict';
const assert = require('node:assert/strict');
const source = require('node:fs').readFileSync('wild.js','utf8');
function slice(start,end) {
  const i=source.indexOf(start), j=source.indexOf(end,i);
  assert(i>=0 && j>i);
  return source.slice(i,j);
}
const boot = new Function('window','document','G','performance','battle',`
 const T=true, X={}, FX=[], $=()=>null, dexOpen=()=>false, gy=()=>0;
 const rollStep=()=>{}, animFoe=()=>{}, place=()=>{}, fxTick=()=>{}, stat=()=>2, lv=()=>4;
 let BT=null;
 `+slice('const ENG=','function labelDraw(')+slice('const busy=()=>{const P=G.P;', 'function roll(){')+
    slice('function target(){if(BT)', 'function css(){')+
 `mons.push({w:{},st:'idle',born:0,wt:6,qt:6,x:2,z:0});
  return {frame,uiWhy,calm,monster:mons[0]};`);
function run(delay) {
  const entered=[];
  const window={__rpg:{started:true},CampusAvatar:{isOpen:false}};
  const document={body:{classList:{contains:()=>false}},querySelector:()=>null};
  const clock={time:1000,now(){return this.time}};
  const g={P:{x:0,z:0},speed:1,buildingAt:()=>false};
  const w=boot(window,document,g,clock,m=>entered.push(m));
  assert(w.calm()); // Prime the 200ms menu cache.
  window.CampusAvatar.isOpen=true;
  clock.time+=delay;
  w.frame(.035);
  const open=entered.length;
  const why=w.uiWhy();
  clock.time+=900;
  w.frame(.035);
  const still=entered.length;
  window.CampusAvatar.isOpen=false;
  clock.time+=40;
  w.frame(.035);
  console.log({delay,why,open,still,closed:entered.length});
  assert.deepEqual([open,still,entered.length],[0,0,1]);
  assert.equal(entered[0],w.monster);
  assert.equal(g.speed,1);
}
run(10);
run(400);
