// node tests/floor-transfer.cjs
// Deterministic network races: no renderer, no live server.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
const requested=[],opened=[],notes=[],main="gw-kwanjeong",garden="gw-studygarden";
let current=main;
const document={
  currentScript:{src:"https://game.local/indoor-access.js?v=123abc"},
  createElement:()=>({remove(){}}),head:{appendChild:s=>{if(/^(rooms-look|room-arts)\.js/.test(s.src))queueMicrotask(()=>s.onload());else requested.push(s);}}// 여러 방이 같이 쓰는 도구는 바로 받은 것으로 친다
 
};
const Rooms={defs:{[main]:{id:main,dong:"62-1"}},state:()=>({room:current}),prepare:async d=>d,
  note:t=>notes.push(t),open(id){opened.push(id);current=id;return true;},visit(d){return this.open(d.id);}};
const win={document,URLSearchParams,location:{search:""},Rooms,addEventListener(){},console:{warn(...a){process.env.V&&console.log("WARN",...a);}}};
win.window=win;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../indoor-access.js"),"utf8"),win);
const {goFloor}=win.IndoorAccess,settle=()=>new Promise(r=>setImmediate(r));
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
  // All alternative floor buttons and deep links agree on the builder.
  for(const [dong,base,alt,floor] of [
    ["920","agorium","dain",-1],["72","law","lawstacks",3],["303","haedong","council",3],
    ["49","design","printroom",2],["71-2","pool","poolview",4],["74","studio","woosuk",2],["46","observatory","dome",2],["301","slab","seminar",4],["109","jahayeon","staffdining",3],["67","dure","rehearsal",3],
    ["151","moa","moalight",3],["62-1","kwanjeong","studygarden",2]
  ]){
    const b={dong},buttons=[];
    win.IndoorAccess.offer(b,(_label,_fn,_primary,key)=>buttons.push(key));
    const direct=["indoor-visit","indoor-"+floor+"f"];
    if(dong==="151")direct.push("indoor-1f");
    if(dong==="62-1"){
      direct.splice(1,0,"indoor-1f");direct.push("indoor-5f");
      // Two walking entrances share an interior. Picking the lower one
      // must not cause a separate fetch or open the reading hall.
      Rooms.defs["gw-maru"]={id:"gw-maru",dong};
      const seen=requested.length;
      assert.equal((await win.IndoorAccess.prepare(b,1)).id,"gw-maru");
      assert.equal(requested.length,seen);
    }
    assert.deepEqual(buttons,direct);
    const n=requested.length;
    const dest=win.IndoorAccess.prepare(b,String(floor));
    await settle();
    if(dong!=="62-1"){
      assert.equal(requested[n].src,"room-"+base+".js?v=123abc");
      Rooms.defs["gw-"+base]={dong,id:"gw-"+base};
      Rooms.defs["gw-"+alt]={dong,id:"gw-"+alt};
      requested[n].onload();
      assert.equal((await win.IndoorAccess.prepare(b)).id,"gw-"+base);
    }
    current=(await dest).id;
    assert.equal(current,"gw-"+alt);
    const back=goFloor(current,"gw-"+base);
    if(dong==="62-1"){
      assert.deepEqual(requested.slice(n).map(s=>s.src),["room-kwanjeong.js?v=123abc","kwanjeong-vista.js?v=123abc"]);
      requested.slice(n).forEach(s=>s.onload());
    }
    assert(await back);
    assert.equal(current,"gw-"+base);
    assert(await goFloor(current,"gw-"+alt));
    assert.equal(current,"gw-"+alt);
    assert.equal(requested.length,n+(dong==="62-1"?2:1));
    if(dong==="151"){
      const id="gw-moalobby",lift={x:8.51,z:-3.98},stairs={x:-5.55,z:7.05},origin={x:8.17,z:-4.78};
      const entry=Rooms.defs[id]={id,dong,spawn:origin,liftSpawn:lift,stairsFrom:{"gw-moa":stairs}};
      assert.equal(await win.IndoorAccess.prepare(b,1),entry);
      let at;const plain=Rooms.visit;
      Rooms.visit=def=>{current=def.id;at=def.spawn;return true;};
      assert.equal(await goFloor("gw-moa",id,"stairs"),false); // stale
      assert(await goFloor(current,id));assert.equal(at,lift);
      assert(await goFloor(id,"gw-moa"));
      assert(await goFloor("gw-moa",id,"stairs"));assert.equal(at,stairs);
      assert(await goFloor(id,"gw-moa"));
      assert(await goFloor("gw-moa",id));assert.equal(at,lift);
      assert.equal(entry.spawn,origin);
      assert.equal(requested.length,n+1);
      Rooms.visit=plain;
    }
    if(dong==="62-1"){
      const start=requested.length,roof="gw-roofwalk";
      // In the standalone preview, the footprint script hasn't run yet.
      // During a normal campus visit, the shared script is already available.
      const up=goFloor(current,roof);
      assert.equal(requested[start].src,"building-geometry.js?v=123abc");
      win.BuildingGeometry={};requested[start].onload();
      await new Promise(resolve=>setImmediate(resolve));
      assert.equal(requested[start+1].src,"room-roofwalk.js?v=123abc");
      Rooms.defs[roof]={id:roof,dong};requested[start+1].onload();
      assert(await up);assert.equal(current,roof);
      assert.equal((await win.IndoorAccess.prepare(b,"5")).id,roof);
      for(const target of [main,"gw-maru",garden]){
        assert(await goFloor(roof,target));
        assert.equal(current,target);
        assert(await goFloor(target,roof));
        assert.equal(current,roof);
      }
      assert.equal(requested.length,start+2);
    }
  }
  // A level public passage joins two distinct lift groups. It only
  // opens from a real entrance and cannot bypass a stale visit check.
  {
    const archive="gw-heritage",stack="gw-library",maru="gw-maru",buttons=[],n=requested.length;
    const {crossLibrary}=win.IndoorAccess;
    win.IndoorAccess.offer({dong:"62"},(_label,_fn,_primary,key)=>buttons.push(key));
    assert.deepEqual(buttons,["indoor-visit","indoor-1f","indoor-4f"]);
    current=garden;
    assert.equal(await crossLibrary(maru),false);
    assert.equal(await goFloor(garden,archive),false);
    for(const from of [main,"gw-roofwalk",stack,"gw-agorium"]){
      current=from;assert.equal(await crossLibrary(from),false);
    }
    assert.equal(requested.length,n);
    current=maru;
    const stale=crossLibrary(maru);
    assert.equal(requested[n].src,"room-heritage.js?v=123abc");
    current=null;
    const dest=Rooms.defs[archive]={id:archive,dong:"62",passageSpawn:{x:0,z:-4.54}};
    requested[n].onload();assert.equal(await stale,false);assert.equal(current,null);
    assert.equal(await win.IndoorAccess.prepare({dong:"62"},4),dest);
    Rooms.defs[garden].passageSpawn={x:-56.65,z:6.75};
    Rooms.visit=(def,b)=>{
      assert.equal(b,null);
      if(def.passageFrom){// 연결 통로로 건너올 때만. 승강기는 원래 정의 그대로 연다
        assert.equal(def.passageFrom,current);
        assert.equal(def.spawn,Rooms.defs[def.id].passageSpawn);
        assert.equal(Rooms.defs[def.id].spawn,undefined);
      }
      current=def.id;return true;
    };
    current=maru;
    dest.dong="63";assert.equal(await crossLibrary(maru),false);dest.dong="62";
    for(const from of [maru,garden]){
      current=from;
      const a=crossLibrary(from),b=crossLibrary(from);
      assert.equal(await a,false);assert.equal(await b,true);assert.equal(current,archive);
      assert.equal(await goFloor(current,garden),false);
      assert.equal(await crossLibrary(archive),true);assert.equal(current,garden);
    }
    current=archive;
    const read=goFloor(archive,stack);await settle();
    assert.equal(requested[n+1].src,"room-library.js?v=123abc");
    Rooms.defs[stack]={id:stack,dong:"62"};requested[n+1].onload();
    assert(await read);assert.equal(current,stack);
    assert(await goFloor(stack,archive));assert.equal(current,archive);
    assert.equal(requested.length,n+2);
    const media="gw-mediahall";
    current=stack;
    const watch=goFloor(stack,media);await settle();
    assert.equal(requested[n+2].src,"room-mediahall.js?v=123abc");
    Rooms.defs[media]={id:media,dong:"62"};requested[n+2].onload();
    assert(await watch);assert.equal(current,media);
    assert.equal(await crossLibrary(media),false);
    assert.equal(await goFloor(media,maru),false);
    assert.equal(await win.IndoorAccess.prepare({dong:"62"},1),Rooms.defs[media]);
    for(const dest of [archive,stack]){
      assert(await goFloor(media,dest));assert.equal(current,dest);
      assert(await goFloor(dest,media));assert.equal(current,media);
    }
    assert.equal(requested.length,n+3);
  }
  // Three floors share one lazy script. Test each directed journey,
  // including upper-to-upper, and reject cross-building and no-op requests.
  for(const [dong,rooms,levels] of [
    ["75-1",["lookout","foodcourt","duremidam"],[3,4,5]],
    ["21",["pharmacy","exchange","balance"],[1,3,4]]
  ]){
    const b={dong},buttons=[],n=requested.length,stops=rooms.map(k=>"gw-"+k);
    win.IndoorAccess.offer(b,(_label,_fn,_primary,key)=>buttons.push(key));
    assert.deepEqual(buttons,["indoor-visit",...levels.slice(1).map(f=>"indoor-"+f+"f")]);
    const top=win.IndoorAccess.prepare(b,String(levels[2]));await settle();
    assert.equal(requested[n].src,"room-"+rooms[0]+".js?v=123abc");
    for(const id of stops)Rooms.defs[id]={id,dong:b.dong};
    requested[n].onload();
    assert.equal((await top).id,stops[2]);
    for(const [i,id] of stops.entries()){
      assert.equal((await win.IndoorAccess.prepare(b,levels[i])).id,id);
      for(const to of [...stops,main]){
        current=id;
        const allowed=to!==id&&to!==main;
        assert.equal(await goFloor(id,to),allowed);
        assert.equal(current,allowed?to:id);
      }
    }
    assert.equal(requested.length,n+1);
  }
  // Leaving while a private lift landing or passage is being assembled
  // has to release the unused scene. No shared script needs reloading.
  current=garden;
  const discarded=[];
  Rooms.discard=d=>discarded.push(d);
  let resume,started;
  Rooms.prepare=async d=>{
    started=d;
    await new Promise(ok=>{resume=ok;});
    return d;
  };
  Rooms.defs[main].liftSpawn={x:1,z:3};
  for(const jump of [()=>goFloor(garden,main),()=>win.IndoorAccess.crossLibrary(garden)]){
    current=garden;started=null;
    const before=discarded.length,attempt=jump();
    await settle();
    assert(started&&started!==Rooms.defs[started.id]);
    current=null;resume();
    assert.equal(await attempt,false);
    assert.equal(discarded.length,before+1,"unused private destination left alive");
    assert.equal(discarded.at(-1),started);
    assert.equal(current,null);
  }
  console.log("PASS: floor constraints, cache versions, retry, exit during load, double tap");
})().catch(e=>{console.error(e);process.exitCode=1;});
