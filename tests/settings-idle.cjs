// node tests/settings-idle.cjs
// Advance only the modules' 1.5-second maintenance timers. No wall-clock wait or game state.
const vm=require("node:vm"),fs=require("node:fs"),assert=require("node:assert/strict");
function check(reverse){
  let wraps=0,opens=0,lookups=0;
  const noop=()=>{},timers=[],events=new EventTarget();
  const element=()=>({style:{},classList:{toggle:noop,remove:noop},appendChild:noop});
  const world={
    __g:{P:{}},Vitals:{},THREE:{},__rpg:{started:true},
    document:{head:element(),body:element(),createElement:element,
      getElementById(id){if(id==="ui-set")lookups++;return null;}},
    requestAnimationFrame:noop,performance:{now:()=>0},
    addEventListener:events.addEventListener.bind(events),
    setInterval(fn,ms){if(ms===1500)timers.push(fn);},console:{log:noop}
  };
  world.window=world;
  function open(){opens++;events.dispatchEvent(new Event("gwanak:settings"));return 123;}
  let fn=open;
  world.__ui={get openSettings(){return fn;},set openSettings(f){fn=f;wraps++;}};
  vm.createContext(world);
  const files=["cheat.js","orbs.js"];if(reverse)files.reverse();
  for(const f of files)vm.runInContext(fs.readFileSync(require.resolve("../"+f),"utf8"),world,{filename:f});
  events.dispatchEvent(new Event("DOMContentLoaded"));
  const initial=lookups;
  for(let i=0;i<4800;i++)for(const cb of timers)cb();
  const idle=lookups-initial;
  lookups=0;
  let result;try{result=world.__ui.openSettings();}catch(e){result=e.name;}
  const got={wraps,opens,idle,lookups,result};
  console.log(files.join(" + "),got);
  assert.deepEqual(got,{wraps:0,opens:1,idle:0,lookups:2,result:123});
}
check(false);
check(true);
