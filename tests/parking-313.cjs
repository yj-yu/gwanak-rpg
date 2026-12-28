// node tests/parking-313.cjs [high]
// Use the production car selector and fence trace, including any lateral shifts.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const lot=require("../dressing/z14.json");
require("../fleet-specs.js");
function cut(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert(i>0&&j>i);return src.slice(i,j);
}
(async()=>{
  const low=process.argv[2]!=="high",w=await require("./_campus.cjs")({low});
  const {Roads:R,THREE:T}=w,poses=[];
  assert(R.ready&&R.terrain&&!R.error);
  const CampusCars={*parked(){},place(_,cars){poses.push(...cars);}};
  const env=Object.create(w);
  Object.assign(env,{CampusCars,FleetSpawn,FleetSpecs});
  const init=Function("window","LOW","API","T","CampusCars","FleetSpawn","FleetSpecs",
    cut("const Q=LOW","const run=")+cut("const rng=","/* ───────── 2) 재질")+
    cut("const resample=","const css=")+cut("const parkQ=","/* ───────── 9) 진행")+
    ";return (g,r)=>{G=g;R=r;for(const _ of masks());return {poly,trace,FT,cars,park,AXLES};}");
  const {poly,trace,FT,cars,park,AXLES}=init(env,low,{stats:{}},T,CampusCars,FleetSpawn,FleetSpecs)(w.__g,R);
  for(const line of cars({cars:lot.cars}))park(line);
  const o=poses.find(q=>Math.hypot(q.x-28.6,q.z-1172)<1);assert(o);
  const name=FleetSpawn.parkedModel(o.x,o.z);
  assert.deepEqual([o.x.toFixed(1),o.z.toFixed(1),name],["28.3","1171.6","g_large"]);
  const spec=FleetSpecs[name],co=Math.cos(o.ry),si=Math.sin(o.ry);
  const fences=lot.fences.map(([t,h,p,c,base,stay])=>({P:poly(p),t:FT[t],fh:h/10,half:.06,stay}));
  let free=Infinity,samples=0;
  for(const line of trace(fences,1.5,"z14","fence")){
    if(!line)continue;
    for(let i=1;i<line.S.length;i++){
      const a=line.S[i-1],b=line.S[i];
      if(Math.hypot(a[0]-o.x,a[1]-o.z)>12)continue;
      const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.025)||1;
      for(let j=0;j<=n;j++){
        const x=a[0]+(b[0]-a[0])*j/n-o.x,z=a[1]+(b[1]-a[1])*j/n-o.z;
        free=Math.min(free,Math.max(Math.abs(x*co-z*si)-spec.width/2,Math.abs(x*si+z*co)-spec.length/2));
        samples++;
      }
    }
  }
  assert(samples>300,"missing green fence");
  const [rear,front,half]=AXLES[name],rot=new T.Euler(o.rx,o.ry,o.rz,"YXZ");
  let gap=0;
  for(const u of [-half,half])for(const v of [-rear,front]){
    const p=new T.Vector3(u,0,v).applyEuler(rot);
    gap=Math.max(gap,Math.abs(o.y+p.y-R.groundHeight(o.x+p.x,o.z+p.z)));
  }
  const tilt=Math.hypot(o.rx,o.rz)*180/Math.PI;
  console.log(low?"low":"high","fence, wheels (mm), grade",Math.round(free*1000),Math.round(gap*1000),+tilt.toFixed(2));
  assert(free>.65,"green fence passes through the sedan or blocks its door");
  assert(gap<.055&&tilt<9,"car straddles the embankment");
  assert(Math.abs(w.__g.BYDONG.get("313").ground-125.636)<.01);
  // The centreline on service road 223 stays higher than the parking bay.
  for(const [x,z,h] of [[43.2,1165.6,128.50],[41.6,1172,128.652],[40,1178,128.811],[39.6,1180,128.864],[38,1186,129.02]]){
    assert(R.isRoad(x,z)&&!R.isSidewalk(x,z));
    assert(Math.abs(R.groundHeight(x,z)-h)<.015,"service road changed grade");
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
