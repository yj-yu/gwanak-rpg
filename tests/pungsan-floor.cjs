// node tests/pungsan-floor.cjs
// Use the real curved stone mesh and the same surface lookup as a walking player.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const T=require("../three.min.js"),campus=require("../campus.json");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const raw=campus.b.find(b=>b.n==="버들골 풍산마당");
assert.deepEqual([raw.d,raw.fl,raw.en,raw.k],["100",2,"Pungsan Madang","art"]);
assert.equal(campus.b.filter(b=>b.d==="100"||b.al?.includes("100")).length,1);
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
  // The red band starts at a chord, a few millimetres inside the circle.
  for(let i=0;i<84;i++){
    const a=-105+(i+.5)*2.5;
    const edge=11.5*Math.cos(1.25*Math.PI/180);
    for(const r of [edge-.001,edge+.001,11.5]){
      const p=seat(a,r),visual=top(...p);
      assert(Math.abs(visual-floor(...p))<.003,"same paving at the inner edge of the band");
      assert(Math.abs(visual-y-(r<edge?0:.03))<.003);
    }
  }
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
function banks({api,seat,top,floor}){
  const pos=api.meshes.stone.geometry.attributes.position.array;
  for(let i=1;i<pos.length;i+=3)assert(Number.isFinite(pos[i])&&pos[i]>api.Y0-25,"no void in the soil skirt");
  for(const angle of [106.3,115.2,121.7,150.3,178.1,-151.3,-143.2,-119.6,-111.7,-105.2,81.7,1.1,-72.5]){
    const back=Math.abs(angle)>105;
    const last=Math.abs(angle)>=127.5?22.1:34.2;
    let h=floor(...seat(angle,back?12.4:27.17));
    for(let r=back?12.506:27.251;r<last+.5;r+=.1){
      const p=seat(angle,r),y=floor(...p);
      assert(Math.abs(y-h)<.27,`edge ${angle}, ${r}, ${h}, ${y}`);
      h=y;
      if(r<last-.05&&Math.round(r*10)%7===0){
        assert(Math.abs(top(...p)-y)<.003,`bank ${angle}, ${r}`);
      }
    }
  }
  for(const sign of [-1,1])for(let r=12.7;r<34.2;r+=.25){
    const h1=floor(...seat(sign*104.989,r)),h2=floor(...seat(sign*105.011,r));
    assert(Math.abs(h1-h2)<.23,"no sideways drop behind the seating");
  }
  for(const [r,h] of [[6.29,.5],[6.63,.25],[6.97,0]]){
    const center=seat(180,1.5),p=[center[0]+r,center[1]];
    assert(Math.abs(floor(...p)-api.Y0-h)<.001);
    assert(Math.abs(floor(...p)-top(...p))<.001);
  }
  assert.equal(api.stats.draws,3);assert(api.stats.tris.stone<10000);
}
function fixtures({api}){
  const {heads,shell,beams}=api.meshes,verts=beams.geometry.attributes.position;
  const ray=new T.Raycaster(),up=new T.Vector3(0,1,0),tips=new Map();
  for(let i=0;i<verts.count;i++){
    const p=new T.Vector3().fromBufferAttribute(verts,i);
    if(p.y>api.Y0+.6)tips.set(p.toArray().join(),p);
  }
  assert.equal(tips.size,4);
  for(const p of tips.values()){
    assert(p.y>api.Y0+7,"clear the performers and sightlines");
    ray.set(p,up);
    const roof=ray.intersectObject(shell,false)[0],lamp=ray.intersectObject(heads,false)[0];
    assert(roof&&roof.distance<.44,"fixture mounted on the underside of the hood");
    assert(lamp&&lamp.distance<.42,"beam starts at its lamp");
  }
  beams.onBeforeRender();
  assert(beams.material.transparent&&beams.material.opacity>0&&beams.material.opacity<=.125);
}
function routes({api,seat,b,floor,window}){
  function part(file,start,stop){
    const src=read(file),i=src.indexOf(start),j=src.indexOf(stop,i+1);
    assert(i>=0&&j>i,start);
    return src.slice(i,j);
  }
  const G={P:{},hAt:ground,NAMED:[b],poiBy:re=>campus.poi.find(p=>p.n&&re.test(p.n))};
  const stop=G.poiBy(/^노천강당$/);
  assert.equal(stop.t,"bus_stop");
  const center=stop.c.slice();
  const marks=new Function("window","G",part("tour.js","const LM=[","const ROUTES=[")+
    part("tour.js","function resolve(L){","const lmById=")+
    'return id=>resolve(LM.find(l=>l.id===id));')(window,G);
  const seatStop=marks("nocheon"),stageStop=marks("pungsan");
  assert.deepEqual(seatStop.c,api.seats);
  const seats=require("../field-map.json").spots.find(s=>s.id==="nocheon");
  assert.deepEqual(seats.c,api.seats.map(Math.round));
  assert.equal(seats.r,50);
  assert.equal(seats.n,"풍산마당 객석");
  assert.deepEqual(stageStop.c,b.c);
  const walk=new Function("G",part("tour.js","function walkingPoint(q){","function walkingText(")+"return walkingPoint;")({
    walkEntry:o=>o.walkEntry
  });
  assert.deepEqual(walk(stageStop),b.c);
  assert(Math.hypot(...b.walkEntry.map((v,i)=>v-b.c[i]))>20);
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  assert(dist(seatStop.c,stageStop.c)>seatStop.r+stageStop.r,"independent stamps");
  for(const target of [seatStop,stageStop]){
    let y;
    api.onPaving(target.c,h=>{y=h;});
    assert.equal(y,floor(...target.c));
    assert(dist(target.c,stop.c)>target.r);
  }
  const pip=new Function(read("index.html").match(/^function pip\(.*$/m)[0]+";return pip;")();
  const buildingAt=(x,z)=>pip(x,z,b.p)&&!b.walkThrough(x,z)?b:null;
  const plan=new Function("globalThis",part("movement.js","function planWalk(","Object.assign(MV,{planWalk")+
    "return planWalk;")(window);
  const env={NODES:[],ADJ:[],buildingAt,hAt:ground};
  function path(p,q){
    const route=plan(p,q,env);
    assert(route&&route.length>0);
    let prev=p,d=0;
    for(const point of route){
      const len=dist(prev,point),n=Math.ceil(len/.1);
      for(let i=1;i<=n;i++){
        const x=prev[0]+(point[0]-prev[0])*i/n,z=prev[1]+(point[1]-prev[1])*i/n;
        assert(!buildingAt(x,z),"no cutting through the canopy");
      }
      d+=len;prev=point;
    }
    assert(dist(prev,q)<.001);
    return {d,route};
  }
  assert(dist(b.walkEntry,seat(180,16.75,2.10))<.01);
  assert(b.entryDistance(...b.walkEntry)<2);
  assert(b.entryDistance(...seat(180,10.5))<2);
  assert.equal(b.entryDistance(...seat(180,15.9,-5)),Infinity);
  assert(b.walkThrough(...seat(180,15.8,2.10),.3));
  assert(!b.walkThrough(...seat(180,14.9,2.10)));
  assert(!b.walkThrough(...seat(180,14.1,2.10)));
  assert(buildingAt(...seat(180,14.1,2.10)));
  // From the public footway the porch is across ten metres of paving.
  // The same door from the stands must go around the covered stage.
  for(const [p,lo,hi] of [[[373.7,387.1],10,11],[b.c,59,63],[api.seats,49,54]]){
    const there=path(p,b.walkEntry),back=path(b.walkEntry,p);
    assert(there.d>lo&&there.d<hi&&Math.abs(there.d-back.d)<.01);
  }
  // Coincident corners in the plane of the glass must share their tint.
  // A different colour across a diagonal leaves a visible triangular stripe.
  const geo=api.meshes.stone.geometry,{position,color}=geo.attributes;
  const [ox,oz]=seat(180,14.9),[fx,fz]=seat(180,15.9);
  const pane=new Map();
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(y<api.Y0-1.6||Math.abs((x-ox)*(fx-ox)+(z-oz)*(fz-oz))>.00005)continue;
    const pos=[x,y,z].join(),tint=[color.getX(i),color.getY(i),color.getZ(i)].join();
    if(pane.has(pos))assert.equal(tint,pane.get(pos),"same colour on adjoining glass corners");
    pane.set(pos,tint);
  }
  assert(pane.size>48);
  const up=path(b.c,api.seats),down=path(api.seats,b.c);
  assert(up.d>26&&up.d<27&&Math.abs(up.d-down.d)<.001);
  assert(dist(up.route.at(-2),seat(38,11.1))<.02);
  for(const q of [api.seats,b.c]){
    const lawn=[446.30,379.65];
    assert(path(lawn,q).d<70);
    assert(path(q,lawn).d<70);
    for(const [point,max] of [[stop.c,66],[[373.7,387.1],73]]){
      const inTrip=path(point,q),outTrip=path(q,point);
      assert(inTrip.d<max&&Math.abs(inTrip.d-outTrip.d)<.01,"walk both ways by the stage");
    }
  }
  assert.deepEqual(stop.c,center);
  window.Pungsan={off:true};
  assert.deepEqual(marks("nocheon").c,center);
  assert.equal(floor(...api.seats),ground(...api.seats));
  window.Pungsan=api;
}
function stories({api,window}){
  const quests=read("jobquests.js"),legends=read("legends.js");
  const G={poiBy:re=>campus.poi.find(p=>p.n&&re.test(p.n))};
  const job=new Function("window","G","T","L",quests.slice(quests.indexOf("const poiP="),
    quests.indexOf("function place(at)"))+"return EX.nocheon();")(window,G,fn=>fn(),s=>s);
  assert.deepEqual(job.c,api.seats);
  const place=new Function("window","G",legends.slice(legends.indexOf("const PC=new Map();"),
    legends.indexOf("const P=()=>G.P;",legends.indexOf("function place(a)")))+"return place;")(window,G);
  const packs=["p01-gwanak-legends","p07-easter-egg-festival","p08-four-seasons"];
  const seen=[];
  for(const file of packs){
    JSON.parse(read("legends/"+file+".json"),(k,v)=>{
      if(k==="at"&&v?.poi==="^노천강당$"){
        const q=place(v);
        assert(q.paving);assert.deepEqual(q.c,file===packs[0]?api.stage:api.seats);
        seen.push(file);
      }
      return v;
    });
  }
  assert.deepEqual(seen,packs);
}
for(const mobile of [false,true]){
  const site=setup(mobile);
  aisles(site);
  banks(site);
  routes(site);
  stories(site);
  fixtures(site);
}
console.log("OK Pungsan aisles, banks, routes, stories, both detail levels");
