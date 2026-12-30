// node tests/kit-movable.cjs
// Exercise the same standalone mesh builder used by moving props and room doors.
"use strict";
const fs=require("node:fs"),z=require("node:zlib"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const code=fs.readFileSync(require.resolve("../kit.js"),"utf8"),window={THREE},noop=()=>{};
let copied=0;
class Track extends Array{
  static from(source,...args){
    if(source instanceof Uint16Array||source instanceof Uint32Array)copied+=source.length;
    return Array.from(source,...args);
  }
}
Function("window","location","document","performance","setTimeout","setInterval","addEventListener","fetch","Array",code)(
  window,{href:"https://test.invalid/",search:"?gfx=low"},{},performance,noop,noop,noop,noop,Track);
const {Kit}=window;
const parse=Function(code.slice(code.indexOf("function parse(buf)"),code.indexOf("const qmul="))+"return parse;")();
let refs=0,clear=0;
const rgb=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
function check(f,k,level){
  const p=f.parts[k],{P,N,C,idx}=f.D,[start,n,v,sz,glass=0]=p.lods[Math.min(level,p.lods.length-1)];
  const expected=Array.from(idx.subarray(start,start+n+glass),i=>i-v);
  const src=idx.slice(start,start+n+glass);
  const a=Kit.geometry(f,p.id,level,[3,1,2]);
  assert.deepEqual(a.index,new THREE.BufferGeometry().setIndex(expected).index);
  assert.notEqual(a.index.array.buffer,idx.buffer);
  assert.deepEqual(src,idx.subarray(start,start+n+glass));
  const color=a.attributes.color;
  for(let j=0;j<sz;j++){
    const i=j+v,ao=.4+.6*(N[i*4+3]/254+.5);
    for(let x=0;x<3;x++)assert.equal(color.array[3*j+x],Math.fround(rgb(C[4*i+x])*ao));
  }
  assert(Number.isFinite(a.boundingSphere.radius));
  refs+=n+glass;clear+=glass;a.dispose();
}
for(const name of ["yard-booth","yard-ride","in-eng-dome","in-eng-tank","in-art-craft","in-art-gym"]){
  const raw=z.gunzipSync(fs.readFileSync(__dirname+"/../kit/"+name+".kit.gz"));
  const D=parse(Uint8Array.from(raw).buffer),parts=D.J.parts;
  const f={D,parts,idx:new Map(parts.map((p,i)=>[p.id,i]))};
  for(const [i,p] of parts.entries()){
    p.mode={"":0,x:1,xy:2,xyz:3}[p.s||""];
    if(!/^(gate-arm|bike-city|bike-share|dome-shell|scope-fork|scope-tube|ship-model|tow-carriage|kiln-door|ball-basket)$/.test(p.id)&&!p.lods.some(l=>l[4]))continue;
    for(let k=0;k<p.lods.length;k++)check(f,i,k);
  }
}
for(const end of [65534,65535,65536]){
  const n=end+9,P=new Int16Array(n*4),N=new Int8Array(n*4),C=new Uint8Array(n*4).fill(227);
  const p={id:"wide",e:1,lods:[[0,3,7,end+1,3]]};
  const idx=new Uint32Array([7,8,9,8,12,end+7]);
  check({parts:[p],D:{P,N,C,idx},idx:new Map([["wide",0]])},0,2);
}
assert(clear>18&&refs>50000);
console.log("standalone indices",refs,"glass",clear,"temporary JS entries",copied);
assert.equal(copied,0,"packed indices still pass through an ordinary JS array");
