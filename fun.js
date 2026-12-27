/* 관악 깨알 재미 (fun.js) — details.js 가 불러온다.
   소품에 E(휴대폰은 행동 버튼) 상호작용을 붙인다. rpg.js 의 window.RPGX 고리(interact, hint)에 합성으로 끼어들고,
   경험치는 RPG._.xp, 칭호는 rpg-story 의 칭호 목록, 배지는 게임의 badge 를 쓴다. 없으면 토스트만 띄운다.
   배경 사실: 정문 조형물은 '국립서울대학교'의 초성 ㄱ, ㅅ, ㄷ을 겹친 모양으로 알려져 있고, 학생식당 '천원의 아침밥'이 있다. */
(function(){
"use strict";
let G,A,SP;const F={n:{},day:{},cups:0,picked:new Set(),righted:new Set(),parcel:new Set()};window.FUN=F;
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const xp=(n,why)=>{try{window.RPG._.xp(n,why);}catch(e){}};
const P=()=>G.P,day=()=>G.dayIdx(),hr=()=>G.hourOf();
const once=k=>{const d=day();if(F.day[k]===d)return false;F.day[k]=d;return true;};
const cnt=k=>(F.n[k]=(F.n[k]||0)+1);
function title(t){try{const st=window.RPGX&&RPGX._story;if(st&&st.S){if(!st.S.titles.includes(t))st.S.titles.push(t);st.S.title=t;}}catch(e){}G.toast("칭호 획득: "+t);G.post("관악당봇",`누군가 칭호 '${t}'를 얻었습니다`);}
function milestone(k,n,t,badge){const c=F.n[k]||0;if(c===n){title(t);if(badge)G.badge("fun_"+k,badge);xp(20,t);}}
function near(list,r,skip){
  if(!list)return null;
  const p=P();
  let best=-1,bd=r;
  for(let i=0;i<list.length;i++){
    const s=list[i],dx=s[0]-p.x;
    if(dx<=-bd||dx>=bd)continue;
    const dz=s[1]-p.z;
    if(dz<=-bd||dz>=bd||skip?.has(i))continue;
    const d=Math.hypot(dx,dz);
    if(d<bd){bd=d;best=i;}
  }
  return best<0?null:{s:list[best],i:best};
}
const card=(t,sub,html)=>G.cardOpen(t,sub,html);
const done=(msg)=>{G.closeCard();if(msg)G.toast(msg);G.markSide();};
const pay=n=>{P().pay+=n;};
const st=n=>{P().st=Math.max(0,Math.min((window.Vitals?Vitals.stMax:100),P().st+n));};

/* 각 상호작용: test() → 근처면 {hint, run} */
const ACTS=[
 // 정문 인증샷
 ()=>{const p=P();const gp=A.gate?A.gate.position:{x:G.GATE[0],z:G.GATE[1]};if(Math.hypot(p.x-gp.x,p.z-gp.z)>12)return null;return {hint:"정문 '샤' 앞에서 인증샷",run:()=>{
   card("📸 정문 인증샷","관악캠퍼스의 상징",`<p>정문 조형물은 <b>국립서울대학교</b>의 초성 <b>ㄱ, ㅅ, ㄷ</b>을 겹쳐 만든 모양으로 알려져 있어요. 학생들은 그냥 '샤'라고 불러요.</p><p class="note">입학식 날, 졸업식 날, 그리고 합격 발표 날 사진 명소.</p>`);
   G.act("브이 하고 찍기",()=>{if(once("gate")){xp(10,"인증샷");cnt("gate");G.badge("fun_gate","샤 인증");G.post("익명","정문 샤 앞에서 사진 찍는 새내기 귀엽다");}done("찰칵! 오늘의 인증샷 저장");},true);
   G.act("샤 포즈 따라하기",()=>{if(once("gate2")){xp(5);}done(Math.random()<0.5?"지나가던 관광객이 같이 찍자고 한다":"팔이 ㅅ자로 안 굽혀진다");});G.act("닫기",()=>G.closeCard());}};},
 // 자판기
 ()=>{const n=near(SP.vend,2.8);if(!n)return null;return {hint:"자판기에서 음료 뽑기 (1,200원)",run:()=>{
   if(P().pay<Cheat.need(1200)){G.toast("잔액이 부족해요. 관악페이 충전이 필요해요");return;}pay(-1200);cnt("vend");const r=Math.random();
   if(r<0.06){st(24);done("🎰 음료가 두 개 나왔다! 체력 +24");G.post("익명","자판기에서 두 개 나옴 오늘 운 다 썼다");}
   else if(r<0.12){card("🥫 동전이 걸렸다","1,200원이 사라졌다",`<p>자판기가 조용하다. 반환 버튼도 반응이 없다.</p>`);G.act("옆을 탁 친다",()=>{if(Math.random()<0.5){st(12);done("덜컹! 음료가 나왔다. 체력 +12");}else{done("손만 아프다. 옆 사람이 쳐다본다");}},true);G.act("포기한다",()=>done("관악당에 '○○관 자판기 먹튀 주의' 글을 올렸다"));}
   else{st(12);done(["캔커피 획득. 체력 +12","이온음료 획득. 체력 +12","옥수수수염차 획득. 체력 +12","식혜 획득. 체력 +12"][Math.floor(Math.random()*4)]);}
   xp(2);milestone("vend",10,"자판기 VIP","자판기 단골");}};},
 // 넘어진 킥보드 세우기
 ()=>{const k=SP.kickDown;if(!k)return null;const n=near(k.list,2.4,F.righted);if(!n)return null;const idx=n.i;return {hint:"넘어진 공유 킥보드 세우기",run:()=>{
   F.righted.add(idx);const M=new THREE.Matrix4(),Q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),n.s[2]);M.compose(new THREE.Vector3(n.s[0],G.standingHeight(n.s[0],n.s[1]),n.s[1]),Q,new THREE.Vector3(1,1,1));k.im.setMatrixAt(idx,M);k.im.instanceMatrix.needsUpdate=true;
   P().rep+=1;xp(3);cnt("kickfix");G.toast("킥보드를 세웠다. 인맥 +1");milestone("kickfix",5,"킥보드 정리 요정","킥보드 정리");}};},
 // 공유 킥보드 타기: 다음 수업 건물 앞까지
 ()=>{const n=near(SP.kick,2.4);if(!n)return null;return {hint:"공유 킥보드 타기 (1,500원)",run:()=>{
   const c=(P().classes||[]).find(c=>c.st==="todo");const q=(P().quests||[]).find(q=>!q.done&&q.target&&q.target.c);const tgt=c?c.b:(q?q.target:null);
   card("🛴 공유 킥보드","1분 150원, 헬멧 필수(라고 쓰여 있다)",`<p>${tgt?`<b>${E(tgt.label||tgt.name)}</b> 앞까지 달릴까요?`:"딱히 갈 곳이 없어요. 한 바퀴만 돌아볼까요?"}</p><p class="note">관악의 언덕은 킥보드에게도 가혹하다.</p>`);
   G.act(tgt?"출발 (약 4분)":"한 바퀴 (5분)",()=>{if(P().pay<Cheat.need(1500)){done("잔액 부족");return;}pay(-1500);cnt("kick");
     if(Math.random()<0.12){st(-10);G.skipMinutes(3);done("과속방지턱에서 휘청! 체력 −10. 걸어가는 게 나을 뻔");return;}
     if(tgt){const d=G.NODES[tgt.door]||tgt.c;const f=G.freeSpot?G.freeSpot(d[0],d[1],tgt.c[0],tgt.c[1]):d;P().x=f[0];P().z=f[1];G.skipMinutes(4);done("슝! "+(tgt.label||tgt.name)+" 도착");}else{G.skipMinutes(5);st(5);done("바람이 시원하다. 체력 +5");}
     xp(3);milestone("kick",5,"관악 킥라니","킥보드 마스터");},true);G.act("안 탄다",()=>G.closeCard());}};},
 // 커피컵 줍기
 ()=>{const c=SP.cup;if(!c)return null;const n=near(c.list,2.2,F.picked);if(!n)return null;const idx=n.i;return {hint:"버려진 커피컵 줍기",run:()=>{
   F.picked.add(idx);F.cups++;const M=new THREE.Matrix4().makeScale(0,0,0);c.im.setMatrixAt(idx,M);c.im.instanceMatrix.needsUpdate=true;G.toast(`커피컵을 주웠다 (손에 ${F.cups}개). 분리수거함에 버리자`);}};},
 // 분리수거함
 ()=>{if(!F.cups)return null;const n=near(SP.bin,2.6);if(!n)return null;return {hint:`분리수거함에 컵 ${F.cups}개 버리기`,run:()=>{
   const k=F.cups;F.cups=0;P().rep+=k;xp(4*k,"환경 지킴이");F.n.clean=(F.n.clean||0)+k;G.toast(`컵 ${k}개 분리수거 완료. 인맥 +${k}`);if(F.n.clean>=10&&!F.day.cleanT){F.day.cleanT=1;title("캠퍼스 환경 지킴이");G.badge("fun_clean","환경 지킴이");}}};},
 // 게시판
 ()=>{const n=near(SP.board,3);if(!n)return null;return {hint:"게시판 포스터 보기",run:()=>{
   const L=[["🎸 밴드 동아리 신입 부원 모집","합주실은 학생회관 지하. 드럼 치는 사람 급구."],["📚 토익 스터디 구함","중도 스터디룸 매주 화목 7시. 지각비 천원."],["🗳 총학생회 선거","투표율 50% 넘으면 학생회관 앞 붕어빵 무료."],["🎧 분실물: 에어팟","자하연 근처에서 잃어버렸어요. 오리가 가져갔을 수도."],["🚀 창업 경진대회","팀원 구함. 아이디어: 셔틀 줄 예측 앱."],["⛰ 등산 동아리","관악산 정기 산행. 연주대에서 컵라면."],["🏠 방 양도","녹두 원룸, 오르막 5분(이라고 쓰고 15분)."],["🍚 천원의 아침밥","아침 8시 학생식당. 일찍 일어나는 새내기가 밥을 먹는다."]];
   const pick=L.sort(()=>Math.random()-0.5).slice(0,4);card("📌 게시판","오늘 붙은 포스터",pick.map(([a,b])=>`<p><b>${E(a)}</b><br><span class="note">${E(b)}</span></p>`).join(""));
   G.act("포스터 사진 찍어 두기",()=>{if(once("board"+n.i)){xp(3);cnt("board");}milestone("board",8,"게시판 고고학자","게시판 정독");done("찰칵. 나중에 볼 것 같지는 않다");},true);G.act("닫기",()=>G.closeCard());}};},
 // 현수막
 ()=>{const n=near(SP.banner,4);if(!n)return null;const t=n.s[2];return {hint:"현수막 읽기",run:()=>{
   if(/선거/.test(t)){card("🗳 "+t,"투표소: 학생회관 앞",`<p>투표하면 붕어빵을 준대요.</p>`);G.act("투표하러 간다 (10분)",()=>{if(once("vote")){G.skipMinutes(10);st(5);xp(15,"투표");G.badge("fun_vote","민주 시민");}done("투표 완료! 붕어빵 획득. 체력 +5");},true);G.act("닫기",()=>G.closeCard());}
   else G.toast("현수막: "+t);}};},
 // 파라솔 테이블에서 쉬기
 ()=>{const n=near(SP.parasol,2.6);if(!n)return null;return {hint:"파라솔 테이블에서 쉬기",run:()=>{
   const h=hr();if(h>=12&&h<13.5&&Math.random()<0.5){G.toast("점심시간이라 빈자리가 없다…");return;}
   card("☂️ 파라솔 테이블","잠깐 앉아 갈까요?",`<p>${h>=19?"저녁 바람이 선선하다. 옆 테이블은 치킨을 시켰다.":h<10?"아침 햇살. 커피 한 잔이 생각난다.":"학생들이 과제 얘기를 하고 있다."}</p>`);
   G.act("15분 쉬기",()=>{G.skipMinutes(15);st(15);if(once("rest"+n.i))xp(2);cnt("rest");done("체력 +15");},true);G.act("옆 테이블 대화 엿듣기",()=>{G.skipMinutes(5);const R=["\"교수님이 기말 범위 다 나간대\"","\"녹두 그 집 문 닫았대\"","\"셔틀 줄 오늘 정문 밖까지 섰대\"","\"중도 4층 콘센트 자리 명당\"","\"관악산 고양이가 연구실까지 따라왔어\""];done("들은 이야기: "+R[Math.floor(Math.random()*R.length)]);xp(2);});}};},
 // 기숙사 택배
 ()=>{const n=near(SP.parcel,2.4);if(!n)return null;return {hint:"택배 더미 살펴보기",run:()=>{
   if(F.parcel.has(day()+":"+n.i)){G.toast("오늘은 더 볼 게 없다");return;}F.parcel.add(day()+":"+n.i);
   const r=Math.random();if(r<0.35){const it=[["컵라면 한 박스",()=>st(25),"체력 +25"],["전공 책",()=>{P().gpa=Math.min(4.3,(P().gpa||3)+0.02);},"학점 +0.02"],["고양이 간식",()=>{F.catTreat=(F.catTreat||0)+3;},"고양이에게 줄 수 있다"],["엄마가 보낸 반찬",()=>{st(30);P().rep+=1;},"체력 +30, 룸메와 나눠 먹어 인맥 +1"]][Math.floor(Math.random()*4)];it[1]();xp(5);G.toast(`내 택배다! ${it[0]} (${it[2]})`);cnt("parcel");}
   else G.toast(["남의 택배다. 손대지 않는다","'○○호 ○○○님' … 나 아니다","박스에 고양이가 들어가 있다"][Math.floor(Math.random()*3)]);}};},
 // 등산로 표지판
 ()=>{const n=near(SP.trail,6);if(!n)return null;return {hint:"관악산 연주대 오르기",run:()=>{
   card("⛰ 관악산 등산로","연주대(629m)까지",`<p>캠퍼스 뒷산이 바로 관악산. 정상 연주대에는 절벽 위 암자가 있어요.</p><p class="note">왕복 약 2시간, 체력 −45</p>`);
   G.act("정상까지 간다",()=>{if(P().st<45){done("체력이 부족해요. 학식 먹고 오세요");return;}G.skipMinutes(120);st(-45);xp(once("summit")?40:8,"연주대");cnt("summit");G.post("익명","오늘 수업 째고 연주대 감. 후회 없음");done("정상에서 본 캠퍼스는 손톱만 했다. XP +40");milestone("summit",1,"연주대 정복자","관악산 정상");},true);G.act("입구에서 사진만",()=>{if(once("trailpic")){xp(3);st(5);done("등산객 아저씨가 귤을 줬다. 체력 +5");}else done("오늘은 귤이 떨어졌대요. 사진만 찰칵");});}};},
 // 자하연 오리
 ()=>{if(!SP.jaha)return null;const p=P();if(Math.hypot(p.x-SP.jaha[0],p.z-SP.jaha[1])>26)return null;return {hint:"자하연 오리 구경",run:()=>{
   card("🦆 자하연","연못가 벤치",`<p>오리들이 한가롭다. 팻말: <b>"먹이를 주지 마세요"</b></p>`);
   G.act("멍 때리기 (10분)",()=>{G.skipMinutes(10);st(10);if(once("duck"))xp(3);cnt("duck");done("머리가 맑아졌다. 체력 +10");milestone("duck",3,"자하연 명상가","오리 관찰자");},true);
   G.act("과자를 던진다",()=>{P().rep=Math.max(0,P().rep-1);G.post("익명","자하연에 과자 던지는 사람 봤다 팻말 안 보이나");done("지나가던 미화 선생님이 고개를 젓는다. '오리 배탈 나요.' 인맥 −1");});}};},
 // 정문 안내도
 ()=>{const n=near(SP.mapboard,4);if(!n)return null;return {hint:"캠퍼스 안내도 보기",run:()=>{
   const lect=G.nowLectures?G.nowLectures():0;card("🗺 캠퍼스 안내도","관악캠퍼스",`<p>이 게임의 캠퍼스에는 건물 <b>${G.B.length}</b>동, 이름 있는 장소 <b>${G.NAMED.length}</b>곳이 있어요. 지금 진행 중인 강의는 <b>${lect}</b>개.</p><p class="note">정문에서 공대(301동)까지는 걸어서 25분, 오르막. 셔틀을 타세요.</p>`);G.act("닫기",()=>G.closeCard(),true);}};},
 // 방향 안내판
 // 겨울 눈사람 (details.js 계절 디테일)
 ()=>{const S=A.season;if(!S||S.cur!=="winter")return null;const n=near(SP.snowman,2.8);if(!n)return null;return {hint:"눈사람 꾸미기",run:()=>{
   card("⛄ 눈사람","누가 만들었을까",`<p>목도리를 두른 눈사람이 ${n.i%2?"기숙사":"건물"} 앞을 지키고 있다. 코는 학식 당근 같다.</p>`);
   G.act("목도리 고쳐 매 주기",()=>{if(once("snow"+n.i)){xp(4);P().rep+=1;cnt("snowman");}milestone("snowman",3,"눈사람 수호자","눈사람 친구");done("눈사람이 조금 더 따뜻해 보인다. 인맥 +1");},true);
   G.act("옆에 작은 눈사람 하나 더",()=>{G.skipMinutes(10);st(-4);if(once("snowmk"))xp(6);done("손이 꽁꽁. 작은 눈사람 완성! 체력 −4");});}};},
 // 가을 낙엽 더미 / 봄 벚꽃잎 더미
 ()=>{const S=A.season;if(!S||(S.cur!=="autumn"&&S.cur!=="spring"))return null;const n=near(SP.mound,2.2);if(!n)return null;const au=S.cur==="autumn";return {hint:au?"낙엽 더미에 뛰어들기":"벚꽃잎 한 줌 날리기",run:()=>{
   if(!once((au?"leaf":"petal")+n.i)){G.toast(au?"바스락… 이미 납작해졌다":"꽃잎이 이제 별로 없다");return;}cnt(au?"leaf":"petal");xp(2);st(3);
   G.toast(au?["바스락! 기분 최고. 체력 +3","낙엽 속에서 은행 냄새가… 체력 +3","낙엽을 쓸던 미화 선생님이 웃으며 손을 흔든다. 체력 +3"][Math.floor(Math.random()*3)]:["꽃잎이 흩날린다. 사진각! 체력 +3","벚꽃 엔딩이 흘러나오는 것 같다. 체력 +3"][Math.floor(Math.random()*2)]);
   milestone(au?"leaf":"petal",5,au?"낙엽 다이버":"벚꽃 요정",au?"낙엽 다이브":"벚꽃 날리기");}};},
 ()=>{const n=near(SP.dirsign,3);if(!n)return null;return {hint:"방향 안내판 보기",run:()=>{G.toast(Math.random()<0.3?"안내판을 봐도 여기가 어딘지 모르겠다 (새내기 국룰)":"안내판 덕에 방향을 잡았다");if(once("dir"+n.i))xp(1);}};},
];
function busy(){try{if(G.boardableBus&&G.boardableBus())return true;const p=P();for(const n of G.npcs)if(n.vis&&Math.hypot(n.x-p.x,n.z-p.z)<2.6)return true;for(const c of (G.CATS||[]))if(Math.hypot(c.x-p.x,c.z-p.z)<2.6)return true;}catch(e){}return false;}
function find(){const p=P();if(!p||p.inside||p.riding||busy())return null;for(const f of ACTS){try{const r=f();if(r)return r;}catch(e){}}return null;}
function onPigeon(){cnt("pigeon");if(F.n.pigeon===1)G.toast("비둘기들이 푸드덕 날아올랐다");milestone("pigeon",30,"비둘기 몰이꾼","비둘기 30마리");if(F.n.pigeon%10===0)xp(5);}
function wire(){const WX=window.RPGX;G=window.__g;A=window.ASSETS;SP=A&&A.spots;if(!WX||!G||!SP){setTimeout(wire,200);return;}
  A.onPigeon=onPigeon;
  const bi=WX.interact,bh=WX.hint;
  WX.interact=(...a)=>{const f=find();if(f){f.run();return true;}return bi?bi(...a):undefined;};
  WX.hint=(h,...a)=>{const f=find();if(f)return `<kbd>E</kbd> ${E(f.hint)}`;return bh?bh(h,...a):undefined;};
  // 체력 낮을 때 자판기 위치 알려주기 같은 소소한 팁은 생략. 준비 완료 표시
  F.ready=true;console.log("[FUN] ready",ACTS.length);}
wire();
})();
