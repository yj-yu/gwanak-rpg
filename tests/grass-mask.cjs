// node tests/grass-mask.cjs
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const source=fs.readFileSync(require.resolve("../render.js"),"utf8");
const a=source.indexOf("function grassMask()"),b=source.indexOf("function grassGeo()",a);
assert(a>0&&b>a);
const make=source.slice(a,b).replace("return (x,z)=>","return [data,(x,z)=>").replace(/;\};\}\s*$/,";}];}");
function check(bounds){
  const [x0,z0,x1,z1]=bounds,w=1024,k=w/(x1-x0),h=Math.round((z1-z0)*k);
  let next=0,peak=0;
  const value=i=>(i*43+(i>>11))&255;
  const canvas={getContext(){return {getImageData(x,y,cols,rows){
    assert.equal(x,0);assert.equal(cols,w);assert.equal(y,next);
    assert(rows>0&&y+rows<=h);next+=rows;peak=Math.max(peak,rows);
    const data=new Uint8ClampedArray(rows*w*4);
    for(let i=0;i<w*rows;i++){
      const id=y*w+i;
      data[i*4]=value(id);data[i*4+1]=255;data[i*4+3]=id&15;
    }
    return {data};
  }}}};
  const G={D:{a:[],r:[],b:[],bounds}};
  const [data,sample]=Function("document","G",make+"return grassMask()")({createElement:()=>canvas},G);
  assert.equal(next,h);assert.equal(canvas.width,0);assert.equal(canvas.height,0);
  for(let i=0;i<w*h;i++){
    const x=x0+((i%w)+.5)/k,z=z0+((i>>10)+.5)/k;
    if(sample(x,z)!==value(i)/255)assert.fail("changed grass probability at "+i);
  }
  for(const [x,z] of [[x0-1,z0],[x0,z0-1],[x1+1,z0],[x0,z0+(h+1)/k]])assert.equal(sample(x,z),0);
  assert.equal(data.buffer.byteLength,w*h,"keep only one byte per grass cell");
  assert(peak<=256,"read in strips");
  console.log("PASS grass",w,h,data.byteLength,"max rows",peak);
}
check(require("../campus.json").bounds);check([0,0,1024,1]);check([-4,-3,1020,126]);
