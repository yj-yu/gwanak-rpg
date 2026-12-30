// node tests/archive-porch.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const D=require("../campus.json");
function archive(compact,height,direction=false){
  const paint=new Proxy({},{get(o,k){
    if(k==="measureText")return ()=>({width:64});
    if(k==="getImageData"||k==="createImageData")return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});
    return ()=>paint;
  }});
  const document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),
    createElement:()=>({getContext:()=>paint,style:{}}),body:{dataset:{season:"spring"}}};
  const ctx={document,Image:class{},console,performance:{now:()=>0},URLSearchParams,
    __isMobile:compact,screen:{width:compact?390:1366,height:824},location:{search:compact?"?gfx=low":""},navigator:{userAgent:"node"},innerWidth:compact?390:1366,innerHeight:824,
    innerWidth:compact?390:1366,innerHeight:compact?844:852,
    setTimeout(){},setInterval(){},
    Roads:{groundHeight:height}};
  ctx.window=ctx.self=ctx;vm.createContext(ctx);
  vm.runInContext(read("three.min.js"),ctx);
  const T=ctx.THREE,tree=[...read("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([,src])=>src.includes("window.WoodlandTrees ="));
  vm.runInContext(tree[1],ctx);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  camera.position.set(-79,37,-67);
  vm.runInContext(read("building-geometry.js"),ctx);
  for(const f of ["facade-opening.js","sign-lettering.js"])vm.runInContext(read(f),ctx);
  const raw=D.b.find(b=>b.d==="103");
  const shell={...raw,dong:"103",p:direction?raw.p.slice().reverse():raw.p,door:0,
    bb:[-116.7,-63.9,-26.5,12.6],mesh:new T.Mesh()};
  ctx.__g={scene,camera,B:[shell],D,NODES:[D.r[727].p[3]],hAt:height};
  // Repeated placements use the same source. Recomputing its normals once per
  // pot both wastes work and makes it harder to see a missing preparation step.
  const computed=new Map(),proto=T.BufferGeometry.prototype,normals=proto.computeVertexNormals;
  proto.computeVertexNormals=function(){
    if(this.type==="IcosahedronGeometry")computed.set(this,(computed.get(this)||0)+1);
    return normals.call(this);
  };
  const columns=[],pages=ctx.FacadeOpening.pageColumns;
  ctx.FacadeOpening.pageColumns=(...args)=>{
    const create=pages(...args);
    return (...opts)=>{const a=create(...opts);columns.push(a);return a;};
  };
  vm.runInContext(read("kyujanggak.js"),ctx,{filename:"kyujanggak.js"});
  const api=ctx.KYUJANGGAK,plan=ctx.BuildingGeometry.archiveEntrance(shell.p);
  assert.equal(api.error,undefined);
  assert.ok(api.ready&&api.stats.entrance);
  assert(computed.size>=1);
  for(const n of computed.values())assert.equal(n,1,"normals recomputed on an unchanged template");
  assert(columns.length>=4&&columns.every(a=>a.length===0),"surplus uncommitted columns");
  api.group.updateMatrixWorld(true);
  const meshes=[];
  api.group.traverseVisible(o=>{
    if(!o.isMesh)return;
    for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite));
    meshes.push(o);
  });
  const wallRay=new T.Raycaster();
  const cast=(u,v,y,t,s,h)=>{
    const [x,z]=plan.at(u,v),[a,b]=plan.at(t,s);
    const here=new T.Vector3(x,y,z),dir=new T.Vector3(a,h,b).sub(here);
    wallRay.set(here,dir.clone().normalize());wallRay.far=dir.length();
    return wallRay.intersectObjects(meshes,false);
  };
  const y=(u,v)=>height(...plan.at(u,v));
  return {api,cast,plan,y,meshes};
}

for(const mobile of [true,false]){
  for(const reversed of [true,false]){
    const h=mobile?(x,z)=>34.54+(x+78)*.005+(z+60)*.051:()=>34.6;
    const {api,cast,plan,y,meshes}=archive(mobile,h,reversed);
    const floor=y(0,.25),{stats}=api;
    assert(stats.draws.near<=6&&stats.draws.far<=3);
    assert(stats.tris<(mobile?6900:10300));
    assert(Math.hypot(stats.door[0]-plan.cx,stats.door[1]-plan.cz)<.001);
    assert(stats.head>=2.7&&stats.head<3.25);
    const [,,glass,text]=meshes;
    // No shrub, rail or sign across the centre of the visitor entrance.
    for(const u of [-1.73,-.48,.44,1.69]){
      for(const above of [.54,1.5,2.12]){
        const z=floor+above;
        const hits=cast(u,5,z,u,-.18,z);
        assert.equal(hits[0]?.object===glass,true,"door pane at "+u);
        assert(Math.abs(hits[0].distance-4.875)<.002);
      }
    }
    // Positive u runs to the left when the visitor faces the doors.
    for(const u of [-4.27,-2.06,-.78,.79,2.13,4.308]){
      for(const v of [.387,1.08,1.58,2.282,3.029]){
        const h=y(u,v),under=cast(u,v,h+.337,u,v,h-.18);
        assert(under.some(p=>Math.abs(p.point.y-h-.023)<.002),"stone at "+u+","+v);
      }
    }
    const lintel=u=>{
      const z=floor+stats.head+.27,hit=cast(u,4,z,u,-.08,z)[0];
      assert(hit&&hit.object===text&&hit.uv.y>.1&&hit.uv.y<.46);
      return hit.uv.x;
    };
    assert(lintel(.85)<lintel(-.85));
    for(const u of [2.58,3.68,4.78]){
      const z=y(u,.54)+.52;
      assert(cast(u,.89,z,u,.36,z).length>0);
    }
    for(const u of [-2.2,2.2]){
      const z=floor+stats.head+.698+.934;
      assert(cast(u,2,z,u,.26,z).length>0,"terrace rail");
    }
    console.log("103",mobile?"low":"high",reversed?"reverse":"map",stats.tris,stats.draws.near);
  }
}
