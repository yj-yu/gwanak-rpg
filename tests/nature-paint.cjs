// node tests/nature-paint.cjs
// Use the actual model table and batch implementation without a graphics driver.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict");
const T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const bytes=z.gunzipSync(fs.readFileSync(require.resolve("../kit/green.kit.gz")));
async function family(){
  const gl={isContextLost:()=>false,getExtension:()=>null};
  const renderer={capabilities:{isWebGL2:true},domElement:new EventTarget(),getContext:()=>gl};
  // Atlas images use the DOM. This test exercises the model tables only.
  const three={...T,TextureLoader:class {load(){return new T.Texture();}}};
  const w={THREE:three,__g:{renderer,camera:new T.PerspectiveCamera(),scene:new T.Scene()}};
  const noop=()=>{};
  new Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",code)(
    w,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,
    async()=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}));
  const f=await w.Kit.load("green");assert(f);
  return {w,f};
}

const source=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const end=source.indexOf("(function wait(n)");assert(end>0);
// Both painters consume the shared result immediately. Keep the exact
// hedge height, bloom and winter thresholds and the packed RGB values.
{
  const frag=source.slice(source.indexOf("const h32="),source.indexOf("const ROCKS="));
  const {look,hedgeLook}=Function("API",frag+";return {look,hedgeLook};")({});
  const first=look("boxwood",0,.2,.4);
  for(const [args,id,c] of [
    [["boxwood",0,.2,.4,.82],"hedge-box-a",10142044],
    [["boxwood",0,.2,.4,.82001],"hedge-leaf-a",10142044],
    [["yew",3,.6,.7,1.2],"hedge-box-b",5930315],
    [["privet",3,.2,.8,.4],"hedge-bare",12034704],
    [["azalea",0,.67,.2],"azalea-bloom",16752851],
    [["azalea",0,.68,.2],"azalea",11524701],
    [["forsythia",0,.3,.9],"azalea-bloom",16774455],
    [["wild",3,.1,.1],"shrub-bare",10982531]
  ]){
    const result=(args.length===5?hedgeLook:look)(...args);
    assert.equal(result,first,"no new pair per plant");
    assert.deepEqual(result,{id,c});
  }
}
async function garden(reference){
  const {w,f}=await family();
  const Kit=w.Kit;
  if(reference)f.tintIfSame=undefined;
  Function("window","Kit","location","addEventListener","requestAnimationFrame",source.slice(0,end)+`
    API.live=true;R={groundHeight:()=>1};season=0;
    API.turn=s=>{season=s;repaintAll();while(left()){const q=fast.length?fast:slow;for(const _ of q.shift()){}}};
  })();`)(w,Kit,{search:""},()=>{},()=>1);
  const api=w.KitNature,g=api.group("dressing");
  for(let i=0;i<128;i++){
    g.bush(["boxwood","wild","burning","azalea"][i%4],i%30,1,i%17,{yaw:.4,t:(i%7)/7});
    g.hedge(i%2?"euonymus":"privet",i%80,2,4,.5,1.2,1,.4,{pitch:.12});
  }
  let writes=0,sent=0;
  const write=f.write,mark=f.dirty.push;
  f.write=function(...a){writes++;return write.apply(this,a);};
  f.dirty.push=function(i){sent++;mark.call(this,i);};
  return {f,g,api,writes:()=>writes,sent:()=>sent};
}
// Compare plants placed on opposite sides of a live graphics change.
async function range(phone){
  const {w,f}=await family(),Kit=w.Kit;
  w.Render={tier:"low"};w.__isMobile=phone;
  let change;
  Function("window","Kit","location","addEventListener","requestAnimationFrame",source.slice(0,end)+`
    API.live=true;R={groundHeight:()=>1};season=0;tune();
    API.drain=()=>{while(left()){const q=fast.length?fast:slow;for(const _ of q.shift()){}}};
    API.step=()=>{const q=fast.length?fast:slow;if(q[0].next().done)q.shift();};
    API.season=s=>{season=s;repaintAll();};
  })();`)(w,Kit,{search:""},(key,fn)=>{if(key==="gwanak:gfx")change=fn;},()=>1);
  const a=w.KitNature;
  const plant=()=>{
    const g=a.group("dressing");
    for(const far of [undefined,91.2]){
      g.bush("boxwood",0,1,2,{t:.2,far});
      g.hedge("privet",3,1,4,0,1.2,1,.4,{pitch:.1,far});
    }
    return g;
  };
  const ranges=g=>g.g.ids.map(i=>f.lim[3*i+2]);
  const early=plant();
  for(const tier of ["high","low","ultralow","medium","low"]){
    const low=tier==="low"||tier==="ultralow";
    const prev=ranges(early),stamp=f.stamp,count=f.dirty.length;
    w.Render.tier=tier;change();a.drain();
    const after=ranges(early);
    for(const i of early.g.ids)assert(f.cells.get(f.home[i]).end>=f.lim[3*i+2]);
    if(prev[0]!==after[0])assert(f.stamp>stamp);
    assert.equal(f.dirty.length,count,"range alone rewrote GPU rows");
    const late=plant();
    assert.deepEqual(after,ranges(late),"stale plant range at "+tier+" mobile="+phone);
    const target=phone||low?150:270;
    assert.deepEqual(after,[target,target,91.2,91.2].map(m=>Math.fround(m*(low?1/.6:1))));
    late.remove();
  }
  // A tier burst before the queue starts only needs the final paint.
  let visits=0;
  const paint=f.tintIfSame;
  f.tintIfSame=function(...args){visits++;return paint.apply(this,args);};
  const tier=t=>{w.Render.tier=t;change();};
  const extend=g=>{
    for(let i=0;i<180;i++)g.bush("azalea",i,1,3,{t:.1});
    return g;
  };
  extend(early);
  const n=early.items.length;
  tier("high");tier("low");tier("high");a.drain();
  assert.equal(visits,n,"queued the same group three times");
  // Change the season after one slice. Refresh the first 80 as well, but
  // leave only one pass over the untouched tail, with the latest range.
  visits=0;tier("low");a.step();assert.equal(visits,80);
  a.season(3);tier("high");a.drain();
  assert.equal(visits,n+80,"repainted an untouched tail twice");
  const late=extend(plant());
  const data=g=>g.g.ids.map(i=>[f.part[i],f.lim[3*i+2],...f.rows.subarray(i*12,i*12+12)]);
  assert.deepEqual(data(early),data(late),"mixed season or range after an interrupted paint");
  // A removed planting must not repaint the slots reused by its successor.
  late.remove();tier("low");a.step();early.remove();
  const next=plant(),before=data(next);
  a.drain();assert.deepEqual(data(next),before);
  next.remove();assert.equal(f.cells.size,0);
}
// Two trellises. Hidden spring flowers must stay out of the draw list.
async function springOnly(start) {
  const {w,f}=await family(),Kit=w.Kit;
  w.Render={tier:"low"};w.__isMobile=true;
  Function("window","Kit","location","addEventListener","requestAnimationFrame","start",source.slice(0,end)+`
    API.live=true;R={groundHeight:()=>1};season=start;tune();
    API.turn=s=>{season=s;repaintAll();while(left()){const q=fast.length?fast:slow;for(const _ of q.shift()){}}};
  })();`)(w,Kit,{search:""},()=>{},()=>1,start);
  const a=w.KitNature;
  a.flora([["wist",10,2,5,0,0],["wist",25,1,8,.6,0]]);
  let spring;
  for (const s of [start,0,1,2,3,0]) {
    a.turn(s);
    const live=[];
    for(let i=0;i<f.n;i++)if(f.on[i]&&f.parts[f.part[i]].id==="azalea-bloom")
      live.push([i,...f.rows.subarray(i*12,i*12+12)]);
    if(s===0){
      assert.equal(live.length,32);
      if(spring)assert.deepEqual(live,spring);
      spring=live;
    }else assert.equal(live.length,0,"dormant wisteria still in visible batch");
    assert.equal(f.n,spring?38:6,"allocate blossoms on first spring, reuse their slots");
  }
}
async function main(){
  await springOnly(0);await springOnly(2);
  await range(true);await range(false);
  const a=await garden(true),b=await garden(false);
  const same=()=>{
    for(const k of ["rows","on","part","lim","ball","home"])assert.deepEqual(b.f[k],a.f[k],k);
    assert.equal(a.f.n,b.f.n);assert.equal(a.f.cells.size,b.f.cells.size);
    for(const [k,c] of a.f.cells){
      const q=b.f.cells.get(k);
      assert.deepEqual([...q.ids].sort((a,b)=>a-b),[...c.ids].sort((a,b)=>a-b));
      for(const field of ["lo","hi","end"])assert.deepEqual(q[field],c[field]);
    }
  };
  same();assert.equal(b.g.items[0].k,0);
  for(const s of [1,2,3,0]){
    for(const r of [a,b]){r.g.show(s!==2);r.api.turn(s);}
    same();
  }
  const n=b.f.n;
  assert.equal(a.writes(),4*n);
  console.log("season changes",n,a.writes(),b.writes(),b.sent());
  assert(b.writes()>0&&b.writes()<a.writes()/2,"colors alone should not rebuild transforms");
  assert(b.sent()>0);
  const before=b.sent();b.api.turn(0);
  assert.equal(b.sent(),before,"repeating the same repaint queued new uploads");
  const f=b.f,slot=b.g.g.ids[0],part=f.parts[f.part[slot]].id;
  f.flush({properties:{get:()=>({})}});
  assert.equal(f.dirty.length,0);
  const stamp=f.stamp;
  assert(!f.tintIfSame(slot,"missing",0));
  assert(!f.tintIfSame(undefined,part,0));
  assert(f.tintIfSame(slot,part,0));
  assert.equal(f.rows[slot*12+11],0);
  assert.equal(f.stamp,stamp,"the visible list was invalidated");
  assert.equal(f.dirty.length,1);
  assert.equal(f.dirty.lo,slot);assert.equal(f.dirty.hi,slot);
  for(const r of [a,b]){r.g.remove();assert.equal(r.f.cells.size,0);}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
