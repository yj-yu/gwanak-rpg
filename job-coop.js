/* 관악 직업 간 상생 의뢰판 & 1분 나침반 (job-coop.js, window.JobCoop). idle-mods.js가 게임이 뜬 뒤 쉬는 틈에 읽는다.
   HANDOFF 8장 남은 일("직업 시스템 후속: 신분끼리 실제 상호작용 — 교수가 낸 과제가 학생 퀘스트로, 라이더가 배달 등")과
   "지금 뭐 하지? 막막할 때 바로 다음 할 일을 짚어 주는 가이드"를 한 모듈로 묶었다.
   1) 🤝 상생 의뢰판 (직업 간 품앗이):
      - 현재 신분으로 작은 품앗이를 하나 올리면('발행', 하루 3건), 지갑의 다른 신분으로 갈아 끼웠을 때(또는 그날 캠퍼스 동료가) 받아 완수할 수 있다.
      - 함께하기(멀티) 중이고 '💬 근처 채팅 알림'이 켜져 있으면 의뢰 발행/완수 소식을 근처 채널에도 한 줄 공유한다.
      - 완수하면 발행한 신분(해당 신분 숙련 경험치 +60)과 수행한 신분(관악페이 +6,000원, 경험치 +45, 인맥 +1, 상생 인장 +1) 모두 보상을 받는다.
      - 모은 '🤝 상생 인장'이 3/10/25개가 되면 칭호와 모든 신분 경험치 보너스(최대 +6%)가 열린다.
   2) 🧭 지금 뭐 하지? (1분 나침반):
      - 현재 신분의 (1) 직업 이야기 현재 걸음, (2) 직업 단계 시험 과제, (3) 아직 안 한 오늘의 본업 일과/할 일, (4) 상생 의뢰판의 수행 가능 의뢰,
        (5) 가장 가까운 안 해 본 미니게임 중 지금 바로 할 수 있는 1순위를 콕 집어 보여 주고, 누르면 길 안내(QuestNav)와 자동 이동(G)을 바로 켠다.
   저장: localStorage "gwanak-jobcoop-v1" + RPGSave.register("jobcoop"). 비하 없는 웃음(CLAUDE.md) 기준 준수. 테스트: tests/jobcooptest.js */
(function(){
"use strict";
if(window.JobCoop)return;
const L=(k,e)=>(window.I18N&&I18N.L)?I18N.L(k,e):k;
const tr=s=>{try{return window.I18N&&I18N.lang==="en"&&I18N.t?I18N.t(s):s;}catch(_){return s;}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const pk=a=>a[Math.floor(Math.random()*a.length)];
const $=id=>document.getElementById(id);
const KEY="gwanak-jobcoop-v1";
let G=null,A=null,R=null,X=null,ready=false;
const fresh=()=>({v:1,seals:0,posted:0,done:0,day:-1,dayPost:0,board:[],active:null,log:[]});
let S=Object.assign(fresh(),(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
if(!Array.isArray(S.board))S.board=[];if(!Array.isArray(S.log))S.log=[];
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
const day=()=>T(()=>G.dayIdx(),0),H=()=>T(()=>G.hourOf(),12),role=()=>R&&R.started?R.role:null;
const roleName=r=>T(()=>A.ROLES[r].name,r),roleIcon=r=>T(()=>A.ROLES[r].icon,"🪪");

/* ───────── 직업별 품앗이 템플릿 (누가 올리고 → 누가 어디서 푸는가) ───────── */
const COOP=[
  {id:"prof_quiz",from:["prof"],to:["student","exchange","gosi","rotc","tutor"],at:"lib",
   t:L("교수님의 참고 문헌 확인 과제","Professor's reference check assignment"),
   ask:L("이번 주 강의 자료에 인용할 도서 청구기호를 중앙도서관에서 확인해 주세요.","Please check the call number for this week's lecture reading at the Central Library."),
   act:L("📚 참고 문헌 청구기호 확인하기 (20분)","📚 Check reference call number (20 min)"),
   res:L("서가에서 판본과 쪽수를 정확히 찾아 교수님 메일로 보냈다.","Found the exact edition and page in the stacks and emailed the professor.")},
  {id:"grad_form",from:["grad","prof"],to:["staff","lostfound","librarian"],at:"admin",
   t:L("연구실 시약 구매 결재 서류 접수","Lab reagent purchase paperwork"),
   ask:L("실험이 급해서 자리를 못 비워요. 행정관 창구에서 연구비 서류 접수 확인을 부탁드려요.","Can't leave the experiment! Please confirm receipt of our grant paperwork at the Admin Building."),
   act:L("📎 연구비 서류 결재 도장 찍기 (20분)","📎 Stamp grant paperwork approval (20 min)"),
   res:L("빠진 첨부 서류까지 챙겨 한 번에 결재를 올렸다. 연구실에 완료 알림이 갔다.","Checked the attachments and filed the approval in one go. The lab got the confirmation.")},
  {id:"stu_snack",from:["student","gosi","grad","clicker","creator"],to:["rider","driver","runner"],at:"dorm",
   t:L("야간 스터디 간식 관악사 배달","Late-night study snack delivery to Dorms"),
   ask:L("스터디원들이 배고파해요. 관악사 앞으로 따뜻한 간식 꾸러미를 전해 주세요.","Our study group is starving. Please bring a warm snack pack to the Gwanaksa Dorms."),
   act:L("🛵 스터디 간식 꾸러미 전달하기 (15분)","🛵 Deliver study snack pack (15 min)"),
   res:L("식이 전에 관악사 입구에서 전달 완료! 스터디원들이 감격했다.","Delivered warm at the dorm entrance! The study group cheered.")},
  {id:"cook_menu",from:["cook","menuchef"],to:["student","exchange","clubpres","reporter","cheer"],at:"su",
   t:L("내일 학식 신메뉴 시식단 모집","Tasters wanted for tomorrow's new cafeteria menu"),
   ask:L("새로 만든 특식 간이 맞는지 학생회관 식당에서 솔직한 시식 평을 남겨 주세요.","Please taste our new special at the Student Center cafeteria and leave honest feedback."),
   act:L("🍱 신메뉴 시식하고 별점 남기기 (20분)","🍱 Taste new menu and leave a review (20 min)"),
   res:L("\"국물이 진하고 밥이랑 잘 어울려요!\" 시식 노트에 별 다섯 개를 남겼다.","\"Rich broth, goes great with rice!\" Left five stars in the tasting notebook.")},
  {id:"hike_trail",from:["hiker","yaksuman","monk"],to:["guard","rotc","gardener","resident"],at:"yaksu",
   t:L("약수정 등산로 나뭇가지 정리 품앗이","Trail branch clearing at Yaksujeong"),
   ask:L("바람에 떨어진 잔가지가 약수정 쉼터 길목을 막고 있어요. 함께 치워 주실 분!","Fallen branches are blocking the path near Yaksujeong Shelter. Looking for a hand to clear them!"),
   act:L("🧹 약수정 길목 잔가지 정리하기 (20분)","🧹 Clear fallen branches at Yaksujeong (20 min)"),
   res:L("길목이 환해졌다. 오르내리는 등산객들이 고개를 숙여 인사한다.","The trail is clear again. Hikers passing by bow in thanks.")},
  {id:"cat_bowl",from:["cat","duck","squirrel","butler","catphoto"],to:["butler","student","resident","gardener","pastor"],at:"jaha",
   t:L("자하연 돌담 옆 깨끗한 물그릇 채우기","Fresh water bowl by Jahayeon stone wall"),
   ask:L("산책길에 목마른 동물 친구들을 위해 자하연 급식소 물그릇을 맑은 물로 갈아 주세요.","Please refill the Jahayeon water bowl with fresh water for thirsty campus animals."),
   act:L("🥣 자하연 물그릇 맑은 물로 갈기 (15분)","🥣 Refill Jahayeon water bowl (15 min)"),
   res:L("시원한 물을 채워 두자 수풀 너머에서 작은 발소리가 들린다.","Filled the bowl with cool water; tiny footsteps rustle in the bushes.")},
  {id:"tour_photo",from:["visitor","tourguide","alum","exchange"],to:["catphoto","creator","reporter","busker","stargazer"],at:"gate",
   t:L("정문 '샤' 아래 기념 촬영과 한 줄 인터뷰","Commemorative photo & mini-interview at the Main Gate"),
   ask:L("관악에 온 기념으로 정문 앞에서 구도 좋은 사진 한 장과 오늘의 한마디를 남겨 주세요.","Please take a well-framed photo and a short quote at the Main Gate to remember today."),
   act:L("📸 정문 기념 촬영해 주기 (15분)","📸 Take commemorative photo at Main Gate (15 min)"),
   res:L("햇살 각도를 맞춰 세 장을 찍어 주었다. 오래 남을 한 장이 나왔다.","Matched the sunlight angle and took three shots. One for the album!")},
  {id:"club_stage",from:["clubpres","busker","cheer","pastor"],to:["staff","student","tutor","lostfound","alum"],at:"budle",
   t:L("버들골 작은 무대 의자와 안내판 놓기","Set up chairs & signs at Budeulgol stage"),
   ask:L("버들골 잔디 모임 전에 접이식 의자 열 개와 길 안내 표지판을 같이 세워 주세요.","Help set up ten folding chairs and direction signs before the Budeulgol lawn gathering."),
   act:L("🎪 버들골 모임 자리 정돈하기 (20분)","🎪 Set up Budeulgol gathering spot (20 min)"),
   res:L("의자를 반듯하게 맞추고 안내판을 세웠다. 모임 준비 끝!","Lined up the chairs and planted the sign. Ready for the gathering!")}];

const placeOf=at=>{
  const PX=window.Peak&&Peak._ext;if(!PX||!G)return null;
  const tg=T(()=>PX.tgP[at](),null);
  // The general lawn marker is inside the balloon launch. The gathering
  // is on the grass 28 m south, away from both seats and boarding prompts.
  if(at!=="budle"||!tg?.point||!tg.c)return tg;
  return {...tg,c:[tg.c[0],tg.c[1]+28],r:8,label:L("버들골 모임 자리","Budeulgol gathering spot")};
};
const placeLabel=at=>{const tg=placeOf(at);return tg?tr(tg.label||tg.name||""):"";};
const atPlace=at=>{const PX=window.Peak&&Peak._ext,tg=placeOf(at);return !!(PX&&tg&&T(()=>PX.atTg(tg),false));};

function ensureBoard(){const d=day();if(S.day!==d){S.day=d;S.dayPost=0;
    // 날마다 기본 상생 의뢰 3건을 다른 신분 이름으로 채워 둔다(내가 올린 것은 유지)
    const mine=S.board.filter(x=>x.mine&&!x.done).slice(0,3);
    const pool=COOP.slice().sort(()=>Math.random()-0.5).slice(0,3).map((c,k)=>({
      uid:"npc:"+d+":"+c.id,id:c.id,fromRole:c.from[k%c.from.length],mine:false,done:false}));
    S.board=[...mine,...pool];save();}}

function defOf(id){return COOP.find(c=>c.id===id)||COOP[0];}
function canDo(it,r){r=r||role();if(!r||!it||it.done)return false;const c=defOf(it.id);
  // 내가 방금 같은 신분으로 올린 건 다른 신분으로 갈아타야 수행 가능(상생 취지)
  if(it.mine&&it.fromRole===r)return false;
  return c.to.includes(r)||!c.from.includes(r);}

/* ───────── 1) 의뢰 발행, 수락, 완수 ───────── */
function postMyRole(){ensureBoard();const r=role();if(!r)return false;
  if(S.dayPost>=3){G.toast(L("상생 의뢰 발행은 하루 세 번까지예요","You can post up to 3 co-op requests a day"));return false;}
  const c=COOP.find(x=>x.from.includes(r))||pk(COOP);
  const uid="my:"+day()+":"+(++S.posted)+":"+r;
  S.dayPost++;S.board.unshift({uid,id:c.id,fromRole:r,mine:true,done:false});
  if(window.JobQuests&&JobQuests.jxAdd)T(()=>JobQuests.jxAdd(r,20));
  const rw=window.Balance&&Balance.grant?T(()=>Balance.grant("social","coop:post:"+uid,{xp:15,rep:1,why:L("상생 의뢰 발행","Post co-op request")}),{}):{xp:15};
  if(!window.Balance){T(()=>A.xp(15,L("상생 의뢰 발행","Post co-op request")));G.P.rep+=1;}
  if(T(()=>window.__net&&__net.say&&window.JobActs&&JobActs.S.chat,false)){
    T(()=>__net.say(`🤝 [${roleName(r)}] ${tr(c.t)} — ${placeLabel(c.at)}`, "near"));}
  save();G.toast(`🤝 ${L("상생 의뢰를 올렸어요! 다른 신분으로 갈아타거나 동료가 해결할 수 있어요","Posted a co-op request! Switch identities or let a peer complete it")} (+${rw.xp||15} XP)`);
  return uid;}

function accept(uid,guide=false){ensureBoard();const it=S.board.find(x=>x.uid===uid);if(!it||it.done)return false;
  if(!canDo(it)){G.toast(L("다른 신분증으로 갈아 끼우면 이 의뢰를 수행할 수 있어요","Switch to another identity in your wallet to take this request"));return false;}
  S.active=uid;save();const c=defOf(it.id);
  G.toast(`🤝 ${L("상생 의뢰 수락","Accepted co-op request")}: ${tr(c.t)} (${placeLabel(c.at)})`);
  if(!guide&&window.QuestNav&&QuestNav.track)setTimeout(()=>{if(S.active===uid)T(()=>QuestNav.track("coop:"+uid));},60);
  return true;}

function fulfill(uid){ensureBoard();const it=S.board.find(x=>x.uid===(uid||S.active));if(!it||it.done)return false;
  const r=role(),c=defOf(it.id);if(!canDo(it,r))return false;
  it.done=true;if(S.active===it.uid)S.active=null;S.done++;S.seals++;
  G.skipMinutes(20);
  const rw=window.Balance&&Balance.grant?T(()=>Balance.grant("quest","coop:done:"+it.uid,{xp:45,money:6000,rep:1,why:L("상생 의뢰 완수","Co-op request complete")}),{}):{xp:45,money:6000};
  if(!window.Balance){T(()=>A.xp(45,L("상생 의뢰 완수","Co-op request complete")));G.P.pay+=6000;G.P.rep+=1;}
  if(window.JobQuests&&JobQuests.jxAdd){T(()=>JobQuests.jxAdd(r,45));if(it.fromRole)T(()=>JobQuests.jxAdd(it.fromRole,60));}
  const line=`${roleIcon(it.fromRole)} ${roleName(it.fromRole)} → ${roleIcon(r)} ${roleName(r)}: ${tr(c.t)}`;
  S.log.unshift(line);if(S.log.length>8)S.log.pop();
  if(S.seals===3)T(()=>X._story.giveTitle(L("품앗이 동료","Co-op Peer")));
  if(S.seals===10)T(()=>X._story.giveTitle(L("관악 상생의 다리","Bridge of Gwanak")));
  if(S.seals===25)T(()=>X._story.giveTitle(L("모두의 관악인","Everyone's Gwanakian")));
  save();T(()=>window.__audio&&__audio.play("badge"));
  G.cardOpen("🤝 "+L("상생 의뢰 완수!","Co-op Request Complete!"),line,
    `<p>${E(tr(c.res))}</p><p class="note">🤝 ${E(L("상생 인장","Co-op Seals"))} <b>${S.seals}</b> (+1), ${E(L("경험치","XP"))} +${rw.xp||45}, +${(rw.money||6000).toLocaleString()}${E(L("원"," won"))}, ${E(L("인맥","Connections"))} +1`+
    `${it.fromRole?`<br>🌱 ${E(roleName(it.fromRole))} & ${E(roleName(r))} ${E(L("직업 숙련도 함께 상승!","job mastery rose for both!"))}`:""}</p>`);
  G.act(L("상생 의뢰판","Co-op Board"),openBoard,true);G.act(L("확인","OK"),G.closeCard);
  return true;}

/* ───────── 2) 🧭 지금 뭐 하지? (1분 나침반: 현재 신분에 맞는 1순위 추천 + 바로 안내) ───────── */
function suggestions(){const r=role();if(!r||!G)return [];const out=[];const P=G.P;
  // 1) 진행 중인 상생 의뢰
  ensureBoard();
  if(S.active){const it=S.board.find(x=>x.uid===S.active&&!x.done);if(it){const c=defOf(it.id),tg=placeOf(c.at);
    out.push({k:"coop",title:"🤝 "+tr(c.t),sub:`${placeLabel(c.at)} (${roleName(it.fromRole)} 부탁)`,navId:"coop:"+it.uid,tg,here:atPlace(c.at),runHere:()=>fulfill(it.uid)});}}
  // 2) 역할 이야기(RPGX._story) 현재 걸음
  const ST=T(()=>X._story,null);if(ST&&ST.S&&ST.S.story&&ST.S.story.role===r){const st=ST.STORIES[r],sp=ST.curStep();
    if(st&&sp){const tg=!sp.talk?ST.target(sp):null;
      out.push({k:"rstory",title:`📖 ${tr(st.name)} ${ST.S.step+1}/${st.steps.length}: ${tr(sp.title)}`,sub:L("역할 이야기 다음 걸음","Next step of your role story"),tg});}}
  // 3) 직업 이야기(JobQuests) 현재 걸음
  const JQ=window.JobQuests;if(JQ&&JQ.D&&JQ.D.jobs){const st=JQ.cur(r),j=JQ.D.jobs[r];
    if(st&&j){const stg=T(()=>JobsExt.stageOf(r),0),ok=stg>=(st.st||0);
      if(ok&&st.k!=="cnt"){const tg0=JQ.place(st.at),tg=window.Peak&&Peak._ext&&Peak._ext.pickTg?Peak._ext.pickTg(tg0):tg0;
        out.push({k:"story",title:`📒 ${tr(j.n)}: ${tr(st.d)}`,sub:L("직업 이야기 다음 걸음","Next step of your job story"),navId:"jq:"+r+":"+(JQ.Z.r[r]?JQ.Z.r[r].i:0),tg});}
      else if(ok&&st.k==="cnt"){out.push({k:"story_cnt",title:`📒 ${tr(j.n)}: ${tr(st.d)}`,sub:L("직업 수첩에서 진행도 확인","Check progress in the Job Notebook"),fn:()=>JQ.open()});}}}
  // 4) 직업 단계 시험(JobsExt) 또는 시험 시작 가능
  const JX=window.JobsExt;if(JX){const trl=JX.Z.trial[r],s=JX.tStep();
    if(trl&&s){const tg0=s.k!=="cnt"&&window.Peak&&Peak._ext?T(()=>Peak._ext.tgP[s.at](),null):null;
      const tg=window.Peak&&Peak._ext&&Peak._ext.pickTg?Peak._ext.pickTg(tg0):tg0;
      out.push({k:"trial",title:`🪜 ${JX.name(r,trl.st)}: ${s.d}`,sub:L("진행 중인 단계 시험 과제","Active stage trial task"),navId:"jx:"+r+":"+trl.st+":"+trl.i,tg,fn:()=>JX.card()});}
    else{const curSt=JX.stageOf(r);if(curSt<4&&JX.can(curSt+1)){
      out.push({k:"trial_ready",title:`🪜 ${JX.name(r,curSt+1)} ${L("승급 시험 시작 가능!","Stage trial ready to start!")}`,sub:L("조건을 모두 채웠어요. 시험을 시작하세요","All conditions met! Start your trial"),fn:()=>{JX.start(curSt+1);JX.card();}});}}}
  // 5) 오늘의 직업 일과(아직 안 한 것)
  if(JX&&JX.JOB[r]&&JX.JOB[r].day){const rows=T(()=>JX.JOB[r].day(),[])||[];const todo=rows.find(x=>x[1]===false);
    if(todo){const spotAct=JX.JOB[r].act&&!P.inside?T(()=>JX.JOB[r].act(),null):null;
      out.push({k:"routine",title:`📿 ${todo[0]}`,sub:L("오늘의 직업 일과","Today's job routine"),fn:spotAct?spotAct[1]:()=>JX.day()});}}
  // 6) 진행 중인 캠퍼스 전설(Legends)
  const LG=window.Legends;if(LG&&LG.loaded&&LG.L&&LG.S){const actL=(LG.L.legends||[]).find(l=>LG.S.step[l.id]!=null&&!LG.S.done[l.id]);
    if(actL){const idx=LG.S.step[actL.id],sp=actL.steps[idx],pl=sp&&T(()=>LG.place(sp.at),null);
      if(sp)out.push({k:"legend",title:`${actL.emoji||"🌙"} ${tr(actL.name)}: ${tr(sp.title)}`,sub:L("진행 중인 캠퍼스 전설","Active campus legend"),tg:pl&&(pl.b||{c:pl.c,point:true,r:pl.r||24}),fn:()=>LG.open()});}}
  // 7) 상생 의뢰판에서 지금 신분으로 바로 할 수 있는 의뢰
  const availCoop=S.board.find(x=>!x.done&&canDo(x,r));
  if(availCoop&&!S.active){const c=defOf(availCoop.id);
    out.push({k:"coop_avail",title:`🤝 ${tr(c.t)}`,sub:`${roleIcon(availCoop.fromRole)} ${roleName(availCoop.fromRole)}의 품앗이 (${placeLabel(c.at)})`,fn:()=>{accept(availCoop.uid);}});}
  // 6) 아직 안 해 본 미니게임 추천
  const MG=window.MiniGames;if(MG&&MG.REG&&MG.REG.length){
    const unplayed=MG.REG.find(o=>!T(()=>o.best(),false));const pick=unplayed||pk(MG.REG);
    if(pick)out.push({k:"mg",title:`🎮 ${pick.icon} ${tr(pick.name)}`,sub:`${tr(pick.where)}${unplayed?" — "+L("아직 안 해 본 놀이!","New minigame to try!"):""}`,fn:()=>MG.hub()});}
  return out;}

function compass(){if(!G||!R||!R.started)return;const list=suggestions();const ro=A.roleOf();
  const rows=list.map((it,i)=>`<div class="doc" style="margin:5px 0;padding:7px 9px;border:1px solid ${i===0?"var(--amber)":"var(--line)"};border-radius:10px">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
      <div><b>${i===0?"⭐ ":""}${E(it.title)}</b><br><small class="note">${E(it.sub)}</small></div>
      <button type="button" class="${i===0?"pri":""}" data-cp="${i}">${E(it.here?L("바로 수행","Do here"):it.navId||it.tg?L("🧭 안내","🧭 Guide"):L("열기","Open"))}</button>
    </div></div>`).join("");
  G.cardOpen(L("🧭 지금 뭐 하지? (1분 나침반)","🧭 What Now? (1-Min Compass)"),`${ro.icon} ${ro.name} Lv ${R.lv}, 🤝 ${L("상생 인장","Co-op Seals")} ${S.seals}`,
    `<p class="note">${E(L("지금 내 신분과 위치에서 바로 할 수 있는 가장 재밌는 일들이에요. 1순위를 누르면 바로 길 안내와 자동 이동을 켜 줍니다.","Here are the best things to do right now for your identity and location. Pick #1 to start guidance and auto-walk immediately."))}</p>${rows||`<p>${E(L("오늘 할 일을 거의 다 마쳤어요! 자유롭게 캠퍼스를 산책해 보세요.","You've finished almost everything for today! Enjoy a free walk around campus."))}</p>`}`);
  const goItem=it=>{if(!it)return;if(it.here&&it.runHere){G.closeCard();it.runHere();return;}
    if(it.fn&&!it.navId&&!it.tg){G.closeCard();it.fn();return;}
    const Q=window.QuestNav;G.closeCard();
    if(Q){if(it.navId)T(()=>Q.track(it.navId));else if(it.tg){const c=it.tg.c||(it.tg.door&&G.NODES[it.tg.door]);if(c)T(()=>Q.trackPoint(c[0],c[1],it.title,{inside:it.tg.point?undefined:it.tg}));}
      setTimeout(()=>T(()=>Q.autoTo()),80);}};
  document.querySelectorAll("#cbody [data-cp]").forEach(b=>b.onclick=()=>goItem(list[+b.dataset.cp]));
  if(list[0])G.act("⭐ "+L("1순위 바로 출발!","Go to #1 now!"),()=>goItem(list[0]),true);
  G.act("🤝 "+L("상생 의뢰판","Co-op Board"),openBoard);
  if(window.SkillsFun)G.act("⚡ "+L("고유기 & 공명","Skills & Resonance"),()=>SkillsFun.openCard(compass));
  if(window.JobQuests)G.act("📒 "+L("직업 수첩","Job Notebook"),()=>JobQuests.open());
  G.act(L("닫기","Close"),G.closeCard);}

/* ───────── 상생 의뢰판 카드 ───────── */
function openBoard(){if(!G||!R||!R.started)return;ensureBoard();const r=role(),ro=A.roleOf();
  const bonus=Math.min(6,Math.floor(S.seals/2));
  const cards=S.board.map(it=>{const c=defOf(it.id),ok=canDo(it,r),act=S.active===it.uid,here=ok&&atPlace(c.at);
    return `<div class="doc" style="margin:5px 0;padding:7px 9px;border:1px solid ${act?"var(--amber)":"var(--line)"};border-radius:10px;opacity:${it.done?0.55:1}">
      <div><b>${roleIcon(it.fromRole)} ${E(roleName(it.fromRole))}</b>${it.mine?` <small class="note">(${E(L("내가 올림","Posted by me"))})</small>`:""} — <b>${E(tr(c.t))}</b></div>
      <small>${E(tr(c.ask))}</small><br>
      <small class="note">📍 ${E(placeLabel(c.at))} | ${E(L("수행 추천","Recommended"))}: ${c.to.slice(0,4).map(roleName).map(E).join(", ")}</small>
      <div style="margin-top:4px">${it.done?`<small>✅ ${E(L("완수됨","Completed"))}</small>`:here?`<button type="button" class="pri" data-do="${E(it.uid)}">✨ ${E(tr(c.act))}</button>`:ok?`<button type="button" class="${act?"":"pri"}" data-acc="${E(it.uid)}">${act?"🧭 "+E(L("길 안내로 이동","Guide me")):"🤝 "+E(L("수락하고 안내","Accept & Guide"))}</button>`:`<small class="note">🪪 ${E(L("지갑에서 다른 신분으로 갈아 끼우면 수행 가능","Switch identity in wallet to take this"))}</small>`}</div>
    </div>`;}).join("");
  const hist=S.log.length?`<h4 style="margin:8px 0 2px">${E(L("최근 상생 기록","Recent Co-op Log"))}</h4><ul class="note" style="margin:0;padding-left:18px">${S.log.slice(0,4).map(l=>`<li>${E(l)}</li>`).join("")}</ul>`:"";
  G.cardOpen(L("🤝 직업 상생 의뢰판","🤝 Job Co-op Board"),`🤝 ${L("상생 인장","Co-op Seals")} ${S.seals} (${L("모든 신분 경험치","All-role XP")} +${bonus}%), ${L("오늘 발행","Posted today")} ${S.dayPost}/3`,
    `<p class="note">${E(L("지금 신분으로 필요한 품앗이를 올려 두고 지갑의 다른 신분으로 갈아 끼워 직접 해결하거나, 캠퍼스 동료들의 의뢰를 해결해 보세요. 두 신분 모두 직업 숙련이 오릅니다!","Post a request from your current identity and switch to another identity in your wallet to fulfill it, or help campus peers. Both identities gain job mastery!"))}</p>${cards}${hist}`);
  document.querySelectorAll("#cbody [data-acc]").forEach(b=>b.onclick=()=>{const u=b.dataset.acc;if(!accept(u,true))return;G.closeCard();T(()=>QuestNav.autoTo("coop:"+u));});
  document.querySelectorAll("#cbody [data-do]").forEach(b=>b.onclick=()=>fulfill(b.dataset.do));
  if(S.dayPost<3)G.act(`📮 ${ro.icon} ${ro.name} ${L("품앗이 의뢰 올리기","Post Co-op Request")} (${3-S.dayPost})`,()=>{postMyRole();openBoard();},true);
  if(window.SkillsFun)G.act("⚡ "+L("고유기 & 공명","Skills & Resonance"),()=>SkillsFun.openCard(openBoard));
  G.act("🪪 "+L("신분증 지갑","ID Wallet"),()=>T(()=>RPGJobs.wallet()));
  G.act("🧭 "+L("지금 뭐 하지?","What Now?"),compass);
  G.act(L("닫기","Close"),G.closeCard,true);}

/* ───────── 현장 상호작용(건물 카드 & 바깥 E) + QuestNav ───────── */
function activeItem(){ensureBoard();if(!S.active)return null;const it=S.board.find(x=>x.uid===S.active&&!x.done);return it&&canDo(it)?it:null;}
function collect(){return JSON.parse(JSON.stringify(S));}
function apply(o){if(o&&o.v===1){S=Object.assign(fresh(),o);if(!Array.isArray(S.board))S.board=[];if(!Array.isArray(S.log))S.log=[];save();}}

/* ───────── 확장 신분 21종의 역할 이야기(RPGX._story) & 진로 전직(Peak.CAREER) 보강 ─────────
   기본 17종 외에 jobs-ext.js 신분 20종과 president까지 모든 38개 신분이 끊김 없이 📖 역할 이야기와
   🔗 이야기 공명(STORY_CHAIN), 🛤️ 진로 전직(CAREER)을 갖도록 idle-mods 시점에 등록한다. */
const EXT_CAREER=[
  {from:"clubpres",to:"staff",n:L("학생지원 행정 특채","Student Affairs Staff Hire")},
  {from:"clicker",to:"tutor",n:L("학업 튜터 위촉","Academic Tutor Appointment")},
  {from:"tutor",to:"grad",n:L("대학원 석사 진학","Graduate School Admission")},
  {from:"reporter",to:"creator",n:L("캠퍼스 미디어 독립","Campus Media Creator Launch")},
  {from:"creator",to:"alum",n:L("미디어 동문 멘토","Media Alumni Mentor")},
  {from:"menuchef",to:"cook",n:L("학식 조리실 정식 합류","Cafeteria Culinary Team")},
  {from:"cook",to:"menuchef",n:L("신메뉴 연구 책임자","Head of Menu R&D")},
  {from:"tourguide",to:"staff",n:L("홍보팀 정식 채용","PR Office Appointment")},
  {from:"visitor",to:"student",n:L("관악 새내기 입학","Gwanak Freshman Enrollment")},
  {from:"butler",to:"catphoto",n:L("고양이 기록 사진가","Campus Cat Chronicler")},
  {from:"catphoto",to:"reporter",n:L("관악당 사진기자","Gwanak Board Photojournalist")},
  {from:"librarian",to:"grad",n:L("문헌정보 대학원 진학","Library Science Grad School")},
  {from:"gardener",to:"hiker",n:L("관악산 숲길 지킴이","Gwanaksan Forest Trail Keeper")},
  {from:"yaksuman",to:"hiker",n:L("관악산 종주 산악인","Gwanaksan Ridge Mountaineer")},
  {from:"rotc",to:"alum",n:L("임관 후 동문 선배로","Commissioned Alumni Mentor")},
  {from:"busker",to:"cheer",n:L("축제 응원 무대 합류","Festival Cheer Stage Lead")},
  {from:"cheer",to:"clubpres",n:L("동아리 연합 대표 선출","Club Union President Election")},
  {from:"lostfound",to:"guard",n:L("캠퍼스 안전 지킴이 합류","Campus Safety Guard Appointment")},
  {from:"stargazer",to:"grad",n:L("천문 연구실 진학","Astronomy Lab Grad Admission")},
  {from:"monk",to:"pungsu",n:L("산맥과 지맥의 수행자","Mountain Vein Seeker")},
  {from:"pastor",to:"tutor",n:L("캠퍼스 멘토링 상담가","Campus Mentoring Counselor")}];

function regExtStories(){const ST=T(()=>X._story,null);if(!ST||!ST.STORIES||ST.STORIES.monk)return;
  const area=n=>()=>{const a=G.D.a.find(x=>x.n===n);if(!a)return null;const c=[a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];return {c,top:G.hAt(c[0],c[1])-6,label:n,point:true,r:40};};
  const hike=id=>()=>{const c=(A.HIKE||[]).find(x=>x.id===id);return c?{c:c.c,top:c.top,label:c.name,point:true,r:24}:null;};
  const dong=d=>()=>T(()=>G.BYDONG.get(String(d))||G.BYDONG.get(+d),null)||G.LIB;
  const gate=()=>({c:[G.GATE[0],G.GATE[1]],top:G.hAt(G.GATE[0],G.GATE[1])-6,label:L("정문","Main Gate"),point:true,r:34});
  const su=()=>G.SU,lib=()=>G.LIB,admin=()=>G.ADMIN,dorm=()=> (G.DORMS&&G.DORMS[0])||G.SU;
  const food=()=> (G.FOODS&&G.FOODS[0])||G.SU,lect=()=> (G.LECTS&&G.LECTS[0])||G.LIB;
  const defs={
    monk:[L("새벽 종소리와 세 잔의 차","Dawn Bell and Three Cups of Tea"),L("산사의 다인","Tea Keeper of the Hermitage"),"st_monk",175,
      L("자운암 아래 쉼터에 누군가 빈 찻잔 세 개와 쪽지를 두고 갔다. '산을 오르는 세 사람의 마음을 데워 주세요.'","Below Jaunam, someone left three empty teacups and a note: 'Please warm the hearts of three people climbing the mountain.'"),
      [{at:hike("jaun"),title:L("자운암 길목에서 첫 찻물 우려내기","Brew the first tea below Jaunam"),txt:L("솔바람 소리에 맞춰 따뜻한 찻물을 보온병에 담았다.","Listening to the pine breeze, you pour warm tea into your thermos.")},
       {at:hike("yaksu"),title:L("약수정에서 숨 고르는 등산객에게 첫 잔","Offer the first cup at Yaksujeong"),txt:L("\"허허, 산중에서 이런 귀한 차를 다 마시네.\" 등산객의 굳은 어깨가 풀린다.","\"My, what precious tea to drink on a mountain trail.\" The hiker's tense shoulders relax.")},
       {at:hike("top"),title:L("능선 꼭대기에서 바람과 함께 마지막 잔","Share the final cup with the wind on the ridge"),txt:L("구름 너머로 캠퍼스가 한눈에 내려다보인다. 세 잔의 차가 산과 사람을 하나로 이었다!","Beyond the clouds the whole campus spreads below. Three cups of tea have linked mountain and people as one!")}],
      {n:L("자운암 나무 다완","Jaunam Wooden Teacup"),fx:{STA:2,CHA:2},d:L("산사의 다인 증표. 체력 +2, 매력 +2","Keepsake of the Tea Keeper. STA +2, CHA +2")},
      "hiker","pastor","jaunam",L("옛 지도를 따라 올랐던 산길이 이제는 누군가의 마음을 데우는 찻길이 된다.","The trail you once climbed with an old map now becomes a tea path that warms others' hearts.")],
    pastor:[L("열세 번째 빈 의자","The Thirteenth Empty Chair"),L("등불의 경청자","Lantern Listener"),"st_pastor",175,
      L("학생회관 동아리방 문 앞에 '오늘 저녁, 이름 없이 이야기만 들어 줄 분을 찾습니다'라는 익명 편지가 놓여 있다.","Outside the Student Center club room lies an anonymous note: 'Looking for someone tonight who will just listen without asking my name.'"),
      [{at:su,title:L("학생회관 상담 창구에 따뜻한 차 준비","Prepare warm tea at the Student Center desk"),btn:L("익명 상담 의자 놓기","Set out the anonymous chair"),txt:L("의자를 나란히가 아니라 살짝 비스듬히 놓아 눈이 마주치지 않아도 편하게 앉도록 했다.","You angle the chairs gently so a visitor can sit comfortably without forced eye contact.")},
       {at:area("자하연"),title:L("자하연 벤치에서 편지 주인 기다리기","Wait for the letter writer by the Jahayeon bench"),txt:L("조용히 다가온 학생이 한 시간 동안 진로와 가족 이야기를 털어놓았다. 당신은 끝까지 고개를 끄덕이며 들어 주었다.","A student quietly approaches and talks for an hour about career and family. You nod and listen until the very end.")},
       {at:area("버들골"),title:L("버들골 저녁 산책으로 마음 배웅하기","Walk across Budeulgol to see them off"),txt:L("\"답을 찾은 것 같아요. 들어 주셔서 고맙습니다.\" 가벼워진 발걸음이 밤하늘 아래 멀어진다!","\"I think I found my answer. Thank you for listening.\" Lighter footsteps walk off beneath the night sky!")}],
      {n:L("따뜻한 나무 십자 책갈피","Warm Wooden Bookmark"),fx:{CHA:3,LUK:1},d:L("등불의 경청자 증표. 매력 +3, 운 +1","Keepsake of the Lantern Listener. CHA +3, LUK +1")},
      "monk","tutor","mitten_a",L("약수정에서 나눈 차 한 잔의 온기가 캠퍼스 벤치의 긴 이야기로 이어진다.","The warmth of a teacup shared at Yaksujeong flows into a long conversation on a campus bench.")],
    rotc:[L("새벽 구령과 네 개의 나침반","Dawn Cadence and Four Compasses"),L("관악의 선봉","Vanguard of Gwanak"),"st_rotc",180,
      L("야외 독도법 훈련을 앞두고 66동 교보재 상자에서 선배 기수가 남긴 훈련 나침반과 경로표가 나왔다.","Ahead of land-navigation practice, a training compass and route sheet left by an earlier class turn up in Bldg 66."),
      [{at:dong(66),title:L("66동 학군단에서 선배 기수 경로표 확인","Check the senior class route sheet at Bldg 66"),btn:L("독도법 경로표 읽기","Read navigation route sheet"),txt:L("'정문에서 버들골을 거쳐 약수정까지, 한 사람도 낙오 없이 주파할 것.'","'From the Main Gate through Budeulgol to Yaksujeong, finish with zero cadets left behind.'")},
       {at:gate,title:L("정문에서 동기들과 보폭 맞추기","Match stride with classmates at the Main Gate"),txt:L("숨이 차오르는 동기의 배낭 끈을 고쳐 매 주고 구령 박자를 맞췄다.","You adjust a winded classmate's pack strap and lock in the cadence beat.")},
       {at:hike("yaksu"),title:L("약수정 고지에서 전원 완주 경례","Full-team finish salute at Yaksujeong"),txt:L("동기 전원이 동시에 도착해 경례를 올렸다. 선배 기수의 나침반이 손안에서 반짝인다!","Every classmate arrives together and salutes. The senior class's compass gleams in your hand!")}],
      {n:L("황동 훈련 나침반","Brass Training Compass"),fx:{STA:3,CHA:1},d:L("관악의 선봉 증표. 체력 +3, 매력 +1","Keepsake of Gwanak's Vanguard. STA +3, CHA +1")},
      "guard","cheer","tiger",L("캠퍼스의 밤을 지키던 책임감이 동기들과 발을 맞추는 행군 구령으로 힘차게 울린다.","The duty that guarded campus nights rings out in a marching cadence alongside your classmates.")],
    butler:[L("비 오는 날의 급식소 지도","Rainy-Day Feeding Map"),L("아홉 꼬리의 집사","Carer of Nine Tails"),"st_butler",175,
      L("장마철을 앞두고 고양이 급식소 세 곳의 지붕이 비에 젖지 않는지 긴급 점검에 나섰다.","With the rainy season approaching, you set out on an urgent check to keep three cat feeding stations dry."),
      [{at:area("자하연"),title:L("자하연 돌담 급식소 처마 손보기","Fix the eaves at the Jahayeon feeding station"),txt:L("치즈가 우산 아래로 쏙 들어와 사료 그릇을 먼저 확인한다. 빗물이 새지 않는다!","Cheese ducks under your umbrella to inspect the bowl first. Not a drop of rain leaks in!")},
       {at:su,title:L("학생회관 뒤편 물그릇 갈아 주기","Refill the water bowl behind the Student Center"),btn:L("급식소 지붕과 물그릇 점검","Check shelter roof and water bowl"),txt:L("'사람 음식 대신 깨끗한 물을 주세요' 안내 코팅지를 새로 붙였다.","You post a fresh laminated sign: 'Please offer clean water instead of human food.'")},
       {at:area("버들골"),title:L("버들골 수풀 급식소에서 저녁 점호","Evening roll call at the Budeulgol bush station"),txt:L("까망이와 삼색이까지 모두 나와 꼬리를 세우고 인사한다. 완벽한 집사의 하루다!","Kkamang and Samsaek come out with tails high in greeting. A carer's perfect day!")}],
      {n:L("발자국 은빛 캔오프너","Pawprint Silver Can Opener"),fx:{CHA:2,LUK:2},d:L("아홉 꼬리의 집사 증표. 매력 +2, 운 +2","Keepsake of the Nine-Tails Carer. CHA +2, LUK +2")},
      "cat","catphoto","catcare",L("고양이들의 햇살 회의를 지켜봤던 마음이 비 오는 날 급식소 지붕을 손보는 손길로 이어진다.","The heart that watched the cats' sunshine council now tends their shelter roofs against the rain.")],
    librarian:[L("청구기호 000번의 비밀 서가","Secret Shelf of Call Number 000"),L("서가 수호자","Guardian of the Stacks"),"st_librarian",180,
      L("반납함 맨 아래에서 30년 전 대출 카드가 끼인 고서 한 권이 나왔다. 청구기호는 규장각과 중앙도서관을 동시에 가리킨다.","At the bottom of the return bin lies an old volume with a 30-year-old checkout card pointing to both Kyujanggak and the Central Library."),
      [{at:lib,title:L("중앙도서관 보존 서고 목록 대조","Cross-check the Central Library reserve catalog"),btn:L("옛 대출 카드 장부 찾기","Look up old checkout ledger"),txt:L("장부 끝에 '규장각 고문헌 전시에 대여한 뒤 서문 필사본이 따로 보관됨'이라 적혀 있다.","A note in the ledger reads: 'After loan to the Kyujanggak exhibition, the transcribed preface was stored separately.'")},
       {at:dong(103),title:L("규장각 수장고에서 서문 필사본 확인","Verify the preface transcript at Kyujanggak"),btn:L("고문헌 서문 대조","Compare rare book preface"),txt:L("빠졌던 서문 한 장이 고서와 정확히 맞물린다! 학술적 가치가 큰 판본이었다.","The missing preface page matches the old volume to the letter! It turns out to be a rare edition.")},
       {at:lib,title:L("중앙도서관 특별 전시 서가에 등재","Register the volume on the Central Library special display"),btn:L("특별 서가 등재 완료","Complete special shelf registration"),txt:L("30년 만의 반납 도장을 찍자 서가 사이에 은은한 종이 향기가 번진다!","As you stamp the 30-year return, the gentle scent of old paper fills the stacks!")}],
      {n:L("황동 분류표 돋보기","Brass Catalog Loupe"),fx:{INT:3,LUK:1},d:L("서가 수호자 증표. 지능 +3, 운 +1","Keepsake of the Stack Guardian. INT +3, LUK +1")},
      "gosi","tutor","rainbow",L("열람실 창가에서 버티던 시간들이 이제는 서가 전체의 길을 밝히는 사서의 눈이 되었다.","The hours spent persevering by the reading-room window now shine as a librarian's guiding eye.")],
    squirrel:[L("겨울 나기 황금 도토리 지도","Winter Map of the Golden Acorn"),L("능선의 도토리 대장","Acorn Captain of the Ridge"),"st_squirrel",175,
      L("찬 바람이 불기 전, 관악산에서 가장 크고 단단한 도토리 세 알을 세 곳의 비밀 굴에 나누어 숨겨야 한다.","Before the cold wind blows, you must hide the three biggest, sturdiest acorns of Gwanaksan across three secret caches."),
      [{at:hike("jaun"),title:L("자운암 참나무 아래에서 첫 도토리 묻기","Bury the first acorn under the Jaunam oak"),txt:L("낙엽을 세 겹 덮고 작은 솔방울로 나만의 표식을 남겼다.","You cover it with three layers of leaves and mark it with a tiny pinecone.")},
       {at:hike("yaksu"),title:L("약수정 바위 틈 저장 굴 점검","Check the rock-crevice cache at Yaksujeong"),txt:L("등산객이 내민 짭짤한 과자는 도리도리 거절하고, 바위 뒤 비밀 굴에 도토리를 채웠다.","Shaking your head at a hiker's salty snack, you tuck acorns into the crevice behind the rock.")},
       {at:area("버들골"),title:L("버들골 느티나무 뿌리 굴에 마지막 갈무리","Tuck the last stash by the Budeulgol zelkova roots"),txt:L("세 곳의 겨울 창고가 모두 찼다! 봄이 오면 새싹도 몇 그루 자라날 것이다.","All three winter pantries are full! Come spring, a few new sprouts will grow too.")}],
      {n:L("솔방울 도토리 주머니","Pinecone Acorn Pouch"),fx:{LUK:3,STA:1},d:L("능선의 도토리 대장 증표. 운 +3, 체력 +1","Keepsake of the Acorn Captain. LUK +3, STA +1")},
      "duck","gardener","tiger",L("자하연 물가의 평화를 보았던 눈으로 이제 관악산 숲그늘에 겨울 도토리를 갈무리한다.","With eyes that saw peace by Jahayeon's water, you now store winter acorns in the forest shade.")],
    creator:[L("조회수보다 오래 남는 한 편","One Video That Outlasts the Views"),L("관악 다큐 감독","Gwanak Documentary Director"),"st_creator",175,
      L("자극적인 제목 대신 '관악의 새벽과 저녁을 지키는 사람들'을 담은 3분 다큐멘터리를 찍기로 했다.","Instead of clickbait, you decide to film a 3-minute mini-documentary on the people who keep Gwanak's dawn and dusk running."),
      [{at:gate,title:L("정문에서 첫차와 등교 풍경 오프닝 촬영","Film the first bus and morning commute at the Main Gate"),txt:L("카메라에 찍히는 분들께 먼저 양해를 구하자 다들 환하게 손을 흔들어 주었다.","Asking permission first brings bright waves from everyone on camera.")},
       {at:area("자하연"),title:L("자하연 노을과 버스킹 현장 담기","Capture sunset and busking by Jahayeon"),txt:L("물결에 비친 노을빛과 기타 소리가 편집 없이도 한 편의 영화 같다.","Sunset ripples on the pond and guitar chords feel like a movie even before editing.")},
       {at:su,title:L("학생회관에서 자막 넣고 첫 공개","Add captions and premiere at the Student Center"),btn:L("다큐 영상 렌더링 및 업로드","Render and upload documentary"),txt:L("댓글 창이 '우리 학교가 이렇게 따뜻한 곳이었네요'라는 인사로 가득 찼다!","The comments fill with warm notes: 'I never realized our campus was this kind!'")}],
      {n:L("미니 짐벌 마이크 배지","Mini Gimbal Mic Pin"),fx:{CHA:3,LUK:1},d:L("관악 다큐 감독 증표. 매력 +3, 운 +1","Keepsake of the Documentary Director. CHA +3, LUK +1")},
      "reporter","busker","robo_duck",L("수첩에 한 줄 한 줄 적던 취재 정신이 이제는 화면 속 따뜻한 다큐멘터리로 살아난다.","The reporting spirit you once wrote line by line now comes alive on screen.")],
    clicker:[L("0.1초의 정정 기간 기적","Miracle of the 0.1-Second Add/Drop"),L("서버 시계의 지배자","Master of the Server Clock"),"st_clicker",175,
      L("졸업 학점이 걸린 필수 교양에 빈자리가 단 한 자리 났다. 매크로 없이 정정 기간 아침 9시 정각의 승부가 시작된다.","A single seat opens in a required course needed for graduation. Fair and by hand, the 9:00 AM add/drop showdown begins."),
      [{at:lib,title:L("중앙도서관 정보검색실에서 서버 시계 동기화","Sync with the server clock in the Central Library computer room"),btn:L("모의 클릭 영점 조절","Calibrate mock-click timing"),txt:L("핑 4ms. 호흡을 가다듬고 장바구니 첫 칸에 손끝을 올렸다.","Ping 4ms. Steadying your breath, you rest your fingertips over the first cart slot.")},
       {at:su,title:L("학생회관에서 새내기 세 명 시간표 구출","Rescue three freshmen's timetables at the Student Center"),btn:L("공강 시간표 조합 맞추기","Assemble a free-day timetable"),txt:L("연강 동선까지 고려해 도보 5분 안쪽 강의실로만 황금 시간표를 짜 주었다!","Factoring in walking routes, you craft a golden timetable with every class within a 5-minute walk!")},
       {at:lect,title:L("강의동 첫 수업에 당당히 입실","Walk proudly into the first lecture"),btn:L("출석부 이름 확인","Confirm name on the roll"),txt:L("출석부 맨 마지막 줄에 내 이름이 선명하다. 정정 당당한 손가락의 승리다!","Your name sits crisp and clear on the bottom line of the roll. A victory for fair fingers!")}],
      {n:L("황금 스위치 키링","Gold Switch Keyring"),fx:{LUK:3,INT:1},d:L("서버 시계의 지배자 증표. 운 +3, 지능 +1","Keepsake of the Server Clock Master. LUK +3, INT +1")},
      "student","tutor","labnote_a",L("첫 학기 열람실 자리를 잡던 설렘이 이제는 0.1초를 다투는 수강신청의 달인으로 성장했다.","The freshman excitement of grabbing a library seat has grown into 0.1-second registration mastery.")],
    clubpres:[L("사십 개 동아리의 한마음 밤","Night of Forty Clubs in Harmony"),L("관악 연합의 기수","Standard-Bearer of the Club Union"),"st_clubpres",180,
      L("동아리 박람회 전날, 천막 배정표가 바람에 날아가 버렸다. 마흔 개 동아리가 모두 만족할 새 배치도를 오늘 안에 완성해야 한다.","The day before the club fair, the tent layout blew away. You must finish a new map that satisfies all forty clubs before nightfall."),
      [{at:su,title:L("학생회관 회의실에서 소음과 동선별 배치도 그리기","Draw a noise-and-flow booth map at the Student Center"),btn:L("연합 배치도 재작성","Redraw union booth map"),txt:L("공연 동아리는 광장 양끝에, 전시와 상담 동아리는 나무 그늘에 배치해 간섭을 없앴다.","Placing performance clubs at the plaza ends and exhibition booths in the shade removes all sound clash.")},
       {at:area("버들골"),title:L("버들골 잔디에 분필로 부스 번호 표시","Mark booth numbers in chalk on the Budeulgol lawn"),txt:L("동아리 대표들이 나와 함께 줄자를 잡아 주었다. 갈등 대신 웃음소리가 번진다.","Club reps come out to hold the tape measure with you. Laughter replaces tension.")},
       {at:admin,title:L("행정관에 안전 점검표 제출하고 개막 선언","File the safety checklist at the Admin Building and open the fair"),btn:L("박람회 안전 확인서 제출","Submit fair safety confirmation"),txt:L("마흔 개 천막에 일제히 불이 켜진다. 역사상 가장 평화로운 동아리 박람회다!","Lights come on across all forty tents at once. The most peaceful club fair in campus history!")}],
      {n:L("연합회 황금 의사봉 배지","Union Golden Gavel Pin"),fx:{CHA:3,STA:1},d:L("관악 연합의 기수 증표. 매력 +3, 체력 +1","Keepsake of the Union Standard-Bearer. CHA +3, STA +1")},
      "cheer","staff","couple_return",L("응원 무대에서 모았던 함성이 이제 마흔 개 동아리를 하나로 묶는 리더십이 된다.","The roar gathered on the cheer stage now becomes leadership uniting forty clubs.")],
    gardener:[L("사계절이 피어나는 숨은 화단","Hidden Flowerbed of Four Seasons"),L("관악의 초록 손","Green Thumb of Gwanak"),"st_gardener",175,
      L("농생대 온실 구석에서 계절마다 다른 색으로 피어난다는 토종 야생화 씨앗 세 봉지를 발견했다.","In a corner of the CALS greenhouse, you find three packets of native wildflower seeds that bloom across the seasons."),
      [{at:dong(200),title:L("농생대(200동) 온실에서 모종 흙 배합","Mix seedling soil at the CALS (Bldg 200) greenhouse"),btn:L("야생화 모종 판 준비","Prepare wildflower seedling tray"),txt:L("관악산 낙엽 부엽토를 섞어 뿌리가 숨 쉬기 좋은 흙을 만들었다.","Mixing Gwanaksan leaf mold creates airy soil where roots can breathe.")},
       {at:area("자하연"),title:L("자하연 돌담 그늘에 봄과 여름 모종 심기","Plant spring and summer seedlings by the Jahayeon wall"),txt:L("물가 습기를 좋아하는 꽃들이 자리를 잡자 오리 가족이 구경하러 다가온다.","As water-loving flowers settle in, the duck family waddles over to watch.")},
       {at:area("버들골"),title:L("버들골 산책로 옆에 가을 들꽃 씨앗 뿌리기","Sow autumn wildflower seeds beside the Budeulgol path"),txt:L("'밟지 말고 눈으로 인사해 주세요' 작은 나무 팻말을 꽂았다. 캠퍼스가 한결 싱그럽다!","You plant a small wooden sign: 'Greet with your eyes, not your shoes.' The campus feels fresher already!")}],
      {n:L("온실 황동 모종삽","Greenhouse Brass Trowel"),fx:{STA:2,LUK:2},d:L("관악의 초록 손 증표. 체력 +2, 운 +2","Keepsake of the Green Thumb. STA +2, LUK +2")},
      "squirrel","yaksuman","rainbow",L("숲속 다람쥐가 묻어 둔 도토리처럼, 당신이 심은 작은 모종들이 캠퍼스 사계절을 수놓는다.","Like acorns cached by a forest squirrel, your seedlingsembroider the four seasons of campus.")],
    catphoto:[L("플래시 없는 아홉 장의 초상","Nine Portraits Without a Flash"),L("고양이 눈높이 작가","Cat's-Eye Photographer"),"st_catphoto",175,
      L("미술관 작은 복도에서 '캠퍼스의 작은 이웃들' 사진전이 열린다. 고양이들이 가장 편안해하는 순간 세 장을 담아야 한다.","A 'Small Neighbors of Campus' photo exhibit opens in the Museum corridor. Capture three moments when the cats are completely at ease."),
      [{at:area("자하연"),title:L("자하연에서 하품하는 치즈 망원 촬영","Telephoto shot of Cheese yawning at Jahayeon"),txt:L("십 미터 밖에서 셔터 소리를 죽이고 찍었다. 수염 끝의 햇살까지 선명하다.","Ten meters back with a silent shutter—even the sunlight on its whiskers is sharp.")},
       {at:area("버들골"),title:L("버들골 나무 그늘에서 그루밍하는 까망 촬영","Snap Kkamang grooming in the Budeulgol shade"),txt:L("기다린 지 이십 분 만에 까망이가 앞발로 세수를 시작했다. 최고의 한 컷!","After twenty minutes of quiet waiting, Kkamang washes its face with a paw. The shot of the day!")},
       {at:dong(151),title:L("미술관(151동) 복도에 엽서와 사진 걸기","Hang photos and postcards in the Museum (Bldg 151) corridor"),btn:L("사진전 액자 걸기","Hang photo exhibition frames"),txt:L("액자 아래 '눈으로만 예뻐해 주세요' 문구를 적었다. 관람객들이 미소 짓는다!","Beneath the frames you write: 'Please love them with your eyes.' Visitors smile as they pass!")}],
      {n:L("무음 셔터 스트랩","Silent-Shutter Camera Strap"),fx:{LUK:2,CHA:2},d:L("고양이 눈높이 작가 증표. 운 +2, 매력 +2","Keepsake of the Cat's-Eye Photographer. LUK +2, CHA +2")},
      "butler","reporter","catcare",L("매일 급식소를 돌며 쌓은 믿음 덕분에, 렌즈 속 고양이들이 가장 편안한 얼굴을 보여 준다.","Thanks to trust built on daily feeding rounds, the cats show their most relaxed faces to your lens.")],
    stargazer:[L("관악 능선에 내린 샤자리","Constellation Sha Over Gwanak Ridge"),L("밤하늘 기록자","Chronicler of the Night Sky"),"st_stargazer",180,
      L("천문대 옛 관측 일지에 '일 년에 몇 번, 구름이 걷힌 밤에만 정문과 능선을 잇는 별자리가 한눈에 보인다'는 기록이 있다.","An old Observatory log notes: 'On clear nights a few times a year, a constellation linking the Main Gate and the ridge appears in full.'"),
      [{at:dong(46),title:L("천문대(46동)에서 황동 망원경 초점 맞추기","Focus the brass telescope at the Observatory (Bldg 46)"),btn:L("관측 일지와 성도 대조","Compare observation log and star chart"),txt:L("적경과 적위를 맞추자 관악산 능선 위로 밝은 별 네 개가 마름모를 그린다.","Aligning the coordinates reveals four bright stars forming a diamond above the Gwanaksan ridge.")},
       {at:area("버들골"),title:L("버들골 잔디에서 지나가는 학생들과 별 보기","Share the night sky with passing students on Budeulgol"),txt:L("\"저기 밝은 별이 목성이에요!\" 망원경을 들여다본 학생들이 탄성을 지른다.","\"That bright one is Jupiter!\" Students peeking through the eyepiece gasp in delight.")},
       {at:hike("top"),title:L("능선 꼭대기에서 유성우 성도 완성","Complete the meteor-shower chart at the ridge top"),txt:L("불빛 하나 없는 능선 위, 별똥별 두 개가 성도 한가운데를 가로질렀다!","High on the dark ridge, two shooting stars streak right across the center of your chart!")}],
      {n:L("야광 황동 성도판","Luminous Brass Planisphere"),fx:{INT:2,LUK:2},d:L("밤하늘 기록자 증표. 지능 +2, 운 +2","Keepsake of the Night Sky Chronicler. INT +2, LUK +2")},
      "pungsu","grad","fire",L("땅의 다섯 지맥을 읽던 눈을 하늘로 들어 올려, 이제 관악 능선 위의 별길을 잇는다.","Raising eyes that once read the five veins of the earth, you now trace the star paths above Gwanak.")],
    menuchef:[L("모두가 웃는 수요일의 특식","Wednesday Special That Makes Everyone Smile"),L("관악 미식 연구가","Gwanak Culinary Researcher"),"st_menuchef",175,
      L("시험 기간에 지친 학생들을 위해 3천 원대 예산으로 든든하고 특별한 새 메뉴를 개발하기로 했다.","To cheer up students worn out by exams, you set out to create a hearty new special on a 3,000-won budget."),
      [{at:su,title:L("학생회관 식당 앞에서 선호 메뉴 설문","Survey favorite dishes outside the Student Center cafeteria"),btn:L("희망 메뉴 투표판 세우기","Set up menu voting board"),txt:L("'따뜻한 국물'과 '바삭한 토핑'이 나란히 1, 2위를 차지했다. 둘을 합쳐 보자!","'Warm broth' and 'crispy topping' take first and second place. Time to combine them!")},
       {at:dong(920),title:L("관악사후생관(920동) 조리실에서 배합 시험","Test recipes in the Gwanaksa Dining (Bldg 920) kitchen"),btn:L("특식 양념 배합 시험","Run special sauce test"),txt:L("세 번째 배합에서 감칠맛이 딱 맞았다. 조리원님들도 고개를 끄덕이신다.","On the third batch the umami hits the mark. Even the veteran cooks nod in approval.")},
       {at:food,title:L("식당 배식대에서 첫 특식 선보이기","Serve the new special at the cafeteria counter"),btn:L("수요일 특식 첫 배식","Serve the Wednesday special"),txt:L("잔반통이 텅 비었다! 퇴식구 칠판에 '오늘 메뉴 고정해 주세요!' 포스트잇이 가득 붙었다.","The return bin is completely empty! Sticky notes on the exit board beg: 'Please make today's menu permanent!'")}],
      {n:L("은빛 계량스푼 목걸이","Silver Measuring-Spoon Pendant"),fx:{STA:2,CHA:2},d:L("관악 미식 연구가 증표. 체력 +2, 매력 +2","Keepsake of the Culinary Researcher. STA +2, CHA +2")},
      "cook","clubpres","cheonwon",L("새벽 육수를 끓이던 정성이 이제는 학생들의 목소리를 담은 신메뉴 레시피로 피어난다.","The care that simmered dawn broth now blossoms into a new recipe shaped by students' voices.")],
    tourguide:[L("비 오는 날에도 빛나는 캠퍼스 투어","A Campus Tour That Shines Even in the Rain"),L("관악의 첫인상","First Impression of Gwanak"),"st_tourguide",175,
      L("멀리서 온 고등학생 견학단 서른 명이 정문에 도착했는데 갑자기 소나기가 내리기 시작했다. 실내와 처마를 잇는 새 코스가 필요하다!","Thirty visiting high schoolers arrive at the Main Gate just as a sudden shower starts. You need a rain-proof route linking eaves and halls!"),
      [{at:gate,title:L("정문에서 우산 나누고 '샤' 조형물 이야기 들려주기","Share umbrellas and tell the 'Sha' story at the Main Gate"),txt:L("열쇠 모양 조형물에 담긴 뜻을 설명하자 빗소리 속에서도 눈들이 반짝인다.","As you explain the key-shaped monument's meaning, thirty pairs of eyes sparkle even in the rain.")},
       {at:dong(103),title:L("규장각 처마 아래에서 옛 책 이야기","Tell rare-book stories beneath the Kyujanggak eaves"),btn:L("규장각 전시 해설","Give Kyujanggak tour talk"),txt:L("비 내리는 기와지붕 풍경 덕분에 오히려 운치 있는 투어가 되었다.","Rain dripping off the tiled roof makes the tour even more atmospheric.")},
       {at:area("자하연"),title:L("비 갠 자하연에서 무지개 기념 촬영","Take a rainbow group photo at Jahayeon after the rain"),txt:L("\"꼭 후배로 다시 올게요!\" 서른 명의 함성이 연못 위로 울려 퍼진다!","\"We'll come back as your juniors for sure!\" Thirty voices ring out across the pond!")}],
      {n:L("황금 메가폰 브로치","Golden Megaphone Brooch"),fx:{CHA:3,STA:1},d:L("관악의 첫인상 증표. 매력 +3, 체력 +1","Keepsake of Gwanak's First Impression. CHA +3, STA +1")},
      "visitor","exchange","sem_visitor",L("예비 학번을 적어가던 견학생의 설렘을 알기에, 오늘 정문에서 맞는 손님 한 명 한 명이 소중하다.","Knowing the thrill of a visitor writing a future class year, every guest you greet at the gate feels precious.")],
    tutor:[L("포기 직전 노트의 빨간 별표","Red Star on a Nearly Abandoned Notebook"),L("깨달음의 길잡이","Guide to Understanding"),"st_tutor",175,
      L("기초 과목 재수강을 고민하는 새내기가 빈 노트만 들고 튜터링 창구를 찾아왔다. 개념 세 개만 함께 깨우치면 눈이 트일 것이다.","A freshman worried about retaking a core course comes to tutoring with a nearly blank notebook. Mastering three key concepts together will open the way."),
      [{at:lib,title:L("중앙도서관 그룹스터디룸에서 첫 개념 그림으로 풀기","Sketch the first concept in a Central Library study room"),btn:L("개념 도식 그려 주기","Draw concept diagram"),txt:L("수식 대신 그림으로 설명하자 학생의 입에서 처음으로 \"아!\" 소리가 나왔다.","Explaining with a diagram instead of raw formulas brings out the student's very first \"Aha!\"")},
       {at:lect,title:L("강의동 빈 칠판에서 학생이 직접 풀어 보기","Let the student solve a problem on an empty lecture board"),btn:L("칠판 풀이 코칭","Coach chalkboard solution"),txt:L("분필을 쥔 손이 멈추지 않고 끝까지 식을 전개했다. 스스로 해낸 첫 문제다!","Chalk in hand, the student works the equation all the way to the end without stopping!")},
       {at:su,title:L("학생회관에서 시험 결과 듣고 축하 커피","Hear the exam results over celebratory coffee at the Student Center"),btn:L("시험지 빨간 별표 확인","Check red star on exam paper"),txt:L("\"B+ 받았어요! 포기 안 하길 정말 잘했어요!\" 튜터 노트에 기분 좋은 별표 하나가 더 늘었다.","\"I got a B+! I'm so glad I didn't give up!\" Another bright star joins your tutor notebook.")}],
      {n:L("은빛 분필 홀더","Silver Chalk Holder"),fx:{INT:2,CHA:2},d:L("깨달음의 길잡이 증표. 지능 +2, 매력 +2","Keepsake of the Understanding Guide. INT +2, CHA +2")},
      "clicker","prof","anon_scholarship",L("시간표를 짜 주며 시작된 다정한 조언이 이제는 한 사람의 학업과 자신감을 일으켜 세운다.","Kind advice that began with timetable planning now lifts up a student's confidence and studies.")],
    reporter:[L("사라진 게시판의 마지막 호외","Last Extra of the Vanished Bulletin Board"),L("관악의 펜 끝","Pen Point of Gwanak"),"st_reporter",180,
      L("학생회관 리모델링 창고에서 20년 전 학보사 호외 묶음이 나왔다. 당시 미완성으로 남은 '캠퍼스를 지키는 숨은 손길' 특집을 오늘 완성하기로 했다.","In a Student Center storage room turns up a bundle of 20-year-old campus paper extras. You decide to finish its incomplete special on 'Hidden Hands That Keep the Campus Running.'"),
      [{at:su,title:L("학생회관 학보사 방에서 옛 호외 스크랩 정리","Organize the old extra clippings in the Student Center press room"),btn:L("미완성 특집 원고 확인","Review unfinished special draft"),txt:L("새벽 조리실, 정문 초소, 도서관 서고 세 곳의 이야기가 마지막 문단만 비어 있다.","Stories on the dawn kitchen, Main Gate post, and library stacks each lack only their final paragraph.")},
       {at:gate,title:L("정문과 순환도로 현장에서 오늘의 목소리 취재","Interview today's voices at the Main Gate and loop road"),txt:L("이십 년이 흘러도 새벽을 여는 분들의 자부심은 똑같다. 수첩이 금방 채워졌다.","Twenty years on, the pride of those who open the dawn remains unchanged. Your notebook fills fast.")},
       {at:admin,title:L("행정관 앞 게시판과 관악당 1면에 특집호 발행","Publish the special issue on the Admin board and Gwanak Board front page"),btn:L("특집 호외 발행하기","Publish special extra"),txt:L("게시판 앞에 사람들이 모여 읽고 또 읽는다. 기록은 세대를 넘어 캠퍼스를 잇는다!","Crowds gather by the board to read and reread. Good reporting links generations across campus!")}],
      {n:L("만년필 프레스 배지","Fountain-Pen Press Badge"),fx:{INT:2,CHA:2},d:L("관악의 펜 끝 증표. 지능 +2, 매력 +2","Keepsake of Gwanak's Pen. INT +2, CHA +2")},
      "catphoto","creator","dorazi_love",L("사진 한 장으로 전하던 따뜻한 시선이 이제는 캠퍼스의 역사를 기록하는 1면 기사가 된다.","The warm gaze once shared through a single photo now becomes a front-page story recording campus history.")],
    cheer:[L("비에 젖지 않는 노천강당의 함성","The Amphitheater Roar That Rain Cannot Dampen"),L("함성의 지휘자","Conductor of the Roar"),"st_cheer",175,
      L("가을 정기 응원전을 하루 앞두고 음향 장비 하나가 고장 났다. 육성과 북소리만으로도 객석 끝까지 닿는 응원 대형을 만들어야 한다!","One day before the autumn cheer rally, a speaker fails. You must build a formation whose live voices and drums reach the very top row!"),
      [{at:area("버들골"),title:L("버들골 잔디에서 육성 공명 대형 연습","Practice live-voice resonance formation on Budeulgol"),txt:L("대형을 부채꼴로 넓히자 마이크 없이도 구령 소리가 산자락까지 또렷하게 울린다.","Fanning the formation wide sends your live chant ringing clear to the foothills without a mic.")},
       {at:dong(71),title:L("체육관(71동)에서 응원 북과 구호 박자 맞추기","Lock in drum and chant beats at the Gymnasium (Bldg 71)"),btn:L("응원 북 합주 리허설","Rehearse cheer drum ensemble"),txt:L("둥, 둥, 짝! 북소리에 맞춰 단원들의 동작이 한 사람처럼 맞아떨어진다.","Boom, boom, clap! Every squad member locks into the drumbeat as one.")},
       {at:su,title:L("학생회관 앞 광장에서 전야제 합동 응원","Lead the eve-of-festival joint cheer on the Student Center plaza"),btn:L("전야제 첫 구호 외치기","Call the opening chant"),txt:L("지나가던 학생 수백 명이 발걸음을 멈추고 함께 어깨동무를 했다. 관악이 하나로 뛰는 밤이다!","Hundreds of passing students stop to link arms and sing along. Tonight Gwanak beats as one heart!")}],
      {n:L("금빛 응원 단장 호루라기","Golden Cheer Captain Whistle"),fx:{CHA:2,STA:2},d:L("함성의 지휘자 증표. 매력 +2, 체력 +2","Keepsake of the Roar Conductor. CHA +2, STA +2")},
      "busker","clubpres","oldestball",L("자하연 물가에서 시작된 작은 선율이 이제 수백 명의 어깨동무를 이끄는 큰 함성이 된다.","A small melody begun by Jahayeon's water now swells into a mighty cheer uniting hundreds.")],
    lostfound:[L("이름 없는 우산과 세 개의 꼬리표","The Nameless Umbrella and Three Tags"),L("기억을 찾아주는 사람","Keeper of Found Memories"),"st_lostfound",175,
      L("분실물 보관함에 1년째 주인을 못 찾은 낡은 필통, 수첩, 열쇠고리가 있다. 단서를 조합해 오늘 꼭 주인 품으로 돌려주기로 했다.","In the lost-and-found sit a pencil case, notebook, and keyring unclaimed for a year. Today you piece together the clues to return all three."),
      [{at:su,title:L("학생회관 보관함에서 세 물건의 공통 단서 찾기","Find the shared clue among the three items at the Student Center"),btn:L("분실물 단서 카드 정리","Sort lost-item clue cards"),txt:L("세 물건 모두 안쪽에 작은 별 모양 스탬프와 '도서관 3층'이라는 연필 자국이 남아 있다!","All three items bear a tiny star stamp inside along with a penciled note: 'Library 3rd floor'!")},
       {at:lib,title:L("중앙도서관 열람실 게시판에 단서 공고 붙이기","Post the clue notice on the Central Library reading-room board"),btn:L("주인 찾는 공고 붙이기","Pin owner-search notice"),txt:L("공고를 붙이자마자 옆자리 고시생이 눈을 동그랗게 뜬다. \"어? 저 별 도장 제 동생 거예요!\"","No sooner do you pin the notice than an examinee gasps: \"Wait—that star stamp belongs to my sibling!\"" )},
       {at:area("버들골"),title:L("버들골 벤치에서 주인에게 세 물건 전달","Hand over all three items to their owner on a Budeulgol bench"),txt:L("\"입학 첫날 잃어버렸던 건데... 정말 고맙습니다!\" 보관함의 가장 오래된 빈칸이 미소로 채워졌다.","\"I lost these on my very first day as a freshman... thank you so much!\" The oldest shelf in storage is finally clear.")}],
      {n:L("황동 분실물 보관 열쇠","Brass Lost-and-Found Key"),fx:{LUK:2,CHA:2},d:L("기억을 찾아주는 사람 증표. 운 +2, 매력 +2","Keepsake of the Memory Keeper. LUK +2, CHA +2")},
      "rider","guard","mitten_b",L("캠퍼스 구석구석을 달리던 눈썰미로 이제는 주인을 잃은 소중한 기억까지 제자리에 돌려놓는다.","With eyes sharpened on every campus road, you now return lost memories to where they belong.")],
    busker:[L("노을빛 네 줄의 앙코르","Four-Chord Encore at Sunset"),L("자하연의 음유시인","Troubadour of Jahayeon"),"st_busker",175,
      L("학기가 끝나기 전, 캠퍼스 세 곳의 소리를 채집해 누구나 따라 부를 수 있는 '관악의 저녁 노래'를 완성하기로 했다.","Before the semester ends, you set out to gather sounds from three campus spots and compose an 'Evening Song of Gwanak' everyone can hum."),
      [{at:area("자하연"),title:L("자하연 물가에서 첫 코드와 물소리 맞추기","Match your opening chord to the water at Jahayeon"),txt:L("연못 물결과 오리들의 꽥 소리가 인트로 리듬이 되어 준다.","Ripples on the pond and a duck's gentle quack become your intro rhythm.")},
       {at:area("버들골"),title:L("버들골 바람 속에서 후렴구 버스킹","Busk the chorus in the Budeulgol breeze"),txt:L("잔디에 앉아 있던 학생들이 두 번째 후렴부터 손뼉으로 박자를 맞춰 주었다!","Students sitting on the grass clap along in time by the second repeat of the chorus!")},
       {at:dong(73),title:L("문화관(73동) 앞에서 저녁 합창 피날레","Evening sing-along finale outside the Culture Center (Bldg 73)"),btn:L("앙코르 마지막 코드 연주","Play the final encore chord"),txt:L("마지막 화음이 끝나자 밤공기 속에 따뜻한 박수가 길게 이어진다!","As the last chord fades, warm applause lingers in the evening air!")}],
      {n:L("자개 기타 피크 펜던트","Mother-of-Pearl Pick Pendant"),fx:{CHA:3,LUK:1},d:L("자하연의 음유시인 증표. 매력 +3, 운 +1","Keepsake of the Jahayeon Troubadour. CHA +3, LUK +1")},
      "creator","cheer","robo_duck",L("카메라에 담던 노을빛 풍경이 이제 네 개의 코드와 사람들의 합창으로 캠퍼스에 울려 퍼진다.","The sunset scenes once captured on camera now echo across campus in four chords and a chorus.")],
    yaksuman:[L("새벽 첫 바가지의 약속","Promise of the First Dawn Dipper"),L("약수정의 큰어른","Elder of Yaksujeong"),"st_yaksuman",175,
      L("가뭄이 길어지는데도 약수정 물줄기가 마르지 않는 비밀을 묻는 젊은 등산객에게 산의 물길을 함께 보여 주기로 했다.","When a young hiker asks why Yaksujeong never runs dry even in a dry spell, you invite them along to see how the mountain's water is tended."),
      [{at:hike("yaksu"),title:L("약수정 물받이 돌과 낙엽 거름망 손질","Clean the stone spout and leaf screen at Yaksujeong"),txt:L("바위 틈에 낀 솔잎을 걷어내자 물줄기가 한결 맑고 시원하게 쏟아진다.","Clearing pine needles from the rock cleft lets the spring run clearer and cooler than ever.")},
       {at:hike("jaun"),title:L("자운암 위쪽 샘터 물길 돌탑 보수","Mend the stone cairn along the upper spring path by Jaunam"),txt:L("빗물이 흙을 쓸어내리지 않도록 돌을 고여 두는 것이 수십 년 된 약수터의 비결이다.","wedging stones so rain won't wash the soil away is the decades-old secret of the spring.")},
       {at:hike("yaksu"),title:L("약수정으로 돌아와 등산객들과 시원한 한 바가지","Return to Yaksujeong and share a cool dipper with hikers"),txt:L("\"어르신 덕에 산이 살아 있네요!\" 시원한 물 한 모금에 모두의 이마에서 땀이 식는다!","\"The mountain stays alive thanks to you, elder!\" A single cool sip refreshes every brow!")}],
      {n:L("산수유 나무 약수 표주박","Cornelian-Wood Spring Gourd"),fx:{STA:3,LUK:1},d:L("약수정의 큰어른 증표. 체력 +3, 운 +1","Keepsake of the Yaksujeong Elder. STA +3, LUK +1")},
      "gardener","hiker","tiger",L("화단의 작은 새싹에 물을 주던 손길이 이제 관악산 약수정의 맑은 물줄기를 지킨다.","The hands that watered young garden sprouts now guard the clear spring of Yaksujeong.")],
    president:[L("책상 밖으로 나온 결재판","The Clipboard That Stepped Outside"),L("관악의 큰 어른","Grand Steward of Gwanak"),"st_president",190,
      L("행정관 집무실에만 머물지 않고, 정문부터 도서관과 버들골까지 직접 걸으며 오늘 캠퍼스에 가장 필요한 세 가지를 결재하기로 했다.","Instead of staying in the office, you walk from the Main Gate to the Library and Budeulgol to approve three things the campus needs most on site."),
      [{at:admin,title:L("행정관 집무실에서 현장 결재판 챙기기","Pick up the on-site approval clipboard at the Admin Building"),btn:L("현장 순시 결재판 들기","Take the on-site clipboard"),txt:L("첫 번째 현안은 학생회관 아침 식단, 두 번째는 도서관 야간 열람실 환경이다.","First on the docket is Student Center breakfast support; second is the Library night reading rooms.")},
       {at:su,title:L("학생회관 식당에서 아침 배식 현장 결재","Approve morning dining support on site at the Student Center"),btn:L("천원의 아침 지원 서명","Sign 1,000-won breakfast support"),txt:L("조리원님들과 학생들의 박수 속에 그 자리에서 지원 확대안에 서명했다!","To applause from cooks and students alike, you sign the expanded support right on the spot!")},
       {at:lib,title:L("중앙도서관 앞에서 열린 캠퍼스 선언","Deliver the Open Campus pledge outside the Central Library"),btn:L("열린 캠퍼스 헌장 낭독","Read the Open Campus charter"),txt:L("학부생부터 동네 주민, 고양이와 오리까지 모두가 주인인 캠퍼스! 관악의 하늘이 환하게 빛난다.","From undergrads to neighbors, cats, and ducks, everyone belongs here! The sky over Gwanak shines bright.")}],
      {n:L("금빛 관악 직인 만년필","Golden Gwanak Seal Pen"),fx:{CHA:3,INT:2},d:L("관악의 큰 어른 증표. 매력 +3, 지능 +2","Keepsake of the Grand Steward. CHA +3, INT +2")},
      "staff","student","rainbow",L("창구에서 서류 한 장 한 장을 챙기던 마음이 이제 캠퍼스 전체를 품는 따뜻한 순시가 된다.","The care that once tended every form at the window now embraces the entire campus.")]
  };
  for(const r in defs){
    const [name,title,item,xp,intro,steps,itDef,prev,next,leg,echo]=defs[r];
    ST.STORIES[r]={id:"st_"+r,name,title,item,xp,intro,steps};
    ST.ITEMS_ADD[item]={n:itDef.n,slot:"acc",fx:itDef.fx,d:itDef.d};
    if(X._&&X._.ITEMS)X._.ITEMS[item]=ST.ITEMS_ADD[item];
    ST.STORY_CHAIN[r]={prev,next,leg,echo};
  }
  const PK=window.Peak;if(PK&&Array.isArray(PK.CAREER)){
    for(const c of EXT_CAREER)if(!PK.CAREER.some(x=>x.from===c.from&&x.to===c.to))PK.CAREER.push(c);
  }
  const rNow=role();if(rNow&&!ST.S.story&&ST.STORIES[rNow]&&!ST.S.done.has(ST.STORIES[rNow].id))T(()=>ST.startStory(rNow));
}

function boot(){X=window.RPGX;G=window.__g;R=window.__rpg;A=window.RPG&&window.RPG._;
  if(!X||!G||!R||!A||!G.P||!window.Peak||!window.Peak._ext){setTimeout(boot,350);return;}
  ensureBoard();regExtStories();
  try{window.RPGSave&&RPGSave.register("jobcoop",{collect,apply});}catch(_){}
  const bx=X.xpMul;X.xpMul=(...a)=>((bx?bx(...a):1)||1)*(1+0.01*Math.min(6,Math.floor((S.seals||0)/2)));
  const bb=X.bcard,bi=X.interact,bh=X.hint;
  X.bcard=(b,...a)=>{const res=bb?bb(b,...a):undefined;try{if(R.started&&b){
      if(b===G.SU||b===G.ADMIN)G.act("🤝 "+L("직업 상생 의뢰판","Job Co-op Board"),openBoard);
      for(const it of S.board){if(it.done||!canDo(it))continue;const c=defOf(it.id),tg=placeOf(c.at);
        if(tg&&(tg.pred?tg.pred(b):tg===b)){G.act("🤝 "+tr(c.act),()=>fulfill(it.uid),true);break;}}}}catch(_){}return res;};
  X.interact=(...a)=>{try{if(R.started&&!G.P.inside&&!G.P.riding&&$("card").hidden){
      const it=activeItem()||S.board.find(x=>!x.done&&canDo(x)&&atPlace(defOf(x.id).at));
      if(it&&atPlace(defOf(it.id).at)){fulfill(it.uid);return true;}}}catch(_){}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{try{if(R.started&&!G.P.inside&&!G.P.riding&&!h){
      const it=activeItem()||S.board.find(x=>!x.done&&canDo(x)&&atPlace(defOf(x.id).at));
      if(it&&atPlace(defOf(it.id).at))return `<kbd>E</kbd> 🤝 ${E(tr(defOf(it.id).act))}`;}}catch(_){}return bh?bh(h,...a):undefined;};
  try{window.QuestNav&&QuestNav.register(()=>{const it=activeItem();if(!it)return [];const c=defOf(it.id),tg0=placeOf(c.at),tg=window.Peak._ext.pickTg?window.Peak._ext.pickTg(tg0):tg0;
    if(!tg)return [];const o={id:"coop:"+it.uid,title:"🤝 "+tr(c.t),sub:tr(c.act),kind:"side",reward:55};
    if(tg.point){o.x=tg.c[0];o.z=tg.c[1];o.r=tg.r||24;}else{o.b=tg;o.inside=true;}return [o];},L("상생 의뢰","Co-op request"));}catch(_){}
  try{window.HUD&&HUD.register("compass",{icon:"🧭",name:L("지금 뭐 하지?","What now?"),fn:compass,title:L("1분 나침반: 지금 바로 할 일 추천과 길 안내","1-Min Compass: instant next-step guide"),top:true});
    window.HUD&&HUD.register("jobcoop",{icon:"🤝",name:L("상생 의뢰판","Co-op Board"),fn:openBoard,title:L("직업 간 품앗이 의뢰판","Cross-role co-op request board"),top:true});}catch(_){}
  const bst=X.statusHTML;X.statusHTML=()=>(bst?bst()||"":"")+(R.started?`<p><button type="button" class="jc-comp">🧭 ${E(L("지금 뭐 하지?","What now?"))}</button> <button type="button" class="jc-open">🤝 ${E(L("상생 의뢰판","Co-op Board"))} (${S.seals})</button></p>`:"");
  document.addEventListener("click",e=>{const t=e.target&&e.target.closest;if(!t)return;if(e.target.closest(".jc-comp")){e.preventDefault();compass();}else if(e.target.closest(".jc-open")){e.preventDefault();openBoard();}});
  try{X._more&&X._more.TITLES&&X._more.TITLES.push(["jc_3",L("품앗이 동료","Co-op Peer"),()=>S.seals>=3,L("상생 의뢰 3건 완수","Complete 3 co-op requests")],["jc_10",L("관악 상생의 다리","Bridge of Gwanak"),()=>S.seals>=10,L("상생 의뢰 10건 완수","Complete 10 co-op requests")],["jc_25",L("모두의 관악인","Everyone's Gwanakian"),()=>S.seals>=25,L("상생 의뢰 25건 완수","Complete 25 co-op requests")]);}catch(_){}
  ready=true;console.log("[JobCoop] ready");}
window.JobCoop={get S(){return S;},COOP,EXT_CAREER,regExtStories,open:openBoard,openBoard,compass,suggestions,postMyRole,accept,fulfill,canDo,ensureBoard,collect,apply,get ready(){return ready;}};
boot();
})();
