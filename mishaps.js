/* 생활 속 작은 사고 (mishaps.js) — window.Mishaps
   사용자 "체력이랑 스태미나 등도 현실적으로 하고, 레벨업이랑 연계되게 해. 체력 깎일 이벤트도 자주 만들고".
   - 캠퍼스에서 실제로 있을 법한 작고 우스운 사고로 HP가 조금(최대 HP의 3~12%) 준다. 피 나는 묘사 없이 한 줄 알림(토스트).
   - 장소, 시간, 날씨, 계절을 보고 고른다: 계단 헛디딤, 자전거 스침, 빙판길(겨울), 땡볕(여름 한낮 야외에 오래), 비 맞고 감기 기운(우산 없을 때),
     깔딱고개 무리(관악산, 기력 낮을 때), 실험실 작은 사고(안전모나 안경이면 피함), 문틀에 머리 쿵(헬멧, 안전모면 피함), 커피 쏟음(텀블러면 피함),
     축구공(운동장), 벌(관악산 여름, 가을. 등산 모자면 피함), 야식 과식 배탈, 책장에 손 베임(도서관).
   - 빈도: 놀 수 있는 시간(메뉴, 카드, 미니게임, 겨루기, 튜토리얼, 탈것, 기숙사 안이 아닐 때)만 세어 4~8분에 하나쯤.
     HP가 40% 아래면 간격 두 배, 20% 아래면 쉼. 레벨 3 아래는 간격 1.5배, 피해 작게. 같은 사고는 20분에 한 번.
     '흔들림, 번쩍임 줄이기'(calm) 설정이면 없음. 주소에 ?mishap=0 이면 끔.
   - 사고만으로는 절대 쓰러지지 않는다(HP 1에서 멈춤, Vitals.hurt soft). 쓰러짐은 겨루기와 무리했을 때만.
   - 운(LUK)이 높으면 아슬아슬하게 피하기도 한다(최대 25%). 장비나 꾸미기로 피하면 한 줄로 알려 준다.
   저장 RPGSave.register("mishaps") {n: 겪은 수, dodge: 피한 수, by: 사고별 수}. 새 문구는 I18N.L로 영어를 같이.
   API: window.Mishaps = { list(), fire(id, force) → 결과, ctx(), get next(초), S } */
(function(){
"use strict";
if(window.Mishaps)return;
const QS=new URLSearchParams(location.search);
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
const pk=a=>a[Math.floor(Math.random()*a.length)];
const now=()=>performance.now();
const ri=(a,b)=>a+Math.random()*(b-a);
let G=null,R=null;
const S={n:0,dodge:0,by:{}};
const CD={};let wait=ri(240,480),lastEntry=-1e9,prevInside=null,outT=0,rainT=0,climbT=0,descT=0,lastT=now(),ly=null,lx=0,lz=0,off=QS.get("mishap")==="0";

/* ───────── 지금 상황 ───────── */
const cos=k=>T(()=>window.Custom.S[k],"");
const lv=()=>T(()=>R.lv,1)|0||1;
function nearField(){const P=G.P;return T(()=>Sports.list().some(s=>(s.id==="stadium"||/운동장/.test(s.name))&&Math.hypot(s.x-P.x,s.z-P.z)<70),false);}
function ctx(){const P=G.P,V=window.Vitals;const h=T(()=>G.hourOf(),12);const elev=T(()=>G.hAt(P.x,P.z)+G.BASE,0);
  return {h,season:V?V.season():"spring",rain:V?V.wx.rain:false,heavy:V?V.wx.heavy:false,out:!P.inside&&!P.riding,b:P.inside,elev,
    moving:T(()=>V.stillT<0.5,true),climb:climbT>2,desc:descT>1,outT,rainT,stLow:(P.st||0)<(V?V.stMax:100)*0.35,
    hand:cos("hand"),hat:cos("hat"),face:cos("face"),foot:cos("foot"),tall:+cos("h")>1.07,umb:V?V.hasUmb():false,
    entered:now()-lastEntry<4000,late:T(()=>now()-V.Z.lateAt<300000,false),field:nearField()};}

/* ───────── 사고 목록 ───────── */
/* when(c): 일어날 수 있나, w: 무게(높을수록 잘 뽑힘), p: [최소%, 최대%], avoid(c): 피하면 그 문구, msg: 겪었을 때 문구들 */
const helmet=c=>c.hat==="helmet"||c.hat==="hardhat";
const EV=[
 {id:"stairs",e:"🪜",w:c=>c.foot==="slipper"?3:1.5,p:[3,6],when:c=>c.out&&c.moving&&(c.desc||c.climb),
  msg:[[L("계단에서 발을 헛디뎠다. 발목이 시큰","Missed a step on the stairs. Ankle twinge")],[L("마지막 한 칸이 있는 줄 몰랐다","Didn't know there was one more step")],[L("계단 두 칸씩 내려가다 삐끗","Took the stairs two at a time and slipped")]],
  tip:c=>c.foot==="slipper"?L("삼선 슬리퍼는 계단에 약하다","Slippers are bad on stairs"):""},
 {id:"bike",e:"🚲",w:()=>1.2,p:[3,5],when:c=>c.out&&c.moving&&c.h>=8&&c.h<20&&c.elev<160,
  msg:[[L("자전거가 휙 스쳐 지나가다 팔을 긁었다","A bike zipped past and grazed your arm")],[L("킥보드와 아슬아슬, 피하다 화단 모서리에 정강이를 찧었다","Near miss with a scooter, banged your shin on a planter")]]},
 {id:"ice",e:"🧊",w:()=>2.5,p:[6,10],when:c=>c.out&&c.moving&&c.season==="winter"&&(c.h<10||c.h>=17),
  avoid:c=>c.foot==="boots"?L("빙판길이지만 부츠 덕분에 버텼다","Icy path, but your boots held"):null,
  msg:[[L("빙판길에서 쭉 미끄러졌다. 엉덩방아","Slid on the ice. Landed on your bottom")],[L("그늘진 내리막이 얼어 있었다","The shady slope was frozen")]]},
 {id:"heat",e:"🥵",w:()=>3,p:[5,9],when:c=>c.out&&c.season==="summer"&&c.h>=11&&c.h<17&&!c.rain&&c.outT>90,
  avoid:c=>["sunhat","straw","bucket","cap","hikerhat"].includes(c.hat)?L("땡볕이지만 모자 덕분에 버틸 만하다","Blazing sun, but your hat helps"):c.hand==="tumbler"?L("텀블러 물 한 모금으로 버텼다","A sip from your tumbler kept you going"):null,
  msg:[[L("땡볕에 오래 있었더니 어질어질. 그늘로 가자","Too long in the sun. Dizzy. Find shade")],[L("아스팔트 열기가 올라온다. 머리가 띵","Heat rising off the asphalt. Head is pounding")]]},
 {id:"cold",e:"🤧",w:c=>c.heavy?3:2,p:[4,8],when:c=>c.out&&c.rain&&c.rainT>60,
  avoid:c=>c.umb&&!c.heavy?L("우산 덕분에 비를 피했다","Your umbrella kept you dry"):null,
  msg:[[L("비를 맞았더니 으슬으슬 감기 기운","Got rained on. Feeling a cold coming")],[L("양말까지 젖었다. 에취!","Soaked down to the socks. Achoo!")]],
  tip:c=>c.heavy?L("폭우에는 우산도 소용없다. 건물 안으로","Umbrellas don't help in a downpour. Get inside"):L("우산이 있으면 피할 수 있다","An umbrella would have helped")},
 {id:"kkaldak",e:"⛰️",w:()=>3,p:[6,10],when:c=>c.out&&c.elev>200&&c.climb&&c.stLow,
  msg:[[L("깔딱고개에서 무리했다. 숨이 턱까지","Pushed too hard on the steep pass. Out of breath")],[L("쉬지 않고 오르다 다리에 쥐가 났다","Climbed nonstop and got a leg cramp")]],tip:()=>L("오르막에서는 쉬어 가기","Take breaks on climbs")},
 {id:"lab",e:"🧪",w:()=>4,p:[4,8],inOk:true,when:c=>c.b&&c.b.k==="lab",
  avoid:c=>c.hat==="hardhat"?L("안전모 쓴 보람이 있다. 실험실 사고를 피했다","The hard hat paid off. Avoided a lab mishap"):["glasses","roundglass","sunglass"].includes(c.face)?L("튄 시약을 안경이 막아 줬다. 보안경은 꼭","Your glasses blocked a splash. Always wear goggles"):null,
  msg:[[L("실험실 작은 사고: 시약 한 방울이 손등에 튀었다","Small lab mishap: a drop of reagent splashed your hand")],[L("뜨거운 비커를 맨손으로 잡았다. 앗 뜨거","Grabbed a hot beaker bare-handed. Ouch")]],tip:()=>L("보호구를 쓰면 피할 수 있다","Protective gear prevents this")},
 {id:"door",e:"🚪",w:c=>c.tall?4:2,p:[3,5],inOk:true,when:c=>c.entered,
  avoid:c=>helmet(c)?L("문틀에 쿵! 헬멧이 대신 맞았다","Bonk on the doorframe! Your helmet took it"):null,
  msg:[[L("문틀에 머리를 쿵","Bonked your head on the doorframe")],[L("유리문인 줄 몰랐다. 쿵","Didn't see the glass door. Thud")]]},
 {id:"coffee",e:"☕",w:()=>2,p:[3,4],inOk:true,when:c=>c.hand==="coffee"||c.hand==="tumbler"||(c.b&&c.b.k==="food"),
  avoid:c=>c.hand==="tumbler"?L("텀블러 뚜껑 덕분에 한 방울도 안 쏟았다","Tumbler lid saved you. Not a drop spilled"):null,
  msg:[[L("뜨거운 커피를 쏟았다. 손등이 따끔","Spilled hot coffee. Stings a bit")],[L("국물이 튀었다. 앗 뜨거","Soup splashed. Hot!")]]},
 {id:"ball",e:"⚽",w:()=>4,p:[5,9],when:c=>c.out&&c.field&&c.h>=7&&c.h<21&&!c.rain,
  avoid:c=>helmet(c)?L("날아온 공이 헬멧에 퉁 튕겼다","A stray ball bounced off your helmet"):null,
  msg:[[L("어디선가 날아온 축구공에 맞았다. '죄송합니다!'","Hit by a stray soccer ball. 'Sorry!'")],[L("공 좀 차 달라는 말에 찼다가 발가락이 얼얼","Kicked the ball back and stubbed your toe")]]},
 {id:"bee",e:"🐝",w:()=>3,p:[6,12],when:c=>c.out&&c.elev>150&&(c.season==="summer"||c.season==="autumn")&&c.h>=9&&c.h<18,
  avoid:c=>c.hat==="hikerhat"?L("벌이 다가왔지만 등산 모자 챙에서 돌아갔다","A bee came close but turned away from your hiking hat"):null,
  msg:[[L("벌에 쏘였다! 따끔","Stung by a bee! Ouch")],[L("벌집 근처를 지났다. 한 방 쏘였다","Walked past a hive. Got stung")]],tip:()=>L("산에서는 밝은 옷과 모자","Hats and light colors on the mountain")},
 {id:"late",e:"🍜",w:()=>5,p:[4,8],inOk:true,when:c=>c.late,
  msg:[[L("야식을 너무 먹었다. 배가 살살 아프다","Ate too much late-night food. Stomach ache")],[L("라면에 치킨까지. 속이 부글부글","Ramen and fried chicken. Stomach is churning")]]},
 {id:"paper",e:"📄",w:()=>2,p:[3,3],inOk:true,when:c=>c.b&&c.b.k==="library",
  msg:[[L("책장을 넘기다 종이에 손가락을 베였다","Paper cut while turning a page")],[L("높은 서가의 책이 툭 떨어졌다. 정수리에","A book fell from a high shelf onto your head")]]},
];

/* ───────── 지금 사고가 나도 되나 ───────── */
/* card: 건물 안에서는 건물 카드가 늘 떠 있으므로 밖에서만 본다(대화, 사건 카드) */
function busy(core){const P=G.P;if(!R||!R.started||off)return true;if(document.hidden||!(G.speed>0))return true;
  if(T(()=>!!(window.__uiPrefs&&__uiPrefs.calm),false))return true;
  const card=document.getElementById("card");if(!core&&!P.inside&&card&&!card.hidden)return true;
  if(T(()=>!!MiniGames.cur,false))return true;
  const b=document.body.classList;if(b.contains("smash")||b.contains("tut-on")||b.contains("racing"))return true;
  if(T(()=>Tutorial.S.st==="on",false))return true;if(P.riding||T(()=>Taxi.riding(),false)||T(()=>Vehicles.riding(),false))return true;
  if(T(()=>Vitals.fainting()||Vitals.inFight(),false))return true;
  if(P.inside&&((G.DORMS||[]).includes(P.inside)||P.inside===G.SU))return true;
  return false;}

/* ───────── 일으키기 ───────── */
function fire(id,force){const V=window.Vitals;if(!V||!G)return null;const c=ctx();
  const list=id?EV.filter(e=>e.id===id):EV.filter(e=>(force||now()-(CD[e.id]||-1e9)>1200000)&&T(()=>e.when(c),false));
  if(!list.length)return null;let sum=0;const ws=list.map(e=>{const w=Math.max(0,T(()=>e.w(c),1));sum+=w;return w;});let r=Math.random()*sum,ev=list[list.length-1];
  for(let i=0;i<list.length;i++){r-=ws[i];if(r<=0){ev=list[i];break;}}
  CD[ev.id]=now();
  const av=ev.avoid?T(()=>ev.avoid(c),null):null;
  if(av){S.dodge++;try{G.toast("🛡️ "+av);}catch(_){}return {id:ev.id,avoided:true};}
  const luk=T(()=>RPGX._.stat("LUK"),0)|0;if(!force&&Math.random()<Math.min(0.25,0.02*Math.max(0,luk))){S.dodge++;try{G.toast("🍀 "+L("아슬아슬하게 피했다","Dodged it just in time")+" ("+ev.e+")");}catch(_){}return {id:ev.id,dodged:true};}
  const lowLv=lv()<3?0.6:1;const pct=ri(ev.p[0],ev.p[1])*lowLv;const n=Math.max(1,Math.round(V.max*pct/100));
  const res=V.hurt(n,{src:"mishap",soft:true,inOk:!!ev.inOk,why:ev.id,quiet:false});
  if(!res||!res.dmg)return {id:ev.id,dmg:0};
  S.n++;S.by[ev.id]=(S.by[ev.id]||0)+1;
  const tip=ev.tip?T(()=>ev.tip(c),""):"";
  try{G.toast(ev.e+" "+pk(ev.msg)[0]+". HP −"+res.dmg+(tip?" ("+tip+")":""));}catch(_){}
  if(ev.id==="late")T(()=>{V.Z.lateAt=-1e9;});
  return {id:ev.id,dmg:res.dmg};}

/* ───────── 매 순간 ───────── */
function tick(){const t=now(),dt=Math.min(0.5,(t-lastT)/1000);lastT=t;if(!G||!G.P)return;const P=G.P;
  if(P.inside!==prevInside){if(P.inside&&!prevInside)lastEntry=t;prevInside=P.inside;}
  // 오르막, 내리막: 한 걸음에 높이가 많이 바뀌면 계단이나 비탈
  const y=T(()=>G.hAt(P.x,P.z),null),dxz=Math.hypot(P.x-lx,P.z-lz);
  if(y!=null&&ly!=null&&dxz>0.05&&dxz<5){const g=(y-ly)/dxz;climbT=g>0.15?climbT+dt:Math.max(0,climbT-dt*2);descT=g<-0.15?descT+dt:Math.max(0,descT-dt*2);}
  if(dxz>0.05||ly==null){ly=y;lx=P.x;lz=P.z;}
  const c0=!P.inside&&!P.riding;outT=c0?outT+dt:0;rainT=c0&&T(()=>Vitals.wx.rain,false)&&!T(()=>Vitals.hasUmb(),false)?rainT+dt:Math.max(0,rainT-dt*3);
  if(c0&&T(()=>Vitals.wx.heavy,false))rainT+=dt*0.5;
  // 문틀: 들어서는 순간에만 기회(7%), 메인 시계와 따로
  if(t-lastEntry<200&&P.inside&&!busy(true)&&Math.random()<0.07&&t-(CD.door||-1e9)>900000&&T(()=>Vitals.hp>Vitals.max*0.3,false)){fire("door");return;}
  if(busy())return;
  const V=window.Vitals;if(!V)return;const f=V.hp/V.max;if(f<0.2)return;
  let k=1;if(f<0.4)k*=0.5;if(lv()<3)k/=1.5;wait-=dt*k;
  if(wait<=0){const r=fire(null);wait=r?ri(240,480):30;}}
function boot(){if(!window.__g||!window.__g.P||!window.__rpg||!window.Vitals){setTimeout(boot,200);return;}G=window.__g;R=window.__rpg;
  try{window.RPGSave&&RPGSave.register("mishaps",{collect:()=>({n:S.n,dodge:S.dodge,by:{...S.by}}),apply:o=>{S.n=+(o&&o.n)||0;S.dodge=+(o&&o.dodge)||0;S.by=o&&o.by&&typeof o.by==="object"?{...o.by}:{};}});}catch(_){}
  setInterval(()=>{try{tick();}catch(e){if(!tick.w){tick.w=1;console.warn("[Mishaps]",e);}}},250);}
window.Mishaps={list:()=>EV.map(e=>({id:e.id,e:e.e,p:e.p.slice()})),fire,ctx:()=>G?ctx():null,get next(){return Math.round(wait);},S,busy:()=>G?busy():true};
boot();
})();
