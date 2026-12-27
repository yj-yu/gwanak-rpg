// node tests/street-surface.cjs
// Check the bytes consumed by both lighting modes, before GPU normalization.
"use strict";
const fs=require("node:fs"),T=require("../three.min.js"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../street-props.js"),"utf8");
const spec=src.match(/const F=(\{[^;]+\});/);
assert(spec);
const values=Object.values(new Function("return "+spec[1])());
const bytes=new Set(values.map(v=>v.map(q=>Math.round(q*255)).join()));
for(const mobile of [true,false]){
  let rounded=0,vertices=0;
  const math=Object.create(Math);
  math.round=x=>{rounded++;return Math.round(x);};
  const w={THREE:T,__isMobile:mobile};
  new Function("window","location","navigator","Math",src)(w,{search:""},{userAgent:""},math);
  const P=w.StreetProps,seen=new Set();
  const builds=[...Object.values(P.shapes),P.bench,P.shelter,P.shelterGlass,P.rackBikes,P.vend];
  for(const make of builds){
    const g=make(),s=g.attributes.aSurf;
    assert(s.normalized&&s.array instanceof Uint8Array);
    assert.equal(s.count,g.attributes.position.count);
    assert.equal(s.itemSize,4);
    const a=s.array;
    vertices+=s.count;
    for(let i=0;i<a.length;i+=4)seen.add([a[i],a[i+1],a[i+2],a[i+3]].join());
    g.dispose();
  }
  for(const id of seen)assert(bytes.has(id),"roughness, metal, wood and tint order: "+id);
  assert(vertices>30000&&seen.size>=8);
  assert(rounded<=values.length*4,"quantize once per paint recipe, got "+rounded+" conversions");
}
console.log("PASS street material byte order, shared palette and per-vertex surface flags");
