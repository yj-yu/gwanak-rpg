// Run: node tests/vehicle-persistence-queue.mjs
// Real vehicle persistence, deterministic asynchronous storage; no production data.
import { SharedVehicles } from "../server/vehicles.js";
let count=0;
function check(ok,label){if(!ok)throw Error(label);count++;}
const copy=v=>JSON.parse(JSON.stringify(v));
const row={id:"own:qa:ray",model:"ray",kind:"car",source:"owned",x:1,z:2,yaw:0,v:0,hp:100,driver:null,passengers:[],rev:1};
let stored=[copy(row)],readFail=true,writeFail=false,hold=false,release,entered=0;
const world={store:{
  async get(){if(readFail){readFail=false;throw Error("temporary read failure");}return copy(stored);},
  async put(k,rows){entered++;if(hold){hold=false;await new Promise(resolve=>{release=resolve;});}
    if(writeFail){writeFail=false;throw Error("temporary write failure");}stored=copy(rows);}
},byId:new Map(),members:new Map(),conns:new Set(),rate:()=>true,blocked:()=>false,bcastCh(){},queueP(){},keep(){},log(){},defer(){}};
const cars=new SharedVehicles(world),room=cars.room(1);
const rejected=async p=>{try{await p;return false;}catch{return true;}};
const drain=async()=>{for(let i=0;i<32;i++)await Promise.resolve();};
check(await rejected(cars.load(room)),"initial storage read failure propagates");
check(room.ready===null,"failed room read is retryable");
await cars.load(room);
const car=room.cars.get(row.id);
check(car?.x===1,"retry restores original parked row");
await cars.persist(room);
check(entered===0,"unchanged parked data avoids write");
car.x=10;car.rev++;hold=true;
const first=cars.persist(room);
await drain();
check(typeof release==="function"&&entered===1,"first snapshot waiting for storage");
car.x=20;car.rev++;car.hp=55;car.driver="qa";car.passengers=["passenger"];car.v=12;
const second=cars.persist(room);
await drain();
check(entered===1,"later write cannot overtake blocked first write");
release();await Promise.all([first,second]);
check(entered===2&&stored[0].x===20&&stored[0].hp===55,"latest pose and damage win");
check(stored[0].driver===null&&stored[0].passengers.length===0&&stored[0].v===0,"parked storage strips live occupants and motion");
car.x=30;car.rev++;writeFail=true;
const failed=rejected(cars.persist(room));await drain();
check(await failed,"write failure propagates");
check(stored[0].x===20,"failed write does not replace stored snapshot");
car.x=40;car.rev++;
await cars.persist(room);
check(stored[0].x===40&&stored[0].hp===55,"queue recovers and saves latest state");
const before=entered;await cars.persist(room);
check(entered===before,"successful retry restores duplicate-write suppression");
console.log("PASS: "+count+" vehicle persistence queue assertions");
