/* 관악어 사전과 서울대 상징 (lexicon.js, window.Lexicon). collect.js 다음에 로드한다.
   서울대를 모르는 사람도 웃을 수 있게 하는 층: 낯선 말과 상징이 나올 때마다 뜻과 "왜 웃긴지"를 한 줄로 알려 주고, 그것을 모으게 한다.
   - 관악어 사전 42낱말: 그 말이 쓰이는 자리에 가거나 그 일을 겪으면 저절로 실린다(샤, 중도, 학관, 동 번호, 밥약, 낙동강 오리알 …).
   - 정장(교표) 조각 4개: 월계관, 펜과 횃불, 펼친 책, 교문 심볼. 조각마다 뜻을 알려 준다. 정장 그림은 그리지 않는다(상표 등록된 상징이라 글로만 설명).
   - 교목 느티나무: 정문 진입로의 큰 느티나무 아래에서 쉬기. 교조 백학: 하루 한 번 하늘을 지나간다.
   - 광클의 9시: 기숙사, 도서관에서 하는 수강신청 반응속도 놀이. 09:00:00 정각에 누른다.
   사실 출처: 서울대학교 대학상징 안내(정장의 월계관, 펜과 횃불, 책, 교문 심볼의 뜻, 교목 느티나무, 교조 백학, 교색), 70주년 사진집(1975년 진입로의 느티나무),
   프로젝트 소스북 두 권(학생 말, 별명). 문장은 직접 썼다. 학생 말의 뜻풀이는 널리 쓰이는 뜻만 적었다.
   진행은 localStorage "gwanak-lexicon-v1"(판을 넘어 이어지고 서버 저장에 함께 실린다). */
(function(){
"use strict";
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=id=>document.getElementById(id);
const KEY="gwanak-lexicon-v1";
let G=null,A=null,R=null,X=null,T=null;
const S=Object.assign({w:[],emb:[],tree:0,treeDay:-9,crane:0,craneDay:-9,click:0,clickDay:-9,talks:0,rides:0,seen:false},(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}");}catch(_){return {};}})());
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}};
window.__lexicon=S;
const xp=(n,why)=>{try{A.xp(n,why);}catch(_){}};const pay=n=>{try{A.pay(n);}catch(_){G.P.pay+=n;}};
const title=t=>{try{X._story.giveTitle(t);}catch(_){}};
const cen=p=>[p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];
const door=b=>b?(G.NODES[b.door]?[G.NODES[b.door][0],G.NODES[b.door][1]]:[b.c[0],b.c[1]]):null;
const dong=d=>{const b=G.BYDONG.get(d);return b?door(b):null;};
const near=(c,r)=>!!c&&Math.hypot(G.P.x-c[0],G.P.z-c[1])<r;
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
function hideNear(a,id,lo,hi){if(!a)return null;const c=[];for(const n of G.NODES){const d=Math.hypot(n[0]-a[0],n[1]-a[1]);if(d>=lo&&d<=hi)c.push(n);}if(!c.length)return G.freeSpot(a[0],a[1],a[0]+1,a[1]+1);const n=c[hash(id)%c.length];const f=G.freeSpot(n[0]+1.5,n[1]+1.5,n[0],n[1]);return [f[0],f[1]];}
const gate=()=>[G.GATE[0],G.GATE[1]],H=()=>G.hourOf(),out=()=>!G.P.inside&&!G.P.riding;

/* ───────── 관악어 사전 ─────────
   [id, 낱말, 뜻(모르는 사람용), 한마디, 실리는 조건] */
const W=[
 ["sha","샤","정문의 커다란 조형물을 부르는 말. 옆에서 보면 한글 '샤'처럼 생겼다.","사실은 글자 '샤'가 아니다. 다음 낱말을 보자.",()=>out()&&near(gate(),70)],
 ["gsd","ㄱㅅㄷ","'국립서울대학교'의 첫소리 ㄱ, ㅅ, ㄷ. 정문은 이 세 글자를 겹쳐 만든 열쇠 모양이고, '진리를 찾는 열쇠'를 뜻한다.","학생들은 수십 년째 ㄱㅅㄷ로 딴 말을 짓고 논다. 고스톱, 소주, 담배가 유명하다.",()=>out()&&near(gate(),18)],
 ["jungdo","중도","중앙도서관. 관악 사람들은 뭐든 두 글자로 줄인다.","\"중도에서 봐\"는 길 한가운데가 아니다.",()=>near(door(G.LIB),45)],
 ["seat","자리 맡기","시험기간 열람실에서 가방이나 책으로 자리를 잡아 두는 일.","가방만 여덟 시간 공부하고 간다.",()=>G.P.inside===G.LIB],
 ["hakgwan","학관","학생회관. 식당, 동아리방, 매점이 모인 건물.","관악의 거실쯤 된다.",()=>near(door(G.SU),45)],
 ["chun","천원의 아침","학생회관 식당의 천 원짜리 아침밥. 2015년에 시작됐고 기부금으로 굴러간다.","김밥 한 줄보다 싸다. 그래서 줄이 길다.",()=>near(door(G.SU),60)&&H()>=7&&H()<10],
 ["haksik","학식","학생 식당 밥. '학생 식당'도 길어서 줄였다.","\"오늘 학식 뭐야?\"는 관악의 아침 인사다.",()=>Object.keys(G.P.ateMeal||{}).length>0],
 ["bobyak","밥약","밥 약속. 주로 선배가 후배에게 밥을 사 주는 자리.","새내기의 3월 달력은 밥약으로 꽉 찬다.",()=>S.talks>=1],
 ["gwajam","과잠","학과 이름이 등에 크게 적힌 야구 점퍼.","입고 지하철을 타려면 용기가 조금 필요하다.",()=>S.talks>=4],
 ["dong","동 번호","관악의 건물은 이름보다 번호로 불린다. \"301동에서 봐\" 같은 식.","번호 순서와 위치는 별 상관이 없다. 그게 재미다.",()=>!!G.P.inside],
 ["jaha","자하연","캠퍼스 한가운데의 연못. '자줏빛 노을이 내려앉는 못'이라는 뜻.","오리가 산다. 오리가 선배다.",()=>G.JAHA&&near(cen(G.JAHA.p),55)],
 ["budle","버들골","공연도 하고 돗자리도 펴는 너른 잔디 골짜기.","땅 밑에는 큰비를 가두는 2만 톤짜리 물탱크가 있다.",()=>G.BUDLE&&near(cen(G.BUDLE.p),70)],
 ["lawn","총장잔디","행정관 앞 잔디밭의 옛 별명. 한때는 밟으면 안 됐다.","2022년부터는 누구나 쉬는 잔디광장이다. 요가도 한다.",()=>near(door(G.ADMIN),55)],
 ["acro","아크로","중앙도서관 앞 너른 마당 '아크로폴리스 광장'을 줄인 말. 학교에 큰일이 있을 때 사람들이 모이던 자리다.","평소에는 도서관 가는 조용한 길목이다.",()=>{const a=door(G.LIB),b=door(G.ADMIN);return !!a&&!!b&&out()&&near([(a[0]*2+b[0])/3,(a[1]*2+b[1])/3],40);}],
 ["upper","윗공대","캠퍼스 맨 위쪽, 산자락에 있는 공대 건물들. 아래쪽은 아랫공대.","셔틀을 놓치면 등교가 등산이 된다.",()=>G.P.z>650],
 ["s301","슈퍼 301","301동의 별명. 건물이 워낙 커서 붙었다.","안에서 길을 잃는 것도 전통이다.",()=>near(dong("301"),60)],
 ["xbox","엑박","302동의 별명. 외벽의 커다란 X자 무늬가 '이미지를 불러올 수 없음' 표시를 닮았다.","불러올 수 없는 건 졸업일지도 모른다.",()=>near(dong("302"),60)],
 ["dorm","관악사","기숙사 이름. 건물 번호가 9로 시작한다.","관악사 언덕은 날마다 하는 유산소 운동이다.",()=>near(door(G.DORMS[0]),60)],
 ["shuttle","셔틀","학교가 워낙 넓고 가팔라서 타는 교내 버스.","서울대입구역에는 서울대 입구가 없다. 그래서 셔틀을 탄다.",()=>S.rides>=1],
 ["nostop","중간엔 안 서요","'직통 302동' 셔틀은 중간에 서지 않는다. 줄이 짧다고 탔다가 꼭대기까지 끌려간다.","기사님에게 스무 번 말해도 대답은 같다.",()=>S.rides>=3],
 ["egg","낙동강 오리알","막차가 끊겨 윗공대에 홀로 남은 사람.","심야 셔틀 막차는 새벽 2시다.",()=>G.P.z>650&&out()&&(H()>=23||H()<4)],
 ["babo","3대 바보","서울대입구역에서 학교까지 걸어가는 사람을 놀리는 말.","걸어 보면 왜 바보인지 안다. 멀고, 오르막이다.",()=>out()&&!near(gate(),260)&&near(gate(),520)&&G.P.z<G.GATE[1]],
 ["sharo","샤로수길","정문의 '샤'와 '가로수길'을 합친 근처 골목 이름. 밥집과 술집이 모여 있다.","웨이팅 명단에 이름을 적는 것부터가 약속이다.",()=>out()&&near(gate(),90)&&H()>=17],
 ["nokdu","녹두거리","학교 아래 오래된 먹자골목. 고시촌과 붙어 있다.","막차가 끊기면 다 같이 택시를 잡는 곳.",()=>out()&&near(gate(),120)&&(H()>=22||H()<3)],
 ["grade","4.3","학점 만점. 4.5가 아니라 4.3이다.","0.2만큼 억울하다.",()=>(R.cnt.attend||0)>=1],
 ["yeongang","연강","쉬는 시간 없이 이어지는 수업. 다음 강의실이 언덕 위면 사실상 달리기 시험.","인문대에서 윗공대로 가는 연강은 전설로만 전해진다.",()=>(R.cnt.attend||0)>=3],
 ["sugang","광클","수강신청이 열리는 정각에 미친 듯이 누르는 일. 인기 수업은 1초 안에 마감된다.","입시보다 어렵다는 말이 있다. 기숙사나 도서관에서 연습해 볼 수 있다.",()=>S.click>=1],
 ["newbie","새내기, 헌내기, 화석","1학년은 새내기, 그 위는 헌내기, 아주 오래 다닌 사람은 화석.","화석은 놀림이면서 존경이다.",()=>R.lv>=2],
 ["teampl","팀플","조별과제. '팀 프로젝트'의 줄임.","\"저 이번 주 바빠서…\"가 세 번 올라오면 혼자 하게 된다.",()=>R.evDone&&R.evDone.has("group_proj")||G.dayIdx()>=2],
 ["nongsik","농식","농생대 옆 식당의 별명. 전망이 좋다.","식당마다 별명이 있다. 공대 간이식당은 '공깡'.",()=>near(dong("200"),70)],
 ["lablight","연구실 불빛","밤에도 꺼지지 않는 연구동의 창문.","대학원생이 산다는 뜻이다.",()=>(H()>=23||H()<4)&&G.LABS.some(b=>near(door(b),50))],
 ["fire","불의 산","풍수에서 관악산은 불기운이 센 산이라고 한다. 그 불을 막으려고 광화문에 해태를 세웠다는 옛이야기가 있다.","공부하는 기운으로 산을 누르려고 여기 학교를 앉혔다는 우스개도 돈다.",()=>{const p=G.poiBy(/^관악산$/);return !!p&&near([p.c[0],p.c[1]],90);}],
 ["haetae","해태","물을 다스려 불을 막는다는 상상의 짐승.","이 캠퍼스 풀숲에도 작은 해태가 몇 마리 앉아 있다.",()=>!!(window.Explore&&window.Explore.S.hae.length)],
 ["golf","골프장","관악캠퍼스 자리는 1975년 이전에 골프장이었다.","그래서 숲에서 녹슨 골프공이 나온다.",()=>!!(window.Collect&&window.Collect.golfGot.size)||!!(window.Explore&&window.Explore.S.frag.includes("f0"))],
 ["lux","VERITAS LUX MEA","서울대의 표어. 라틴어로 '진리는 나의 빛'.","학생들은 '진리는 나의 빛, 학자금은 나의 빚'이라고 받는다.",()=>S.emb.includes("book")],
 ["jeongjang","정장","학교 문장(紋章). 월계관 위에 펜과 횃불을 놓고, 그 위에 책과 교문 심볼을 얹은 짙은 파란색 그림이다.","옷 정장이 아니다. 네 조각을 다 찾으면 뜻이 이어진다.",()=>S.emb.length>=4],
 ["blue","SNU 블루","학교의 대표색. 짙은 파랑이다. 교색은 파랑, 베이지, 회색, 금색, 은색 다섯 가지.","과잠이 대체로 남색인 이유.",()=>S.emb.includes("laurel")],
 ["zelkova","느티나무","서울대의 교목(학교 나무). 만물을 품는 너그러움을 뜻한다.","1975년 관악으로 올 때 진입로에 큰 느티나무가 서 있었다.",()=>S.tree>=1],
 ["crane","백학","서울대의 교조(학교 새). 높이 나는 흰 학.","하루에 한 번쯤 캠퍼스 하늘을 지나간다. 올려다보자.",()=>S.crane>=1],
 ["bus5511","5511","서울대입구역과 학교를 오가는 시내버스 번호.","아침에는 문 앞까지 사람이 찬다.",()=>out()&&G.STOPS&&G.STOPS[0]&&near(G.STOPS[0].c||gate(),40)&&H()>=7&&H()<11],
 ["loop","순환도로","캠퍼스를 한 바퀴 도는 큰길. 셔틀과 달리기 동아리가 이 길을 돈다.","한 바퀴 돌면 오르막과 내리막을 다 겪는다.",()=>{try{return window.RPGX._goals.tr().walk>=2500;}catch(_){return false;}}],
 ["dogs","뒤돌지 마","관악산에서 내려온 들개를 만났을 때의 요령. 뛰지 말고, 눈을 피하고, 천천히 옆길로.","먹을 것을 들고 있으면 내려놓는다. 실제로 학생들이 나누는 요령이다.",()=>out()&&G.BUDLE&&near(cen(G.BUDLE.p),90)&&(H()>=19||H()<6)]];
const has=id=>S.w.includes(id);
function learn(w){S.w.push(w[0]);save();xp(6,"");
  const titleText=`📖 관악어: ${w[1]} — ${w[2].split(". ")[0].replace(/\.$/,"")} (${S.w.length}/${W.length})`;
  if(window.Notify?.push)Notify.push({title:titleText,discovery:true,action:"lexicon"});else G.toast(titleText);
  if(S.w.length===10)title("관악어 초급");if(S.w.length===25)title("관악어 중급");if(S.w.length===W.length){title("관악어 능통자");pay(20000);G.post("관악당봇","누군가 관악어 사전을 다 채웠습니다 📖");}}
function wordCard(i){const w=W[i];G.cardOpen("📖 "+w[1],`관악어 사전 ${S.w.length}/${W.length}`,`<p>${E(w[2])}</p><p class="note">${E(w[3])}</p>`);G.act("사전으로",book,true);G.act("닫기",G.closeCard);}
function book(){G.cardOpen("📖 관악어 사전",`${S.w.length}/${W.length}낱말, 정장 조각 ${S.emb.length}/4, 🕊️ 백학 ${S.crane}번, 🌳 느티나무 ${S.tree}번`,
   `<p>관악에서만 통하는 말과 학교의 상징을 모은 수첩. 그 말이 쓰이는 자리에 가거나 그 일을 겪으면 저절로 실린다.</p><div class="roles jgate" id="lxG"></div>
    <h4 style="margin:10px 0 2px">🔷 정장(학교 문장) 조각</h4><ul class="exc">${EMB.map(e=>S.emb.includes(e.id)?`<li><b>${E(e.n)}</b> ${E(e.txt)}</li>`:`<li class="no"><b>???</b> <small>(${E(e.where)} 근처)</small></li>`).join("")}</ul>
    <p class="note">정장은 상표로 등록된 학교 상징이라 게임에서는 그림 없이 글로만 소개합니다.</p>`);
  W.forEach((w,i)=>{const b=document.createElement("button");b.type="button";const g=has(w[0]);b.disabled=!g;b.innerHTML=g?`<b>${E(w[1])}</b><br><small>${E(w[2].slice(0,26))}${w[2].length>26?"…":""}</small>`:`<b>？？？</b><br><small>아직 못 들은 말</small>`;if(g)b.onclick=()=>wordCard(i);$("lxG").appendChild(b);});
  G.act("닫기",G.closeCard,true);}

/* ───────── 정장 조각, 느티나무, 백학 ───────── */
let EMB=[],TREE=null,IM=null,dummy=null,crane=null;
const EMBDEF=[["laurel","월계관","행정관",()=>door(G.ADMIN),"승리와 영광의 표시. 으뜸가는 학문의 전당이 되겠다는 뜻이다. 정장 전체는 짙은 파란색이다."],
 ["pentorch","펜과 횃불","중앙도서관",()=>door(G.LIB),"월계관 위에 엇갈려 놓인 펜과 횃불. 지식을 파고들어 겨레의 길을 밝히겠다는 다짐이다."],
 ["book","펼친 책","자하연",()=>G.JAHA?cen(G.JAHA.p):null,"펼쳐진 책에 라틴어 'VERITAS LUX MEA'가 적혀 있다. '진리는 나의 빛'."],
 ["gatemark","교문 심볼","정문",()=>gate(),"책 위에 얹힌 정문 모양. '국립서울대'의 ㄱ, ㅅ, ㄷ이고, 진리를 찾는 열쇠다."]];
function buildThings(){EMB=EMBDEF.map(([id,n,where,f,txt])=>{let a=null;try{a=f();}catch(_){}const c=hideNear(a,"emb"+id,14,40);return c?{id,n,where,txt,c}:null;}).filter(Boolean);
  dummy=new T.Object3D();IM=new T.InstancedMesh(new T.BoxGeometry(0.55,0.75,0.07),new T.MeshLambertMaterial({color:0x0f3d7a,emissive:0x0a2a55}),Math.max(1,EMB.length));IM.frustumCulled=false;G.scene.add(IM);
  // 정문 예술 공원의 보도 안쪽. 길찾기 노드는 차도에도 있어 교목의 자리를 정하는 데 쓰지 않는다.
  const x=-132,z=-424.5,g=new T.Group();
  const tr=new T.Mesh(new T.CylinderGeometry(0.45,0.7,5,7),new T.MeshLambertMaterial({color:0x6b4a2f}));tr.position.y=2.5;g.add(tr);
  const cr=new T.Mesh(new T.SphereGeometry(4.2,9,7),new T.MeshLambertMaterial({color:0x4f8f3f}));cr.position.y=7.2;cr.scale.y=0.72;g.add(cr);
  G.scene.add(g);TREE={c:[x,z],g};
  let waiting=false,tries=0;
  function place(){
    const r=window.Roads,trees=window.Trees,y=r?.groundHeight?.(x,z)??G.hAt(x,z);
    g.position.set(x,y,z);
    if(trees&&!trees.off)trees.set("lexicon",[{sp:"zelkova",x,y:y-.05,z,h:11.5,w:10.5}]);
    if(!waiting&&r?.whenReady&&!r.off&&!r.ready){waiting=true;r.whenReady(place);}
  }
  (function real(){place();if(!window.Trees&&tries++<120)setTimeout(real,1000);})();
}
function embFrame(t){const P=G.P;let dirty=false;EMB.forEach((e,i)=>{const vis=!S.emb.includes(e.id)&&Math.hypot(e.c[0]-P.x,e.c[1]-P.z)<140;if(vis){dummy.position.set(e.c[0],G.hAt(e.c[0],e.c[1])+1.6+Math.sin(t*2+i)*0.15,e.c[1]);dummy.rotation.set(0,t*1.2+i,0);dummy.scale.setScalar(1);}else{dummy.position.set(0,-999,0);dummy.scale.setScalar(0.0001);}
    if(vis||e._v!==vis){dummy.updateMatrix();IM.setMatrixAt(i,dummy.matrix);dirty=true;}e._v=vis;});if(dirty)IM.instanceMatrix.needsUpdate=true;if(TREE)TREE.g.visible=!window.Trees?.active&&Math.hypot(TREE.c[0]-P.x,TREE.c[1]-P.z)<500;/* 진짜 나무(trees.js)가 서면 공 모양은 숨긴다 */}
function onEmb(e){S.emb.push(e.id);xp(30,"정장 조각");save();const all=S.emb.length===EMB.length;
  G.cardOpen("🔷 정장 조각: "+e.n,`${S.emb.length}/${EMB.length}`,`<p>파란 조각이 손에 내려앉는다.</p><p style="border-left:3px solid var(--amber);padding-left:10px">${E(e.txt)}</p>${all?`<p><b>네 조각이 이어졌다.</b> 월계관 위에 펜과 횃불, 그 위에 펼친 책과 교문 심볼. 서울대학교의 정장이다. 배움으로 길을 밝히겠다는 그림이다.</p><p class="note">+15,000원</p>`:""}`);
  G.act("확인",G.closeCard,true);G.act("관악어 사전",book);if(all){pay(15000);title("문장을 읽는 사람");}}
function restTree(){S.tree++;S.treeDay=G.dayIdx();save();G.skipMinutes(10);try{A.st(25);}catch(_){}xp(10,"느티나무");
  G.cardOpen("🌳 느티나무 아래","교목, "+S.tree+"번째",`<p>굵은 줄기에 등을 기댔다. 가지가 넓게 퍼져 그늘이 깊다. 10분이 금방 갔다.</p><p class="note">느티나무는 서울대의 교목이다. 무엇이든 품는 너그러움을 뜻한다. 1975년 학교가 관악으로 올 때도 진입로에 큰 느티나무가 서 있었다. 체력 +25</p>`);G.act("일어난다",G.closeCard,true);if(S.tree===5)title("느티나무 그늘의 단골");}
function craneStart(){if(crane||!out())return;const P=G.P;const g=new T.Group();const m=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});const body=new T.Mesh(new T.ConeGeometry(0.35,2.6,5),m);body.rotation.z=-Math.PI/2;g.add(body);
  const wing=new T.Mesh(new T.PlaneGeometry(1.1,4.6),m);wing.rotation.x=-Math.PI/2;g.add(wing);const tip=new T.Mesh(new T.PlaneGeometry(0.5,4.8),new T.MeshBasicMaterial({color:0x222222,side:T.DoubleSide}));tip.rotation.x=-Math.PI/2;tip.position.x=-0.8;g.add(tip);
  const a=rr()*Math.PI*2;crane={g,wing,t0:performance.now(),sx:P.x-Math.cos(a)*170,sz:P.z-Math.sin(a)*170,dx:Math.cos(a),dz:Math.sin(a),y:G.hAt(P.x,P.z)+55};g.rotation.y=-a;G.scene.add(g);
  S.crane++;S.craneDay=G.dayIdx();save();xp(20,"백학");G.toast("🕊️ 하늘에 흰 새 한 마리. 서울대의 교조, 백학이다. 올려다보자!");if(S.crane===3)title("학을 본 사람");if(S.crane===10)title("학과 눈이 마주친 사람");}
function craneFrame(){if(!crane)return;const k=(performance.now()-crane.t0)/1000;if(k>16){G.scene.remove(crane.g);crane.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});crane=null;return;}
  crane.g.position.set(crane.sx+crane.dx*k*21,crane.y+Math.sin(k*0.8)*2,crane.sz+crane.dz*k*21);crane.wing.scale.x=0.7+Math.abs(Math.sin(k*3))*0.5;}

/* ───────── 광클의 9시 ───────── */
let clickT=0;
function clickGame(back){if(clickT){clearInterval(clickT);clickT=0;}const lead=2500+rr()*2500;const t0=performance.now();let done=false;
  G.cardOpen("🖱️ 광클의 9시","수강신청 연습, 최고 기록 "+(S.best?S.best+"ms":"없음"),`<p>수강신청은 정각에 열린다. 인기 수업은 1초 안에 찬다. <b>09:00:00</b>이 되는 순간 누르자. 먼저 누르면 "아직 안 열렸습니다".</p><p id="ckClock" style="font:700 34px var(--display,monospace);text-align:center;letter-spacing:2px;margin:10px 0">08:59:5-</p><p id="ckMsg" class="note" style="text-align:center;min-height:1.4em"></p>`);
  const fin=(ms)=>{if(done)return;done=true;clearInterval(clickT);clickT=0;let msg;
    if(ms<0)msg="아직 안 열렸습니다. 새로고침하는 사이에 다 찼다.";else{const first=S.clickDay!==G.dayIdx();S.click++;S.clickDay=G.dayIdx();if(!S.best||ms<S.best)S.best=Math.round(ms);
      msg=ms<180?`${Math.round(ms)}ms! 올클. 시간표가 예술이다.`:ms<350?`${Math.round(ms)}ms. 전공은 잡았다. 교양 하나가 대기번호 ${10+Math.floor(rr()*80)}번.`:ms<700?`${Math.round(ms)}ms. 장바구니가 반쯤 날아갔다. 정정 기간을 노리자.`:`${Math.round(ms)}ms. 대기번호 ${1200+Math.floor(rr()*3000)}번. 이번 학기는 9시 수업이다.`;
      if(first)xp(ms<180?40:ms<350?25:10,"광클");if(ms<180)title("올클의 전설");save();}
    $("ckMsg").textContent=msg;$("cacts").innerHTML="";G.act("한 번 더",()=>clickGame(back),true);G.act("그만",back||G.closeCard);};
  G.act("신청!",()=>fin(performance.now()-t0-lead),true);G.act("그만",()=>{done=true;clearInterval(clickT);clickT=0;(back||G.closeCard)();});
  clickT=setInterval(()=>{const c=$("ckClock");if(!c||$("card").hidden){clearInterval(clickT);clickT=0;return;}const left=lead-(performance.now()-t0);if(left>0){const s=Math.ceil(left/1000);c.textContent=`08:59:${String(60-s).padStart(2,"0")}`;}else{c.textContent="09:00:00";c.style.color="var(--amber)";if(left<-3000)fin(3000);}},30);}

/* ───────── 프레임, 상호작용 ───────── */
function find(){if(!G||!R||!R.started||!out())return null;
  for(const e of EMB)if(!S.emb.includes(e.id)&&near(e.c,6))return {hint:"파란 조각 살펴보기",run:()=>onEmb(e)};
  if(TREE&&S.treeDay!==G.dayIdx()&&near(TREE.c,9))return {hint:"느티나무 아래에서 쉬기",run:restTree};return null;}
let tickT=0,ready=false,wasRide=false,craneAt=-1;
function frame(){if(!ready||!R.started)return;const now=performance.now();embFrame(now/1000);craneFrame();if(now-tickT<1000)return;tickT=now;const P=G.P;
  if(P.riding&&!wasRide){S.rides++;}wasRide=!!P.riding;
  if(!S.seen&&$("card").hidden&&out()){S.seen=true;save();G.toast("📖 낯선 말이 나오면 뜻을 알려 드려요. HUD의 '사전' 버튼에 모입니다");}
  for(const w of W){if(has(w[0]))continue;let ok=false;try{ok=!!w[4]();}catch(_){}if(ok){learn(w);break;}} // 한 번에 하나씩만
  // 백학: 하루 한 번, 낮의 아무 때나
  const d=G.dayIdx();if(S.craneDay!==d&&out()){if(craneAt<0||Math.floor(craneAt/100)!==d)craneAt=d*100+8+Math.floor(rr()*9);if(H()>=craneAt%100&&H()<18.5)craneStart();}}
function addUI(){const btns=document.querySelector("#hud .btns");if(btns&&!$("lxBtn")){const b=document.createElement("button");b.type="button";b.id="lxBtn";b.textContent="📖 사전";b.title="관악어 사전";b.onclick=()=>{if(ready)book();};btns.appendChild(b);}
  const GM=window.GameMenu;if(GM&&GM.render&&GM.render.char&&!GM._lexicon){GM._lexicon=true;const c0=GM.render.char;GM.render.char=body=>{c0(body);try{if(!ready)return;const d=document.createElement("div");d.className="gm-sec";d.innerHTML=`<h3>관악어 사전</h3><p>📖 ${S.w.length}/${W.length}낱말, 정장 조각 ${S.emb.length}/4, 백학 ${S.crane}번</p>`;
      const b=document.createElement("button");b.type="button";b.className="gm-big";b.id="gm-lexicon";b.innerHTML="📖 관악어 사전 열기 <small>낯선 말과 학교 상징 풀이</small>";b.onclick=()=>{try{GM.close();}catch(_){}book();};d.appendChild(b);body.appendChild(d);}catch(e){console.warn("Lexicon menu",e);}};}
  if(!$("lxBtn")||!(window.GameMenu&&window.GameMenu._lexicon))setTimeout(addUI,500);}
function boot(){X=window.RPGX;G=window.__g;T=window.THREE;if(!X||!G||!T||!window.RPG||!window.RPG._||!X._story||!G.NODES||!G.NODES.length){setTimeout(boot,160);return;}
  A=window.RPG._;R=window.__rpg;try{buildThings();}catch(e){console.warn("Lexicon build",e);return;}
  S.w=S.w.filter(id=>W.some(w=>w[0]===id));
  const bi=X.interact,bh=X.hint,bf=X.frame,bb=X.bcard;
  X.interact=(...a)=>{const f=$("card").hidden?find():null;if(f){f.run();return true;}return bi?bi(...a):undefined;};
  X.hint=(h,...a)=>{const f=find();if(f)return `<kbd>E</kbd> ${E(f.hint)}`;return bh?bh(h,...a):undefined;};
  X.frame=(...a)=>{const r=bf?bf(...a):undefined;try{frame();}catch(e){console.warn("Lexicon frame",e);}return r;};
  (function reg(){const MG=window.MiniGames;if(!MG||!MG.spot){setTimeout(reg,300);return;}MG.spot({id:"click",label:"🖱️ 광클의 9시 (수강신청 연습)",test:b=>b.k==="dorm"||b.k==="library",run:b=>clickGame(()=>G.renderBuildingCard(b))});})();
  const RP=window.RPG.__raw||window.RPG;const t0=RP.talk;RP.talk=t=>{const r=t0?t0(t):undefined;try{if(t&&t._lx!==G.dayIdx()){t._lx=G.dayIdx();S.talks++;}}catch(_){}return r;};
  addEventListener("beforeunload",save);ready=true;addUI();
  window.Lexicon={S,W,book,wordCard,clickGame,craneStart,restTree,find,frame,get EMB(){return EMB},get TREE(){return TREE},learn};}
boot();
})();
