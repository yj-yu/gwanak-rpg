/* 옥상 설비 놓기 (kit-roof.js) window.KitRoof
   항공사진을 눈으로 보고 적은 자리표(kit/roof-layout.json)대로 블렌더 옥상 부품(kit/roof.kit.gz)을 동마다 놓는다. 쉬는 틈 모듈(index.html data-idle).
   - 자리표 한 줄: [종류, x, z, 폭 w, 깊이 d, 높이 h, 방향 yaw, 덧붙임]. yaw 0 에서 폭은 동서, 깊이는 남북이고 위에서 볼 때 시계 방향(도).
     종류 하나가 부품 여럿으로 펼쳐진다(아래 PUT). y 줄은 게임 건물 지붕 높이를 재서 구운 값(b.ground 기준 m)이라 놓을 때 지붕을 다시 재지 않는다.
   - 캠퍼스 전체를 가까운 동부터 BuildQueue 로 조금씩 놓는다. 멀리서 내려다보는 옥상에도 설비가 있다. 자리는 해시로 정해져 새로고침해도 같다.
   - 가까이(285m) 가면 campus-dressing.js 가 그 동 지붕 높이를 한 번 재면서 KitRoof.near(동, 건물, 높이 칸) 를 부른다. 그때 높이가 달라졌으면 맞추고,
     방수 도막 이음, 누름 콘크리트 줄눈, 고인 물 자국, 루프 드레인 같은 바닥 표정을 깐다.
   - 전용 건물 모듈은 RoofKit.own(동) 이 참이면 자기 옥상 상자를 그리지 않는다(buildings.js 에 정의). kit 를 못 받으면 여기서 단순한 상자로 대신 그린다.
   - 건물이 부서지면 같이 사라진다. ?kitroof=0 이면 아무것도 하지 않고 옛 옥상 상자를 그린다. 점검 tests/kit-rooftest.js, 만드는 도구 tools/blender/kit/roof.py */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search),RK=window.RoofKit;
const API=window.KitRoof={off:!T||!!window.__bare||!RK||!RK.on,ready:false,stats:{roofs:0,items:0,parts:0},roofs:new Map(),owns:()=>false,base:()=>null,near:function*(){},mark:()=>{}};
if(API.off){API.ready=true;return;}
const V=(/[?&]v=([^&#]+)/.exec(document.currentScript?.src||"")||[])[1],ver=V?"?v="+V:"",ST=API.stats,RAD=Math.PI/180;
const hash=(x,z,k)=>{let h=Math.imul(Math.round(x*20)|0,374761393)^Math.imul(Math.round(z*20)|0,668265263)^Math.imul(k|0,2147483629);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const num=c=>parseInt(c.slice(1),16);
const WALL={w:"#e6e4dc",g:"#b7b8b4",c:"#d3c8b2",b:"#a4644b",k:"#5f666a",m:"#b4bcbf",d:"#8d9391"};
const BASE=API.BASE={green:"#86a290",deep:"#5d9a80",grey:"#b3b5b4",dark:"#6d7474",white:"#e6e6e2",ivory:"#d9d2c1",gravel:"#a8a59b",brown:"#a88670",metal:"#b9c1c6"};/* campus-dressing.js ROOFCOL 과 같게 */

/* 자리표에 드문 부품은 kit/roof-more.kit.gz 로 따로 묶었다. 쓰는 동이 있을 때만 받는다 */
const MORE=new Set(["chiller","solar-thermal","met-box","cell","planter"]),MOREK=new Set(["chl","st","met","cell","plant"]);
/* 가늘거나 작은 부품은 1~2화소로 줄어드는 거리에서 그만 그린다(m). 나머지는 kit.js 가 크기로 정한다 */
const FAR={stand:200,tray:260,pipes:260,"pv-frame":240,"roof-door":340,louver:360,ladder:260,hatch:320,"vent-pipe":170,"vent-mushroom":360,"vent-turbine":360,pad:440,rail:360,"lightning-rod":420};
/* ───────── 종류마다 부품으로 펼치기. f: 자리(가운데와 방향), p(부품, u, v, 높이, 돌림, 덧붙임) 로 놓는다 ───────── */
function frame(R,x,z,yaw,y){const a=yaw*RAD,c=Math.cos(a),s=Math.sin(a);let k=0;const f={x,y,z,c,s,ry:-a,R,yaw,
  at:(u,v)=>[x+u*c-v*s,z+u*s+v*c],
  r:n=>hash(x+n*.37,z-n*.53,n+7),
  p(id,u,v,dy=0,turn=0,o={}){const X=x+u*c-v*s,Z=z+u*s+v*c,n=++k,j=hash(X,Z,n);
    (MORE.has(id)?R.m||(R.m=Kit.batch("roof-more")):R.b).put(id,X,f.y+dy,Z,{yaw:-a+turn+(o.fix?0:(j-.5)*.03),age:.18+.55*hash(Z,X,n),far:FAR[id],...o});R.n++;}};return f;}
const units=(len,pitch)=>Math.max(1,Math.floor(len/pitch+.35));
function split(len,max){const n=Math.max(1,Math.ceil(len/max-.05));return Array.from({length:n},(_,i)=>[(i+.5)/n*len-len/2,len/n]);}
const _q=new T.Quaternion(),_e=new T.Euler();
const lean=(f,rx,turn=0)=>{_e.set(rx,f.ry+turn,0,"YXZ");_q.setFromEuler(_e);return [_q.x,_q.y,_q.z,_q.w];};
const PUT={
  /* 실외기 묶음. h 1.55 이상은 위로 부는 큰 것, 1.1 이상은 팬 둘, 그 밑은 팬 하나 */
  acs(f,w,d,h,o={}){const top=h>=1.55,id=top?(w>3.6&&f.r(1)<.7?"ac-top2":"ac-top1"):h>=1.1?"ac-side2":"ac-side1",pu=top?(id==="ac-top2"?1.46:1.08):1.18,dv=top?.765:.34,pv=top?1.75:1.12;
    const nu=units(w,pu),nv=o.r||Math.max(1,Math.floor((d-dv)/pv+1.25)),pd=o.r>1?Math.max(dv+.35,(d-dv)/(o.r-1)):pv,W=nu*pu,D=(nv-1)*pd+dv;
    if(pd>2.2)for(let j=0;j<nv;j++)f.p("pad",0,(j-(nv-1)/2)*pd,0,0,{size:[W+.10,.10,dv+.34],fix:1});else f.p("pad",0,0,0,0,{size:[W+.10,.10,D+.34],fix:1});
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)f.p(id,(i-(nu-1)/2)*pu,(j-(nv-1)/2)*pd,.10,nv>1&&j%2||nv===1&&f.r(2)<.35?Math.PI:0);
    if(nu>2)for(let j=0;j<nv;j+=2){const v=nv>1?Math.min(D/2+.32,(j-(nv-1)/2)*pd+dv/2+.42):-dv/2-.42;for(const [u,l] of split(W,5))f.p("tray",u,v,.05,0,{size:[l,1,1],fix:1});}},
  /* 냉각탑과 칠러, 공조기 */
  ct(f,w,d){const n=units(w,3.3),s=Math.min(1.35,Math.max(.62,d/2.75));f.p("pad",0,0,0,0,{size:[n*3.3*s,.14,3.0*s],fix:1});for(let i=0;i<n;i++)f.p("ctower",(i-(n-1)/2)*3.3*s,0,.14,0,{s});
    for(const [u,l] of split(n*3.3*s,6))f.p("pipes",u,2.1*s,.12,0,{size:[l,1,1],fix:1});},
  ctr(f,w,d){const s=Math.min(1.7,Math.max(.6,d/2.4)),n=units(w,2.7*s);for(let i=0;i<n;i++)f.p("ctower-round",(i-(n-1)/2)*2.7*s,0,0,f.r(i)*6,{s});},
  chl(f,w,d){const n=units(d,2.9),s=Math.min(1.5,Math.max(.6,w/4.5));f.p("pad",0,0,0,0,{size:[w+.3,.14,n*2.9-.3],fix:1});for(let j=0;j<n;j++)f.p("chiller",0,(j-(n-1)/2)*2.9,.14,0,{s:[s,1,1]});},
  ahu(f,w,d,h){const n=units(w,5.2);for(let i=0;i<n;i++)f.p("ahu",(i-(n-1)/2)*w/n,0,0,0,{s:[w/n/4.1,h/2.05,d/1.75]});},
  /* 실험실 배기: 송풍기 달린 굴뚝을 줄지어, 사이에 곧은 관을 섞는다 */
  stk(f,w,d,h,o){const n=o||Math.max(1,Math.round(w*d/3.6)),nv=Math.max(1,Math.min(n,Math.round(Math.sqrt(n*d/w)))),nu=Math.ceil(n/nv),C=[0xf2f2ee,0xe2e4e2,0xc4c9ca,0xeae6d8];let k=0;
    for(let j=0;j<nv;j++)for(let i=0;i<nu&&k<n;i++,k++){const u=((i+.5)/nu-.5)*w,v=((j+.5)/nv-.5)*d,q=f.r(k+3),c=C[Math.floor(f.r(j+40)*4)];
      if(q<.72)f.p("stack",u,v,0,0,{s:[1,Math.max(.7,h/3.42)*(.94+.12*f.r(k+60)),1],c});else f.p("stack-pipe",u,v,0,0,{size:[.4,Math.max(1.6,h*(.7+.3*f.r(k+60))),1],c});}},
  sp(f,w,d,h,o){const n=o||1;for(let i=0;i<n;i++)f.p("stack-pipe",((i+.5)/n-.5)*w,0,0,0,{size:[.4,h,1],s:undefined,c:0xdfe2e0});},
  /* 덕트: 2.4m 마디, 이음매마다 받침, 한쪽 끝은 바닥으로 꺾인다 */
  duct(f,w,d,h){const y=.36,S=split(w,2.4),L=S[0][1];for(const [u] of S)f.p("duct",u,0,y,0,{size:[L,h,d],fix:1});
    for(let i=0;i<=S.length;i++){const u=-w/2+i*L;f.p("stand",Math.max(-w/2+.15,Math.min(w/2-.15,u)),0,0,Math.PI/2,{size:[d+.22,y,1],fix:1});}
    const e=f.r(1)<.5?1:-1;f.p("duct-drop",e*(w/2+.70*h/.6*.98),0,0,e>0?-Math.PI/2:Math.PI/2,{s:[d/.7,h/.6*.9+.1,h/.6],fix:1});},
  pipe(f,w){for(const [u,l] of split(w,6))f.p("pipes",u,0,.30,0,{size:[l,1,1],fix:1});const n=Math.max(1,Math.round(w/2.2));for(let i=0;i<=n;i++)f.p("stand",(i/n-.5)*(w-.3),0,0,Math.PI/2,{size:[.95,.30,1],fix:1});},
  tray(f,w){for(const [u,l] of split(w,5))f.p("tray",u,0,.12,0,{size:[l,1,1],fix:1});},
  /* 환기 */
  mush(f,w,d,h,o){grid(f,w,d,o,(u,v,k)=>f.p("vent-mushroom",u,v,0,0,{s:.85+.35*f.r(k)}));},
  turb(f,w,d,h,o){grid(f,w,d,o,(u,v,k)=>f.p("vent-turbine",u,v,0,f.r(k)*6));},
  vp(f,w,d,h,o){grid(f,w,d,o,(u,v,k)=>f.p("vent-pipe",u,v,0,f.r(k)*6));},
  kv(f,w,d,h){f.p("kitchen-vent",0,0,0,0,{s:Math.max(.7,Math.min(1.5,h/3.1))});},
  /* 물 */
  tank(f,w,d,h){f.p("tank-sts",0,0,0,0,{s:[w/4.08,h/2.6,d/3.08]});},
  cyl(f,w,d,h,o){f.p("tank-cyl",0,0,0,0,{s:[w/1.9,h/2.2,w/1.9],c:num({b:"#4d8fcb",y:"#d9b24a",w:"#dfe3e1"}[o]||"#dfe3e1")});},
  /* 태양광: r 줄 수, t 기울기(도), hi 높인 구조물 높이, 앞은 +v */
  pv(f,w,d,h,o={}){const r=o.r||Math.max(1,Math.round(d/3.2)),t=(o.t??(o.hi?8:15))*RAD,pitch=d/r,land=pitch<2.15,ml=land?1.15:2.30,mw=land?2.30:1.15,k=Math.max(1,Math.floor((pitch-(r>1?.25:0))/(ml*Math.cos(t))+.12)),n=Math.max(1,Math.floor(w/mw+.1)),W=n*mw,L=k*ml,base=o.hi||.33,flip=o.f?Math.PI:0,sg=o.f?-1:1,rx=lean(f,t,flip),qx=land?(()=>{const q=new T.Quaternion(...rx);q.multiply(new T.Quaternion(0,Math.SQRT1_2,0,Math.SQRT1_2));return [q.x,q.y,q.z,q.w];})():rx;
    for(let j=0;j<r;j++){const v0=((j+.5)/r-.5)*d,y0=base+L/2*Math.sin(t)+.04;
      for(let m=0;m<k;m++){const s=(m-(k-1)/2)*ml;for(let i=0;i<n;i++)f.p("pv",(i-(n-1)/2)*mw,v0+sg*s*Math.cos(t),y0-s*Math.sin(t),0,{q:qx,seed:Math.floor(f.r(j*7+m)*255)});}
      if(!o.hi&&k===1&&!land)for(let i=0;i<=n;i+=2)f.p("pv-frame",Math.max(-W/2+.2,Math.min(W/2-.2,(i-n/2)*mw)),v0,0,flip,{fix:1});
      else{const m=Math.max(1,Math.round(W/3.6)),e=(L/2-.35)*Math.cos(t),dy=(L/2-.35)*Math.sin(t);for(let i=0;i<m;i++)for(const q of [-1,1])f.p("stand",((i+.5)/m-.5)*W,v0+sg*q*e,0,0,{size:[W/m-.2,Math.max(.12,y0-q*dy-.05),1],fix:1});}}},
  /* 지붕면에 붙인 태양광. 기운 지붕은 구운 기울기(gu, gv)를 따른다 */
  pvf(f,w,d,h,o,g){const nu=Math.max(1,Math.floor(w/1.16)),nv=Math.max(1,Math.floor(d/2.33)),tu=Math.atan(g?g[1]:0),tv=Math.atan(g?g[2]:0);
    _q.setFromEuler(new T.Euler(0,f.ry,0)).multiply(new T.Quaternion().setFromEuler(new T.Euler(-tv,0,tu)));const q=[_q.x,_q.y,_q.z,_q.w];
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const u=(i-(nu-1)/2)*1.16*Math.cos(tu),v=(j-(nv-1)/2)*2.33*Math.cos(tv);f.p("pv",u,v,.12+(g?g[1]*u+g[2]*v:0),0,{q});}},
  st(f,w,d){const n=units(w,2.4);for(let i=0;i<n;i++)f.p("solar-thermal",(i-(n-1)/2)*2.4,0,0,0);},
  /* 옥탑: o 글자 하나는 벽 색, 문이 나는 쪽은 f(0 앞 1 오른쪽 2 뒤 3 왼쪽) */
  house(f,w,d,h,o={}){f.p("house",0,0,0,0,{size:[w,h,d],c:num(WALL[o.c||"w"]),fix:1});const top=o.top===undefined?f.R.top:num(o.top);if(top!=null)f.p("seam",0,0,h+.045,0,{size:[w-.1,1,(d-.1)/.1],c:top,fix:1,far:700});
    const side=o.f??0,A=[[0,1,d/2,w],[1,0,w/2,d],[0,-1,d/2,w],[-1,0,w/2,d]],wall=(i,q,id,dy,opt)=>{const [a,b,e,l]=A[(i+4)%4],t=[0,Math.PI/2,Math.PI,-Math.PI/2][(i+4)%4],s=q*l;f.p(id,a*e+(b?s*b:0),b*e-(a?s*a:0),dy,t,{fix:1,...opt});};
    if(h>=2.15&&!o.nd)wall(side,w>3&&d>3?-.22:0,"roof-door",0,{c:[0x6d7f86,0x8b8f8c,0x7d6f5c][Math.floor(f.r(4)*3)]});
    if(h>=1.7&&Math.min(w,d)>3){const l=[1,3][Math.floor(f.r(5)*2)],L=A[(side+l)%4][3];wall(side+l,.1,"louver",h*.42,{size:[Math.min(2.4,L*.4),Math.min(1.1,h*.36),1],c:0xc9cdcc});}
    if(h>=2.3&&w*d>16)wall(side+2,.32,"ladder",0,{size:[.6,h,1]});if(w*d>30&&!o.nv)f.p("vent-mushroom",(f.r(6)-.5)*w*.5,(f.r(7)-.5)*d*.4,h+.01);if(w*d>60&&!o.nv)f.p("hatch",-w*.28,d*.12,h+.01);},
  /* 한 단 높은 지붕(복도 위 높은 단, 층 단차): 벽과 바닥색 지붕 */
  rise(f,w,d,h,o={}){f.p("house",0,0,0,0,{size:[w,h,d],c:num(WALL[o.c||"w"]),fix:1});const top=o.top?num(o.top):f.R.top;if(top!=null)f.p("seam",0,0,h+.045,0,{size:[w-.1,1,(d-.1)/.1],c:top,fix:1,far:700});},
  scr(f,w,d,h,o={}){const c=num(WALL[o.c||"m"]);for(const [l,e,t,ax] of [[w,d/2,0,0],[d,w/2,Math.PI/2,1],[w,-d/2,Math.PI,0],[d,-w/2,-Math.PI/2,1]])for(const [q,s] of split(l,2.6))f.p("louver",ax?e:q,ax?q:e,0,t,{size:[s,h,1],c,fix:1});},
  /* 콘크리트 살: n 개가 폭을 따라 늘어선다. lat 은 가로세로 격자(옥상 퍼걸러) */
  beams(f,w,d,h,o={}){const n=o.n||Math.max(1,Math.round(w/2)),c=num(WALL[o.c||"w"]);for(let i=0;i<n;i++)f.p("cap-conc",n>1?((i+.5)/n-.5)*w:0,0,Math.max(0,o.y||0),Math.PI/2,{size:[d,Math.max(2,h*10),1],c,fix:1});},
  lat(f,w,d,h,o={}){const y=o.y||2.4,c=num(WALL[o.c||"w"]),n=o.n||4,m=o.m||4,t=Math.max(2.5,h*7);for(let i=0;i<n;i++)f.p("cap-conc",((i+.5)/n-.5)*w,0,y,Math.PI/2,{size:[d,t,.9],c,fix:1});for(let j=0;j<m;j++)f.p("cap-conc",0,((j+.5)/m-.5)*d,y,0,{size:[w,t,.9],c,fix:1});
    for(const i of [-1,1])for(const [q] of split(d,7))f.p("pad",i*(w/2-.25),q,0,0,{size:[.34,y,.34],fix:1});},
  hatch(f){f.p("hatch",0,0);},lad(f,w,d,h){f.p("ladder",0,0,0,0,{size:[.6,h,1],fix:1});},
  sky(f,w,d,h){const r=d>w,L=r?d:w,D=r?w:d;for(const [u,l] of split(L,6))f.p("skylight",r?0:u,r?u:0,0,r?Math.PI/2:0,{size:[l,Math.max(.45,h),D],fix:1});},
  /* 유리 평천창, 다른 색 바닥, 데크: 얇은 판 하나. 5cm 띄우고 700m 에서 끊어 먼 데서 바닥과 깜빡이지 않게 한다 */
  plate(f,w,d,h,o){f.p("seam",0,0,(h||0)+.05,0,{size:[w,1,d/.1],c:num(BASE[o]||o||"#8a8f8d"),fix:1,far:700});},
  pad(f,w,d,h){f.p("pad",0,0,0,0,{size:[w,h,d],fix:1});},
  plant(f,w,d,h){for(const [u,l] of split(w,3))f.p("planter",u,0,0,0,{size:[l-.05,h,d],fix:1});},
  rail(f,w,d,h,o){const c=num(WALL[o||"m"]),line=(l,U,VV,t)=>{for(const [q,s] of split(l,2.5))f.p("rail",U+(t?0:q),VV+(t?q:0),0,t?Math.PI/2:0,{size:[s,1,1],c,fix:1});};if(d<.3)line(w,0,0,0);else{line(w,0,d/2,0);line(w,0,-d/2,0);line(d,w/2,0,1);line(d,-w/2,0,1);}},
  rod(f){f.p("lightning-rod",0,0,0,f.r(1)*6);},mast(f,w,d,h){f.p("mast",0,0,0,f.r(1)*6,{s:h?Math.max(.6,Math.min(2.2,h/5)):1});},dish(f,w){f.p("dish",0,0,0,0,{s:w?w/1.8:1});},
  cell(f,w,d,h,o){const n=o||units(w,1.7);for(let i=0;i<n;i++)f.p("cell",((i+.5)/n-.5)*w,0,0,(i%3-1)*.35);},
  beacon(f){f.p("beacon",0,0,0,f.r(1)*6);},vane(f){f.p("vane",0,0,0,f.r(1)*6);},met(f){f.p("met-box",0,0,0,Math.PI);}};
function grid(f,w,d,o,fn){const n=o||Math.max(1,Math.round(w*d/5)),nv=Math.max(1,Math.min(n,Math.round(Math.sqrt(n*d/Math.max(.1,w))))),nu=Math.ceil(n/nv);let k=0;for(let j=0;j<nv;j++)for(let i=0;i<nu&&k<n;i++,k++)fn(((i+.5)/nu-.5)*w,((j+.5)/nv-.5)*d,k+1);}
API.kinds=Object.keys(PUT);

/* ───────── 동 하나 놓기 ───────── */
let LAY=null,G=null,kit=null,box=null;
const byDong=d=>d[0]==="@"?G.B?.find(b=>b.i===+d.slice(1)):G.BYDONG?.get(d);// "@203" 은 동 번호 없는 건물(campus.json 의 b 순서)
function* build(d){
  const J=LAY.roofs[d],b=byDong(d);if(!J||!b||API.roofs.has(d))return;
  const R={d,b0:b,b:kit?Kit.batch("roof"):box,n:0,at:[],top:J.base?num(BASE[J.base]||J.base):null,g:b.ground,floor:null};API.roofs.set(d,R);
  for(let i=0;i<J.items.length;i++){const q=J.items[i],[t,x,z,w,dd,h,yaw,o]=q,y=J.y?.[i],fn=PUT[t];if(!fn||y==null)continue;const g=Array.isArray(y)?y:null,Y=b.ground+(g?g[0]:y)+.03,n0=R.b.n;
    if(kit)fn(frame(R,x,z,yaw||0,Y),w||1,dd||1,h||1,o??undefined,g);else plain(t,x,z,w||1,dd||1,h||1,yaw||0,Y);
    R.at.push([i,n0,R.b.n,Y]);ST.items++;yield;}
  if(kit)veils(R);API.stale=true;
  R.b.done();R.m?.done();ST.roofs++;ST.parts+=R.n;if(b.collapsed)R.b.show(false),R.m?.show(false),R.gone=true;
}
/* ───────── 밑에서 안 보이는 것 쉬기 ─────────
   길에서 올려다보면 난간 뒤의 낮은 설비는 보이지 않는다. 항목마다 가리는 턱 높이(지붕 + 난간 p), 지붕 끝에서 물러난 거리 s, 턱 위로 솟은 높이 r 를 두고,
   눈이 턱보다 낮고 시선이 턱에 걸리는 동안은 그리기 목록에서 뺀다. 높은 데로 올라가면 바로 되돌아온다. p, s 는 지붕을 재서 자리표에 구운 값.
   턱보다 낮은 것(low)은 높이마다 한 묶음, 솟은 것(tall)은 항목마다 한 묶음. 70ms 마다 넷 중 하나씩 보고, 눈이 움직이지 않았으면 쉰다 */
const veils=R=>{R.low=new Map();R.tall=[];R.hi=-1e9;const J=LAY.roofs[R.d];for(const [i,a,e,Y] of R.at)veil(R,R.b.ids,a,e,Y-.03+(J.p?.[i]??0),J.s?.[i]??.5);};
function veil(R,ids,a,e,y0,s){const f=Kit.families.roof,g=f.rows,B=f.ball,hi=[],lo=[];let top=y0,x=0,z=0,q=0;
  for(let k=a;k<e;k++){const j=ids[k],o=j*12,P=f.parts[f.part[j]],t=Math.abs(g[o+4])+Math.abs(g[o+6])>.01?B[j*4+1]+B[j*4+3]*.7:g[o+1]+(P.mode>1?g[o+9]+.12:P.box[4]*g[o+9]);if(t-y0<.04)lo.push(j);else{hi.push(j);top=Math.max(top,t);x+=B[j*4];z+=B[j*4+2];}}
  if(lo.length){const m=Math.round(y0),l=R.low.get(m);if(l){l.y=Math.min(l.y,y0);l.ids.push(...lo);if(l.off)for(const j of lo){f.on[j]=0;l.off.push(j);}}else R.low.set(m,{y:y0,r:0,ids:lo,off:null});}
  if(hi.length){x/=hi.length;z/=hi.length;for(const j of hi)q=Math.max(q,Math.hypot(B[j*4]-x,B[j*4+2]-z)+B[j*4+3]);R.tall.push({y:y0,r:top-y0,s,x,z,q:q+2,ids:hi,off:null});}
  if(y0>R.hi)R.hi=y0;}
function sight(R,ex,ey,ez,f){let ch=0;const all=ey>=R.hi;if(all&&!R.hid)return 0;R.hid=!all;
  const set=(g,v)=>{if(v===!g.off)return;ch=1;if(v){for(const j of g.off)f.on[j]=1;g.off=null;}else{g.off=g.ids.filter(j=>f.on[j]);for(const j of g.off)f.on[j]=0;}};
  for(const g of R.low.values())set(g,ey>=g.y);
  for(const g of R.tall){const dy=g.y-ey;set(g,dy<=0||(Math.hypot(g.x-ex,g.z-ez)+g.q-g.s)*g.r*1.15>g.s*dy);}
  return ch;}
/* 항목 하나를 dy 만큼 올리거나 내린다 */
function raise(R,at,dy){
  const f=Kit.families.roof;
  for(let k=at[1];k<at[2];k++){
    const j=R.b.ids[k];
    f.rows[j*12+1]+=dy;
    const y=f.ball[j*4+1]+=dy,r=f.ball[j*4+3],c=f.cells.get(f.home[j]);
    if(c){
      const box=c.box;
      if(box){box[1]=Math.min(box[1],y-r);box[4]=Math.max(box[4],y+r);}
      else{c.lo[1]=Math.min(c.lo[1],y-r);c.hi[1]=Math.max(c.hi[1],y+r);}
    }
    f.dirty.push(j);
  }
  at[3]+=dy;f.stamp++;
}
/* 숨긴 것을 모두 되돌린다 */
function show(R){const f=Kit.families.roof;for(const g of [...R.low?.values()||[],...R.tall||[]])if(g.off){for(const j of g.off)f.on[j]=1;g.off=null;}R.hid=true;f.stamp++;}
let turn=0;const last=[1e9,0,0];
API.sight=full=>{const c=G.camera.matrixWorld.elements,f=Kit.families.roof;let ch=0,i=0;if(!full&&turn===0){if(Math.hypot(c[12]-last[0],c[13]-last[1],c[14]-last[2])<.5&&!API.stale)return;last[0]=c[12];last[1]=c[13];last[2]=c[14];API.stale=false;}
  for(const R of API.roofs.values())if((full||i++%4===turn)&&R.tall&&!R.gone)ch|=sight(R,c[12],c[13],c[14],f);turn=(turn+1)%4;if(ch)f.stamp++;};
/* kit 를 못 받았을 때: 옛 상자 모양을 인스턴스 하나로 */
function plain(t,x,z,w,d,h,yaw,y){if(/^(vp|tray|pipe|plate|rail|hatch|rod|lad)$/.test(t))return;const c={house:"#e2dfd6",rise:"#d8d6ce",pv:"#24344b",pvf:"#24344b",sky:"#6f8a99",tank:"#c6cfd1",duct:"#bcc2c5",acs:"#dcdcd6"}[t]||"#c9ccca";box.list.push([x,y,z,w,Math.max(.3,h),d,-yaw*RAD,c]);}
function boxes(){const l=box.list;if(!l.length)return;const g=new T.BoxGeometry(1,1,1);g.translate(0,.5,0);const m=new T.InstancedMesh(g,new T.MeshLambertMaterial(),l.length),o=new T.Object3D(),c=new T.Color();
  l.forEach((r,i)=>{o.position.set(r[0],r[1],r[2]);o.rotation.set(0,r[6],0);o.scale.set(r[3],r[4],r[5]);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.set(r[7]));});m.name="kit-roof-plain";m.userData.__pfDone=1;m.castShadow=true;m.receiveShadow=true;m.raycast=()=>{};G.scene.add(m);}

/* ───────── 가까이 갔을 때: 높이 맞추기와 바닥 표정 ─────────
   g 는 campus-dressing 의 0.5m 높이 칸 {c,s,cx,cz,u0,v0,nu,nv,mask,H,levels,occ}, levelOf(g,k) 는 그 칸의 평평한 지붕 면 */
API.near=function*(d,b,g,levelOf){
  const R=API.roofs.get(d),J=LAY?.roofs[d];if(!R||!kit||R.floor)return;const RS=.5,cell=(x,z)=>{const u=(x-g.cx)*g.c+(z-g.cz)*g.s,v=-(x-g.cx)*g.s+(z-g.cz)*g.c,i=Math.floor((u-g.u0)/RS),j=Math.floor((v-g.v0)/RS);return i<0||j<0||i>=g.nu||j>=g.nv?-1:j*g.nu+i;};
  // 구운 높이와 지금 지붕이 다르면 (건물 모듈이 바뀐 경우) 그 항목만 올리거나 내린다
  let fixed=0;const f=Kit.families.roof,moved=[],lift=(at,dy)=>{raise(R,at,dy);fixed++;};
  for(const at of R.at){const [i,,,Y]=at,q=J.items[i];if(Array.isArray(J.y[i])||J.on?.includes(i))continue;let lv=null,dd=9;for(const [ox,oz] of [[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]]){const k=cell(q[1]+ox,q[2]+oz),l=k>=0?levelOf(g,k):null;if(l&&Math.abs(l.y+.03-Y)<dd){dd=Math.abs(l.y+.03-Y);lv=l.y+.03;}}
    if(lv!=null&&dd>.12&&dd<9){if(q[0]==="house"||q[0]==="rise")moved.push([q,lv-Y]);lift(at,lv-Y);}}
  if(moved.length)for(const at of R.at)if(J.on?.includes(at[0])){const p=J.items[at[0]],m=moved.find(([q])=>{const a=(q[6]||0)*RAD,x=p[1]-q[1],z=p[2]-q[2];return Math.abs(x*Math.cos(a)+z*Math.sin(a))<q[3]/2&&Math.abs(z*Math.cos(a)-x*Math.sin(a))<q[4]/2;});if(m)lift(at,m[1]);}
  if(fixed){ST.fixed=(ST.fixed||0)+fixed;show(R);veils(R);API.stale=true;}yield;
  // 바닥 표정
  const F=R.floor=Kit.batch("roof"),kind=J.floor||({green:"coat",deep:"coat",grey:"joint",white:"coat",ivory:"joint",gravel:"none",brown:"joint",metal:"none",dark:"coat"}[J.base]||"joint"),bc=new T.Color(BASE[J.base]||J.base||"#a9aca9");if(R.gone)return;
  const tone=k=>{const c=bc.clone();c.r*=k;c.g*=k;c.b*=k;return c.getHex();},pos=(u,v)=>[g.cx+u*g.c-v*g.s,g.cz+u*g.s+v*g.c],yaw=-Math.atan2(g.s,g.c);
  const lvl=(i,j)=>i<1||j<1||i>=g.nu-1||j>=g.nv-1||g.occ[j*g.nu+i]?null:levelOf(g,j*g.nu+i);let n=0;
  if(kind!=="none"){const step=kind==="coat"?5:6,wd=kind==="coat"?.7:.35,col=tone(kind==="coat"?.86:.62);// 칸 수(0.5m)
    for(const ax of [0,1])for(let a=3+(hash(b.c[0],b.c[1],ax)*step|0);a<(ax?g.nv:g.nu)-2;a+=ax?step*2:step){let s=-1,l=null;const N=ax?g.nu:g.nv;
      for(let q=0;q<=N;q++){const t=q<N?(ax?lvl(q,a):lvl(a,q)):null;if(t!==l){if(l&&q-s>5&&n<260){const m=(s+q)/2,len=(q-s)*RS-.25,p=ax?pos(g.u0+m*RS,g.v0+(a+.5)*RS):pos(g.u0+(a+.5)*RS,g.v0+m*RS);F.put("seam",p[0],l.y+.034,p[1],{yaw:yaw+(ax?0:Math.PI/2),size:[len,1,wd],c:col,far:140,age:.3});n++;}s=q;l=t;}}yield;}}
  // 물 자국과 드레인: 난간 밑 구석 쪽에 모인다. 자국이 지붕 끝이나 설비 밑으로 삐져나가지 않게 둘레 여덟 점을 본다
  let st=0,dr=0;const A=g.nu*g.nv,fits=(u,v,l,w,h,t)=>{for(let k=0;k<8;k++){const a=k*Math.PI/4,x=Math.cos(a)*w,z=Math.sin(a)*h,X=u+x*Math.cos(t)-z*Math.sin(t),Z=v+x*Math.sin(t)+z*Math.cos(t);if(lvl(Math.floor((X-g.u0)/RS),Math.floor((Z-g.v0)/RS))!==l)return false;}return true;},
    stain=(u,v,l,q,sx,sz,c,far)=>{const t=q*7;if(!fits(u,v,l,1.3*sx,1.0*sz,t))return false;const p=pos(u,v);F.put("stain",p[0],l.y+.033,p[1],{yaw:yaw-t,s:[sx,1,sz],c,far,age:.1});return true;};
  for(let t=0;t<900&&(st<14||dr<7);t++){if(t%120===119)yield;const i=2+Math.floor(hash(b.c[0],b.c[1],t+90)*(g.nu-4)),j=2+Math.floor(hash(b.c[1],b.c[0],t+91)*(g.nv-4)),l=lvl(i,j);if(!l)continue;
    let ex=0,ez=0,open=true;for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){if(lvl(i+x,j+y)!==l)open=false;if(lvl(i+2*x,j+2*y)!==l){ex+=x;ez+=y;}}if(!open)continue;const u=g.u0+(i+.5)*RS,v=g.v0+(j+.5)*RS,p=pos(u,v),q=hash(p[0],p[1],5);
    if((ex||ez)&&dr<7&&q<.5){F.put("drain",p[0],l.y+.036,p[1],{yaw:q*6,far:90});const k=.55+q*.5;stain(u-ex*k*.75,v-ez*k*.75,l,q,k,k,tone(.88),160);dr++;}
    else if(!ex&&!ez&&st<14&&kind!=="none"&&A>400&&stain(u,v,l,q,.6+q*.9,.8+q*1.1,tone(.95+.035*q),170))st++;}
  yield;
  for(let k=0;k<F.n;k++)veil(R,F.ids,k,k+1,f.rows[F.ids[k]*12+1]+.2,.3);R.hid=API.stale=true;// 바닥에 붙은 것은 눈이 지붕보다 높을 때만
  F.done();ST.floor=(ST.floor||0)+F.n;
};
/* 옥상 정원이 설비 밑에 심기지 않게 칸을 막는다 */
API.mark=(d,g)=>{const J=LAY?.roofs[d];if(!J)return;const RS=.5;for(const [t,x,z,w,dd,,yaw] of J.items){if(t==="plate"||t==="rail")continue;const a=(yaw||0)*RAD,c=Math.cos(a),s=Math.sin(a),W=(w||1)/2+.2,D=(dd||1)/2+.2;
  for(let p=-W;p<=W+.01;p+=.4)for(let q=-D;q<=D+.01;q+=.4){const X=x+p*c-q*s,Z=z+p*s+q*c,u=(X-g.cx)*g.c+(Z-g.cz)*g.s,v=-(X-g.cx)*g.s+(Z-g.cz)*g.c,i=Math.floor((u-g.u0)/RS),j=Math.floor((v-g.v0)/RS);if(i>=0&&j>=0&&i<g.nu&&j<g.nv)g.occ[j*g.nu+i]=1;}}};
API.owns=d=>!!LAY?.roofs[d];API.floor=d=>LAY?.roofs[d]?.f||null;API.list=()=>Object.keys(LAY?.roofs||{}).map(d=>[d,byDong(d)]).filter(q=>q[1]);API.base=d=>LAY?.roofs[d]?.base||null;API.garden=d=>LAY?.roofs[d]?.garden||null;

/* ───────── 시작 ───────── */
function* all(){const p=G.camera?.position||{x:0,z:0},L=Object.keys(LAY.roofs).filter(d=>byDong(d)).sort((a,b)=>{const q=d=>{const c=byDong(d).c;return Math.hypot(c[0]-p.x,c[1]-p.z);};return q(a)-q(b);});
  // The campus layout averages ten parts per item. Leave some space
  // for the first nearby drains and seams. This is a hint, never a cap.
  if(kit&&!kit.n)kit.reserve?.(12*L.reduce((s,d)=>s+LAY.roofs[d].items.length,0));
  for(const d of L){try{yield* build(d);}catch(e){console.warn("[kit-roof]",d,e);ST.error=String(e&&e.stack||e);}yield;}}
async function start(){
  G=window.__g;const [f,J]=await Promise.all([window.Kit&&!Kit.off?Kit.load("roof"):null,fetch("kit/roof-layout.json"+ver).then(r=>r.ok?r.json():null).catch(()=>null)]);
  if(!J){API.ready=true;ST.error="layout";return;}LAY=J;kit=f;if(kit&&Object.values(J.roofs).some(r=>r.items.some(q=>MOREK.has(q[0]))))await Kit.load("roof-more");if(!kit)box={list:[],ids:[],n:0,put(){},done(){},show(){}};
  await new Promise(ok=>{const s=all(),adv=dl=>{do{if(s.next().done){ok();return true;}}while(performance.now()<dl);return false;};if(window.BuildQueue?.slices)BuildQueue.slices("KIT-roof",adv);else adv(Infinity);});
  if(!kit)boxes();API.ready=true;
  setInterval(()=>{for(const R of API.roofs.values()){const dy=R.b0.ground-R.g;if(kit&&Math.abs(dy)>.03){R.g+=dy;show(R);for(const at of R.at)raise(R,at,dy);veils(R);API.stale=true;}// 건물 모듈이 늦게 바닥 높이를 정하면 따라간다
    const g=!!(R.b0.collapsed||R.b0.ch);if(g!==!!R.gone){R.gone=g;if(kit)show(R);R.b.show?.(!g);R.m?.show(!g);R.floor?.show?.(!g);API.stale=true;}}},1000);
  if(kit)setInterval(()=>{if(!document.hidden)API.sight();},70);
}
/* 자리표만 고쳤을 때 게임을 다시 띄우지 않고 새로 놓기(점검용). 바닥 표정은 CampusDressing.rebuild() 뒤 다시 깔린다 */
API.reload=async()=>{const J=await fetch("kit/roof-layout.json?t="+Date.now(),{cache:"no-store"}).then(r=>r.json());for(const R of API.roofs.values()){R.b.remove();R.m?.remove();R.floor?.remove();}API.roofs.clear();LAY=J;Object.assign(ST,{roofs:0,items:0,parts:0,floor:0,fixed:0});if(kit)for(const _ of all());return ST;};
(function wait(n){if(window.__g?.BYDONG&&window.__g.scene&&(!window.Roads||Roads.ready||n>100))start().catch(e=>{console.warn("[kit-roof]",e);ST.error=String(e);API.ready=true;});else if(n<600)setTimeout(()=>wait(n+1),200);})(0);
})();
