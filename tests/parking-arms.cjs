// node tests/parking-arms.cjs [high]
// Compare the two static 76-1 parking arms with their actual hinge axes.
// Live, opening gates are a separate system and use a different transform.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib"),T=require("../three.min.js");
const text=file=>fs.readFileSync(require.resolve("../"+file),"utf8");
(async()=>{
  const low=!process.argv.includes("high"),w=await require("./_campus.cjs")({low}),R=w.Roads;
  assert(R.ready);
  const scope={THREE:T},noop=()=>{},read=async url=>{
    const data=z.gunzipSync(fs.readFileSync(__dirname+"/.."+new URL(url).pathname));
    return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};
  };
  Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",text("kit.js"))(
    scope,{href:"https://local.invalid/",search:""},{},performance,noop,noop,noop,read);
  const stage=scope.Kit.stage({getContext:()=>({getExtension:()=>null})},new T.Scene(),{low:true});
  const family="yard-booth",f=await stage.load(family),src=text("campus-dressing.js");
  const places=[],batch={put(id,x,y,z,o){places.push({id,x,y,z,o});}};
  const place=Function("Kit","R","sy","const KP=[],gen=0,cnt=()=>{};"+
    src.slice(src.indexOf("function* place("),src.indexOf("\n",src.indexOf("const PLATE=")))+
    "\nreturn place;")({batch:()=>batch},R,R.surfaceH);
  const rows=require("../dressing/z08.json").kit[family],source=require("../dressing/src/z08.json").kit;
  for(const id of ["gate-box","gate-arm"]){
    const raw=source.filter(q=>q[0]===id);
    assert.deepEqual(rows[id].map(([x,z,a,k,,foot])=>[x,z,a,k,foot]),
      raw.map(([,x,z,a,o])=>[Math.round(x*10),Math.round(z*10),a,o.s?Math.round(o.s*100):0,o.foot]));
    for(const _ of place(family,f,{[id]:rows[id]},0)){}
  }
  const select=id=>places.filter(o=>o.id===id).sort((a,b)=>a.x-b.x);
  const arms=select("gate-arm"),boxes=select("gate-box");
  assert.equal(arms.length,2);assert.equal(boxes.length,2);
  const world=o=>new T.Matrix4().makeRotationY(o.o.yaw).setPosition(o.x,o.y,o.z);
  const gaps=[];
  for(const [i,b] of boxes.entries()){
    const arm=arms[i],side=i===0?1:-1,half=arm.o.size[0]/2;
    // The model's pivot is at local -X, at 0.92 m above the box base.
    const bearing=new T.Vector3(0,.92,.165).applyMatrix4(world(b));
    const pivot=new T.Vector3(-half,0,0).applyMatrix4(world(arm));
    const local=bearing.clone().applyMatrix4(world(arm).invert());
    const tip=new T.Vector3(half,0,0).applyMatrix4(world(arm));
    gaps.push([pivot.distanceTo(bearing),side*(tip.x-pivot.x)]);
    for(let lod=0;lod<3;lod++){
      const geo=scope.Kit.geometry(f,"gate-arm",lod,arm.o.size);
      const attrib=geo.getAttribute("position"),shoe=new T.Box3(),v=new T.Vector3();
      for(let j=0;j<attrib.count;j++){
        v.fromBufferAttribute(attrib,j);
        if(v.x< -half+.11)shoe.expandByPoint(v);
      }
      assert(!shoe.isEmpty());
      gaps.at(-1).push(shoe.distanceToPoint(local));
      geo.dispose();
    }
  }
  console.log(low?"low":"high","pivot offset, inward length and 3 socket gaps (mm)",gaps.map(r=>r.map(n=>Math.round(1000*n))));
  assert(gaps.every(([offset,length,...ends])=>offset<.04&&length>2.3&&ends.every(n=>n<.001)));
  stage.dispose();
})().catch(e=>{console.error(e);process.exitCode=1;});
