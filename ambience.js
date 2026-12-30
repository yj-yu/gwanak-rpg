/* 녹음 환경음 (ambience.js) ─ 정기 개선 2회차(2026-12-01)
   audio.js 의 합성 바람, 새, 풀벌레 위에 실제로 녹음한 CC0 소리 다섯 겹을 깐다.
   새(낮, 봄~가을), 매미(여름 낮), 풀벌레(밤, 봄~가을), 비(비 오는 날, 겨울엔 눈이라 끔), 물소리(자하연, 버들골 물가, 산 계곡 근처), 바람(산 높은 곳, 3회차).
   건물 안 겹: 학생식당 웅성거림과 식판 소리(식당 건물 안, 끼니때 가장 큼, 7회차).
   한 번씩 나는 소리: 까마귀(산비탈 낮, 겨울엔 캠퍼스에서도, 4회차), 딱따구리 드러밍(산 숲 낮, 늦겨울~봄에 잦음, 5회차), 까치(캠퍼스 낮, 겨울 둥지 철에 잦음, 6회차).
   - 파일은 audio/amb/*.ogg(Opus) 와 .mp3(옛 Safari). 출처는 audio/amb/SOURCES.md.
   - 처음 필요해질 때만 받아 디코드한다. 가벼운 기기는 30초 넘게 무음이면 압축한 원본과 재생 시점만 남긴다.
   - audio.js 의 환경음 버스(bus.amb)에 붙으므로 설정의 '환경음' 볼륨과 건물 안 먹먹함을 그대로 따른다.
   - 끄기: 설정 > 소리 > '녹음 환경음' 체크 해제(__audio.S.ambRec=false) 또는 주소에 ?amb=0.
   - 디버그: window.__amb.state() */
(()=>{"use strict";
if(/[?&]amb=0\b/.test(location.search))return;
const DIR="audio/amb/";
// v: 최대 크기(버스 앞), 파일은 모두 RMS -30 dBFS 로 맞춰 둠
const L={
  birds:{v:0.55},cicada:{v:0.42},crickets:{v:0.38},rain:{v:0.75},stream:{v:0.6},wind:{v:0.5},
  cafeteria:{v:0.5,bus:"ambIn"}// 7회차: 건물 안 소리라 바깥 먹먹함(bus.amb) 대신 안쪽 버스(bus.ambIn)에 붙는다
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let ext=null,started=false,lastT=0,checkT=0,streamT=0,streamD=1e9,jahaD=1e9;
const WX={rain:false,heavy:false};
addEventListener("gwanak:weather",e=>{const d=e.detail||{};WX.seen=true;WX.rain=!!d.rain;WX.heavy=!!d.heavy;});
// 이 파일은 defer 라 첫 날씨 알림을 놓칠 수 있다. 알림을 한 번도 못 받았으면 npc-mind 가 body 에 다는 mind-rain 표시를 본다(3회차)
function rainSync(){if(!WX.seen&&document.body)WX.rain=document.body.classList.contains("mind-rain");}
function pickExt(){try{const a=document.createElement("audio");if(a.canPlayType('audio/ogg; codecs="opus"'))return ".ogg";}catch(e){}return ".mp3";}
function season(g){const s=document.body&&document.body.dataset.season;if(s)return s;
  try{const m=new Date(2026,2,2+g.dayIdx()).getMonth()+1;return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}catch(e){return "spring";}}
function decode(id,o,A){ext=ext||pickExt();
  const file=o.encoded?Promise.resolve(o.encoded):fetch(DIR+id+ext).then(r=>{if(!r.ok)throw new Error(r.status);return r.arrayBuffer();});
  return file.then(b=>new Promise((ok,no)=>{
      // 디코더는 받은 메모리를 가져간다. 작은 원본을 남겨야 오프라인에서도 다시 들린다.
      if(window.__lean)o.encoded=b;
      if(parked)return ok(null);
      const p=A.ctx.decodeAudioData(o.encoded?b.slice(0):b,ok,no);if(p&&p.then)p.then(ok,no);
    }));
}
function load(id,A){const o=L[id];if(o.loading||o.src)return;o.loading=true;
  decode(id,o,A)
    .then(buf=>{const ctx=A.ctx,bus=A.bus&&(A.bus[o.bus||"amb"]||A.bus.amb);if(!buf||parked||!bus){o.loading=false;return;}
      const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;
      const g=ctx.createGain();g.gain.value=0;let tail=g;
      if(ctx.createStereoPanner){o.pan=ctx.createStereoPanner();g.connect(o.pan);tail=o.pan;}
      tail.connect(bus);s.connect(g);
      // 겹마다 다른 자리에서 시작해서 여러 겹이 같이 돌 때 반복이 덜 드러나게
      const t=ctx.currentTime,offset=o.zero==null||t<o.zero?Math.random()*buf.duration:(t-o.zero)%buf.duration;
      s.start(0,offset);o.zero=t-offset;o.src=s;o.g=g;o.loading=false;o.failed=0;})
    .catch(()=>{o.encoded=null;o.loading=false;o.failed=(o.failed||0)+1;if(o.failed>=3)o.dead=true;});}
// 가까운 물: 자하연(연못 가장자리 근처), 산 계곡(OSM 물길 선분). 2초마다만 계산
function nearWater(g,P){
  let d=1e9;
  try{for(const A of [g.JAHA,g.BUDLE]){if(!A||!A.p)continue;const isJ=A===g.JAHA;let cx=0,cz=0;for(const q of A.p){cx+=q[0];cz+=q[1];}cx/=A.p.length;cz/=A.p.length;
      const dd=Math.hypot(P.x-cx,P.z-cz)-(isJ?25:60);if(dd<d)d=dd;}}catch(e){}
  jahaD=d;
  // 산 계곡만 센다(캠퍼스 안 물길은 복개, 콘크리트 수로가 많아 정문 앞 찻길에서 물소리가 나면 어색하다. mountain-streams.js 와 같은 경계)
  const bd=g.D&&g.D.bounds,inCampus=(x,z)=>bd&&x>=bd[0]&&x<=bd[2]&&z>=bd[1]&&z<=bd[3];
  try{const st=g.D&&g.D.hiking&&g.D.hiking.streams;if(st&&!inCampus(P.x,P.z))for(const s of st){const p=s.p;if(!p)continue;
      for(let i=1;i<p.length;i++){const ax=p[i-1][0],az=p[i-1][1],bx=p[i][0],bz=p[i][1];
        if(Math.abs(P.x-ax)>200&&Math.abs(P.x-bx)>200)continue;if(inCampus(ax,az))continue;if(Math.abs(P.z-az)>200&&Math.abs(P.z-bz)>200)continue;
        const vx=bx-ax,vz=bz-az,l2=vx*vx+vz*vz||1;const t=clamp(((P.x-ax)*vx+(P.z-az)*vz)/l2,0,1);
        const dd=Math.hypot(P.x-ax-vx*t,P.z-az-vz*t);if(dd<d)d=dd;}}}catch(e){}
  return d;}
/* 까마귀(4회차, 2026-12-03): 관악산 비탈에서 낮에 가끔 '까악 까악'. 겨울엔 캠퍼스 평지에서도 가끔(서울 겨울 까마귀).
   반복 겹이 아니라 한 번씩 나는 소리라 귀에 덜 질린다. 한 번 울 때 2~4번, 매번 높낮이와 좌우 자리를 조금씩 바꾼다. 무리 소리(crows)는 높은 곳에서 드물게.
   파일 crow(0.55초, 3KB), crows(9초, 43KB). 처음 울 차례가 올 때 받는다. */
const CALL={crow:{},crows:{},woodpecker:{},magpie:{}};let callT=25+Math.random()*30,callN=0,crowK=0;
function loadOne(id,A){const o=CALL[id];if(o.buf||o.loading||o.dead)return;o.loading=true;
  decode(id,o,A).then(buf=>{o.buf=parked?null:buf;o.loading=false;o.failed=0;})
    .catch(()=>{o.encoded=null;o.loading=false;o.failed=(o.failed||0)+1;if(o.failed>=3)o.dead=true;});}
// 이미 예약한 소리는 재생 노드가 끝까지 보관한다. 다음 울음용 사본만 놓는다.
function restCall(o,k,t){
  if(k>.05||!o.buf)o.quiet=null;
  else if(t-(o.quiet??=t)>30)o.buf=o.quiet=null;
}
function playOne(A,buf,at,vol,pan,rate){const ctx=A.ctx,bus=A.bus&&A.bus.amb;if(!bus||!buf)return;
  const s=ctx.createBufferSource();s.buffer=buf;s.playbackRate.value=rate;const g=ctx.createGain();g.gain.value=vol;let tail=g;
  if(ctx.createStereoPanner){const pn=ctx.createStereoPanner();pn.pan.value=pan;g.connect(pn);tail=pn;}
  tail.connect(bus);s.connect(g);s.start(at);s.onended=()=>{try{tail.disconnect();g.disconnect();}catch(e){}};}
function crowCall(A,k,force){const c=CALL.crow,f=CALL.crows;
  if(!c.buf){loadOne("crow",A);return false;}
  const t=A.ctx.currentTime+0.05,pan=(Math.random()*2-1)*0.7,far=0.55+Math.random()*0.45,vol=0.42*clamp(k,0.3,1)*far;
  if((force==="crows"||(!force&&k>0.7&&Math.random()<0.25))&&f.buf){playOne(A,f.buf,t,vol*0.9,pan*0.6,0.95+Math.random()*0.1);}
  else{if(!f.buf&&k>0.7)loadOne("crows",A);
    const n=2+Math.floor(Math.random()*3),base=0.9+Math.random()*0.16;let at=t;
    for(let i=0;i<n;i++){playOne(A,c.buf,at,vol*(1-i*0.08),pan,base*(0.97+Math.random()*0.06));at+=0.42+Math.random()*0.38;}}
  callN++;return true;}
/* 딱따구리(5회차, 2026-12-06): 관악산 숲에서 낮에 가끔 '따다다닥'. 관악구 생태지도에 오색딱따구리가 자주 나오는 종으로 올라 있다.
   드러밍은 짝을 찾고 자리를 알리는 소리라 늦겨울~봄(2~5월)에 가장 잦고, 여름 가을엔 드물다. 비 오는 날, 밤, 건물 안엔 없음.
   파일 woodpecker(6.4초, 27KB): CC0 나무 두드림 녹음에서 '톡' 하나씩 잘라 초당 14~20번 연타로 엮은 1.6초짜리 드러밍 4가지.
   한 번 들릴 때 같은 자리(같은 새)에서 1~3번, 사이 2~6초 쉰다. 처음 들으면 한 번만 알림. */
const WP_SEG=1.6,WP_N=4;let wpT=40+Math.random()*40,wpN=0,wpK=0;
function wpPlay(A,k){const o=CALL.woodpecker;if(!o.buf){loadOne("woodpecker",A);return false;}
  const ctx=A.ctx,bus=A.bus&&A.bus.amb;if(!bus)return false;
  const pan=(Math.random()*2-1)*0.8,far=0.45+Math.random()*0.55,vol=0.5*clamp(k,0.3,1)*far,rate=0.92+Math.random()*0.16;
  const n=1+Math.floor(Math.random()*3);let at=ctx.currentTime+0.05;
  for(let i=0;i<n;i++){const seg=Math.floor(Math.random()*WP_N);
    const s=ctx.createBufferSource();s.buffer=o.buf;s.playbackRate.value=rate*(0.98+Math.random()*0.04);
    const g=ctx.createGain();g.gain.value=vol*(1-i*0.1);let tail=g;
    if(ctx.createStereoPanner){const pn=ctx.createStereoPanner();pn.pan.value=pan;g.connect(pn);tail=pn;}
    tail.connect(bus);s.connect(g);s.start(at,seg*WP_SEG,WP_SEG-0.02);s.onended=()=>{try{tail.disconnect();g.disconnect();}catch(e){}};
    at+=WP_SEG/rate+2+Math.random()*4;}
  wpN++;wpHint();return true;}
function wpHint(){if(navigator.webdriver)return;try{const K="gwanak-amb-hint-v1",d=JSON.parse(localStorage.getItem(K)||"{}");if(d.wp)return;d.wp=1;localStorage.setItem(K,JSON.stringify(d));}catch(e){return;}
  const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
  setTimeout(()=>{try{const g=window.__g;g&&g.toast&&g.toast(L("🪵 어디선가 따다다닥, 딱따구리가 나무를 두드린다. 관악산에 자주 보이는 오색딱따구리일지도","🪵 Rat-a-tat somewhere nearby: a woodpecker drumming on a tree. Maybe a great spotted woodpecker, a regular on Gwanaksan"));}catch(e){}},1800);}
/* 까치(6회차, 2026-12-07): 캠퍼스 평지와 낮은 비탈에서 낮에 가끔 '깍깍깍'. 서울시의 상징 새이고 캠퍼스에서 가장 흔한 텃새.
   12~3월은 높은 나무에 둥지를 짓는 철이라 겨울에 가장 시끄럽고, 여름엔 덜하다. 건물 안, 큰비, 밤엔 없음. 산 위(해발 110m 위)는 까마귀 몫.
   파일 magpie(16.2초, ogg 45KB): Freesound CC0 녹음 두 곡에서 자른 1.8초 칸 9개. 0~5 수다(깍깍깍), 6~8 짧은 경계음(짹!).
   한 번 들릴 때 수다 1~2번, 가끔 경계음 2~3번. 처음 들으면 한 번만 알림. */
const MP_SEG=1.8,MP_CHAT=6,MP_ALL=9;let mpT=20+Math.random()*25,mpN=0,mpK=0;
function mpSeg(A,buf,seg,at,vol,pan,rate){const ctx=A.ctx,bus=A.bus&&A.bus.amb;
  const s=ctx.createBufferSource();s.buffer=buf;s.playbackRate.value=rate;const g=ctx.createGain();g.gain.value=vol;let tail=g;
  if(ctx.createStereoPanner){const pn=ctx.createStereoPanner();pn.pan.value=pan;g.connect(pn);tail=pn;}
  tail.connect(bus);s.connect(g);s.start(at,seg*MP_SEG,MP_SEG-0.02);s.onended=()=>{try{tail.disconnect();g.disconnect();}catch(e){}};}
function mpPlay(A,k,force){const o=CALL.magpie;if(!o.buf){loadOne("magpie",A);return false;}
  const ctx=A.ctx,bus=A.bus&&A.bus.amb;if(!bus)return false;
  const pan=(Math.random()*2-1)*0.75,far=0.5+Math.random()*0.5,vol=0.3*clamp(k,0.3,1)*far,rate=0.94+Math.random()*0.12;
  let at=ctx.currentTime+0.05;
  if(force==="alarm"||(!force&&Math.random()<0.22)){const n=2+Math.floor(Math.random()*2);
    for(let i=0;i<n;i++){mpSeg(A,o.buf,MP_CHAT+Math.floor(Math.random()*(MP_ALL-MP_CHAT)),at,vol*0.85,pan,rate*(0.97+Math.random()*0.06));at+=0.55+Math.random()*0.5;}}
  else{const n=1+(Math.random()<0.4?1:0);let last=-1;
    for(let i=0;i<n;i++){let seg=Math.floor(Math.random()*MP_CHAT);if(seg===last)seg=(seg+1)%MP_CHAT;last=seg;
      // 둘째 울음은 다른 새가 받아 주는 것처럼 좌우를 옮긴다
      mpSeg(A,o.buf,seg,at,vol*(i?0.8:1),i?clamp(-pan*0.8,-1,1):pan,rate*(0.98+Math.random()*0.04));at+=1.6+Math.random()*1.4;}}
  mpN++;mpHint();return true;}
function mpHint(){if(navigator.webdriver)return;try{const K="gwanak-amb-hint-v1",d=JSON.parse(localStorage.getItem(K)||"{}");if(d.mp)return;d.mp=1;localStorage.setItem(K,JSON.stringify(d));}catch(e){return;}
  const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
  setTimeout(()=>{try{const g=window.__g;g&&g.toast&&g.toast(L("🐦 깍깍깍, 까치다. 서울시를 상징하는 새로, 겨울부터 이른 봄까지는 높은 나무에 둥지를 짓느라 바쁘다. 까치가 울면 반가운 손님이 온다던데","🐦 Kkak kkak kkak: a magpie, Seoul's symbol bird. From winter to early spring they're busy building nests in tall trees. They say a magpie's call means a welcome guest is coming"));}catch(e){}},1500);}
/* 학생식당(7회차, 2026-12-08): 식당 건물 안에 들어가면 웅성거림과 숟가락, 식판 소리. Freesound maatre "College_Cafeteria"(CC0) 24초 반복.
   식당은 campus.json 의 k:"food"(자하연식당, 제3·제4식당, 공대간이식당, 교수회관 등)와 식당이 있는 학생회관(63), 동원관(113), 관악사(901).
   뜨란채(127, 숙소)는 뺀다. 카페(Caffè Pascucci)는 조용한 편이라 0.45배. 끼니때(점심 11:30~13:30, 저녁 17:30~19) 가장 크고 아침은 반쯤, 그 밖에는 한산, 밤 20:30~7시엔 문 닫음. */
const CAF_D={"63":1,"113":1,"901":1},CAF_NO={"127":1};
function cafK(b,h){if(!b)return 0;const d=String(b.dong||"");if(CAF_NO[d])return 0;if(b.k!=="food"&&!CAF_D[d])return 0;
  const cafe=/카페|caff|coffee|커피/i.test(b.name||"")?0.45:1;
  if(h<7||h>=20.5)return 0;
  const bump=(a,b2,lo,hi)=>h>=a-0.5&&h<b2+0.5?(h<a?lo+(hi-lo)*(h-a+0.5)/0.5:h>=b2?hi-(hi-lo)*(h-b2)/0.5:hi):0;
  return cafe*clamp(Math.max(0.22,bump(11.5,13.5,0.22,1),bump(17.5,19,0.22,0.85),bump(8,9,0.22,0.45))*(h>=20?(20.5-h)/0.5:1),0,1);}
let cafHinted=false;
function cafHint(){if(cafHinted||navigator.webdriver)return;cafHinted=true;try{const K="gwanak-amb-hint-v1",d=JSON.parse(localStorage.getItem(K)||"{}");if(d.caf)return;d.caf=1;localStorage.setItem(K,JSON.stringify(d));}catch(e){return;}
  const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;
  setTimeout(()=>{try{const g=window.__g;g&&g.toast&&g.toast(L("🍽️ 달그락, 웅성웅성. 끼니때 식당은 늘 이렇다. 정오 종이 울리기 전 11시 반쯤 오면 줄이 훨씬 짧다","🍽️ Clatter and chatter: a cafeteria at mealtime. Come around 11:30, before the noon rush, and the line is much shorter"));}catch(e){}},2500);}
function restLoop(o){
  o.src.stop();o.src.disconnect();o.g.disconnect();o.pan?.disconnect();
  // A suspended audio clock can keep stopped nodes alive until the next resume.
  // Drop the decoded clip now. Some engines refuse buffer changes after start.
  if(parked)try{o.src.buffer=null;}catch{}
  o.src=o.g=o.pan=o.quiet=null;
}
// audio.js suspends the audio clock when the tab is hidden. Keep a short
// switch seamless, then retain only the encoded clips and loop offsets.
let parked=false;
if(window.__lean){
  let alarm;
  function restHidden(){
    if(!document.hidden||parked)return;
    parked=true;
    for(const id in L)if(L[id].src)restLoop(L[id]);
    for(const id in CALL)CALL[id].buf=CALL[id].quiet=null;
  }
  document.addEventListener("visibilitychange",()=>{
    clearTimeout(alarm);
    if(document.hidden)alarm=setTimeout(restHidden,30000);
    else if(parked){parked=false;checkT=streamT=0;}
  });
  document.addEventListener("freeze",restHidden);
}
const ST={};
function tick(now){requestAnimationFrame(tick);
  const A=window.__audio,g=window.__g;if(!A||!A.ctx||!A.bus||!g||!g.P||document.hidden)return;
  const dt=Math.min(0.2,(now-lastT)/1000||0);lastT=now;checkT-=dt;if(checkT>0)return;checkT=0.5;// 0.5초마다면 충분(크기는 setTargetAtTime 으로 부드럽게)
  const ctx=A.ctx,t=ctx.currentTime,P=g.P,S=A.S;
  // 음소거해도 출력을 연 브라우저의 시계는 계속 돈다. 들리지 않는 녹음은 새로 풀지 않는다.
  const on=ctx.state==="running"&&S.ambRec!==false&&!S.mute&&(S.master??1)>0&&(S.amb??1)>0;
  const h=((g.t||0)%1440)/60,se=season(g),winter=se==="winter";
  const hA=g.hAt?g.hAt(P.x,P.z):0;
  streamT-=0.5;if(streamT<=0){streamT=2;streamD=nearWater(g,P);}
  const dayK=h>=5.5&&h<19?clamp(Math.min((h-5.5)/1,(19-h)/1),0,1):0;// 새벽과 저녁 1시간에 걸쳐 들고 남
  const nightK=(h>=19.5||h<4.8)?clamp(Math.min(h>=19.5?(h-19.5)/0.8:1,h<4.8?(4.8-h)/0.6:1),0,1):0;
  rainSync();const wet=WX.rain&&!winter;
  const green=clamp(0.45+(hA>60?0.35:0)+(jahaD<120?0.3:0),0,1);// 산비탈, 연못, 버들골 근처는 새가 많다
  const want={
    birds:on&&!winter&&!WX.rain?dayK*green*(se==="summer"?0.7:1):(on&&winter&&!WX.rain?dayK*0.25*green:0),
    cicada:on&&se==="summer"&&!WX.rain&&h>=9&&h<18.5?clamp(Math.min((h-9)/1.5,(18.5-h)/1),0,1)*(hA>40||jahaD<150?1:0.6):0,
    crickets:on&&!winter&&!WX.heavy?nightK*(se==="autumn"?1:se==="summer"?0.85:0.5):0,
    rain:on&&wet?(WX.heavy?1:0.6):0,
    stream:on?clamp(1-streamD/70,0,1)*(WX.rain?1:0.8):0,
    // 바람(3회차): 산으로 오를수록(해발 120m 위부터, 420m 위에서 가장 셈), 겨울과 폭우엔 조금 더. 캠퍼스 평지에선 합성 바람만
    // 학생식당(7회차): 식당 건물 안에서만. 비 오는 날은 바깥 대신 식당에 모여 조금 더 붐빈다
    cafeteria:on&&P.inside?clamp(cafK(P.inside,h)*(WX.rain?1.15:1),0,1):0,
    wind:on?clamp(clamp((hA-120)/300,0,1)*(winter?1:0.8)+(WX.heavy&&!winter?0.25:0)+(winter&&hA>60?0.1:0),0,1):0,
  };
  if(want.cafeteria>0.3)cafHint();
  // 물소리가 클 때 새 소리 살짝 줄이기(두 녹음이 겹치면 탁하다)
  want.birds*=1-0.4*want.stream;
  for(const id in L){const o=L[id],w=want[id]||0;ST[id]=w;
    if(w>0.01&&!o.src&&!o.dead)load(id,A);
    if(window.__lean&&o.src){
      if(w>0)o.quiet=null;
      else if(t-(o.quiet??=t)>30&&o.g.gain.value<.0001)restLoop(o);
    }
    if(o.g){const v=w*o.v*(P.riding&&id!=="rain"?0.5:1);o.g.gain.setTargetAtTime(v,t,id==="rain"?1.2:id==="cafeteria"?0.6:2.5);
      if(o.pan)o.pan.pan.setTargetAtTime(id==="stream"||id==="cafeteria"?0:Math.sin(now/9000+id.length)*0.25,t,2);}}
  // 까마귀: 낮, 바깥, 큰비 아닐 때. 산으로 오를수록(해발 60m 위부터) 자주
  crowK=on&&!P.inside&&!WX.heavy&&dayK>0.5?clamp(clamp((hA-60)/120,0,1)+(winter?0.35:0),0,1):0;
  const strength=crowK*(P.riding?0.5:1),flock=strength>0.7;
  if(crowK>0.05){if(!CALL.crow.buf)loadOne("crow",A);
    if(flock&&CALL.crows.encoded&&!CALL.crows.buf)loadOne("crows",A);
    if(callT>0)callT-=0.5;
    if(callT<=0&&!CALL.crow.loading&&!(flock&&CALL.crows.loading)){crowCall(A,strength);callT=(35+Math.random()*50)/Math.max(0.35,crowK);}}
  // 딱따구리: 산 숲(해발 50m 위, 220m 위에서 가장 잦음) 낮 7~17시, 비 없고 바깥. 늦겨울~봄에 잦다(겨울은 2월 무렵 드러밍이 시작되는 것을 반쯤 반영)
  const wpSe=se==="spring"?1:se==="winter"?0.55:se==="autumn"?0.4:0.35;
  wpK=on&&!P.inside&&!WX.rain&&h>=7&&h<17?clamp((hA-50)/170,0,1)*wpSe:0;
  if(wpK>0.05){if(!CALL.woodpecker.buf)loadOne("woodpecker",A);if(wpT>0)wpT-=0.5;
    if(wpT<=0&&!CALL.woodpecker.loading){if(!P.riding)wpPlay(A,wpK);wpT=(60+Math.random()*80)/Math.max(0.3,wpK);}}
  // 까치: 캠퍼스 평지와 낮은 비탈(해발 110m 아래, 오를수록 줄어듦) 낮 6:30~18시, 바깥, 큰비 아닐 때. 둥지 철인 겨울에 가장 잦다
  const mpSe=winter?1:se==="spring"?0.85:se==="autumn"?0.7:0.5;
  mpK=on&&!P.inside&&!WX.heavy&&h>=6.5&&h<18?clamp(1-(hA-50)/60,0,1)*mpSe*(WX.rain?0.4:1):0;
  if(mpK>0.05){if(!CALL.magpie.buf)loadOne("magpie",A);if(mpT>0)mpT-=0.5;
    if(mpT<=0&&!CALL.magpie.loading){mpPlay(A,mpK*(P.riding?0.6:1));mpT=(40+Math.random()*55)/Math.max(0.35,mpK);}}
  if(window.__lean){
    restCall(CALL.crow,crowK,t);restCall(CALL.crows,flock?1:0,t);
    restCall(CALL.woodpecker,wpK,t);restCall(CALL.magpie,mpK,t);
  }
}
function boot(){if(started)return;started=true;requestAnimationFrame(tick);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
window.__amb={state(){const o={};for(const id in L){const x=L[id];o[id]={want:+(ST[id]||0).toFixed(2),loaded:!!x.src,gain:x.g?+x.g.gain.value.toFixed(3):0,dead:!!x.dead};}return {ext,streamD:Math.round(streamD),jahaD:Math.round(jahaD),layers:o,crow:{k:+crowK.toFixed(2),next:Math.round(callT),calls:callN,loaded:!!CALL.crow.buf,flock:!!CALL.crows.buf},woodpecker:{k:+wpK.toFixed(2),next:Math.round(wpT),calls:wpN,loaded:!!CALL.woodpecker.buf},magpie:{k:+mpK.toFixed(2),next:Math.round(mpT),calls:mpN,loaded:!!CALL.magpie.buf}};},
  // 디버그: __amb.caw() 한 번 울리기, __amb.caw("crows") 무리
  caw(kind){const A=window.__audio;if(!A||!A.ctx)return false;if(kind==="crows"&&!CALL.crows.buf){loadOne("crows",A);loadOne("crow",A);return false;}return crowCall(A,1,kind||"crow");},
  // 디버그: __amb.peck() 딱따구리 한 번(파일을 아직 안 받았으면 받기 시작하고 false)
  peck(){const A=window.__audio;if(!A||!A.ctx)return false;return wpPlay(A,1);},
  // 디버그: __amb.kkak() 까치 한 번, __amb.kkak("alarm") 경계음
  kkak(kind){const A=window.__audio;if(!A||!A.ctx)return false;return mpPlay(A,1,kind||"chat");},
  files:["birds","cicada","crickets","rain","stream","wind","cafeteria"],calls:["crow","crows","woodpecker","magpie"],
  // audio.js 가 합성 새, 풀벌레, 바람을 녹음과 겹치지 않게 줄일 때 읽는 값(0~1, 실제로 깔려 있는 겹만)
  level(id){const x=L[id];return x&&x.src&&x.g?clamp(x.g.gain.value/x.v,0,1):0;}};
})();
