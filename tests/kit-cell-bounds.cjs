// node tests/kit-cell-bounds.cjs
// The first item creates a cell. Later inserts and roof changes can extend
// it on any axis. A tight bound must not cull something that should be visible.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict");
const T=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8");
const src=fs.readFileSync(require.resolve("../kit-roof.js"),"utf8");

async function main(){
  const gl={isContextLost:()=>false,getExtension:()=>null,pixelStorei(){}};
  const renderer={capabilities:{isWebGL2:true},domElement:new EventTarget(),getContext:()=>gl,properties:{get:()=>({})}};
  const camera=new T.PerspectiveCamera(55,1,.1,180);
  const w={THREE:T,__g:{renderer,camera,scene:new T.Scene()}},noop=()=>{};
  const buf=z.gunzipSync(fs.readFileSync(require.resolve("../kit/roof.kit.gz")));
  new Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch",code)(
    w,{href:"https://local.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,
    async()=>({ok:true,arrayBuffer:async()=>buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)}));
  const f=await w.Kit.load("roof"),b=w.Kit.batch("roof");
  const i=src.indexOf("function raise("),j=src.indexOf("function show(",i);
  assert(i>0&&j>i);
  const raise=Function("Kit",src.slice(i,j)+"return raise;")(w.Kit);
  const id=f.parts[0].id;
  function verify(cell,exact){
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(const item of cell.ids){
      const at=item*4,r=f.ball[at+3];
      for(let k=0;k<3;k++){
        lo[k]=Math.min(lo[k],f.ball[at+k]-r);
        hi[k]=Math.max(hi[k],f.ball[at+k]+r);
      }
    }
    assert.equal(cell.box?.length,6,"one six-value box for the whole cell");
    if(exact)assert.deepEqual(cell.box,lo.concat(hi));
    else for(let k=0;k<3;k++){
      assert(cell.box[k]<=lo[k]+1e-5&&cell.box[k+3]>=hi[k]-1e-5);
    }
  }
  const put=(x,y,z)=>b.put(id,x,y,z,{far:180});
  put(10,2,12);
  const cell=f.cells.get(0);
  assert.deepEqual(cell.ids,[0]);
  verify(cell,true);
  put(5,9,18);put(20,-1,8);
  assert.deepEqual(cell.ids,[0,1,2]);
  verify(cell,true);
  const selection=[null,0,1,0];
  for(const dy of [48,-96,48]){
    raise({b},selection,dy);
    verify(cell,false);
    camera.position.set(10,f.rows[1],24);
    camera.lookAt(10,f.rows[1],12);
    camera.updateMatrixWorld();
    f.list(renderer,camera,f.main,false);
    assert(f.main.inst>0,"the moved part must remain visible");
    if(selection[3])assert.equal(f.main.inst,1);
  }
  b.set(0,-55,-6,-45,{far:180});
  verify(f.cells.get(f.home[b.ids[0]]),true);
  verify(cell,false);
  b.remove();assert.equal(f.cells.size,0);
  // A remote cell is beyond the range even before inspecting its other axes.
  const far=b.put(id,10,2,-450,{far:50});
  const remote=f.cells.get(f.home[b.ids[far]]);
  let reads=0;
  const x=remote.box[0];
  Object.defineProperty(remote.box,0,{get(){reads++;return x;}});
  f.list(renderer,camera,f.main,false);
  assert.equal(f.main.inst,0);
  assert.equal(reads,0);
  b.remove();
  console.log("PASS packed bounds, upward and downward roof movement, visibility, cell transfer and release");
}
main().catch(e=>{console.error(e);process.exitCode=1;});
