// Run: node tests/night-runtime-uniforms.cjs
// Production NightLights timer with synthetic atlas materials. No renderer or GPU.
const fs=require("node:fs"),path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"..","night-lights.js"),"utf8");
function suite(source,search=""){
  class Vec{constructor(...v){this.set(...v)}set(x,y,z,w){Object.assign(this,{x,y,z,w});return this}}
  class Color{set(){this.r=.8;this.g=.7;this.b=.6;return this}}
  class Material{constructor(uuid,map){Object.assign(this,{uuid,isMaterial:true,userData:{},emissiveMap:map});}onBeforeCompile(){}customProgramCacheKey(){return ""}}
  const shared={},img={_nlFull:false},atlas={source:shared,image:img},base=new Material("base",atlas);
  const chunk=new Material("chunk",{source:shared,image:img}),other=new Material("unrelated",{source:{},image:{}});
  let timer,scans=0,hour=21;
  const G={hourOf:()=>hour,t:1260,MATS:{brick:[null,base]},scene:{traverse(fn){scans++;fn({material:[chunk,other]})}}};
  const window={THREE:{Material,Color,Vector2:Vec,Vector3:Vec,Vector4:Vec},__g:G,BUILDINGS:{ready:false}};
  new Function("window","location","setInterval","performance","URLSearchParams",source)(
    window,{search},(fn,ms)=>{if(ms!==250)throw Error("Unexpected update interval");timer=fn;},{now:()=>1000},URLSearchParams);
  const api=window.NightLights;let count=0;
  const check=(v,label)=>{if(!v)throw Error(label);count++};
  const close=(a,b)=>Math.abs(a-b)<1e-9;
  timer();
  if(search){
    check(api.off&&api.level("lab",.6)===1,"Opt-out retains baseline emission");
    check(api.patch(base,{cells:"auto"})===base&&!base.userData.nlU,"Opt-out skips explicit patch");
    check(scans===0&&!chunk.userData.nlU,"Opt-out skips automatic scan");return count;
  }
  check(!base.userData.nlU&&scans===0,"Wait for building shader handoff");
  window.BUILDINGS.ready=true;timer();
  check(scans===1&&api.patched===2,"Scan patches atlas and shared-source debris only");
  check(!other.userData.nlU,"Unrelated emission is not patched");
  const u=base.userData.nlU,cu=chunk.userData.nlU,hook=base.onBeforeCompile;
  check(u!==cu,"Per-material atlas options stay separate");
  check(u.nlCells.value.x===4&&u.nlCells.value.y===4&&close(u.nlOpt.value.z,.2),"Legacy atlas cell count and mask base");
  img._nlFull=true;timer();
  check(u.nlCells.value.x===8&&u.nlCells.value.y===8&&u.nlOpt.value.z===1,"Late full atlas updates existing uniforms");
  check(cu.nlCells.value.x===8&&cu.nlOpt.value.z===1,"Shared-source debris follows atlas metadata");
  check(base.onBeforeCompile===hook&&api.patched===2,"Atlas update does not relink or duplicate hooks");
  const sh={uniforms:{},vertexShader:"#include <common>\n#include <begin_vertex>",fragmentShader:"#include <common>\n#include <emissivemap_fragment>"};
  base.onBeforeCompile(sh);
  check(sh.uniforms.nlR===api.uniforms.nlR&&sh.uniforms.nlCells===u.nlCells,"Shader shares live uniform references");
  check(close(sh.uniforms.nlR.value.z,.40),"21h library illumination");
  hour=24;G.t=1440;timer();
  check(close(sh.uniforms.nlR.value.z,.045)&&sh.uniforms.nlMin.value===1440,"Midnight illumination and clock update");
  check(close(api.ratio("lab",0),api.ratio("lab",24)),"Midnight ratio wraps without discontinuity");
  check(close(api.ratio("dorm",6),api.ratio("dorm",30)),"Dawn ratio wraps without discontinuity");
  api.bright=.5;timer();
  check(close(sh.uniforms.nlGain.value,.26),"Brightness updates without recompilation");
  for(let i=0;i<10;i++)timer();
  check(scans>=2&&api.patched===2&&base.onBeforeCompile===hook,"Repeated scans do not stack shader hooks");
  return count;
}
console.log("PASS: "+(suite(source)+suite(source,"?nl=0"))+" NightLights runtime uniform assertions (not WebGL)");
