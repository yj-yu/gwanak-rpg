// Real server vehicle state machine, in memory only.
import assert from "node:assert/strict";
import {SharedVehicles} from "../server/vehicles.js";
const db=new Map(),copy=x=>JSON.parse(JSON.stringify(x));
const world={store:{async get(k){return db.get(k)||[];},async put(k,v){db.set(k,copy(v));}},byId:new Map(),members:new Map(),conns:new Set(),rate:()=>true,blocked:()=>false,bcastCh(){},queueP(){},keep(){},log(){},defer(){}};
let cars=new SharedVehicles(world);
const connect=id=>{const c={st:{id,ch:1,cars:true,x:1,z:1},out:[],send(s){this.out.push(JSON.parse(s));}};world.byId.set(id,c);world.conns.add(c);return c;};
const a=connect("q-owner"),b=connect("q-guest"),id="own:q-owner:quadruped";
const spawn={op:"summon",id,source:"owned",model:"quadruped",kind:"car",x:1,z:1,yaw:0,hp:87};
await cars.handle(b,spawn);assert.equal(b.out.at(-1).reason,"owner");
await cars.handle(a,spawn);assert.equal(a.out.at(-1).ok,1);assert.equal(a.st.r,10);
let q=cars.car(a);assert.equal(q.model,"quadruped");assert.equal(q.hp,87);
await cars.handle(b,{op:"ride",id});assert.equal(b.out.at(-1).reason,"full");assert.deepEqual(q.passengers,[]);
assert.equal(cars.acceptPose(q,{x:1,z:1,yaw:0,v:0,alt:1}),false,"ground vehicle cannot fly");
// A sleeping Worker restores occupied vehicles from socket attachments, not the parked row.
const attachment=cars.attachment(a);
assert.equal(attachment.car.model,"quadruped");
assert.equal(attachment.car.driver,"q-owner");
assert.equal(attachment.car.hp,87);
cars=new SharedVehicles(world);
cars.restore(a,attachment);
await cars.load(cars.room(1));
q=cars.car(a);
assert.equal(q.driver,"q-owner");
assert.equal(q.hp,87);
assert.deepEqual(q.passengers,[]);
await cars.handle(b,{op:"ride",id});
assert.equal(b.out.at(-1).reason,"full");
const stale={st:{...a.st},out:[],send(s){this.out.push(JSON.parse(s));}};
await cars.handle(stale,{op:"exit",id});
assert.equal(stale.out.at(-1).reason,"session");
assert.equal(q.driver,"q-owner");
// Negotiate both wire formats on an occupied Q-02, including after hibernation.
const compact=connect("q-compact"),legacy=connect("q-legacy"),other=connect("q-other");
other.st.ch=2;
world.members.set(1,new Set([a,b,compact,legacy]));
world.members.set(2,new Set([other]));
world.bcastCh=(ch,m,exclude,filter)=>{
  for(const peer of world.members.get(ch)||[])
    if(peer!==exclude&&(!filter||filter(peer)))peer.send(JSON.stringify(m));
};
await cars.handle(compact,{op:"sync",motion:1});
await cars.handle(legacy,{op:"sync"});
for(const peer of [compact,legacy]){
  const snap=peer.out.at(-1);
  assert.equal(snap.op,"sync");
  const row=snap.cars.find(c=>c.id===id);
  assert.equal(row.model,"quadruped");
  assert.equal(row.driver,"q-owner");
  assert.deepEqual(row.passengers,[]);
}
assert.equal(compact.st.carMotion,true);
assert.equal(legacy.st.carMotion,false);
const otherCount=other.out.length;
// First moving pose is a full refresh; subsequent nearby poses are compact.
await cars.handle(a,{op:"pose",id,x:1,z:1.1,yaw:0,v:1,hp:87});
assert.equal(compact.out.at(-1).op,"state");
await cars.handle(a,{op:"pose",id,x:1,z:1.2,yaw:0,v:1,hp:87});
const motion=compact.out.at(-1),full=legacy.out.at(-1);
assert.equal(motion.op,"motion");
assert.equal(full.op,"state");
assert.equal(motion.car.id,id);
assert.equal(motion.car.rev,full.car.rev);
assert.equal(motion.car.z,full.car.z);
assert.equal(motion.car.model,undefined,"motion must not overwrite identity");
assert.equal(motion.car.driver,undefined,"motion must not overwrite seats");
assert.equal(full.car.model,"quadruped");
assert.equal(full.car.driver,"q-owner");
assert.equal(other.out.length,otherCount,"no cross-channel motion");
await cars.disconnect(a);assert.equal(q.driver,null);assert.equal(db.get("cars:1")[0].model,"quadruped");
cars=new SharedVehicles(world);await cars.load(cars.room(1));const restored=cars.room(1).cars.get(id);
assert.equal(restored.hp,87);assert.equal(restored.driver,null);assert.deepEqual(restored.passengers,[]);
console.log("PASS: Q-02 owner, seat limit, ground altitude, hibernation, stale session, disconnect, parked reload, ride code, compact and legacy motion, channel isolation");

// Overlapping parked writes and a failed write must not roll back Q-02 identity.
const room=cars.room(1);
let unblock,entered=0,hold=true,fail=false;
world.store.put=async(k,rows)=>{
  entered++;
  if(hold){hold=false;await new Promise(resolve=>{unblock=resolve;});}
  if(fail){fail=false;throw Error("temporary storage failure");}
  db.set(k,copy(rows));
};
const drain=async()=>{for(let i=0;i<32;i++)await Promise.resolve();};
restored.x=2;restored.rev++;
const first=cars.persist(room);
await drain();
assert.equal(typeof unblock,"function");
restored.x=3;restored.hp=71;restored.rev++;
const second=cars.persist(room);
await drain();
assert.equal(entered,1,"later Q-02 snapshot must wait");
unblock();await Promise.all([first,second]);
assert.equal(entered,2);
let parked=db.get("cars:1").find(row=>row.id===id);
assert.equal(parked.x,3);assert.equal(parked.hp,71);assert.equal(parked.model,"quadruped");
assert.deepEqual(parked.passengers,[]);assert.equal(parked.driver,null);
restored.x=4;restored.rev++;fail=true;
let rejected=false;
try{await cars.persist(room);}catch(_){rejected=true;}
assert.equal(rejected,true);
assert.equal(db.get("cars:1").find(row=>row.id===id).x,3);
restored.x=5;restored.rev++;
await cars.persist(room);
cars=new SharedVehicles(world);await cars.load(cars.room(1));
const recovered=cars.room(1).cars.get(id);
assert.equal(recovered.x,5);assert.equal(recovered.hp,71);assert.equal(recovered.model,"quadruped");
assert.equal(recovered.driver,null);assert.deepEqual(recovered.passengers,[]);
console.log("PASS: Q-02 serialized parked writes, failure recovery and reload");
