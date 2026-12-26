/* lib-stairs.js: 중도 계단(중앙도서관 대계단) 다시 짓기 (2026-11-29, 중도 계단 스레드)
   사용자 요청: "이 부분이 중도 계단이라고, 예쁘게 쫙 깔려야하는데 지금은 별로네, 안튀어나오게 하고 (지형조절해도 상관없음) 계단이랑 나무 비슷하게 쫙 깔아줘"
   사용자 사진(참고만): 폭 25~30m 화강석 대계단이 길게 깔리고 중간에 넓은 층계참, 양옆 낮은 흰 화강석 경사 난간벽, 벽 밖 화단 관목, 양옆 큰 가로수(느티, 단풍) 줄, 가로등 몇 개.
   OSM: 이 계단은 highway=steps 두 줄(아크로 쪽에서 원형 광장으로 오르는 30m 줄, 학생회관 쪽에서 비스듬히 오는 45m 줄)로 그려져 있다. 두 줄을 이 파일이 맡고
   landmarks.js(10m 계단 덩어리), real-details.js(손잡이, 소나무), central-library.js(옆벽, 둥근 향나무, 걷는 높이)는 window.LibStair.owns 로 그 줄을 건너뛴다.
   지형: 바닥 메시 칸이 12x16m 라 꼭짓점을 고치면 둘레 건물, 아크로 바닥까지 흔들린다. 그래서 꼭짓점은 그대로 두고, 계단 부지에 1m 칸 '덧땅'(바닥과 같은 재질과 UV)을 깐다.
   덧땅은 원래 땅보다 낮아지지 않는다(채우기만). 계단 단 높이를 원래 땅의 능선(가로 방향 최고점)에 맞춰 위로만 두고, 화단과 둘레는 계단 높이에서 원래 땅으로 완만히 내려가
   계단이 땅 위로 덩어리째 튀어나와 보이지 않는다. 아크로 광장, 건물 둘레 3m, 차도와 인도는 덧땅이 덮지 않는다(roads.js 높이는 건드리지 않음).
   모양: 폭 25m, 단 높이 약 0.13m, 디딤 0.48m, 세 단락(12, 9, 7단) 사이 층계참 둘, 위 포장 마당, 양옆 0.55m 화강석 난간벽(계단 따라 기울고 층계참에서 평평),
   오른쪽 벽 첫 층계참에 옆길 틈, 화단(지피 식물), 화단 옆길 포장, 가로등 6. 가로수 두 줄(느티 위주, 가을빛 조금, 분홍 없음), 벽 밖 관목 띠.
   걷는 높이: Roads.lift 감싸기(디딤판, 층계참, 벽 위, 덧땅). 탈것: 차(Vehicles.driving), 킥보드, 자전거는 계단에 못 들어감(movement.js onSteps, buildingAt 감싸기).
   정리: 계단과 화단 안에 다른 모듈이 놓은 작은 인스턴스(덤불, 나무, 소품)는 숨긴다.
   그리기 호출: 석재 1(계단, 벽, 포장, 가로등), 덧땅 1, 화단 1, 줄기 1, 수관 1, 관목 1 = 6. 일반 시야 거리(데스크톱 700m, 휴대폰 450m) 밖에서만 숨김.
   끄기: ?libstairs=0 (예전처럼 landmarks.js 10m 계단과 central-library.js 옆벽, 향나무).
   API: window.LibStair = { on, ready, owns(a,b), inStair(x,z), walkY(x,z), big, prof, stats } */
(function(){
"use strict";
const QS=new URLSearchParams(location.search);
const API=window.LibStair={on:QS.get("libstairs")!=="0",ready:false,stats:{}};
// 맡는 OSM 계단 줄: 가운데 점과 길이로 찾는다(campus.json 좌표가 바뀌어도 5m 안이면 같은 줄)
const OWN=[[42.4,342.7,25],[30.7,347.05,40]];
API.owns=(a,b)=>{if(!API.on||!a||!b)return false;const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(const o of OWN)if(Math.hypot(mx-o[0],mz-o[1])<5&&L>o[2]-6&&L<o[2]+8)return true;return false;};
API.inStair=()=>false;API.walkY=()=>null;
if(!API.on)return;
const T=window.THREE;if(!T){API.on=false;return;}
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
let sd=20261129;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
function pip(x,z,P){let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;}
function segD(px,pz,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;const t=clamp(((px-a[0])*dx+(pz-a[1])*dz)/L2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dz*t-pz);}
function edgeDist(x,z,P){let m=1e9;for(let i=0,j=P.length-1;i<P.length;j=i++)m=Math.min(m,segD(x,z,P[j],P[i]));return m;}

/* 치수(m) */
const W=25,WALL=0.55,SC=3,BEDW=4.6,BL=13,TD=0.48,FL=[12,9,7];
const WH=0.9;// 난간벽 높이(디딤판 아래 선 기준)
const ACRO=[[1,262],[63,202],[104,247],[64,288],[39,311],[6,321],[-15,278]];// landmarks.js 아크로폴리스 광장

function run(G){
  const t0=performance.now();const scene=G.scene,D=G.D||{};const hAt0=G.hAt;
  const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v,BASE=G.BASE||40;
  // 원래 땅(바닥 메시와 같은 삼각형 보간, 이 파일은 꼭짓점을 고치지 않음)
  const orig=(x,z)=>{const u=clamp((x-X0)/(X1-X0),0,1)*(GN-1),v=clamp((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;
    const a=HV[r*GN+c],d=HV[r*GN+c+1],b=HV[(r+1)*GN+c],e=HV[(r+1)*GN+c+1];return (fu+fv<=1?a+(d-a)*fu+(b-a)*fv:e+(b-e)*(1-fu)+(d-e)*(1-fv))-BASE;};
  // 맡는 줄 찾기
  let MAIN=null,DIAG=null;for(const r of D.r||[]){if(r.t!=="steps"||r.tu)continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];if(!API.owns(a,b))continue;
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<34)MAIN=[a,b];else DIAG=[a,b];}}
  if(!MAIN){MAIN=[[33,330.9],[51.8,354.5]];API.stats.fallback=1;}
  let [A,B]=MAIN;if(orig(A[0],A[1])>orig(B[0],B[1]))[A,B]=[B,A];
  const L=Math.hypot(B[0]-A[0],B[1]-A[1]),ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L;
  // (t, s): t 는 아래 끝 A 에서 위로, s 는 계단 가운데(SC 만큼 학생회관 쪽으로 옮김)에서 옆으로
  const at=(t,s)=>{s+=SC;return [A[0]+ux*t-uz*s,A[1]+uz*t+ux*s];};
  const ts=(x,z)=>{const dx=x-A[0],dz=z-A[1];return [dx*ux+dz*uz,-dx*uz+dz*ux-SC];};
  const HW=W/2,HO=HW+WALL;// 디딤판 반폭, 벽 바깥까지
  const tEnd=L-15.6;// 위 포장 끝(원형 광장 바깥 테두리 R=13.5에 딱 맞춤, 광장을 침범하지 않음)
  const tB=L-48.2;// 아래 끝(아크로 가장자리)
  // 가로 최고점 M(t): 단과 층계참이 원래 땅보다 낮아지지 않게(채우기만)
  const Mx=t=>{let m=-1e9;for(let s=-HO;s<=HO+1e-6;s+=0.5){const q=at(t,s);m=Math.max(m,orig(q[0],q[1]));}return m;};
  let yT=-1e9;for(let t=tB;t<=tEnd+0.5;t+=0.5)yT=Math.max(yT,Mx(t));// 맨 위는 능선보다 위
  yT=Math.round((yT+0.06)*100)/100;
  const yB=Math.round((Mx(tB)+0.02)*100)/100;const N=FL.reduce((a,b)=>a+b,0);const R=(yT-yB)/N;
  // 단락과 층계참: 층계참은 땅(M)이 그 높이까지 올라올 때까지(3~6.0m)
  const seg=[];{let t=tB,y=yB;FL.forEach((n,i)=>{seg.push({k:"f",t0:t,t1:t+n*TD,y0:y,n});t+=n*TD;y+=n*R;
      if(i<FL.length-1){let l=3;while(l<6.0&&Mx(t+l)+0.03<y)l+=0.25;seg.push({k:"l",t0:t,t1:t+l,y0:y});t+=l;}});
    seg.push({k:"top",t0:t,t1:tEnd,y0:yT});}
  const tTop=seg[seg.length-1].t0;
  // 위 포장 마당(tTop..tEnd): 마지막 단(yT)에서 원형 광장 포장 높이(orig+0.08)로 단차 없이 완만히 이어짐
  const topApronY=(t,s)=>{const q=at(t,s);const gY=orig(q[0],q[1])+0.08;const b=sstep(tTop+0.8,tEnd,t);return yT*(1-b)+Math.min(yT,Math.max(gY,yT-1.6))*b;};
  const surf=(t,s=0)=>{if(t<tB)return yB;if(t>=tTop)return topApronY(Math.min(t,tEnd),s);for(const g of seg)if(t<g.t1)return g.k==="f"?Math.min(g.y0+(Math.floor((t-g.t0)/TD)+1)*R,g.y0+g.n*R):g.y0;return yT;};
  const low=t=>{if(t<tB)return yB;for(const g of seg)if(t<g.t1)return g.k==="f"?g.y0+R*(t-g.t0)/TD:g.y0;return yT;};
  const landing1=seg.find(g=>g.k==="l");
  const OPEN=landing1?[landing1.t0+0.6,landing1.t1-0.6]:null;// 오른쪽 벽 옆길 틈
  API.prof={A,B,L,yB,yT,R:+R.toFixed(3),N,tB:+tB.toFixed(2),tTop:+tTop.toFixed(2),tEnd:+tEnd.toFixed(2),landings:seg.filter(g=>g.k==="l").map(g=>+(g.t1-g.t0).toFixed(2))};

  /* ── 덧땅 높이: 원래 땅 + 채움. 계단, 벽 아래는 low, 화단과 둘레는 low 에서 원래 땅으로. 아크로, 원형 광장, 건물 둘레, 차도는 0 ── */
  const CIRC=[49.94,353.42,13.5];// landmarks.js 원형 광장 중심과 반지름
  const NB=[];for(const b of G.B||[]){if(!b.p||b.p.length<3)continue;const c=b.c||b.p[0];const [tt,ss]=ts(c[0],c[1]);if(tt>tB-90&&tt<tEnd+90&&Math.abs(ss)<120)NB.push(b.p);}
  const RD=window.Roads;const carAt=(x,z)=>!!(RD&&RD.ready&&((RD.isRoad&&RD.isRoad(x,z))||(RD.isSidewalk&&RD.isSidewalk(x,z))));
  const REJ={acro:0,bld:0,car:0,path:0,bAt:0};API.stats.rej=REJ;let why="";
  const avoidW=(x,z)=>{let w=1;why="";if(pip(x,z,ACRO)){why="acro";return 0;}w=Math.min(w,sstep(0,4,edgeDist(x,z,ACRO)));if(w<1)why="acro";
    const dc=Math.hypot(x-CIRC[0],z-CIRC[1])-CIRC[2];if(dc<=0){why="acro";return 0;}if(dc<3.0){w=Math.min(w,sstep(0,3.0,dc));if(w<1)why="acro";}
    for(const p of NB){if(pip(x,z,p)){why="bld";return 0;}const d=edgeDist(x,z,p);if(d<3.5){w=Math.min(w,sstep(0.5,3.5,d));why="bld";}}if(carAt(x,z)){why="car";return 0;}return w;};
  const fillAt=(x,z)=>{const [t,s]=ts(x,z);const as=Math.abs(s);const tc=clamp(t,tB,tEnd);
    let ws=as<=HO?1:1-sstep(1.5,BL,as-HO);let wt=t<tB?1-sstep(0,11,tB-t):t>tEnd?1-sstep(0,3.5,t-tEnd):1;const w0=ws*wt;if(w0<=0)return 0;
    const baseTgt=tc>=tTop?topApronY(tc,clamp(s,-HW,HW)):low(tc);
    const tgt=as<=HO&&t>=tB&&t<=tEnd?baseTgt-0.03:(t<tB?yB-0.02:baseTgt-0.08);const o=orig(x,z);if(tgt<=o)return 0;
    const inStairCore=as<=HW-0.3&&t>tB+0.3&&t<tEnd-0.3;const wx=inStairCore?1:avoidW(x,z);return (tgt-o)*w0*wx;};
  const patchY=(x,z)=>orig(x,z)+fillAt(x,z);

  /* ── 석재(계단, 벽, 포장, 가로등): 캔버스 화강석 텍스처, 정점색으로 디딤면 밝게, 챌면 어둡게 ── */
  const ST={p:[],n:[],u:[],c:[]};
  const quad=(S,P4,N,UV,col)=>{const e1=[P4[1][0]-P4[0][0],P4[1][1]-P4[0][1],P4[1][2]-P4[0][2]],e2=[P4[2][0]-P4[0][0],P4[2][1]-P4[0][1],P4[2][2]-P4[0][2]];
    const cx=e1[1]*e2[2]-e1[2]*e2[1],cy=e1[2]*e2[0]-e1[0]*e2[2],cz=e1[0]*e2[1]-e1[1]*e2[0];const ord=(cx*N[0]+cy*N[1]+cz*N[2])>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2];
    const cc=Array.isArray(col[0])?col:[col,col,col,col];
    for(const i of ord){S.p.push(P4[i][0],P4[i][1],P4[i][2]);S.n.push(N[0],N[1],N[2]);if(S.u)S.u.push(UV?UV[i][0]:0,UV?UV[i][1]:0);S.c.push(cc[i][0],cc[i][1],cc[i][2]);}};
  const P3=(t,s,y)=>{const q=at(t,s);return [q[0],y,q[1]];};
  const UP=[0,1,0],FW=[ux,0,uz],BK=[-ux,0,-uz],LF=[-uz,0,ux],RT=[uz,0,-ux];// LF: +s 쪽
  const g3=k=>[k,k,k];const SU=1.8;// 텍스처 한 장 = 1.8m(판석 두 장)
  // 위로 보는 판: t0..t1, s0..s1, 높이 y
  const flat=(t0,t1,s0,s1,y,col)=>quad(ST,[P3(t0,s0,y),P3(t1,s0,y),P3(t1,s1,y),P3(t0,s1,y)],UP,[[s0/SU,t0/SU],[s0/SU,t1/SU],[s1/SU,t1/SU],[s1/SU,t0/SU]],col);
  // t 방향을 보는 세운 면(챌면): t 위치, s0..s1, 높이 y0..y1, 법선 BK(아래쪽) 또는 FW
  const riser=(t,s0,s1,y0,y1,N,col)=>quad(ST,[P3(t,s0,y0),P3(t,s1,y0),P3(t,s1,y1),P3(t,s0,y1)],N,[[s0/SU,y0/SU],[s1/SU,y0/SU],[s1/SU,y1/SU],[s0/SU,y1/SU]],col);
  let nSteps=0;
  for(const g of seg){
    if(g.k==="f"){for(let k=0;k<g.n;k++){const ta=g.t0+k*TD,tb=ta+TD,y=g.y0+(k+1)*R,yp=g.y0+k*R;const v=0.98+((k*7919+g.n*31)%13)/13*0.07;
        let ylo=yp;if(g===seg[0]&&k===0){ylo=1e9;for(let s=-HO;s<=HO;s+=1){const q=at(ta-0.3,s);ylo=Math.min(ylo,orig(q[0],q[1]));}ylo-=0.3;}
        riser(ta,-HW,HW,ylo,y,BK,g3(0.8));// 챌면(디딤면보다 조금 어둡게)
        flat(ta,ta+0.05,-HW,HW,y,g3(1.16));// 코(밝은 모서리)
        flat(ta+0.05,tb,-HW,HW,y,g3(v));nSteps++;}}
    else if(g.k==="l"){flat(g.t0,g.t1,-HW,HW,g.y0,g3(0.97));}
    else{// 위 포장 마당: 1.2m 격자로 원형 광장 포장 높이(orig+0.08)까지 단차 없이 부드럽게 연결
      const nt=Math.max(4,Math.ceil((g.t1-g.t0)/1.2)),ns=Math.max(10,Math.ceil(W/1.25));
      for(let i=0;i<nt;i++){const ta=g.t0+(g.t1-g.t0)*i/nt,tb=g.t0+(g.t1-g.t0)*(i+1)/nt;
        for(let j=0;j<ns;j++){const sa=-HW+W*j/ns,sb=-HW+W*(j+1)/ns;
          const y00=topApronY(ta,sa),y10=topApronY(tb,sa),y11=topApronY(tb,sb),y01=topApronY(ta,sb);
          quad(ST,[P3(ta,sa,y00),P3(tb,sa,y10),P3(tb,sb,y11),P3(ta,sb,y01)],UP,[[sa/SU,ta/SU],[sa/SU,tb/SU],[sb/SU,tb/SU],[sb/SU,ta/SU]],g3(0.95));}
        // 좌우 측면에 틈이 보이지 않도록 얇은 연석 치마(땅 아래 0.35m까지)
        for(const sg of [-1,1]){const s=sg*HW,ya=topApronY(ta,s),yb=topApronY(tb,s);
          const qa=at(ta,s),qb=at(tb,s),ba=Math.min(ya,orig(qa[0],qa[1]))-0.35,bb=Math.min(yb,orig(qb[0],qb[1]))-0.35;
          quad(ST,[P3(ta,s,ba),P3(tb,s,bb),P3(tb,s,yb),P3(ta,s,ya)],sg>0?LF:RT,[[ta/SU,0],[tb/SU,0],[tb/SU,0.3],[ta/SU,0.3]],g3(0.84));}}
      // 끝단 tEnd: 원형 광장 높이(orig+0.08)에 딱 맞으므로 0.25m 묻힘 턱만 추가
      for(let j=0;j<ns;j++){const sa=-HW+W*j/ns,sb=-HW+W*(j+1)/ns;const ya=topApronY(g.t1,sa),yb=topApronY(g.t1,sb);
        quad(ST,[P3(g.t1,sa,ya-0.25),P3(g.t1,sb,yb-0.25),P3(g.t1,sb,yb),P3(g.t1,sa,ya)],FW,[[sa/SU,0],[sb/SU,0],[sb/SU,0.15],[sa/SU,0.15]],g3(0.84));}}}
  API.stats.steps=nSteps;API.treads={W,TD,R,rows:seg.filter(g=>g.k==="f").flatMap(g=>Array.from({length:g.n},(_,k)=>[g.t0+k*TD,g.y0+(k+1)*R]))};
  // 난간벽: 윗선 = low(t) + WH (단락에서 기울고 층계참에서 평평), 밑은 원래 땅 아래로
  const wallKnots=[tB-0.35];for(const g of seg){wallKnots.push(g.t0,g.t1);}wallKnots.push(tEnd);
  const KN=[...new Set(wallKnots.map(v=>+v.toFixed(3)))].filter(t=>t>=tB-0.36&&t<=tTop+1.5).sort((a,b)=>a-b);if(KN[KN.length-1]<tTop+1.5)KN.push(+(tTop+1.5).toFixed(3));
  const wTop=t=>t<tB?yB+WH:(low(t)+WH);
  let nWall=0;API.cheeks=[];// 옆벽 갓돌: [시작, 끝, 높이, 높이, 옆 치우침]. 부품 상자(kit-rail.js)가 이음 있는 두겁을 얹는다
  for(const sg of [-1,1]){const si=sg*HW,so=sg*HO;
    for(let i=0;i+1<KN.length;i++){let ta=KN[i],tb=KN[i+1];
      // 오른쪽(+s) 벽 옆길 틈
      const parts=[];if(sg>0&&OPEN&&tb>OPEN[0]&&ta<OPEN[1]){if(ta<OPEN[0])parts.push([ta,OPEN[0]]);if(tb>OPEN[1])parts.push([OPEN[1],tb]);}else parts.push([ta,tb]);
      for(const [a,b] of parts){if(b-a<0.05)continue;const ya=wTop(a),yb=wTop(b);API.cheeks.push([a,b,ya,yb,(si+so)/2]);
        const bot=t=>{let m=1e9;for(const s of [si,so,so+sg*0.4]){const q=at(t,s);m=Math.min(m,orig(q[0],q[1]));}return Math.min(m,low(t))-0.45;};const ba=bot(a),bb=bot(b);
        const len=b-a;
        quad(ST,[P3(a,si,ba),P3(b,si,bb),P3(b,si,yb),P3(a,si,ya)],sg>0?RT:LF,[[a/SU,ba/SU],[b/SU,bb/SU],[b/SU,yb/SU],[a/SU,ya/SU]],g3(1.0));// 안쪽 면
        quad(ST,[P3(a,so,ba),P3(b,so,bb),P3(b,so,yb),P3(a,so,ya)],sg>0?LF:RT,[[a/SU,ba/SU],[b/SU,bb/SU],[b/SU,yb/SU],[a/SU,ya/SU]],g3(0.96));// 바깥 면
        // 갓돌(0.06m 내밀고 0.08m 두께)
        const ci=si-sg*0.06,co=so+sg*0.06,h=0.08;
        quad(ST,[P3(a,ci,ya+h),P3(b,ci,yb+h),P3(b,co,yb+h),P3(a,co,ya+h)],UP,[[a/SU,0],[b/SU,0],[b/SU,0.35],[a/SU,0.35]],g3(1.16));
        quad(ST,[P3(a,ci,ya),P3(b,ci,yb),P3(b,ci,yb+h),P3(a,ci,ya+h)],sg>0?RT:LF,[[a/SU,0],[b/SU,0],[b/SU,0.05],[a/SU,0.05]],g3(1.08));
        quad(ST,[P3(a,co,ya),P3(b,co,yb),P3(b,co,yb+h),P3(a,co,ya+h)],sg>0?LF:RT,[[a/SU,0],[b/SU,0],[b/SU,0.05],[a/SU,0.05]],g3(1.04));nWall++;}}
    // 끝 마구리: 맨 아래, 틈 양쪽, 맨 위
    const caps=[[KN[0],BK],[KN[KN.length-1],FW]];if(sg>0&&OPEN)caps.push([OPEN[0],FW],[OPEN[1],BK]);
    for(const [t,N] of caps){const y=wTop(t)+0.08;let m=1e9;for(const s of [si,so]){const q=at(t,s);m=Math.min(m,orig(q[0],q[1]));}m=Math.min(m,low(t))-0.45;riser(t,Math.min(si,so)-0.06,Math.max(si,so)+0.06,m,y,N,g3(1.02));}}
  API.stats.wallSegs=nWall;
  // 가로등: 벽 바깥 화단 쪽, 층계참과 위 마당 옆
  const LAMP=[];{const tl=[];for(const g of seg)if(g.k!=="f")tl.push(g.k==="top"?g.t0+2.5:(g.t0+g.t1)/2);tl.unshift(tB+1.2);
    tl.forEach((t,i)=>{const sg=i%2?1:-1;for(const s2 of [sg,-sg].slice(0,i===0||i===tl.length-1?2:1)){const s=s2*(HO+0.7);if(s2>0&&OPEN&&t>OPEN[0]-1&&t<OPEN[1]+1)continue;LAMP.push([t,s]);}});}
  for(const [t,s] of LAMP){const q=at(t,s);const y0=patchY(q[0],q[1])-0.2,y1=y0+5.0;const c=g3(0.32);
    const bx=(cx,cz,hw,hd,ya,yb,col)=>{const pt=(a,b,y)=>[cx+ux*a-uz*b,y,cz+uz*a+ux*b];
      quad(ST,[pt(-hw,-hd,yb),pt(hw,-hd,yb),pt(hw,hd,yb),pt(-hw,hd,yb)],UP,null,col);
      quad(ST,[pt(-hw,-hd,ya),pt(hw,-hd,ya),pt(hw,-hd,yb),pt(-hw,-hd,yb)],RT,null,col);quad(ST,[pt(-hw,hd,ya),pt(hw,hd,ya),pt(hw,hd,yb),pt(-hw,hd,yb)],LF,null,col);
      quad(ST,[pt(-hw,-hd,ya),pt(-hw,hd,ya),pt(-hw,hd,yb),pt(-hw,-hd,yb)],BK,null,col);quad(ST,[pt(hw,-hd,ya),pt(hw,hd,ya),pt(hw,hd,yb),pt(hw,-hd,yb)],FW,null,col);};
    bx(q[0],q[1],0.07,0.07,y0,y1,c);bx(q[0],q[1],0.16,0.16,y0,y0+0.5,c);
    const hs=-Math.sign(s)*0.35;bx(q[0]-uz*hs,q[1]+ux*hs,0.3,0.14,y1-0.16,y1,g3(0.45));}
  API.stats.lamps=LAMP.length;

  /* ── 화단 옆길: OSM 보행로(footway, path, pedestrian)가 화단을 지나는 구간 + 오른쪽 벽 틈에서 학생회관 쪽 길 끝으로 ── */
  const PATHS=[];const inBedZone=(t,s)=>t>tB-1&&t<tEnd+1&&Math.abs(s)>HO-0.01&&Math.abs(s)<HO+BEDW+3;
  for(const r of D.r||[]){if(r.tu||!/footway|path|pedestrian/.test(r.t))continue;for(let i=1;i<r.p.length;i++){const a=r.p[i-1],b=r.p[i];const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1);
      let cur=null;for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;const [tt,ss]=ts(x,z);const ok=inBedZone(tt,ss)&&avoidW(x,z)>0.2;
        if(ok){if(!cur){cur=[[x,z]];PATHS.push(cur);}else cur.push([x,z]);}else cur=null;}}}
  if(OPEN){let end=DIAG?(orig(DIAG[0][0],DIAG[0][1])<orig(DIAG[1][0],DIAG[1][1])?DIAG[0]:DIAG[1]):null;const o=at((OPEN[0]+OPEN[1])/2,HO+0.1);
    if(!end){end=at((OPEN[0]+OPEN[1])/2+2,HO+BEDW+3);}const n=Math.ceil(Math.hypot(end[0]-o[0],end[1]-o[1]));const pl=[];for(let k=0;k<=n;k++)pl.push([o[0]+(end[0]-o[0])*k/n,o[1]+(end[1]-o[1])*k/n]);PATHS.push(pl);API.stats.sideEnd=end;}
  const PTH={p:[],n:[],c:[]};const pathNear=(x,z,m)=>{for(const pl of PATHS)for(let i=1;i<pl.length;i++)if(segD(x,z,pl[i-1],pl[i])<m)return true;return false;};
  // 옆길 높이: 틈 쪽 끝은 첫 층계참 높이로 이어지게
  const sideY=(x,z)=>{const y=patchY(x,z);if(!OPEN)return y;const [tt,ss]=ts(x,z);if(ss<HO-0.2)return y;const d=ss-HO;const yl=landing1.y0;return d<4?Math.max(y,yl-(yl-y)*sstep(0,4,d)):y;};
  for(const pl of PATHS){for(let i=1;i<pl.length;i++){const a=pl[i-1],b=pl[i];const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;const nx=-dz/l*1.2,nz=dx/l*1.2;
      const ya=sideY(a[0],a[1])+0.06,yb=sideY(b[0],b[1])+0.06;const c=g3(0.86+0.04*((i*37)%5)/5);
      quad(PTH,[[a[0]-nx,ya,a[1]-nz],[b[0]-nx,yb,b[1]-nz],[b[0]+nx,yb,b[1]+nz],[a[0]+nx,ya,a[1]+nz]],UP,null,c);}}
  API.stats.paths=PATHS.length;

  /* ── 덧땅 메시: 1m 칸(휴대폰 1.5m), 채움이 있는 칸만. 바닥 재질(같은 텍스처, 같은 UV), polygonOffset 으로 원래 땅보다 앞 ── */
  let groundMesh=null;scene.traverse(o=>{if(!groundMesh&&o.isMesh&&o.geometry&&o.geometry.type==="PlaneGeometry"&&o.geometry.parameters&&o.geometry.parameters.width>800)groundMesh=o;});
  const GS=MOBILE?1.5:1;const TA=tB-11,TB2=tEnd+6.5,SA=-(HO+BL+1),SB=HO+BL+1;const NT=Math.ceil((TB2-TA)/GS),NS=Math.ceil((SB-SA)/GS);
  const PY=new Float32Array((NT+1)*(NS+1)),PF=new Float32Array((NT+1)*(NS+1)),PX=new Float32Array((NT+1)*(NS+1)),PZ=new Float32Array((NT+1)*(NS+1));
  for(let i=0;i<=NT;i++)for(let j=0;j<=NS;j++){const q=at(TA+i*GS,SA+j*GS);const k=i*(NS+1)+j;const f=fillAt(q[0],q[1]);PF[k]=f;PY[k]=orig(q[0],q[1])+f;PX[k]=q[0];PZ[k]=q[1];}
  const pPos=[],pIdx=[],vmap=new Int32Array((NT+1)*(NS+1)).fill(-1);let nq=0;
  const vid=k=>{if(vmap[k]<0){vmap[k]=pPos.length/3;pPos.push(PX[k],PY[k],PZ[k]);}return vmap[k];};
  for(let i=0;i<NT;i++)for(let j=0;j<NS;j++){const k00=i*(NS+1)+j,k01=k00+1,k10=k00+NS+1,k11=k10+1;if(Math.max(PF[k00],PF[k01],PF[k10],PF[k11])<0.012)continue;
    const tm=TA+(i+0.5)*GS,sm=SA+(j+0.5)*GS;if(Math.abs(sm)<HW-1&&tm>tB+1&&tm<tEnd-1)continue;// 계단 아래는 안 보임
    const a=vid(k00),b=vid(k01),c=vid(k10),d=vid(k11);pIdx.push(a,c,b,b,c,d);nq++;}
  let patch=null;
  if(nq){const pg=new T.BufferGeometry();pg.setAttribute("position",new T.Float32BufferAttribute(pPos,3));pg.setIndex(pIdx);
    // 감김을 위로(법선 +y) 맞춤
    {const P=pg.attributes.position.array,I=pg.index.array;let up=0;for(let t=0;t<Math.min(I.length,300);t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;const ex=P[b]-P[a],ez=P[b+2]-P[a+2],fx=P[c]-P[a],fz=P[c+2]-P[a+2];up+=ez*fx-ex*fz;}
      if(up<0){for(let t=0;t<I.length;t+=3){const x=I[t+1];I[t+1]=I[t+2];I[t+2]=x;}}}
    const uv=new Float32Array(pPos.length/3*2);for(let i=0;i<pPos.length/3;i++){uv[i*2]=(pPos[i*3]-X0)/(X1-X0);uv[i*2+1]=1-(pPos[i*3+2]-Z0)/(Z1-Z0);}
    pg.setAttribute("uv",new T.BufferAttribute(uv,2));pg.computeVertexNormals();pg.computeBoundingSphere();
    const gm=groundMesh&&groundMesh.material;const pm=new T.MeshLambertMaterial({map:gm&&gm.map||null,color:gm&&gm.map?0xffffff:0x8fae6e,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    patch=new T.Mesh(pg,pm);patch.receiveShadow=true;patch.name="libstairs-patch";scene.add(patch);}
  API.stats.patchQuads=nq;let maxFill=0;for(let k=0;k<PF.length;k++)maxFill=Math.max(maxFill,PF[k]);API.stats.maxFill=+maxFill.toFixed(2);

  /* ── 화단(지피 식물 띠): 벽 바깥에서 BEDW, 덧땅 위 5cm. 옆길 칸은 비움 ── */
  const BED={p:[],n:[],c:[]};{const bs=MOBILE?1.5:1;sd=771;
    for(const sg of [-1,1])for(let t=tB+0.2;t<tTop+1.5-1e-6;t+=bs){const t1=Math.min(t+bs,tTop+1.5);
      for(let s=HO;s<HO+BEDW-1e-6;s+=bs){const s1=Math.min(s+bs,HO+BEDW);const S0=sg*s,S1=sg*s1;const qs=[[t,S0],[t1,S0],[t1,S1],[t,S1]].map(([a,b])=>{const q=at(a,b);return [q[0],patchY(q[0],q[1])+0.05,q[1]];});
        const mx=(qs[0][0]+qs[2][0])/2,mz=(qs[0][2]+qs[2][2])/2;if(avoidW(mx,mz)<0.5||pathNear(mx,mz,1.3))continue;if(sg>0&&OPEN&&t1>OPEN[0]&&t<OPEN[1]&&s<HO+1.5)continue;
        const v=rnd();const col=v<0.6?[0.24,0.33,0.17]:v<0.85?[0.29,0.37,0.19]:[0.33,0.27,0.18];quad(BED,qs,UP,null,col);}}}

  /* ── 나무: 가로수 두 줄(벽 밖 2.7m, 6.6m), 느티 위주 + 가을빛 조금(분홍 없음). 관목 띠(벽 바로 밖, 화단 바깥 끝) ── */
  const TREES=[],SHR=[];sd=4099;
  const freeTree=(x,z,r)=>{if(avoidW(x,z)<0.55){REJ[why||"acro"]++;return false;}if(pathNear(x,z,r)){REJ.path++;return false;}try{if(G.buildingAt(x,z,r+0.6)){REJ.bAt++;return false;}}catch(_){}return true;};
  const COLS=[[0x4d7a37,30],[0x5a8a3e,26],[0x426d31,18],[0x6c9440,12],[0x93a43f,7],[0xc4a23c,4],[0xc77d36,3],[0xa45a2e,2]];const CW=COLS.reduce((a,c)=>a+c[1],0);
  const pickCol=()=>{let v=rnd()*CW;for(const c of COLS){v-=c[1];if(v<=0)return c[0];}return COLS[0][0];};
  for(const sg of [-1,1])for(const [off,step,ph] of [[2.6,5.0,0],[6.4,5.6,2.5]]){for(let t=tB-1+ph;t<=tEnd-1;t+=step){const s=sg*(HO+off)+(rnd()-0.5)*0.6;const tt=t+(rnd()-0.5)*0.8;const q=at(tt,s);
      if(!freeTree(q[0],q[1],1.8))continue;if(sg>0&&OPEN&&tt>OPEN[0]-2&&tt<OPEN[1]+2&&off<4)continue;
      const sc=0.88+rnd()*0.3;TREES.push({x:q[0],z:q[1],y:patchY(q[0],q[1])-0.15,h:3.6+rnd()*1.2,sc,col:pickCol(),ry:rnd()*6.28});}}
  for(const sg of [-1,1])for(const [off,step] of [[0.85,1.25],[BEDW-0.6,2.1]]){for(let t=tB+0.6;t<=tTop+1.2;t+=step){const s=sg*(HO+off)+(rnd()-0.5)*0.25;const q=at(t+(rnd()-0.5)*0.3,s);
      if(avoidW(q[0],q[1])<0.8||pathNear(q[0],q[1],1.4))continue;if(sg>0&&OPEN&&t>OPEN[0]-0.6&&t<OPEN[1]+0.6&&off<2)continue;
      const big=off>1;const s0=big?0.75+rnd()*0.35:0.55+rnd()*0.15;const v=rnd();const col=v<0.45?0x2f5a2c:v<0.8?0x3b6a33:v<0.93?0x4b7a3a:0x7a4a2c;
      SHR.push([q[0],patchY(q[0],q[1])+s0*0.32,q[1],s0*1.05,s0*(big?0.8:0.62),s0*1.05,rnd()*6,col]);}}
  const SMAX=MOBILE?260:420;if(SHR.length>SMAX){const k=SHR.length/SMAX,keep=[];for(let i=0;i<SHR.length;i+=k)keep.push(SHR[Math.floor(i)]);SHR.length=0;SHR.push(...keep);}
  API.stats.trees=TREES.length;API.stats.shrubs=SHR.length;

  /* ── 메시 만들기 ── */
  const mkGeo=(S,uv)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(S.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(S.n,3));
    if(uv)g.setAttribute("uv",new T.Float32BufferAttribute(S.u,2));g.setAttribute("color",new T.Float32BufferAttribute(S.c,3));g.computeBoundingSphere();return g;};
  // 화강석 텍스처(256, 1.8m 에 판석 두 장): 밝은 회백색 바탕, 검은 운모, 흰 장석, 판석 줄눈
  const gcv=document.createElement("canvas");gcv.width=gcv.height=256;const gx=gcv.getContext("2d");sd=5151;
  gx.fillStyle="#c9c5bc";gx.fillRect(0,0,256,256);
  for(let k=0;k<4;k++){const x=(k%2)*128,y=Math.floor(k/2)*128;const v=0.94+rnd()*0.1;gx.fillStyle=`rgba(${v>1?255:0},${v>1?255:0},${v>1?255:0},${Math.abs(v-1)*0.9})`;gx.fillRect(x,y,128,128);}
  for(let i=0;i<9000;i++){const v=rnd();gx.fillStyle=v<0.38?"rgba(55,53,50,.45)":v<0.7?"rgba(150,146,138,.35)":"rgba(240,238,232,.45)";const s=0.8+rnd()*1.6;gx.fillRect(rnd()*256,rnd()*256,s,s);}
  gx.fillStyle="rgba(70,66,60,.55)";gx.fillRect(0,0,256,1.5);gx.fillRect(0,128,256,1.5);gx.fillRect(0,0,1.5,256);gx.fillRect(128,0,1.5,256);
  const gtex=new T.CanvasTexture(gcv);gtex.wrapS=gtex.wrapT=T.RepeatWrapping;gtex.colorSpace=T.SRGBColorSpace;gtex.anisotropy=MOBILE?2:6;
  const stoneMat=new T.MeshLambertMaterial({map:gtex,vertexColors:true});
  const stone=new T.Mesh(mkGeo(ST,true),stoneMat);stone.castShadow=true;stone.receiveShadow=true;stone.name="libstairs-stone";scene.add(stone);
  const vcMat=new T.MeshLambertMaterial({vertexColors:true});
  const bedPath={p:BED.p.concat(PTH.p),n:BED.n.concat(PTH.n),c:BED.c.concat(PTH.c)};
  const beds=new T.Mesh(mkGeo(bedPath,false),new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));beds.receiveShadow=true;beds.name="libstairs-beds";scene.add(beds);
  // 느티나무 가로수
  const crowns=WoodlandTrees.instances("broad",TREES.map(r=>({
    x:r.x,y:r.y,z:r.z,width:8.2*r.sc,height:r.h+5.7*r.sc,yaw:r.ry,color:r.col
  })));
  crowns.name="libstairs-crowns";crowns.castShadow=true;crowns.receiveShadow=true;scene.add(crowns);
  const shG=(window.WoodlandTrees?.bushGeometry?WoodlandTrees.bushGeometry():new T.IcosahedronGeometry(1,1));const shrubs=new T.InstancedMesh(shG,new T.MeshLambertMaterial({color:0xffffff,vertexColors:!!shG.attributes.color}),Math.max(1,SHR.length));
  {const o3=new T.Object3D(),col=new T.Color();SHR.forEach((r,i)=>{o3.position.set(r[0],r[1],r[2]);o3.rotation.set(0,r[6],0);o3.scale.set(r[3],r[4],r[5]);o3.updateMatrix();shrubs.setMatrixAt(i,o3.matrix);shrubs.setColorAt(i,col.set(r[7]));});
    shrubs.count=SHR.length;shrubs.instanceMatrix.needsUpdate=true;if(shrubs.instanceColor)shrubs.instanceColor.needsUpdate=true;}
  shrubs.castShadow=!MOBILE;shrubs.receiveShadow=true;shrubs.computeBoundingSphere();shrubs.name="libstairs-shrubs";scene.add(shrubs);
  const MINE=[stone,beds,crowns,shrubs].concat(patch?[patch]:[]);const MINESET=new Set(MINE);

  /* ── 걷는 높이 ── */
  const inStair=(x,z)=>{const [t,s]=ts(x,z);return t>=tB-0.05&&t<=tEnd&&Math.abs(s)<=HO;};
  const walkY=(x,z)=>{const [t,s]=ts(x,z);const as=Math.abs(s);
    if(t>=tB&&t<=tEnd&&as<=HW)return surf(t,s);
    if(as>HW&&t>=tB-0.35&&t<=KN[KN.length-1]&&as<=HO+0.06){if(s>0&&OPEN&&t>OPEN[0]&&t<OPEN[1])return surf(t,s);return wTop(t)+0.08;}
    if(t<TA||t>TB2||as>SB)return null;const f=fillAt(x,z);if(OPEN&&s>0&&s<HO+4.5&&t>OPEN[0]-1&&t<OPEN[1]+1)return sideY(x,z)+0.02;if(f<0.01)return null;return orig(x,z)+f;};
  API.inStair=inStair;API.walkY=walkY;API.big={ux,uz,name:"중도 계단"};API.ts=ts;API.at=at;API.patchY=patchY;API.orig=orig;
  const PSEUDO={p:[at(tB,-HO),at(tEnd,-HO),at(tEnd,HO),at(tB,HO)],c:at((tB+tEnd)/2,0),name:"중앙도서관 계단",dong:"",h:0,H:0,top:yT,ground:yB,_libstair:1};
  const inBedArea=(x,z)=>{const [t,s]=ts(x,z);return t>=tB-0.5&&t<=tTop+1.5&&Math.abs(s)<=HO+BEDW;};
  // buildingAt 감싸기: 소품(pad>0)은 계단과 화단에 놓지 않음, 차를 몰 때는 계단이 벽
  if(!G.buildingAt._libst){const ob=G.buildingAt;const f=function(x,z,pad){const r=ob.apply(this,arguments);if(r)return r;
      if((pad||0)>0){if(inBedArea(x,z))return PSEUDO;return null;}
      try{if(window.Vehicles&&Vehicles.driving&&Vehicles.driving()&&inStair(x,z))return PSEUDO;}catch(_){}return null;};f._libst=1;G.buildingAt=f;}

  /* ── 정리: 계단, 벽, 화단 안의 남의 작은 인스턴스(덤불, 나무, 소품)를 숨김 ── */
  const FAR=MOBILE?450:700;const C0=at((tB+tEnd)/2,0);
  const ZERO=new T.Matrix4().makeScale(0,0,0),m4=new T.Matrix4(),box=new T.Box3(),swept=new WeakMap();let zeroed=0;
  const sweepIn=(x,z)=>{const [t,s]=ts(x,z);return t>=tB-0.6&&t<=tEnd+0.3&&Math.abs(s)<=HO+BEDW+0.4;};
  const sweep=()=>{try{let n=0;scene.traverse(o=>{if(!o.isInstancedMesh||MINESET.has(o)||!o.visible||!o.count)return;if(o.instanceMatrix.usage===T.DynamicDrawUsage)return;
      if(swept.get(o)===o.instanceMatrix.version)return;
      const g=o.geometry;if(!g)return;if(!g.boundingBox)g.computeBoundingBox();o.updateWorldMatrix(true,false);
      const mw=o.matrixWorld.elements,isId=mw[0]===1&&mw[5]===1&&mw[10]===1&&mw[12]===0&&mw[13]===0&&mw[14]===0,arr=o.instanceMatrix.array;let ch=false;
      for(let i=0;i<o.count;i++){const j=i*16;if(Math.abs(arr[j])+Math.abs(arr[j+5])+Math.abs(arr[j+10])<1e-6)continue;
        if(isId&&(Math.abs(arr[j+12]-C0[0])>70||Math.abs(arr[j+14]-C0[1])>70))continue;
        m4.fromArray(arr,j);if(!isId)m4.premultiply(o.matrixWorld);box.copy(g.boundingBox).applyMatrix4(m4);
        if(box.max.x-box.min.x>14||box.max.z-box.min.z>14||box.max.y-box.min.y>18)continue;const x=(box.min.x+box.max.x)/2,z=(box.min.z+box.max.z)/2;if(!sweepIn(x,z))continue;
        // 건물 붙이 소품(도서관 기둥 등)은 그대로
        let nearB=false;for(const p of NB){if(pip(x,z,p)||edgeDist(x,z,p)<1.2){nearB=true;break;}}if(nearB)continue;
        o.setMatrixAt(i,ZERO);ch=true;n++;}
      if(ch)o.instanceMatrix.needsUpdate=true;swept.set(o,o.instanceMatrix.version);});zeroed+=n;API.stats.zeroed=zeroed;}catch(e){console.warn("[LIBSTAIR] sweep",e);}};
  sweep();for(const ms of [3000,9000,20000,45000,90000])setTimeout(sweep,ms);

  /* ── 매 0.3초: 거리 숨김, Roads.surfaceH(현재 보행 기준)와 Roads.lift 감싸기 ── */
  const tick=()=>{try{const cp=G.camera.position;const near=Math.hypot(cp.x-C0[0],cp.z-C0[1])<FAR;for(const o of MINE)o.visible=near;
      if(!API.surfaceHooked&&window.Roads&&Roads.surfaceH&&!Roads.surfaceH._libst){
        const os=Roads.surfaceH;const sf=(x,z)=>{const y=walkY(x,z);return y!=null?y:os(x,z);};sf._libst=1;
        Roads.surfaceH=sf;API.surfaceHooked=true;}
      if(!API.liftHooked&&window.Roads&&Roads.lift&&!Roads.lift._libst){
        const ol=Roads.lift;const lf=(x,z)=>{const y=walkY(x,z);return y!=null?y-hAt0(x,z):ol(x,z);};lf._libst=1;
        Roads.lift=lf;API.liftHooked=true;}
      API.stats.draws=near?MINE.length:0;}catch(e){console.warn("[LIBSTAIR] tick",e);}};
  setInterval(tick,300);tick();
  API.stats.tris=Math.round((ST.p.length+bedPath.p.length)/9+(patch?pIdx.length/3:0));API.stats.ms=Math.round(performance.now()-t0);
  API.ready=true;console.log("[LIBSTAIR]",JSON.stringify({prof:API.prof,stats:API.stats}));
}
(function wait(n){const G=window.__g;if(G&&G.B&&G.scene&&G.camera&&G.hAt&&G.buildingAt&&G.D&&(window.Roads?(Roads.ready||Roads.off||n>150):n>40)){try{run(G);}catch(e){console.warn("[LIBSTAIR]",e);API.error=String(e&&e.stack||e);API.ready=true;}}
  else if(n<1200)setTimeout(()=>wait(n+1),100);})(0);
})();
