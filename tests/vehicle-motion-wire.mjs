// Run: node tests/vehicle-motion-wire.mjs
// Production server, isolated storage and mock sockets; no live data.
import { SharedVehicles } from "../server/vehicles.js";
let count=0;
function check(ok,label){if(!ok)throw Error(label);count++;}
const world={store:{async get(){return []},async put(){}},byId:new Map(),members:new Map(),conns:new Set(),rate:()=>true,blocked:()=>false,queueP(){},keep(){},log(){},defer(){},
  bcastCh(ch,m,except,filter){for(const k of this.members.get(ch)||[]){if(k!==except&&(!filter||filter(k)))k.send(JSON.stringify(m));}}};
const vehicles=new SharedVehicles(world);
function connect(id,x=0,ch=1){
  const k={st:{id,ch,x,z:0,cars:false},out:[],send(s){this.out.push(JSON.parse(s))}};
  world.byId.set(id,k);world.conns.add(k);
  if(!world.members.has(ch))world.members.set(ch,new Set());
  world.members.get(ch).add(k);return k;
}
const driver=connect("driver"),near=connect("near",10),legacy=connect("legacy",20),far=connect("far",500),off=connect("off",5),remote=connect("remote",0,2),passenger=connect("passenger");
for(const k of [driver,near,far,remote,passenger])await vehicles.handle(k,{op:"sync",motion:1});
await vehicles.handle(legacy,{op:"sync"});
check(near.st.carMotion===true&&legacy.st.carMotion===false,"wire negotiation");
const id="own:driver:ray";
await vehicles.handle(driver,{op:"summon",id,source:"owned",model:"ray",kind:"car",x:0,z:0,yaw:0});
await vehicles.handle(passenger,{op:"ride",id});
const c=vehicles.car(driver),all=[driver,near,legacy,far,off,remote,passenger];
const clear=()=>all.forEach(k=>{k.out.length=0});
const pose=(k,z,v,hp=100)=>vehicles.handle(k,{op:"pose",id,x:0,z,yaw:0,v,hp});
clear();c.farAt=Date.now()+10000;
await pose(driver,1,5,98);
const n=near.out.at(-1),l=legacy.out.at(-1);
check(n?.op==="motion"&&n.car.id===id&&n.car.z===1&&n.car.hp===98,"near modern viewer gets compact pose");
check(!Object.hasOwn(n.car,"passengers")&&!Object.hasOwn(n.car,"driver"),"compact pose omits roster");
check(l?.op==="state"&&l.car.driver==="driver"&&l.car.passengers.includes("passenger"),"near legacy viewer gets full roster");
check(n.car.rev===l.car.rev,"same revision across wire formats");
check(far.out.length===0&&off.out.length===0&&remote.out.length===0,"no near motion to far, disabled or other-channel viewers");
check(passenger.st.z===1&&passenger.st.vz===5,"passenger authoritative position follows driver");
const rev=c.rev;clear();await pose(passenger,2,6);
check(c.rev===rev&&c.z===1&&all.every(k=>k.out.length===0),"passenger cannot submit driver pose");
await pose(driver,1000,5);
check(driver.out.at(-1)?.op==="correct"&&c.rev===rev&&c.z===1,"impossible pose corrected without mutating vehicle");
clear();c.farAt=0;await pose(driver,2,5);
check(far.out.at(-1)?.op==="state"&&far.out.at(-1).car.z===2,"periodic far refresh is a full snapshot");
check(off.out.length===0&&remote.out.length===0,"far refresh stays subscribed and channel-scoped");
clear();c.farAt=Date.now()+10000;await pose(driver,2,0);
check(far.out.at(-1)?.op==="state"&&far.out.at(-1).car.v===0,"stop reaches far viewer immediately");
check([near,legacy,passenger].every(k=>k.out.at(-1)?.op==="state"),"stop refreshes full roster for both wire formats");
check(c.hp===98,"pose cannot heal damage");
console.log("PASS: "+count+" vehicle motion wire assertions");
