/* 셔틀 길찾기 API (shuttle.js), 본체 index.html의 셔틀 시간표(__g.SH)를 써서 걷기와 셔틀을 게임 분으로 비교한다.
   window.Shuttle = {
     plan(ax,az,bx,bz,opt?) → {best:'walk'|'bus', walkMin, busMin, board:{stop,name,x,z,line}, alight:{stop,name,x,z}, waitMin, rideMin, line, lineName, extra, legs:[...]}
        걷기(실제 길, 오르막 반영, 1배에서 기본 80m/게임분, opt.walkV로 바꿈)와 셔틀(정류장까지 걷기+대기+탑승+내려서 걷기)을 비교. 셔틀이 1분 넘게 빠를 때만 best:'bus'
     stops() → [{id,name,x,z,lines:[노선 id]}]
     lines() → [{id,name,T,headway,stops:[id...]}]
     nextBus(stopId, lineId?) → {min, line, lineName, extra, at(게임 시각)} 정류장에 다음 셔틀이 서기까지 게임 분(지금 서 있으면 0)
     board(destStopId?, opt?) → 근처 정류장에 선 셔틀을 탄다(카드 없이). 목적지를 주면 더 빨리 가는 노선만 타고, 그곳에서 자동 하차
     alightAt(stopId?) → 타고 있을 때 내릴 곳 예약(그 정류장에 서 있으면 바로 내림). 인자 없으면 지금/다음 정류장
     status() → 타고 있으면 {line, next, nextMin, dest, destMin, extra}, 아니면 null
   }
   stopId는 id 문자열('gate','d302'…), 정류장 이름, STOPS 객체 모두 받는다. 마지막 plan의 노선을 기억해 board()/nextBus()가 인자 없이도 그 노선을 고른다. */
(function(){
const WALK_V=80;// TSCALE 기준 걷기 8m/s = 게임 1분 80m
let G=null,lastPlan=null,lastPlanAt=0,cache=null;
const SH=()=>G&&G.SH;
function stopOf(x){const S=SH();if(!S||x==null)return null;if(typeof x==="object")return S.STOPS.includes(x)?x:(x.id?S.stopById(x.id):S.STOPS.find(s=>s.name===x.name))||null;
  return S.stopById(x)||S.STOPS.find(s=>s.name===x)||null;}
const lineOf=id=>SH()&&SH().LINES.find(L=>L.id===id||L.name===id)||null;
// 걸어서 a→b: 실제 보행 길 + 오르막(경사만큼 느려짐: 길이 + 오르막×4)
function walkLen(ax,az,bx,bz){const g=G,N=g.NODES;const a=g.nearestNode(ax,az),b=g.nearestNode(bx,bz);const st=Math.hypot(bx-ax,bz-az);
  if(st<25||a<0||b<0)return st;const p=a===b?[a]:g.astar(a,b);if(!p)return st*1.4;
  let L=Math.hypot(N[a][0]-ax,N[a][1]-az)+Math.hypot(N[b][0]-bx,N[b][1]-bz);for(let i=1;i<p.length;i++){const u=N[p[i-1]],v=N[p[i]];L+=Math.hypot(v[0]-u[0],v[1]-u[1])+Math.max(0,v[2]-u[2])*4;}
  return Math.max(st,L);}
const r1=x=>Math.round(x*10)/10;
function plan(ax,az,bx,bz,opt){const S=SH();if(!S)return null;opt=opt||{};const rate=G.clockRate,V=(opt.walkV||WALK_V)/rate;
  const key=[ax,az,bx,bz].map(v=>Math.round(v)).join(",")+"|"+V+"|"+Math.floor(G.t*10);if(cache&&cache.key===key)return cache.r;
  const walkM=walkLen(ax,az,bx,bz);const walkMin=walkM/V;
  const near=(x,z)=>S.STOPS.map(s=>[s,Math.hypot(s.c[0]-x,s.c[1]-z)]).sort((p,q)=>p[1]-q[1]).slice(0,5);
  const NA=near(ax,az),NB=near(bx,bz);const cands=[];
  // 1차: 직선 거리×1.3으로 어림해 후보를 고르고, 2차: 상위 몇 개만 실제 길로 다시 잰다
  const est=(A,dA,B,dB,L,exact)=>{const wa=(exact?exact[0]:dA*1.3)/V,wb=(exact?exact[1]:dB*1.3)/V;let best=null;
    for(let i=0;i<L.stops.length;i++){if(L.stops[i]!==A)continue;const rm=S.rideMin(L,i,B);if(rm>=1e8)continue;
      // 이 노선 버스 중 내가 정류장에 닿은 뒤 처음 서는 버스
      let nb=null;for(const b of S.buses){if(b.line!==L)continue;const r=S.busNextAt(b,A,wa,i);if(r&&(!nb||r.arrIn<nb.arrIn))nb=r;}
      if(!nb)continue;const wait=Math.max(0,nb.arrIn-wa);const ride=(S.D+rm)*rate,tot=wa+wait+ride+wb;if(!best||tot<best.tot)best={A,B,L,i,wa,wb,wait,ride,tot,extra:nb.extra,at:G.t+wa+wait};}
    return best;};
  for(const [A,dA] of NA)for(const [B,dB] of NB){if(A===B)continue;for(const L of A.lines){if(!B.lines.includes(L))continue;const e=est(A,dA,B,dB,L);if(e)cands.push({e,dA,dB});}}
  cands.sort((p,q)=>p.e.tot-q.e.tot);let bus=null;
  for(const c of cands.slice(0,3)){const e=c.e;const ex=[walkLen(ax,az,e.A.c[0],e.A.c[1]),walkLen(e.B.c[0],e.B.c[1],bx,bz)];const f=est(e.A,c.dA,e.B,c.dB,e.L,ex);if(f&&(!bus||f.tot<bus.tot))bus=f;}
  const r={best:"walk",walkMin:r1(walkMin),walkM:Math.round(walkM),busMin:null,board:null,alight:null,waitMin:null,rideMin:null,line:null,lineName:null,extra:false,legs:[{type:"walk",min:r1(walkMin),m:Math.round(walkM),to:[bx,bz]}]};
  if(bus){Object.assign(r,{busMin:r1(bus.tot),waitMin:r1(bus.wait),rideMin:r1(bus.ride),line:bus.L.id,lineName:bus.L.name,extra:bus.extra,
      board:{stop:bus.A.id,name:bus.A.name,x:bus.A.c[0],z:bus.A.c[1],line:bus.L.id},alight:{stop:bus.B.id,name:bus.B.name,x:bus.B.c[0],z:bus.B.c[1]},
      busLegs:[{type:"walk",min:r1(bus.wa),to:bus.A.id,name:bus.A.name},{type:"wait",min:r1(bus.wait),stop:bus.A.id,line:bus.L.id,extra:bus.extra,at:r1(bus.at)},
        {type:"ride",min:r1(bus.ride),line:bus.L.id,lineName:bus.L.name,from:bus.A.id,to:bus.B.id,name:bus.B.name},{type:"walk",min:r1(bus.wb),from:bus.B.id,to:[bx,bz]}]});
    if(bus.tot<walkMin-1&&walkMin>=3){r.best="bus";r.legs=r.busLegs;}}
  cache={key,r};lastPlan=r;lastPlanAt=performance.now();return r;}
// 마지막 plan이 이 정류장에서 타는 셔틀이면 그 노선(10분 안에 만든 plan만)
function plannedLine(st){return lastPlan&&lastPlan.board&&performance.now()-lastPlanAt<600000&&lastPlan.board.stop===st.id?lastPlan.line:null;}
function nextBus(stopId,lineId){const S=SH(),st=stopOf(stopId);if(!S||!st)return null;const r=S.nextBusAt(st,lineId||plannedLine(st)||null);if(!r)return null;
  return {min:r1(r.wait),line:r.line.id,lineName:r.line.name,extra:r.extra,at:r1(G.t+r.wait)};}
function boardables(){const P=G.P;return SH().buses.filter(b=>b.wait>0&&Math.hypot(b.x-P.x,b.z-P.z)<30);}
// 버스 b를 지금 타면 정류장 dest에 몇 분 뒤 닿는지
function arriveVia(b,dest){const L=b.line;if(!L.stops.includes(dest))return 1e9;const i=b.atIdx>=0?b.atIdx:-1;if(i<0)return 1e9;return (b.wait+SH().rideMin(L,i,dest))*G.clockRate;}
function board(destId,opt){if(!G)return false;opt=opt||{};const P=G.P,S=SH();if(P.riding)return true;if(P.inside||(G.SM&&G.SM.on))return false;
  const C=boardables();if(!C.length)return false;let dest=destId!=null?stopOf(destId):null,line=opt.line||null;
  if(!dest&&lastPlan&&lastPlan.best==="bus"&&performance.now()-lastPlanAt<600000&&C.some(b=>b.stop&&b.stop.id===lastPlan.board.stop)){dest=stopOf(lastPlan.alight.stop);line=line||lastPlan.line;}
  let b=null;
  if(dest){const here=C[0].stop;let bestT=1e9;for(const c of C){if(line&&c.line.id!==line&&!opt.any)continue;const t=arriveVia(c,dest);if(t<bestT){bestT=t;b=c;}}
    if(!b&&line&&!opt.any)return false;
    if(!b){for(const c of C){const t=arriveVia(c,dest);if(t<bestT){bestT=t;b=c;}}}
    if(!b||bestT>=1e8)return false;
    // 다른 노선 버스를 기다리는 게 더 빠르면 이 버스는 보낸다
    if(!opt.any&&here){for(const L of here.lines){if(L===b.line||!L.stops.includes(dest))continue;const r=S.nextBusAt(here,L.id);if(!r)continue;const t=r.wait+(S.D+S.rideMin(L,r.i,dest))*G.clockRate;if(t<bestT-1)return false;}}}
  else b=(line&&C.find(c=>c.line.id===line))||C[0];
  S.boardBus(b,dest,false);if(dest)G.toast(`🚌 ${b.line.name}${b.extra?"(증편)":""} 탑승, ${dest.name}에서 내려요`);return true;}
function alightAt(stopId){if(!G)return false;const P=G.P,S=SH();const b=P.riding;if(!b)return false;
  const st=stopId!=null?stopOf(stopId):null;
  if(!st||(b.stop===st&&b.wait>0)){if(b.wait>0&&b.stop){S.alight(b,b.stop.name+" 하차",b.stop);return {ok:true,now:true};}P.busDest="next";return {ok:true,next:true};}
  if(!b.line.stops.includes(st))return false;P.busDest=st;const I=S.busInfo(b);return {ok:true,min:r1(I.destMin)};}
function status(){if(!G||!G.P.riding)return null;const I=SH().busInfo(G.P.riding);return {line:I.line.id,lineName:I.line.name,extra:I.extra,stop:I.stop&&I.stop.id,next:I.next.id,nextName:I.next.name,nextMin:r1(I.nextMin),dest:I.dest&&I.dest.id,destName:I.dest&&I.dest.name,destMin:I.dest?r1(I.destMin):null};}
window.Shuttle={plan,nextBus,board,alightAt,status,
  stops:()=>SH()?SH().STOPS.map(s=>({id:s.id,name:s.name,x:s.c[0],z:s.c[1],lines:s.lines.map(L=>L.id)})):[],
  lines:()=>SH()?SH().LINES.map(L=>({id:L.id,name:L.name,T:L.T,headway:L.h,stops:L.stops.map(s=>s.id),len:Math.round(L.len)})):[],
  timetable:(lineId)=>{const L=lineOf(lineId||"loop");return L?L.stops.map((s,i)=>({stop:s.id,name:s.name,arr:r1(L.arr[i]),dep:r1(L.dep[i])})):null;},
  get ready(){return !!SH();}};
(function wait(){if(window.__g&&window.__g.SH){G=window.__g;return;}setTimeout(wait,300);})();
})();
