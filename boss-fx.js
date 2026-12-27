/* 관악 공동 보스 모델, 연출 (boss-fx.js) — 2026-11-29, 3D 에셋 스레드
   three.js 코드로 만든 로우폴리 보스 6종 + 피격 번쩍임, 데미지 숫자, 체력 단계 변화, 격파 폭죽, 번개 모임 깃발 마커.
   THREE 만 있으면 동작한다(ASSETS, __g 필요 없음). 모든 모양, 글자는 직접 코드로 그림(외부 에셋 없음).

   API  window.GwanakBoss
     make(kind, name)            → THREE.Group  (kind: midterm|deadline|queue|shuttle|storm|wifi, 모르면 이름으로 추정)
                                    바닥 y=0, 정면 +z. group.userData.height(높이 m), group.userData.labelY(이름표 높이)
     update(group, dt, hpFrac)   매 프레임. dt 초, hpFrac 0~1. 대기 애니메이션, 체력 단계 연출
     hit(group, dmg, opts?)      피격: 번쩍임, 움찔, 데미지 숫자 스프라이트, 불꽃. opts.crit / opts.color / opts.text
     down(group)                 → Promise (약 2.6초 뒤 resolve). 쓰러짐 + 파편 + 폭죽. 파편, 폭죽은 씬에 따로 붙어 있어
                                    group 을 바로 치워도 끝까지 재생되고 스스로 정리된다
     dispose(group)              씬에서 떼고 이 보스만의 재질, 텍스처 해제(공유 지오메트리는 유지)
     meetMarker(label?, sub?, {radius=40}?) → THREE.Group  번개 모임 바닥 링 + 깃발 + 빛기둥 + 반경 경계 등불(스스로 애니메이션: onBeforeRender)
                                    marker.userData.setLabel(text, sub) 로 깃발 글자 변경
     updateMarker(marker, dt)    (선택) 마커 애니메이션을 직접 돌릴 때. 안 불러도 onBeforeRender 로 움직인다
     preload(kind)               (선택) GLB 미리 받기
   Higgsfield/GLB 교체: models/hf/bosses.json 에 kind 가 있으면 make() 직후 코드 모델을 바로 돌려주고, GLB 를 lazy 로 받아
     같은 그룹 안에서 몸체를 바꿔 끼운다(연출, 데미지 숫자, 격파는 그대로). ?bossglb=0 이면 코드 모델만.
   성능: 종류별 지오메트리는 한 번만 만들어 공유, 보스 하나에 그리기 호출 20~35개, 파티클은 보스당 최대 220개. */
(function(){
"use strict";
const T=window.THREE;if(!T||window.GwanakBoss)return;
const KINDS=["midterm","deadline","queue","shuttle","storm","wifi"];
const FONT="'Do Hyeon','IBM Plex Sans KR','Noto Sans CJK KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";

/* ───────── 지오메트리 도우미 (정점색 병합) ───────── */
const BOX=new T.BoxGeometry(1,1,1),ICO=new T.IcosahedronGeometry(0.5,1),ICO0=new T.IcosahedronGeometry(0.5,0),SPH=new T.SphereGeometry(0.5,10,8),
  CYL=new T.CylinderGeometry(0.5,0.5,1,8),CYL6=new T.CylinderGeometry(0.5,0.5,1,6),CYL12=new T.CylinderGeometry(0.5,0.5,1,14),CONE=new T.ConeGeometry(0.5,1,8),CONE4=new T.ConeGeometry(0.5,1,4);
const _c=new T.Color(),_m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3(),_w=new T.Vector3();
function P(geo,col,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
  let g=geo.index?geo.toNonIndexed():geo.clone();
  for(const k of Object.keys(g.attributes))if(k!=="position"&&k!=="normal"&&!(col===null&&k==="color"))g.deleteAttribute(k);
  _m.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(sx,sy,sz));g.applyMatrix4(_m);
  if(col!==null){_c.set(col);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=_c.r;a[i*3+1]=_c.g;a[i*3+2]=_c.b;}g.setAttribute("color",new T.BufferAttribute(a,3));}
  return g;}
function M(parts){parts=parts.filter(Boolean);let n=0;for(const p of parts)n+=p.attributes.position.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
  for(const p of parts){pos.set(p.attributes.position.array,o*3);if(p.attributes.normal)nor.set(p.attributes.normal.array,o*3);col.set(p.attributes.color.array,o*3);o+=p.attributes.position.count;p.dispose();}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(pos,3));g.setAttribute("normal",new T.BufferAttribute(nor,3));g.setAttribute("color",new T.BufferAttribute(col,3));g.computeBoundingSphere();return g;}
// 두 점을 잇는 막대(번개, 목 등)
function seg(col,a,b,r){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.hypot(dx,dy,dz)||1e-3;const g=P(BOX,col,0,0,0,0,0,0,r,L,r);
  _q.setFromUnitVectors(_v.set(0,1,0),_w.set(dx/L,dy/L,dz/L));_m.compose(_v.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2),_q,_s.set(1,1,1));g.applyMatrix4(_m);return g;}
// 사진 텍스처를 쓰는 평면 여러 장을 하나로 (x,y,z,rx,ry,rz,w,h)
function planes(list){const ps=list.map(([x,y,z,rx,ry,rz,w,h])=>{const g=new T.PlaneGeometry(w,h).toNonIndexed();_m.compose(_v.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz)),_s.set(1,1,1));g.applyMatrix4(_m);return g;});
  let n=0;for(const p of ps)n+=p.attributes.position.count;const out=new T.BufferGeometry();["position","normal","uv"].forEach(k=>{const sz=k==="uv"?2:3,a=new Float32Array(n*sz);let o=0;for(const p of ps){a.set(p.attributes[k].array,o);o+=p.attributes[k].array.length;}out.setAttribute(k,new T.BufferAttribute(a,sz));});ps.forEach(p=>p.dispose());out.computeBoundingSphere();return out;}
const GEO={};const geo=(k,f)=>GEO[k]||(GEO[k]=f());

/* ───────── 캔버스 텍스처 (공유) ───────── */
const TEX={};
function cv(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return [c,c.getContext("2d")];}
function ctex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function examTex(chest){const key=chest?"examF":"exam";if(TEX[key])return TEX[key];const [c,g]=cv(256,352);
  g.fillStyle="#fbf8ef";g.fillRect(0,0,256,352);g.strokeStyle="#9aa8c7";g.lineWidth=2;g.strokeRect(8,8,240,336);
  g.fillStyle="#2b3a67";g.font=`bold 26px ${FONT}`;g.fillText("중간고사",18,40);g.font=`14px ${FONT}`;g.fillText("이름 ________  학번 ________",18,62);
  g.strokeStyle="#c9d2e6";g.lineWidth=1.5;for(let y=84;y<336;y+=18){g.beginPath();g.moveTo(16,y);g.lineTo(chest?240:186,y);g.stroke();}
  g.fillStyle="#3c4a73";g.font=`13px ${FONT}`;for(let i=0;i<7;i++)g.fillText((i+1)+".",18,98+i*36);
  if(!chest){for(let r=0;r<12;r++)for(let k=0;k<4;k++){g.beginPath();g.arc(202+k*12,92+r*20,4.5,0,7);g.strokeStyle="#c75a7a";g.lineWidth=1.2;g.stroke();if((r*7+k*3)%5===0){g.fillStyle="#222";g.fill();}}}
  g.strokeStyle="#e0312b";g.lineWidth=4;for(let i=0;i<5;i++){const y=96+i*44,x=40+(i*37%60);if(i%2){g.beginPath();g.moveTo(x,y-10);g.lineTo(x+18,y+8);g.moveTo(x+18,y-10);g.lineTo(x,y+8);g.stroke();}else{g.beginPath();g.arc(x+8,y,11,0,7);g.stroke();}}
  if(chest){g.save();g.translate(150,230);g.rotate(-0.18);g.strokeStyle="#e0312b";g.lineWidth=9;g.beginPath();g.arc(0,0,72,0,7);g.stroke();g.fillStyle="#e0312b";g.font=`bold 128px ${FONT}`;g.textAlign="center";g.textBaseline="middle";g.fillText("F",4,6);g.restore();
    g.fillStyle="#e0312b";g.font=`bold 22px ${FONT}`;g.fillText("12 / 100",150,330);}
  return TEX[key]=ctex(c);}
function reportTex(){if(TEX.rep)return TEX.rep;const [c,g]=cv(192,256);g.fillStyle="#fff7da";g.fillRect(0,0,192,256);g.fillStyle="#d64545";g.fillRect(0,0,192,38);
  g.fillStyle="#fff";g.font=`bold 24px ${FONT}`;g.textAlign="center";g.fillText("REPORT",96,28);g.fillStyle="#333";g.font=`bold 20px ${FONT}`;g.fillText("과제 #7",96,70);
  g.strokeStyle="#c9c0a0";g.lineWidth=1.5;for(let y=90;y<220;y+=14){g.beginPath();g.moveTo(14,y);g.lineTo(178,y);g.stroke();}
  g.fillStyle="#d64545";g.font=`bold 18px ${FONT}`;g.fillText("due 23:59",96,244);return TEX.rep=ctex(c);}
function signTex(){if(TEX.sign)return TEX.sign;const [c,g]=cv(128,32);g.fillStyle="#120a02";g.fillRect(0,0,128,32);g.fillStyle="#ffb02e";g.font=`bold 22px ${FONT}`;g.textAlign="center";g.textBaseline="middle";g.fillText("셔틀 5511",64,17);return TEX.sign=ctex(c);}
function glyphTex(s,col){const key="g"+s;if(TEX[key])return TEX[key];const [c,g]=cv(128,128);g.font=`bold ${s.length>2?50:88}px ${FONT}`;g.textAlign="center";g.textBaseline="middle";
  g.shadowColor=col;g.shadowBlur=18;g.fillStyle=col;g.fillText(s,64,68);g.shadowBlur=0;g.fillStyle="#ffffff";g.globalAlpha=0.7;g.fillText(s,64,68);return TEX[key]=ctex(c);}
function dotTex(){if(TEX.dot)return TEX.dot;const [c,g]=cv(64,64);const r=g.createRadialGradient(32,32,0,32,32,31);r.addColorStop(0,"#fff");r.addColorStop(0.35,"rgba(255,255,255,0.85)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,64,64);return TEX.dot=ctex(c);}

/* ───────── 재질 (보스마다 작은 세트, 같은 매개변수라 셰이더는 공유) ───────── */
function mats(){const body=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
  const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const ghost=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,transparent:true,opacity:0.6,depthWrite:false,side:T.DoubleSide});
  return {body,glow,ghost,list:[body,glow,ghost],flash:[body,ghost]};}
function mesh(g,m,shadow){const o=new T.Mesh(g,m);o.castShadow=!!shadow;o.receiveShadow=false;return o;}
function addMat(b,m){b.mats.list.push(m);if(m.emissive)b.mats.flash.push(m);return m;}

/* ───────── 파티클 방출기 (가산 혼합 점) ───────── */
class Emitter{constructor(cap,size,add){this.cap=cap;this.n=0;const g=new T.BufferGeometry();this.pos=new Float32Array(cap*3);this.col=new Float32Array(cap*4);this.base=new Float32Array(cap*3);this.vel=new Float32Array(cap*3);this.life=new Float32Array(cap);this.max=new Float32Array(cap);this.grav=new Float32Array(cap);
  for(let i=0;i<cap;i++)this.pos[i*3+1]=-9999;g.setAttribute("position",new T.BufferAttribute(this.pos,3));g.setAttribute("color",new T.BufferAttribute(this.col,4));
  this.mat=new T.PointsMaterial({size,map:dotTex(),vertexColors:true,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:false});this.points=new T.Points(g,this.mat);this.points.frustumCulled=false;this.points.renderOrder=5;this.i=0;}
  emit(x,y,z,vx,vy,vz,color,life,grav=9){const i=this.i;this.i=(this.i+1)%this.cap;_c.set(color);const k=i*3;this.pos[k]=x;this.pos[k+1]=y;this.pos[k+2]=z;this.vel[k]=vx;this.vel[k+1]=vy;this.vel[k+2]=vz;
    this.base[k]=_c.r;this.base[k+1]=_c.g;this.base[k+2]=_c.b;this.life[i]=life;this.max[i]=life;this.grav[i]=grav;}
  step(dt){let alive=0;const p=this.pos,v=this.vel,c=this.col,b=this.base;for(let i=0;i<this.cap;i++){if(this.life[i]<=0)continue;this.life[i]-=dt;const k=i*3;
      if(this.life[i]<=0){p[k+1]=-9999;c[i*4+3]=0;continue;}alive++;v[k+1]-=this.grav[i]*dt;const dr=Math.pow(0.35,dt);v[k]*=dr;v[k+1]*=this.grav[i]>0?1:dr;v[k+2]*=dr;
      p[k]+=v[k]*dt;p[k+1]+=v[k+1]*dt;p[k+2]+=v[k+2]*dt;const f=Math.min(1,this.life[i]/this.max[i]*1.6),q=i*4;c[q]=b[k];c[q+1]=b[k+1];c[q+2]=b[k+2];c[q+3]=f;}
    this.points.geometry.attributes.position.needsUpdate=true;this.points.geometry.attributes.color.needsUpdate=true;return alive;}
  dispose(){this.points.geometry.dispose();this.mat.dispose();if(this.points.parent)this.points.parent.remove(this.points);}}

/* ───────── 전역 틱 (데미지 숫자, 불꽃, 격파 연출은 update 호출과 상관없이 재생) ───────── */
const live=new Set();let raf=0,lastT=0;
function tickAll(now){const dt=Math.min(0.05,Math.max(0,(now-lastT)/1000));lastT=now;for(const f of live){let r;try{r=f(dt);}catch(e){r=false;console.warn("[boss-fx]",e);}if(r===false)live.delete(f);}raf=live.size?requestAnimationFrame(tickAll):0;}
function addFx(f){live.add(f);if(!raf){lastT=performance.now();raf=requestAnimationFrame(tickAll);}}

/* ───────── 데미지 숫자 스프라이트 ───────── */
function popSprite(){const [c,g]=cv(256,128);const tex=ctex(c);const mat=new T.SpriteMaterial({map:tex,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});const s=new T.Sprite(mat);s.renderOrder=999;s.visible=false;s.userData={c,g,tex,t:0,life:0};window.Labels&&Labels.register("damage",s);return s;}
// Removing the group leaves its sprites parented, so the label sweep will
// never see them as orphans. End the registration with the sprite's owner.
function disposePop(s){
  window.Labels?.unregister?.("damage",s);
  s.userData.tex.dispose();
  s.material.dispose();
}
function drawPop(s,text,color,big){const {c,g,tex}=s.userData;g.clearRect(0,0,256,128);g.font=`bold ${big?84:66}px ${FONT}`;g.textAlign="center";g.textBaseline="middle";g.lineJoin="round";
  g.lineWidth=12;g.strokeStyle="rgba(20,10,30,0.9)";g.strokeText(text,128,66);g.fillStyle=color;g.fillText(text,128,66);if(big){g.lineWidth=2;g.strokeStyle="#fff";g.strokeText(text,128,66);}tex.needsUpdate=true;}

/* ═════════ 보스 6종 ═════════
   각 build(b) 는 b.body(교체 가능한 몸체 그룹)에 메시를 붙이고 {height, anim(b,dt,t,hp), palette} 를 돌려준다. */
const B={};

/* 1) 중간고사 괴물: 남색 덩치, 연필 뿔, 빨간 펜, 'F' 맞은 답안지 배지, 시험지 날개(체력이 줄면 한 장씩 찢겨 떨어짐) */
B.midterm=function(b){const C="#ebe5d8",C2="#cfc6b4",BEL="#f8f4ea",PEN="#d93a30";
  const pencil=()=>M([P(CYL6,"#f2c230",0,0.7,0,0,0,0,0.34,1.4,0.34),P(CYL,"#c9c9cf",0,0.02,0,0,0,0,0.36,0.14,0.36),P(CYL,"#f08fa2",0,-0.14,0,0,0,0,0.34,0.22,0.34),P(CONE,"#ecc896",0,1.58,0,0,0,0,0.34,0.36,0.34),P(CONE,"#2b2b2b",0,1.8,0,0,0,0,0.12,0.12,0.12)]);
  const gBody=geo("mt.body",()=>M([P(ICO,C,0,3.15,0,0,0,0,3.3,3.5,2.7),P(ICO,BEL,0,2.9,0.6,0,0,0,2.3,2.4,1.7),P(CYL,C2,-1.05,0.85,0,0,0,0,0.95,1.7,0.95),P(CYL,C2,1.05,0.85,0,0,0,0,0.95,1.7,0.95),
    P(BOX,"#bdb3a0",-1.05,0.16,0.3,0,0,0,1.15,0.32,1.6),P(BOX,"#bdb3a0",1.05,0.16,0.3,0,0,0,1.15,0.32,1.6),
    ...[-1.45,-1.05,-0.65,0.65,1.05,1.45].map(x=>P(CONE4,"#f1ede4",x,0.2,1.15,Math.PI/2,0,0,0.22,0.4,0.22)),
    ...[[-0.9,4.6,-1.2],[0,4.9,-1.3],[0.9,4.6,-1.2],[0,3.8,-1.45]].map(p=>P(CONE4,"#f6f1e4",p[0],p[1],p[2],-1.1,0,0,0.35,0.8,0.35))]));
  const gHead=geo("mt.head",()=>{const pc=pencil();const parts=[P(ICO,C,0,0.75,0,0,0,0,2.5,2.05,2.15),P(ICO,"#f4f2ff",-0.52,0.95,0.82,0,0,0,0.72,0.72,0.5),P(ICO,"#f4f2ff",0.52,0.95,0.82,0,0,0,0.72,0.72,0.5),
      P(BOX,"#8a7f6c",-0.55,1.42,0.98,0,0,-0.35,0.75,0.17,0.2),P(BOX,"#8a7f6c",0.55,1.42,0.98,0,0,0.35,0.75,0.17,0.2),P(BOX,"#3a1018",0,0.18,0.95,0,0,0,1.25,0.36,0.3),P(BOX,"#d93a30",0,0.12,1.06,0,0,0,0.7,0.06,0.05),
      ...[-0.45,-0.15,0.15,0.45].map(x=>P(CONE4,"#fffbea",x,0.28,1.06,Math.PI,0,0,0.2,0.26,0.12)),P(CONE4,"#f6f1e4",0,1.75,-0.2,-0.5,0,0,0.5,0.9,0.5),
      P(pc,null,-0.75,1.45,0,0,0,0.55),P(pc,null,0.75,1.45,0,0,0,-0.55)];pc.dispose();return M(parts);});
  const gEye=geo("mt.eye",()=>M([P(SPH,"#ff3b30",-0.5,0.92,1.08,0,0,0,0.26,0.26,0.12),P(SPH,"#ff3b30",0.5,0.92,1.08,0,0,0,0.26,0.26,0.12),P(SPH,"#ffffff",-0.45,0.98,1.15,0,0,0,0.07,0.07,0.04),P(SPH,"#ffffff",0.55,0.98,1.15,0,0,0,0.07,0.07,0.04)]));
  const gArm=geo("mt.arm",()=>M([P(ICO,C,0,-0.2,0,0,0,0,1.0,1.0,1.0),P(CYL,C,0,-1.3,0,0,0,0,0.7,2.2,0.7),P(ICO,C2,0,-2.55,0.1,0,0,0,0.95,0.85,0.95),...[-0.28,0,0.28].map(x=>P(CONE4,"#f1ede4",x,-2.95,0.35,2.6,0,0,0.16,0.42,0.16))]));
  const gPen=geo("mt.pen",()=>M([P(CYL6,PEN,0,0,0,0,0,0,0.42,3.2,0.42),P(CYL,"#c9c9cf",0,1.68,0,0,0,0,0.44,0.2,0.44),P(CYL,"#f08fa2",0,1.95,0,0,0,0,0.42,0.36,0.42),P(CONE,"#ecc896",0,-1.85,0,Math.PI,0,0,0.42,0.5,0.42),P(CONE,"#2b2b2b",0,-2.15,0,Math.PI,0,0,0.14,0.16,0.14)]));
  const m=b.mats;const body=mesh(gBody,m.body,true);b.body.add(body);const paperM=addMat(b,new T.MeshLambertMaterial({map:examTex(false),side:T.DoubleSide}));
  const head=new T.Group();head.position.set(0,5.05,0.15);head.add(mesh(gHead,m.body,true),mesh(gEye,m.glow));b.body.add(head);
  const arms=[-1,1].map(s=>{const a=new T.Group();a.position.set(s*1.75,4.3,0.25);a.rotation.z=s*0.18;a.add(mesh(gArm,m.body,true));b.body.add(a);return a;});
  const pen=mesh(gPen,m.body,true);pen.position.set(0,-2.5,0.5);pen.rotation.set(0.35,0,0.25);arms[1].add(pen);
  // 몸에 덕지덕지 붙은 답안지(빨간 채점 표시)
  const sheets=new T.Mesh(geo("mt.sheets",()=>planes([[-1.05,3.9,1.05,-0.3,-0.45,0.25,0.9,1.15],[1.15,2.4,1.0,-0.1,0.5,-0.3,0.85,1.1],[-1.2,2.2,0.85,0.1,-0.6,0.15,0.8,1.05],[0.9,4.35,0.9,-0.5,0.4,-0.2,0.8,1.0],[-0.6,1.6,1.15,0.2,-0.2,0.4,0.75,0.95],[1.45,3.4,-0.4,0,1.4,0.1,0.9,1.2],[-1.5,3.3,-0.5,0,-1.4,-0.1,0.9,1.2],[0,3.6,-1.32,0,Math.PI,0.2,1.0,1.3]])),paperM);b.body.add(sheets);
  const chestM=addMat(b,new T.MeshLambertMaterial({map:examTex(true)}));
  const chest=new T.Mesh(geo("mt.chest",()=>new T.PlaneGeometry(1.5,2.05)),chestM);chest.position.set(0.15,3.25,1.5);chest.rotation.set(-0.15,0.05,-0.08);b.body.add(chest);
  const pg=geo("mt.page",()=>new T.PlaneGeometry(1.6,2.2).translate(0.8,1.1,0));const pages=[];const wings=[-1,1].map(s=>{const w=new T.Group();w.position.set(s*0.85,4.5,-1.15);w.scale.x=s;
    for(let i=0;i<3;i++){const p=new T.Mesh(pg,paperM);p.position.set(0.1+i*0.15,0,-i*0.04);p.rotation.z=-0.25-i*0.42;p.castShadow=true;w.add(p);pages.push({p,w,fall:null});}b.body.add(w);return w;});
  return {height:7.2,palette:["#f6f2e6","#d93a30","#f2c230","#cfc6b4"],paper:true,
    anim(b,dt,t,hp){const sp=b.rage?1.7:1;body.scale.set(1,1+Math.sin(t*2.2*sp)*0.025,1);head.rotation.set(Math.sin(t*0.9)*0.08,Math.sin(t*0.6)*0.25,Math.sin(t*1.3)*0.06);
      arms[0].rotation.x=Math.sin(t*1.6*sp)*0.25;arms[1].rotation.x=-0.5+Math.sin(t*1.6*sp+1.2)*0.35;
      wings.forEach((w,i)=>{w.rotation.y=-0.35+Math.sin(t*3.2*sp+i*0.3)*0.45;w.rotation.x=0.15;});
      // 체력에 따라 시험지가 한 장씩 찢겨 떨어진다
      const keep=Math.ceil(hp*pages.length);pages.forEach((o,i)=>{const lose=i>=keep;if(lose&&!o.fall&&o.p.visible){o.fall={t:0,vx:(Math.random()-0.5)*2,vz:-0.6-Math.random(),r:Math.random()*4-2};o.wp=o.p.getWorldPosition(new T.Vector3());b.emit(o.wp,"#f6f2e6",8,3);}
        if(o.fall){o.fall.t+=dt;o.p.position.x+=o.fall.vx*dt;o.p.position.y-=(1.2+o.fall.t*3)*dt;o.p.position.z+=o.fall.vz*dt;o.p.rotation.x+=o.fall.r*dt;o.p.rotation.y+=o.fall.r*0.7*dt;if(o.fall.t>1.6){o.p.visible=false;o.fall=null;}}});}};};

/* 2) 마감 리퍼: 떠 있는 검은 망토, 붉은 눈, 가슴 시계(초침 질주), 큰 낫, 모래시계, 머리 위 23:5x 전광판 */
B.deadline=function(b){const K="#2b2f6e",K2="#23265a",BONE="#f1ede4",GOLD="#d4a72c";
  const gCloak=geo("dl.cloak",()=>{const pts=[[1.95,0.55],[1.8,1.5],[1.5,3.0],[1.22,4.4],[1.3,5.1],[0.85,5.6],[0.2,5.85]].map(p=>new T.Vector2(p[0],p[1]));const L=new T.LatheGeometry(pts,11);
    const parts=[P(L,K),...Array.from({length:11},(_,i)=>{const a=i/11*Math.PI*2+0.2;return P(CONE4,K,Math.sin(a)*1.72,0.35,Math.cos(a)*1.72,Math.PI,a,0,0.55,0.75+((i*5)%3)*0.18,0.35);}),
      P(ICO,K2,0,6.35,-0.05,0,0,0,1.8,2.0,1.8),P(CONE,K2,0,7.35,-0.55,-0.6,0,0,0.9,1.2,0.9),P(SPH,"#0d0e22",0,6.22,0.5,0,0,0,1.15,1.35,0.9),
      P(CYL12,"#f6ead0",0,6.2,0.92,Math.PI/2,0,0,1.25,0.1,1.25),P(CYL12,GOLD,0,6.2,0.87,Math.PI/2,0,0,1.45,0.12,1.45),P(ICO,GOLD,-0.48,6.95,0.7,0,0,0,0.42,0.36,0.42),P(ICO,GOLD,0.48,6.95,0.7,0,0,0,0.42,0.36,0.42),P(BOX,GOLD,0,6.98,0.72,0,0,0,0.12,0.3,0.08),
      ...Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return P(BOX,"#3a2a1a",Math.sin(a)*0.5,6.2+Math.cos(a)*0.5,0.98,0,0,-a,0.05,i%3?0.08:0.16,0.03);}),
      P(CYL12,GOLD,0,0.62,0,0,0,0,3.95,0.14,3.95),P(CYL12,"#5a3a22",0,3.65,0,0,0,0,2.82,0.32,2.82),P(BOX,GOLD,0,3.65,1.42,0,0,0,0.5,0.42,0.1),P(BOX,"#5a3a22",0,3.65,1.44,0,0,0,0.3,0.24,0.1),
      P(CONE,K,1.25,4.75,0.45,-0.9,0,0.55,0.75,1.9,0.75),P(CONE,K,-1.25,4.75,0.45,-0.7,0,-0.55,0.75,1.9,0.75),
      P(ICO,BONE,1.75,3.85,1.05,0,0,0,0.5,0.45,0.5),P(ICO,BONE,-1.75,3.95,1.0,0,0,0,0.5,0.45,0.5),
      P(CYL6,GOLD,0,4.6,1.25,0,0,0,0.08,1.6,0.08)];L.dispose();return M(parts);});
  const gEyes=geo("dl.eyes",()=>M([P(SPH,"#ff2a2a",0,6.2,1.1,0,0,0,0.16,0.16,0.08),P(SPH,"#ff2a2a",-0.3,6.45,1.06,0,0,0.35,0.3,0.12,0.06),P(SPH,"#ff2a2a",0.3,6.45,1.06,0,0,-0.35,0.3,0.12,0.06)]));
  const gScythe=geo("dl.scythe",()=>{const sh=new T.Shape();sh.moveTo(0,0.28);sh.quadraticCurveTo(-1.7,1.05,-3.4,-0.75);sh.quadraticCurveTo(-1.8,0.05,0,-0.22);sh.closePath();
    const ex=new T.ExtrudeGeometry(sh,{depth:0.1,bevelEnabled:false,curveSegments:8});ex.translate(0,0,-0.05);
    const parts=[P(CYL6,"#4a2e1a",0,0,0,0,0,0,0.2,7.6,0.2),P(CYL12,"#d4a72c",0,3.55,0,Math.PI/2,0,0,0.95,0.16,0.95),P(CYL12,"#8a6a1c",0,3.55,0,Math.PI/2,0,0,0.45,0.2,0.45),...Array.from({length:8},(_,i)=>{const a=i/8*Math.PI*2;return P(BOX,"#d4a72c",Math.sin(a)*0.52,3.55+Math.cos(a)*0.52,0,0,0,-a,0.16,0.18,0.16);}),
      P(ex,"#e6b93c",0,3.75,0,0,0,0,1.25,1.25,1),P(BOX,"#8a1f1f",0,1.2,0,0,0,0,0.26,0.9,0.26),P(ICO,"#d4a72c",0,-3.85,0,0,0,0,0.35,0.35,0.35)];ex.dispose();return M(parts);});
  const gHand=geo("dl.hand",()=>M([P(BOX,"#26222e",0,0.22,0,0,0,0,0.09,0.5,0.04)]));
  const gSec=geo("dl.sec",()=>M([P(BOX,"#ff3030",0,0.27,0,0,0,0,0.04,0.6,0.03),P(SPH,"#ff3030",0,0,0,0,0,0,0.1,0.1,0.05)]));
  const gGlass=geo("dl.glass",()=>M([P(CONE,"#bfe3ff",0,0.42,0,Math.PI,0,0,0.75,0.8,0.75),P(CONE,"#bfe3ff",0,-0.42,0,0,0,0,0.75,0.8,0.75)]));
  const gSand=geo("dl.sand",()=>M([P(CONE,"#ffcf5a",0,0.25,0,Math.PI,0,0,0.42,0.35,0.42),P(CONE,"#ffcf5a",0,-0.62,0,0,0,0,0.58,0.42,0.58),P(CYL,"#ffcf5a",0,-0.1,0,0,0,0,0.04,0.7,0.04)]));
  const gCaps=geo("dl.caps",()=>M([P(CYL,"#6b4a2b",0,0.88,0,0,0,0,0.95,0.12,0.95),P(CYL,"#6b4a2b",0,-0.88,0,0,0,0,0.95,0.12,0.95),...[0,2.1,4.2].map(a=>P(CYL,"#6b4a2b",Math.sin(a)*0.42,0,Math.cos(a)*0.42,0,0,0,0.06,1.7,0.06))]));
  const m=b.mats;const cloak=mesh(gCloak,m.body,true);b.body.add(cloak);const eyes=mesh(gEyes,m.glow);b.body.add(eyes);
  const scy=new T.Group();scy.position.set(1.8,3.9,1.05);scy.add(mesh(gScythe,m.body,true));scy.children[0].position.y=0.4;b.body.add(scy);
  const hands=[gHand,gHand,gSec].map((g,i)=>{const h=mesh(g,i===2?m.glow:m.body);h.position.set(0,6.2,1.06+i*0.015);h.scale.setScalar(0.85);if(i===1)h.scale.set(0.85,0.6,0.85);b.body.add(h);return h;});
  const hg=new T.Group();hg.position.set(-2.15,4.3,0.9);const gm=addMat(b,new T.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:0.45,depthWrite:false}));hg.add(mesh(gSand,m.glow),mesh(gGlass,gm),mesh(gCaps,m.body));hg.scale.setScalar(0.85);b.body.add(hg);
  [-0.75,0.75].forEach((x,i)=>{const h2=new T.Group();h2.position.set(x,3.05,1.42-Math.abs(x)*0.1);h2.add(mesh(gSand,m.glow),mesh(gGlass,gm),mesh(gCaps,m.body));h2.scale.setScalar(0.36);h2.rotation.z=i?-0.12:0.12;b.body.add(h2);});
  const [lc,lg]=cv(256,96);const ltex=ctex(lc);b.own.push(ltex);const led=new T.Sprite(addMat(b,new T.SpriteMaterial({map:ltex,transparent:true,toneMapped:false})));led.scale.set(2.8,1.05,1);led.position.set(0,9.55,0);b.body.add(led);let lastTxt="";
  const drawLed=(s,warn)=>{if(s===lastTxt)return;lastTxt=s;lg.clearRect(0,0,256,96);lg.fillStyle="rgba(12,4,6,0.92)";lg.beginPath();lg.roundRect?lg.roundRect(6,6,244,84,14):lg.rect(6,6,244,84);lg.fill();lg.strokeStyle=warn?"#ff5040":"#7a1d1d";lg.lineWidth=4;lg.stroke();
    lg.font=`bold 60px 'Courier New',monospace`;lg.textAlign="center";lg.textBaseline="middle";lg.shadowColor="#ff2020";lg.shadowBlur=14;lg.fillStyle="#ff4a3a";lg.fillText(s,128,52);lg.shadowBlur=0;ltex.needsUpdate=true;};
  return {height:9.2,palette:["#2b2f6e","#d4a72c","#ff3030","#f6ead0"],
    anim(b,dt,t,hp){const sp=b.rage?1.8:1;b.body.position.y=0.55+Math.sin(t*1.4)*0.35;cloak.rotation.z=Math.sin(t*1.1)*0.03;cloak.rotation.x=Math.sin(t*0.8)*0.025;
      scy.rotation.set(Math.sin(t*1.1*sp)*0.22-0.1,0,-0.12+Math.sin(t*0.7)*0.08);hands[0].rotation.z=-t*0.15;hands[1].rotation.z=-t*1.2;hands[2].rotation.z=-t*6*sp;
      hg.rotation.y=t*0.8;hg.position.y=4.3+Math.sin(t*1.9)*0.25;if(Math.floor(t*0.25)%2&&b.rage)hg.rotation.z=Math.min(Math.PI,hg.rotation.z+dt*3);else hg.rotation.z=Math.max(0,hg.rotation.z-dt*3);
      const s=Math.min(9,Math.floor((1-hp)*10));const blink=hp<0.35&&Math.floor(t*3)%2===0;drawLed(blink?"23:5"+s+" ":"23:5"+s,hp<0.35);led.material.opacity=blink?0.55:1;
      eyes.visible=!(b.rage&&Math.floor(t*5)%3===0);}};};

/* 3) 학식 줄 드래곤: 몸통 마디마다 식판 비늘(밥, 김치, 국, 나물), 줄 서 있는 학생 다리, 숟가락, 젓가락 뿔, 김 나는 콧구멍 */
B.queue=function(b){const GR="#ea7a2c",GR2="#c95a1a",BEL="#f6dcae";const N=11;
  const gSeg=geo("q.seg",()=>M([P(ICO,GR,0,0,0,0,0,0,2.0,1.65,2.1),P(ICO,BEL,0,-0.32,0.05,0,0,0,1.6,1.0,1.8),P(CONE4,"#f2c14e",0,0.82,-0.75,-0.5,0,0,0.3,0.6,0.3)]));
  const gTray=geo("q.tray",()=>M([P(BOX,"#d5dce2",0,0,0,0,0,0,1.5,0.09,1.1),P(BOX,"#aab3bb",0,0.05,0,0,0,0,1.38,0.03,0.98),P(BOX,"#f6f3ea",-0.36,0.08,0.22,0,0,0,0.6,0.05,0.42),P(BOX,"#d9452e",0.36,0.08,0.22,0,0,0,0.6,0.05,0.42),
    P(CYL,"#b0743a",-0.36,0.08,-0.24,0,0,0,0.55,0.05,0.4),P(BOX,"#5aa845",0.22,0.08,-0.24,0,0,0,0.38,0.05,0.38),P(BOX,"#f2c14e",0.5,0.08,-0.24,0,0,0,0.16,0.05,0.38)]));
  const gLegs=geo("q.legs",()=>M([P(CYL,"#2f4a7a",-0.42,0.5,0,0,0,0,0.26,1.0,0.26),P(CYL,"#2f4a7a",0.42,0.5,0,0,0,0,0.26,1.0,0.26),P(BOX,"#f5f5f5",-0.42,0.08,0.1,0,0,0,0.32,0.18,0.5),P(BOX,"#f5f5f5",0.42,0.08,0.1,0,0,0,0.32,0.18,0.5),P(BOX,"#e74c3c",-0.42,0.06,0.1,0,0,0,0.33,0.05,0.51),P(BOX,"#e74c3c",0.42,0.06,0.1,0,0,0,0.33,0.05,0.51)]));
  const gHead=geo("q.head",()=>M([P(ICO,GR,0,0.1,0,0,0,0,2.0,1.6,2.3),P(BOX,GR,0,-0.05,1.25,0,0,0,1.35,0.8,1.6),P(BOX,GR2,0,0.42,0.75,0.25,0,0,1.6,0.25,0.6),
    P(SPH,"#111",-0.32,0.2,2.06,0,0,0,0.16,0.12,0.1),P(SPH,"#111",0.32,0.2,2.06,0,0,0,0.16,0.12,0.1),...[-0.5,-0.25,0,0.25,0.5].map(x=>P(CONE4,"#fffbea",x,-0.5,1.85,Math.PI,0,0,0.16,0.26,0.16)),
    P(CYL,"#d6dde3",-0.55,1.15,-0.3,-0.5,0,0.35,0.12,1.6,0.12),P(SPH,"#d6dde3",-0.86,1.85,-0.72,-0.5,0,0.35,0.5,0.7,0.2),
    P(CYL,"#d6dde3",0.55,1.15,-0.3,-0.5,0,-0.35,0.12,1.6,0.12),P(SPH,"#d6dde3",0.86,1.85,-0.72,-0.5,0,-0.35,0.5,0.7,0.2),
    P(CONE4,GR2,-0.95,0.75,-0.95,-0.6,0,0.9,0.55,0.9,0.18),P(CONE4,GR2,0.95,0.75,-0.95,-0.6,0,-0.9,0.55,0.9,0.18),
    P(CONE4,"#f2c14e",0,0.95,-0.9,-0.9,0,0,0.3,0.7,0.3),P(CONE4,GR2,-1.0,0.15,-0.4,0,0,1.3,0.35,0.7,0.35),P(CONE4,GR2,1.0,0.15,-0.4,0,0,-1.3,0.35,0.7,0.35)]));
  const gEyes=geo("q.eyes",()=>M([P(SPH,"#ffd21f",-0.62,0.42,0.72,0,0,0,0.42,0.38,0.32),P(SPH,"#ffd21f",0.62,0.42,0.72,0,0,0,0.42,0.38,0.32),P(BOX,"#111",-0.66,0.42,0.89,0,0,0,0.07,0.3,0.03),P(BOX,"#111",0.66,0.42,0.89,0,0,0,0.07,0.3,0.03)]));
  const gJaw=geo("q.jaw",()=>M([P(BOX,GR2,0,-0.15,0.85,0,0,0,1.25,0.32,1.75),P(BOX,"#c0392b",0,0.03,0.85,0,0,0,0.9,0.06,1.3),...[-0.45,-0.15,0.15,0.45].map(x=>P(CONE4,"#fffbea",x,0.12,1.55,0,0,0,0.14,0.22,0.14))]));
  const m=b.mats;const segs=new T.InstancedMesh(gSeg,m.body,N),trays=new T.InstancedMesh(gTray,m.body,N),legs=new T.InstancedMesh(gLegs,m.body,7);[segs,trays,legs].forEach(o=>{o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.castShadow=true;o.frustumCulled=false;b.body.add(o);b.own.push(o);});
  const head=new T.Group();head.scale.setScalar(1.25);head.add(mesh(gHead,m.body,true),mesh(gEyes,m.glow));const jaw=mesh(gJaw,m.body,true);jaw.position.set(0,-0.35,0.15);head.add(jaw);b.body.add(head);
  const bowl=mesh(geo("q.bowl",()=>M([P(SPH,"#fbf7ee",0,0,0,0,0,0,1.3,0.9,1.3),P(CYL12,"#e05a2a",0,0.05,0,0,0,0,1.32,0.1,1.32),P(ICO,"#ffffff",0,0.35,0,0,0,0,1.05,0.55,1.05)])),m.body,true);b.body.add(bowl);
  const wingG=geo("q.wing",()=>M([P(CONE4,"#f08a3a",0,0,0,0,0,Math.PI/2,0.9,2.4,0.08),P(BOX,GR2,0,0,0,0,0,0,2.3,0.12,0.12)]));const qw=[-1,1].map(s=>{const w=mesh(wingG,m.body,true);b.body.add(w);return w;});
  const steamM=addMat(b,new T.MeshLambertMaterial({color:"#ffffff",transparent:true,opacity:0.5,depthWrite:false}));const steam=[0,1,2,3].map(i=>{const s=new T.Mesh(ICO0,steamM);head.add(s);return s;});
  const sp=(u,t,o)=>{const r=0.38+0.82*u,lift=Math.pow(Math.max(0,(u-0.55)/0.45),1.5);o.set(Math.sin(u*7.5-t*2.3)*1.5*(1-u*0.8),r*0.8+lift*4.9+(u<0.6?0.35:0),-8.5+9.2*u);return r;};
  const A=new T.Vector3(),Bv=new T.Vector3(),D=new T.Vector3(),Z=new T.Vector3(0,0,1),S=new T.Vector3(),Mx=new T.Matrix4(),Qx=new T.Quaternion();
  return {height:7.6,palette:["#c9d1d8","#ea7a2c","#f6dcae","#d9452e"],
    anim(b,dt,t,hp){const spd=b.rage?1.6:1,tt=t*spd;let li=0;const keep=Math.ceil(hp*N);
      for(let i=0;i<N;i++){const u=i/(N-1)*0.93;const r=sp(u,tt,A);sp(u+0.04,tt,Bv);D.subVectors(Bv,A).normalize();Qx.setFromUnitVectors(Z,D);S.setScalar(r);Mx.compose(A,Qx,S);segs.setMatrixAt(i,Mx);
        // 식판 비늘: 체력 비율만큼만 남는다(꼬리부터 떨어짐)
        _v.set(0,0.78*r,-0.15*r).applyQuaternion(Qx).add(A);_q.setFromEuler(_e.set(-0.32,0,Math.sin(tt*2+i)*0.08)).premultiply(Qx);S.setScalar(i>=N-keep?r*1.12:0.0001);Mx.compose(_v,_q,S);trays.setMatrixAt(i,Mx);
        if(u<0.58&&li<7){const st=Math.sin(tt*6+i*1.1)*0.25;_q.setFromAxisAngle(_w.set(0,1,0),Math.atan2(D.x,D.z));_v.set(A.x,0,A.z+st*0.4);S.set(r*1.05,Math.max(0.3,A.y-r*0.5),r*1.05);Mx.compose(_v,_q,S);legs.setMatrixAt(li++,Mx);}}
      legs.count=li;segs.instanceMatrix.needsUpdate=trays.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=true;
      sp(0,tt,A);bowl.position.set(A.x,A.y+0.15,A.z-0.5);sp(0.72,tt,A);qw.forEach((w,i)=>{const s=i?1:-1;w.position.set(A.x+s*1.3,A.y+0.8,A.z);w.rotation.set(0,0,s*(0.5+Math.sin(tt*3)*0.35));});
      sp(0.96,tt,A);head.position.copy(A).add(_v.set(0,0.6,0.7));head.rotation.set(0.15+Math.sin(tt*1.3)*0.08,Math.sin(tt*0.7)*0.35,Math.sin(tt*1.1)*0.05);jaw.rotation.x=0.15+Math.max(0,Math.sin(tt*1.8))*0.45;
      steam.forEach((s,i)=>{const k=(t*0.7+i/4)%1;s.position.set((i%2?0.32:-0.32)+Math.sin(t*3+i)*0.1*k,0.3+k*1.6,2.1+k*0.6);s.scale.setScalar(0.25+k*0.7);});steamM.opacity=0.55*(1-((t*0.7)%1)*0.5);}};};

/* 4) 셔틀 대기열 히드라: 아스팔트 몸통, 바퀴 발, 정류장 표지, 목 다섯 개 끝에 셔틀버스 머리(전조등 눈, 범퍼 턱). 체력이 줄면 머리가 하나씩 떨어진다 */
B.shuttle=function(b){const BL="#5cb82e",WH="#f2f4f7",GRN="#3f9a2c",DG="#2a5e22";const NH=5;
  const gBody=geo("sh.body",()=>M([
    ...[[-1.75,1.0],[1.75,1.0],[-1.75,-0.9],[1.75,-0.9]].flatMap(([x,z])=>[P(CYL,DG,x,0.75,z,0,0,0,0.85,1.5,0.85),P(BOX,DG,x,0.18,z+0.2,0,0,0,1.0,0.36,1.2),P(CONE4,"#f1ede4",x-0.3,0.2,z+0.85,Math.PI/2,0,0,0.2,0.35,0.2),P(CONE4,"#f1ede4",x+0.3,0.2,z+0.85,Math.PI/2,0,0,0.2,0.35,0.2)]),
    P(BOX,"#8e959c",0,1.55,0,0,0,0,4.8,0.4,3.0),P(BOX,"#9fd3e6",0,2.75,-1.35,0,0,0,4.4,2.0,0.1),P(BOX,"#9fd3e6",-2.25,2.75,-0.2,0,0,0,0.1,2.0,2.3),P(BOX,"#9fd3e6",2.25,2.75,-0.2,0,0,0,0.1,2.0,2.3),
    ...[-2.3,-0.75,0.75,2.3].map(x=>P(BOX,DG,x,2.75,-1.38,0,0,0,0.14,2.1,0.16)),P(BOX,DG,-2.3,2.75,1.0,0,0,0,0.16,2.1,0.16),P(BOX,DG,2.3,2.75,1.0,0,0,0,0.16,2.1,0.16),P(BOX,DG,0,1.85,-1.38,0,0,0,4.6,0.12,0.14),
    P(BOX,"#a0703f",0,2.25,-0.85,0,0,0,3.0,0.16,0.62),P(BOX,"#a0703f",0,2.65,-1.2,0,0,0,3.0,0.5,0.1),P(BOX,"#555",-1.2,1.95,-0.85,0,0,0,0.1,0.5,0.5),P(BOX,"#555",1.2,1.95,-0.85,0,0,0,0.1,0.5,0.5),
    P(CYL12,GRN,0,3.95,-0.15,0,0,Math.PI/2,1.1,5.1,3.6),P(CYL12,DG,0,3.8,-0.15,0,0,Math.PI/2,0.8,5.2,3.75),P(BOX,DG,0,3.62,1.62,0,0,0,4.9,0.36,0.12)]));
  const gNeck=geo("sh.neck",()=>M([P(CYL,"#cfd3d8",0,0.75,0,0,0,0,0.42,1.6,0.42),P(CYL,"#c0262d",0,0.55,0,0,0,0,0.6,0.2,0.6),P(CYL,"#c0262d",0,1.05,0,0,0,0,0.6,0.2,0.6),P(ICO,"#d4a72c",0,1.55,0,0,0,0,0.7,0.6,0.7)]));
  const gHead=geo("sh.head",()=>M([P(BOX,BL,0,0.05,0.25,0,0,0,1.7,0.75,2.0),P(BOX,WH,0,0.62,0.2,0,0,0,1.7,0.55,1.95),P(BOX,"#1c2a38",0,0.55,1.24,0,0,0,1.5,0.5,0.06),P(BOX,BL,0,0.98,0.2,0,0,0,1.6,0.12,1.9),
    P(BOX,"#111",-0.4,0.78,1.25,0,0,-0.32,0.72,0.12,0.08),P(BOX,"#111",0.4,0.78,1.25,0,0,0.32,0.72,0.12,0.08),P(BOX,"#1a1a1a",0,0.96,1.05,0,0,0,1.3,0.28,0.2),
    P(BOX,"#222",-0.98,0.6,0.95,0,0,0,0.08,0.08,0.4),P(BOX,"#222",0.98,0.6,0.95,0,0,0,0.08,0.08,0.4),P(BOX,"#111",-1.0,0.45,1.15,0,0,0,0.14,0.42,0.12),P(BOX,"#111",1.0,0.45,1.15,0,0,0,0.14,0.42,0.12),
    ...[-0.5,-0.17,0.17,0.5].map(x=>P(CONE4,"#fffbea",x,-0.22,1.2,Math.PI,0,0,0.16,0.24,0.12)),P(BOX,"#4a0d12",0,-0.3,0.7,0,0,0,1.4,0.2,1.0)]));
  const gLight=geo("sh.light",()=>M([P(CYL,"#eaff7a",-0.55,0.08,1.26,Math.PI/2,0,0,0.42,0.06,0.36),P(CYL,"#eaff7a",0.55,0.08,1.26,Math.PI/2,0,0,0.42,0.06,0.36),P(CYL,"#ff8a00",-0.82,0.08,1.25,Math.PI/2,0,0,0.14,0.06,0.14),P(CYL,"#ff8a00",0.82,0.08,1.25,Math.PI/2,0,0,0.14,0.06,0.14)]));
  const gJaw=geo("sh.jaw",()=>M([P(BOX,"#3a3f45",0,-0.12,0.65,0,0,0,1.72,0.3,1.1),P(BOX,"#c9d0d6",0,-0.12,1.22,0,0,0,1.75,0.22,0.1),...[-0.55,-0.2,0.2,0.55].map(x=>P(CONE4,"#fffbea",x,0.1,1.08,0,0,0,0.15,0.24,0.12))]));
  const gSign=geo("sh.sign",()=>new T.PlaneGeometry(1.25,0.26));
  const m=b.mats;b.body.add(mesh(gBody,m.body,true));const signM=addMat(b,new T.MeshBasicMaterial({map:signTex(),toneMapped:false}));
  const stopSign=new T.Mesh(geo("sh.stop",()=>new T.PlaneGeometry(1.3,0.33)),signM);stopSign.position.set(0,3.62,1.69);b.body.add(stopSign);
  const necks=[];for(let k=0;k<NH;k++){const f=k/(NH-1)-0.5;const base=new T.Group();base.position.set(f*3.4,4.35,0.1-Math.abs(f)*0.6);b.body.add(base);
    const j=[];let par=base;for(let s=0;s<3;s++){const p=new T.Group();if(s)p.position.y=1.55;p.add(mesh(gNeck,m.body,true));par.add(p);j.push(p);par=p;}
    const h=new T.Group();h.position.y=1.7;const hm=mesh(gHead,m.body,true);const jw=mesh(gJaw,m.body,true);jw.position.set(0,-0.15,-0.1);const lt=mesh(gLight,m.glow);const sg=new T.Mesh(gSign,signM);sg.position.set(0,0.96,1.16);h.add(hm,jw,lt,sg);par.add(h);
    necks.push({base,j,h,jw,ph:k*1.37,f,lost:0,on:true});}
  return {height:8.6,palette:["#5cb82e","#f2f4f7","#c0262d","#9fd3e6"],
    anim(b,dt,t,hp){const sp=b.rage?1.7:1;b.body.position.y=Math.abs(Math.sin(t*1.6))*0.12;const keep=Math.max(1,Math.ceil(hp*NH));const order=[0,4,1,3,2];
      necks.forEach((n,i)=>{const alive=order.indexOf(i)<keep;
        if(!alive&&n.on){n.on=false;n.h.getWorldPosition(_w);b.emit(_w,"#ffb02e",18,6);b.emit(_w,"#5cb82e",10,4);}
        if(!n.on){n.lost=Math.min(1,n.lost+dt*1.5);n.base.scale.setScalar(Math.max(0.001,1-n.lost));n.base.rotation.x=0.4+n.lost*1.2;if(n.lost>=1)n.base.visible=false;return;}
        const tt=t*sp+n.ph;n.base.rotation.set(0.38+Math.sin(tt*1.2)*0.12,0,-n.f*1.0+Math.sin(tt*0.9)*0.1);
        let ax=n.base.rotation.x;n.j.forEach((p,s)=>{if(!s)return;p.rotation.set(0.12+Math.sin(tt*1.6+s)*0.16,0,Math.sin(tt*1.1+s*0.7)*0.12);ax+=p.rotation.x;});
        n.h.rotation.set(-ax+0.2+Math.sin(tt*2.1)*0.12,Math.sin(tt*0.8)*0.35,n.f*0.9);n.jw.rotation.x=0.1+Math.max(0,Math.sin(tt*2.4))*0.5;});}};};

/* 5) 과제 폭풍: 소용돌이 구름 깔때기(층마다 다른 속도), 꼭대기 성난 먹구름 얼굴, 번개, 휘몰아치는 과제 종이 */
B.storm=function(b){const NR=7,NP=12;
  const ring=i=>geo("st.r"+i,()=>{const R=0.3+i*0.42,K=6+i*2,sz=0.5+i*0.2,cols=["#8592ae","#6f7c99","#a3aec6","#5d6987"],ps=[];for(let k=0;k<K;k++){const a=k/K*Math.PI*2;ps.push(P(ICO0,cols[(k+i)%4],Math.cos(a)*R,((k*7)%3-1)*0.15,Math.sin(a)*R,k,k*2,0,sz,sz*0.7,sz));}return M(ps);});
  const gTop=geo("st.top",()=>{const ps=[];const C=["#5f6b88","#6e7a97","#535e79"];[[0,0,0,3.4],[-2.2,-0.3,0.3,2.6],[2.2,-0.2,0.2,2.7],[-1.1,0.9,-0.4,2.4],[1.2,1.0,-0.3,2.5],[0,0.4,-1.6,2.8],[-3.3,-0.6,-0.6,1.8],[3.3,-0.5,-0.7,1.9],[0,1.6,0.2,1.8]].forEach((p,i)=>ps.push(P(ICO,C[i%3],p[0],p[1],p[2],i,i,0,p[3],p[3]*0.75,p[3])));
    ps.push(P(ICO,"#4a5470",0,-0.1,1.1,0,0,0,3.0,2.2,1.6),P(BOX,"#1b1f29",-0.85,0.62,1.95,0,0,-0.45,1.1,0.24,0.2),P(BOX,"#1b1f29",0.85,0.62,1.95,0,0,0.45,1.1,0.24,0.2),P(BOX,"#14171f",0,-0.62,1.9,0,0,0,1.5,0.5,0.2));return M(ps);});
  const gFace=geo("st.face",()=>M([P(SPH,"#ffc21f",-0.8,0.25,1.95,0,0,-0.3,0.7,0.36,0.14),P(SPH,"#ffc21f",0.8,0.25,1.95,0,0,0.3,0.7,0.36,0.14),P(SPH,"#3a1a00",-0.75,0.22,2.02,0,0,0,0.2,0.2,0.06),P(SPH,"#3a1a00",0.75,0.22,2.02,0,0,0,0.2,0.2,0.06),...[-0.5,-0.17,0.17,0.5].map((x,i)=>P(CONE4,"#fff6d0",x,i%2?-0.82:-0.42,2.02,i%2?0:Math.PI,0,0,0.2,0.24,0.08))]));
  const bolt=k=>geo("st.b"+k,()=>{let y=6.6,a=k*2.1+0.4,r=1.2,pts=[[Math.cos(a)*r,y,Math.sin(a)*r]];while(y>0.3){y-=0.7+((k*13+y*7)%5)*0.08;r+=0.25;a+=((k+y)%2?0.35:-0.3);pts.push([Math.cos(a)*r,Math.max(0.1,y),Math.sin(a)*r]);}
    const ps=[];for(let i=1;i<pts.length;i++){ps.push(seg("#ffe0d8",pts[i-1],pts[i],0.16));ps.push(seg("#ff3434",pts[i-1],pts[i],0.32));}return M(ps);});
  const m=b.mats;const rings=[];for(let i=0;i<NR;i++){const o=mesh(ring(i),m.body,i>2);o.position.y=0.55+i*0.95;b.body.add(o);rings.push(o);}
  const stM=addMat(b,new T.MeshBasicMaterial({color:"#e8eefc",transparent:true,opacity:0.55,depthWrite:false,toneMapped:false}));
  const streaks=[1.2,3.0,5.0].map((y,i)=>{const o=new T.Mesh(geo("st.s"+i,()=>new T.TorusGeometry(1.2+y*0.42,0.07,3,28,Math.PI*1.3).rotateX(Math.PI/2)),stM);o.position.y=y;b.body.add(o);return o;});
  const top=new T.Group();top.position.y=7.55;top.add(mesh(gTop,m.body,true));const face=mesh(gFace,m.glow);top.add(face);b.body.add(top);
  const bolts=[0,1,2].map(k=>{const o=mesh(bolt(k),m.glow);o.visible=false;b.body.add(o);return {o,t:0};});
  const paperM=addMat(b,new T.MeshLambertMaterial({map:reportTex(),side:T.DoubleSide}));const papers=new T.InstancedMesh(geo("st.paper",()=>new T.PlaneGeometry(0.75,1.0)),paperM,NP);papers.instanceMatrix.setUsage(T.DynamicDrawUsage);papers.frustumCulled=false;for(let i=0;i<NP;i++)papers.setColorAt(i,_c.set(i%3===0?"#ffd84a":"#ffffff"));b.body.add(papers);b.own.push(papers);
  const pp=Array.from({length:NP},(_,i)=>({a:i/NP*6.28,h:0.8+(i*0.53)%6,r:2.2+(i%4)*0.55,w:1.2+(i%3)*0.4,s:i*1.7}));const Mx=new T.Matrix4(),S1=new T.Vector3(1,1,1);
  return {height:9.2,palette:["#8592ae","#fff7da","#ff3434","#ffd84a"],paper:true,
    anim(b,dt,t,hp){const sp=b.rage?1.8:1;rings.forEach((r,i)=>{r.rotation.y+=dt*(2.6-i*0.22)*sp*(i%2?1:-1)*0.8;r.position.x=Math.sin(t*1.3+i*0.55)*0.3*(i/NR);r.position.z=Math.cos(t*1.1+i*0.5)*0.2*(i/NR);});
      streaks.forEach((o,i)=>{o.rotation.y-=dt*(4-i*0.6)*sp;o.rotation.z=Math.sin(t+i)*0.12;});top.position.y=7.55+Math.sin(t*1.2)*0.2;top.rotation.y=Math.sin(t*0.5)*0.3;top.rotation.z=Math.sin(t*0.8)*0.04;face.scale.y=0.9+Math.abs(Math.sin(t*2.5))*0.15;
      const freq=0.35+(1-hp)*1.4;bolts.forEach(B=>{B.t-=dt;if(B.t<=0){B.o.visible=!B.o.visible&&Math.random()<freq*0.5;B.t=B.o.visible?0.08+Math.random()*0.12:0.2+Math.random()*1.2/freq;if(B.o.visible)B.o.rotation.y=Math.random()*6.28;}});
      const keep=Math.max(3,Math.ceil(hp*NP));papers.count=keep;pp.forEach((p,i)=>{if(i>=keep)return;p.a+=dt*p.w*sp;const y=p.h+Math.sin(t*0.9+p.s)*0.6;_v.set(Math.cos(p.a)*p.r*(0.5+y/9),y,Math.sin(p.a)*p.r*(0.5+y/9));
        _q.setFromEuler(_e.set(t*1.3+p.s,-p.a,t*0.9+p.s));Mx.compose(_v,_q,S1);papers.setMatrixAt(i,Mx);});papers.instanceMatrix.needsUpdate=true;}};};

/* 6) 와이파이 끊김 유령: 반투명 하늘색 유령, 머리 위 와이파이 부채꼴(깜빡임, X 표시), 배에 로딩 스피너, 404/! 글자 맴돌기, 가끔 화면이 끊기듯 순간이동 */
B.wifi=function(b){const GH="#a8ecf2";
  const gBody=geo("wf.body",()=>{const pts=[[0.01,6.25],[0.95,6.1],[1.55,5.6],[1.85,4.8],[1.9,3.6],[1.8,2.4],[1.62,1.6]].map(p=>new T.Vector2(p[0],p[1]));const L=new T.LatheGeometry(pts,14);
    const ps=[P(L,GH),...Array.from({length:8},(_,i)=>{const a=i/8*Math.PI*2;return P(CONE,GH,Math.sin(a)*1.32,1.05,Math.cos(a)*1.32,Math.PI,0,0,0.75,1.2,0.75);}),P(ICO,GH,-1.95,3.7,0.4,0,0,0.9,0.8,1.5,0.8),P(ICO,GH,1.95,3.7,0.4,0,0,-0.9,0.8,1.5,0.8)];L.dispose();return M(ps);});
  const gFace=geo("wf.face",()=>{const fr=new T.TorusGeometry(0.42,0.08,4,12,Math.PI);const o=M([P(SPH,"#1b2a4a",0.62,4.7,1.66,0,0,-0.12,0.5,0.75,0.25),P(SPH,"#ffffff",0.7,4.9,1.8,0,0,0,0.16,0.2,0.06),
    P(fr,"#1b2a4a",0,3.7,1.78,-0.15,0,0,1,1,1),P(SPH,"#1b2a4a",-0.6,4.72,1.68,0,0,0,0.95,0.95,0.15),P(SPH,"#ff9fb8",-1.05,4.25,1.55,0,0,0,0.35,0.18,0.1),P(SPH,"#ff9fb8",1.05,4.25,1.55,0,0,0,0.35,0.18,0.1),P(BOX,"#1b2a4a",-0.6,5.45,1.6,0,0,0.25,0.55,0.1,0.1),P(BOX,"#1b2a4a",0.6,5.45,1.6,0,0,-0.25,0.55,0.1,0.1)]);fr.dispose();return o;});
  const gCrown=geo("wf.crown",()=>M([P(CYL12,"#e8b53a",0,0,0,0,0,0,1.5,0.4,1.5),...Array.from({length:6},(_,i)=>{const a=i/6*Math.PI*2;return P(CONE4,"#e8b53a",Math.sin(a)*0.65,0.4,Math.cos(a)*0.65,0,0,0,0.3,0.45,0.3);}),P(ICO,"#e8463c",0,0.05,0.76,0,0,0,0.2,0.2,0.1)]));
  const gRouter=geo("wf.router",()=>{const ps=[P(BOX,"#2a2f3a",0,0,0,0,0,0,1.2,0.5,0.8),P(BOX,"#3a4150",0,0.27,0,0,0,0,1.1,0.06,0.7),P(CYL,"#2a2f3a",-0.4,0.65,-0.2,0,0,0.15,0.08,0.8,0.08),P(CYL,"#2a2f3a",0.4,0.65,-0.2,0,0,-0.15,0.08,0.8,0.08),...[-0.3,-0.1,0.1,0.3].map(x=>P(BOX,"#7dff8a",x,0.02,0.41,0,0,0,0.08,0.06,0.02))];
    let pr=[0,-0.25,0];[[0.2,-0.9,0.3],[-0.3,-1.6,0.6],[0.4,-2.2,0.2],[-0.2,-2.6,-0.4],[0.5,-2.8,-0.8]].forEach(q=>{ps.push(seg("#2f6fe0",pr,q,0.16));pr=q;});ps.push(P(BOX,"#e9eef5",pr[0],pr[1]-0.1,pr[2],0,0,0,0.25,0.3,0.25));return M(ps);});
  const arc=r=>geo("wf.a"+r,()=>{const g=new T.TorusGeometry(r,0.2,5,18,Math.PI/2);g.rotateZ(Math.PI/4);const o=P(g,"#ff4a3d");g.dispose();return M([o]);});
  const gDot=geo("wf.dot",()=>M([P(SPH,"#ff4a3d",0,0,0,0,0,0,0.5,0.5,0.5)]));
  const gX=geo("wf.x",()=>M([P(BOX,"#ff3b4d",0,0,0,0,0,0.785,0.18,0.9,0.18),P(BOX,"#ff3b4d",0,0,0,0,0,-0.785,0.18,0.9,0.18),P(CYL12,"#ffffff",0,0,-0.05,Math.PI/2,0,0,1.15,0.06,1.15),P(CYL12,"#ff3b4d",0,0,-0.08,Math.PI/2,0,0,1.35,0.06,1.35)]));
  const gSpin=geo("wf.spin",()=>M(Array.from({length:8},(_,i)=>{const a=i/8*Math.PI*2,k=0.25+0.75*(i/7);_c.setRGB(0.95*k+0.05,0.97*k+0.03,1.0*k);return P(SPH,"#"+_c.getHexString(),Math.sin(a)*0.48,Math.cos(a)*0.48,0,0,0,0,0.12+0.08*k,0.12+0.08*k,0.08);})));
  const m=b.mats;m.ghost.opacity=0.62;const body=mesh(gBody,m.ghost);b.body.add(body);const core=new T.Mesh(geo("wf.core",()=>new T.IcosahedronGeometry(1.1,1)),addMat(b,new T.MeshBasicMaterial({color:"#7fe0ff",transparent:true,opacity:0.25,depthWrite:false,toneMapped:false})));core.position.y=3.8;b.body.add(core);
  const face=mesh(gFace,m.body);b.body.add(face);
  const spin=mesh(gSpin,m.glow);spin.position.set(-0.6,4.72,1.78);spin.scale.setScalar(0.85);b.body.add(spin);
  const crown=mesh(gCrown,m.body,true);crown.position.set(0,6.3,0.05);b.body.add(crown);const router=mesh(gRouter,m.body,true);router.position.set(2.15,3.0,0.7);b.body.add(router);
  const rx=mesh(geo("wf.rx",()=>M([P(BOX,"#ff3b4d",0,0,0,0,0,0.785,0.07,0.4,0.05),P(BOX,"#ff3b4d",0,0,0,0,0,-0.785,0.07,0.4,0.05)])),m.glow);rx.position.set(0,0.15,0.42);router.add(rx);
  const wf=new T.Group();wf.position.set(0,7.2,0.1);const arcs=[0.75,1.3,1.85].map(r=>{const o=mesh(arc(r),m.glow);wf.add(o);return o;});const dot=mesh(gDot,m.glow);dot.position.y=0.05;wf.add(dot);
  const xb=mesh(gX,m.glow);xb.position.set(1.55,0.25,0.15);xb.scale.setScalar(0.55);wf.add(xb);b.body.add(wf);
  const glyphs=[["404","#7fe0ff"],["!","#ffd23f"],["?","#ff8fd0"]].map(([s,c])=>{const sp=new T.Sprite(addMat(b,new T.SpriteMaterial({map:glyphTex(s,c),transparent:true,depthWrite:false,toneMapped:false})));sp.scale.setScalar(1.3);b.body.add(sp);return sp;});
  let glitch=0,gt=1.5,lit=3;
  return {height:9.2,palette:["#a8ecf2","#ff4a3d","#e8b53a","#2f6fe0"],
    anim(b,dt,t,hp){b.body.position.y=0.6+Math.sin(t*1.6)*0.4;body.rotation.z=Math.sin(t*1.2)*0.05;face.rotation.z=body.rotation.z;spin.rotation.z=-t*5;core.scale.setScalar(1+Math.sin(t*3)*0.08);
      // 신호: 체력이 낮을수록 막대가 덜 켜지고 더 자주 끊김
      if(Math.random()<dt*(2+(1-hp)*5))lit=Math.max(0,Math.min(3,Math.round(hp*3+(Math.random()*2-1.2))));arcs.forEach((a,i)=>a.visible=i<lit);xb.visible=lit<2&&Math.floor(t*4)%2===0;dot.visible=true;
      wf.rotation.y=Math.sin(t*0.7)*0.4;wf.position.y=7.2+Math.sin(t*2)*0.12;router.rotation.z=Math.sin(t*1.5)*0.12;crown.rotation.z=Math.sin(t*1.2)*0.06;
      glyphs.forEach((g,i)=>{const a=t*0.9+i*2.09;g.position.set(Math.cos(a)*2.9,3.4+i*0.9+Math.sin(t*2+i)*0.3,Math.sin(a)*2.9);g.material.opacity=0.55+0.45*Math.abs(Math.sin(t*1.7+i));});
      gt-=dt;if(gt<=0){glitch=0.12;gt=(b.rage?0.6:1.4)+Math.random()*1.5;b.body.userData.gx=(Math.random()-0.5)*1.4;}
      if(glitch>0){glitch-=dt;b.body.position.x=b.body.userData.gx;m.ghost.opacity=0.3;}else{b.body.position.x=0;m.ghost.opacity=0.38+0.27*Math.max(0.35,hp);}}};};

/* ═════════ 공통 ═════════ */
function guess(kind,name){if(KINDS.includes(kind))return kind;const n=String(name||kind||"");
  if(/시험|중간|기말|exam|mid/i.test(n))return "midterm";if(/마감|리퍼|dead/i.test(n))return "deadline";if(/학식|드래곤|식당|queue/i.test(n))return "queue";
  if(/셔틀|버스|히드라|bus|shuttle/i.test(n))return "shuttle";if(/폭풍|과제|storm/i.test(n))return "storm";if(/와이파이|wifi|유령|ghost/i.test(n))return "wifi";
  let h=0;for(const ch of n)h=(h*31+ch.charCodeAt(0))|0;return KINDS[Math.abs(h)%KINDS.length];}

function make(kind,name){kind=guess(kind,name);const g=new T.Group();g.name="boss-"+kind;const root=new T.Group();g.add(root);const body=new T.Group();root.add(body);
  const b={kind,name:name||kind,t:Math.random()*10,hp:1,hpShow:1,flash:0,squash:0,shake:0,rage:false,dead:false,disposed:false,mats:mats(),own:[],root,body,g,ember:0,pops:[],popI:0,fxOn:false};
  const sparks=new Emitter(120,0.42);root.add(sparks.points);b.sparks=sparks;
  b.emit=(wp,col,n,spd)=>{if(b.hf)return;const lp=root.worldToLocal(_v.copy(wp));for(let i=0;i<n;i++){const a=Math.random()*6.28,e=Math.random()*1.2+0.2;sparks.emit(lp.x,lp.y,lp.z,Math.cos(a)*Math.cos(e)*spd,Math.sin(e)*spd+1,Math.sin(a)*Math.cos(e)*spd,col,0.6+Math.random()*0.5,7);}runFx(b);};
  const rig=B[kind](b);b.rig=rig;g.userData.boss=b;g.userData.height=rig.height;g.userData.labelY=rig.height+1.2;g.userData.kind=kind;
  for(let i=0;i<6;i++){const s=popSprite();root.add(s);b.pops.push(s);}
  rig.anim(b,0,b.t,1);tryHF(g,kind);return g;}

function runFx(b){if(b.fxOn)return;b.fxOn=true;addFx(dt=>{if(b.disposed){b.fxOn=false;return false;}let busy=b.sparks.step(dt)>0;
  for(const s of b.pops){const u=s.userData;if(!s.visible)continue;u.t+=dt;const k=u.t/u.life;if(k>=1){s.visible=false;continue;}busy=true;
    const pop=k<0.15?k/0.15:1;s.position.set(u.x+u.vx*k,u.y+k*2.4-k*k*0.8,u.z);const sc=u.sz*(0.6+0.55*pop-(k>0.7?(k-0.7)*1.2:0));s.scale.set(sc*2,sc,1);s.material.opacity=k>0.6?1-(k-0.6)/0.4:1;}
  if(!busy)b.fxOn=false;return busy;});}

function update(g,dt,hpFrac){const b=g&&g.userData.boss;if(!b){if(g&&g.userData.update)g.userData.update(dt);return;}if(b.dead||b.disposed)return;dt=Math.min(0.1,Math.max(0,dt||0));
  const hp=hpFrac==null?b.hp:Math.max(0,Math.min(1,hpFrac));b.hp=hp;b.hpShow+=(hp-b.hpShow)*Math.min(1,dt*4);b.rage=hp<0.35;b.t+=dt*(b.rage?1.15:1);
  try{b.rig.anim(b,dt,b.t,hp);}catch(e){console.warn("[boss-fx] anim",e);}
  if(b.hf){b.hf.position.y=b.body.position.y*0.6+Math.sin(b.t*1.8)*0.12;b.hf.rotation.y=Math.sin(b.t*0.6)*0.18;b.hf.rotation.z=Math.sin(b.t*1.3)*0.03;}
  // 번쩍임 / 분노(붉은 맥동) / 움찔 / 흔들림
  b.flash=Math.max(0,b.flash-dt*5);b.squash=Math.max(0,b.squash-dt*4);b.shake=Math.max(0,b.shake-dt*3);
  const rage=b.rage?(0.18+0.18*Math.sin(b.t*7)):(hp<0.6?0.05*(1+Math.sin(b.t*3)):0);
  for(const m of b.mats.flash){const k=m.isMeshStandardMaterial?0.45:1;m.emissive.setRGB(rage*k+b.flash*0.9,b.flash*0.9,b.flash*0.85);}
  const sq=Math.sin(b.squash*14)*b.squash*0.07;b.root.scale.set(1+sq,1-sq,1+sq);b.root.position.set((Math.random()-0.5)*b.shake*0.5,0,(Math.random()-0.5)*b.shake*0.5);
  // 체력이 절반 아래면 불씨가 피어오른다
  if(hp<0.5){b.ember-=dt;if(b.ember<=0){b.ember=b.rage?0.07:0.16;const H=b.rig.height,a=Math.random()*6.28,r=1+Math.random()*1.5;b.sparks.emit(Math.cos(a)*r,H*(0.3+Math.random()*0.5),Math.sin(a)*r,0,1.5+Math.random(),0,b.rage?"#ff5a2a":"#ffa040",1.1,-0.5);runFx(b);}}}

function hit(g,dmg,opts){const b=g&&g.userData.boss;if(!b||b.dead||b.disposed)return;opts=opts||{};const d=Math.round(Number(dmg)||0);const crit=opts.crit!=null?opts.crit:d>=20;
  b.flash=1;b.squash=1;b.shake=Math.min(1,b.shake+(crit?0.8:0.4));
  const s=b.pops[b.popI];b.popI=(b.popI+1)%b.pops.length;const H=b.rig.height;
  drawPop(s,opts.text||(d>0?"-"+d:"MISS"),opts.color||(crit?"#ff7a1a":"#ffe14a"),crit);Object.assign(s.userData,{t:0,life:crit?1.3:1.0,x:(Math.random()-0.5)*2.4,y:H*0.72,z:1.5,vx:(Math.random()-0.5)*1.5,sz:crit?1.7:1.25});s.visible=true;
  const col=b.rig.palette[Math.floor(Math.random()*2)];for(let i=0;i<(crit?22:12);i++){const a=Math.random()*6.28,sp=3+Math.random()*4;b.sparks.emit((Math.random()-0.5)*1.5,H*(0.4+Math.random()*0.35),1.6,Math.cos(a)*sp,Math.random()*4+1,Math.abs(Math.sin(a))*sp,i%3?"#ffd36a":col,0.5+Math.random()*0.4,9);}
  runFx(b);}

/* 격파: 몸체가 번쩍이며 꺼지고, 종류별 색 파편이 튀고, 폭죽 세 발. 연출 그룹은 씬 최상위에 붙어 혼자 정리된다 */
function down(g){const b=g&&g.userData.boss;if(!b)return Promise.resolve();if(b.dead)return b.downP||Promise.resolve();b.dead=true;
  let top=g;while(top.parent)top=top.parent;const wp=g.getWorldPosition(new T.Vector3());const H=b.rig.height,pal=b.rig.palette;
  const fx=new T.Group();fx.position.copy(wp);if(top!==g)top.add(fx);
  const ND=b.rig.paper?30:26,dm=new T.MeshLambertMaterial({color:"#ffffff"});const di=new T.InstancedMesh(BOX,dm,ND);di.frustumCulled=false;fx.add(di);
  const deb=Array.from({length:ND},(_,i)=>{const a=Math.random()*6.28,sp=3+Math.random()*6;_c.set(pal[i%pal.length]);di.setColorAt(i,_c);const paper=b.rig.paper&&i%pal.length===0;
    return {p:new T.Vector3((Math.random()-0.5)*2,H*(0.25+Math.random()*0.5),(Math.random()-0.5)*2),v:new T.Vector3(Math.cos(a)*sp,4+Math.random()*7,Math.sin(a)*sp),r:new T.Vector3(Math.random()*6,Math.random()*6,0),w:new T.Vector3(Math.random()*8-4,Math.random()*8-4,Math.random()*8-4),s:paper?new T.Vector3(0.7,0.02,0.9):new T.Vector3().setScalar(0.25+Math.random()*0.45),paper};});
  if(di.instanceColor)di.instanceColor.needsUpdate=true;
  const fw=new Emitter(220,0.6);fx.add(fw.points);
  const big=popSprite();fx.add(big);drawPop(big,b.kind==="wifi"?"연결됨!":b.kind==="deadline"?"마감 연장!":"격파!",b.kind==="wifi"?"#7dffb0":"#ffe14a",true);big.visible=true;big.position.set(0,H+1.5,0);
  const bursts=[[0.35,"#ffd23f"],[0.75,"#ff5fa2"],[1.15,"#5fe0ff"],[1.55,"#9dff6a"]];let T0=0,fired=0,gone=false;const startY=b.root.position.y;
  for(let i=0;i<40;i++){const a=Math.random()*6.28,e=Math.random()*1.4,sp=5+Math.random()*6;fw.emit(0,H*0.5,0,Math.cos(a)*Math.cos(e)*sp,Math.sin(e)*sp+2,Math.sin(a)*Math.cos(e)*sp,i%2?"#ffffff":pal[2],0.9,8);}
  addFx(dt=>{T0+=dt;
    if(!b.disposed){const k=Math.min(1,T0/1.3);for(const m of b.mats.flash)m.emissive.setRGB(1-k*0.6,1-k*0.7,1-k*0.7);b.root.rotation.z=Math.sin(T0*30)*0.06*(1-k)+k*0.35;b.root.rotation.x=-k*0.25;
      b.root.scale.setScalar(Math.max(0.001,1-k*k));b.root.position.y=startY-k*1.2;if(T0>1.35&&b.root.visible){b.root.visible=false;}}
    while(fired<bursts.length&&T0>=bursts[fired][0]){const [,col]=bursts[fired];const cx=(Math.random()-0.5)*6,cy=H+3+Math.random()*5,cz=(Math.random()-0.5)*6;
      for(let i=0;i<46;i++){const a=Math.random()*6.28,u=Math.random()*2-1,s=Math.sqrt(1-u*u),sp=6+Math.random()*1.5;fw.emit(cx,cy,cz,Math.cos(a)*s*sp,u*sp,Math.sin(a)*s*sp,i%5?col:"#ffffff",1.3+Math.random()*0.5,3.5);}
      for(let i=0;i<8;i++)fw.emit(cx*0.2,H*0.6+i*(cy-H*0.6)/8,cz*0.2,0,0.5,0,"#ffb060",0.35,0);fired++;}
    deb.forEach((d,i)=>{d.v.y-=14*dt;if(d.paper){d.v.multiplyScalar(Math.pow(0.4,dt));d.v.y=Math.max(d.v.y,-2.2);}d.p.addScaledVector(d.v,dt);if(d.p.y<d.s.y*0.5){d.p.y=d.s.y*0.5;d.v.set(d.v.x*0.4,-d.v.y*0.3,d.v.z*0.4);d.w.multiplyScalar(0.5);}
      d.r.addScaledVector(d.w,dt);const fade=T0>3?Math.max(0.001,1-(T0-3)/0.8):1;_q.setFromEuler(_e.set(d.r.x,d.r.y,d.r.z));_s.copy(d.s).multiplyScalar(fade);_m.compose(d.p,_q,_s);di.setMatrixAt(i,_m);});di.instanceMatrix.needsUpdate=true;
    fw.step(dt);const bk=Math.min(1,T0/0.25);big.scale.set(4.2*bk,2.1*bk,1);big.position.y=H+1.5+T0*0.6;big.material.opacity=T0>2.2?Math.max(0,1-(T0-2.2)/0.8):1;
    if(T0>3.9&&!gone){gone=true;fx.parent&&fx.parent.remove(fx);fw.dispose();di.dispose();dm.dispose();disposePop(big);return false;}return true;});
  b.downP=new Promise(res=>setTimeout(res,2600));return b.downP;}

function dispose(g){if(!g)return;const b=g.userData.boss;if(g.parent)g.parent.remove(g);if(b){if(b.disposed)return;b.disposed=true;b.pops.forEach(disposePop);b.mats.list.forEach(m=>m.dispose());b.own.forEach(o=>{try{o.dispose();}catch(e){}});b.sparks.dispose();
}
  else if(g.userData.disposeAll)g.userData.disposeAll();}

/* ───────── Higgsfield/GLB 교체 경로 ─────────
   models/hf/bosses.json = {"midterm":{"file":"hf/boss-midterm.glb","height":8,"rotY":0,"y":0}, ...} (키 = 서버 boss.k).
   첫 보스가 나올 때만(lazy) 목록을 받고, 그 kind 의 GLB 를 한 번 불러 캐시한 뒤 보스마다 clone 한다.
   실패하면 코드 모델을 그대로 둔다. GLB 재질은 보스마다 clone 해 번쩍임(emissive)을 따로 준다. */
let LIST=null;const HFC={};
const hfList=()=>LIST||(LIST=(typeof fetch==="function"?fetch("models/hf/bosses.json",{cache:"no-cache"}).then(r=>r.ok?r.json():{}).catch(()=>({})):Promise.resolve({})));
function loader(){if(T.GLTFLoader)return Promise.resolve();return new Promise(res=>{const s=document.createElement("script");s.src="gltf-loader.js";s.onload=res;s.onerror=res;document.head.appendChild(s);});}
function hfScene(kind,e){return HFC[kind]||(HFC[kind]=loader().then(()=>new Promise(res=>{if(!T.GLTFLoader)return res(null);new T.GLTFLoader().load("models/"+e.file,gl=>res(gl.scene),undefined,()=>res(null));})).catch(()=>null));}
function tryHF(g,kind){if(window.GwanakBoss&&GwanakBoss.codeOnly)return;hfList().then(list=>{const e=list&&list[kind];if(!e||!e.file)return null;return hfScene(kind,e).then(src=>{const b=g.userData.boss;if(!src||!b||b.disposed||b.dead)return;
    const o=src.clone(true);o.rotation.y=e.rotY||0;o.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(o),sz=bb.getSize(new T.Vector3());const H=e.height||b.rig.height,s=H/(sz.y||1);
    const wrap=new T.Group();wrap.add(o);o.position.set(-(bb.min.x+bb.max.x)/2,-bb.min.y,-(bb.min.z+bb.max.z)/2);wrap.scale.setScalar(s);wrap.position.y=e.y||0;
    o.traverse(c=>{if(!c.isMesh)return;c.castShadow=true;c.receiveShadow=false;c.material=Array.isArray(c.material)?c.material.map(m=>m.clone()):c.material.clone();
      (Array.isArray(c.material)?c.material:[c.material]).forEach(m=>{b.mats.list.push(m);if(m.emissive){m.emissiveMap=null;b.mats.flash.push(m);}});});
    // 코드 몸체는 숨기되 둥실 뜨기 같은 몸 움직임은 GLB 에도 준다(wrap 을 body 대신 root 에 두고 body 위치를 따라가게)
    b.body.children.forEach(c=>{c.visible=false;});b.root.add(wrap);b.hf=wrap;b.hfFollow=true;b.rig.height=H;g.userData.height=H;g.userData.labelY=H+1.2;g.userData.hf=true;});}).catch(()=>{});}

/* ═════════ 번개 모임 마커: 노란 바닥 링 + 안쪽을 가리키는 화살표 + 깃발(펄럭임) + 멀리서도 보이는 빛기둥 ═════════ */
function flagDraw(g,label,sub){g.clearRect(0,0,512,320);g.fillStyle="#ffd23f";g.fillRect(0,0,512,320);g.fillStyle="#ffbf00";for(let i=0;i<10;i++){g.fillRect(0,i*32+16,512,6);}
  g.fillStyle="#1d1d27";g.beginPath();[[120,30],[52,170],[104,170],[70,292],[190,120],[132,120],[176,30]].forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();
  g.textAlign="left";g.textBaseline="middle";g.fillStyle="#1d1d27";let fs=96;g.font=`bold ${fs}px ${FONT}`;while(g.measureText(label).width>290&&fs>40){fs-=6;g.font=`bold ${fs}px ${FONT}`;}g.fillText(label,206,sub?130:160);
  if(sub){let s2=48;g.font=`bold ${s2}px ${FONT}`;while(g.measureText(sub).width>290&&s2>24){s2-=4;g.font=`bold ${s2}px ${FONT}`;}g.fillStyle="#7a3b00";g.fillText(sub,208,228);}}
function meetMarker(label,sub,opts){opts=opts||{};const RAD=opts.radius==null?40:opts.radius;const g=new T.Group();g.name="meet-marker";const own=[];const o=x=>{own.push(x);return x;};
  const ringM=o(new T.MeshBasicMaterial({color:"#ffd23f",transparent:true,opacity:0.9,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.DoubleSide}));
  const discM=o(new T.MeshBasicMaterial({color:"#ffe680",transparent:true,opacity:0.16,depthWrite:false,toneMapped:false}));
  const ring=new T.Mesh(geo("mk.ring",()=>new T.RingGeometry(4.0,4.6,48).rotateX(-Math.PI/2)),ringM);ring.position.y=0.07;const ring2=new T.Mesh(geo("mk.ring2",()=>new T.RingGeometry(4.75,4.9,48).rotateX(-Math.PI/2)),ringM);ring2.position.y=0.07;
  const disc=new T.Mesh(geo("mk.disc",()=>new T.CircleGeometry(4.0,40).rotateX(-Math.PI/2)),discM);disc.position.y=0.05;
  const chev=new T.Group();const cg=geo("mk.chev",()=>{const s=new T.Shape();s.moveTo(0,-0.45);s.lineTo(0.55,0.25);s.lineTo(0.25,0.25);s.lineTo(0,-0.1);s.lineTo(-0.25,0.25);s.lineTo(-0.55,0.25);s.closePath();return new T.ShapeGeometry(s).rotateX(-Math.PI/2);});
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,c=new T.Mesh(cg,ringM);c.position.set(Math.sin(a)*5.6,0.08,Math.cos(a)*5.6);c.rotation.y=a+Math.PI;chev.add(c);}
  const poleM=o(new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));const pole=new T.Mesh(geo("mk.pole",()=>M([P(CYL,"#3a3f47",0,0.15,0,0,0,0,0.9,0.3,0.9),P(CYL,"#d9dee4",0,3.2,0,0,0,0,0.14,6.2,0.14),P(ICO,"#ffc21f",0,6.4,0,0,0,0,0.38,0.38,0.38)])),poleM);pole.castShadow=true;
  const [fc,fg]=cv(512,320);const ft=o(ctex(fc));flagDraw(fg,label||"번개 모임",sub||"여기로 모여라!");
  const flagG=new T.PlaneGeometry(2.8,1.75,12,1);flagG.translate(1.4,0,0);own.push(flagG);const base=flagG.attributes.position.array.slice();
  const flag=new T.Mesh(flagG,o(new T.MeshBasicMaterial({map:ft,side:T.DoubleSide,toneMapped:false})));flag.position.set(0.08,5.25,0);
  const beamG=geo("mk.beam",()=>{const c=new T.CylinderGeometry(1.0,1.5,40,18,8,true);const p=c.attributes.position,col=new Float32Array(p.count*4);for(let i=0;i<p.count;i++){const k=Math.pow(1-(p.getY(i)+20)/40,1.8);col[i*4]=1;col[i*4+1]=0.78;col[i*4+2]=0.15;col[i*4+3]=k;}c.setAttribute("color",new T.BufferAttribute(col,4));return c;});
  const beamM=o(new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.4,depthWrite:false,side:T.DoubleSide,toneMapped:false}));const beam=new T.Mesh(beamG,beamM);beam.position.y=20;beam.renderOrder=2;
  g.add(disc,ring,ring2,chev,pole,flag,beam);
  // 참석 판정 반경(기본 40m) 경계: 등불 기둥 28개. 게임(__g.hAt)이 있으면 땅 높이에 맞춘다
  const NP=RAD>8?28:0;let posts=null,conf=null;if(NP){const pm=o(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));posts=new T.InstancedMesh(geo("mk.post",()=>M([P(CYL6,"#4a4f57",0,0.6,0,0,0,0,0.14,1.2,0.14),P(ICO0,"#ffd23f",0,1.35,0,0,0,0,0.42,0.42,0.42),P(CYL6,"#ffe680",0,0.02,0,0,0,0,0.9,0.04,0.9)])),pm,NP);posts.frustumCulled=false;g.add(posts);own.push({dispose:()=>posts.dispose()});}
  const placePosts=()=>{if(!posts)return;g.updateMatrixWorld(true);const G=window.__g,wp=g.getWorldPosition(new T.Vector3());const key=wp.x.toFixed(1)+","+wp.z.toFixed(1)+","+wp.y.toFixed(1);if(conf===key)return;conf=key;
    for(let i=0;i<NP;i++){const a=i/NP*Math.PI*2,x=Math.sin(a)*RAD,z=Math.cos(a)*RAD;let y=0;if(G&&G.standingHeight){try{y=G.standingHeight(wp.x+x,wp.z+z)-wp.y;}catch(e){}}_m.compose(_v.set(x,y,z),_q.identity(),_s.set(1,1,1));posts.setMatrixAt(i,_m);}posts.instanceMatrix.needsUpdate=true;};
  let last=0;const tick=now=>{const t=now/1000;if(t-last<1/50)return;const dt=Math.min(0.1,t-last);last=t;const a=flagG.attributes.position.array;
    for(let i=0;i<a.length;i+=3){const x=base[i];a[i+2]=Math.sin(x*2.3-t*6)*0.2*(x/2.8)+Math.sin(x*4.1-t*9)*0.05*(x/2.8);a[i+1]=base[i+1]-x*x*0.015;}flagG.attributes.position.needsUpdate=true;
    const p=0.5+0.5*Math.sin(t*3);ring.scale.setScalar(1+p*0.04);ring2.scale.setScalar(1+((t*0.6)%1)*0.35);ringM.opacity=0.65+0.3*p;chev.rotation.y=t*0.4;chev.children.forEach((c,i)=>{const k=5.6-((t*1.5+i*0)%1)*0.9;const a=i/8*Math.PI*2;c.position.x=Math.sin(a)*k;c.position.z=Math.cos(a)*k;});beamM.opacity=0.32+0.1*Math.sin(t*2);};
  flag.onBeforeRender=()=>{tick(performance.now());placePosts();};g.userData.update=()=>tick(performance.now());
  g.userData.setLabel=(l,s)=>{flagDraw(fg,l||"번개 모임",s);ft.needsUpdate=true;};g.userData.height=6.6;g.userData.labelY=7.6;
  g.userData.disposeAll=()=>{own.forEach(x=>x.dispose());};tick(performance.now()+20);return g;}

window.GwanakBoss={version:"2026-11-29",kinds:KINDS.slice(),names:{midterm:"중간고사 괴물",deadline:"마감 리퍼",queue:"학식 줄 드래곤",shuttle:"셔틀 대기열 히드라",storm:"과제 폭풍",wifi:"와이파이 끊김 유령"},
  make,update,hit,down,dispose,meetMarker,updateMarker:(mk,dt)=>{if(mk&&mk.userData.update)mk.userData.update(dt);},
  preload:kind=>hfList().then(l=>l&&l[kind]?hfScene(kind,l[kind]):null),codeOnly:/[?&]bossglb=0/.test(location.search),_guess:guess};
})();
