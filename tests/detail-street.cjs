// node tests/detail-street.cjs
// Inspect the actual vertices, before the delayed furniture swap or cleanup.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const detail=read("details.js"),assets=read("assets.js");
const a=assets.indexOf("const T=THREE;"),b=assets.indexOf("/* ───────── 사람",a);
const cut=detail.indexOf("/* 8)");
assert(a>=0&&b>a&&cut>0);
const lib=new Function("THREE",assets.slice(a,b)+
  "return {part,merge,box,cyl,BOX,CYL,CYL6,ICO,CONE,SPH,MAT,rnd,pick,setSeed:v=>{seed=v}}")(T);
const start=new Function("window","THREE","document","setTimeout","console",detail.slice(0,cut)+"\n}\n})();");
const quiet=new Proxy({},{get:()=>()=>{}});
// The first models matter even when a later kit is available.
function setupYard(w,after,make){
  const snip=(a,b)=>{
    const x=assets.indexOf(a),y=assets.indexOf(b,x+1);assert(x>=0&&y>x,a);return assets.slice(x,y);
  };
  new Function("window","THREE","setTimeout","make",
    assets.slice(a,b)+
    "const API=window.ASSETS,G=window.__g,PROPS=window.StreetProps;"+
    snip("function benchGeo(","/* ───────── 고양이")+
    snip("function vendGeo(","function polyline(")+
    snip("// Select a site","// 76동의")+
    "if(make){API.furnitureReady=false;placeFurniture(G);}"
  )(w,T,after,make);
}
function scene(options={}){
  const {late=false,fallback=false}=options;
  const group=new T.Scene(),queue=[];
  const G={scene:group,hAt:()=>33,standingHeight:(x,z)=>6+x*.0625+z*.04375,
    buildingAt:()=>false,STOPS:[],NAMED:[],LIBS:[],DORMS:[],LECTS:[],FOODS:[]};
  const R={ready:!late,off:fallback,isRoad:()=>false,isCrosswalk:()=>false,isSidewalk:()=>false,
    tennisBridge:{walkHeight:(x,z)=>x===22&&z===7.5?2:undefined}};
  const A={ready:true,_lib:lib,spots:{},propDoor:(_,b)=>b,_route:{len:100,at:x=>({x,z:0,dx:1,dz:0})}};
  options.custom?.(A,G,R);
  const w={ASSETS:A,__g:G,Roads:R};
  setupYard(w,f=>queue.push(f),options.furniture);
  start(w,T,{createElement:()=>({getContext:()=>quiet})},f=>queue.push(f),{warn:(k,e)=>{throw e;}});
  if(late&&!fallback){
    assert.equal(group.children.length,0,"no props before paving is ready");
    if(options.furniture){
      assert.equal(queue.length,2);R.ready=true;
      queue.pop()(); // details requested just before the furniture callback
      assert.equal(group.children.length,0);queue.shift()();
    }else R.ready=true;
    assert.equal(queue.length,1);queue.shift()();
  }
  assert.equal(queue.length,0);
  return {A,G,R};
}
function check(o){
  const {A,G,R}=scene(o);
  function find(x,z){
    const g=G.scene.children.find(g=>g.isGroup&&Math.hypot(g.position.x-x,g.position.z-z)<1e-6);
    assert(g,"interaction point matches visible sign");g.updateMatrixWorld(true);return g;
  }
  assert.equal(A.spots.dirsign.length,6);assert.equal(A.spots.banner.length,5);
  for(const [x,z] of A.spots.dirsign){
    const g=find(x,z);
    const foot=new T.Box3().setFromObject(g.children[0]).min.y;
    assert(Math.abs(foot-(R.tennisBridge.walkHeight(x,z)??G.standingHeight(x,z)))<.001,"direction post touches the path beside the bridge or the finished pavement");
  }
  for(const [x,z,label] of A.spots.banner){
    assert(label);
    const g=find(x,z),p=g.children[0].geometry.attributes.position;
    for(const side of [-1,1]){
      let low=Infinity,high=-Infinity;
      const pt=new T.Vector3(2.4*side,0,0).applyMatrix4(g.matrixWorld);
      for(let i=0;i<p.count;i++)if(side*p.getX(i)>0){const h=p.getY(i)+g.position.y;low=Math.min(low,h);high=Math.max(high,h);}
      assert(Math.abs(low-G.standingHeight(pt.x,pt.z))<.001,"both banner posts follow the slope");
      assert(Math.abs(high-(g.position.y+3.2))<.001,"level top");
    }
  }
}
check({});check({late:true});check({late:true,fallback:true});
// A route centred on a 12.4 m road. The previous world-axis offsets
// put both rows, including a stop with the opposite orientation, on asphalt.
{
  const {G}=scene({custom(A,G,R){
    R.isRoad=(x,z)=>Math.abs(z)<=6.2;
    R.isCrosswalk=(x,z)=>x>=15&&x<19&&Math.abs(z)<10;
    R.roadAt=(x,z)=>Math.abs(z)<6.71?{half:6.2,dist:Math.abs(z),nx:0,nz:1,tx:1,tz:0,side:1}:null;
    G.STOPS=[1,-1].map((sd,i)=>{
      const a={sd,half:6.2,cx:10+i*34,cz:0,nx:0,nz:1,tx:1,tz:0};
      return {c:[a.cx+3.2,sd*7.15],shel:[a]};
    });
  }});
  let posts=0,hydrants=0,covers=0;
  for(const o of G.scene.children){
    if(!o.isInstancedMesh)continue;
    const g=o.geometry;g.computeBoundingBox();
    const size=g.boundingBox.getSize(new T.Vector3());
    const is=(w,h)=>Math.abs(size.x-w)<.025&&Math.abs(size.y-h)<.025;
    const pole=is(.19,.8),hydrant=is(.42,.96),cover=is(.84,.05);
    if(!pole&&!hydrant&&!cover)continue;
    for(let i=0;i<o.count;i++){
      const m=new T.Matrix4();o.getMatrixAt(i,m);
      const {x,y,z}=new T.Vector3().setFromMatrixPosition(m);
      if(cover){assert(Math.abs(z)<6.2);covers++;continue;}
      assert(Math.abs(z)>6.5,"upright posts clear asphalt");
      assert(!(x>=15&&x<19&&Math.abs(z)<10),"crossing stays clear");
      assert(Math.abs(y-G.standingHeight(x,z))<1e-5);
      if(pole){
        const s=G.STOPS[z>0?0:1];
        assert(Math.abs(x-s.shel[0].cx)>2.2,"boarding stays clear");
        assert(Math.hypot(x-s.c[0],z-s.c[1])>1);posts++;
      }else hydrants++;
    }
  }
  assert(posts>=8&&hydrants>0&&covers>0,"keep physical fixtures and flush road covers");
}
// Parked and fallen kickboards are also used for two different interactions.
// The later cleanup cannot move one away from its prompt.
{
  const {G,A,R}=scene({custom(A,G,R){
    const door=(x,z)=>({x,z,nx:0,nz:1,c:[x,z],name:"fixture"});
    G.LECTS=[door(48,0)];G.FOODS=[door(24,0)];G.DORMS=[door(80,0)];
    R.isRoad=(x,z)=>Math.abs(z)<5;
    R.isParkingApron=(x,z)=>x<31&&z>=5&&z<8.75;
    R.roadAt=(x,z)=>Math.abs(z)<=5.5?{half:5,dist:Math.abs(z),nx:0,nz:1,side:z<0?-1:1,tx:1,tz:0}:null;
  }});
  const spots=A.spots;
  const anchors=[];
  for(const o of G.scene.children){
    if(o.isInstancedMesh){
      o.geometry.computeBoundingBox();
      const h=o.geometry.boundingBox.getSize(new T.Vector3()).y;
      if(h<=.12)continue; // manhole covers
      for(let i=0;i<o.count;i++){
        const m=new T.Matrix4();o.getMatrixAt(i,m);
        const {x,z}=new T.Vector3().setFromMatrixPosition(m);
        assert(!R.isRoad(x,z)&&!R.isParkingApron(x,z),"no furniture in traffic or the drop-off");
        anchors.push([x,z]);
      }
    }else if(o.isGroup)anchors.push([o.position.x,o.position.z]);
  }
  for(const list of [spots.kick,spots.kickDown.list,spots.parasol,spots.board,spots.parcel]){
    assert(list?.length,"keep reachable activities");
    for(const [x,z] of list){
      assert(!R.isRoad(x,z)&&!R.isParkingApron(x,z),"reachable from safe ground");
      assert(anchors.some(([a,b])=>Math.hypot(a-x,b-z)<.001),"object matches the interaction spot");
    }
  }
}
const R=read("roads.js"),p=R.indexOf("const pavedLots=[];"),end=R.indexOf("function drawParking(",p);
assert(p>=0&&end>p);
const lots=new Function("API",R.slice(p,end)+"return {pavedLots,API}")({});
const poly=[{x:1,y:2},{x:4,y:2},{x:1,y:5}];
lots.pavedLots.push({x0:1,z0:2,x1:4,z1:5,pts:poly});
assert(lots.API.isParkingApron(2,3)&&!lots.API.isParkingApron(3.8,4.8)&&!lots.API.isParkingApron(6,7));
assert(!lots.API.isRoad,"keep traffic and navigation independent");
// At the triangular parking area by building 45 a loaded bench leg can
// land inside the painted lot but outside the one-metre driving mask.
{
  const stop=R.indexOf("  const pip=",end);assert(stop>end);
  const testLot=new Function("API","T","ar",
    "const X0=-1e4,Z0=-1e4,X1=1e4,Z1=1e4,computerApron=null,gH=()=>0,LIFT=.05,AU=1,UP={},ASP={v(){},tri(){}};"+
    R.slice(p,stop)+"}\ndrawParking(ar);return API;");
  const campus=JSON.parse(read("campus.json"));
  const lot=campus.a.find(q=>q.t==="parking"&&q.p.some(([x,z])=>Math.hypot(x-159.2,z-869.9)<.01));
  assert(lot);
  const a=testLot({},T,lot);
  assert(!a.isParkingApron(163.764,864.988),"bench centre is outside");
  assert(a.isParkingApron(163.115,864.904),"bench leg overlaps the exact painted triangle");
}
// A table and four chairs share a heading. Each chair rests on its own patch of ground.
{
  const {A,G}=scene({custom(A,G){
    G.FOODS=[12,37].map(x=>({x,z:28,nx:0,nz:1,c:[x,28],name:"cafe"}));
  }});
  const S=A.spots,parts=A.parasolParts;
  const count=S.parasol.length;
  assert.equal(count,6);
  assert.equal(parts?.length,3,"three shared batches for all four canopy colours");
  const [table,shade,chair]=parts;
  assert.equal(shade.instanceColor.count,count);assert.equal(chair.count,count*4);
  const at=(o,i)=>{
    const m=new T.Matrix4();o.getMatrixAt(i,m);
    return new T.Vector3().setFromMatrixPosition(m);
  };
  for(let i=0;i<count;i++){
    const mid=at(table,i);
    assert(mid.distanceTo(at(shade,i))<1e-5);
    assert(Math.hypot(mid.x-S.parasol[i][0],mid.z-S.parasol[i][1])<1e-4);
    for(let j=0;j<4;j++){
      const p=at(chair,i*4+j);
      assert(Math.abs(Math.hypot(p.x-mid.x,p.z-mid.z)-.85)<1e-4);
      assert(Math.abs(p.y-G.standingHeight(p.x,p.z))<1e-4,"chair touches its own part of the slope");
    }
  }
  const yard=read("kit-yard.js"),a=yard.indexOf("  const shades="),b=yard.indexOf("  const pots=",a);
  assert(a>0&&b>a);
  const swap=new Function("A","S","seat","SET","flip","veil",
    "return (function*(){let n=0;"+yard.slice(a,b)+"return n;})()");
  let delivered=0,commit;
  const work=swap(A,S,(x,z)=>[x,z],{table(){delivered++;}},fn=>commit=fn,o=>o.visible=false);
  for(const step of work)assert(parts.every(o=>o.visible));
  assert.equal(delivered,count);commit();assert(parts.every(o=>!o.visible));
}
{
  const {A,G,R}=scene({furniture:true,late:true,custom(A,G,R){
    G.NAMED=Array.from({length:20},(_,i)=>({x:i*16,z:0,nx:0,nz:1,c:[i*16,0],name:"fixture"}));
    G.FOODS=[G.NAMED[5]];G.LECTS=[G.NAMED[7]];G.standingHeight=(x,z)=>8+x*.015+z*.015;
    G.buildingAt=(x,z)=>x>80&&x<89&&z>2&&z<9;
    R.isRoad=(x,z)=>Math.abs(z)<5;
    R.isParkingApron=(x,z)=>x<36&&z>4&&z<8;
    R.isCrosswalk=(x,z)=>x>100&&x<140&&z>4&&z<6;
    R.roadAt=(x,z)=>Math.abs(z)<5.1?{half:5,dist:Math.abs(z),nx:0,nz:1,side:z<0?-1:1,tx:1,tz:0}:null;
  }});
  const m=new T.Matrix4(),v=new T.Vector3(),S=A.spots;
  for(const [j,k] of ["bench","vend","rack","bin"].entries()){
    const mesh=G.scene.children[j];
    assert(mesh.isInstancedMesh&&mesh.count>0,k);
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);v.setFromMatrixPosition(m);
      assert(!R.isRoad(v.x,v.z)&&!R.isCrosswalk(v.x,v.z)&&!R.isParkingApron(v.x,v.z),k+" clear of traffic");
      assert(Math.abs(v.y-G.standingHeight(v.x,v.z))<1e-4,k+" follows paving");
      assert(Math.hypot(v.x-S[k][i][0],v.z-S[k][i][1])<1e-4,k+" matches its spot");
    }
  }
  const C=S.cup;assert(C.im.count>=2&&C.list.length===C.im.count);
  for(let i=0;i<C.im.count;i++){
    C.im.getMatrixAt(i,m);v.setFromMatrixPosition(m);
    const [x,z]=C.list[i];
    assert(Math.hypot(x-v.x,z-v.z)<1e-4,"pickup point matches cup");
    assert(S.bench.some(q=>Math.hypot(x-q[0],z-q[1])<.001),"no cup without a bench");
    assert(Math.abs(v.y-G.standingHeight(x,z)-.48)<1e-4,"cup on actual seat, never raw terrain");
  }
}
{
  const {A}=scene({furniture:true,custom(A,G,R){
    G.NAMED=Array.from({length:21},(_,i)=>({x:i*8,z:3,nx:0,nz:1,c:[i*8,3],name:"blocked"}));
    R.isRoad=()=>true;
  }});
  assert.equal(A.spots.bench.length,0);
  assert.equal(A.spots.cup.im.count,0);
  assert.equal(A.spots.cup.list.length,0,"no pickup in an unreachable place");
}
console.log("PASS first furniture, pickups, signs, banners, kerb clearance, boarding space and delayed pavement");
