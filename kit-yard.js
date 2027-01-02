/* 건물 앞과 마당에 놓인 물건 (kit-yard.js) window.KitYard
   벤치, 게시판, 안내판, 쓰레기통과 분리수거함, 자전거와 거치대, 킥보드, 오토바이, 자판기, 부스, 차단기, 정류장 쉼터, 화분, 깃대를
   부품 상자(kit/yard*.kit.gz, 만드는 도구 tools/blender/kit/yard.py)로 그린다. 묶음이 다섯이라 몇천 개를 놓아도 그리기 호출은 다섯(그림자와 유리는 따로)이다.
   1) 바꿔 끼우기: 다른 모듈이 정한 자리를 읽어 같은 곳에 부품을 놓고 옛 메시를 치운다. 겹치거나 길 위에 선 것은 몇 m 옮기고 상호작용 자리(ASSETS.spots)도 같이 옮긴다.
      real-details.js(yard.at), zone-assets.js(yard.at), bike-rack.js(kit), campus-dressing.js(prop), streetscape.js(layers),
      assets.js(벤치, 자판기, 거치대, 분리수거함, 쉼터), details.js(킥보드, 파라솔, 게시판, 화분), zone-match.js(벤치), asset-lib.js(거치대, 탁자)
   2) 늘리기: kit/yard-spots.json 의 자리. 게임 안에서 땅과 건물 모양을 광선으로 재며 미리 골라 적은 것이다(tools/blender/kit/yard_plan.js). 여기서는 겹침만 다시 본다.
   3) 60동 진입로(center-grounds.js)의 게시판 줄, 정산기 섬과 차단기, 깃발 기둥, 어린 나무 지지대. 가로수 발치의 수목 보호판
   4) 움직이는 것: 차단기 팔(차나 사람이 가까이 오면 올라간다), 늦게 옮겨진 쉼터, 일으켜 세운 킥보드, 타는 탈것도 세워 둔 것과 같은 모양으로
   부품을 못 받으면(?kit=0, WebGL1, 통신 오류) 아무것도 치우지 않아 옛 모양이 그대로 남는다. ?yard=0 끄기
   API: state("wait","ready","off"), stats, prop(종류,x,z,yaw도,옛모양), put(부품,x,y,z,옵션), set(차림,x,z,yaw,옵션), free(x,z,r), mark(x,z,r), gates. 점검 tests/kit-yardtest.js */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search),FAMILIES=["yard","yard-ride","yard-booth","yard-green","yard-moto"];
const API=window.KitYard={state:"wait",stats:{parts:0,swap:{},add:{},dropped:0,moved:0},error:null,gates:[]},ST=API.stats;
const LATE=[];// campus-dressing.js 가 부품보다 먼저 부른 것
API.prop=(t,x,z,yaw,old)=>{if(API.state==="off"||!PROP[t])return false;if(API.state==="ready")prop(t,x,z,yaw);else LATE.push([t,x,z,yaw,old]);return true;};
const off=why=>{API.state="off";API.error=why;for(const q of LATE.splice(0))q[4]?.();};
let G=null,R=null,A=null;const B={},OWN={};
const V=(()=>{try{const m=/[?&]v=([^&#]+)/.exec(document.currentScript.src);return m?"?v="+m[1]:"";}catch(e){return "";}})();
const BASE=(()=>{try{return new URL("kit/",document.currentScript.src).href;}catch(e){return "kit/";}})();

/* ───────── 도우미 ───────── */
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),{PI,sin,cos,atan2,hypot,min,max,abs,floor}=Math;
async function until(f,ms){const t=performance.now();for(;;){let v=false;try{v=f();}catch(e){}if(v||performance.now()-t>ms)return !!v;await sleep(250);}}
// 자리 놓기는 BuildQueue 가 프레임마다 몇 ms 씩 나눠 돌린다
function run(name,gen){return new Promise(end=>{const step=dl=>{try{do{if(gen.next().done){end(true);return true;}}while(performance.now()<dl);return false;}catch(e){API.error=name+": "+(e&&e.stack||e);console.warn("[YARD]",name,e);end(false);return true;}};
  if(window.BuildQueue?.slices){
    // 대여 거치대를 바꾸는 두 단계만 입장 대기 거리(300m 미만) 바로 뒤에서 처리한다.
    const rank=!BuildQueue.off&&(name==="index"||name==="racks")?()=>300:undefined;
    BuildQueue.slices("YARD."+name,step,rank);
  }else step(Infinity);});}
const hash=(x,z,k=0)=>{let h=Math.imul(Math.round(x*97)+k*7919,73856093)^Math.imul(Math.round(z*89)-k*104729,19349663);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const pick=(a,h)=>a[min(a.length-1,floor(h*a.length))];
const loc=(x,z,yaw)=>{const c=cos(yaw),s=sin(yaw);return (a,b)=>[x+a*c+b*s,z-a*s+b*c];};
const H=(x,z)=>G.standingHeight(x,z);
const clamp=(v,m)=>max(-m,min(m,v));
// 땅 기울기를 따라 눕히는 각. 연석처럼 꺾인 곳은 눕히지 않는다
function lean(x,z,r=.45,m=.12){const h=H(x,z),f=(p,q)=>{const a=p-h,b=h-q;return abs(a-b)>.07?0:clamp((a+b)/(2*r),m);};
  return [-Math.atan(f(H(x,z+r),H(x,z-r))),Math.atan(f(H(x+r,z),H(x-r,z)))];}
// 반듯하게 서는 것: 양 끝 가운데 가장 낮은 땅
const low=(x,z,yaw,l,d=0)=>{const at=loc(x,z,yaw);let h=H(x,z);for(const [a,b] of d?[[-l,-d],[l,-d],[-l,d],[l,d]]:[[-l,0],[l,0]])h=min(h,H(...at(a,b)));return h;};

/* 이미 놓인 것 */
const CELL=4,OC=new Map(),key=(i,j)=>i*8192+j;
const mark=(x,z,r)=>{
  // Most cells only have a few props. Keep the small lists at their actual size.
  const k=key(floor(x/CELL),floor(z/CELL)),l=OC.get(k),q=[x,z,r];
  if(!l)OC.set(k,[q]);
  else if(l.length===1)OC.set(k,[l[0],q]);
  else if(l.length===2)OC.set(k,[l[0],l[1],q]);
  else l.push(q);
  window.Streetscape?.use?.(x,z,r);
};
const hit=(x,z,r)=>{
  const n=Math.ceil((r+3)/CELL),i=floor(x/CELL),j=floor(z/CELL);
  for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){
    const l=OC.get(key(i+a,j+b));if(!l)continue;
    for(const q of l){
      const d=q[2]+r,u=q[0]-x,v=q[1]-z;
      if(abs(u)<d&&abs(v)<d&&hypot(u,v)<d)return q;
    }
  }
  return null;
};
/* 선분 찾기: 건물 벽, 길, 계단 */
class Lines{
  constructor(c){this.c=c;this.m=new Map();}
  add(a,b,w,o){
    const n=max(1,Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/this.c)),L={a,b,w,o};
    // A straight line can only visit the same grid cell consecutively.
    let last,one;
    for(let i=0;i<=n;i++){
      const k=key(floor((a[0]+(b[0]-a[0])*i/n)/this.c),floor((a[1]+(b[1]-a[1])*i/n)/this.c));
      if(k===last)continue;
      last=k;
      // Cells touched by this segment alone can share one row until a second arrives.
      const l=this.m.get(k);
      if(!l)this.m.set(k,one||=[L]);
      else if(l.length===1)this.m.set(k,[l[0],L]);
      else if(l.length===2)this.m.set(k,[l[0],l[1],L]);
      else if(l.length===3)this.m.set(k,[l[0],l[1],l[2],L]);
      else l.push(L);
    }
  }
  near(x,z,r){
    let best=null,bd=r,bx,bz,vx,vz,len;
    const n=Math.ceil(r/this.c),i=floor(x/this.c),j=floor(z/this.c);
    for(let p=-n;p<=n;p++)for(let q=-n;q<=n;q++){
      const row=this.m.get(key(i+p,j+q));if(!row)continue;
      for(const L of row){
        const dx=L.b[0]-L.a[0],dz=L.b[1]-L.a[1],l=dx*dx+dz*dz||1;
        const t=max(0,min(1,((x-L.a[0])*dx+(z-L.a[1])*dz)/l)),px=L.a[0]+dx*t,pz=L.a[1]+dz*t;
        if(abs(px-x)>=bd||abs(pz-z)>=bd)continue;
        const d=hypot(px-x,pz-z);
        if(d<bd){bd=d;best=L;bx=px;bz=pz;vx=dx;vz=dz;len=l;}
      }
    }
    // Only the closest segment needs a direction and a result object.
    if(!best)return null;
    const k=Math.sqrt(len);
    return {d:bd,x:bx,z:bz,tx:vx/k,tz:vz/k,w:best.w,o:best.o};
  }
}
const WALL=new Lines(8),PATH=new Lines(8),STEP=new Lines(8),WATER=[];
const WAYS={footway:1.4,path:1.2,pedestrian:3,steps:1.9,cycleway:1.5,living_street:3,service:2.6,residential:3,tertiary:4,secondary:5,unclassified:3,track:1.8};
const inside=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
function* index(){
  let n=0;for(const b of G.B||[]){const P=b.p;if(!P)continue;for(let i=0;i<P.length;i++){const a=P[i],c=P[(i+1)%P.length];if(hypot(c[0]-a[0],c[1]-a[1])>.6)WALL.add(a,c,0,b);}if(++n%8===0)yield;}
  for(const r of G.D.r||[]){const w=WAYS[r.t];if(!w||r.tu||!r.p)continue;for(let i=1;i<r.p.length;i++)(r.t==="steps"?STEP:PATH).add(r.p[i-1],r.p[i],w,r.t);if(++n%8===0)yield;}
  for(const a of G.D.a||[])if(/water|pond|reservoir|swimming_pool/.test(a.t)&&a.p?.length>2){
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(const p of a.p){x0=min(x0,p[0]);x1=max(x1,p[0]);z0=min(z0,p[1]);z1=max(z1,p[1]);}
    WATER.push({p:a.p,x0,x1,z0,z1});
  }
}
// 놓으면 안 되는 땅: 차도, 횡단보도, 건물, 계단, 물
const traffic=(x,z)=>R.isRoad(x,z)||R.isCrosswalk(x,z);
function bad(x,z,r){
  if(G.buildingAt(x,z,min(.3,r*.4))||R?.isParkingApron?.(x,z)||window.SportsPads?.overpassUnder?.(x,z)>0)return true;
  const d=r*.8;
  if(R?.isRoad&&(traffic(x,z)||traffic(x+d,z)||traffic(x-d,z)||traffic(x,z+d)||traffic(x,z-d)))return true;
  const s=STEP.near(x,z,3+r);if(s&&s.d<s.w+r*.6)return true;
  for(const w of WATER)if(x>=w.x0&&x<=w.x1&&z>=w.z0&&z<=w.z1&&inside(x,z,w.p))return true;
  return false;
}
// 다른 묶음(거리, 울타리, 외벽, 관목, 차)이 이미 세운 것. 바닥에 깔린 것은 상관없다
function kitBusy(x,z,r){const F=window.Kit.families;for(const n in F){const f=F[n];if(!f.cells||OWN[n])continue;for(let i=floor((x-r-1)/40);i<=floor((x+r+1)/40);i++)for(let j=floor((z-r-1)/40);j<=floor((z+r+1)/40);j++){const c=f.cells.get(key(i,j));if(!c)continue;
  for(const k of c.ids){if(!f.on[k])continue;const b=k*4,p=f.parts[f.part[k]],q=f.ball[b+3];if(q>3||p.box[4]-p.box[1]<.12)continue;if(hypot(f.ball[b]-x,f.ball[b+2]-z)<r+q*.6)return true;}}}return false;}
const free=(x,z,r,o={})=>!hit(x,z,r)&&!bad(x,z,r)&&!kitBusy(x,z,r)&&(!window.Streetscape?.ok||!Streetscape.ready||Streetscape.ok(x,z,r,{door:true,path:true,slope:true,...o}));
// 옛 자리를 쓴다. 겹치거나 길 위면 가까운 빈자리로 옮기고, 없으면 뺀다. 계단이나 화단에 박히던 자리는 yard-spots.json 의 fix 에 새 자리(없으면 0)가 적혀 있다
let FIX={};const LOG=QS.has("yardlog")?API.log={placed:[],seat:new Map()}:null,spot=(x,z)=>x.toFixed(1)+","+z.toFixed(1);
function seat(x,z,r,o={}){const id=spot(x,z),f=FIX[id];if(f===0){ST.dropped++;return null;}if(f){[x,z]=f;ST.moved++;}const s=settle(x,z,r,o);if(s&&LOG)LOG.seat.set(spot(...s),id);return s;}
function settle(x,z,r,o){
  if(!hit(x,z,r)&&(o.raw||!bad(x,z,r))&&(!o.fit||o.fit(x,z))){mark(x,z,r);return [x,z];}
  const rings=o.rings||(o.fit?[.7,1.4,2.2,3.2,4.4,5.4,6.3]:[.7,1.4,2.2,3.2,4.4]);
  for(const d of rings)for(let k=0;k<8;k++){const t=k*PI/4+d,a=x+cos(t)*d,b=z+sin(t)*d;if(!hit(a,b,r)&&!bad(a,b,r)&&(!o.fit||o.fit(a,b))){mark(a,b,r);ST.moved++;return [a,b];}}
  ST.dropped++;return null;
}
// 가까운 벽을 보는 방향(거치대에 앞바퀴를 넣는 쪽). 벽이 없으면 길을 등진다
API.face=(x,z)=>{const w=WALL.near(x,z,9);if(w)return atan2(w.x-x,w.z-z);const p=PATH.near(x,z,16);return p&&p.d>.3?atan2(x-p.x,z-p.z):p?atan2(-p.tz,p.tx):0;};
const toPath=(x,z,d)=>{const p=PATH.near(x,z,14);return p&&p.d>.3?atan2(p.x-x,p.z-z):d;};

// 작은 물건은 화면에서 서너 점이 되는 거리까지만 그린다(m). 낮음 단계에서는 부품 상자가 0.6배로 줄인다
const REACH=[[/^(bike|table|stake|guard)/,300],[/^(kick|chair|ash|sign-aboard)/,240],[/^(rack-hoop|drink|tap|outlet)/,240],[/^rack-rail/,120],[/^(bench|sort|moto|planter|post|pay|gate-box|bin)/,430]],far={};
const put=(id,x,y,z,o)=>{const f=OWN[id];if(!f)return -1;ST.parts++;ST.add[id]=(ST.add[id]||0)+1;const d=far[id]??=(REACH.find(r=>r[0].test(id))?.[1]||0);if(d&&!o.far)o.far=d;const i=B[f].put(id,x,y,z,o);if(HOLD){B[f].hide(i,true);HOLD.push(B[f],i);}return i;};
// 바꿔 끼울 때는 숨긴 채 놓아 두었다가 옛 모양을 치우는 순간 함께 보인다. 휴대폰은 몇 초에 걸쳐 놓으므로 둘이 겹쳐 깜빡이지 않게
let HOLD=null;
const reveal=l=>{for(let i=0;i<l.length;i+=2)l[i].hide(l[i+1],false);};
const flip=old=>{const l=HOLD||[];HOLD=[];reveal(l);old?.();};

/* ───────── 색 ───────── */
const FRAME=[0x33526e,0x3b4044,0x2f5140,0x5b4534],TOP=[0xe9e6de,0xb98a5c,0x8d9499],SHADE=[0xd9ceb6,0x2f5b49,0x2c4260,0x7c3034],SHELL=[0x7ed957,0xf0c435,0x39c2b4,0xe8ebea];
const BIKES=[0x1f2123,0xe6e7e5,0x24406e,0x9c2a26,0x7d8488,0x1f2123,0xc8662b,0x9cc9bb,0x3c5a46,0xd5b03a,0x5a5f63],MOTO=[0xb12a22,0xe4e5e3,0x23303f,0x8b9196,0x1d1e20,0xd7892c];
const CAN=[0xb8352b,0x2c5ea8,0xe7e9e8,0x2f7d5b],BLOOM={spring:[0xe9c23a,0x7b5bb5,0xf0ece2,0xd9568c],summer:[0xd9568c,0xc83a3a,0xf0ece2,0x8a63c0],autumn:[0xe2b02c,0x9a3142,0xf0ece2,0xd98a34],winter:[0xb79ac0,0xd6d8c6,0xa9bfa2,0xcbb3c9]};
const RENT={share:["kick-a",0x7ed957],ebike:["bike-share",0x19b3a6],cycle:["bike-share",0x2e9e6b],bike:["bike-city",0xe9776b]};// movement.js 탈것 색과 같다
const season=()=>{const s=document.body.dataset.season;if(s)return s;try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "summer";}};
let SEA="spring";const BEDS=[];// 철마다 색이 바뀌는 꽃

/* ───────── 차림: 부품을 실제로 놓이는 모양대로 모은 것. (x,z,yaw,옵션) 앞은 yaw 쪽 ───────── */
const wallHash=(x,z)=>{const w=WALL.near(x,z,30);return w?hash(w.o.c[0],w.o.c[1],3):hash(floor(x/40),floor(z/40),3);};
const benchKind=(x,z)=>{const h=wallHash(x,z);return h<.45?"back":h<.7?"flat":h<.87?"stone":"conc";};// 같은 건물 앞은 같은 벤치
const SET=API.SET={
  bench(x,z,a,o={}){const k=o.k||benchKind(x,z),L=o.L||{back:1.7,flat:1.6,conc:1.8,stone:1.5}[k];put("bench-"+k,x,o.y??H(x,z),z,{yaw:a,size:[L,1,1],tilt:o.y==null?lean(x,z):null});},
  ring(x,z,a){put("bench-ring",x,H(x,z),z,{yaw:a,tilt:lean(x,z,.9,.08)});},
  // 지붕 있는 게시판: 넓으면 가운데 기둥을 세우고 양쪽 칸에 종이를 붙인다
  board(x,z,a,o={}){const L=o.L||2.6,y=o.y??low(x,z,a,L/2-.1),at=loc(x,z,a),wide=L>2.95,c=o.c??pick(FRAME,wallHash(x,z));put("board-stand",x,y,z,{yaw:a,size:[L,1,1],c});if(wide)put("board-mid",x,y,z,{yaw:a,c});
    for(const s of wide?[-1,1]:[0])papers(at,s*L/4,wide?L/2-.22:L-.22,y+1.05,.036,a,hash(x,z,5),s>0?2:0,o.bare);},
  // 벽 게시판. (x,z)는 벽면
  wallBoard(x,z,a,o={}){const L=o.L||2.2,y=(o.y??H(x,z))+.95,at=loc(x,z,a);put("board-wall",x,y,z,{yaw:a,size:[L,1.2,1]});papers(at,0,L-.16,y+.09,.056,a,hash(x,z,9),0);},
  bigBoard(x,z,a,o={}){const L=o.L||2.44,y=low(x,z,a,L/2),at=loc(x,z,a);put("board-big",x,y,z,{yaw:a,size:[L,1,1]});const n=max(1,floor(L/1.75));for(let i=0;i<n;i++){const h=hash(x+i,z,2),[p,q]=at((i-(n-1)/2)*1.72+(h-.5)*.08,.014);put("sheets-"+(h<.5?0:1),p,y+.58+h*.05,q,{yaw:a,wall:1});}},
  sign(x,z,a){put("sign-bldg",x,low(x,z,a,.6),z,{yaw:a});},
  map(x,z,a){put("sign-map",x,low(x,z,a,1.3),z,{yaw:a});},
  aframe(x,z,a){put("sign-aboard",x,H(x,z),z,{yaw:a,tilt:lean(x,z,.3)});},
  bin(x,z,a,o={}){put(o.k||(hash(x,z,4)<.6?"bin-park":"bin-steel"),x,H(x,z),z,{yaw:a,tilt:lean(x,z,.3)});},
  // 분리수거함: 칸을 이어 붙인다
  sort(x,z,a,o={}){const n=o.n||3,K=n>3?["sort-gen","sort-can","sort-pla","sort-pap"]:hash(x,z,6)<.5?["sort-gen","sort-pla","sort-pap"]:["sort-gen","sort-can","sort-pap"],
      at=loc(x,z,a),t=lean(x,z,.7,.09),y=H(x,z);
    // 한 줄의 기울기는 공유한다. 양 끝이 지면에서 벗어난 비탈만 다시 맞춘다.
    const dx=cos(a),dz=-sin(a),run=(n-1)*.25;
    const x0=x-dx*run,z0=z-dz*run,x1=x+dx*run,z1=z+dz*run;
    const left=H(x0,z0),right=H(x1,z1);
    let gx=Math.tan(t[1]),gz=-Math.tan(t[0]);
    const rise=dx*gx+dz*gz;
    const fit=run>0&&max(abs(left-y+run*rise),abs(right-y-run*rise))>.02&&
      abs(right-left)<=run*.5&&R?.groundHeight&&abs(R.groundHeight(x,z)-y)<.005&&
      abs(R.groundHeight(x0,z0)-left)<.005&&abs(R.groundHeight(x1,z1)-right)<.005;
    if(fit){
      const slope=(right-left)/(2*run);
      if(abs(dx)>abs(dz))gx=clamp((slope-dz*gz)/dx,.22);
      else gz=clamp((slope-dx*gx)/dz,.22);
      t[0]=-Math.atan(gz);t[1]=Math.atan(gx);
    }
    K.forEach((id,i)=>{
      const [p,q]=at(i*.5-run,0);
      let base=y+(p-x)*gx+(q-z)*gz;
      if(fit){
        // yard.py의 네 발 위치. 비탈이 꺾여도 함 본체까지 묻지 않는다.
        const center=H(p,q);base=center;
        for(const u of [-.215,.215])for(const v of [-.215,.215]){
          const X=u*dx-v*dz,Z=u*dz+v*dx;
          base=min(base,R.groundHeight(p+X,q+Z)-X*gx-Z*gz+.003);
        }
        base=max(base,center-.05);
      }
      // Building 203 has a raised brick apron over the walking surface.
      // Use the four actual feet after the kit's XZY rotation.
      const paving=globalThis.B200?.spcPavingAt;
      if(paving?.(p,q)!=null){
        const cx=cos(t[0]),sx=sin(t[0]),cz=cos(t[1]),sz=sin(t[1]);
        let lo=Infinity,hi=-Infinity;
        for(const u of [-.215,.215])for(const v of [-.215,.215]){
          const X=u*dx-v*dz,Z=u*dz+v*dx;
          const h=paving(p+cz*X,q+sx*sz*X+cx*Z);
          if(h==null){lo=-Infinity;continue;}
          const foot=h-cx*sz*X+sx*Z;
          lo=min(lo,foot);hi=max(hi,foot);
        }
        if(hi-lo<.065&&abs(lo-base)<.25)base=lo+.001;
      }
      put(id,p,base,q,{yaw:a,tilt:t,age:.3+hash(x,z,8)*.4});
    });},
  wheel(x,z,a,o={}){const n=o.n||3,at=loc(x,z,a);for(let i=0;i<n;i++){const [p,q]=at((i-(n-1)/2)*.62,(hash(x+i,z)-.5)*.12);put("bin-wheel",p,H(p,q),q,{yaw:a+(hash(x,z+i)-.5)*.22,c:i%3===1?0x4f7a3c:0xcf9f22,tilt:lean(p,q,.3)});}},
  ash(x,z,a){put("ash-pole",x,H(x,z),z,{yaw:a});},
  vend(x,z,a,o={}){
    // 답사로 적은 좁은 보행로(survey.js) 한가운데면 길 옆으로 비켜 세운다
    const S=window.Survey,narrow=(X,Z)=>!!S?.walks?.some(w=>w.w<2.7&&w.p.some((q,i)=>{if(!i)return false;const p=w.p[i-1],dx=q[0]-p[0],dz=q[1]-p[1],t=Math.max(0,Math.min(1,((X-p[0])*dx+(Z-p[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]+dx*t-X,p[1]+dz*t-Z)<w.w/2+.45;}));
    if(S?.pave?.(x,z)&&narrow(x,z)){let to=null;for(let r=1;r<=2.4&&!to;r+=.35)for(let k=0;k<8&&!to;k++){const X=x+Math.cos(k*.7854)*r,Z=z+Math.sin(k*.7854)*r;if(!narrow(X,Z)&&!window.Roads?.isRoad?.(X,Z)&&free(X,Z,.45,{path:false}))to=[X,Z];}if(!to)return;[x,z]=to;}
    const n=o.n||1,at=loc(x,z,a),y=low(x,z,a,n*.5);for(let i=0;i<n;i++){const h=hash(x+i*3,z,7),[p,q]=at((i-(n-1)/2)*1.07,0);const id=o.k||(h<.46?"vend-can":h<.84?"vend-glass":"vend-coffee");put(id,p,y,q,id==="vend-can"?{yaw:a,c:pick(CAN,hash(x-i,z,11))}:{yaw:a});}},
  lockers(x,z,a,o={}){const n=o.n||7,at=loc(x,z,a),y=low(x,z,a,n*.25),c=o.c??0x3f5f86;for(let i=0;i<n;i++){const [p,q]=at((i-(n-1)/2)*.5,0);put(i===floor(n/2)?"locker-main":"locker-bay",p,y,q,{yaw:a,c});}},
  book(x,z,a){put("book-return",x,H(x,z),z,{yaw:a,c:0x2f5487});},
  post(x,z,a){put("post-box",x,H(x,z),z,{yaw:a});},
  atm(x,z,a){put("atm-booth",x,low(x,z,a,.7,.6),z,{yaw:a});},
  guard(x,z,a){put("guard-booth",x,low(x,z,a,1,1),z,{yaw:a});},
  smoke(x,z,a){put("smoke-booth",x,low(x,z,a,1.5,1.1),z,{yaw:a});},
  canopy(x,z,a,o={}){put("canopy-glass",x,low(x,z,a,(o.L||3)/2,.8),z,{yaw:a,size:[o.L||3,1,1]});},
  box(x,z,a){put("util-box",x,H(x,z),z,{yaw:a,c:pick([0xc3c6bc,0xb5bab8,0xcfcdc2],hash(x,z)),tilt:lean(x,z,.5,.05)});},
  outlet(x,z,a){put("outlet-post",x,H(x,z),z,{yaw:a});},
  valve(x,z,a){put("valve-box",x,H(x,z)-.002,z,{yaw:a,tilt:lean(x,z,.3,.2),far:70});},
  tap(x,z,a){put("tap-garden",x,H(x,z),z,{yaw:a});},
  fountain(x,z,a){put("drink-fount",x,H(x,z),z,{yaw:a});},
  plinth(x,z,a,o={}){put("plinth",x,low(x,z,a,.5,.4)-.02,z,{yaw:a,size:[o.w||1.2,o.h||.7,o.d||1]});},
  flagpole(x,z,a){put("flagpole",x,H(x,z),z,{yaw:a});},
  // 깃발 기둥: 두 폭을 단다
  banner(x,z,a,o={}){const y=o.y??H(x,z),at=loc(x,z,a);put("banner-pole",x,y,z,{yaw:a});(o.c||[0x6a5a94,0xeceaf0]).forEach((c,i)=>{const [p,q]=at(i?.43:-.43,0);put("banner-cloth",p,y+3.34,q,{yaw:a,c,wall:1});});},
  // 탁자와 의자, 파라솔. 의자는 조금씩 빼 놓은 채로
  table(x,z,a,o={}){const y=o.y??H(x,z),t=o.y==null?lean(x,z,.8,.07):null,n=o.n||4;put("table-round",x,y,z,{yaw:a,c:pick(TOP,hash(x,z,1)),tilt:t});if(o.shade!==0)put("parasol",x,y,z,{yaw:a,c:o.c??pick(SHADE,wallHash(x,z))});
    for(let i=0;i<n;i++){const h=hash(x+i,z-i,2),b=a+i*2*PI/n+(h-.5)*.3,r=.74+h*(o.pull??.24),p=x+sin(b)*r,q=z+cos(b)*r;put("chair-out",p,o.y??H(p,q),q,{yaw:b+PI+(hash(x-i,z,3)-.5)*.5,tilt:t});}},
  picnic(x,z,a){put("picnic",x,H(x,z),z,{yaw:a,tilt:lean(x,z,.8,.1)});},
  // 퍼걸러: 기둥, 도리, 서까래, 마주 보는 벤치
  pergola(x,z,a,o={}){const W=o.W||4.6,D=o.D||3.2,at=loc(x,z,a),y=o.y??low(x,z,a,W/2,D/2),h=2.4;for(const u of W>6?[-1,0,1]:[-1,1])for(const v of [-1,1]){const [p,q]=at(u*(W/2-.4),v*(D/2-.3));const g=min(y,H(p,q));put("timber-post",p,g,q,{yaw:a,size:[.14,h+y-g,1]});}
    for(const v of [-1,1]){const [p,q]=at(0,v*(D/2-.3));put("timber-beam",p,y+h,q,{yaw:a,size:[W,1.1,1.6]});}const n=Math.round(W/.58);for(let i=0;i<n;i++){const [p,q]=at((i-(n-1)/2)*(W-.24)/(n-1),0);put("timber-beam",p,y+h+.17,q,{yaw:a+PI/2,size:[D+.1,.8,.9]});}
    if(o.seats!==0)for(const v of [-1,1]){const [p,q]=at(0,v*(D/2-.85));put("bench-flat",p,y,q,{yaw:v<0?a:a+PI,size:[min(2.4,W-1.4),1,1]});}},
  pavilion(x,z,a){put("pavilion",x,low(x,z,a,1.8,1.8)-.03,z,{yaw:a});},
  planter(x,z,a,o={}){planter(x,o.y??low(x,z,a,.3,.2),z,a,o.k,o.p,o);},
  // 나무 발치
  grate(x,z,a,o={}){put("grate-tree",x,(o.bed??H(x,z))+(o.up??.012),z,{yaw:a,tilt:o.tilt??lean(x,z,.5,.09),size:o.size,far:110});if(o.guard)put("guard-tree",x,H(x,z),z,{yaw:a});},
  stake(x,z,a,o={}){put(o.quad?"stake-quad":"stake-tri",x,H(x,z),z,{yaw:a});},
  hoops(x,z,a,o){rack(x,z,a,o);},
  bikes(x,z,a,o={}){const n=o.n||3,at=loc(x,z,a);for(let i=0;i<n;i++){const [p,q]=at((i-(n-1)/2)*.62,(hash(x,z+i)-.5)*.2);bike(p,q,a+(i%2?PI:0),i);}},
  // 벽에 나란히 기대 세운 자전거. 앞(yaw)이 벽에서 멀어지는 쪽
  leaning(x,z,a,o={}){const n=o.n||2,at=loc(x,z,a);for(let i=0;i<n;i++){const [p,q]=at((i-(n-1)/2)*1.9+(hash(x,z,i)-.5)*.2,0);bike(p,q,a+PI/2+(hash(x,z,i+4)<.5?PI:0),i,[a,-.15]);}},
  kicks(x,z,a,o={}){const n=o.n||2,at=loc(x,z,a);for(let i=0;i<n;i++){const [p,q]=at((i-(n-1)/2)*.62,(hash(x+i,z)-.5)*.14);kick(p,q,a+(hash(x,z+i)-.5)*.16);}},
  motos(x,z,a,o={}){const n=o.n||2,at=loc(x,z,a);for(let i=0;i<n;i++){const [p,q]=at((i-(n-1)/2)*.98,(hash(x+i,z)-.5)*.24);moto(p,q,a+(hash(x,z+i)-.5)*.1,o.k);}},
  gate:(x,z,a,o)=>gate(x,z,a,o)
};
if(LOG)for(const k in SET)if(k!=="hoops"&&k!=="planter"){const f=SET[k];SET[k]=(x,z,a,o)=>{LOG.placed.push([k,x,z,a,o]);return f(x,z,a,o);};}
API.set=(k,x,z,a,o)=>{if(SET[k])SET[k](x,z,a,o);};
// 종이 묶음 넷을 한 판 안에서는 겹치지 않게 돌려 붙인다. 가끔 빈 칸
function papers(at,cx,w,y,dz,a,h,from,bare){const n=max(1,Math.round(w/.98)),s=min(1,(w-.04)/(n*1.05)),step=h<.5?1:3;for(let i=0;i<n;i++){const k=(floor(h*97)+(i+from)*step)%4,r=hash(cx*10+i,h*50,3);if(bare||r<.1)continue;const [p,q]=at(cx+(i-(n-1)/2)*1.05*s+(r-.5)*.05,dz);put("papers-"+k,p,y+(1-s)*.5+(r-.5)*.03,q,{yaw:a,s:s*(.96+r*.04),wall:1});}}
function planter(x,y,z,a,k,p,o={}){LOG?.placed.push(["planter",x,z,a,o]);const h=hash(x,z,12);k=k||pick(["wood","round","conc","mobile"],h);p=p||(h*7%1<.5?"ball":"bloom");const L=k==="round"?.8:o.L||{wood:.66,conc:1.2,mobile:1.2}[k],soil={wood:.55,conc:.40,round:.45,mobile:.54}[k],at=loc(x,z,a);
  put("planter-"+k,x,y,z,k==="round"?{yaw:a,tilt:o.tilt,c:o.c??pick([0x8f5f45,0x6f7376,0xb7b1a5],h*5%1)}:{yaw:a,tilt:o.tilt,size:[L,1,1],c:o.c});
  const n=k==="round"?1:max(1,Math.round(L/(p==="ball"?.58:.42))),R=k==="round"?1.12:k==="mobile"||k==="conc"?.72:.9;
  for(let i=0;i<n;i++){const j=hash(x+i,z,13),[u,v]=at((i-(n-1)/2)*L/n,0);const bed=y+soil+(o.tilt?H(u,v)-H(x,z):0);const q={yaw:j*6.28,s:R*(.92+j*.16)*(o.s||1)};
    if(p==="bloom"){const c=floor(h*31+i*(h<.5?1:0))%4;q.c=BLOOM[SEA][c];const b=B[OWN["plant-bloom"]],id=put("plant-bloom",u,bed,v,q);if(id>=0)BEDS.push([b,id,u,bed,v,q,c]);}
    else put(p==="grass"?"plant-grass":"plant-ball",u,bed-(p==="ball"?.03:0),v,q);}}

/* 탈것. tilt 는 땅 기울기에 받침대로 기운 만큼을 더한다: 축(yaw 방향)을 두고 phi 만큼 */
const roll=(t,a,phi)=>[t[0]+phi*sin(a),t[1]+phi*cos(a)];
function bike(x,z,a,i=0,wall,c){const h=hash(x,z,21+i),id=h<.72?"bike-city":"bike-mini",t=lean(x,z,.5,.14);
  return put(id,x,H(x,z),z,{yaw:a+(hash(x,z,22)-.5)*.07,c:c??pick(BIKES,hash(x,z,23)),tilt:wall?roll(t,wall[0]+PI/2,wall[1]):roll(t,a,.05+h*.03),age:.2+h*.7});}
function kick(x,z,a,c,pose){
  const h=hash(x,z,31);
  if(pose){
    const m=pose(new T.Matrix4(),[x,z,a],false,.055);
    return put(h<.6?"kick-a":"kick-b",x,m.elements[13],z,{c:c??pick(SHELL,h*13%1),m});
  }
  return put(h<.6?"kick-a":"kick-b",x,H(x,z),z,{yaw:a,c:c??pick(SHELL,h*13%1),tilt:roll(lean(x,z,.45,.14),a,.055)});}
function moto(x,z,a,k){const h=hash(x,z,41);return put(k||(h<.72?"moto-scooter":"moto-bike"),x,H(x,z),z,{yaw:a,c:pick(MOTO,h*17%1),tilt:roll(lean(x,z,.6,.14),a,.07)});}
// 빌리는 탈것 한 대
API.park=(kind,x,z,a,ax,phi)=>{const [id,c]=RENT[kind],f=B[OWN[id]],i=put(id,x,H(x,z),z,{yaw:a,c,tilt:roll(lean(x,z,.5,.14),ax??a,phi??.05)});mark(x,z,.4);return {x,z,show:v=>{if(i>=0)f.hide(i,!v);}};};
// Capture only this swap's puts. Other callers can place props between yields.
API.stageRacks=()=>{
  const parts=[];
  const stage=fn=>(...args)=>{
    const prior=HOLD;HOLD=parts;
    try{return fn(...args);}finally{HOLD=prior;}
  };
  return {park:stage(API.park),rack:stage(API.rack),reveal:()=>reveal(parts)};
};
/* 거치대 줄: 고리는 0.8m 간격, 고리 하나에 양쪽으로 한 대씩 기대 세운다. a 는 앞바퀴 쪽(벽). 공유 자전거 share 대는 한 칸에 하나씩 떨어뜨려 고르기 쉽게 */
function rack(x,z,a,o={}){
  LOG?.placed.push(["hoops",x,z,a,o]);
  const at=loc(x,z,a),P=o.pitch||.8,n=o.n||4,S=[];for(let i=0;i<n;i++){const lx=(i-(n-1)/2)*P,[p,q]=at(lx,0);if(o.raw||!bad(p,q,.45))S.push(lx);}if(!S.length)S.push(0);
  const t=lean(x,z,.7,.12),out=[];for(const lx of S){const [p,q]=at(lx,0);put("rack-hoop",p,H(p,q),q,{yaw:a,tilt:t});mark(p,q,.62);}
  if(o.roof!=null){const m=(S[0]+S[S.length-1])/2,L=S[S.length-1]-S[0]+1.3,[p,q]=at(m,0),y=low(p,q,a,L/2-.1,.6);put("rack-roof",p,y,q,{yaw:a+PI,size:[L,1,1],c:o.roof});for(const v of [-.35,.35]){const [u,w]=at(m,v);put("rack-rail",u,H(u,w),w,{yaw:a,size:[L-.2,1,1],tilt:t});}}
  let left=o.share||0;const fill=o.fill??.6;
  const slot=(lx,s,i)=>{const h=hash(x+lx,z,s+51),[p,q]=at(lx+s*.16,(h-.5)*.16);return [p,q,a+(s>0?0:PI)+(hash(x,z+lx,s)-.5)*.06,s];};
  S.forEach((lx,i)=>{for(const s of [1,-1]){const [p,q,b]=slot(lx,s,i);if(left>0&&s>0){left--;out.push(API.park("cycle",p,q,b,a,.045));}else if(hash(p,q,61)<fill&&!(o.share&&s<0&&hash(p,q,62)<.35)){const h=hash(p,q,63);put(h<.76?"bike-city":"bike-mini",p,H(p,q),q,{yaw:b,c:pick(BIKES,hash(p,q,64)),tilt:roll(t,a,s*.045+(h-.5)*.02),age:.2+hash(p,q,65)*.75});}}});
  S.forEach((lx,i)=>{if(left>0){left--;const [p,q,b]=slot(lx,-1,i);if(!(hash(p,q,61)<fill))out.push(API.park("cycle",p,q,b,a,-.045));}});
  return out;
}
API.rack=(x,z,a,o)=>{const s=seat(x,z,.8,{raw:true});return rack(...(s||[x,z]),a,o);};

/* ───────── 차단기: 본체와 섬은 부품, 팔은 따로 움직인다. 팔은 a 의 오른쪽(+X)으로 뻗는다 ───────── */
let ARM=null;const GATES=API.gates;
function gate(x,z,a,o={}){const L=o.L||3.2,y=o.y??H(x,z),at=loc(x,z,a);put("gate-box",x,y,z,{yaw:a,c:o.c??0xefede8});if(o.kiosk){const [p,q]=at(-.1,-1.3);put("pay-kiosk",p,o.y??H(p,q),q,{yaw:a,c:o.kc??0xe6e7e5});}
  const [p,q]=at(0,.235),[u,w]=at(L*.6,.2);GATES.push({x:p,y:y+.92,z:q,a,L,mx:u,mz:w,open:0,want:0,hold:0});arms();}
function arms(){
  const g=ARM?.geometry||Kit.geometry("yard-booth","gate-arm",1,[3,1,1])?.translate(1.5,0,0);if(!g)return;
  if(ARM&&ARM.instanceMatrix.count<GATES.length||!ARM){if(ARM){ARM.removeFromParent();ARM.dispose();}ARM=new T.InstancedMesh(g,A?._lib?.MAT||new T.MeshLambertMaterial({vertexColors:true}),GATES.length+8);ARM.name="yard-gate-arms";ARM.castShadow=true;ARM.receiveShadow=true;ARM.instanceMatrix.setUsage(T.DynamicDrawUsage);ARM.userData.__pfDone=1;ARM.raycast=()=>{};G.scene.add(ARM);}
  ARM.count=GATES.length;GATES.forEach(turn);ARM.instanceMatrix.needsUpdate=true;ARM.computeBoundingSphere();ARM.boundingSphere.radius+=4;
}
const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(),_v=new T.Vector3(),_s=new T.Vector3();
const turn=(g,i)=>{_e.set(0,g.a,g.open*1.44,"YXZ");ARM.setMatrixAt(i,_m.compose(_v.set(g.x,g.y,g.z),_q.setFromEuler(_e),_s.set(g.L/3,1,1)));};
let swinging=0;
function swing(now){const dt=min(.05,(now-(swing.t||now))/1000);swing.t=now;let any=false;GATES.forEach((g,i)=>{const d=g.want-g.open;if(!d)return;g.open=abs(d)<=dt*.8?g.want:g.open+Math.sign(d)*dt*.8;turn(g,i);any=true;});if(any){ARM.instanceMatrix.needsUpdate=true;swinging=requestAnimationFrame(swing);}else{swinging=0;swing.t=0;}}
// Only collect moving vehicles if at least one visible approach needs them.
const gateTraffic=[];
function nearGate(p,g,r){
  const x=p.x-g.mx,z=p.z-g.mz;
  return abs(x)<r&&abs(z)<r&&hypot(x,z)<r;
}
function lift(c,now){
  if(!ARM)return;
  let any=false,scanned=false;
  const P=G.P;
  for(const g of GATES){
    const dx=c.x-g.x,dz=c.z-g.z;
    if(abs(dx)>170||abs(dz)>170||hypot(dx,dz)>170)continue;
    if(P&&!P.inside&&nearGate(P,g,6.5))g.hold=now+3500;
    else{
      if(!scanned){
        if(G.buses)for(const b of G.buses)if(b.mesh)gateTraffic.push(b.mesh.position);
        if(A?.traffic)for(const t of A.traffic)if(t.o?.visible)gateTraffic.push(t.o.position);
        scanned=true;
      }
      for(const p of gateTraffic)if(nearGate(p,g,13)){g.hold=now+3500;break;}
    }
    const w=now<g.hold?1:0;
    if(w!==g.want){g.want=w;any=true;}
  }
  if(scanned)gateTraffic.length=0;
  if(any&&!swinging)swinging=requestAnimationFrame(swing);
}

/* ───────── 1) 바꿔 끼우기 ───────── */
// 다시 켜지지 않게 숨긴다. 옛 모듈이 거리마다 visible 과 count 를 고치므로 그리는 층을 비운다
const veil=o=>{if(o){o.layers.mask=0;o.visible=false;o.castShadow=false;}};
const yawOf=e=>atan2(e[8],e[0]),child=n=>G.scene.children.find(o=>o.name===n);
const done=(k,n)=>{ST.swap[k]=(ST.swap[k]||0)+n;};
// 종류, 반지름, 놓기. o.y 는 갑판처럼 땅보다 높은 자리
const REAL={
  benchN:[.85,(x,z,a,o)=>SET.bench(x,z,a,{k:"flat",...o})],benchB:[.9,(x,z,a,o)=>SET.bench(x,z,a,{k:"back",...o})],bin:[.3,(x,z,a)=>SET.bin(x,z,a,{k:"bin-park"})],
  recyGrey:[.8,(x,z,a)=>SET.sort(x,z,a)],recyGreen:[.8,(x,z,a)=>SET.sort(x,z,a)],vendA:[.6,(x,z,a)=>SET.vend(x,z,a)],water:[.45,SET.fountain],atm:[1,SET.atm],post:[.4,SET.post],
  flagpole:[.6,SET.flagpole],gazebo:[2.7,SET.pavilion],hexa:[2.7,SET.pavilion],pergolaM:[2.8,(x,z,a)=>SET.pergola(x,z,a,{W:5.2,D:4.2})],smoke:[1.9,SET.smoke],bookret:[.6,SET.book],
  board0:[1.1,(x,z,a)=>hang(x,z,a,false)],board1:[1.1,(x,z,a)=>hang(x,z,a,false)],boardL:[1.1,(x,z,a)=>hang(x,z,a,true)],
  booth:[1.4,SET.guard],picnic:[1.1,SET.picnic],planter:[.7,(x,z,a)=>SET.planter(x,z,a,{k:"wood",p:"bloom",L:1})],dirsign:[.8,SET.sign],mapb:[1.4,SET.map],
  liftgate:[.4,(x,z,a)=>SET.gate(x,z,atan2(-cos(a),sin(a)),{L:3.4,kiosk:1})]
};
const RACK={bikeO:[4,null],bikeC8:[4,0x9fb0b8],bike10:[5,0x9fb0b8],bikeC12:[6,0x9fb0b8]};
// 게시판: 벽이 바로 뒤에 있으면 벽에 건다
function hang(x,z,a,wall){const w=wall&&WALL.near(x,z,4.5);if(w){let nx=-w.tz,nz=w.tx;if((x-w.x)*nx+(z-w.z)*nz<0){nx=-nx;nz=-nz;}const px=w.x+nx*.03,pz=w.z+nz*.03;if(!G.buildingAt(px+nx*.4,pz+nz*.4,0))return SET.wallBoard(px,pz,atan2(nx,nz),{y:H(px+nx*.5,pz+nz*.5)});}SET.board(x,z,a,{L:2});}
function* swapReal(){
  const Q=window.RealDetails?.yard;if(!Q?.at.length)return;
  for(const [k,x,y,z,a] of Q.at){yield;
    if(RACK[k]){if(window.BikeRack?.spots?.().some(s=>s.k!=="pm"&&hypot((s._c?.[0]??s.x)-x,(s._c?.[1]??s.z)-z)<8))continue;const s=seat(x,z,1.7,{raw:true});if(s)rack(s[0],s[1],a+PI,{n:RACK[k][0],roof:RACK[k][1],fill:.5});continue;}
    const d=REAL[k];if(!d)continue;const s=seat(x,z,d[0],{raw:true});if(s)d[1](s[0],s[1],a,abs(y-H(x,z))>.25?{y}:undefined);}
  flip(()=>Q.hide());done("real",Q.at.length);
}
const ZONE={
  vend:[.6,(x,z,a,i)=>SET.vend(x,z,a,{k:i%2?"vend-can":"vend-coffee"})],recyc:[1,(x,z,a)=>SET.sort(x,z,a,{n:4})],bench:[.9,(x,z,a)=>SET.bench(x,z,a)],board:[1.2,(x,z,a)=>SET.board(x,z,a,{L:2.4})],
  bike:[.6,(x,z,a,i)=>SET.bikes(x,z,a+PI/2,{n:i%2?2:1})],rack6:[1.9,(x,z,a)=>rack(x,z,a+PI,{n:5,fill:.7})],pergola:[2.6,(x,z,a,i,y)=>SET.pergola(x,z,a,{y:y+.04})],
  cafe:[3.6,(x,z,a,i,y)=>{const at=loc(x,z,a),Y=y+.1;
    // 양쪽 의자 사이로 모서리 화분을 비우고 6.2m 데크 안에 의자 발까지 둔다
    [[-1.85,-.5],[.1,.7],[1.85,-.5]].forEach(([u,v],k)=>{
      const [p,q]=at(u,v);
      SET.table(p,q,a+(1-k)*PI/3,{y:Y,n:k%2?2:3,pull:.1,shade:k%2?0:1,c:0xd9ceb6});
    });
    for(const [u,v,b,L] of [[-2.85,-1.45,PI/2,1],[2.85,-1.45,PI/2,1],[0,-1.8,0,2.4]]){const [p,q]=at(u,v);planter(p,Y,q,a+b,"mobile","ball",{L});}const [p,q]=at(2.6,1.75);put("sign-aboard",p,Y,q,{yaw:a-.2});}]
};
function* swapZone(){const Q=window.ZoneAssets?.yard;if(!Q?.at.length)return;for(const [k,x,y,z,a,i] of Q.at){yield;const d=ZONE[k],s=seat(x,z,d[0],{raw:k==="cafe"||k==="pergola"});if(s)d[1](s[0],s[1],a,i,y);}flip(()=>Q.hide());done("zone",Q.at.length);}
// details.js 가 벤치 위에 올려 둔 커피컵(줍기 놀이): 벤치를 옮기면 컵과 줍는 자리도 따라가고, 새 앉음판 높이(0.44m)에 맞춘다
function cups(seats){
  const C=A.spots?.cup;if(!C?.im)return;
  const m=new T.Matrix4();
  C.list.forEach((q,i)=>{
    if(window.FUN?.picked?.has(i))return;
    const row=seats.find(([b])=>hypot(q[0]-b[0],q[1]-b[1])<.4);
    if(!row)return;
    const s=row[1];
    if(s){
      q[0]=s[0];q[1]=s[1];q[3]=.44;
      m.makeRotationY(q[2]||0).setPosition(s[0],H(s[0],s[1])+.44,s[1]);
    }else{q[0]=q[1]=1e6;m.makeScale(0,0,0);}
    C.im.setMatrixAt(i,m);
  });
  C.im.instanceMatrix.needsUpdate=true;C.im.boundingSphere=null;
}
// Hold the new coordinates just like the hidden kit parts. Reading every
// old position before changing any row also handles a swap between seats.
function moveSpots(rows){
  for(const [q,s] of rows){
    if(s){q[0]=s[0];q[1]=s[1];}
    else q[0]=q[1]=1e6;
  }
}
// assets.js: 이름 있는 건물 앞 벤치, 자판기, 거치대, 분리수거함. 메시에 이름이 없어 놓인 차례(가까운 모양과 먼 모양 한 쌍씩)로 알아본다
function* swapAssets(){
  const stage=A.initialFurniture;
  const S=A.spots||{},LM=A._lib?.MAT,SM=window.StreetProps?.material,pairs=stage?.pairs||G.scene.children.filter(o=>o.isInstancedMesh&&!o.name&&o.userData.__pfDone&&(o.material===SM||o.material===LM));
  const row=(list,f,s,p)=>{const o=[];for(const b of list){const d=A.propDoor(G,b);if(!d)continue;const x=d.x+d.nx*f+d.nz*s,z=d.z+d.nz*f-d.nx*s;if(!G.buildingAt(x,z,p))o.push([x,z,atan2(d.nx,d.nz)]);}return o;};
  if(pairs.length===8&&S.vend&&S.bin){
    const benches=S.bench||row((G.NAMED||[]).slice(0,80),4,3,.8);yield;const racks=S.rack||row([...(G.LECTS||[]).slice(0,40),...(G.DORMS||[])],5,-4,.6);yield;
    // The detailed models can be wider than the first ones. Try a short
    // adjustment first for narrow gaps like the racks outside building 43-1.
    const rings=[.35,.7,1.4,2.2,3.2,4.4,5.4,6.3],bins=(x,z)=>hash(x,z)<.3?4:3;
    const clear=(x,z)=>!R?.isRoad?.(x,z)&&!R?.isCrosswalk?.(x,z)&&!R?.isSidewalk?.(x,z)&&
      !R?.isParkingApron?.(x,z)&&!G.buildingAt(x,z,0)&&window.Landmarks?.stairFloor?.(x,z)==null;
    const footprint=(q,w,d)=>({rings,fit(x,z){
      if(window.Move?.onSteps?.(x,z)||R?.isSidewalk?.(x,z))return false;
      // Each bin occupies half a metre. Allow for the lip leaning downhill.
      const c=cos(q[2]),s=sin(q[2]),a=w||bins(x,z)*.25+.11;
      const u=c*a,v=s*a,m=s*d,n=c*d;
      if(!clear(x+u+m,z-v+n)||!clear(x+u-m,z-v-n)||
         !clear(x-u+m,z+v+n)||!clear(x-u-m,z+v-n))return false;
      if(a>1.2)for(let t=-.5;t<=.5;t++){
        if(!clear(x+u*t+m,z-v*t+n)||!clear(x+u*t-m,z-v*t-n)||
           !clear(x+u+m*t,z-v+n*t)||!clear(x-u+m*t,z+v+n*t))return false;
      }
      return clear(x+m,z+n)&&clear(x-m,z-n)&&clear(x+u,z-v)&&clear(x-u,z+v);
    }});
    const seats=[],other=[];
    for(const q of S.vend){
      const s=seat(q[0],q[1],.65,footprint(q,.5,.43));other.push([q,s]);
      if(s)SET.vend(s[0],s[1],q[2]);yield;
    }
    for(const q of S.bin){
      const s=seat(q[0],q[1],.85,footprint(q,0,.38));other.push([q,s]);
      if(s)SET.sort(s[0],s[1],q[2],{n:bins(s[0],s[1])});yield;
    }
    for(const q of benches){
      const s=seat(q[0],q[1],.95,footprint(q,.96,.36));seats.push([q,s]);
      if(s)SET.bench(s[0],s[1],q[2]);yield;
    }
    for(const q of racks){
      const s=seat(q[0],q[1],1.7,footprint(q,1.74,1.02));other.push([q,s]);
      if(s)rack(s[0],s[1],q[2]+PI,{n:4,fill:.45+hash(q[0],q[1])*.35});yield;
    }
    flip(()=>{
      cups(seats);moveSpots(seats);moveSpots(other);
      if(stage)stage.retire();else pairs.forEach(veil);
    });
    done("assets",S.vend.length+S.bin.length+benches.length+racks.length);
  }else ST.swap.assets="skip "+pairs.length;
  // details.js: 크기로 알아본다
  const like=(o,w,h,d)=>{const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;return abs(b.max.x-b.min.x-w)<.06&&abs(b.max.y-b.min.y-h)<.09&&(d==null||abs(b.max.z-b.min.z-d)<.08);};
  const loose=G.scene.children.filter(o=>o.isInstancedMesh&&!o.name&&!o.userData.__pfDone&&o.material===LM);let n=0;
  const kicks=child("detail-kick")||loose.find(o=>o.count===S.kick?.length&&like(o,.5,1.18)),down=S.kickDown?.im;yield;
  if(kicks&&down){
    const next=[];
    for(const q of S.kick){
      const pose=S.kickDown.upright;
      const ok=(x,z)=>x===q[0]&&z===q[1]||pose.fit(q,x,z);
      const s=seat(q[0],q[1],.45,pose?.fit?{fit:ok}:{});
      next.push([q,s]);
      if(s)kick(s[0],s[1],q[2],null,S.kickDown.upright);n++;yield;
    }
    fallen(down);flip(()=>{moveSpots(next);veil(kicks);veil(down);});n+=down.count;
  }
  const shades=A.parasolParts||loose.filter(o=>like(o,2.4,2.525));
  const tables=A.parasolParts?shades[0]?.count:shades.reduce((a,o)=>a+o.count,0);
  if(S.parasol&&tables===S.parasol.length){
    const next=[];
    for(const q of S.parasol){
      const s=seat(q[0],q[1],1.45);next.push([q,s]);
      if(s)SET.table(s[0],s[1],q[2]);
      n++;yield;
    }
    flip(()=>{moveSpots(next);shades.forEach(veil);});
  }
  const pots=child("detail-pots")||loose.find(o=>like(o,.9,1.2));
  if(pots){
    const e=pots.instanceMatrix.array;
    let tilt;
    const options={fit:A.potFooting&&((x,z)=>tilt=A.potFooting(x,z))};
    for(let i=0;i<pots.count;i++){
      const x=e[i*16+12],z=e[i*16+14],s=seat(x,z,.57,options),w=WALL.near(x,z,6);
      if(s){
        const kind=pick(["round","wood","round","conc"],w?hash(w.o.c[0],w.o.c[1],14):.5);
        // The distant wood mesh skips its 4.5 cm feet. Split the gap between levels.
        planter(s[0],H(s[0],s[1])-(kind==="wood"?.0225:0),s[1],w?atan2(s[0]-w.x,s[1]-w.z):0,kind,
          (w?hash(w.o.c[0],w.o.c[1],15):.5)<.6?"ball":"bloom",{L:.9,tilt});
      }
      n++;yield;
    }
    flip(()=>veil(pots));
  }
  for(const q of S.board||[]){const g=G.scene.children.find(o=>o.isGroup&&o.children.length===2&&abs(o.position.x-q[0])<.01&&abs(o.position.z-q[1])<.01);if(!g)continue;const s=seat(q[0],q[1],1.25);if(s){q[0]=s[0];q[1]=s[1];SET.board(s[0],s[1],g.rotation.y,{L:2.6});}else q[0]=q[1]=1e6;flip(()=>{g.visible=false;});n++;yield;}
  done("details",n);
}
// 넘어진 킥보드. fun.js 가 행렬을 고쳐 일으키면 따라 세운다
let FALL=null;
function fallen(im){
  const e=im.instanceMatrix.array,b=B[OWN["kick-a"]];
  FALL=FALL||{im,ids:[],v:-1,last:new Float32Array(e.length)};
  if(FALL.v===im.instanceMatrix.version)return;
  FALL.v=im.instanceMatrix.version;
  const copy=A?.spots?.kickDown?.upright;
  const m=copy&&new T.Matrix4(),rot=copy&&new T.Quaternion();
  for(let i=0;i<im.count;i++){
    const k=i*16;
    let changed=FALL.ids[i]==null;
    for(let j=k;!changed&&j<k+16;j++)changed=e[j]!==FALL.last[j];
    if(!changed)continue;
    const x=e[k+12],z=e[k+14],o={c:pick(SHELL,hash(x,z))};
    let y=e[k+13];
    if(copy){
      // Keep the fitted slope and the position of this individual pickup.
      o.q=rot.setFromRotationMatrix(m.fromArray(e,k)).toArray();
    }else{
      // A page opened before the update has only the old upright flag.
      const up=e[k+5]>.5,a=up?yawOf(e.subarray(k,k+16)):atan2(e[k+8],e[k+10]);
      y=H(x,z)+(up?0:.09);
      o.yaw=a;o.tilt=up?roll(lean(x,z),a,.055):[1.45*sin(a),1.45*cos(a)];
    }
    if(FALL.ids[i]==null)FALL.ids[i]=put("kick-a",x,y,z,o);
    else b.set(FALL.ids[i],x,y,z,o);
  }
  FALL.last.set(e);
}
function* swapStreet(){
  const L=window.Streetscape?.layers;if(!window.Streetscape?.ready||!L)return;
  // Layers are fixed after Streetscape.ready. Read each pose in its own slice.
  const rows=k=>L[k]?.items||[],angle=e=>e?yawOf(e):0;let n=0;
  for(const {x,z,e} of rows("rack")){const s=seat(x,z,1.6,{raw:true});if(s)rack(s[0],s[1],angle(e),{n:4,fill:.4+hash(x,z)*.4});n++;yield;}
  // 가까이에 분리수거함이 또 있으면 쓰레기통 하나로
  const near=(x,z,r)=>{
    // The kit indexes by the same sphere centres used for the distance test.
    const F=Kit.families.yard,k=F.idx.get("sort-gen");
    for(let u=floor((x-r)/40);u<=floor((x+r)/40);u++)for(let v=floor((z-r)/40);v<=floor((z+r)/40);v++){
      const c=F.cells.get(key(u,v));if(!c)continue;
      for(const i of c.ids)if(F.on[i]&&F.part[i]===k&&hypot(F.ball[i*4]-x,F.ball[i*4+2]-z)<r)return true;
    }
    return false;
  };
  for(const {x,z,e} of rows("bins")){const s=seat(x,z,.8,{raw:true});if(s){if(near(x,z,14))SET.bin(s[0],s[1],angle(e));else SET.sort(s[0],s[1],angle(e));}n++;yield;}
  for(const {x,z,e} of rows("bin")){const s=seat(x,z,.3,{raw:true});if(s)SET.bin(s[0],s[1],angle(e),{k:"bin-steel"});n++;yield;}
  for(const {x,z,e} of rows("vend")){const s=seat(x,z,.5,{raw:true});if(s)SET.vend(s[0],s[1],angle(e));n++;yield;}
  for(const {x,z,e} of rows("board")){const s=seat(x,z,1.25,{raw:true});if(s)SET.board(s[0],s[1],angle(e),{L:2.6});n++;yield;}
  for(const {x,z,e} of rows("moto")){const s=seat(x,z,.42,{raw:true});if(s)moto(s[0],s[1],angle(e));n++;yield;}
  for(const {x,z,e} of rows("aframe")){const s=seat(x,z,.4,{raw:true});if(s)SET.aframe(s[0],s[1],angle(e));n++;yield;}
  flip(()=>{for(const k of ["rack","bike","bins","bin","vend","board","moto","aframe"]){veil(L[k]?.mesh);veil(L[k]?.farMesh);}});
  done("street",n);
}
// 정류장 쉼터: 자리 표시를 다른 모듈이 늦게 옮길 수 있어 따라간다
let SHEL=null;
function shelters(){const L=A?.shelters;if(!L?.length)return;const b=B[OWN["stop-shelter"]];if(!SHEL){if(!child("stop-shelters"))return;SHEL=[];}
  L.forEach((s,i)=>{const p=s.position,a=s.rotation.y,q=SHEL[i];if(q&&hypot(q[1]-p.x,q[2]-p.y,q[3]-p.z)<.01&&abs(q[4]-a)<.002)return;const o={yaw:a};if(q)b.set(q[0],p.x,p.y,p.z,o);else mark(p.x,p.z,2.3);SHEL[i]=[q?q[0]:put("stop-shelter",p.x,p.y,p.z,o),p.x,p.y,p.z,a];});
  if(!SHEL.off){SHEL.off=1;for(const k of ["stop-shelters","stop-glass"])veil(child(k));done("shelter",L.length);}}
// 가까이 가야 생기는 것: zone-match.js 의 버들골 벤치, asset-lib.js 의 거치대와 탁자
const SEEN=new Set();let ZM=null,zmv=-1;
function latecomers(){
  ZM=ZM||child("zone-match")?.children.find(o=>o.name==="zm-bench");
  if(ZM&&ZM.instanceMatrix.version!==zmv){zmv=ZM.instanceMatrix.version;const e=ZM.instanceMatrix.array;for(let i=0;i<ZM.count;i++){const k=i*16,x=e[k+12],z=e[k+14],id=x.toFixed(1)+","+z.toFixed(1);if(SEEN.has(id))continue;SEEN.add(id);const s=seat(x,z,.95,{raw:true});if(s)SET.bench(s[0],s[1],yawOf(e.subarray(k,k+16)),{k:"back",L:1.8});done("budle",1);}veil(ZM);}
  for(const o of window.AssetLib?.scene?.root?.children||[]){if(!o.isInstancedMesh||SEEN.has(o))continue;const m=/^alib:(bike_rack|bicycle|bicycle_b|trash_bin|parasol|cafe_table)$/.exec(o.name);if(!m)continue;SEEN.add(o);const e=o.instanceMatrix.array;
    for(let i=0;i<o.count;i++){const x=e[i*16+12],z=e[i*16+14],a=yawOf(e.subarray(i*16));if(m[1]==="bike_rack"){const s=seat(x,z,1.9);if(s)rack(s[0],s[1],API.face(s[0],s[1]),{n:6,fill:.7});}else if(m[1]==="parasol"){const s=seat(x,z,1.4);if(s)SET.table(s[0],s[1],a);}else if(m[1]==="trash_bin"){const s=seat(x,z,.4);if(s)SET.bin(s[0],s[1],a);}}
    veil(o);done("assetlib",o.count);}
}
/* campus-dressing.js 의 소품. yaw 는 위에서 볼 때 시계 방향 도, 앞이 -Z 였다 */
const PROP={bench:[.85,(x,z,a)=>SET.bench(x,z,a)],box:[.6,SET.box],sign:[.7,SET.sign],bin:[.8,(x,z,a)=>SET.sort(x,z,a)],bikerack:[1.7,(x,z,a)=>rack(x,z,a+PI,{n:4,fill:.6})]};
function prop(t,x,z,yaw){const s=seat(x,z,PROP[t][0],{raw:true});if(s){PROP[t][1](s[0],s[1],PI-yaw*PI/180);done("dressing",1);}}

/* ───────── 3) 60동 진입로와 가로수 보호판 ───────── */
const DRIVE=[[-112.6,171],[-95.9,187.5],[-88.6,194.6],[-82.8,200.2],[-43.1,241],[-34.6,248.9]];
function along(s,w){let t=s;for(let i=1;i<DRIVE.length;i++){const a=DRIVE[i-1],b=DRIVE[i],L=hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/L,(b[1]-a[1])/L];if(t<=L||i===DRIVE.length-1)return [a[0]+u[0]*t-u[1]*w,a[1]+u[1]*t+u[0]*w,u];t-=L;}}
function* approach(){
  const C=window.CenterGrounds,old=child("center-drive-props"),Y=(x,z)=>max(H(x,z),(R.groundHeight?.(x,z)??-1e9)+(C?.ready?.085:0)),S0=50;
  // 섬 위 정산기 둘과 차단기 둘. 앞은 들어오는 차 쪽
  {const mid=S0+1.7,[x,z,u]=along(mid,0),a=atan2(-u[0],-u[1]);
    // The 5.8 m centre strip has two round ends (31 cm each). Follow
    // the grade without tilting the machines or shifting the arm pivots.
    const end=d=>{const [p,q]=along(mid+d,0);return C?.off?H(p,q):Y(p,q);};
    const start=end(-3.21),finish=end(3.21),rise=(finish-start)/6.42,y=(start+finish)/2-.02;
    const rot=_q.setFromEuler(_e.set(0,atan2(-u[1],u[0]),Math.atan(rise),"YXZ")).toArray();
    // Include the full width of the offset bases and seat each at its lower edge.
    put("gate-island",x,y,z,{q:rot,size:[5.8,1,1.27]});mark(x,z,2.6);yield;
    const seatY=(s,r)=>y+.18+rise*(s-mid)-abs(rise)*r-.003;
    for(const [s,w,c] of [[S0-.3,-.1,0xe6e7e4],[S0+1.7,.1,0xd6d8d6]]){const [p,q]=along(s,w);put("pay-kiosk",p,seatY(s,.23),q,{yaw:a,c});}
    for(const [s,w] of [[S0+2.9,1],[S0+.6,-1]]){const [p,q]=along(s,w*.12);SET.gate(p,q,w>0?a:a+PI,{L:2.5,y:seatY(s,.2)});}
    done("drive",5);}
  // 오른쪽 게시판 줄: 길을 보고 네 틀이 이어 선다
  for(let i=0;i<4;i++){const [x,z,u]=along(S0+3.4+i*4.4,4.05),a=atan2(u[1],-u[0]);SET.board(x,z,a,{L:3.9,c:0x33526e,y:min(low(x,z,a,1.9),Y(x,z))-.02});mark(x,z,1.9);done("drive",1);yield;}
  for(let i=0;i<7;i++){const [x,z,u]=along(8.8+i*12.4,i<2?-4.5:-3.65);SET.banner(x,z,atan2(-u[1],u[0])+PI/2,{y:Y(x,z),c:i%2?[0xeceaf0,0x6a5a94]:[0x6a5a94,0xeceaf0]});mark(x,z,.5);done("drive",1);yield;}
  if(C?.young)for(const [x,z] of C.young()){SET.stake(x,z,hash(x,z)*6.28);mark(x,z,.8);done("drive",1);yield;}
  flip(()=>veil(old));
}
function* grates(){
  let n=0;
  for(const [x,z,ux,uz,y,w] of R.treeSpots?.("grate")||[]){
    if(++n%4===0)yield;
    if(!R.isSidewalk(x,z))continue;
    mark(x,z,.62);
    if(!w||!R.groundHeight){
      const p=PATH.near(x,z,9);SET.grate(x,z,p?atan2(-p.tz,p.tx):0);
      continue;
    }
    // Sample the actual bed, not the metre-wide road mask across the curb.
    // Keep the fitted base alone where a rigid plate cannot follow a fold.
    const h=R.groundHeight,u=ux*w,v=uz*w;
    const a=h(x-u+v,z-v-u),b=h(x+u+v,z+v-u),c=h(x+u-v,z+v+u),d=h(x-u-v,z-v+u);
    const dy=(a+b+c+d)/4-h(x,z);
    if(max(abs(dy),abs(a+c-b-d)/4)>.02)continue;
    const p=(b+c-a-d)/(4*w),q=(c+d-a-b)/(4*w);
    const tx=-Math.atan(uz*p+ux*q),tz=Math.atan((ux*p-uz*q)*Math.cos(tx));
    const span=w/.612; // half-width of the authored mesh in metres
    SET.grate(x,z,atan2(-uz,ux),{bed:y+dy,tilt:[tx,tz],size:[span,1,span]});
  }
}

/* ───────── 2) 늘리기: 미리 골라 둔 자리 ───────── */
const SIZE={bench:.9,ring:1.2,board:1.3,bigBoard:1.4,sign:.75,map:1.5,aframe:.4,bin:.3,sort:.85,wheel:.9,ash:.25,vend:.6,lockers:1.6,book:.5,post:.35,canopy:1.4,box:.6,outlet:.2,valve:.2,tap:.3,fountain:.4,plinth:.6,flagpole:.5,table:1.4,picnic:1.1,pergola:2.4,pavilion:2.6,planter:.45,grate:.6,stake:.5,hoops:1.5,bikes:.8,leaning:.8,kicks:.6,motos:.8,gate:.4,banner:.4,smoke:1.8,atm:.9,guard:1.3};
API.SIZE=SIZE;
function* spread(J){for(const [k,x,z,a,o] of J.items||[]){yield;if(!SET[k])continue;const r=o?.r??SIZE[k]??.6;if(!o?.raw&&(hit(x,z,r)||kitBusy(x,z,r*.8)||G.buildingAt(x,z,.05)||R.isRoad(x,z))){ST.dropped++;continue;}mark(x,z,r);SET[k](x,z,a*PI/180,o);done("more",1);}}

/* ───────── 타는 탈것: movement.js 가 만든 묶음의 속을 부품 모양으로 바꾼다. 색 칠한 몸은 따로 두어 탈것 색 바꾸기(core-loop.js)가 그대로 먹는다 ───────── */
// The model is ready before the first frame of a ride. Movement also
// checks the builder when a fallback vehicle was created during loading.
function buildRide(kind){
  const [id,c]=RENT[kind]||RENT.bike,name=OWN[id],f=Kit.families[name];
  if(!f)return;
  const level=f.low?1:0,g=Kit.geometry(name,id,level);if(!g)return;
  const L=f.parts[f.idx.get(id)].lods[level],P=f.D.P,ix=g.index.array;
  const tint=i=>P[(L[2]+ix[i])*4+3]&16384;
  let n=0;
  for(let i=0;i<ix.length;i+=3)if(tint(i))n+=3;
  const body=new ix.constructor(n),rest=new ix.constructor(ix.length-n);
  let b=0,r=0;
  for(let i=0;i<ix.length;i+=3){
    const painted=tint(i),dst=painted?body:rest,j=painted?b:r;
    dst[j]=ix[i];dst[j+1]=ix[i+1];dst[j+2]=ix[i+2];
    if(painted)b+=3;else r+=3;
  }
  const v=new T.Group();v.name="mvVehicle";v.userData.yard=1;
  function add(array,color){
    const q=new T.BufferGeometry();
    for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);
    q.setIndex(new T.BufferAttribute(array,1));q.boundingSphere=g.boundingSphere;
    const m=new T.Mesh(q,new T.MeshLambertMaterial({color,vertexColors:true}));
    m.castShadow=true;v.add(m);
  }
  add(body,c);add(rest,0xffffff);
  return v;
}

/* ───────── 시작 ───────── */
let beat=0;
function tick(){if(document.hidden)return;const c=G.camera.position,now=performance.now();beat++;lift(c,now);if(beat%4)return;
  shelters();latecomers();if(FALL)fallen(FALL.im);
  if(beat%20===0){const s=season();if(s!==SEA){SEA=s;for(const [b,i,x,y,z,o,k] of BEDS){o.c=BLOOM[s][k];b.set(i,x,y,z,o);}}}}
async function boot(){
  if(!T||!window.Kit||Kit.off||window.__bare||QS.get("yard")==="0")return off("disabled");
  await until(()=>window.__g?.scene&&window.__g.standingHeight&&window.THREE,90000);G=window.__g;if(!G?.scene)return off("no game");
  await until(()=>window.Roads?.ready||window.Roads?.off,90000);R=window.Roads;
  const plan=fetch(BASE+"yard-spots.json"+V).then(r=>r.ok?r.json():null).catch(()=>null);
  for(const n of FAMILIES){const f=await Kit.load(n);if(!f)return off("no parts: "+n);await sleep(30);}
  for(const n of FAMILIES){B[n]=Kit.batch(n);OWN[n]=n;for(const id of Kit.families[n].idx.keys())OWN[id]=n;}
  const J=await plan;FIX=J?.fix||{};if(LOG)LOG.fix=J?.fix;SEA=season();await run("index",index());
  await until(()=>FAMILIES.every(n=>Kit.families[n].mesh?.parent),15000);// 셰이더 준비가 끝나 화면에 나온 뒤에 옛 모양을 치운다
  // 진짜 거치대 자리(shared-parking.json)를 먼저. 빌리는 탈것이 여기 있다
  await until(()=>window.BikeRack?.ready,15000);
  if(window.BikeRack?.kit&&BikeRack.ready)await run("racks",BikeRack.kit(API));
  await until(()=>(!window.RealDetails||RealDetails.ready||RealDetails.off)&&(!window.ZoneAssets||ZoneAssets.ready||ZoneAssets.off)&&window.ASSETS?.spots?.kick,60000);A=window.ASSETS;
  if(window.CenterGrounds)await until(()=>CenterGrounds.ready,20000);
  shelters();const swap=async(n,g)=>{HOLD=[];await run(n,g);flip();HOLD=null;};
  await swap("approach",approach());await swap("real",swapReal());await swap("zone",swapZone());if(A?.spots)await swap("assets",swapAssets());
  await until(()=>!window.Streetscape||Streetscape.ready||Streetscape.off||Streetscape.error,60000);await swap("street",swapStreet());
  API.state="ready";for(const [t,x,z,yaw] of LATE.splice(0))prop(t,x,z,yaw);
  await run("grates",grates());
  if(J&&!QS.has("yardlog"))await run("more",spread(J));
  latecomers();setInterval(()=>{try{tick();}catch(e){if(!API.tickError){API.tickError=String(e&&e.stack||e);console.warn("[YARD]",e);}}},250);
  API.buildRide=kind=>{
    try{return buildRide(kind);}
    catch(e){if(!API.rideError){API.rideError=String(e);console.warn("[YARD] ride",e);}}
  };
  API.ready=true;ST.ms=Math.round(performance.now());
  // 자전거 자료가 늦게 온 경우
  if(window.BikeRack?.kit&&!BikeRack.props?.().kit)until(()=>BikeRack.ready,60000).then(v=>v&&run("racks",BikeRack.kit(API)));
}
Object.assign(API,{put,free,mark,hit,bad,kitBusy,H,WALL,PATH,STEP,loc});
boot().catch(e=>{API.error=String(e&&e.stack||e);console.warn("[YARD]",e);if(API.state!=="ready")off(API.error);});
})();
