/* 관악 몬스터 아레나 & 파트너 응원대 (monster-arena.js) — window.MonsterArena
   관악 몬스터(Wild/CodexPlus), 38직업 심화(JobDepth), 35동아리 특수 스킬(ClubSkills)을
   하나의 전략 턴제 보스전과 파트너 버프 루프로 엮는 쉬는 틈(idle-mods.js) 모듈.
   1) 6대 캠퍼스 시련 보스 턴제 전략 배틀 (startBattle):
      - 근성(STA) / 논리(INT) / 친화(CHA) / 재치(LUK) 상성 공략 + 보스 강공격 예고(호흡 가다듬기로 70% 경감)
      - 내 JobDepth 전문화 특성(zone: 1턴 기절 브레이크 / pay: 추가 보너스와 회복 / clutch: 초강력 치명타) 연동 필살기
      - 가입한 동아리(ClubSkills) 1회 협공 소환 + 도감 파트너 몬스터 패시브 응원
   2) 도감 등록 몬스터 '파트너 지정 & 10분 응원 오라' (setPartner, activatePartnerBuff):
      - Wild.S.reg에 등록한 몬스터를 파트너로 지정해 10분 실전 월드 버프(Skills.addBuff)와 아레나 전투 보너스 획득
   3) 아크로폴리스 광장(행정관 앞) 3D 아레나 표지판 + E 지점, 통합 도감(#wl-dex) 바로가기 연동.
   저장: localStorage gwanak-monsterarena-v1 + RPGSave.register("monsterarena"). ?monsterarena=0 끄기.
   API: window.MonsterArena = { ready, off, BOSSES, openHub, startBattle, setPartner, activatePartnerBuff, dailyBoss, getStats, S } */
(function(){
"use strict";
if(window.MonsterArena)return;
const API=window.MonsterArena={ready:false};
if(typeof document==="undefined"||/[?&]monsterarena=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("monster-arena.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("monsterarena",()=>({
  v:1,
  wins:0,
  losses:0,
  cleared:{},
  dailyDay:-1,
  partner:null,
  partnerBuffDay:-1,
  partnerBuffAt:0,
  bestTurns:{}
}));
const S=()=>ST.S;API.S=S;
K.cap("monsterarena",{label:L("관악 몬스터 아레나","Gwanak Monster Arena"),xp:280,money:42000,rep:10,free:8});

/* ───────── 6대 캠퍼스 시련 보스 ───────── */
const BOSSES=[
  {
    id:"monday_lord",tier:1,i:"📅",col:"#60a5fa",
    n:L("월요일 아침의 군주","Lord of Monday Morning"),
    sub:L("입문 시련 | 1교시 알람의 화신","Novice Trial | Avatar of First-Period Alarms"),
    hp:96,atk:[11,16],weak:"CHA",res:"INT",xp:48,pay:4500,rep:1,
    intro:L("주말의 여운을 삼키고 월요일 8시 50분의 안개가 몰려옵니다!","Swallowing weekend warmth, the 8:50 AM Monday mist rolls in!"),
    moves:[
      L("알람 스누즈 5분 유혹을 걸었다!","Cast a 5-minute snooze temptation!"),
      L("이번 주 일정표를 끝없이 펼쳤다!","Unrolled an endless weekly schedule!")
    ],
    chargeName:L("월요병 대폭풍 스누즈 파동","Monday Blues Mega-Snooze Wave"),
    winNote:L("환한 인사와 웃음으로 월요일의 안개를 상쾌하게 걷어 냈습니다!","A bright greeting cleared the Monday mist away!")
  },
  {
    id:"hydra_team",tier:1,i:"🗂️",col:"#f59e0b",
    n:L("조별과제 분신 히드라","Group-Project Hydra"),
    sub:L("입문 시련 | 4개 발표 슬라이드의 수호자","Novice Trial | Guardian of Four Slide Decks"),
    hp:116,atk:[13,18],weak:"CHA",res:"STA",xp:58,pay:5500,rep:1,
    intro:L("네 개의 머리가 서로 '발표는 제가 할게요'라고 동시에 외칩니다!","Four heads shout 'I will just present!' in perfect unison!"),
    moves:[
      L("단톡방에 정적 파동을 흘려보냈다!","Sent an awkward silence wave into group chat!"),
      L("글꼴이 제각각인 슬라이드를 던졌다!","Hurled slides with five mismatched fonts!")
    ],
    chargeName:L("역할 미배정 동시 잠수 폭격","Unassigned-Roles Vanish Barrage"),
    winNote:L("명쾌한 역할 분담과 따뜻한 소통으로 완벽한 팀워크를 끌어냈습니다!","Clear roles and warm communication forged flawless teamwork!")
  },
  {
    id:"stairs_301",tier:2,i:"⛰️",col:"#34d399",
    n:L("301동 무한 계단 골렘","Bldg 301 Endless-Stairs Golem"),
    sub:L("중급 시련 | 윗공대 고갯길의 바위 거인","Intermediate Trial | Stone Titan of Upper Engineering Hill"),
    hp:138,atk:[15,21],weak:"STA",res:"CHA",xp:72,pay:7500,rep:2,
    intro:L("가파른 계단 백 개가 우르릉 일어서며 윗공대 입구를 가로막습니다!","A hundred steep steps rumble upright to block the Upper Engineering path!"),
    moves:[
      L("오르막 경사를 한 단계 더 세웠다!","Tilted the campus slope one notch steeper!"),
      L("눈앞에서 셔틀버스를 살짝 출발시켰다!","Made the shuttle pull away two seconds early!")
    ],
    chargeName:L("신공학관 경사 200% 압박 강타","Upper-Hill 200% Gravity Slam"),
    winNote:L("탄탄한 하체와 꾸준한 호흡으로 301동 고갯길을 당당히 정복했습니다!","Steady strides and iron grit conquered the Bldg 301 climb!")
  },
  {
    id:"sugang_dragon",tier:2,i:"🖥️",col:"#a78bfa",
    n:L("수강신청 대기열 드래곤","Course-Signup Queue Dragon"),
    sub:L("중급 시련 | 9시 정각 새로고침의 용","Intermediate Trial | Dragon of the 9:00 AM Refresh"),
    hp:158,atk:[17,23],weak:"INT",res:"STA",xp:86,pay:9500,rep:2,
    intro:L("모니터 너머로 '대기 인원 3,999명'의 푸른 불꽃이 타오릅니다!","Blue flames of '3,999 in queue' flare across the screen!"),
    moves:[
      L("잔여석 0석 알림을 연속 발사했다!","Fired rapid-fire '0 seats remaining' alerts!"),
      L("세션 만료 회오리를 일으켰다!","Conjured a session-timeout whirlwind!")
    ],
    chargeName:L("정각 서버 폭주 초기화 브레스","9:00 AM Server-Reset Breath"),
    winNote:L("치밀한 예비 시간표 플랜 B와 정확한 클릭으로 황금 시간표를 완성했습니다!","Smart backup plans and crisp timing secured the dream timetable!")
  },
  {
    id:"jaha_carp",tier:3,i:"🐟",col:"#2dd4bf",
    n:L("자하연 안개 잉어 군주","Jahayeon Mist-Carp Sovereign"),
    sub:L("상급 시련 | 연못 수면을 지키는 신비한 대어","Advanced Trial | Mystic Sovereign of Jahayeon Pond"),
    hp:182,atk:[19,26],weak:"LUK",res:"INT",xp:105,pay:12000,rep:3,
    intro:L("자하연의 잔잔한 물안개 속에서 황금빛 비늘의 잉어 군주가 솟아오릅니다!","Through quiet Jahayeon mist, a golden-scaled sovereign rises!"),
    moves:[
      L("물보라 회오리로 시야를 감쌌다!","Shrouded the pond in sparkling mist!"),
      L("오리 선배 군단의 박수 파도를 불렀다!","Summoned a ripple wave from the Senior Duck squad!")
    ],
    chargeName:L("관악 연못 신기루 대격류","Gwanak Pond Mirage Deluge"),
    winNote:L("번뜩이는 재치와 유연한 발상으로 잉어 군주의 미소를 이끌어 냈습니다!","Quick wit and playful poise earned the Carp Sovereign's blessing!")
  },
  {
    id:"thesis_titan",tier:3,i:"📜",col:"#fbbf24",
    n:L("최종 시련: 심사위원 2번 골렘","Final Trial: Reviewer #2 Golem"),
    sub:L("전설 시련 | 관악 학문의 끝판왕 수문장","Legendary Trial | Ultimate Gatekeeper of Gwanak Scholarship"),
    hp:212,atk:[21,29],weak:"INT",res:"CHA",xp:135,pay:16000,rep:4,
    intro:L("두꺼운 논문 원고로 갑옷을 두른 심사위원 2번 골렘이 안경을 고쳐 씁니다!","Armored in thick manuscripts, Reviewer #2 Golem adjusts its spectacles!"),
    moves:[
      L("'참신함이 다소 아쉽습니다' 코멘트를 날렸다!","Launched a 'limited novelty' critique!"),
      L("참고문헌 14편 추가 검토를 요구했다!","Demanded 14 extra baseline comparisons!")
    ],
    chargeName:L("메이저 리비전 7단 반박 광선","Seven-Fold Major Revision Beam"),
    winNote:L("탄탄한 데이터와 명쾌한 반박 레터로 심사위원 2번의 엄지척 'Accept'를 받아 냈습니다!","Rock-solid evidence and crisp rebuttal won Reviewer #2's thumbs-up 'Accept'!")
  }
];
API.BOSSES=BOSSES;
// A fictional, optional PvE trainer: separate from the six rewarded trials.
const PRACTICE={
  id:"practice_coach",i:"🧑‍🏫",col:"#38bdf8",
  n:L("아레나 훈련 조교","Arena Training Coach"),
  hp:72,atk:[8,12],weak:"CHA",res:"INT",
  intro:L("연습 대련이에요! 약점 공격, 방어, 필살기 순서를 익혀 보세요.","A friendly practice duel! Try weaknesses, guards and your ultimate."),
  moves:[L("가벼운 연습 공격!","Light practice strike!"),L("자세를 점검하는 연습 공격!","A stance-check strike!")],
  chargeName:L("예고된 연습 강타","Telegraphed training strike")
};

const STAT_META={
  STA:{i:"💪",n:L("근성 돌파","Grit Strike"),short:"STA",col:"#34d399"},
  INT:{i:"🧠",n:L("논리 반박","Logic Counter"),short:"INT",col:"#60a5fa"},
  CHA:{i:"💬",n:L("친화 설득","Charm Rally"),short:"CHA",col:"#f472b6"},
  LUK:{i:"🎲",n:L("재치 반전","Wit Gambit"),short:"LUK",col:"#fbbf24"}
};

const PARTNER_BUFF={
  STA:{b:{slope:0.35,spd:0.18,sta:0.16},d:L("오르막 +35%, 이동속도 +18%, 체력 절약 +16%","Uphill +35%, Speed +18%, Stamina Save +16%")},
  INT:{b:{study:0.25,paper:0.22,k_study:0.18},d:L("공부 +25%, 논문 +22%, 학습 경험치 +18%","Study +25%, Paper +22%, Study XP +18%")},
  CHA:{b:{k_social:0.25,k_talk:0.22,gig:0.15},d:L("사교 +25%, 말솜씨 +22%, 알바 수입 +15%","Social +25%, Talk +22%, Gig Pay +15%")},
  LUK:{b:{luck:0.05,k_explore:0.25,i_luck:0.22},d:L("행운 +5%, 탐험 +25%, 아이템 운 +22%","Luck +5%, Explore +25%, Item Luck +22%")}
};

/* ───────── 헬퍼 ───────── */
function giveTitle(t){
  try{
    const St=window.RPGX&&RPGX._story;
    if(St&&St.S&&Array.isArray(St.S.titles)){
      if(!St.S.titles.includes(t)){St.S.titles.push(t);K.toast("🏅 "+L("칭호 획득: {s}","Title earned: {s}",t));K.snd("badge");}
      return;
    }
  }catch(_){}
  K.toast("🏅 "+t);
}

function addStamina(n){
  const G=K.G();if(!G||!G.P)return;
  const mx=T(()=>window.Vitals.stMax,100)||100;
  G.P.st=Math.min(mx,Math.max(0,(G.P.st||0)+n));
}

function pStat(k){
  return Math.max(2,T(()=>window.RPGX._.stat(k),4)||4);
}
function pLv(){
  return Math.max(1,T(()=>window.__rpg.lv,1)||1);
}
function curRole(){
  return T(()=>window.__rpg.role,"student")||"student";
}

function getActiveJobPerk(){
  const JD=window.JobDepth;if(!JD||!JD.DEPTH||!JD.getRoleState)return null;
  const r=curRole(),d=JD.DEPTH[r];if(!d)return null;
  const rs=JD.getRoleState(r);
  const perk=rs&&rs.perk?d.perks.find(p=>p.id===rs.perk):null;
  const lv=perk?(rs.plv&&rs.plv[perk.id])||1:0;
  return perk&&lv>0?{role:r,perk,lv,mxp:rs.mxp||0}:null;
}

function getPeakAdv(){
  const PK=window.Peak;if(!PK||!PK.Z)return {stage:0,name:""};
  const r=curRole(),sid=PK.Z.spec&&PK.Z.spec[r];
  if(!sid)return {stage:0,name:""};
  const s3=!!(PK.Z.adv3&&PK.Z.adv3[r]),s2=!!(PK.Z.adv&&PK.Z.adv[r]);
  const stage=s3?3:s2?2:1;
  const sp=((PK.SPECS&&PK.SPECS[r])||[]).find(x=>x.id===sid);
  const jx=(PK.JOBX&&PK.JOBX[sid])||{};
  return {stage,name:tr((s3&&jx.n3)||(s2&&jx.n2)||(sp&&sp.n)||sid)};
}

function getBestClubSkill(){
  const CS=window.ClubSkills,CL=window.Clubs;
  if(!CS||!CS.CLUB_SK||!CL||!CL.C||!Array.isArray(CL.C.joined)||!CL.C.joined.length)return null;
  let best=null;
  for(const cid of CL.C.joined){
    const sk=CS.CLUB_SK[cid];if(!sk)continue;
    const lv=T(()=>CL.rankIdx(cid)+1,1)||1;
    if(!best||lv>best.lv)best={id:cid,sk,lv,name:T(()=>CL.nm(cid),cid)};
  }
  return best;
}

function getPartnerInfo(){
  const W=window.Wild,id=S().partner;
  if(!id||!W||!W.BY||!W.BY[id]||!(W.S&&W.S.reg&&W.S.reg[id]))return null;
  const w=W.BY[id];
  const statKey=PARTNER_BUFF[w.weak]?w.weak:"LUK";
  return {id,w,statKey,buff:PARTNER_BUFF[statKey]};
}

function dailyBoss(){
  const d=Math.max(0,K.day());
  return BOSSES[d%BOSSES.length];
}
API.dailyBoss=dailyBoss;

function getStats(){
  const st=S();
  const cleared=BOSSES.filter(b=>st.cleared&&st.cleared[b.id]).length;
  return {
    wins:st.wins||0,
    losses:st.losses||0,
    cleared,
    total:BOSSES.length,
    partner:getPartnerInfo(),
    dailyDone:st.dailyDay===K.day(),
    daily:dailyBoss()
  };
}
API.getStats=getStats;

/* ───────── 3D 파동 링 연출 (단일 메시 재사용) ───────── */
let ring=null,ringRaf=0,ringT0=0;
function pulseRing(hex){
  const G=K.G();if(!G||!G.scene||!window.THREE||!G.P||document.hidden)return;
  try{
    if(!ring){
      ring=new THREE.Mesh(
        new THREE.RingGeometry(0.6,1.15,36),
        new THREE.MeshBasicMaterial({color:0xfbbf24,transparent:true,opacity:0.85,depthWrite:false,side:THREE.DoubleSide})
      );
      ring.rotation.x=-Math.PI/2;ring.renderOrder=7;G.scene.add(ring);
    }
    ring.material.color.set(hex||"#fbbf24");ring.visible=true;ringT0=performance.now();
    const step=t=>{
      ringRaf=0;
      if(!ring||!ring.visible||!G||!G.P||document.hidden){if(ring)ring.visible=false;return;}
      const dt=(t-ringT0)/1000;if(dt>1.1){ring.visible=false;return;}
      const sc=0.9+dt*4.2;
      ring.position.set(G.P.x,T(()=>G.hAt(G.P.x,G.P.z),0)+0.09,G.P.z);
      ring.scale.set(sc,sc,sc);ring.material.opacity=0.85*(1-dt/1.1);
      ringRaf=requestAnimationFrame(step);
    };
    if(!ringRaf)ringRaf=requestAnimationFrame(step);
  }catch(_){}
}

/* ───────── 파트너 몬스터 지정 & 10분 응원 오라 ───────── */
function setPartner(wid){
  const W=window.Wild;
  if(!W||!W.BY||!W.BY[wid]||!(W.S&&W.S.reg&&W.S.reg[wid])){
    K.toast(L("도감에 등록한 몬스터만 파트너로 지정할 수 있어요!","Only registered codex monsters can be set as your partner!"));
    return false;
  }
  S().partner=wid;ST.save();
  K.snd("good");
  const w=W.BY[wid];
  K.toast(`⭐ ${L("{s} {s}을(를) 오늘의 파트너 몬스터로 지정했어요!","{s} {s} is now your Partner Monster!",w.e,tr(w.n))}`);
  return true;
}
API.setPartner=setPartner;

function activatePartnerBuff(){
  const p=getPartnerInfo();
  if(!p){K.toast(L("먼저 도감에 등록한 몬스터를 파트너로 골라 주세요!","Select a registered monster as your partner first!"));return false;}
  const nowMs=Date.now(),st=S();
  const left=Math.ceil(((st.partnerBuffAt||0)+180000-nowMs)/1000);
  if(left>0){
    K.toast(L("파트너 응원 재충전까지 {#}초 남았어요","Partner cheer recharges in {#}s",left));
    return false;
  }
  st.partnerBuffAt=nowMs;st.partnerBuffDay=K.day();ST.save();
  addStamina(15);
  if(window.Skills&&Skills.addBuff){
    T(()=>Skills.addBuff("arena:partner",p.buff.b,600,1,p.w.e,L("파트너 {s}의 응원","Partner {s} Cheer",tr(p.w.n))));
  }
  pulseRing(STAT_META[p.statKey].col);
  K.snd("levelup");
  K.toast(`${p.w.e} ${L("파트너 {s}의 10분 응원 오라 발동! (체력 +15)","Partner {s}'s 10-min Cheer Aura active! (ST +15)",tr(p.w.n))}`);
  return true;
}
API.activatePartnerBuff=activatePartnerBuff;

/* ───────── CSS ───────── */
function css(){
  if($("ma-css"))return;
  const s=document.createElement("style");s.id="ma-css";
  s.textContent=`
.ma-box{padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);margin:6px 0}
.ma-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin:7px 0}
@media (max-width:540px){.ma-grid{grid-template-columns:1fr}}
.ma-card{padding:9px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);display:flex;flex-direction:column;gap:4px}
.ma-card.clear{border-color:#52c788;background:rgba(82,199,136,.08)}
.ma-card.daily{border-color:#fbbf24;box-shadow:0 0 0 1px rgba(251,191,36,.35)}
.ma-hd{display:flex;justify-content:space-between;align-items:center;gap:6px}
.ma-tag{font-size:11px;font-weight:700;padding:2px 7px;border-radius:10px;background:rgba(255,255,255,.12)}
.ma-bar{height:10px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden;margin:3px 0 5px}
.ma-bar i{display:block;height:100%;transition:width .25s ease}
.ma-acts{display:grid;grid-template-columns:repeat(2,1fr);gap:6px;margin:8px 0}
.ma-acts button{padding:8px 7px;font-size:12px;border-radius:9px;text-align:left;line-height:1.35}
.ma-intent{padding:6px 9px;border-radius:8px;font-size:12px;margin:6px 0;background:rgba(255,255,255,.07);border-left:3px solid #60a5fa}
.ma-intent.warn{background:rgba(239,68,68,.18);border-left-color:#ef4444;color:#fecaca;font-weight:700}
.ma-log{padding:8px 10px;border-radius:9px;background:rgba(0,0,0,.28);font-size:12.5px;line-height:1.5;min-height:46px;margin:6px 0}
.ma-plist{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px;max-height:240px;overflow:auto;margin:6px 0}
.ma-pitem{padding:7px 8px;border-radius:9px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);cursor:pointer;text-align:left;color:inherit;font:inherit;font-size:12px}
.ma-pitem.on{border-color:#fbbf24;background:rgba(251,191,36,.15)}`;
  document.head.appendChild(s);
}

/* ───────── 턴제 보스 배틀 엔진 ───────── */
let offKeys=null,activeRender=0;
function stopKeys(){if(offKeys){offKeys();offKeys=null;}}

function startBattle(bossId,backFn){
  const practice=bossId===PRACTICE.id;
  const b=practice?PRACTICE:BOSSES.find(x=>x.id===bossId)||BOSSES[0];
  css();stopKeys();
  const jobPerk=getActiveJobPerk();
  const clubAid=getBestClubSkill();
  const partner=getPartnerInfo();
  const lv=pLv();
  const maxHp=105+lv*5+pStat("STA")*2;
  const bt={
    b,
    turn:1,
    bhp:b.hp,
    bmax:b.hp,
    php:maxHp,
    pmax:maxHp,
    focus:25,
    stun:0,
    clubUsed:false,
    bossGuard:0,
    done:false,
    log:tr(b.intro)
  };

  function bossCharging(){return bt.turn%3===0;}

  function dmgFor(statKey){
    const base=13+pStat(statKey)*1.7+lv*0.9;
    let mult=1;
    let tag="";
    if(b.weak===statKey){mult=1.55;tag=" ⚡"+tr(L("약점 공략!","WEAKNESS!"));}
    else if(b.res===statKey){mult=0.72;tag=" 🛡️"+tr(L("저항","Resist"));}
    if(partner&&partner.statKey===statKey)mult+=0.15;
    if(jobPerk&&jobPerk.lv)mult+=0.05*jobPerk.lv;
    if(bt.bossGuard>0){mult*=0.8;bt.bossGuard=0;}
    const crit=statKey==="LUK"&&Math.random()<0.35;
    if(crit){mult*=1.35;tag+=" 💥"+tr(L("크리티컬!","CRIT!"));}
    const val=Math.max(8,Math.round(base*mult*(0.92+Math.random()*0.16)));
    return {val,tag,weak:b.weak===statKey};
  }

  function finish(win){
    if(bt.done)return;
    bt.done=true;stopKeys();
    const resultId=++activeRender;
    const resultAction=fn=>()=>{
      if(resultId===activeRender&&!$("card")?.hidden&&
        document.querySelector("#cbody [data-ma-result]")?.dataset.maResult===String(resultId)){
        // Every result action leaves this view. Invalidate before invoking it,
        // including Close, which may leave the old DOM mounted while hidden.
        ++activeRender;
        fn();
      }
    };
    if(practice){
      K.snd(win?"good":"click");
      K.card(
        win?L("🧑‍🏫 연습 대련 성공!","🧑‍🏫 Practice Duel Complete!"):L("🧑‍🏫 연습 대련 종료","🧑‍🏫 Practice Duel Ended"),
        L("{#}턴 연습 | 보상 및 전적 변화 없음","{#} practice turns | No rewards or record changes",bt.turn),
        `<div class="ma-box" data-ma-result="${resultId}"><p>${E(L("강공격 예고에는 방어, 약점에는 맞는 기술, 집중 100%에는 필살기!","Guard telegraphed attacks, exploit weaknesses, and use your ultimate at 100% focus!"))}</p><p class="note">${E(L("연습 대련은 몬스터 시련 정복이나 아이템을 소비하지 않습니다.","Practice does not count toward trial clears or consume items."))}</p></div>`
      );
      K.act("🔄 "+L("다시 연습","Practice Again"),resultAction(()=>startBattle(PRACTICE.id,backFn)),true);
      K.act("🏟️ "+L("아레나 로비","Arena Lobby"),resultAction(()=>openHub(backFn)));
      K.act(L("닫기","Close"),resultAction(()=>K.G().closeCard()));
      return;
    }
    const st=S(),d=K.day();
    const isFirst=!st.cleared[b.id];
    const isDaily=dailyBoss().id===b.id&&st.dailyDay!==d;
    if(win){
      st.wins=(st.wins||0)+1;
      st.cleared[b.id]=(st.cleared[b.id]||0)+1;
      if(!st.bestTurns[b.id]||bt.turn<st.bestTurns[b.id])st.bestTurns[b.id]=bt.turn;
      if(isDaily)st.dailyDay=d;
      ST.save();

      const xp=Math.round(b.xp*(isFirst?1.5:1)+(isDaily?30:0));
      const money=Math.round(b.pay*(isFirst?1.5:1)+(isDaily?4000:0));
      const rep=b.rep+(isFirst?1:0);
      const got=K.grant("monsterarena","win_"+b.id+"_"+st.wins,{xp,money,rep,why:b.n});

      let extra=[];
      const clearedN=BOSSES.filter(x=>st.cleared[x.id]).length;
      if(isFirst&&clearedN<=3&&T(()=>window.JobDepth&&JobDepth.addMasteryPoints(1),false)){
        extra.push(L("직업 특성 +1pt","Job Perk +1pt"));
      }
      if(isFirst&&clearedN===3&&window.DormRoom&&DormRoom.give&&!DormRoom.has("k_cheer")){
        T(()=>DormRoom.give("k_cheer",tr(L("아레나 3보스 돌파","3 Arena Bosses Cleared"))));
        extra.push(L("기숙사 기념품 획득","Dorm Keepsake Unlocked"));
      }
      if(isFirst&&clearedN>=BOSSES.length){
        giveTitle(L("관악 아레나 수호자","Gwanak Arena Guardian"));
        if(window.DormRoom&&DormRoom.give&&!DormRoom.has("trophy")){
          T(()=>DormRoom.give("trophy",tr(L("관악 아레나 전 보스 정복","All Arena Bosses Cleared"))));
        }
        extra.push(L("전 보스 정복 칭호 획득!","All-Boss Conqueror Title!"));
      }
      pulseRing(b.col);
      K.snd("levelup");
      K.card(
        `🏆 ${tr(b.n)} — ${L("시련 돌파!","Trial Cleared!")}`,
        L("{#}턴 승리 | 총 {#}승 | 정복 {#}/6","Won in {#} turns | Total {#} wins | Cleared {#}/6",bt.turn,st.wins,clearedN),
        `<div class="ma-box" data-ma-result="${resultId}" style="border-color:#52c788">
          <p style="margin:0 0 8px;line-height:1.55">${E(tr(b.winNote))}</p>
          <p class="note" style="margin:0">🎁 ${E(K.gotTxt(got))}${isFirst?` | 🌟 ${E(L("최초 돌파 1.5배!","First-Clear 1.5x!"))}`:""}${isDaily?` | 📅 ${E(L("오늘의 시련 보너스!","Daily Trial Bonus!"))}`:""}</p>
          ${extra.length?`<p style="margin:6px 0 0;color:#ffd166;font-weight:700">✨ ${E(extra.map(tr).join(" | "))}</p>`:""}
        </div>`
      );
      K.act("⚔️ "+L("다시 도전","Rematch"),resultAction(()=>startBattle(b.id,backFn)),true);
      K.act("🏟️ "+L("아레나 로비","Arena Lobby"),resultAction(()=>openHub(backFn)));
      K.act(L("닫기","Close"),resultAction(()=>K.G().closeCard()));
    }else{
      st.losses=(st.losses||0)+1;ST.save();
      const got=K.grant("monsterarena","try_"+b.id+"_"+st.losses,{xp:18,money:1000,why:L("아레나 수련 참가","Arena Practice")});
      K.snd("bad");
      K.card(
        `💪 ${tr(b.n)} — ${L("아쉬운 후퇴!","Tactical Retreat!")}`,
        L("{#}턴 분전 | 약점을 노려 재도전해 보세요","Fought {#} turns | Exploit weaknesses next time!",bt.turn),
        `<div class="ma-box" data-ma-result="${resultId}">
          <p style="margin:0 0 6px">${E(L("보스의 강공격 예고 턴에 '🛡️ 호흡 가다듬기'를 쓰면 피해를 70% 줄이고 필살기 게이지를 크게 채울 수 있어요!","Use '🛡️ Steady Guard' on charged-attack turns to cut damage by 70% and surge your Ultimate gauge!"))}</p>
          <p class="note" style="margin:0">🎁 ${E(L("수련 격려 보상","Practice Reward"))}: ${E(K.gotTxt(got))}</p>
        </div>`
      );
      K.act("🔄 "+L("즉시 재도전","Retry Now"),resultAction(()=>startBattle(b.id,backFn)),true);
      K.act("🏟️ "+L("아레나 로비","Arena Lobby"),resultAction(()=>openHub(backFn)));
      K.act(L("닫기","Close"),resultAction(()=>K.G().closeCard()));
    }
  }

  function bossTurn(guarded){
    if(bt.bhp<=0){finish(true);return;}
    if(bt.stun>0){
      bt.stun--;
      bt.log+="\n"+tr(L("💫 보스가 균형을 잃어 이번 턴을 쉬어 갑니다!","💫 Boss is staggered and skips this turn!"));
      bt.turn++;
      render();
      return;
    }
    const charging=bossCharging();
    const raw=b.atk[0]+Math.random()*(b.atk[1]-b.atk[0]);
    let dmg=Math.round(raw*(charging?1.65:1));
    if(guarded)dmg=Math.max(2,Math.round(dmg*(charging?0.3:0.5)));
    bt.php=Math.max(0,bt.php-dmg);
    const mv=charging?tr(b.chargeName):tr(b.moves[bt.turn%b.moves.length]);
    bt.log+="\n"+(charging?"🔥 ":"👹 ")+tr(L("{s} {s} (-{#} HP)","{s} {s} (-{#} HP)",tr(b.n),mv,dmg));
    if(partner&&bt.php>0){
      const heal=5;
      bt.php=Math.min(bt.pmax,bt.php+heal);
      bt.log+="\n"+`${partner.w.e} ${tr(L("파트너 {s}의 응원! (+{#} HP)","Partner {s} cheers you on! (+{#} HP)",tr(partner.w.n),heal))}`;
    }
    if(bt.php<=0){finish(false);return;}
    bt.turn++;
    render();
  }

  function actMove(kind){
    if(bt.done)return;
    let guarded=false;
    if(STAT_META[kind]){
      const r=dmgFor(kind);
      bt.bhp=Math.max(0,bt.bhp-r.val);
      bt.focus=Math.min(100,bt.focus+(r.weak?32:22));
      bt.log=`${STAT_META[kind].i} ${tr(STAT_META[kind].n)} -> -${r.val} HP${r.tag}`;
      if(kind==="CHA"){
        const hl=10;bt.php=Math.min(bt.pmax,bt.php+hl);
        bt.log+=` (${tr(L("체력 +{#}","HP +{#}",hl))})`;
      }
      if(kind==="LUK"&&bossCharging()&&Math.random()<0.45){
        bt.stun=1;bt.log+=" "+tr(L("✨ 강공격 차단!","✨ Charge Disrupted!"));
      }
      K.snd(r.weak?"good":"click");
    }else if(kind==="guard"){
      guarded=true;
      const hl=18;
      bt.php=Math.min(bt.pmax,bt.php+hl);
      bt.focus=Math.min(100,bt.focus+40);
      bt.log=`🛡️ ${tr(L("호흡 가다듬기! 다음 공격 대폭 방어, 체력 +{#}, 집중 +40%","Steady Guard! Heavy defense ready, HP +{#}, Focus +40%",hl))}`;
      K.snd("good");
    }else if(kind==="ult"){
      if(bt.focus<100){K.toast(L("집중 게이지 100%에서 필살기를 쓸 수 있어요!","Fill Focus to 100% to unleash Ultimate!"));return;}
      bt.focus=0;
      const adv=getPeakAdv();
      const advMul=adv.stage>=3?1.35:adv.stage===2?1.2:adv.stage===1?1.1:1;
      const topStat=Math.max(pStat("STA"),pStat("INT"),pStat("CHA"),pStat("LUK"));
      let dmg=Math.round((28+topStat*2.4+lv*1.2)*(jobPerk?1+0.12*jobPerk.lv:1)*advMul);
      let fxNote="";
      if(jobPerk){
        if(jobPerk.perk.shiftFx==="zone"){bt.stun=1;fxNote=L(" [특성: 1턴 기절 브레이크!]"," [Perk: 1-Turn Break Stun!]");}
        else if(jobPerk.perk.shiftFx==="pay"){bt.php=Math.min(bt.pmax,bt.php+24);fxNote=L(" [특성: 체력 +24 회복!]"," [Perk: +24 HP Recovery!]");}
        else{dmg=Math.round(dmg*1.35);fxNote=L(" [특성: 장인의 초강력 치명타!]"," [Perk: Artisan Mega-Crit!]");}
      }
      if(adv.stage)fxNote+=L(" [🏔️{#}차 전직 증폭]"," [🏔️Tier {#} Boost]",adv.stage);
      bt.bhp=Math.max(0,bt.bhp-dmg);
      const uName=jobPerk?`${jobPerk.perk.i} ${tr(jobPerk.perk.n)}`:L("관악 필살 연격","Gwanak Signature Burst");
      bt.log=`⚡ ${uName} -> -${dmg} HP!${tr(fxNote)}`;
      K.snd("levelup");
    }else if(kind==="club"){
      if(!clubAid||bt.clubUsed)return;
      bt.clubUsed=true;
      const dmg=Math.round(24+clubAid.lv*7+lv*0.8);
      bt.bhp=Math.max(0,bt.bhp-dmg);
      bt.php=Math.min(bt.pmax,bt.php+16);
      bt.focus=Math.min(100,bt.focus+25);
      bt.log=`🎪 ${clubAid.sk.i} ${tr(L("{s} 동아리 협공! '{s}' -> -{#} HP, 체력 +16","{s} Club Assist! '{s}' -> -{#} HP, +16 HP",tr(clubAid.name),tr(clubAid.sk.n),dmg))}`;
      K.snd("badge");
    }else if(kind==="tea"){
      if(practice)return;
      const GB=window.GwanakBrew;
      if(!GB||!GB.drinkThermos||!(GB.S().thermos||[]).length)return;
      if(GB.drinkThermos(0)){
        bt.php=Math.min(bt.pmax,bt.php+26);
        bt.focus=Math.min(100,bt.focus+20);
        bt.log=`🧴 ${tr(L("보온병 특제 차 한 모금! 체력 +26, 집중 +20% (턴 소모 없음!)","Sipped Campus Thermos! +26 HP, +20% Focus (Free Action!)"))}`;
        render();
      }
      return;
    }else return;
    bossTurn(guarded);
  }

  function render(){
    const renderId=++activeRender;
    const isCurrentView=()=>renderId===activeRender&&!bt.done&&!$("card")?.hidden&&
      document.querySelector("#cbody [data-ma-battle]")?.dataset.maBattle===String(renderId);
    const bpct=Math.round(bt.bhp/bt.bmax*100);
    const ppct=Math.round(bt.php/bt.pmax*100);
    const warn=bossCharging();
    const wk=STAT_META[b.weak],rs=STAT_META[b.res];
    const ultReady=bt.focus>=100;
    const adv=getPeakAdv();
    const teaN=practice?0:T(()=>window.GwanakBrew&&GwanakBrew.S().thermos.length,0)||0;

    const tags=[
      adv.stage?`🏔️ ${E(L("{#}차 {s}","Tier {#} {s}",adv.stage,adv.name))}`:"",
      jobPerk?`💼 ${jobPerk.perk.i} ${E(tr(jobPerk.perk.n))} Lv.${jobPerk.lv}`:"",
      clubAid?`🎪 ${clubAid.sk.i} ${E(tr(clubAid.name))}${bt.clubUsed?E(L(" (사용)"," (Used)")):""}`:"",
      partner?`${partner.w.e} ${E(L("파트너 {s}","Partner {s}",tr(partner.w.n)))}`:""
    ].filter(Boolean).join("  |  ");

    K.card(
      `🏟️ ${tr(b.n)} (${L("턴 {#}","Turn {#}",bt.turn)})`,
      `${practice?L("연습 대련 (보상 없음) | ","Practice (no rewards) | "):""}⚡ ${L("약점","Weak")}: ${wk.short} | 🛡️ ${L("저항","Res")}: ${rs.short}`,
      `<div class="ma-box" data-ma-battle="${renderId}" style="border-color:${b.col}">
        <div class="ma-hd"><b>${b.i} ${E(tr(b.n))}</b><span class="ma-tag">HP ${bt.bhp}/${bt.bmax}</span></div>
        <div class="ma-bar"><i style="width:${bpct}%;background:${b.col}"></i></div>
        <div class="ma-intent ${warn?"warn":""}">${warn?`🔥 ${E(L("강공격 예고! '{s}' -> 🛡️ 호흡 가다듬기 추천!","HEAVY ATTACK INCOMING! '{s}' -> Guard recommended!",tr(b.chargeName)))}`:`⚔️ ${E(L("보스 다음 행동: 일반 캠퍼스 압박 공격","Boss Intent: Standard campus pressure attack"))}`}</div>
        <div class="ma-hd" style="margin-top:6px"><b>🧑‍🎓 ${E(L("내 기세","Your Vigor"))}</b><span class="ma-tag">HP ${bt.php}/${bt.pmax} | ⚡ ${bt.focus}%</span></div>
        <div class="ma-bar"><i style="width:${ppct}%;background:#52c788"></i></div>
        <div class="ma-bar" style="height:6px"><i style="width:${bt.focus}%;background:#fbbf24"></i></div>
        ${tags?`<small class="note">${tags}</small>`:""}
      </div>
      <div class="ma-log">${E(bt.log).replace(/\n/g,"<br>")}</div>
      <div class="ma-acts">
        <button type="button" data-mv="STA">[1] 💪 ${E(L("근성 돌파 (STA)","Grit Strike (STA)"))} ${b.weak==="STA"?"⚡":""}</button>
        <button type="button" data-mv="INT">[2] 🧠 ${E(L("논리 반박 (INT)","Logic Counter (INT)"))} ${b.weak==="INT"?"⚡":""}</button>
        <button type="button" data-mv="CHA">[3] 💬 ${E(L("친화 설득 (CHA +10HP)","Charm Rally (CHA +10HP)"))} ${b.weak==="CHA"?"⚡":""}</button>
        <button type="button" data-mv="LUK">[4] 🎲 ${E(L("재치 반전 (LUK 크리)","Wit Gambit (LUK Crit)"))} ${b.weak==="LUK"?"⚡":""}</button>
        <button type="button" data-mv="guard" class="${warn?"pri":""}">[5] 🛡️ ${E(L("호흡 가다듬기 (+18HP, 집중 +40%)","Steady Guard (+18HP, +40% Focus)"))}</button>
        <button type="button" data-mv="ult" class="${ultReady?"pri":""}" ${ultReady?"":"disabled"}>[6] ⚡ ${E(jobPerk?L("특성 필살기 ({s})","Perk Ult ({s})",tr(jobPerk.perk.n)):L("관악 필살 연격","Gwanak Burst"))} (${bt.focus}%)</button>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        ${clubAid&&!bt.clubUsed?`<button type="button" class="pri" style="flex:1;padding:8px" data-mv="club">🎪 ${E(L("동아리 협공: {s} {s}","Club Assist: {s} {s}",clubAid.sk.i,tr(clubAid.sk.n)))}</button>`:""}
        ${teaN>0?`<button type="button" style="padding:8px" data-mv="tea">🧴 ${E(L("보온병 ({#}) +26HP","Thermos ({#}) +26HP",teaN))}</button>`:""}
      </div>`
    );

    document.querySelectorAll("#cbody [data-mv]").forEach(btn=>btn.onclick=()=>{if(isCurrentView())actMove(btn.dataset.mv);});
    K.act(L("아레나로 후퇴","Retreat to Arena"),()=>{if(isCurrentView()){stopKeys();openHub(backFn);}});

    stopKeys();
    offKeys=K.keys(e=>{
      if(!isCurrentView()){if(renderId===activeRender)stopKeys();return false;}
      if(e.isComposing||e.target?.closest?.("input, textarea, select, [contenteditable]")||e.ctrlKey||e.metaKey||e.altKey)return false;
      const map={"1":"STA","2":"INT","3":"CHA","4":"LUK","5":"guard","6":"ult"};
      if(map[e.key]){
        if(e.repeat)return true;
        if(map[e.key]==="ult"&&bt.focus<100)return true;
        actMove(map[e.key]);
        return true;
      }
      return false;
    });
  }

  render();
}
API.startBattle=startBattle;

/* ───────── 아레나 허브 & 파트너 선택 창 ───────── */
function openHub(backFn,tab){
  css();stopKeys();
  const hubId=++activeRender;
  const isCurrentHub=()=>hubId===activeRender&&!$("card")?.hidden&&
    document.querySelector("#cbody [data-ma-hub]")?.dataset.maHub===String(hubId);
  const hubAction=fn=>()=>{if(isCurrentHub())fn();};
  tab=tab||"bosses";
  const st=S(),gs=getStats(),daily=gs.daily;
  const jobPerk=getActiveJobPerk(),clubAid=getBestClubSkill(),partner=gs.partner,adv=getPeakAdv();
  const teaN=T(()=>window.GwanakBrew&&GwanakBrew.S().thermos.length,0)||0;

  let body=`<div data-ma-hub="${hubId}" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
    <button type="button" class="${tab==="bosses"?"pri":""}" data-tab="bosses">🏟️ ${E(L("6대 시련 보스 ({#}/6)","6 Trial Bosses ({#}/6)",gs.cleared))}</button>
    <button type="button" class="${tab==="partner"?"pri":""}" data-tab="partner">⭐ ${E(L("파트너 몬스터 응원","Partner Monster Cheer"))}</button>
  </div>`;

  if(tab==="bosses"){
    body+=`<div class="ma-box">
      <b>⚡ ${E(L("내 현재 전투 시너지 세팅","Active Combat Synergy Loadout"))}</b><br>
      <small class="note">
        🏔️ ${E(L("전직 단계","Job Advancement"))}: ${adv.stage?`${E(L("{#}차 {s} (필살기 +{#}%)","Tier {#} {s} (Ult +{#}%)",adv.stage,adv.name,adv.stage>=3?35:adv.stage*10))}`:E(L("전직 전 (Lv.10 전직 시 필살기 증폭)","Not advanced yet (Lv.10+ boosts Ult)"))}<br>
        💼 ${E(L("직업 특성","Job Perk"))}: ${jobPerk?`${jobPerk.perk.i} ${E(tr(jobPerk.perk.n))} Lv.${jobPerk.lv}`:E(L("미장착 (직업 심화에서 해금)","None (unlock in Job Depth)"))}<br>
        🎪 ${E(L("동아리 협공","Club Assist"))}: ${clubAid?`${clubAid.sk.i} ${E(tr(clubAid.name))} Lv.${clubAid.lv}`:E(L("미가입 (동아리 가입 시 해금)","None (join any club)"))}<br>
        ⭐ ${E(L("파트너 몬스터","Partner Monster"))}: ${partner?`${partner.w.e} ${E(tr(partner.w.n))} (+15% ${partner.statKey}, +5 HP/턴)`:E(L("미지정 (파트너 탭에서 선택)","None (pick in Partner tab)"))}
        ${teaN?`<br>🧴 ${E(L("휴대 보온병","Thermos Ready"))}: ${E(L("{#}잔 대기 (전투 중 무료 회복!)","{#} cup(s) ready (free heal in battle!)",teaN))}`:""}
      </small>
    </div>`;

    body+=`<div class="ma-box"><b>🧑‍🏫 ${E(L("훈련 조교와 연습 대련","Practice Duel with the Coach"))}</b><p class="note">${E(L("가상 NPC와 안전하게 전투를 익혀 보세요. 보상, 전적, 아이템 소모는 없습니다.","Learn combat with a fictional NPC. No rewards, record changes or item consumption."))}</p><button type="button" data-boss="${PRACTICE.id}">${E(L("연습 시작","Start Practice"))}</button></div>`;
    body+=`<div class="ma-grid">${BOSSES.map(b=>{
      const clr=!!(st.cleared&&st.cleared[b.id]);
      const isD=daily.id===b.id;
      const best=st.bestTurns&&st.bestTurns[b.id];
      return `<div class="ma-card ${clr?"clear":""} ${isD?"daily":""}">
        <div class="ma-hd"><b>${b.i} ${E(tr(b.n))}</b><span class="ma-tag">${clr?"✅ "+L("정복","Cleared"):isD?"📅 "+L("오늘의 시련","Daily"):"HP "+b.hp}</span></div>
        <small class="note">${E(tr(b.sub))}</small>
        <small>⚡ ${E(L("약점","Weak"))}: <b>${b.weak}</b> | 🛡️ ${E(L("저항","Res"))}: ${b.res}${best?` | 🏆 ${best}${E(L("턴","T"))}`:""}</small>
        <div style="margin-top:4px"><button type="button" class="pri" data-boss="${b.id}">⚔️ ${E(L("도전하기","Challenge"))}</button></div>
      </div>`;
    }).join("")}</div>`;
  }else{
    const W=window.Wild;
    const regs=W&&W.S&&W.S.reg?Object.keys(W.S.reg).map(id=>W.BY[id]).filter(Boolean):[];
    const curHtml=partner
      ?`<div class="ma-box" style="border-color:#fbbf24">
          <div class="ma-hd"><b>${partner.w.e} ${E(L("현재 파트너: {s}","Current Partner: {s}",tr(partner.w.n)))}</b><span class="ma-tag">${partner.statKey}</span></div>
          <small class="note">${E(tr(partner.buff.d))}</small>
          <div style="margin-top:6px"><button type="button" class="pri" id="maBuff">✨ ${E(L("파트너 10분 응원 오라 발동 (+15 체력)","Activate 10m Partner Cheer Aura (+15 ST)"))}</button></div>
        </div>`
      :`<div class="ma-box"><p class="note" style="margin:0">${E(L("도감에 등록한 몬스터를 파트너로 지정하면 10분 응원 오라와 아레나 전투 패시브(+5 HP/턴, 약점 +15%)가 열립니다!","Choose any registered codex monster as your partner to unlock a 10-min world buff and Arena battle cheer (+5 HP/turn, +15% weak dmg)!"))}</p></div>`;

    const listHtml=regs.length
      ?`<div class="ma-plist">${regs.map(w=>{
          const on=st.partner===w.id;
          const sk=PARTNER_BUFF[w.weak]?w.weak:"LUK";
          return `<button type="button" class="ma-pitem ${on?"on":""}" data-pick="${w.id}"><b>${w.e} ${E(tr(w.n))}</b><br><small class="note">${sk} ${on?"✅":""}</small></button>`;
        }).join("")}</div>`
      :`<div class="ma-box"><p class="note" style="margin:0">${E(L("아직 도감에 등록된 몬스터가 없어요! 먼저 몬스터 도감에서 '지금 자리 수색'으로 몬스터를 만나 등록해 보세요.","No registered monsters yet! Open Monster Codex and run 'Search Here Now' to meet and register your first monster."))}</p></div>`;

    body+=curHtml+listHtml;
  }

  K.card(
    "🏟️ "+L("관악 몬스터 아레나 & 파트너 응원대","Gwanak Monster Arena & Partner Cheer"),
    L("시련 돌파 {#}/6 | 총 {#}승 | 오늘의 시련: {s}","Cleared {#}/6 | Total {#} wins | Daily: {s}",gs.cleared,gs.wins,tr(daily.n)),
    body
  );

  document.querySelectorAll("#cbody [data-tab]").forEach(b=>b.onclick=hubAction(()=>openHub(backFn,b.dataset.tab)));
  document.querySelectorAll("#cbody [data-boss]").forEach(b=>b.onclick=hubAction(()=>startBattle(b.dataset.boss,backFn)));
  document.querySelectorAll("#cbody [data-pick]").forEach(b=>b.onclick=hubAction(()=>{if(setPartner(b.dataset.pick))openHub(backFn,"partner");}));
  const bf=$("maBuff");if(bf)bf.onclick=hubAction(()=>activatePartnerBuff());

  K.act("⚔️ "+L("오늘의 시련 바로 도전 ({s})","Fight Daily Trial ({s})",tr(daily.n)),hubAction(()=>startBattle(daily.id,backFn)),true);
  if(window.Wild&&Wild.openDex)K.act("🌿 "+L("몬스터 도감","Monster Codex"),hubAction(()=>{K.G().closeCard();Wild.openDex();}));
  if(window.JobDepth&&JobDepth.openHub)K.act("💼 "+L("직업 특성 세팅","Job Perks"),hubAction(()=>JobDepth.openHub()));
  K.act(L("닫기","Close"),hubAction(()=>{if(typeof backFn==="function")backFn();else K.G().closeCard();}));
}
API.openHub=openHub;

/* ───────── 부팅 & 아크로폴리스 광장 3D 표지판 + 도감 연동 ───────── */
K.ready(G=>{
  try{
    const adm=G.ADMIN||(G.BYDONG&&G.BYDONG.get("60"));
    if(adm&&adm.c){
      const sp=T(()=>G.freeSpot(adm.c[0]+22,adm.c[1]+16,adm.c[0],adm.c[1]),[adm.c[0]+22,adm.c[1]+16]);
      API.signPos={x:sp[0],z:sp[1]};
      K.sign(sp[0],sp[1],[L("몬스터 아레나","Monster Arena"),L("6대 시련 & 파트너","6 Trials & Partner")],{bg:"#3b1d5a",fg:"#fde68a"});
      K.spot(()=>{
        if(G.P.inside||G.P.riding)return false;
        return Math.hypot(G.P.x-sp[0],G.P.z-sp[1])<5.5;
      },()=>openHub(null),()=>L("🏟️ 관악 몬스터 아레나 & 파트너 응원대","🏟️ Gwanak Monster Arena & Partner Cheer"));
    }
  }catch(_){}

  K.entry("monsterarena",{
    icon:"🏟️",
    label:L("몬스터 아레나 & 파트너","Monster Arena & Partner"),
    sub:L("6대 캠퍼스 보스 전략 배틀, 직업 특성 필살기, 파트너 몬스터 10분 오라","6 tactical campus boss trials, job-perk ultimates & partner aura"),
    fn:()=>openHub(null),
    badge:()=>{const gs=getStats();return !gs.dailyDone?"⚔️"+L("오늘","Daily"):`${gs.cleared}/6`;}
  });

  API.ready=true;
  console.log("[MONSTERARENA] ready");
});
})();
