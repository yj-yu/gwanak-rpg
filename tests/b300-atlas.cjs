// node tests/b300-atlas.cjs
// Texture streaming only changes the colour atlas. Static maps can already
// be backed up and their canvas contents released when the images arrive.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const file=fs.readFileSync(require.resolve("../b300.js"),"utf8");
const start=file.indexOf("const R={number:"),end=file.indexOf("function Acc(",start);
assert(start>0&&end>start);
const build=Function("T","MOBILE","document",file.slice(start,end)+"return atlas();");
for(const mobile of [false,true])for(const mask of [7,1,2,4,0]){
  const draws=[];
  const document={createElement(){
    const i=draws.length;draws.push(0);
    const hit=()=>draws[i]++;
    const obj={fillRect:hit,clearRect:hit,fillText:hit,drawImage:hit,
      save(){},restore(){},translate(){},createPattern(){return {};},
      createLinearGradient(){return {addColorStop(){}}}};
    return {getContext:()=>obj};
  }};
  const a=build(T,mobile,document);
  const maps=[a.map,a.rm,a.em],versions=maps.map(m=>m.version),counts=draws.slice(0,3);
  assert.deepEqual(maps.map(m=>m.image.width),[mobile?512:1024,256,256]);
  assert(versions.every(n=>n>0)&&counts.every(n=>n>0));
  const images={};
  for(const [i,k] of ["tile","stone","wood"].entries())if(mask&(1<<i))images[k]={};
  a.redraw(images);
  assert.equal(draws[1],counts[1],"roughness and metalness canvas was rewritten");
  assert.equal(draws[2],counts[2],"emission canvas was rewritten");
  assert.deepEqual(maps.map((m,i)=>m.version-versions[i]),[mask?1:0,0,0]);
  assert.equal(draws[0]>counts[0],!!mask);
}
console.log("OK 300 atlas: mobile and desktop, full, partial and absent image loads");
