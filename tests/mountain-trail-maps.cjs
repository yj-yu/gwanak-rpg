// node tests/mountain-trail-maps.cjs
// The survey uses different materials for solid steps and feathered rock,
// and another pair for soil and gravel. Only their source maps are shared.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../mountain-trail-art.js"),"utf8").replace(
  "const steps=indexTrails(data);","api.mat=mat;const steps=indexTrails(data);");
function check(cap,external){
  const requests=[];
  class Loader{
    load(url){const t=new T.Texture();requests.push({url,t});return t;}
  }
  const THREE={...T,TextureLoader:Loader},document={body:{dataset:{season:"spring"}}};
  const supplied=external?new T.Texture():null;
  if(supplied)supplied.anisotropy=8;
  const window={THREE,GFX:{tier:"low"},NatureKit:external?{trailSoilTexture:()=>supplied}:null};
  const terrain=window.MountainTerrain={drapePolygon:(poly,write)=>write(poly,()=>1),landCover:()=>10};
  Function("window","document","MountainTerrain",src)(window,document,terrain);
  const g={scene:new T.Scene(),D:{bounds:[100,100,140,140]},P:{x:0,z:0},
    hAt:()=>1,renderer:{capabilities:{getMaxAnisotropy:()=>cap}}};
  const data={places:[],nodes:[[0,0],[2,3],[3,4]],ways:[
    {id:1,type:"steps",p:[0,1]},{id:2,type:"path",surface:"rock",p:[1,2]}]};
  const api=window.MountainTrailArt.mount(g,data);
  const {granite,stone,soil,gravel}=api.mat;
  assert.notEqual(granite,stone);assert.notEqual(soil,gravel);
  assert.equal(granite.transparent,true);assert.equal(stone.transparent,false);
  assert.equal(granite.depthWrite,false);assert.equal(stone.depthWrite,true);
  assert.notEqual(soil.color.getHex(),gravel.color.getHex());
  let disposed=0;
  for(const {t} of requests){
    assert.equal(t.colorSpace,T.SRGBColorSpace);
    assert.equal(t.wrapS,T.RepeatWrapping);assert.equal(t.wrapT,T.RepeatWrapping);
    assert.equal(t.anisotropy,Math.min(6,cap));
    t.addEventListener("dispose",()=>disposed++);
    t.image={width:512,height:512};t.needsUpdate=true;
  }
  if(external){assert.equal(soil.map,supplied);assert.equal(supplied.anisotropy,8);}
  api.update(800,800);api.update(0,0);api.mount(g,data);
  assert.equal(disposed,0);
  for(const [id,mat] of [["hiking-stone",stone],["hiking-granite",granite]])
    assert.equal(g.scene.getObjectByName(id).material,mat);
  const count=u=>requests.filter(r=>r.url==="terrain/"+u+".jpg").length;
  assert.equal(count("trail-bedrock"),1,"shared rock should only be requested once");
  assert.equal(count("trail-ground"),external?0:1);
  assert.equal(granite.map,stone.map);assert.equal(soil.map,gravel.map);
  assert.notEqual(granite.map,soil.map);
}
for(const cap of [2,4,16])for(const external of [true,false])check(cap,external);
console.log("PASS terrain maps shared before load, through tile rebuilds, with and without NatureKit");
