// node tests/wall-wear.cjs   외벽 풍화 셰이더(wall-wear.js): 브라우저 없이 조각이 제자리에 들어가는지 보고, glslangValidator 가 있으면 문법까지 검사한다
const fs=require('fs'),path=require('path'),vm=require('vm'),os=require('os'),{spawnSync}=require('child_process');
const root=path.resolve(__dirname,'..'),T=require(root+'/three.min.js');
let failed=0;const ok=(name,v,note)=>{if(!v)failed++;console.log(v?'통과':'실패',name,note||'');};
function load(search,tier){
  const w={THREE:T,GFX:{tier},innerWidth:1200,innerHeight:900};w.window=w;
  Object.assign(w,{location:{search},navigator:{userAgent:'node'},URLSearchParams,console,performance,setTimeout:()=>0,setInterval:()=>0});
  vm.runInNewContext(fs.readFileSync(root+'/wall-wear.js','utf8'),w);return w.WallWear;
}
const resolve=s=>s.replace(/^[ \t]*#include +<([\w\d./]+)>/gm,(m,n)=>{if(T.ShaderChunk[n]===undefined)throw Error('chunk '+n);return resolve(T.ShaderChunk[n]);});
const count=(s,o)=>s.replace(/NUM_DIR_LIGHT_SHADOWS/g,1).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS|NUM_SPOT_LIGHT_COORDS|NUM_SPOT_LIGHT_MAPS|NUM_SPOT_LIGHT_SHADOWS|NUM_POINT_LIGHT_SHADOWS|NUM_RECT_AREA_LIGHTS|NUM_SPOT_LIGHTS|NUM_POINT_LIGHTS/g,0).replace(/NUM_DIR_LIGHTS/g,1).replace(/NUM_HEMI_LIGHTS/g,1).replace(/UNION_CLIPPING_PLANES|NUM_CLIPPING_PLANES/g,0);
const unroll=s=>s.replace(/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g,(m,a,b,body)=>{let o='';for(let i=+a;i<+b;i++)o+=body.replace(/\[\s*i\s*\]/g,'['+i+']').replace(/UNROLLED_LOOP_INDEX/g,i);return o;});
const head='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision mediump sampler2DShadow;\n#define texture2D texture\n';
const common='#define USE_MAP\n#define MAP_UV uv\n#define USE_COLOR\n#define USE_SHADOWMAP\n#define SHADOWMAP_TYPE_PCF\n#define USE_FOG\n#define USE_EMISSIVEMAP\n#define EMISSIVEMAP_UV uv\n';
function source(mat,sh){
  const std=mat.isMeshStandardMaterial,maps=common+(std&&mat.roughnessMap?'#define USE_ROUGHNESSMAP\n#define ROUGHNESSMAP_UV uv\n#define USE_METALNESSMAP\n#define METALNESSMAP_UV uv\n':'');
  const vs=head+'#define varying out\n#define attribute in\n'+maps+'uniform mat4 modelMatrix,modelViewMatrix,projectionMatrix,viewMatrix;uniform mat3 normalMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;in vec3 position;in vec3 normal;in vec2 uv;in vec3 color;\n'+unroll(count(resolve(sh.vertexShader)));
  const enc='vec4 LinearTransferOETF(in vec4 v){return v;}vec4 linearToOutputTexel(vec4 v){return LinearTransferOETF(v);}\n';
  const fs=head+'#define varying in\nlayout(location=0) out highp vec4 pc_fragColor;\n#define gl_FragColor pc_fragColor\n'+maps+'uniform mat4 viewMatrix;uniform vec3 cameraPosition;uniform bool isOrthographic;\n#define OPAQUE\n'+enc+unroll(count(resolve(sh.fragmentShader)));
  return {vs,fs};
}
const glslang=spawnSync('glslangValidator',['--version']).status===0,dir=fs.mkdtempSync(path.join(os.tmpdir(),'ww-'));
function check(name,W,mat,o,other){
  W.patch(mat,o);
  if(other)other(mat);
  const lib=T.ShaderLib[mat.isMeshStandardMaterial?'physical':'lambert'];
  const sh={uniforms:{},vertexShader:lib.vertexShader,fragmentShader:lib.fragmentShader};
  mat.onBeforeCompile(sh,{capabilities:{isWebGL2:true}});
  ok(name+' 유리 가림과 되돌림',/wwKeep=diffuseColor\.rgb/.test(sh.fragmentShader)&&/diffuseColor\.rgb=wwKeep/.test(sh.fragmentShader));
  if(!glslang)return;
  const s=source(mat,sh);for(const k in s)s[k]=s[k].replace(/\baverage\b/g,'average3');// glslang 의 내장 이름과 겹친다
  for(const [ext,code] of [['vert',s.vs],['frag',s.fs]]){
    const f=path.join(dir,'x.'+ext);fs.writeFileSync(f,code);
    const r=spawnSync('glslangValidator',[f],{encoding:'utf8'});
    const lines=code.split('\n'),first=(r.stdout.match(/ERROR: \S+?:(\d+):/)||[])[1];
    ok(name+' '+ext,r.status===0,r.status?r.stdout.split('\n').slice(1,5).join('\n')+'\n>> '+(first?lines[first-1]:''):'');
  }
}
const tex=()=>new T.Texture(),K=load('','high').K;
const table={cells:[8,4],size:[3.6,3.8],inset:[.004,.004],cls:[K.BRICK,K.CONC,[K.BRICK,.21,.068],K.PAINT]};
for(const tier of ['high','low'])for(const off of ['','?wear=0']){
  const W=load(off,tier),tag=tier+(off||'');
  check('표준 재질 아틀라스 '+tag,W,new T.MeshStandardMaterial({map:tex(),roughnessMap:tex(),metalnessMap:tex()}),table);
  check('표준 재질 자동 '+tag,W,new T.MeshStandardMaterial({map:tex()}),{kind:K.AUTO});
  check('램버트 아틀라스 '+tag,W,new T.MeshLambertMaterial({map:tex()}),table);
  check('램버트 자동 '+tag,W,new T.MeshLambertMaterial({map:tex()}),{kind:K.AUTO,glass:'dark'});
}
{// 먼저 걸린 훅을 보존하고, 한 번만 붙는다
  const W=load('','high'),m=new T.MeshLambertMaterial();let n=0;m.onBeforeCompile=()=>{n++;};
  W.patch(m,{kind:K.PAINT});const f=m.onBeforeCompile;W.patch(m,{kind:K.PAINT});ok('두 번 붙이지 않음',f===m.onBeforeCompile);
  m.onBeforeCompile({uniforms:{},vertexShader:'',fragmentShader:''},{capabilities:{isWebGL2:true}});ok('앞 훅 보존',n===1);
  ok('캐시 열쇠가 품질을 구분',load('','low').patch(new T.MeshLambertMaterial(),{}).customProgramCacheKey()!==load('','high').patch(new T.MeshLambertMaterial(),{}).customProgramCacheKey());
}
fs.rmSync(dir,{recursive:true,force:true});
console.log(failed?'실패 '+failed:'모두 통과'+(glslang?'':' (glslangValidator 없음: 문법 검사 생략)'));process.exit(failed?1:0);
