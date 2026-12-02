import { SharedVehicles } from "../server/vehicles.js";
async function regress(SharedVehicles){
  let count=0;
  const ok=(v,msg)=>{if(!v)throw Error(msg);count++;};
  const packets=[],writes=[],peers=new Set(),byId=new Map(),store=new Map();
  const world={store:{get:async k=>store.get(k),put:async(k,v)=>{writes.push(v);store.set(k,v);}},
    byId,members:new Map([[0,peers]]),conns:peers,rate:()=>true,keep:()=>{},queueP:()=>{},log:()=>{},blocked:()=>false,
    bcastCh:(ch,m,skip,filter)=>{for(const k of peers)if(filter(k))k.send(JSON.stringify(m));}};
  const connect=(id)=>{const c={st:{id,ch:0,x:0,z:0},send:s=>packets.push({viewer:id,...JSON.parse(s)})};peers.add(c);byId.set(id,c);return c;};
  const v=new SharedVehicles(world),pilot=connect("p"),modern=connect("m"),legacy=connect("l");
  await v.handle(pilot,{op:"sync",motion:1,drone:1});await v.handle(modern,{op:"sync",motion:1,drone:1});await v.handle(legacy,{op:"sync",motion:1});
  const id="own:p:drone",spawn={op:"summon",id,model:"drone",source:"owned",kind:"car",x:0,z:0,yaw:0};
  await v.handle(legacy,{...spawn,id:"own:l:drone"});
  ok(packets.at(-1).reason==="unsupported","legacy spawn refused");
  await v.handle(pilot,spawn);
  const car=v.car(pilot);
  ok(car?.model==="drone"&&car.driver==="p"&&pilot.st.r===9,"single pilot code 9");
  ok(!packets.some(p=>p.viewer==="l"&&p.car?.model==="drone"),"legacy gets no drone state");
  await v.handle(legacy,{op:"sync",motion:1});
  ok(!packets.at(-1).cars.some(c=>c.model==="drone"),"legacy snapshot omits drone");
  const pose=(extra={})=>({x:car.x,z:car.z,yaw:car.yaw,alt:car.alt,v:car.v,...extra});
  const accept=(extra)=>{car.poseAt=Date.now()-1000;return v.acceptPose(car,pose(extra));};
  ok(accept({alt:5,v:2,z:2}),"normal flight");
  ok(!accept({alt:33}),"ceiling");
  ok(!accept({v:19}),"speed");
  ok(!accept({v:-1}),"no reverse");
  ok(!accept({boost:true}),"no boost");
  ok(!accept({z:50}),"no teleport");
  ok(!accept({yaw:3}),"turn limit");
  ok(!accept({alt:20}),"climb limit");
  ok(!accept({alt:NaN}),"finite altitude");
  car.farAt=Date.now();packets.length=0;v.update(v.room(0),car,true);
  ok(packets.some(p=>p.viewer==="m"&&p.op==="motion"&&p.car.alt===5),"compact motion includes altitude");
  ok(!packets.some(p=>p.viewer==="l"&&p.op==="motion"),"legacy compact motion omitted");
  await v.handle(pilot,{op:"leave",id,voluntary:true});
  ok(v.car(pilot)===car&&packets.at(-1).reason==="airborne","airborne exit refused");
  const restored=new SharedVehicles(world),attach=v.attachment(pilot),copy={st:{id:"p",ch:0}};
  restored.restore(copy,{...attach,car:{...attach.car,passengers:["bad"]}});
  ok(copy.st.drone&&restored.car(copy)?.alt===5&&restored.car(copy).passengers.length===0,"sleep preserves pilot and altitude, removes passenger");
  const noCap={st:{id:"p",ch:0}};restored.restore(noCap,{...attach,drone:undefined});
  ok(!noCap.st.carId,"old attachment cannot restore a drone seat");
  ok(accept({alt:0,v:.2}),"controlled descent");
  await v.handle(pilot,{op:"leave",id,voluntary:true});
  ok(v.car(pilot)===car,"moving exit refused");
  ok(accept({v:0}),"stop");
  await v.handle(modern,{op:"ride",id});
  ok(packets.at(-1).reason==="full","second seat refused");
  await v.handle(pilot,{op:"leave",id,voluntary:true});
  ok(!v.car(pilot)&&!car.coast,"landed exit without road coast");
  ok(writes.at(-1).some(c=>c.model==="drone"&&c.alt===0&&c.driver===null),"parked save");
  const cold=new SharedVehicles(world);await cold.load(cold.room(0));
  ok(cold.room(0).cars.get(id)?.model==="drone","parked drone reload");
  const roadster={model:"roadster",x:0,z:0,yaw:0,v:0,alt:0,hp:100,rev:Date.now()-1000};
  ok(v.acceptPose(roadster,{x:0,z:0,yaw:0,v:5,alt:8,boost:true})&&roadster.boost,"existing Roadster unchanged");
  const quad={...roadster,model:"quadruped",alt:0,v:0,boost:false,rev:Date.now()-1000,poseAt:Date.now()-1000};
  ok(!v.acceptPose(quad,{x:0,z:0,yaw:0,v:1,alt:1}),"Q-02 remains ground only");
  return count;
}
console.log("PASS: "+await regress(SharedVehicles)+" D-03 shared vehicle assertions");

// Independent QA: flight disconnect, parked restore and old-client isolation.
async function disconnectRegression(SharedVehicles){
  let count=0;
  const ok=(v,msg)=>{if(!v)throw Error(msg);count++;};
  const clone=v=>JSON.parse(JSON.stringify(v)), db=new Map(), members=new Map(), byId=new Map(), conns=new Set();
  const world={store:{async get(k){return db.get(k)||[]},async put(k,v){db.set(k,clone(v))}},
    members,byId,conns,rate:()=>true,blocked:()=>false,keep(){},queueP(){},log(){},defer(){},
    bcastCh(ch,m,skip,filter){for(const k of members.get(ch)||[])if(k!==skip&&(!filter||filter(k)))k.send(JSON.stringify(m));}};
  function connect(id,ch=1){
    const k={st:{id,ch,x:0,z:0},out:[],send(s){this.out.push(JSON.parse(s))}};
    byId.set(id,k);conns.add(k);
    if(!members.has(ch))members.set(ch,new Set());members.get(ch).add(k);return k;
  }
  const v=new SharedVehicles(world), pilot=connect("qa-pilot"), ground=connect("qa-ground"), modern=connect("qa-modern"), legacy=connect("qa-legacy"), remote=connect("qa-remote",2);
  for(const k of [pilot,ground,modern,legacy,remote])await v.handle(k,{op:"sync",motion:1,drone:k===legacy?0:1});
  const id="own:qa-pilot:drone", gid="own:qa-ground:ray";
  await v.handle(pilot,{op:"summon",id,source:"owned",kind:"car",model:"drone",x:0,z:0,yaw:0});
  await v.handle(ground,{op:"summon",id:gid,source:"owned",kind:"car",model:"ray",x:0,z:4,yaw:0});
  await v.handle(ground,{op:"leave",id:gid});
  const c=v.car(pilot), road=v.room(1).cars.get(gid);
  c.poseAt=Date.now()-1000;
  ok(v.acceptPose(c,{x:0,z:2,yaw:0,alt:5,v:2,thrust:1}),"test pilot airborne");
  for(const k of [pilot,ground,modern,legacy,remote])k.out.length=0;
  await v.handle(pilot,{op:"hit",id,other:gid});
  ok(c.hp===100&&road.hp===100,"ground vehicle not hit by high drone");
  ok([pilot,ground,modern,legacy,remote].every(k=>!k.out.some(m=>m.op==="impact"||m.op==="bump")),"no false collision packets");
  await v.disconnect(pilot);
  ok(c.driver===null&&c.alt===0&&c.v===0&&c.thrust===0&&!c.boost,"disconnect settles flight state");
  ok(pilot.st.carId===null&&pilot.st.r===0&&pilot.st.mv===0,"disconnect releases pilot");
  ok(!v.attachment(pilot).car&&!v.attachment(pilot).drone,"disconnect clears flight attachment");
  ok(modern.out.some(m=>m.op==="state"&&m.car.id===id&&m.car.alt===0&&m.car.driver===null),"modern peer sees settled drone");
  ok(!legacy.out.some(m=>m.car?.id===id)&&!remote.out.some(m=>m.car?.id===id),"legacy and other channel do not see drone");
  const saved=db.get("cars:1").find(x=>x.id===id);
  ok(saved.alt===0&&saved.v===0&&saved.driver===null&&saved.passengers.length===0,"parked storage contains no seat or flight state");
  const cold=new SharedVehicles(world);await cold.load(cold.room(1));
  ok(cold.room(1).cars.get(id)?.model==="drone"&&cold.room(1).cars.get(gid)?.model==="ray","mixed parked models reload");
  await cold.handle(legacy,{op:"drive",id});
  ok(legacy.out.at(-1).reason==="unsupported"&&!legacy.st.carId,"legacy driver denied");
  const again=connect("qa-pilot");await cold.handle(again,{op:"sync",motion:1,drone:1});
  await cold.handle(again,{op:"summon",id,source:"owned",kind:"car",model:"drone",x:0,z:0,yaw:0});
  ok(cold.car(again)?.driver==="qa-pilot"&&again.st.r===9,"reconnect can summon safely");
  return count;
}
console.log("PASS: "+await disconnectRegression(SharedVehicles)+" D-03 disconnect assertions");
