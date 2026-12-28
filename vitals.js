/* HP, MP, 쓰러짐과 랜덤 리스폰, RPG 상태창 (vitals.js) — window.Vitals
   사용자 "HP가 있고, 죽으면 랜덤 리스폰 된다거나 그런 시스템도 넣어", "HP랑 MP, Stamina 바를 넣자. RPG 컨셉도 좀 더 강화하도록 하자."
   사용자 "체력이랑 스태미나 등도 현실적으로 하고, 레벨업이랑 연계되게 해. 체력 깎일 이벤트도 자주 만들고" (생활 사고는 mishaps.js).
   - 기력(P.st): 최대 = stMax() = 100 + 레벨당 2 + 체력×2 + 몸 솜씨×3, 배고픔(마지막 식사 6/10/16시간 뒤 7/15/25%), 피곤(8%), 녹초(20%), 새벽(5%)이면 잠깐 줄어듦(합쳐 40%까지).
     P.st를 채우는 곳은 모두 Vitals.stMax로 자른다(index.html STMAX()). 옛 저장(0~100)은 그대로 맞는다.
     소모: 걷기, 달리기, 오르막(index.html), 움직일 때 땡볕(여름 11~17시), 추위(겨울), 비(우산 없을 때), 큰 가방, 새벽 바깥. 체력 능력치와 몸 솜씨가 소모를 줄인다(최대 40%).
     회복: 가만히 쉬기(바깥 초당 0.25, 건물 안 0.5), 평지를 천천히 걷기(0.06), 버들골, 학식, 잠, 아이템. 체력 능력치와 몸 솜씨가 회복을 늘린다(최대 2배).
   - HP: 체력(스태미나 P.st)과 따로. 최대 = 100 + 레벨당 4(레벨 120까지) + 체력 능력치×3(장비, 스킬트리 능력치 노드 포함) + 몸 솜씨 Lv×4.
     자연 회복: 5분에 가득(가만히 2배, 건물 안 1.5배, 버들골 3배, 밥 먹은 직후 2배, 컨디션, 회복 배수).
     레벨업: 모두 가득 채우고 '+최대 HP n, +최대 기력 n, +최대 MP n' 표시.
     피해: 몬스터 겨루기의 빨간 원(wild.js), 공동 보스 스킬(boss-skills.js), 카드 전투(rpg-deep, rpg-world, 쓰러지지는 않고 1에서 멈춤),
     탈것 벽 충돌(vehicles.js, 시속 12km 넘을 때), 높은 곳에서 떨어짐(한 프레임에 4.5m 넘게 내려감), 산 위(해발 230m+)에서 기력 0으로 오르기(탈진),
     밤샘 녹초(🥴)면 HP 최대의 절반까지 천천히 줄어듦. 건물 안, 셔틀, 택시, 튜토리얼 중, 깨어난 직후 15초는 피해 없음.
     회복: 전투 밖 8초 뒤 자연 회복(2분 반에 가득, 버들골 3배, 컨디션 따라), 학식(식사 한 번 35%), 아이템 hp 값(rpg-world useItem),
     보건진료소(학생회관 63동 3층, 2,000원, 치트면 무료), 기숙사 잠(가득), 낮잠(30%), 레벨업(가득).
   - MP: 최대 = 40 + 레벨당 2 + 지능×4 + 공부 솜씨 Lv×3. 자연 회복 6분에 가득(도서관 4배, 식당, 카페 2.5배, 다른 건물 안 1.5배). 쓰는 곳: 몬스터 겨루기 필살기(15, 쿨다운 12초)와 스킬트리 전투 기술(노드 비용, 쿨다운 6초),
     카드 전투의 스킬트리 기술(노드 비용, 한 전투에 한 번 제한 대신), 전직 전문 기술(20).
     회복: 자연(6분에 가득), 도서관 안 4배, 버들골과 자운암에서 가만히 서 있으면 명상(3배), 공부로 시간을 보내면(도서관에서 1시간당 25%),
     커피, 데자와 같은 아이템 mp 값, 잠.
   - 쓰러짐: HP 0이면 화면이 흐려지고 한 줄 문구, 3초 뒤 캠퍼스 곳곳 안전한 곳(정류장, 도서관, 기숙사, 학생회관 보건진료소, 버들골, 강의동 입구) 중
     한 곳에서 깨어난다(가까울수록, 저레벨은 캠퍼스 가운데일수록 잘 뽑힘, 쓰러진 곳 40m 안은 빼고). 장소마다 짧은 장면 카드, 가끔 아는 특별 NPC(campus-life)가 도와준 이야기.
     HP 절반(보건진료소는 가득), 기력 30 이상. 페널티: 관악페이 3%(최대 3,000원, 치트면 없음). 겨루기, 보스는 진 것으로, 탈것은 그 자리에 주차.
     함께하기에서는 😵 몸짓(기존 emote 메시지)만 보낸다.
   - 화면: 상태판에 초상(신분 아이콘, 레벨)과 HP(빨강), MP(파랑), 기력(초록, 낮으면 노랑) 세 줄 바. 줄면 흔들리고 잔상이 늦게 따라온다.
     상태 이상 아이콘(녹초, 피곤, 상쾌, 졸림, 카페인 과다, 지침, 부상, 명상, 보스 기절, 둔화, 혼란, 깨어난 직후 보호). 피해, 회복 숫자 팝업. 레벨업 연출.
     초상을 누르면(또는 더보기 '캐릭터 정보') 능력치, 장비, HP/MP/기력, 전직, 칭호, 솜씨, 상태를 한 화면에.
     휴대폰 접힌 상태 줄(ui-polish #hx-line)은 Vitals.lineHTML()로 작은 바 세 개(구슬 표시면 orbs.js의 작은 구슬 자리).
   - 저장 RPGSave.register("vitals"). 테스트 tests/vitalstest.js.
   API: window.Vitals = { hp, mp, max, mpMax, hurt(n,{src,why,soft,quiet}) → {dmg,fainted}, heal(n,why), restoreMP(n,why), spendMP(n,why) → bool,
        faint(src), fainting(), crash(v,race), item(it,id), status(), sheet(), lineHTML(), spots(), respawnAt(i), collect, apply } */
(function(){
"use strict";
if(window.Vitals)return;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const T=(f,d)=>{try{const v=f();return v===undefined||v===null||Number.isNaN(v)?d:v;}catch(_){return d;}};
const $=id=>document.getElementById(id);
const pk=a=>a[Math.floor(Math.random()*a.length)];
const now=()=>performance.now();
const snd=k=>{try{window.__audio&&__audio.play&&__audio.play(k);}catch(_){}};
const calm=()=>T(()=>!!(window.__uiPrefs&&__uiPrefs.calm),false);
const L=(ko,en)=>{try{return window.I18N&&I18N.L?I18N.L(ko,en):ko;}catch(_){return ko;}};
let G=null,A=null,R=null,X=null;

/* ───────── 상태 ───────── */
const fresh=()=>({v:1,hp:null,mp:null,faints:0,caf:[],lastWake:null,fed:null});
let Z=fresh();
const lv=()=>T(()=>R.lv,1)|0||1;
const stat=k=>T(()=>X._.stat(k),0)|0;
const skl=k=>T(()=>Grow.lv(k),0)|0;
const lvx=()=>Math.min(lv()-1,120);
function hpMax(){return Math.round(100+4*lvx()+3*Math.max(0,stat("STA"))+4*skl("body"));}
function mpMax(){return Math.round(40+2*lvx()+4*Math.max(0,stat("INT"))+3*skl("study"));}
/* 기력(P.st) 최대: 레벨, 체력 능력치, 몸 솜씨로 늘고, 배고픔, 피곤, 새벽에는 잠깐 줄어든다(mods) */
function stBase(){return Math.round(100+2*lvx()+2*Math.max(0,stat("STA"))+3*skl("body"));}
/* 회복 배수와 소모 줄임: 체력 능력치와 몸 솜씨(스킬트리 능력치 노드, 장비 포함) */
const regenMul=()=>Math.min(2,1+0.04*Math.max(0,stat("STA"))+0.03*skl("body"));
const drainMul=()=>Math.max(0.6,1-0.015*Math.max(0,stat("STA"))-0.02*skl("body"));
const gmin=()=>T(()=>G.t,0);
function hungerH(){if(Z.fed==null)return 0;return Math.max(0,(gmin()-Z.fed)/60);}
function season(){const s=T(()=>document.body.dataset.season,"");if(s)return s;const m=T(()=>new Date(2026,2,2+G.dayIdx()).getMonth()+1,4);return m>=3&&m<=5?"spring":m<=8?"summer":m<=11?"autumn":"winter";}
let WX={rain:false,heavy:false};addEventListener("gwanak:weather",e=>{const d=e.detail||{};WX.rain=!!d.rain;WX.heavy=!!d.heavy;});
const hasUmb=()=>T(()=>{const S=Custom.S;return S.hand==="umbrella"||(S.on!==false&&S.umb!==false&&S.hand==="none");},false)||T(()=>X._.W.eq.acc==="umbrella",false);
const heavyBag=()=>T(()=>["bigpack","cello","guitar","tube","rocketpack"].includes(Custom.S.back),false);
/* 기력 최대를 잠깐 줄이는 것: [아이콘, 이름, 줄이는 비율, 이유] */
function stMods(){const out=[];const hh=hungerH(),c=T(()=>Grow.cond(),2),h=T(()=>G.hourOf(),12);
  if(R&&R.started){if(hh>=16)out.push(["🍽️",L("많이 배고픔","Starving"),0.25,L("한참 못 먹었다. 학식 한 끼면 풀린다","Haven't eaten in ages. One cafeteria meal fixes it")]);
    else if(hh>=10)out.push(["🍽️",L("배고픔","Hungry"),0.15,L("끼니를 걸렀다. 밥을 먹으면 풀린다","Skipped a meal. Eat to fix it")]);
    else if(hh>=6)out.push(["🍽️",L("출출함","Peckish"),0.07,L("슬슬 배가 고프다","Getting hungry")]);}
  if(c===0)out.push(["🥴",L("녹초","Exhausted"),0.2,L("밤을 새웠다. 자면 풀린다","Pulled an all-nighter. Sleep fixes it")]);
  else if(c===1)out.push(["😪",L("피곤","Tired"),0.08,L("늦게 잤다. 낮잠이나 쉬기로","Slept late. Nap or rest")]);
  if(h>=2&&h<6&&c<=2&&R&&R.started)out.push(["🌙",L("새벽","Small hours"),0.05,L("잘 시간이다","It's bedtime")]);
  return out;}
function stMax(){const b=stBase();let f=0;for(const m of stMods())f+=m[2];return Math.max(40,Math.round(b*(1-Math.min(0.4,f))));}
/* 지금 기력을 깎는 환경: [아이콘, 이름, 초당 추가 소모(움직일 때), 이유] */
function stDrains(){const out=[];const P=G&&G.P;if(!P||P.inside||P.riding)return out;const s=season(),h=T(()=>G.hourOf(),12);
  if(s==="summer"&&h>=11&&h<17&&!WX.rain)out.push(["☀️",L("땡볕","Scorching sun"),0.03,L("여름 한낮 야외. 그늘과 물","Summer midday outside. Find shade and water")]);
  if(s==="winter")out.push(["🥶",L("추위","Cold"),0.02,L("겨울 바깥은 기력이 빨리 준다","Winter outdoors drains stamina faster")]);
  if(WX.rain&&!hasUmb())out.push(["🌧️",L("비 맞음","Getting rained on"),0.02,L("우산이 없다","No umbrella")]);
  if(heavyBag())out.push(["🎒",L("무거운 짐","Heavy load"),0.015,L("큰 가방을 메고 있다","Carrying a big bag")]);
  return out;}
function norm(){const H=hpMax(),M=mpMax();if(Z.hp==null||!isFinite(Z.hp))Z.hp=H;if(Z.mp==null||!isFinite(Z.mp))Z.mp=M;Z.hp=cl(Z.hp,0,H);Z.mp=cl(Z.mp,0,M);}

/* ───────── 언제 피해를 안 받나 ───────── */
let wakeGrace=0,lastHit=-1e9,faintSt=null,lastFightT=-1e9;
const isPres=()=>T(()=>R.role==="president",false);
function safeNow(inOk){const P=G.P;if(!R||!R.started)return true;if((P.inside&&!inOk)||P.riding)return true;
  if(T(()=>Taxi.riding(),false))return true;if(T(()=>Tutorial.S.st==="on",false))return true;
  if(isPres()&&T(()=>BossSkills.immune(),false))return true;return false;}
function inFight(){return T(()=>Wild.mons.some(m=>m.st==="fight"),false)||T(()=>{const s=BossSkills.active();return !!s;},false)||now()-lastFightT<8000;}

/* ───────── 피해와 회복 ───────── */
function hurt(n,o){o=o||{};n=Math.round(+n||0);if(!G||n<=0||faintSt)return {dmg:0,fainted:false};
  if(o.src!=="battle"&&(safeNow(o.inOk)||now()<wakeGrace))return {dmg:0,fainted:false};
  norm();const was=Z.hp;Z.hp=Math.max(o.soft?Math.min(1,was):0,was-n);const d=Math.round(was-Z.hp);lastHit=now();
  if(o.src==="wild"||o.src==="boss"||o.src==="battle")lastFightT=now();
  if(d>0){if(!o.quiet)pop("-"+d,"hp");bump("hp",-1);edge(d);}
  if(Z.hp<=0&&!o.soft){faint(o.src,o.why);return {dmg:d,fainted:true};}
  if(o.msg&&d>0)toast1(o.src||"hurt",o.msg.replace("{d}",d),2500);
  return {dmg:d,fainted:false};}
function heal(n,why,quiet){if(!G)return 0;norm();const H=hpMax(),was=Z.hp;Z.hp=Math.min(H,Z.hp+Math.max(0,+n||0));const d=Math.round(Z.hp-was);
  if(d>0&&!quiet){pop("+"+d,"heal");bump("hp",1);}if(d>0&&why&&!quiet)toast1("heal:"+why,`❤️ ${why}: HP +${d}`,2000);return d;}
function restoreMP(n,why,quiet){if(!G)return 0;norm();const M=mpMax(),was=Z.mp;Z.mp=Math.min(M,Z.mp+Math.max(0,+n||0));const d=Math.round(Z.mp-was);
  if(d>0&&!quiet){pop("+"+d+" MP","mp");bump("mp",1);}if(d>0&&why&&!quiet)toast1("mp:"+why,`🔷 ${why}: MP +${d}`,2000);return d;}
function spendMP(n,why){if(!G)return true;norm();n=Math.max(0,Math.round(+n||0));if(isPres()&&T(()=>Move.free.on,false))return true;
  if(Z.mp<n){toast1("nomp",`🔷 MP가 모자라요 (${Math.floor(Z.mp)}/${n}). 도서관, 커피, 명상으로 채워요`,2500);bump("mp",-1);return false;}
  Z.mp-=n;if(n>0){bump("mp",-1);if(why)pop("-"+n+" MP","mp");}return true;}
function crash(v,race){v=Math.abs(+v||0);if(v<10||now()-(crash.t||0)<1200)return 0;crash.t=now();
  const d=Math.min(race?45:30,Math.round((v-8)*1.5));const r=hurt(d,{src:"crash",why:"충돌"});
  if(r.dmg&&!r.fainted)toast1("crash",pk(["🧱 쾅! 벽에 부딪혔다","🧱 핸들을 너무 늦게 꺾었다","🧱 쿵! 안전운전 캠페인 포스터가 떠오른다"])+` HP −${r.dmg}`,3000);return r.dmg;}
/* 아이템: it.hp, it.mp 가 있으면 그대로, 없으면 체력(st) 값의 절반을 HP로. 카페인 아이템은 기록 */
const CAF=new Set(["americano","energy","dejawa","dejawa_big","friend_gift"]);
function item(it,id){if(!it||!G)return;const h=it.hp!=null?+it.hp:(it.st>0?Math.round(it.st*0.5):0),m=+it.mp||0;
  const out=[];const dh=h>0?heal(h,null,true):0,dm=m>0?restoreMP(m,null,true):0;if(dh){out.push("HP +"+dh);pop("+"+dh,"heal");bump("hp",1);}if(dm){out.push("MP +"+dm);pop("+"+dm+" MP","mp");bump("mp",1);}
  if(it.st>0&&Z.fed!=null)Z.fed=Math.min(gmin(),Z.fed+Math.min(300,it.st*4));
  if((it.st>0||it.hp>0)&&!CAF.has(id)){const hh=T(()=>G.hourOf(),12);if((hh>=21||hh<3)&&Math.random()<0.5)Z.lateAt=now();}
  if(CAF.has(id)){Z.caf.push(T(()=>G.t,0));Z.caf=Z.caf.slice(-6);if(cafOver())toast1("caf","☕ 카페인 과다! 손이 떨린다. MP는 잘 차지만 HP 자연 회복이 멈춘다",4000);}
  if(out.length)toast1("item",`${it.n}: ${out.join(", ")}`,2200);}
function cafOver(){const t=T(()=>G.t,0);return Z.caf.filter(x=>t-x<180&&t>=x).length>=3;}

/* ───────── 상태 이상 ───────── */
let meditating=false,stillT=0,lastMeal=-1e9;
function status(){const out=[];const c=T(()=>Grow.cond(),2),h=T(()=>G.hourOf(),12),P=G&&G.P;
  if(c===0)out.push(["🥴","녹초","밤을 새웠다. HP가 최대의 절반까지 천천히 줄고 자연 회복이 없다. 기숙사에서 자거나 낮잠으로"]);
  else if(c===1)out.push(["😪","피곤","HP 자연 회복 절반"]);
  else if(c===3&&h<14)out.push(["😄","상쾌","HP 회복 1.5배, MP 회복 1.3배 (14시까지)"]);
  if(h>=2&&h<6&&c<=2)out.push(["💤","졸림","새벽이다. MP 회복 절반"]);
  if(cafOver())out.push(["☕","카페인 과다","MP 회복 1.5배, HP 자연 회복 멈춤 (게임 3시간)"]);
  for(const m of stMods())if(m[0]!=="🥴"&&m[0]!=="😪")out.push([m[0],m[1],L("기력 최대","Max stamina")+" -"+Math.round(m[2]*100)+"%. "+m[3]]);
  for(const d of stDrains())out.push([d[0],d[1],L("움직이면 기력이 더 준다","Moving drains more stamina")+". "+d[3]]);
  if(P&&P.st<10)out.push(["🫠","지침","기력이 바닥났다. 산 위에서 무리하면 HP가 준다"]);
  if(Z.hp!=null&&Z.hp<hpMax()*0.25)out.push(["🩹","부상","HP가 적다. 쉬거나 학생회관 3층 보건진료소로"]);
  if(meditating)out.push(["🧘","명상","가만히 숨 고르기. MP 회복 3배"]);
  if(now()<wakeGrace)out.push(["🛡️","정신 차림","깨어난 직후라 잠깐 다치지 않는다"]);
  const b=T(()=>BossSkills.state(),null);if(b){if(b.stun)out.push(["💫","기절","움직일 수 없다"]);if(b.slow)out.push(["🐢","둔화","걸음이 느리다"]);if(b.confuse)out.push(["📶","혼란","조작이 뒤집혔다"]);}
  return out;}

/* ───────── 매 순간 ───────── */
let lastT=now(),lastGT=null,lastMeals=0,ly=null,lx=0,lz=0,climbAcc=0,drainAcc=0,flyGrace=0,lastInside=null,lastLv=null,lastMax=null,vAcc=0;
function pip(x,z,pts){let ins=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const xi=pts[i][0],zi=pts[i][1],xj=pts[j][0],zj=pts[j][1];if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi))ins=!ins;}return ins;}
const inBudle=()=>T(()=>pip(G.P.x,G.P.z,G.BUDLE.p),false);
const nearJaun=()=>T(()=>{const j=(RPG._.HIKE||[]).find(h=>h.id==="jaun");return !!j&&Math.hypot(G.P.x-j.c[0],G.P.z-j.c[1])<70;},false);
const fight0=()=>T(()=>inFight(),false);
/* HP 자연 회복 비율(최대의 몇 분의 1, 초당): 기본 5분에 가득, 가만히 쉬면 2배, 건물 안 1.5배, 버들골 3배, 밥 먹은 직후 2배, 컨디션과 체력 능력치 */
function hpRate(){const P=G.P,c=T(()=>Grow.cond(),2);let k=c===0?0:c===1?0.5:c===3&&T(()=>G.hourOf(),12)<14?1.5:1;if(cafOver())k=0;
  if(stillT>3)k*=2;if(inBudle())k*=3;if(P&&P.inside)k*=1.5;if(now()-lastMeal<120000)k*=2;return k*regenMul()/300;}
function loop(){requestAnimationFrame(loop);const t=now(),dt=Math.min(0.25,(t-lastT)/1000);lastT=t;if(document.hidden||!G||!G.P)return;
  try{step(dt);}catch(e){if(!step.w){step.w=1;console.warn("[Vitals]",e);}}}
function step(rawDt){const P=G.P;norm();
  if(faintSt){P.x=faintSt.x;P.z=faintSt.z;P.mt=null;if(P.route&&P.route.length)P.route=[];hud();return;}
  const sp=G.speed||0,started=R&&R.started;
  // 낙차: 그려진 내 몸 높이가 거의 제자리에서 확 내려가면(매 프레임 판정)
  const y=T(()=>P.obj.position.y,null),fly=T(()=>Move.free.on,false);if(fly)flyGrace=now()+2500;
  if(y!=null){const dxz=Math.hypot(P.x-lx,P.z-lz);if(ly!=null&&started&&sp>0&&!fly&&now()>flyGrace&&dxz<3&&dxz>0.01&&!P.inside&&!P.riding){const drop=ly-y;
      if(drop>4.5)hurt(Math.min(60,Math.round((drop-4)*7)),{src:"fall",why:"낙차",msg:pk(["💥 쿵! 높은 데서 떨어졌다. HP −{d}","💥 계단 한 칸이 아니었다. HP −{d}","💥 착지 점수 3점. HP −{d}"])});}
    ly=y;lx=P.x;lz=P.z;}
  vAcc+=rawDt;if(vAcc<0.1)return;const dt=vAcc;vAcc=0;
  // 레벨업
  const Lv=lv();if(lastLv!=null&&Lv>lastLv&&started)levelFx(Lv);if(Lv===lastLv||lastLv==null)lastMax={h:hpMax(),m:mpMax(),s:stBase()};lastLv=Lv;
  // 기력 최대 넘지 않게(배고픔, 피곤으로 줄면 같이 내려온다)
  const SM=stMax();if(P.st>SM)P.st=SM;if(!(P.st>=0))P.st=0;
  if(!started||sp<=0){hud();return;}
  // 식사, 잠, 공부: 게임 시간 점프와 식사 기록으로 알아챈다
  let meals=0;if(P.ateMeal)for(const k in P.ateMeal)if(P.ateMeal[k])meals++;
  if(meals>lastMeals){heal(hpMax()*0.35,"든든한 한 끼");Z.fed=gmin();lastMeal=now();const hh=T(()=>G.hourOf(),12);if((hh>=21||hh<3)&&Math.random()<0.5)Z.lateAt=now();}lastMeals=meals;
  if(Z.fed==null)Z.fed=gmin();
  const gt=T(()=>G.t,0);if(lastGT!=null){const jump=gt-lastGT,b=P.inside;
    if(jump>=30&&b&&b===lastInside){
      if((G.DORMS||[]).includes(b)){if(jump>=240){heal(hpMax(),"푹 잤다");restoreMP(mpMax(),"푹 잤다");Z.fed=Math.max(Z.fed==null?0:Z.fed,gmin()-300);}else if(jump>=50){heal(hpMax()*0.3,"낮잠");restoreMP(mpMax()*0.2,null);}}
      else if(b.k==="library")restoreMP(mpMax()*0.25*jump/60,"공부하며 머리를 굴렸다");}}
  lastGT=gt;lastInside=P.inside;
  // 움직임
  const mv=Math.hypot(P.x-(step.px??P.x),P.z-(step.pz??P.z)),moving=mv>0.02,vel=dt>0?mv/dt:0;step.px=P.x;step.pz=P.z;
  stillT=moving?0:stillT+dt;meditating=stillT>3&&!P.inside&&!inFight()&&(inBudle()||nearJaun());
  // 탈진: 산 위에서 기력 0으로 오르기
  const elev=T(()=>G.hAt(P.x,P.z)+G.BASE,0);const h0=step.ph??elev;step.ph=elev;
  if(P.st<=1&&moving&&elev>230&&elev>h0+0.01){climbAcc+=dt;if(climbAcc>=1){climbAcc=0;hurt(2,{src:"climb",why:"탈진",msg:"🥵 숨이 턱까지 찼다. 깔딱고개는 쉬어 가는 곳이다. HP −{d}"});}}else climbAcc=Math.max(0,climbAcc-dt);
  // 기력: 환경 소모(땡볕, 추위, 비, 짐), 새벽 버티기, 쉬면 회복, 천천히 걸으면 조금 회복
  if(!P.riding){const dm=drainMul(),rm=regenMul(),SM2=stMax();let d=0;
    if(moving&&!P.inside){for(const x of stDrains())d+=x[2]*(vel>11?2:1);}
    const hh=T(()=>G.hourOf(),12);if(hh>=1&&hh<6&&!P.inside)d+=0.01;
    let g=0;if(!fight0()){if(!moving)g=(P.inside?0.5:inBudle()?0.3:0.25)*(stillT>3?1:0.4);else if(vel<10&&Math.abs(elev-h0)<0.02*Math.max(mv,0.01)+0.005)g=0.06;}
    if(d>0)P.st=Math.max(0,P.st-d*dm*dt);if(g>0&&P.st<SM2)P.st=Math.min(SM2,P.st+g*rm*dt);}
  // 녹초: 절반까지 천천히
  const c=T(()=>Grow.cond(),2);if(c===0&&!P.inside&&Z.hp>hpMax()*0.5){drainAcc+=dt;if(drainAcc>=15){drainAcc=0;hurt(1,{src:"tired",soft:true,quiet:true});}}else drainAcc=0;
  // 자연 회복
  const H=hpMax(),M=mpMax(),fight=inFight();
  if(!fight&&now()-lastHit>8000&&Z.hp<H){Z.hp=Math.min(H,Z.hp+H*hpRate()*dt);}
  if(Z.mp<M){let k=fight?0.3:1;if(P.inside&&P.inside.k==="library")k*=4;else if(P.inside&&P.inside.k==="food")k*=2.5;else if(P.inside)k*=1.5;if(meditating)k*=3;if(cafOver())k*=1.5;if(c===3&&T(()=>G.hourOf(),12)<14)k*=1.3;const hh=T(()=>G.hourOf(),12);if(hh>=2&&hh<6&&c<=2)k*=0.5;Z.mp=Math.min(M,Z.mp+M/360*k*dt);}
  hud();}

/* ───────── 쓰러짐과 리스폰 ───────── */
const FAINT_LINES=["관악의 기운이 다했다…","눈앞이 샤 모양으로 빙글빙글…","오늘의 관악은 여기까지…","잠깐만, 5분만 누워 있을게…","배터리 1%… 0%…","정신이 아득하다. 어디선가 셔틀 소리가 들린다…"];
const SCENES={
  stop:["{n} 정류장 벤치에서 눈을 떴다. 셔틀 기사님이 '괜찮아요?' 하고 물 한 병을 두고 갔다.","{n} 정류장. 줄 서 있던 사람들이 자리를 비켜 줬다. 다음 차는 3분 뒤.","{n} 정류장 의자에 기대어 있었다. 누군가 우산을 씌워 두고 갔다."],
  lib:["{n} 앞 벤치에서 눈을 떴다. 누군가 담요를 덮어 줬다.","{n} 입구. '자리 비움' 쪽지가 이마에 붙어 있었다. 누구 짓이지.","{n} 계단에 앉아 있었다. 옆에 데자와 한 캔이 놓여 있다."],
  dorm:["{n} 로비 소파에서 눈을 떴다. 사감 선생님이 '어제 몇 시에 잤어요?' 하고 묻는다.","{n} 앞 벤치. 룸메이트가 편의점 죽을 사 왔다.","{n} 입구에서 눈을 떴다. 택배 상자 위에 누워 있었다."],
  clinic:["학생회관 3층 보건진료소 침대에서 눈을 떴다. '수분 섭취 잘 하세요.' 진료비는 다음에 내도 된단다.","보건진료소. 간호사 선생님이 혈압을 재며 '시험 기간이죠?' 하고 웃는다."],
  budle:["버들골 잔디밭에서 눈을 떴다. 하늘이 높다. 옆 돗자리에서 김밥을 나눠 줬다.","버들골 나무 그늘. 동아리 사람들이 '어, 살아났다!' 하고 박수를 쳤다."],
  hall:["{n} 입구 계단에서 눈을 떴다. 지나가던 조교가 '수업 늦겠어요' 하고 깨워 줬다.","{n} 로비 의자. 자판기 커피 한 잔이 손에 쥐여 있었다."],
  peak:["등산로 쉼터에서 눈을 떴다. 등산객 아저씨가 '젊은 사람이 무리하면 안 돼' 하며 오이를 건넸다."]};
const KW={stop:1,lib:1.2,dorm:1.1,clinic:1.3,budle:1,hall:0.9,peak:1};
let SPOTS=null;
// Convert the normal open-ground result (null) before T applies its fallback.
function buildSpots(){if(SPOTS&&SPOTS.length)return SPOTS;const out=[];const ok=(x,z)=>isFinite(x)&&isFinite(z)&&T(()=>{const b=G.buildingAt(x,z);return b===null||b===false;},false);
  const door=b=>{const n=T(()=>G.NODES[b.door],null);if(n&&ok(n[0],n[1]))return [n[0],n[1]];const f=T(()=>G.freeSpot(b.c[0],b.c[1],b.c[0]+1,b.c[1]+1),null);return f&&ok(f[0],f[1])?f:null;};
  for(const s of G.STOPS||[]){if(s&&s.c&&ok(s.c[0],s.c[1]))out.push({k:"stop",n:s.name,x:s.c[0],z:s.c[1]});}
  for(const b of G.LIBS||[]){const p=door(b);if(p)out.push({k:"lib",n:b.label,x:p[0],z:p[1]});}
  for(const b of G.DORMS||[]){const p=door(b);if(p)out.push({k:"dorm",n:b.label,x:p[0],z:p[1]});}
  if(G.SU){const p=door(G.SU);if(p)out.push({k:"clinic",n:"학생회관 보건진료소",x:p[0],z:p[1]});}
  const lec=(G.LECTS||[]).filter(b=>b&&b.label&&b.door!=null);for(let i=0;i<lec.length;i+=Math.max(1,Math.floor(lec.length/14))){const p=door(lec[i]);if(p)out.push({k:"hall",n:lec[i].label,x:p[0],z:p[1]});}
  const bp=T(()=>G.BUDLE.p,null);if(bp&&bp.length){let sx=0,sz=0;for(const q of bp){sx+=q[0];sz+=q[1];}const x=sx/bp.length,z=sz/bp.length;if(ok(x,z))out.push({k:"budle",n:"버들골",x,z});}
  SPOTS=out;return out;}
function pickSpot(fx,fz,src){const L=buildSpots();if(!L.length)return null;const lvl=lv(),su=G.SU&&G.SU.c;
  const elev=T(()=>G.hAt(fx,fz)+G.BASE,0);
  let sum=0;const w=L.map(s=>{const d=Math.hypot(s.x-fx,s.z-fz);if(d<40)return 0;let k=(KW[s.k]||1)*Math.exp(-d/450)+0.02;
    if(lvl<6&&su)k*=Math.exp(-Math.hypot(s.x-su[0],s.z-su[1])/700)*2;if(src==="climb"&&s.k==="clinic")k*=3;sum+=k;return k;});
  if(sum<=0)return L[Math.floor(Math.random()*L.length)];let r=Math.random()*sum;for(let i=0;i<L.length;i++){r-=w[i];if(r<=0)return Object.assign({peak:elev>230&&src==="climb"},L[i]);}return L[L.length-1];}
function faint(src,why){if(faintSt||!G)return;const P=G.P;Z.hp=0;Z.faints++;faintSt={x:P.x,z:P.z,src,t:now()};
  // 진행 중인 것 정리: 겨루기는 진 것으로, 탈것은 그 자리에 주차, 킥보드 반납
  try{for(const m of (window.Wild&&Wild.mons)||[])if(m.st==="fight"||m.st==="idle"){Wild.S.lose++;Wild.finish(m,"lose");}}catch(_){}
  setTimeout(()=>{try{if(window.Vehicles&&Vehicles.riding())Vehicles.dismount(true);}catch(_){}},0);
  try{if(window.Move&&Move.scooterState&&Move.scooterState().riding)Move.scooter(false,true);}catch(_){}
  try{if(window.Move&&Move.autorun)Move.autorun(false);}catch(_){}
  try{if(window.__net&&__net.me&&__net.me()&&__net.status()==="online")__net.emote("😵");}catch(_){}
  snd("bad");const ov=faintEl();ov.querySelector("b").textContent=pk(FAINT_LINES);ov.querySelector("small").textContent=why?`(${why})`:"";ov.hidden=false;void ov.offsetWidth;ov.classList.add("on");
  setTimeout(()=>respawn(),3000);}
function respawn(forced){if(!faintSt&&forced==null)return;const P=G.P,f=faintSt||{x:P.x,z:P.z};
  let s=forced!=null?buildSpots()[forced]:pickSpot(f.x,f.z,f.src);if(!s)s={k:"stop",n:"정문",x:G.GATE[0]+8,z:G.GATE[1]-8};
  faintSt=null;
  if(window.Move&&Move.tp)Move.tp(s.x,s.z,{noHist:true});else{P.x=s.x;P.z=s.z;}P.mt=null;P.route=[];
  const H=hpMax();Z.hp=s.k==="clinic"?H:Math.round(H*0.5);P.st=Math.max(P.st||0,30);wakeGrace=now()+15000;lastHit=now()-8000;
  // 페널티: 관악페이 3%(최대 3,000원). 치트면 없음
  let lost=0;const free=T(()=>Cheat.free,false);if(!free&&P.pay>0){lost=Math.min(3000,Math.floor(P.pay*0.03/100)*100);P.pay-=lost;}
  const ov=faintEl();ov.classList.remove("on");setTimeout(()=>{ov.hidden=true;},600);
  const kind=s.peak?"peak":s.k;let line=pk(SCENES[kind]||SCENES.stop).replace("{n}",s.n||"");
  // 가끔 아는 특별 NPC가 도와준 이야기(campus-life)
  const CL=window.CampusLife;try{if(CL&&CL.S&&CL.D&&Math.random()<0.35){const met=(CL.D.npcs||[]).filter(n=>CL.S.met&&CL.S.met[n.id]);if(met.length){const n=pk(met);line+=` 나중에 들으니 ${n.name}이(가) 여기까지 데려다줬다고 한다.`;}}}catch(_){}
  Z.lastWake={k:kind,n:s.n,t:Date.now()};
  const body=`<p>${E(line)}</p><p class="note">HP ${Math.round(Z.hp)}/${H}${lost?`, 관악페이 −${lost.toLocaleString()}원 (병원비, 택시비 조금)`:free?", 치트 중이라 잃은 것 없음":""}. 15초 동안은 다치지 않는다.${s.k!=="clinic"?" 학생회관 3층 보건진료소에서 HP를 가득 채울 수 있다.":""}</p>`;
  const show=(n)=>{const card=$("card");if(card&&!card.hidden&&(n||0)<40){setTimeout(()=>show((n||0)+1),500);return;}try{G.cardOpen("😵 눈을 떴다",s.n||"",body);G.act("일어난다",G.closeCard,true);}catch(_){G.toast(line);}};
  show(0);snd("open");}
let fEl=null;function faintEl(){if(fEl)return fEl;fEl=document.createElement("div");fEl.id="vt-faint";fEl.hidden=true;fEl.innerHTML="<b></b><small></small>";document.body.appendChild(fEl);return fEl;}

/* ───────── 보건진료소, 레벨업 ───────── */
const CLINIC=2000;
function clinic(){const P=G.P;norm();const H=hpMax();if(Z.hp>=H-0.5){G.toast("🩺 '건강하시네요. 물 많이 드세요.' 그냥 돌려보냈다");return;}
  const c=T(()=>Cheat.cost(CLINIC),CLINIC);if(P.pay<T(()=>Cheat.need(CLINIC),CLINIC)){G.toast(`🩺 진료비 ${CLINIC.toLocaleString()}원이 모자라요`);return;}
  P.pay-=c;T(()=>G.skipMinutes(20));heal(H,null,true);restoreMP(mpMax()*0.3,null,true);bump("hp",1);snd("good");
  G.cardOpen("🩺 보건진료소","학생회관 3층",`<p>${E(pk(["간단히 진찰받고 수액 대신 이온음료를 받았다. '푹 자는 게 제일 좋은 약이에요.'","파스 한 장과 '무리하지 마세요' 한마디. 신기하게 다 나은 것 같다.","혈압, 체온 정상. '밥은 드셨어요?' 학식 쿠폰 대신 잔소리를 받았다."]))}</p><p class="note">HP 가득, MP 조금${c?`, 진료비 ${c.toLocaleString()}원`:", 치트 중이라 무료"}.</p>`);G.act("고맙습니다",G.closeCard,true);}
let lvEl=null;
function levelFx(Lv){norm();const pm=lastMax||{h:hpMax(),m:mpMax(),s:stBase()};Z.hp=hpMax();Z.mp=mpMax();try{G.P.st=stMax();}catch(_){}bump("hp",1);bump("mp",1);bump("st",1);
  const dH=hpMax()-pm.h,dM=mpMax()-pm.m,dS=stBase()-pm.s;lastMax={h:hpMax(),m:mpMax(),s:stBase()};
  const gain=[dH>0?L("+최대 HP ","+Max HP ")+dH:"",dS>0?L("+최대 기력 ","+Max stamina ")+dS:"",dM>0?L("+최대 MP ","+Max MP ")+dM:""].filter(Boolean).join(", ");
  if(!lvEl){lvEl=document.createElement("div");lvEl.id="vt-lvup";lvEl.innerHTML='<div class="ray"></div><b>LEVEL UP</b><span></span><small></small>';document.body.appendChild(lvEl);}
  lvEl.querySelector("span").textContent="Lv "+Lv;lvEl.querySelector("small").textContent=(gain?gain+", ":"")+L("모두 회복","fully restored");
  if(gain)toast1("lvgain","🎉 Lv "+Lv+": "+gain,1500);
  lvEl.classList.remove("on");void lvEl.offsetWidth;lvEl.classList.add("on");if(calm())lvEl.classList.add("calm");else lvEl.classList.remove("calm");
  clearTimeout(levelFx.t);levelFx.t=setTimeout(()=>lvEl.classList.remove("on"),2600);}

/* ───────── 화면 ───────── */
const CSS=`
#vt-box{display:flex;gap:8px;align-items:center;padding:4px 0 2px}
#vt-box .por{flex:none;width:42px;height:42px;border-radius:12px;background:linear-gradient(145deg,#2c4153,#1a2734);border:1px solid #f0b33a66;display:grid;place-items:center;position:relative;cursor:pointer;font-size:22px;padding:0;color:inherit}
#vt-box .por b{position:absolute;right:-5px;bottom:-5px;min-width:18px;padding:0 4px;border-radius:9px;background:#f0b33a;color:#1b2733;font:700 10.5px/16px var(--body,system-ui);text-align:center}
#vt-box .bars{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.vt-bar{display:grid;grid-template-columns:22px 1fr auto;align-items:center;gap:5px;font:600 10.5px/1 var(--body,system-ui)}
.vt-bar .lab{color:var(--muted,#9fb0bd);letter-spacing:.02em}.vt-bar .num{font-variant-numeric:tabular-nums;color:var(--ink,#f3ecd9);min-width:50px;text-align:right}
.vt-bar .tr{position:relative;height:8px;border-radius:5px;background:#0d151c;overflow:hidden;box-shadow:inset 0 0 0 1px #ffffff14}
.vt-bar .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:5px}
.vt-bar .gh{background:#fff6;transition:width .55s ease .35s}.vt-bar .fl{transition:width .18s ease-out}
.vt-bar.hp .fl{background:linear-gradient(90deg,#c0392b,#ff6b5b)}.vt-bar.mp .fl{background:linear-gradient(90deg,#2c6fd1,#6fb6ff)}
.vt-bar.st .fl{background:linear-gradient(90deg,#2f9e5b,#7fe08f)}.vt-bar.st.lo .fl{background:linear-gradient(90deg,#c99a1e,#ffd34e)}
.vt-bar.hp.lo .tr{animation:vtpulse 1s ease-in-out infinite}
@keyframes vtpulse{50%{box-shadow:inset 0 0 0 1px #ff6b5b,0 0 6px #ff6b5b88}}
.vt-shake{animation:vtsh .32s linear}@keyframes vtsh{20%{transform:translateX(-3px)}40%{transform:translateX(3px)}60%{transform:translateX(-2px)}80%{transform:translateX(2px)}}
.vt-glow .tr{box-shadow:0 0 0 1px #9dffb0aa,0 0 8px #9dffb066}
#vt-box .sts{display:flex;gap:2px;flex-wrap:wrap;min-height:0;font-size:13px;line-height:1}
#vt-box .sts span{cursor:help}
#hud>div:has(>.row>#stv){display:none!important}
.vt-pop{position:fixed;z-index:62;pointer-events:none;font:800 18px/1 var(--body,system-ui);text-shadow:0 2px 0 #0009,0 0 6px #0008;transform:translate(-50%,0);animation:vtpop .95s ease-out forwards;white-space:nowrap}
.vt-pop.hp{color:#ff6b5b}.vt-pop.heal{color:#7dffa0}.vt-pop.mp{color:#8cc8ff;font-size:14px}
@keyframes vtpop{0%{opacity:0;transform:translate(-50%,6px) scale(.7)}15%{opacity:1;transform:translate(-50%,-6px) scale(1.15)}100%{opacity:0;transform:translate(-50%,-46px) scale(1)}}
#vt-edge{position:fixed;inset:0;z-index:57;pointer-events:none;opacity:0;box-shadow:inset 0 0 90px 30px rgba(200,20,20,.6);transition:opacity .5s}
#vt-faint{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgba(6,8,12,0);backdrop-filter:blur(0);color:#f3ecd9;opacity:0;transition:opacity 1.2s,background 1.6s,backdrop-filter 1.6s;pointer-events:auto}
#vt-faint.on{opacity:1;background:rgba(6,8,12,.78);backdrop-filter:blur(6px) grayscale(.7)}
#vt-faint b{font:700 24px/1.4 var(--display,var(--body,system-ui));text-align:center;padding:0 20px}#vt-faint small{opacity:.7;font-size:13px}
#vt-faint[hidden],#vt-lvup:not(.on){display:none}
#vt-lvup{position:fixed;left:50%;top:30%;transform:translate(-50%,-50%);z-index:66;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:2px;color:#ffe9a8;text-shadow:0 2px 0 #5a3a00,0 0 18px #ffb300aa}
#vt-lvup b{font:900 44px/1 var(--display,system-ui);letter-spacing:.08em;animation:vtlv 2.6s ease-out forwards}
#vt-lvup span{font:800 26px/1.2 var(--body,system-ui);color:#fff;animation:vtlv 2.6s ease-out .1s both}#vt-lvup small{font:600 13px var(--body,system-ui);color:#f3ecd9;animation:vtlv 2.6s ease-out .2s both}
#vt-lvup .ray{position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px 0 0 -210px;border-radius:50%;background:repeating-conic-gradient(#ffd34e44 0 8deg,transparent 8deg 22deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 68%);mask:radial-gradient(circle,#000 20%,transparent 68%);animation:vtray 2.6s linear forwards;z-index:-1}
#vt-lvup.calm .ray{display:none}
@keyframes vtlv{0%{opacity:0;transform:scale(.4)}12%{opacity:1;transform:scale(1.15)}22%{transform:scale(1)}80%{opacity:1}100%{opacity:0;transform:translateY(-14px)}}
@keyframes vtray{0%{opacity:0;transform:rotate(0) scale(.5)}15%{opacity:1}100%{opacity:0;transform:rotate(60deg) scale(1.2)}}
.vt-mini{display:inline-flex;align-items:center;gap:3px}.vt-mini i{display:inline-block;width:30px;height:6px;border-radius:4px;background:linear-gradient(90deg,var(--c) var(--w),#0d151c var(--w));box-shadow:inset 0 0 0 1px #ffffff1c}
.vt-sheet .grid2{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px}.vt-sheet h4{margin:8px 0 3px}.vt-sheet .vt-bar{font-size:12px}.vt-sheet .vt-bar .num{min-width:64px}
`;
let box=null,hudT=0,prev={hp:-1,mp:-1,st:-1},hudKey="";
function mountHud(){if(box&&box.isConnected)return box;const hud=$("hud");if(!hud)return null;const stRow=$("stv")&&$("stv").closest("#hud>div");
  box=document.createElement("div");box.id="vt-box";box.className="ui-keep";
  box.innerHTML=`<button type="button" class="por" title="캐릭터 정보" aria-label="캐릭터 정보 열기"><span class="ic">🎒</span><b>1</b></button><div class="bars">
   ${["hp","mp","st"].map(k=>`<div class="vt-bar ${k}" data-k="${k}"><span class="lab">${k==="st"?"ST":k.toUpperCase()}</span><div class="tr"><i class="gh"></i><i class="fl"></i></div><span class="num"></span></div>`).join("")}
   <div class="sts" aria-label="상태"></div></div>`;
  if(stRow&&stRow.parentNode===hud)hud.insertBefore(box,stRow);else hud.appendChild(box);
  box.querySelector(".por").onclick=e=>{e.stopPropagation();sheet();};return box;}
function setBar(k,v,max){const el=box&&box.querySelector(`.vt-bar.${k}`);if(!el)return;const w=+cl(v/max*100,0,100).toFixed(2),numTxt=`${Math.floor(v)}/${max}`;
  const pw=prev[k];if(pw===w&&prev[k+"_n"]===numTxt)return;prev[k+"_n"]=numTxt;
  const fl=el.querySelector(".fl"),gh=el.querySelector(".gh");
  fl.style.width=w+"%";if(pw<0||w>=pw){gh.style.transition="none";gh.style.width=w+"%";}else{gh.style.transition="";gh.style.width=w+"%";}prev[k]=w;
  el.querySelector(".num").textContent=numTxt;if(k==="hp"||k==="st")el.classList.toggle("lo",v<max*0.25);}
function bump(k,dir){const el=box&&box.querySelector(`.vt-bar.${k}`);if(!el||calm())return;const c=dir<0?"vt-shake":"vt-glow";el.classList.remove(c);void el.offsetWidth;el.classList.add(c);setTimeout(()=>el.classList.remove(c),dir<0?340:500);}
function hud(){if(now()-hudT<150)return;hudT=now();if(!mountHud())return;const P=G.P;
  setBar("hp",Z.hp,hpMax());setBar("mp",Z.mp,mpMax());setBar("st",P.st||0,stMax());
  const ro=T(()=>A.ROLES[R.role],null);const k=(ro&&ro.icon||"🎒")+"|"+lv()+"|"+status().map(s=>s[0]).join("");
  if(k!==hudKey){hudKey=k;box.querySelector(".por .ic").textContent=ro&&ro.icon||"🎒";box.querySelector(".por b").textContent=lv();
    box.querySelector(".sts").innerHTML=status().map(s=>`<span title="${E(s[1]+": "+s[2])}">${s[0]}</span>`).join("");}}
function lineHTML(){if(!G)return "";norm();if(window.Orbs&&Orbs.mode==="orb")return '<span class="vt-orbslot" aria-label="HP, MP, ST"></span>';const P=G.P,H=hpMax(),M=mpMax(),SM=stMax();const m=(c,v,max,ic)=>`<span class="vt-mini v">${ic}<i style="--c:${c};--w:${cl(v/max*100,0,100).toFixed(0)}%"></i>${Math.floor(v)}</span>`;
  return m("#ff6b5b",Z.hp,H,"❤️")+m("#6fb6ff",Z.mp,M,"🔷")+m(P.st<SM*0.25?"#ffd34e":"#7fe08f",P.st||0,SM,"⚡");}
function lineKey(){if(window.Orbs&&Orbs.mode==="orb")return "orb";return G?Math.round(Z.hp||0)+"/"+Math.round(Z.mp||0)+"/"+Math.round(T(()=>G.P.st,0)):"";}
let edgeEl=null;function edge(d){if(calm())return;if(!edgeEl){edgeEl=document.createElement("div");edgeEl.id="vt-edge";document.body.appendChild(edgeEl);}edgeEl.style.transition="none";edgeEl.style.opacity=String(Math.min(0.9,0.25+d/30));void edgeEl.offsetWidth;edgeEl.style.transition="";setTimeout(()=>{edgeEl.style.opacity="0";},120);}
const V3=()=>new THREE.Vector3();
function pop(txt,cls){try{if(!G.camera||!window.THREE)return;const P=G.P;const v=V3();v.set(P.x,T(()=>P.obj.position.y,0)+2.6,P.z).project(G.camera);if(v.z>1)return;
  const r=G.renderer.domElement.getBoundingClientRect();const el=document.createElement("div");el.className="vt-pop "+cls;el.textContent=txt;
  el.style.left=(r.left+(v.x+1)/2*r.width+(Math.random()*30-15))+"px";el.style.top=(r.top+(1-v.y)/2*r.height-10)+"px";document.body.appendChild(el);setTimeout(()=>el.remove(),1000);}catch(_){}}
const lastToast={};function toast1(k,msg,gap){if(now()-(lastToast[k]||-1e9)<(gap||2000))return;lastToast[k]=now();try{G.toast(msg);}catch(_){}}

/* ───────── 캐릭터 정보 ───────── */
function sheet(){if(!G||!R)return;norm();const P=G.P,ro=T(()=>A.ROLES[R.role],{})||{},H=hpMax(),M=mpMax();
  const SM=stMax(),SB=stBase();const bar=(k,lab,v,max)=>`<div class="vt-bar ${k}${k==="st"&&v<max*0.25?" lo":""}"><span class="lab">${lab}</span><div class="tr"><i class="fl" style="width:${cl(v/max*100,0,100)}%"></i></div><span class="num">${Math.floor(v)}/${max}</span></div>`;
  const SN={INT:"🧠 지능",STA:"💪 체력",CHA:"💬 매력",LUK:"🍀 운"};
  const W=T(()=>X._.W,null),IT=T(()=>X._.ITEMS,{});const SLOT={head:"머리",body:"몸",feet:"발",acc:"장신구"};
  const eq=W&&W.eq?Object.keys(SLOT).map(s=>`<div>${SLOT[s]}: ${W.eq[s]&&IT[W.eq[s]]?E(IT[W.eq[s]].n):'<span class="note">비어 있음</span>'}</div>`).join(""):"";
  const rows=T(()=>X.statRows(),[])||[];const job=T(()=>Peak.Z&&rows.find(r=>r[0]==="직업"),null);
  const bad=[...(P.badges||[])].length;const sk=T(()=>Object.keys(Grow.SK).map(k=>`${Grow.SK[k].e} ${Grow.SK[k].n} ${Grow.lv(k)}`).join(", "),"");
  const sts=status();const tp=T(()=>Tree.points(),null);
  const h=`<div class="vt-sheet"><div style="display:flex;gap:10px;align-items:center"><div style="font-size:38px">${ro.icon||"🎒"}</div><div><b style="font-size:16px">${E(ro.name||R.role)} Lv ${lv()}</b><div class="note">경험치 ${T(()=>R.xp,0)}/${T(()=>A.need(),0)}${job?`, ${E(job[0])} ${E(job[1])}`:""}</div></div></div>
   <h4>상태</h4>${bar("hp","HP",Z.hp,H)}${bar("mp","MP",Z.mp,M)}${bar("st","ST",P.st||0,SM)}
   <p class="note" style="margin:4px 0 0">${regenHTML(H,M,SM,SB)}</p>
   <p class="note" style="margin:4px 0 0">${sts.length?sts.map(s=>`${s[0]} ${E(s[1])}: ${E(s[2])}`).join("<br>"):"특별한 상태 이상 없음"}</p>
   <h4>능력치</h4><div class="grid2">${Object.keys(SN).map(k=>`<div>${SN[k]} <b>${stat(k)}</b></div>`).join("")}</div>
   <p class="note" style="margin:3px 0 0">${E(L("최대 HP = 100 + 레벨당 4 + 체력×3 + 몸 솜씨×4. 최대 MP = 40 + 레벨당 2 + 지능×4 + 공부 솜씨×3. 최대 기력 = 100 + 레벨당 2 + 체력×2 + 몸 솜씨×3 (배고픔, 피곤이면 잠깐 줄어듦). 체력 능력치와 몸 솜씨가 높을수록 회복이 빠르고 소모가 적다.","Max HP = 100 + 4 per level + STA x3 + Body skill x4. Max MP = 40 + 2 per level + INT x4 + Study skill x3. Max stamina = 100 + 2 per level + STA x2 + Body skill x3 (briefly lower when hungry or tired). Higher STA and Body skill mean faster recovery and less drain."))}</p>
   ${eq?`<h4>장비</h4><div class="grid2">${eq}</div>`:""}
   ${rows.length?`<h4>기록</h4><div class="grid2">${rows.map(r=>`<div>${E(r[0])}: ${E(r[1])}</div>`).join("")}</div>`:""}
   ${sk?`<h4>솜씨</h4><p class="note" style="margin:0">${E(sk)}</p>`:""}
   ${T(()=>Titles.sheetHTML(),"")}
   <h4>그 밖에</h4><p class="note" style="margin:0">업적 배지 ${bad}개, 쓰러진 횟수 ${Z.faints}${tp?`, 스킬트리 점수 ${tp.left}/${tp.total}`:""}${Wild0()}</p></div>`;
  G.cardOpen("🧑 캐릭터 정보",E(P.name||""),h);
  if(window.Titles)G.act("🏷️ "+I18N.L("칭호","Titles"),()=>{G.closeCard();Titles.open();});
  const wardrobe=window.CampusAvatar||window.Custom;
  if(wardrobe?.open)G.act("👕 "+I18N.L("꾸미기","Outfit"),()=>{G.closeCard();wardrobe.open();});
  if(window.Tree&&Tree.open)G.act("🌳 스킬트리",()=>Tree.open());if(window.Grow&&Grow.card)G.act("🌱 솜씨 카드",()=>Grow.card());if(window.Peak&&Peak.card&&lv()>=8)G.act("🏔️ 고학년 수첩",()=>Peak.card());
  G.act("닫기",G.closeCard,true);}
function regenHTML(H,M,SM,SB){const P=G.P,mods=stMods(),dr=stDrains();
  const hpMin=Math.round(H*hpRate()*60),rm=regenMul(),dm=drainMul();
  const parts=[L("회복","Recovery")+": HP +"+hpMin+L("/분","/min")+(now()-lastHit<8000?L(" (다친 직후 잠깐 멈춤)"," (paused right after a hit)"):""),
    L("쉬면 기력이 차고, 천천히 걸어도 조금 찬다","Stamina refills when resting, a little while walking slowly"),
    L("회복 배수 ","Recovery x")+rm.toFixed(2)+", "+L("소모 배수 ","Drain x")+dm.toFixed(2)];
  if(SM<SB)parts.push(L("기력 최대 ","Max stamina ")+SB+" → "+SM);
  for(const m of mods)parts.push(E(m[1])+": "+L("기력 최대","max stamina")+" -"+Math.round(SB*m[2]));
  for(const d of dr)parts.push(E(d[1])+": "+L("움직이면 기력 소모 증가","more stamina drain while moving"));
  const hh=hungerH();parts.push(L("마지막 식사 ","Last meal ")+(hh<1?L("방금","just now"):Math.floor(hh)+L("시간 전","h ago")));
  return parts.join("<br>");}
const Wild0=()=>T(()=>`, 관악 몬스터 승 ${Wild.S.win} 패 ${Wild.S.lose}`,"");

/* ───────── 저장, 붙이기 ───────── */
function collect(){norm();return {v:1,hp:Math.round(Z.hp),mp:Math.round(Z.mp),faints:Z.faints,caf:Z.caf.slice(-6),lastWake:Z.lastWake,fed:Z.fed==null?null:Math.round(Z.fed)};}
function applyS(o){Z=fresh();if(o&&typeof o==="object"){Z.hp=+o.hp;Z.mp=+o.mp;Z.faints=+o.faints||0;Z.caf=Array.isArray(o.caf)?o.caf.filter(x=>isFinite(x)).slice(-6):[];Z.lastWake=o.lastWake||null;Z.fed=isFinite(o.fed)&&o.fed!==null?+o.fed:null;}if(!(Z.hp>0))Z.hp=null;if(!(Z.mp>=0))Z.mp=null;faintSt=null;if(G)norm();}
function boot(){X=window.RPGX;if(!window.__g||!window.__g.P||!window.RPG||!RPG._||!window.__rpg||!X||!window.RPGSave){setTimeout(boot,120);return;}
  G=window.__g;A=RPG._;R=window.__rpg;
  const st=document.createElement("style");st.id="vt-css";st.textContent=CSS;document.head.appendChild(st);
  const chain=(k,fn)=>{const b=X[k];X[k]=(...a)=>{let r;if(b)r=b(...a);const r2=fn(...a);return r!==undefined?r:r2;};};
  chain("start",()=>{Z.hp=hpMax();Z.mp=mpMax();Z.fed=gmin();lastLv=null;});
  chain("bcard",b=>{if(!R.started||b!==G.SU)return;norm();G.act(`🩺 보건진료소 (3층)${Z.hp<hpMax()-0.5?`, ${T(()=>Cheat.free,false)?"무료":CLINIC.toLocaleString()+"원"}`:""}`,()=>clinic());});
  try{RPGSave.register("vitals",{collect,apply:applyS});}catch(_){}
  try{window.HUD&&HUD.register&&HUD.register("vitals",{icon:"🧑",name:"캐릭터 정보",fn:sheet,title:"능력치, 장비, HP, MP, 기력, 전직, 칭호"});}catch(_){}
  lastMeals=Object.values(G.P.ateMeal||{}).filter(Boolean).length;norm();
  requestAnimationFrame(loop);console.log("[Vitals] ready");}
window.Vitals={get hp(){return Z.hp==null?hpMax():Z.hp;},set hp(v){Z.hp=+v;norm();},get mp(){return Z.mp==null?mpMax():Z.mp;},set mp(v){Z.mp=+v;norm();},
  get max(){return hpMax();},get mpMax(){return mpMax();},get stMax(){return G?stMax():100;},get stBase(){return G?stBase():100;},stMods:()=>G?stMods():[],stDrains:()=>G?stDrains():[],hungerH:()=>G?hungerH():0,
  regenMul:()=>G?regenMul():1,drainMul:()=>G?drainMul():1,hasUmb,season:()=>season(),get wx(){return {...WX};},get stillT(){return stillT;},get Z(){return Z;},hurt,heal,restoreMP,spendMP,faint,fainting:()=>!!faintSt,crash,item,status,sheet,clinic,
  lineHTML,lineKey,pop,spots:()=>buildSpots().map(s=>({...s})),respawnAt:i=>{faintSt=faintSt||{x:G.P.x,z:G.P.z};respawn(i);},inFight,collect,apply:applyS,
  set grace(ms){wakeGrace=now()+ms;},_lvfx:levelFx};
boot();
})();
