// node tests/kit-remove.cjs
// Use the actual model table and batch implementation without a graphics driver.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict");
const T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const bytes=z.gunzipSync(fs.readFileSync(require.resolve("../kit/rail.kit.gz")));
async function family(){
  const gl={isContextLost:()=>false,getExtension:()=>null};
  const renderer={capabilities:{isWebGL2:true},domElement:new EventTarget(),getContext:()=>gl};
  const w={THREE:T,__g:{renderer,camera:new T.PerspectiveCamera(),scene:new T.Scene()}};
  const noop=()=>{};
  new Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",code)(
    w,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,
    async()=>({ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}));
  const f=await w.Kit.load("rail");assert(f);
  return {f,batch:()=>w.Kit.batch("rail")};
}
async function main(){
  const {f,batch}=await family();
  const groups=Array.from({length:7},batch);
  const id="kerb-granite";
  let n=0;
  for(let k=0;k<127;k++)for(const b of groups){
    assert.equal(b.put(id,1+k%35,1,2),k);
    n++;
  }
  const cell=f.cells.get(0);
  assert.equal(cell.ids.length,n);
  // Track allocations and searches on the real cell while changing a pose.
  let movedCopies=0,lookups=0;
  cell.ids.splice=function(...args){
    const removed=Array.prototype.splice.apply(this,args);
    movedCopies+=removed.length;return removed;
  };
  cell.ids.indexOf=function(j){lookups++;return Array.prototype.indexOf.call(this,j);};
  // Hide, move to a different cell, and move back before unloading.
  groups[1].hide(10);groups[1].set(10,-40,0,3,{},id);
  assert.equal(f.on[groups[1].ids[10]],0);
  groups[1].set(10,1,1,2,{},id);
  groups[1].show(true);
  const expected=Array.from({length:n},(_,k)=>k);
  expected.push(...expected.splice(groups[1].ids[10],1));
  assert.equal(movedCopies,0,"temporary copies of moved IDs");
  assert.equal(lookups,0,"moved rail has a known slot");
  delete cell.ids.splice;delete cell.ids.indexOf;
  assert.deepEqual(cell.ids,expected);
  for(let i=0;i<expected.length;i++)assert.equal(f.slot[expected[i]],i);
  let scans=0,copies=0;
  cell.ids.indexOf=function(j){
    const i=Array.prototype.indexOf.call(this,j);scans+=i+1;return i;
  };
  const freed=[];
  for(const k of [3,5,1,4,6,0,2]){
    const b=groups[k];
    for(const i of b.ids){
      const j=expected.indexOf(i);assert(j>=0);
      expected[j]=expected.at(-1);expected.pop();
      freed.push(i);
    }
    b.ids.splice=function(...a){
      const copy=Array.prototype.splice.apply(this,a);copies+=copy.length;return copy;
    };
    b.remove();b.remove();
    assert.equal(b.n,0);
    assert.deepEqual(f.free,freed);
    assert.deepEqual([...cell.ids],expected);
    assert.equal(f.cells.size,expected.length?1:0);
  }
  assert.equal(scans,0,"repeated linear searches during rail release");
  assert.equal(copies,0,"temporary copies of released IDs");
  const next=batch();
  assert.equal(next.put(id,-40,1,0),0);
  assert.equal(next.ids[0],freed.at(-1));
  assert.equal(f.n,n);assert.equal(f.on[next.ids[0]],1);
  next.remove();assert.equal(f.cells.size,0);
  // set() should accept the same omitted options as put(). A name missing
  // from this kit must leave the currently displayed object in its cell.
  const kept=batch();kept.put(id,1,1,2);
  const j=kept.ids[0],version=f.stamp;
  const held=f.cells.get(f.home[j]);
  const prior=f.rows.slice(j*12,j*12+12);
  assert.equal(kept.set(0,80,3,0,{},"not-a-rail"),-1);
  assert.equal(f.stamp,version);
  assert.deepEqual(f.rows.slice(j*12,j*12+12),prior);
  assert.equal(f.cells.get(f.home[j]),held);
  assert.deepEqual(held.ids,[j]);
  assert.throws(()=>kept.set(0,80,3,0,{m:{decompose(){throw Error("transform");}}}),/transform/);
  assert.equal(f.cells.get(f.home[j]),held);
  assert.deepEqual(held.ids,[j]);
  kept.set(0,80,3,0);
  assert.equal(f.rows[j*12],80);
  assert(!held.ids.length);
  kept.set(0,1,1,2,{},"kerb-conc");
  assert.equal(f.part[j],f.idx.get("kerb-conc"));
  kept.remove();assert.equal(f.cells.size,0);
  console.log("PASS rail grow, hidden move, stable order, bounded release and reuse");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
