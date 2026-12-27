// node tests/bike-footing.cjs [--map [--high]]
// Use the actual waiting models, while detailed yard assets are unavailable.
"use strict";
const T=require("../three.min.js"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const read=file=>fs.readFileSync(require.resolve(file),"utf8");
const vehicle=read("../movement.js");
const a=vehicle.indexOf("function buildVehicle("),b=vehicle.indexOf("function vehicleMesh(",a);
assert(a>0&&b>a);
const buildVehicle=new Function("THREE",vehicle.slice(a,b)+"return buildVehicle;")(T);
const spots=require("../shared-parking.json").spots;
async function check(surface,low,late,roads){
  let refresh,ready;
  const scene=new T.Scene(),P={x:122.5,z:257.1,riding:true};
  const R={ready:!late,whenReady:f=>{ready=f;}};
  const G={scene,P,buildingAt:()=>false,standingHeight:(x,z)=>R.ready?surface(x,z):0};
  const ctx={THREE:T,console,__g:G,Roads:R,Kit:{off:true},Move:{buildVehicle,on(){}},AssetLib:{get(){throw Error("unexpected asset request");}},
    requestIdleCallback:f=>f(),requestAnimationFrame(){},setInterval(f,ms){if(ms===600)refresh=f;},clearInterval(){},
    fetch:async()=>({ok:true,json:async()=>({spots:structuredClone(spots)})})};
  ctx.window=ctx;
  new Function("window","location","navigator",read("../street-props.js"))(ctx,{search:low?"?gfx=low":""},{userAgent:""});
  vm.runInNewContext(read("../bike-rack.js"),ctx);await new Promise(resolve=>setImmediate(resolve));
  assert(ctx.BikeRack.ready&&refresh);
  if(late){assert(ready);R.ready=true;ready();}
  const m=new T.Matrix4(),v=new T.Vector3(),seen=new Set(),errors=[];
  let lane=0,crossing=0;
  const counts={props:0,cycle:0,ebike:0,share:0};
  for(const s of ctx.BikeRack.spots()){
    P.x=s.x;P.z=s.z;refresh();
    for(const o of scene.children){
      if(!o.name.startsWith("bikeRack:"))continue;
      const kind=o.name.slice(9),rack=kind==="props",p=o.geometry.attributes.position;
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,m);
        const key=[kind,m.elements[12],m.elements[14]].join(",");
        if(seen.has(key))continue;
        seen.add(key);counts[kind]++;
        const base=rack?[Infinity,Infinity,Infinity,Infinity]:[Infinity,Infinity];
        for(let j=0;j<p.count;j++){
          v.fromBufferAttribute(p,j);
          const baseVertex=!rack||v.y<=.003;
          if(!baseVertex&&!roads)continue;
          const k=+(v.z>0)+(rack&&v.x>0?2:0);
          v.applyMatrix4(m);
          if(roads){
            if(roads.isRoad(v.x,v.z))lane++;
            if(roads.isCrosswalk(v.x,v.z))crossing++;
          }
          if(!baseVertex)continue;
          const delta=v.y-surface(v.x,v.z);
          base[k]=Math.min(base[k],delta);
        }
        for(const gap of base)errors.push({gap,kind,x:m.elements[12],z:m.elements[14]});
      }
    }
  }
  const worst=errors.sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap));
  console.log("Footing",low,late,counts,"range",Math.min(...errors.map(e=>e.gap)),Math.max(...errors.map(e=>e.gap)),"worst",worst[0]);
  assert.equal(counts.props,spots.filter(s=>s.k!=="pm").length);
  assert.equal(counts.cycle+counts.ebike+counts.share,263);
  assert.equal(lane,0,"vertices in the road");
  assert.equal(crossing,0,"vertices in a crossing");
  assert(errors.every(e=>Math.abs(e.gap)<.05),"parked model base clearances");
}
(async()=>{
  if(process.argv.includes("--map")){
    const low=!process.argv.includes("--high");
    const {Roads}=await require("./_campus.cjs")({low});
    assert(Roads.ready);
    await check(Roads.surfaceH,low,true,Roads);
  }else{
    // South edge of the shared parking area at building 58.
    await check(()=>20,false,false,{isRoad:(x,z)=>x>=80.3&&x<84.3&&z>=-435.7&&z< -434.7,isCrosswalk:()=>false});
    await check((x,z)=>20+.066*x+.422*z,true,true);
  }
  console.log("PASS parked wheel and rack ground contacts");
})().catch(e=>{console.error(e);process.exitCode=1;});
