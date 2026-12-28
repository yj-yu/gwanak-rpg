// node tests/terrain-height.cjs
// A walking-height query may borrow the vertex data without retiring the
// compressed copy of an entire shore or ramp on lean devices.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../pond-terrain.js"),"utf8");
const diet=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
const start=diet.indexOf("API.batchView="),end=diet.indexOf("API.slim=",start);
assert(start>0&&end>start);
const w={},slim=new WeakMap(),api={};
Function("window","location","THREE",src)(w,{search:"?lm=0"},T);
Function("API","slim","LEAN","gl",diet.slice(start,end))(api,slim,true,{isContextLost:()=>false});
const ground=new T.Mesh(new T.PlaneGeometry(12,12,6,6));
const d={bounds:[0,0,12,12],hm:{n:7}};
const patch=w.PondTerrain.refine(d,ground,(x,z)=>x+z,[[2,4],[10,4],[10,8],[2,8]],0,
  (x,z,h)=>h+Math.sin(x-z),"test-shore",4);
const pos=ground.children[0].geometry.attributes.position;
for(const round of [0,1]){
  if(round)patch.resample((x,z)=>22+x*z*.011);
  const raw=pos.array;
  const height=(x,z)=>{
    const u=(x-2)*2,v=(z-4)*2,i=Math.floor(u),j=Math.floor(v),a=j*17+i,b=a+17;
    const f=u-i,g=v-j,Y=k=>raw[k*3+1];
    return f+g<=1?Y(a)*(1-f-g)+Y(a+1)*f+Y(b)*g:Y(b+1)*(f+g-1)+Y(b)*(1-f)+Y(a+1)*(1-g);
  };
  let woke=0,read=0;
  w.MemDiet=api;
  Object.defineProperty(pos,"array",{configurable:true,get(){woke++;return raw;}});
  slim.set(pos,{packed:123,ref:{deref:()=>undefined},read(){read++;return raw;}});
  for(const [x,z] of [[1,6],[4,3],[10,7],[8,8]])assert.equal(patch.heightAt(x,z),undefined);
  assert.equal(read,0);
  for(let i=0;i<128;i++)for(let j=0;j<64;j++){
    const x=2+i/16,z=4+j/16;
    assert.equal(patch.heightAt(x,z),height(x,z));
  }
  assert.equal(woke,0,"read-only queries woke the entire position buffer");
  assert.equal(read,1,"share the temporary view within the task");
  Object.defineProperty(pos,"array",{configurable:true,writable:true,value:raw});
  slim.delete(pos);
  delete w.MemDiet;
  assert.equal(patch.heightAt(4.45,7.2),height(4.45,7.2));
}
console.log("OK 16384 patch heights: both diagonals, boundaries, compressed data, fallback and resample");
