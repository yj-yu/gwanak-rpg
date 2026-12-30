// node tests/yard-plan.cjs
// A second survey sees only the corrected positions. Export must keep the
// mapping from their original positions, including objects with no placement.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const yard=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const plan=fs.readFileSync(require.resolve("../tools/blender/kit/yard_plan.js"),"utf8");
const data=require("../kit/yard-spots.json");
function section(a,b){
  const i=yard.indexOf(a),j=yard.indexOf(b,i);
  assert(i>=0&&j>i);return yard.slice(i,j);
}
const setup=new Function("QS","plan",`return (async()=>{
  const API={ready:true},ST={moved:0,dropped:0},settle=(x,z)=>[x,z];
  ${section("let FIX=","function settle(")}
  ${section("const J=await plan;","SEA=season();")}
  return {API,seat};
})();`);
// Execute the CLI's write loop with an in-memory .part file, including an
// exception caught inside a later cell (a nonnegative count with an error).
const cli=fs.readFileSync(require.resolve("../tools/blender/kit/yard_plan.cjs"),"utf8");
const start=cli.indexOf("  const pack="),end=cli.indexOf("\n  }catch(e)",start);
assert(start>=0&&end>start);
const publish=new Function("YardPlan","p","fs","OUT","L","console",`return (async()=>{
 ${cli.slice(start,end)}
})();`);
async function checkWrite(P,ok){
 const files={out:"unchanged"};
 const disk={writeFileSync(k,v){files[k]=v;},renameSync(a,b){files[b]=files[a];delete files[a];}};
 const page={evaluate:fn=>fn(),waitForTimeout:()=>{}};
 const job=publish(P,page,disk,"out",()=>{},{log(){}});
 if(ok){
   await job;assert.deepEqual(JSON.parse(files.out),P.out());assert(!("out.part" in files));
 }else{
   await assert.rejects(job);assert.equal(files.out,"unchanged");
 }
}
async function make(doc,logged=true){
  const {API,seat}=await setup(new URLSearchParams(logged?"yardlog=1":""),Promise.resolve(doc));
  const scope={__g:{B:[],D:{a:[]}},KitYard:API,Roads:{}};
  new Function("THREE","window",plan)(T,scope);
  return {Y:API,P:scope.YardPlan,seat};
}
(async()=>{
 const fix={...data.fix,"1.0,2.0":[3,5],"2.0,3.0":0};
 const {Y,P,seat}=await make({fix});
 assert.deepEqual(seat(1,2,1),[3,5]);assert.equal(seat(2,3,1),null);
 assert.equal(Y.log.seat.get("3.0,5.0"),"1.0,2.0");
 assert.equal(await P.run(),0);
 const first=P.out();
 assert.equal(Object.keys(first.fix).length,Object.keys(fix).length,"valid moves and drops survive a clean survey");
 assert.deepEqual(first.fix,fix);
 first.fix["1.0,2.0"][0]=7;
 P.fix["2.0,3.0"]=[1,6];
 assert.deepEqual(seat(1,2,1),[3,5]);assert.equal(seat(2,3,1),null);
 await P.run();assert.deepEqual(P.out().fix,fix);
 const empty=await make({v:1,items:[],fix:{}});
 await empty.P.run();assert.deepEqual(empty.P.out().fix,{});
 const missing=await make(null);
 await assert.rejects(missing.P.run(),/yard-spots/);
 const regular=await make({fix},false);
 assert.equal(regular.Y.log,undefined);assert.deepEqual(regular.seat(1,2,1),[3,5]);
 await assert.rejects(regular.P.run(),/yardlog/);
 const result={...P,fin:1,items:undefined,out:()=>({v:1,items:[["bench",3,5,0]],fix})};
 await checkWrite(result,true);
 await checkWrite({...result,fin:-1,error:"source unavailable"},false);
 await checkWrite({...result,error:"cell failed"},false);
 await checkWrite({...result,stop:true},false);
 console.log("yard plan retains surveyed moves and omissions without editing the input");
})().catch(e=>{console.error(e);process.exitCode=1;});
