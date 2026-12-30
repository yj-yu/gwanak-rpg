// node tests/drive-island.cjs
// The 60 driveway rises about 34 cm along its 6.42 m parking island.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
function placement(src,groundHeight,center={ready:true},H=(x,z)=>groundHeight(x,z)+.05){
  const take=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>0&&j>i);return src.slice(i,j);};
  const setup=Function("window","T","R","H",`
    const {PI,atan2,abs,min,max,sin,cos,hypot}=Math;
    const API={gates:[]},items=[],put=(id,x,y,z,o)=>items.push({id,x,y,z,o});
    const arms=()=>{},child=()=>null,mark=()=>{},done=()=>{};
    ${take("const loc=","const H=")}
    ${take("let ARM=null;","function arms(")}
    const SET={gate},_q=new T.Quaternion(),_e=new T.Euler();
    ${take("const DRIVE=","// 오른쪽 게시판 줄")}
    }
    for(const _ of approach()){}
    return {items,gates:GATES,along};`);
  return setup({CenterGrounds:center},T,{groundHeight},H);
}

const origin=placement(src,()=>44).along(51.7,0),[cx,cz,[ux,uz]]=origin;
const at=(x,z)=>(x-cx)*ux+(z-cz)*uz;
for(const grade of [.05272,0,-.05])for(const off of [false,true]){
  const h=(x,z)=>44.18+at(x,z)*grade;
  const {items,gates}=placement(src,h,{ready:true,off});
  assert.deepEqual(items.map(i=>i.id),["gate-island","pay-kiosk","pay-kiosk","gate-box","gate-box"]);
  const [island,...boxes]=items,{x,y,z,o}=island;
  const rot=o.q?new T.Quaternion(...o.q):new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),o.yaw);
  const world=new T.Matrix4().makeRotationFromQuaternion(rot).setPosition(x,y,z);
  const local=world.clone().invert();
  for(const d of [-3.21,-2.9,0,2.9,3.21]){
    const p=new T.Vector3(d,0,0).applyMatrix4(world);
    const gap=p.y-h(p.x,p.z)-(off ? .05 : .085);
    assert(gap<0&&gap>-.04,"island skips the grade at "+d);
  }
  for(const [i,b] of boxes.entries()){
    const pay=i<2,w=pay ? .26 : .22,d=pay ? .23 : .20;
    for(const left of [-w,w])for(const f of [-d,d]){
      const p=new T.Vector3(left,0,f).applyAxisAngle(new T.Vector3(0,1,0),b.o.yaw);
      p.add(new T.Vector3(b.x,b.y,b.z)).applyMatrix4(local);
      assert(Math.abs(p.z)<.29*o.size[2],"base overhang");
      assert(p.y<.18&&p.y>.14,"box above or buried in island");
    }
    if(!pay){
      const arm=gates[i-2];assert.equal(arm.L,2.5);
      assert(Math.abs(arm.y-b.y-.92)<1e-6);
      assert(Math.abs(Math.hypot(arm.x-b.x,arm.z-b.z)-.235)<1e-6);
    }
  }
}
console.log("PASS driveway island on both slopes and level, four bases and two live hinges");
