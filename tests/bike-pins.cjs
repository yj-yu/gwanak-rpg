// node tests/bike-pins.cjs
// Exercise the actual canvas layer with a panned and zoomed map, without WebGL.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../ui.js"),"utf8");
const start=src.indexOf('if(mf("bike")'),end=src.indexOf("// 걷는 길",start);
assert(start>0&&end>start);
const pins=new vm.Script(src.slice(start,end));
function draw(s,en=false,on=true,ready=true){
  const dots=[],labels=[];
  let names=0;
  const spots=[{x:-80.6,z:494.6,_c:[-90.92,491.72],k:"rack",get n(){names++;return "28동 자전거 거치대";},en:"Bldg 28 Bicycle Rack"},
    {x:300,z:-50,_c:[0,0],k:"pm",n:"정문 주차구역"},
    {x:12,z:-3,k:"rack",n:"도서관 거치대"},
    {x:12,z:14,_c:[-1200,0],k:"rack",n:"숨김"}];
  const c={beginPath(){},arc(x,y,r){dots.push([x,y,r]);},fill(){},stroke(){},
    fillText(){},strokeText(n,x,y){labels.push([n,x,y]);}};
  const ctx={c,s,w:380,h:1600,X:x=>x*s+300,Z:z=>z*s+40,mf:key=>key==="bike"&&on,
    BikeRack:{ready,spots:()=>spots.slice()},BKICO:{},BKCOL:{rack:"#222"},I18N:{lang:en?"en":"ko"}};
  ctx.window=ctx;
  pins.runInNewContext(ctx);
  return {dots,labels,names};
}
const a=draw(3);
assert.deepEqual(a.dots,[[-90.92*3+300,491.72*3+40,8],[300,40,8],[336,31,8]]);
assert.deepEqual(a.labels.map(r=>r[0]),["28동","정문","도서관"]);
assert.deepEqual(draw(3,true).labels[0],["Bldg 28",a.dots[0][0]+10,a.dots[0][1]+10]);
assert.equal(draw(.5).dots[0][2],4.5);
for(const s of [.5,1,2.2])assert.equal(draw(s).names,0);
assert.equal(draw(3,false,false).dots.length,0);
assert.equal(draw(3,false,true,false).dots.length,0);
console.log("PASS map pins, clipped bays, survey fallback, Korean and English labels");
