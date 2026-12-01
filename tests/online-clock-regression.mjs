// Offline regression test: node tests/online-clock-regression.mjs
// Executes the actual client clock and speed-control blocks with a minimal DOM/time harness.
// The server advertisement is a source-contract check, not a WebSocket integration test.
import { readFileSync } from "node:fs";
function suite(net,index,server){
  let count=0;
  const check=(condition,label)=>{if(!condition)throw Error(label);count++;};
  function section(src,start,end){const a=src.indexOf(start),b=src.indexOf(end,a+start.length);if(a<0||b<0)throw Error("Missing source boundary: "+start+" / "+end);return src.slice(a,b);}
  const speed=section(index,"const SPEEDS=","const joy=");
  const clock=section(net,"let skew = 0;","function defaultSched(");
  const factory=new Function("window","$","IL","Date",`
    "use strict";
    let speed=8, t=100, steps=[];
    const TSCALE=10, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), toast=()=>{};
    const G={get speed(){return speed},get t(){return t},set t(v){t=v},setSpeed,simStep(d,fast,travel){steps.push([d,fast,travel]);t+=d;}};
    ${speed}
    ${clock}
    return {G,clockStart,clockSync,worldMin,steps,setSkew:v=>{skew=v}};
  `);
  const window={}, elements={};
  const $=k=>elements[k]??=( {classList:{toggle(){}},disabled:false} );
  let now=100*10000;
  const {G,clockStart,clockSync,worldMin,steps,setSkew}=factory(window,$,{L:s=>s},{now:()=>now});
  G.setSpeed(4);check(G.speed===4,"Single-player speed remains adjustable");
  clockStart();check(G.speed===1,"Online clock initializes at 1x");
  check(["sp0","spDn","spv","spUp"].every(k=>$(k).disabled),"Online speed buttons disabled");
  for(const v of [0,.25,.5,2,4,8,16,32,60])G.setSpeed(v);
  check(G.speed===1,"Programmatic pause and speed changes rejected online");
  for(const k of ["sp0","spDn","spv","spUp"])$(k).onclick();
  check(G.speed===1,"Online UI clicks cannot change speed");
  check(Object.isSealed(window.__mclock)&&["ms","speed","night","solo","x","boost"].every(k=>Object.getOwnPropertyDescriptor(window.__mclock,k).writable===false),"Clock settings immutable");
  check(window.__mclock.ms===10000&&window.__mclock.x===1&&window.__mclock.boost(1)===1&&!window.__mclock.night&&!window.__mclock.solo,"No night or solo acceleration");
  const lock=window.__mclock;clockStart();check(window.__mclock===lock,"Repeated start is idempotent");
  now+=10000;clockSync();check(G.t===101&&steps.length===1&&steps[0][0]===1&&steps[0][1]===true&&steps[0][2]===0,"One real ten-second interval advances one game minute without extra travel");
  setSkew(20000);check(worldMin()===103,"Server clock offset respected");clockSync();check(G.t===103,"Clock catches up after offset");
  setSkew(0);G.t=1439;now=1441*10000;clockSync();check(G.t===1441,"Midnight forward rollover");
  G.t=1441;now=1439*10000;clockSync();check(G.t===1439,"Midnight backward correction");
  G.t=100;now=160*10000;const before=steps.length;clockSync();check(G.t===160&&steps.length===before,"Large correction does not simulate a large travel jump");
  check(/\bconst CLOCK_MS\s*=\s*10000\b/.test(server)&&/\bclock:\s*\{\s*ms:\s*CLOCK_MS\s*\}/.test(server),"Server source advertises matching clock interval");
  return count;
}
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const count = suite(read("net.js"), read("index.html"), read("server/world.js"));
console.log("PASS: " + count + " online-clock regression checks");
