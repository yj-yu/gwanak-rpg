// node tests/baseball-stands.cjs [high]
// Check each level of the actual stand against the pitch slope and the packed footings.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib"),T=require("../three.min.js");
const text=file=>fs.readFileSync(require.resolve("../"+file),"utf8");
(async()=>{
  const low=!process.argv.includes("high"),w=await require("./_campus.cjs")({low,mountSports:true}),R=w.Roads;
  assert(R.ready);
  const scope={THREE:T},noop=()=>{},read=async url=>{
    const data=z.gunzipSync(fs.readFileSync(__dirname+"/.."+new URL(url).pathname));
    return {ok:true,arrayBuffer:async()=>data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength)};
  };
  Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",text("kit.js"))(
    scope,{href:"https://local.invalid/",search:""},{},performance,noop,noop,noop,read);
  const stage=scope.Kit.stage({getContext:()=>({getExtension:()=>null})},new T.Scene(),{low:true});
  const family="street-stop",f=await stage.load(family),src=text("campus-dressing.js");
  const rows=require("../dressing/z01.json").kit[family],places=[],bases=new Map();
  const batch={put(id,x,y,z,o){places.push({id,x,y,z,o});}};
  const place=Function("Kit","R","sy","_c","addSolid","const KP=[],gen=0,cnt=()=>{};"+
    src.slice(src.indexOf("class Bag{"),src.indexOf("const frame="))+
    src.slice(src.indexOf("function* place("),src.indexOf("\n",src.indexOf("const PLATE=")))+
    "\nreturn place;")({batch:()=>batch},R,R.surfaceH,new T.Color(),(x,z,bag)=>bases.set(x+","+z,bag.pack()));
  for(const id of ["stand-bay","stand-end"])for(const _ of place(family,f,{[id]:rows[id]},0)){}
  assert.equal(places.length,6);
  let worst=-Infinity,poles=0,benches=0,tris=0;
  const v=new T.Vector3();
  for(const {id,x,y,z,o} of places){
    assert.equal(y,R.surfaceH(x,z),"keep the roadside entrance height");
    const M=new T.Matrix4().makeRotationY(o.yaw).setPosition(x,y,z),inv=M.clone().invert();
    const b=bases.get(x+","+z),caps=[];
    if(b){
      tris+=b.size;
      for(let i=0;i<b.p.length;i+=12){
        const box=new T.Box3();
        for(let j=i;j<i+12;j+=3){
          v.fromArray(b.p,j);
          if(b.n[j+1]>100){
            assert(!R.isRoad(v.x,v.z)&&!R.isSidewalk(v.x,v.z)&&!R.isCrosswalk(v.x,v.z));
          }else if(b.n[j+1]===0&&v.y<b.p[i+7]-.001){
            assert(v.y<R.groundHeight(v.x,v.z),"exposed foundation");
          }
          box.expandByPoint(v.applyMatrix4(inv));
        }
        if(b.n[i+1]>100)caps.push(box.expandByScalar(.001));
      }
    }
    for(let lod=0;lod<3;lod++){
      const geo=scope.Kit.geometry(f,id,lod,o.size),pos=geo.attributes.position;
      let pole=false,bench=false;
      for(let i=0;i<pos.count;i++){
        v.fromBufferAttribute(pos,i);
        if(v.y>-.39||v.z>-.5)continue;
        if(v.z<-4)pole=true;else bench=true;
        let top=-Infinity;
        for(const cap of caps)if(v.x>=cap.min.x&&v.x<=cap.max.x&&v.z>=cap.min.z&&v.z<=cap.max.z)top=Math.max(top,y+cap.max.y);
        v.applyMatrix4(M);
        worst=Math.max(worst,v.y-Math.max(top,R.groundHeight(v.x,v.z)));
      }
      geo.dispose();poles+=pole;benches+=bench;
    }
  }
  stage.dispose();
  console.log(low?"low":"high","pole/deck profiles",poles,benches,"max exposed mm",Math.max(0,Math.round(worst*1000)),"triangles",tris);
  assert.equal(poles,18);assert.equal(benches,15);
  assert(worst<.001,"unsupported stand");
  assert(tris<=110);
})().catch(e=>{console.error(e);process.exitCode=1;});
