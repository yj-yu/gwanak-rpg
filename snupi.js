/* 5층 (snupi.js) — 컴퓨터연구소(138동) 5층과 301동에 숨긴 연구실 이스터에그.
   일부러 HUD 버튼, 이름표 없이 숨겨 둔다. 찾는 길:
, 138동 건물 카드의 "계단을 끝까지 올라가 본다" (지도에는 4층 건물인데 계단은 5층까지 이어진다)
     → 5층 복도: 509호(교수연구실), 512호(연구실), 복도 게시판
, 301동 건물 카드의 "복도 끝에서 모터 소리가 난다" → 로봇 실험실
, 138동 앞을 돌아다니는 작은 배달 로봇 '파이(π)' (E로 말 걸기)
, 밤에 138동 꼭대기 층 창문 하나만 불이 켜진다(사람은 다 퇴근했고, 로봇이 혼자 연습하는 불빛)
, 301동 앞을 도는 네 발 로봇 '타우(τ)', 오후에 138동 앞을 산책하는 512호 휴머노이드 (E로 말 걸기)
, 전설 도감(L)에 섞여 들어가는 전설 1개, 이스터에그 7개, 밤 목격담 1개, NPC 잡담 (Legends.add)
   512호: 리뷰 결과 메일(rebuttal), GPU 대기열, 휴머노이드 이름 짓기, 휴머노이드와 탁구. 밤엔 '리뷰어 2의 유령', 낮엔 로봇 데모 사건.
   분위기 규칙(2026-11-29 사용자): 이 연구실 사람들은 밤을 새우지 않고 저녁이면 퇴근한다. 교수는 재촉하지 않고 쉬라고 말한다. 밤에 남는 것은 로봇뿐이다.
   다 찾으면 칭호 'SNUPI 명예 연구원'과 '5층 방문증'.
   연구 내용은 연구실 홈페이지 https://pi.snu.ac.kr/ 공개 소개를 바탕으로 새로 썼다. 대사, 사건은 게임용 각색.
   유영재 교수는 본인 허락(2026-11-29)으로 실명 NPC로 등장한다: 캠퍼스를 걸어 다니고(느티나무→138동→공대 식당→화, 목 301동), 509호 상태도 그 위치를 따른다.
   본체는 건드리지 않고 window.RPGX 고리(frame, bcard, interact, hint)에 합성으로 끼어든다(fun.js와 같은 방식).
   진행은 localStorage "gwanak-snupi-v1" (gwanak* 이므로 멀티플레이 서버 저장에 함께 실린다). */
(function(){
"use strict";
// 위치: 홈페이지에는 302동 319호도 적혀 있다. 옮기려면 annex 값만 바꾸면 된다.
const SITE={dong:"138",office:"509",lab:"512",annex:"301"};
const KEY="gwanak-snupi-v1";
let G=null,X=null,B138=null,BANX=null;
const S0=()=>({v:1,found:{},day:{},n:{},done:0});
let S=S0(),lastRaw;
 // Online applyBlob restores localStorage in the same tab, without a page reload.
function refreshProgress(){
  try{
    const raw=localStorage.getItem(KEY);
    if(raw===lastRaw)return;
    lastRaw=raw;
    S=S0();
    const o=JSON.parse(raw||"null");
    if(o&&o.v===1)S=Object.assign(S0(),o,{
      n:o.n&&typeof o.n==="object"&&!Array.isArray(o.n)?o.n:{},
      day:o.day&&typeof o.day==="object"&&!Array.isArray(o.day)?o.day:{},
      found:o.found&&typeof o.found==="object"&&!Array.isArray(o.found)?o.found:{}
    });
  }catch(e){}
}
refreshProgress();
const save=()=>{try{const raw=JSON.stringify(S);localStorage.setItem(KEY,raw);lastRaw=raw;}catch(e){}};
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const hashS=s=>{let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(e){}};
const H=()=>G.hourOf(),WD=()=>G.wday(),DAY=()=>G.dayIdx();
const roll=(k,p)=>(hashS(k+":"+DAY())%1000)/1000<p;
const once=k=>{if(S.day[k]===DAY())return false;S.day[k]=DAY();save();return true;};
const cnt=k=>{S.n[k]=(S.n[k]||0)+1;save();return S.n[k];};
const RP=()=>window.RPG&&window.RPG._;
const role=()=>{try{return window.__rpg.role;}catch(e){return null;}};
const hh=()=>String(Math.floor(H())).padStart(2,"0")+":"+String(Math.floor((H()%1)*60)).padStart(2,"0");
function xp(n,why){try{RP().xp(n,why||"5층");}catch(e){}}
function st(n){try{RP().st(n);}catch(e){G.P.st=Math.max(0,Math.min((window.Vitals?Vitals.stMax:100),G.P.st+n));}}
function give(id){try{X._.give(id);}catch(e){}}
function stat(k){try{return X._.stat(k)||0;}catch(e){return 0;}}
function title(t){try{const s=X._story;if(s&&s.S){if(!s.S.titles.includes(t))s.S.titles.push(t);s.S.title=t;}}catch(e){}G.toast("칭호 획득: "+t);snd("badge");}
function egg(id){try{window.Legends&&Legends.egg(id);}catch(e){}}

/* ── 아이템 ── */
const ITEMS={
 snupi_cookie:{n:"연구실 쿠키",slot:"use",st:15,d:"512호 간식 서랍에서 나온 사람 모양 쿠키. 자세히 보면 관절이 있다. 체력 +15"},
 snupi_glove:{n:"텔레오퍼레이션 장갑",slot:"acc",fx:{INT:1,LUK:2},d:"리더 팔 손잡이에 손때가 묻은 장갑. 데모 다섯 개의 증표. 지능 +1, 운 +2"},
 snupi_photo:{n:"밤의 5층 창문 사진",slot:"acc",fx:{INT:1,CHA:1},d:"불 꺼진 건물에서 창문 하나만 환하다. 창가에서 로봇이 혼자 수건을 개고 있다. 지능, 매력 +1"},
 snupi_pass:{n:"5층 방문증",slot:"acc",fx:{INT:2,CHA:1,LUK:1},d:"'From Agentic to Physical Intelligence'라고 적힌 방문증. 지능 +2, 매력 +1, 운 +1"}
};

/* ── 발견 목록: 다 모으면 명예 연구원 ── */
const FOUND=["office","lab","board","teleop","white","robot","annex","mirror","prof"];
function found(k){if(S.found[k])return;S.found[k]=Date.now();save();
  const n=FOUND.filter(f=>S.found[f]).length;
  if(n===FOUND.length&&!S.done){S.done=1;save();give("snupi_pass");title("SNUPI 명예 연구원");G.badge("snupi","5층의 모든 것");
    G.post("관악당봇","누군가 138동 5층에서 방문증을 받아 갔다는 소문이 돈다");}}

/* ── 카드 ── */
function css(){if(document.getElementById("sp-css"))return;const s=document.createElement("style");s.id="sp-css";s.textContent=`
.sp-card p{line-height:1.6}
.sp-plate{display:inline-grid;gap:1px;padding:8px 14px;margin:2px 0 8px;border-radius:6px;background:linear-gradient(#e9e4d6,#cfc8b6);color:#1b2733;box-shadow:inset 0 0 0 2px #8a8371,0 2px 0 #0004;text-align:center;min-width:120px}
.sp-plate small{font-size:11px;letter-spacing:.2em;opacity:.7}.sp-plate b{font-size:13px}.sp-plate span{font-size:16px;letter-spacing:.15em}
.sp-plate i{font-style:normal;font-size:10px;margin-top:3px;padding:1px 6px;border-radius:9px;background:#1b273322}
.sp-led{font-family:ui-monospace,Menlo,monospace;background:#0d1720;border:1px solid #2a4152;border-radius:8px;padding:8px 10px;color:#8fe3ff;font-size:12px;line-height:1.55}
.sp-led b{color:#c8f4ff}.sp-face{font-size:22px;letter-spacing:.1em;color:#8fe3ff;text-align:center;margin:2px 0 6px}
.sp-wb{background:#f6f7f2;color:#24313c;border-radius:6px;padding:10px 12px;font-family:"Nanum Pen Script","Comic Sans MS",cursive,var(--body);line-height:1.6;box-shadow:inset 0 0 0 3px #b9bfc4}
.sp-wb .r{color:#c0392b}.sp-wb .b{color:#2457a6}
.sp-post{display:inline-block;background:#ffe98a;color:#3b3200;padding:4px 8px;transform:rotate(-2deg);font-size:12px;box-shadow:0 2px 3px #0005}`;document.head.appendChild(s);}
function card(t,sub,html,btns){css();G.cardOpen(t,sub,`<div class="sp-card">${html}</div>`);for(const [l,f,p] of btns)G.act(l,f,p);snd("open");}
const toBuilding=b=>()=>{if(G.P.inside===b)G.renderBuildingCard(b);else G.closeCard();};

/* ───────── 138동: 5층 ───────── */
function people512(){const h=H(),w=WD(),k=hashS("ppl"+DAY());
  if(h>=20||h<8)return 0;                      // 저녁 8시면 다 퇴근. 밤에는 로봇만 남는다
  if(h<10)return 1+k%2;if(h<18)return (w>=5?1:4)+k%4;return 1+k%2;}
function floor5(b){const h=H();found("floor");
  const n=people512();
  const amb=h>=20||h<8?`복도 불은 반쯤 꺼져 있다. 사람들은 다 퇴근했다. 512호 문틈으로 초록 충전 불빛이 깜빡이고, 가끔 수건 개는 소리가 난다.`
    :h<10?`조용한 아침 복도. 512호 문에 '오늘 간식 당번' 이름표가 붙어 있다. 안에서 누가 로봇에게 아침 인사를 한다.`
    :`형광등 하나가 깜빡인다. 512호 쪽에서 키보드 소리와 가끔 "오, 됐다!" 하는 목소리. 로봇 팔 관절이 돌아가는 소리도 섞여 있다.`;
  card("컴퓨터연구소 5층","복도",`<p class="note">안내판에는 분명 4층까지라고 적혀 있었는데, 계단은 한 층 더 이어졌다.</p><p>${amb}</p>`,[
    ["🚪 509호 앞에 선다",()=>office(b),true],
    [n?"🚪 512호 문을 열어 본다":"🚪 512호 문고리를 돌려 본다",()=>n?lab(b):(G.toast("잠겨 있다. 다들 퇴근했다. 안에서 충전 중인 로봇의 팬 소리만 들린다"),floor5(b))],
    ...(n?[]:[["🔦 문틈으로 들여다본다",()=>nightPeek(b)]]),
    ["📌 복도 게시판",()=>board(b)],
    ["1층으로 내려간다",toBuilding(b)]]);}

/* 509호 */
function officeState(){const h=H(),r=hashS("of"+DAY())%10,L=PROF&&PROF.loc;
  if(!PROF)return h<8.5||h>=21?"dark":"in";
  if(L===B138)return r<3&&h<18?"meeting":"in";
  if(PROF.vis)return "walking";
  if(L&&!L.hidden)return "elsewhere";
  return roll("trip",0.12)&&WD()<5?"trip":"dark";}
function office(b,force){const s=force||officeState();
  const slide={in:"재실",meeting:"회의 중",trip:"출장 중",lit:"재실",dark:"퇴근",walking:"잠시 외출",elsewhere:"외부"}[s];
  const txt={in:"문틈으로 영어 화상회의 소리와 빠른 키보드 소리가 들린다.",
    meeting:"안에서 웃음소리와 함께 \"그럼 그건 로봇으로 직접 해 보죠\"라는 말이 들린다. 회의가 한창이다.",
    trip:"문 앞에 학회 포스터 통과 택배 상자 두 개가 기대어 있다. 또 어디론가 발표하러 가신 모양이다.",
    dark:"불이 꺼져 있다. 문 옆 메모: '퇴근했어요. 내일 봐요 :)'",
    walking:"방금 나가셨는지 의자가 아직 빙글 돌고 있다. 복도 끝 계단에서 발소리가 멀어진다. 밖에서 마주칠지도?",
    elsewhere:`문에 붙은 메모: '${E(PROF&&PROF.loc&&PROF.loc.label||"어딘가")}에 있어요. 금방 와요.'`}[s];
  const btns=[];
  if(s==="in"||s==="lit")btns.push(["✊ 똑똑, 노크한다",()=>meet(b),true]);
  if(s==="meeting")btns.push(["회의가 끝날 때까지 기다린다 (20분)",()=>{G.skipMinutes(20);if(rr()<0.55){G.toast("문이 열리고 사람들이 우르르 나온다");office(b,"in");}else{G.toast("회의가 길어진다. 안에서 '하나만 더'라는 말이 세 번째 들린다");office(b);}},true]);
  if(s==="lit"||s==="dark")btns.push(["노크하지 않고 문 앞에 캔커피를 두고 간다 (1,200원)",()=>{if(G.P.pay<Cheat.need(1200)){G.toast("관악페이가 모자라요");return;}if(once("canCoffee")){G.P.pay-=1200;G.P.rep+=1;xp(5,"응원");}G.toast("조용히 캔커피를 두고 왔다. 인맥 +1");floor5(b);},true]);
  btns.push(["🔎 문패를 자세히 본다",()=>{found("office");card("509호","문패",plate(slide)+`<p>문패 아래 손바닥만 한 스티커: <b>From Agentic to Physical Intelligence</b>. 그 옆에 누군가 볼펜으로 작게 <b>π</b>를 그려 놓았다.</p><p class="note">화면 속에서 일하는 AI 에이전트에서, 현실에서 몸을 움직이는 AI까지. 이 층 사람들의 좌우명인 듯하다.</p>`,[["뒤로",()=>office(b),true]]);xp(3);}]);
  btns.push(["복도로",()=>floor5(b)]);
  card("509호","교수연구실",plate(slide)+`<p>${txt}</p>`,btns);}
const plate=slide=>`<div class="sp-plate"><small>${SITE.office}</small><b>교수연구실</b><span>유영재</span><i>${E(slide)}</i></div>`;
function meet(b){found("office");
  if(!once("meet")){if(PROF)profTalk(()=>floor5(b));else card("509호","교수연구실",`<p>"아까 그 얘기, 생각해 봤어요? 다음에 또 와요."</p>`,[["복도로",()=>floor5(b),true]]);return;}
  const g=role()==="grad";
  card("509호","교수연구실",`<p>"네, 들어오세요. ${g?"어, 우리 층 사람이었나? ":"아, 처음 보는 얼굴이네요. "}요즘 뭐 하고 있어요?"</p>`,[
    ["\"AI 에이전트를 만들고 있어요\"",()=>reply(b,"\"좋네요. 화면 안에서 일 잘하는 에이전트가 되면, 그다음은 몸이에요. 그 에이전트가 로봇 팔을 쥐면 뭘 하고 싶어 할지 상상해 보면 재밌어요.\"",{xp:20}),true],
    ["\"로봇을 가르치고 있어요\"",()=>reply(b,"\"실시간으로 돌아가요? 로봇은 생각이 끝날 때까지 기다려 주지 않아요. 생각하면서 움직이게 해 봐요.\"",{xp:20})],
    ["\"솔직히… 게임하고 있었어요\"",()=>{reply(b,"\"오, 그것도 데이터예요. 사람이 키보드랑 마우스로 하는 행동을 잔뜩 모아서 로봇한테 가르치기도 하거든요. 대신 재밌게 해요. 지루한 데이터는 모델도 지루해해요.\"",{xp:20});egg("sp_d2e");}]]);}
function reply(b,line,f){G.skipMinutes(15);xp(f.xp,"면담");G.P.rep+=1;
  const tail=role()==="grad"?`<p class="note">나가려는데 등 뒤에서: "아, 그리고 주말엔 푹 쉬어요. 로봇도 충전해야 움직이잖아요."</p>`:"";
  card("509호","교수연구실",`<p>${E(line)}</p>${tail}<p class="note">경험치 +${f.xp}, 인맥 +1</p>`,[["복도로",()=>floor5(b),true],...(PROF?[["교수님과 더 이야기하기",()=>profTalk(()=>floor5(b))]]:[])]);}

/* 512호 */
function lab(b){refreshProgress();found("lab");const n=people512(),h=H();
  const mood=h>=18?`저녁 ${hh()}. 다들 가방을 싸는 중이다. 누군가 휴머노이드에게 "내일 봐" 하고 손을 흔든다.`
    :`${n}명이 각자 모니터 앞에 있다. 누군가 "그거 월드 모델로 예측해 보면?" 하고 묻는다.`;
  card("512호","연구실",`<p>문을 열자 모니터 불빛과 서버 팬 소리. 화이트보드 맨 위에 큰 글씨로 <b>From Agentic to Physical Intelligence</b>.</p>
    <p>창가에는 로봇 팔 두 대가 마주 보고 있다. 사람이 손잡이를 잡고 움직이는 <b>리더 팔</b>, 그 움직임을 그대로 따라 하는 <b>팔로워 팔</b>. ${humOut()?"구석 휴머노이드 거치대는 비어 있고 쪽지가 붙어 있다. '산책 중, 5시에 돌아옴'.":"구석 거치대에는 사람만 한 휴머노이드가 충전 케이블을 꽂은 채 눈을 감고(?) 서 있다."}</p>
    <p class="note">${E(mood)}</p>${seminarDone()}`,[
    ["🤖 텔레오퍼레이션 해 보기 (15분)",()=>teleop(b),true],
    [window.I18N?.L?window.I18N.L("🤖 R-01 탐사 로봇 보상","🤖 R-01 rover reward"):"🤖 R-01 탐사 로봇 보상",()=>roverLab(b)],
    ["📝 화이트보드 보기",()=>white(b,hashS("wb"+DAY())%4)],
    ["🖥 옆자리 모니터 들여다보기",()=>peek(b)],
    ["🍪 간식 서랍 열기",()=>snack(b)],
    ["📧 리뷰 결과 메일 같이 보기",()=>review(b)],
    ["🔥 GPU에 학습 걸기",()=>gpu(b)],
    ["🏷 휴머노이드 이름표",()=>nameBot(b)],
    ["🏓 휴머노이드와 탁구 한 판",()=>pong(b)],
    ["💺 빈 자리에 앉아 본다",()=>seat(b)],
    ["복도로",()=>floor5(b)]]);}
// A one-time prototype reward, available to old players with five completed demos too.
function roverLab(b){
  refreshProgress();
  const l=(ko,en)=>window.I18N?.L?window.I18N.L(ko,en):ko;
  const V=window.Vehicles;
  const status=V?.roverRewardStatus?.()||"unavailable";
  const lines={
    unavailable:l("차고가 아직 준비되지 않았어요.","The garage is not ready yet."),
    locked:l("성공한 시연을 다섯 개 기록하면 탐사 로봇 R-01을 받을 수 있어요.","Record five successful demos to receive the R-01 rover."),
    rented:l("빌린 R-01을 먼저 반납해 주세요.","Return your rented R-01 first."),
    owned:l("이미 R-01이 있어요. 기존 차고 기록은 그대로 유지됩니다.","You already own an R-01. Your garage record stays intact."),
    claimed:l("탐사 로봇 지급 기록이 있어요. 다시 지급되지는 않아요.","Your rover reward has already been claimed."),
    ready:l("시연 다섯 개 완료! R-01을 차고에 등록할 수 있어요. 연구용 시제품이라 판매 보상은 없습니다.","Five demos complete! Register R-01 in your garage. The research prototype has no resale value.")
  };
  const back=l("연구실 둘러보기","Back to the lab");
  const actions=[];
  if(status==="ready")actions.push([l("R-01 차고에 등록하기","Register R-01 in garage"),()=>{if(V.claimRoverReward()){G.toast(l("R-01이 차고에 등록되었습니다.","R-01 registered in your garage."));}roverLab(b);},true]);
  actions.push([back,()=>lab(b)]);
  card(l("R-01 탐사 로봇","R-01 exploration rover"),"512호",`<p>${E(lines[status]||lines.unavailable)}</p><p class="note">${Math.min(5,Math.max(0,Number(S.n.demo)||0))} / 5</p>`,actions);
}
const TASKS=[["☕ 컵 세 개 쌓기",0.62,"컵 세 개가 탑이 됐다. 뒤에서 누가 \"방금 거 저장!\" 하고 외친다.","세 번째 컵에서 팔이 멈칫, 탑이 무너졌다. \"괜찮아요, 실패 데이터도 데이터예요.\""],
  ["🧺 수건 개기",0.42,"네 귀를 맞춰 반듯하게 접었다. 사람보다 느리지만 사람보다 반듯하다.","수건이 팔에 감겨 로봇이 망토를 두른 꼴이 됐다. 누군가 사진을 찍어 단톡방에 올렸다."],
  ["🍪 쿠키 부수지 않고 집기",0.52,"쿠키를 살짝 집어 접시에 옮겼다. 힘 조절 합격.","쿠키가 두 조각 났다. 깨진 쿠키는 시연자가 먹는 게 이 방 규칙이다. 체력 +3"]];
function teleop(b){refreshProgress();card("텔레오퍼레이션","512호 창가",`<p>리더 팔 손잡이를 잡는다. 손목을 돌리면 맞은편 팔로워 팔도 똑같이 손목을 돌린다. 이렇게 녹화한 시연이 로봇의 교과서가 된다.</p><p class="note">오늘까지 내가 녹화한 데모: ${S.n.demo||0}개</p>`,
  [...TASKS.map((t,i)=>[t[0],()=>{refreshProgress();G.skipMinutes(15);st(-3);found("teleop");const ok=rr()<t[1]+stat("LUK")*0.02;
    let html=`<p>${E(ok?t[2]:t[3])}</p>`;if(!ok&&i===2)st(3);
    if(rr()<0.25)html+=`<p class="note">그런데 팔로워 팔이 내 손보다 아주 살짝 먼저 움직인 것 같다. "다음 동작을 미리 예측하면서 움직이게 해 둔 거예요. 생각 끝날 때까지 멈춰 있으면 로봇이 뚝뚝 끊기거든요."</p>`;
    if(ok){const d=cnt("demo");const gx=d<=5?12:0;xp(gx,"데모");html+=`<p class="note">데모 저장, 누적 ${d}개, 경험치 +${gx}</p>`;if(d===5){give("snupi_glove");html+=`<p><b>"다섯 개나요? 이거 가져가요."</b> 손때 묻은 장갑을 받았다.</p>`;}}
    else{xp(4);html+=`<p class="note">경험치 +4</p>`;}
    card("텔레오퍼레이션","512호 창가",html,[["한 번 더",()=>teleop(b),true],...(window.Vehicles?.roverRewardStatus?.()==="ready"?[[window.I18N?.L?window.I18N.L("🤖 R-01 탐사 로봇 보상","🤖 R-01 rover reward"):"🤖 R-01 탐사 로봇 보상",()=>roverLab(b)]]:[]),["연구실 둘러보기",()=>lab(b)]]);},i===0]),["그만둔다",()=>lab(b)]]);}
const BOARDS=[
 {h:`왼쪽엔 뾰족뾰족한 별, 오른쪽엔 몽글몽글한 구름. 그 아래: <b>"어느 쪽이 '키키'일까?"</b>`,
  ch:[["뾰족한 쪽",`대부분의 사람이 그렇게 고른다. 말소리와 모양을 잇는 직감이다. 보드 구석에 작게: <span class="b">"언어 모델도 소리와 의미를 이어 붙일까?"</span>`,8],["둥근 쪽",`드문 선택이다. 누군가 빨간 펜으로 적어 놓았다: <span class="r">"소수 의견도 데이터에 넣을 것!"</span>`,5]]},
 {h:`식이 반은 한국어, 반은 영어다.<br>"조건 정리: x &gt; 0. <span class="b">Then f'(x)=0 gives x=3.</span> 그러니까 최솟값은…"<br><span class="r">← 섞어서 생각하면 더 잘 푼다?</span>`,
  ch:[["이어서 풀어 본다",`답: 최솟값은 3. 한국어로 시작해서 영어로 계산하고 한국어로 끝냈다. 나도 모르게.`,8]]},
 {h:`'아직 아무도 못 푼 문제' 한 줄. 그 아래 큰 글씨: <b>"정답을 모르는 문제의 답은 어떻게 채점하지?"</b>`,
  ch:[["내 답을 적어 본다",`잠시 뒤 누군가 빨간 펜으로 채점했다: <span class="r">답 0점, 논리 전개 3점.</span> 이 방은 풀이 과정을 본다.`,6]]},
 {h:`학회 달력. 동그라미 친 날짜 옆에 학회 약자가 줄줄이. 맨 아래 누군가 크게: <b>"이번 가을 NeurIPS 3, CoRL 2, EMNLP 5 🎉"</b>`,
  ch:[["박수를 친다 👏",`모니터 너머에서 누군가 고개를 들고 같이 박수를 친다. 인맥 +1`,4,1]]}];
function white(b,i){found("white");const w=BOARDS[i%BOARDS.length];
  card("화이트보드","512호",`<div class="sp-wb">${w.h}</div>`,[...w.ch.map((c,j)=>[c[0],()=>{const k="wb"+(i%BOARDS.length);if(i%BOARDS.length===0)egg("sp_kiki");if(once(k)){xp(c[2],"화이트보드");if(c[3])G.P.rep+=c[3];}
      card("화이트보드","512호",`<div class="sp-wb">${w.h}</div><p>${c[1]}</p>`,[["다른 칸도 본다",()=>white(b,i+1),true],["연구실 둘러보기",()=>lab(b)]]);},j===0]),
    ["다른 칸도 본다",()=>white(b,i+1)],["연구실 둘러보기",()=>lab(b)]]);}
const PEEKS=["로봇 팔 영상 옆에 그래프. 제목은 '생각하면서 움직이기'. 끊김 없이 이어지는 동작이 핵심인가 보다.",
 "표 하나: 배달 로봇 한 대의 하루 손익. 전기료, 바퀴 수리비, 보도블록 충격 횟수… 맨 아래 숫자는 빨간색이다. 밖에서 본 그 작은 로봇이 생각난다.",
 "데스크톱 화면 녹화 수천 시간. 사람이 마우스로 한 일을 로봇이 배우는 중이라고 적혀 있다.",
 "논문 초안. 커서가 '제출' 버튼 위에서 3분째 멈춰 있다. 모니터 주인은 숨을 참고 있다.",
 "터미널 화면: GPU 대기열 17번째. 모니터 주인은 그사이 탁구를 치러 갔다. 책상에 탁구채 자리만 비어 있다.",
 "로봇 시점 영상. 손이 물건을 집기 직전, 화면에 작은 점이 '여기'를 가리킨다."];
function peek(b){G.skipMinutes(2);const n=cnt("peek");
  if(n>=3&&!S.found.mirror){found("mirror");egg("sp_mirror");xp(15,"???");
    card("옆자리 모니터","512호",`<p>모니터에 3D 캠퍼스가 떠 있다. 컴퓨터연구소, 5층, 512호… 화면 속 512호 안에 누군가 서서 옆자리 모니터를 들여다보고 있다.</p><p>뒤를 돌아본다. 아무도 없다.</p><p class="note">모니터 구석 창 제목: <b>gwanak-rpg</b></p>`,[["…모르는 척한다",()=>lab(b),true]]);return;}
  card("옆자리 모니터","512호",`<p>${E(pk(PEEKS))}</p>`,[["한 번 더 슬쩍",()=>peek(b),true],["예의 바르게 그만둔다",()=>lab(b)]]);}
function snack(b){if(!once("snack")){G.toast("서랍이 비었다. 내일 누군가 채워 놓겠지");lab(b);return;}
  give("snupi_cookie");let html=`<p>서랍 안에 사람 모양 쿠키가 가득. 하나 집었다. 자세히 보니 팔다리에 관절 선이 그려져 있다.</p>`;
  if(rr()<0.25||!S.n.snackSeen){html+=`<p>…그 순간 쿠키 하나가 서랍 밖으로 뛰쳐나가 책상 사이로 사라졌다. 눈을 비볐다. 피곤한 게 틀림없다.</p>`;egg("sp_cookie");}
  S.n.snackSeen=1;save();card("간식 서랍","512호",html,[["연구실 둘러보기",()=>lab(b),true]]);}
function seat(b){const R=window.__rpg;
  if(role()==="grad"&&R&&R.lab===b){card("내 자리","512호",`<p>내 자리다. 모니터에 붙은 포스트잇이 늘었다: <span class="sp-post">화분 물 주기, 미팅 슬라이드, 데모 5개</span></p>`,[["연구실 둘러보기",()=>lab(b),true]]);return;}
  if(role()==="grad"){card("빈 자리","512호",`<p>모니터에 포스트잇: <span class="sp-post">새로 온 분 자리 :)</span></p><p>여기 앉으면 이곳이 내 연구실이 된다. 실험도 논문도 미팅도 여기서.</p>`,[
    ["여기를 내 연구실로 한다",()=>{R.lab=b;xp(20,"합류");G.toast("내 연구실: 컴퓨터연구소 512호");G.post("익명","컴연 5층에 새 얼굴 들어왔다는데");lab(b);},true],["그냥 앉아만 본다",()=>lab(b)]]);return;}
  card("빈 자리","512호",`<p>빈 책상 위 쪽지: <span class="sp-post">함께 연구할 사람 찾습니다 — 에이전트, 로봇, 그리고 둘 다</span></p><p class="note">아래에 QR 코드가 붙어 있다.</p>`,[
    ["QR을 찍어 둔다",()=>{if(once("qr"))xp(3);G.toast("찰칵. 나중에 볼 것 같지는… 아니, 볼 수도?");lab(b);},true],["연구실 둘러보기",()=>lab(b)]]);}

/* 복도 게시판 */
const POSTERS=[["🎉 2026 가을 학회 소식","NeurIPS 3편, CoRL 2편, EMNLP 5편 채택. 축하합니다!"],["🧠 주간 랩 세미나","이번 주 주제: 월드 모델. 간식 있음(선착순, 보통 3분 컷)"],
 ["🤖 로봇 근처 음료 금지","특히 아메리카노. 지난번 일을 기억합시다."],["📸 AI Festa 2026 시연 후기","피지컬 AI 부스 앞에 줄이 섰다. 로봇이 사진을 제일 많이 찍혔다."],
 ["👋 2026 가을 새 식구","학생 일곱 명, 박사후연구원 두 명. 복도에서 마주치면 인사해 주세요."],["🏝 랩 MT 사진","제주 바다, 녹차밭, 그리고 고기 굽다 탄 소시지."],
 ["🦾 첫 로봇 들어온 날","상자 뜯는 데만 한 시간. 사진 속 모두가 웃고 있다."],
 ["🏓 5층 탁구 리그","이번 주 1위는 휴머노이드. 서브는 못 넣는데 받아치는 건 다 받아친다."],["🕕 퇴근 알림","저녁 6시가 되면 파이가 복도를 돌며 '오늘도 수고했어요, see you tomorrow'를 외친다. 끄는 법은 아무도 모른다."],
 ["🐕 새 식구 타우","네 발 로봇이 들어왔다. 이름은 타우. 파이보다 딱 두 배 빠르다. 301동 앞에서 산책 중."],["🧺 수건 개기 기록","휴머노이드 최고 기록: 네 귀 맞추기 3연속. 사람 최고 기록: 2연속(교수님)."]];
function board(b){found("board");const pick=POSTERS.slice().sort((a,c)=>hashS(a[0]+DAY())-hashS(c[0]+DAY())).slice(0,4);
  card("📌 5층 복도 게시판","",pick.map(([t,s])=>`<p><b>${E(t)}</b><br><span class="note">${E(s)}</span></p>`).join("")+`<p><span class="sp-post">Derpy 출장 중 🐯</span></p>`,[
    ["구석 포스트잇을 자세히 본다",()=>{egg("sp_derpy");G.toast("'Derpy 행사 출장 중 🐯 — 찾지 마세요.' Derpy가 누군지는 아무도 설명해 주지 않는다");},true],
    ["포스터 사진 찍어 두기",()=>{if(once("b5"))xp(4);G.toast("찰칵. 5층 게시판 기록 완료");floor5(b);}],["복도로",()=>floor5(b)]]);}

/* ───────── 301동: 로봇 실험실 ───────── */
function annex(b){found("annex");
  card("복도 끝 실험실",b.label,`<p>문에 종이 한 장: <span class="sp-post">로봇 실험 중 — 문 닫아 주세요</span></p>
    <p>바닥에 테이프로 그린 길, 그 끝에 나무로 만든 경사판. 138동 앞에서 본 작은 배달 로봇과 꼭 닮은 로봇이 경사판 앞에서 바퀴를 앞뒤로 굴리며 고민 중이다. 칠판에는 <b>"301동까지: 원가 비교"</b>.</p>`,[
    ["📊 칠판 원가표 보기",()=>{if(once("cost"))xp(5);card("301동까지: 원가 비교","칠판",`<div class="sp-wb">🚌 셔틀: 0원, 대기 평균 8분, <span class="r">줄 서면 체감 20분</span><br>🚶 도보(정문부터): 25분, 체력 −15, 다리 통증 이틀<br>🤖 로봇: 전기료 23원, <span class="r">언덕에서 세 번 멈춤, 사람이 들어 준 횟수 2회</span><br><br><b>결론:</b> 사람이 들어 주는 비용까지 넣으면 로봇이 제일 비싸다. <span class="b">→ 다음 논문 주제?</span></div>`,[["돌아가기",()=>annex(b),true]]);},true],
    ["🛞 경사판 시험 도와주기 (15분)",()=>{if(!once("ramp")){G.toast("오늘 실험은 끝났다. 로봇이 충전 중이다");return;}G.skipMinutes(15);st(-4);xp(12,"실험");
      const ok=rr()<0.5;card("경사판 시험",b.label,`<p>${ok?"세 번째 시도에 경사판 꼭대기에 올랐다! 다 같이 박수. 로봇 화면에 ^ ^":"반쯤 오르다 뒤로 스르륵. \"공대 언덕은 아직 벤치마크예요.\""}</p><p class="note">경험치 +12, 체력 −4</p>`,[["돌아가기",()=>annex(b),true]]);}],
    ["나간다",toBuilding(b)]]);}

/* ───────── 밤의 창문 (138동 꼭대기 층) ───────── */
let win=null;
function mkWindow(b){const d=G.NODES&&b.door!=null?G.NODES[b.door]:b.c;let best=null;
  for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1],L2=dx*dx+dz*dz;if(L2<16)continue;
    const t=Math.max(0.2,Math.min(0.8,((d[0]-a[0])*dx+(d[1]-a[1])*dz)/L2)),px=a[0]+dx*t,pz=a[1]+dz*t,dd=Math.hypot(d[0]-px,d[1]-pz);if(!best||dd<best.dd)best={px,pz,dx,dz,dd,L:Math.sqrt(L2)};}
  if(!best)return null;let nx=-best.dz/best.L,nz=best.dx/best.L;if((best.px-b.c[0])*nx+(best.pz-b.c[1])*nz<0){nx=-nx;nz=-nz;}
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.15),new THREE.MeshBasicMaterial({color:"#ffe7a3"}));
  m.position.set(best.px+nx*0.12,(b.top||b.ground+b.h)-2.6,best.pz+nz*0.12);m.rotation.y=Math.atan2(nx,nz);m.visible=false;G.scene.add(m);return m;}

/* ───────── 작은 배달 로봇 '파이' ───────── */
const bot={o:null,pts:[],i:0,x:0,z:0,yaw:0,wait:0,eyes:[],led:null,wheels:[]};
function mkBot(){const T=THREE,g=new T.Group();const L=c=>new T.MeshLambertMaterial({color:c});
  const body=new T.Mesh(new T.BoxGeometry(0.62,0.42,0.82),L("#eeeae0"));body.position.y=0.42;g.add(body);
  const lid=new T.Mesh(new T.BoxGeometry(0.58,0.08,0.74),L("#d9d3c4"));lid.position.y=0.67;g.add(lid);
  const band=new T.Mesh(new T.BoxGeometry(0.64,0.06,0.84),L("#2d6fb3"));band.position.y=0.3;g.add(band);
  const face=new T.Mesh(new T.PlaneGeometry(0.46,0.22),new T.MeshBasicMaterial({color:"#0e1a24"}));face.position.set(0,0.48,0.412);g.add(face);
  for(const s of [-1,1]){const e=new T.Mesh(new T.PlaneGeometry(0.07,0.07),new T.MeshBasicMaterial({color:"#8fe3ff"}));e.position.set(s*0.1,0.49,0.414);g.add(e);bot.eyes.push(e);}
  const wg=new T.CylinderGeometry(0.12,0.12,0.08,12);wg.rotateZ(Math.PI/2);
  for(const z of [-0.28,0,0.28])for(const s of [-1,1]){const w=new T.Mesh(wg,L("#2a2f35"));w.position.set(s*0.34,0.12,z);g.add(w);bot.wheels.push(w);}
  const pole=new T.Mesh(new T.CylinderGeometry(0.01,0.01,0.9,5),L("#9aa3ab"));pole.position.set(0.22,1.1,-0.3);g.add(pole);
  const flag=new T.Mesh(new T.PlaneGeometry(0.2,0.13),new T.MeshBasicMaterial({color:"#ff8a3d",side:T.DoubleSide}));flag.position.set(0.32,1.48,-0.3);g.add(flag);
  const led=new T.Mesh(new T.SphereGeometry(0.035,8,6),new T.MeshBasicMaterial({color:"#57e389"}));led.position.set(-0.2,0.73,-0.3);g.add(led);bot.led=led;
  g.scale.setScalar(1.05);return g;}
function botPath(b){const d=G.NODES&&b.door!=null?G.NODES[b.door]:null;const o=d||G.freeSpot(b.c[0]+20,b.c[1],b.c[0],b.c[1]);
  const ax=o[0]-b.c[0],az=o[1]-b.c[1],al=Math.hypot(ax,az)||1,ux=ax/al,uz=az/al,vx=-uz,vz=ux;
  const free=(x,z)=>!(G.buildingAt&&G.buildingAt(x,z,1.2));const pts=[];
  for(const [f,s] of [[7,-9],[12,-4],[13,5],[8,10],[4,6],[5,-5]]){const x=o[0]+ux*f+vx*s,z=o[1]+uz*f+vz*s;if(free(x,z))pts.push([x,z]);}
  for(let k=0;k<pts.length;k++){const a=pts[k],c=pts[(k+1)%pts.length];for(let t=0.25;t<1;t+=0.25)if(!free(a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t)){pts.splice((k+1)%pts.length,1);k--;break;}}
  if(pts.length<2){const f=G.freeSpot(o[0]+ux*6,o[1]+uz*6,b.c[0],b.c[1]);pts.length=0;pts.push(f,[f[0]+vx*4,f[1]+vz*4]);}
  return pts;}
const charging=()=>{const h=H();return h>=23||h<7;};
const stuck=()=>!charging()&&roll("botstuck",0.22)&&S.day.botHelp!==DAY();
function botStep(rdt){const o=bot.o;if(!o)return;const p=G.P,dt=Math.min(0.1,rdt||0.016),now=performance.now();
  const far=Math.hypot(p.x-bot.x,p.z-bot.z);if(far>220){o.visible=false;return;}o.visible=!p.inside;
  const blink=(now%3800)<120;for(const e of bot.eyes)e.scale.y=blink?0.15:1;
  let moving=false;
  if(charging()){const t=bot.pts[0];bot.x+=(t[0]-bot.x)*Math.min(1,dt*0.6);bot.z+=(t[1]-bot.z)*Math.min(1,dt*0.6);bot.led.material.color.set(Math.sin(now/700)>0?"#57e389":"#1d4d30");for(const e of bot.eyes)e.scale.y=0.15;}
  else if(stuck()){bot.led.material.color.set((now%600)<300?"#ff5050":"#4a1010");o.rotation.z=Math.sin(now/90)*0.03;}
  else{o.rotation.z=0;bot.led.material.color.set("#57e389");
    const yield_=far<1.6;if(bot.wait>0)bot.wait-=dt;else if(!yield_){const t=bot.pts[bot.i%bot.pts.length],dx=t[0]-bot.x,dz=t[1]-bot.z,d=Math.hypot(dx,dz);
      if(d<0.2){bot.i++;bot.wait=1+rr()*3;}else{const sp=1.1;const ty=Math.atan2(dx,dz);let dy=ty-bot.yaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;bot.yaw+=dy*Math.min(1,dt*4);
        if(Math.abs(dy)<0.6){const s=Math.min(d,sp*dt);bot.x+=dx/d*s;bot.z+=dz/d*s;moving=true;}}}}
  if(moving)for(const w of bot.wheels)w.rotation.x+=dt*9;
  o.position.set(bot.x,G.standingHeight(bot.x,bot.z),bot.z);o.rotation.y=bot.yaw;}
const nearBot=()=>{const p=G.P;return bot.o&&bot.o.visible&&!p.inside&&!p.riding&&Math.hypot(p.x-bot.x,p.z-bot.z)<2.6;};
const BOTLINES=["목적지 계산 중… 음, 그러니까 the shortest path는 계단인데, 저는 바퀴라서요.","안녕하세요! Hello! 둘 다 맞는 인사예요. 저는 섞어서 생각하는 게 편해요.",
 "다음 행동 예측 중. 당신이 왼쪽으로 비켜 줄 확률 62%.","오늘 보도블록 틈을 1,204개 넘었어요. 하나하나 다 기억해요.","제 꿈은 301동까지 혼자 올라가는 거예요. 아직은 꿈이에요.",
 "제 이름은 파이예요. 원주율 말고요… 사실 원주율 맞아요.","저는 사람이 하는 걸 보고 배웠어요. 화면 속 게임도 많이 봤고요. 혹시 당신도…?"];
function botStats(){const k=hashS("bot"+DAY()),km=(1.4+(k%50)/10).toFixed(1),bump=300+k%1400,won=Math.round(km*11);
  return `<div class="sp-led">오늘 주행 <b>${km}km</b>, 전기료 <b>${won}원</b>, 보도블록 충격 <b>${bump}회</b><br>배달 1건 손익 <b style="color:#ff9a8a">−${120+k%300}원</b> (사유: 언덕)<br>양보받은 횟수 <b>${S.n.yield||0}</b>, 구조된 횟수 <b>${S.n.rescue||0}</b></div>`;}
function botCard(){found("robot");if(once("robotDay")){const d=cnt("robotDays");if(d===3)title("로봇의 친구");}
  if(charging()){card("🤖 작은 배달 로봇","충전 중",`<div class="sp-face">— —</div><p>"충전 중… zZ. 꿈에서 데스크톱 화면을 보고 있어요. 마우스가 막 움직여요…"</p>`,[["조용히 둔다",G.closeCard,true]]);return;}
  if(stuck()){card("🤖 턱에 걸린 로봇","컴퓨터연구소 앞",`<div class="sp-face" style="color:#ff8a8a">&gt; &lt;</div><p>보도 턱에 앞바퀴가 걸려 LED가 빨갛게 깜빡인다. "도움… Help… 도움이 필요합니다. 이 상황은 학습 데이터에 없었어요."</p>`,[
    ["살짝 들어 올려 준다",()=>{S.day.botHelp=DAY();save();cnt("rescue");G.P.rep+=1;xp(8,"로봇 구조");G.post("익명","컴연 앞 로봇 턱에 걸려 있었는데 누가 들어 줌. 인류애 충전");
      card("🤖 작은 배달 로봇","구조 완료",`<div class="sp-face">^ ^</div><p>"감사합니다! Thank you! 방금 그 동작, 기록해 둘게요. 다음엔 제가 할 수 있게."</p><p class="note">인맥 +1, 경험치 +8</p>`,[["닫기",G.closeCard,true]]);},true],["그냥 지나간다",G.closeCard]]);return;}
  card("🤖 작은 배달 로봇","컴퓨터연구소 앞, 시험 주행 중",`<div class="sp-face">${pk(["◕ ◕","• •","◠ ◠"])}</div><p>"${E(pk(BOTLINES))}"</p>${botStats()}`,[
    ["길을 비켜 준다",()=>{if(once("yield")){cnt("yield");G.P.rep+=1;xp(2);}bot.wait=0;G.closeCard();G.toast(`로봇: "감사합니다. Thank you. 양보받은 기록 ${S.n.yield||0}회."`);},true],
    ["어디까지 가는지 묻는다",()=>{const pl=pk((G.NAMED||[]).filter(x=>x.label&&x!==B138&&Math.hypot(x.c[0]-bot.x,x.c[1]-bot.z)>150));if(!pl){G.toast("로봇: \"비밀이에요.\"");return;}
      const dd=Math.hypot(pl.c[0]-bot.x,pl.c[1]-bot.z);let pd=dd*1.3;try{const r=G.astar(G.nearestNode(bot.x,bot.z),G.nearestNode(pl.c[0],pl.c[1]));if(r&&r.length>1){pd=0;for(let i=1;i<r.length;i++)pd+=Math.hypot(G.NODES[r[i]][0]-G.NODES[r[i-1]][0],G.NODES[r[i]][1]-G.NODES[r[i-1]][1]);}}catch(e){}
      const up=Math.max(0,G.hAt(pl.c[0],pl.c[1])-G.hAt(bot.x,bot.z));if(once("dist"))xp(3);
      card("🤖 작은 배달 로봇","거리 계산",`<div class="sp-face">◔ ◔</div><p>"${E(pl.label)}까지요. 직선 ${Math.round(dd)}m, 길 따라 ${Math.round(pd)}m${up>3?`, 오르막 ${Math.round(up)}m. 체감은 ${Math.round(pd+up*12)}m쯤`:""}이에요. 거리는 숫자로 배웠는데, 오르막은 바퀴로 배웠어요."</p>`,[["닫기",G.closeCard,true]]);}],
    ["하이파이브!",()=>{if(once("hi5")){xp(1);st(2);}card("🤖 작은 배달 로봇","",`<div class="sp-face">^ ^</div><p>로봇에게는 팔이 없다. 대신 화면 속 눈이 웃는 모양이 됐다. 손바닥이 조금 민망하다.</p>`,[["닫기",G.closeCard,true]]);}],
    ["닫기",G.closeCard]]);}

/* ───────── 유영재 교수 (실명 NPC, 본인 허락 2026-11-29) ─────────
   arch는 "prof"라 모델, 마음 시스템은 그대로 쓰고, fixed 표시로 강의 담당 교수 무작위 배정에서는 빠진다.
   일정: 아침 느티나무 커피 → 138동 → 점심(공대 쪽 식당) → 화, 목 오후엔 301동 실험실 → 138동, 저녁 6시 반 퇴근. 밤과 주말에는 나오지 않는다. */
let PROF=null,NEUTI=null,LUNCH=null;
const PNAME="유영재 교수";
function profSched(){const s=[],put=(h0,h1,b)=>b&&s.push({h0,h1,b}),w=WD();
  put(0,24,G.OUT_GATE);
  if(w<5){put(8.6,9.4,NEUTI||B138);put(9.4,12,B138);put(12,12.9,LUNCH||"LUNCH");
    if(w===1||w===3){put(12.9,15.8,BANX||B138);put(15.8,18.5,B138);}else put(12.9,18.5,B138);
  }
  return s;}
function mkProf(){const near=(list,b)=>{let best=null,bd=1e9;for(const x of list||[]){const d=Math.hypot(x.c[0]-b.c[0],x.c[1]-b.c[1]);if(d<bd){bd=d;best=x;}}return best;};
  NEUTI=(G.NAMED||[]).find(x=>/느티나무/.test(x.name||""))||null;LUNCH=BANX?near(G.FOODS,BANX):near(G.FOODS,B138);
  const id=G.npcs.reduce((m,n)=>Math.max(m,n.id),-1)+1;const d=G.NODES[B138.door]||B138.c;
  const n={id,arch:"prof",name:PNAME,x:d[0],z:d[1],path:[],loc:null,dest:null,vis:false,sched:[],rum:new Set(),rel:0,talked:-1,quest:null,met:false,pref:LUNCH||(G.FOODS||[])[0],bubble:null,bubT:0,
    fixed:true,home:G.OUT_GATE,lab:B138,office:B138,tt:[]};
  n.obj=G.person("#ff8f6b");G.scene.add(n.obj);
  const dotG=new THREE.SphereGeometry(0.16,8,6);n.dot=new THREE.Mesh(dotG,new THREE.MeshBasicMaterial({color:"#e9776b"}));n.dot.position.y=2.35;n.dot.visible=false;n.obj.add(n.dot);
  n.ring=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.07,6,20),new THREE.MeshBasicMaterial({color:"#f0b33a"}));n.ring.rotation.x=Math.PI/2;n.ring.position.y=0.05;n.ring.visible=false;n.obj.add(n.ring);
  // 옆구리에 낀 노트북 (작은 표시)
  const lap=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.32,0.42),new THREE.MeshLambertMaterial({color:"#3a4048"}));lap.position.set(0.34,0.78,0.02);n.obj.add(lap);
  n.sched=profSched();n._sd=DAY();
  // 처음엔 일정상 있어야 할 곳(건물 안, 정문 밖)에서 시작한다
  {const h=H();let t=G.OUT_GATE;for(const x of n.sched)if(h>=x.h0&&h<x.h1&&x.b!=="LUNCH")t=x.b;n.loc=t;t.occ=(t.occ||0)+1;n.vis=false;n.obj.visible=false;}
  G.npcs.push(n);PROF=n;try{window.Mind&&Mind.mindOf&&Mind.mindOf(n);}catch(e){}
  // assets.js가 이미 몸을 바꾼 뒤라면 같은 방식으로 교수 모델을 입힌다
  try{const A=window.ASSETS;if(A&&A.ready&&A.makePerson){const old=n.obj.children.filter(c=>c.isMesh&&c.position.y>0.3&&c.position.y<1.6&&c!==lap);for(const o of old)n.obj.remove(o);const m=A.makePerson("prof");m.scale.multiplyScalar(1/n.obj.scale.x);n.obj.add(m);n.obj.userData.model=m;}}catch(e){}}
function profFrame(){if(!PROF)return;if(PROF._sd!==DAY()){PROF._sd=DAY();PROF.sched=profSched();}}
const PROFSAY=["그거 로봇으로 해 보면 어때요?","From agentic to physical!","데모는 박수 칠 사람이 있어야 잘 돼요","오늘 간식 당번이 누구였죠?","타우 산책시킬 사람?","오늘 세미나 몇 시였죠?","301동 다녀올게요. 실험이 잘 돼야 할 텐데","월드 모델로 예측해 보면… 셔틀은 5분 뒤에 와요","실패 데이터도 데이터예요","파이 또 턱에 걸렸대요?"];
const TOPICS=[["에이전트에서 피지컬로","화면 속 에이전트는 이제 꽤 일을 잘해요. 웹도 쓰고 코드도 짜고. 그런데 진짜 세상은 되돌리기가 안 되잖아요. 그래서 몸이 있는 AI, 피지컬 AI로 가는 중이에요."],
 ["월드 모델","로봇이 움직이기 전에 '이렇게 하면 세상이 어떻게 바뀔까'를 머릿속으로 먼저 돌려 보게 하는 거예요. 사람도 컵 잡기 전에 대충 예상하잖아요. 그걸 모델한테 가르치는 거죠."],
 ["생각하면서 움직이기","로봇은 생각이 끝날 때까지 기다려 주지 않아요. 생각하면서 동시에 움직여야 동작이 안 끊겨요. 사람 손이 그렇게 하거든요."],
 ["로봇의 장부","배달 로봇이 진짜 돈이 되는지 계산해 봤어요. 전기료, 고장, 사람이 들어 줘야 하는 순간까지. 연구는 멋있는데 장부는 냉정하더라고요. 138동 앞 그 작은 친구가 산 증인이에요."],
 ["게임도 데이터","사람이 컴퓨터로 하는 일, 게임 같은 것도 다 행동 데이터예요. 그걸로 먼저 배우고 로봇 몸으로 옮기는 거죠. 그러니까 게임 열심히 하는 것도… 반쯤은 연구예요."],
 ["말소리와 의미","말소리에도 의미가 묻어 있을까? 언어 모델도 '키키'를 뾰족하다고 느낄까? 한국어로 생각하다 영어로 계산하면 더 잘 풀까? 이런 질문도 진지하게 해요."]];
function profWhere(){const L=PROF.loc;const h=H();
  if(G.P.inside===B138)return "어, 5층까지 올라왔어요? 그 계단 찾기 어렵죠.";
  if(BANX&&G.P.inside===BANX)return "실험 보러 왔어요? 로봇이 오늘은 말을 좀 잘 듣네요.";
  if(G.P.inside&&G.P.inside.k==="food")return "밥은 먹었어요? 여기 오늘 메뉴 괜찮아요.";
  if(G.P.inside&&NEUTI&&G.P.inside===NEUTI)return "커피 한 잔 하러 왔어요. 여기 커피 마셔야 하루가 켜져요.";
  if(h>=20||h<6)return "아직 안 갔어요? 늦었으니 얼른 들어가요. 로봇들도 충전하러 갔어요.";
  return pk(["아, 안녕하세요. 회의 가는 길이라 잠깐만 얘기할 수 있어요.","안녕하세요! 날씨 좋네요. 로봇 데리고 나오기 딱 좋은 날이에요.","오, 반가워요. 어디 가는 길이에요?"]);}
function profTalk(back){const P=G.P,first=!PROF.met;found("prof");
  if(!PROF.met){PROF.met=true;P.rep++;}if(PROF.talked!==DAY()){PROF.talked=DAY();PROF.rel++;if(cnt("profDays")===3)title("교수님 단골");}
  const r=role(),btns=[];back=back||(P.inside?toBuilding(P.inside):G.closeCard);
  btns.push(["🔬 요즘 무슨 연구 하세요?",()=>{const i=(S.n.topic||0)%TOPICS.length;S.n.topic=(S.n.topic||0)+1;save();if(!S.day["tp"+i]){S.day["tp"+i]=1;save();xp(6,"연구 이야기");}
    const seen=TOPICS.filter((_,k)=>S.day["tp"+k]).length;if(seen===TOPICS.length&&!S.n.allTopics){S.n.allTopics=1;save();title("연구 이야기 수집가");}
    card(PNAME,TOPICS[i][0],`<p>"${E(TOPICS[i][1])}"</p><p class="note">들은 이야기 ${seen}/${TOPICS.length}</p>`,[["다른 얘기도 듣기",()=>btns[0][1](),true],["돌아가기",()=>profTalk(back)]]);},true]);
  const RB={student:["🎓 대학원 진학이 궁금해요",()=>{if(!P.quests.some(q=>q.kind==="snupi")){P.quests.unshift({rpg:true,kind:"snupi",type:"rpg",target:B138,title:"🧪 컴퓨터연구소 5층 512호 세미나 구경 가기",from:{name:PNAME,rel:0},done:false});G.markSide&&G.markSide();}
      say2("관심 있으면 세미나부터 들어 봐요. 컴퓨터연구소 5층 512호. 건물 안내판엔 4층까지라고 돼 있는데, 계단 끝까지 올라오면 돼요.","퀘스트: 512호 세미나 구경 가기");}],
   grad:["📈 논문 진도 보고드리기",()=>{if(!once("profPaper")){say2("오늘은 이미 들었어요. 잘 가고 있으니까 오늘은 일찍 들어가요.");return;}const p=(RP()&&RP().R.s.paper)||0;
      if(p>=60){try{RP().mental(8);}catch(e){}xp(25,"면담");say2("좋네요. 그림만 조금 다듬으면 되겠어요. 로봇 데모 영상 하나 붙이면 더 좋고요.","멘탈 +8");}
      else{try{RP().stat("paper",6,0,100);}catch(e){}xp(15,"면담");say2("음, 실험 하나만 더 해 볼래요? 로봇으로 직접. 시뮬레이션이랑 다르게 나오면 그게 논문이에요.","논문 +6%");}}],
   prof:["🤝 공동연구 제안하기",()=>{if(!once("profCollab")){say2("이미 얘기한 거 진행해 봐요. 메일 기다릴게요.");return;}try{RP().stat("prop",8,0,100);}catch(e){}xp(20,"공동연구");say2("좋죠! 우리 로봇 써도 돼요. 대신 데모 날엔 같이 박수 쳐 주는 걸로.","연구비 제안서 +8%");}],
   staff:["🗂 결재 서류 전달하기",()=>{if(once("profDoc"))xp(10,"결재");say2("아, 로봇 부품 구매 건이요? 빨리 처리해 주시면 파이가 직접 감사 인사 드리러 갈 거예요. 아마 턱에 걸리겠지만.");}],
   hiker:["⛰ 관악산 얘기하기",()=>{if(once("profHike"))xp(8);say2("로봇 데리고 연주대까지 올라가 보는 게 꿈이에요. 아직은 첫 계단에서 막혀요. 공대 언덕도 벅찬걸요.");}]};
  if(RB[r])btns.push(RB[r]);
  btns.push(["🤖 로봇들은 잘 있어요?",()=>{const hn=S.humName;say2(`파이는 오늘도 순찰 중이에요. 지금까지 사람들이 ${S.n.rescue||0}번 구해 줬대요. 타우는 301동 앞에서 산책하는데, 파이보다 딱 두 배 빨라요. 이름값을 하죠. ${hn?`그리고 512호 휴머노이드 '${hn}'는 요즘 수건 개기 연습 중이에요. 이름 누가 지었는지 모르겠는데 다들 그렇게 불러요.`:"512호 휴머노이드는 아직 이름이 없어요. 누가 좀 지어 줬으면 좋겠는데."}`);}]);
  if(!S.n.selfie)btns.push(["📸 같이 사진 찍어도 될까요?",()=>{S.n.selfie=1;save();G.badge("snupi_selfie","교수님과 한 컷");egg("sp_selfie");xp(10);say2("그럼요. …브이 말고 이렇게, π!","손가락으로 π 모양을 만들어 보이셨다. 찰칵.");}]);
  if((S.n.profDays||0)>=2||S.found.mirror)btns.push(["🕹 혹시… 이 게임 만드신 분이세요?",()=>{egg("sp_creator");say2(`음… 글쎄요. 그런데 이 캠퍼스, 건물 수가 이상하게 정확하지 않아요? ${(G.B||[]).length}동. 아, 그리고 5층은 지도에 안 나와요. 일부러요.`);}]);
  btns.push(["인사하고 헤어진다",back]);
  function say2(line,note){card(PNAME,"컴퓨터공학부, 138동 509호",`<p>"${E(line)}"</p>${note?`<p class="note">${E(note)}</p>`:""}`,[["더 이야기하기",()=>profTalk(back),true],["인사하고 헤어진다",back]]);}
  card(PNAME,"컴퓨터공학부, 138동 509호"+(PROF.rel>1?`, 친밀도 ${PROF.rel}`:""),`<p>"${E(profWhere())}"</p>${first?`<p class="note">옆구리에 노트북을 끼고 있다. 노트북 뒷면에 작은 π 스티커.</p>`:""}`,btns);}

/* ───────── 512호 새 이스터에그: 리뷰 결과, GPU 대기열, 휴머노이드 이름 ───────── */
const R2=["Please compare with more baselines.","The novelty is unclear to me.","Why not just use a bigger model?","Missing reference: (리뷰어 본인 논문으로 추정)","The robot should also fold laundry.","I did not read the appendix, but…"];
function review(b){if(!once("review")){G.toast("오늘 메일함은 조용하다. 내일 또 확인하자");lab(b);return;}
  const sc=[5+Math.floor(rr()*4),2+Math.floor(rr()*3),4+Math.floor(rr()*4)];
  card("📧 리뷰 결과 도착","512호, 누군가의 모니터",`<p>옆자리 연구원이 손짓한다. "같이 봐 줄래요? 무서워서 혼자 못 열겠어요."</p>
    <div class="sp-led">Reviewer 1: <b>${sc[0]}</b>/10 — "Interesting idea. Clear writing."<br>Reviewer 2: <b style="color:#ff9a8a">${sc[1]}</b>/10 — "${E(pk(R2))}"<br>Reviewer 3: <b>${sc[2]}</b>/10 — "Real robot experiments are convincing."</div>
    <p>반박문(rebuttal)을 어떻게 쓸까?</p>`,[
    ["🧪 실험을 추가한다 (2시간, 체력 −12)",()=>rebut(b,0.68,()=>{G.skipMinutes(120);st(-12);}),true],
    ["✍️ 정중하게 반박한다 (30분)",()=>rebut(b,0.5,()=>G.skipMinutes(30))],
    ["🔥 리뷰어 2에게 감정을 담는다",()=>rebut(b,0.12,()=>G.skipMinutes(10),true)]]);}
function rebut(b,p,cost,angry){cost();const ok=rr()<p;let html;
  if(ok){xp(40,"Accept");try{if(role()==="grad")RP().stat("paper",8,0,100);}catch(e){}cnt("accept");if(S.n.accept===1){title("Accept 받은 자");G.badge("snupi_accept","첫 Accept");}
    G.post("익명","컴연 5층에서 비명 들렸는데 좋은 비명이었음");html=`<p><b>🎉 Accept!</b> ${angry?"…어떻게 된 거지? 리뷰어 2가 '열정이 느껴진다'며 점수를 올렸다.":"리뷰어 2가 점수를 2점 올렸다. 연구실에 박수가 터진다. 누군가 냉장고에서 케이크를 꺼낸다."}</p><p class="note">경험치 +40</p>`;}
  else{xp(8);try{RP().mental(-5);}catch(e){}html=`<p><b>Reject.</b> ${angry?"메타 리뷰: '반박문의 어조가 부적절함.' 연구실이 조용해졌다.":"메타 리뷰: '아깝지만 다음 기회에.'"} 옆자리 연구원이 담담하게 말한다. "괜찮아요. 고칠 데를 알려 준 거니까요." 잠시 뒤 단톡방에 교수님 메시지가 뜬다. "수고했어요. 오늘은 맛있는 거 먹고 일찍 들어가요."</p><p class="note">경험치 +8</p>`;}
  card("📧 리뷰 결과","512호",html,[["연구실 둘러보기",()=>lab(b),true]]);}
function gpu(b){const q=3+hashS("gpu"+DAY()+Math.floor(H()))%22;
  card("🔥 GPU 대기열","512호 터미널",`<div class="sp-led">$ queue status<br>내 작업 순서: <b>${q}번째</b>, 예상 대기 ${q*7}분<br>지금 GPU를 쓰는 사람: 옆자리 (점심 먹으러 감)</div>`,[
    ["얌전히 기다린다 (1시간)",()=>{G.skipMinutes(60);train(b,false);},true],
    ["옆자리 GPU 하나를 몰래 빌린다",()=>{if(rr()<0.45){G.P.rep=Math.max(0,G.P.rep-1);card("🔥 GPU 대기열","512호",`<p>바로 들켰다. 옆자리 주인이 커피를 들고 돌아와 조용히 모니터를 가리킨다: <span class="sp-post">내 GPU 건드리면 리뷰어 2가 된다</span></p><p class="note">인맥 −1</p>`,[["사과하고 기다린다",()=>{G.skipMinutes(60);train(b,false);},true],["연구실 둘러보기",()=>lab(b)]]);}else train(b,true);}],
    ["연구실 둘러보기",()=>lab(b)]]);}
function train(b,sneaky){const l0=(2+rr()).toFixed(2),ok=rr()<0.75,l1=ok?(0.2+rr()*0.4).toFixed(2):"NaN";cnt("train");xp(ok?12:5,"학습");
  try{if(role()==="grad")RP().stat("paper",ok?4:0,0,100);}catch(e){}
  card("🔥 학습 결과","512호 터미널",`<div class="sp-led">epoch 1 &nbsp;loss ${l0}<br>epoch 5 &nbsp;loss ${ok?(l0*0.5).toFixed(2):(l0*0.8).toFixed(2)}<br>epoch 10 loss <b style="color:${ok?"#9dff9a":"#ff9a8a"}">${l1}</b> ${ok?"✓":"✗"}</div><p>${ok?(sneaky?"몰래 빌린 GPU로 학습이 끝났다. 아무도 모른다. 아마도.":"loss가 예쁘게 내려갔다. 그래프를 캡처해 단톡방에 올렸다."):"loss가 NaN이 됐다. 학습률을 10배 잘못 넣었다. 다들 한 번씩 하는 실수라며 어깨를 두드려 준다."}</p>`,[["연구실 둘러보기",()=>lab(b),true]]);}
function nameBot(b){const cur=S.humName;
  card("🤖 휴머노이드 이름표","512호 구석",`<p>${cur?`휴머노이드 가슴팍 이름표: <span class="sp-post">${E(cur)}</span>. 전원 버튼을 누르자 눈이 켜지며 말한다. "${E(cur)}입니다. 오늘은 수건 개기를 배웠어요. 아직 망토가 돼요."`:"충전 중인 휴머노이드 가슴팍에 빈 이름표가 붙어 있다. 아래에 작은 글씨: '이름 지어 주세요 (연구실 일동)'."}</p>
    <p><input id="sp-name" maxlength="10" placeholder="이름 (10자 이내)" style="width:100%;box-sizing:border-box;padding:6px 8px;border-radius:6px;border:1px solid var(--line);background:#0f1a24;color:inherit"></p>`,[
    ["이름표에 적는다",()=>{const v=(document.getElementById("sp-name").value||"").trim().slice(0,10);if(!v){G.toast("이름을 적어 주세요");return;}const fresh=!S.humName;S.humName=v;save();if(fresh){xp(10,"작명");egg("sp_name");}G.post("익명",`컴연 5층 휴머노이드 이름이 '${v}'래`);nameBot(b);},true],
    ["연구실 둘러보기",()=>lab(b)]]);
  setTimeout(()=>{const i=document.getElementById("sp-name");if(i){i.addEventListener("keydown",e=>e.stopPropagation());}},0);}
function seminarDone(){const q=G.P.quests.find(q=>q.kind==="snupi"&&!q.done);if(!q)return "";G.P.quests=G.P.quests.filter(x=>x!==q);xp(30,"세미나");G.P.rep+=1;G.markSide&&G.markSide();
  return `<p class="note">🧪 마침 랩 세미나 중이다. 뒷자리에 앉아 '월드 모델' 발표를 끝까지 들었다. 질문도 하나 했다. 퀘스트 완료, 경험치 +30, 인맥 +1</p>`;}

/* ───────── 밤의 512호: 사람은 퇴근했고 로봇만 남는다 ───────── */
const NIGHT=["휴머노이드가 혼자 수건을 개고 있다. 한 장 개고, 풀고, 다시 갠다. 아침에 오는 사람들은 수건이 왜 반듯한지 모른다.",
 "로봇 팔 두 대가 마주 보고 가위바위보를 하는 것처럼 보인다. 리더가 내면 팔로워가 똑같이 따라 내서 승부가 안 난다.",
 "파이가 충전대에서 초록 불빛으로 숨 쉬듯 깜빡인다. 화면에는 'zZ'. 누가 덮어 줬는지 등에 수건이 한 장 올려져 있다.",
 "휴머노이드가 화이트보드 앞에 서서 한참 보더니 지우개로 구석의 낙서 하나만 조심스럽게 지운다. 자기 얼굴 그림이었다."];
function nightPeek(b){egg("sp_nightshift");if(once("nightPeek"))xp(5,"로봇들의 밤");
  card("512호 문틈","사람들은 다 퇴근했다",`<p>${E(pk(NIGHT))}</p><p class="note">밤의 5층에는 로봇만 남는다.</p>`,[["한 번 더 본다",()=>nightPeek(b),true],["복도로",()=>floor5(b)]]);}

/* ───────── 512호: 휴머노이드와 탁구. 로봇은 내가 직전에 친 쪽을 예측한다 ───────── */
const DIRS=[["왼쪽으로 친다","왼쪽을","왼쪽을"],["가운데로 친다","가운데를","가운데를"],["오른쪽으로 친다","오른쪽을","오른쪽을"]];
function pong(b,st0){if(humOut()){G.toast("휴머노이드는 산책 중이다. 5시에 돌아온다");lab(b);return;}
  const g=st0||{r:0,me:0,bot:0,last:-1,log:""};
  if(g.r>=3){const win=g.me>g.bot;let note="";
    if(win){if(once("pongWin")){xp(10,"탁구");note="경험치 +10";}egg("sp_pong");}else if(once("pongLose")){xp(4,"탁구");note="경험치 +4";}
    card("🏓 탁구",`${g.me} : ${g.bot}`,`<p>${win?`이겼다. ${E(S.humName||"휴머노이드")}가 라켓을 내려놓는다. "같은 쪽으로 두 번 안 치시네요. 방금 학습했어요."`:`졌다. ${E(S.humName||"휴머노이드")}가 말한다. "다음 공을 예측했어요. 사람은 방금 친 쪽으로 또 치거든요."`}</p>${note?`<p class="note">${note}</p>`:""}`,[["한 판 더",()=>pong(b),true],["연구실 둘러보기",()=>lab(b)]]);return;}
  card("🏓 탁구",`${g.r+1}번째 공, ${g.me} : ${g.bot}`,`<p>접이식 탁구대 건너편에서 ${E(S.humName||"휴머노이드")}가 라켓을 든다. 눈 화면에 '다음 행동 예측 중'.</p>${g.log?`<p class="note">${E(g.log)}</p>`:""}`,
    DIRS.map((d,i)=>[d[0],()=>{const guess=g.last<0||rr()<0.3?Math.floor(rr()*3):g.last;const hit=guess===i;
      pong(b,{r:g.r+1,me:g.me+(hit?0:1),bot:g.bot+(hit?1:0),last:i,log:hit?`${d[1]} 읽혔다. 공이 그대로 돌아와 내 쪽에 꽂혔다.`:`로봇은 ${DIRS[guess][2]} 지키고 있었다. 득점!`});},i===1]));}

/* ───────── 네 발 로봇 '타우(τ)' — 301동 앞. 파이보다 딱 두 배 빠르다 ───────── */
const dog={o:null,pts:[],i:0,x:0,z:0,yaw:0,wait:0,legs:[],eyes:[],tail:null,follow:0,sit:0,ph:0};
function mkDog(){const T=THREE,g=new T.Group();const dark=new T.MeshLambertMaterial({color:"#2a2f35"}),yel=new T.MeshLambertMaterial({color:"#f2c230"}),eye=new T.MeshBasicMaterial({color:"#8fe3ff"});
  const body=new T.Mesh(new T.BoxGeometry(0.34,0.2,0.72),yel);body.position.y=0.5;g.add(body);
  const head=new T.Mesh(new T.BoxGeometry(0.24,0.18,0.22),dark);head.position.set(0,0.58,0.44);g.add(head);
  for(const s of [-1,1]){const e=new T.Mesh(new T.PlaneGeometry(0.05,0.05),eye);e.position.set(s*0.06,0.6,0.552);g.add(e);dog.eyes.push(e);}
  const lg=new T.BoxGeometry(0.07,0.42,0.07);lg.translate(0,-0.21,0);
  for(const z of [-0.26,0.26])for(const s of [-1,1]){const l=new T.Mesh(lg,dark);l.position.set(s*0.17,0.44,z);g.add(l);dog.legs.push(l);}
  const tail=new T.Mesh(new T.BoxGeometry(0.03,0.03,0.2),dark);tail.position.set(0,0.62,-0.44);g.add(tail);dog.tail=tail;return g;}
function dogStep(rdt){const o=dog.o;if(!o)return;const p=G.P,dt=Math.min(0.1,rdt||0.016),now=performance.now();
  const far=Math.hypot(p.x-dog.x,p.z-dog.z);if(far>220){o.visible=false;return;}o.visible=!p.inside;
  let moving=false,tx=null,tz=null;const rest=charging();
  if(dog.sit>0)dog.sit-=dt;
  if(rest){tx=dog.pts[0][0];tz=dog.pts[0][1];}
  else if(dog.follow>0){dog.follow-=dt;if(far>60)dog.follow=0;else if(far>1.9){tx=p.x;tz=p.z;}}
  else if(dog.sit<=0){if(dog.wait>0)dog.wait-=dt;else if(far>1.5){const t=dog.pts[dog.i%dog.pts.length];tx=t[0];tz=t[1];}}
  if(tx!==null&&dog.sit<=0){const dx=tx-dog.x,dz=tz-dog.z,d=Math.hypot(dx,dz);
    if(d<0.25){if(!rest&&dog.follow<=0){dog.i++;dog.wait=1+rr()*4;}}
    else{const ty=Math.atan2(dx,dz);let dy=ty-dog.yaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;dog.yaw+=dy*Math.min(1,dt*5);
      if(Math.abs(dy)<0.7){const s=Math.min(d,2.2*dt);dog.x+=dx/d*s;dog.z+=dz/d*s;moving=true;}}}
  if(moving)dog.ph+=dt*11;const sw=moving?Math.sin(dog.ph)*0.5:0,down=dog.sit>0||(rest&&!moving);
  dog.legs.forEach((l,k)=>{l.rotation.x=down?(k<2?1.1:-1.1):(k%3===0?sw:-sw);});
  dog.tail.rotation.y=(dog.follow>0||dog.sit>0)?Math.sin(now/90)*0.7:0;
  for(const e of dog.eyes)e.scale.y=rest?0.15:((now%4100)<110?0.15:1);
  o.position.set(dog.x,G.standingHeight(dog.x,dog.z)-(down?0.2:0),dog.z);o.rotation.y=dog.yaw;}
const nearDog=()=>{const p=G.P;return dog.o&&dog.o.visible&&!p.inside&&!p.riding&&Math.hypot(p.x-dog.x,p.z-dog.z)<2.6;};
const DOGLINES=["삑삑! (번역: 저는 타우예요. 파이보다 딱 두 배 빨라요. 이름값은 해야죠.)","삐빅. (번역: 계단을 내려갈 수 있어요. 올라가는 건 연습 중이에요.)",
 "삑, 삑삑. (번역: 공대 언덕을 뛰어 올라간 적이 있어요. 내려올 때는 사람이 들어 줬어요.)","삐이익. (번역: 저한테 간식을 주려는 분이 많은데, 저는 전기만 먹어요.)","삑! (번역: 파이가 턱에 걸리면 제가 먼저 달려가요. 도와주지는 못하고 옆에 앉아 있어요.)"];
function dogCard(){egg("sp_tau");if(once("tauDay")){const d=cnt("tauDays");if(d===3)title("타우의 산책 친구");}
  if(charging()){card("🐕 네 발 로봇 타우","충전 중",`<div class="sp-face">— —</div><p>엎드린 채 꼬리 쪽 충전 단자에 초록 불이 들어와 있다. 가끔 다리가 움찔한다. 달리는 꿈을 꾸는 모양이다.</p>`,[["조용히 둔다",G.closeCard,true]]);return;}
  card("🐕 네 발 로봇 타우","301동 앞, 산책 중",`<div class="sp-face">${pk(["◕ ◕","• •","◠ ◠"])}</div><p>${E(pk(DOGLINES))}</p><p class="note">같이 산책한 날 ${S.n.tauDays||0}일</p>`,[
    ["쓰다듬는다",()=>{if(once("tauPet")){xp(2);st(2);}dog.sit=3;G.closeCard();G.toast("타우가 꼬리를 흔든다. 금속인데 따뜻하다. 모터 열이다");},true],
    ["\"앉아!\"",()=>{const ok=rr()<0.65;if(ok)dog.sit=7;if(once("tauSit"))xp(3);card("🐕 네 발 로봇 타우","",`<div class="sp-face">${ok?"^ ^":"@ @"}</div><p>${ok?"타우가 뒷다리를 접고 앉는다. 꼬리가 바닥을 탁탁 친다. 삑! (번역: 이건 배웠어요.)":"타우가 잠깐 생각하더니 뒤로 한 바퀴 굴렀다. 삐빅… (번역: '앉아'와 '굴러'가 학습 데이터에서 가까이 있었어요.)"}</p>`,[["닫기",G.closeCard,true]]);}],
    ["같이 산책한다",()=>{dog.follow=45;dog.sit=0;if(once("tauWalk")){xp(5,"산책");G.P.rep+=1;}G.closeCard();G.toast("타우가 뒤를 따라온다. 잠깐 걷다 보면 제자리로 돌아간다");}],
    ["닫기",G.closeCard]]);}

/* ───────── 산책하는 휴머노이드 — 평일 오후 2~5시, 138동 앞 ───────── */
const hum={o:null,pts:[],i:0,x:0,z:0,yaw:0,wait:0,legs:[],ph:0};
const humOut=()=>{try{const h=H();return WD()<5&&h>=14&&h<17;}catch(e){return false;}};
function mkHum(){const T=THREE,g=new T.Group();const wh=new T.MeshLambertMaterial({color:"#eef1f4"}),dk=new T.MeshLambertMaterial({color:"#27303a"}),bl=new T.MeshLambertMaterial({color:"#2d6fb3"});
  const torso=new T.Mesh(new T.BoxGeometry(0.46,0.6,0.26),wh);torso.position.y=1.12;g.add(torso);
  const chest=new T.Mesh(new T.BoxGeometry(0.2,0.08,0.02),bl);chest.position.set(0,1.26,0.14);g.add(chest);
  const head=new T.Mesh(new T.BoxGeometry(0.28,0.26,0.26),wh);head.position.y=1.62;g.add(head);
  const visor=new T.Mesh(new T.PlaneGeometry(0.22,0.1),new T.MeshBasicMaterial({color:"#0e1a24"}));visor.position.set(0,1.63,0.132);g.add(visor);
  const eyes=new T.Mesh(new T.PlaneGeometry(0.14,0.03),new T.MeshBasicMaterial({color:"#8fe3ff"}));eyes.position.set(0,1.63,0.134);g.add(eyes);
  const ag=new T.BoxGeometry(0.1,0.5,0.1);ag.translate(0,-0.22,0);
  for(const s of [-1,1]){const a=new T.Mesh(ag,wh);a.position.set(s*0.3,1.36,0.04);a.rotation.x=-1.1;g.add(a);}
  const towel=new T.Mesh(new T.BoxGeometry(0.5,0.03,0.3),bl);towel.position.set(0,1.14,0.46);g.add(towel);
  const lg=new T.BoxGeometry(0.14,0.8,0.14);lg.translate(0,-0.4,0);
  for(const s of [-1,1]){const l=new T.Mesh(lg,dk);l.position.set(s*0.12,0.82,0);g.add(l);hum.legs.push(l);}
  return g;}
function humStep(rdt){const o=hum.o;if(!o)return;const p=G.P,dt=Math.min(0.1,rdt||0.016);
  if(!humOut()){o.visible=false;return;}
  const far=Math.hypot(p.x-hum.x,p.z-hum.z);if(far>220){o.visible=false;return;}o.visible=!p.inside;
  let moving=false;if(hum.wait>0)hum.wait-=dt;else if(far>1.7){const t=hum.pts[hum.i%hum.pts.length],dx=t[0]-hum.x,dz=t[1]-hum.z,d=Math.hypot(dx,dz);
    if(d<0.25){hum.i++;hum.wait=2+rr()*4;}else{const ty=Math.atan2(dx,dz);let dy=ty-hum.yaw;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;hum.yaw+=dy*Math.min(1,dt*2.5);
      if(Math.abs(dy)<0.5){const s=Math.min(d,0.8*dt);hum.x+=dx/d*s;hum.z+=dz/d*s;moving=true;}}}
  if(moving)hum.ph+=dt*5;const sw=moving?Math.sin(hum.ph)*0.35:0;hum.legs[0].rotation.x=sw;hum.legs[1].rotation.x=-sw;
  o.position.set(hum.x,G.standingHeight(hum.x,hum.z),hum.z);o.rotation.y=hum.yaw;}
const nearHum=()=>{const p=G.P;return hum.o&&hum.o.visible&&!p.inside&&!p.riding&&Math.hypot(p.x-hum.x,p.z-hum.z)<2.8;};
const HUMLINES=["안녕하세요. 지금은 걷기를 연습하고 있어요. 계단은 다음 학기 목표예요.","수건을 들고 나왔어요. 밖에서 개면 바람 때문에 난이도가 올라가거든요.",
 "저 작은 로봇이 파이예요. 제가 턱에서 세 번 꺼내 줬어요. 그 애는 한 번도 기억을 못 해요.","연구실 분들은 여섯 시면 집에 가요. 그다음은 제 연습 시간이에요. 아침에 수건이 반듯하면 저예요.",
 "교수님이 저한테도 '오늘은 여기까지 하고 쉬어요' 하세요. 저는 충전이 쉬는 거라서 조금 헷갈려요."];
function humCard(){egg("sp_walk");const nm=S.humName||"이름 없는 휴머노이드";
  card("🤖 "+nm,"138동 앞, 산책 중 (오후 2~5시)",`<div class="sp-face">${pk(["◕ ◕","• •","◠ ◠"])}</div><p>"${E(pk(HUMLINES))}"</p>`,[
    ["수건 개는 걸 구경한다",()=>{const ok=rr()<0.5;if(once("humTowel"))xp(4,"구경");card("🤖 "+nm,"",`<div class="sp-face">${ok?"^ ^":"> <"}</div><p>${ok?"네 귀를 맞춰 반듯하게 접었다. 지나가던 사람들이 박수를 친다. 휴머노이드가 수건을 다시 펴서 한 번 더 접는다. 앙코르인 모양이다.":"바람이 불어 수건이 얼굴에 감겼다. \"시야가 가려졌어요. 하지만 이것도 데이터예요.\""}</p>`,[["닫기",G.closeCard,true]]);},true],
    ["하이파이브!",()=>{egg("sp_hi5");if(once("humHi5")){xp(2);st(2);}card("🤖 "+nm,"",`<div class="sp-face">^ ^</div><p>수건을 한 손에 옮겨 쥐고 손바닥을 맞대 준다. 찰싹. 파이한테 못 받은 하이파이브를 여기서 받았다.</p>`,[["닫기",G.closeCard,true]]);}],
    ["이름을 불러 본다",()=>{card("🤖 "+nm,"",`<div class="sp-face">${S.humName?"◠ ◠":"? ?"}</div><p>${S.humName?`"네! ${E(S.humName)}입니다. …제 이름 맞죠? 아직 가끔 헷갈려요."`:"\"저는 아직 이름이 없어요. 512호 거치대에 빈 이름표가 있는데, 지어 주실래요?\""}</p>`,[["닫기",G.closeCard,true]]);}],
    ["닫기",G.closeCard]]);}

/* ───────── 전설 팩 (도감에 섞인다) ───────── */
const PACK={id:"p05-5f",name:"관악 전설: 5층",about:"138동 5층과 301동. 연구 소개는 공개 홈페이지 기반, 사건은 각색.",
 items:{snupi_photo:ITEMS.snupi_photo},
 legends:[{id:"fifthlight",name:"4층 건물의 5층 불빛",cat:"실화",emoji:"🪟",
  teaser:"컴퓨터연구소는 4층 건물인데, 밤에 보면 5층 창문에 불이 켜져 있대. 사람은 다 퇴근했는데 창가에서 팔 같은 게 움직인다던데.",
  lore:"컴퓨터연구소(138동) 5층에는 실제로 에이전트와 로봇을 함께 연구하는 연구실이 있다. 좌우명은 'From Agentic to Physical Intelligence'. 화면 속에서 일하는 AI 에이전트에서 출발해 현실에서 몸을 움직이는 AI까지 가겠다는 뜻이다. 언어, 이미지, 영상, 소리를 함께 다루는 멀티모달 에이전트, 행동에 따라 세상이 어떻게 바뀔지 예측하는 월드 모델, 로봇이 생각하면서 끊김 없이 움직이게 하는 정책, 작은 기기에서도 도는 AI, 그리고 안전한 AI를 연구한다고 한다. 창가에서 움직이던 팔은 낮에 사람이 잡고 시연하는 텔레오퍼레이션 로봇이었다. 밤 불빛의 정체는 유령도 야근도 아니었다. 사람들이 퇴근한 뒤 혼자 수건 개기를 연습하는 로봇이었다.",
  src:"SNU PI Lab 홈페이지(pi.snu.ac.kr) 연구 소개, 위치(138동 512호). 밤 장면은 게임용 각색.",
  steps:[{at:{dong:"138",r:32},when:{night:true},stay:6,title:"138동 꼭대기 창문 올려다보기",txt:"건물 불이 거의 다 꺼졌다. 그런데 지도에 없는 높이, 꼭대기 창문 하나만 환하다. 창가에서 팔처럼 생긴 것이 천천히 컵을 집었다 놓는다."},
   {at:{dong:SITE.annex},title:"공대에서 같은 팔 찾기",txt:"공대 복도 끝, '로봇 실험 중' 종이가 붙은 문틈으로 아까 창문에서 본 것과 똑같이 생긴 로봇 팔이 보인다. 두 건물을 오가며 일하는 사람들인 모양이다."},
   {at:{dong:"138"},title:"5층 512호 문 두드리기",txt:"연구원이 웃으며 문을 연다. \"아, 밤의 불빛이요? 그건 우리가 아니라 로봇이에요. 다들 퇴근하면 혼자 수건 개기를 연습하거든요. 아침에 오면 수건이 한 장씩 더 반듯해져 있어요. 구경하실래요? 계단으로 끝까지 올라오시면 돼요.\""}],
  reward:{xp:120,item:"snupi_photo",title:"5층의 목격자"}}],
 events:[{id:"sp_demo",t:"로봇 데모가 멈췄다",b:"138동 앞, 구경꾼들 앞에서 시연하던 로봇이 갑자기 얼어붙었다. 연구원들 얼굴이 하얘진다.",at:{dong:"138",r:70},when:{h:[10,18],chance:0.35},
   ch:[{label:"껐다 켜 보라고 속삭인다",out:[{p:0.6,txt:"정말 됐다. 연구원이 '이게 제일 어려운 기술이에요'라며 웃는다.",fx:{xp:10,rep:1}},{txt:"안 됐다. 대신 로봇이 '재부팅 중… 잠시만요'라고 말해서 다들 웃었다.",fx:{xp:6}}]},
       {label:"\"이것도 데이터예요!\" 하고 외친다",out:[{txt:"연구원들이 박수를 친다. 실패 사례가 하나 늘었다. 누군가 '저 사람 우리 연구실 사람이에요?' 하고 묻는다.",fx:{xp:8,rep:1}}]}]},
  {id:"sp_lunchbot",t:"학식 줄에 선 로봇",b:"공대 식당 줄 중간에 작은 배달 로봇이 서 있다. 화면에 '줄 서기 데이터 수집 중'.",at:{dong:SITE.annex,r:90},when:{h:[11.5,13.5],chance:0.3},
   ch:[{label:"로봇 뒤에 선다",out:[{txt:"로봇이 한 칸씩 정확히 앞으로 간다. 새치기한 사람 앞에서 멈추더니 화면에 '?' 를 띄운다. 새치기범이 슬그머니 뒤로 간다.",fx:{xp:6,rep:1}}]},
       {label:"메뉴를 읽어 준다",out:[{txt:"\"감사합니다. 저는 먹을 수 없지만 메뉴 이름은 학습할게요. 제육볶음… 저장.\"",fx:{xp:5}}]}]}],
 apparitions:[{id:"ap_r2",at:{dong:"138",r:30},when:{night:true,chance:0.35},look:"ghost",label:"Reviewer 2",title:"리뷰어 2의 유령",once:"day",hint:"밤, 138동 앞에서 누군가 중얼거린다는데...",
   txt:"하얀 형체가 다가와 속삭인다. \"Please compare with more baselines.\" 그 말만 남기고 5층 창문 쪽으로 스르륵 사라졌다. 내일 512호 화이트보드에는 '베이스라인 하나 더'가 적힐 것이다.",fx:{xp:12}},
  {id:"ap_sleigh",at:{dong:"138",r:30},when:{real:{m:[12]},night:true},look:"light",title:"썰매를 끄는 로봇?",once:"day",hint:"12월 밤, 컴퓨터연구소 하늘에서 무언가 반짝인다는데...",
  txt:"138동 지붕 위로 작은 불빛이 지나간다. 눈을 비비고 다시 보니 바퀴 달린 로봇이 썰매를 끌고 있다. 썰매에는 사람 모양 쿠키가 잔뜩. 5층 창문에서 누군가 손을 흔든다.",fx:{xp:15}}],
 eggs:[{id:"sp_code",name:"512",hint:"138동 앞에서, 꼭대기 층 연구실 호수를 타자로",code:"512",at:{dong:"138",r:45},txt:"어디선가 '삐빅' 소리. 근처를 돌던 작은 로봇이 화면에 5, 1, 2를 한 글자씩 띄우더니 몸을 앞뒤로 흔들었다. 인사인 것 같다. 화면 구석에 작게: SNUPI.",fx:{xp:20}},
  {id:"sp_pi",name:"원주율",hint:"138동 앞에서 원주율 네 자리",code:"3141",at:{dong:"138",r:45},txt:"π. 저 작은 로봇의 이름이고, 꼭대기 층 어느 연구실 이름에도 숨어 있다. 다음 자리는 5. 5층이다.",fx:{xp:15}},
  {id:"sp_kiki",name:"부바와 키키",hint:"512호 화이트보드의 질문에 답하기",txt:"뾰족한 모양은 '키키', 둥근 모양은 '부바'. 말소리와 모양을 잇는 사람의 직감을 언어 모델도 갖고 있을까? 138동 꼭대기 층 사람들이 실제로 붙들고 있는 질문이다.",fx:{xp:15}},
  {id:"sp_d2e",name:"그것도 데이터예요",hint:"509호에서 솔직하게 대답하기",txt:"게임하던 손놀림도 로봇의 교과서가 될 수 있다. 사람이 키보드와 마우스로 한 행동을 모아 로봇에게 옮기는 연구가 있다.",fx:{xp:15}},
  {id:"sp_mirror",name:"화면 속 512호",hint:"512호 옆자리 모니터를 자꾸 들여다보면",txt:"모니터 속 3D 캠퍼스의 512호에 내가 서 있었다. 이 게임을 만든 사람이 어디 있는지 알 것 같다.",fx:{xp:20}},
  {id:"sp_cookie",name:"도망치는 쿠키",hint:"512호 간식 서랍",txt:"관절 있는 쿠키가 책상 사이로 달려갔다. 겨울이 되면 이 연구실 사람들은 쿠키와 로봇 썰매를 그린다고 한다.",fx:{xp:10}},
  {id:"sp_selfie",name:"π 포즈",hint:"캠퍼스를 걷는 교수님께 사진을 부탁하면",txt:"브이 대신 손가락으로 π. 연구실 사람들 사진엔 늘 이 포즈가 있다고 한다.",fx:{xp:10}},
  {id:"sp_creator",name:"만든 사람",hint:"교수님과 여러 날 이야기하다 보면 물어볼 용기가 생긴다",txt:"\"5층은 지도에 안 나와요. 일부러요.\" 이 캠퍼스를 만든 사람은 생각보다 가까이 있었다.",fx:{xp:20}},
  {id:"sp_name",name:"이름 지어 주기",hint:"512호 휴머노이드의 빈 이름표",txt:"휴머노이드에게 이름이 생겼다. 이제 교수님도, 배달 로봇도 그 이름으로 부른다.",fx:{xp:10}},
  {id:"sp_nightshift",name:"로봇들의 밤",hint:"사람들이 퇴근한 512호를 문틈으로",txt:"사람들이 퇴근한 512호는 로봇들의 연습 시간이다. 아침에 수건이 반듯한 이유를 사람들은 모른다.",fx:{xp:15}},
  {id:"sp_tau",name:"τ = 2π",hint:"301동 앞을 도는 네 발 로봇에게 말 걸기",txt:"네 발 로봇의 이름은 타우. 파이보다 딱 두 배 빠르다. 이름값을 한다.",fx:{xp:15}},
  {id:"sp_walk",name:"산책하는 휴머노이드",hint:"오후에 138동 앞을 걷는 키 큰 로봇",txt:"오후 두 시부터 다섯 시는 휴머노이드의 산책 시간이다. 수건은 꼭 들고 나온다. 바람이 불면 난이도가 오른다나.",fx:{xp:15}},
  {id:"sp_hi5",name:"대신 받은 하이파이브",hint:"팔이 있는 로봇에게 손바닥을 내밀어 보자",txt:"파이는 팔이 없어서 못 한 하이파이브를 휴머노이드가 대신 받아 줬다. 손바닥이 생각보다 따뜻했다. 모터 열이다.",fx:{xp:10}},
  {id:"sp_pong",name:"예측을 이긴 서브",hint:"512호에서 휴머노이드와 탁구",txt:"휴머노이드는 사람의 다음 공을 예측한다. 연구실 사람들은 이기는 걸 '월드 모델 깨기'라고 부른다. 방법은 각자 찾는다.",fx:{xp:15}},
  {id:"sp_derpy",name:"출장 중 🐯",hint:"5층 복도 게시판 구석",txt:"'Derpy 출장 중'. 호랑이 이모지와 함께 로봇 행사에 다녀왔다는 Derpy. 정체는 끝내 밝혀지지 않았다.",fx:{xp:10}}],
 chatter:[{when:{h:[9,19]},lines:["유영재 교수님 방금 301동 쪽으로 걸어가시던데","느티나무에서 아침마다 노트북 끼고 커피 사 가시는 교수님 계시잖아","컴연 5층 랩 세미나는 아무나 뒤에 앉아 들어도 된대"]},{when:{chance:0.45},lines:["컴퓨터연구소 4층 건물 맞지? 근데 계단이 한 층 더 있대","138동 앞에 작은 배달 로봇 봤어? 보도 턱에 자꾸 걸리더라","로봇한테 길 비켜 줬더니 고맙다고 하더라. 한국어 반 영어 반으로","밤에 컴연 꼭대기 창문에서 로봇 혼자 수건 개는 거 봤어","컴연 5층은 저녁이면 다 퇴근하고 로봇만 남는대","301동 앞에 네 발 로봇 봤어? 앉으라니까 뒤로 굴렀어","컴연 앞에서 휴머노이드가 수건 들고 산책하더라"]}]};

/* ───────── 고리 ───────── */
function bcard(b){if(b===B138)G.act("🪜 계단을 끝까지 올라가 본다",()=>floor5(b));else if(b===BANX)G.act("🔧 복도 끝에서 모터 소리가 난다",()=>annex(b));}
function frame(rdt){profFrame();if(!bot.o&&B138){bot.pts=botPath(B138);bot.x=bot.pts[0][0];bot.z=bot.pts[0][1];bot.o=mkBot();G.scene.add(bot.o);}
  if(B138&&win===null)win=mkWindow(B138)||false;
  if(win){const h=H();win.visible=(h>=19||h<6)&&!B138.collapsed;}
  if(!dog.o&&BANX){try{dog.pts=botPath(BANX);dog.x=dog.pts[0][0];dog.z=dog.pts[0][1];dog.o=mkDog();G.scene.add(dog.o);}catch(e){dog.o=false;}}
  if(!hum.o&&B138&&bot.pts.length){try{hum.pts=bot.pts.slice().reverse();hum.x=hum.pts[0][0];hum.z=hum.pts[0][1];hum.o=mkHum();hum.o.visible=false;G.scene.add(hum.o);}catch(e){hum.o=false;}}
  try{botStep(rdt);}catch(e){}
  try{dogStep(rdt);}catch(e){}
  try{humStep(rdt);}catch(e){}}
function wire(){X=window.RPGX;G=window.__g;
  if(X&&X._&&X._.ITEMS)for(const k in ITEMS)if(!X._.ITEMS[k])X._.ITEMS[k]=ITEMS[k];
  if(!X||!X._story||!G||!G.BYDONG||!G.scene||!window.RPG||!window.RPG._){setTimeout(wire,100);return;}
  B138=G.BYDONG.get(SITE.dong)||null;BANX=G.BYDONG.get(SITE.annex)||null;
  if(B138&&!PROF)try{mkProf();}catch(e){console.warn("[5F] prof",e);}
  if(window.Legends)Legends.add(PACK);else (window.LEGEND_PACKS=window.LEGEND_PACKS||[]).push(PACK);
  const bf=X.frame,bb=X.bcard,bi=X.interact,bh=X.hint;
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;frame(a[0]);return r;};
  X.bcard=(b,...a)=>{refreshProgress();const r=bb?bb(b,...a):undefined;try{bcard(b);}catch(e){console.warn("[5F]",e);}return r;};
  X.interact=(...a)=>{refreshProgress();if(nearBot()){botCard();return true;}if(nearDog()){dogCard();return true;}if(nearHum()){humCard();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{if(nearBot())return `<kbd>E</kbd> 작은 배달 로봇${charging()?" (충전 중)":stuck()?" (턱에 걸렸다)":""}`;if(nearDog())return `<kbd>E</kbd> 네 발 로봇 타우${charging()?" (충전 중)":""}`;if(nearHum())return `<kbd>E</kbd> 산책하는 휴머노이드`;return bh?bh(h,...a):undefined;};
  window.__5f={get S(){refreshProgress();return S;},get prof(){return PROF;},profTalk,review,gpu,nameBot,bot,dog,hum,dogCard,humCard,humOut,pong,nightPeek,people512,floor5,office,lab,annex,botCard,get B(){return B138;},get win(){return win;},reset(){S=S0();save();}};}
/* RPG 고리 한 겹: 교수님과의 대화는 이 모듈이 맡고(대화 모듈보다 먼저), 근처 잡담에 교수님 한마디를 섞는다 */
const MINE={talkOpen(t){refreshProgress();if(PROF&&t===PROF){profTalk();return true;}},
  chatter(near){if(PROF&&near&&near.includes(PROF)&&rr()<0.35){G.say(PROF,pk(PROFSAY));return true;}}};
(function(){const prev=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};const base=()=>prev&&prev.get?prev.get():baseVal;
  const px=new Proxy({},{get(t,k){if(k in MINE)return (...a)=>{let r;try{r=MINE[k](...a);}catch(e){console.warn("[5F] "+k,e);}if(r===true)return true;const f=base()[k];return f?f(...a):undefined;};return base()[k];},
    set(t,k,v){base()[k]=v;return true;},has(t,k){return k in MINE||k in base();}});
  try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prev&&prev.set)prev.set(v);else baseVal=v||{};}});}catch(e){}})();
// 아이템은 저장 복원보다 먼저 등록되도록 일찍 시도
(function early(){const x=window.RPGX;if(x&&x._&&x._.ITEMS){for(const k in ITEMS)if(!x._.ITEMS[k])x._.ITEMS[k]=ITEMS[k];}else setTimeout(early,20);})();
wire();
})();
