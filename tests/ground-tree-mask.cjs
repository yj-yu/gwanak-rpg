// node tests/ground-tree-mask.cjs
// Late trees must paint the texture sampled by the material, including when
// the mobile canvas guard limits the mask. Avoid creating a full intermediate.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const three=require("../three.min.js"),{bounds}=require("../campus.json");
const read=f=>fs.readFileSync(require.resolve("../"+f+".js"),"utf8");
const perf=read("perf"),guard=perf.slice(perf.indexOf("function guardMobileTextures()"),perf.indexOf("function capRendererTextures()"));
const source=read("ground-detail").replace('let season="";','API.mask=G=>{buildMask(G,{});return U.gdMask.value;};let season="";');
for(const [mobile,low,full] of [[true,true,false],[true,false,false],[true,true,true],[false,false,false]]){
  const all=[],document={createElement(){
    let sx=1,sy=1;
    const ctx={draws:[],createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData(){},stroke(){},fillRect(){},createRadialGradient:()=>({addColorStop(){}}),
      setTransform(x,b,c,y){sx=x;sy=y;},scale(x,y){sx*=x;sy*=y;},
      drawImage(source,x,y,w,h){this.draws.push([(x+w/2)*sx,(y+h/2)*sy,w*sx,h*sy]);}};
    const c={tagName:"CANVAS",getContext:()=>ctx};all.push(c);return c;
  }};
  const search=full?"?mobtex=full":"";
  const w={document,performance,THREE:{...three},GFX:{tier:low?"low":"high"},navigator:{userAgent:""},
    URLSearchParams,QS:new URLSearchParams(search),location:{search},MOBILE:mobile,__isMobile:mobile};
  w.window=w;vm.createContext(w);vm.runInContext(guard+"\nguardMobileTextures();",w);
  vm.runInContext(source,w);
  const gd=w.GroundDetail,t=gd.mask({D:{bounds,a:[],b:[],r:[]}}),dest=t.image,ctx=dest.getContext("2d");
  const [x0,z0,x1,z1]=bounds;
  assert.equal(dest,all[0],"mobile mask copied from a full-size canvas");
  const W=low?768:1536,H=Math.round(W*(z1-z0)/(x1-x0));
  const k=mobile&&!full?Math.min(1,1024/Math.max(W,H)):1;
  assert.deepEqual([dest.width,dest.height],[Math.round(W*k),Math.round(H*k)]);
  const initial=ctx.draws.length;
  const [cx,cy,spanX,spanY]=ctx.draws[0];
  assert(Math.abs(cx-dest.width/2)<.01&&Math.abs(cy-dest.height/2)<.01);
  assert(Math.abs(spanX-dest.width)<.01&&Math.abs(spanY-dest.height)<.01);
  gd.addTrees([[x0+.25*(x1-x0),z0+.75*(z1-z0),4]]);
  assert.equal(ctx.draws.length,initial+1,"late canopy landed on a discarded copy");
  const [x,y,w0,h0]=ctx.draws.at(-1);
  assert(Math.abs(x-.25*dest.width)<.01&&Math.abs(y-.75*dest.height)<.5);
  assert(w0>0&&h0>0);
  assert.equal(gd.stats.trees,1);
  assert.equal(t.flipY,false);
  assert(dest.__keep2d&&t.userData.keep);
  assert.equal(all.filter(q=>q.width>32&&q.height>32).length,1);
  console.log({mobile,low,full,size:[dest.width,dest.height]});
}
