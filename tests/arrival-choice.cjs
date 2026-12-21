// node tests/arrival-choice.cjs
// Only the current greeting at the intended building may offer the door.
// A delayed click (or key press) must be checked again at activation.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const select=src.slice(src.indexOf("function offerWalkEntry("),src.indexOf("function interact(){",src.indexOf("function offerWalkEntry(")));
assert(select.length>0);
const act=src.match(/^function act\(.*$/m)[0];
function fixture(english=false){
  const door={door:0,label:"학생회관",en:"Student Center",walkEntry:[1,1]};
  const P={mtB:door,mt:null,x:1,z:2},SM={on:false},world={};
  function element(){
    return {dataset:{},after(b){
      buttons.splice(buttons.indexOf(b),1);
      buttons.splice(buttons.indexOf(this)+1,0,b);
    }};
  }
  const talk=element(),other=element(),buttons=[talk,other];
  const acts={children:buttons,firstElementChild:talk,appendChild(b){b.isConnected=true;buttons.push(b);}};
  const card={hidden:false},$=id=>({card,cacts:acts})[id];
  const I18N={L:(ko,en)=>english?en:ko,t:s=>s};
  const ctx={P,SM,window:world,document:{createElement:element},$,I18N,facing:door,
    NODES:[[35,0]],nearbyBuilding:()=>null,entered:[]};
  const fn=new Function(...Object.keys(ctx),`
    const enterBuilding=b=>entered.push(b);
    ${act}
    ${select}
    return {show:offerWalkEntry,face:b=>{facing=b;}};
  `)(...Object.values(ctx));
  return {...ctx,...fn,door,card,talk,other,buttons};
}
for(const en of [false,true]){
  const x=fixture(en);
  x.show();x.show();
  assert.equal(x.buttons.length,3);
  const b=x.buttons[1];
  assert.equal(x.buttons[0],x.talk);assert.equal(x.buttons[2],x.other);
  assert.equal(b.dataset.key,"arrived-entrance");
  assert.equal(b.textContent,en?"Enter Student Center":"학생회관 들어가기");
  assert.ok(!b.className);
  b.onclick();assert.deepEqual(x.entered,[x.door]);
}
const guards=[
  x=>x.P.mtB=null,x=>x.P.mt=[5,6],x=>x.P.x=42,x=>x.face({}),
  x=>x.P.inside={},x=>x.P.riding={},x=>x.P.contactActive=true,
  x=>x.door.collapsed=true,x=>x.SM.on=true,x=>x.card.hidden=true,
  x=>x.window.__indoor=true,x=>x.window.Yeongeon={active:true},
  x=>x.window.Taxi={riding:()=>true},x=>x.window.Vehicles={riding:()=>true}
];
for(const guard of guards){
  const a=fixture();guard(a);a.show();assert.equal(a.buttons.length,2,String(guard));
  const b=fixture();b.show();guard(b);b.buttons[1].onclick();
  assert.deepEqual(b.entered,[],String(guard));
}
const hidden=fixture();hidden.show();hidden.buttons[1].isConnected=false;
hidden.buttons[1].onclick();assert.deepEqual(hidden.entered,[]);
console.log("PASS arrival choice, Korean, English, talk first and stale clicks");
