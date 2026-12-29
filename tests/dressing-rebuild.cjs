// node tests/dressing-rebuild.cjs
// Real dressing loader and zone generator. Deliver the kit, index and
// queued slices in controlled order, without a network or wall-clock delay.
"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),T=require("../three.min.js");
const source=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const flush=()=>new Promise(done=>setImmediate(done));
const deferred=()=>{let ok,fail;const promise=new Promise((a,b)=>{ok=a;fail=b;});return {ok,fail,promise};};
const green=require("../dressing/z01.json").kit.green,data={kit:{green}};
const expected=Object.entries(green).flatMap(([sp,rows])=>rows.map(([x,z])=>[sp,x/10,1,z/10]));
assert(expected.length);
const response=value=>({ok:true,json:async()=>value});
async function game(){
  const forest=deferred(),jobs=[],requests=[],shrubs=[];
  let tick;
  const w={THREE:T,performance,URLSearchParams,location:{search:"?gfx=low"},
    document:{body:{dataset:{season:"spring"}},createElement:()=>({getContext:()=>({
      clearRect(){},drawImage(){},getImageData:(x,y,a,b)=>({data:new Uint8ClampedArray(a*b*4)})})})},
    Image:class{set src(v){this.onload();}},
    setTimeout(fn){queueMicrotask(fn);},setInterval(fn){tick=fn;return 1;},
    BuildQueue:{slices(name,advance){jobs.push({name,advance});}},
    Kit:{},KitNature:{loaded:forest.promise,group:()=>({remove(){},bush:(sp,x,y,z)=>shrubs.push([sp,x,y,z])})},
    Roads:{ready:true,isRoad:()=>false,blocked:()=>false},
    WoodlandTrees:{geometry:()=>new T.BoxGeometry(),material:()=>new T.MeshLambertMaterial()},
    __g:{B:[],D:{a:[],r:[]},scene:new T.Scene(),campusTrees:{},hAt:()=>1,buildingAt:()=>null,
      camera:new T.PerspectiveCamera(),renderer:{capabilities:{isWebGL2:true}}},
    fetch(url){const d=deferred();requests.push({url,...d});return d.promise;}
  };
  w.window=w;
  vm.runInNewContext(source,w,{filename:"campus-dressing.js"});await flush();
  const c=w.CampusDressing;
  function take(name){
    assert(!c.error&&!c.stats.error,c.error||c.stats.error);
    const job=jobs.shift();assert.equal(job?.name,"DRESS-"+name);return job.advance;
  }
  async function load(){
    const req=requests.shift();assert.equal(req?.url,"dressing/index.json");
    req.ok(response({zones:["a","b"].map(id=>({id,f:id+".json",bb:[-4,-4,4,4]}))}));
    await flush();assert(c.ready&&!c.error&&!c.stats.error,c.error||c.stats.error);
  }
  return {c,take,requests,shrubs,load,tick:()=>tick(),arrive:async()=>{forest.ok(true);await flush();}};
}
(async()=>{
  for(const when of ["masks","index"]){
    const g=await game();
    if(when==="masks")await g.arrive();
    g.take("masks")(Infinity);await flush();
    if(when==="index")await g.arrive();
    await g.load();
    assert.equal(g.requests.length,1);g.requests.shift().ok(response(data));await flush();
    g.take("a")(Infinity);
    assert.equal(g.c.zones[0].state,"ready",g.c.stats.error);
    assert.deepEqual(g.shrubs,expected,"late shrub during "+when);
    assert.equal(g.c.stats.survey,expected.length);
  }
  console.log("PASS late foliage during placement masks and zone index");
})().catch(e=>{console.error(e);process.exitCode=1;});
