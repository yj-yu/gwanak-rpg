// Real life-board functions with deterministic DOM/state fixture.
const fs=require("node:fs");
function suite(source){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("missing fixture anchor "+a);return source.slice(i,j)};
 const boot=new Function("window","localStorage",String.raw`
  const items={americano:{n:"coffee",d:"drink"},tumbler:{n:"cup"},boots:{n:"boots"}};
  const X={_:{ITEMS:items},_deep:{MATS:{},addMat(){}},_story:{giveTitle(){}}};
  const R={started:true,cnt:{meals:3,study:100},climb:0},D={wins:7,mat:{bean:30,paper:30,herb:30,yarn:30}};
  let date=10,earned=0,given=[],opens=0,buttons=[],acts={},nodes={card:{hidden:true}};
  const newBoard=()=>({day:10,week:1,offers:[],weekly:[],active:[],seq:0,coin:20,doneN:0,streak:0,lastDay:-1});
  const state=()=>({board:newBoard(),cnt:{talkA:{},walk:0},cook:{serve:0},dish:[],bundles:[]});
  let L=state();
  const E=String,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),day=()=>date,roleActs=()=>0,$=id=>nodes[id],xp=n=>{earned+=n},give=id=>given.push(id),syncQuests=()=>{};
  const G={P:{pay:0,rep:0},toast(){},dateOf:String,closeCard(){nodes.card.hidden=true},act(name,fn){acts[name]=fn},post(){}};
  const makeReq=()=>({uid:++L.board.seq,kind:"cnt",key:"wildWins",n:1,title:"patrol",client:"club",ask:"explore",done:false,rw:{money:3000,xp:40,coin:1}});
  const mkReq=weekly=>({...makeReq(),weekly:!!weekly});
  const document={querySelectorAll:()=>buttons,createElement:()=>({})};
  function card(t,sub,html){opens++;nodes={card:{hidden:false}};buttons=[];acts={};
   for(const m of html.matchAll(/id="([^"]+)"/g))nodes[m[1]]={children:[],appendChild(b){this.children.push(b)}};
   for(const m of html.matchAll(/data-acc="(\d+)"/g))buttons.push({dataset:{acc:m[1]}});}
 `+[
  part(source.includes("function wildWins(){")?"function wildWins(){":"function snap(){","/* ───────── 인연"),
  part("const T=(id,kind,title,ask,o)","const tplOk="),
  part("function boardRefresh(force)","/* ───────── 도감")
 ].join("\n")+`
 return {get L(){return L},get opens(){return opens},get earned(){return earned},get given(){return given},get buttons(){return buttons},get acts(){return acts},get nodes(){return nodes},G,D,R,
   makeReq,offer(){const q=makeReq();L.board.offers.push(q);return q},setDate(d){date=d},restore(){L=state()},other(){card("other","","")},accept,reqDone,boardCard,coinShop,bundleCard,reqProg,snap,TPL};
 `);
 const eq=(a,b)=>{if(a!==b)throw Error("expected "+JSON.stringify(b)+", got "+JSON.stringify(a))};
 const make=(wins=4)=>boot({Wild:{S:{win:wins}}},{getItem:()=>JSON.stringify({win:9})});
 const cases=[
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
