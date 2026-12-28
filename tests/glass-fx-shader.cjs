// Run: node tests/glass-fx-shader.cjs   (GPU 없음. glslangValidator 가 있으면 완성된 셰이더 문법까지 본다)
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),cp=require("node:child_process");
const root=path.join(__dirname,".."),THREE=require(root+"/three.min.js"),read=f=>fs.readFileSync(path.join(root,f),"utf8");
{// 구름 지도와 해 방향은 render.js 가 안개 조각에 선언한다. 실제 조각을 그대로 떼어 와 끼운다
  const r=read("render.js"),proj=r.match(/const CLOUD_PROJECTION=`([\s\S]*?)`;/)[1],C=THREE.ShaderChunk;
  C.fog_pars_fragment=r.match(/C\.fog_pars_fragment=`([\s\S]*?)`;/)[1].replace("${CLOUD_PROJECTION}",proj);
  for(const k of ["fog_pars_vertex","fog_vertex"])C[k]=JSON.parse(r.match(new RegExp("C\\."+k+"=(\".*?\");"))[1]);
}
const hasGlslang=cp.spawnSync("glslangValidator",["-v"]).status===0;
function load(search,ua){
  const window={THREE,innerWidth:1440,innerHeight:900};
  const run=f=>new Function("window","location","navigator","setInterval","innerWidth","innerHeight",read(f)+"\n")
    (window,{search},{userAgent:ua||"node",deviceMemory:8},()=>0,1440,900);
  global.window=window;global.NightLights=undefined;run("night-lights.js");run("glass-fx.js");return window;
}
function resolve(s){return s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm,(m,n)=>{assert(THREE.ShaderChunk[n]!==undefined,n);return resolve(THREE.ShaderChunk[n]);});}
function unroll(s){return s.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g,
  (m,a,b,body)=>{let o="";for(let i=+a;i<+b;i++)o+=body.replace(/\[\s*i\s*\]/g,"["+i+"]").replace(/UNROLLED_LOOP_INDEX/g,i);return o;});}
const counts={NUM_DIR_LIGHTS:1,NUM_SPOT_LIGHTS:0,NUM_SPOT_LIGHT_MAPS:0,NUM_SPOT_LIGHT_COORDS:0,NUM_RECT_AREA_LIGHTS:0,NUM_POINT_LIGHTS:0,NUM_HEMI_LIGHTS:1,NUM_DIR_LIGHT_SHADOWS:1,NUM_SPOT_LIGHT_SHADOWS:0,NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS:0,NUM_POINT_LIGHT_SHADOWS:0,NUM_CLIPPING_PLANES:0,UNION_CLIPPING_PLANES:0};
function validate(name,sh,kind){
  if(!hasGlslang)return;
  const defs="#define USE_MAP\n#define MAP_UV uv\n#define USE_UV\n#define USE_EMISSIVEMAP\n#define EMISSIVEMAP_UV uv\n#define USE_COLOR\n#define USE_FOG\n#define FOG_EXP2\n#define USE_SHADOWMAP\n#define SHADOWMAP_TYPE_PCF\n"+
    (kind==="standard"?"#define USE_ROUGHNESSMAP\n#define ROUGHNESSMAP_UV uv\n#define USE_METALNESSMAP\n#define METALNESSMAP_UV uv\n#define USE_ENVMAP\n#define ENVMAP_TYPE_CUBE_UV\n#define ENVMAP_MODE_REFLECTION\n#define ENVMAP_BLENDING_MULTIPLY\n#define CUBEUV_TEXEL_WIDTH 0.001\n#define CUBEUV_TEXEL_HEIGHT 0.001\n#define CUBEUV_MAX_MIP 8.0\n":"");
  const both="#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\nprecision highp samplerCube;\n#define texture2D texture\n#define textureCube texture\n#define texture2DLodEXT textureLod\nuniform mat4 viewMatrix;\nuniform vec3 cameraPosition;\nuniform bool isOrthographic;\n"+defs;
  const vs=both+"#define attribute in\n#define varying out\nuniform mat4 modelMatrix,modelViewMatrix,projectionMatrix;uniform mat3 normalMatrix;\nattribute vec3 position,normal,color;attribute vec2 uv;\n"+sh.vertexShader;
  const enc="vec4 linearToOutputTexel(vec4 v){return v;}\n";
  const fsrc=both+"#define varying in\nlayout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n"+enc+sh.fragmentShader;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"glfx-"));
  for(const [ext,src] of [["vert",vs],["frag",fsrc]]){
    let s=resolve(src);for(const k in counts)s=s.replace(new RegExp("\\b"+k+"\\b","g"),counts[k]);s=unroll(s).replace(/\baverage\b/g,"avgOf");
    const f=path.join(dir,name+"."+ext);fs.writeFileSync(f,s);
    const r=cp.spawnSync("glslangValidator",[f],{encoding:"utf8"});assert.equal(r.status,0,name+"."+ext+"\n"+r.stdout.slice(0,2500));
  }
  fs.rmSync(dir,{recursive:true,force:true});
}
let n=0;
for(const search of ["","?gfx=low"])for(const kind of ["standard","phong"])for(const world of [false,true]){
  const w=load(search),G=w.GlassFX,m=kind==="standard"?new THREE.MeshStandardMaterial():new THREE.MeshPhongMaterial();
  m.onBeforeCompile=sh=>{sh.uniforms.orig={value:1};};m.customProgramCacheKey=()=>"orig";
  w.NightLights.patch(m,world?{world:{w:3.6,h:3.8},kind:"lab"}:{cells:[4,4],kind:"dorm"});
  const key=m.customProgramCacheKey();assert(key.includes("orig")&&key.includes("nl4")&&key.includes("glass2"),key);
  const hook=m.onBeforeCompile;w.NightLights.patch(m,{});G.patch(m);assert.equal(m.onBeforeCompile,hook,"두 번 붙지 않는다");
  const lib=THREE.ShaderLib[kind==="standard"?"standard":"phong"],sh={uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};
  hook.call(m,sh,null);assert.equal(sh.uniforms.orig.value,1);assert.equal(sh.uniforms.glU,G.uniforms.glU);
  const f=sh.fragmentShader;assert(f.indexOf("float nlFoot=")<f.indexOf("*glNs+glE"),"밤 창 다음에 유리 발광");
  assert(!f.includes("#include <emissivemap_fragment>"),"gfx-plus 옛 창 반사가 붙을 자리를 남기지 않는다");
  assert.equal(f.includes("#define GLASS_LOW"),search!=="");
  assert(!/glCube/.test(f)&&(f.match(/textureLod\(gwCloudMap/g)||[]).length===3,"하늘은 구름 지도로만 비춘다");
  validate(kind+(world?"-w":"")+(search?"-low":""),sh,kind);n++;
}
{// 투명 유리, 렘버트는 건드리지 않는다
  const w=load(""),a=new THREE.MeshStandardMaterial({transparent:true}),b=new THREE.MeshLambertMaterial();
  for(const m of [a,b]){const h=m.onBeforeCompile;w.GlassFX.patch(m);assert.equal(m.onBeforeCompile,h);}n++;
}
{// 유리 자리 재기: 색인 사각형과 풀어 쓴 삼각형, 축 방향이 셰이더(-nz,nx)와 같다
  const w=load("");
  for(const indexed of [true,false]){
    const g=new THREE.PlaneGeometry(2,1.5).translate(10,5,3),q=indexed?g:g.toNonIndexed();
    for(const _ of w.GlassFX.measure(q));
    const z=q.attributes.glz,p=q.attributes.position;
    for(let i=0;i<p.count;i++){assert.equal(z.getX(i),Math.round((-p.getX(i)+11)*200));assert.equal(z.getY(i),Math.round((5.75-p.getY(i))*200));assert.equal(z.getZ(i),400);assert.equal(z.getW(i),300);}
  }
  const big=new THREE.PlaneGeometry(7.2,3);for(const _ of w.GlassFX.measure(big));assert.equal(big.attributes.glz.getZ(0),-720,"나눈 칸은 음수로 알린다");n++;
}
{// Geometry inputs may be packed, but the generated glass coordinates must be writable.
  const w=load(""),cold=new WeakMap();
  let wakes=0,reads=0;
  w.MemDiet={batchView(a){reads++;return cold.get(a)??a.array;}};
  function fold(a){
    cold.set(a,a.array);
    Object.defineProperty(a,"array",{configurable:true,get(){wakes++;return cold.get(a);}});
  }
  for(const indexed of [true,false]){
    const g=new THREE.PlaneGeometry(16,8,104,70),q=indexed?g:g.toNonIndexed();
    if(!indexed)q.setAttribute('normal',new THREE.BufferAttribute(Int8Array.from(q.attributes.normal.array,x=>Math.round(x*127)),3,true));
    for(const _ of w.GlassFX.measure(q)){}
    const z=q.attributes.glz,ref=z.array.slice();
    assert(ref.some(x=>x!==0));
    z.array.fill(0);
    for(const a of [q.attributes.position,q.attributes.normal,q.index])if(a)fold(a);
    reads=0;
    for(const _ of w.GlassFX.measure(q)){}
    assert.equal(wakes,0,"measuring glass must not restore the input arrays");
    assert.equal(reads,indexed?3:2);
    assert.equal(q.attributes.glz,z);
    assert.deepEqual(z.array,ref);
    n++;
  }
}
{// 가까이용 창(facade-instances): 벽 방향과 좌우 뒤집힘에 상관없이 판 왼쪽 끝이 한 점이고, 창살이 하나면 판 폭은 창의 반이다
  const w=load("");global.THREE=THREE;global.GlassFX=w.GlassFX;const run=f=>new Function("window",read(f))(w);run("facade-opening.js");run("facade-instances.js");
  const jobs=[];w.BuildQueue={slices(_,step){jobs.push(step);}};
  for(const [a,c,nn] of [[[0,0],[3.6,0],[0,1]],[[303.6,0],[300,0],[0,1]],[[5,3.6],[5,0],[-1,0]],[[5,0],[5,3.6],[-1,0]]]){
    const lod=w.FacadeInstances.create((t,u,v)=>[u,v],true),scene=new THREE.Scene(),geo=new THREE.BufferGeometry(),acc={indices:[]};
    lod.define(0,{left:.7,right:2.9,bottom:.8,top:3,depth:.24,glassTile:1,frame:.06,verticals:[.5],horizontals:[],frameColor:"#888888",revealColor:"#999999"});
    const b={name:"q",bb:[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[0],c[0]),Math.max(a[1],c[1])],mesh:new THREE.Mesh()};
    lod.begin(b,acc);lod.record(b,acc,0,a,c,nn,0,3.8);acc.indices.push(0,1,2,0,2,3);geo.setIndex(acc.indices);geo.addGroup(0,6,0);
    lod.bind(new THREE.Mesh(geo,[new THREE.MeshStandardMaterial()]),[b],scene);lod.update({camera:{position:{x:a[0],z:a[1]}}},false);while(jobs.length)jobs.shift()(Infinity);
    const g=scene.getObjectByName("facade-glazing-q").geometry,z=g.attributes.glz,p=g.attributes.position;let panes=0;
    for(let i=0;i<p.count;i+=4){const o=[0,1,2,3].map(k=>-nn[1]*p.getX(i+k)+nn[0]*p.getZ(i+k)-z.getX(i+k)/200),t=[0,1,2,3].map(k=>p.getY(i+k)+z.getY(i+k)/200);
      assert(Math.max(...o)-Math.min(...o)<.02&&Math.max(...t)-Math.min(...t)<.02,"유리 자리 "+o+" / "+t);if(Math.abs(z.getZ(i)-220)<=1)panes++;}
    assert.equal(panes,1);
  }n++;
}
{const w=load("?glass=0");assert(w.GlassFX.off);const m=new THREE.MeshStandardMaterial();w.NightLights.patch(m,{cells:[1,1]});assert(!m.customProgramCacheKey().includes("glass2"));n++;}
console.log("PASS: glass-fx "+n+" cases"+(hasGlslang?" (glslang 문법 검사 포함)":" (glslang 없음, 문법 검사 생략)"));
