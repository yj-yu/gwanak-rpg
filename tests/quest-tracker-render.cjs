// node tests/quest-tracker-render.cjs
// Real QuestNav renderer with minimal DOM/game state. No WebGL needed.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const source=fs.readFileSync(path.join(__dirname,"..","quest-nav.js"),"utf8");
const anchor="const wait=setInterval(";
assert.ok(source.includes(anchor),"test injection anchor");
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const saved=new Map([["gwanak.nav.v1",JSON.stringify({track:"resume",autoNext:true})]]);
const storage={getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v)};
const doc={hidden:false,getElementById:()=>null,querySelectorAll:()=>[]};
const w={addEventListener(){}},three={Matrix4:class{},Vector3:class{},Color:class{}};
const hooks=`window.__test={setup(g,t){G=g;T=t;qBody=t.querySelector(".qbody");qX=t.querySelector(".qx");qA=t.querySelector(".qa");},slowTick,renderTracker,
  setModes(fn){modesFor=fn;},get key(){return rowsKey;}};\n`;
new Function("window","document","localStorage","THREE","performance","addEventListener","setInterval","clearInterval",source.replace(anchor,hooks+anchor))(w,doc,storage,three,{now:()=>1000},()=>{},()=>1,()=>{});
const Q=w.QuestNav,H=w.__test;
let html="",failWrite=false;
const body={querySelectorAll:()=>[],get innerHTML(){return html;},set innerHTML(v){if(failWrite)throw Error("fixture DOM write failure");html=v;}};
const action={innerHTML:"",classList:{toggle(){}}},travel={innerHTML:""};
const tracker={classList:{contains:()=>false,toggle(){}},querySelector:s=>({".qbody":body,".qa":action,".qx":travel}[s]),querySelectorAll:()=>[]};
const P={x:0,z:0,inside:null,riding:null,classes:[],quests:[],route:[]};
const G={P,t:480,hourOf:()=>8,NODES:[],standingHeight:()=>0,keys:{},clockRate:1,toast(){},SM:{on:false}};
H.setup(G,tracker);
H.setModes(()=>({walk:12,bus:{A:{name:"38동"},B:{name:"제2파워플랜트"},dA:405,eta:1,total:29},taxi:{min:17,fare:7900},free:"walk"}));
const goals=[{id:"resume",title:"Saved quest",sub:"Continue after loading",kind:"main",x:100,z:0},{id:"other",title:"Other quest",kind:"side",x:200,z:0}];
Q.register(()=>goals,"fixture");
H.slowTick();
check(Q.current()?.id==="resume","saved tracked goal restored");
check(html.includes('class="qr on"')&&html.includes("Saved quest"),"restored quest row renders");
check(html.includes("Other quest"),"recommended row renders");
check(travel.innerHTML.includes("38동")&&travel.innerHTML.includes("제2파워플랜트"),"travel options coexist with quest rows");
Q.toggleTrack("resume");
check(html.includes("길 안내 꺼짐")&&html.includes("Saved quest")&&!html.includes('class="qr on"'),"manual off message and selectable goals remain");
check(!travel.innerHTML,"no stale travel options after untracking");
Q.toggleTrack("other");
check(html.includes('class="qr on" data-id="other"'),"reselect draws active quest");
const previousKey=H.key;failWrite=true;
let threw=false;try{Q.track("resume");}catch(e){threw=/fixture DOM write failure/.test(String(e));}
check(threw&&H.key===previousKey,"failed write does not commit new render cache key");
failWrite=false;H.renderTracker(false);
check(html.includes('class="qr on" data-id="resume"')&&H.key!==previousKey,"next ordinary render repairs a failed list update");
check(Q.list().length===2,"quest data remains intact");
console.log("PASS: "+checks+" quest tracker render checks");
