// Replay the forecast and the current landmark weather hook without a GPU or a save.
// LensDrops was removed. The Engineering Falls spray still depends on late startup sync.
const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function replay(hour, season="spring") {
  let now = 0;
  const timers = [], weather = [], classes = new Set();
  const element = () => ({style:{}, children:[], appendChild(child){this.children.push(child);}});
  const body = element();
  body.dataset = {season};
  body.classList = {
    contains: name => classes.has(name),
    toggle(name, on){if(on) classes.add(name); else classes.delete(name);}
  };
  const bus = new EventTarget();
  bus.addEventListener("gwanak:weather", e => weather.push(e.detail));
  const ctx = vm.createContext({
    document:{body, head:element(), createElement:element, getElementById:()=>null},
    location:{search:""}, URLSearchParams, CustomEvent,
    addEventListener:bus.addEventListener.bind(bus), dispatchEvent:bus.dispatchEvent.bind(bus),
    localStorage:{getItem:()=>null,setItem(){}}, matchMedia:()=>({matches:true}),
    performance:{now:()=>now}, innerHeight:720, innerWidth:390,
    setTimeout:(fn,ms)=>timers.push({at:now+ms,fn}), requestAnimationFrame:fn=>fn(now),
    console:{warn(...args){throw new Error(args.join(" "));}}
  });
  ctx.window = ctx;
  function load(file) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),ctx,{filename:file});
  }
  load("npc-mind.js");
  // With two peers the game's seeded daily forecast runs from 13:00 to 16:00.
  const npcs = [0,1].map(id=>({id,name:"NPC "+id,arch:"staff",sched:[]}));
  const game = {npcs, dayIdx:()=>0, hourOf:()=>hour, wday:()=>0, P:{quests:[]},
    get t(){return hour*60;}, post(){},markSide(){}};
  function advance(ms) {
    const until = now+ms;
    while(timers.length) {
      timers.sort((a,b)=>a.at-b.at);
      if(timers[0].at>until) break;
      const task = timers.shift();
      now = task.at; task.fn();
    }
    now = until;
  }
  // Reuse the shipped initialization, event listener and spray decision. The
  // small stand-in stream records visibility without constructing the campus.
  function loadFalls(){
    const src=fs.readFileSync(path.join(__dirname,"..","landmarks.js"),"utf8");
    const hook=src.slice(src.indexOf("let SEA=null,WXk="),src.indexOf("function monthSeason("));
    const from=src.indexOf("const raining=WXrain||");
    const logic=src.slice(from,src.indexOf("const ok=!raining",from));
    assert(hook.includes("gwanak:weather")&&logic.includes("FALL_ST.fallSpray.visible"));
    return vm.runInContext("(()=>{"+hook+
      "const FALL_ST={stream:{scale:{}},fallSpray:{},impact:{}};return ()=>{SEA=document.body.dataset.season;"+
      logic+"return [WXrain,FALL_ST.fallSpray.visible,FALL_ST.stream.scale.z];};})()",ctx);
  }
  return {ctx,body,weather,advance,loadFalls,init:()=>ctx.RPG.init(game),
    minute(at){hour=at;ctx.RPG.minute(Math.floor(game.t));}};
}

test("starting during scheduled rain notifies an already loaded landmark once",()=>{
  const r=replay(14), read=r.loadFalls();
  r.init();
  assert.deepEqual([r.ctx.Mind.W.rain.h0,r.ctx.Mind.W.rain.h1],[13,16]);
  r.minute(14.1);r.advance(2000);
  assert.deepEqual(r.weather.map(e=>e.rain),[true]);
  assert(r.body.classList.contains("mind-rain"));
  assert.deepEqual([...read()],[true,true,1]);
});

test("a landmark loaded after the weather event catches up and dries at the end",()=>{
  const r=replay(11);
  r.init();r.ctx.Mind.trigger("rain");r.minute(11.1);
  assert.equal(r.weather.at(-1).rain,true);
  const read=r.loadFalls();r.advance(2000);
  assert.deepEqual([...read()],[true,true,1]);
  r.minute(13);r.advance(6000);
  assert.equal(r.weather.at(-1).rain,false);
  assert(!r.body.classList.contains("mind-rain"));
  assert.deepEqual([...read()],[false,false,.31]);
});

test("future rain and winter precipitation do not trigger spray",()=>{
  const r=replay(11);r.init();const read=r.loadFalls();r.advance(2000);
  assert.deepEqual([...read()],[false,false,.31]);
  r.body.dataset.season="winter";
  r.minute(14);r.advance(2000);
  assert.equal(r.weather.at(-1).rain,true);
  assert.deepEqual([...read()],[true,false,.21]);
});
