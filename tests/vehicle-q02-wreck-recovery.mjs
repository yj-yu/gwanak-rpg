// Run: node tests/vehicle-q02-wreck-recovery.mjs
// Production server; synthetic Q-02 driver, parked obstacle and memory-only storage.
import { SharedVehicles } from "../server/vehicles.js";
let count=0;
const check=(v,label)=>{if(!v)throw Error(label);count++;};
const clone=v=>JSON.parse(JSON.stringify(v));
const db=new Map();
const world={store:{async get(k){return db.get(k)||[]},async put(k,v){db.set(k,clone(v))}},
  byId:new Map(),members:new Map(),conns:new Set(),rate:()=>true,blocked:()=>false,queueP(){},keep(){},log(){},defer(){},
  bcastCh(ch,m,except,filter){for(const k of this.members.get(ch)||[])if(k!==except&&(!filter||filter(k)))k.send(JSON.stringify(m));}};
function connect(id,ch=1){
  const k={st:{id,ch,x:0,z:0,cars:true},out:[],send(s){this.out.push(JSON.parse(s))}};
  world.byId.set(id,k);world.conns.add(k);
  if(!world.members.has(ch))world.members.set(ch,new Set());
  world.members.get(ch).add(k);return k;
}
const owner=connect("qa-q02"),other=connect("qa-obstacle"),near=connect("qa-near"),remote=connect("qa-remote",2);
let cars=new SharedVehicles(world);
const qid="own:qa-q02:quadruped",rid="own:qa-obstacle:ray";
const summon=(k,id,model,z,hp)=>cars.handle(k,{op:"summon",id,source:"owned",model,kind:"car",x:0,z,yaw:0,hp});
await summon(owner,qid,"quadruped",0,1);
await summon(other,rid,"ray",4,100);
await cars.handle(other,{op:"leave",id:rid});
const q=cars.car(owner),room=cars.room(1),obstacle=room.cars.get(rid);
check(q?.model==="quadruped"&&owner.st.r===10,"Q-02 is occupied with robot ride code");
check(obstacle?.driver===null,"obstacle is parked");
await cars.handle(owner,{op:"pose",id:qid,x:0,z:1,yaw:0,v:10,hp:1});
for(const k of [owner,other,near,remote])k.out.length=0;
await cars.handle(owner,{op:"hit",id:qid,other:rid});
check(q.hp===0,"collision destroys low-HP Q-02");
check(q.driver===null&&q.passengers.length===0&&q.v===0,"wreck clears seats and speed");
check(owner.st.carId===null&&owner.st.r===0&&owner.st.mv===0,"driver becomes on-foot");
check(owner.st.x===q.x&&owner.st.z===q.z,"driver exits at wreck position");
check(cars.attachment(owner).car===undefined,"no stale occupied attachment");
check(owner.out.some(m=>m.op==="impact"&&m.id===qid&&m.hp===0),"driver receives impact");
check(near.out.some(m=>m.op==="state"&&m.car.id===qid&&m.car.hp===0&&m.car.driver===null),"near observer sees unoccupied wreck");
check(remote.out.length===0,"collision stays in channel");
const stored=db.get("cars:1").find(c=>c.id===qid);
check(stored.model==="quadruped"&&stored.hp===0&&stored.driver===null&&stored.passengers.length===0,"parked cache retains destroyed robot");
cars=new SharedVehicles(world);await cars.load(cars.room(1));
const wreck=cars.room(1).cars.get(qid);
check(wreck.model==="quadruped"&&wreck.hp===0,"destroyed robot survives reload");
await cars.handle(owner,{op:"drive",id:qid});
check(owner.out.at(-1).reason==="broken"&&!owner.st.carId,"destroyed robot cannot be driven");
await cars.handle(owner,{op:"repair",id:qid});
check(owner.out.at(-1).ok===1&&wreck.hp===100,"repair restores stationary robot");
await cars.handle(owner,{op:"drive",id:qid});
check(owner.out.at(-1).ok===1&&owner.st.r===10&&cars.car(owner)===wreck,"repaired robot can be driven again");
await cars.handle(near,{op:"ride",id:qid});
check(near.out.at(-1).reason==="full"&&wreck.passengers.length===0,"repair cannot introduce extra seats");
console.log("PASS: "+count+" Q-02 wreck and recovery assertions");
