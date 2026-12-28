// node tests/zone-feet.cjs
// Zone lamps use a 26 cm square LED base. Rotated to 45 degrees, its
// corners reach 18.4 cm from the centre in the one-metre road mask.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../zone-assets.js"),"utf8");
const begin=src.indexOf("function lamps("),end=src.indexOf("function mkR(",begin);
assert(begin>0&&end>begin);
function choose(R,groundY=()=>3,sites=[0,7]){
  const place=Function("R","groundY","sites",`
    const LOW=true,G_={},GLOW={led:[0,0,0]},mkR=()=>0,shuffle=p=>p;
    const ok=()=>true,proto=()=>({}),lw=()=>0,claim=()=>{},bake=(dst,g,x)=>dst.push(x);
    ${src.slice(begin,end)}
    const z={id:"eng",lamp:"led",glow:[],st:[],n:{}};
    const path=sites.map(x=>({x,t:1,tt:0,z:0,yaw:Math.PI/4,px:x,pz:0}));
    lamps(z,{path});return z.st;
  `);
  return place(R,groundY,sites);
}
const clear={isRoad:()=>false,isCrosswalk:()=>false,isSidewalk:()=>false};
for(const k of Object.keys(clear)){
  assert.deepEqual(choose({...clear,[k]:(x,z)=>z>.18&&x<1}),[7],k+" at edge");
}
assert.deepEqual(choose({...clear,nearAsphalt:x=>x<1}),[7],"paint extends past cell");
assert.deepEqual(choose(clear,(x,z)=>x<1&&z>.1?3.16:3),[7]);
assert.deepEqual(choose(clear),[0]);
assert.deepEqual(choose(null),[0]);
// No primary site at the far end fits. Keep the 20 m spacing even when
// only a one-metre adjustment along the path clears the asphalt.
const strip={...clear,nearAsphalt:x=>x>=19&&x<22||x>25};
assert.deepEqual(choose(strip,()=>3,[0,18,21,27]),[0,22]);
console.log("PASS lamp bases, road, sidewalk, crossings, sloped and fallback ground");
