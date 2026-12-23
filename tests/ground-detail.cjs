// node tests/ground-detail.cjs   땅 셰이더(ground-detail.js) 조립 검사. 브라우저 없이 훅 순서와 재질 훅 보존을 본다
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.join(__dirname,"..");const warn=console.warn;console.warn=()=>{};const T=require(path.join(root,"three.min.js"));console.warn=warn;
function load(search){
  const ctx={THREE:T,URLSearchParams,location:{search},navigator:{userAgent:"desktop"},innerWidth:1280,innerHeight:900,console,setTimeout,document:{body:{dataset:{}}}};
  ctx.window=ctx;let src=fs.readFileSync(path.join(root,"ground-detail.js"),"utf8");
  const mark='let season="";';assert(src.includes(mark));src=src.replace(mark,"API.testHook=hook;"+mark);vm.runInNewContext(src,ctx);return ctx.GroundDetail;}
const off=load("?grounddetail=0");assert.equal(off.ALPHA,255);assert.equal(off.PRACTICE_ALPHA,250);
for(const low of [true,false])for(const forestFirst of [true,false]){
  const api=load("");api.low=low;const m=new T.MeshLambertMaterial({map:new T.Texture()});
  const forest=()=>{const prev=m.onBeforeCompile;m.onBeforeCompile=function(s,r){prev.call(this,s,r);s.fragmentShader=s.fragmentShader
    .replace("#include <color_fragment>","#include <color_fragment>\n/*F1*/").replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n/*F2*/");};};
  if(forestFirst)forest();api.testHook(m);if(!forestFirst)forest();
  const sh={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};m.onBeforeCompile(sh,{});
  const f=sh.fragmentShader;for(const token of ["/*F1*/","/*F2*/","gdMask","vec3 gdBump"])assert(f.includes(token),token);
  assert(f.indexOf("smoothstep(0.5-e")<f.indexOf("/*F1*/"));assert(sh.vertexShader.includes("vWXZ=gw.xz"));
  const body=f.slice(f.indexOf("{vec3 lin=sampledDiffuseColor"),f.indexOf("diffuseColor.rgb=mix(lin,mix(nc"));
  if(low)assert.equal((body.match(/texture(2D|Grad)?\(/g)||[]).length,2,"낮음은 지면 텍스처를 두 번만 읽는다");
  else assert(f.includes("normal=normalize(normal+mat3(viewMatrix)*gdBump)"));
}
let sum=0;for(const n of ["grass","worn","soil","litter","stone","needle"])sum+=fs.statSync(path.join(root,"tex/ground-"+n+".webp")).size;
assert(sum<1.5e6);console.log("ground-detail ok",Math.round(sum/1024)+"KB");
