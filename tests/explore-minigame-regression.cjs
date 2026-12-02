/* Real explore.js, deterministic card/timer fixture. */
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"../explore.js"),"utf8");
let passed=0,failed=0;
function check(name,fn){try{fn();passed++;console.log("PASS "+name);}catch(e){failed++;console.error("FAIL "+name+": "+e.message);}}
function setup(){
 let day=4, title="", cash=0, experience=0, count=0, markers={}, actions={}, saved={}, timers=new Map();
 const card={hidden:true}, ids=["twBar","twZone","twDot","twTxt","clT","clG","exCloverResult"];
 const element=()=>({style:{},textContent:"",children:[],appendChild(b){this.children.push(b);}});
 const mark=html=>{markers={};for(const id of ids)if(html.includes('id="'+id+'"'))markers[id]=element();};
 const cbody={set innerHTML(html){mark(html);}},cacts={set innerHTML(html){actions={};}};
 const document={getElementById(id){return id==="card"?card:id==="cbody"?cbody:id==="cacts"?cacts:markers[id]||null;},createElement:element};
 const G={P:{x:0,z:0,rep:0},dayIdx:()=>day,toast(){},cardOpen(t,_,html){title=t;mark(html);actions={};card.hidden=false;},closeCard(){card.hidden=true;},act(label,fn){actions[label]=fn;}};
 const window={},localStorage={getItem(k){return saved[k]||null;},setItem(k,v){saved[k]=v;}};
 const tail=/\nboot\(\);\n\}\)\(\);\s*$/;
 assert.ok(tail.test(source));
 const script=source.replace(tail,"\nG=fixture.G;A=fixture.A;X={};window.api={S,tower,clover};\n})();");
 new Function("window","document","localStorage","fixture","setInterval","clearInterval",script)(window,document,localStorage,{G,A:{xp(n){experience+=n;},pay(n){cash+=n;}}},fn=>{timers.set(++count,fn);return count;},id=>timers.delete(id));
 return {...window.api,G,card,day:n=>day=n,title:()=>title,cash:()=>cash,xp:()=>experience,
  button:s=>actions[s],win:()=>markers.clG.children.find(b=>b.textContent==="🍀").onclick, timer:()=>[...timers.values()][0],timerCount:()=>timers.size,
  saved:()=>JSON.parse(saved["gwanak-explore-v1"]||"{}")};
}
check("clover success once per day including direct API",()=>{const x=setup();x.clover();x.win()();assert.equal(x.cash(),3000);x.clover();assert.match(x.title(),/클로버/);assert.equal(x.timerCount(),0);assert.equal(x.S.clover,1);});
check("closed clover cannot pay or consume daily attempt",()=>{const x=setup();x.clover();const old=x.win();x.G.closeCard();old();assert.equal(x.cash(),0);assert.equal(x.S.cloverDay,-9);});
check("detached clover cannot overwrite another card",()=>{const x=setup();x.clover();const old=x.win();x.G.cardOpen("other","","");old();assert.equal(x.title(),"other");assert.equal(x.cash(),0);});
check("active clover cannot reroll by opening again",()=>{const x=setup();x.clover();const timer=x.timer(),win=x.win();x.clover();assert.equal(x.timer(),timer);assert.equal(x.win(),win);});
check("old clover timeout cannot stop a newer tower",()=>{const x=setup();x.clover();const old=x.timer();x.tower();old();assert.equal(x.timerCount(),1);});
check("previous clover result button cannot close unrelated card",()=>{const x=setup();x.clover();x.win()();const old=x.button("일어난다");x.G.cardOpen("other","","");old();assert.equal(x.card.hidden,false);});
check("valid clover award is persisted and available next day",()=>{const x=setup();x.clover();x.win()();assert.equal(x.saved().cloverDay,4);assert.equal(x.saved().clover,1);assert.equal(x.G.P.rep,1);x.day(5);x.clover();x.win()();assert.equal(x.cash(),6000);});
check("clover timeout consumes attempt without reward",()=>{const x=setup();x.clover();const t=x.timer();for(let i=0;i<12;i++)t();assert.equal(x.cash(),0);assert.equal(x.saved().cloverDay,4);assert.equal(x.timerCount(),0);});
check("old tower end cannot award XP or overwrite newer card",()=>{const x=setup();x.tower();const end=x.button("그만 쌓기");x.G.cardOpen("other","","");end();assert.equal(x.xp(),0);assert.equal(x.title(),"other");});
check("closed tower cannot award XP",()=>{const x=setup();x.tower();const end=x.button("그만 쌓기");x.G.closeCard();end();assert.equal(x.xp(),0);});
check("active tower cannot reset by opening again",()=>{const x=setup();x.tower();const timer=x.timer();x.tower();assert.equal(x.timer(),timer);});
check("valid tower end preserves XP and allows retry",()=>{const x=setup();x.tower();x.button("그만 쌓기")();assert.equal(x.xp(),5);x.button("한 번 더")();assert.equal(x.timerCount(),1);});
check("old tower retry cannot replace another card",()=>{const x=setup();x.tower();x.button("그만 쌓기")();const retry=x.button("한 번 더");x.G.cardOpen("other","","");retry();assert.equal(x.title(),"other");});
check("old tower timer cannot stop current clover",()=>{const x=setup();x.tower();const old=x.timer();x.clover();old();assert.equal(x.timerCount(),1);});
console.log(passed+"/"+(passed+failed)+" passed");if(failed)process.exitCode=1;
