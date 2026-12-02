// Execute the real battle-session functions with a deterministic DOM/timer fixture.
const fs=require("node:fs");
const assert=require("node:assert/strict");
async function suite(source,assert){
 const part=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i);if(i<0||j<i)throw Error("fixture anchor missing: "+a);return source.slice(i,j)};
 const boot=new Function("document","window","setTimeout","clearTimeout","console",part("let BT=null","function bars()")+part("function endBattle","function milestones()")+part("function act(i)","const menuLabels=")+`
 const E=String,$=()=>null,now=()=>0,addBtn=()=>{},openDex=()=>{},S={freq:0};let tgt=null,walk=0,cd=0;
 return {start(){BT={keys:[],busy:false,done:false,cam:{},m:{w:{}}};el=document.root;el.hidden=false;return BT;},menu,act,close,endBattle,wait,run,get advance(){return advance},get battle(){return BT},set fast(v){fast=v}};
 `);
 const make=()=>{let id=0;const timers=new Map(),warnings=[];const box={classList:{add(){},remove(){}},appendChild(){}};
 const document={root:{querySelector:()=>box},body:{classList:{remove(){}}},createElement:()=>({click(){if(!this.disabled)this.onclick({preventDefault(){}})}})};
 const api=boot(document,{},f=>{timers.set(++id,f);return id},i=>timers.delete(i),{warn(...a){warnings.push(a)}});return {api,timers,warnings}};
 const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve()};
 const cases=[
 ["stale button in same battle",async()=>{const {api}=make();let n=0;const b=api.start();api.menu([["old",()=>n++]]);const old=b.keys[0];api.menu([["new",()=>n+=10]]);old.click();await flush();assert.equal(n,0);api.act(0);await flush();assert.equal(n,10)}],
 ["stale button across battles",async()=>{const {api}=make();let n=0;const b=api.start();api.menu([["old",()=>n++]]);const old=b.keys[0];api.close();api.start();api.menu([["new",()=>n+=10]]);old.click();await flush();assert.equal(n,0)}],
 ["same-tick duplicate inputs",async()=>{const {api}=make();let n=0;api.start();api.menu([["hit",()=>n++]]);api.act(0);api.act(0);await flush();assert.equal(n,1);api.act(0);await flush();assert.equal(n,2)}],
 ["queued action after closing and restarting",async()=>{const {api}=make();let n=0;api.start();api.menu([["hit",()=>n++]]);api.act(0);api.close();api.start();await flush();assert.equal(n,0)}],
 ["queued action after rendering another menu",async()=>{const {api}=make();let n=0;api.start();api.menu([["hit",()=>n++]]);api.act(0);api.menu([["other",()=>n+=10]]);await flush();assert.equal(n,0)}],
 ["old timer cannot clear new battle advance",async()=>{const {api,timers}=make();let n=0;api.start();api.run(async()=>{await api.wait(100);n++})();await flush();const old=[...timers.values()][0];api.close();api.start();api.run(async()=>{await api.wait(100);n+=10})();await flush();const next=api.advance;old();await flush();assert.equal(n,0);assert.equal(api.advance,next);next();await flush();assert.equal(n,10);assert.equal(timers.size,0)}],
 ["finish aborts pending animation",async()=>{const {api,timers}=make();let n=0;api.start();api.run(async()=>{await api.wait(100);n++})();await flush();const old=[...timers.values()][0];api.endBattle("flee");old();await flush();assert.equal(n,0);assert.equal(timers.size,0);assert.equal(api.battle.done,"flee")}],
 ["normal fast animation and disabled item",async()=>{const {api,warnings}=make();let n=0;api.start();api.fast=true;api.menu([["disabled",()=>n++,null,true],["hit",async()=>{await api.wait(100);n+=10}]]);assert.equal(api.act(0),false);api.act(1);await flush();assert.equal(n,10);assert.equal(warnings.length,0)}],
 ["valid result action closes battle",async()=>{const {api}=make();api.start();api.endBattle("flee");assert.equal(api.act(0),true);await flush();assert.equal(api.battle,null)}]
 ];
 const failures=[];for(const [name,fn] of cases){try{await fn()}catch(e){failures.push(name+": "+e.message)}}return {total:cases.length,failures};
}
suite(fs.readFileSync("wild.js","utf8"),assert).then(r=>{for(const f of r.failures)console.error(f);console.log((r.total-r.failures.length)+"/"+r.total+" wild session regressions passed");if(r.failures.length)process.exitCode=1;}).catch(e=>{console.error(e);process.exitCode=1;});
