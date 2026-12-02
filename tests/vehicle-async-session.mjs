// Run: node tests/vehicle-async-session.mjs
// Isolated in-memory test of the production vehicle state machine; no WebSocket or live save data.
import { SharedVehicles } from "../server/vehicles.js";

async function run(SharedVehicles){
  let count=0;
  const eq=(actual,expected,label)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(label+": "+JSON.stringify(actual)+" != "+JSON.stringify(expected));count++;};
  const db=new Map(),events=[];
  let release;
  const world={
    store:{get:()=>new Promise(resolve=>{release=resolve;}),async put(k,v){db.set(k,JSON.parse(JSON.stringify(v)));}},
    byId:new Map(),members:new Map(),conns:new Set(),rate:()=>true,blocked:()=>false,
    bcastCh(ch,m){events.push({ch,m});},queueP(){},keep(){},log(){},defer(){}
  };
  const cars=new SharedVehicles(world);
  const connect=(id,ch=1)=>{const c={st:{id,ch,cars:true,x:1,z:1},out:[],send(s){this.out.push(JSON.parse(s));}};world.byId.set(id,c);world.conns.add(c);return c;};
  const request=(id)=>({op:"summon",id:"own:"+id+":ray",source:"owned",model:"ray",kind:"car",x:1,z:1,yaw:0,req:"q"});
  const old=connect("a"),pending=cars.handle(old,request("a"));
  const replacement=connect("a");release([]);await pending;
  eq(cars.room(1).cars.size,0,"replaced session cannot spawn after async load");
  eq(old.st.carId,undefined,"old session has no seat");
  eq(events.length,0,"no state broadcast for stale session");
  await cars.handle(old,request("a"));
  eq(old.out.at(-1).reason,"session","stale subsequent request rejected");
  await cars.handle(replacement,request("a"));
  eq(replacement.out.at(-1).ok,1,"replacement can summon");
  const car=cars.car(replacement),rev=car.rev;
  await cars.handle(old,{op:"pose",id:car.id,x:1,z:2,yaw:0,v:2});
  eq(car.rev,rev,"old session cannot mutate pose");
  const traveler=connect("b",2),waiting=cars.handle(traveler,request("b"));
  traveler.st.ch=3;release([]);await waiting;
  eq(cars.room(2).cars.size,0,"channel switch during storage read cannot spawn in old channel");
  eq(traveler.st.carId,undefined,"channel switch leaves player unseated");
  const passenger=connect("c");
  await cars.handle(passenger,{op:"ride",id:car.id});
  eq(car.passengers,["c"],"passenger seated before disconnect");
  await cars.disconnect(replacement);
  eq(car.driver,null,"disconnect releases driver");
  eq(car.passengers,["c"],"disconnect preserves passenger");
  eq(car.v,0,"disconnect stops vehicle");
  eq(replacement.st.carId,null,"disconnect clears local seat");
  eq(db.get("cars:1")[0].passengers,[],"persistent cache never stores passenger identity");
  eq(db.get("cars:1")[0].driver,null,"persistent cache never stores driver identity");
  await cars.handle(passenger,{op:"drive",id:car.id});
  eq(car.driver,"c","remaining passenger can claim empty seat");
  eq(car.passengers,[],"driver not duplicated in passenger list");
  // Sync also waits for the room's first storage read. It must not enable a
  // replaced connection or send the previous channel's snapshot after a switch.
  const staleSync=connect("sync-a",4);staleSync.st.cars=false;
  const syncPending=cars.handle(staleSync,{op:"sync",motion:1});
  const currentSync=connect("sync-a",4);currentSync.st.cars=false;
  release([]);await syncPending;
  eq(staleSync.out.length,0,"replaced sync receives no snapshot");
  eq(staleSync.st.cars,false,"replaced sync cannot enable vehicles");
  eq(staleSync.st.carMotion,undefined,"replaced sync cannot negotiate motion");
  await cars.handle(currentSync,{op:"sync",motion:1});
  eq(currentSync.out.at(-1).op,"sync","replacement receives snapshot");
  eq(currentSync.st.carMotion,true,"replacement negotiates compact motion");
  const legacySync=connect("sync-legacy",4);
  await cars.handle(legacySync,{op:"sync"});
  eq(legacySync.st.carMotion,false,"legacy sync retains full snapshot protocol");
  eq(legacySync.out.at(-1).cars,[],"legacy snapshot retains cars array");
  const switchingSync=connect("sync-b",5);switchingSync.st.cars=false;
  const channelPending=cars.handle(switchingSync,{op:"sync",motion:1});
  switchingSync.st.ch=6;release([]);await channelPending;
  eq(switchingSync.out.length,0,"channel switch receives no previous channel snapshot");
  eq(switchingSync.st.cars,false,"channel switch cannot enable stale subscription");
  const currentPending=cars.handle(switchingSync,{op:"sync",motion:1});
  release([]);await currentPending;
  eq(switchingSync.out.at(-1).op,"sync","new channel can sync normally");
  eq(switchingSync.st.carMotion,true,"new channel negotiates compact motion");
  return count;
}

console.log(`${await run(SharedVehicles)} assertions passed`);
