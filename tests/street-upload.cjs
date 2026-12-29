// node tests/street-upload.cjs
// Replay r160 bufferSubData in component units, including several camera moves between draws.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("const LAYERS="),end=src.indexOf("function advance(",start);
assert(start>=0&&end>start);
const {layer,add,mountLayer,compactLayer}=Function("window","T",`
  const API={layers:{}},LOW=true,col=new T.Color();
  ${src.slice(start,end)}
  return {layer,add,mountLayer,compactLayer};
`)({},T);
const root=new T.Group(),camera=new T.PerspectiveCamera(),geo=new T.BoxGeometry(),mat=new T.MeshBasicMaterial();
let bytes=0,full=0,calls=0,partial=0;
function gpu(im){
  const attrs=[im.instanceMatrix,im.instanceColor].filter(Boolean);
  const prev=attrs.map(a=>({version:-1,data:null}));
  return ()=>{
    if(!im.visible)return;
    for(let k=0;k<attrs.length;k++){
      const a=attrs[k],p=prev[k],src=a.array;
      assert(a.updateRanges.length<=1,"no queue growth while offscreen");
      if(!p.data)p.data=src.slice();
      else if(p.version!==a.version){
        calls++;full+=src.byteLength;
        const r=a.updateRanges[0]||{start:0,count:src.length};
        if(r.start>0)partial++;
        assert(r.count>0&&r.start+r.count<=src.length);
        bytes+=r.count*src.BYTES_PER_ELEMENT;
        p.data.set(src.subarray(r.start,r.start+r.count),r.start);
        a.clearUpdateRanges();
      }
      p.version=a.version;
      assert.deepEqual(p.data.subarray(0,im.count*a.itemSize),src.subarray(0,im.count*a.itemSize));
    }
  };
}
for(const lod of [true,false])for(const colors of [true,false]){
  const L=layer("street"+lod+colors,geo,mat,{far:144,colors,...(lod?{near:36,farGeo:geo,farMat:mat}:{})});
  for(let i=0;i<501;i++)add(L,i*6-1500,0,0,i*.17,1,0x113355+341*i);
  camera.position.x=-1500;mountLayer(root,L,camera);
  const sinks=[L.mesh,L.farMesh].filter(Boolean).map(gpu);
  const show=()=>{for(const draw of sinks)draw();};
  show();
  for(let i=1;i<=170;i++){
    camera.position.x=-1500+i*18;compactLayer(L,camera);
    if(i%9<3)show();
  }
  // Leave an early change pending, then touch only the tail before the next draw.
  camera.position.x=0;compactLayer(L,camera);show();
  for(const i of [248,253,244,262]){L.items[i].taken=true;compactLayer(L,camera);}
  show();
  camera.position.x=3000;compactLayer(L,camera);show();
  camera.position.x=-1450;compactLayer(L,camera);show();
}
console.log({calls,bytes,full,partial});
assert(calls>240&&bytes<full/6&&partial>0,"do not upload unused capacity or the stable prefix");
