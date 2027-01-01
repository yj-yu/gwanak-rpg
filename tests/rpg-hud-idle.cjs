// node tests/rpg-hud-idle.cjs
// Count writes to the same elements that the translator and mobile HUD see.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../rpg.js"),"utf8");
function cut(start,end){
  const i=code.indexOf(start),j=code.indexOf(end,i);
  assert(i>=0 && j>i);return code.slice(i,j);
}
const fields={},writes=[];
function make(id){
  const field=fields[id]={style:{}};
  for(const prop of ["title","textContent","innerHTML","width"]){
    let value;
    Object.defineProperty(prop==="width"?field.style:field,prop,{
      get:()=>value,set:v=>{writes.push(id+"."+prop);value=v;}
    });
  }
}
"Role Lv Xp Stats Week Goals Tip Extra".split(" ").forEach(id=>make("rpg"+id));
const G={P:{major:"History"}},R={role:"student",lv:3,xp:2,s:{},club:"A&B",cnt:{attend:0,study:0,meals:0}};
const ro={icon:"*",name:"Student",goals:[["attend","Class",2],["meals","Lunch",1]]};
const hooks={statRows:[["<row>",3]],sideHTML:"<i>news</i>"};
let day=0,tip="Visit the gate";
const refresh=Function("$","G","R","roleOf","X","need","day","tip",[
  cut("const E=s=>","\n"),cut("const LVCAP=","\n"),
  cut("function goalVal(","/*"),"return renderUI;"
].join("\n"))(id=>fields[id],G,R,()=>ro,k=>hooks[k],()=>7,()=>day,()=>tip);
refresh();
assert.equal(fields.rpgRole.title,fields.rpgRole.textContent);
assert.match(fields.rpgRole.title,/History/);
assert.match(fields.rpgStats.innerHTML,/A&amp;B/);
assert.match(fields.rpgStats.innerHTML,/&lt;row&gt;/);
assert.match(fields.rpgGoals.innerHTML,/0\/2/);
assert.equal(fields.rpgExtra.innerHTML,hooks.sideHTML);
assert.equal(fields.rpgXp.style.width,(100*2/7)+"%");
const initial=writes.length;
function expect(...changed){
  writes.length=0;refresh();assert.deepEqual(writes.sort(),changed.sort());
}
writes.length=0;
for(let i=0;i<1000;i++)refresh();
console.log({initial,repeated:writes.length});
assert.equal(writes.length,0,"unchanged HUD wrote into the DOM");
fields.rpgStats.innerHTML="translated";
fields.rpgRole.textContent="translated";
expect();
assert.equal(fields.rpgRole.textContent,"translated");
assert.equal(fields.rpgStats.innerHTML,"translated");
R.xp++;expect("rpgLv.textContent","rpgXp.width");
R.cnt.study=.6;expect();
R.cnt.study=1;expect("rpgStats.innerHTML");
R.cnt.attend=2;expect("rpgGoals.innerHTML","rpgStats.innerHTML");
assert.match(fields.rpgGoals.innerHTML,/class="done">Class/);
hooks.statRows[0][1]=4;expect("rpgStats.innerHTML");
hooks.sideHTML="";day=1;tip="Collect";
expect("rpgWeek.textContent","rpgTip.textContent","rpgExtra.innerHTML");
ro.name="Scholar";expect("rpgRole.textContent","rpgRole.title");
make("rpgStats");expect("rpgStats.innerHTML");
assert.match(fields.rpgStats.innerHTML,/A&amp;B/);
expect();
R.role="staff";ro.name="Staff";Object.assign(R.cnt,{desk:5,deskOk:4,fix:1,offwork:2});
expect("rpgRole.textContent","rpgRole.title","rpgStats.innerHTML");
assert.match(fields.rpgStats.innerHTML,/80%/);expect();
console.log("PASS role, bar, progress, translated labels, extensions and replaced nodes");
