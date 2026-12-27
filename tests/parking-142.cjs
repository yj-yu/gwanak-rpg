// node tests/parking-142.cjs
// Use the real parking builder. Only the texture canvas and the upstream road
// elevation are stubbed. Parking paint and walking heights come from the mesh.
"use strict";
const assert=require("node:assert/strict"),vm=require("node:vm");
const fs=require("node:fs"),path=require("node:path"),T=require("../three.min.js");
const paint=new Proxy({},{get(){return ()=>paint;}});
for(const shared of [false,true]){
  const g={scene:new T.Scene(),camera:new T.PerspectiveCamera(),buildingAt:()=>null};
  const context={THREE:T,location:{search:""},console,URLSearchParams,performance,
    matchMedia:()=>({matches:false}),setInterval(){},document:{createElement:()=>({getContext:()=>paint})},__g:g};
  context.window=context;
  const load=name=>vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,"..",name),"utf8"),context,{filename:name});
  load("retaining-walls.js");
  const r=context.RetainingWalls,lot=r.SITES[0];
  // Check the matrices copied by the distant tree renderer, before roads
  // finish streaming. Suppressing the oak must not reroll its neighbours.
  const html=fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
  const start=html.indexOf("  pts.forEach(([x,z],i)=>{"),end=html.indexOf("\n  });",start);
  assert(start>=0&&end>start);
  const seed=html.slice(start,end+6);
  function plant(walls){
    const pts=[[204,590],[224.07968,588.34216],[238,584]],half=1;
    const pine=new T.InstancedMesh(undefined,undefined,1),broad=new T.InstancedMesh(undefined,undefined,2);
    const no=()=>false,BuildingGeometry={libraryForecourt:{contains:no},hospitalAccess:{paved:no}};
    let calls=0;
    vm.runInNewContext(seed,{pts,half,pine,broad,rnd:()=>++calls/25,hAt:()=>110,
      o3:new T.Object3D(),col:new T.Color(),BuildingGeometry,artCourt:null,window:{RetainingWalls:walls}});
    return {calls,before:pine.instanceMatrix.array,hit:broad.instanceMatrix.array.slice(0,16),
      after:broad.instanceMatrix.array.slice(16),colors:broad.instanceColor.array};
  }
  const open=plant(null),deck=plant(r);
  assert(!r.ready&&open.hit[5]>0);
  assert.equal(deck.hit[5],0,"the oak was copied into the paved bay");
  assert.equal(deck.hit[12],0,"no distant tree left at the original location");
  for(const key of ["calls","before","after","colors"])assert.deepEqual(deck[key],open[key]);
  const ground=(x,z)=>lot.lv(x)+(x>226.7&&z<581 ? .195-.083*(z-577.8) : -1.42);
  context.Roads={ready:true,surfaceH:ground};
  if(shared)context.Roads.surfaceMaterials={asphalt:new T.MeshLambertMaterial({vertexColors:true})};
  load("retaining-walls-build.js");
  assert.equal(r.error,undefined);
  const mesh=g.scene.getObjectByName("rwall-misc"),{position:p,color,normal}=mesh.geometry.attributes;
  // The upper corner rises above the stored parking plane. The threshold
  // stays flush and the walking surface agrees with both triangles.
  const down=new T.Vector3(0,-1,0),ray=new T.Raycaster();
  for(const [x,z] of [[231.1,577.8],[232.6,577.93],[231,579.15],[232.45,580.9],[231.05,582.89]]){
    const y=context.Roads.surfaceH(x,z);
    assert(y>ground(x,z)+.005,"hillside pokes through "+[x,z]);
    ray.set(new T.Vector3(x,y+1,z),down);
    const top=ray.intersectObject(mesh,false)[0];
    assert(top&&Math.abs(top.point.y-y)<.0001,"drawn and standing height differ");
  }
  assert(Math.abs(context.Roads.surfaceH(231.05,582.89)-lot.lv(231.05)-.03)<1e-6);
  const white=new T.Color(0xe6e4dc).multiplyScalar(shared?7.5:1),marks=[],near=(v,t)=>Math.abs(v-t)<.0001;
  const point=i=>new T.Vector3().fromBufferAttribute(p,i);
  const span=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  for(let i=0;i<p.count;i++){
    if(!near(color.getX(i),white.r)||normal.getY(i)<.95)continue;
    const corners=[0,1,2,3].map(k=>point(i+k));
    for(const {x,y,z} of corners){
      assert(r.onDeck(x,z),"paint leaves deck");
      const clearance=y-context.Roads.surfaceH(x,z);
      assert(clearance>.004&&clearance<.016,"paint off parking surface by "+clearance);
    }
    const [a,b,c,d]=corners;
    assert(near(span(a,b),.12)&&near(span(c,d),.12));
    assert(near(span(b,c),5)&&near(span(a,d),5));
    assert(b.clone().sub(a).cross(c.clone().sub(a)).y>0);
    marks.push(corners);i+=3;
  }
  assert.equal(marks.length,5);
  for(let i=1;i<marks.length;i++)for(let j=0;j<4;j++)
    assert(near(span(marks[i-1][j],marks[i][j]),2.5),"uniform bay width at both ends");
  if(shared){
    assert.equal(mesh.material,context.Roads.surfaceMaterials.asphalt);
    assert.notEqual(r.railMesh.material,mesh.material);
    const {uv,gwLane}=mesh.geometry.attributes,ix=mesh.geometry.index.array;
    assert.equal(p.count,uv.count);assert.equal(gwLane.count,p.count);
    assert.equal(ix.length,62*3);assert.equal(r.meshes.length,3);
    for(let k=0;k<ix.length;k+=3){
      const [a,b,c]=[0,1,2].map(n=>point(ix[k+n]));
      assert(b.sub(a).cross(c.sub(a)).y>0,"a front-sided parking face is invisible from above");
    }
    let n=0;
    for(let i=0;i<p.count;i++)if(color.getX(i)===1){
      assert(near(uv.getX(i),p.getX(i)*.5)&&near(uv.getY(i),p.getZ(i)*.5));
      assert.equal(gwLane.getY(i),0);n++;
    }
    assert(n>=40,"the apron receives the street UVs");
  }
  console.log(shared?"shared asphalt":"fallback","PASS: four parallel 2.5 m bays on sloping deck, triangles",mesh.geometry.index.count/3);
}
