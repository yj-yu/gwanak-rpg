// node tests/veg-shader.cjs   나무, 관목(nature-kit.js)과 땅(ground-detail.js) 셰이더 문법, 먼 나무 바꾸기 검사(GPU 없음, glslangValidator 가 있을 때만 문법까지)
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process"),vm=require("node:vm");
const root=path.join(__dirname,".."),read=f=>fs.readFileSync(path.join(root,f),"utf8"),T=require(root+"/three.min.js");
const glslang=cp.spawnSync("glslangValidator",["-v"]).status===0;
const woodland=[...read("index.html").matchAll(/<script>([\s\S]*?)<\/script>/g)].find(([,s])=>s.includes("window.WoodlandTrees ="))[1];
const resolve=s=>s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm,(m,n)=>{assert(T.ShaderChunk[n]!==undefined,n);return resolve(T.ShaderChunk[n]);});
const unroll=s=>s.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g,
  (m,a,b,body)=>{let o="";for(let i=+a;i<+b;i++)o+=body.replace(/\[\s*i\s*\]/g,"["+i+"]").replace(/UNROLLED_LOOP_INDEX/g,i);return o;});
const counts={NUM_DIR_LIGHTS:1,NUM_SPOT_LIGHTS:0,NUM_SPOT_LIGHT_MAPS:0,NUM_SPOT_LIGHT_COORDS:0,NUM_RECT_AREA_LIGHTS:0,NUM_POINT_LIGHTS:0,NUM_HEMI_LIGHTS:1,NUM_DIR_LIGHT_SHADOWS:1,NUM_SPOT_LIGHT_SHADOWS:0,NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS:0,NUM_POINT_LIGHT_SHADOWS:0,NUM_CLIPPING_PLANES:0,UNION_CLIPPING_PLANES:0};
function validate(name,sh,defs,color){
  if(!glslang)return;
  const both="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp samplerCube;\nprecision highp sampler2DArray;\n#define texture2D texture\n#define textureCube texture\n#define texture2DGradEXT textureGrad\n#define SHADER_TYPE MeshLambertMaterial\n#define USE_MAP\n#define MAP_UV uv\n#define USE_FOG\n#define USE_SHADOWMAP\n#define SHADOWMAP_TYPE_PCF\n#define USE_ALPHATEST\n"+defs+
    "uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n";
  const vs=both+"#define attribute in\n#define varying out\nuniform mat4 modelMatrix,modelViewMatrix,projectionMatrix;uniform mat3 normalMatrix;\nattribute vec3 position,normal;attribute vec2 uv;\n"+
    (color?`attribute vec${color} color;\n`:"")+"#ifdef USE_INSTANCING\nattribute mat4 instanceMatrix;\n#endif\n#ifdef USE_INSTANCING_COLOR\nattribute vec3 instanceColor;\n#endif\n"+sh.vertexShader;
  const fsrc=both+"#define varying in\nlayout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\nvec4 linearToOutputTexel(vec4 v){return v;}\n"+sh.fragmentShader;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"veg-"));
  for(const [ext,src] of [["vert",vs],["frag",fsrc]]){
    let s=resolve(src);for(const k in counts)s=s.replace(new RegExp("\\b"+k+"\\b","g"),counts[k]);
    const f=path.join(dir,name+"."+ext);fs.writeFileSync(f,unroll(s).replace(/\baverage\b/g,"avgOf"));
    const r=cp.spawnSync("glslangValidator",[f],{encoding:"utf8"});assert.equal(r.status,0,name+"."+ext+"\n"+r.stdout.slice(0,2500));
  }
  fs.rmSync(dir,{recursive:true,force:true});
}
const lambert=()=>({uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader});
class Loader{load(){const t=new T.Texture();t.image={width:4,height:4};return t;}}
let n=0;
for(const search of ["?gfx=high","?gfx=low"])for(const season of ["spring","winter"]){
  const canvas={getContext:()=>new Proxy({},{get:(_,k)=>k==="getImageData"||k==="createImageData"?(a,b,w=a,h=b)=>({data:new Uint8ClampedArray(w*h*4)}):()=>({addColorStop(){}})})};
  const ctx={THREE:{...T,ImageLoader:class{load(){}},TextureLoader:Loader},URLSearchParams,location:{search},navigator:{userAgent:"desktop"},screen:{width:1920,height:1080},innerWidth:1280,innerHeight:900,
    console,setTimeout,performance,requestAnimationFrame(){},document:{createElement:()=>canvas,body:{dataset:{season}}}};
  ctx.window=ctx;vm.runInNewContext(woodland,ctx);vm.runInNewContext(read("nature-kit.js"),ctx);
  const W=ctx.WoodlandTrees,K=ctx.NatureKit;
  for(const kind of ["broad","pine","azalea"]){
    const m=W.material(kind),sh=lambert();m.onBeforeCompile(sh,{});
    validate(kind,sh,"#define USE_COLOR_ALPHA\n#define DOUBLE_SIDED\n#define USE_INSTANCING\n#define USE_INSTANCING_COLOR\n",4);
    validate(kind+"-single",sh,"#define USE_COLOR_ALPHA\n#define DOUBLE_SIDED\n",4);n++;
  }
  // 옛 아틀라스 자리를 읽는 십자판(campus-dressing.js 의 먼 나무)은 새 아틀라스에서 꽃 칸까지 읽어 흰 막대사탕이 된다. 싼 나무 꼴로 바뀌어야 한다
  const scene=new T.Scene();
  for(const pine of [false,true]){
    const g=new T.BufferGeometry(),p=[],u=[],c=[];
    for(let i=0;i<2;i++)for(const [s,v] of [[-1,0],[1,0],[1,1],[-1,1]]){p.push(i?0:s*3,v*8,i?s*3:0);u.push(((s+1)/2)/(pine?2:1),.25+.75*v);c.push(1,1,1,1);}
    for(const [k,a,q] of [["position",p,3],["normal",p,3],["uv",u,2],["color",c,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,q));g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
    const im=new T.InstancedMesh(g,W.material(pine?"pine":"broad"),1);im.name=pine?"pine":"broad";scene.add(im);
  }
  ctx.__g={scene,camera:new T.PerspectiveCamera()};K.veg.adopt();
  for(const im of scene.children){assert(im.geometry.attributes.gwVeg,"먼 나무 "+im.name);assert.equal(im.geometry.index.count/3,16);}
  for(const [kind,limit] of [["broad",64],["pine",60],["azalea",100],["boxwood",110]])assert(K.veg.geometry(kind).index.count/3<=limit,kind+" "+K.veg.geometry(kind).index.count/3);
}
for(const low of [true,false]){
  const ctx={THREE:T,URLSearchParams,location:{search:""},navigator:{userAgent:"desktop"},innerWidth:1280,innerHeight:900,console,setTimeout,document:{body:{dataset:{}}}};ctx.window=ctx;
  const mark='let season="";',src=read("ground-detail.js");assert(src.includes(mark));vm.runInNewContext(src.replace(mark,"API.testHook=hook;API.testDress=dressHook;"+mark),ctx);
  ctx.GroundDetail.low=low;const m=new T.MeshLambertMaterial({map:new T.Texture()}),sh=lambert();ctx.GroundDetail.testHook(m);m.onBeforeCompile(sh,{});validate("ground"+(low?"-low":""),sh,"",0);n++;
  // campus-dressing.js 의 바닥 조각 재질에 이어 붙이는 고리(vG 는 그쪽 셰이더의 이름이다)
  assert(read("campus-dressing.js").includes("varying vec3 vG;"));const d=new T.MeshLambertMaterial(),ds=lambert();d.customProgramCacheKey=()=>"dress";
  d.onBeforeCompile=s=>{s.vertexShader="varying vec3 vG;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvG=position;");s.fragmentShader="varying vec3 vG;\n"+s.fragmentShader;};
  ctx.GroundDetail.testDress(d);d.onBeforeCompile(ds,{});assert(ds.fragmentShader.includes("litter+soil"));validate("dress",ds,"",0);
}
console.log("veg-shader ok",n,glslang?"":"(glslangValidator 없음: 문법은 못 봄)");
