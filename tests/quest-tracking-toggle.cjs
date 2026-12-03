// node tests/quest-tracking-toggle.cjs
// Real QuestNav source with a minimal game/DOM fixture; no WebGL.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"..","quest-nav.js"),"utf8");
const anchor="const wait=setInterval(";
assert.ok(source.includes(anchor),"test injection anchor");
const saved=new Map();let now=1000,checks=0;
const storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
const check=(v,m)=>{assert.ok(v,m);checks++;};
function boot(){
  const rows=[],buttons=[],timers=[];let entered=0;
  const button=()=>({dataset:{},style:{},textContent:"",setAttribute(k,v){this[k]=v;}});
  const doc={hidden:false,getElementById:()=>null,querySelectorAll:s=>s==="button[data-qn-track]"?buttons.filter(b=>b.dataset.qnTrack):s.startsWith(".gm-q")?rows.filter(r=>!r.dataset.qn):[],createElement:()=>button()};
  function row(title){const r={dataset:{},children:[],querySelector:s=>s===".t"?{textContent:title}:null,appendChild(b){this.children.push(b);buttons.push(b);}};rows.push(r);return r;}
  const w={addEventListener(){}};
  const P={x:0,z:0,inside:null,riding:null,classes:[],quests:[],route:[],mt:null};
  const G={P,t:480,hourOf:()=>8,NODES:[],standingHeight:()=>0,keys:{shift:true},toast(){},enterBuilding(){entered++;},SM:{on:false}};
  const three={Matrix4:class{},Vector3:class{},Color:class{}};
  const hooks=`window.__test={setup(g){G=g;},slowTick,decorateMenu,ensurePath,arrive:onArrive,enableAutoEntry(){S.autoEnter=true;},setVisuals(o){trail=o.trail;marker=o.marker;pin=o.pin;miniOv=o.miniOv;autoEl=o.autoEl;},seedAuto(a,p){auto=a;path=p;},get off(){return S.manualOff;}};\n`;
  const code=source.replace(anchor,hooks+anchor);
  new Function("window","document","localStorage","THREE","performance","addEventListener","setInterval","clearInterval","setTimeout",code)(w,doc,storage,three,{now:()=>now},()=>{},()=>1,()=>{},fn=>{timers.push(fn);return 1;});
  const Q=w.QuestNav,H=w.__test;H.setup(G);
  const goals=[{id:"a",title:"A",kind:"main",x:100,z:0},{id:"b",title:"B",kind:"side",x:200,z:0}];
  Q.register(()=>goals,"fixture");
  return {Q,H,G,P,goals,row,timers,get entered(){return entered;}};
}
let f=boot(),{Q,H,G,P,goals}=f;
H.slowTick();
check(Q.current()?.id==="a","existing automatic initial tracking");
const a=f.row("A"),b=f.row("B");H.decorateMenu();
check(a.children[0]["aria-pressed"]==="true","tracked menu button active");
const route=[[10,0]];P.route=route;P.mt=[1,0];
const visuals={trail:{count:4},marker:{visible:true},pin:{hidden:false},miniOv:{style:{display:"block"}},autoEl:{hidden:false}};
H.setVisuals(visuals);H.seedAuto({id:"a",leg:"walk",route,shift:true},{id:"a",mode:"walk",pts:[[0,0],[100,0]],left:100,total:100});
let emitted=[];Q.on("track",v=>emitted.push(v?.id||null));
a.children[0].onclick({stopPropagation(){}});
check(Q.current()===null&&Q.path()===null&&Q.auto===null,"repeat menu click cancels tracking/path/auto");
check(P.route.length===0&&P.mt===null&&!G.keys.shift,"only owned auto movement stopped");
check(visuals.trail.count===0&&!visuals.marker.visible&&visuals.pin.hidden&&visuals.miniOv.style.display==="none"&&visuals.autoEl.hidden,"all navigation displays hidden immediately");
check(a.children[0]["aria-pressed"]==="false"&&a.children[0].textContent==="📍 추적"&&emitted.at(-1)===null,"menu state and event updated");
check(H.off&&JSON.parse(saved.get("gwanak.nav.v1")).manualOff,"manual off saved");
now+=120000;H.slowTick();check(Q.current()===null,"does not resume after old 90-second delay");
goals.push({id:"urgent",title:"Urgent class",kind:"class",x:400,z:0,priority:1000,startsIn:5});H.slowTick();check(Q.current()===null,"urgent goal does not override cancellation");
f=boot();({Q,H,G,P,goals}=f);H.slowTick();check(Q.current()===null&&H.off,"manual off survives reload");
const a2=f.row("A"),b2=f.row("B");H.decorateMenu();b2.children[0].onclick({stopPropagation(){}});
check(Q.current()?.id==="b"&&!H.off&&b2.children[0]["aria-pressed"]==="true","explicit new selection resumes");
Q.track("b");check(Q.current()?.id==="b","programmatic track remains idempotent");
a2.children[0].onclick({stopPropagation(){}});check(Q.current()?.id==="a"&&a2.children[0]["aria-pressed"]==="true"&&b2.children[0]["aria-pressed"]==="false","switching updates both buttons");
Q.toggleTrack("a");check(Q.current()===null&&H.off,"tracker uses same toggle");
Q.toggleTrack("missing");check(Q.current()===null,"stale row does not select unrelated goal");
Q.track("a");check(Q.current()?.id==="a"&&!H.off,"explicit API track resumes");
const building={label:"building",c:[100,0],p:[[99,-1],[101,-1],[101,1]],door:0,top:8};
G.NODES.push([100,0]);goals.push({id:"enter",title:"Enter",b:building,inside:true,kind:"main"});
H.enableAutoEntry();Q.track("enter");H.arrive(Q.current(),true);check(f.timers.length===1,"auto entry scheduled");
Q.toggleTrack("enter");f.timers.pop()();check(f.entered===0,"cancel invalidates delayed entry");
Q.track("a");P.mt=[50,0];const manualRoute=[[60,0]];P.route=manualRoute;Q.toggleTrack("a");check(P.mt[0]===50&&P.route===manualRoute,"manual navigation is not cancelled");
Q.track("b");check(Q.list().some(i=>i.id==="a")&&Q.current()?.id==="b","quest list/progress preserved");
check(source.includes("if(row){toggleTrack(row.dataset.id);return;}"),"HUD row wired to same toggle");
console.log("PASS: "+checks+" quest tracking toggle checks");
