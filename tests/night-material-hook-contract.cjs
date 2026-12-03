// Run: node tests/night-material-hook-contract.cjs
// Real shader injection functions, no GPU. Verify Standard facade hook composition.
const fs=require("node:fs");
const {join}=require("node:path");
const read=p=>fs.readFileSync(join(__dirname,"..",p),"utf8");
const nl=read("night-lights.js"),gp=read("gfx-plus.js");
let count=0;
function check(v,label){if(!v)throw Error(label);count++;}
class Vec {constructor(...v){this.set(...v)}set(x,y,z,w){Object.assign(this,{x,y,z,w});return this}}
class Color {set(){this.r=.8;this.g=.7;this.b=.6;return this}}
class Material {onBeforeCompile(){} customProgramCacheKey(){return this.onBeforeCompile.toString()}}
const T={Material,Color,Vector2:Vec,Vector3:Vec,Vector4:Vec};
const window={THREE:T};
new Function("window","location","setInterval","URLSearchParams",nl)(window,{search:""},()=>{},URLSearchParams);
const api=window.NightLights;
const noise=gp.match(/const NOISE=`[\s\S]*?`;/)[0];
const start=gp.indexOf("function installEffect(m,kind)"),end=gp.indexOf("function patch(m,kind)",start);
if(start<0||end<0)throw Error("GfxPlus injection fixture anchor missing");
const U=Object.fromEntries(["gpA","gpB","gpSkyT","gpSkyH","gpSun","gpHM"].map(k=>[k,{value:null}]));
const install=new Function("T","U",noise+"\n"+gp.slice(start,end)+"\nreturn installEffect;")(T,U);
const occurrences=(s,token)=>s.split(token).length-1;
for(const world of [false,true])for(const nightFirst of [false,true]){
  const m=new Material();Object.assign(m,{uuid:"qa",isMaterial:true,userData:{}});
  let called=0;
  m.onBeforeCompile=function(sh){called++;sh.fragmentShader+="\nvarying float vBLit;";sh.uniforms.original={value:1};};
  m.customProgramCacheKey=()=>"original-wall";
  const opts=world?{world:{w:3.2,h:3.6,y0:12},kind:"lab"}:{cells:[4,4],kind:"lab"};
  if(nightFirst){api.patch(m,opts);install(m,3);}else{install(m,3);api.patch(m,opts);}
  const hook=m.onBeforeCompile,key=m.customProgramCacheKey();
  api.patch(m,opts);
  check(m.onBeforeCompile===hook,"NightLights must not wrap a material twice");
  check(key===m.customProgramCacheKey()&&key.includes("original-wall")&&key.includes("gp3")&&key.includes(world?"nl4w":"nl4e"),"both shader cache keys survive");
  const sh={uniforms:{},vertexShader:"#include <common>\n#include <begin_vertex>",fragmentShader:"#include <common>\n#include <color_fragment>\n#include <emissivemap_fragment>\n#include <aomap_fragment>"};
  m.onBeforeCompile(sh,null);
  check(called===1&&sh.uniforms.original.value===1,"original facade callback survives exactly once");
  check(sh.uniforms.nlOpt===m.userData.nlU.nlOpt&&sh.uniforms.gpSun===U.gpSun,"both live uniform sets survive");
  check(occurrences(sh.vertexShader,"varying vec3 vNLW;")===1&&occurrences(sh.vertexShader,"varying vec3 vGpW;")===1,"both world coordinates declared once");
  check(sh.vertexShader.includes("nlw=instanceMatrix*nlw;")&&sh.vertexShader.includes("gpWP=instanceMatrix*gpWP;"),"instanced world position retained");
  check(sh.fragmentShader.includes("#define NL_BLIT")&&sh.fragmentShader.includes("#define NL_WORLD")===world,"building flags preserved");
  check(occurrences(sh.fragmentShader,"float nlFoot=")===1&&occurrences(sh.fragmentShader,"float gpWall=")===1,"both fragment effects present exactly once");
  const f=sh.fragmentShader;
  check(f.indexOf("#include <emissivemap_fragment>")<f.indexOf("float gpWall=")&&f.indexOf("float gpWall=")<f.indexOf("float nlFoot=")&&f.indexOf("float nlFoot=")<f.indexOf("#include <aomap_fragment>"),"GfxPlus emissive must precede NightLights mask");
}
console.log("PASS: "+count+" night material hook assertions (not WebGL)");
