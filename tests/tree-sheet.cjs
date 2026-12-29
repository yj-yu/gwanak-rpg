// node tests/tree-sheet.cjs
// Limit the temporary 2D surface and each RGBA read, without changing any
// of the grayscale pixels used by the leaf and bark decoders.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../tree-grow.js"),"utf8");
const code=src.slice(src.indexOf("const canvas=(w,h)=>"),src.indexOf("const half="));
async function check(width,height,worker,fail=false){
  let surface,largest=0,reads=0,closed=0,offset=0;
  const im={width,height,close(){closed++;}};
  class Canvas{
    constructor(w,h){surface=this;this.width=w;this.height=h;}
    getContext(){
      largest=this.width*this.height*4;
      return this;
    }
    drawImage(bitmap,u,v,w,h,x,y,dw,dh){
      assert.equal(bitmap,im);
      assert.deepEqual([u,v,w,x,y,dw,dh],[0,offset,width,0,0,width,h]);
      assert(h>0&&h<=this.height&&v+h<=height);
      this.rows=h;
    }
    getImageData(x,y,w,h){
      assert.deepEqual([x,y,w,h],[0,0,width,this.rows]);
      if(++reads===2&&fail)throw Error("read error");
      const data=new Uint8ClampedArray(w*h*4);
      largest=Math.max(largest,data.byteLength);
      for(let i=0,j=offset*w;i<data.length;i+=4,j++)data[i]=(j^j>>>7)&255;
      offset+=h;
      return {data};
    }
  }
  const read=Function("self","OffscreenCanvas","document","fetch","createImageBitmap",code+"return grey")(
    {OffscreenCanvas:worker?Canvas:null},Canvas,
    {createElement:k=>{assert.equal(k,"canvas");return new Canvas();}},
    async()=>({ok:true,blob:async()=>null}),async()=>im);
  if(fail)await assert.rejects(read("trees"),/read error/);
  else{
    const {w,h,o}=await read("trees");
    assert.deepEqual([w,h,o.length,offset],[width,height,width*height,height]);
    for(let j=0;j<o.length;j++)if(o[j]!==((j^j>>>7)&255))assert.fail("pixel "+j);
    console.log(w,h,reads,largest);
    assert(largest<=1024*1024,"tree sheet temporary exceeds 1 MiB");
  }
  assert.equal(closed,1);
  assert.equal(surface.width*surface.height,1);
}
(async()=>{
  for(const [w,h] of [[1152,2400],[2304,4800],[768,1536],[1536,3072],[7,11]]){
    await check(w,h,true);
  }
  await check(1152,2400,false);
  await check(1152,2400,false,true);
  await check(2304,4800,true,true);
  console.log("PASS tree sheet read and release");
})().catch(e=>{console.error(e);process.exitCode=1;});
