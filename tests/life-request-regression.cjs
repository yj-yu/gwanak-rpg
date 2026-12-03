// Real life-board functions with deterministic DOM/state fixture.
const fs=require("node:fs");
function suite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing fixture anchor "+a);return source.slice(i,j)};
 const boot=new Function("window","localStorage",String.raw`
  const I18N={L:(ko,en)=>ko},archL=String;
  const items={americano:{n:"coffee",d:"drink"},tumbler:{n:"cup"},boots:{n:"boots"}};
  const X={_:{ITEMS:items},_deep:{MATS:{},addMat(){}},_story:{giveTitle(){}}};
  const R={started:true,cnt:{meals:3,study:100},climb:0},D={wins:7,mat:{bean:30,paper:30,herb:30,yarn:30}};
  let date=10,earned=0,given=[],opens=0,buttons=[],acts={},nodes={card:{hidden:true}};
  const newBoard=()=>({day:10,week:1,offers:[],weekly:[],active:[],seq:0,coin:20,doneN:0,streak:0,lastDay:-1});
  const state=()=>({board:newBoard(),cnt:{talkA:{},walk:0},cook:{serve:0},dish:[],bundles:[]});
  let L=state();
  const E=String,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),day=()=>date,roleActs=()=>0,$=id=>nodes[id],xp=n=>{earned+=n},give=id=>given.push(id),syncQuests=()=>{};
  const G={P:{pay:0,rep:0,x:0,z:0},B:[],npcs:[],hAt:()=>50,toast(){},dateOf:String,closeCard(){nodes.card.hidden=true},act(name,fn){acts[name]=fn},post(){}};
  const makeReq=()=>({uid:++L.board.seq,kind:"cnt",key:"wildWins",n:1,title:"patrol",client:"club",ask:"explore",done:false,rw:{money:3000,xp:40,coin:1}});
  const mkReq=weekly=>({...makeReq(),weekly:!!weekly});
  const document={querySelectorAll:sel=>buttons.filter(b=>sel.includes("[data-drop]")?b.dataset.drop!==undefined:b.dataset.acc!==undefined),createElement:()=>({})};
  function card(t,sub,html){opens++;nodes={card:{hidden:false}};buttons=[];acts={};
   for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]={children:[],appendChild(b){this.children.push(b)}};
   for(const m of html.matchAll(/data-acc="(\d+)"/g))buttons.push({dataset:{acc:m[1]}});
   for(const m of html.matchAll(/data-drop="(\d+)"/g))buttons.push({dataset:{drop:m[1]}});}
 `+[
  part(source.includes("function wildWins(){")?"function wildWins(){":"function snap(){","/* ───────── 인연"),
  part("const T=(id,kind,title,ask,o)","const tplOk="),
  part("function boardRefresh(force)","/* ───────── 도감")
 ].join("\n")+`
 return {get L(){return L},get opens(){return opens},get earned(){return earned},get given(){return given},get buttons(){return buttons},get acts(){return acts},get nodes(){return nodes},G,D,R,
   makeReq,offer(){const q=makeReq();L.board.offers.push(q);return q},setDate(d){date=d},restore(){L=state()},other(){card("other","","")},accept,reqDone,boardCard,coinShop,bundleCard,reqProg,snap,TPL,reqTarget,relayNpc:typeof relayNpc==="function"?relayNpc:null,relayVisit:typeof relayVisit==="function"?relayVisit:null};
 `);
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+JSON.stringify(b)+", got "+JSON.stringify(a))};
 const make=(wins=4)=>boot({Wild:{S:{win:wins}}},{getItem:()=>JSON.stringify({win:9})});
 const relay=f=>{const q=f.offer();Object.assign(q,{tpl:"routecheck",kind:"relay",arch:"senior",phase:0,b:0});f.G.B=[{i:0},{i:1}];f.accept(q);return q;};
 const cases=[
  ["relay template exists",()=>{const f=make();eq(f.TPL.some(t=>t.id==="routecheck"&&t.kind==="relay"&&t.arch==="senior"),true)}],
  ["nearest visible matching NPC is the target",()=>{const f=make(),q=relay(f);q.kind="deliver";f.G.npcs=[{arch:"senior",vis:true,x:100,z:0},{arch:"senior",vis:false,x:1,z:0},{arch:"grad",vis:true,x:2,z:0},{arch:"senior",vis:true,x:8,z:0}];const t=f.reqTarget(q);eq(t.c[0],8);eq(t.top,42);f.G.npcs[3].vis=false;eq(t.c[0],100);f.G.npcs=[];eq(t.top,-999)}],
  ["relay requires pickup, correct visit, then NPC report",()=>{const f=make(),q=relay(f),n={arch:"senior"};eq(f.reqProg(q),0);eq(f.relayVisit(q,f.G.B[0]),false);eq(f.relayNpc(q,{arch:"grad"},0),false);eq(f.relayNpc(q,n,0),true);eq(f.reqProg(q),1/3);eq(f.reqTarget(q),f.G.B[0]);eq(f.relayNpc(q,n,0),false);eq(f.relayVisit(q,f.G.B[1]),false);eq(f.relayVisit(q,f.G.B[0]),true);eq(f.reqProg(q),2/3);eq(f.G.P.pay,0);eq(f.relayNpc(q,n,2),true);eq(f.G.P.pay,3000);eq(f.relayNpc(q,n,2),false);eq(f.L.board.doneN,1)}],
  ["early relay reward is rejected",()=>{const f=make(),q=relay(f);f.reqDone(q);eq(f.G.P.pay,0);eq(q.done,false)}],
  ["stale relay after character restore is inert",()=>{const f=make(),q=relay(f);f.restore();eq(f.relayNpc(q,{arch:"senior"},0),false);eq(f.G.P.pay,0)}],
  ["new PvE request template",()=>{const f=make();eq(f.TPL.some(t=>t.id==="wildpatrol"&&t.key==="wildWins"),true)}],
  ["wild wins separate from dungeon wins",()=>{const f=make();eq(f.snap().wildWins,4);eq(f.snap().wins,7)}],
  ["fallback before wild module load",()=>{const f=boot({},{getItem:()=>JSON.stringify({win:9})});eq(f.snap().wildWins,9)}],
  ["invalid wild counter",()=>{eq(make(-1).snap().wildWins,0)}],
  ["accept only once",()=>{const f=make(),q=f.offer();eq(f.accept(q),true);eq(f.accept(q),false);eq(f.L.board.active.length,1)}],
  ["expired offer rejected at rollover",()=>{const f=make(),q=f.offer();f.setDate(11);eq(f.accept(q),false);eq(f.L.board.active.length,0)}],
  ["cloned/stale offer after save restore rejected",()=>{const f=make(),q=f.offer();f.restore();f.offer();eq(f.accept(q),false)}],
  ["reward only active requests and once",()=>{const f=make(),q=f.offer();f.reqDone(q);eq(f.G.P.pay,0);eq(f.accept(q),true);f.reqDone(q);f.reqDone(q);eq(f.G.P.pay,3000);eq(f.earned,40);eq(f.L.board.doneN,1)}],
  ["stale board button after closing",()=>{const f=make();f.offer();f.boardCard();const b=f.buttons[0],n=f.opens;f.G.closeCard();b.onclick();eq(f.opens,n);eq(f.L.board.active.length,0)}],
  ["stale board after restore",()=>{const f=make();f.offer();f.boardCard();const b=f.buttons[0];f.restore();f.offer();b.onclick();eq(f.L.board.active.length,0);eq(f.opens,1)}],
  ["abandon confirmation frees slot without rewards",()=>{const f=make(),q=relay(f);f.boardCard();const drop=f.buttons.find(b=>b.dataset.drop);if(!drop)throw Error("no abandon action");drop.onclick();f.acts["의뢰 포기 확정"]();eq(f.L.board.active.length,0);eq(f.L.board.offers.includes(q),false);eq(f.L.board.coin,20);eq(f.G.P.pay,0);eq(f.earned,0);eq(f.relayNpc(q,{arch:"senior"},0),false);eq(f.accept(q),false)}],
  ["keep request preserves progress",()=>{const f=make(),q=relay(f);q.phase=1;f.boardCard();f.buttons.find(b=>b.dataset.drop).onclick();f.acts["계속 진행"]();eq(f.L.board.active[0],q);eq(q.phase,1)}],
  ["closed abandonment confirmation is inert",()=>{const f=make(),q=relay(f);f.boardCard();f.buttons.find(b=>b.dataset.drop).onclick();const cb=f.acts["의뢰 포기 확정"];f.G.closeCard();cb();eq(f.L.board.active[0],q)}],
  ["restored character invalidates confirmation",()=>{const f=make();relay(f);f.boardCard();f.buttons.find(b=>b.dataset.drop).onclick();const cb=f.acts["의뢰 포기 확정"];f.restore();const q=relay(f);cb();eq(f.L.board.active[0],q)}],
  ["stale drop button cannot replace another card",()=>{const f=make(),q=relay(f);f.boardCard();const b=f.buttons.find(b=>b.dataset.drop);f.other();const opens=f.opens;b.onclick();eq(f.opens,opens);eq(f.L.board.active[0],q)}],
  ["valid board accept still works",()=>{const f=make();f.offer();f.boardCard();f.buttons[0].onclick();eq(f.L.board.active.length,1);eq(f.opens,2)}],
  ["coin shop detached button does not double charge",()=>{const f=make();f.coinShop();const b=f.nodes.coinGrid.children[0];b.onclick();b.onclick();eq(f.L.board.coin,19);eq(f.given.length,1)}],
  ["bundle button cannot donate twice",()=>{const f=make();f.bundleCard();const b=f.nodes.bunGrid.children[0];b.onclick();b.onclick();eq(f.L.bundles.length,1);eq(f.D.mat.bean,27);eq(f.earned,60)}],
  ["closed bundle button has no effect",()=>{const f=make();f.bundleCard();const b=f.nodes.bunGrid.children[0];f.other();b.onclick();eq(f.L.bundles.length,0);eq(f.D.mat.bean,30)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
const result=suite(fs.readFileSync("rpg-life.js","utf8"));
for(const f of result.failures)console.error(f);
console.log((result.total-result.failures.length)+"/"+result.total+" life request regressions passed");
if(result.failures.length)process.exitCode=1;


// Exercise the actual NPC card callbacks, including save replacement and daily rollover.
function npcSuite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing NPC fixture anchor "+a);return source.slice(i,j)};
 const boot=new Function(String.raw`
  const I18N={L:(ko,en)=>ko};
  let date=10,earned=0,gifts=0,granted=0,sync=0,advances=0,closes=0,shown=0,acts={},nodes={};
  const n={id:1,name:"NPC",arch:"fresh",_lifeTalk:10};
  const ev=[3,"story","text"],sp={talk:"fresh",title:"chat"};
  const fresh=()=>({fr:{},board:{active:[{kind:"deliver",phase:0,arch:"fresh",bl:"library"}]},sem:{step:0,occ:"a"},cnt:{talk:0,talkA:{}},day:{}});
  let L=fresh();
  const day=()=>date,$=id=>nodes[id],E=String,archL=String,heartStr=()=>"♥",isBday=()=>false,pk=a=>a[0];
  const frOf=()=>L.fr.n||(L.fr.n={g:-1,t:date,ev:[]});
  const heartEvent=()=>frOf().ev.includes(ev[0])?null:ev,semStep=()=>sp;
  const semAdvance=()=>{advances++;L.sem.step++;return "next"},semShow=()=>card("next","","");
  const giftable=()=>["choco"],giftName=String,gift=()=>{gifts++;frOf().g=date;card("gift","","");};
  const xp=v=>{earned+=v},give=()=>{granted++},syncQuests=()=>{sync++},addFr=()=>{};
  const R={role:"hiker"},G={P:{},act(k,fn){acts[k]=fn},toast(){},closeCard(){closes++;nodes.card.hidden=true}};
  const document={createElement:()=>({})};
  function addIds(html){for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]={children:[],appendChild(b){this.children.push(b)}};}
  function card(t,s,html){shown++;acts={};nodes={card:{hidden:false},cbody:{insertAdjacentHTML(pos,html){addIds(html)}}};addIds(html);}
  let talk;
  const chain=(key,fn)=>{talk=fn};
`+[
   part("function lifeCardGuard(","function boardCard("),
   part("function giftCard(","function gift(n,g)"),
   part('  chain("storyTalk",','  chain("interact",')
 ].join("\n")+String.raw`
  return {n,get L(){return L},get acts(){return acts},get nodes(){return nodes},get earned(){return earned},get gifts(){return gifts},get sync(){return sync},get advances(){return advances},get closes(){return closes},get shown(){return shown},G,open(){card("NPC","","");talk(n)},other(){card("other","","")},restore(){L=fresh()},setDate(d){date=d},giftCard};
`);
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+b+", got "+a)};
 const cases=[
  ["closed talk cannot open gift picker",()=>{const f=boot();f.open();const cb=f.acts["🎁 선물"];f.G.closeCard();const k=f.shown;cb();eq(f.shown,k)}],
  ["valid NPC gift works once",()=>{const f=boot();f.open();f.acts["🎁 선물"]();const b=f.nodes.giftGrid.children[0];b.onclick();b.onclick();eq(f.gifts,1)}],
  ["replaced gift picker cannot gift or close other card",()=>{const f=boot();f.giftCard(f.n);const b=f.nodes.giftGrid.children[0],close=f.acts["닫기"];f.other();b.onclick();close();eq(f.gifts,0);eq(f.closes,0)}],
  ["save replacement invalidates gift picker",()=>{const f=boot();f.giftCard(f.n);const b=f.nodes.giftGrid.children[0];f.restore();b.onclick();eq(f.gifts,0)}],
  ["heart story reward once",()=>{const f=boot();f.open();const cb=f.acts["💗 이야기 (♥3)"];cb();cb();eq(f.earned,30);eq(f.L.fr.n.ev.length,1)}],
  ["valid delivery once",()=>{const f=boot();f.open();const cb=f.acts["📌 의뢰 물건 받기"];cb();cb();eq(f.L.board.active[0].phase,1);eq(f.sync,1)}],
  ["old delivery after save restore",()=>{const f=boot();f.open();const cb=f.acts["📌 의뢰 물건 받기"];f.restore();cb();eq(f.L.board.active[0].phase,0);eq(f.sync,0)}],
  ["old delivery after removal",()=>{const f=boot();f.open();const cb=f.acts["📌 의뢰 물건 받기"];f.L.board.active=[];cb();eq(f.sync,0)}],
  ["same step callback cannot advance next step",()=>{const f=boot();f.open();const cb=f.acts["📅 chat"];f.L.sem.step++;cb();eq(f.advances,0)}],
  ["valid conversation advances once",()=>{const f=boot();f.open();const cb=f.acts["📅 chat"];cb();cb();eq(f.advances,1)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
const npcResult=npcSuite(fs.readFileSync("rpg-life.js","utf8"));
for(const f of npcResult.failures)console.error(f);
console.log((npcResult.total-npcResult.failures.length)+"/"+npcResult.total+" NPC card regressions passed");
if(npcResult.failures.length)process.exitCode=1;


// Execute the real quiz functions against a deterministic card DOM fixture.
function quizSuite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing quiz fixture anchor "+a);return source.slice(i,j)};
 const boot=new Function(String.raw`
  const FACTS=[{id:"a",q:"question A",a:"right A",w:["wrong A"],x:"explanation A"},{id:"b",q:"question B",a:"right B",w:["wrong B"],x:"explanation B"}];
  const X={},shuf=a=>a.slice(),E=String;let L={facts:[],quizOk:0},earned=0,done=[],acts={},nodes={},question="";
  const xp=n=>earned+=n,$=id=>nodes[id],G={toast(){},act(name,fn){acts[name]=fn},closeCard(){nodes.card.hidden=true}};
  function card(t,s,h){question=h;acts={};nodes={card:{hidden:false},cacts:{}};const add=html=>{delete nodes.lifeQuizQuestion;delete nodes.lifeQuizFeedback;for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]={}};nodes.cbody={set innerHTML(v){add(v)}};add(h);}
`+part("function quizPool()","/* ───────── 의뢰")+part("function lifeCardGuard(","// A cancelled request")+String.raw`
  return {get L(){return L},get earned(){return earned},get acts(){return acts},get question(){return question},done,G,start(n){quizCard(n,"quiz",(ok,total)=>done.push([ok,total]))},other(){card("other","","")},restore(){L={facts:[],quizOk:0}}};
`);
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+b+", got "+a)};
 const cases=[
  ["a question grants at most one answer reward",()=>{const f=boot();f.start(1);const a=f.acts["right A"];a();a();eq(f.L.quizOk,1);eq(f.earned,12)}],
  ["wrong answer cannot be replaced by old correct button",()=>{const f=boot();f.start(1);const a=f.acts["right A"];f.acts["wrong A"]();a();eq(f.L.quizOk,0)}],
  ["closed question cannot grant XP",()=>{const f=boot();f.start(1);const a=f.acts["right A"];f.G.closeCard();a();eq(f.earned,0)}],
  ["restored character rejects old question",()=>{const f=boot();f.start(1);const a=f.acts["right A"];f.restore();a();eq(f.L.quizOk,0)}],
  ["replaced feedback cannot open another question",()=>{const f=boot();f.start(2);f.acts["right A"]();const next=f.acts["다음 문제"];f.other();const q=f.question;next();eq(f.question,q)}],
  ["result callback runs once",()=>{const f=boot();f.start(1);f.acts["right A"]();const end=f.acts["결과 보기"];end();end();eq(f.done.length,1);eq(f.done[0][0],1)}],
  ["partial fact collection never repeats a question",()=>{const f=boot();f.L.facts=["b"];f.start(2);f.acts["right A"]();f.acts["다음 문제"]();eq(f.question.includes("question B"),true);f.acts["right B"]();f.acts["결과 보기"]();eq(f.done[0][1],2)}],
  ["old next cannot skip current question",()=>{const f=boot();f.start(2);f.acts["right A"]();const next=f.acts["다음 문제"];next();const q=f.acts["right B"];next();eq(f.acts["right B"],q)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
const quizResult=quizSuite(fs.readFileSync("rpg-life.js","utf8"));
for(const f of quizResult.failures)console.error(f);
console.log((quizResult.total-quizResult.failures.length)+"/"+quizResult.total+" quiz regressions passed");
if(quizResult.failures.length)process.exitCode=1;


// Real kitchen rush callbacks with a deterministic card and timer fixture.
function rushSuite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing rush fixture anchor "+a);return source.slice(i,j)};
 const boot=new Function(String.raw`
  const rr=()=>0.2,pk=a=>a[0],shuf=a=>a.slice(),E=String,bn=b=>b.label,npcKey=n=>String(n.id),archL=String,day=()=>10,mealNow=()=>"점심",QUIET=false;
  const MENU={"점심":["rice","soup","fish"],"아침":["rice","soup","fish"]};
  const fresh=()=>({cook:{rushDone:[],special:null,regs:{},seen:{},prep:0,serve:0,tot:0,ok:0,rush:0,perfect:0}});
  let L=fresh(),earned=0,food=0,acts={},nodes={},clock=0,seq=0;
  const timers=new Map(),all=new Map(),setInterval=fn=>{const id=++seq;timers.set(id,fn);all.set(id,fn);return id},clearInterval=id=>timers.delete(id),performance={now:()=>clock};
  const $=id=>nodes[id],D={skills:{}},A={st(){},renderUI(){}},X={_deep:{addMat(){food++}}},link=()=>{},give=()=>{food++},addFr=()=>{},xp=v=>earned+=v;
  const b={label:"kitchen"},G={npcs:[],P:{pay:0,rep:0},CATS:[{aff:0}],toast(){},post(){},skipMinutes(){},act(k,fn){acts[k]=fn},renderBuildingCard(){card("building","","")},closeCard(){nodes.card.hidden=true}};
  const document={querySelectorAll:()=>[]};
  function card(t,s,h){acts={};nodes={card:{hidden:false},cacts:{}};const add=html=>{for(const k of ["rushBar","rushFeedback","rushResult"])delete nodes[k];for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]={style:{}}};nodes.cbody={set innerHTML(v){add(v)}};add(h);}
`+part("function lifeCardGuard(","// A cancelled request")+part("const SIZES=","function prepCard(")+String.raw`
  return {start:opt=>rush(b,opt),get L(){return L},get earned(){return earned},get acts(){return acts},G,timers,all,other(){card("other","","")},restore(){L=fresh()},advanceTime(){clock+=60000}};
`);
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+b+", got "+a)};
 const cases=[
  ["serve callback cannot count two customers",()=>{const f=boot();f.start();const click=f.acts["내보내기 ▶"];click();click();eq(f.L.cook.serve,1)}],
  ["closed card cannot serve",()=>{const f=boot();f.start();const click=f.acts["내보내기 ▶"];f.G.closeCard();click();eq(f.L.cook.serve,0)}],
  ["old customer cannot serve new customer",()=>{const f=boot();f.start();const click=f.acts["내보내기 ▶"];click();f.acts["다음 손님"]();click();eq(f.L.cook.serve,1)}],
  ["old timer does not stop new customer timer",()=>{const f=boot();f.start();const old=[...f.all.values()][0];f.acts["내보내기 ▶"]();f.acts["다음 손님"]();f.advanceTime();old();eq(f.L.cook.serve,1);eq(f.timers.size,1);[...f.timers.values()][0]();eq(f.L.cook.serve,2)}],
  ["save replacement blocks previous rush",()=>{const f=boot();const old=f.start();const click=f.acts["내보내기 ▶"];f.restore();const next=f.start();click();eq(old.i,0);eq(next.i,0);eq(f.L.cook.serve,0)}],
  ["abort and leftover rewards are once only",()=>{const f=boot();f.start();const abort=f.acts["러시 중단"];abort();abort();eq(f.L.cook.rush,1);const donate=f.acts["푸드뱅크에 기부 (인맥 +2)"],eat=f.acts["직원 식사 (체력 +30)"];donate();donate();eat();eq(f.G.P.rep,2);eq(f.earned,10)}],
  ["stale leftover reward does not replace card",()=>{const f=boot();f.start();f.acts["러시 중단"]();const donate=f.acts["푸드뱅크에 기부 (인맥 +2)"];f.other();donate();eq(f.G.P.rep,0)}],
  ["automatic perfect service remains supported",()=>{const f=boot();const st=f.start({auto:"perfect"});eq(f.L.cook.serve,8);eq(f.L.cook.ok,8);eq(f.L.cook.perfect,1);eq(f.L.cook.rush,1);eq(st.i,8)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
const rushResult=rushSuite(fs.readFileSync("rpg-life.js","utf8"));
for(const f of rushResult.failures)console.error(f);
console.log((rushResult.total-rushResult.failures.length)+"/"+rushResult.total+" kitchen rush regressions passed");
if(rushResult.failures.length)process.exitCode=1;

 // Office transactions: real game functions in a deterministic DOM/state fixture.
 function officeSuite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing office fixture "+a);return source.slice(i,j)};
 const boot=new Function(String.raw`
  let date=10,earned=0,minutes=0,mental=0,acts={},nodes={};
  const fresh=()=>({day:{doc:-1,vip:-1},errand:false,lostId:false});let L=fresh();
  const R={role:"student",cnt:{desk:0,deskOk:0}},X={luck:()=>0},A={mental:n=>mental+=n,st(){},stat(){}};
  const day=()=>date,rr=()=>0.1,pk=a=>a[0],E=String,archL=String,link=()=>{},syncQuests=()=>{},xp=n=>earned+=n,$=id=>nodes[id];
  const G={P:{pay:0,rep:0},npcs:[],skipMinutes:n=>minutes+=n,act:(k,fn)=>acts[k]=fn,renderBuildingCard:()=>card("building","",""),post(){},closeCard(){nodes.card.hidden=true}};
  function card(t,s,h){acts={};nodes={card:{hidden:false}};const add=html=>{for(const k of Object.keys(nodes))if(k.startsWith("life"))delete nodes[k];for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]={};};nodes.cbody={set innerHTML(v){add(v)}};nodes.cacts={set innerHTML(v){acts={}}};add(h);}
 `+part("function lifeCardGuard(","// A cancelled request")+part("const VIP=","function lineUp(")+String.raw`
 return {doc:()=>docDesk({}),vip:()=>vipDesk({}),get L(){return L},get acts(){return acts},get earned(){return earned},get minutes(){return minutes},get mental(){return mental},R,G,other:()=>card("other","",""),restore(){L=fresh()},tomorrow(){date++}};
 `);
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+b+", got "+a)};
 const wait="번호표 뽑고 기다리기 (20분)",machine="무인 발급기 시도 (운)",lost="🪪 주운 학생증 맡기기";
 const cases=[
 ["opening and closing does not consume daily document",()=>{const f=boot();f.doc();const x=f.acts[wait];f.G.closeCard();x();eq(f.L.day.doc,-1);eq(f.earned,0);f.doc();f.acts[wait]();eq(f.G.P.pay,10000)}],
 ["one daily document even with detached alternate button",()=>{const f=boot();f.doc();const a=f.acts[wait],b=f.acts[machine];a();a();b();eq(f.G.P.pay,10000);eq(f.earned,20);eq(f.minutes,20)}],
 ["second ordinary document cannot reopen today",()=>{const f=boot();f.doc();f.acts[wait]();f.other();f.doc();eq(f.acts[wait],undefined);f.tomorrow();f.doc();f.acts[wait]();eq(f.G.P.pay,20000)}],
 ["graduate errand after daily document gives only errand bonus",()=>{const f=boot();f.R.role="grad";f.doc();f.acts[wait]();f.L.errand=true;f.doc();f.acts[wait]();eq(f.mental,18);eq(f.earned,40);eq(f.L.errand,false)}],
 ["lost property after daily document remains available separately",()=>{const f=boot();f.R.role="hiker";f.doc();f.acts[wait]();f.L.lostId=true;f.doc();eq(f.acts[wait],undefined);const a=f.acts[lost];a();a();eq(f.G.P.rep,3);eq(f.earned,50);eq(f.L.lostId,false)}],
 ["document callback rejects replaced save",()=>{const f=boot();f.doc();const a=f.acts[wait];f.restore();a();eq(f.earned,0);eq(f.G.P.pay,0)}],
 ["document callback rejects changed day",()=>{const f=boot();f.doc();const a=f.acts[wait];f.tomorrow();a();eq(f.earned,0)}],
 ["VIP opening does not consume daily choice",()=>{const f=boot();f.vip();const a=f.acts["승인"];f.G.closeCard();a();eq(f.L.day.vip,-1);eq(f.R.cnt.desk,0);f.vip();f.acts["승인"]();eq(f.R.cnt.desk,1)}],
 ["VIP accepts exactly one choice and only once per day",()=>{const f=boot();f.vip();const a=f.acts["승인"],b=f.acts["반려"];a();a();b();eq(f.R.cnt.desk,1);eq(f.earned,25);f.other();f.vip();eq(f.acts["승인"],undefined)}],
 ["old result button cannot replace unrelated card",()=>{const f=boot();f.doc();f.acts[wait]();const a=f.acts["확인"];f.other();f.vip();a();eq(typeof f.acts["승인"],"function")}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
 }
 const officeResult=officeSuite(fs.readFileSync("rpg-life.js","utf8"));
 for(const f of officeResult.failures)console.error(f);
 console.log((officeResult.total-officeResult.failures.length)+"/"+officeResult.total+" office regressions passed");
 if(officeResult.failures.length)process.exitCode=1;

function appointmentSuite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing appointment fixture "+a);return source.slice(i,j)};
 const boot=new Function(`
 let date=10,earned=0,minutes=0,acts={},nodes={},syncs=0,books=0;
 const b={i:0,label:"office"},p={id:1,name:"prof",arch:"prof",rel:0},n={id:2,name:"student",arch:"fresh",rel:0,tt:[]};
 const fresh=()=>({day:{oh:-1},ohReq:{id:1,b:0}});let L=fresh();
 const R={role:"student",s:{}},A={stat(){}},day=()=>date,rr=()=>0.1,pk=a=>a[0],E=String,archL=String,bn=b=>b.label,link=()=>{},syncQuests=()=>{syncs++},xp=n=>earned+=n,$=id=>nodes[id],addFr=()=>{},give=()=>{books++};
 const G={P:{rep:0,gpa:3,tt:[]},B:[b],npcs:[p,n],skipMinutes:n=>minutes+=n,act:(k,fn)=>acts[k]=fn,renderBuildingCard:()=>card("building","",""),closeCard(){nodes.card.hidden=true}};
 function card(t,s,h){acts={};nodes={card:{hidden:false}};const add=html=>{for(const k of Object.keys(nodes))if(k.startsWith("life"))delete nodes[k];for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]={};};nodes.cbody={set innerHTML(v){add(v)}};nodes.cacts={set innerHTML(v){acts={}}};add(h);}
 `+part("function lifeCardGuard(","// A cancelled request")+part("function ohProf(","/* ───────── 퀘스트 목록 동기화")+`
 return {prof:()=>ohProf(b),stu:()=>ohStu(b),wrong:()=>ohStu({i:1}),get L(){return L},get acts(){return acts},get earned(){return earned},get minutes(){return minutes},get syncs(){return syncs},get books(){return books},G,R,p,n,other:()=>card("other","",""),restore(){L=fresh()},tomorrow(){date++}};
 `);
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+b+", got "+a)};
 const long="차 한 잔 내주며 길게 듣기 (40분)",short="핵심만 짧게 (15분)";
 const cases=[
 ["no student does not consume day",()=>{const f=boot();f.G.npcs=[];f.prof();eq(f.L.day.oh,-1)}],
 ["closed professor card is retryable",()=>{const f=boot();f.prof();const x=f.acts[long];f.G.closeCard();x();eq(f.L.day.oh,-1);eq(f.earned,0);f.prof();f.acts[long]();eq(f.earned,30)}],
 ["one daily professor reward",()=>{const f=boot();f.prof();const x=f.acts[long],y=f.acts[short];x();x();y();eq(f.earned,30);eq(f.minutes,40);eq(f.n.rel,2);eq(f.L.day.oh,10);f.other();f.prof();eq(f.acts[long],undefined)}],
 ["student can close and reopen",()=>{const f=boot();const q=f.L.ohReq;f.stu();const x=f.acts["진로 상담"];f.G.closeCard();x();eq(f.L.ohReq,q);eq(f.earned,0);f.stu();f.acts["진로 상담"]();eq(f.L.ohReq,null);eq(f.syncs,1)}],
 ["student consumes appointment once",()=>{const f=boot();f.stu();const x=f.acts["진로 상담"],y=f.acts["대학원 이야기 듣기"];x();x();y();eq(f.G.P.rep,1);eq(f.earned,25);eq(f.p.rel,2);eq(f.books,0);eq(f.syncs,1)}],
 ["replaced appointment rejects old button",()=>{const f=boot();f.stu();const x=f.acts["진로 상담"];const q={id:1,b:0};f.L.ohReq=q;x();eq(f.L.ohReq,q);eq(f.earned,0)}],
 ["wrong building leaves appointment",()=>{const f=boot();const q=f.L.ohReq;f.wrong();eq(f.L.ohReq,q);eq(f.acts["진로 상담"],undefined)}],
 ["restored character rejects old buttons",()=>{const f=boot();f.prof();const x=f.acts[long];f.restore();x();eq(f.earned,0);f.stu();const y=f.acts["진로 상담"];f.restore();y();eq(f.earned,0)}],
 ["old result cannot replace card",()=>{const f=boot();f.stu();f.acts["진로 상담"]();const x=f.acts["나가기"];f.other();f.prof();x();eq(typeof f.acts[long],"function")}],
 ["day change rejects professor choice",()=>{const f=boot();f.prof();const x=f.acts[long];f.tomorrow();x();eq(f.earned,0);eq(f.L.day.oh,-1)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
const appointmentResult=appointmentSuite(fs.readFileSync("rpg-life.js","utf8"));
for(const f of appointmentResult.failures)console.error(f);
console.log((appointmentResult.total-appointmentResult.failures.length)+"/"+appointmentResult.total+" appointment regressions passed");
if(appointmentResult.failures.length)process.exitCode=1;


function recipeSuite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing recipe fixture "+a);return source.slice(i,j)};
 const boot=new Function(
 'let date=10,earned=0,minutes=0,acts={},nodes={},html="";const fresh=()=>({cook:{menus:[],special:null},dish:[]});let L=fresh();const R={role:"cook"},day=()=>date,E=String,$=id=>nodes[id],xp=n=>earned+=n,A={st(){}},Cheat={need:n=>n},I18N={L:k=>k};const addDish=n=>{if(!L.dish.includes(n))L.dish.push(n)};'+
 'const b={},G={P:{pay:10000},toast(){},badge(){},skipMinutes:n=>minutes+=n,act(k,fn){return acts[k]={onclick:fn}},renderBuildingCard(){card("building","","")},closeCard(){nodes.card.hidden=true}};const document={createElement:()=>({})};function card(t,s,h){html=h;acts={};nodes={card:{hidden:false}};for(const m of h.matchAll(/id="([^"]+)"/g))nodes[m[1]]={children:[],appendChild(x){this.children.push(x)}};}'+
 part("const ING=","function menuFor(")+part("function lifeCardGuard(","// A cancelled request")+part("function devCard(","function regCard(")+
 'return {open:()=>devCard(b),develop:two=>develop(two,b),get L(){return L},get acts(){return acts},get html(){return html},get earned(){return earned},get minutes(){return minutes},G,R,pick:g=>nodes.ingGrid.children.find(x=>x.textContent===g||x.textContent==="✅ "+g),recipes:()=>nodes.lifeRecipeBook?.children||[],restore(){L=fresh()},other(){card("other","","")}};');
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+b+", got "+a)};
 const pick=(f)=>{f.open();f.pick("계란").onclick();f.pick("쌀").onclick();return f.acts["조리해 보기"].onclick};
 const cases=[
 ["one paid recipe per submit",()=>{const f=boot(),go=pick(f);go();go();eq(f.G.P.pay,7000);eq(f.minutes,60);eq(f.earned,40)}],
 ["closed card cannot charge",()=>{const f=boot(),go=pick(f);f.G.closeCard();go();eq(f.G.P.pay,10000)}],
 ["restored save cannot charge",()=>{const f=boot(),go=pick(f);f.restore();go();eq(f.G.P.pay,10000)}],
 ["role switch cannot charge",()=>{const f=boot(),go=pick(f);f.R.role="student";go();eq(f.G.P.pay,10000)}],
 ["stale ingredient cannot replace another screen",()=>{const f=boot();f.open();const bt=f.pick("계란");f.other();bt.onclick();eq(f.html,"")}],
 ["old selection cannot submit changed recipe",()=>{const f=boot(),go=pick(f);f.pick("쌀").onclick();f.pick("면").onclick();go();eq(f.G.P.pay,10000)}],
 ["known recipe can be selected from notebook",()=>{const f=boot();pick(f)();f.open();eq(f.recipes().length,1);f.recipes()[0].onclick();eq(f.acts["조리해 보기"].disabled,false);f.acts["조리해 보기"].onclick();eq(f.L.cook.menus.length,1);eq(f.earned,40);eq(f.G.P.pay,4000)}],
 ["hint does not expose an undiscovered dish name",()=>{const f=boot();f.open();eq(f.html.includes("오늘의 힌트"),true);eq(f.html.includes("관악 오므라이스"),false);eq(f.recipes().length,0)}],
 ["invalid ingredients cost nothing",()=>{const f=boot();f.develop(["계란","계란"]);f.develop(["fake","쌀"]);eq(f.G.P.pay,10000);eq(f.earned,0)}],
 ["insufficient balance allows retry",()=>{const f=boot(),go=pick(f);f.G.P.pay=0;go();eq(f.minutes,0);f.G.P.pay=3000;go();eq(f.minutes,60);eq(f.G.P.pay,0)}],
 ["stale result cannot reopen building",()=>{const f=boot();pick(f)();const back=f.acts["주방으로"].onclick;f.open();const h=f.html;back();eq(f.html,h)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
const recipeResult=recipeSuite(fs.readFileSync("rpg-life.js","utf8"));
for(const f of recipeResult.failures)console.error(f);
console.log((recipeResult.total-recipeResult.failures.length)+"/"+recipeResult.total+" recipe regressions passed");
if(recipeResult.failures.length)process.exitCode=1;


function campusSocialSuite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing social fixture "+a);return source.slice(i,j)};
 const boot=new Function(
 'let date=10,earned=0,stamina=0,meal="점심",acts={},nodes={},links=0,canEat=true,translated=false;const b={c:[0,0],k:"food"},c={b,st:"done",name:"lecture",c:"class"},n={id:1,name:"student",arch:"fresh",tt:["class"],loc:b,rel:0},cook={id:2,name:"cook",arch:"staff",rel:3};const fresh=()=>({absent:[],fr:{},cnt:{talk:0,talkA:{}}});let L=fresh();const R={role:"student",s:{}},A={st:n=>stamina+=n},day=()=>date,mealNow=()=>meal,rr=()=>0.1,pk=a=>a[0],shuf=a=>a,E=String,archL=String,bn=()=>"cafeteria",menuFor=()=>"rice",link=()=>links++,xp=n=>earned+=n,$=id=>nodes[id],frOf=n=>L.fr[n.id]||(L.fr[n.id]={p:0,t:-1}),hearts=()=>0,addFr=(n,p)=>frOf(n).p+=p;'+
 'const G={P:{classes:[c],ateMeal:{}},npcs:[n,cook],act:(k,fn)=>acts[k]=fn,renderBuildingCard(){card("building","","")},closeCard(){nodes.card.hidden=true},toast(){}};const document={querySelectorAll:()=>canEat?[{dataset:{key:meal+" 먹기"},textContent:translated?"Eat lunch":meal+" 먹기",click(){G.P.ateMeal[meal]=true}}]:[]};function card(t,s,h){acts={};nodes={card:{hidden:false}};for(const m of h.matchAll(/id="([^"]+)"/g))nodes[m[1]]={};}'+
 part("function lifeCardGuard(","// A cancelled request")+part("function rollCall(","const VIP=")+part("function lineUp(","function ohProf(")+
 'return {line:()=>lineUp(b,"점심"),roll:()=>rollCall(b,c),get L(){return L},get acts(){return acts},get earned(){return earned},get stamina(){return stamina},get links(){return links},G,R,n,c,cook,b,translate(){translated=true},other:()=>card("other","",""),restore(){L=fresh()},tomorrow(){date++},closeMeal(){meal=null},noEat(){canEat=false}};');
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+b+", got "+a)};
 const cases=[
 ["roll call awards a completed class once",()=>{const f=boot();f.R.role="prof";f.roll();f.roll();eq(f.earned,13);eq(f.n.rel,1);eq(f.R.s.evalBonus,0.04)}],
 ["roll call refuses other role and replaced class",()=>{const f=boot();f.roll();eq(f.earned,0);f.R.role="prof";f.G.P.classes=[{...f.c}];f.roll();eq(f.earned,0)}],
 ["roll call refuses unfinished class",()=>{const f=boot();f.R.role="prof";f.c.st="todo";f.roll();eq(f.earned,0)}],
 ["old roll result cannot replace a different card",()=>{const f=boot();f.R.role="prof";f.roll();const cb=f.acts["강의하러 가기"];f.line();f.R.role="student";f.line();cb();eq(typeof f.acts["식판 받기"],"function")}],
 ["meal and bonus happen once",()=>{const f=boot();f.line();const cb=f.acts["식판 받기"];cb();cb();eq(f.G.P.ateMeal["점심"],true);eq(f.stamina,15);eq(f.links,1);eq(f.L.fr[2].p,10)}],
 ["closed line card cannot award bonus",()=>{const f=boot();f.line();const cb=f.acts["식판 받기"];f.G.closeCard();cb();eq(f.links,0);eq(f.stamina,0)}],
 ["save replacement invalidates line button",()=>{const f=boot();f.line();const cb=f.acts["식판 받기"];f.restore();cb();eq(f.links,0)}],
 ["role or meal rollover invalidates line button",()=>{const f=boot();f.line();const cb=f.acts["식판 받기"];f.R.role="prof";cb();eq(f.links,0);f.R.role="student";f.closeMeal();cb();eq(f.links,0)}],
 ["no actual meal means no bonus",()=>{const f=boot();f.line();f.noEat();f.acts["식판 받기"]();eq(f.stamina,0);eq(f.links,0)}],
 ["conversation is once per NPC per day",()=>{const f=boot();f.line();const cb=f.acts["student에게 말 걸기"];cb();cb();f.line();eq(f.acts["student에게 말 걸기"],undefined);eq(f.n.rel,1);eq(f.L.cnt.talk,1);eq(f.L.cnt.talkA.fresh,1);f.tomorrow();f.line();f.acts["student에게 말 걸기"]();eq(f.n.rel,2)}],
 ["translated meal uses stable action key",()=>{const f=boot();f.translate();f.line();f.acts["식판 받기"]();eq(f.G.P.ateMeal["점심"],true);eq(f.stamina,15)}],
 ["non-food building and animal roles cannot open line",()=>{const f=boot();f.b.k="lab";f.line();eq(f.acts["식판 받기"],undefined);f.b.k="food";f.R.role="duck";f.line();eq(f.acts["식판 받기"],undefined)}],
 ["already eaten meal cannot open line",()=>{const f=boot();f.G.P.ateMeal["점심"]=true;f.line();eq(f.acts["식판 받기"],undefined)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
const campusSocialResult=campusSocialSuite(fs.readFileSync("rpg-life.js","utf8"));
for(const f of campusSocialResult.failures)console.error(f);
console.log((campusSocialResult.total-campusSocialResult.failures.length)+"/"+campusSocialResult.total+" campus social regressions passed");
if(campusSocialResult.failures.length)process.exitCode=1;
