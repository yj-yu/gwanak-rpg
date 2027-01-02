/* 외벽 부품 놓기 (kit-facade.js) window.KitFacade
   블렌더 부품 묶음 facade(실외기, 홈통, 가스 배관, 환기구, 창대석, 방범창, 뒷문, 캐노피, 벽등, 배전함, 비상계단 등)를 건물 벽에 붙인다.
   자리는 게임이 계산하지 않는다. 실제로 지어진 벽 메시를 훑어 미리 정한 자료(kit/facade-place.gz)를 읽어 그대로 놓기만 한다.
     만드는 법: node tools/blender/kit/facade_dump.cjs <폴더>(게임을 띄워 메시 받기, 10분) → python3 tools/blender/kit/facade_place.py <폴더>(벽 훑기와 자리 규칙, 5분).
     건물 모듈의 벽이나 창을 바꾸면 다시 만든다. 몇 동뿐이면 두 명령 뒤에 동 번호를 적고 둘째에 --patch, 벽은 그대로고 다른 부품 묶음 자리만 바뀌었으면 첫째에 --boxes.
   자료: 첫 줄 {n:모두 몇 개, parts:[부품 id], low:[땅에 서서 밑동에 흙때가 끼는 부품이면 1], colors:[색], age:[낡음 표], b:[[건물 번호,동,x,z,꼭대기 높이cm,대장 높이cm], ...]},
     그다음은 한 줄에 건물 하나 [벽마다 [원점x,원점z,방향,기준 높이,{열 자료}]]. 건물 차례가 왔을 때 그 줄만 읽는다. 열 자료는 아래 place() 참고.
   건물 하나가 묶음 하나라서 건물이 무너지면 함께 사라진다. 가까운 건물부터 BuildQueue 조각으로 몇 밀리초씩 놓는다.
   놓인 부품의 단계 바꾸기, 화면 밖 빼기, 그리기는 kit.js 가 묶음째 한다(그리기 호출 1, 그림자 1, 비치는 유리 1).
   밤에는 현관 등, 벽등, 투광등(lamp 재질)이 저절로 켜진다. ?kitfacade=0 끄기. 점검 tests/kit-facadetest.js */
(function(){
"use strict";
const QS=new URLSearchParams(location.search),API=window.KitFacade={ready:false,off:!!window.__bare||QS.get("kitfacade")==="0"||!window.Kit||!!Kit.off,stats:{buildings:0,placed:0,skipped:[],ms:0,max:0,steps:0,slow:0}};
if(API.off){API.ready=true;return;}
const SRC=document.currentScript?.src||location.href,V=(/[?&]v=([^&#]+)/.exec(SRC)||[])[1],FILE=new URL("kit/facade-place.gz",SRC).href+(V?"?v="+V:""),FAM="facade",list=[];
async function read(){
  const r=await fetch(FILE);if(!r.ok)throw new Error("facade-place "+r.status);const buf=await r.arrayBuffer(),h=new Uint8Array(buf,0,2);
  if(h[0]!==0x1f||h[1]!==0x8b)return new TextDecoder().decode(buf);// 서버가 이미 풀어 준 경우
  if(window.DecompressionStream)return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  if(!window.pako)await new Promise((ok,no)=>{const s=document.createElement("script");s.src=new URL("vendor/pako-inflate.min.js",SRC).href;s.onload=ok;s.onerror=no;document.head.appendChild(s);});
  const u=new Uint8Array(buf);return new TextDecoder().decode(pako.ungzip?pako.ungzip(u):pako.inflate(u));
}
/* 벽 하나: [ox,oz,yaw(만분의 1 라디안),y(cm),{p,u,v,d,...}]. u 는 밖에서 볼 때 오른쪽, v 는 위(cm), d 는 벽 선에서 바깥(mm).
   있는 것만 적는 열: s 크기 [번호,w,h,깊이,...](cm), c 색 [번호,색 번호,...], y 몸 돌리기 [번호,밀리라디안,...], r 눕히기 [번호,각도 표 번호,...], f 보이는 거리 [번호,m,...], k 배율 [번호,백분율,...] */
const ground=(x,z)=>{try{return Roads.surfaceH(x,z);}catch(_){return -1e9;}};
// 개별 지상기는 본체, 선택 배관, 같은 위치의 받침 순서다. 벽걸이와 공용 받침은 제외한다.
function floorUnit(q,i,parts,si,x,y,z,nx,nz,y0,sh,center){
  const j=i+(parts[q.p[i+1]]==="ac-tail"?2:1);
  if(parts[q.p[j]]!=="ac-base"||q.s?.[si]!==j||q.u[j]!==q.u[i]||q.d[j]!==q.d[i])return;
  const a=q.s[si+1]/200,h=q.s[si+2]/100,dx=a*nz,dz=-a*nx,fx=.21*nx,fz=.21*nz;
  const p=ground(x+dx+fx,z+dz+fz),r=ground(x+dx-fx,z+dz-fz);
  const s=ground(x-dx+fx,z-dz+fz),t=ground(x-dx-fx,z-dz-fz);
  let lo=Math.min(p,r,s,t),hi=Math.max(p,r,s,t);
  if(!(lo>y-5&&hi<y+5))return;
  let foot=(y0+q.v[j])/100;
  if(sh&&foot-center>.35)foot+=sh;
  if(foot>lo+.015||y<hi-.015||Math.abs(y-foot-h)>.015){
    // 비탈에 다시 앉히는 칸만 앞뒤 중앙의 꺾인 지면도 포함한다.
    const front=ground(x+fx,z+fz),back=ground(x-fx,z-fz);
    if(front>y-5&&front<y+5&&back>y-5&&back<y+5){
      lo=Math.min(lo,front,back);hi=Math.max(hi,front,back);
    }
    y=Math.max(hi+.05,Math.min(hi+.13,y));
    foot=Math.min(y-h,lo-.055);
  }
  return {j,y,foot};
}
// 층별 홈통은 아래에서 위로 이어지고 선택 물받이는 그 뒤에 온다.
// 바닥과 함께 남는 맨 아래 토막만 다음 층 높이에 맞춘다.
function drainBase(q,i,parts,y0,center,sh,y,size){
  const type=q.p[i],u=q.u[i],d=q.d[i];
  if(q.p[i-1]===type&&q.u[i-1]===u&&q.d[i-1]===d)return y;
  let j=i+1,base=y;
  while(q.p[j]===type&&q.u[j]===u&&q.d[j]===d)j++;
  if(parts[q.p[j]]==="dp-foot"&&q.u[j]===u&&q.d[j]===d){
    const foot=(y0+q.v[j])/100;
    base=foot+(foot-center>.35?sh:0)+.42;
  }
  const end=j>i+1?(y0+q.v[i+1])/100:(y0+q.v[i])/100+size[1];
  const h=end+(end-center>.35?sh:0)-base;
  if(!(h>0))return y;
  size[1]=h;
  return base;
}
function* place(b,e,J,walls){
  const batch=e.batch=Kit.batch(FAM),sh=e.shift;let n=0;
  for(const [ox,oz,yw,y0,q] of walls||JSON.parse(e.line)){
    const yaw=yw/1e4,nx=Math.sin(yaw),nz=Math.cos(yaw),tx=nz,tz=-nx;
    // 생성기가 부품 순으로 기록한 열마다 다음 번호만 본다. 다음 조각의 옵션은 미리 풀지 않는다.
    let si=0,ci=0,yi=0,fi=0,ki=0,ri=0,pad,gx,gz,center;
    for(let i=0;i<q.p.length;i++){
      const u=q.u[i]/100,d=q.d[i]/1000,o={yaw,wall:J.low[q.p[i]]?0:1,age:J.age[(i*7+n)%J.age.length]};
      if(q.s?.[si]===i){o.size=[q.s[si+1]/100,q.s[si+2]/100,q.s[si+3]/100];si+=4;}
      if(q.c?.[ci]===i){o.c=J.colors[q.c[ci+1]];ci+=2;}
      if(q.y?.[yi]===i){o.yaw+=q.y[yi+1]/1000;yi+=2;}
      if(q.f?.[fi]===i){o.far=q.f[fi+1];fi+=2;}
      if(q.k?.[ki]===i){o.s=q.k[ki+1]/100;ki+=2;}
      if(q.r?.[ri]===i){
        const a=q.r[ri+1]/2000,c=Math.cos(yaw/2),s=Math.sin(yaw/2);ri+=2;
        o.q=[s*Math.sin(a),s*Math.cos(a),c*Math.sin(a),c*Math.cos(a)];
      }
      const X=ox+tx*u+nx*d,Z=oz+tz*u+nz*d,k=J.parts[q.p[i]];
      let y=(y0+q.v[i])/100;
      // 찻길 위로 나온 땅바닥 실외기는 세우지 않는다(벽이 길에 바짝 붙은 동)
      if(!pad&&k.startsWith("ac-")&&window.Roads?.isRoad?.(X,Z)&&y+(sh||0)-ground(X,Z)<1.2)continue;
      if(pad){
        if(i===pad.j){y=pad.foot;o.size[1]=pad.y-y;pad=null;}
        else y=pad.y;
      }else{
        // 같은 세로줄의 지면 높이는 이번 작업 조각 안에서만 재사용한다.
        if(sh&&(X!==gx||Z!==gz)){center=ground(X,Z);gx=X;gz=Z;}
        if(sh&&y-center>.35)y+=sh;
        if(sh&&o.size&&(k==="dp-round"||k==="dp-rect"))y=drainBase(q,i,J.parts,y0,center,sh,y,o.size);
        if(k==="ac-1fan"||k==="ac-2fan"){
          pad=floorUnit(q,i,J.parts,si,X,y,Z,nx,nz,y0,sh,center);
          if(pad)y=pad.y;
        }
      }
      batch.put(k,X,y,Z,o);n++;if(n%12===0){gx=undefined;yield;}
    }
  }
  batch.done();API.stats.placed+=n;API.stats.buildings++;
}
async function start(){
  const G=window.__g,[fam,text]=await Promise.all([Kit.load(FAM),read()]);if(!fam||!text){API.off=true;API.ready=true;return;}
  const line=text.split("\n"),J=JSON.parse(line[0]);fam.grow?.(fam.n+J.n);// 자리 표를 한 번에 잡아 되풀이해 늘리지 않는다
  const near=(b,x,z)=>b&&Math.hypot(b.c[0]-x,b.c[1]-z)<1.5,wait=[],miss=[];
  J.b.forEach(([i,d,x,z,t,h],k)=>{let b=G.B[i];if(!near(b,x,z))b=G.B.find(q=>near(q,x,z));if(b)wait.push({b,id:d||i,top:t/100,h:h/100,shift:0,line:line[k+1],batch:null,gone:false,job:null});else miss.push(d||i);});
  line.length=0;// The timer only needs the rows still waiting for placement.
  Object.defineProperty(API.stats,"skipped",{enumerable:true,get:()=>miss.concat(wait.map(e=>e.id))});API.list=list;API.waiting=()=>wait.map(e=>[e.id,+(e.b.top-e.top).toFixed(2),e.b.h,e.h]);let left=0,mods=!window.IdleMods;window.IdleMods?.ready(()=>{mods=true;});
  const built=()=>mods&&["BUILDINGS","ZoneArts","ZoneEng","ZoneSouth","ZoneHumSoc","ZoneNatsci"].every(k=>{const m=window[k];return !m||m.ready||m.off;});// 벽을 짓는 모듈이 모두 끝났나
  const go=e=>{
    // Stepped dorms replaced a rectangular footprint. The layout stores
    // surveyed wall origins to a centimetre. Reject the old rectangle.
    const outline=e.b.mesh?.userData?.facadeOutline;
    let walls;
    if(outline){
      walls=JSON.parse(e.line);
      if(!walls.every(([x,z])=>outline.some(([a,b])=>Math.hypot(a-x,b-z)<.02))){miss.push(e.id);return;}
    }
    left++;list.push(e);e.job=place(e.b,e,J,walls);
    const step=deadline=>{const t=performance.now();try{for(;;){if(e.job.next().done){e.job=null;break;}if(performance.now()>=deadline)break;}}catch(x){console.warn("KitFacade",e.id,x);e.job=null;}
      const ms=performance.now()-t;API.stats.ms+=ms;API.stats.steps++;if(ms>8)API.stats.slow++;if(ms>API.stats.max)API.stats.max=ms;if(!e.job){e.line=null;left--;return true;}return false;};
    if(window.BuildQueue?.slices)BuildQueue.slices("kit-facade "+e.id,step,()=>{const p=G.P||G.camera.position;return 200+Math.hypot(e.b.c[0]-p.x,e.b.c[1]-p.z);});// 창과 벽 조각이 먼저 서게 뒤로 민다
    else{const run=()=>{if(!step(performance.now()+3))requestAnimationFrame(run);};run();}};
  // 구역 모듈은 저마다 늦게 벽을 다시 짓는다. 꼭대기 높이가 자료와 같아진 건물부터 붙인다.
  // 다 읽고 나서도 다르면: 대장 높이가 같고 통째로 오르내린 건물(불러오는 차례에 따라 땅을 다르게 재는 동이 있다)은 그만큼 옮겨 붙이고, 조금 다르면 그대로, 많이 다르면(모양이 바뀐 건물) 붙이지 않는다
  // Background traffic, planting and props need not finish together. Require
  // the actual building dimensions to hold steady after its zone has loaded.
  const look=()=>{
    const builtWalls=!left&&built();
    let settled=true;
    for(let i=0;i<wait.length;){
      const e=wait[i],top=e.b.top,h=e.b.h,dy=top-e.top,a=Math.abs(dy);
      if(a<=.05){go(wait.splice(i,1)[0]);continue;}
      const roof=e.b.mesh?.userData?.facadeSurveyTop;
      if(!builtWalls||e.prevTop!==top||e.prevH!==h||e.prevRoof!==roof||e.calm==null){
        e.calm=0;e.prevTop=top;e.prevH=h;e.prevRoof=roof;
      }else if(e.calm<16)e.calm++;
      // A new custom exterior can retain its declared height even after
      // the walls move. Hold metre-scale mismatches for a new survey.
      if(e.calm>=5&&(a<=1||!e.b.mesh?.userData?.zoneSouthCustom)){
        const canShift=a<3&&Math.abs(h-e.h)<.06;
        if(canShift){
          // A separate roof can lower the reported maximum without moving the walls.
          const delta=roof>top&&Math.abs(roof-e.top)<a?roof-e.top:dy;
          if(Math.abs(delta)>.05)e.shift=delta;
        }
        if(canShift||a<=1.2){go(wait.splice(i,1)[0]);continue;}
      }
      if(e.calm<16)settled=false;
      i++;
    }
    if(!left&&settled){
      if(!API.ready){
        // A few substring views can keep the entire decoded map alive.
        // Detach small leftovers once. Keep the late-building retry path.
        if(wait.length&&typeof structuredClone==="function"&&wait.reduce((n,e)=>n+e.line.length,0)<=65536){
          const rows=structuredClone(wait.map(e=>e.line));
          wait.forEach((e,j)=>{e.line=rows[j];});
        }
        API.ready=true;dispatchEvent(new CustomEvent("kitfacade:ready"));
      }
      if(!wait.length)clearInterval(timer);
    }
  };
  const timer=setInterval(look,1000);look();
  setInterval(()=>{for(const e of list){const gone=!!(e.b.collapsed||e.b.ch);if(gone!==e.gone&&e.batch){e.gone=gone;e.batch.show(!gone);}}},400);
}
(function wait(n){const G=window.__g;if(G&&G.B&&G.scene&&(window.BUILDINGS?.ready||window.BUILDINGS?.off||n>60)){start().catch(x=>{console.warn("KitFacade",x);API.error=String(x);API.ready=true;});return;}if(n<400)setTimeout(()=>wait(n+1),500);})(0);
})();
