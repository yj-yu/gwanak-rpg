/* 관악 RPG 확장: 서울대 명물 도감, 능력치, 장비, 아이템, 상점, 보스전.
   rpg.js가 window.RPGX의 함수를 부른다(frame, bcard, interact, hint, newDay, start, levelUp, ui, statRows, statusHTML, luck).
   명물 설명은 직접 쓴 짧은 소개이며 위치는 OpenStreetMap, 서울대 캠퍼스맵 데이터에서 찾는다. */
(function(){
"use strict";
let G=null,A=null;// A = window.RPG._ (rpg.js 내부)
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)],cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const W={stats:{STA:3,INT:3,CHA:3,LUK:3},bag:[],eq:{},dex:new Set(),boss:new Set(),inFight:false,lastMark:0};
window.__rpgw=W;
const SN={STA:"체력",INT:"지능",CHA:"매력",LUK:"운"};
const MAIN={student:"INT",grad:"INT",prof:"CHA",staff:"CHA",hiker:"STA",driver:"STA",cat:"LUK",cook:"STA"};
const BASE={student:{STA:3,INT:4,CHA:3,LUK:3},grad:{STA:2,INT:6,CHA:2,LUK:3},prof:{STA:2,INT:6,CHA:5,LUK:2},staff:{STA:3,INT:4,CHA:5,LUK:2},hiker:{STA:7,INT:2,CHA:3,LUK:3},driver:{STA:5,INT:3,CHA:4,LUK:2},cat:{STA:3,INT:2,CHA:5,LUK:6},cook:{STA:6,INT:3,CHA:4,LUK:2}};

/* ───────── 아이템 ─────────
   slot: head/body/feet/acc(장비), use(소모품) */
const ITEMS={
 sha_key:{n:"'샤' 키링",slot:"acc",fx:{LUK:1},d:"정문 조형물 모양 키링. 운 +1"},
 ducky:{n:"자하연 오리 깃털",slot:"acc",fx:{CHA:1},d:"행운의 깃털. 매력 +1"},
 jacket:{n:"공대 과잠",slot:"body",fx:{STA:2},d:"301동 언덕을 오른 자의 증표. 체력 +2"},
 hoodie:{n:"관악 후드티",slot:"body",fx:{CHA:1,STA:1},d:"생협 베스트셀러. 체력, 매력 +1"},
 boots:{n:"등산화",slot:"feet",fx:{STA:3},d:"관악산 바위 길에 강하다. 체력 +3"},
 sneakers:{n:"러닝화",slot:"feet",fx:{STA:1,LUK:1},d:"셔틀 놓쳐도 뛰면 된다. 체력, 운 +1"},
 cap:{n:"버킷햇",slot:"head",fx:{LUK:1},d:"햇볕 차단. 운 +1"},
 glasses:{n:"블루라이트 안경",slot:"head",fx:{INT:2},d:"모니터 앞 생존템. 지능 +2"},
 oldbook:{n:"규장각 영인본 노트",slot:"acc",fx:{INT:2},d:"옛 책 표지를 본뜬 노트. 지능 +2"},
 starmap:{n:"별자리 지도",slot:"acc",fx:{LUK:2},d:"천문대 공개 관측 기념품. 운 +2"},
 postcard:{n:"미술관 엽서 세트",slot:"acc",fx:{CHA:2},d:"감성 충전. 매력 +2"},
 pottery:{n:"토기 미니어처",slot:"acc",fx:{INT:1,LUK:1},d:"박물관 기념품. 지능, 운 +1"},
 umbrella:{n:"장우산",slot:"acc",fx:{STA:1},d:"관측소 옆에서 받은 우산. 체력 +1"},
 reviewer_pen:{n:"빨간 펜",slot:"acc",fx:{INT:3},d:"리뷰어 2를 이긴 펜. 지능 +3"},
 boar_tusk:{n:"멧돼지 쫓은 호루라기",slot:"acc",fx:{STA:2,LUK:2},d:"관악산의 전설. 체력, 운 +2"},
 exam_crown:{n:"중간고사 A+ 성적표",slot:"acc",fx:{INT:2,CHA:2},d:"냉장고에 붙일 만하다. 지능, 매력 +2"},
 audit_badge:{n:"감사 무사통과 배지",slot:"acc",fx:{CHA:3},d:"행정관의 명예. 매력 +3"},
 eval_plaque:{n:"우수 강의 감사패",slot:"acc",fx:{CHA:3},d:"학과 복도에 걸린다. 매력 +3"},
 seat_army:{n:"자리 비움 메모 묶음",slot:"acc",fx:{LUK:2,INT:1},d:"중도 자리 전쟁 전리품. 운 +2, 지능 +1"},
 americano:{n:"아이스 아메리카노",slot:"use",st:20,hp:5,mp:20,d:"체력 +20, HP +5, MP +20"},
 kimbap:{n:"삼각김밥",slot:"use",st:30,hp:25,d:"체력 +30, HP +25"},
 choco:{n:"초코파이",slot:"use",st:15,hp:12,d:"체력 +15, HP +12, 보스전에서 쓰면 기세 +"},
 energy:{n:"에너지 드링크",slot:"use",st:45,hp:10,mp:30,d:"체력 +45, HP +10, MP +30. 멘탈 −5(대학원생)"},
 seat:{n:"열람실 좌석권",slot:"use",st:0,study:60,d:"도서관 안에서 쓰면 공부 60분 인정"}
};
const SLOTN={head:"머리",body:"몸",feet:"발",acc:"장신구"};
function give(id,silent){W.bag.push(id);if(!silent)G.toast("아이템 획득: "+ITEMS[id].n);}
function stat(k){let v=W.stats[k]||0;for(const s in W.eq){const it=ITEMS[W.eq[s]];if(it&&it.fx&&it.fx[k])v+=it.fx[k];}return v;}
function equip(id){const it=ITEMS[id];const prev=W.eq[it.slot];W.eq[it.slot]=id;const i=W.bag.indexOf(id);if(i>=0)W.bag.splice(i,1);if(prev)W.bag.push(prev);}
function useItem(id){const it=ITEMS[id];const i=W.bag.indexOf(id);if(i<0)return false;
  if(it.study){if(!(G.P.inside&&G.P.inside.k==="library")){G.toast("도서관 안에서 쓸 수 있어요");return false;}A.R.cnt.study+=it.study;}
  W.bag.splice(i,1);if(it.st)A.st(it.st);/* 명물 아이템(legends 팩): 컨디션, 솜씨, 인맥, 멘탈 */try{const Gr=window.Grow;if(it.cond&&Gr)Gr.setCond(Gr.cond()+it.cond,it.n);if(it.skill&&Gr)for(const k in it.skill)Gr.add(k,it.skill[k]);if(it.rep)G.P.rep+=it.rep;if(it.mental)A.mental(it.mental);}catch(_){}if(id==="energy")A.mental(-5);if(id==="americano")A.mental(4);try{window.Vitals&&Vitals.item(it,id);}catch(_){}G.toast(it.n+" 사용");return true;}

/* ───────── 명물 도감 ───────── */
let SPOTS=[];
function buildSpots(){const f=re=>G.NAMED.find(b=>re.test(b.name));const area=n=>{const a=G.D.a.find(a=>a.n===n);if(!a)return null;return [a.p.reduce((s,p)=>s+p[0],0)/a.p.length,a.p.reduce((s,p)=>s+p[1],0)/a.p.length];};
  const bc=b=>b?{c:b.c,r:Math.max(28,Math.min(70,Math.max(b.bb[2]-b.bb[0],b.bb[3]-b.bb[1])/2+14)),b}:null;
  const L=[
   ["gate","정문 '샤' 조형물",{c:G.GATE,r:35},"국립 서울대학교의 첫 글자들을 엮어 만든 정문 조형물. 입학식 날 인증샷 줄이 가장 긴 곳.","sha_key"],
   ["jaha","자하연",area("자하연")&&{c:area("자하연"),r:40},"인문대 앞 연못. 벤치와 오리, 그리고 낮잠 자는 고양이들의 캠퍼스 명당.","ducky"],
   ["budle","버들골",area("버들골")&&{c:area("버들골"),r:60},"캠퍼스 동쪽의 잔디 언덕. 봄 축제와 피크닉, 쉬면 체력이 회복되는 곳.","cap"],
   ["acro","아크로폴리스 광장",G.LIB&&G.SU?{c:[(G.LIB.c[0]+G.SU.c[0])/2,(G.LIB.c[1]+G.SU.c[1])/2],r:35}:null,"중앙도서관과 학생회관 사이 광장. 집회와 축제, 동아리 공연이 열리던 학생 문화의 한가운데.",null],
   ["gwanjeong","관정관 (중앙도서관)",bc(f(/관정관/)||G.LIB),"유리 외벽의 거대한 도서관 신관. 시험 기간엔 아침 오픈런이 벌어진다.","glasses"],
   ["kyu","규장각",bc(f(/^규장각/)),"조선 왕실 도서관 자료를 보존, 연구하는 한국학 연구 기관. 전시실에서 옛 책과 지도를 볼 수 있다.","oldbook"],
   ["moa","서울대학교미술관",bc(f(/^미술관$/)),"정문 가까이 있는 현대미술관. 경사진 외관이 언덕 지형과 어울린다.","postcard"],
   ["museum","서울대학교박물관",bc(f(/^박물관$/)),"선사 시대 유물부터 근현대 자료까지 소장한 대학 박물관.","pottery"],
   ["su","학생회관",bc(G.SU),"학생식당, 동아리방, 생협이 모인 학생 생활의 중심. 점심 줄은 늘 길다.","hoodie"],
   ["eng","301동 공대 언덕",bc(f(/제1공학관/)),"캠퍼스 가장 높은 곳의 공과대학. 셔틀 없이 걸어 오르면 전설이 된다.","jacket"],
   ["tree","느티나무 카페",bc(f(/^느티나무$/)),"학생들이 운영 방식부터 함께 만든 캠퍼스 카페로 알려진 곳. 과제와 수다의 성지.",null],
   ["weather","기상관측소",bc(f(/^기상관측소$/)),"대기과학 실습용 관측 시설. 오늘 비가 올지 가장 먼저 아는 건물.","umbrella"],
   ["astro","천문대",bc(f(/^천문대$/)),"캠퍼스 위쪽의 천체 관측 시설. 맑은 밤엔 서울 하늘에서도 별을 찾는다.","starmap"],
   ["dorm","관악사 (기숙사)",bc(f(/^관악사$/)||G.DORMS[0]),"관악산 자락의 학생 기숙사 단지. 919동 앞 언덕은 매일 아침 등산이다.",null],
   ["hoam","호암교수회관 방면",(()=>{const p=G.poiBy(/^호암교수회관$/);return p?{c:p.c,r:40}:null;})(),"캠퍼스 동쪽 낙성대 방향, 학술 행사와 손님 숙소로 쓰이는 교수회관.",null]
  ];
  SPOTS=L.filter(x=>x[2]&&x[2].c).map(([id,name,loc,lore,item])=>({id,name,c:loc.c,r:loc.r,b:loc.b,lore,item}));}
function visitSpot(s){W.dex.add(s.id);A.R.log.push("명물: "+s.name);
  if(s.item&&!W.bag.includes(s.item)&&!Object.values(W.eq).includes(s.item))give(s.item,true);
  W.stats.LUK+=0;// 자리
  window.RPG._.xp(25,"명물");
  G.toast(`명물 도감 ${W.dex.size}/${SPOTS.length}: ${s.name}`);
  if(W.dex.size===5)G.badge("spot5","명물 5곳");if(W.dex.size===SPOTS.length)G.badge("spotall","관악 명물 마스터");
  if(!W.inFight)A.R.queue.push(()=>{G.cardOpen("명물 발견, "+s.name,`도감 ${W.dex.size}/${SPOTS.length}`,`<p>${E(s.lore)}</p>${s.item?`<p class="note">기념품: <b>${E(ITEMS[s.item].n)}</b>, ${E(ITEMS[s.item].d)}. 가방에서 장착하세요.</p>`:""}`);
    G.act("확인",G.closeCard,true);if(s.item)G.act("가방 열기",bagCard);});}

/* ───────── 상점 (학생회관 생협, 교보문고, 편의점) ───────── */
const SHOP=[["americano",2500],["kimbap",1500],["choco",800],["energy",2200],["seat",1000],["hoodie",39000],["sneakers",49000],["boots",79000],["glasses",25000]];
function shopCard(where,back){if(window.Shops&&Shops.legacy&&Shops.legacy(where,back,SHOP))return;/* 공통 상점(shops.js) */const P=G.P;G.cardOpen(where,"관악페이 "+P.pay.toLocaleString()+"원",`<div class="perks" id="shopGrid"></div>`);
  for(const [id,p0] of SHOP){const price=Math.round(p0*(window.__rpgm&&window.__rpgm.coop?0.9:1));const it=ITEMS[id];const b=document.createElement("button");b.type="button";b.innerHTML=`<b>${E(it.n)}</b>, ${price.toLocaleString()}원<br><small>${E(it.d)}</small>`;
    b.onclick=()=>{if(P.pay<Cheat.need(price)){G.toast("관악페이가 모자라요");return;}P.pay-=price;give(id);shopCard(where,back);};$("shopGrid").appendChild(b);}
  G.act("가방",bagCard);G.act("돌아가기",back||G.closeCard,true);}

/* ───────── 가방, 능력치 카드 ───────── */
function bagCard(){const back=G.P.inside?()=>G.renderBuildingCard(G.P.inside):G.closeCard;
  const eq=Object.keys(SLOTN).map(s=>`<div class="row"><span>${SLOTN[s]}</span><span>${W.eq[s]?E(ITEMS[W.eq[s]].n):'<span class="note">비어 있음</span>'}</span></div>`).join("");
  const sts=Object.keys(SN).map(k=>`<div class="row"><span>${SN[k]}</span><span>${stat(k)}${stat(k)!==W.stats[k]?` <small class="note">(기본 ${W.stats[k]})</small>`:""}</span></div>`).join("");
  G.cardOpen("가방","능력치, 장비, 아이템",`<div class="docs"><div class="doc"><h4>능력치</h4>${sts}</div><div class="doc"><h4>장비</h4>${eq}</div></div><div class="perks" id="bagGrid"></div>${W.bag.length?"":'<p class="note">가방이 비었어요. 명물을 찾아가거나 생협, 교보문고에서 사 보세요.</p>'}`);
  const cnt={};for(const id of W.bag)cnt[id]=(cnt[id]||0)+1;
  for(const id in cnt){const it=ITEMS[id];const b=document.createElement("button");b.type="button";b.dataset.id=id;b.innerHTML=`<b>${E(it.n)}</b>${cnt[id]>1?" ×"+cnt[id]:""}, ${it.slot==="use"?"사용":SLOTN[it.slot]?SLOTN[it.slot]+" 장착":"보관"}<br><small>${E(it.d)}</small>`;
    b.onclick=()=>{if(it.slot==="use")useItem(id);else if(SLOTN[it.slot]){equip(id);G.toast(it.n+" 장착");}else{try{window.Items&&Items.inspect(id);}catch(_){}}bagCard();};$("bagGrid").appendChild(b);}
  try{window.Items&&Items.bagExtra&&Items.bagExtra();}catch(_){}/* 재료 주머니, 등급 색(items.js) */
  G.act("닫기",back,true);}

/* ───────── 보스전 (턴제) ───────── */
const BOSSES=[
 {id:"midterm",role:"student",n:"중간고사 대마왕",hp:120,atk:[8,16],day:2,where:()=>{const c=G.P.tt&&G.P.tt[0];return c?c.slots[0].b:G.LIB;},
  intro:"강의실 문이 닫히고 시험지가 나눠진다. 첫 장부터 처음 보는 문제다.",moves:["킬러 문항을 던졌다","남은 시간 10분을 외쳤다","OMR 카드를 한 칸 밀리게 했다","'범위 아닌데요?' 문제를 냈다"],
  skill:{n:"벼락치기 공식 투하",k:"INT",m:4},reward:"exam_crown",xp:150},
 {id:"reviewer2",role:"grad",n:"리뷰어 2",hp:140,atk:[9,17],day:2,where:()=>window.__rpg.lab||G.LIB,
  intro:"메일함에 '결정: 대폭 수정'이 도착했다. 리뷰어 2가 모습을 드러낸다.",moves:["'기본 문헌을 모르는 듯' 공격","추가 실험 12개를 요구했다","그림 3의 축 이름을 지적했다","자기 논문 인용을 강요했다"],
  skill:{n:"완벽한 반박문",k:"INT",m:4},reward:"reviewer_pen",xp:170},
 {id:"committee",role:"prof",n:"학과 평가위원회",hp:130,atk:[8,15],day:2,where:()=>G.ADMIN||G.LIB,
  intro:"행정관 회의실. 평가 지표가 빼곡한 문서가 테이블 위에 쌓여 있다.",moves:["논문 실적표를 펼쳤다","강의평가 그래프를 띄웠다","'연구비 집행률이 낮네요' 공격","회의를 30분 연장했다"],
  skill:{n:"연구 성과 발표",k:"CHA",m:4},reward:"eval_plaque",xp:160},
 {id:"audit",role:"staff",n:"종합 감사팀",hp:130,atk:[8,15],day:2,where:()=>G.ADMIN||G.LIB,
  intro:"감사팀이 지난달 결재 서류 상자를 들고 들어온다.",moves:["누락된 직인을 찾아냈다","영수증 날짜를 물었다","'규정 몇 조 몇 항이죠?' 공격","보완 서류 제출 기한을 오늘로 정했다"],
  skill:{n:"규정집 정확 인용",k:"CHA",m:4},reward:"audit_badge",xp:160},
 {id:"boar",role:"hiker",n:"관악산 멧돼지",hp:110,atk:[10,18],day:1,where:()=>{const H=window.RPG._.HIKE;const t=H.find(c=>c.id==="pagoda")||H[H.length-1];return t?{c:t.c,top:t.top,label:t.name,point:true}:null;},
  intro:"덤불이 흔들리더니 멧돼지 한 마리가 등산로를 막아선다. 등을 보이며 뛰면 안 된다.",moves:["콧김을 내뿜으며 돌진했다","나무를 들이받았다","땅을 파헤치며 위협했다"],
  skill:{n:"호루라기 크게 불기",k:"STA",m:4},reward:"boar_tusk",xp:150,flee:"멧돼지가 숲으로 돌아갔다. (실제 산에서 멧돼지를 만나면 등을 보이지 말고 천천히 물러나 나무나 바위 뒤로 피하세요.)"},
 {id:"seatwar",role:null,n:"중도 자리 전쟁: 자리맡기 군단",hp:90,atk:[6,12],day:1,where:()=>G.LIB,
  intro:"열람실 빈자리마다 가방과 '잠시 자리 비움' 메모가 놓여 있다. 메모들이 일제히 당신을 노려본다.",moves:["'5분만요' 메모를 붙였다","충전기만 꽂아 두고 사라졌다","외투로 의자 두 개를 점령했다"],
  skill:{n:"좌석 반납 규정 안내",k:"CHA",m:3},reward:"seat_army",xp:110}
];
function bossFor(target){return BOSSES.filter(b=>!W.boss.has(b.id)&&(!b.role||b.role===A.R.role)&&G.dayIdx()>=b.day);}
function bossAt(b){return bossFor().find(x=>{const w=x.where();return w&&w===b;});}
function fight(bs,back){W.inFight=true;const P=G.P;let hp=bs.hp,guard=false,skillUsed=false,turn=0,log=[];const main=MAIN[A.R.role]||"INT";
  const draw=()=>{G.cardOpen("보스전, "+bs.n,`턴 ${turn+1}`,
    `<p class="note">${E(bs.intro)}</p><div class="row"><span>${E(bs.n)}</span><span>${Math.max(0,Math.round(hp))}/${bs.hp}</span></div><div class="bar"><i style="width:${100*Math.max(0,hp)/bs.hp}%;background:var(--rose)"></i></div>
     <div class="row" style="margin-top:6px"><span>나 (체력)</span><span>${Math.round(P.st)}/${(window.Vitals?Vitals.stMax:100)}</span></div><div class="bar"><i style="width:${Math.min(100,P.st/(window.Vitals?Vitals.stMax:100)*100)}%"></i></div>
     ${log.length?`<ul class="note" style="margin:6px 0 0;padding-left:18px">${log.slice(-4).map(x=>`<li>${E(x)}</li>`).join("")}</ul>`:""}`);
    G.act(`공격 (${SN[main]} ${stat(main)})`,()=>hit(8+stat(main)*2+rr()*8,"공격"),true);
    if(!skillUsed)G.act(`스킬: ${bs.skill.n}`,()=>{skillUsed=true;hit(stat(bs.skill.k)*bs.skill.m+10+rr()*10,bs.skill.n);});
    G.act("방어",()=>{guard=true;log.push("자세를 가다듬었다. 다음 피해 절반");bossTurn();});
    const usable=[...new Set(W.bag.filter(id=>ITEMS[id].slot==="use"&&ITEMS[id].st))];for(const id of usable.slice(0,2))G.act(ITEMS[id].n+" 사용",()=>{useItem(id);if(id==="choco"){hp-=6;log.push("초코파이의 정(情)으로 기세 +6");}else log.push(ITEMS[id].n+" 사용");bossTurn();});
    G.act("후퇴",()=>{W.inFight=false;G.toast("일단 물러났다. 다시 도전할 수 있어요");back();});};
  const hit=(d,what)=>{const crit=rr()<0.08+stat("LUK")*0.02;if(crit)d*=1.6;d=Math.round(d);hp-=d;log.push(`${what}! ${d} 피해${crit?" (치명타)":""}`);if(hp<=0)return win();bossTurn();};
  const bossTurn=()=>{turn++;let d=bs.atk[0]+rr()*(bs.atk[1]-bs.atk[0])-stat("STA")*0.6;if(guard){d/=2;guard=false;}d=Math.max(2,Math.round(d));A.st(-d);try{window.Vitals&&Vitals.hurt(Math.round(d*.4),{src:"battle",soft:true,quiet:true});}catch(_){}log.push(`${bs.n}: ${pk(bs.moves)} (−${d})`);
    if(P.st<=0)return lose();draw();};
  const win=()=>{W.inFight=false;W.boss.add(bs.id);give(bs.reward,true);window.RPG._.xp(bs.xp,"보스");G.badge("boss_"+bs.id,bs.n+" 격파");
    if(bs.id==="reviewer2")A.stat("paper",15,0,100);if(bs.id==="committee")A.stat("fund",2000);if(bs.id==="midterm")P.gpa=Math.min(4.3,P.gpa+0.2);
    for(const q of P.quests)if(q.rpg&&q.kind==="boss"&&q.boss===bs.id)q.done=true;G.markSide();
    G.post("관악당봇",`누군가 '${bs.n}'을(를) 물리쳤습니다`);
    G.cardOpen("승리! "+bs.n,`+${bs.xp} XP`,`<p>${E(bs.flee||"해냈다. 관악당에 무용담이 올라갔다.")}</p><p>전리품: <b>${E(ITEMS[bs.reward].n)}</b>, ${E(ITEMS[bs.reward].d)}</p>`);
    G.act("장착하러 가방 열기",bagCard,true);G.act("계속",back);};
  const lose=()=>{W.inFight=false;A.st(15);G.cardOpen("패배…",bs.n,`<p>오늘은 졌다. 체력을 회복하고 내일 다시 도전하자.</p>`);G.act("확인",back,true);};
  draw();}

/* ───────── rpg.js에서 부르는 고리 ───────── */
const X={};
X.start=role=>{A=window.RPG._;G=window.__g;W.started=true;W.stats={...(BASE[role]||BASE.student)};if(!SPOTS.length)buildSpots();refreshBossQuests();};
/* 능력치 성장(2026-11-30 밸런스 점검): 전에는 레벨마다 2씩 끝없이 올라 Lv 100이면 주 능력치 100 넘음 → 치명타 확률(운×2%) 100%, 보스 피해(체력×0.6 빼기) 최소치,
   스킬 피해(지능×5) 수백이 되어 숫자가 뜻을 잃었다. Lv 20까지는 그대로, 그 뒤 주 능력치는 2레벨마다, 덤 능력치는 4레벨마다 하나. 이미 오른 값은 그대로 */
X.levelUp=lv=>{const k=MAIN[A.R.role]||"INT";const main=lv<=20||lv%2===0,extra=lv<=20||lv%4===0;if(main)W.stats[k]++;const o=pk(Object.keys(SN));if(extra)W.stats[o]++;
  if(!main&&!extra)return;
  const msg=main&&extra?`능력치 상승: ${SN[k]} +1, ${SN[o]} +1`:`능력치 상승: ${SN[main?k:o]} +1`;
  const grid=$("perkGrid");
  if(grid?.closest?.("#card:not([hidden])")){
    const line=document.createElement("div");line.className="note";line.textContent=msg;grid.before(line);
    window.Notify?.push?.({type:"reward",title:msg,read:true,logOnly:true});
  }else G.toast(msg);};
X.staRefund=()=>Math.min(0.3,Math.max(0,stat("STA")-3)*0.03);
X.luck=()=>stat("LUK")*0.015;
X.ui=btns=>{G=window.__g;A=window.RPG._;buildSpots();W.stats={...BASE[A.R.role]};const b=document.createElement("button");b.type="button";b.id="bagBtn";b.textContent="가방";b.onclick=bagCard;btns.appendChild(b);};
X.statRows=()=>{if(!A)return null;if(tourOn())return [["보스",W.boss.size+"마리"],["장비",Object.keys(W.eq).length+"/4"]];return [["명물",W.dex.size+"/"+SPOTS.length],["보스",W.boss.size+"마리"]];};
X.statusHTML=()=>tourOn()?`<h4 style="margin:6px 0 2px">능력치</h4><p>${Object.keys(SN).map(k=>`${SN[k]} ${stat(k)}`).join(", ")}</p><p class="note">명소 스탬프는 '여행' 버튼에서, 스탬프를 찍으면 기념품 장비가 가방에 들어와요.</p>`:`<h4 style="margin:6px 0 2px">능력치</h4><p>${Object.keys(SN).map(k=>`${SN[k]} ${stat(k)}`).join(", ")}</p><h4 style="margin:6px 0 2px">명물 도감 ${W.dex.size}/${SPOTS.length}</h4><p class="note">${SPOTS.map(s=>W.dex.has(s.id)?"✅ "+E(s.name):"⬜ ???").join(", ")}</p>`;
X.bcard=b=>{const P=G.P;
  if(b===G.SU)G.act("🛒 생협 매점",()=>shopCard("학생회관 생협",()=>G.renderBuildingCard(b)));
  const bs=bossAt(b);if(bs)G.act(`⚔️ 보스전: ${bs.n}`,()=>fight(bs,()=>G.renderBuildingCard(b)),true);};
function nearPt(c,r){const P=G.P;return Math.hypot(P.x-c[0],P.z-c[1])<r;}
const KYOBO=()=>{const p=G.poiBy(/^교보문고$/);return p?p.c:null;};
X.interact=()=>{if(!G||G.P.inside||G.P.riding)return;const k=KYOBO();if(k&&nearPt(k,14)){shopCard("교보문고 (서울대점)");return true;}
  for(const bs of bossFor()){const w=bs.where();if(w&&w.point&&nearPt(w.c,25)){fight(bs,G.closeCard);return true;}}};
X.hint=hint=>{if(!G||G.P.inside||G.P.riding||(hint&&!/정류장/.test(hint)))return undefined;const k=KYOBO();if(k&&nearPt(k,14))return "<kbd>E</kbd> 교보문고에서 아이템 사기";
  for(const bs of bossFor()){const w=bs.where();if(w&&w.point&&nearPt(w.c,25))return `<kbd>E</kbd> ⚔️ 보스전: ${E(bs.n)}`;}};
function refreshBossQuests(){const P=G.P;for(const bs of bossFor()){if(P.quests.some(q=>q.rpg&&q.kind==="boss"&&q.boss===bs.id))continue;const w=bs.where();if(!w)continue;
  P.quests.push({rpg:true,kind:"boss",boss:bs.id,type:"rpg",target:w,title:`⚔️ 보스: ${bs.n} (${w.label})`,from:{name:"보스",rel:0},done:false});G.toast("보스 출현: "+bs.n);}G.markSide();}
X.newDay=()=>{refreshBossQuests();};
// 관악 여행(tour.js)이 있으면 명소 스탬프는 그쪽이 맡고, 여기서는 스탬프에 맞춰 기념품과 능력치 보상만 준다
const TOUR_ITEM={gate:"sha_key",jaha:"ducky",budle:"cap",kyu:"oldbook",museum:"pottery",moa:"postcard",su:"hoodie",b301:"jacket",obs:"starmap",lib:"glasses",jaun:"boots",fall:"umbrella",enghill:"sneakers"};
const tourOn=()=>!!(window.Tour&&window.Tour.S&&window.Tour.S.stamps);
function tourSync(){const st=window.Tour.S.stamps;for(const id in st){if(W.dex.has("t:"+id))continue;W.dex.add("t:"+id);const it=TOUR_ITEM[id];
  if(it&&W.started&&!W.bag.includes(it)&&!Object.values(W.eq).includes(it)){give(it,true);const msg=`기념품: ${ITEMS[it].n} (가방에서 장착)`;if(window.Tour&&typeof window.Tour.note==="function"){try{window.Tour.note(msg);}catch(_){G.toast(msg);}}else G.toast(msg);}}}
X.frame=(rdt)=>{if(!G||!A)return;const P=G.P;if(tourOn()){if(W.started)tourSync();return;}if(P.inside===null&&!P.riding&&!W.inFight&&W.started){
    for(const s of SPOTS)if(!W.dex.has(s.id)&&Math.hypot(P.x-s.c[0],P.z-s.c[1])<s.r){visitSpot(s);break;}}
  if(P.inside)for(const s of SPOTS)if(!W.dex.has(s.id)&&s.b===P.inside)visitSpot(s);
  // 장비 체력은 걷기 소모를 조금 줄인다(능력치 체력 1당 3%, 최대 30%)
  W.lastMark+=rdt;};
X._={W,ITEMS,SPOTS:()=>SPOTS,BOSSES,fight,bagCard,shopCard,give,equip,stat,useItem,visitSpot,bossFor,refreshBossQuests};
window.RPGX=X;
})();
