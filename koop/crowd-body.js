// 먼 군중(crowd.js)의 몸: KO-OP 거리 시민 아키타입(avatar-assets/citizens, Quaternius CC0를 구운 것)과
// 구워 둔 걷기, 서기 뼈 텍스처(walk-bones.bin)로 그린다. 모든 아키타입을 지오메트리 하나로 합치고(npc-geo.js merge),
// 인스턴스가 고른 아키타입이 아닌 정점은 정점 셰이더 첫머리에서 접어 버린다. 그리기 호출은 예전과 같다(가까운 묶음, 먼 묶음).
// 인스턴스 속성은 crowd.js 그대로: iC0 윗옷, iC1 아래옷, iC2 피부, iC3 머리카락, iC4 소품,
// iAnim = (걸음 위상(라디안), 걷는 정도 0~0.7, 표시 비트 + 32 * 아키타입 번호). 표시 비트 16 = 안경. iC4(소품)는 이 몸에선 쓰지 않는다.
import { create } from './npc/npc-geo.js';

const NAMES = ['kr-office-m', 'kr-office-f', 'kr-youth-m', 'kr-youth-f', 'kr-worker', 'kr-senior-m', 'kr-senior-f'];

function plain(THREE, src) {
  const g = new THREE.BufferGeometry(), a = src.attributes;
  const f = (attr, size) => {
    const n = attr.count, out = new Float32Array(n * size);
    for (let i = 0; i < n; i++) for (let k = 0; k < size; k++) out[i * size + k] = attr.getComponent ? attr.getComponent(i, k) : [attr.getX(i), attr.getY(i), attr.getZ(i)][k];
    return new THREE.BufferAttribute(out, size);
  };
  g.setAttribute('position', f(a.position, 3));
  g.setAttribute('normal', f(a.normal, 3));
  g.setAttribute('color', f(a.color, 3));
  g.setAttribute('uv', f(a.uv, 2));
  g.setIndex(new THREE.BufferAttribute(Uint32Array.from(src.index.array), 1));
  return g;
}

const GLSL_COMMON = `
uniform sampler2D uB;uniform float uT;
attribute vec3 aCol;attribute vec2 aBn;attribute float aKc;
attribute vec3 iC0;attribute vec3 iC1;attribute vec3 iC2;attribute vec3 iC3;attribute vec3 iAnim;
varying vec3 vCrCol;
vec4 _r0,_r1,_r2;bool _rd=false;
void bM(int b,int y0,int y1,float f,out vec4 r0,out vec4 r1,out vec4 r2){int x=b*3;r0=mix(texelFetch(uB,ivec2(x,y0),0),texelFetch(uB,ivec2(x,y1),0),f);r1=mix(texelFetch(uB,ivec2(x+1,y0),0),texelFetch(uB,ivec2(x+1,y1),0),f);r2=mix(texelFetch(uB,ivec2(x+2,y0),0),texelFetch(uB,ivec2(x+2,y1),0),f);}
void crBones(){
 int u=int(aBn.x+.5),b0=clamp(u/256,0,19),b1=clamp(u-b0*256,0,19);float w0=clamp(aBn.y,.5,1.);
 bool wk=iAnim.y>.3;int n=wk?16:4;float k=floor(iAnim.z/32.);
 float fp=wk?fract(iAnim.x*.15915494)*16.:fract(uT*.22+iAnim.x*.15915494)*4.,fr=fract(fp);
 int bs=int(k+.5)*48+(wk?0:16),i0=min(int(fp),n-1),y0=bs+i0,y1=bs+(i0+1)%n;
 bM(b0,y0,y1,fr,_r0,_r1,_r2);
 if(w0<.999&&b1!=b0){vec4 s0,s1,s2;bM(b1,y0,y1,fr,s0,s1,s2);float w1=1.-w0;_r0=_r0*w0+s0*w1;_r1=_r1*w0+s1*w1;_r2=_r2*w0+s2*w1;}
 _rd=true;}
`;
const FOLD = 'void main(){\n{float _ck=floor(iAnim.z/32.);if(abs(floor(aKc/16.)-_ck)>.5){gl_Position=vec4(0.,0.,2.,1.);return;}}';
const BEGIN = `#include <begin_vertex>
{int _k=int(aKc-floor(aKc/16.)*16.+.5);float _fl=mod(iAnim.z,32.);
 if(_k==7&&mod(floor(_fl/16.),2.)<.5)transformed=vec3(0.,1.2,0.);
 if(!_rd)crBones();vec4 _p4=vec4(transformed,1.);transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));
 vec3 bc=aCol;if(_k==1)bc=iC2;else if(_k==2)bc=iC3;else if(_k==3)bc=iC0;else if(_k==4)bc=iC1;else if(_k==6)bc=iC2*.7+vec3(.29,.1,.11);
 vCrCol=bc;}`;

function inject(sh, U, color) {
  Object.assign(sh.uniforms, U);
  let v = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL_COMMON).replace(/void\s+main\s*\(\s*\)\s*\{/, FOLD);
  if (color) v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ncrBones();objectNormal=normalize(vec3(dot(_r0.xyz,objectNormal),dot(_r1.xyz,objectNormal),dot(_r2.xyz,objectNormal)));');
  sh.vertexShader = v.replace('#include <begin_vertex>', BEGIN);
  if (color) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCrCol;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=vCrCol;');
}

export async function loadCrowdBody(THREE, base) {
  const get = async (p, t) => { const r = await fetch(new URL(p, base)); if (!r.ok) throw Error(p + ' ' + r.status); return t === 'b' ? r.arrayBuffer() : r.json(); };
  const man = await get('manifest.json'), ba = man.boneAnimation, ids = man.archetypes.map(a => a.id);
  const loader = new THREE.GLTFLoader(), gx = create(THREE);
  const [bin, ...gs] = await Promise.all([get(ba.file.split('/').pop(), 'b'), ...ids.map(id => NAMES.includes(id)
    ? loader.loadAsync(new URL(id + '.glb', base).href).then(gl => { let m = null; gl.scene.traverse(o => { if (!m && o.isMesh) m = o; }); return m && plain(THREE, m.geometry); })
    : null)]);
  const ready = gs.map(g => { if (!g) return null; const e = gx.eyes(g); if (!e.attributes.aCls) e.setAttribute('aCls', new THREE.BufferAttribute(new Float32Array(e.attributes.position.count), 1)); return e; });
  const G = gx.merge(ready);
  G.setAttribute('aCol', G.attributes.color); G.deleteAttribute('color');
  G.setAttribute('aBn', G.attributes.uv); G.deleteAttribute('uv');
  // 속성 칸이 16개뿐이라(인스턴스 행렬이 4칸) 아키타입 번호와 겉모습 분류를 한 칸에 담는다: 아키타입 * 16 + 분류
  { const kd = G.attributes.aKd.array, cl = G.attributes.aCls.array, kc = new Float32Array(kd.length); for (let i = 0; i < kd.length; i++) kc[i] = kd[i] * 16 + cl[i];
    G.setAttribute('aKc', new THREE.BufferAttribute(kc, 1)); G.deleteAttribute('aKd'); G.deleteAttribute('aCls'); }
  G.computeBoundingSphere();
  const i16 = new Int16Array(bin), f32 = new Float32Array(i16.length), qs = ba.quantScale || 2048;
  for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / qs;
  const tex = new THREE.DataTexture(f32, ba.texWidth, ba.texHeight, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.flipY = false; tex.needsUpdate = true;
  const U = { uB: { value: tex }, uT: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = sh => inject(sh, U, true); mat.customProgramCacheKey = () => 'crowd-koop-1';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = sh => inject(sh, U, false); depth.customProgramCacheKey = () => 'crowd-koop-depth-1';
  const arch = {}; man.archetypes.forEach((a, i) => { if (ready[i]) arch[a.id] = { k: i, h: a.heightM || 1.7 }; });
  return { geometry: G, material: mat, depth, uniforms: U, arch };
}
