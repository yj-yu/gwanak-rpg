/* gate-fence.js — 정문 옆 관악산 쪽 울타리와 나무 띠 (2026-11-29, 울타리 스레드)
   사용자: "정문 옆쪽으로 관악산으로 가는 구역은 울타리가 쳐져있어. 나무랑 같이 사진처럼.. 오른쪽으로 빠져나가지 못하게
           (쥐구멍 한두개는 추가해도 됨.) 펜스랑 나무로 쭉 잇자"
   기준 사진: 정문 북쪽 위에서 남쪽(캠퍼스)을 내려다본 항공 사진. 진입로(OSM 390) 건너편(서쪽) 인도 바깥에 낮은 철제 난간,
   그 너머 하천(도림천 상류)과 비탈, 빽빽한 나무 띠.
   - 선: 진입로 가운데 선(OSM 390)을 1m마다 따라가며 서쪽으로 차도, 인도, 횡단보도가 끝나는 곳(Roads)을 찾고, 그 바깥 0.45m에 난간.
     정문 광장 북쪽 둘레길 횡단보도(z≈-506, 서울둘레길 관악산코스 공식 입구) 남쪽에서 시작해
     관악산나들길로 이어지는 공식 길(OSM 689/690, z≈-224) 앞에서 끝난다. 두 공식 입구는 막지 않는다.
   - 난간: 짙은 녹회색 기둥 + 위아래 가로대 + 세로살(2m 칸 하나 = 인스턴스 하나, 기둥은 늘 수직, 비탈은 기울임 변환).
     진입로 연석 쪽에는 초록, 주황 볼라드를 번갈아(정문 광장 모듈이 놓은 z<-448 구간 다음부터).
   - 나무 띠: 난간 바깥 1.6~9m에 세 줄 엇갈림. 근거리에서는 느티나무 컷아웃을 얕게 휜 세 면으로 교차한 인스턴스를 쓴다.
   - 충돌: 플레이어는 HK "frame"(본체 playerStep, movement.js 다음)에서 이번 프레임 이동 선분이 난간 선분을 건너면 난간 따라 미끄러뜨리거나 되돌림.
     내 탈것(vehicles.js)은 운전 중일 때만 __g.buildingAt(pad 0)에 난간 띠(0.45m)를 더해 막는다. 순간이동(40m 넘게)은 건드리지 않음.
   - 쥐구멍 둘: 난간 칸 하나가 빠진 1.1m 틈(안내판 없음). 틈 뒤 나무는 비워 둠. 사람, 스쿠터는 지나가고 차는 못 지나감.
   - 바깥(나무 띠)에서 난간을 따라 계속 미끄러지면, 가장 가까운 틈이나 울타리 끝이 어느 쪽 몇 m인지 한 번 알려 준다.
     안내판을 세우지 않는 대신 글로만 알려 준다(쥐구멍으로 나갔다가 못 돌아온다는 이야기가 있었다).
   - 그리기 호출 3(난간, 볼라드, 나무). 카메라가 700m 밖이면 숨김. 품질 '낮음'은 나무 그림자 끔. PlacementFix 일괄 검사에서 빠지도록 DynamicDrawUsage.
   ?fence=0 끄기. API: window.GateFence = {ready, off, stats, line, holes, cross(ax,az,bx,bz), root} */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
const API=window.GateFence={ready:false,off:QS.get("fence")==="0",stats:{},line:[],holes:[]};
if(API.off)return;
const MOBILE=window.__isMobile??(/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||Math.min(screen.width,screen.height)<760);
const LOW=QS.get("gfx")==="low"||MOBILE;
const Z_START=-499,Z_END=-236;// 둘레길 횡단보도 남쪽 ~ 관악산나들길 연결 길 북쪽
const HOLE_Z=[-404,-296];// 쥐구멍 두 곳(진입로 가운데 선 기준 z)
const HOLE_W=1.1,FENCE_OFF=0.45,PANEL=2.0;

/* ───────── 선분 도구 ───────── */
function segX(ax,az,bx,bz,cx,cz,dx,dz){// 선분 AB, CD 교차 → AB 위 비율 t (없으면 -1)
  const rx=bx-ax,rz=bz-az,sx=dx-cx,sz=dz-cz,den=rx*sz-rz*sx;if(Math.abs(den)<1e-12)return -1;
  const qx=cx-ax,qz=cz-az,t=(qx*sz-qz*sx)/den,u=(qx*rz-qz*rx)/den;return (t>=0&&t<=1&&u>=0&&u<=1)?t:-1;}
// 막는 선분: [ax,az,bx,bz] (쥐구멍은 빠져 있음)
let SEGS=[],SBB=[0,0,0,0];
function cross(ax,az,bx,bz){if(Math.max(ax,bx)<SBB[0]||Math.min(ax,bx)>SBB[2]||Math.max(az,bz)<SBB[1]||Math.min(az,bz)>SBB[3])return null;
  let best=null,bt=2;for(const s of SEGS){const t=segX(ax,az,bx,bz,s[0],s[1],s[2],s[3]);if(t>=0&&t<bt){bt=t;best=s;}}return best?{t:bt,seg:best}:null;}
function nearSeg(x,z,r){if(x<SBB[0]-r||x>SBB[2]+r||z<SBB[1]-r||z>SBB[3]+r)return null;
  for(const s of SEGS){const dx=s[2]-s[0],dz=s[3]-s[1],l=dx*dx+dz*dz||1;const t=Math.max(0,Math.min(1,((x-s[0])*dx+(z-s[1])*dz)/l));if(Math.hypot(x-s[0]-dx*t,z-s[1]-dz*t)<r)return s;}return null;}
API.cross=(ax,az,bx,bz)=>!!cross(ax,az,bx,bz);

/* ───────── 만들기 ───────── */
const t0=performance.now();
function boot(){const G=window.__g,T=window.THREE,el=performance.now()-t0;
  if(!G||!G.scene||!G.camera||!G.D||!T)return setTimeout(boot,400);
  if(window.Roads ? !Roads.ready&&!Roads.off&&!Roads.error : el<40000)return setTimeout(boot,400);
  if(!(window.ASSETS&&ASSETS.ready)&&el<45000)return setTimeout(boot,400);
  const run=()=>{try{build(G,T);}catch(e){console.warn("[GATE-FENCE]",e);API.error=String(e&&e.stack||e);API.ready=true;}};
  if(window.BuildQueue)BuildQueue.add("GATE-FENCE",run,{x:-245,z:-360});else run();}
setTimeout(boot,700);

function build(G,T){const tb=performance.now();
const R=(window.Roads&&Roads.ready&&!Roads.off&&!Roads.error)?Roads:null;
const gH=(R&&R.groundHeight)?R.groundHeight:G.hAt;
const paved=(x,z)=>!!R&&(R.isRoad(x,z)||R.isSidewalk(x,z)||R.isCrosswalk(x,z));
const asphalt=(x,z)=>!!R&&R.isRoad(x,z)&&!R.isSidewalk(x,z);

/* 1) 진입로 가운데 선(OSM 390) */
let road=null;for(const r of G.D.r||[]){if(!r.p||r.p.length<4)continue;if(r.p.some(p=>Math.hypot(p[0]+254.4,p[1]+494.5)<0.6)&&r.p.some(p=>Math.hypot(p[0]+251,p[1]+472.9)<0.6)){road=r;break;}}
if(!road)throw new Error("진입로(OSM 390)를 못 찾음");
const C=[];{const P=road.p;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if(Math.max(a[1],b[1])<Z_START-3||Math.min(a[1],b[1])>Z_END+3)continue;
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L));for(let k=0;k<n;k++){const t=k/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;if(z>=Z_START&&z<=Z_END)C.push([x,z]);}}}
if(C.length<20)throw new Error("가운데 선이 짧음 "+C.length);
// 서쪽 법선
const W=C.map((p,i)=>{const a=C[Math.max(0,i-2)],b=C[Math.min(C.length-1,i+2)];let tx=b[0]-a[0],tz=b[1]-a[1];const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l;let wx=-tz,wz=tx;if(wx>0){wx=-wx;wz=-wz;}return [wx,wz];});

/* 2) 포장 끝(바깥 가장자리)과 차도 끝(연석) 찾기 */
const outer=[],curb=[];const shel=((window.ASSETS&&ASSETS.shelters)||[]).filter(s=>s&&s.position).map(s=>[s.position.x,s.position.z]);
for(let i=0;i<C.length;i++){const [cx,cz]=C[i],[wx,wz]=W[i];let e=null,cb=null;
  for(let k=1.5;k<26;k+=0.25){const x=cx+wx*k,z=cz+wz*k;if(cb==null&&!asphalt(x,z))cb=k;if(!paved(x,z)&&!paved(x+wx*0.5,z+wz*0.5)&&!paved(x+wx,z+wz)){e=k;break;}}
  outer.push(e);curb.push(cb);}
// 비어 있거나 튀는 값: 이웃 중앙값으로
const fill=a=>{const v=a.slice();let last=null;for(let i=0;i<v.length;i++){if(v[i]!=null)last=v[i];else v[i]=last;}last=null;for(let i=v.length-1;i>=0;i--){if(v[i]!=null)last=v[i];else v[i]=last;}return v.map(x=>x==null?9:x);};
const med=(a,r)=>a.map((_,i)=>{const w=a.slice(Math.max(0,i-r),i+r+1).sort((p,q)=>p-q);return w[w.length>>1];});
const avg=(a,r)=>a.map((_,i)=>{const w=a.slice(Math.max(0,i-r),i+r+1);return w.reduce((s,x)=>s+x,0)/w.length;});
let OFF=avg(med(fill(outer),6),3).map(v=>Math.min(22,Math.max(5,v)));
// 정류장 쉼터는 안쪽에 두기(쉼터 뒤 1.3m)
for(let i=0;i<C.length;i++){const [cx,cz]=C[i],[wx,wz]=W[i];for(const s of shel){const along=Math.abs((s[0]-cx)*-wz+(s[1]-cz)*wx);if(along>5)continue;const d=(s[0]-cx)*wx+(s[1]-cz)*wz;if(d>0&&d+1.3>OFF[i])OFF[i]=d+1.3;}}
OFF=avg(OFF,2);
const CURB=avg(med(fill(curb),4),2);
// 난간 선
const F=C.map((p,i)=>[p[0]+W[i][0]*(OFF[i]+FENCE_OFF),p[1]+W[i][1]*(OFF[i]+FENCE_OFF)]);
const S=[0];for(let i=1;i<F.length;i++)S.push(S[i-1]+Math.hypot(F[i][0]-F[i-1][0],F[i][1]-F[i-1][1]));const LEN=S[S.length-1];
const atS=s=>{s=Math.max(0,Math.min(LEN,s));let lo=0,hi=S.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(S[m]<=s)lo=m;else hi=m;}const t=(s-S[lo])/((S[hi]-S[lo])||1);
  return {x:F[lo][0]+(F[hi][0]-F[lo][0])*t,z:F[lo][1]+(F[hi][1]-F[lo][1])*t,wx:W[lo][0],wz:W[lo][1],i:lo};};
// 쥐구멍: z 가 가장 가까운 점
const holes=HOLE_Z.map(hz=>{let bi=0,bd=1e9;C.forEach((p,i)=>{const d=Math.abs(p[1]-hz);if(d<bd){bd=d;bi=i;}});const s=S[bi];return [s-HOLE_W/2,s+HOLE_W/2];});
// 칸 경계
const cuts=[0];{let s=0;const marks=[];for(const h of holes)marks.push(h[0],h[1]);marks.push(LEN);marks.sort((a,b)=>a-b);
  for(const m of marks){const n=Math.max(1,Math.round((m-s)/PANEL));for(let k=1;k<=n;k++)cuts.push(s+(m-s)*k/n);s=m;}}
const inHole=(a,b)=>holes.some(h=>(a+b)/2>h[0]&&(a+b)/2<h[1]);
SEGS=[];API.line=F.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)]);API.holes=holes.map(h=>{const a=atS((h[0]+h[1])/2);return {x:+a.x.toFixed(2),z:+a.z.toFixed(2),wx:+a.wx.toFixed(3),wz:+a.wz.toFixed(3),s0:+h[0].toFixed(2),s1:+h[1].toFixed(2)};});
// 충돌 선분은 1m 간격 선 그대로(쥐구멍 구간만 잘라 냄)
{const add=(a,b)=>{if(b-a<0.01)return;const p=atS(a),q=atS(b);SEGS.push([p.x,p.z,q.x,q.z]);};
  const br=[0];for(const h of holes)br.push(h[0],h[1]);br.push(LEN);br.sort((a,b)=>a-b);
  for(let k=0;k<br.length-1;k++){const a=br[k],b=br[k+1];if(inHole(a,b))continue;let s=a;for(let i=1;i<S.length;i++){if(S[i]<=a||S[i]>=b)continue;add(s,S[i]);s=S[i];}add(s,b);}
  SBB=[1e9,1e9,-1e9,-1e9];for(const s of SEGS){SBB[0]=Math.min(SBB[0],s[0],s[2]);SBB[1]=Math.min(SBB[1],s[1],s[3]);SBB[2]=Math.max(SBB[2],s[0],s[2]);SBB[3]=Math.max(SBB[3],s[1],s[3]);}}

/* 3) 기하: 정점색 상자들을 하나로 */
const parts=[];const V3=new T.Vector3();
function boxP(col,x0,x1,y0,y1,z0,z1){const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);parts.push(paint(g,col));}
const ni=g=>g.index?g.toNonIndexed():g;
function paint(g,col){g=ni(g);const c=new T.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute("color",new T.BufferAttribute(a,3));return g;}
function merge(list){let n=0;for(const g of list)n+=g.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),Cc=new Float32Array(n*3);let o=0;
  for(let g of list){const c=g.attributes.position.count;P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);Cc.set(g.attributes.color.array,o*3);o+=c;g.dispose();}
  const m=new T.BufferGeometry();m.setAttribute("position",new T.BufferAttribute(P,3));m.setAttribute("normal",new T.BufferAttribute(N,3));m.setAttribute("color",new T.BufferAttribute(Cc,3));m.computeBoundingSphere();return m;}
// 난간 칸: x 0..1(칸 길이로 늘림), 기둥은 x=0
const MET="#3f4b47",MET2="#4a5752";
boxP(MET,-0.035,0.035,-0.35,1.18,-0.035,0.035);boxP("#6d7672",-0.045,0.045,1.16,1.2,-0.045,0.045);// 기둥, 머리
boxP(MET2,0,1,1.06,1.11,-0.025,0.025);boxP(MET2,0,1,0.12,0.16,-0.022,0.022);boxP(MET2,0,1,0.58,0.61,-0.015,0.015);// 위, 아래, 가운데 가로대
for(let k=1;k<12;k++){const x=k/12;boxP(MET,x-0.006,x+0.006,0.14,1.08,-0.008,0.008);}// 세로살(2m 칸에 12개, 약 16cm 간격)
const panelGeo=merge(parts.splice(0));
// 볼라드: 원기둥+둥근 머리, 밑동 어두운 띠
const bolGeo=(()=>{const a=paint(new T.CylinderGeometry(0.11,0.13,0.72,10).translate(0,0.36,0),"#ffffff"),b=paint(new T.SphereGeometry(0.11,10,6,0,Math.PI*2,0,Math.PI/2).translate(0,0.72,0),"#ffffff"),
  c=paint(new T.CylinderGeometry(0.135,0.14,0.06,10).translate(0,0.03,0),"#3a3a3a"),d=paint(new T.CylinderGeometry(0.112,0.112,0.06,10,1,true).translate(0,0.58,0),"#f2f2ee");return merge([a,b,c,d]);})();
/* 4) 인스턴스 놓기 */
const root=new T.Group();root.name="gate-fence";
const mPanel=new T.MeshLambertMaterial({color:"#ffffff",vertexColors:true});
const mBol=new T.MeshLambertMaterial({color:"#ffffff",vertexColors:true});
const M=new T.Matrix4(),o3=new T.Object3D(),col=new T.Color();
// 난간
const PN=[];for(let k=0;k<cuts.length-1;k++){const a=cuts[k],b=cuts[k+1];if(inHole(a,b))continue;PN.push([a,b]);}
for(const h of holes)PN.push([h[0]-0.001,h[0]]);PN.push([LEN-0.001,LEN]);// 쥐구멍 앞 기둥, 끝 기둥
const imP=new T.InstancedMesh(panelGeo,mPanel,PN.length);
PN.forEach(([a,b],i)=>{const p=atS(a),q=atS(b);const y0=gH(p.x,p.z)-0.02,y1=gH(q.x,q.z)-0.02;let dx=q.x-p.x,dz=q.z-p.z;const l=Math.hypot(dx,dz)||1e-4;const nx=-dz/l,nz=dx/l;
  M.set(dx,0,nx,p.x, y1-y0,1,0,y0, dz,0,nz,p.z, 0,0,0,1);imP.setMatrixAt(i,M);});
// 볼라드: 정문 광장 모듈이 놓은 구간(z<-448) 다음부터 연석 안쪽 0.45m, 8m마다 초록, 주황 번갈아. 횡단보도, 쉼터 앞은 비움
const BL=[];{let last=-1e9,k=0;for(let i=0;i<C.length;i++){if(C[i][1]<-446)continue;const s=S[i];if(s-last<8)continue;const d=CURB[i]+0.45,x=C[i][0]+W[i][0]*d,z=C[i][1]+W[i][1]*d;
  if(R&&(R.isCrosswalk(x,z)||R.isCrosswalk(x-W[i][0]*1.5,z-W[i][1]*1.5)))continue;if(shel.some(q=>Math.hypot(q[0]-x,q[1]-z)<4))continue;if(G.STOPS&&G.STOPS.some(st=>st.c&&Math.hypot(st.c[0]-x,st.c[1]-z)<2.5))continue;
  BL.push([x,z,k++%2]);last=s;}}
const imB=new T.InstancedMesh(bolGeo,mBol,Math.max(1,BL.length));imB.count=BL.length;
BL.forEach(([x,z,c],i)=>{const y=R&&R.surfaceH?R.surfaceH(x,z):gH(x,z);o3.position.set(x,y-0.01,z);o3.rotation.set(0,0,0);o3.scale.set(1,1,1);o3.updateMatrix();imB.setMatrixAt(i,o3.matrix);imB.setColorAt(i,col.set(c?"#ef6a1c":"#2f9a52"));});
// 나무 띠: 난간 바깥 세 줄 엇갈림
let sd=4242;const rr=()=>{sd=(sd*16807)%2147483647;return (sd-1)/2147483646;};
const TR=[];const holeMid=API.holes;
for(const [row,off0,step] of [[0,1.7,3.1],[1,4.4,3.4],[2,7.4,3.8]]){for(let s=row*1.1;s<LEN;s+=step*(0.85+rr()*0.3)){const p=atS(s),off=off0+(rr()-0.5)*1.2,j=(rr()-0.5)*1.0;
  const x=p.x+p.wx*off+(-p.wz)*j,z=p.z+p.wz*off+p.wx*j;
  if(holeMid.some(h=>{const dx=x-h.x,dz=z-h.z,along=Math.abs(dx*-h.wz+dz*h.wx),out=dx*h.wx+dz*h.wz;return along<1.9&&out>-1&&out<12;}))continue;// 쥐구멍 뒤 통로
  if(R&&R.blocked&&R.blocked(x,z,1.0))continue;if(G.buildingAt&&G.buildingAt(x,z,1.5))continue;if(nearSeg(x,z,1.1))continue;
  TR.push([x,z,0.8+rr()*0.45,rr()]);}}
const imT=new T.InstancedMesh(WoodlandTrees.geometry("broad",7,6.2),WoodlandTrees.material("broad"),Math.max(1,TR.length));imT.count=TR.length;
TR.forEach(([x,z,sc,h],i)=>{o3.position.set(x,gH(x,z)-0.1,z);o3.rotation.set(0,h*6.28,0);o3.scale.set(sc,sc*(0.9+rr()*0.3),sc);o3.updateMatrix();imT.setMatrixAt(i,o3.matrix);
  col.setRGB(.76+.21*h,.80+.15*h,.76+.17*(1-h));imT.setColorAt(i,col);});
for(const m of [imP,imB,imT]){m.userData.gateFence=1;m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere();m.receiveShadow=true;root.add(m);}
API.panels=PN.filter(([a,b])=>b-a>.01).map(([a,b])=>[a,b].map(s=>{const p=atS(s);return [p.x,gH(p.x,p.z)-.02,p.z];}));API.railMesh=imP;// 부품 상자(kit-rail.js)가 같은 자리에 바꿔 끼운다
imP.name="gate-fence-rail";imB.name="gate-fence-bollard";imT.name="gate-fence-trees";imT.castShadow=!LOW;
G.scene.add(root);API.root=root;
// 멀면 숨김
const CEN=atS(LEN/2);
function vis(){
  const c=G.camera;if(!c)return;
  const distance=Math.hypot(c.position.x-CEN.x,c.position.z-CEN.z);
  root.visible=distance<700+LEN/2;
}
vis();API._vis=setInterval(vis,500);

/* 5) 충돌 */
// 5-1 플레이어: HK "frame" (playerStep, movement.js 다음)
const ST={blocked:0,slid:0,passedHole:0};let last=null;
/* 바깥에 갇혔을 때 길 알려 주기 */
const L=(k,e,...a)=>{let s=(window.I18N&&I18N.L)?I18N.L(k,e):k;
  if(a.length){let i=0;s=s.replace(/\{[s#]\}/g,()=>{const v=a[i++];return v==null?"":String(v);});}return s;};
let hintT=0,outT=0,tick=0;
function watchOut(x,z){
  if(tick++&7)return;                                      // 몇 프레임에 한 번만
  const h=API.holes[0];if(!h)return;
  const s=nearSeg(x,z,18);if(!s){outT=0;return;}            // 울타리 근처에서만 본다
  const tx=s[2]-s[0],tz=s[3]-s[1],l=Math.hypot(tx,tz)||1;
  let nx=-tz/l,nz=tx/l;if(nx*h.wx+nz*h.wz<0){nx=-nx;nz=-nz;}// 바깥을 가리키는 법선
  if((x-s[0])*nx+(z-s[1])*nz<=0.5){outT=0;return;}          // 안쪽이면 그냥 둔다
  const now=Date.now();
  if(!outT){outT=now;return;}
  if(now-outT<6000||now-hintT<60000)return;                 // 6초 넘게 갇혀 있을 때, 1분에 한 번
  hintT=now;
  const ends=[API.line[0],API.line[API.line.length-1]];
  const ways=API.holes.map(q=>({x:q.x,z:q.z,t:L("쥐구멍","gap")}))
    .concat(ends.map(p=>({x:p[0],z:p[1],t:L("울타리 끝","end of the fence")})));
  let w=null,bd=1e9;
  for(const q of ways){const d=Math.hypot(q.x-x,q.z-z);if(d<bd){bd=d;w=q;}}
  if(!w)return;
  const dx=w.x-x,dz=w.z-z;
  const dir=Math.abs(dz)>Math.abs(dx)?(dz<0?L("북쪽","north"):L("남쪽","south")):(dx<0?L("서쪽","west"):L("동쪽","east"));
  try{G.toast(L("🚧 울타리 바깥이에요. {s}으로 {#}m 가면 {s}이 있어요",
                "🚧 You are outside the fence. Head {s} for {#}m to reach the {s}",dir,Math.round(bd),w.t));}catch(_){}
}
function stepPlayer(){const P=G.P;if(!P)return;
  const skip=P.inside||P.riding||(window.Taxi&&Taxi.riding&&Taxi.riding())||(window.Vehicles&&Vehicles.riding&&Vehicles.riding());
  if(!skip)try{watchOut(P.x,P.z);}catch(_){}
  if(skip||!last){last=[P.x,P.z];return;}
  const ax=last[0],az=last[1],bx=P.x,bz=P.z,mv=Math.hypot(bx-ax,bz-az);
  if(mv<1e-5)return;if(mv>40){last=[bx,bz];return;}// 순간이동
  const hit=cross(ax,az,bx,bz);
  if(!hit){if(holes.length&&mv>0.01){for(const h of API.holes){if(Math.hypot(bx-h.x,bz-h.z)<1.2){const sa=(ax-h.x)*h.wx+(az-h.z)*h.wz,sb=(bx-h.x)*h.wx+(bz-h.z)*h.wz;if(sa*sb<0)ST.passedHole++;}}}last=[bx,bz];return;}
  // 난간 방향으로 미끄러지기, 선에서 0.3m 떨어진 원래 쪽에 둔다
  const s=hit.seg,tx0=s[2]-s[0],tz0=s[3]-s[1],tl=Math.hypot(tx0,tz0)||1,tx=tx0/tl,tz=tz0/tl,nx=-tz,nz=tx;
  const side=Math.sign((ax-s[0])*nx+(az-s[1])*nz)||1;const along=(bx-ax)*tx+(bz-az)*tz;
  let px=ax+tx*along,pz=az+tz*along;const d=(px-s[0])*nx+(pz-s[1])*nz;if(d*side<0.3){px+=nx*(0.3*side-d);pz+=nz*(0.3*side-d);}
  if(cross(ax,az,px,pz)||Math.hypot(px-ax,pz-az)>mv+0.5){px=ax;pz=az;ST.blocked++;}else ST.slid++;
  P.x=px;P.z=pz;last=[px,pz];
  if(P.mt&&cross(px,pz,P.mt[0],P.mt[1])){/* 자동 걷기 목표가 난간 건너편이면 멈춤 */P.mt=null;if(P.route)P.route.length=0;}}
API._stepPlayer=stepPlayer;
const MINE={frame(){try{stepPlayer();}catch(e){console.warn("[GATE-FENCE] frame",e);}}};
const prevD=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prevD&&prevD.get?prevD.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}try{mine(...a);}catch(e){}return r;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prevD&&prevD.set)prevD.set(v);else baseVal=v||{};}});}catch(e){}
// 5-2 내 탈것: 운전 중일 때만 buildingAt(pad 0)에 난간 띠
const FAKE={n:"울타리",name:"울타리",fence:true,c:[CEN.x,CEN.z],p:[],bb:[SBB[0],SBB[1],SBB[2],SBB[3]]};
if(G.buildingAt&&!G.buildingAt._gfence){const orig=G.buildingAt;const f=function(x,z,pad){const r=orig.apply(this,arguments);if(r||pad)return r;
    if(!(window.Vehicles&&Vehicles.driving&&Vehicles.driving()))return null;const s=nearSeg(x,z,0.45);if(!s)return null;
    const nx=-(s[3]-s[1]),nz=s[2]-s[0],l=Math.hypot(nx,nz)||1,k=0.3/l;FAKE.p=[[s[0]+nx*k,s[1]+nz*k],[s[2]+nx*k,s[3]+nz*k],[s[2]-nx*k,s[3]-nz*k],[s[0]-nx*k,s[1]-nz*k]];return FAKE;};
  for(const k of Object.keys(orig))f[k]=orig[k];f._gfence=1;G.buildingAt=f;}

API.stats={len:+LEN.toFixed(1),panels:PN.length,bollards:BL.length,trees:TR.length,segs:SEGS.length,holes:API.holes.length,drawCalls:3,offMin:+Math.min(...OFF).toFixed(1),offMax:+Math.max(...OFF).toFixed(1),ms:Math.round(performance.now()-tb),col:ST};
API.ready=true;console.log("[GATE-FENCE]",JSON.stringify(API.stats));}
})();
