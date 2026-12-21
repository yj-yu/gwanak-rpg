// node tests/museum-court.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const D=require("../campus.json");
function museum(compact,height,direction=false){
  const paint=new Proxy({},{get(o,k){
    if(k==="measureText")return ()=>({width:64});
    if(k==="getImageData"||k==="createImageData")return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});
    return ()=>paint;
  }});
  const document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),
    createElement:()=>({getContext:()=>paint,style:{}}),body:{dataset:{season:"spring"}}};
  const ctx={document,Image:class{},console:{...console,log(){},warn:(m,e)=>{if(String(m).startsWith("[MU]"))console.error(e)}},performance:{now:()=>0},URLSearchParams,
    __isMobile:compact,screen:{width:compact?390:1366,height:824},location:{search:compact?"?gfx=low":""},navigator:{userAgent:"node"},
    innerWidth:compact?390:1366,innerHeight:compact?844:852,
    setTimeout(){},setInterval(){},
    Roads:{groundHeight:height}};
  ctx.window=ctx.self=ctx;vm.createContext(ctx);
  vm.runInContext(read("three.min.js"),ctx);
  const T=ctx.THREE,tree=[...read("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([,src])=>src.includes("window.WoodlandTrees ="));
  vm.runInContext(tree[1],ctx);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  camera.position.set(46,46,-281);
  vm.runInContext(read("building-geometry.js"),ctx);
  for(const f of ["facade-opening.js"])vm.runInContext(read(f),ctx);
  const raw=D.b.find(b=>b.d==="70");
  const shell={...raw,dong:"70",p:direction?raw.p.slice().reverse():raw.p,door:0,
    bb:[61,-306,152,-241],mesh:new T.Mesh(),c:[101,-276]};
  ctx.__g={scene,camera,B:[shell],D,NODES:[D.r[522].p.at(-1)],hAt:height};
  vm.runInContext(read("museum.js"),ctx,{filename:"museum.js"});
  const api=ctx.Museum70,plan=ctx.BuildingGeometry.museumEntrance(shell.p);
  assert.equal(api.error,undefined);
  assert.ok(api.ready&&api.stats.court);
  shell.mesh.updateMatrixWorld(true);
  const meshes=[];
  shell.mesh.traverseVisible(o=>{
    if(!o.isMesh)return;
    for(const attr of Object.values(o.geometry.attributes))assert(attr.array.every(Number.isFinite));
    if(!o.isInstancedMesh)meshes.push(o);
  });
  const wallRay=new T.Raycaster();
  const cast=(u,v,y,t,s,h)=>{
    const [x,z]=plan.at(u,v),[a,b]=plan.at(t,s);
    const here=new T.Vector3(x,y,z),dir=new T.Vector3(a,h,b).sub(here);
    wallRay.set(here,dir.clone().normalize());wallRay.far=dir.length();
    return wallRay.intersectObjects(meshes,false);
  };
  const y=(u,v)=>height(...plan.at(u,v));
  return {api,cast,plan,y,meshes,shell,ctx};
}


// Read the stone, curb, pines and lamppost as placed in the running game.
function garden(T,plan){
  const file=read("landmarks.js");
  const [,x,z]=file.match(/id:"museumstone",name:"[^"]+",x:([.0-9-]+),z:([.0-9-]+)/);
  const st={c:[+x,+z],parts:[]},trees=[],lamps=[];
  const begin=file.indexOf('{const st=L("museumstone",');
  assert(begin>0);
  vm.runInNewContext(file.slice(begin,file.indexOf("st.ry=ry;}",begin)+10),{
    T,L:()=>st,gH:()=>0,part:()=>({}),shadeY:s=>s,plate(){},G_ICO:{},
    lamp:(s,x,z)=>lamps.push([x,z]),tree:(s,key,x,z)=>trees.push([x,z]),
    curb:(s,poly)=>{s.bed=poly;}
  });
  assert.equal(trees.length,2);assert.equal(lamps.length,1);
  for(const [x,z] of [st.c,...trees,...st.bed,...lamps]){
    const u=(x-plan.cx)*plan.dx+(z-plan.cz)*plan.dz;
    const v=(x-plan.cx)*plan.nx+(z-plan.cz)*plan.nz;
    assert(u< -5&&v>4&&v<11,"keep the pines and marker out of the entrance path");
  }
}

const roads=read("roads.js"),start=roads.indexOf("function entranceFloor(x,z){");
assert(start>0);
const entryFloor=new Function("window","ras",roads.slice(start,roads.indexOf("API.lift=",start))+";return entranceFloor;");
for(const mobile of [true,false])for(const reverse of [false,true]){
  const height=(x,z)=>45+.056*(x-71)+.026*(z+280);
  const {api,cast,plan,y,meshes,shell,ctx}=museum(mobile,height,reverse);
  garden(ctx.THREE,plan);
  const {stats}=api,{lip,tread,rise,count,half,toe}=stats.court;
  assert.equal(shell.fl,2);assert.equal(shell.h,14.4);
  assert.equal(count,9);assert(rise>.114&&rise<.161);
  assert.equal(stats.draws,6);
  const pine=shell.mesh.getObjectByName("museum70-pines");
  assert.equal(pine.count,11);
  assert(pine.instanceMatrix.array.every(Number.isFinite));
  assert(stats.tris<(mobile?11500:15600));
  assert.equal(stats.vaults.length,4);
  const {u:pu,d:pd,w:pw,l:pl}=stats.patio;
  for(const du of [-.42,0,.42])for(const dv of [-.38,0,.38]){
    const u=pu+du*pw,v=-(pd+dv*pl),h=shell.museum70.Y0;
    const terrace=cast(u,v,h+14.6,u,v,h-.5)[0];
    assert(terrace&&terrace.point.y<h+4.8,"see into the court from the roof");
  }
  for(const [u,v] of [[-4.05,-27],[9.47,-27],[0,-20.55],[0,-35.68]]){
    const h=shell.museum70.Y0,hit=cast(u,v,h+14.6,u,v,h-1)[0];
    assert(hit&&hit.point.y>h+4.8,"roof closes against the garden");
  }
  const crown=Math.max(...meshes.map(o=>{
    o.geometry.computeBoundingBox();
    return o.geometry.boundingBox.max.y;
  }));
  assert(Math.abs(crown-shell.top)<.001,"uppermost roof at registered height");
  assert(stats.board[0]>half+.72);
  assert.equal(stats.pots.length,10);
  for(const [u,v,h] of stats.pots){
    assert(Math.abs(u)>2.38&&Math.abs(u)<3&&v<lip-1,"clear central walking lane");
    assert(Math.abs(h-api.floorAt(...plan.at(u,v)))<.001);
  }
  for(const [u,a,b,r,h] of stats.vaults){
    const v=-(a+b)*.5,z=shell.museum70.Y0+h;
    const hit=cast(u,v,z+.5,u,v,z-.153)[0];
    assert(hit&&Math.abs(hit.point.y-z)<.057,"vault crown");
  }
  assert(Math.hypot(stats.door[0]-plan.cx,stats.door[1]-plan.cz)<.03);
  assert(stats.doorWidth>2.4);
  assert.equal(meshes.length,2);
  const sample=entryFloor(ctx,()=>0),H=(u,v)=>sample(...plan.at(u,v));
  const Y=shell.museum70.Y0;
  const near=(x,y)=>assert(Math.abs(x-y)<1e-4,x+" != "+y);
  near(H(0,1.42),Y);
  assert(api.floorAt(...plan.at(0,39))==null,"keep the sidewalk");
  assert.equal(api.floorAt(...plan.at(13,10)),null);
  assert.equal(api.floorAt(...plan.at(0,-1)),null);
  // Cast from ankle height to the actual stone surface. Sample right
  // across the stairs, the landings, both side slopes and the toe.
  let rays=0;
  const ground=(u,v)=>{
    const h=H(u,v);
    assert(Number.isFinite(h)&&h>=y(u,v)-.001,"uncovered ground "+u+","+v);
    const contact=cast(u,v,h+.078,u,v,h-.106);
    assert(contact.length,"missing pavement at "+u+","+v);
    // Foliage in the two garden strips can be above the substrate.
    if(Math.abs(u)>half&&v>10&&v<23.5){
      assert(contact.some(o=>Math.abs(o.point.y-h)<1e-4),"soil below low shrubs");
    }else near(contact[0].point.y,h);
    rays++;
  };
  for(const u of [-10.38,-7.32,-5.46,-1.971,.012,1.983,5.736,8.241,10.47]){
    for(const v of [.183,1.419,2.86,5.2,9.3,11.841,14.76,18.851,22.457,24.976,28.069,28.856,30.17,33.1,35.22])ground(u,v);
    for(let i=0;i<count;i++){
      const v=lip+tread*i;
      ground(u,v+.023);ground(u,v+.264);
      if(Math.abs(u)<half){
        near(H(u,v-.004),Y-i*rise);
        near(H(u,v),Y-(i+1)*rise);
        near(H(u,v+.004),Y-(i+1)*rise);
      }
    }
  }
  for(let i=0;i<count;i++){
    const v=lip+tread*i;
    for(let j=-115;j<=115;j++)near(H(j*.05,v),Y-(i+1)*rise);
  }
  for(const u of [-4.47,0,.741,4.51])for(let i=0;i<709;i++){
    const v=i*.05;
    assert(Math.abs(H(u,v+.05)-H(u,v))<=rise+.0001);
  }
  near(H(0,toe+.03),Y-count*rise);
  shell.collapsed=true;
  assert.equal(api.floorAt(...plan.at(0,12)),null);
  console.log("PASS: 70",mobile?"compact":"desktop",reverse?"reversed":"map",stats.tris,"triangles",rays,"contacts");
}
