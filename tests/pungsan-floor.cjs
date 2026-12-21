// node tests/pungsan-floor.cjs
// Use the real curved stone mesh and the same surface lookup as a walking player.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const T=require("../three.min.js"),campus=require("../campus.json");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const raw=campus.b.find(b=>b.n==="버들골 풍산마당");
const heights=read("tests/library-scale.cjs");
const ground=new Function("campus",heights.slice(heights.indexOf("function siteHeight("),
  heights.indexOf("function checkPortico("))+";return siteHeight;")(campus);
function setup(mobile=false){
  const b={name:raw.n,p:raw.p,c:raw.c,mesh:new T.Mesh()},scene=new T.Scene();
  scene.add(b.mesh);
  const G={B:[b],camera:new T.PerspectiveCamera(),scene,hAt:ground,hourOf:()=>10};
  const ctx=new Proxy({getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  const window={THREE:T,__isMobile:mobile,__g:G,Landmarks:{ready:true},RPGX:{}};
  new Function("window",read("building-geometry.js"))(window);
  new Function("window","location","navigator","innerWidth","innerHeight","document",
    "BuildingGeometry","Landmarks","setTimeout","setInterval","addEventListener","console",read("pungsan.js"))(
    window,{search:""},{userAgent:""},1366,814,{createElement:()=>({getContext:()=>ctx})},
    window.BuildingGeometry,window.Landmarks,()=>{},()=>{},()=>{},{warn:console.warn,log(){}});
  const api=window.Pungsan;
  assert(!api.error,api.error);assert(api.ready);
  scene.updateMatrixWorld(true);
  const down=new T.Vector3(0,-1,0),ray=new T.Raycaster();
  function top(x,z){
    ray.set(new T.Vector3(x,api.Y0+8,z),down);
    return ray.intersectObject(api.meshes.stone,false)[0]?.point.y;
  }
  const roads=read("roads.js"),start=roads.indexOf("function entranceFloor(x,z){");
  assert(start>=0);
  const floor=new Function("window","ground",`
    const X0=-1148,X1=970,Z0=-1105,Z1=1824,G={hAt:ground},API={};
    const vetApronHeight=null,animalStair={plan:false},roadSurface=ground,ras=()=>0;
    ${roads.slice(start,roads.indexOf("API.lift=",start))}
    ${roads.match(/^API\.surfaceH=.*$/m)[0]}
    return API.surfaceH;
  `)(window,ground);
  function seat(angle,r,u=0){
    const t=(angle+43)*Math.PI/180;
    return [api.O[0]+r*Math.sin(t)+u*Math.cos(t),api.O[1]+r*Math.cos(t)-u*Math.sin(t)];
  }
  return {api,seat,b,top,floor,window};
}
function aisles({api,seat,b,top,floor}){
  const y=api.Y0;
  for(const a of [-72,-38,0,38,72]){
    for(let i=0;i<14;i++){
      for(const u of [-.62,-.35,0,.35,.62])for(const dr of [-.56,-.44,-.25,-.065,.088,.265,.375]){
        const p=seat(a,12.6+i*.95+dr,u),h=top(...p),walk=floor(...p);
        assert(Math.abs(walk-h)<.003,`aisle ${a} row ${i} at ${p} walks on ${walk} vs mesh ${h}`);
        if(dr<-.03&&dr>-.48&&Math.abs(u)<.375)
          assert(Math.abs(h-y-i*.42-.21)<.001,"half step on the lower tread");
      }
    }
    let prev=y,count=0;
    for(let j=0;j<=730;j++){
      const h=floor(...seat(a,11.6+.02*j)),dh=h-prev;
      assert(dh>=-1e-6&&dh<.211,"no backward or double step");
      if(dh>.05)count++;
      prev=h;
    }
    assert.equal(count,28);
    assert(Math.abs(prev-y-5.88)<.001);
  }
  const p=seat(38,20.4);
  b.collapsed=true;
  assert.equal(floor(...p),ground(...p));
  b.collapsed=false;
  for(const point of [[429,427],[360,373],[10,30]]){
    assert.equal(floor(...point),ground(...point));
  }
}
for(const mobile of [false,true]){
  const site=setup(mobile);
  aisles(site);
}
console.log("OK Pungsan aisles, both detail levels");
