// node --expose-gc tests/mountain-mask-memory.cjs
// Drive the real material and memory scanner without a GPU. Match every
// byte of the upload, including row order and non-tree land classes.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const file=f=>fs.readFileSync(require.resolve("../"+f+".js"),"utf8");
const src=file("mountain-terrain").replace("function surfaceMaterial(G) {",`
  window.run=m=>{
    cover=m;bounds=[0,0,10,10];
    return surfaceMaterial({renderer:{capabilities:{getMaxAnisotropy:()=>2}}});
  };
  function surfaceMaterial(G) {`);
const mem=file("mem-diet");
const take=(a,b)=>{const i=mem.indexOf(a),j=mem.indexOf(b,i);assert(i>0&&j>i);return mem.slice(i,j);};
function scan(){
  return Function(`
    const TIGHT=true,filling=false,V={db:{},picture:0},live=x=>!!x,resident={},gl={isContextLost:()=>false};
    const R={properties:{get:t=>t}},API={},still=()=>true;
    class HTMLCanvasElement{}
    let pixAt=-1000,beat=300,backups=0;
    const savePicture=async()=>{backups++;};
    ${take("const layerReaders=","function foldInput(")}
    ${take("const heap=[],kept=","const again=new WeakSet()")}
    ${take("function letGo(","async function savePicture(")}
    return {API,visit(t){letGo({n:1},t,null,{f:0x8058,w:t.image.width,h:t.image.height,d:1});return backups;}};
  `)();
}
const image=fs.readFileSync(require.resolve("../terrain/gwanak-landcover.png"));
const width=image.readUInt32BE(16)>>1,height=image.readUInt32BE(20)>>1,N=width*height;
const input=Uint8Array.from({length:N},(_,k)=>[10,20,50,60,0,40,30,255,70][(k^k>>>4)%9]);
const expected=new Uint8Array(4*N);
for(let i=0;i<N;i++){
  const k=4*((height-1-Math.floor(i/width))*width+i%width);
  expected[k+3]=255;
  const c=[10,60,50].indexOf(input[i]);
  if(c>=0)expected[k+c]=255;
}
const turn=()=>new Promise(ok=>setImmediate(ok));
async function run(lean,weak){
  let count=0;
  class Array8 extends Uint8Array{
    constructor(...v){super(...v);if(this.length===4*N)count++;}
  }
  class Loader{load(){return new T.Texture();}}
  const storage=scan();
  if(!weak)delete storage.API.pixelSource; // MemDiet stays off on older browsers.
  const w={THREE:{...T,TextureLoader:Loader},__lean:lean,MemDiet:storage.API};
  Function("window","location","matchMedia","addEventListener","WeakRef","Uint8Array",src)(
    w,{search:""},()=>({matches:false}),()=>{},weak?WeakRef:undefined,Array8);
  const shader={uniforms:{},vertexShader:"",fragmentShader:""};
  w.run({width,height,data:input}).onBeforeCompile(shader);
  const t=shader.uniforms.gwCover.value;
  assert(t.isDataTexture&&t.generateMipmaps&&t.format===T.RGBAFormat);
  assert.equal(t.image.width,width);assert.equal(t.image.height,height);
  function upload(){
    const v=t.image.data;
    assert.equal(v,t.image.data,"one array within the upload");
    assert.equal(Buffer.compare(v,expected),0);
    return new WeakRef(v);
  }
  const ref=upload();
  if(global.gc)for(let j=0;j<4;j++){await turn();global.gc();}
  const held=!!ref.deref();
  if(lean&&weak){
    const before=count;
    assert.equal(storage.visit(t),0,"do not read or write a second copy");
    assert.equal(count,before);
    if(global.gc)assert(!held,"the class grid already contains the whole backup");
    for(let i=0;i<4;i++){upload();await turn();global.gc?.();}
    const override=new Uint8Array([1,0,3,4]);
    t.image.data=override;assert.equal(t.image.data,override);
  }else{
    assert(held);assert.equal(count,1);
  }
  console.log({lean,weak,bytes:expected.length,count,held,gc:!!global.gc});
}
(async()=>{await run(false,true);await run(true,false);await run(true,true);})().catch(e=>{
  console.error(e);process.exitCode=1;
});
