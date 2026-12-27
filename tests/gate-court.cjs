// node tests/gate-court.cjs
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const read=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const D=require("../campus.json");
function courtyard(compact,height,late=false){
  const writes=[];
  const paint=new Proxy({},{get(o,k){
    if(k==="measureText")return ()=>({width:64});
    if(k==="getImageData"||k==="createImageData")return (w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)});
    if(k==="putImageData")return (im,x,y)=>writes.push([x,y,im.width,im.height]);
    return ()=>paint;
  }});
  const document={createElementNS:()=>({addEventListener(){},removeEventListener(){}}),
    createElement:()=>({getContext:()=>paint,style:{}}),body:{dataset:{season:"spring"}}};
  let boot,elapsed=0;
  const event=new EventTarget();
  const ctx={document,Image:class{},console,performance:{now:()=>elapsed},URLSearchParams,
    addEventListener:(...a)=>event.addEventListener(...a),
    __isMobile:compact,screen:{width:compact?390:1366,height:824},location:{search:compact?"?gfx=low":""},navigator:{userAgent:"node"},innerWidth:compact?390:1366,innerHeight:824,
    setTimeout(cb){if(cb.name==="boot")boot=cb;},setInterval(){},
    Roads:{off:true},Landmarks:{ready:false}};
  ctx.window=ctx.self=ctx;vm.createContext(ctx);
  vm.runInContext(read("three.min.js"),ctx);
  const T=ctx.THREE,tree=[...read("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([,src])=>src.includes("window.WoodlandTrees ="));
  T.__mobGuarded=compact;
  vm.runInContext(tree[1],ctx);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  camera.position.set(0,20,-460);
  ctx.__g={scene,camera,P:{},B:[],D,hAt:height,renderer:{capabilities:{getMaxAnisotropy:()=>4}}};
  vm.runInContext(read("gate-plaza.js"),ctx,{filename:"gate-plaza.js"});
  // Exercise the actual timeout branch. No wall-clock waits.
  const fallback=new T.Group(),neighbour=new T.Group();
  const publish=()=>{
    scene.add(fallback,neighbour);
    ctx.Landmarks._dbg={LMS:[{id:"artpark",g:neighbour},{id:"gateplaza",g:fallback}]};
    ctx.Landmarks.ready=true;
    event.dispatchEvent(new Event("landmarks:ready"));
  };
  if(!late)publish();
  elapsed=late?45100:80;
  boot();
  if(late)publish();
  assert.equal(fallback.parent===null,true,"old plaza still visible, late="+late);
  assert.equal(neighbour.parent===scene,true,"adjacent park lost");
  const gate=ctx.GatePlaza;
  assert.ok(gate.ready);assert.equal(gate.error,undefined);
  // putImageData uses canvas pixels even after translate(). The concrete
  // must fill four separate tiles, never the two road names at upper left.
  const k=compact ? .25 : 1;
  assert.equal(gate._atlas.width,2048*k,"oversized temporary gate canvas");
  assert.equal(gate._atlas.height,2048*k);
  const tiles=writes.filter(([,,,h])=>h===424*k);
  const expected=[[1052,28],[1534,28],[1052,482],[1534,482]].map(([x,y])=>
    [Math.round(x*k),Math.round(y*k),464*k,424*k]);
  assert.deepEqual(tiles,expected,"wall pixels in road markings");
  assert.deepEqual(writes.filter(([,,w,h])=>w===128*k&&h===128*k),
    [[1056*k,1120*k,128*k,128*k],[1312*k,1120*k,128*k,128*k]],"contact patches");
  gate.root.updateMatrixWorld(true);
  const meshes=gate.root.children.filter(o=>o.isMesh),props=gate.props,ray=new T.Raycaster();
  function hits(x,z,batch=meshes){
    ray.set(new T.Vector3(x,78,z),new T.Vector3(0,-1,0));
    return ray.intersectObjects(batch,false);
  }
  function along(id,j,fn){
    const [[x,z],[a,b]]=D.r[id].p.slice(j,j+2),l=Math.hypot(a-x,b-z),u=(a-x)/l,v=(b-z)/l;
    for(let n=0;n<=Math.ceil(l*8);n++){
      const s=Math.min(l,n/8);
      for(const w of [0,-.86,.86])fn(x+u*s-v*w,z+v*s+u*w,s,w,l);
    }
  }
  return {gate,hits,props,along,T,kit:ctx.WoodlandTrees};
}
for(const compact of [false,true]){
  // The approach to the crossing drops 2 m on the west side of the pine.
  // Exercise a break in grade inside a former metre-wide granite tile.
  const ramp=(x,z)=>Math.min(2,Math.max(0,(-242.88-x+.045*(z+513))*1.09));
  const h=compact?(x,z)=>18+Math.max(0,x+213)*.08-ramp(x,z):()=>18;
  const {gate,hits,props,along,T,kit}=courtyard(compact,h,compact);
  const wallLayer=gate.root.getObjectByName("gplaza-decal");
  const trees=gate.root.getObjectByName("gate-saplings");
  // Exclude the pair of coplanar layers on the NW corner. Verify
  // coverage after subdivision independently of the tessellation.
  const pavement=gate.root.getObjectByName("gplaza-deck");
  const vertices=pavement.geometry.attributes.position;
  let area=0,min=Infinity;
  // The final two boxes are the original gate footings. Their
  // undersides face down. This fixture has no additional sidewalks.
  const limit=vertices.count-2*12*3;
  for(let i=0;i<limit;i+=3){
    const x=vertices.getX(i),z=vertices.getZ(i);
    const a=(vertices.getZ(i+1)-z)*(vertices.getX(i+2)-x)
      -(vertices.getX(i+1)-x)*(vertices.getZ(i+2)-z);
    area+=a*.5;min=Math.min(min,a*.5);
  }
  const route=D.r[796].p;
  const gross=.5*Math.abs(route.slice(1).reduce((r,[x,z],i)=>r+route[i][0]*z-x*route[i][1],0));
  const inset=(3.12+.14)*(28.52-16.95);
  assert(min>0&&Math.abs(gross-area-85.30-inset)<.024,JSON.stringify({area,gross,min}));
  assert(gate.stats.deckTris<7000);
  console.log("deck",gate.stats.deckTris,"coverage",area,"gross",gross);
  for(let i=0;i<64;i++){
    const x=-245.06+i*.046,z=-515.12+i%9*.411;
    const top=hits(x,z,[pavement])[0];
    assert(top&&Math.abs(top.point.y-gate.walkHeight(x,z))<.035,"west approach "+x+","+z);
  }
  const pine=gate.root.getObjectByName("gate-pine");
  assert(pine&&pine.isInstancedMesh&&pine.count>8);
  // The leaves retain the atlas material and instancing but the upper
  // boughs shade a player below them. Do not change the woodland template.
  for(const [mesh,kind,crown] of [[trees,"broad",false],[pine,"pine",true]]){
    const src=kit.geometry(kind,1,1,crown),dst=mesh.geometry;
    assert.notEqual(dst,src);
    assert.equal(mesh.material,kit.material(kind));
    assert.equal(src.index.count,dst.index.count);
    let caps=0;
    for(let i=0;i<src.attributes.color.count;i++){
      if(src.attributes.color.getW(i)===.5){
        caps++;
        assert.equal(dst.attributes.color.getW(i),1);
      }
      const attr=dst.attributes.position;
      const pt=new T.Vector3().fromBufferAttribute(attr,i);
      assert(pt.distanceTo(dst.boundingSphere.center)<dst.boundingSphere.radius+.0001);
    }
    assert(caps>0);
  }
  const trunk=[-240.55,-512.61];
  pine.computeBoundingBox();
  assert(pine.boundingBox.min.y>h(...trunk)+2.8);
  assert(pine.boundingBox.max.y>h(...trunk)+8.5);
  assert(pine.boundingBox.max.y<h(...trunk)+12);
  assert(gate.stats.drawCalls<=9);
  for(const u of [-4,-3.2,-1.5,.23,3.6,4.6])for(const v of [-2.7,-.73,.05,2.81]){
    const x=-236.08+(u*18+v*2.1)/Math.hypot(18,2.1);
    const z=-513.13+(v*18-u*2.1)/Math.hypot(18,2.1);
    const y=gate.walkHeight(x,z);
    assert(Math.abs(y-h(x,z)-.28)<.013);
    assert(!hits(x,z,[pavement]).length,"second ground beneath NW slab");
    const top=hits(x,z,[props]).find(a=>a.point.y<y+2);
    assert(top&&Math.abs(top.point.y-y)<.018,"floating granite at "+x+","+z);
  }
  along(840,0,(x,z,s,w,l)=>{
    if(s>1.44&&s<l-1.44)assert(Math.abs(gate.walkHeight(x,z)-h(x,z)-.1)<.002);
  });
  const blockers=[props,trees];
  let n=0;
  for(const [id,j] of [[761,0],[761,1],[803,13],[803,14],[803,15],[840,0]]){
    along(id,j,(x,z)=>{
      if(x<-248||z<-530||x> -192)return;
      const floor=gate.walkHeight(x,z)??h(x,z);
      const top=hits(x,z,blockers).find(v=>v.object!==trees||v.point.y<floor+2.2);
      assert(!top||top.point.y-floor<.26,"plaza fixture on "+id+" at "+x+","+z);
      ++n;
    });
  }
  let count=0,err=0,floating=0;
  const circle=[-199.35,-514.1];
  const ranges=[-1.02,-.46,0,.48,1.04];
  for(const w of ranges){
    let last=null;
    for(let i=0;i<=470;i++){
      const x=-218+i*.062,z=x<=-212.7?-508-(x+228.4)*1.9/15.7+w:-509.9+(x+212.7)*5.2/63.7+w;
      const y=gate.walkHeight(x,z),d=Math.hypot(x-circle[0],z-circle[1]);
      if(y==null){
        if(x>-199.35&&d>=8.18)break;
        throw Error("no ground "+x+","+z);
      }
      const top=hits(x,z,[props,gate.root.getObjectByName("gplaza-deck")]).find(v=>v.point.y-y<.3);
      assert(top,`virtual ground outside paving at ${x},${z}`);
      let delta=Math.abs(top.point.y-y);
      err=Math.max(err,delta);
      if(last!==null)floating=Math.max(floating,Math.abs(last-y));
      last=y;count++;
    }
  }
  assert(count>1900&&err<.022&&floating<.032,JSON.stringify({count,err,floating}));
  console.log("tree court",count,"max offset",err,"step",floating);
  assert(gate.stats.leaves>=150&&gate.stats.youngTrees>=4);
  // A recess between the emblem and the shuttle path, flush with the walking plane.
  const pond=gate.root.getObjectByName("gplaza-pond");
  assert(pond&&pond.geometry.attributes.position.count<=48);
  const angle=Math.atan2(2.1,18),co=Math.cos(angle),si=Math.sin(angle);
  let poolProbes=0;
  for(let j=0;j<=48;j++){
    const v=16.70+j*.253,half=3.12-(v-16.95)*2.98/(28.52-16.95);
    for(const s of [-1,1])for(const d of [-.38,-.19,-.046,.046]){
      const u=s*Math.max(.007,half+d),x=-230.2+u*co+v*si,z=-484.6-u*si+v*co;
      const layer=hits(x,z,[pond,pavement,props]).filter(t=>t.point.y>17.95);
      const paved=v<16.95||v>28.52||d>0;
      const wet=!paved&&d<-.31&&v>17.26&&v<26.32;
      assert.equal(layer.length,1,"no missing or overlapping stone at "+[u,v]);
      assert.equal(layer[0].object.name,(paved?pavement:wet?pond:props).name,"surface "+[u,v]);
      assert(Math.abs(layer[0].point.y-gate.walkHeight(x,z))<.012);
      poolProbes++;
    }
  }
  console.log("basin",poolProbes,"surface probes");
  assert(gate.root.getObjectByName("gplaza-emblem"));
  // The chair is one granite block with a shallow arch at ground level.
  const atChair=(u,v)=>[-230.2+co*u+si*(v-11.2),-484.6-si*u+co*(v-11.2)];
  const seatLevel=(u,v)=>{const p=atChair(u,v);return hits(...p,[props])[0]?.point.y-gate.walkHeight(...p);};
  const back=seatLevel(0,.251),seat=seatLevel(.187,-.14);
  assert(Math.abs(back-1.1)<.015&&Math.abs(seat-.38)<.015,"life-size granite chair "+[back,seat]);
  assert(Number.isNaN(seatLevel(.47,.18)),"stone ends before the path");
  function across(z,dy){
    const p=atChair(-.7,z),ray=new T.Raycaster(new T.Vector3(p[0],gate.walkHeight(...p)+dy,p[1]),new T.Vector3(co,0,-si),0,1.4);
    return ray.intersectObject(props,false).length;
  }
  assert.equal(across(0,.031),0);
  assert(across(0,.14)>0&&across(.22,.031)>0,"stone and recess must both survive batching");
  assert(gate.dims.outer===18);
  // Broad front and back plates instead of a slot through the middle of the post.
  const sight=(u,y,side)=>{
    const ray=new T.Raycaster(new T.Vector3(-230.2+co*u+si*side*7,gate.level+y,-484.6-si*u+co*side*7),
      new T.Vector3(-si*side,0,-co*side),0,14);
    return ray.intersectObject(gate.gate,false).length;
  };
  for(const s of [-1,1]){
    for(const x of [-8.6,-8.13,-7.7])assert(sight(x,6.6,s),"unbroken tower plate "+[s,x]);
    assert(!sight(-7.26,6.6,s));
    assert(sight(-6.1,16.5,s)&&!sight(-6.1,15.6,s));
    assert(sight(-9.42,12.18,s)&&!sight(-9.42,13.05,s)&&sight(-9.42,14,s));
    assert(sight(.06,10,s)&&!sight(.06,10.55,s));
    assert(!sight(0,4,s),"the middle of the gate must remain open");
  }
  // From the plaza the opening starts at the slanted end of the wall.
  const cast=(z,y)=>{
    const beam=new T.Raycaster(new T.Vector3(-216,h(-213,z)+.1+y,z),new T.Vector3(1,0,0));
    return beam.intersectObjects([props,wallLayer],false).filter(i=>i.point.x> -214.1&&i.point.x< -212.35);
  };
  assert(cast(-505.57,.45).some(i=>i.object===props));
  assert(!cast(-505.57,1.45).some(i=>i.object===props));
  function sign(z){
    const words=cast(z,1.084).find(i=>i.object===wallLayer&&i.uv.y>.25&&i.uv.y<.30);
    assert(words&&words.face.normal.x<-.98,"the name must face the plaza");
    return words.uv.x;
  }
  assert(sign(-504.3)<sign(-499.3),"letters must read left to right");
  console.log(compact?"phone":"desktop","walkway probes",n,"draws",gate.stats.drawCalls,"vertices",gate.stats.verts);
}
