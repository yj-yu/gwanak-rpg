// node tests/humsoc-parking.cjs
// A station's coordinates determine its ID, class and paint.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
require("../fleet-specs.js");
const src=fs.readFileSync(require.resolve("../zone-humsoc.js"),"utf8");
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i+1);assert(i>0&&j>i);return src.slice(i,j);};
const make=Function("window","Survey","G","MOBILE","API",
  cut("const hash=","\n")+cut("const PARK13=","function parkingStrips(")+
  cut("function parkCars13()","function* build(")+";return parkCars13;");
function run(mobile,survey,obstacle,lean){
  let lookups=0,reads=0,released=0,poses=[];
  const scene={children:[]},stats={};
  const win={Survey:survey,CampusCars:{place(root,p,shadow,reach){
    assert.equal(scene,root);assert.equal(shadow,!mobile);assert.equal(reach,mobile?170:240);poses=p;
  }},FleetSpawn:{parkedModel(x,z){lookups++;return FleetSpawn.parkedModel(x,z);}}};
  const g={scene};
  const park=make(win,survey,g,mobile,{stats});
  assert.equal(park(),false,"wait for road heights");
  win.Roads={surfaceH:(x,z)=>.1*x+.03*z};
  if(lean)win.MemDiet={batchView(m){reads++;return m.temp;}};
  const instance=(x,z,count,grass=false)=>{
    const temp=new Float32Array(16);
    temp[0]=temp[5]=1;temp[12]=x-200;temp[14]=z-270;
    const matrix={temp,get array(){released++;return temp;}};
    return {children:[],count,isInstancedMesh:true,userData:{gwGrass:grass},instanceMatrix:matrix,
      matrixWorld:{elements:{12:200,14:270}}};
  };
  const empty=instance(242,309,0);
  scene.children.push(empty,instance(242,309,1,true));
  if(obstacle)empty.children.push(instance(obstacle.x,obstacle.z,1));
  assert(park());assert.equal(stats.cars13,poses.length);
  return {lookups,reads,released,poses};
}
for(const survey of [null,{off:true},{off:false}])for(const mobile of [false,true]){
  const a=run(mobile,survey,null,false);
  assert(a.poses.length>10);
  const block=a.poses[2],raw=run(mobile,survey,block,false),lean=run(mobile,survey,block,true);
  const expected=a.poses.filter(p=>p!==block);
  assert.deepEqual(raw.poses,expected);assert.deepEqual(lean.poses,expected);
  assert.equal(a.lookups+raw.lookups+lean.lookups,0,"no probe for retired car classes");
  assert.equal(a.released,0,"empty batches need no matrices");
  assert.equal(raw.released,1);assert.equal(lean.released,0);assert.equal(lean.reads,1);
  assert(a.poses.every(p=>FleetSpawn.parkedModel(p.x,p.z).startsWith("g_")));
}
console.log("PASS 13 parking, both survey rows, empty, nested, raw and folded instances");
