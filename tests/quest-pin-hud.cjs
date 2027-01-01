// node tests/quest-pin-hud.cjs
// Drive the real pin projection with fixed screen directions. No network, game save or GPU.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const code=fs.readFileSync(require.resolve("../quest-nav.js"),"utf8");
const anchor="const wait=setInterval(";
assert(code.includes(anchor));
function run(W,H,phone=false){
  let reads=0,driving=false,onResize;
  const node=rect=>({getBoundingClientRect(){reads++;return rect;}});
  const pin={hidden:true,style:{translate:"",setProperty(){}},classList:{toggle(_,v){pin.edge=v;}}};
  const nodes={hud:node({right:268,width:258,bottom:170}),card:{hidden:true},
    tracker:node({left:W-354,width:280}),"hx-now":node({top:10,bottom:48}),"hx-bar":node({top:H-70}),"qn-pin":pin};
  const world={innerWidth:W,innerHeight:H,docPin:pin,
    document:{getElementById:id=>nodes[id],body:{classList:{contains:k=>phone&&k==="phone"}}},
    performance:{now:()=>1000},getComputedStyle(){reads++;return {display:"block"};},
    addEventListener(k,fn){if(k==="resize")onResize=fn;},setInterval(){},Vehicles:{riding:()=>driving},
    THREE:{Color:class{},Matrix4:class{},Vector3:class{set(){return this;}project(){}}}
  };
  world.window=world;
  vm.runInNewContext(code.replace(anchor,`
    G={P:{x:0,z:0}};T=document.getElementById("tracker");
    pin=docPin;pinD={};pinT={};pinA={style:{}};
    trackedId="gate";byId.set("gate",{id:"gate",x:500,z:1000,d:1080,icon:"🎓",title:"Class"});
    window.draw=(x,y,z)=>{Object.assign(tmpV,{x,y,z});drawPin();};
  `+anchor),world);
  function plot(x,y,z=0){
    world.draw(2*x/W,-2*y/H,z);
    return pin.style.translate.split(" ").map(parseFloat);
  }
  const [x,y]=plot(-300,1000);
  assert(pin.edge&&!pin.hidden);
  const first=reads;
  if(!phone){
    // At the main gate the waiting prompt spans H-116..H-74, the collection strip H-193..H-164.
    console.log(W,H,"behind-left",x,y,"waiting prompt starts",H-116);
    assert(y+20<H-116,"direction covers the interaction prompt");
    for(let i=0;i<360;i++){
      const a=i*Math.PI/180;
      const [,cy]=plot(Math.cos(a)*2500,Math.sin(a)*2500);
      assert(pin.edge&&cy-20>48&&cy+20<H-193,"overlaps HUD at "+i);
    }
    assert.deepEqual(plot(20,30),[W/2+20,H/2+30]);
    assert(!pin.edge);
    const viaBack=plot(300,-1000,2);
    assert.deepEqual(viaBack,[x,y]);
  }else{
    assert.equal(plot(0,1000)[1],H-270-30);
  }
  assert.equal(reads,first,"repeated frames should reuse the free rectangle");
  if(!phone){
    // Resizing during the first eight seconds should drop the cached bounds too.
    world.innerHeight=H-90;onResize();
    assert(plot(0,1000)[1]+20<world.innerHeight-193,"stale HUD bounds after resize");
  }
  driving=true;plot(0,1000);assert(pin.hidden);
}
run(1366,800);run(1280,720);run(1024,576);run(390,844,true);
