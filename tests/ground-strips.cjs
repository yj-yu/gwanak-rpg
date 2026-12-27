// node tests/ground-strips.cjs
// Use the production builder with known pixels at each row and layer.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../ground-detail.js"),"utf8");
const part=code.slice(code.indexOf("const N=512,"),code.indexOf("/* ───────── 배치 지도"));
const names=["grass","worn","soil","litter","stone","needle","asphalt"];
const N=512,area=N*N;
function channel(layer,i,k){return (layer*7+i*5+Math.floor(i/N)*19+Math.floor(i/area)*41+13*k)&255;}
function run(){
  const log={fail:"",bytes:0,peak:0,request:0,canvases:[]};
  class Image{
    set src(s){
      const name=s.split("/").pop().replace("ground-","").split(".")[0];
      this.layer=names.indexOf(name);log.request++;
      assert(this.layer>=0);
      if(name===log.fail)this.onerror();else this.onload();
    }
  }
  const document={createElement(){
    let layer,base;
    const ctx={
      drawImage(im,x,y,w,h){
        assert.equal(x,0);layer=im.layer;base=-y*N;
        assert.equal(w,N);assert.equal(h,layer===6?N:N*2);
      },
      getImageData(x,y,w,h){
        assert.equal(x+y,0);assert.equal(w,N);
        const data=new Uint8ClampedArray(w*h*4);
        log.bytes+=data.byteLength;log.peak=Math.max(log.peak,data.byteLength);
        for(let i=0;i<w*h;i++){
          for(let k=0;k<3;k++)data[i*4+k]=channel(layer,base+i,k);
          data[i*4+3]=255;
        }
        return {data};
      }
    };
    const canvas={getContext:()=>ctx};log.canvases.push(canvas);return canvas;
  }};
  const f=new Function("T","document","Image","const MOBILE=true,API={};"+part+";return {buildPack,buildArrays,U,LIN};");
  return {...f(T,document,Image),log};
}
const R={capabilities:{getMaxAnisotropy:()=>4}};
(async()=>{
  let a=run();
  a.log.fail="litter";
  assert.equal(await a.buildPack(R),false);assert.equal(a.U.gdPack.value,null);
  assert.equal(a.log.bytes,0,"do not copy half a set or cache it on failure");
  a.log.fail="";
  assert(await a.buildPack(R));
  const out=a.U.gdPack.value.image.data;
  const layer=[0,2,3,6];
  for(let c=0;c<4;c++){
    let sum=0;const lin=(i,k)=>a.LIN[channel(layer[c],i,k)];
    const lum=i=>lin(i,0)*.2126+lin(i,1)*.7152+lin(i,2)*.0722;
    for(let i=0;i<area;i++)sum+=lum(i);
    for(let i=0;i<area;i++)assert.equal(out[i*4+c],Math.min(255,Math.fround(lum(i))/(sum/area*2)*255+.5)|0);
  }
  console.log("low",a.log.bytes,"peak read",a.log.peak);
  assert.equal(a.log.bytes,4*area*4);assert(a.log.peak<=524288);
  assert(a.log.canvases.every(c=>!c.width&&!c.height));
  a=run();assert(await a.buildArrays(R));
  const colour=a.U.gdArr.value.image.data,norm=a.U.gdNrm.value.image.data;
  for(let l=0;l<6;l++){
    const H=(x,y)=>channel(l,area+((y+N)%N)*N+(x+N)%N,0);
    const slope=d=>Math.max(0,Math.min(255,127.5+d*(l===0?.9:2.2)))|0;
    for(let i=0;i<area;i++){
      const x=i%N,y=i/N|0,p=l*area+i;
      for(let c=0;c<3;c++)assert.equal(colour[p*4+c],channel(l,i,c));
      assert.equal(colour[p*4+3],H(x,y));
      assert.equal(norm[p*2],slope(H(x-1,y)-H(x+1,y)));
      assert.equal(norm[p*2+1],slope(H(x,y-1)-H(x,y+1)));
    }
  }
  assert(await a.buildArrays(R));assert.equal(a.log.request,6);
  assert.equal(a.log.bytes,6*area*8);assert(a.log.peak<=524288);
  assert(a.log.canvases.every(c=>!c.width&&!c.height));
  console.log("PASS ground bytes",out.length+colour.length+norm.length,"peak read",a.log.peak);
})().catch(e=>{console.error(e);process.exitCode=1;});
