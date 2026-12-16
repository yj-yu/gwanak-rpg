// node tests/floor-transfer.cjs
// Deterministic network races: no renderer, no live server.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const requested=[],opened=[],notes=[],main="gw-kwanjeong",garden="gw-studygarden";
let current=main;
const document={
  currentScript:{src:"https://game.local/indoor-access.js?v=123abc"},
  createElement:()=>({remove(){}}),head:{appendChild:s=>requested.push(s)}
};
const Rooms={defs:{[main]:{id:main,dong:"62-1"}},state:()=>({room:current}),
  note:t=>notes.push(t),open(id){opened.push(id);current=id;return true;}};
const win={document,URLSearchParams,location:{search:""},Rooms,addEventListener(){},console:{warn(){}}};
win.window=win;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../indoor-access.js"),"utf8"),win);
const {goFloor}=win.IndoorAccess;
(async()=>{
  assert.equal(await goFloor(main,"gw-admin"),false);
  assert.equal(await goFloor(garden,main),false);
  assert.equal(await goFloor(main,"gw-moalight"),false);
  assert.equal(requested.length,0);
  const broken=goFloor(main,garden);
  assert.equal(requested[0].src,"room-studygarden.js?v=123abc");
  requested[0].onerror();
  assert.equal(await broken,false);
  assert.equal(current,main);assert.ok(notes.at(-1).includes("다시"));
  // Leave while waiting for a retry. The newly downloaded definition can be
  // used on the next visit, but the room must not reopen on its own.
  const stale=goFloor(main,garden);
  current=null;
  Rooms.defs[garden]={id:garden,dong:"62-1"};
  requested[1].onload();
  assert.equal(await stale,false);
  assert.equal(opened.length,0);
  current=main;
  const first=goFloor(main,garden),second=goFloor(main,garden);
  assert.equal(await first,false);assert.equal(await second,true);
  assert.deepEqual(opened,[garden]);assert.equal(requested.length,2);
  console.log("PASS: floor constraints, cache versions, retry, exit during load, double tap");
})().catch(e=>{console.error(e);process.exitCode=1;});
