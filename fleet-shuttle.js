// Upgrade the shared exterior buffers in place, including buses already claimed by players.
// Positions use the same side-atlas coordinates as tools/build_shuttle.py and shuttle_livery.py.
(function(){
"use strict";
const T=window.THREE;
// An existing installation may still cache the former single-primitive file at the unversioned URL.
const modelURL=new URL("models/shuttle.json",document.baseURI);
const scriptURL=document.currentScript?.src;
modelURL.searchParams.set("v",scriptURL&&new URL(scriptURL).searchParams.get("v")||"doors-1");
const z=u=>10*((u-1)/1022-.5);
const gates=[[z(910),z(989)],[z(442),z(551)]];
const sill=2.98-(251-1)/254*(2.98-.35);
const lintel=2.98-(39-1)/254*(2.98-.35);
const material=new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.7});
// 그려 둔 창은 어두운 유리로, 흰색과 남색 판은 투명막 도장으로 비춘다. 창은 아틀라스에서 짙고 푸르스름한 칸으로 가린다.
material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vBus;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\nvBus=position;");
  shader.fragmentShader=shader.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vBus;")
    .replace("#include <lights_physical_fragment>",`float busCoat=0.;
#ifdef USE_MAP
{
  vec3 ink=diffuseColor.rgb;float most=max(ink.r,max(ink.g,ink.b));
  vec2 cell=vMapUv;
  bool tyre=cell.x>.5&&cell.y>.5&&cell.y<.75,roof=cell.y>.75;
  float pane=tyre||roof?0.:(1.-smoothstep(.17,.24,most))*smoothstep(.48,.62,ink.g/max(ink.b,.001));
  // 가로 띠의 맨 아래(고무 턱)는 유리가 아니다
  float band=cell.y<.5?fract(cell.y*4.):0.;pane*=1.-smoothstep(.955,.965,band);
  diffuseColor.rgb=mix(ink,ink*vec3(.42,.36,.33)+vec3(.004,.006,.007),pane);
  roughnessFactor=tyre?.82:mix(.42,.06,pane);
  float splash=(tyre||roof||cell.y>.5)?0.:smoothstep(.72,.97,band);
  float n=fract(sin(dot(floor(vBus.zy*vec2(26.,40.)),vec2(41.3,289.1)))*43758.5453);
  splash*=.16+.10*n;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.18,.15),splash);
  roughnessFactor=mix(roughnessFactor,.85,splash);
  busCoat=tyre?0.:mix(1.,.8,pane)*(1.-splash*2.);
}
#endif
#include <lights_physical_fragment>`)
    .replace("#include <lights_fragment_end>",`#include <lights_fragment_end>
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
{
  vec3 busView=normalize(vViewPosition);
  float busFresnel=.04+.96*pow(1.-saturate(dot(normal,busView)),5.);
  reflectedLight.indirectSpecular+=busCoat*busFresnel*getIBLRadiance(busView,normal,.06);
  reflectedLight.indirectDiffuse*=1.-busCoat*busFresnel;
}
#endif`);
};
material.customProgramCacheKey=()=>"gwShuttle1";
const geometries=new Map(),data=new Map();
function upgrade(name,source){
  data.set(name,source);
  const g=geometries.get(name);
  if(g){g.dispose();g.copy(source);}
}
function share(mesh){
  const key=mesh.name;
  if(!geometries.has(key)){
    geometries.set(key,mesh.geometry);
    if(data.has(key))upgrade(key,data.get(key));
  }else{mesh.geometry.dispose();mesh.geometry=geometries.get(key);}
  mesh.material=material;
}
async function load(){
  const loader=T.GLTFLoader?Promise.resolve():new Promise((resolve,reject)=>{
    const script=document.createElement("script");script.src="gltf-loader.js";script.onload=resolve;script.onerror=reject;
    document.head.append(script);
  });
  const [buffer]=await Promise.all([fetch(modelURL).then(r=>{
    if(!r.ok)throw Error("Shuttle model "+r.status);return r.text();
  }),loader]);
  const gltf=await new T.GLTFLoader().parseAsync(buffer,"models/");
  for(const mesh of gltf.scene.children){
    if(!mesh.isMesh)continue;
    upgrade(mesh.name,mesh.geometry);
  }
  const body=gltf.scene.getObjectByName("body");
  if(!body?.material.map||data.size!==5)throw Error("Incomplete shuttle livery");
  material.copy(body.material);material.metalness=0;material.map.anisotropy=2;material.needsUpdate=true;
  return true;
}
const ready=load().catch(e=>{console.warn("Shuttle livery",e);return false;});
window.FleetShuttle={share,gates,sill,lintel,ready,get textured(){return !!material.map;}};
})();
