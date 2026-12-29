// node tests/kit-facade-roof.cjs
// The rooftop boxes change the maximum height, not the height of the wall.
// Build the actual meshes against controlled floor grades and use the shipped layouts.
"use strict";
const assert=require("node:assert/strict");
const zlib=require("node:zlib");
const sites=["97","900","125","126","931","932","933","934"];
async function run(roof,grade=0,old=false){
  const w=await require("./_campus.cjs")({low:true,query:"gfx=low&zs="+sites.join(","),
    roadsSource:"window.Roads={ready:true}"});
  const g=w.__g,T=w.THREE;
  const hoam=x=>x<710?27.4:roof?31.07:30.94;
  const south=(x,z)=>z< -590?hoam(x):x>732?43:40;
  w.Roads.groundHeight=(x,z)=>x>600&&z< -470?south(x,z):(x<100?35.75:85)+grade;
  w.Roads.surfaceH=(x,z)=>x>600&&z< -470?south(x,z):(x<100?33.39:85.19)+grade;
  Object.assign(w,{__isMobile:true,__rpg:{started:true},dispatchEvent(){},addEventListener(){},Event,CustomEvent,
    RoofKit:{own:()=>roof}});
  const B=sites.map(d=>g.B.find(b=>b.dong===d));
  for(const b of B){b.mesh=new T.Mesh();g.scene.add(b.mesh);}
  w.WoodlandTrees.instances=()=>new T.Group();
  for(const f of ["facade-opening.js","sign-lettering.js","facade-instances.js","south-street-exteriors.js","campus-facades-60-149.js"])w._run(f);
  w.FacadeInstances.buildZone=(name,work)=>{while(!work.next().done){}};
  w._run("zone-south.js");
  assert(w.ZoneSouth.ready);
  const tops=B.map(b=>b.top);
  for(const b of B)assert.equal(b.mesh.userData.zoneSouth,b.dong);
  const tasks=[],timers=new Map(),fetch=w.fetch;
  w.__g={...g,B};w.BUILDINGS={ready:true};
  w.fetch=async url=>{
    const r=await fetch(new URL(url).pathname.slice(1));
    if(!old)return r;
    // A cached survey still carries the previous Hoam roof levels.
    const lines=zlib.gunzipSync(await r.arrayBuffer()).toString().split("\n");
    const h=JSON.parse(lines[0]);
    for(const row of h.b){
      if(row[1]==="125")row[4]=4402;
      if(row[1]==="126")row[4]=5297;
    }
    lines[0]=JSON.stringify(h);
    return new Response(zlib.gzipSync(lines.join("\n")));
  };
  w.DecompressionStream=null;
  w.setInterval=(fn,ms)=>{timers.set(ms,fn);return ms;};
  w.clearInterval=id=>timers.delete(id);
  w.BuildQueue={get pending(){return tasks.length+1;},slices(name,step){tasks.push(step);}};
  w.Kit={load:async()=>({n:0}),batch:()=>({rows:[],put(k,x,y,z){this.rows.push([k,x,y,z]);},done(){}})};
  w._run("kit-facade.js");
  await new Promise(resolve=>setImmediate(resolve));
  const F=w.KitFacade;assert(!F.error);
  for(let i=0;i<30;i++){
    timers.get(1000)?.();
    while(tasks.length)assert(tasks.shift()(Infinity));
  }
  assert(F.ready);
  for(const b of B.slice(2)){
    const d=b.dong;
    if(old&&(d==="125"||d==="126")){
      const q=F.waiting().find(t=>t[0]===d);
      assert(q,"old attachments moved onto the new exterior of "+d);
      assert(Math.abs(q[1])>1&&Math.abs(q[1])<3&&Math.abs(q[2]-q[3])<.06);
      continue;
    }
    if(d.startsWith("93"))assert.equal(b.mesh.userData.facadeOutline.length,8);
    const e=F.list.find(v=>v.b===b);
    assert(e,"missing wall survey for "+d);
    assert(e.batch.rows.some(([k])=>k==="fire-inlet"),"missing entrance details "+d);
    assert(e.batch.rows.some(([k])=>k===(d==="125"?"door-steel":"num-plate")));
    for(const [,x,y,z] of e.batch.rows)assert([x,y,z].every(Number.isFinite));
  }
  assert.equal(F.list.length,sites.length-(old?2:0));
  assert.deepEqual(B.map(b=>b.top),tops);
  const signs=B.slice(0,2).map(b=>F.list.find(e=>e.b===b).batch.rows.find(t=>t[0]==="num-plate"));
  return {tops,signs};
}
(async()=>{
  await run(true,0,true);
  const base=await run(false),kit=await run(true),raised=await run(true,.45);
  for(let i=0;i<2;i++){
    assert(Math.abs(base.tops[i]-kit.tops[i]-2.8)<1e-6);
    assert.deepEqual(kit.signs[i],base.signs[i],"roof selection moved a wall plate");
    assert(Math.abs(raised.signs[i][2]-base.signs[i][2]-.45)<1e-6,"real grade change was lost");
  }
  console.log("PASS stable wall plates",kit.signs.map(p=>p[2]));
})().catch(e=>{console.error(e);process.exitCode=1;});
