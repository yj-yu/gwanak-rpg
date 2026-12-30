/* 새로 보이는 것을 나눠 들이는 문지기 (draw-gate.js) window.DrawGate
   three 는 물체가 화면에 처음 들어오는 프레임에 그 그림, 정점을 모두 올리고 셰이더를 컴파일한다. 달리다가 건물 몇 채가 한꺼번에 들어오면 한 프레임에 70MB 를 올려 0.8초 멈춘 적이 있다(2026-12-27 측정).
   그래서 주 화면을 그릴 때 아직 준비되지 않은 물체는 몇 프레임 늦게 보여 준다.
   - 셰이더가 없으면 그리지 않는 틈에 몇 ms 씩 컴파일을 걸고(병렬 컴파일), 다 되면 들인다
   - 그림과 정점은 한 프레임에 BYTES 까지만. 하나가 그보다 크면 그 프레임에는 그것만
   - 카메라가 그 물체 둘레 25m 안에 있으면 바로 들인다(발밑의 땅, 눈앞의 벽이 비면 안 된다). 0.7초가 지나도 준비되지 않으면 그냥 들인다. 컴파일이 덜 끝난 셰이더는 그리면 거기서 멈추므로 3초까지 기다린다. 로딩 화면 뒤, 주인공, 다른 카메라와 굽기에는 끼어들지 않는다
   render.js 가 주 화면을 그리기 직전 begin, 직후 end 를 부른다. ?gate=0 끄기. 점검 tests/drawgatetest.js */
(function(){
"use strict";
const T=window.THREE,off=!T||new URLSearchParams(location.search).get("gate")==="0",now=()=>performance.now();
/* 움직이는 중인지. 급하지 않은 무거운 일(메모리 정리, 땅 그림 다시 올리기)은 멈춰 섰을 때 한다. 오래 달리기만 하면 2분에 한 번은 허락한다 */
let mx=0,mz=0,moved=-1e9,rested=0;setInterval(()=>{const P=window.__g?.P;if(!P)return;const t=performance.now();if(Math.hypot(P.x-mx,P.z-mz)>.15){mx=P.x;mz=P.z;moved=t;}else if(t-moved>900)rested=t;},150);
const still=()=>{const l=document.getElementById("loading");if(l&&!l.hidden||document.hidden)return true;const t=performance.now();if(t-moved>900)return true;if(t-rested>120000){rested=t;return true;}return false;};
const API=window.DrawGate={off,still,begin(){},end(){},reset(){},stats:()=>({...ST,swapping:API._n?.()||0})},ST={in:0,held:0,late:0,compiled:0,swapped:0,maxBytes:0};if(off)return;
const BYTES=window.__isMobile?2.5e6:6e6,base=T.Frustum.prototype.intersectsObject;
let on=false,R=null,scene=null,cam=null,left=0,used=0,fresh=0,seen=new WeakSet(),progs=new WeakSet(),lists=new WeakMap(),want=new Map();
// 복구 전의 입장 기록은 새 그림칩에서 쓸 수 없다. 모양과 단일 재질은 번호만 기억한다.
let epoch=1;
const key=m=>m?.id??m;
// A disposed buffer invalidates every mesh sharing it, including copies off screen.
const shape=g=>g.__gateKey??g.id;
T.Frustum.prototype.intersectsObject=function(o){if(!base.call(this,o))return false;const g=o.geometry;if(g)g.__seen=API._at||0;return (!on||o.__ge===epoch&&o.__gk===shape(g)&&o.__gm===key(o.material)||admit(o));};
const pass=o=>{o.__ge=epoch;o.__gk=shape(o.geometry);o.__gm=key(o.material);o.__gt=0;return true;};
function mine(o){const me=window.__g?.P?.obj;for(let p=o;p;p=p.parent){if(p===me||p.userData.nogate)return true;if(p===scene)return false;}return true;}// 주인공이거나 주 장면 밖이면 건드리지 않는다
function maps(m){let l=lists.get(m);if(l&&l.v===m.version)return l;l=[];l.v=m.version;for(const k in m){const t=m[k];if(t&&t.isTexture)l.push(t);}if(m.uniforms)for(const k in m.uniforms){const t=m.uniforms[k]?.value;if(t&&t.isTexture)l.push(t);}lists.set(m,l);return l;}
function weigh(t){if(!t.version||t.isRenderTargetTexture)return 0;const p=R.properties.get(t);if(p.__version===t.version)return 0;const d=t.source?.data;if(!d||d.complete===false)return 0;if(t.isCompressedTexture)return (t.mipmaps||[]).reduce((a,q)=>a+(q.data?.byteLength||0),0);return Array.isArray(d)?d.length*(d[0]?.width||0)**2*4:(d.width||0)*(d.height||0)*(d.depth||1)*4;}
const ball=new T.Sphere();
function close(o){const g=o.geometry,s=o.boundingSphere||g.boundingSphere;if(!s)return true;ball.copy(s).applyMatrix4(o.matrixWorld);const e=cam.matrixWorld.elements;return Math.hypot(ball.center.x-e[12],ball.center.y-e[13],ball.center.z-e[14])<ball.radius+25;}
function admit(o){
  if(mine(o)||close(o))return pass(o);
  if(o.__ge!==epoch){o.__ge=epoch;o.__gk=null;o.__gt=0;}
  const g=o.geometry,t=o.__gt||(o.__gt=now());
  const M=Array.isArray(o.material)?o.material:[o.material],late=now()-t>700,stuck=now()-t>3000;let bytes=0,first=0;
  for(const m of M){if(!m||m.visible===false)continue;const q=R.properties.get(m),p=q.currentProgram;
    if(!p||!ready(m,o,q)){if(!late){want.set(m,o);ST.held++;return false;}first++;continue;}
    if(!progs.has(p)){if(!stuck&&p.isReady&&!p.isReady()){ST.held++;return false;}first++;}
    for(const x of maps(m))bytes+=weigh(x);}
  if(!seen.has(g)){for(const k in g.attributes){const a=g.attributes[k];bytes+=(a.count||0)*(a.itemSize||1)*(a.normalized?1:4);}if(g.index)bytes+=g.index.count*4;}
  if(used&&!(now()-t>1500)&&(bytes>left||first&&fresh>=1)){ST.held++;return false;}// 이번 프레임 몫을 다 썼으면 다음에
  left-=bytes;if(bytes||first)used++;fresh+=first;if(bytes>ST.maxBytes)ST.maxBytes=bytes;
  for(const m of M){const p=m&&R.properties.get(m).currentProgram;if(p)progs.add(p);}
  seen.add(g);if(late)ST.late++;ST.in++;return pass(o);
}
API.begin=(r,s,c)=>{if(R!==r){R=r;hook();}scene=s;cam=c;const l=document.getElementById("loading");on=!!(l?l.hidden:true)&&!document.hidden;{const t=now(),dt=t-(API._at||t);API._at=t;left=BYTES*Math.min(6,Math.max(1,dt/17));}used=fresh=0;/* 느린 기기에서도 1초에 들이는 양은 같게 */};
/* 그리기가 끝난 뒤: 기다리는 재질의 셰이더를 하나만 건다. target 은 주 화면이 그려지는 곳(색 공간이 셰이더에 들어간다) */
API.end=target=>{
  on=false;const t0=now();while(want.size&&now()-t0<5&&!R.getContext().isContextLost())warm(target);if(swaps.size&&!R.getContext().isContextLost())swap(target);};
/* 컴파일할 때 셰이더를 가르는 것: 재질 판, 환경맵, 물체 종류. 이 셋으로 미리 만들어 둔 적이 있어야 준비된 것이다(부팅 때 환경맵 없이 만든 셰이더는 그릴 때 다시 만들어진다) */
const sort=(m,o)=>m.version+":"+(m.isMeshStandardMaterial?scene.environment?.id:"")+":"+((o.isInstancedMesh?1:0)|(o.instanceColor?2:0)|(o.isSkinnedMesh?4:0)|(o.geometry.attributes.color?.itemSize===4?8:0));
let known=new WeakMap();
const ready=(m,o,q)=>q.__version!==undefined&&q.__version!==m.version||!!known.get(m)?.has(sort(m,o));
const stand=(o,m)=>{const s=Object.create(o);s.material=m;return s;};
function compile(list,target){const before=R.getRenderTarget();try{R.setRenderTarget(target||null);R.compile({traverse:f=>list.forEach(f),traverseVisible(){}},cam,scene);}finally{R.setRenderTarget(before);}}
function warm(target){
  const list=[],ms=[];for(const [m,o] of want){want.delete(m);let q=o;while(q&&q!==scene)q=q.parent;if(q){list.push(stand(o,m));ms.push([m,o]);if(list.length>2)break;}}if(!list.length)return;
  try{compile(list,target);ST.compiled+=list.length;}catch(e){for(const [,o] of ms)o.__gt=1;}
  for(const [m,o] of ms){let s=known.get(m);if(!s)known.set(m,s=new Set());s.add(sort(m,o));}}
/* 이미 보이는 재질이 바뀌면(needsUpdate) three 는 그 프레임에 다시 컴파일하며 멈춘다. 새 셰이더가 뒤에서 다 될 때까지 판 번호를 되돌려 옛 셰이더로 그린다. 3초가 지나면 그냥 바꾼다.
   투명한 재질은 three 가 앞뒤를 나눠 그리며 프레임마다 판을 올리므로 두지 않는다 */
let swaps=new Map(),pins=new Set();API._n=()=>swaps.size;
function hook(){const draw=R.renderBufferDirect;R.renderBufferDirect=function(c,s,g,m,o,gr){
  if(on&&!m.transparent&&!m.isShaderMaterial){const q=R.properties.get(m);
    if(q.__version!==undefined&&q.__version!==m.version&&q.currentProgram){let w=swaps.get(m);
      if(!w)swaps.set(m,w={o,at:now(),v:0,p:null});if(!w.go&&now()-w.at<3000){w.v++;w.fresh=true;m.version=q.__version;}else swaps.delete(m),drop(w);}}
  draw.call(this,c,s,g,m,o,gr);
  if(m.isMeshToonMaterial&&pins.size<48){const p=R.properties.get(m).currentProgram;if(p&&!pins.has(p)){pins.add(p);p.usedTimes++;}}// 사람 셰이더는 사람이 사라져도 남겨 다음 사람이 쓴다
};}
const drop=w=>{const p=w.p;w.p=null;if(p)setTimeout(()=>p.dispose(),4000);};
function swap(target){
  let busy=0;for(const [m,w] of swaps){
    if(now()-w.at>8000){swaps.delete(m);if(!w.go)m.version++;drop(w);continue;}// 화면 밖으로 나간 것은 다음에 그릴 때 바꾼다
    if(w.go)continue;if(w.p&&!w.fresh){const p=R.properties.get(w.p).currentProgram;if(!p||p.isReady()){w.go=true;m.version++;ST.swapped++;}continue;}
    if(busy++)break;drop(w);w.fresh=false;const p=Object.create(m);p._listeners=undefined;p.userData={...m.userData};w.p=p;try{compile([stand(w.o,p)],target);}catch(e){w.go=true;m.version++;}}}
API.forget=g=>{seen.delete(g);g.__gateKey=Symbol();};// 그림칩에서 내린 모양: 다시 보이면 나눠 들인다
API.reset=()=>{epoch++;known=new WeakMap();for(const [m,w] of swaps){if(!w.go)m.version++;}swaps.clear();pins.clear();seen=new WeakSet();progs=new WeakSet();want.clear();};
addEventListener("webglcontextrestored",e=>{if(e.target===R?.domElement)API.reset();},true);
})();
