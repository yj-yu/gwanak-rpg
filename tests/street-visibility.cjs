// node tests/street-visibility.cjs
// Compare the original distance rules and the full active matrix/color
// prefixes. Include equal counts with different members and hidden tails.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../streetscape.js"),"utf8");
const start=src.indexOf("const LAYERS="),end=src.indexOf("function advance(",start);
assert(start>=0&&end>start);
const win={__g:{camera:new T.PerspectiveCamera()}};
const {layer,add,mountLayer,compactLayer,compact}=Function("window","T",`
  const API={layers:{}},LOW=true,col=new T.Color();
  ${src.slice(start,end)}
  return {layer,add,mountLayer,compactLayer,compact};
`)(win,T);
const root=new T.Group(),geo=new T.BoxGeometry(1,1,1),mat=new T.MeshBasicMaterial();
const camera=win.__g.camera;
let uploads=0,stable=0,unnecessary=0,wakes=0;
function track(im){
  const refs=[];
  for(const a of [im.instanceMatrix,im.instanceColor])if(a){
    const raw=a.array;refs.push(raw);
    Object.defineProperty(a,"array",{get(){wakes++;return raw;}});
  }
  return refs;
}
function compare(im,refs,list){
  assert.equal(im.count,list.length);assert.equal(im.visible,list.length>0);
  const pos=Float32Array.from(list.flatMap(it=>it.e));
  assert.deepEqual(refs[0].slice(0,im.count*16),pos);
  if(refs[1])assert.deepEqual(refs[1].slice(0,im.count*3),
    Float32Array.from(list.flatMap(it=>new T.Color(it.c??0xffffff).toArray())));
}
for(const lod of [false,true])for(const colors of [false,true]){
  const L=layer("row"+lod+colors,geo,mat,{far:72,colors,...(lod?{near:24,farGeo:geo,farMat:mat}:{})});
  for(let i=0;i<19;i++)add(L,i*12-108,0,0,i*.1,1,i===5?null:0x345012+i*109);
  mountLayer(root,L,camera);
  const active=[L.mesh,L.farMesh].filter(Boolean).map(im=>({im,refs:track(im)}));
  function move(x,hide){
    const cam=x===null?null:camera;
    if(cam)cam.position.set(x,0,0);
    L.items[9].taken=!!hide;
    for(const q of active){
      q.credits=q.im.instanceMatrix.version;
      q.im.computeBoundingSphere();q.sphere=q.im.boundingSphere;
    }
    wakes=0;compactLayer(L,cam);
    let same=true;
    for(const q of active){
      const {im,refs}=q;
      const list=L.items.filter(it=>{
        if(it.taken)return false;
        if(!cam)return im===L.mesh;
        const d=Math.abs(it.x-x);
        return im===L.mesh?d<=(lod?24:72):d>24&&d<=72;
      });
      compare(im,refs,list);
      if(im.instanceColor)assert.equal(im.instanceColor.version,im.instanceMatrix.version);
      const changed=im.instanceMatrix.version-q.credits;
      assert(changed>=0&&changed<=1);uploads+=changed;
      if(q.last&&q.last.length===list.length&&q.last.every((it,k)=>it===list[k])){
        stable++;unnecessary+=changed;
        if(!changed)assert.equal(im.boundingSphere,q.sphere);
      }else same=false;
      q.last=list;
    }
    if(same)assert.equal(wakes,0,"stable visibility must not request the arrays");
  }
  for(const x of [0,0,12,24,24.001,0,-12,-20,90,210,240,210,0,null,null,0])move(x);
  move(0,true);move(0,true);move(12,true);move(0,false);
  for(let i=0;i<120;i++)move((i*89)%481-240,i%4===0);
  camera.position.set(0,0,0);
}
// KitYard replaces both meshes in one flip. Distance changes elsewhere
// should not wake the retired arrays or re-enable their scene traversal.
for(const lod of [false,true]){
  const L=layer("replaced"+lod,geo,mat,{far:72,colors:true,...(lod?{near:24,farGeo:geo,farMat:mat}:{})});
  for(const x of [0,48,96])add(L,x,0,0,0,1,0x123456+x);
  camera.position.set(0,0,0);mountLayer(root,L,camera);compact();
  const all=[L.mesh,L.farMesh].filter(Boolean);
  const versions=()=>all.map(im=>[im.instanceMatrix.version,im.instanceColor.version]);
  const before=versions(),refs=all.map(track);
  for(const im of all){im.visible=false;im.layers.mask=0;im.castShadow=false;}
  camera.position.set(48,0,0);compact();
  assert(all.every(im=>!im.visible),"the replaced mesh must stay hidden");
  assert.deepEqual(versions(),before);
  wakes=0;compactLayer(L,camera);assert.equal(wakes,0);
  if(lod){
    L.farMesh.layers.mask=1;
    camera.position.set(96,0,0);compact();
    compare(L.farMesh,refs[1],[L.items[1]]);
  }
  L.mesh.layers.mask=1;camera.position.set(32,0,0);compact();
  compare(L.mesh,refs[0],lod?[L.items[1]]:L.items);
  if(lod)compare(L.farMesh,refs[1],[L.items[0],L.items[2]]);
}
// MemDiet can return a temporary blank buffer while restoring the context.
// A visibility decision must not be committed to that discarded copy.
{
  const L=layer("restoring",geo,mat,{far:72,colors:true});
  for(const x of [0,96,160])add(L,x,0,0,0,1,0x123456+x);
  camera.position.set(0,0,0);mountLayer(root,L,camera);compact();
  let blanks=0;
  const refs=[L.mesh.instanceMatrix,L.mesh.instanceColor].map(a=>{
    const saved=a.array;
    Object.defineProperty(a,"array",{get(){
      if(!win.__gwCtxLost)return saved;
      blanks++;return new Float32Array(saved.length);
    }});
    return saved;
  });
  win.__gwCtxLost=true;
  camera.position.set(112,0,0);compact();
  win.__gwCtxLost=false;
  compact();compare(L.mesh,refs,L.items.slice(1));
  camera.position.set(128,0,0);compact();
  compare(L.mesh,refs,L.items.slice(1));
  assert.equal(blanks,0,"do not change the draw list during a restore");
}
console.log({stable,uploads,unnecessary});assert(stable>0);assert.equal(unnecessary,0);
