// Run: node tests/rover-512-reward-server.mjs
// Test real World save/login using the same bundle shape as net.js; no production account.
import assert from "node:assert/strict";
import { World } from "../server/world.js";
const db=new Map();
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
const store={async get(k){return clone(db.get(k));},async put(k,v){db.set(k,clone(v));},async list(p){return [...db].filter(([k,v])=>k.startsWith(p)&&v!=null).map(([k,v])=>[k,clone(v)]);},async del(k){db.delete(k);}};
const w=new World(store,{});
function connect(){const c={inbox:[],send:s=>c.inbox.push(JSON.parse(s)),close(){w.close(c);}};w.open(c);return c;}
const msg=(c,o)=>w.message(c,JSON.stringify(o));
const last=(c,t)=>c.inbox.findLast(m=>m.t===t);
const a=connect();
await msg(a,{t:"hello"});
await msg(a,{t:"create",name:"Rover tester",pin:"7391",role:"grad"});
const created=last(a,"created");
assert.ok(created?.you?.sid);
const garage={v:2,sel:"rover",roverReward:true,own:{rover:{at:7,km:1.5,paid:0,hp:93},ray:{at:2,km:23,paid:470000,hp:60}}};
const bundle={kind:"bundle",v:1,at:Date.now(),dev:"rover-test-a",rpg:{ext:{vehicles:garage}},ls:{},lsFull:true};
await msg(a,{t:"save",blob:JSON.stringify(bundle),base:0});
const saved=last(a,"saved");
assert.ok(saved?.at>0,"server acknowledges reward save");
a.close();
const b=connect();
await msg(b,{t:"hello"});
await msg(b,{t:"login",sid:created.you.sid,pin:"7391"});
const login=last(b,"login");
assert.ok(login?.you?.save,"new session gets save");
assert.equal(login.you.saveAt,saved.at);
assert.deepEqual(JSON.parse(login.you.save).rpg.ext.vehicles,garage);
const stale={...bundle,rpg:{ext:{vehicles:{v:1,sel:"ray",own:{ray:garage.own.ray}}}}};
await msg(b,{t:"save",blob:JSON.stringify(stale),base:0});
assert.equal(last(b,"conflict")?.saveAt,saved.at,"old device cannot remove claim");
assert.deepEqual(JSON.parse((await store.get("s:"+created.you.id)).s).rpg.ext.vehicles,garage);
b.close();
console.log("PASS: R-01 server save, fresh login, old-device conflict, garage round trip");
