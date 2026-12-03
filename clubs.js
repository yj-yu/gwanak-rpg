/* 관악 RPG 동아리 시스템: 소개제 부스 미니게임과 가입(겸업 최대 3개), 동아리 목록(실제 오래된 동아리 34곳, 가명 모드),
   학관 동방(활동, 쉬기, 꾸미기, 동방 등급), 동아리 안 직급(신입→부원→임원→회장), 동아리마다 패시브 1, 액티브 1 스킬,
   낭만 게이지와 '동방 상주' 학점 디버프, 학기말 엔딩, 메인 퀘스트 「잃어버린 동아리 연감」 1~2장, 크로스오버 퀘스트(C1~C6, C8).
   데이터는 clubs-data.js(window.CLUB_DATA). rpg-life.js 다음에 붙고 window.RPGX 고리를 체인한다(rpg-life와 같은 방식).
   저장: RPGSave.register("clubs") → 저장 파일 ext.clubs. 가명 모드는 localStorage gwanak-clubs-alias에도 남긴다.
   공개 API: window.Clubs (open, join, leave, activity, useSkill, fairOn, roman, state, …). 전설 6집(legends/p06)과는 별개의 시스템이다. */
(function(){
"use strict";
if(window.__clubs)return;window.__clubs=true;
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rr()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const won=n=>Math.round(n).toLocaleString("ko-KR")+"원";
let G=null,A=null,R=null,X=null,DATA=null,BY={};
const MAXJOIN=3,ALIAS_KEY="gwanak-clubs-alias";
const fresh=()=>({v:1,joined:[],pts:{},room:{},roman:0,stamps:[],boothN:0,actN:0,cool:{},buffs:[],
  day:{d:-1,act:{},hrs:0,booth:0},debuff:false,yb:{ch:1,done:[],pages:[]},cross:{},crossDone:[],crossWin:[],endSeen:-1,fairSeen:-1,log:[]});
let C=fresh();
const aliasOn=()=>{try{return localStorage.getItem(ALIAS_KEY)==="1";}catch(_){return false;}};
const nm=c=>(c=typeof c==="string"?BY[c]:c)?(aliasOn()?c.a:c.n):"?";
const day=()=>G.dayIdx(),H=()=>G.hourOf(),wd=()=>G.wday();
const card=(t,s,h)=>G.cardOpen(t,s,h);
const xp=(n,why)=>A.xp(n,why);
const give=id=>{try{if(X._.ITEMS[id])X._.give(id,true);}catch(_){}};
const bn=b=>b?(b.label||b.name||""):"";
const isStudent=()=>R&&R.role==="student";
const canJoin=()=>R&&R.started&&!["cat","duck"].includes(R.role);
const log=t=>{C.log.unshift(t);if(C.log.length>12)C.log.pop();};
const dayReset=()=>{if(C.day.d!==day())C.day={d:day(),act:{},hrs:0,booth:0};};

/* ───────── 직급, 패시브 ───────── */
const rankIdx=id=>{const p=C.pts[id]||0;let i=0;DATA.RANKS.forEach((r,k)=>{if(p>=r[0])i=k;});return i;};
const rankName=id=>DATA.RANKS[rankIdx(id)][1];
const nextRank=id=>{const i=rankIdx(id);return DATA.RANKS[i+1]||null;};
const pasSum=k=>{let s=0;for(const id of C.joined){const f=(BY[id]&&BY[id].pas.fx)||{};if(f[k])s+=f[k];}return s;};
const buffSum=k=>{let s=0;for(const b of C.buffs)if(b.k===k&&b.until>G.t)s+=b.v;return s;};
const roomOf=id=>C.room[id]||(C.room[id]={deco:[]});
const decoSum=(id,k)=>{let s=0;for(const d of roomOf(id).deco){const D=DATA.DECO.find(x=>x.id===d);if(D&&D.fx[k])s+=D.fx[k];}return s;};
const roomLv=id=>{const n=roomOf(id).deco.length+rankIdx(id);return DATA.ROOMLV[cl(Math.floor(n/2),0,DATA.ROOMLV.length-1)];};
function xpMulClub(){if(!R||!R.started||!G)return 1;let m=1+pasSum("xp")+buffSum("xp");const h=H();if(h>=22||h<4)m+=pasSum("night");if(h<9)m+=pasSum("dawn");if(wd()>=5)m+=pasSum("weekend");return m;}
function addRoman(n,why){if(n>0)n=n*(1+pasSum("roman"));const b=C.roman;C.roman=cl(C.roman+n,0,100);if(Math.floor(C.roman/25)>Math.floor(b/25)&&n>0)G.toast(`💖 낭만 ${Math.round(C.roman)}! ${C.roman>=75?"캠퍼스가 반짝인다":"아는 얼굴이 늘었다"}`);if(why&&n>=3)log(`낭만 +${Math.round(n)} ${why}`);}

/* ───────── 장소 ───────── */
const areaPt=(n,r)=>{const a=G.D.a.find(a=>a.n===n);if(!a)return null;const c=[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];return {c,top:G.hAt(c[0],c[1])-6,label:n,point:true,r:r||45};};
const bld=re=>G.NAMED.find(b=>re.test(b.name))||null;
function place(k){switch(k){
  case "SU":return G.SU;case "gym":return bld(/^체육관/)||G.SU;case "eng":return (G.BYDONG&&G.BYDONG.get("301"))||bld(/\(301\)/)||bld(/301/)||G.SU;
  case "field":return areaPt("대운동장",110)||G.SU;case "budle":return areaPt("버들골",80)||G.SU;case "jaha":return areaPt("자하연",40)||G.SU;
  case "pungsan":return (window.Pungsan&&Pungsan.ready&&Pungsan.venue())||areaPt("버들골",80)||G.SU;// 공연 단계는 풍산마당 무대(pungsan.js)
  case "dure":return bld(/두레문예관/)||G.SU;// 67동 학생 전용 블랙박스 극장, 연습실(dure.js). 퀘스트 단계 at:"dure" 로 쓴다
  case "gate":return {c:[G.GATE[0],G.GATE[1]],top:G.hAt(G.GATE[0],G.GATE[1])-6,label:"정문",point:true,r:35};}return G.SU;}
const isBld=t=>!!t&&!t.point;
const placeName=k=>{const t=place(k);return isBld(t)?bn(t):t.label;};
function atPoint(k){const t=place(k);if(!t||isBld(t)||G.P.inside)return false;return Math.hypot(G.P.x-t.c[0],G.P.z-t.c[1])<(t.r||40);}
function warp(k){const t=place(k);if(!t)return;if(G.P.inside)G.exitBuilding();let x,z;if(isBld(t)){const d=G.NODES[t.door]||t.c;const f=G.freeSpot(d[0],d[1],t.c[0],t.c[1]);x=f[0];z=f[1];}else{x=t.c[0]+4;z=t.c[1]+4;}G.P.x=x;G.P.z=z;G.markSide();}

/* ───────── 미니게임 (카드 안) ───────── */
// window.__clubAuto=true/false 이면 결과를 바로 낸다(자동 테스트용)
function mgTiming(title,sub,tries,cb){if(window.__clubAuto!==undefined){cb(window.__clubAuto?tries:0,tries);return;}
  let hits=0,t=0,left=tries,pos=0,dir=1,lo=0,hi=0,tm=null;
  const zone=()=>{const w=16+rr()*10;lo=8+rr()*(84-w);hi=lo+w;};zone();
  card(title,sub,`<p>바늘이 초록 칸에 왔을 때 <b>지금!</b> (${tries}번 기회)</p><div style="position:relative;height:22px;background:#333;border-radius:6px;margin:8px 0"><div id="clZone" style="position:absolute;top:0;bottom:0;background:#3c9a4a;border-radius:4px"></div><div id="clNeedle" style="position:absolute;top:-3px;bottom:-3px;width:4px;background:#ffd34d"></div></div><p class="note" id="clMsg">남은 기회 ${left}</p>`);
  const draw=()=>{const z=$("clZone"),n=$("clNeedle");if(!z||!n){clearInterval(tm);return;}z.style.left=lo+"%";z.style.width=(hi-lo)+"%";n.style.left=pos+"%";};
  tm=setInterval(()=>{t++;pos+=dir*(1.6+0.25*(tries-left));if(pos>=100){pos=100;dir=-1;}if(pos<=0){pos=0;dir=1;}draw();},16);draw();
  G.act("지금!",()=>{const ok=pos>=lo-1&&pos<=hi+1;if(ok)hits++;left--;const m=$("clMsg");if(m)m.textContent=(ok?"✅ 성공! ":"❌ 빗나감 ")+`남은 기회 ${left}`;zone();
    if(left<=0){clearInterval(tm);setTimeout(()=>cb(hits,tries),350);}},true);}
function mgMemory(title,sub,cb,len){len=len||4;if(window.__clubAuto!==undefined){cb(!!window.__clubAuto);return;}
  const pool=["🎵","⭐","🌙","🔥","🍀","💧"],seq=Array.from({length:len},()=>pk(pool));let got=[];
  card(title,sub,`<p>순서를 기억하세요</p><p style="font-size:30px;letter-spacing:6px;text-align:center" id="clSeq">${seq.join("")}</p><p class="note" id="clMsg">2초 뒤 사라집니다</p>`);
  setTimeout(()=>{const s=$("clSeq");if(!s)return;s.textContent="❔".repeat(len);const m=$("clMsg");if(m)m.textContent="순서대로 누르세요";
    for(const e of pool)G.act(e,()=>{got.push(e);const s2=$("clSeq");if(s2)s2.textContent=got.join("")+"❔".repeat(Math.max(0,len-got.length));
      if(got[got.length-1]!==seq[got.length-1]){cb(false);return;}if(got.length===len)cb(true);});},2200);}
function mgQuiz(title,sub,q,cb){if(window.__clubAuto!==undefined){cb(!!window.__clubAuto);return;}
  card(title,sub,`<p>${E(q[0])}</p>`);for(const o of shuf([q[1],q[2],q[3]]))G.act(o,()=>cb(o===q[1]));}

/* ───────── 소개제, 가입 ───────── */
function fairOn(){let e=null;try{e=window.Mind&&Mind.eventToday&&Mind.eventToday();}catch(_){}if(e&&e.id==="fair")return true;return day()%112<=13;}
function boothLimit(){return fairOn()?99:2;}
function booth(id,back){const c=BY[id];dayReset();if(C.day.booth>=boothLimit()){G.toast("오늘 홍보 부스는 다 돌았어요 (소개제 주간엔 무제한)");return;}
  C.day.booth++;C.boothN++;const sub=`${nm(c)} 부스, ${DATA.CATS[c.cat]}`;
  const done=ok=>{if(ok&&!C.stamps.includes(id))C.stamps.push(id);xp(ok?(fairOn()?14:8):4,"부스");addRoman(ok?2:1);
    card(`${c.e} ${nm(c)} 부스`,ok?"성공! 스탬프 획득":"아쉽게 실패",`<p>${E(c.d)}</p><p class="note">패시브 ${E(c.pas.n)}: ${E(c.pas.d)}, 액티브 ${E(c.act.n)}: ${E(c.act.d)}</p><p class="note">스탬프 ${C.stamps.length}개, 오늘 부스 ${C.day.booth}/${boothLimit()>9?"∞":boothLimit()}</p>`);
    if(!C.joined.includes(id)&&C.joined.length<MAXJOIN)G.act(`✍️ ${nm(c)} 가입`,()=>{join(id);clubCard(id);},true);
    G.act("다른 부스",()=>fairCard(back));G.act("닫기",G.closeCard);ybCheck();sync();};
  if(c.mg==="timing")mgTiming(`${c.e} ${nm(c)} 체험`,sub,3,h=>done(h>=2));
  else if(c.mg==="memory")mgMemory(`${c.e} ${nm(c)} 체험`,sub,done);
  else mgQuiz(`${c.e} ${nm(c)} 퀴즈`,sub,c.q,done);}
function fairCard(back){dayReset();const on=fairOn();
  card(on?"🎪 동아리 소개제":"🎪 상설 홍보 부스",on?"학관 앞 잔디, 부스가 줄지어 섰다":"학생회관 1층, 하루 2곳",`<p>${on?"전단지가 세 장, 다섯 장, 열 장 쌓인다. 부스 미니게임을 하면 스탬프를 주고, 바로 가입도 할 수 있어요.":"소개제 기간(학기 첫 2주, 동아리 박람회 주간)이 아니라 몇몇 부스만 열려 있어요."}</p>
  <p class="note">겸업 ${C.joined.length}/${MAXJOIN}, 스탬프 ${C.stamps.length}, 오늘 부스 ${C.day.booth}/${boothLimit()>9?"∞":boothLimit()}</p><div class="majors" id="clBooths" style="max-height:260px;overflow:auto"></div>`);
  const g=$("clBooths");const list=on?DATA.CLUBS:DATA.CLUBS.filter((c,i)=>(i+day())%5===0);
  for(const c of list){const bt=document.createElement("button");bt.type="button";bt.textContent=`${c.e} ${nm(c)}${C.stamps.includes(c.id)?" ✔":""}${C.joined.includes(c.id)?" (가입)":""}`;bt.title=c.d;bt.onclick=()=>booth(c.id,back);g.appendChild(bt);}
  G.act("닫기",back?()=>G.renderBuildingCard(back):G.closeCard);}
function join(id,quiet){const c=BY[id];if(!c||C.joined.includes(id))return false;if(!canJoin()){if(!quiet)G.toast("이 몸으로는 가입서를 쓸 수 없다... (냐옹)");return false;}
  if(C.joined.length>=MAXJOIN){if(!quiet)G.toast(`겸업은 최대 ${MAXJOIN}개! 동방 상주로 학점이 위험해요`);return false;}
  C.joined.push(id);C.pts[id]=(C.pts[id]||0)+(C.stamps.includes(id)?10:0);roomOf(id);
  if(!R.club){R.club=nm(c);R.cnt.club=Math.max(1,R.cnt.club||0);}
  G.P.rep+=2;xp(30,"동아리 가입");addRoman(5,"가입");G.badge("club","동아리 가입");if(C.joined.length===3)G.badge("club3","겸업 3관왕");
  G.post("관악당봇",`${nm(c)}에 새 부원이 들어왔습니다 ${c.e}`);log(`${nm(c)} 가입`);
  if(!quiet)G.toast(`${c.e} ${nm(c)} 가입! 패시브 '${c.pas.n}' 적용${C.joined.length>=2?", 겸업 "+C.joined.length+"개":""}`);ybCheck();sync();return true;}
function leave(id){const i=C.joined.indexOf(id);if(i<0)return false;C.joined.splice(i,1);log(`${nm(id)} 탈퇴`);if(R.club===nm(id)||R.club===BY[id].n)R.club=C.joined[0]?nm(C.joined[0]):null;addRoman(-3);sync();return true;}

/* ───────── 동방 ───────── */
function activity(id,b){const c=BY[id];dayReset();if(!C.joined.includes(id))return false;if(C.day.act[id]){G.toast("오늘 활동은 이미 했어요. 내일 또!");return false;}
  const r0=rankIdx(id);C.day.act[id]=1;C.day.hrs++;C.actN++;G.skipMinutes(60);
  const bonus=1+decoSum(id,"xp");C.pts[id]=(C.pts[id]||0)+Math.round(12*bonus);R.cnt.club=(R.cnt.club||0)+1;
  A.st(-6+decoSum(id,"st")*0.5);xp(Math.round(16*bonus),"동아리");addRoman(3,nm(c)+" 활동");G.P.rep++;
  const r1=rankIdx(id);let up="";if(r1>r0){up=`<p class="pri">🎉 ${E(nm(c))} ${E(rankName(id))}(으)로 승급!${r1===1?" 액티브 스킬 '"+E(c.act.n)+"' 해금":""}${r1===2?" 동아리 과잠 지급":""}</p>`;if(r1===2)give("cl_jacket");if(r1===3)G.badge("clpres_"+id,nm(c)+" 회장");}
  const line=pk(ACT_LINES[c.cat]||ACT_LINES.life);log(`${nm(c)} 활동`);
  card(`${c.e} ${nm(c)} 동방`,`${roomLv(id)}, ${rankName(id)} ${C.pts[id]}점`,`<p>${E(line.replace("{n}",nm(c)))}</p>${up}<p class="note">오늘 동방 ${C.day.hrs}시간${C.day.hrs>=3&&isStudent()?", ⚠️ 동방 상주: 내일 학점이 깎일 수 있어요":""}</p>`);
  G.act("동방으로",()=>clubCard(id,b),true);G.act("닫기",b?()=>G.renderBuildingCard(b):G.closeCard);ybCheck();sync();return true;}
const ACT_LINES={sport:["{n} 훈련. 몸은 무겁지만 마지막 구호는 제일 크게.","운동장 세 바퀴, 기본기 한 시간. 땀이 식자 다들 학식 얘기뿐이다."],
  stage:["{n} 합주. 틀린 부분에서 다 같이 웃고 다시.","정기 공연 연습. 무대는 아직 멀었지만 오늘 한 소절이 맞았다."],
  study:["{n} 세미나. 화이트보드가 꽉 찼다. 누군가 '이거 내일 시험 범위인데'라고 중얼거린다.","스터디 겸 수다. 수다가 조금 더 길었다."],
  art:["{n} 작업 시간. 동방 바닥에 종이가 쌓인다.","합평회. 선배의 한마디가 오늘 작업을 바꿨다."],
  life:["{n} 정기 모임. 안건은 하나, 수다는 열 개.","동방에서 이야기가 길어졌다. 창밖이 어둑하다."]};
function rest(id,b){G.skipMinutes(30);dayReset();C.day.hrs+=0.5;A.st(15+decoSum(id,"st"));G.toast("동방 소파에서 30분. 체력이 돌아왔다");clubCard(id,b);}
function buyDeco(id,did,b){const D=DATA.DECO.find(x=>x.id===did);const rm=roomOf(id);if(!D||rm.deco.includes(did))return;if(G.P.pay<Cheat.need(D.p)){G.toast("관악페이가 모자라요");return;}
  G.P.pay-=D.p;rm.deco.push(did);G.toast(`${D.e} ${D.n} 들여놓음! ${roomLv(id)}`);addRoman(1);decoCard(id,b);}
function decoCard(id,b){const c=BY[id],rm=roomOf(id);card(`🛠️ ${nm(c)} 동방 꾸미기`,`${roomLv(id)}, 관악페이 ${won(G.P.pay)}`,
  `<div class="majors">${DATA.DECO.map(D=>`<span style="display:inline-block;margin:2px 6px 2px 0">${D.e} ${E(D.n)} ${rm.deco.includes(D.id)?"✔":won(D.p)}</span>`).join("")}</div><p class="note">가구는 매일 낭만, 체력, 활동 경험치에 보탬. 가구 수와 직급으로 동방 등급(${DATA.ROOMLV.join(" → ")})이 오른다.</p>`);
  for(const D of DATA.DECO)if(!rm.deco.includes(D.id))G.act(`${D.e} ${D.n} (${won(D.p)}), ${D.d}`,()=>buyDeco(id,D.id,b));
  G.act("동방으로",()=>clubCard(id,b),true);}
function clubCard(id,b){const c=BY[id];dayReset();const rm=roomOf(id),nx=nextRank(id),j=C.joined.includes(id);
  card(`${c.e} ${nm(c)}`,`${DATA.CATS[c.cat]}${c.legend?", 레전드":""}${j?`, ${rankName(id)} ${C.pts[id]||0}점, ${roomLv(id)}`:""}`,
  `<p>${E(c.d)}</p><p>🔹 패시브 <b>${E(c.pas.n)}</b>: ${E(c.pas.d)}<br>🔸 액티브 <b>${E(c.act.n)}</b>: ${E(c.act.d)} <small>(부원부터, 하루 1번)</small></p>
  ${j?`<p class="note">${rm.deco.length?rm.deco.map(d=>(DATA.DECO.find(x=>x.id===d)||{}).e).join(" "):"아직 텅 빈 동방"}${nx?`, 다음 직급 ${nx[1]}까지 ${nx[0]-(C.pts[id]||0)}점`:", 최고 직급"}</p>`:""}`);
  if(j){const inRoom=G.P.inside===G.SU||(c.at==="eng"&&G.P.inside===place("eng"));
    if(inRoom){if(!C.day.act[id])G.act("🎵 동아리 활동 (1시간)",()=>activity(id,b),true);G.act("🛋️ 쉬기 (30분)",()=>rest(id,b));G.act("🛠️ 동방 꾸미기",()=>decoCard(id,b));}
    else G.act(c.at==="eng"?"학생회관이나 301동에서 활동할 수 있어요":"학생회관 동방에서 활동할 수 있어요",()=>{});
    if(rankIdx(id)>=1&&C.cool[id]!==day())G.act(`✨ ${c.act.n}`,()=>useSkill(id));
    G.act("탈퇴",()=>{leave(id);G.toast(`${nm(c)}에서 나왔다`);hub();});}
  else if(C.joined.length<MAXJOIN&&canJoin())G.act("✍️ 가입하기",()=>{join(id);clubCard(id,b);},true);
  G.act("돌아가기",b?()=>G.renderBuildingCard(b):hub);}
function useSkill(id){const c=BY[id];if(!C.joined.includes(id)||rankIdx(id)<1){G.toast("부원이 되면 쓸 수 있어요");return false;}if(C.cool[id]===day()){G.toast("오늘은 이미 썼어요");return false;}
  C.cool[id]=day();const f=c.act.fx;if(f.st)A.st(f.st);if(f.rep)G.P.rep+=f.rep;if(f.xp)xp(f.xp,c.act.n);if(f.roman)addRoman(f.roman,c.act.n);if(f.pay)G.P.pay+=f.pay;
  if(f.buff)C.buffs.push({k:f.buff.k,v:f.buff.v,until:G.t+f.buff.min,n:c.act.n});if(f.warp){G.closeCard();warp(f.warp);}
  G.toast(`${c.e} ${c.act.n}: ${f.say||c.act.d}`);log(`스킬 ${c.act.n}`);sync();return true;}

/* ───────── 동연 사무실 (간사 한결) ───────── */
function office(b){const st=ybStep();if(st&&st.kind==="talk"){ybDone(st);ybCheck();}
  card("🏛️ 동아리연합회 사무실","간사 한결, 학생회관",`<p>한결: "${E(pk(["동방 배정은 선착순이 아니라 활동 순이에요. 열심히 하면 명당 갑니다.","겸업은 세 개까지! 그 이상은 학점이 못 버텨요. 진짜로요.","연감 쪽이 캠퍼스 여기저기로 날아갔어요. 찾으면 꼭 가져다주세요.","소개제는 학기 첫 2주랑 박람회 주간이에요. 부스 미니게임 꼭 해 보세요."]))}"</p>
  <p class="note">겸업 ${C.joined.length}/${MAXJOIN}${C.joined.length?": "+C.joined.map(id=>E(nm(id))).join(", "):""}, 낭만 ${Math.round(C.roman)}</p>`);
  if(C.joined.length<MAXJOIN&&canJoin())G.act("📝 추가 모집 가입 (목록)",()=>listCard(b),true);
  G.act("📖 잃어버린 동아리 연감",()=>ybCard(b));G.act("🤝 크로스오버 의뢰",()=>crossList(b));
  G.act(aliasOn()?"🎭 가명 모드 끄기 (실제 이름)":"🎭 가명 모드 켜기",()=>{setAlias(!aliasOn());office(b);});
  G.act("돌아가기",b?()=>G.renderBuildingCard(b):hub);}
function setAlias(on){try{localStorage.setItem(ALIAS_KEY,on?"1":"0");}catch(_){}if(R&&R.club&&C.joined[0])R.club=nm(C.joined[0]);sync();}

/* ───────── 목록, 허브 ───────── */
function listCard(b,cat){const cats=Object.keys(DATA.CATS);cat=cat||null;
  card("📋 동아리 목록",`${DATA.CLUBS.length}곳, 겸업 ${C.joined.length}/${MAXJOIN}${aliasOn()?", 가명 모드":""}`,`<p class="note">레전드 ★ = 오래된 동아리. 이름을 누르면 소개, 스킬, 가입.</p><div class="majors" id="clList" style="max-height:280px;overflow:auto"></div>`);
  const g=$("clList");for(const c of DATA.CLUBS.filter(c=>!cat||c.cat===cat)){const bt=document.createElement("button");bt.type="button";bt.textContent=`${c.e} ${nm(c)}${c.legend?" ★":""}${C.joined.includes(c.id)?" ✔":""}`;bt.title=c.d;bt.onclick=()=>clubCard(c.id,b);g.appendChild(bt);}
  for(const k of cats)G.act(DATA.CATS[k],()=>listCard(b,k));G.act("전체",()=>listCard(b));G.act("돌아가기",b?()=>G.renderBuildingCard(b):hub);}
function romanBar(){const r=Math.round(C.roman);return `<div style="height:8px;background:#3a3a3a;border-radius:4px;overflow:hidden;margin:3px 0"><div style="height:100%;width:${r}%;background:linear-gradient(90deg,#ff8fb1,#ffd34d)"></div></div>`;}
function ending(){const g=G.P.gpa||0,r=C.roman;if(g>=3.3&&r>=60)return ["true","🌸 트루 엔딩: 학점도 낭만도","공부도 했고, 동방 불도 켰다. 연감 마지막 쪽에 내 이름이 들어간다."];
  if(g>=3.3)return ["bad","📚 배드 엔딩: 학점만 남은 학기","성적표는 훌륭한데, 이번 학기 사진첩이 비어 있다. 다음 학기엔 동방 문을 두드려 보자."];
  if(r>=60)return ["roman","🎸 낭만 엔딩: 학점은 다음 학기의 나에게","추억은 넘치는데 성적 알림이 무섭다. 동방 상주를 조금 줄이자."];return ["normal","🙂 노멀 엔딩","무난한 학기. 다음엔 더 많은 걸 해 보자."];}
function hub(){dayReset();const e=ending();
  card("🎪 동아리",`겸업 ${C.joined.length}/${MAXJOIN}, 낭만 ${Math.round(C.roman)}/100${fairOn()?", 소개제 기간!":""}`,
  `<p>💖 낭만 게이지 ${romanBar()}<small>학점만 채우면 배드 엔딩, 낭만까지 채우면 트루 엔딩, 지금 예상: ${E(e[1])}</small></p>
  ${C.joined.length?`<ul style="margin:4px 0;padding-left:18px">${C.joined.map(id=>{const c=BY[id];return `<li>${c.e} <b>${E(nm(c))}</b> ${E(rankName(id))} ${C.pts[id]||0}점, ${roomLv(id)}${C.day.act[id]?", 오늘 활동 ✔":""}${rankIdx(id)>=1?(C.cool[id]===day()?", 스킬 사용함":", ✨스킬 가능"):""}</li>`;}).join("")}</ul>`:`<p>아직 가입한 동아리가 없어요. <b>학생회관</b>의 소개제 부스나 동연 사무실에서 가입하세요.</p>`}
  ${C.debuff?`<p class="note">⚠️ 동방 상주: 어제 동방에 너무 오래 있어서 학점이 조금 깎였다.</p>`:""}
  <p class="note">📖 연감 ${C.yb.pages.length}쪽, 🤝 크로스오버 ${C.crossDone.length}/${DATA.CROSS.length+DATA.CROSS_SOON.length}, 스탬프 ${C.stamps.length}${C.buffs.filter(b=>b.until>G.t).length?", 버프: "+C.buffs.filter(b=>b.until>G.t).map(b=>E(b.n)).join(", "):""}</p>`);
  for(const id of C.joined)G.act(`${BY[id].e} ${nm(id)}`,()=>clubCard(id));
  G.act("📋 동아리 목록",()=>listCard());G.act("📖 연감",()=>ybCard());G.act("🤝 크로스오버",()=>crossList());
  G.act(aliasOn()?"🎭 실제 이름으로":"🎭 가명 모드",()=>{setAlias(!aliasOn());hub();});G.act("닫기",G.closeCard,true);}

/* ───────── 메인 퀘스트: 잃어버린 동아리 연감 ───────── */
const ybChap=()=>DATA.YEARBOOK.find(c=>c.ch===C.yb.ch);
function ybStep(){const ch=ybChap();if(!ch||ch.soon)return null;return ch.steps.find(s=>!C.yb.done.includes(s.id))||null;}
function ybDone(s){if(C.yb.done.includes(s.id))return;C.yb.done.push(s.id);xp(25,"연감");addRoman(2);G.toast(`📖 연감: ${s.title} ✔`);
  const ch=ybChap();if(ch&&ch.steps.every(x=>C.yb.done.includes(x.id))){C.yb.pages.push(ch.page);C.yb.ch++;xp(100*ch.ch,"연감 "+ch.ch+"장");addRoman(8,"연감");G.P.rep+=3;
    if(ch.ch===1)give("cl_yearbook");G.badge("clyb"+ch.ch,`동아리 연감 ${ch.ch}장`);G.post("관악당봇",`학생회관에서 동아리 연감 ${ch.ch}장 '${ch.name}'이(가) 복원됐습니다`);
    A.R.queue.push(()=>{card(`📖 연감 ${ch.ch}장 복원: ${ch.name}`,"동아리연합회",`<p>${E(ch.page)}</p><p class="note">${(()=>{const n=ybChap();return n?(n.soon?`다음: ${n.ch}장 '${n.name}' (다음 업데이트)`:`다음: ${n.ch}장 '${n.name}'`):"";})()}</p>`);G.act("닫기",G.closeCard,true);});}
  sync();}
function ybCheck(){let s=ybStep(),n=0;while(s&&n++<5){const ok=s.kind==="booth"?C.boothN>=(s.n||1):s.kind==="join"?C.joined.length>0:s.kind==="activity"?C.actN>=1:false;if(!ok)break;ybDone(s);s=ybStep();}}
function ybVisit(s){const ch=ybChap();const c=s.club&&BY[s.club];card(`📖 ${s.title}`,`연감 ${ch.ch}장 '${ch.name}'`,`<p>${E(s.txt)}</p>`);
  for(const o of s.ch||[["다음",""]])G.act(o[0],()=>{ybDone(s);card(`📖 ${s.title}`,c?nm(c):"",`<p>${E(o[1]||"연감 한 쪽을 찾았다.")}</p>`);G.act("닫기",G.closeCard,true);},true);}
function ybCard(b){const ch=ybChap();
  card("📖 잃어버린 동아리 연감",`80주년 판, ${C.yb.pages.length}쪽 복원`,`${DATA.YEARBOOK.map(c=>`<p>${c.ch<C.yb.ch?"✅":c.ch===C.yb.ch?"▶️":"⬜"} <b>${c.ch}장 ${E(c.name)}</b>${c.soon?" <small>(다음 업데이트)</small>":""}${c.ch===C.yb.ch&&!c.soon?`<br><small>${c.steps.map(s=>(C.yb.done.includes(s.id)?"✔ ":", ")+E(s.title)+(s.kind==="booth"?` (${Math.min(C.boothN,s.n)}/${s.n})`:"")).join("<br>")}</small>`:""}</p>`).join("")}
  ${C.yb.pages.map(p=>`<p class="note">${E(p)}</p>`).join("")}`);
  G.act("돌아가기",b?()=>G.renderBuildingCard(b):hub,true);}

/* ───────── 크로스오버 ───────── */
const crossDef=id=>DATA.CROSS.find(c=>c.id===id);
const activeCross=()=>Object.keys(C.cross).filter(id=>!C.crossDone.includes(id)).map(crossDef).filter(Boolean);
function crossList(b){card("🤝 크로스오버 퀘스트","동아리끼리 얽히는 이야기",`${DATA.CROSS.map(q=>`<p>${C.crossDone.includes(q.id)?"✅":C.cross[q.id]?"▶️":"⬜"} <b>${q.no} ${q.e} ${E(q.name)}</b> <small>${q.clubs.map(id=>E(nm(id))).join(", ")}</small><br><small>${E(q.about)}</small></p>`).join("")}
  <p class="note">준비 중: ${DATA.CROSS_SOON.map(s=>`${s[0]} ${E(s[1])}`).join(", ")}</p>`);
  for(const q of DATA.CROSS)if(!C.cross[q.id]&&!C.crossDone.includes(q.id))G.act(`${q.e} ${q.name} 시작`,()=>startCross(q.id),true);
  G.act("돌아가기",b?()=>G.renderBuildingCard(b):hub);}
function startCross(id){if(!C.joined.length){G.toast("동아리에 하나라도 가입하면 시작할 수 있어요");return false;}if(C.cross[id]||C.crossDone.includes(id))return false;
  C.cross[id]={s:0,t0:null,words:null,score:0,win:null};const q=crossDef(id);G.toast(`🤝 ${q.no} ${q.name} 시작! 첫 장소: ${placeName(q.steps[0].at)}`);sync();G.closeCard();return true;}
const crossStep=id=>{const q=crossDef(id),s=C.cross[id];return q&&s?q.steps[s.s]||null:null;};
const inHours=h=>{if(!h)return true;const x=H();return h[0]<h[1]?x>=h[0]&&x<h[1]:x>=h[0]||x<h[1];};
function crossAdvance(id){const q=crossDef(id),s=C.cross[id];s.s++;xp(20,q.name);if(s.s>=q.steps.length)crossFinish(id);else{G.toast(`🤝 다음: ${q.steps[s.s].title}`);sync();}}
function crossFinish(id){const q=crossDef(id),s=C.cross[id];let win=s.win;
  if(id==="c3")win=s.t0!=null&&G.t-s.t0<=36*60;if(win==null)win=true;s.win=win;C.crossDone.push(id);if(win)C.crossWin.push(id);
  const rw=q.reward,mul=win?1:0.6+(id==="c1"&&pasSum("grit")?0.4:0);xp(Math.round(rw.xp*mul),q.name);addRoman(rw.roman*(win?1:0.8),q.name);G.P.rep+=rw.rep;give(rw.item);
  G.badge("clx_"+id,rw.title);for(const cid of q.clubs)if(C.joined.includes(cid))C.pts[cid]=(C.pts[cid]||0)+15;
  G.post("관악당봇",`${q.no} '${q.name}' ${win?"성공":"완주"} 소식이 들어왔습니다 ${q.e}`);log(`${q.no} ${q.name} ${win?"성공":"완주"}`);
  card(`${q.e} ${q.name} ${win?"성공!":"완주"}`,`${q.no}, 크로스오버`,`<p>${E(win?q.win:q.lose)}</p><p class="note">경험치 +${Math.round(rw.xp*mul)}, 낭만 +${Math.round(rw.roman*(win?1:0.8))}, 칭호 배지 '${E(rw.title)}'${q.clubs.some(c=>C.joined.includes(c))?", 관련 동아리 활동 점수 +15":""}</p>`);G.act("닫기",G.closeCard,true);sync();}
function crossRun(id){const q=crossDef(id),s=C.cross[id],st=crossStep(id);if(!st)return;const head=`${q.e} ${q.name} ${s.s+1}/${q.steps.length}`;
  if(st.hours&&!inHours(st.hours)){card(head,st.title,`<p>지금은 때가 아니다. ${st.hours[0]}시~${st.hours[1]}시에 다시 오자.</p>`);G.act("닫기",G.closeCard,true);return;}
  if(st.kind==="visit"){card(head,st.title,`<p>${E(st.txt)}</p>${id==="c3"&&s.t0!=null?`<p class="note">낱말: ${s.words.map(E).join(", ")}, 마감까지 ${Math.max(0,Math.floor((36*60-(G.t-s.t0))/60))}시간</p>`:""}`);G.act("다음",()=>{G.skipMinutes(30);crossAdvance(id);if(!C.crossDone.includes(id))G.closeCard();},true);return;}
  if(st.kind==="pick"){card(head,st.title,`<p>${E(st.txt)}</p>`);for(const o of st.ch){const j=C.joined.includes(o[0]);G.act(`${o[1]}${j?" ★":""}`,()=>{s.pick=o[0];s.score+=j?1:0;card(head,"지원군 합류",`<p>${E(o[2])}</p>${j?`<p class="note">내 동아리라 손발이 척척! (경기 난이도 ↓)</p>`:""}`);G.act("다음",()=>{crossAdvance(id);G.closeCard();},true);});}return;}
  if(st.kind==="game"){const tries=3;mgTiming(head,st.title,tries,(h)=>{const need=s.score>0?1:2;s.win=h>=need;card(head,`${tries}${st.unit||"이닝"} 중 ${h}${st.unit||"이닝"} 성공`,`<p>${id==="c1"?(s.win?"점수판에 숫자가 올라간다!":"아깝다. 오늘은 상대가 한 수 위."):(s.win?"딱 맞았다!":"조금 어긋났다. 그래도 계속 간다.")}</p>`);G.act("결과 보기",()=>crossAdvance(id),true);});return;}
  if(st.kind==="words"){s.words=shuf(DATA.WORDS).slice(0,3);s.t0=G.t;card(head,st.title,`<p>${E(st.txt)}</p><p style="font-size:20px;text-align:center"><b>${s.words.map(E).join(", ")}</b></p><p class="note">지금부터 게임 시간 36시간 안에 상영까지!</p>`);G.act("촬영 시작",()=>{crossAdvance(id);G.closeCard();},true);return;}
  if(st.kind==="stars"){mgMemory(head,st.title,ok=>{s.win=ok;card(head,ok?"별자리를 찾았다":"구름이 몰려왔다",`<p>${ok?"북두칠성, 카시오페이아, 그리고 이름 모를 별 하나.":"반쯤 가려진 하늘. 그래도 옆 사람이 별 이야기를 해 준다."}</p>`);G.act("다음",()=>{crossAdvance(id);G.closeCard();},true);},5);return;}}

/* ───────── 퀘스트 목록, 장소 판정 ───────── */
function sync(){if(!G||!R||!R.started)return;const P=G.P;P.quests=P.quests.filter(q=>!(q.rpg&&q.kind==="club"));
  const s=ybStep();if(s){const ch=ybChap();P.quests.push({rpg:true,kind:"club",type:"rpg",target:place(s.at),title:`📖 연감 ${ch.ch}장: ${s.title}${s.kind==="booth"?` (${Math.min(C.boothN,s.n)}/${s.n})`:""}`,from:{name:"동아리연합회",rel:0},done:false});}
  for(const q of activeCross()){const st=crossStep(q.id);if(st)P.quests.push({rpg:true,kind:"club",type:"rpg",target:place(st.at),title:`🤝 ${q.no} ${q.name}: ${st.title}`,from:{name:"크로스오버",rel:0},done:false});}
  G.markSide();}
// 지금 이 자리에서 할 수 있는 퀘스트 일들 [{label, run}]
function hereTasks(b){const out=[];const here=k=>b?(isBld(place(k))&&place(k)===b):atPoint(k);
  const ch=ybChap();if(ch&&!ch.soon)for(const s of ch.steps){if(C.yb.done.includes(s.id)||s.kind!=="visit")continue;if(here(s.at)){out.push({label:`📖 ${s.title}`,run:()=>ybVisit(s)});if(!b)break;}}
  for(const q of activeCross()){const st=crossStep(q.id);if(st&&here(st.at))out.push({label:`🤝 ${q.name}: ${st.title}`,run:()=>crossRun(q.id)});}
  return out;}

/* ───────── 소개제 천막 (3D, 소개제 기간에만) ───────── */
let tents=null;
function tentsUpdate(){if(!window.THREE||!G.scene||!G.SU)return;const on=fairOn();
  if(on&&!tents){try{const T=window.THREE;tents=new T.Group();const court=G.SU.fairCourt,[ux,uz]=court.normal;
    const cols=[0xe85d5d,0x4f8fe8,0xf2c14e,0x5cc28a,0xb07be0,0xf08a3c];const TP=[],TN=[],TC=[];
    for(let i=0;i<6;i++){const [x,z]=court.spot(10,(i-2.5)*5.2),y=G.hAt(x,z);
      // 천막 6동을 정점색 메시 하나로(예전 24 그리기 호출 → 1)
      const g=new T.Object3D();g.position.set(x,y,z);g.rotation.y=Math.atan2(ux,uz);g.updateMatrix();
      const part=(geo,px,py,pz,ry,col)=>{const o=new T.Object3D();o.position.set(px,py,pz);o.rotation.y=ry;o.updateMatrix();const m=new T.Matrix4().multiplyMatrices(g.matrix,o.matrix);
        const q=geo.index?geo.toNonIndexed():geo;q.applyMatrix4(m);const c=new T.Color(col),pa=q.attributes.position,na=q.attributes.normal;
        for(let k=0;k<pa.count;k++){TP.push(pa.getX(k),pa.getY(k),pa.getZ(k));TN.push(na.getX(k),na.getY(k),na.getZ(k));TC.push(c.r,c.g,c.b);}if(q!==geo)q.dispose();geo.dispose();};
      part(new T.BoxGeometry(3.6,1,2.2),0,0.5,0,0,0xf3efe6);part(new T.ConeGeometry(2.8,1.6,4),0,3.2,0,Math.PI/4,cols[i]);
      for(const s of [-1,1])part(new T.CylinderGeometry(0.06,0.06,2.4,5),s*1.6,2.2,0,0,0x777777);}
    const tg=new T.BufferGeometry();tg.setAttribute("position",new T.Float32BufferAttribute(TP,3));tg.setAttribute("normal",new T.Float32BufferAttribute(TN,3));tg.setAttribute("color",new T.Float32BufferAttribute(TC,3));tg.computeBoundingSphere();
    const tm=new T.Mesh(tg,new T.MeshLambertMaterial({vertexColors:true}));tm.castShadow=true;tm.receiveShadow=true;tents.add(tm);
    tents.name="clubFairTents";G.scene.add(tents);}catch(e){console.warn("club tents",e);tents=false;}}
  if(tents)tents.visible=on;}

/* ───────── 하루 정산 ───────── */
function newDay(){if(!R||!R.started)return;const cyc=Math.floor(day()/112);
  // 동방 상주 디버프: 어제 동방 3시간 이상(게임기 있으면 2시간)
  const lazy=C.joined.some(id=>decoSum(id,"lazy")>0);const hrs=C.day.d===day()-1?C.day.hrs:0;
  C.debuff=false;if(isStudent()&&C.joined.length&&hrs>=(lazy?2:3)){const cut=0.03*(1-Math.min(0.75,pasSum("gpa")));G.P.gpa=Math.max(0,+(G.P.gpa-cut).toFixed(3));C.debuff=true;G.toast(`⚠️ 동방 상주: 학점 −${cut.toFixed(2)} (낭만은 남았다)`);}
  if(C.joined.length){const rep=Math.round(pasSum("rep")),pay=pasSum("pay");if(rep)G.P.rep+=rep;if(pay)G.P.pay+=pay;let rom=0;for(const id of C.joined)rom+=decoSum(id,"roman");if(rom)addRoman(rom);}
  C.buffs=C.buffs.filter(b=>b.until>G.t);
  if(fairOn()&&C.fairSeen!==cyc&&canJoin()){C.fairSeen=cyc;if(!QUIET)G.toast("🎪 동아리 소개제 기간! 학생회관 앞 부스를 돌아보세요");}
  if(day()%112===110&&C.endSeen!==cyc&&(C.joined.length||C.roman>0)){C.endSeen=cyc;const e=ending();G.badge("clend_"+e[0],e[1].replace(/^\S+\s/,""));
    A.R.queue.push(()=>{card(e[1],"학기말 결산, 동아리",`<p>${E(e[2])}</p><p>학점 ${(G.P.gpa||0).toFixed(2)}, 낭만 ${Math.round(C.roman)} ${romanBar()}</p>`);G.act("닫기",G.closeCard,true);});}
  sync();}

/* ───────── 저장 ───────── */
const collect=()=>JSON.parse(JSON.stringify(C));
function apply(o){const f=fresh();C=o&&o.v===1?{...f,...o,day:{...f.day,...(o.day||{})},yb:{...f.yb,...(o.yb||{})}}:f;
  C.joined=(C.joined||[]).filter(id=>BY[id]).slice(0,MAXJOIN);if(G&&R&&R.started)sync();}

/* ───────── 연결 ───────── */
let lastT=0,lastSync=0;
function boot(){X=window.RPGX;DATA=window.CLUB_DATA;
  if(!DATA||!X||!X._deep||!X._more||!window.RPG||!window.RPG._||!window.__g||!window.__rpg){setTimeout(boot,80);return;}
  if(!X._life&&!boot.waited){boot.waited=performance.now();}if(!X._life&&performance.now()-boot.waited<6000){setTimeout(boot,100);return;}
  A=window.RPG._;R=window.__rpg;G=window.__g;BY={};for(const c of DATA.CLUBS)BY[c.id]=c;
  Object.assign(X._.ITEMS,DATA.ITEMS);
  if(X._more&&X._more.TITLES){const TT=X._more.TITLES;const addT=(id,n,c,how)=>{if(!TT.some(t=>t[0]===id))TT.push([id,n,c,how]);};
    addT("cl3","겸업 3관왕",()=>C.joined.length>=3,"동아리 3개 가입");addT("clroman","낭만 만렙",()=>C.roman>=100,"낭만 100");addT("clpres","동아리 회장",()=>C.joined.some(id=>rankIdx(id)>=3),"한 동아리 회장");
    addT("clyb2","연감 수집가",()=>C.yb.pages.length>=2,"연감 2장 복원");addT("clx3","크로스오버 셋",()=>C.crossDone.length>=3,"크로스오버 3개 완주");}
  const base={...X};const chain=(k,fn,first)=>{X[k]=(...a)=>{if(first){const r0=fn(...a);if(r0!==undefined)return r0;return base[k]?base[k](...a):undefined;}let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  X.xpMul=()=>((base.xpMul?base.xpMul():1)||1)*xpMulClub();
  X.staRefund=()=>((base.staRefund?base.staRefund():0)||0)+(R.started?pasSum("sta")+buffSum("sta"):0);
  X.luck=()=>((base.luck?base.luck():0)||0)+(R.started?pasSum("luck")+buffSum("luck"):0);
  chain("start",()=>{G=window.__g;setTimeout(sync,0);});
  chain("newDay",()=>{try{newDay();}catch(e){console.warn("clubs newDay",e);}});
  chain("bcard",b=>{if(!R.started||!canJoin())return;
    // rpg.js의 옛 '동아리 둘러보기', '활동' 버튼은 이 시스템으로 바꾼다
    for(const bt of [...document.querySelectorAll("#cacts button")]){if(/^동아리 둘러보기$/.test(bt.textContent)||(R.club&&bt.textContent===`${R.club} 활동 (1시간)`))bt.remove();}
    for(const t of hereTasks(b))G.act(t.label,t.run,true);
    if(b===G.SU){const h=H();if(h>=9&&h<21)G.act(fairOn()?"🎪 동아리 소개제 부스":"🎪 홍보 부스 (하루 2곳)",()=>fairCard(b),fairOn()&&!C.joined.length);
      G.act("🏛️ 동연 사무실",()=>office(b),!!(ybStep()&&ybStep().kind==="talk"));
      for(const id of C.joined)G.act(`🚪 ${BY[id].e} ${nm(id)} 동방${C.day.d===day()&&C.day.act[id]?"":", 활동 가능"}`,()=>clubCard(id,b));}
    else if(b===place("eng")){for(const id of C.joined)if(BY[id]&&BY[id].at==="eng")G.act(`🚪 ${BY[id].e} ${nm(id)} 동방${C.day.d===day()&&C.day.act[id]?"":", 활동 가능"}`,()=>clubCard(id,b));}});
  chain("hint",()=>{if(!R.started||G.P.inside)return;const t=hereTasks(null);if(t.length)return `<kbd>E</kbd> ${E(t[0].label)}`;},true);
  chain("interact",()=>{if(!R.started||G.P.inside)return;const t=hereTasks(null);if(t.length){t[0].run();return true;}},true);
  chain("storyTalk",t=>{if(t.arch!=="club"||!canJoin())return;const c=DATA.CLUBS[(t.id*7+day())%DATA.CLUBS.length]||pk(DATA.CLUBS);
    G.act(`${c.e} 동아리 이야기`,()=>{card(`${c.e} ${t.name}`,`${nm(c)} 부원`,`<p>"우리 ${E(nm(c))}요? ${E(c.d)}"</p><p class="note">패시브 ${E(c.pas.n)}, 액티브 ${E(c.act.n)}</p>`);
      if(!C.joined.includes(c.id)&&C.joined.length<MAXJOIN)G.act("✍️ 가입할게요",()=>{join(c.id);t.rel=(t.rel||0)+1;G.closeCard();},true);G.act("다음에요",G.closeCard);});});
  chain("frame",()=>{if(!G||!R.started)return;const now=performance.now();if(now-lastT<1000)return;lastT=now;
    try{if(C.buffs.length&&C.buffs.some(b=>b.until<=G.t))C.buffs=C.buffs.filter(b=>b.until>G.t);tentsUpdate();if(now-lastSync>5000){lastSync=now;if(G.P.quests.some(q=>q.kind==="club")!==!!(ybStep()||activeCross().length))sync();}}catch(e){console.warn("clubs frame",e);}});
  const bsh=base.sideHTML;X.sideHTML=()=>{const prev=bsh?bsh()||"":"";if(!R.started||(!C.joined.length&&!C.roman))return prev;
    return prev+`<div class="note">🎪 ${C.joined.map(id=>BY[id].e+" "+E(nm(id))).join(", ")||"동아리 없음"}, 💖 낭만 ${Math.round(C.roman)}${C.debuff?", ⚠️동방 상주":""}</div>`;};
  const bs=base.statusHTML;X.statusHTML=()=>(bs?bs():"")+`<h4 style="margin:6px 0 2px">동아리</h4><p>${C.joined.length?C.joined.map(id=>`${BY[id].e} ${E(nm(id))} ${E(rankName(id))}`).join(", "):"없음"}, 낭만 ${Math.round(C.roman)}, 연감 ${C.yb.pages.length}쪽, 크로스오버 ${C.crossDone.length}</p>`;
  if(window.RPGSave&&window.RPGSave.register)window.RPGSave.register("clubs",{collect,apply});
  const add=()=>{const btns=document.querySelector("#hud .btns");if(!btns){setTimeout(add,300);return;}if($("clubBtn"))return;const b=document.createElement("button");b.type="button";b.id="clubBtn";b.textContent="동아리";b.title="동아리, 동방, 연감, 크로스오버, 낭만";b.onclick=()=>{if(R.started)hub();};btns.appendChild(b);};add();
  if(R.started)sync();
  window.Clubs={get C(){return C;},state:()=>C,DATA,BY,nm,open:t=>({list:listCard,yearbook:ybCard,cross:crossList,fair:fairCard,office}[t]||hub)(),hub,listCard,clubCard,fairCard,office,ybCard,crossList,
    join,leave,activity,rest,useSkill,buyDeco,booth,fairOn,addRoman,roman:()=>C.roman,ending,rankIdx,rankName,roomLv,pasSum,xpMulClub,setAlias,aliasOn,
    ybStep,ybDone,ybCheck,ybVisit,startCross,crossRun,crossStep,crossFinish,hereTasks,place,warp,sync,newDay,collect,apply,mg:{timing:mgTiming,memory:mgMemory,quiz:mgQuiz},MAXJOIN};
  X._clubs=window.Clubs;}
boot();
})();
