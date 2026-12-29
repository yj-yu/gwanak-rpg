// node tests/mountain-bedrock.cjs
// Exercise the actual terrain uniform and materials before the JPEG arrives.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f+".js"),"utf8");
const terrain=read("mountain-terrain").replace("function surfaceMaterial(G) {",`
  window.surface=g=>{
    bounds=[0,0,10,10];cover={width:1,height:1,data:[60]};
    return surfaceMaterial(g);
  };
  function surfaceMaterial(G) {`);
const summit=read("mountain-summit"),trails=read("mountain-trail-art");
const url="terrain/trail-bedrock.jpg";
function check(cap,mobile,enabled){
  const maps=[];
  class Loader{load(path){const t=new T.Texture();if(path===url)maps.push(t);return t;}}
  const w={THREE:{...T,TextureLoader:Loader},GFX:{tier:"low"},__isMobile:mobile,GfxModern:{enabled}};
  const ctx={fillRect(){},strokeRect(){},fillText(){}};
  const doc={body:{dataset:{season:"spring"}},createElement:()=>({getContext:()=>ctx})};
  const g={scene:new T.Scene(),D:{bounds:[100,100,140,140]},hAt:()=>1,P:{x:0,z:0},
    renderer:{capabilities:{getMaxAnisotropy:()=>cap}}};
  Function("window","location","matchMedia","addEventListener",terrain)(w,{search:""},()=>({matches:false}),()=>{});
  const shader={uniforms:{},vertexShader:"",fragmentShader:""};
  w.surface(g).onBeforeCompile(shader);
  const rock=shader.uniforms.gwStoneGround.value;
  assert.equal(rock,maps[0]);
  Function("window","document",summit)(w,doc);
  w.MountainSummit.mount(g);
  const a=g.scene.getObjectByName("radar-granite-outcrop").material;
  const b=g.scene.getObjectByName("yeonjudae-jointed-granite").material;
  assert.equal(a.map,b.map);assert.notEqual(a,b);
  const shareSummit=mobile&&enabled;
  assert.equal(maps.length,shareSummit?1:2,"avoid a second mobile summit image");
  assert.equal(a.map===rock,shareSummit);
  if(!shareSummit)assert.equal(a.map.anisotropy,1);
  Object.assign(w.MountainTerrain,{drapePolygon:(poly,write)=>write(poly,()=>1),landCover:()=>10});
  Function("window","document","MountainTerrain",trails)(w,doc,w.MountainTerrain);
  const data={places:[],nodes:[[0,0],[2,3],[3,4]],ways:[
    {id:1,type:"steps",p:[0,1]},{id:2,type:"path",surface:"rock",p:[1,2]}]};
  const api=w.MountainTrailArt.mount(g,data);
  api.update(0,0);
  const stone=g.scene.getObjectByName("hiking-stone").material;
  const granite=g.scene.getObjectByName("hiking-granite").material;
  assert.equal(stone.map,granite.map);assert.notEqual(stone,granite);
  assert.equal(stone.map===rock,cap<=4,"keep the trail filter if stronger");
  assert.equal(stone.map.anisotropy,Math.min(6,cap));
  assert.equal(rock.anisotropy,Math.min(4,cap));
  assert.equal(maps.length,1+Number(!shareSummit)+Number(cap>4));
  for(const t of maps){
    assert.equal(t.wrapS,T.RepeatWrapping);assert.equal(t.wrapT,T.RepeatWrapping);
    assert.equal(t.colorSpace,T.SRGBColorSpace);
    t.image={width:512,height:512};t.needsUpdate=true;
  }
  assert(rock.version&&a.map.version&&b.map.version&&stone.map.version);
}
for(const cap of [2,4,16])for(const mobile of [true,false])for(const enabled of [true,false])check(cap,mobile,enabled);
console.log("PASS mountain granite sharing, separate filters and graphics compatibility");
