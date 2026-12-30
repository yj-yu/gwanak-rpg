/* 관악 RPG 고레벨, 고수집 엔드게임 2차 (rpg-endgame.js) — window.Endgame
   사용자 "고 레벨, 고 수집 플레이도 만들고, 랭킹을 올리면서 사람들의 참여를 유도하면서 중독적으로 만들자".
   1) 관악 백과 완성도: 몬스터 도감, 빛나는 변종, 재료, 낚시 도감, 전설 퀘스트, 칭호, 탐험 지도, 건물 도감을 가중 평균한 %.
      25/50/75/90/100%마다 칭호, 꾸미기 해금(다른 길로도 열기), 스킬트리 점수, 돈. 컬렉션 세트(같은 테마를 다 모으면 작은 영구 효과).
   2) 고레벨 반복: Lv 20부터 고레벨 의뢰 하루 3개 + 주마다 5개(레벨 구간마다 목표와 보상이 커짐), 무한 층 던전 '관악 심연'(301동, Lv 30,
      층마다 강해지고 5층마다 보스, 하루 한 번 입장, 최고 층 기록), 주간 보스 로테이션(주마다 다른 보스가 다른 건물에), 프레스티지(3차 전직을
      마친 갈래를 처음부터 다시 밟으면 영구 보너스, 최대 5성).
   3) 랭킹: Scores.report(PlayKit.score 경유)로 codex, abyss, hq, wboss와 rpg-peak 기록(fame, wkch, exp.*, raid.t*, dboss.*, deep.*)을 바뀔 때만 보낸다.
      랭킹 응답은 window 이벤트 'gwanak:rank' {k, s, top:[{n,v}], me:{r,v}}로 받는다(랭킹 화면 쪽이 보내 주면 동작):
      이번 주 3위 안이면 주간 칭호와 진열장 트로피, 내 순위가 내려가면 '○○님이 당신의 기록을 넘었어요' 알림.
   4) 건강한 플레이: 실제로 90분(60, 120, 끄기 고를 수 있음) 놀 때마다 부드러운 휴식 안내. 보상은 모두 Balance.grant라 하루 상한을 따른다.
   저장 RPGSave.register("endgame"). 버튼 HUD.register("endgame"), 역할 카드. 치트 판 기록은 랭킹에 보내지 않는다.
   API: window.Endgame = {Z, codex(), tiers, SETS, setsDone(), quests(), hqCheck(), abyss(), wboss(), prestige(), card(), report(), onRank(detail), rest} */
(function(){
"use strict";
if(window.Endgame)return;
const QUIET=!!navigator.webdriver&&!/[?&]rpg=1/.test(location.search);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h;};
const won=n=>Math.round(n).toLocaleString()+"원";
const W=window;
let G=null,A=null,R=null,X=null,PK=null;
const day=()=>G.dayIdx(),wkNo=()=>Math.floor(G.dayIdx()/7);
const cheat=()=>T(()=>!!(W.Cheat&&(Cheat.used||Cheat.free)),false);
const hiLv=()=>T(()=>PK.hiLv(),R?R.lv:1)||1;
const band=()=>{const l=hiLv();return l>=80?4:l>=60?3:l>=40?2:1;};

/* ───────── 상태 ───────── */
const fresh=()=>({v:1,tiers:[],sets:[],hq:{d:-1,ids:[],base:{},done:{},w:-1,wids:[],wbase:{},wdone:{},n:0},
  ab:{day:-1,best:0,runs:0,cp:0},wb:{w:-1,day:-1,kills:0,done:-1,best:{}},pres:{},trophies:[],ranks:{},wkTitle:{},sent:{},rest:{min:90}});
let Z=fresh();

/* ───────── 1) 관악 백과 ───────── */
const CODEX=[
 {k:"wild",n:"몬스터 도감",e:"🐾",w:25,h:()=>Object.keys(Wild.S.reg||{}).length,t:()=>Wild.WILD.length},
 {k:"shiny",n:"빛나는 변종",e:"✨",w:5,h:()=>Object.keys(Wild.S.shiny||{}).length,t:()=>Wild.WILD.length},
 {k:"items",n:"재료",e:"🧺",w:20,h:()=>Object.keys(Items.S.seen||{}).filter(id=>ItemsData.MAT[id]).length,t:()=>ItemsData.MATS.length},
 {k:"fish",n:"낚시 도감",e:"🎣",w:10,h:()=>Object.keys(Fishing.S.dex||{}).length,t:()=>Fishing.CATCH.length},
 {k:"legend",n:"전설 퀘스트",e:"📜",w:15,h:()=>Object.keys(Legends.S.done||{}).length,t:()=>Legends.L.legends.length},
 {k:"title",n:"칭호",e:"🎖️",w:10,h:()=>X._story.S.titles.length,t:()=>80},
 {k:"map",n:"탐험 지도",e:"🧭",w:10,h:()=>Math.floor(Explore.totalPct()),t:()=>100},
 {k:"bldg",n:"건물 도감",e:"🏛️",w:5,h:()=>G.P.dexB.size,t:()=>Math.max(1,(G.NAMED||[]).length)}];
function codex(){let a=0,b=0;const parts=[];for(const c of CODEX){const h=T(c.h,null),t=T(c.t,null);if(h==null||!t)continue;const f=Math.min(1,h/t);a+=c.w*f;b+=c.w;parts.push({...c,have:Math.min(h,t),tot:t,f});}
  return {pct:b?Math.floor(1000*a/b)/10:0,parts};}
const TIERS=[[25,"관악 백과 입문",2,"medal"],[50,"관악 백과 수집가",3,"cape"],[75,"관악 백과 학자",4,"crown"],[90,"관악 백과 박사",5,"wings"],[100,"관악 백과 그 자체",6,"halo"]];
function tierCheck(pct){let n=0;for(const [th,t,pts] of TIERS)if(pct>=th&&!Z.tiers.includes(th)){Z.tiers.push(th);n++;title(t);
  const r=gr("explore","eg:codex:"+th,{money:th*400,why:"백과"});note(`📚 관악 백과 ${th}%`,`칭호 「${t}」, 스킬트리 점수 +${pts}, +${(r.money||0).toLocaleString()}원`);}return n;}
const treePts=()=>TIERS.filter(t=>Z.tiers.includes(t[0])).reduce((a,t)=>a+t[2],0);
/* 컬렉션 세트 */
const wildCat=c=>T(()=>Wild.WILD.filter(w=>Wild.catOf(w)===c),[]);
const SETS=[
 {k:"w_daily",n:"일상 몬스터 전부",e:"📎",b:{study:0.03},d:"공부 인정 +3%",ok:()=>{const L=wildCat("daily");return L.length>0&&L.every(w=>Wild.S.reg[w.id]);}},
 {k:"w_animal",n:"동물 몬스터 전부",e:"🐾",b:{luck:0.02},d:"사건 운 +2%",ok:()=>{const L=wildCat("animal");return L.length>0&&L.every(w=>Wild.S.reg[w.id]);}},
 {k:"w_mon",n:"괴물 전부",e:"👹",s:{STA:1},d:"체력 능력치 +1",ok:()=>{const L=wildCat("mon");return L.length>0&&L.every(w=>Wild.S.reg[w.id]);}},
 {k:"w_fairy",n:"요정 전부",e:"🧚",b:{xp:0.02},d:"경험치 +2%",ok:()=>{const L=wildCat("fairy");return L.length>0&&L.every(w=>Wild.S.reg[w.id]);}},
 {k:"w_legend",n:"전설 몬스터 전부",e:"⭐",s:{INT:1,STA:1,CHA:1,LUK:1},d:"모든 능력치 +1",ok:()=>{const L=wildCat("legend");return L.length>0&&L.every(w=>Wild.S.reg[w.id]);}},
 {k:"fish",n:"물고기 전부",e:"🐟",b:{luck:0.02},d:"사건 운 +2%",ok:()=>{const L=Fishing.CATCH.filter(c=>c.k==="fish");return L.length>0&&L.every(c=>Fishing.S.dex[c.id]);}},
 {k:"rare",n:"희귀, 전설 재료 전부",e:"💎",b:{gig:0.05},d:"알바 수입 +5%",ok:()=>{const L=ItemsData.MATS.filter(m=>m.rar>=3);return L.length>0&&L.every(m=>Items.S.seen[m.id]);}},
 {k:"leg20",n:"전설 퀘스트 20개",e:"📜",b:{xp:0.02},d:"경험치 +2%",ok:()=>Object.keys(Legends.S.done).length>=20},
 {k:"shiny5",n:"빛나는 변종 5종",e:"✨",b:{luck:0.02},d:"사건 운 +2%",ok:()=>Object.keys(Wild.S.shiny||{}).length>=5}];
function setsCheck(){for(const s of SETS)if(!Z.sets.includes(s.k)&&T(s.ok,false)){Z.sets.push(s.k);note(`🧩 컬렉션 세트: ${s.e} ${s.n}`,s.d);}}
const setsDone=()=>SETS.filter(s=>Z.sets.includes(s.k));

/* ───────── 2) 고레벨 의뢰 ───────── */
const cv={study:()=>+(R.cnt.study||0),walk:()=>PK.Z.walk,climb:()=>+(R.climb||0),wildw:()=>Wild.S.win,gather:()=>Items.S.tot.gather,craft:()=>Items.S.tot.craft,
  drop:()=>Items.S.tot.drop,fish:()=>Fishing.S.casts,deep:()=>PK.Z.deep.boss,abyss:()=>Z.ab.runs,raid:()=>PK.Z.raid.clears,gig:()=>Gigs.S.total,met:()=>G.npcs.reduce((a,n)=>a+(n.met?1:0),0),
  events:()=>R.log.length,wins:()=>X._deep.D.wins,wboss:()=>Z.wb.kills};
const HQ={
 study:{n:"도서관 공부 {g}분",e:"📚",g:[120,180,240,300]},walk:{n:"걸어서 {g}m",e:"🚶",g:[3000,5000,7000,9000]},climb:{n:"오르막 {g}m",e:"⛰️",g:[150,250,350,450]},
 wildw:{n:"야생 기싸움 {g}번 이기기",e:"🐾",g:[2,3,4,5]},gather:{n:"채집 {g}번",e:"🌿",g:[4,6,8,10]},craft:{n:"제작 {g}번",e:"🛠️",g:[1,2,2,3]},drop:{n:"재료 줍기 {g}번",e:"🧺",g:[3,5,7,9]},
 fish:{n:"낚싯대 {g}번 던지기",e:"🎣",g:[4,6,8,10]},deep:{n:"지역 보스 {g}번",e:"🗡️",g:[1,1,1,2],min:40},abyss:{n:"관악 심연 {g}번 들어가기",e:"🕳️",g:[1,1,1,1],min:30},
 raid:{n:"연쇄 보스 {g}번 완주",e:"🔥",g:[1,1,1,1]},gig:{n:"일해서 {g}원",e:"💼",g:[30000,50000,70000,90000],f:1},met:{n:"새 얼굴 {g}명",e:"👋",g:[3,4,5,6]},
 events:{n:"사건 카드 {g}장",e:"🃏",g:[2,3,3,4]},wins:{n:"전투 {g}번 이기기",e:"⚔️",g:[2,3,4,5]},wboss:{n:"이번 주 보스 쓰러뜨리기",e:"👑",g:[1,1,1,1],weekOnly:1}};
const hqOk=k=>T(()=>(hiLv()>=(HQ[k].min||20))&&isFinite(+cv[k]()),false);
const hqGoal=(k,wk)=>HQ[k].g[band()-1]*(wk?3:1)*(HQ[k].weekOnly?1/3:1);
const hqText=(k,wk)=>{const g=Math.round(hqGoal(k,wk));return HQ[k].n.replace("{g}",HQ[k].f?g.toLocaleString():String(g));};
const salt=()=>T(()=>Balance.state().salt,"")||"eg";
function hqRoll(){const d=day(),w=wkNo();const H=Z.hq;const keys=Object.keys(HQ).filter(hqOk);
  if(H.d!==d){const pool=keys.filter(k=>!HQ[k].weekOnly).sort((a,b)=>hash(salt()+"|d"+d+"|"+a)-hash(salt()+"|d"+d+"|"+b));H.d=d;H.ids=pool.slice(0,3);H.base={};H.done={};for(const k of H.ids)H.base[k]=T(()=>+cv[k](),0);}
  if(H.w!==w){const pool=keys.sort((a,b)=>hash(salt()+"|w"+w+"|"+a)-hash(salt()+"|w"+w+"|"+b));H.w=w;H.wids=pool.slice(0,5);H.wbase={};H.wdone={};for(const k of H.wids)H.wbase[k]=T(()=>+cv[k](),0);}}
const hqProg=(k,wk)=>Math.max(0,T(()=>+cv[k](),0)-((wk?Z.hq.wbase:Z.hq.base)[k]||0));
function hqCheck(){if(!R.started||hiLv()<20)return 0;hqRoll();let n=0;const b=band();
  for(const wk of [0,1]){const ids=wk?Z.hq.wids:Z.hq.ids,dn=wk?Z.hq.wdone:Z.hq.done;
    for(const k of ids){if(dn[k]||hqProg(k,wk)<hqGoal(k,wk))continue;dn[k]=1;n++;Z.hq.n++;
      const r=gr("quest","eg:hq:"+(wk?"w":"d")+":"+k,{xp:(wk?300:120)*b,money:(wk?30000:10000)*b,why:"고레벨 의뢰"});T(()=>PK.addRn(wk?200:60));
      note(`📌 고레벨 의뢰 달성: ${HQ[k].e} ${hqText(k,wk)}`,`경험치 +${r.xp||0}, +${(r.money||0).toLocaleString()}원, 명성 +${wk?200:60}`);}}
  return n;}

/* ───────── 관악 심연 (무한 층) ───────── */
const ABYSS_LV=30;
const abFoes=()=>{const L=[];T(()=>{for(const f of X._deep.FOES)L.push([f.n,f.hp,f.atk,f.moves]);});T(()=>{for(const g of Object.values(PK.RG))for(const f of g.foes)L.push(f);});return L.length?L:[["심연의 그림자",60,[8,13],["어둠을 뿌렸다"]]];};
const abBosses=()=>{const L=[];T(()=>{for(const g of Object.values(PK.RG))L.push(g.boss);});T(()=>{const b=X._deep.BOSS;L.push([b.n,b.hp,b.atk,b.moves]);});L.push(["무한 결재 서류 탑",220,[12,19],["결재란을 하나 더 그렸다","서류를 한 층 더 쌓았다"]]);return L;};
function abScale(f,fl,boss){const lv=R.lv,k=(1+0.1*(lv-1))*(1+0.12*fl)*(boss?1.2:1),a=(1+0.02*lv)*(1+0.04*fl);return {n:(boss?"심연 ":"")+f[0]+` (${fl}층)`,hp:Math.round(f[1]*k),atk:[Math.round(f[2][0]*a),Math.round(f[2][1]*a)],moves:f[3]};}
function abDrop(fl){const r=fl>=40?4:fl>=25?3:fl>=12?2:fl>=5?1:0;const L=T(()=>ItemsData.MATS.filter(m=>m.rar===r),[]);if(!L.length||!W.Items)return null;const m=L[hash(salt()+"|"+day()+"|"+fl)%L.length];T(()=>Items.add(m.id,1));return T(()=>Items.name(m.id),m.id);}
let abBusy=false;
function abyss(force){if(!R.started)return false;if(R.lv<ABYSS_LV){G.toast(`Lv ${ABYSS_LV}부터 들어갈 수 있어요`);return false;}
  if(Z.ab.day===day()&&!force){G.toast("관악 심연은 게임 하루에 한 번. 내일 다시 오세요");return false;}
  const battle=T(()=>X._deep.battle,null);if(!battle)return false;Z.ab.day=day();Z.ab.runs++;abBusy=true;
  const start=Math.max(1,Z.ab.cp+1);let fl=start,xp=0,money=0,loot=[],rested=0;const pick=a=>a[hash(salt()+"|"+day()+"|"+fl+"|"+a.length)%a.length];
  const end=(down)=>{abBusy=false;const reached=fl-1;if(reached>Z.ab.best)Z.ab.best=reached;
    Z.ab.cp=Math.max(Z.ab.cp,Math.floor(reached/10)*10);const r=(xp||money)?gr("battle","eg:abyss",{xp,money,why:"던전"}):{};if(down)G.P.st=Math.max(G.P.st,15);report();
    G.cardOpen("🕳️ 관악 심연",`${reached}층까지, 최고 ${Z.ab.best}층`,`<p>${down?"쓰러졌다. 체력 15로 입구에서 눈을 떴다.":"숨을 고르고 계단을 올라왔다."}</p><p class="note">경험치 +${r.xp||0}, +${(r.money||0).toLocaleString()}원${loot.length?", 재료: "+E(loot.join(", ")):""}. 다음에는 ${Z.ab.cp+1}층부터(10층마다 기록 지점).</p>`);G.act("확인",G.closeCard,true);};
  const floor=()=>{const boss=fl%5===0;const f=boss?abScale(pick(abBosses()),fl,true):abScale(pick(abFoes()),fl,false);
    battle([f],{title:`🕳️ 관악 심연 ${fl}층${boss?", 보스":""}`,sub:`최고 ${Z.ab.best}층`,onEnd:(win,fled)=>{if(!win)return end(!fled);xp+=boss?60+fl*4:15+fl*2;money+=boss?3000+fl*200:500+fl*50;if(boss){const d=abDrop(fl);if(d)loot.push(d);}
      fl++;G.cardOpen(`🕳️ ${fl-1}층 돌파`,`체력 ${Math.round(G.P.st)}`,`<p>${boss?"보스가 사라진 자리에 계단이 드러났다.":"아래층에서 더 차가운 바람이 올라온다."}</p>`);
      G.act(`${fl}층으로`,floor,true);if((fl-1)%5===0&&rested<(fl-1)/5)G.act("계단참에서 쉬기 (체력 +25)",()=>{rested++;A.st(25);floor();});G.act("돌아간다",()=>end(false));}});};
  G.cardOpen("🕳️ 관악 심연","301동 지하, 끝이 없는 계단",`<p>층마다 적이 강해지고 5층마다 보스. 10층마다 기록 지점이 남아 다음에는 거기서 시작한다. 지금 최고 ${Z.ab.best}층.</p>`);
  G.act(`${start}층부터 내려간다`,floor,true);G.act("나중에",()=>{abBusy=false;Z.ab.day=-1;Z.ab.runs--;G.closeCard();});return true;}

/* ───────── 주간 보스 로테이션 ───────── */
const WBOSS=[
 {k:"fog",n:"관악 안개의 주인",at:()=>G.LIB,where:"중앙도서관"},{k:"stack",n:"지하 서고의 자리맡기왕",at:()=>G.SU,where:"학생회관"},
 {k:"clock",n:"옛 기계실의 멈춘 시계탑",at:()=>G.ADMIN,where:"행정관"},{k:"tower",n:"무한 결재 서류 탑",at:()=>G.ADMIN,where:"행정관"},
 {k:"ai",n:"지하 서버실의 AI 조교",at:()=>T(()=>G.BYDONG.get("301"),null)||G.LIB,where:"301동"},{k:"seat",n:"기말 주간 자리맡기 군단",at:()=>G.LIB,where:"중앙도서관"}];
const wbNow=()=>WBOSS[hash(salt()+"|wb|"+wkNo())%WBOSS.length];
function wbFoe(){const b=wbNow();const src=abBosses().find(x=>x[0]===b.n)||[b.n,240,[12,19],["힘을 모았다","한 번 더 몰아쳤다"]];const lv=R.lv,k=(1+0.1*(lv-1))*[1.6,2,2.4,2.8][band()-1],a=(1+0.02*lv)*[1.05,1.1,1.15,1.2][band()-1];
  return {n:"👑 "+b.n,hp:Math.round(src[1]*k),atk:[Math.round(src[2][0]*a),Math.round(src[2][1]*a)],moves:src[3]};}
function wboss(force){if(!R.started||hiLv()<20){G.toast("Lv 20부터");return false;}const b=wbNow();if(!force&&G.P.inside!==b.at()){G.toast(`이번 주 보스는 ${b.where}에 있어요`);return false;}
  if(Z.wb.day===day()&&!force){G.toast("주간 보스 도전은 게임 하루에 한 번");return false;}const battle=T(()=>X._deep.battle,null);if(!battle)return false;Z.wb.day=day();
  battle([wbFoe()],{title:"👑 이번 주 보스",sub:b.where,onEnd:(win,fled,B)=>{const turns=(B&&B.turn||0)+1;let txt="";
    if(win){const first=Z.wb.done!==wkNo();const bt=Z.wb.best[b.k];if(bt==null||turns<bt){Z.wb.best[b.k]=turns;T(()=>PK.record("wboss","주간 보스 "+b.n,turns,"턴"));txt+=` 새 기록 ${turns}턴.`;}
      if(first){Z.wb.done=wkNo();Z.wb.kills++;const r=gr("battle","eg:wboss",{xp:400*band(),money:40000*band(),why:"보스 격파"});T(()=>PK.addRn(300));txt=`이번 주 첫 처치: 경험치 +${r.xp||0}, +${(r.money||0).toLocaleString()}원, 명성 +300.`+txt;if(Z.wb.kills===10)title("주간 보스 사냥꾼");}
      else txt="이번 주 보상은 이미 받았다. 기록만 남는다."+txt;report();}
    else if(!fled)G.P.st=Math.max(G.P.st,15);
    G.cardOpen(win?"👑 주간 보스 처치!":"주간 보스",b.n,`<p>${win?"이번 주의 주인이 무릎을 꿇었다.":"아직은 아니다. 다음 날 다시."}</p><p class="note">${E(txt)}</p>`);G.act("확인",G.closeCard,true);}});return true;}

/* ───────── 프레스티지 ───────── */
const presN=()=>R&&R.started?(Z.pres[R.role]||0):0;
const presOk=()=>R&&R.started&&T(()=>!!PK.Z.adv3[R.role],false)&&presN()<5;
function prestige(){if(!presOk())return false;const role=R.role;const P=PK.Z;P.spec[role]=null;P.adv[role]=0;P.adv3[role]=0;P.jq[role]=null;Z.pres[role]=(Z.pres[role]||0)+1;
  const n=Z.pres[role];title(`${n}성 관악인`);note(`🌠 프레스티지 ${n}성`,`이 신분증 영구 보너스: 경험치 +${2*n}%, 모든 능력치 +${n}. 1차 전직부터 다시`);return true;}

/* ───────── 효과 합 ───────── */
function bon(k){let v=0;for(const s of setsDone())if(s.b&&s.b[k])v+=s.b[k];if(k==="xp")v+=0.02*presN();return v;}
function statB(k){let v=0;for(const s of setsDone())if(s.s&&s.s[k])v+=s.s[k];return v+presN();}

/* ───────── 3) 랭킹 ───────── */
function send(kind,value,better){if(cheat()||!isFinite(value)||(better==="high"&&value<=0))return;const key=kind;if(Z.sent[key]===value)return;Z.sent[key]=value;
  T(()=>{if(W.PlayKit&&PlayKit.score)PlayKit.score(kind,value,{better});else if(W.Scores&&Scores.report)Scores.report(kind,value,{better});});}
function report(){if(!R||!R.started)return;const c=codex();send("codex",Math.floor(c.pct),"high");send("abyss",Z.ab.best,"high");send("hq",Z.hq.n,"high");send("wboss",Z.wb.kills,"high");
  T(()=>{const P=PK.Z;send("fame",P.rn.rank,"high");send("wkch",P.wkTotal,"high");for(const k in P.exp.best)send("exp."+k,P.exp.best[k],"low");
    for(const k in P.raid.best)send("raid."+k,P.raid.best[k],"low");for(const k in P.deep.best)send("deep."+k,P.deep.best[k],"high");
    for(const k in P.deep.turns)if(!/:/.test(k))send("dboss."+k,P.deep.turns[k],"low");});}
const KN={codex:"관악 백과",abyss:"관악 심연",hq:"고레벨 의뢰",wboss:"주간 보스",fame:"명성",wkch:"주간 도전",lv:"레벨",dex:"몬스터 도감",legend:"전설",items:"재료",gig:"알바 수입"};
function onRank(d){if(!d||!d.k||!d.me)return;const k=d.k,s=d.s||"all",key=k+"|"+s,r=+d.me.r||0;if(!r)return;const prev=Z.ranks[key];Z.ranks[key]=r;const nm=KN[k.split(".")[0]]||k;
  if(prev&&r>prev){const above=(d.top||[])[r-2];note(`📉 ${above&&above.n?above.n+"님이":"누군가"} 당신의 기록을 넘었어요`,`${nm} ${prev}위 → ${r}위. 다시 올라가 볼까요?`,"social");}
  if(s==="week"&&r<=3&&Z.wkTitle[key]!==wkNo()){Z.wkTitle[key]=wkNo();const t=`이번 주 ${nm} ${r}위`;title(t);Z.trophies.push({k,r,w:wkNo(),t});if(Z.trophies.length>40)Z.trophies.shift();
    note(`🏆 ${t}`,"진열장에 트로피가 놓였어요","reward");}}
addEventListener("gwanak:rank",e=>{try{onRank(e.detail);}catch(_){}});

/* ───────── 4) 휴식 안내 ───────── */
const REST_LS="gwanak.rest.v1";let rest={min:90,acc:0};try{Object.assign(rest,JSON.parse(localStorage.getItem(REST_LS)||"{}"));}catch(_){}
const restSave=()=>{try{localStorage.setItem(REST_LS,JSON.stringify(rest));}catch(_){}};
let lastRT=Date.now();
function restTick(){const now=Date.now(),dt=Math.min(10,(now-lastRT)/1000);lastRT=now;if(!rest.min||document.hidden||!R.started)return;rest.acc+=dt;
  if(rest.acc>=rest.min*60){rest.acc=0;restSave();if(QUIET)return;const h=Math.round(rest.min/60*10)/10;
    note(`☕ ${h>=1?h+"시간":rest.min+"분"} 동안 놀았어요`,"눈을 쉬고 물 한 잔 어때요? 진행은 그대로 남아요. (안내 간격은 🏆 카드에서 바꾸거나 끌 수 있어요)","system");}
  else if(Math.floor(rest.acc)%30===0)restSave();}

/* ───────── 화면 ───────── */
function note(title,text,type){if(QUIET)return;try{if(W.Notify&&Notify.push){Notify.push({type:type||"reward",title,text:text||"",icon:"🏆",priority:2,key:"eg:"+title,action:()=>card()});return;}}catch(_){}G.toast(title+(text?", "+text:""));}
function gr(kind,target,o){const B=W.Balance;if(B&&B.grant)return B.grant(kind,target,o);const r={};if(o.xp){A.xp(o.xp,o.why||"");r.xp=o.xp;}if(o.money){G.P.pay+=o.money;r.money=o.money;}return r;}
function title(t){T(()=>{const S=X._story.S;if(!S.titles.includes(t))S.titles.push(t);});}
function card(){if(!G||!R.started)return;const c=codex();hqRoll();const b=wbNow();
  let h=`<h4 style="margin:6px 0 2px">📚 관악 백과 완성도 ${c.pct}%</h4><div class="bar" style="height:6px;margin:2px 0 4px"><i style="width:${c.pct}%"></i></div>
   <p class="note">${c.parts.map(p=>`${p.e} ${E(p.n)} ${p.have}/${p.tot}`).join(", ")}</p><p class="note">단계: ${TIERS.map(t=>`${Z.tiers.includes(t[0])?"✅":"⬜"} ${t[0]}%`).join(" ")} (칭호, 스킬트리 점수, 꾸미기)</p>
   <h4 style="margin:6px 0 2px">🧩 컬렉션 세트 ${setsDone().length}/${SETS.length}</h4><p class="note">${SETS.map(s=>`${Z.sets.includes(s.k)?"✅":"⬜"} ${s.e} ${E(s.n)}: ${E(s.d)}`).join("<br>")}</p>`;
  if(hiLv()>=20){h+=`<h4 style="margin:6px 0 2px">📌 고레벨 의뢰 (난이도 ${band()}단계)</h4><p class="note">오늘: ${Z.hq.ids.map(k=>`${Z.hq.done[k]?"✅":"⬜"} ${HQ[k].e} ${E(hqText(k,0))} (${Math.floor(Math.min(hqGoal(k,0),hqProg(k,0))).toLocaleString()})`).join(", ")}</p>
    <p class="note">이번 주: ${Z.hq.wids.map(k=>`${Z.hq.wdone[k]?"✅":"⬜"} ${HQ[k].e} ${E(hqText(k,1))} (${Math.floor(Math.min(hqGoal(k,1),hqProg(k,1))).toLocaleString()})`).join(", ")}</p>
    <h4 style="margin:6px 0 2px">👑 이번 주 보스: ${E(b.n)}</h4><p class="note">${E(b.where)} 건물 카드에서, 하루 한 번 도전. 처치 ${Z.wb.kills}번${Z.wb.done===wkNo()?", 이번 주 보상 받음":""}</p>`;}
  else h+=`<p class="note">Lv 20부터 고레벨 의뢰와 주간 보스, Lv ${ABYSS_LV}부터 관악 심연이 열려요.</p>`;
  h+=`<h4 style="margin:6px 0 2px">🕳️ 관악 심연</h4><p class="note">301동 건물 카드, Lv ${ABYSS_LV}. 최고 ${Z.ab.best}층, 기록 지점 ${Z.ab.cp}층</p>`;
  h+=`<h4 style="margin:6px 0 2px">🌠 프레스티지</h4><p class="note">3차 전직을 마친 갈래를 처음부터 다시 밟으면 이 신분증에 영구 보너스(경험치 +2%, 모든 능력치 +1, 최대 5성). 지금 ${presN()}성.</p>`;
  h+=`<h4 style="margin:6px 0 2px">🏆 진열장</h4><p class="note">${Z.trophies.length?Z.trophies.slice(-8).reverse().map(t=>"🏆 "+E(t.t)).join("<br>"):"이번 주 랭킹 3위 안에 들면 트로피가 놓여요."}</p>
   <p class="note">☕ 휴식 안내: ${rest.min?rest.min+"분마다":"꺼짐"}</p>`;
  G.cardOpen("🏆 관악 백과와 엔드게임",`Lv ${R.lv}, 백과 ${c.pct}%`,h);
  if(R.lv>=ABYSS_LV&&Z.ab.day!==day()&&G.P.inside===T(()=>G.BYDONG.get("301"),null))G.act("🕳️ 관악 심연",()=>abyss(),true);
  if(presOk())G.act(`🌠 프레스티지 (${presN()+1}성)`,()=>{if(prestige())card();});
  G.act(`☕ 휴식 안내: ${rest.min?rest.min+"분":"끔"} → ${({60:"90분",90:"120분",120:"끔",0:"60분"})[rest.min]}`,()=>{rest.min=({60:90,90:120,120:0,0:60})[rest.min]??90;restSave();card();});
  G.act("닫기",G.closeCard,true);}

/* ───────── 저장, 붙이기 ───────── */
function collect(){const o=JSON.parse(JSON.stringify(Z));o.sent={};return o;}
function applyS(o){const f=fresh();if(!o||o.v!==1){Z=f;return;}Z=Object.assign(f,o);for(const k of ["hq","ab","wb"])Z[k]=Object.assign(fresh()[k],o[k]||{});
  for(const k of ["tiers","sets","trophies"])if(!Array.isArray(Z[k]))Z[k]=[];for(const k of ["pres","ranks","wkTitle"])if(!Z[k]||typeof Z[k]!=="object")Z[k]={};Z.sent={};
  for(const r in Z.pres)Z.pres[r]=Math.max(0,Math.min(5,Z.pres[r]|0));}
let tickT=0,repT=0;
function tick(){if(!R.started)return;const c=codex();tierCheck(c.pct);setsCheck();hqCheck();restTick();const now=Date.now();if(now-repT>30000){repT=now;report();}}
function boot(){X=W.RPGX;PK=W.Peak;if(!X||!X._deep||!X._peak||!PK||!PK.addRn||!W.RPG||!W.RPG._||!W.__g||!W.__rpg||!W.RPGSave){setTimeout(boot,150);return;}
  G=W.__g;A=W.RPG._;R=W.__rpg;
  PK.addBon(k=>R.started?bon(k):0);
  if(X._&&X._.stat&&!X._.stat.__eg){const f=X._.stat;X._.stat=k=>f(k)+(R.started?statB(k):0);X._.stat.__eg=1;}
  if(W.Tree)W.Tree.addSrc(()=>treePts());else setTimeout(()=>T(()=>W.Tree.addSrc(()=>treePts())),3000);
  const C=W.Custom;const orU=()=>{const C=W.Custom;if(!C||!C.UNLOCK||C.UNLOCK.__eg)return;C.UNLOCK.__eg=1;for(const [th,t,,id] of TIERS){const o=C.UNLOCK[id];if(!o)continue;C.UNLOCK[id]=[o[0].replace(/ 열려요$/,"")+`, 또는 관악 백과 ${th}%면 열려요`,()=>{try{if(o[1]())return true;}catch(_){}return Z.tiers.includes(th);}];}};orU();setTimeout(orU,3500);
  const base={...X};const chain=(k,fn)=>{X[k]=(...a)=>{let r;if(base[k])r=base[k](...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("frame",()=>{const now=performance.now();if(now-tickT<1000)return;tickT=now;try{tick();}catch(e){console.warn("endgame tick",e);}});
  chain("bcard",b=>{if(!R.started)return;if(R.lv>=ABYSS_LV&&!abBusy&&Z.ab.day!==day()&&b===T(()=>G.BYDONG.get("301"),null))G.act("🕳️ 관악 심연 (무한 층)",()=>abyss());
    if(hiLv()>=20&&Z.wb.day!==day()&&b===wbNow().at())G.act(`👑 이번 주 보스: ${wbNow().n}`,()=>wboss());});
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+`<p><button type="button" class="eg-open">🏆 관악 백과 ${codex().pct}%</button></p>`;
  document.addEventListener("click",e=>{const t=e.target&&e.target.closest&&e.target.closest(".eg-open");if(t){e.preventDefault();card();}});
  try{RPGSave.register("endgame",{collect,apply:applyS});}catch(_){}
  const reg=n=>{if(W.HUD&&HUD.register){HUD.register("endgame",{icon:"🏆",name:"백과, 의뢰, 심연",fn:()=>card(),title:"관악 백과 완성도, 고레벨 의뢰, 관악 심연, 주간 보스"});return;}if(n<40)setTimeout(()=>reg(n+1),500);};reg(0);
  try{W.QuestNav&&QuestNav.register(()=>{if(!R.started||hiLv()<20||Z.wb.done===wkNo())return [];const b=wbNow(),at=b.at();return at?[{id:"eg:wb:"+wkNo(),title:"👑 이번 주 보스: "+b.n,sub:b.where,kind:"side",b:at,inside:true,reward:400}]:[];},"주간 보스");}catch(_){}
  X._endgame=W.Endgame;console.log("[Endgame] ready");}
W.Endgame={get Z(){return Z;},codex,TIERS,SETS,setsDone,setsCheck,tierCheck,HQ,hqRoll,hqCheck,hqGoal,hqProg,abyss,wboss,wbNow,prestige,presOk,bon,statB,card,report,onRank,collect,apply:applyS,tick:()=>tick(),get rest(){return rest;},treePts};
boot();
})();
