// node tests/bike-parking.cjs [--map]
// The painted bay and the vehicles should use the same spot. Keep the
// surveyed coordinates for rental and return rules. Test both render paths.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../bike-rack.js"),"utf8");
const points=require("../shared-parking.json").spots;
const ids=points.map(s=>s.id);
// Exercise the actual ride action and its ground checks, before the DOM hooks.
const movement=new vm.Script(fs.readFileSync(require.resolve("../movement.js"),"utf8")
  .replace("window.Move=MV;","G=window.__g;buildSteps();buildGrass();window.Move=MV;"));
assert(ids.length>=86);
// These survey points fall inside buildings. Where the old models shifted
// clear of the wall, keep the previous boarding position in reach as well.
const access={p07:null,p11:[77.3,-154.9],p26:[5.032233047,726.167766953],p29:[104.7,1480.9]};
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
    for(const k of ["rack-roof","rack-hoop","rack-rail"])OWN[k]="rackVehicles";
    B.rackVehicles=window.batch;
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
  const handoff=kit&&(id==="r41"||id==="p02");
  if(kit){
    ctx.Kit={off:handoff};
    ctx.fixes=require("../kit/yard-spots.json").fix;
  }
  ctx.window=ctx;
  if(kit){
    G.D??=require("../campus.json");G.t=720;
    Object.assign(ctx,{Cheat:{need:n=>n},addEventListener:noop,document:{addEventListener:noop,getElementById:()=>null}});
    movement.runInNewContext(ctx);
  }
  vm.runInNewContext(src,ctx);
  await tick();
  if(late){assert.equal(typeof update,"function");R.ready=true;update(R);}
  const api=ctx.BikeRack;assert(api.ready);
  const j=api.spots().findIndex(s=>s.id===id),sp=api.spots()[j];
  // The pairs at buildings 58 and 15-1 are separated before gameplay.
  const anchor={p05:[77.08871549445,-344.7838699101],r42:[87.91128450555,-342.8161300899],
    p14:[5.671922142158383,-47.50942586347688],r52:[16.628077857841618,-48.49057413652312]}[id]||[ref.x,ref.z];
  assert(Math.hypot(sp.x-anchor[0],sp.z-anchor[1])<1e-8,id+" return landmark changed");
  assert.deepEqual([api.ZONE,api.REACH],[12,5]);
  const count=Object.values(api.stock(sp)).reduce((a,b)=>a+b,0);
  const pad=new T.Matrix4();
  scene.getObjectByName("bikeRackPaint").getMatrixAt(j,pad);
  const centre=new T.Vector3().setFromMatrixPosition(pad);
  const at=(x,z)=>new T.Vector3(x,0,z).applyMatrix4(pad);
  assert(Math.hypot(centre.x-sp.x,centre.z-sp.z)<(rack||Object.hasOwn(access,id)?api.ZONE:api.REACH),id+" return zone");
  assert(!R.isRoad(centre.x,centre.z),id+" paint on road");
  for(let i=-8;i<=8;i++)for(let k=-6;k<=6;k++){
    const {x,y,z}=at(i/16,k/12);
    assert(!R.isRoad(x,z)&&!R.isCrosswalk(x,z),id+" paint edge on road or crossing");
    assert(!G.buildingAt(x,z,0),id+" paint inside a building");
    assert(Math.abs(y-R.surfaceH(x,z))<.055,id+" paint on slope");
  }
  if(kit){
    ctx.Kit.off=false;
    const yard=makeYard(ctx);
    if(handoff){
      const original=api.offer(centre.x,centre.z),visible=api.props().placed;
      assert.equal(original?.id,id);
      let slices=0;
      for(const _ of api.kit(yard)){
        assert.equal(api.props().placed,visible-(slices>0?1:0),id+" lost the current rentals during assembly");
        assert(ctx.drawn.every(o=>o.hidden),id+" two sets of models visible");
        if(slices++===0){
          const {x,z,kind}=original;
          assert.equal(api.offer(x,z)?.id,id);
          Object.assign(G.P,{x,z,yaw:null,pay:23000});
          assert(ctx.Move.ride());assert.equal(ctx.Move.S.vehicle,kind);
        }
      }
      assert.equal(slices,ids.length);
      assert.equal(ctx.drawn.filter(o=>o.hidden).length,1);
      assert.equal(sp._v.filter(v=>v.away&&v.kind===original.kind).length,1);
      const paid=G.P.pay;
      assert.equal(ctx.Move.ride(),false);
      assert.equal(G.P.pay-paid,1000);
      assert(ctx.drawn.every(o=>!o.hidden));
    }else for(const _ of api.kit(yard)){}
    if(["r38","r39","r40","r46","r52","r54","r73"].includes(id)){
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
    if(kit&&id==="p28"){
      assert(ctx.Move.onSteps(ref.x,ref.z),"original point should still be a stair");
      assert(!ctx.Move.onSteps(x,z),"parked bike occupies steps");
    }
    const q=new T.Vector3(x,R.surfaceH(x,z),z).applyMatrix4(inv);
    assert(Math.max(Math.abs(q.x),Math.abs(q.z))<.5,id+" vehicle outside paint");
    assert(!G.buildingAt(x,z,0),id+" vehicle inside a building");
    assert(Math.hypot(x-sp.x,z-sp.z)<api.ZONE,id+" vehicle outside its return zone");
    assert(api.inZone(x,z,ref.k));
    assert.equal(api.offer(x,z)?.kind,kind);assert.equal(api.offer(x,z)?.id,id);
    assert.equal(api.gate("start",x,z,kind),null);
    Object.assign(G.P,{x,z,yaw:null,pay:kit?23000:0});
    if(!kit)ctx.Move.S.vehicle=kind;
    const before=parked().length;
    const rest=rows.filter(v=>v.x!==x||v.z!==z);
    if(kit){
      assert(ctx.Move.ride(),id+" cannot board "+kind+" at "+x+", "+z);
      assert.equal(ctx.Move.S.vehicle,kind);
    }else{api.took(x,z,kind);ride(true);}
    const paid=G.P.pay;
    assert.equal(parked().length,before-1,id+" take one");
    assert.deepEqual(parked(),rest,id+" only the selected vehicle may leave");
    if(kit)assert(ctx.drawn.find(o=>o.x===x&&o.z===z).hidden,id+" hide that instance");
    assert.equal(api.gate("end",x,z,kind),null);
    if(kit)assert.equal(ctx.Move.ride(),false,id+" cannot return");
    else ride(false);
    assert.equal(G.P.pay-paid,1000,id+" deposit");
    assert.deepEqual(parked(),rows,id+" restore the same slots");
  }
  assert.equal(api.offer(centre.x,centre.z)?.id,id);
  if(!rack){
    const from=Object.hasOwn(access,id)?access[id]:[sp.x,sp.z];
    if(from)assert.equal(api.offer(...from)?.id,id,id+" previous boarding point");
  }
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
