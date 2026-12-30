/* 마당 물건 자리 고르기 (yard_plan.js): 게임 화면 안에서 한 번 돌려 kit/yard-spots.json 을 만든다. 게임은 만들어진 json 만 읽는다(kit-yard.js 2번).
   쓰는 법: 주소에 yardlog=1 을 붙여 게임을 띄우고 KitYard.ready 가 된 뒤 이 파일을 통째로 평가하면 window.YardPlan 이 생긴다.
     YardPlan.run()   캠퍼스를 160m 칸씩 돌며(가까이 가야 지어지는 모형이 많다) 자리를 고른다. 몇 분 걸린다. YardPlan.state 로 진행을 본다
     YardPlan.out()   {v,items:[[차림,x,z,yaw도,옵션]],fix:{"x,z":[새x,새z] 또는 0}} 그대로 kit/yard-spots.json 에 적는다
   fix 는 이미 바꿔 끼운 물건이 계단, 화단, 다른 모형에 박혔을 때 옮길 자리다.
   고르는 법: 건물 문과 벽, 보행로에서 후보를 뽑고(실제 캠퍼스의 습관: 문 옆 화분, 벽에 붙은 분리수거함, 건물 옆구리의 자전거와 흡연 자리)
   그 자리를 위에서 내려다본 높이 그림(정사영 깊이 그리기, 5cm 칸)으로 재서 땅 위에 다른 것이 있거나 땅이 꺼졌으면 버린다.
   로드뷰와 사진에 있는 자리(SURVEY)를 먼저 넣는다. 도로, 건물 모형이 크게 바뀌면 다시 돌린다. */
(()=>{
"use strict";
const T=THREE,G=window.__g,Y=window.KitYard,R=window.Roads,{sin,cos,atan2,hypot,PI,min,max,abs,floor,round}=Math;
const hash=(x,z,k=0)=>{let h=Math.imul(round(x*97)+k*7919,73856093)^Math.imul(round(z*89)-k*104729,19349663);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const H=(x,z)=>G.standingHeight(x,z);

/* ───── 높이 그림 ───── */
const N=64,rt=new T.WebGLRenderTarget(N,N,{depthBuffer:true}),px=new Uint8Array(N*N*4),cam=new T.OrthographicCamera(-1,1,1,-1,.01,12),dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
let hid=null,far=[];
function prepare(cx,cz){// 움직이는 것, 하늘, 풀, 나무 갓, 이 부품들은 빼고 잰다
  hid=[];far=[];const off=o=>{if(o&&o.visible){o.visible=false;hid.push(o);}};
  for(const n of G.npcs||[])off(n.obj);for(const b of G.buses||[])off(b.mesh);for(const t of ASSETS.traffic||[])off(t.o);for(const t of ASSETS.hikers||[])off(t.o);off(G.P.obj);off(G.skyDome);
  for(const o of G.scene.children)if(o.isPoints||o.isSprite||o.isLight||o.userData.kit&&/^kit-yard/.test(o.name)||/label|weather|^rain|snow|water/i.test(o.name))off(o);
  G.scene.traverse(o=>{if(o.isMesh&&(o.userData.gwGrass||o.isInstancedMesh&&o.instanceMatrix.usage===T.DynamicDrawUsage&&!/^zm-/.test(o.name)||/crown|leaves|canopy|foliage|willow|petal|glow/i.test(o.name)||o.material?.isShaderMaterial||o.material?.isMeshBasicMaterial&&o.material.transparent||o.isSprite))off(o);});
  if(cx!=null){const c=new T.Vector3();G.scene.updateMatrixWorld();G.scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry)return;const s=o.isInstancedMesh?(o.boundingSphere||(o.computeBoundingSphere(),o.boundingSphere)):(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));if(!s||!(s.radius<1e5))return;c.copy(s.center).applyMatrix4(o.matrixWorld);if(hypot(c.x-cx,c.z-cz)>s.radius*o.matrixWorld.getMaxScaleOnAxis()+150)far.push(o);});for(const o of far)off(o);}
}
function restore(){for(const o of hid||[])o.visible=true;hid=null;}
// (x,z) 둘레 half m 를 땅에서 up m 위에서 내려다본다. 칸마다 땅보다 얼마나 높은지
function look(x,z,half,up=2.1){
  const r=G.renderer,h0=H(x,z),top=h0+up,s=G.scene;Object.assign(cam,{left:-half,right:half,top:half,bottom:-half,near:.01,far:up+3});cam.position.set(x,top,z);cam.up.set(0,0,-1);cam.lookAt(x,top-1,z);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  const old=s.overrideMaterial,bg=s.background,fog=s.fog,sm=r.shadowMap.autoUpdate,t=r.getRenderTarget(),cc=r.getClearColor(new T.Color()),ca=r.getClearAlpha();s.overrideMaterial=dm;s.background=null;s.fog=null;r.shadowMap.autoUpdate=false;r.setRenderTarget(rt);r.setClearColor(0xffffff,1);r.clear();
  window.__realRender.call(r,s,cam);r.readRenderTargetPixels(rt,0,0,N,N,px);
  r.setRenderTarget(t);r.setClearColor(cc,ca);s.overrideMaterial=old;s.background=bg;s.fog=fog;r.shadowMap.autoUpdate=sm;
  // 땅: 가운데와 네 끝에서 잰 비탈로 이은 면
  const e=half*.8,gx=(H(x+e,z)-H(x-e,z))/(2*e),gz=(H(x,z+e)-H(x,z-e))/(2*e),o=new Float32Array(N*N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4,d=(px[k+3]+px[k+2]/256+px[k+1]/65536)/256;/* three r160 은 큰 자리를 알파에 담는다 */
    const X=(i+.5)/N*2*half-half,Z=-((j+.5)/N*2*half-half);o[j*N+i]=(d>.9999?-9:top-(.01+d*(cam.far-.01)))-(h0+gx*X+gz*Z);}
  return {o,half,X:i=>(i+.5)/N*2*half-half,Z:j=>-((j+.5)/N*2*half-half),slope:hypot(gx,gz)};
}
/* 네모(반폭 a, 반깊이 b, 방향 yaw) 안이 비었는지. 땅 위 6cm 넘는 것, 10cm 넘게 꺼진 곳이 거의 없어야 한다 */
function clear(x,z,a,b,yaw=0,tol=.02){const L=look(x,z,max(.6,hypot(a,b)+.15)),c=cos(yaw),s=sin(yaw);let n=0,up=0,down=0,none=0;for(const v of L.o)if(v<-8)none++;if(none>N*N*.5){P.blind++;return null;}// 땅이 안 보이면 모르는 것
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=L.X(i),Z=L.Z(j),u=X*c-Z*s,v=X*s+Z*c;if(abs(u)>a||abs(v)>b)continue;n++;const h=L.o[j*N+i];if(h>.07)up++;else if(h<-.11)down++;}
  P.probes++;return n>0&&up/n<=tol&&down/n<=tol*2;}

/* ───── 자리 뼈대 ───── */
const doorOf=b=>{if(b.door==null||!G.NODES[b.door]||!b.p)return null;const d=G.NODES[b.door];let best=null,bd=25;for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1],L=hypot(dx,dz);if(L<3)continue;const t=max(.1,min(.9,((d[0]-a[0])*dx+(d[1]-a[1])*dz)/(L*L))),px=a[0]+dx*t,pz=a[1]+dz*t,q=hypot(px-d[0],pz-d[1]);if(q<bd){bd=q;best={x:px,z:pz,tx:dx/L,tz:dz/L,L,s:t*L};}}
  if(!best)return null;let nx=-best.tz,nz=best.tx;if(pip(best.x+nx*.8,best.z+nz*.8,b.p)){nx=-nx;nz=-nz;}return Object.assign(best,{nx,nz,b});};
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
const area=b=>{let s=0;for(let i=0,j=b.p.length-1;i<b.p.length;j=i++)s+=(b.p[j][0]+b.p[i][0])*(b.p[j][1]-b.p[i][1]);return abs(s/2);};
// 벽을 따라 간격 step 으로 (벽에서 off m) 후보. 문 앞은 비운다
function* along(b,off,step,o={}){const D=doorOf(b),h=hash(b.c[0],b.c[1],17),E=b.p.map((a,i)=>[a,b.p[(i+1)%b.p.length]]).filter(([a,c])=>hypot(c[0]-a[0],c[1]-a[1])>=(o.min||7));
  const k0=floor(h*E.length);for(let q=0;q<E.length;q++){const [a,c]=E[(k0+q)%E.length],L=hypot(c[0]-a[0],c[1]-a[1]),tx=(c[0]-a[0])/L,tz=(c[1]-a[1])/L;let nx=-tz,nz=tx;if(pip((a[0]+c[0])/2+nx*.6,(a[1]+c[1])/2+nz*.6,b.p)){nx=-nx;nz=-nz;}
    for(let s=o.end||2;s<=L-(o.end||2);s+=step){const x=a[0]+tx*s+nx*off,z=a[1]+tz*s+nz*off,dd=D?hypot(x-D.x-D.nx*1.5,z-D.z-D.nz*1.5):99;if(dd<(o.gap||4)||o.far&&dd>o.far||o.near&&dd<o.near)continue;yield [x,z,atan2(nx,nz),dd];}}}
const deg=a=>round(((a%(2*PI))+2*PI)%(2*PI)*180/PI*10)/10,r2=v=>round(v*100)/100;
const P=window.YardPlan={probes:0,blind:0,items:[],log:{},fix:{}};
const FOOT={bench:[.95,.32],ring:[1.15,1.15],board:[1.35,.3],bigBoard:[1.3,.5],sign:[.75,.15],map:[1.4,.4],aframe:[.35,.35],bin:[.25,.25],sort:[.8,.3],wheel:[.95,.35],ash:[.2,.2],vend:[.55,.45],lockers:[1.8,.4],book:[.45,.35],post:[.3,.25],canopy:[1.6,1.1],box:[.62,.32],outlet:[.14,.14],valve:[.2,.2],tap:[.25,.25],fountain:[.35,.3],plinth:[.6,.5],flagpole:[.55,.55],table:[1.25,1.25],picnic:[.95,.85],pergola:[2.35,1.6],pavilion:[2.4,2.4],planter:[.42,.36],stake:[.7,.7],hoops:[1.6,.95],bikes:[.9,.95],leaning:[1.6,.32],kicks:[.6,.6],motos:[.95,1],gate:[.25,.25],banner:[.7,.15],smoke:[1.75,1.3],atm:[.8,.75]};
// 벽에 기댄 자전거는 1.9m 간격이다. 양 끝에 앞바퀴와 위치 흔들림까지 남긴다.
function leaningSpace(n){
  const r=(n-1)*.95+1.05;
  return {foot:[r,.3],r};
}
/* 빈 땅인지: 차도, 건물, 계단, 물(KitYard.bad), 주차장, 보행로 가운데, 문 앞 통로, 좁은 인도 한가운데 */
const LOTS=(G.D.a||[]).filter(a=>/^parking/.test(a.t)&&a.p?.length>2).map(a=>a.p);let DOORS=null;
function open(x,z,r,c){
  if(Y.bad(x,z,r)||LOTS.some(P=>pip(x,z,P))||Y.kitBusy?.(x,z,r))return false;
  if(!c.path){const p=Y.PATH.near(x,z,5);if(p&&p.d<r*.75+(p.o==="path"?.35:.6))return false;}
  DOORS=DOORS||(G.B||[]).filter(b=>b.p&&b.inCampus).map(doorOf).filter(Boolean);
  for(const D of DOORS){const dx=x-D.x,dz=z-D.z;if(abs(dx)>7||abs(dz)>7)continue;const f=dx*D.nx+dz*D.nz,s=dx*D.tx+dz*D.tz;if(f>-1&&f<5.5&&abs(s)<1.35+r*(c.door?.35:.8))return false;}
  if(R.isSidewalk(x,z)&&!c.kerb){const w=Y.WALL.near(x,z,1.6);if(!w&&[[2.2,0],[-2.2,0],[0,2.2],[0,-2.2]].filter(q=>R.isRoad(x+q[0],z+q[1])).length)return false;}
  return true;
}
/* 넣기. foot 은 [반폭, 반깊이], o 는 차림 옵션(숫자와 짧은 글자만), t 는 더 넓게 볼 여유 */
function add(k,x,z,yaw,o,c){
  c=c||{};const F=c.foot||FOOT[k],r=c.r||min(1.7,max(.2,(F[0]+F[1])/2+.1));if(Y.hit(x,z,r)||P.items.some(q=>hypot(q[1]-x,q[2]-z)<r+(q.r||.5)))return false;
  if(!c.force){if(!open(x,z,min(r,1),c))return false;if(!clear(x,z,F[0]+(c.t??.08),F[1]+(c.t??.08),yaw,c.tol))return false;}
  const it=[k,r2(x),r2(z),deg(yaw)];if(o&&Object.keys(o).length)it.push({...o});it.r=r;P.items.push(it);P.log[k]=(P.log[k]||0)+1;return true;
}
const beside=(D,f,s)=>[D.x+D.nx*f+D.tx*s,D.z+D.nz*f+D.tz*s];
const tryAt=(k,D,list,yaw,o,c)=>{for(const [f,s] of list){const [x,z]=beside(D,f,s);if(add(k,x,z,yaw,typeof o==="function"?o(s):o,c))return [x,z,s];}return null;};
const pause=()=>new Promise(r=>setTimeout(r,0));

/* ───── 로드뷰와 사진에 적힌 자리(먼저) ───── */
const B=d=>G.BYDONG.get(String(d));
function survey(d,b){
  const D=doorOf(b),face=D?atan2(D.nx,D.nz):0,log=(k,v)=>{P.log["조사 "+k]=v;};
  // 203동 동쪽 광장의 U자 거치대 줄, 901동과 903동 거치대
  const row={203:[1,0,2],901:[0,1,1],903:[0,1,1]}[d];
  if(row){let k=0;for(const [x,z,a] of [...along(b,3.2,3.6,{gap:5})].filter(q=>sin(q[2])*row[0]+cos(q[2])*row[1]>.5)){if(k>=row[2])break;if(add("hoops",x,z,a+PI,{n:4,fill:.6}))k++;}log(d+"동 거치대",k);}
  // 17동 정문 계단 옆 화분 줄, 301동 마당 둥근 관목 화분
  const pots={17:["round","ball",6,[2.4,3.4,4.6]],301:["round","ball",8,[5,6.5,8.5,11]],83:["conc","grass",4,[2.4,3.6]]}[d];
  if(pots&&D){let c=0;for(const q of pots[3])for(const s of [2.6,-2.6,4.4,-4.4,6.2,-6.2,8,-8,9.8,-9.8]){if(c>=pots[2])break;const [x,z]=beside(D,q,s);if(add("planter",x,z,face,{k:pots[0],p:pots[1]}))c++;}log(d+"동 화분",c);}
  // 33, 34, 36, 37동 사이 붉은광장: 나무 칸 둘레 둥근 벤치
  if(d==="37"){let c=0;for(let x=-6;x<30;x+=7)for(let z=656;z<700;z+=8){if(c>=4)break;if(R.isRoad(x,z)||G.buildingAt(x,z,2.4)||P.items.some(q=>hypot(q[1]-x,q[2]-z)<9)||Y.hit(x,z,1.2))continue;const it=["ring",x,z,0];it.r=1.2;P.items.push(it);c++;}log("붉은광장 둥근 벤치",c);}
  if(d==="10"&&D)log("10동 게시판",!!tryAt("board",D,[[.5,3.4],[.5,-3.4],[2,4.4],[2,-4.4],[3.4,5.5],[3.4,-5.5]],face,{L:2}));
  if(d==="69"){let ok=false;for(const off of [4.5,6.5,9,12]){for(const [x,z,a] of along(b,off,3))if(add("pergola",x,z,a,{W:4.8,D:3})){ok=true;break;}if(ok)break;}log("69동 퍼걸러",ok);}
  // 129동, 57동 앞 차단기: 가까운 주차장 들머리(좁은 찻길 가)
  if(d==="129"||d==="57"){let ok=false;for(let q=4;q<34&&!ok;q+=2)for(let i=0;i<32&&!ok;i++){const t=i*PI/16,x=b.c[0]+cos(t)*(q+14),z=b.c[1]+sin(t)*(q+14),e=R.roadAt?.(x,z);if(!e||e.major||e.half>3.4||e.dist>.6)continue;const l=hypot(e.nx,e.nz)||1,nx=e.nx/l,nz=e.nz/l,X=x+nx*(e.half+.35),Z=z+nz*(e.half+.35);
      if(R.isRoad(X,Z)||G.buildingAt(X,Z,.5)||Y.hit(X,Z,.5))continue;const it=["gate",r2(X),r2(Z),deg(atan2(nz,-nx)),{L:r2(min(4.4,e.half*2+.1)),kiosk:1}];it.r=.5;P.items.push(it);ok=true;}log(d+"동 차단기",ok);}
}

/* ───── 건물마다 ───── */
async function buildings(list){
  const LECT=new Set(G.LECTS),LIB=new Set(G.LIBS),DORM=new Set(G.DORMS),LAB=new Set(G.LABS),FOOD=new Set(G.FOODS),SU=G.SU,big=new Set([...LECT].sort((a,b)=>area(b)-area(a)).slice(0,24));
  for(const b of list)survey(String(b.dong),b);
  let n=0;for(const b of list){
    if(++n%3===0)await pause();const D=doorOf(b),h=k=>hash(b.c[0],b.c[1],k),A=area(b);if(A<120)continue;
    const study=LECT.has(b)||LAB.has(b)||b.k==="lab"||b.k==="lect",dorm=DORM.has(b),lib=LIB.has(b),su=b===SU,food=FOOD.has(b),busy=su||lib||big.has(b),face=D?atan2(D.nx,D.nz):0;
    if(D){
      // 문 좌우 화분 한 쌍
      if(h(1)<(busy?.8:.45)){const k=h(2)<.35?"round":h(2)<.65?"wood":h(2)<.85?"conc":"mobile",p=h(3)<.55?"ball":"bloom",o={k,p};for(const s of [1,-1])tryAt("planter",D,[[.55,s*1.9],[.7,s*2.3],[.9,s*2.8],[1.6,s*3.2]],face,o,{door:true});}
      // 벤치: 문 옆 벽 앞이나 앞마당, 길을 보게
      const nb=busy?4:study||dorm?2:h(4)<.5?1:0;let c=0;for(const [f,s] of [[.6,5],[.6,-5],[4.4,6],[4.4,-6],[.6,8.5],[.6,-8.5],[6.5,3.6],[6.5,-3.6],[6.5,9],[6.5,-9],[.6,12],[.6,-12]]){if(c>=nb)break;const [x,z]=beside(D,f,s);if(add("bench",x,z,face,null))c++;}
      // 게시판: 단과대 건물 앞에 둘까지, 문 앞길 옆으로
      if(busy||LECT.has(b)&&h(5)<.55){const L=busy?2.8:2.2;let c=0;for(const [f,s] of [[3.2,4.6],[3.2,-4.6],[5,7],[5,-7],[7.5,5],[7.5,-5],[3.2,10],[3.2,-10]]){if(c>=(busy?2:1))break;const [x,z]=beside(D,f,s);if(add("board",x,z,face,{L},{foot:[L/2+.1,.32]}))c++;}}
      if(su||lib||food||busy&&h(6)<.4)tryAt("aframe",D,[[1.8,1.7],[1.8,-1.7],[2.6,2.4],[2.6,-2.4]],face+(h(7)-.5)*.5,null,{door:true});
      if(su||lib||busy&&h(8)<.3||b.dong==="301"||b.dong==="900")tryAt("map",D,[[7,4],[7,-4],[9,6],[9,-6],[5,9],[5,-9],[11,3],[11,-3]],face,null);
      // 도서 반납함, 우체통, 음수대
      if(lib)tryAt("book",D,[[.75,2.8],[.75,-2.8],[.75,4.2],[.75,-4.2],[3,3.6],[3,-3.6]],face,null,{door:true});
      if(su)tryAt("post",D,[[1,4],[1,-4],[3,5],[3,-5],[5,6],[5,-6]],face,null);
      if(su||food)for(let i=0,c=0;i<8&&c<3;i++)if(tryAt(i%3?"table":"picnic",D,[[8+i%4*2.6,-8+i*3.2],[11-i%3*2,9-i*2.6]],h(i+30)*3,i%3?{n:4}:null))c++;
      // 건물 옆 공유 킥보드 두 대
      if(h(9)<(busy?.7:.3))tryAt("kicks",D,[[3.4,3.4],[3.4,-3.4],[5,8],[5,-8],[7,2.6],[7,-2.6]],face+(h(10)-.5)*.4,{n:h(11)<.5?2:3});
    }
    // 벽을 따라: 분리수거함, 자전거, 오토바이, 흡연 자리, 통신함, 음식물 수거함, 택배함
    const wall=(k,off,step,o,c,w={})=>{const p0=P.probes;for(const [x,z,a] of along(b,off,step,w))if(P.probes-p0>12)return null;else if(add(k,x,z,k==="hoops"?a+PI:a,typeof o==="function"?o(x,z):o,c))return [x,z,a];return null;};
    if(study||dorm||lib||su||food)if(h(12)<.75)wall("sort",.55,2.5,{n:busy||dorm?4:3},{foot:[busy||dorm?1.05:.8,.32]},{near:9,far:60});
    if(study||dorm||lib||su){const m=dorm?2:busy?2:h(13)<.55?1:0;for(let i=0;i<m;i++)wall("hoops",2.1,3.4,{n:h(14+i)<.5?4:5,fill:r2(.4+h(16+i)*.4)},{foot:[h(14+i)<.5?1.6:2,.95]},{near:7+i*9,far:70});
      if(h(18)<.45){const n=1+floor(h(19)*3);wall("leaning",.42,2.6,{n},leaningSpace(n),{near:6,far:60});}
    }
    if(dorm||food||study&&h(20)<.35)wall("motos",1.9,3,{n:dorm?3:1+floor(h(21)*2.6)},{foot:[dorm?1.5:1.1,1]},{near:8,far:60});
    if((study||dorm)&&h(22)<.6){const q=wall("ash",.6,3.1,null,null,{near:11,far:70});if(q){const [x,z,a]=q;for(const s of [1.35,-1.35])if(add("bench",x+cos(a)*s,z-sin(a)*s,a,{k:"flat"}))break;}}
    if(dorm)wall("lockers",.42,2.6,{n:7},{foot:[1.8,.4]},{near:4.5,far:45});
    if(dorm||food)wall("wheel",.6,2.6,{n:3},{foot:[.95,.36]},{near:12,far:80});
    if(A>400&&h(23)<.6)wall("box",.5,3.3,null,null,{near:10,far:90});
    if(h(24)<.3)wall("tap",.45,2.9,null,null,{near:7,far:60});
    if(h(25)<.25)wall("outlet",.5,3.7,null,null,{near:6,far:50});
    if(h(26)<.4)wall("valve",1.4,4.1,null,{tol:.05},{near:6,far:60});
  }
}

/* ───── 보행로와 잔디: 벤치와 쓰레기통 ───── */
async function paths(camp){
  let n=0;const D=G.D;
  for(const r of D.r){if(!/footway|pedestrian|path/.test(r.t)||r.tu||!r.p)continue;const hw={footway:1.4,pedestrian:3,path:1.3}[r.t];let left=14+hash(r.p[0][0],r.p[0][1])*30;
    for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i],L=hypot(b[0]-a[0],b[1]-a[1]);if(L<1)continue;const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;let s=left;for(;s<L;s+=8){const x=a[0]+tx*s,z=a[1]+tz*s;if(!camp(x,z))continue;let ok=false;
        for(const sd of hash(x,z)<.5?[1,-1]:[-1,1]){const X=x-tz*sd*(hw+.75),Z=z+tx*sd*(hw+.75),yaw=atan2(tz*sd,-tx*sd);if(P.items.some(q=>q[0]==="bench"&&hypot(q[1]-X,q[2]-Z)<34)||near("bench",X,Z,26))continue;if(add("bench",X,Z,yaw,null)){ok=true;if(hash(X,Z,3)<.35)add("bin",X+tx*1.5,Z+tz*1.5,yaw,null);break;}}
        if(ok){s+=34;if(++n%6===0)await pause();}}left=s-L;}}
}
const near=(k,x,z,r)=>{for(const f of Object.values(Kit.families))for(const id of k==="bench"?["bench-back","bench-flat","bench-stone","bench-conc"]:[k]){const p=f.idx.get(id);if(p==null)continue;for(let i=0;i<f.n;i++)if(f.on[i]&&f.part[i]===p&&hypot(f.ball[i*4]-x,f.ball[i*4+2]-z)<r)return true;}return false;};

/* ───── 이미 바꿔 끼운 물건 재기 ───── */
async function audit(here){let n=0;for(const [k,x,z,yaw,o1] of Y.log?.placed||[]){const F=FOOT[k];if(!F||o1?.y!=null||!here(x,z))continue;if(++n%20===0)await pause();P.seen++;if(clear(x,z,F[0]*.9,F[1]*.9,yaw,.06)!==false)continue;
    let to=0;for(const d of [.8,1.6,2.8,4.2]){for(let i=0;i<8&&!to;i++){const t=i*PI/4+d,X=x+cos(t)*d,Z=z+sin(t)*d;if(Y.bad(X,Z,.6)||Y.hit(X,Z,(F[0]+F[1])/2)||P.items.some(q=>hypot(q[1]-X,q[2]-Z)<q.r+.8))continue;if(clear(X,Z,F[0],F[1],yaw,.04))to=[r2(X),r2(Z)];}if(to)break;}
    const id=Y.log.seat.get(x.toFixed(1)+","+z.toFixed(1));if(id)P.fix[id]=to;P.stuck.push([k,r2(x),r2(z),to,id||null]);}}

/* ───── 캠퍼스 한 바퀴 ───── */
const CELL=160,cell=(x,z)=>floor(x/CELL)+","+floor(z/CELL),wait=ms=>new Promise(r=>setTimeout(r,ms));
async function go(x,z){G.P.route=[];G.P.x=x;G.P.z=z;const t=performance.now();let calm=0;while(performance.now()-t<(P.patience||45000)){await wait(500);G.P.x=x;G.P.z=z;calm=performance.now()-t>3000&&!(BuildQueue.pending>0)?calm+1:0;if(calm>=3)break;}}
P.run=async()=>{
  if(!Y?.ready||!Y.log)throw new Error("KitYard.ready, yardlog=1 필요");
  // 이미 옮겨진 물건과 빠진 물건은 다시 재도 원래 자리가 보이지 않는다.
  if(!Y.log.fix)throw new Error("kit/yard-spots.json의 fix를 읽지 못함");
  Object.assign(P,{items:[],log:{},fix:structuredClone(Y.log.fix),error:null,stuck:[],odd:[],probes:0,seen:0,blind:0});const S=new Map(),put=(x,z,b)=>{const k=cell(x,z);let c=S.get(k);if(!c)S.set(k,c={k,x:0,z:0,n:0,b:[]});c.x+=x;c.z+=z;c.n++;if(b)c.b.push(b);};
  for(const b of G.B||[])if(b.inCampus&&b.p&&b.dong&&!b.collapsed)put(b.c[0],b.c[1],b);for(const [,x,z] of Y.log?.placed||[])if(S.has(cell(x,z)))put(x,z);
  const L=[...S.values()].sort((a,b)=>floor(a.z/a.n/CELL)-floor(b.z/b.n/CELL)||a.x/a.n-b.x/b.n),t=performance.now();
  for(const [i,c] of L.entries()){if(P.stop)break;P.state=`${i+1}/${L.length} 칸 ${c.k} 물건 ${P.items.length} 고침 ${P.stuck.length} 잰 것 ${P.probes} ${round((performance.now()-t)/1000)}초`;await go(c.x/c.n,c.z/c.n);const here=(x,z)=>cell(x,z)===c.k;
    prepare(c.x/c.n,c.z/c.n);
    // 땅이 함께 숨었으면 멀리 것도 그대로 두고 잰다
    {let none=0;for(const q of [[0,0],[12,0],[0,12],[-12,0],[0,-12]]){const L=look(c.x/c.n+q[0],c.z/c.n+q[1],1);if(L.o.filter(v=>v<-8).length>N*N*.5)none++;}if(none>1){P.odd.push([c.k,none,far.map(o=>o.name||o.type+(o.geometry.attributes.position?.count||0)).filter((n,i,a)=>a.indexOf(n)===i).slice(0,40)]);restore();prepare();}}
    try{await audit(here);await buildings(c.b);await paths(here);}catch(e){P.error=String(e&&e.stack||e);}finally{restore();}}
  P.state="끝 "+P.state;return P.items.length;};
P.out=()=>({v:1,items:P.items.map(q=>q.slice()),fix:P.fix});
P.test=buildings;P.clear=clear;P.look=look;P.prepare=prepare;P.restore=restore;P.add=add;
return "ready";
})()
