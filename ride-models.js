/* 탈 수 있는 로봇과 드론의 모양 (ride-models.js) window.RideModels
   R-01 탐사 로봇, Q-02 보행 로봇, D-03 드론. 모두 지어낸 기계다. 상표와 실제 제품 모양을 따르지 않는다.
   - 모양은 처음 부를 때 한 번 만들고 모두가 나눠 쓴다. 재질은 하나(점마다 거칠기, 금속, 빛)와 유리 하나뿐이라 그리기 호출은 움직이는 부품 수만큼이다
   - create(id) 묶음, rider(root,켬), update(root,dt,{speed,steer,active,night}) 바퀴, 조향, 서스펜션, 감지기, 날개, 불빛. 자리와 기울기는 vehicles.js 가 맡는다
   - 앞은 +z, 운전석은 +x. 보기 tools/rideview.cjs, 점검 tests/ridemodelstest.cjs */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const PI=Math.PI,V=(x,y,z)=>new T.Vector3(x,y,z),M4=T.Matrix4;
/* ───────── 재질: aFin = 거칠기, 금속, 빛(0 없음, 1 늘, 2 밤에 세게) ───────── */
const night=window.FleetModels?.uniforms?.night||{value:0};// 자동차와 같은 밤 밝기
const mat=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:1.1});
mat.customProgramCacheKey=()=>"gwRide1";
mat.onBeforeCompile=s=>{s.uniforms.rideNight=night;
  s.vertexShader=s.vertexShader.replace("#include <common>","#include <common>\nattribute vec3 aFin;varying vec3 vFin;").replace("#include <begin_vertex>","#include <begin_vertex>\nvFin=aFin;");
  s.fragmentShader=s.fragmentShader.replace("#include <common>","#include <common>\nvarying vec3 vFin;uniform float rideNight;")
    .replace("#include <roughnessmap_fragment>","float roughnessFactor=vFin.x;").replace("#include <metalnessmap_fragment>","float metalnessFactor=vFin.y;")
    .replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\nif(vFin.z>.5)totalEmissiveRadiance+=vColor.rgb*(vFin.z>1.5?.55+2.6*rideNight:.9+.8*rideNight);");};
const glass=new T.MeshStandardMaterial({color:0x9fc4d6,roughness:.04,metalness:.1,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.6});
const blur=new T.MeshBasicMaterial({color:0x20262c,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false});
/* 마감: [거칠기, 금속, 빛] */
const F={paint:[.24,.12,0],satin:[.46,.2,0],steel:[.3,.92,0],dark:[.42,.75,0],plastic:[.62,.04,0],carbon:[.34,.3,0],rubber:[.88,0,0],cloth:[.95,0,0],skin:[.7,0,0],lens:[.05,.4,0],glow:[.4,0,1],lamp:[.25,0,2]};
const C={white:0xe9edef,teal:0x2fa79a,ink:0x1d262e,gun:0x4a545d,steel:0xb9c1c7,amber:0xf0a92e,rubber:0x17191b,seat:0x2b3239,cell:0x14284d,red:0xff3a30,green:0x3df08e,cyan:0x8ff4ff,warm:0xfff1cf,orange:0xe8702a};
/* ───────── 모으기 ───────── */
class Bag{
  constructor(){this.L=[];}
  add(g,c,f,...ms){const m=new M4();for(const x of ms)m.multiply(x);const q=g.index?g.toNonIndexed():g.clone();q.applyMatrix4(m);if(m.determinant()<0){for(const k of ["position","normal"]){const a=q.attributes[k].array;for(let i=0;i<a.length;i+=9)for(let j=0;j<3;j++){const t=a[i+3+j];a[i+3+j]=a[i+6+j];a[i+6+j]=t;}}}this.L.push([q,new T.Color(c),F[f]]);return this;}
  both(g,c,f,...ms){this.add(g,c,f,...ms);return this.add(g,c,f,new M4().makeScale(-1,1,1),...ms);}
  put(b,...ms){const m=new M4();for(const x of ms)m.multiply(x);for(const [g,c,f] of b.L)this.L.push([g.clone().applyMatrix4(m),c,f]);return this;}
  done(){let n=0;for(const [g] of this.L)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Int8Array(n*3),K=new Uint8Array(n*3),A=new Uint8Array(n*3);let o=0;
    for(const [g,c,f] of this.L){const p=g.attributes.position.array,q=g.attributes.normal.array,k=p.length;P.set(p,o);for(let i=0;i<k;i+=3){for(let j=0;j<3;j++){N[o+i+j]=Math.round(Math.max(-1,Math.min(1,q[i+j]))*127);A[o+i+j]=Math.round(f[j]*(j===2?1:255));}K[o+i]=Math.round(Math.sqrt(c.r)*255);K[o+i+1]=Math.round(Math.sqrt(c.g)*255);K[o+i+2]=Math.round(Math.sqrt(c.b)*255);}o+=k;g.dispose();}
    const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(P,3));g.setAttribute("normal",new T.BufferAttribute(N,3,true));
    const D=new Float32Array(n*3);for(let i=0;i<D.length;i++)D[i]=(K[i]/255)**2;g.setAttribute("color",new T.BufferAttribute(D,3));const E=new Float32Array(n*3);for(let i=0;i<E.length;i++)E[i]=i%3===2?A[i]:A[i]/255;g.setAttribute("aFin",new T.BufferAttribute(E,3));g.computeBoundingSphere();g.computeBoundingBox();this.L=[];return g;}
}
const at=(x,y,z)=>new M4().makeTranslation(x,y,z),rx=a=>new M4().makeRotationX(a),ry=a=>new M4().makeRotationY(a),rz=a=>new M4().makeRotationZ(a),sc=(x,y=x,z=x)=>new M4().makeScale(x,y,z);
/* ───────── 바탕 모양 ───────── */
// 모서리를 둥글린 상자
function rbox(w,h,d,r=.03,s=3){r=Math.min(r,w/2,h/2,d/2);s=Math.min(s,r<.013?1:r<.03?2:3);/* 작은 모서리는 덜 나눈다 */const n=2*s+1,g=new T.BoxGeometry(1,1,1,n,n,n),p=g.attributes.position,q=g.attributes.normal,H=[w/2-r,h/2-r,d/2-r],v=V(),u=V();
  for(let i=0;i<p.count;i++){const c=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>{const k=Math.round((x+.5)*n);return k<=s?[-1,-(s-k)/s]:[1,(k-s-1)/s];});v.set(...c.map((e,j)=>e[0]*H[j]));u.set(...c.map(e=>Math.tan(e[1]*PI/4)));const a=[p.getX(i),p.getY(i),p.getZ(i)],m=a.map(Math.abs).indexOf(.5);u.setComponent(m<0?0:m,Math.sign(a[m<0?0:m]));u.normalize();p.setXYZ(i,v.x+u.x*r,v.y+u.y*r,v.z+u.z*r);q.setXYZ(i,u.x,u.y,u.z);}return g;}
// 단면을 이어 만든 매끈한 몸통. 줄마다 [z, 아래 y, 위 y, 반너비, 네모난 정도(2 타원, 5 상자), 윗너비 비율]
function hull(rows,ring=28,steps=5,cap=true){
  const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t),R=[];
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<steps+(i===rows.length-2?1:0);k++){const t=k/steps,P=j=>rows[Math.max(0,Math.min(rows.length-1,i+j))];R.push(rows[0].map((_,j)=>cr(P(-1)[j],P(0)[j],P(1)[j],P(2)[j],t)));}
  const pos=[],ix=[],n=ring;for(const [z,y0,y1,w,e,top] of R)for(let k=0;k<n;k++){const a=k/n*PI*2,c=Math.cos(a),s=Math.sin(a),q=2/Math.max(1.6,e),X=Math.sign(c)*Math.abs(c)**q,Y=Math.sign(s)*Math.abs(s)**q;pos.push(X*Math.max(.001,w)*(Y>0?1+(top-1)*Y:1),(y0+y1)/2+Y*(y1-y0)/2,z);}
  for(let i=0;i<R.length-1;i++)for(let k=0;k<n;k++){const a=i*n+k,b=i*n+(k+1)%n;ix.push(a,b,a+n,b,b+n,a+n);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();if(!cap)return g;
  const q=g.toNonIndexed(),P=[...q.attributes.position.array],N=[...q.attributes.normal.array];for(const [i,s] of [[0,-1],[R.length-1,1]]){const m=[0,(R[i][1]+R[i][2])/2,R[i][0]];for(let k=0;k<n;k++){const a=(i*n+k)*3,b=(i*n+(k+1)%n)*3,A=pos.slice(a,a+3),B=pos.slice(b,b+3);P.push(...m,...(s>0?A:B),...(s>0?B:A));N.push(0,0,s,0,0,s,0,0,s);}}
  const o=new T.BufferGeometry();o.setAttribute("position",new T.Float32BufferAttribute(P,3));o.setAttribute("normal",new T.Float32BufferAttribute(N,3));return o;}
const tube=(pts,r,n=8,seg)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,"catmullrom",.35),seg||pts.length*5,r,n,false);g.deleteAttribute("uv");return g;};
const rod=(a,b,r,n=10)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),n);g.applyMatrix4(new M4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)));return g;};
const lathe=(p,n=32)=>new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(Math.max(.0001,r),y)),n);// 축은 y
const ball=(r,n=18)=>new T.SphereGeometry(r,n,Math.round(n*.66)),disc=(r,h,n=28,b=.12)=>{const e=Math.min(h/2,r)*b*2;return lathe([[0,-h/2],[r-e,-h/2],[r,-h/2+e],[r,h/2-e],[r-e,h/2],[0,h/2]],n);};
const X=rz(-PI/2),Z=rx(PI/2);// y 축 모양을 x 축, z 축으로 눕힘
const coil=(a,b,r,w,turns)=>{const A=V(...a),B=V(...b),d=B.clone().sub(A),L=d.length(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),p=[];for(let i=0;i<=turns*8;i++){const t=i/(turns*8),k=t*turns*PI*2;p.push(V(Math.cos(k)*r,t*L,Math.sin(k)*r).applyQuaternion(q).add(A));}return new T.TubeGeometry(new T.CatmullRomCurve3(p),turns*10,w,5,false);};
const bolts=(b,r,n,x,s=.012)=>{for(let i=0;i<n;i++){const a=i/n*PI*2;b.add(new T.CylinderGeometry(s,s,.012,6),C.steel,"steel",at(x,Math.sin(a)*r,Math.cos(a)*r),X);}};
/* ───────── 앉은 사람: 엉덩이가 원점 ───────── */
function person({coat=0x3d6d8c,pants=0x2a323c,helm=C.white,stripe=C.amber,knee=[.17,.02,.4],foot=[.17,-.38,.5],hand=[.24,.27,.44],lean=.06}={}){
  const b=new Bag(),k=lean;b.add(hull([[-.13,.02,.5,.12,2.6,.9],[-.1,-.04,.54,.185,2.8,1.06],[.02,-.05,.56,.2,2.8,1.05],[.1,.0,.52,.17,2.6,1],[.13,.06,.46,.1,2.4,1]],20,3),coat,"cloth",rx(k));
  b.add(rbox(.34,.05,.25,.02,2),C.ink,"plastic",at(0,.03,0));b.add(disc(.062,.1,14),C.skin||0xd9a988,"skin",at(0,.57,.03));
  b.add(ball(.148,22),helm,"paint",at(0,.72,.045),sc(1,1.04,1.1));b.add(ball(.15,20),C.ink,"lens",at(0,.735,.072),sc(.94,.6,1.03));b.add(rbox(.035,.02,.27,.01,2),stripe,"paint",at(0,.858,.03),rx(.04));b.add(hull([[-.02,.6,.68,.1,2.5,1],[.13,.605,.665,.075,2.5,1],[.175,.62,.655,.03,2.3,1]],14,3),helm,"paint");
  const lim=(p,r,c,f)=>{b.both(tube(p,r,10),c,f);};lim([[.18,.47,.0],[.245,.34,.12],[hand[0],hand[1],hand[2]-.06]],.05,coat,"cloth");b.both(ball(.047,10),C.ink,"rubber",at(...hand));b.both(ball(.066,12),coat,"cloth",at(.175,.47,0));
  lim([[.09,.02,.02],[knee[0]*.8,knee[1]+.05,knee[2]*.6],knee],.078,pants,"cloth");lim([knee,[(knee[0]+foot[0])/2,(knee[1]+foot[1])/2,(knee[2]+foot[2])/2+.02],foot],.058,pants,"cloth");b.both(ball(.078,12),C.gun,"plastic",at(...knee),sc(.95,1,.95));b.both(rbox(.1,.09,.26,.035,2),C.rubber,"rubber",at(foot[0],foot[1]-.045,foot[2]+.05));return b;}
function seatBag(w=.44,back=.52){const b=new Bag();b.add(rbox(w,.13,.46,.055),C.seat,"cloth",at(0,0,0));b.add(rbox(w,back,.12,.055),C.seat,"cloth",at(0,back/2,-.24),rx(-.16));b.both(rbox(.07,back*.86,.1,.03,2),0x3a434c,"cloth",at(w/2-.045,back/2,-.195),rx(-.16));b.both(rbox(.07,.07,.42,.03,2),0x3a434c,"cloth",at(w/2-.045,.065,.01));b.add(rbox(w*.52,.15,.09,.04,2),C.seat,"cloth",at(0,back+.1,-.285),rx(-.12));for(let i=0;i<3;i++)b.add(rbox(w*.62,.008,.012,.003,1),C.teal,"cloth",at(0,back*.35+i*.09,-.172-i*.0145),rx(-.16));b.both(rbox(.035,.42,.012,.005,1),C.orange,"cloth",at(.1,.3,-.172),rx(-.16));return b;}
const cache={};const geo=(k,f)=>cache[k]||(cache[k]=f());
const mesh=(g,m=mat,shadow=true)=>{const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;return o;};
/* ───────── R-01 탐사 로봇 ───────── */
const RW={r:.36,w:.25,x:.7,z:.92};
function roverWheel(){return geo("rw",()=>{const b=new Bag(),r=RW.r,w=RW.w;// 공기 없는 바퀴: 바깥 테, 휘어진 살, 허브
  b.add(lathe([[r-.045,-w/2],[r-.012,-w/2],[r,-w/2+.02],[r+.004,0],[r,w/2-.02],[r-.012,w/2],[r-.045,w/2],[r-.052,0],[r-.045,-w/2]],40),C.rubber,"rubber",X);
  for(let i=0;i<20;i++)for(const s of [-1,1]){const a=(i+(s>0?.5:0))/20*PI*2;b.add(new T.BoxGeometry(w*.5,.018,.036),0x24272a,"rubber",rx(a),at(s*w*.235,r,0),ry(s*.35));}
  for(let i=0;i<14;i++){const a=i/14*PI*2,P=[];for(let k=0;k<=4;k++){const t=k/4,q=a+Math.sin(t*PI)*.24+t*.3,R=.155+t*(r-.2);P.push([0,Math.sin(q)*R,Math.cos(q)*R]);}for(const s of [-1,1])b.add(tube(P,.012,5,6),C.gun,"satin",at(s*w*.3,0,0));}
  b.add(disc(.155,w*.74,30),C.ink,"satin",X);b.add(lathe([[.158,-.02],[.166,0],[.158,.02]],30),C.teal,"paint",at(w*.37,0,0),X);b.add(disc(.105,.05,26),C.steel,"steel",at(w*.38,0,0),X);b.add(disc(.045,.03,18),C.teal,"paint",at(w*.38+.03,0,0),X);bolts(b,.078,6,w*.38+.028);return b.done();});}
function roverBody(){return geo("rb",()=>{const b=new Bag();
  // 배 모양 바닥과 옆판
  b.add(hull([[-1.24,.52,.74,.42,4,1],[-1.12,.42,.82,.56,4.4,1.02],[-.5,.36,.8,.6,4.6,1.06],[.2,.36,.76,.6,4.6,1.06],[.72,.38,.86,.58,4.2,1],[1.1,.44,.86,.5,3.6,.9],[1.3,.54,.76,.38,3,.8]],32,5),C.white,"paint");
  b.add(hull([[-1.06,.3,.46,.44,4,1],[0,.26,.44,.5,4,1],[1.02,.32,.48,.4,4,1]],20,4),C.ink,"plastic");
  b.both(rbox(.03,.05,1.5,.012,2),C.teal,"paint",at(.638,.645,-.15));b.both(rbox(.02,.012,1.62,.005,1),C.ink,"plastic",at(.632,.56,-.12));
  b.add(rbox(1.0,.05,1.2,.02,2),C.gun,"satin",at(0,.79,-.28));for(let i=0;i<9;i++)b.add(rbox(.94,.012,.03,.005,1),C.ink,"rubber",at(0,.82,.26-i*.05));// 발판 요철
  // 앞 후드: 감지기와 등
  b.add(hull([[.52,.8,.96,.46,3.6,.92],[.82,.8,.99,.44,3.2,.88],[1.1,.78,.92,.36,2.8,.8],[1.24,.74,.82,.24,2.4,.7]],24,4),C.white,"paint");b.add(rbox(.3,.012,.36,.005,1),C.ink,"carbon",at(0,.985,.78),rx(.03));
  b.add(rbox(.78,.13,.05,.024,3),C.ink,"lens",at(0,.7,1.285));b.add(rbox(.7,.018,.02,.008,2),C.cyan,"glow",at(0,.745,1.305));b.both(disc(.043,.03,22),C.warm,"lamp",at(.26,.69,1.312),Z);b.both(lathe([[.045,-.016],[.057,0],[.045,.016]],22),C.steel,"steel",at(.26,.69,1.308),Z);b.both(disc(.027,.03,18),C.warm,"lamp",at(.155,.69,1.312),Z);b.add(disc(.03,.035,18),C.ink,"lens",at(0,.69,1.31),Z);
  b.both(tube([[.44,.5,1.16],[.4,.42,1.4],[.2,.42,1.47],[0,.42,1.48]],.026,10),C.gun,"satin");b.both(rod([.2,.42,1.47],[.2,.66,1.3],.016),C.gun,"satin");b.both(disc(.03,.05,16),C.orange,"paint",at(.33,.42,1.44),Z);// 앞 가드와 견인 고리
  // 뒤: 짐칸, 전지, 미등
  b.add(rbox(.98,.3,.42,.05),C.ink,"plastic",at(0,.96,-1.0));for(let i=0;i<6;i++)b.add(rbox(.86,.018,.012,.005,1),C.gun,"satin",at(0,.86+i*.042,-1.214));b.both(rbox(.17,.045,.02,.01,2),C.red,"lamp",at(.4,.74,-1.225));b.add(rbox(.5,.014,.016,.006,1),C.red,"lamp",at(0,.742,-1.232));b.both(rbox(.05,.1,.03,.01,2),C.orange,"paint",at(.33,1.06,-1.215));
  b.both(tube([[.45,1.12,-.84],[.45,1.17,-.9],[.45,1.17,-1.14],[.45,1.12,-1.18]],.014,8),C.steel,"steel");
  // 뼈대: 앞 기둥에서 지붕, 뒤 기둥으로
  b.both(tube([[.52,.8,.6],[.5,1.2,.5],[.47,1.78,.2],[.46,1.86,.02],[.46,1.88,-.6],[.47,1.83,-.86],[.5,1.4,-.98],[.52,.86,-1.0]],.028,10,44),C.ink,"satin");for(const [y,z] of [[1.85,.06],[1.875,-.74]])b.add(rod([-.46,y,z],[.46,y,z],.022),C.ink,"satin");b.both(tube([[.55,.84,.42],[.57,1.02,.1],[.57,1.02,-.55],[.55,.84,-.74]],.02,8),C.gun,"satin");
  // 태양광 지붕
  b.add(rbox(1.0,.035,1.06,.016,2),C.steel,"steel",at(0,1.915,-.34));for(let i=0;i<4;i++)for(let j=0;j<4;j++)b.add(rbox(.225,.008,.24,.003,1),C.cell,"lens",at(-.351+i*.234,1.935,-.72+j*.252));b.add(rbox(.86,.045,.03,.014,2),C.ink,"plastic",at(0,1.9,.21));for(let i=0;i<6;i++)b.add(rbox(.1,.028,.012,.006,1),C.warm,"lamp",at(-.325+i*.13,1.9,.228));
  // 계기판, 운전대 받침
  b.add(rbox(.94,.14,.16,.05),C.ink,"plastic",at(0,1.04,.55),rx(-.3));b.add(rbox(.34,.17,.018,.01,2),0x0d2a33,"lens",at(-.04,1.17,.55),rx(-.35));b.add(rbox(.29,.05,.006,.002,1),C.cyan,"glow",at(-.04,1.185,.537),rx(-.35));for(let i=0;i<4;i++)b.add(disc(.013,.016,12),[C.amber,C.green,C.red,C.cyan][i],"glow",at(-.34+i*.045,1.095,.505),rx(1.1));b.add(rod([.27,.98,.54],[.27,1.1,.36],.018),C.gun,"satin");
  for(const [x,z] of [[.27,-.06],[-.27,-.06]])b.put(seatBag(.42,.5),at(x,.93,z));b.put(seatBag(.92,.36),at(0,.93,-.6));
  // 감지기 기둥
  b.add(rod([-.34,1.9,-.72],[-.34,2.22,-.72],.02),C.gun,"satin");b.add(disc(.045,.03,18),C.ink,"plastic",at(-.34,2.22,-.72));b.add(tube([[.38,1.92,-.8],[.385,2.3,-.84],[.4,2.62,-.9]],.006,6),C.ink,"plastic");b.add(ball(.014,8),C.orange,"paint",at(.4,2.63,-.9));
  // 흙받기
  for(const z of [RW.z,-RW.z])b.both(new T.TorusGeometry(RW.r+.075,.022,6,18,PI*.72).applyMatrix4(sc(1,1,5.6)),C.ink,"plastic",at(RW.x+.01,RW.r,z),ry(PI/2),rz(PI*.14));
  return b.done();});}
function roverArm(){return geo("ra",()=>{const b=new Bag();// 위아래 팔과 용수철. 원점은 바퀴 축, 몸은 -x
  for(const [y,h] of [[-.055,-.02],[.075,.05]])for(const s of [-1,1])b.add(rod([-.05,y,0],[-.36,y+h,s*.16],.015),C.steel,"steel");b.add(rbox(.07,.2,.09,.025,2),C.gun,"satin",at(-.075,.01,0));b.add(rod([-.02,0,0],[-.3,.03,0],.024),C.dark||C.ink,"dark");b.add(rod([-.13,-.03,.0],[-.25,.4,0],.02),C.steel,"steel");b.add(rod([-.13,-.03,0],[-.18,.15,0],.033),C.ink,"satin");b.add(coil([-.14,.02,0],[-.24,.36,0],.047,.011,6),C.orange,"paint");return b.done();});}
function lidar(){return geo("ld",()=>{const b=new Bag();b.add(disc(.075,.05,26),C.ink,"plastic",at(0,.03,0));b.add(disc(.07,.07,26,.1),0x0a1418,"lens",at(0,.09,0));b.add(disc(.076,.025,26),C.white,"paint",at(0,.138,0));b.add(rbox(.05,.03,.012,.004,1),C.cyan,"glow",at(0,.09,.066));return b.done();});}
const wheelRing=()=>geo("sw",()=>{const b=new Bag();b.add(new T.TorusGeometry(.145,.016,8,30),C.ink,"cloth");for(const a of [0,2.3,-2.3])b.add(rbox(.024,.13,.012,.005,1),C.gun,"satin",rz(a),at(0,.07,0));b.add(disc(.04,.03,18),C.teal,"paint",Z);return b.done();});
function rover(){const g=new T.Group();g.name="veh-rover";g.rotation.order="YXZ";const body=new T.Group();body.name="ride-body";g.add(body);body.add(mesh(roverBody()));
  const st=mesh(wheelRing(),mat,false);st.position.set(.27,1.12,.33);st.rotation.x=-.95;body.add(st);const li=mesh(lidar(),mat,false);li.position.set(-.34,2.23,-.72);body.add(li);
  const wind=mesh(geo("rg",()=>{const s=hull([[.0,0,.5,.46,8,.96],[.012,0,.5,.46,8,.96]],24,1);s.applyMatrix4(new M4().multiplyMatrices(at(0,1.04,.57),rx(-.36)));return s;}),glass,false);body.add(wind);
  const wheels=[];for(const z of [RW.z,-RW.z])for(const s of [1,-1]){const hub=new T.Group();hub.position.set(s*RW.x,RW.r,z);const spin=new T.Group();hub.add(spin);const w=mesh(roverWheel());w.scale.x=1;if(s<0)w.rotation.y=PI;spin.add(w);const arm=mesh(roverArm(),mat,false);if(s<0)arm.rotation.y=PI;const rest=new T.Group();rest.position.copy(hub.position);rest.add(arm);g.add(hub,rest);wheels.push({hub,spin,front:z>0,ph:Math.random()*6});}
  const man=mesh(geo("rp",()=>person({hand:[.13,.29,.42],knee:[.13,.04,.36],foot:[.12,-.1,.56]}).done()));man.position.set(.27,1.0,-.1);man.visible=false;body.add(man);
  g.userData.ride={id:"rover",body,rider:man,wheels,steer:st,spin:li,s0:0,t:0};return g;}
/* ───────── Q-02 보행 로봇. 고관절과 무릎 자리는 vehicles.js 의 걸음과 같다 ───────── */
function quadBody(){return geo("qb",()=>{const b=new Bag();
  b.add(hull([[-1.12,.98,1.12,.24,3,.9],[-1.0,.87,1.22,.4,3.4,.92],[-.5,.84,1.24,.46,3.8,.9],[.3,.84,1.22,.46,3.8,.9],[.9,.88,1.24,.4,3.4,.9],[1.08,.96,1.18,.28,3,.9]],32,5),C.white,"paint");b.add(hull([[-.95,.78,.95,.32,3.6,1],[0,.76,.95,.38,3.8,1],[.9,.79,.95,.32,3.6,1]],20,4),C.ink,"plastic");
  b.both(rbox(.03,.035,1.3,.012,2),C.teal,"paint",at(.462,1.05,-.05));for(let i=0;i<7;i++)b.both(rbox(.014,.09,.03,.006,1),C.ink,"plastic",at(.458,.94,-.42+i*.07),rx(.35));
  // 어깨와 골반 모터
  for(const z of [.88,-.88]){b.both(disc(.175,.22,34),C.ink,"satin",at(.5,.98,z),X);b.both(disc(.135,.05,30),C.steel,"steel",at(.6,.98,z),X);b.both(lathe([[.178,-.02],[.186,0],[.178,.02]],34),C.teal,"paint",at(.57,.98,z),X);b.add(rod([-.5,.98,z],[.5,.98,z],.075,18),C.gun,"satin");}
  // 머리: 유리 얼굴과 눈
  b.add(hull([[.84,1.02,1.36,.2,3,.9],[1.02,1.06,1.42,.3,3.2,.9],[1.2,1.1,1.42,.3,3.2,.88],[1.32,1.15,1.37,.22,2.8,.85]],26,4),C.white,"paint");b.add(hull([[1.18,1.15,1.37,.265,3.4,.9],[1.34,1.18,1.345,.2,3,.9],[1.36,1.21,1.32,.12,2.6,.9]],22,3),0x0b1216,"lens");b.both(disc(.034,.02,22),C.cyan,"lamp",at(.095,1.268,1.358),Z);b.add(rbox(.3,.012,.02,.005,1),C.cyan,"glow",at(0,1.2,1.345));b.both(disc(.032,.03,18),C.warm,"lamp",at(.24,1.13,1.255),Z);b.both(tube([[.17,1.41,1.1],[.2,1.53,1.06],[.21,1.58,1.02]],.011,7),C.ink,"plastic");b.both(ball(.02,10),C.orange,"paint",at(.21,1.585,1.015));
  // 안장, 등받이, 손잡이
  b.add(hull([[-.72,1.24,1.36,.17,3,.9],[-.5,1.22,1.4,.23,3,.88],[-.15,1.2,1.36,.22,3,.86],[.12,1.2,1.38,.17,3,.8]],22,4),C.seat,"cloth");b.add(rbox(.4,.34,.09,.045),C.seat,"cloth",at(0,1.52,-.66),rx(-.2));b.add(rbox(.24,.01,.02,.004,1),C.teal,"cloth",at(0,1.6,-.632),rx(-.2));b.both(rod([.12,1.22,-.7],[.12,1.5,-.71],.018),C.steel,"steel");
  b.add(rod([0,1.2,.5],[0,1.62,.36],.028),C.gun,"satin");b.add(tube([[-.34,1.62,.24],[-.24,1.67,.34],[0,1.66,.37],[.24,1.67,.34],[.34,1.62,.24]],.017,8),C.steel,"steel");b.both(rod([.33,1.625,.25],[.4,1.585,.17],.025,12),C.rubber,"rubber");b.add(rbox(.2,.12,.03,.015,2),C.ink,"plastic",at(0,1.72,.37),rx(-.45));b.add(rbox(.165,.03,.006,.002,1),C.cyan,"glow",at(0,1.728,.352),rx(-.45));
  b.both(tube([[.42,.86,.12],[.52,.8,.2],[.52,.8,.42],[.42,.86,.5]],.016,8),C.steel,"steel");b.both(rbox(.13,.02,.26,.008,2),C.ink,"rubber",at(.51,.822,.31));// 발걸이
  // 꼬리: 전지와 등
  b.add(rbox(.5,.17,.24,.05),C.ink,"plastic",at(0,1.27,-.94));b.both(rbox(.13,.035,.018,.008,2),C.red,"lamp",at(.16,1.09,-1.112));b.add(rbox(.36,.012,.018,.005,1),C.amber,"glow",at(0,1.31,-1.062));b.both(tube([[.2,1.35,-.85],[.2,1.41,-.9],[.2,1.41,-1.0],[.2,1.35,-1.05]],.012,8),C.steel,"steel");
  return b.done();});}
const quadUpper=()=>geo("qu",()=>{const b=new Bag();b.add(disc(.15,.17,32),C.white,"paint",X);b.add(disc(.095,.2,26),C.ink,"satin",X);b.add(disc(.04,.215,16),C.teal,"paint",X);b.add(hull([[-.02,-.095,.095,.085,3.4,1],[.18,-.105,.085,.08,3.4,1],[.4,-.075,.06,.066,3.2,1],[.48,-.06,.055,.06,3,1]],20,4),C.white,"paint",rx(PI/2));b.add(rbox(.182,.28,.03,.012,2),C.ink,"plastic",at(0,-.22,-.01));for(const x of [-.07,.07])b.add(rod([x,-.08,-.1],[x,-.44,-.075],.014),C.steel,"steel");return b.done();});
const quadLower=()=>geo("ql",()=>{const b=new Bag();b.add(disc(.092,.17,26),C.ink,"satin",X);b.add(disc(.055,.19,20),C.steel,"steel",X);bolts(b,.04,5,.095,.007);b.add(hull([[.02,-.05,.05,.052,3,1],[.2,-.045,.05,.046,3,1],[.38,-.03,.035,.034,2.8,1]],16,4),C.gun,"satin",rx(PI/2));b.add(rod([0,-.06,-.075],[0,-.33,-.045],.013),C.steel,"steel");b.add(coil([0,-.12,-.07],[0,-.27,-.052],.024,.006,5),C.orange,"paint");b.add(hull([[-.09,-.52,-.4,.05,2.6,.8],[.02,-.525,-.37,.07,2.6,.75],[.12,-.52,-.44,.055,2.6,.8]],16,4),C.rubber,"rubber");for(let i=0;i<3;i++)b.add(rbox(.13,.012,.018,.004,1),0x2a2e31,"rubber",at(0,-.518,-.05+i*.05));return b.done();});
function quadruped(){const root=new T.Group();root.name="veh-quadruped";root.rotation.order="YXZ";root.add(mesh(quadBody()));
  const man=mesh(geo("qp",()=>person({coat:0x8a4b3a,helm:C.amber,stripe:C.ink,hand:[.36,.25,.52],knee:[.36,-.05,.36],foot:[.5,-.5,.42],lean:.14}).done()));man.position.set(0,1.39,-.33);man.name="quad-rider";man.visible=false;root.add(man);const legs=[];
  for(const x of [-.68,.68])for(const z of [-.88,.88]){const hip=new T.Group();hip.position.set(x,.98,z);root.add(hip);hip.add(mesh(quadUpper()));const knee=new T.Group();knee.position.y=-.46;hip.add(knee);knee.add(mesh(quadLower()));hip.name="quad-hip";knee.name="quad-knee";legs.push({hip,knee,offset:x*z>0?0:PI});}
  root.userData.quad={legs,seat:man,phase:0,x:null,z:null};root.userData.ride={id:"quadruped",rider:man,t:0};return root;}
/* ───────── D-03 드론 ───────── */
const DP={x:1.32,z:1.08,y:.79,r:.62};
function droneBody(){return geo("db",()=>{const b=new Bag();
  // 물방울 몸통. 앞쪽 위는 조종석으로 트여 있다
  b.add(hull([[-1.12,.62,.76,.1,2.2,.9],[-.92,.5,.92,.3,2.6,.86],[-.5,.4,.98,.46,3,.9],[.0,.36,.84,.5,3.2,.98],[.5,.37,.8,.47,3,.98],[.86,.43,.78,.34,2.6,.94],[1.1,.55,.7,.13,2.2,.9]],36,6),C.white,"paint");
  b.add(hull([[-.72,.33,.46,.24,3,1],[0,.29,.44,.32,3.2,1],[.7,.34,.46,.24,3,1]],20,4),C.ink,"carbon");b.both(rbox(.02,.03,1.0,.01,2),C.teal,"paint",at(.497,.63,.05),rx(.02));
  b.add(rbox(.74,.05,.86,.02,2),C.ink,"plastic",at(0,.82,.1));b.add(hull([[-.98,.9,1.02,.12,2.6,.8],[-.78,.92,1.24,.26,2.8,.8],[-.52,.9,1.34,.3,3,.8],[-.44,.9,1.3,.28,3,.8]],24,4),C.white,"paint");for(let i=0;i<5;i++)b.add(rbox(.26-i*.02,.012,.03,.005,1),C.ink,"plastic",at(0,1.27-i*.055,-.77-i*.045),rx(-.75));// 뒤 통풍구
  b.put(seatBag(.46,.5),at(0,.96,-.13));
  // 앞 등과 감지기
  b.add(hull([[.86,.53,.7,.3,3,.9],[1.02,.55,.69,.19,2.6,.9],[1.115,.585,.665,.09,2.3,.9]],22,3),0x0b1216,"lens");b.both(disc(.036,.03,20),C.warm,"lamp",at(.12,.625,1.075),Z,rz(-.0));b.add(disc(.024,.03,16),C.cyan,"glow",at(0,.63,1.12),Z);b.add(ball(.062,18),0x0b1216,"lens",at(0,.4,.78));b.add(disc(.075,.03,22),C.gun,"satin",at(0,.435,.78));
  // 조종간과 화면
  b.add(rbox(.62,.1,.13,.04),C.ink,"plastic",at(0,.98,.66),rx(-.3));b.add(rbox(.26,.16,.016,.008,2),0x0d2a33,"lens",at(0,1.11,.66),rx(-.4));b.add(rbox(.21,.06,.006,.002,1),C.cyan,"glow",at(0,1.12,.648),rx(-.4));b.both(rbox(.09,.05,.34,.02,2),C.ink,"plastic",at(.31,1.03,.12));b.both(rod([.31,1.05,.24],[.31,1.17,.27],.013),C.steel,"steel");b.both(ball(.028,14),C.orange,"paint",at(.31,1.185,.273));
  // 팔: 납작한 탄소 관, 끝의 모터
  for(const f of [1,-1]){b.both(hull([[.28,-.05,.05,.1,2.8,1],[.8,-.042,.042,.075,2.6,1],[1.42,-.035,.035,.06,2.4,1],[1.66,-.03,.03,.06,2.4,1]],18,4),C.ink,"carbon",at(0,.64,0),ry(f>0?Math.atan2(DP.x,DP.z):PI-Math.atan2(DP.x,DP.z)),rx(-.075));
    b.both(rbox(.03,.012,.5,.005,1),C.teal,"glow",ry(f>0?Math.atan2(DP.x,DP.z):PI-Math.atan2(DP.x,DP.z)),at(0,.735,1.02),rx(-.075));
    b.both(disc(.115,.17,30),C.gun,"satin",at(DP.x,DP.y+.0,f*DP.z));b.both(lathe([[.117,-.012],[.124,0],[.117,.012]],30),C.amber,"paint",at(DP.x,DP.y+.05,f*DP.z));for(let i=0;i<10;i++)b.both(rbox(.012,.1,.02,.004,1),C.steel,"steel",at(DP.x,DP.y-.02,f*DP.z),ry(i/10*PI*2),at(0,0,.114));
    // 둘레 보호 고리: 날개꼴 단면
    const R=DP.r;b.both(lathe([[R+.012,-.06],[R+.042,-.045],[R+.055,0],[R+.045,.045],[R+.02,.062],[R+.004,.045],[R,0],[R+.004,-.045],[R+.012,-.06]],48),C.ink,"carbon",at(DP.x,DP.y+.16,f*DP.z));b.both(lathe([[R+.056,-.008],[R+.06,0],[R+.056,.008]],48),C.teal,"paint",at(DP.x,DP.y+.16,f*DP.z));
    for(let i=0;i<3;i++)b.both(rbox(.022,.03,R-.08,.008,2),C.ink,"carbon",at(DP.x,DP.y+.085,f*DP.z),ry(i/3*PI*2+.4),at(0,0,(R+.09)/2));
    b.both(rbox(.09,.04,.03,.012,2),f>0?C.green:C.red,"lamp",at(DP.x,DP.y+.16,f*(DP.z+R+.055)));}
  // 스키드
  b.both(tube([[.46,.045,-.92],[.46,.03,-.7],[.46,.03,.7],[.46,.05,.88],[.46,.11,.98]],.028,10,30),C.gun,"satin");b.both(tube([[.3,.4,.42],[.42,.24,.46],[.46,.04,.48]],.022,8),C.steel,"steel");b.both(tube([[.3,.4,-.42],[.42,.24,-.46],[.46,.04,-.48]],.022,8),C.steel,"steel");for(const z of [.6,-.6])b.both(rbox(.07,.02,.2,.008,2),C.rubber,"rubber",at(.46,.011,z));
  b.add(rbox(.3,.03,.02,.01,2),C.red,"lamp",at(0,.72,-1.105));b.add(rod([0,1.32,-.56],[0,1.46,-.58],.007,6),C.ink,"plastic");b.add(ball(.018,10),C.red,"lamp",at(0,1.47,-.58));return b.done();});}
const droneRotor=()=>geo("dr",()=>{const b=new Bag(),n=9;for(let k=0;k<3;k++){// 비틀린 날개
    const P=[],I=[];for(let i=0;i<=n;i++){const t=i/n,r=.07+t*(DP.r-.095),c=.035+.055*Math.sin(Math.min(1,t*1.25+.12)*PI*.82),a=.62-.46*t;for(const [u,v] of [[-1,0],[-.35,.011],[.35,.012],[1,0],[.35,-.004],[-.35,-.004]]){const x=u*c;P.push(x*Math.cos(a)+v*Math.sin(a),-x*Math.sin(a)+v,r+Math.abs(u)*0);}}
    for(let i=0;i<n;i++)for(let j=0;j<6;j++){const a=i*6+j,d=i*6+(j+1)%6;I.push(a,d,a+6,d,d+6,a+6);}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();b.add(g,C.ink,"carbon",ry(k/3*PI*2));b.add(rbox(.075,.008,.03,.003,1),C.amber,"paint",ry(k/3*PI*2),at(0,.004,DP.r-.05),rz(-.14));}
  b.add(lathe([[0,.075],[.03,.07],[.055,.045],[.068,.0],[.068,-.03],[0,-.03]],24),C.steel,"steel");return b.done();});
function drone(){const root=new T.Group();root.name="veh-drone-d03";root.rotation.order="YXZ";root.add(mesh(droneBody()));
  const wind=mesh(geo("dg",()=>{const p=[],ix=[],n=20,m=8;for(let i=0;i<=m;i++)for(let k=0;k<=n;k++){const t=i/m,a=(k/n-.5)*PI*1.02,r=.43-.1*t*t;p.push(Math.sin(a)*r,.88+t*.5,.42+Math.cos(a)*(.44-.2*t));}for(let i=0;i<m;i++)for(let k=0;k<n;k++){const a=i*(n+1)+k;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g;}),glass,false);root.add(wind);
  const seat=new T.Group();seat.name="d03-seat-anchor";seat.position.set(0,1.06,-.13);root.add(seat);const rotors=[],discs=[];
  for(const s of [-1,1])for(const f of [-1,1]){const rotor=new T.Group();rotor.name="d03-rotor";rotor.position.set(s*DP.x,DP.y+.13,f*DP.z);root.add(rotor);const w=mesh(droneRotor());if(s*f<0)w.scale.x=-1;rotor.add(w);rotors.push({node:rotor,dir:s*f});const d=new T.Mesh(geo("dd",()=>new T.RingGeometry(.07,DP.r-.02,40).applyMatrix4(rx(-PI/2))),blur);d.position.copy(rotor.position);d.position.y+=.012;d.visible=false;root.add(d);discs.push(d);}
  const man=mesh(geo("dp",()=>person({coat:0x2f5f58,stripe:C.teal,hand:[.31,.16,.33],knee:[.14,.06,.38],foot:[.13,-.12,.66]}).done()));man.position.set(0,1.03,-.17);man.name="d03-rider";man.visible=false;root.add(man);
  root.userData.droneRider=man;root.userData.ride={id:"drone",rider:man,rotors,discs,seat,t:0};window.DroneModel?.register?.(root,{seat,rotors,discs});return root;}
/* ───────── 움직임 ───────── */
const make={rover,quadruped,drone};
function update(root,dt,o={}){const r=root.userData.ride;if(!r||!(dt>0))return;dt=Math.min(dt,.1);r.t+=dt;
  if(r.id==="rover"){const v=o.speed||0,k=Math.min(1,dt*9);r.s0+=((o.steer||0)-r.s0)*k;for(const w of r.wheels){w.spin.rotation.x=(w.spin.rotation.x+v*dt/RW.r)%(PI*2);w.hub.rotation.y=(w.front?1:-.35)*r.s0*.42;}r.steer.rotation.z=-r.s0*1.5;
    r.v=(r.v??v);const acc=(v-r.v)/dt;r.v=v;r.dive=(r.dive||0)+(Math.max(-1,Math.min(1,-acc*.05))*.045-(r.dive||0))*Math.min(1,dt*5);r.roll=(r.roll||0)+(r.s0*Math.min(1,Math.abs(v)/12)*.05-(r.roll||0))*Math.min(1,dt*5);r.body.rotation.x=r.dive;r.body.rotation.z=r.roll;r.body.position.y=Math.sin(r.t*17)*.004*Math.min(1,Math.abs(v)/6);if(o.active)r.spin.rotation.y=(r.spin.rotation.y+dt*9)%(PI*2);}
  if(r.id==="drone")for(const d of r.discs)d.visible=!!o.active;}
window.RideModels={has:id=>Object.hasOwn(make,id),create:id=>make[id](),rider(root,on){const r=root?.userData.ride;if(r)r.rider.visible=!!on;},update,setNight(v){night.value=v;},mat,night};
window.Vehicles?.restyle?.();
})();
