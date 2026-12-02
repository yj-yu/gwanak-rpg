/* Actual explore.js with boot replaced only to inject a deterministic world/card fixture. */
const fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"../explore.js"),"utf8");
const assert=require("node:assert/strict");
let passed=0,failed=0;
function check(name,fn){try{fn();passed++;console.log("PASS "+name);}catch(e){failed++;console.error("FAIL "+name+": "+e.message);}}
function setup(){
  let day=4, markers={}, actions={}, cash=0, body="", title="";
  const card={hidden:true},cbody={insertAdjacentHTML(_,html){body+=html;}},saved={};
  const nodes=[[200,0],[400,0],[600,0],[800,0]];
  const B=nodes.map((c,i)=>({i,dong:String(i+1),door:i,c,ground:0,label:"B"+i}));
  const document={getElementById(id){return id==="card"?card:id==="cbody"?cbody:markers[id]||null;}};
  const G={P:{x:0,z:0},B,NAMED:B,NODES:nodes,BASE:0,dayIdx:()=>day,toast(){},post(){},
    cardOpen(t,_,html){title=t;body=html;markers={};for(const id of ["exHuntStep","exHuntResult","exMap"])if(html.includes('id="'+id+'"'))markers[id]={getContext(){return {fillRect(){},beginPath(){},arc(){},fill(){}};}};actions={};card.hidden=false;},
    closeCard(){card.hidden=true;},act(label,fn){actions[label]=fn;}};
  const window={},localStorage={getItem(k){return saved[k]||null;},setItem(k,v){saved[k]=v;}};
  const tail=/\nboot\(\);\n\}\)\(\);\s*$/;
  assert.ok(tail.test(source),"fixture injection point");
  const script=source.replace(tail,"\nG=fixture.G;A=fixture.A;X={};window.api={S,newHunt,huntCard,huntTick,book};\n})();");
  new Function("window","document","localStorage","fixture",script)(window,document,localStorage,{G,A:{pay(n){cash+=n;},xp(){}}});
  const a=window.api;
  return {...a,G,card,day:n=>{day=n;},button:label=>actions[label],title:()=>title,cash:()=>cash,
    saved:()=>JSON.parse(saved["gwanak-explore-v1"]||"{}"),
    start(){const h=a.newHunt();a.huntCard();return h;},
    visit(){const b=B[a.S.hunt.steps[a.S.hunt.i]];G.P.x=b.c[0];G.P.z=b.c[1];a.huntTick();}};
}
const hint="힌트: 답 보기 (보상 절반)",discard="쪽지를 버린다",go="찾으러 간다";
check("active hunt cannot be replaced",()=>{const x=setup(),h=x.start();assert.equal(x.newHunt(),null);assert.equal(x.S.hunt,h);});
check("discard does not permit reissue on the same day",()=>{const x=setup();x.start();x.button(discard)();assert.equal(x.newHunt(),null);assert.equal(x.S.hunt,null);assert.equal(x.saved().huntDay,4);});
check("active hunt survives day rollover",()=>{const x=setup(),h=x.start();x.day(5);assert.equal(x.newHunt(),null);assert.equal(x.S.hunt,h);});
check("old step hint cannot penalize the new step",()=>{const x=setup();x.start();const old=x.button(hint);x.visit();old();assert.equal(x.S.hunt.hint,false);assert.equal(x.S.hunt.i,1);assert.equal(typeof x.button(hint),"function");});
check("old step discard does not erase progress",()=>{const x=setup();x.start();const old=x.button(discard);x.visit();old();assert.equal(x.S.hunt.i,1);});
check("closed card callback cannot change hunt",()=>{const x=setup();x.start();const old=x.button(hint);x.G.closeCard();old();assert.equal(x.S.hunt.hint,false);});
check("detached button cannot close unrelated card",()=>{const x=setup();x.start();const old=x.button(go);x.G.cardOpen("other","","other");old();assert.equal(x.card.hidden,false);assert.equal(x.title(),"other");});
check("reopened card invalidates older discard",()=>{const x=setup();x.start();const old=x.button(discard);x.huntCard();old();assert.ok(x.S.hunt);});
check("old discard cannot erase next day's hunt",()=>{const x=setup();x.start();const old=x.button(discard);old();x.day(5);const h=x.start();old();assert.equal(x.S.hunt,h);});
check("valid hint persists and halves final reward",()=>{const x=setup();x.start();x.button(hint)();assert.equal(x.saved().hunt.hint,true);for(let i=0;i<3;i++)x.visit();assert.equal(x.S.hunts,1);assert.equal(x.S.hunt,null);assert.ok(x.cash()>=4000&&x.cash()<=7500);assert.match(x.title(),/보물 발견/);x.huntTick();assert.equal(x.S.hunts,1);});
check("unhinted completion keeps full reward and daily limit",()=>{const x=setup();x.start();for(let i=0;i<3;i++)x.visit();assert.ok(x.cash()>=8000&&x.cash()<=15000);assert.equal(x.newHunt(),null);x.day(5);assert.ok(x.newHunt());});
check("closed book issue action cannot start hunt",()=>{const x=setup();x.book();const old=x.button("📜 오늘의 보물 쪽지 받기");x.G.closeCard();old();assert.equal(x.S.hunt,null);assert.equal(x.card.hidden,true);});
check("detached book issue cannot replace unrelated card",()=>{const x=setup();x.book();const old=x.button("📜 오늘의 보물 쪽지 받기");x.G.cardOpen("other","","other");old();assert.equal(x.S.hunt,null);assert.equal(x.title(),"other");});
check("reopened book invalidates older action",()=>{const x=setup();x.book();const old=x.button("📜 오늘의 보물 쪽지 받기");x.book();old();assert.equal(x.S.hunt,null);x.button("📜 오늘의 보물 쪽지 받기")();assert.ok(x.S.hunt);});
check("detached book resume does not replace other UI",()=>{const x=setup();x.start();x.book();const old=x.button("📜 보물 쪽지 다시 보기");x.G.cardOpen("other","","other");old();assert.equal(x.title(),"other");});
check("detached reward confirm cannot close other UI",()=>{const x=setup();x.start();for(let i=0;i<3;i++)x.visit();const old=x.button("확인");x.G.cardOpen("other","","other");old();assert.equal(x.card.hidden,false);});
check("valid reward confirm closes only reward",()=>{const x=setup();x.start();for(let i=0;i<3;i++)x.visit();x.button("확인")();assert.equal(x.card.hidden,true);});
console.log(passed+"/"+(passed+failed)+" passed");if(failed)process.exitCode=1;
