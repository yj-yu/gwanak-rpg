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
  new Function("window","THREE","setTimeout","make","setInterval","clearInterval",
    assets.slice(a,b)+
    "const API=window.ASSETS,G=window.__g,PROPS=window.StreetProps;"+
    snip("const NEAR_PROP=","function boxShelter(")+
    snip("function benchGeo(","/* ───────── 고양이")+
    snip("function vendGeo(","function polyline(")+
    snip("// Select a site","// 76동의")+
    "API._lib={...API._lib,rnd,pick,setSeed:x=>seed=x,peekSeed:()=>seed};"+
    "if(make){API.furnitureReady=false;placeFurniture(G);}"
  )(w,T,after,make,w.setInterval,w.clearInterval);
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
  const w={ASSETS:A,__g:G,Roads:R,...options.hooks};
  if(!options.legacy)setupYard(w,f=>queue.push(f),options.furniture);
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
  options.drain?.(A,queue);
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
    // Stripe, clipped corner, clear slope, raised speed hump.
    A._route.len=205;
    const grade=G.standingHeight;
    R.groundHeight=(x,z)=>grade(x,z)-.05;
    G.standingHeight=(x,z)=>grade(x,z)+(Math.abs(x-195)<1?.07:0);
    R.isCrosswalk=(x,z)=>x>=15&&x<19&&Math.abs(z)<10||
      x>=75.25&&x<76.25&&z>=-.95&&z<.05;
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
      if(cover){
        assert(Math.abs(z)<6.2);
        assert(x-.42>=19||x+.42<15,"cover over crossing");
        assert(Math.hypot(x-75.25,z+.95)>.42,"rim over crossing");
        assert(Math.abs(x-135)<1e-4,"keep off the raised speed hump");
        const p=g.attributes.position,v=new T.Vector3();
        let top=0,base=0;
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j);
          if(Math.hypot(v.x,v.z)<.4)continue;
          const isTop=v.y>.03;
          v.applyMatrix4(m);
          const dy=v.y-G.standingHeight(v.x,v.z);
          if(isTop){assert(dy>0&&dy<.022,"level metal rim just above asphalt");top++;}
          else{assert(dy<0&&dy>-.022,"rim meets the asphalt all the way round");base++;}
        }
        assert(top>=6&&base>=6);covers++;continue;
      }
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
  assert(posts>=8&&hydrants>0&&covers===1,"keep physical fixtures and flush road covers");
}
// A clear centre can hide a curb at the foot of a post or under part of a hydrant.
{
  const {G,R}=scene({custom(A,G,R){
    R.isRoad=(x,z)=>z>4.54&&z<4.77&&x<.3&&x>-.3||z>6.28&&z<6.7&&x>59&&x<61;
    G.standingHeight=(x,z)=>z<5&&x>1&&x<1.8?7+(x-1.4)*.8:7;
    G.STOPS=[{c:[0,0]}];
  }});
  let posts=0,hydrants=0;
  for(const o of G.scene.children){
    if(!o.isInstancedMesh)continue;
    const g=o.geometry;g.computeBoundingBox();
    const b=g.boundingBox.getSize(new T.Vector3()),pole=Math.abs(b.x-.19)<.025,hydrant=Math.abs(b.x-.42)<.025;
    if(!((pole&&Math.abs(b.y-.8)<.025)||(hydrant&&Math.abs(b.y-.96)<.025)))continue;
    const p=g.attributes.position,m=new T.Matrix4(),v=new T.Vector3();
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,m);if(pole)posts++;else hydrants++;
      for(let j=0;j<p.count;j++){
        if(p.getY(j)>.005)continue;
        v.fromBufferAttribute(p,j).applyMatrix4(m);
        assert(!R.isRoad(v.x,v.z),"post foot reaches traffic");
        assert(Math.abs(v.y-G.standingHeight(v.x,v.z))<.05,"post foot crosses a steep bank");
      }
    }
  }
  assert(posts>=5&&hydrants>=1,"keep the rest of the row");
}
// Door pots can be clear at their centre while a foot rests on a raised curb.
{
  const {G,A,R}=scene({custom(A,G,R){
    const d=(x,z)=>({x,z,nx:0,nz:1,c:[x,z],name:"entrance"});
    G.LECTS=[d(10,20),d(50,60)];
    G.standingHeight=(x,z)=>30+(x<20&&z>21.93&&z<22.15?.17:0);
    R.isRoad=(x,z)=>x>51.8&&x<52.7&&z>62&&z<62.12;
  }});
  const im=G.scene.children.find(o=>o.isInstancedMesh&&o.geometry.attributes.position.count===792);
  assert.equal(im?.count,4,"both sides of each entrance");
  const p=im.geometry.attributes.position,m=new T.Matrix4(),v=new T.Vector3();
  for(let i=0;i<im.count;i++){
    im.getMatrixAt(i,m);
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j).applyMatrix4(m);
      if(p.getY(j)<.005)assert(Math.abs(v.y-G.standingHeight(v.x,v.z))<.05,"pot base crosses a curb");
      assert(!R.isRoad(v.x,v.z),"pot reaches traffic");
    }
  }
  assert.equal(im.name,"detail-pots");assert(im.userData.__pfDone);
}
// A bench can vacate a flat landing before the door planters arrive.
{
  const stairs=(x,z)=>Math.hypot(x-7.8,z-21.6)<.85;
  const floor=(x,z)=>Math.hypot(x-12.77,z-21.6)<.05?0:undefined;
  const {G,A}=scene({hooks:{Move:{onSteps:stairs},Landmarks:{stairFloor:floor}},custom(A,G){
    G.LECTS=[{x:10,z:20,nx:0,nz:1,c:[10,20],name:"landing"}];
    G.standingHeight=()=>0;
  }});
  const pots=G.scene.children.find(o=>o.name==="detail-pots"),m=new T.Matrix4();
  assert.equal(pots?.count,2,"keep both planters near the door");
  for(let i=0;i<pots.count;i++){
    pots.getMatrixAt(i,m);
    const x=m.elements[12],z=m.elements[14];
    assert(!stairs(x,z)&&floor(x+.57,z)==null,"planter occupies the landing");
  }
  assert.equal(A.potFooting(7.8,21.6),false,"replacement avoids mapped steps");
  assert.equal(A.potFooting(12.2,21.6),false,"replacement avoids a step under the rim");
  assert.equal(A.potFooting(12.77,21.6),false,"a step at zero is still a step");
}
// The kit can move the model away from its original mark. Use the final
// plane for the replacement and keep the temporary model until the swap.
{
  const {G,A,R}=scene({custom(A,G,R){
    G.LECTS=[{x:37,z:63,nx:0,nz:1,c:[37,63],name:"entrance"}];
    G.standingHeight=(x,z)=>20+.12*x-.08*z;
  }});
  const im=G.scene.children.find(o=>o.name==="detail-pots"),m=new T.Matrix4(),v=new T.Vector3();
  assert.equal(im?.count,2,"retain sloping sites");
  for(let i=0;i<im.count;i++){
    im.getMatrixAt(i,m);
    const p=im.geometry.attributes.position;
    for(let j=0;j<p.count;j++)if(p.getY(j)<.005){
      v.fromBufferAttribute(p,j).applyMatrix4(m);
      assert(Math.abs(v.y-G.standingHeight(v.x,v.z))<.001,"temporary base follows the slope");
    }
  }
  R.nearAsphalt=(x,z)=>x>32&&x<33&&z>35&&z<36;
  assert.equal(A.potFooting(32,35),false,"outer corner touches the asphalt");
  const src=read("kit-yard.js"),start=src.indexOf("  const pots=child("),end=src.indexOf("  for(const q of S.board",start);
  assert(start>0&&end>start);
  const make=new Function("A","im","H","seat","planter","flip",
    "const child=id=>id===im.name?im:null,WALL={near:()=>null},pick=()=> 'wood',veil=o=>o.visible=false;"+
    "return (function*(){let n=0;"+src.slice(start,end)+"})();");
  const parts=[],swaps=[];
  G.standingHeight=(x,z)=>20-.07*x+.04*z;
  const job=make(A,im,G.standingHeight,(x,z,r,o)=>{
    const site=[x+1,z+1];
    assert(o.fit(...site));return site;
  },(...args)=>parts.push(args),f=>swaps.push(f));
  while(!job.next().done){}
  assert.equal(parts.length,im.count);assert(im.visible);assert.equal(swaps.length,1);
  for(const [x,y,z,a,k,p,o] of parts){
    assert.deepEqual(o.tilt,A.potFooting(x,z));
    assert(Math.abs(y-G.standingHeight(x,z)+.0225)<1e-6);
  }
  swaps[0]();assert(!im.visible);
}
// The small parcel protrudes .625 m to one side of the stack.
{
  const {G,A}=scene({custom(A,G,R){
    const d=(x,z)=>({x,z,nx:0,nz:1,c:[x,z],name:"fixture"});
    G.DORMS=[d(10,18),d(25,30),d(40,42)];
    G.standingHeight=(x,z)=>30+x*.125-z*.08;
  }});
  const im=G.scene.children.find(o=>o.isInstancedMesh&&o.geometry.attributes.position.count===180);
  assert(im&&im.count===3);
  for(let i=0;i<im.count;i++){
    const point=A.spots.parcel[i],p=im.geometry.attributes.position,m=new T.Matrix4(),v=new T.Vector3();
    im.getMatrixAt(i,m);
    assert(Math.hypot(m.elements[12]-point[0],m.elements[14]-point[1])<.001);
    for(let j=0;j<p.count;j++){
      if(p.getY(j)>.005)continue;
      v.fromBufferAttribute(p,j).applyMatrix4(m);
      assert(Math.abs(v.y-G.standingHeight(v.x,v.z))<.025,"all parcel corners touch the same slope");
    }
  }
  const [x,z]=A.spots.parcel[1],notes=[];
  Object.assign(G,{P:{x,z},GATE:[-10,400],npcs:[],dayIdx:()=>5,toast:s=>notes.push(s)});
  const api={hint:()=>"outside",interact:()=>false},world={ASSETS:A,__g:G,RPGX:api};
  new Function("window","THREE","console","Math",read("fun.js"))(
    world,T,quiet,Object.assign(Object.create(Math),{random:()=>.9}));
  assert.match(api.hint(),/택배/);
  assert(api.interact());assert(world.FUN.parcel.has("5:1"));
  assert(api.interact());assert.match(notes.at(-1),/오늘/);
  assert(im.userData.__pfDone,"the placement sweep must not move the stack away from its prompt");
}
// Before a model swap, both wheels and the fallen handle must follow
// the slope. Drive the real pickup action on the same instance afterwards.
for(const [gx,gz] of [[0,0],[.11,-.07],[-.09,.12]]){
  const {G,A}=scene({custom(A,G){
    A._route.len=1700;
    G.standingHeight=(x,z)=>30+gx*x+gz*z;
  }});
  const {im,list}=A.spots.kickDown;
  const up=G.scene.children.find(o=>o.isInstancedMesh&&o!==im&&o.geometry===im.geometry);
  assert(up?.count>10&&im.count>4);
  function check(o,i,fallen,point){
    const p=o.geometry.attributes.position,m=new T.Matrix4(),v=new T.Vector3();
    o.getMatrixAt(i,m);
    const contact=[Infinity,Infinity];
    assert(Math.hypot(m.elements[12]-point[0],m.elements[14]-point[1])<.001);
    for(let j=0;j<p.count;j++){
      v.fromBufferAttribute(p,j);
      const side=fallen?+(v.y>.9):+(v.z>0);
      v.applyMatrix4(m);
      contact[side]=Math.min(contact[side],v.y-G.standingHeight(v.x,v.z));
    }
    assert(contact.every(h=>Math.abs(h)<.035),"ground contact "+JSON.stringify({gx,gz,fallen,i,contact}));
  }
  for(let i=0;i<im.count;i++)check(im,i,true,list[i]);
  for(let i=0;i<up.count;i++)check(up,i,false,A.spots.kick[i]);
  const [x,z]=list[0];
  Object.assign(G,{P:{x,z,rep:0},GATE:[-10,400],npcs:[],toast(){}});
  const api={hint:()=>"outside",interact:()=>false},world={ASSETS:A,__g:G,RPGX:api};
  new Function("window","THREE","console",read("fun.js"))(world,T,quiet);
  assert.match(api.hint(),/넘어진/);assert(api.interact());
  assert.equal(G.P.rep,1);
  assert(world.FUN.righted.has(0));
  check(im,0,false,list[0]);
  check(im,1,true,list[1]);
}
// The edge may touch one wheel only after a fallen scooter is put upright.
{
  const make=corner=>scene({custom(A,G,R){
    A._route.len=1700;
    R.isSidewalk=(x,z)=>!!corner&&x>corner[0]+.04&&x<corner[0]+1.04&&z>corner[1]+.02&&z<corner[1]+1.02;
    G.standingHeight=(x,z)=>7+(R.isSidewalk(x,z)?.19:0);
  }}).A.spots.kickDown.list;
  const flat=make(),sloped=make(flat[0]);
  assert.equal(sloped.length,flat.length);
  assert(Math.hypot(sloped[0][0]-flat[0][0],sloped[0][1]-flat[0][1])>.5);
  assert.deepEqual(sloped.slice(1),flat.slice(1),"independent scooter pickups");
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
    "const D={a:[ar]},X0=-1e4,Z0=-1e4,X1=1e4,Z1=1e4,computerApron=null,gH=()=>0,LIFT=.05,AU=1,UP={},ASP={v(){},tri(){}};"+
    R.slice(p,stop)+"}\ndrawParking(ar);return API;");
  const campus=JSON.parse(read("campus.json"));
  const lot=campus.a.find(q=>q.t==="parking"&&q.p.some(([x,z])=>Math.hypot(x-159.2,z-869.9)<.01));
  assert(lot);
  const a=testLot({},T,lot);
  assert(!a.extraAprons?.length,"the original map lot is already indexed");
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
    yard.slice(yard.indexOf("function moveSpots("),yard.indexOf("function* swapAssets("))+
    "return (function*(){let n=0;"+yard.slice(a,b)+"return n;})()");
  let delivered=0,commit;
  const oldX=S.parasol[0][0];
  const work=swap(A,S,(x,z)=>[x+1,z],{table(){delivered++;}},fn=>commit=fn,o=>o.visible=false);
  for(const step of work){assert(parts.every(o=>o.visible));assert.equal(S.parasol[0][0],oldX);}
  assert.equal(delivered,count);commit();assert(parts.every(o=>!o.visible));assert.equal(S.parasol[0][0],oldX+1);
}
// A narrow landing can leave a clear site between the eight search directions.
{
  const x=1.4*Math.cos(Math.PI/8),z=1.4*Math.sin(Math.PI/8);
  const {A}=scene({furniture:true,hooks:{Move:{onSteps:(a,b)=>Math.hypot(a,b)<.1}},custom(A,G){
    G.FOODS=[{x:3.2,z:-2.2,nx:0,nz:1,c:[3.2,-2.2]}];
    G.standingHeight=()=>8;
    // Leave enough room for the entire machine. Neither
    // neighbouring ray reaches the opening.
    G.buildingAt=(a,b)=>Math.hypot(a,b)>.1&&(Math.abs(a-x)>.48||Math.abs(b-z)>.41);
  }});
  assert.equal(A.spots.vend.length,1);
  const [a,b,yaw]=A.spots.vend[0];
  assert(Math.hypot(a-x,b-z)<1e-5&&yaw===0);
}
// A corner can cross a wall even when the centre passes the building test.
{
  const wall=(x,z)=>z<-.17&&x<.42;
  const {A,G}=scene({furniture:true,custom(A,G){
    G.FOODS=[{x:3.2,z:-2.2,nx:0,nz:1,c:[3.2,-2.2]}];
    G.standingHeight=()=>8;
    G.buildingAt=wall;
  }});
  assert.equal(A.spots.vend.length,1);
  const [x,z,yaw,i]=A.spots.vend[0],m=new T.Matrix4();
  G.scene.children[1].getMatrixAt(0,m);
  assert(Math.hypot(x-m.elements[12],z-m.elements[14])<1e-5);
  assert.equal(i,0);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(const u of [-.47,.47])for(const v of [-.4,.4]){
    assert(!wall(x+c*u+s*v,z-s*u+c*v),"vending machine clips the wall");
  }
}
// The end and the centre of a rack can both miss a strip of pavement.
{
  const path=(x,z)=>Math.hypot(x-.8,z-.76)<.12;
  const {A,G}=scene({furniture:true,custom(A,G,R){
    G.LECTS=[{x:4,z:-5,nx:0,nz:1,c:[4,-5]}];
    G.standingHeight=()=>8;
    R.isSidewalk=path;
  }});
  assert.equal(A.spots.rack.length,1);
  const [x,z,yaw]=A.spots.rack[0],m=new T.Matrix4();
  G.scene.children[2].getMatrixAt(0,m);
  assert(Math.hypot(x-m.elements[12],z-m.elements[14])<1e-5);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
    const u=i*.4,v=j*.19;
    assert(!path(x+c*u+s*v,z-s*u+c*v),"rack crosses the path");
  }
}
// Keep a rack in a narrow diagonal opening after both axis-aligned poses fail.
{
  const wall=(x,z)=>Math.abs(x+z)>1.62*Math.SQRT2||Math.abs(x-z)>.78*Math.SQRT2;
  const {A}=scene({furniture:true,custom(A,G){
    G.LECTS=[{x:4,z:-5,nx:0,nz:1,c:[4,-5]}];
    G.standingHeight=()=>8;
    G.buildingAt=wall;
  }});
  assert.equal(A.spots.rack.length,1,"the rack still fits");
  const [x,z,a]=A.spots.rack[0],c=Math.cos(a),s=Math.sin(a);
  for(const u of [-1.6,1.6])for(const v of [-.76,.76]){
    assert(!wall(x+c*u+s*v,z-s*u+c*v),"turn the rack inside the opening");
  }
}
// The long flight to the administration building is 10 m wide. Both
// early furniture and the sign face must leave its full width clear.
{
  const map=JSON.parse(read("campus.json")),b=map.b.find(v=>v.d==="60");
  const [a,d]=map.r.find(r=>r.t==="steps"&&r.p.some(([x,z])=>x===19.6&&z===200.8)).p;
  const t=Math.atan2(d[0]-b.c[0],d[1]-b.c[1]),nx=Math.sin(t),nz=Math.cos(t);
  const door={x:d[0],z:d[1],nx,nz,c:b.c,dong:b.d,door:0};
  function gap(x,z,p,q){
    const u=q[0]-p[0],v=q[1]-p[1],s=Math.min(1,Math.max(0,((x-p[0])*u+(z-p[1])*v)/(u*u+v*v)));
    return Math.hypot(x-p[0]-s*u,z-p[1]-s*v);
  }
  const real=read("real-details.js"),i=real.indexOf("const DIRS="),j=real.indexOf("const ry=Math.atan2(nx,nz),y=Y(",i);
  assert(i>=0&&j>i);
  const sign=Function("G","free","return (function*(){"+real.slice(i,j)+"return p;}})();");
  const failures=[];
  for(const late of [false,true]){
    const {A}=scene({furniture:true,hooks:late?{}:{Move:{onSteps:(x,z)=>gap(x,z,a,d)<2.4}},custom(A,G){
      G.NAMED=[door];G.standingHeight=()=>46;
    }});
    const rows=[];
    for(const k of ["bench","bin"]){
      assert.equal(A.spots[k].length,1,k);
      rows.push(A.spots[k][0]);
    }
    const g=sign({B:[door],NODES:[d]},(x,z)=>rows.every(([u,v])=>Math.hypot(x-u,z-v)>1.75));
    let q;do{q=g.next();}while(!q.done);
    assert(q.value);rows.push(q.value);
    for(const [k,w,h,[x,z]] of [["bench",.96,.36,rows[0]],["bins",1.11,.38,rows[1]],["sign",.65,.08,rows[2]]]){
      assert(Math.hypot(x-d[0],z-d[1])<11,k);
      for(const u of [-w,0,w])for(const v of [-h,0,h]){
        const X=x+u*nz+v*nx,Z=z-u*nx+v*nz;
        if(gap(X,Z,a,d)<5||gap(X,Z,d,[47.1,175.3])<1.5||gap(X,Z,d,[-3.3,221.9])<1.5){
          failures.push(k+" on the approach, late="+late);break;
        }
      }
    }
  }
  assert.deepEqual([...new Set(failures)],[]);
  // A cut in the road mask can arrive after the first door planting.
  // With or without that mask, the full crown must clear both rails.
  const head=real.indexOf('yield* place("shrubs",'),last=real.indexOf('CNT["회양목"]',head);
  assert(head>0&&last>head);
  function plant(low,late,busy){
    const taken=[],plants=[];let draws=0;
    const free=(x,z,r)=>{
      if(!late&&gap(x,z,a,d)<5)return false;
      if(busy&&Math.hypot(x-busy[0],z-busy[1])<1.45)return false;
      return !taken.some(([u,v,r0])=>Math.hypot(x-u,z-v)<r+r0);
    };
    const build=Function("G","LOW","free","use","put","rnd","mySpot",
      "const SHRUB=0,place=(k,f)=>f();return (function*(){"+real.slice(head,last)+"});})();");
    const it=build({B:[door],NODES:[d]},low,free,(...args)=>taken.push(args),
      (kind,shape,x,z)=>plants.push([x,z]),()=>++draws/20,()=>{});
    for(const _ of it){}
    return {plants,draws};
  }
  const radius=(Math.hypot(.45,.25)+.4)*1.15;
  for(const low of [true,false])for(const late of [true,false]){
    const {plants,draws}=plant(low,late,null);
    assert.equal(plants.length,low?4:late?8:5);
    assert.equal(draws,2*plants.length);
    for(const [x,z] of plants){
      assert(gap(x,z,a,d)>5+radius,"shrub on the stairs");
      assert(gap(x,z,d,[47.1,175.3])>1.5+radius&&gap(x,z,d,[-3.3,221.9])>1.5+radius,"shrub on a path");
      assert(Math.hypot(x-26.715,z-199.439)>.8+radius,"shrub on the stone");
      assert(Math.hypot(x-24.38,z-191.40)>1.06+radius,"shrub on the bench");
    }
    const other=plant(low,late,plants[0]);
    assert.equal(other.draws,draws,"preserve the seed for later buildings");
    assert(other.plants.every(([x,z])=>Math.hypot(x-plants[0][0],z-plants[0][1])>=1.45));
  }
}

// The first furniture is interactive before the detailed yard swap.
{
  const stairs=(x,z)=>Math.abs(z-4)<.4||Math.abs(x+3.2)<.4;
  const {A,G}=scene({furniture:true,hooks:{Move:{onSteps:stairs}},custom(A,G,R){
    G.NAMED=[{x:12,z:0,nx:0,nz:1,c:[12,0]}];
    G.FOODS=[{x:0,z:0,nx:0,nz:1,c:[0,0]}];
    G.standingHeight=()=>8;
  }});
  const m=new T.Matrix4(),v=new T.Vector3();
  for(const [j,k] of [[0,"bench"],[1,"vend"],[3,"bin"]]){
    const rows=A.spots[k];
    assert.equal(rows.length,1,k+" retained");
    G.scene.children[j].getMatrixAt(0,m);v.setFromMatrixPosition(m);
    assert(!stairs(v.x,v.z),k+" clear of steps");
    assert(Math.hypot(v.x-rows[0][0],v.z-rows[0][1])<1e-5,k+" usable at its new position");
    assert.equal(rows[0][3],0);
  }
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
// The kit may take a number of frames to finish a swap. Interaction
// coordinates must not move until the visible models change.
{
  const yard=read("kit-yard.js"),i=yard.indexOf("function cups("),j=yard.indexOf("  // details.js:",i);
  assert(i>0&&j>i);
  const SM=new T.MeshBasicMaterial(),LM=lib.MAT;
  const G={scene:new T.Scene(),standingHeight:(x,z)=>.125*x-.05*z};
  const pairs=Array.from({length:8},(_,i)=>{
    const o=new T.InstancedMesh(new T.BoxGeometry(),i%2?SM:LM,1);
    o.userData.__pfDone=1;G.scene.add(o);return o;
  });
  const cup={im:new T.InstancedMesh(new T.BoxGeometry(),LM,3),list:[[1,1,0,.462,3],[2,2,0,.462,5],[3,3,0,.462,7]]};
  const picked=new Set(),w={StreetProps:{material:SM},FUN:{picked}};
  const S={bench:[[1,1,0,3],[2,2,0,5],[3,3,0,7]],vend:[[4,4,0]],bin:[[5,5,0]],rack:[[6,6,0]],cup};
  const A={spots:S,_lib:{MAT:LM}};
  const SET={vend(){},sort(){},bench(){}};
  const swap=new Function("A","G","T","window","SET","flip",
    "const {hypot,atan2,PI}=Math,H=G.standingHeight,hash=()=>0,rack=()=>{},done=()=>{},ST={swap:{}};"+
    "const seat=(x,z)=>x===3?null:[x+1,z+1],veil=o=>o.visible=false;"+
    yard.slice(i,j)+"}\nreturn swapAssets();");
  let after;
  const before=JSON.stringify([S.bench,S.vend,S.bin,S.rack,cup.list]);
  for(const step of swap(A,G,T,w,SET,f=>after=f)){
    assert(pairs.every(o=>o.visible));
    assert.equal(JSON.stringify([S.bench,S.vend,S.bin,S.rack,cup.list]),before,"move the prompt at the visual swap");
  }
  // While the swap is suspended a player can still pick up the second cup.
  const m=new T.Matrix4();picked.add(1);cup.im.setMatrixAt(1,m.makeScale(0,0,0));
  after();
  assert(pairs.every(o=>!o.visible));
  assert.deepEqual([S.bench[0][0],S.vend[0][0],S.bin[0][0],S.rack[0][0]],[2,5,6,7]);
  assert.deepEqual(cup.list[0].slice(0,2),[2,2],"moving into another old seat does not move the same cup twice");
  cup.im.getMatrixAt(0,m);
  assert(Math.abs(m.elements[13]-(G.standingHeight(2,2)+.44))<1e-5);
  for(const i of [1,2]){
    cup.im.getMatrixAt(i,m);
    assert.equal(m.elements[0],0,"picked or removed cup stays hidden");
  }
  assert(cup.list[2][0]>1e5,"no pickup at discarded bench");
}
// A model swap can widen a seat into a wall or put the last recycling bin
// over traffic. The rack fits only after a small adjustment in a narrow gap.
{
  const yard=read("kit-yard.js");
  const a=yard.indexOf("let FIX={}"),b=yard.indexOf("// 가까운 벽",a);
  const c=yard.indexOf("function cups("),d=yard.indexOf("  // details.js:",c);
  assert(a>0&&b>a&&c>b&&d>c);
  const road=(x,z)=>x>10.92&&x<14,walk=(x,z)=>x>20.48&&x<24;
  const wall=(x,z)=>x<4&&z>.8||x>31.69;
  const run=new Function("A","G","R","window","SET","rack","flip",
    "const {cos,sin,PI}=Math,ST={moved:0,dropped:0},done=()=>{},hash=()=>.15;"+
    "const mark=()=>{},hit=()=>false,bad=(x,z)=>x>26&&Math.hypot(x-30,z)>.4;"+
    "const QS=new URLSearchParams();"+yard.slice(a,b)+yard.slice(c,d)+"}\nreturn swapAssets();");
  const S={bench:[[0,0,Math.PI/2,1]],bin:[[10,0,0,2]],vend:[[20,0,0,3]],rack:[[30,0,0,4]]};
  const A={spots:S,initialFurniture:{pairs:new Array(8),retire(){}}},placed={};
  let commit;
  const SET={bench:(x,z)=>placed.bench=[x,z],vend:(x,z)=>placed.vend=[x,z],
    sort(x,z,yaw,o){assert.equal(o.n,4);placed.bin=[x,z];}};
  const first=JSON.stringify(S);
  for(const step of run(A,{buildingAt:wall},{isRoad:road,isSidewalk:walk},{},SET,
    (x,z)=>placed.rack=[x,z],f=>commit=f))assert.equal(JSON.stringify(S),first);
  commit();
  assert.equal(Object.keys(placed).length,4,"keep all four activities");
  for(const k in S)assert.deepEqual(placed[k],S[k][0].slice(0,2));
  const {bench,bin,vend,rack}=placed;
  assert(!wall(bench[0],bench[1]+.85),"end of the rotated seat inside the wall");
  assert(!road(bin[0]+1,bin[1]),"last bin over the road");
  assert(!walk(vend[0]+.495,vend[1]),"machine on the path");
  assert(!wall(rack[0]+1.72,rack[1])&&Math.hypot(rack[0]-30,rack[1])<.4);
}
// A vending machine can clear the wall yet face it. Turn in place only
// if the other side leaves a walkable place for the player.
{
  const row=x=>({x,z:0,nx:0,nz:1});
  const run=(obstacle=false)=>{
    const A={spots:{},propDoor:(_,b)=>b,_lib:{}};
    const G={scene:new T.Scene(),NAMED:[row(0)],FOODS:[row(50),row(80)],LECTS:[],
      standingHeight:()=>5,
      buildingAt:(x,z)=>x<10?z>4.55:x<60&&z>3.1};
    const w={ASSETS:A,__g:G,Roads:{ready:true},Move:{onSteps:(x,z)=>obstacle&&z<1.1}};
    setupYard(w,()=>assert.fail("ready"),true);
    assert(!A.furnitureError,A.furnitureError);
    const m=new T.Matrix4();
    for(const [j,key] of ["bench","vend"].entries())A.spots[key].forEach(([x,z,a],i)=>{
      G.scene.children[j].getMatrixAt(i,m);
      assert(Math.abs(m.elements[8]-Math.sin(a))<1e-6);
      assert(Math.abs(m.elements[10]-Math.cos(a))<1e-6);
    });
    return A.spots;
  };
  const q=run();
  assert.deepEqual(q.bench,[[3,4,Math.PI,0]]);
  assert.deepEqual(q.vend,[[46.8,2.2,Math.PI,0],[76.8,2.2,0,1]]);
  assert.deepEqual(run(true).vend[0],[46.8,2.2,0,0],"a flight of stairs is not a landing");
}
// Exercise both distance levels with the actual street geometries and a
// ninth unrelated instanced object sharing the same material.
{
  const stops=new Map(),w={THREE:T,__isMobile:true,Roads:{ready:true}};
  let seq=0;w.setInterval=fn=>{stops.set(++seq,fn);return seq;};
  w.clearInterval=k=>stops.delete(k);
  new Function("window","location","navigator",read("street-props.js"))(w,{search:"?gfx=low"},{});
  const row=x=>({x,z:35,nx:0,nz:1});
  const A=w.ASSETS={spots:{},propDoor:(_,b)=>b,_lib:{}};
  const G=w.__g={scene:new T.Scene(),NAMED:[row(0),row(100)],FOODS:[row(22)],LECTS:[row(52)],
    standingHeight:()=>3,buildingAt:()=>false,camera:new T.PerspectiveCamera()};
  G.camera.position.set(0,3,38);
  setupYard(w,()=>assert.fail("roads already ready"),true);
  const pairs=G.scene.children.slice();
  assert.equal(pairs.length,8);
  assert.equal(stops.size,1,"one shared distance update for four sets");
  assert.equal(pairs[0].count,1);assert.equal(pairs[1].count,1);
  G.camera.position.x=810;for(const step of stops.values())step();
  assert(pairs.every(o=>o.count===0));
  G.camera.position.x=0;for(const step of stops.values())step();
  assert(pairs[0].count===1&&pairs[1].count===1);
  let released=0,materials=0,buffers=0;
  for(const o of pairs){
    o.geometry.addEventListener("dispose",()=>released++);
    o.addEventListener("dispose",()=>buffers++);
    o.material.addEventListener("dispose",()=>materials++);
  }
  const other=new T.InstancedMesh(new T.BoxGeometry(),w.StreetProps.material,1);
  other.userData.__pfDone=1;G.scene.add(other);
  const yard=read("kit-yard.js"),i=yard.indexOf("function cups("),j=yard.indexOf("  // details.js:",i);
  const swap=new Function("A","G","T","window","SET","flip",
    "const {hypot,atan2,PI}=Math,H=G.standingHeight,hash=()=>0,rack=()=>{},done=()=>{},ST={swap:{}};"+
    "const seat=(x,z)=>[x,z],veil=o=>o.visible=false;"+yard.slice(i,j)+"}\nreturn swapAssets();");
  const stage=A.initialFurniture;
  let commit;
  for(const step of swap(A,G,T,w,quiet,f=>commit=f))assert.equal(stops.size,1);
  assert.equal(released,0);
  commit();stage.retire();
  assert.deepEqual([stops.size,released,buffers,materials],[0,8,8,0],"stop and dispose only the replaced objects, exactly once");
  assert.equal(A.initialFurniture,null);
  assert.equal(G.scene.children.length,1);assert.equal(G.scene.children[0],other);
}
// An older open tab can still fetch the current unversioned details file.
{
  const {A}=scene({legacy:true,custom(A,G,R){
    G.NAMED=[{x:24,z:2,nx:0,nz:1,c:[24,2],name:"old"}];
    R.isRoad=x=>x<16;
  }});
  assert.equal(A.spots.dirsign.length,6);
  assert(A.spots.kick.every(([x])=>x>=16),"do not add items to the road on mixed builds");
  assert.equal(A.spots.cup.im.count,0);
}
// Use the actual runner and the model builders with a deterministic clock.
// A second builder uses the shared random stream between any two turns.
{
  const custom=(A,G,R)=>{
    G.NAMED=Array.from({length:65},(_,i)=>({x:i*19,z:10,nx:0,nz:1,c:[i*19,10],name:"fixture"}));
    G.LECTS=G.NAMED.slice(0,18);G.FOODS=G.NAMED.slice(2,12);
    R.isRoad=(x,z)=>Math.abs(z-14)<2.5;
  };
  const reference=scene({furniture:true,custom});
  const signature=({A,G})=>[A.spots.bench,A.spots.rack,A.spots.vend,A.spots.bin,
    A.spots.kick,A.spots.kickDown.list,A.spots.cup.list,A.spots.parasol,A.spots.board,
    ...G.scene.children.filter(o=>o.isInstancedMesh).map(o=>[o.count,Array.from(o.instanceMatrix.array)])];
  for(const fallback of [false,true]){
    const tasks=[];
    let turns=0,early=0,t=0;
    const hooks={
      BuildQueue:{off:false},__isMobile:true,
      performance:{now(){t+=.8;return t;}},
      setTimeout:cb=>tasks.push(cb)
    };
    if(!fallback)hooks.requestIdleCallback=(cb,opt)=>{
      assert(opt.timeout>0&&opt.timeout<=100);tasks.push(()=>cb({timeRemaining:()=>1}));
    };
    const sliced=scene({furniture:true,custom,hooks,drain(A,queue){
      assert.equal(A.furnitureReady,false,"furniture cannot monopolize the initial task");
      assert.equal(A.spots.kick,undefined);
      while(tasks.length||queue.length){
        assert(turns++<1300,"finite number of slices");
        A._lib.setSeed(9000+turns);
        (tasks.shift()||queue.shift())();
        assert.equal(A._lib.peekSeed(),9000+turns,"restore the shared stream after every slice");
        if(A.spots.kick)assert(A.spots.cup&&A.spots.parasol,"ready means all interactive meshes exist");
        if(!A.furnitureReady)early++;
      }
    }});
    assert(early>5&&turns>early+8,"both passes made incremental progress");
    assert.deepEqual(signature(sliced),signature(reference),"same models, positions and interaction order");
    assert.equal(tasks.length,0,"no repeating work");
  }
}
// The yard must actually delegate to the incremental builder and publish
// no half-assembled pair, even if each turn has less than 1ms left.
{
  const tasks=[],w={THREE:T,__isMobile:true,Roads:{ready:true},BuildQueue:{off:false}};
  let time=0;
  w.performance={now:()=>time+=1};
  w.requestIdleCallback=fn=>tasks.push(()=>fn({timeRemaining:()=>.5}));
  w.setInterval=()=>1;w.clearInterval=()=>{};
  new Function("window","location","navigator",read("street-props.js"))(w,{search:""},{});
  const A=w.ASSETS={spots:{},propDoor:(_,d)=>d,_lib:{}};
  const G=w.__g={scene:new T.Scene(),NAMED:[],FOODS:[],LECTS:[{x:13,z:8,nx:0,nz:1}],
    standingHeight:()=>2,buildingAt:()=>false,camera:new T.PerspectiveCamera()};
  const rack=w.StreetProps.rackBikes;
  const steps=rack.steps;
  let turns=0,started=0,completed=0;
  rack.steps=function*(){
    started=turns;
    const done=yield* steps();
    completed=turns;
    return done;
  };
  setupYard(w,()=>assert.fail("no road timeout"),true);
  while(tasks.length){
    assert(turns++<500);
    tasks.shift()();
    if(started&&!completed){
      assert.equal(A.furnitureReady,false);
      assert.equal(G.scene.children.length,4,"no partial rack added to the scene");
      assert.equal(A.spots.rack,undefined);
    }
  }
  assert(started&&completed>=started+5,"suspend the expensive part during the yard build");
  assert(A.furnitureReady&&!A.furnitureError);
  assert.equal(A.spots.rack.length,1);
}
// Exercise the winter models and their real menu coordinates, without a renderer.
function season(custom=()=>{}){
  const i=detail.indexOf("let kickRows"),j=detail.indexOf("/* 12)"),k=detail.indexOf("let last=",j);
  assert(i>0&&j>i&&k>j);
  const source=detail.slice(0,i)+detail.slice(j,k)+"A.details=stats;\n}\n})();";
  const document={body:{dataset:{season:"winter"}},createElement:()=>({getContext:()=>quiet})};
  const G={scene:new T.Scene(),hAt:()=>33,standingHeight:(x,z)=>12+x*.047-z*.035,
    buildingAt:()=>false,DORMS:[{x:3,z:-4.5,nx:0,nz:1},{x:35,z:8,nx:0,nz:1}]};
  const R={ready:true,isRoad:x=>Math.abs(x)<2.3,isSidewalk:x=>Math.abs(x)<3.2};
  const A={ready:true,_lib:lib,spots:{},propDoor:(_,d)=>d,_route:{len:240,at:x=>({x,z:0,dx:1,dz:0})}};
  const w={__g:G,Roads:R,ASSETS:A};
  custom(w);
  setupYard(w,()=>{},false);
  new Function("window","THREE","document","Roads","setInterval","setTimeout","console",source)(
    w,T,document,w.Roads,()=>{},()=>{},{warn:(k,e)=>{throw e;}});
  A.season.check();
  const [mounds,snow]=G.scene.children;
  return {A,G,R,mounds,snow};
}
{
  const {A,G,R,snow}=season();
  assert(snow.visible&&snow.count===2);
  assert.equal(A.spots.snowman.length,snow.count);
  snow.geometry.computeBoundingBox();
  const mat=new T.Matrix4(),foot=snow.geometry.boundingBox.min.y;
  A.spots.snowman.forEach(([x,z],i)=>{
    assert(!R.isRoad(x,z)&&!R.isSidewalk(x,z),"keep snowmen off the road and pavement");
    snow.getMatrixAt(i,mat);
    const e=mat.elements;
    assert(Math.abs(x-e[12])+Math.abs(z-e[14])<.0001,"interaction and model stay together");
    assert(Math.abs(e[13]+foot-G.standingHeight(x,z))<.0001,"place the lowest vertex on the graded ground");
  });
  assert.equal(snow.userData.__pfDone,1,"no independent relocation after publishing the menu");
  A.season.apply("summer");assert(!snow.visible);
  A.season.apply("winter");assert(snow.visible);
}
// The road readiness gate has already settled by the time seasonal ground
// cover is built. Neither an unavailable route nor a failed one can wake a waiter.
for(const mode of ["graded","off","error","absent"]){
  let raw=0,graded=0,clear=0,waits=0;
  const ready=mode==="graded";
  const {mounds}=season(w=>{
    w.__g.hAt=()=>{raw++;return 12;};
    w.__g.DORMS=[];
    if(mode==="absent"){delete w.Roads;return;}
    const R=w.Roads;
    R.ready=mode!=="off";R.off=mode==="off";R.error=mode==="error"?"not available":null;
    R.groundHeight=()=>{graded++;return 17;};
    R.clearInstances=(o,pad)=>{assert.equal(pad,.8);assert(o.count>0);clear++;};
    R.whenReady=f=>{waits++;if(ready)f(R);};
  });
  const n=mounds.count;
  assert(n>0);
  assert.deepEqual([raw,graded,clear,waits],ready?[0,n*5,1,0]:[n*5,0,0,0],"one set of slope samples: "+mode);
  const a=mounds.instanceMatrix.array;
  for(let i=0;i<n;i++)assert(Math.abs(a[16*i+13]-(ready?17:12)-.035)<.0001);
}
console.log("PASS sliced builds, furniture lifetime, swaps, pickups, signs, banners, kerb clearance, boarding space and delayed pavement");
