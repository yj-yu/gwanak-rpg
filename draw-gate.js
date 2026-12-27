/* 새로 보이는 것을 나눠 들이는 문지기 (draw-gate.js) window.DrawGate
   three 는 물체가 화면에 처음 들어오는 프레임에 그 그림, 정점을 모두 올리고 셰이더를 컴파일한다. 달리다가 건물 몇 채가 한꺼번에 들어오면 한 프레임에 70MB 를 올려 0.8초 멈춘 적이 있다(2026-12-27 측정).
   그래서 주 화면을 그릴 때 아직 준비되지 않은 물체는 몇 프레임 늦게 보여 준다.
   - 셰이더가 없으면 그리지 않는 틈에 몇 ms 씩 컴파일을 걸고(병렬 컴파일), 다 되면 들인다
   - 그림과 정점은 한 프레임에 BYTES 까지만. 하나가 그보다 크면 그 프레임에는 그것만
   - 카메라가 그 물체 둘레 25m 안에 있으면 바로 들인다(발밑의 땅, 눈앞의 벽이 비면 안 된다). 0.7초가 지나도 준비되지 않으면 그냥 들인다. 로딩 화면 뒤, 주인공, 다른 카메라와 굽기에는 끼어들지 않는다
   render.js 가 주 화면을 그리기 직전 begin, 직후 end 를 부른다. ?gate=0 끄기. 점검 tests/drawgatetest.js */
(function(){
"use strict";
const T=window.THREE,off=!T||new URLSearchParams(location.search).get("gate")==="0",now=()=>performance.now();
/* 움직이는 중인지. 급하지 않은 무거운 일(메모리 정리, 땅 그림 다시 올리기)은 멈춰 섰을 때 한다. 오래 달리기만 하면 2분에 한 번은 허락한다 */
let mx=0,mz=0,moved=-1e9,rested=0;setInterval(()=>{const P=window.__g?.P;if(!P)return;const t=performance.now();if(Math.hypot(P.x-mx,P.z-mz)>.15){mx=P.x;mz=P.z;moved=t;}else if(t-moved>900)rested=t;},150);
const still=()=>{const l=document.getElementById("loading");if(l&&!l.hidden||document.hidden)return true;const t=performance.now();if(t-moved>900)return true;if(t-rested>120000){rested=t;return true;}return false;};
const API=window.DrawGate={off,still,begin(){},end(){},reset(){},stats:()=>ST},ST={in:0,held:0,late:0,compiled:0,maxBytes:0};if(off)return;
const BYTES=window.__isMobile?2.5e6:6e6,base=T.Frustum.prototype.intersectsObject;
let on=false,R=null,scene=null,cam=null,left=0,used=0,fresh=0,seen=new WeakSet(),progs=new WeakSet(),lists=new WeakMap(),want=new Map();
T.Frustum.prototype.intersectsObject=function(o){return base.call(this,o)&&(!on||o.__gk===o.geometry&&o.__gm===o.material||admit(o));};
const pass=o=>{o.__gk=o.geometry;o.__gm=o.material;return true;};
function mine(o){const me=window.__g?.P?.obj;for(let p=o;p;p=p.parent){if(p===me||p.userData.nogate)return true;if(p===scene)return false;}return true;}// 주인공이거나 주 장면 밖이면 건드리지 않는다
function maps(m){let l=lists.get(m);if(l&&l.v===m.version)return l;l=[];l.v=m.version;for(const k in m){const t=m[k];if(t&&t.isTexture)l.push(t);}if(m.uniforms)for(const k in m.uniforms){const t=m.uniforms[k]?.value;if(t&&t.isTexture)l.push(t);}lists.set(m,l);return l;}
function weigh(t){if(!t.version||t.isRenderTargetTexture)return 0;const p=R.properties.get(t);if(p.__version===t.version)return 0;const d=t.source?.data;if(!d||d.complete===false)return 0;if(t.isCompressedTexture)return (t.mipmaps||[]).reduce((a,q)=>a+(q.data?.byteLength||0),0);return Array.isArray(d)?d.length*(d[0]?.width||0)**2*4:(d.width||0)*(d.height||0)*(d.depth||1)*4;}
const ball=new T.Sphere();
function close(o){const g=o.geometry,s=o.boundingSphere||g.boundingSphere;if(!s)return true;ball.copy(s).applyMatrix4(o.matrixWorld);const e=cam.matrixWorld.elements;return Math.hypot(ball.center.x-e[12],ball.center.y-e[13],ball.center.z-e[14])<ball.radius+25;}
function admit(o){
  if(mine(o)||close(o))return pass(o);const g=o.geometry,t=o.__gt||(o.__gt=now());
  const M=Array.isArray(o.material)?o.material:[o.material],late=now()-t>700;let bytes=0,first=0;
  for(const m of M){if(!m||m.visible===false)continue;const p=R.properties.get(m).currentProgram;
    if(!p||R.properties.get(m).__version!==m.version&&m.version>0&&!p){if(!late){want.set(m,o);ST.held++;return false;}first++;continue;}
    if(!progs.has(p)){if(!late&&p.isReady&&!p.isReady()){ST.held++;return false;}first++;}
    for(const x of maps(m))bytes+=weigh(x);}
  if(!seen.has(g)){for(const k in g.attributes){const a=g.attributes[k];bytes+=(a.count||0)*(a.itemSize||1)*(a.normalized?1:4);}if(g.index)bytes+=g.index.count*4;}
  if(used&&!(now()-t>1500)&&(bytes>left||first&&fresh>=1)){ST.held++;return false;}// 이번 프레임 몫을 다 썼으면 다음에
  left-=bytes;if(bytes||first)used++;fresh+=first;if(bytes>ST.maxBytes)ST.maxBytes=bytes;
  for(const m of M){const p=m&&R.properties.get(m).currentProgram;if(p)progs.add(p);}
  seen.add(g);if(late)ST.late++;ST.in++;o.__gt=0;return pass(o);
}
API.begin=(r,s,c)=>{R=r;scene=s;cam=c;const l=document.getElementById("loading");on=!!(l?l.hidden:true)&&!document.hidden;{const t=now(),dt=t-(API._at||t);API._at=t;left=BYTES*Math.min(6,Math.max(1,dt/17));}used=fresh=0;/* 느린 기기에서도 1초에 들이는 양은 같게 */};
/* 그리기가 끝난 뒤: 기다리는 재질의 셰이더를 하나만 건다. target 은 주 화면이 그려지는 곳(색 공간이 셰이더에 들어간다) */
API.end=target=>{
  on=false;const t0=now();while(want.size&&now()-t0<5&&!R.getContext().isContextLost())warm(target);};
function warm(target){
  const [m,o]=want.entries().next().value;want.delete(m);
  let q=o;while(q&&q!==scene)q=q.parent;if(!q)return;const before=R.getRenderTarget(),mat=o.material;
  try{R.setRenderTarget(target||null);if(Array.isArray(mat))o.material=m;R.compile({traverse:f=>f(o),traverseVisible(){}},cam,scene);ST.compiled++;}catch(e){o.__gt=1;}finally{o.material=mat;R.setRenderTarget(before);}}
API.reset=()=>{seen=new WeakSet();progs=new WeakSet();want.clear();};
addEventListener("webglcontextrestored",()=>API.reset(),true);
})();
