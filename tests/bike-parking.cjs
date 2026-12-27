// node tests/bike-parking.cjs [--map]
// The painted bay and the vehicles should use the same spot. Keep the
// surveyed coordinates for rental and return rules. Test both render paths.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../bike-rack.js"),"utf8");
const points=require("../shared-parking.json").spots;
const ids=["p02","p21","p27","r31","r43","r66","r72","r38","r39","r40","r48","r54","r56","r63",
  "p05","p07","p24","r33","r42","r45","r50","r53","r64","r67","r69","r70","r74","r77","p22","r68","p00","p17","p18","r49","r80",
  "p03","p09","r32","r35","r41","r57","r59","r60","r62","r75","r78","r79","r81","p16","r85",
  "p01","p06","p10","p12","p13","p15","p19","p23","p25","p28","r30","r34","r36",
  "r37","r44","r46","r47","r51","r52","r55","r58","r61","r76","r82","r83","r84"];
// Run the actual rack, slot and wall filters. Skip unrelated furniture and GPU uploads.
function makeYard(ctx){
  const source=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
  const placed=ctx.drawn=[];
  ctx.batch={
    put(id,x,y,z,o){return placed.push({id,x,y,z,yaw:o.yaw,size:o.size,hidden:false})-1;},
    hide(index,hidden){placed[index].hidden=hidden;}
  };
  const end=source.indexOf("boot().catch");
  assert(end>0);
  ctx.URLSearchParams=URLSearchParams;ctx.location={search:""};ctx.__g.D??={};
  vm.runInNewContext(source.slice(0,end)+`
    G=window.__g;R=window.Roads;
    FIX=window.fixes;
    for(const [id] of Object.values(RENT))OWN[id]="rackVehicles";
    OWN["rack-roof"]="rackVehicles";B.rackVehicles=window.batch;
    for(const _ of index()){}
  })();`,ctx);
  return ctx.KitYard;
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
async function check(w,kit,id,late=false){
  let update;
  const T=w.THREE,scene=new T.Scene(),R=late?{...w.Roads,ready:false,whenReady:fn=>{update=fn;}}:w.Roads;
  const ref=points.find(p=>p.id===id);
  const rack=ref.k!=="pm";
  const G={...w.__g,scene,P:{x:ref.x,z:ref.z,yaw:0},standingHeight:(x,z)=>R.ready?R.surfaceH(x,z):0};
  const shape={id:"rack",geometry:new T.BoxGeometry(),material:new T.MeshBasicMaterial()};
  let ride;
  const shared={share:true},noop=()=>{};
  const ctx={THREE:T,__g:G,Roads:R,console,requestIdleCallback:f=>f(),requestAnimationFrame:noop,
    setTimeout,clearTimeout,setInterval:noop,clearInterval:noop,AssetLib:{get:()=>shape},
    fetch:async()=>({ok:true,json:async()=>({spots:structuredClone(points)})}),
    Move:{S:{},on(event,cb){if(event==="ride")ride=cb;},VEH:{cycle:shared,share:shared,ebike:shared},buildVehicle:()=>new T.Mesh(shape.geometry,shape.material)}};
  if(kit){
    ctx.Kit={off:false};
    ctx.fixes=require("../kit/yard-spots.json").fix;
  }
  ctx.window=ctx;vm.runInNewContext(src,ctx);
  await tick();
  if(late){assert.equal(typeof update,"function");R.ready=true;update(R);}
  const api=ctx.BikeRack;assert(api.ready);
  const j=api.spots().findIndex(s=>s.id===id),sp=api.spots()[j];
  // The pairs at buildings 58 and 15-1 are separated before gameplay.
  const anchor={p05:[77.08871549445,-344.7838699101],r42:[87.91128450555,-342.8161300899],
    r52:[16.628077857841618,-48.49057413652312]}[id]||[ref.x,ref.z];
  assert(Math.hypot(sp.x-anchor[0],sp.z-anchor[1])<1e-8,id+" return landmark changed");
  assert.deepEqual([api.ZONE,api.REACH],[12,5]);
  const count=Object.values(api.stock(sp)).reduce((a,b)=>a+b,0);
  const pad=new T.Matrix4();
  scene.getObjectByName("bikeRackPaint").getMatrixAt(j,pad);
  const centre=new T.Vector3().setFromMatrixPosition(pad);
  const at=(x,z)=>new T.Vector3(x,0,z).applyMatrix4(pad);
  assert(Math.hypot(centre.x-sp.x,centre.z-sp.z)<(rack||id==="p07"?api.ZONE:api.REACH),id+" return zone");
  assert(!R.isRoad(centre.x,centre.z),id+" paint on road");
  for(let i=-8;i<=8;i++)for(let k=-6;k<=6;k++){
    const {x,y,z}=at(i/16,k/12);
    assert(!R.isRoad(x,z)&&!R.isCrosswalk(x,z),id+" paint edge on road or crossing");
    assert(!G.buildingAt(x,z,0),id+" paint inside a building");
    assert(Math.abs(y-R.surfaceH(x,z))<.055,id+" paint on slope");
  }
  if(kit){
    const yard=makeYard(ctx);
    for(const _ of api.kit(yard)){}
    if(["r38","r39","r40","r46","r52","r54"].includes(id)){
      const roof=ctx.drawn.find(o=>o.id==="rack-roof"&&Math.hypot(o.x-centre.x,o.z-centre.z)<.2);
      assert(roof,id+" keep canopy over the rack");
      const c=Math.cos(roof.yaw),s=Math.sin(roof.yaw);
      for(let i=-10;i<=10;i++)for(const v of [-.91,.1,1.053]){
        const u=i*(roof.size[0]*.5+.06)/10,x=roof.x+c*u+s*v,z=roof.z-s*u+c*v;
        assert(!G.buildingAt(x,z,0)&&!R.isRoad(x,z)&&!R.isCrosswalk(x,z),id+" canopy hits road or building");
      }
    }
  }
  function parked(){
    if(kit)return sp._v.filter(v=>!v.away).map(v=>{
      const item=ctx.drawn.find(o=>o.x===v.x&&o.z===v.z);
      assert(item&&!item.hidden,id+" vehicle should be visible");
      return {kind:v.kind,x:v.x,z:v.z,yaw:item.yaw};
    });
    const rows=[];
    for(const kind of rack?["cycle"]:["share","ebike"]){
      const m=scene.getObjectByName("bikeRack:"+kind),v=new T.Matrix4();
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,v);
        const {x,y,z}=new T.Vector3().setFromMatrixPosition(v);
        if(Math.hypot(x-centre.x,z-centre.z)>2)continue;
        assert(Math.abs(y-R.surfaceH(x,z))<.002,id+" vehicle on slope");
        rows.push({x,z,kind,yaw:Math.atan2(v.elements[8],v.elements[0])});
      }
    }
    return rows;
  }
  const rows=parked();
  assert.equal(rows.length,count,id+" count");
  const inv=pad.clone().invert();
  for(const {x,z,kind} of rows){
    assert(!R.isRoad(x,z)&&!R.isCrosswalk(x,z),id+" vehicle on road or crossing");
    const q=new T.Vector3(x,R.surfaceH(x,z),z).applyMatrix4(inv);
    assert(Math.max(Math.abs(q.x),Math.abs(q.z))<.5,id+" vehicle outside paint");
    assert(!G.buildingAt(x,z,0),id+" vehicle inside a building");
    assert(Math.hypot(x-sp.x,z-sp.z)<api.ZONE,id+" vehicle outside its return zone");
    assert(api.inZone(x,z,ref.k));
    assert.equal(api.offer(x,z)?.kind,kind);assert.equal(api.offer(x,z)?.id,id);
    assert.equal(api.gate("start",x,z,kind),null);
    Object.assign(G.P,{x,z,yaw:null,pay:0});
    ctx.Move.S.vehicle=kind;
    const before=parked().length;
    const rest=rows.filter(v=>v.x!==x||v.z!==z);
    api.took(x,z,kind);ride(true);
    assert.equal(parked().length,before-1,id+" take one");
    assert.deepEqual(parked(),rest,id+" only the selected vehicle may leave");
    if(kit)assert(ctx.drawn.find(o=>o.x===x&&o.z===z).hidden,id+" hide that instance");
    assert.equal(api.gate("end",x,z,kind),null);
    ride(false);
    assert.equal(G.P.pay,1000,id+" deposit");
    assert.deepEqual(parked(),rows,id+" restore the same slots");
  }
  assert.equal(api.offer(centre.x,centre.z)?.id,id);
  // p07's survey point is inside building 220. Use its painted bay for boarding.
  if(!rack&&id!=="p07")assert.equal(api.offer(sp.x,sp.z)?.id,id);
}
(async()=>{
  const w=process.argv.includes("--map")?await require("./_campus.cjs")({low:true}):{
    THREE:require("../three.min.js"),__g:{buildingAt:()=>false},Roads:{ready:true,
      surfaceH:(x,z)=>x*.06-z*.08,isRoad:(x,z)=>x>80&&x<87&&z< -434.9&&z> -438,
      isCrosswalk:(x,z)=>x>=87&&z< -434&&z> -436}};
  for(const kit of [false,true])for(const id of ids)await check(w,kit,id);
  await check(w,false,"p02",true);
  await check(w,false,"r66",true);
  console.log("PASS mobility parking, paint slope, offers and return zones",ids.length);
})().catch(e=>{console.error(e);process.exitCode=1;});
