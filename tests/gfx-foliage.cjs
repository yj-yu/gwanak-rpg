// node tests/gfx-foliage.cjs   gfx-plus.js 의 잎 질감이 관목 덩어리에만 붙고 기둥, 난간, 바위, 재질을 나눠 쓰는 물건에는 붙지 않는지(GPU 없음)
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const warn=console.warn;console.warn=()=>{};const T=require(path.join(__dirname,"../three.min.js"));console.warn=warn;
const src=fs.readFileSync(path.join(__dirname,"../gfx-plus.js"),"utf8"),mark="let bootAt=0,nextEffectAt=0";
assert(src.includes(mark));
const scene=new T.Scene();
const ctx={THREE:T,URLSearchParams,console,performance,location:{search:"?gfx=high"},navigator:{userAgent:"desktop"},localStorage:{getItem:()=>null,setItem(){}},setTimeout(){},setInterval(){},addEventListener(){},
  document:{body:{dataset:{season:"spring"}},getElementById:()=>null,createElement:()=>({})},GFX:{tier:"high"}};
ctx.window=ctx;vm.runInNewContext(src.replace(mark,"API.testCollect=(g)=>{G=g;collect(false);return Q.map(j=>j.mesh.name);};API.testSnow=()=>SNOW;"+mark),ctx);
const add=(name,geo,color,mat=new T.MeshLambertMaterial({color:0xffffff}))=>{
  const im=new T.InstancedMesh(geo,mat,12),c=new T.Color(color);for(let i=0;i<12;i++){im.setMatrixAt(i,new T.Matrix4());im.setColorAt(i,c);}im.name=name;scene.add(im);return im;};
const bush=()=>new T.IcosahedronGeometry(1,1),pole=()=>new T.CylinderGeometry(.1,.12,3,12,2);
add("bush",bush(),"#4f8a3a");add("bush-sphere",new T.SphereGeometry(1,8,5),"#5d8a45");
add("pole",pole(),"#8b9094");add("green-pole",pole(),"#3f7257");add("green-rail",new T.BoxGeometry(2,.05,.05,4,1,1),"#467a5e");
add("rock",bush(),"#8d8a82");add("cone",new T.ConeGeometry(.2,.7,12,2),"#d2552f");
const shared=new T.MeshLambertMaterial({color:0xffffff});add("shared-bush",bush(),"#4f8a3a",shared);add("shared-pole",pole(),"#8b9094",shared);
const tagged=add("tagged",pole(),"#8b9094");tagged.material.userData.gpFoliage=1;
assert.deepEqual([...ctx.GfxPlus.testCollect({scene,B:[]})].sort(),["bush","bush-sphere","tagged"]);
// 인자 없는 snow() 는 읽기만 한다(campus-dressing.js 가 0.4초마다 부른다)
ctx.GfxPlus.snow(.8);assert.equal(ctx.GfxPlus.snow(),.8);assert.equal(ctx.GfxPlus.testSnow().manual,.8);ctx.GfxPlus.snow(null);assert.equal(ctx.GfxPlus.testSnow().manual,null);
console.log("gfx-foliage ok");
