// node tests/map-pick.cjs
// Run the map's real gesture handlers and movement's event bridge. A redraw
// can take longer than 80ms or query another building during the same tap.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=file=>fs.readFileSync(require.resolve("../"+file+".js"),"utf8");
const ui=read("ui"),move=read("movement"),start=ui.indexOf("const pts=new Map();let pan="),end=ui.indexOf('mc.addEventListener("wheel"',start);
assert.ok(start>0&&end>start);
let now=0,reads=0,cost=0,other=false,event=null,building=null;
const tasks=[],picks=[],chosen=[],pin={},doc={},listeners={};
const mc={id:"ui-mapc",addEventListener:(k,f)=>listeners[k]=f,setPointerCapture(){},
  getBoundingClientRect:()=>({left:8,top:16,width:320,height:400})};
const g={buildingAt(){return building;},walkTo(){}};
const redraw=()=>{now+=cost;if(other)g.buildingAt(400,500,2);};
const box={__g:g,console,setTimeout:f=>tasks.push(f),setInterval(){},addEventListener(){},
  performance:{now(){reads++;return now;}},
  document:{addEventListener:(k,f)=>doc[k]=f,getElementById:id=>id==="ui-pick"?pin:null}};
box.window=box;
vm.runInNewContext(move.replace("window.Move=MV;","window.Move=MV;G=window.__g;wrapG();"),box);
box.Move.on("mappick",(x,z,p)=>{assert.equal(p,pin);picks.push([x,z]);});
Object.assign(box,{mc,g,resetMapTouch:null,view:{cx:30,cz:100,s:2},clamp:(v,a,b)=>Math.max(a,Math.min(v,b)),
  $:()=>pin,sel:null,selEv:null,draw:redraw,evHit:()=>event,
  selectEv:e=>chosen.push(e),selectB:b=>{chosen.push(b);redraw();}});
vm.runInNewContext(ui.slice(start,end),box);
function fire(type,dx=0,id=1){
  const e={target:mc,pointerId:id,clientX:178+dx,clientY:222};
  listeners[type](e);
  doc[type]?.(e);
}
function flush(){while(tasks.length)tasks.shift()();}
function tap(){
  const n=picks.length;
  fire("pointerdown");fire("pointerup");
  assert.equal(picks.length,n,"finish the map selection before notifying navigation");
  flush();
}
tap();assert.deepEqual(picks,[[35,103]]);
cost=126;
tap();assert.deepEqual(picks[1],[35,103],"slow redraw lost a valid tap");
cost=0;other=true;building={label:"Library"};
tap();assert.deepEqual(picks[2],[35,103],"a secondary lookup replaced the tap");
assert.equal(chosen[0],building);
other=false;building=null;
g.buildingAt(9,12,2);event="activity";tap();event=null;
assert.equal(chosen[1],"activity");
fire("pointerdown");fire("pointermove",21);fire("pointerup",21);
fire("pointerdown");fire("pointercancel");
fire("pointerdown");fire("pointerdown",32,2);fire("pointerup",32,2);fire("pointerup");
flush();
assert.equal(picks.length,3,"event, pan, cancel and pinch must not reuse an earlier lookup");
assert.deepEqual([box.Move.lastPick.x,box.Move.lastPick.z],[35,103]);
reads=0;
for(let i=0;i<10000;i++)g.buildingAt(i,0);
assert.equal(reads,0,"ordinary building lookups should not timestamp map input");
console.log("PASS map taps, slow redraw, nested query, event and gestures");

// A closed map must not retain its drawing surface or an interrupted pinch.
// The DOM stays mounted so the overlay and the navigation hooks keep working.
const hits={hidden:false,children:12,replaceChildren(){this.children=0;}};
const searchInput={value:"143"};
const search=ui.slice(ui.indexOf("function search(q)"),ui.indexOf("const routeButtonLabel="));
const close=ui.slice(ui.indexOf("function closeMap()"),ui.indexOf("function mapScaleBar("));
assert(search.startsWith("function search")&&close.startsWith("function closeMap"));
Object.assign(box,{mapEl:{hidden:false},mapOpen:true,previewLine:[[1,2]],redraw:41,clearInterval:id=>assert.equal(id,41),
  $:id=>id==="ui-results"?hits:id==="ui-search"?searchInput:pin});
vm.runInNewContext(search+close,box);
for(const lean of [true,false]){
  box.__lean=lean;
  const size=[720,1216];
  for(let i=0;i<40;i++){
    const n=picks.length;
    [mc.width,mc.height]=size;
    box.mapEl.hidden=false;box.mapOpen=true;hits.hidden=false;hits.children=12;
    fire("pointerdown",0,i+10);
    box.closeMap();
    assert.deepEqual([mc.width,mc.height],lean?[0,0]:size);
    assert.equal(hits.hidden,true);assert.equal(hits.children,0);
    assert.ok(box.mapEl.hidden&&!box.mapOpen&&!box.previewLine);
    box.mapEl.hidden=false;box.mapOpen=true;
    tap();assert.equal(picks.length,n+1,"first tap after reopening");
    fire("pointerdown",0,i+100);fire("lostpointercapture",0,i+100);
    tap();assert.equal(picks.length,n+2,"first tap after losing capture");
  }
}
console.log("PASS map surface, stale results, interrupted touch and capture loss");
