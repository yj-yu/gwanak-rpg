// Run: node tests/vehicle-collision-regression.mjs
// Production SharedVehicles with in-memory storage and mock sockets, no live player data.
import { SharedVehicles } from "../server/vehicles.js";
let count=0;
const check=(value,label)=>{if(!value)throw Error(label);count++;};
const db=new Map(),events=[];
const world={store:{async get(k){return db.get(k)},async put(k,v){db.set(k,JSON.parse(JSON.stringify(v)))}},
  byId:new Map(),members:new Map(),conns:new Set(),rate:()=>true,blocked:()=>false,
  bcastCh(ch,m){events.push({ch,m})},queueP(){},keep(){},log(){},defer(){}};
const cars=new SharedVehicles(world);
function connect(id,z){
  const c={st:{id,ch:1,cars:true,x:0,z,patrolIds:new Set([1,2,3])},out:[],send(s){this.out.push(JSON.parse(s))}};
  world.byId.set(id,c);world.conns.add(c);return c;
}
const a=connect("qa-a",0),b=connect("qa-b",4),p=connect("qa-p",4);
const summon=(c)=>cars.handle(c,{op:"summon",id:"own:"+c.st.id+":ray",source:"owned",model:"ray",kind:"car",x:0,z:c.st.z,yaw:0});
await summon(a);await summon(b);
const x=cars.car(a),y=cars.car(b),room=cars.room(1);
check(x&&y&&x!==y,"independent cars summoned");
await cars.handle(p,{op:"ride",id:y.id});
check(y.passengers.includes(p.st.id),"passenger seated");
const hit=()=>cars.handle(a,{op:"hit",id:x.id,other:y.id});
const unchanged=(label)=>check(x.hp===100&&y.hp===100,label);
x.v=-15;await hit();unchanged("separating vehicles cannot collide");
x.v=15;y.z=20;await hit();unchanged("out of range hit ignored");
y.z=4;y.alt=4;await hit();unchanged("vertical separation prevents collision");
y.alt=0;
await hit();
check(x.hp<100&&y.hp<100,"closing impact damages both cars");
check(x.v<15&&y.v>0,"impulse reduces attacker speed and moves target");
check([a,b,p].every(c=>c.out.some(m=>m.op==="impact"&&m.damage>0)),"both drivers and passenger receive impact");
check(events.some(e=>e.ch===1&&e.m.op==="state"&&e.m.car.id===y.id),"target state broadcast to channel");
const hp=[x.hp,y.hp];x.v=15;y.v=0;await hit();
check(x.hp===hp[0]&&y.hp===hp[1],"repeat hit inside cooldown ignored");
x.hits.set(y.id,Date.now()-1000);y.hits.set(x.id,Date.now()-1000);
y.hp=1;x.v=15;y.v=0;await hit();
check(y.hp===0&&y.driver===null&&y.passengers.length===0&&y.v===0,"wreck clears occupied seats and velocity");
check(b.st.carId===null&&p.st.carId===null&&b.st.r===0&&p.st.r===0,"wreck ejects driver and passenger");
check(b.st.x===y.x&&p.st.z===y.z,"ejected occupants retain wreck position");
const persisted=db.get("cars:1").find(c=>c.id===y.id);
check(persisted.hp===0&&persisted.driver===null&&persisted.passengers.length===0,"wreck persists without seat identities");
await cars.handle(b,{op:"drive",id:y.id});
check(b.out.at(-1).reason==="broken","wreck cannot be driven");
await cars.handle(b,{op:"repair",id:y.id});
check(y.hp===100&&b.out.at(-1).ok===1,"stationary wreck can be repaired");
console.log("PASS: "+count+" vehicle collision assertions");
