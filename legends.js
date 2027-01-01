/* 관악 전설 (legends.js): 캠퍼스 도시전설, 밤의 미스터리, 계절/랜덤 사건, 이스터에그를 '데이터 팩'으로 끝없이 더하는 엔진.
   콘텐츠는 legends/*.json 팩에 있고, legends/index.json 목록에 파일 이름만 추가하면 다음 판부터 나온다(코드 수정 불필요).
   JS로 넣고 싶으면 window.LEGEND_PACKS=[...] 에 팩 객체를 push 하거나 Legends.add(pack)을 부른다.
   본체, 다른 모듈은 바꾸지 않고 window.RPG 프록시 고리(init/frame/hint/minute/chatter/bcard)만 한 겹 더 감싼다(tour.js와 같은 방식).
   진행은 localStorage "gwanak-legends-v1"에 남아 판을 넘어 이어진다(전설 도감).
   외부 API: window.Legends = {S, L, add, open, close, cond, place, start, reset, packs, fire(id), packStat(id), filter({q,cat,pack,tab})}
   도감(L): 검색창, 분류, 팩 거르기, '팩별 진행' 탭. 팩 객체에 "about"(한 줄 소개)을 넣으면 팩 탭에 보인다.

   ── 팩 형식 (JSON) ───────────────────────────────────────────────
   {"id":"p01","name":"..","legends":[..],"events":[..],"apparitions":[..],"eggs":[..],"chatter":[..]}
   장소 PLACE: {"rpg":"lab|office"}(역할별 내 연구실, 사무실) {"dong":"62"} {"name":"^규장각"} {"area":"자하연"} {"poi":"^노천강당$"} {"hike":"yaksu"} {"key":"LIB|SU|ADMIN|GATE|BUDLE|JAHA"} {"c":[x,z]}  + "r":반경(m)
   조건 COND (모두 만족해야 함): {"h":[22,4]} 게임 시각(자정 넘김 가능) {"night":true} {"wd":[5,6]} 요일(0=월) {"rain":true}
     {"real":{"m":[11,12],"d":[1,31]}} 실제 날짜 {"season":"winter"} {"gday":[0,6]} 게임 날짜 {"cal":"exam"} npc-mind 학사력 id
     {"role":["student","grad","prof","staff","hiker"]} {"after":"전설id"} {"since":["전설id",3]}(마치고 사흘 뒤부터, 후일담) {"chance":0.3} (그날 하루 한 번 굴림) {"not":{...}} {"any":[{..},{..}]}
     (2026-11-29 추가) {"alt":[150,700]} 지금 서 있는 곳 해발(m) {"weekend":true} 토, 일 {"exam":true} 시험 기간(학사력 exam, exam2)
     {"tour":"jaha"} 여행 수첩 스탬프를 찍은 명소 {"lcount":5} 푼 전설 수 이상 {"realh":[0,5]} 실제 시계 시각 {"riding":false} 셔틀 탑승 여부
   효과 FX: {"xp":30,"pay":3000,"st":10,"rep":1,"item":"아이템id","toast":"..","post":["관악당봇",".."],"badge":["id","이름"],"title":"칭호","sound":"good"}
   아이템 정의: 팩의 "items":{"id":{"n":"이름","slot":"acc|use","fx":{"LUK":2},"st":20,"d":"설명"}}  → 가방(rpg-world)에 등록
     (2026-11-29) 쓰는 아이템에 "cond":1(컨디션 한 단계, rpg-grow), "skill":{"study":8}(솜씨), "rep":1, "mental":5 도 된다.
   (2026-11-29 심화) 조건: {"skill":{"study":3}} 솜씨 레벨(rpg-grow) {"spec":["ace","hub"]} 전직 갈래(rpg-peak) {"item":"dejawa"} 가방에 있음
     {"wildseen":"hill"} 3D 몬스터를 만난 적 {"wildwin":3} 몬스터 승리 수 {"appts":2} 인연 약속 지킨 수 {"flag":"이름"} 선택으로 세운 깃발 {"trait":["kind","social"]} 페르소나 성격 특성 하나라도(성격 선택지, fx {"trait":"kind"}로 얻기도 함)
   단계: "if":COND(안 맞으면 건너뜀, 분기), "wait":1(앞 단계 뒤 게임 날짜 하루 이상), "fx":FX(도착 때)
   선택지: "need":COND(안 맞으면 잠김, 이유 표시), "use":"아이템id"(써서 없어짐), "flag":"이름"(깃발 세우기), FX에 "skill":{"talk":10}, "spawn":"hill"(몬스터 부르기)
   학과 재료: 아이템에 "material":"id","dept":"eng" 태그를 달면 window.Items(학과 재료 시스템)가 있을 때 거기에도 들어간다.
   가게 shop: {"id","name","emoji","at":PLACE,"when":COND,"sell":[["아이템id",값],..]} → 그 건물 카드에 버튼, 관악페이로 산다
   전설 legend: {"id","name","cat":"전설|밤의 미스터리|전통|실화|계절","emoji","teaser":"도감에 보이는 소문","lore":"다 풀면 보이는 진짜 이야기",
     "src":"출처/근거 한 줄","when":COND(시작 조건),"steps":[{"at":PLACE,"when":COND,"title","txt","stay":초,"choices":[{"label","txt","fx"}]}],"reward":FX}
, 첫 단계 장소에 조건이 맞을 때 가면 저절로 시작된다(발견). 건물 장소는 건물 안 카드의 버튼으로 진행.
   사건 event (rpg.js 사건 풀에 합류): {"id","t":"제목","b":"본문","when":COND,"roles":[..],"ch":[{"label","out":[{"p":0.5,"txt","fx"}]}]}
   출몰 apparition: {"id","at":PLACE,"when":COND,"look":"ghost|light|cat|dog|figure|orb","label","title","txt","fx","once":"day|ever"}
   이스터에그 egg: {"id","name","hint","at":PLACE,"when":COND,"stay":초,"code":"타자 암호","txt","fx"}
   잡담 chatter: {"when":COND,"lines":["..",".."]}  → 근처 NPC가 가끔 말한다
   (2026-11-29 추가) 회상 카드: reward에 "memory":{"t":"카드 제목","txt":"한 줄"}을 넣으면 다 풀었을 때 회상 카드 한 장이 남는다
     (도감 '회상' 탭, 여행 수첩 사진첩). 선택지에 "memo":"한 줄"을 넣으면 그 선택이 카드 끝에 붙어 결말마다 카드가 달라진다. */
(function(){
"use strict";
let G=null;
const $=id=>document.getElementById(id);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const rr=()=>Math.random(),pk=a=>a[Math.floor(rr()*a.length)];
const snd=n=>{try{window.__audio&&__audio.play(n);}catch(e){}};
const QUIET=!!navigator.webdriver&&!/[?&](rpg|legend)=1/.test(location.search);
const hashS=s=>{let h=2166136261;for(const ch of String(s)){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};

/* ── 저장 ── */
const KEY="gwanak-legends-v1";
const S0=()=>({v:1,done:{},step:{},eggs:{},seen:{},events:{},mem:{},memo:{},flags:{},sday:{},first:true});
let S=S0();
function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&o.v===1)S=Object.assign(S0(),o);}catch(e){}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
load();

/* ── 팩 모으기 ── */
const L={legends:[],events:[],apparitions:[],eggs:[],chatter:[],shops:[],items:{}};
const packs=[];
function add(p){if(!p||packs.some(x=>x.id===p.id))return;if(p.itemsOnly){Object.assign(L.items,p.items||{});if(G)afterAdd();return;}/* 정리한 이야기의 물건: 팩 목록에 안 보이고 가방 정의만 남긴다 */packs.push(p);if(window.I18N&&I18N.data)I18N.data(p);
  for(const k of ["legends","events","apparitions","eggs","chatter","shops"])for(const it of (p[k]||[])){if(it.id&&L[k].some(x=>x.id===it.id))continue;it._pack=p.id;L[k].push(it);}
  Object.assign(L.items,p.items||{});if(G)afterAdd();}
let loaded=false;
async function loadPacks(){
  for(const p of (window.LEGEND_PACKS||[]))add(p);
  try{const r=await fetch("legends/index.json",{cache:"no-cache"});if(r.ok){const list=await r.json();
    await Promise.all((list.packs||list).map(async f=>{try{const q=await fetch("legends/"+f,{cache:"no-cache"});if(q.ok)add(await q.json());}catch(e){console.warn("Legends pack",f,e);}}));}}
  catch(e){console.warn("Legends index",e);}
  // 같은 순서를 보장(파일 순)하려고 id 순 정렬은 하지 않는다
  loaded=true;if(G)afterAdd();}
window.LEGEND_PACKS=window.LEGEND_PACKS||[];
const _push=window.LEGEND_PACKS.push.bind(window.LEGEND_PACKS);window.LEGEND_PACKS.push=(...a)=>{a.forEach(add);return _push(...a);};

/* ── 시간, 날씨, 계절 ── */
const hour=()=>G?G.hourOf():12;
const inH=(h,[a,b])=>a<=b?(h>=a&&h<b):(h>=a||h<b);
const realNow=()=>new Date();
function season(){try{const s=window.Tour&&Tour.S&&Tour.S.season;if(s&&s!=="auto")return s;}catch(e){}
  const m=realNow().getMonth()+1;return m>=3&&m<=5?"spring":m>=6&&m<=8?"summer":m>=9&&m<=11?"autumn":"winter";}
const raining=()=>{try{return !!(window.Mind&&Mind.W&&Mind.W.rain);}catch(e){return false;}};
const role=()=>{try{return window.RPG._.R.role;}catch(e){return null;}};
const dayRoll=(id,p)=>{const d=G?G.dayIdx():0;return (hashS(id+":"+d+":"+(S.seed||0))%1000)/1000<p;};
/* 성격 선택지(2026-12-07): 페르소나 성격 특성(persona.js)이 있어야 열리는 선택. need:{"trait":["kind","social"]} 가운데 하나만 있어도 된다.
   열리면 선택지 앞에 [😇 다정한]이 붙고, 없으면 🔒로 보인다. fx:{"trait":"kind"}는 그 성격을 얻게 한다(반대 성격이면 바뀐다). */
function myTraits(){try{return (window.Persona&&Persona.me().ids)||[];}catch(e){return [];}}
function trInfo(id){try{const t=Persona.traits[id];if(t)return t.e+" "+((window.I18N&&I18N.t)?I18N.t(t.n):t.n);}catch(e){}return id;}
function traitTag(c){if(!c||!c.need||!c.need.trait)return "";const mine=myTraits();const hit=[].concat(c.need.trait).find(t=>mine.includes(t));return hit?"["+trInfo(hit)+"] ":"";}
function cond(c,id){if(!c)return true;if(!G)return false;
  if(c.any)return c.any.some(x=>cond(x,id));
  if(c.not&&cond(c.not,id))return false;
  if(c.h&&!inH(hour(),c.h))return false;
  if(c.night!==undefined){const n=inH(hour(),[20.5,5]);if(n!==!!c.night)return false;}
  if(c.wd&&!c.wd.includes(G.wday()))return false;
  if(c.rain!==undefined&&raining()!==!!c.rain)return false;
  if(c.season&&![].concat(c.season).includes(season()))return false;
  if(c.real){const d=realNow();if(c.real.m&&!inRange(d.getMonth()+1,c.real.m))return false;if(c.real.d&&!inRange(d.getDate(),c.real.d))return false;}
  if(c.gday&&!inRange(G.dayIdx(),c.gday))return false;
  if(c.cal){let e=null;try{e=window.Mind&&Mind.eventToday();}catch(_){}const ids=[].concat(c.cal);if(!e||!ids.some(i=>e.id===i||e.id.indexOf(i)===0))return false;}
  if(c.role&&!c.role.includes(role()))return false;
  if(c.after&&![].concat(c.after).every(a=>S.done[a]))return false;
  if(c.since){const d=S.done[c.since[0]];let t=0;try{t=G.dayIdx();}catch(e){}if(!d||d.day==null||t-d.day<(c.since[1]||1))return false;}/* {"since":["전설id",n]} 그 이야기를 마치고 게임 날짜 n일 뒤부터 (후일담) */
  if(c.inside!==undefined&&(!!G.P.inside)!==!!c.inside)return false;
  if(c.alt){let a=0;try{a=G.hAt(G.P.x,G.P.z)+(G.BASE||0);}catch(_){}if(a<c.alt[0]||a>(c.alt[1]==null?1e9:c.alt[1]))return false;}
  if(c.weekend!==undefined&&(G.wday()>=5)!==!!c.weekend)return false;
  if(c.exam!==undefined){let e=null;try{e=window.Mind&&Mind.eventToday();}catch(_){}if((!!e&&/^exam/.test(e.id))!==!!c.exam)return false;}
  if(c.tour){let ok=false;try{ok=[].concat(c.tour).every(t=>!!(window.Tour&&Tour.S&&Tour.S.stamps&&Tour.S.stamps[t]));}catch(_){}if(!ok)return false;}
  if(c.lcount&&Object.keys(S.done).length<c.lcount)return false;
  if(c.realh&&!inH(realNow().getHours()+realNow().getMinutes()/60,c.realh))return false;
  if(c.riding!==undefined&&(!!G.P.riding)!==!!c.riding)return false;
  if(c.skill){try{for(const k in c.skill)if(!(window.Grow&&Grow.lv(k)>=c.skill[k]))return false;}catch(_){return false;}}
  if(c.spec){let sp=null;try{sp=window.Peak&&Peak.Z.spec[role()];}catch(_){}if(![].concat(c.spec).includes(sp))return false;}
  if(c.item&&!hasItem(c.item))return false;
  if(c.wildseen){let ok=false;try{ok=!!(window.Wild&&Wild.S.seen[c.wildseen]);}catch(_){}if(!ok)return false;}
  if(c.wildwin){let n=0;try{n=window.Wild?Wild.S.win:0;}catch(_){}if(n<c.wildwin)return false;}
  if(c.appts){let n=0;try{n=window.Grow?Grow.Z.apptOk||0:0;}catch(_){}if(n<c.appts)return false;}
  if(c.flag&&![].concat(c.flag).every(f=>S.flags&&S.flags[f]))return false;
  if(c.trait&&!myTraits().some(t=>[].concat(c.trait).includes(t)))return false;
  if(c.chance!==undefined&&!dayRoll(id||"x",c.chance))return false;
  return true;}
function inRange(v,r){if(r.length===2&&r[0]>r[1])return v>=r[0]||v<=r[1];return r.length===2?(v>=r[0]&&v<=r[1]):r.includes(v);}

/* ── 장소 해석 ── */
const PC=new Map();
function centroid(p){return [p.reduce((s,q)=>s+q[0],0)/p.length,p.reduce((s,q)=>s+q[1],0)/p.length];}
let PCW=new WeakMap();
function place(a){if(!a||!G)return null;if(typeof a==="object"&&PCW.has(a))return PCW.get(a);const k=JSON.stringify(a);if(PC.has(k)){const v=PC.get(k);if(typeof a==="object")PCW.set(a,v);return v;}let out=null;
  try{let b=null;
    if(a.rpg){const v=(window.__rpg&&window.__rpg[a.rpg])||(a.rpg==="lab"?(G.LABS&&G.LABS[0]):a.rpg==="office"?(G.LECTS&&G.LECTS[0]):null);if(!v)return null;b=v.c?v:null;if(b){const d=G.NODES&&b.door!=null?G.NODES[b.door]:null;return {b,c:b.c,door:d,r:a.r||30,label:a.label||b.label||b.name};}return null;}
    if(a.dong)b=G.BYDONG&&G.BYDONG.get(a.dong);
    else if(a.name){const re=new RegExp(a.name);const t=x=>re.test(x.name||"")||re.test(x.label||"");b=G.NAMED.find(t)||(G.B||[]).find(t)||null;}
    else if(a.key){b=G[a.key];if(b&&Array.isArray(b))out={c:b,r:a.r||25,label:a.label||a.key};else if(b&&Array.isArray(b.p)&&!b.c)out={c:centroid(b.p),r:a.r||45,label:a.label||b.n||a.key};}
    if(b&&!out){const d=G.NODES&&b.door!=null?G.NODES[b.door]:null;out={b,c:b.c,door:d,r:a.r||30,label:b.label||b.name};}
    else if(a.area){const ar=G.D.a.find(x=>x.n===a.area);if(ar)out={c:centroid(ar.p),r:a.r||40,label:a.area};}
    else if((a.pungsan==="stage"||a.pungsan==="seats")&&window.Pungsan?.[a.pungsan]){
      out={c:window.Pungsan[a.pungsan].slice(),r:a.r||20,label:a.pungsan==="stage"?"버들골 풍산마당":"풍산마당 객석",paving:true};
    }
    else if(a.poi){const p=G.poiBy(new RegExp(a.poi));if(p)out={c:p.c,r:a.r||20,label:a.label||p.n||a.poi};}
    else if(a.hike){const h=(window.RPG._.HIKE||[]).find(x=>x.id===a.hike);if(h)out={c:h.c,r:a.r||22,label:h.name};}
    else if(a.c)out={c:a.c,r:a.r||20,label:a.label||""};
  }catch(e){}
  if(out&&a.label)out.label=a.label;
  if(out){PC.set(k,out);if(typeof a==="object")PCW.set(a,out);}return out;}
const P=()=>G.P;
function atPlace(pl,outdoorOnly){if(!pl)return false;const p=P();
  if(pl.b){if(p.inside===pl.b)return !outdoorOnly;if(p.inside)return false;return Math.hypot(p.x-pl.c[0],p.z-pl.c[1])<pl.r||(pl.door&&Math.hypot(p.x-pl.door[0],p.z-pl.door[1])<10);}
  if(p.inside)return false;return Math.hypot(p.x-pl.c[0],p.z-pl.c[1])<pl.r;}
const distTo=pl=>pl?Math.hypot(P().x-pl.c[0],P().z-pl.c[1]):1e9;

/* ── 효과 ── */
function fx(f,why){if(!f)return [];const out=[];const R=window.RPG&&window.RPG._;
  try{if(f.xp&&R&&R.xp){R.xp(f.xp,why||"전설");out.push("경험치 +"+f.xp);}
  if(f.st&&R&&R.st){R.st(f.st);out.push("체력 "+(f.st>0?"+":"")+f.st);}
  if(f.pay){P().pay+=f.pay;out.push("관악페이 "+(f.pay>0?"+":"")+f.pay.toLocaleString()+"원");}
  if(f.rep){P().rep+=f.rep;out.push("인맥 +"+f.rep);}
  if(f.item)giveItem(f.item)&&out.push("아이템: "+(itemDef(f.item)||{n:f.item}).n);
  if(f.badge)G.badge(f.badge[0],f.badge[1]);
  if(f.post)G.post(f.post[0],f.post[1]);
  if(f.title)giveTitle(f.title);
  if(f.skill&&window.Grow){for(const k in f.skill){try{Grow.add(k,f.skill[k]);}catch(_){}}out.push("솜씨 +");}
  if(f.spawn&&window.Wild&&!QUIET){try{Wild.force(f.spawn);}catch(_){}}
  if(f.trait&&window.Persona){try{if(Persona.addTrait(f.trait,trL("이야기에서 고른 길","A choice in a story"),true))out.push(trL("성격: ","Trait: ")+trInfo(f.trait));}catch(_){}}
  if(f.toast)G.toast(f.toast);
  snd(f.sound||"good");if(G.markSide)G.markSide();}catch(e){console.warn("Legends fx",e);}
  return out;}
function hasItem(id){try{const W=RPGX._.W;return W.bag.includes(id)||Object.values(W.eq).includes(id);}catch(e){return false;}}
function takeItem(id){try{const W=RPGX._.W;const i=W.bag.indexOf(id);if(i<0)return false;W.bag.splice(i,1);return true;}catch(e){return false;}}
function itemDef(id){try{return (window.RPGX&&RPGX._&&RPGX._.ITEMS[id])||L.items[id];}catch(e){return L.items[id];}}
// 학과 재료: 아이템에 "material" 태그가 있고 학과 재료 시스템(window.Items)이 있으면 그쪽에도 넣는다
function giveMat(def){try{if(def&&def.material&&window.Items){const I=window.Items;(I.give||I.add||function(){})(def.material,1);}}catch(e){}}
function giveItem(id){giveMat(L.items[id]);try{const X=window.RPGX&&RPGX._;if(!X)return false;if(L.items[id]&&!X.ITEMS[id])X.ITEMS[id]=L.items[id];X.give(id,true);return true;}catch(e){return false;}}
function giveTitle(t){try{const st=window.RPGX&&RPGX._story;if(st&&st.S){if(!st.S.titles.includes(t))st.S.titles.push(t);st.S.title=t;G.toast("칭호 획득: "+t);return;}}catch(e){}G.toast("칭호 획득: "+t);}
const fxLine=a=>a.length?`<p class="note">${a.map(E).join(", ")}</p>`:"";

/* ── 카드 띄우기 (다른 카드가 떠 있으면 줄 세우기) ── */
const cardHidden=()=>{const c=$("card");return !c||c.hidden;};
function show(fn){if(QUIET){try{fn(true);}catch(e){}return;}const R=window.RPG&&window.RPG._&&window.RPG._.R;
  if(cardHidden())fn();else if(R&&R.queue)R.queue.push(()=>fn());else setTimeout(()=>show(fn),1500);}
function card(title,sub,html,btns){G.cardOpen(title,sub,`<div class="lg-card">${html}</div>`);
  for(const [lbl,f,pri] of (btns||[["계속",G.closeCard,true]]))G.act(lbl,f,pri);snd("rumor");}

/* ───────── 전설 진행 ───────── */
const LG=id=>L.legends.find(l=>l.id===id);
// Keep old progress intact if this version has no matching step. Only
// resolvable entries can occupy a tracked quest slot or offer directions.
const stepUnavailable=window.I18N?.L?I18N.L("현재 버전에 없는 단계입니다. 기록은 보관됩니다.","This step is unavailable in this version. Your progress is saved."):"현재 버전에 없는 단계입니다. 기록은 보관됩니다.";
const active=()=>L.legends.filter(l=>S.step[l.id]!=null&&!S.done[l.id]&&curStep(l));
function curStep(l){
  const i=S.step[l.id];
  if(!Number.isInteger(i)&&!(typeof i==="string"&&/^(0|[1-9]\d*)$/.test(i)))return null;
  return l.steps[i]||null;
}
function startable(l){return !S.done[l.id]&&S.step[l.id]==null&&cond(l.when,l.id);}
let lastBegin=-1e9,initT=0;
function begin(l){lastBegin=performance.now();S.step[l.id]=0;skipIf(l);save();syncQuest();}
// 분기: 지금 단계의 "if"가 안 맞으면 맞는 단계까지 건너뛴다
function skipIf(l){let i=S.step[l.id];while(i!=null&&i<l.steps.length&&l.steps[i].if&&!cond(l.steps[i].if,l.id))i++;S.step[l.id]=i;}
const waitOk=(l,sp)=>!sp.wait||(S.sday&&S.sday[l.id]!=null?G.dayIdx()-S.sday[l.id]>=sp.wait:true);
function stepHere(l,sp,fromCard){const pl=place(sp.at);const isB=pl&&pl.b;
  if(!atPlace(pl))return false;if(isB&&!fromCard&&P().inside)return false; // 건물 안에서는 버튼으로
  return waitOk(l,sp)&&cond(sp.when,l.id+":"+S.step[l.id]);}
let stayT=0,stayKey=null;
const pending=new Map(),cool=new Map();
// Deleted inaccurate gate illustrations may still exist in older saved memories
// or stale cached story packs. Never request or display them again.
const retiredArt=u=>/(?:^|\/)(?:chuno-sunset-gate|gwanak-winter-snow-gate)\.jpg(?:[?#].*)?$/i.test(String(u||""));
const artHTML=u=>u&&!retiredArt(u)?`<figure class="lg-art" style="margin:0 0 8px"><img src="${E(u)}" alt="" loading="lazy" style="width:100%;border-radius:8px;display:block;box-shadow:0 2px 10px rgba(0,0,0,.28)"></figure>`:"";
// Missing optional illustrations must never leave an empty frame or broken image.
document.addEventListener("error",e=>{const img=e.target;if(img?.tagName==="IMG"){const fig=img.closest(".lg-art");if(fig)fig.remove();}},true);
function runStep(l,sp,back){if(pending.has(l.id))return;pending.set(l.id,performance.now());
  const fin=extra=>{pending.delete(l.id);S.step[l.id]++;skipIf(l);S.sday[l.id]=G.dayIdx();let html=extra||"";const last=S.step[l.id]>=l.steps.length;
    if(last){S.done[l.id]={t:Date.now(),day:G.dayIdx()};delete S.step[l.id];const got=fx(l.reward,"전설");
      html+=`<p><b>${E(l.emoji||"🌙")} 전설 「${E(l.name)}」 풀림!</b></p>${l.lore?`<div class="lg-lore">${E(l.lore)}</div>`:""}${l.src?`<p class="lg-src"><span>근거: </span>${E(l.src)}</p>`:""}`+fxLine(got)+memory(l);
      G.post("관악당봇",`누군가 전설 '${l.name}'의 비밀을 풀었다고 합니다`);
      const n=Object.keys(S.done).length;if(n===1)G.badge("legend1","전설 입문");if(n===5)G.badge("legend5","도시전설 수집가");if(n===12)G.badge("legend12","관악의 이야기꾼");if(n===25)G.badge("legend25","관악 전설 사전");if(n===40)G.badge("legend40","관악 구전 문학 연구회");}
    else{fx({xp:15},"전설");html+=`<p class="note"><span>다음: </span>${E(l.steps[S.step[l.id]].title)}</p>`;}
    save();syncQuest();rankCheck();return html;};
  show(q=>{const head=`${l.emoji||"🌙"} ${l.name}`,sub=`${l.cat||"전설"}, ${Number(S.step[l.id])+1}/${l.steps.length}`;
    if(sp.fx)fx(sp.fx);
    if(q){if(sp.choices&&sp.choices.length){const c0=sp.choices.find(c=>!c.need||cond(c.need,l.id))||sp.choices[sp.choices.length-1];pickC(l,c0);}fin();return;}
    const pic=artHTML(sp.img);
    if(sp.choices&&sp.choices.length){card(head,sub,`${pic}<p>${E(sp.txt)}</p>`,sp.choices.map((c,i)=>[c.need&&!cond(c.need,l.id)?`🔒 ${c.label} (${needText(c.need)})`:traitTag(c)+(traitTag(c)&&window.I18N&&I18N.t?I18N.t(c.label):c.label),()=>{if(c.need&&!cond(c.need,l.id)){G.toast("아직 할 수 없어요: "+needText(c.need));return;}const got=pickC(l,c);const h=`<p>${E(c.txt||"")}</p>`+fxLine(got);const html=fin(h);G.cardOpen(head,sub,`<div class="lg-card">${html}</div>`);G.act("계속",back||G.closeCard,true);},i===0]));}
    else{const html=fin(`${pic}<p>${E(sp.txt)}</p>`);card(head,sub,html,[["계속",back||G.closeCard,true]]);}});}
/* ── 가게, 자판기: 팩의 "shops":[{"id","name","emoji","at":PLACE,"when":COND,"sell":[["아이템id",값],..]}] → 그 건물 카드에 버튼 ── */
function shopCard(sh,back){const p=P();const html=`<div class="lg-shop">${sh.sell.map(([id,price],i)=>{const it=itemDef(id)||{n:id,d:""};return `<button type="button" data-buy="${i}" class="lg-buy"><b>${E(it.n)}</b>, ${Number(price).toLocaleString()}원<br><small>${E(it.d||"")}</small></button>`;}).join("")}</div>`;
  G.cardOpen(`${sh.emoji||"🛒"} ${sh.name}`,"관악페이 "+p.pay.toLocaleString()+"원",html);
  document.querySelectorAll("#card .lg-buy").forEach(btn=>btn.onclick=()=>{const [id,price]=sh.sell[+btn.dataset.buy];const need=window.Cheat&&Cheat.need?Cheat.need(price):price;
    if(p.pay<need){G.toast("관악페이가 모자라요");return;}p.pay-=price;if(giveItem(id))G.toast("아이템 획득: "+(itemDef(id)||{n:id}).n);snd("good");shopCard(sh,back);});
  G.act("가방",()=>{try{RPGX._.bagCard();}catch(e){}});G.act("돌아가기",back||G.closeCard,true);}
/* ── 회상 카드: 다 푼 이야기 한 장을 도감과 사진첩에 남긴다 ── */
function memory(l){const m=l.reward&&l.reward.memory;if(!m)return "";if(!S.mem)S.mem={};if(!S.memo)S.memo={};
  const rec={id:l.id,t:m.t||l.name,txt:m.txt||"",end:S.memo[l.id]||"",emoji:l.emoji||"📷",img:m.img||l.img||"",gt:G.dateOf?G.dateOf(G.dayIdx()):"",role:role()};
  S.mem[l.id]=rec;save();try{memAlbum(rec);}catch(e){}
  return `<div class="lg-mem">${artHTML(rec.img)}<b>${E(rec.emoji)} 회상 카드: ${E(rec.t)}</b><p>${E(rec.txt)}</p>${rec.end?`<p><i>${E(rec.end)}</i></p>`:""}<small>${E(rec.gt)}</small></div>`;}
function memAlbum(rec){if(QUIET||!window.Tour||!Tour.addAlbum)return;const tt=s=>{try{return window.I18N&&I18N.t?I18N.t(s):s;}catch(e){return s;}};
  const c=document.createElement("canvas");c.width=540;c.height=360;const x=c.getContext("2d");
  const g=x.createLinearGradient(0,0,0,360);g.addColorStop(0,"#2a2440");g.addColorStop(1,"#14202b");x.fillStyle=g;x.fillRect(0,0,540,360);
  x.fillStyle="#f6efe0";x.fillRect(18,18,504,324);x.fillStyle="#3b3350";x.font="44px system-ui";x.fillText(rec.emoji,36,80);
  x.font="bold 26px system-ui";x.fillText(tt(rec.t),96,72);x.font="18px system-ui";x.fillStyle="#4a4458";
  const wrap=(s,y)=>{let line="";for(const ch of String(s)){if(x.measureText(line+ch).width>460){x.fillText(line,40,y);y+=26;line=ch;}else line+=ch;}if(line){x.fillText(line,40,y);y+=26;}return y;};
  let y=wrap(tt(rec.txt),124);if(rec.end){x.fillStyle="#6b5f86";y=wrap(tt(rec.end),y+10);}
  x.fillStyle="#8a8296";x.font="14px system-ui";x.fillText(tt(rec.gt),40,322);
  Tour.addAlbum(c.toDataURL("image/jpeg",0.85),tt("회상 카드")+": "+tt(rec.t));}
function pickC(l,c){if(c.memo)S.memo[l.id]=c.memo;if(c.flag)for(const f of [].concat(c.flag))S.flags[f]=true;if(c.use)takeItem(c.use);return fx(c.fx);}
function needText(c){const t=[];const SKN={study:"공부",body:"몸",hand:"손재주",talk:"말솜씨",nav:"길눈"};
  if(c.skill)for(const k in c.skill)t.push(`${SKN[k]||k} 솜씨 Lv ${c.skill[k]}`);if(c.item)t.push(`${(itemDef(c.item)||{n:c.item}).n} 필요`);
  if(c.spec)t.push("전직 갈래: "+[].concat(c.spec).map(id=>{try{for(const r in Peak.SPECS){const s=Peak.SPECS[r].find(x=>x.id===id);if(s)return s.n;}}catch(_){}return id;}).join(", "));
  if(c.trait)t.push(trL("성격: ","Trait: ")+[].concat(c.trait).map(trInfo).join(trL(" 또는 "," or ")));if(c.wildwin)t.push(`몬스터 ${c.wildwin}번 이기기`);if(c.appts)t.push(`인연 약속 ${c.appts}번`);if(c.role)t.push("신분 필요");
  return t.join(", ")||whenText(c)||"조건";}
function syncQuest(){if(!G)return;const p=P();p.quests=p.quests.filter(q=>!(q.rpg&&q.kind==="legend"));
  for(const l of active().slice(0,2)){const sp=curStep(l);if(!sp)continue;const pl=place(sp.at);if(!pl)continue;
    p.quests.unshift({rpg:true,kind:"legend",type:"rpg",target:pl.b||{c:pl.c,top:G.hAt(pl.c[0],pl.c[1])-6,label:pl.label,point:true,r:pl.r},title:`${l.emoji||"🌙"} ${l.name} ${Number(S.step[l.id])+1}/${l.steps.length}: ${sp.title}`+(!waitOk(l,sp)?" (하루 지나고)":sp.when&&!cond(sp.when,l.id+":"+S.step[l.id])?" ("+whenText(sp.when)+")":""),from:{name:"전설",rel:0},done:false});}
  G.markSide&&G.markSide();}
function whenText(c){if(!c)return "";const t=[];if(c.h)t.push(`${c.h[0]}시~${c.h[1]}시`);if(c.night)t.push("밤에");if(c.night===false)t.push("낮에");if(c.rain)t.push("비 올 때");if(c.wd)t.push(c.wd.map(d=>"월화수목금토일"[d]).join("")+"요일");if(c.season)t.push({spring:"봄",summer:"여름",autumn:"가을",winter:"겨울"}[c.season]||c.season);if(c.cal)t.push("학사 일정 중");if(c.exam)t.push("시험 기간");if(c.weekend)t.push("주말");if(c.weekend===false)t.push("평일");if(c.alt)t.push(`해발 ${c.alt[0]}m 이상`);if(c.realh)t.push(`실제 시각 ${c.realh[0]}~${c.realh[1]}시`);if(c.real&&c.real.m)t.push(c.real.m.length===2?`실제 ${c.real.m[0]}~${c.real.m[1]}월`:`실제 ${c.real.m.join(", ")}월`);if(c.tour)t.push("여행 스탬프 필요");if(c.lcount)t.push(`전설 ${c.lcount}개 푼 뒤`);if(c.wildseen)t.push("그 몬스터를 만난 뒤");if(c.item)t.push(`${(itemDef(c.item)||{n:c.item}).n} 필요`);return t.join(", ");}

/* ── 전설 등급: 전설 3점, 목격 1점, 이스터에그 1점 → 등급 칭호 ── */
const RANKS=[[0,"소문만 들은 사람"],[3,"괴담 입문생"],[8,"관악 미스터리 동아리원"],[15,"도시전설 수집가"],[25,"관악의 이야기꾼"],[40,"걸어 다니는 관악 전설"],[60,"관악 그 자체"],[90,"관악 전설 편찬위원"],[130,"관악산 산신령(?)"]];
function points(){return Object.keys(S.done).length*3+new Set(Object.keys(S.seen).map(k=>k.split("@")[0])).size+Object.keys(S.eggs).length;}
function rank(){const p=points();let r=RANKS[0],nx=null;for(const x of RANKS){if(p>=x[0])r=x;else{nx=x;break;}}return {p,name:r[1],at:r[0],next:nx};}
function rankCheck(){const r=rank();if((S.rank||0)<r.at){S.rank=r.at;save();if(r.at>0){giveTitle(r.name);G.post("관악당봇",`누군가 전설 등급 '${r.name}'에 올랐습니다`);if(!window.Notify)snd("badge");}}}

/* ───────── 출몰 (밤의 미스터리) ───────── */
const AP=new Map();// id -> {mesh, def, pl}
// Both eyes are opaque and rotate together. Share one mesh template per silhouette.
const eyePairs=new Map();
function eyes(animal){
  if(!eyePairs.has(animal)){
    const T=THREE,r=animal ? .06 : .07,spacing=animal ? .10 : .16;
    const sphere=new T.SphereGeometry(r,6,6),geo=new T.BufferGeometry();
    for(const [name,attr] of Object.entries(sphere.attributes)){
      const src=attr.array,pair=new Float32Array(src.length*2);
      pair.set(src);pair.set(src,src.length);
      if(name==="position")for(let i=0;i<src.length;i+=3){pair[i]-=spacing;pair[i+src.length]+=spacing;}
      geo.setAttribute(name,new T.BufferAttribute(pair,attr.itemSize));
    }
    const vertices=sphere.attributes.position.count,idx=sphere.index.array;
    geo.setIndex([...idx,...idx.map(i=>i+vertices)]);
    eyePairs.set(animal,new T.Mesh(geo,new T.MeshBasicMaterial({color:animal?"#9dff7a":"#1b2733"})));
  }
  return eyePairs.get(animal).clone();
}
function mkLook(look){const g=new THREE.Group();const T=THREE;
  const mat=(c,o)=>new T.MeshBasicMaterial({color:c,transparent:true,opacity:o==null?0.6:o,depthWrite:false});
  if(look==="ghost"||look==="figure"){const body=new T.Mesh(new T.ConeGeometry(0.7,2.0,10,1,true),mat(look==="ghost"?"#e8f4ff":"#c9c3ff",0.5));body.position.y=1.2;g.add(body);
    const head=new T.Mesh(new T.SphereGeometry(0.45,12,10),mat("#f4fbff",0.6));head.position.y=2.35;g.add(head);
    const eye=eyes(false);eye.position.set(0,2.4,0.4);g.add(eye);}
  else if(look==="cat"||look==="dog"){const c=look==="cat"?"#f2c26b":"#d8cfc2";const b=new T.Mesh(new T.BoxGeometry(0.5,0.4,look==="cat"?0.9:1.2),mat(c,0.95));b.position.y=0.45;g.add(b);
    const h=new T.Mesh(new T.BoxGeometry(0.42,0.38,0.38),mat(c,0.95));h.position.set(0,0.75,look==="cat"?0.55:0.75);g.add(h);
    const eye=eyes(true);eye.position.set(0,0.8,look==="cat"?0.75:0.95);g.add(eye);}
  else{const c=look==="orb"?"#9ad7ff":"#fff1a8";const o=new T.Mesh(new T.SphereGeometry(0.35,12,10),mat(c,0.9));o.position.y=1.6;g.add(o);
    const halo=new T.Mesh(new T.SphereGeometry(0.9,12,10),mat(c,0.18));halo.position.y=1.6;g.add(halo);}
  return g;}
function dropApp({m,a}){
  AP.delete(a.id);
  m.removeFromParent();
  // Each body and label is private. Cloned eyes and Sprite geometry are shared.
  const pair=eyePairs.get(a.look==="cat"||a.look==="dog");
  for(const c of m.children){
    if(c.isSprite){
      window.Labels?.unregister?.("npc",c);
      c.material.map?.dispose();
      c.material.dispose();
    }else if(c.isMesh&&c.geometry!==pair?.geometry){
      c.geometry.dispose();
      c.material.dispose();
    }
  }
  m.clear();
}
/* scan=false인 프레임은 이미 나온 것만 움직인다(나타날지 판정은 0.25초마다, 성능) */
function apStep(now,scan){for(const a of L.apparitions){const seenK=a.once==="ever"?a.id:a.id+"@"+G.dayIdx();
    let o=AP.get(a.id);if(!scan&&!o)continue;const want=scan?(!S.seen[seenK]&&cond(a.when,a.id)):true;
    if(want&&!o){const pl=place(a.at);if(!pl)continue;const src=(pl.b&&Array.isArray(pl.door)?pl.door:pl.c)||(pl.b&&pl.b.c);if(!src||!isFinite(src[0]))continue;let x=src[0],z=src[1];const off=(hashS(a.id)%628)/100;x+=Math.cos(off)*(pl.b?4:3);z+=Math.sin(off)*(pl.b?4:3);
      if(G.buildingAt&&G.buildingAt(x,z,1)){const f=G.freeSpot(x,z,x+1,z);x=f[0];z=f[1];}
      const m=mkLook(a.look);m.position.set(x,G.hAt(x,z),z);m.userData.y0=m.position.y;
      if(pl.paving)window.Pungsan.onPaving([x,z],h=>{m.userData.y0=m.position.y=h;});
      if(a.label&&G.makeLabel){const t=G.makeLabel(a.label);t.scale.multiplyScalar(0.35);t.position.y=a.look==="cat"||a.look==="dog"?1.6:3.2;m.add(t);window.Labels&&Labels.register("npc",t);}
      G.scene.add(m);o={m,a,x,z};AP.set(a.id,o);}
    else if(!want&&o){dropApp(o);continue;}
    if(!o)continue;const m=o.m;m.position.y=m.userData.y0+(a.look==="cat"||a.look==="dog"?0:0.25+Math.sin(now/500+o.x)*0.25);
    m.rotation.y+=a.look==="ghost"?0.01:0.02;
    for(const ch of m.children)if(ch.material&&ch.material.transparent&&!ch.isSprite)ch.material.opacity=Math.max(0.12,(ch.userData.o0=ch.userData.o0||ch.material.opacity)*(0.75+Math.sin(now/300+o.z)*0.25));
    const p=P();if(!p.inside&&!p.riding&&Math.hypot(p.x-o.x,p.z-o.z)<4.5){S.seen[seenK]=Date.now();save();rankCheck();dropApp(o);
      show(q=>{const got=fx(a.fx,"미스터리");if(q)return;card(`${a.title||a.label||"???"}`,"밤의 미스터리",`<p>${E(a.txt)}</p>`+fxLine(got));});}}}

/* ───────── 이스터에그 ───────── */
let typed="";
addEventListener("keydown",e=>{if(!G||(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)))return;const k=e.key.toLowerCase();
  if(k==="l"&&!(G.SM&&G.SM.on)){ppOpen?close():open();return;}
  if(k.length===1){typed=(typed+k).slice(-24);for(const g of L.eggs)if(g.code&&!S.eggs[g.id]&&typed.endsWith(g.code.toLowerCase())&&(!g.at||atPlace(place(g.at)))&&cond(g.when,g.id))egg(g);}});
function egg(g){S.eggs[g.id]={t:Date.now()};save();rankCheck();const got=fx(g.fx||{xp:20},"이스터에그");
  const n=Object.keys(S.eggs).length;if(n===3)G.badge("egg3","숨은 그림 찾기");if(n===10)G.badge("egg10","관악 이스터에그 장인");if(n===20)G.badge("egg20","관악 숨은그림 박사");
  if(n===25){G.badge("egg25","이스터에그 사냥꾼");giveTitle("이스터에그 사냥꾼");}if(n===50){G.badge("egg50","관악의 숨은 그림 박사");giveTitle("숨은 그림 박사");}if(n===80){G.badge("egg80","관악의 모든 비밀");giveTitle("관악의 모든 비밀");}
  show(q=>{if(q)return;card("🥚 "+(g.name||"이스터에그"),"숨은 이야기 발견",`<p>${E(g.txt)}</p>`+fxLine(got));});}
let eggStay={id:null,t:0};
function eggStep(rdt){const p=P();for(const g of L.eggs){if(S.eggs[g.id]||g.code)continue;const pl=g.at?place(g.at):null;if(g.at&&!pl)continue;
    if((!pl||atPlace(pl))&&cond(g.when,g.id)){if(!g.stay){if(pl)egg(g);continue;}
      const moving=!!(G.keys&&(G.keys.w||G.keys.a||G.keys.s||G.keys.d||G.keys.arrowup||G.keys.arrowdown||G.keys.arrowleft||G.keys.arrowright))||(G.joy&&G.joy.on);
      if(eggStay.id!==g.id){eggStay={id:g.id,t:0};}if(!moving)eggStay.t+=rdt;else eggStay.t=0;if(eggStay.t>=g.stay){eggStay={id:null,t:0};egg(g);}return;}}
  eggStay={id:null,t:0};}

/* ───────── 사건 (rpg.js 사건 풀에 합류) ───────── */
let evInstalled=new Set();
function installEvents(){const R=window.RPG&&window.RPG._;if(!R||!R.EVENTS)return;
  for(const ev of L.events){const id="lg_"+ev.id;if(evInstalled.has(id))continue;evInstalled.add(id);
    R.EVENTS.push({id,t:ev.t,b:ev.b,roles:ev.roles,when:()=>cond(ev.when,id)&&(!ev.at||atPlace(place(ev.at),true)),
      ch:ev.ch.map(c=>[c.label,()=>{S.events[ev.id]=(S.events[ev.id]||0)+1;save();const outs=c.out||[{txt:c.txt||"",fx:c.fx}];
        let r=rr(),o=outs[outs.length-1];for(const x of outs){if(x.p==null){o=x;break;}if((r-=x.p)<0){o=x;break;}}
        const got=fx(o.fx,"사건");return (o.txt||"")+(got.length?" ("+got.join(", ")+")":"");}])});}}

/* ───────── 도감 (L) ─────────
   팩이 늘어도 찾기 쉽게: 검색창, 분류(cat), 팩 거르기, 팩별 진행률 탭. 검색어를 칠 땐 본문만 다시 그려 입력 포커스를 지킨다. */
let ppOpen=false,tab="legend",fq="",fcat="all",fpack="all";
function css(){if($("lg-css"))return;const s=document.createElement("style");s.id="lg-css";s.textContent=`
#lg-btn{border-color:#b9a4ff99}
#lg-pp{position:fixed;inset:0;z-index:8;background:#0b131bb8;display:grid;place-items:center;padding:12px}
#lg-pp .box{width:min(720px,100%);max-height:min(86vh,820px);overflow:auto;background:var(--panel,#1b2733f0);border:1px solid var(--line,#3a4b5c);border-radius:14px;padding:14px 16px;color:var(--ink,#f3ecd9);font-family:var(--body,system-ui)}
#lg-pp h2{font-family:var(--display,system-ui);font-weight:400;margin:0 0 4px;font-size:24px;color:#d9ccff}
#lg-pp .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#lg-pp .tabs button,#lg-pp .chips button{padding:5px 10px;border-radius:999px;border:1px solid var(--line,#3a4b5c);background:transparent;color:inherit;cursor:pointer}
#lg-pp .tabs button.on,#lg-pp .chips button.on{background:#b9a4ff33;border-color:#b9a4ff}
#lg-pp .chips{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0 8px}#lg-pp .chips button{font-size:12px;padding:3px 8px}
#lg-pp .find{display:flex;gap:6px;align-items:center;margin:2px 0 4px}
#lg-pp .find input{flex:1;min-width:0;box-sizing:border-box;padding:6px 10px;border-radius:999px;border:1px solid var(--line,#3a4b5c);background:#0f1a24;color:inherit;font:inherit;font-size:13px}
#lg-pp .compact-filters{display:none}
@media(max-width:680px),(max-height:500px){
  #lg-pp .chips{display:none}
  #lg-pp .compact-filters{display:flex;gap:6px;margin:6px 0}
  #lg-pp .compact-filters select{flex:1 1 0;min-width:0;max-width:100%;min-height:40px;border:1px solid var(--line,#3a4b5c);background:#0f1a24;color:inherit;padding:5px 7px;border-radius:9px;text-overflow:ellipsis;font:inherit;font-size:16px}
  #lg-pp .find input{font-size:16px}
}
#lg-pp .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}
#lg-pp .it{border:1px solid var(--line,#3a4b5c);border-radius:10px;padding:9px 10px;background:#0f1a24aa}
#lg-pp .it.done{border-color:#b9a4ffaa;background:#231f3daa}
#lg-pp .it b{display:block;margin-bottom:3px}
#lg-pp .it small{color:var(--muted,#a7b3bd);display:block;line-height:1.45;overflow-wrap:anywhere}
#lg-pp .it .pk{font-size:10.5px;opacity:.7;margin-top:4px}
#lg-pp .box{box-sizing:border-box}
#lg-pp .bar{height:6px;border-radius:9px;background:#ffffff18;overflow:hidden;margin:6px 0 2px}#lg-pp .bar i{display:block;height:100%;background:#b9a4ff}
#lg-pp .x{float:right}
#lg-pp .packrow{border:1px solid var(--line,#3a4b5c);border-radius:10px;padding:8px 10px;margin:6px 0;background:#0f1a24aa}
#lg-pp .packrow b{display:block}#lg-pp .packrow small{color:var(--muted,#a7b3bd);display:block;line-height:1.45}
#lg-pp .packrow button{margin-top:4px;font-size:12px;padding:3px 9px;border-radius:999px;border:1px solid var(--line,#3a4b5c);background:transparent;color:inherit;cursor:pointer}
.lg-card .lg-lore{border-left:3px solid #b9a4ff;padding:6px 10px;margin:8px 0;background:#b9a4ff14;border-radius:6px;line-height:1.55}
.lg-card .lg-src{font-size:12px;color:var(--muted,#a7b3bd)}
.lg-card .lg-mem,#lg-pp .lg-mem{border:1px solid #e8d9a8aa;background:#f6efe014;border-radius:10px;padding:8px 10px;margin:8px 0;line-height:1.5}
.lg-mem p{margin:4px 0}.lg-mem small{color:var(--muted,#a7b3bd)}
@media (max-width:520px){#lg-pp .grid{grid-template-columns:1fr}}`;document.head.appendChild(s);}
function trL(k,e){return (window.I18N&&I18N.L)?I18N.L(k,e):k;}
function navToLegend(id){const l=LG(id);if(!l)return;const sp=curStep(l)||l.steps[0];if(!sp)return;const pl=place(sp.at);if(!pl||!pl.c){G.toast((window.I18N&&I18N.L)?I18N.L("위치를 찾을 수 없어요","Could not find location"):"위치를 찾을 수 없어요");return;}
  close();const Q=window.QuestNav;if(Q&&Q.trackPoint){try{Q.trackPoint(pl.c[0],pl.c[1],`${l.emoji||"🌙"} ${sp.title}`,{inside:pl.b||undefined});}catch(_){}}
  G.toast(`🧭 ${pl.label||sp.title} (${Math.round(distTo(pl))}m)`);}
function waitForWhen(c){if(!c)return false;const tgt=c.h?c.h[0]:c.night===true?21:c.night===false?9:null;if(tgt==null)return false;
  const rest={...c};delete rest.h;delete rest.night;if(!cond(rest))return false;
  const h=hour();let dh=tgt-h;if(dh<=0)dh+=24;G.skipMinutes(Math.min(720,Math.ceil(dh*60)+5));return cond(c);}
function open(){if(!G)return;kick();css();let el=$("lg-pp");if(!el){el=document.createElement("div");el.id="lg-pp";document.body.appendChild(el);
    el.addEventListener("click",e=>{if(e.target===el)close();const nv=e.target.closest("[data-nav]");if(nv){navToLegend(nv.dataset.nav);return;}
      const t=e.target.closest("[data-tab]");if(t){tab=t.dataset.tab;render();return;}
      const c=e.target.closest("[data-cat]");if(c){fcat=c.dataset.cat;renderBody();return;}
      const k=e.target.closest("[data-pack]");if(k){fpack=k.dataset.pack;if(k.dataset.go){tab="legend";fcat="all";render();}else renderBody();return;}
      if(e.target.closest(".x"))close();});
    el.addEventListener("change",e=>{
      const key=e.target.dataset?.filter;
      if(key==="cat")fcat=e.target.value;
      else if(key==="pack")fpack=e.target.value;
      else return;
      renderBody();
    });
    el.addEventListener("input",e=>{if(e.target&&e.target.id==="lg-q"){fq=e.target.value.trim().toLowerCase();renderBody();}});}
  el.hidden=false;ppOpen=true;render();snd("open");}
function close(){const el=$("lg-pp");if(el)el.hidden=true;ppOpen=false;snd("close");}
const packName=id=>{const p=packs.find(x=>x.id===id);return p?(p.name||p.id):id;};
const seenAp=a=>Object.keys(S.seen).some(k=>k===a.id||k.indexOf(a.id+"@")===0);
// Search the same fields shown by each tab. Hidden names never enter the query.
function hit(...xs){
  if(!fq)return true;
  const lang=window.I18N;
  return xs.some(x=>{
    if(!x)return false;
    const raw=String(x);
    if(raw.toLowerCase().includes(fq))return true;
    return lang?.lang==="en"&&lang.t(raw).toLowerCase().includes(fq);
  });
}
const okPack=it=>fpack==="all"||it._pack===fpack;
const shortPack=id=>{const n=packName(id);const m=/(\d+)집/.exec(n);return m?m[1]+"집":id;};
function packStat(id){const ls=L.legends.filter(l=>l._pack===id),as=L.apparitions.filter(a=>a._pack===id),gs=L.eggs.filter(g=>g._pack===id);
  return {nl:ls.length,dl:ls.filter(l=>S.done[l.id]).length,na:as.length,da:as.filter(seenAp).length,ne:gs.length,de:gs.filter(g=>S.eggs[g.id]).length,nev:L.events.filter(e=>e._pack===id).length};}
// Both layouts use the same filters and stay in sync when the phone rotates.
function filters(withCat){
  const cats=[["all","분류 전체"],...[...new Set(L.legends.map(l=>l.cat||"전설"))].map(c=>[c,c])];
  const volumes=[["all","팩 전체"],...packs.map(p=>[p.id,p.name||p.id])];
  function menu(key,label,rows,value){
    return `<select aria-label="${label}" data-filter="${key}">${rows.map(([k,n])=>`<option value="${E(k)}"${value===k?" selected":""}>${E(n)}</option>`).join("")}</select>`;
  }
  return `<div class="find"><input id="lg-q" type="search" placeholder="검색: 장소, 소문, 이름 (예: 셔틀, 자하연, 오리)" value="${E(fq)}" aria-label="전설 검색"></div>
   <div class="compact-filters">${withCat?menu("cat","분류",cats,fcat):""}${menu("pack","팩",volumes,fpack)}</div>
   ${withCat?`<div class="chips" aria-label="분류">${cats.map(([k,n])=>`<button type="button" data-cat="${E(k)}" class="${fcat===k?"on":""}">${E(n)}</button>`).join("")}</div>`:""}
   <div class="chips" aria-label="팩">${volumes.map(([k,n])=>`<button type="button" data-pack="${E(k)}" class="${fpack===k?"on":""}" title="${E(n)}">${E(k==="all"?n:shortPack(k))}</button>`).join("")}</div>`;}
function bodyHTML(){let body="";const pk=it=>`<small class="pk">${E(packName(it._pack))}</small>`;
  if(tab==="legend"){const list=L.legends.filter(l=>okPack(l)&&(fcat==="all"||(l.cat||"전설")===fcat)&&hit(S.done[l.id]||S.step[l.id]!=null?l.name:"",l.teaser,l.cat,S.done[l.id]?l.lore:"",packName(l._pack)));
    const d=list.filter(l=>S.done[l.id]).length;
    body=`<p class="note" style="margin:2px 0 6px">${list.length}개 중 ${d}개 풀림</p><div class="grid">${list.map(l=>{const done=S.done[l.id],act=S.step[l.id]!=null;
      const step=!done&&act&&curStep(l);
      const detail=done?E(l.lore||l.teaser):step?`진행 중 ${Number(S.step[l.id])+1}/${l.steps.length}: ${E(step.title)}${step.when?` (${E(whenText(step.when))})`:""}`
        :act?E(stepUnavailable)
        :"소문: "+E(l.teaser||"")+(l.when&&whenText(l.when)?` <i>(${E(whenText(l.when))})</i>`:"");
      return `<div class="it ${done?"done":""}"><b>${E(l.emoji||"🌙")} ${done||act?E(l.name):"??? "+E(l.cat||"전설")}</b><small>${detail}</small>${step?`<button type="button" data-nav="${E(l.id)}" style="margin-top:5px;font-size:11.5px;padding:3px 8px;border-radius:999px;border:1px solid #b9a4ff88;background:#b9a4ff22;color:inherit;cursor:pointer">🧭 ${E(trL("길 안내","Guide me"))}</button>`:""}${done&&l.src?`<small style="margin-top:4px;opacity:.75"><span>근거: </span>${E(l.src)}</small>`:""}${pk(l)}</div>`;}).join("")||"<p class='note'>찾는 전설이 없어요.</p>"}</div>`;}
  else if(tab==="night"){const list=L.apparitions.filter(a=>okPack(a)&&hit(seenAp(a)?a.title||a.label:"",seenAp(a)?a.txt:"",a.hint,packName(a._pack)));
    body=`<div class="grid">${list.map(a=>{const seen=seenAp(a);return `<div class="it ${seen?"done":""}"><b>${seen?E(a.title||a.label):"??? 목격담"}</b><small>${seen?E(a.txt):E(a.hint||"어딘가에서 "+whenText(a.when)+" 무언가가 보인다는데...")}</small>${pk(a)}</div>`;}).join("")||"<p class='note'>찾는 목격담이 없어요.</p>"}</div>`;}
  else if(tab==="egg"){const list=L.eggs.filter(g=>okPack(g)&&hit(S.eggs[g.id]?g.name:"",S.eggs[g.id]?g.txt:"",g.hint,packName(g._pack)));
    body=`<div class="grid">${list.map(g=>{const f=S.eggs[g.id];return `<div class="it ${f?"done":""}"><b>${f?"🥚 "+E(g.name):"🥚 ???"}</b><small>${f?E(g.txt):"<span>힌트: </span>"+E(g.hint||"???")}</small>${pk(g)}</div>`;}).join("")||"<p class='note'>찾는 이스터에그가 없어요.</p>"}</div>`;}
  else if(tab==="mem"){const list=Object.values(S.mem||{}).filter(m=>hit(m.t,m.txt,m.end));
    body=list.length?`<div class="grid">${list.map(m=>`<div class="lg-mem">${artHTML(m.img)}<b>${E(m.emoji)} ${E(m.t)}</b><p>${E(m.txt)}</p>${m.end?`<p><i>${E(m.end)}</i></p>`:""}<small>${E(m.gt)}</small></div>`).join("")}</div>`:"<p class='note'>아직 회상 카드가 없어요. 신분마다 있는 '한 학기 이야기'나 마음에 남는 이야기를 끝까지 따라가 보세요.</p>";}
  else if(tab==="packs"){body=packs.filter(p=>hit(p.name,p.about,p.id)).map(p=>{const s=packStat(p.id),tot=s.nl+s.na+s.ne,got=s.dl+s.da+s.de;
      return `<div class="packrow"><b>${E(p.name||p.id)}</b><small>${E(p.about||"")}</small><div class="bar"><i style="width:${Math.round(100*got/Math.max(1,tot))}%"></i></div><small>전설 ${s.dl}/${s.nl}, 목격 ${s.da}/${s.na}, 이스터에그 ${s.de}/${s.ne}, 사건 ${s.nev}개</small><button type="button" data-pack="${E(p.id)}" data-go="1">이 팩 전설 보기</button></div>`;}).join("");}
  else if(tab==="today"){const ev=L.events.filter(e=>cond(e.when,"lg_"+e.id));const cand=L.legends.filter(l=>startable(l)||(!S.done[l.id]&&curStep(l)));
    cand.sort((a,b)=>(S.step[b.id]!=null)-(S.step[a.id]!=null)||distTo(place((curStep(a)||a.steps[0]).at))-distTo(place((curStep(b)||b.steps[0]).at)));
    body=`<p>지금 관악: ${E(G.dateOf(G.dayIdx()))} ${E(String(Math.floor(hour())).padStart(2,"0"))}시, ${E({spring:"봄",summer:"여름",autumn:"가을",winter:"겨울"}[season()])}${raining()?", 비":""}</p>
      <div class="grid">${cand.slice(0,10).map(l=>{const sp=curStep(l)||l.steps[0];const pl=place(sp.at);return `<div class="it"><b>${E(l.emoji||"🌙")} ${S.step[l.id]!=null?E(l.name):"??? "+E(l.cat||"전설")}</b><small>${E(sp.title)}, ${pl?E(pl.label)+" "+Math.round(distTo(pl))+"m":""}${sp.when?", "+E(whenText(sp.when)):""}</small>${pl?`<button type="button" data-nav="${E(l.id)}" style="margin-top:5px;font-size:11.5px;padding:3px 8px;border-radius:999px;border:1px solid #b9a4ff88;background:#b9a4ff22;color:inherit;cursor:pointer">🧭 ${E(trL("길 안내","Guide me"))}</button>`:""}</div>`;}).join("")||"<p class='note'>지금 시작할 수 있는 전설이 없어요. 밤이나 비 오는 날, 다른 계절에 다시 와 보세요.</p>"}</div>
      ${ev.length?`<p class="note">오늘 일어날 수 있는 사건 ${ev.length}개가 캠퍼스를 돌아다니다 보면 터져요.</p>`:""}`;}
  return body;}
function renderBody(){const b=$("lg-body");if(!b){render();return;}b.innerHTML=bodyHTML();const f=$("lg-filt");
  if(f){f.querySelectorAll("select[data-filter]").forEach(x=>{x.value=x.dataset.filter==="cat"?fcat:fpack;});
    f.querySelectorAll("[data-cat]").forEach(x=>x.classList.toggle("on",x.dataset.cat===fcat));f.querySelectorAll("[data-pack]").forEach(x=>x.classList.toggle("on",x.dataset.pack===fpack));}}
function render(){const el=$("lg-pp");if(!el)return;const nL=L.legends.length,dL=L.legends.filter(l=>S.done[l.id]).length,nE=L.eggs.length,dE=Object.keys(S.eggs).filter(k=>L.eggs.some(g=>g.id===k)).length;
  const nA=L.apparitions.length,dA=L.apparitions.filter(seenAp).length;const rk=rank();
  const showF=tab==="legend"||tab==="night"||tab==="egg"||tab==="packs";
  el.innerHTML=`<div class="box"><button type="button" class="x">닫기</button><h2>🌙 관악 전설 도감</h2>
    <small style="color:var(--muted)">걸어 다니다 소문 속 장소에 가면 전설이 시작돼요. 밤, 비, 계절, 학사 일정에 따라 다른 일이 일어나요. (L 키)</small>
    <div class="bar"><i style="width:${Math.round(100*(dL+dE+dA)/Math.max(1,nL+nE+nA))}%"></i></div>
    <p style="margin:6px 0 2px">등급: <b style="color:#d9ccff">${E(rk.name)}</b>, ${rk.p}점${rk.next?` (다음 「${E(rk.next[1])}」까지 ${rk.next[0]-rk.p}점)`:""}</p>
    <small>수집 ${Math.round(100*(dL+dE+dA)/Math.max(1,nL+nE+nA))}%, 전설 ${dL}/${nL}, 목격 ${dA}/${nA}, 이스터에그 ${dE}/${nE}, 팩 ${packs.length}개</small>
    <div class="tabs">${[["today","지금"],["legend","전설"],["night","밤의 목격담"],["egg","이스터에그"],["mem","회상"],["packs","팩별 진행"]].map(([k,n])=>`<button type="button" data-tab="${k}" class="${tab===k?"on":""}">${n}</button>`).join("")}</div>
    ${showF?`<div id="lg-filt">${tab==="packs"?`<div class="find"><input id="lg-q" type="search" placeholder="팩 검색" value="${E(fq)}" aria-label="팩 검색"></div>`:filters(tab==="legend")}</div>`:""}<div id="lg-body">${bodyHTML()}</div></div>`;
}
function addBtn(){const btns=document.querySelector("#hud .btns");if(!btns||$("lg-btn"))return !!$("lg-btn");css();const b=document.createElement("button");b.type="button";b.id="lg-btn";b.innerHTML="🌙 전설";b.title="관악 전설 도감 (L)";b.onclick=()=>open();btns.appendChild(b);return true;}

/* ───────── 고리 ───────── */
function afterAdd(){installEvents();syncQuest();if(ppOpen)render();}
let lastSync=0,lastHint=null,lastScan=0,scanAcc=0;
const MINE={
  init(g){G=g;setTimeout(later,1200);PC.clear();PCW=new WeakMap();initT=performance.now();if(!S.seed){S.seed=Math.floor(rr()*1e6);save();}const t=setInterval(()=>{if(addBtn())clearInterval(t);},400);if(loaded)afterAdd();return undefined;},
  frame(rdt0){if(!G||!loaded)return;const now=performance.now(),p=P();if(G.SM&&G.SM.on)return;
    // 전설 목록 훑기는 0.25초마다 한 번(매 프레임 전부 훑으면 무겁다). 머문 시간은 모아 둔 dt로 센다
    scanAcc+=rdt0;const scan=now-lastScan>=250;if(!scan){apStep(now,false);return;}lastScan=now;const rdt=scanAcc;scanAcc=0;
    // 발견: 첫 단계 장소에서 조건이 맞으면 시작
    const canBegin=now-initT>45000&&now-lastBegin>60000;
    if(!p.riding)for(const l of L.legends){if(S.step[l.id]==null){if(!canBegin||!startable(l))continue;const sp=l.steps[0];if(sp&&stepHere(l,sp,false)){begin(l);const cs=curStep(l);if(cs)runStep(l,cs);break;}continue;}
      const sp=curStep(l);if(!sp||S.done[l.id])continue;
      if(cool.get(l.id)>now||!stepHere(l,sp,false))continue;
      if(sp.stay){const k=l.id+":"+S.step[l.id];if(stayKey!==k){stayKey=k;stayT=0;}stayT+=rdt;if(stayT<sp.stay)continue;stayKey=null;}
      runStep(l,sp);break;}
    // 선택지 카드를 고르지 않고 닫은 경우 다시 걸 수 있게 풀어 준다
    if(pending.size&&cardHidden()){const R=window.RPG._&&window.RPG._.R;if(!R||!R.queue||!R.queue.length)for(const [id,t] of pending)if(now-t>2500){pending.delete(id);cool.set(id,now+20000);}}
    apStep(now,true);eggStep(rdt);
    if(now-lastSync>4000){lastSync=now;syncQuest();}},
  bcard(b){if(!G)return;for(const sh of L.shops){const pl=place(sh.at);if(pl&&pl.b===b&&cond(sh.when,sh.id))G.act(`${sh.emoji||"🛒"} ${sh.name}`,()=>shopCard(sh,()=>G.renderBuildingCard(b)),false);}
    for(const l of L.legends){let sp=curStep(l);const fresh=S.step[l.id]==null;if(fresh){if(!startable(l))continue;sp=l.steps[0];}
      if(!sp)continue;const pl=place(sp.at);if(!pl||pl.b!==b)continue;if(!fresh&&!waitOk(l,sp)){G.act(`🌙 ${sp.title} (하루 지나고 다시)`,()=>G.toast("오늘은 여기까지. 게임 날짜로 하루 지나고 다시 와 보자."),false);continue;}
      if(!cond(sp.when,l.id+":"+(S.step[l.id]||0))){
        const canWait=sp.when&&(sp.when.h||sp.when.night!==undefined);
        G.act(`🌙 ${fresh?"???":sp.title} (${whenText(sp.when)||"아직 아니다"})`,()=>{if(canWait&&waitForWhen(sp.when)){if(fresh)begin(l);const cs=curStep(l);if(cs)runStep(l,cs,()=>G.renderBuildingCard(b));return;}G.toast("지금은 아무 일도 없다... "+(whenText(sp.when)?whenText(sp.when)+" 다시 와 보자.":""));},false,"lg:"+l.id);continue;}
      G.act(fresh?`🌙 이상한 기척을 살핀다: ${sp.title}`:`🌙 ${sp.title}`,()=>{if(fresh)begin(l);const cs=curStep(l);if(cs)runStep(l,cs,()=>G.renderBuildingCard(b));},true,"lg:"+l.id);}
    return undefined;},
  hint(h){if(!G||h)return undefined;const p=P();if(p.inside||p.riding)return undefined;
    for(const o of AP.values()){const d=Math.hypot(p.x-o.x,p.z-o.z);if(d<45)return `👻 어딘가에서 서늘한 기운이... (${Math.round(d)}m)`;}
    for(const l of active()){const sp=curStep(l);const pl=place(sp.at);if(!pl)continue;const d=distTo(pl);
      if(sp.stay&&atPlace(pl)&&cond(sp.when,l.id))return `🌙 ${E(sp.title)}: 가만히 기다려 보자... ${Math.max(0,Math.ceil(sp.stay-(stayKey?stayT:0)))}초`;
      if(d<160)return `🌙 ${E(l.name)}: ${E(sp.title)} ${Math.round(d)}m${sp.when&&!cond(sp.when,l.id)?", "+E(whenText(sp.when)):""}`;}
    for(const g of L.eggs){if(S.eggs[g.id]||!g.stay||eggStay.id!==g.id)continue;return `🥚 무언가 일어날 것 같다... ${Math.max(0,Math.ceil(g.stay-eggStay.t))}초`;}
    return undefined;},
  minute(m){if(!G||!loaded)return;if(m%60===0)syncQuest();},
  chatter(near){if(!G||!loaded||rr()>0.22)return undefined;const pool=[];for(const c of L.chatter)if(cond(c.when,"chat"))pool.push(...c.lines);
    // 아직 못 푼 전설의 소문도 흘린다
    for(const l of L.legends)if(!S.done[l.id]&&l.teaser&&cond(l.when,l.id))pool.push(l.teaser);
    if(!pool.length)return undefined;G.say(pk(near),pk(pool));return true;}
};
const prev=Object.getOwnPropertyDescriptor(window,"RPG");let baseVal=window.RPG||{};
const getBase=()=>prev&&prev.get?prev.get():baseVal;
function compose(k){const b=getBase()[k];const mine=MINE[k];if(!mine)return b;
  return function(...a){let r;if(b){try{r=b(...a);}catch(e){console.warn("RPG "+k,e);}}
    if(k==="hint"){const h=r!==undefined?r:a[0];let r2;try{r2=mine(h);}catch(e){console.warn("Legends "+k,e);}return r2!==undefined?r2:r;}
    if(k==="chatter"&&r===true)return true;
    let r2;try{r2=mine(...a);}catch(e){console.warn("Legends "+k,e);}return r!==undefined?r:r2;};}
const px=new Proxy({},{get(t,k){return k in MINE?compose(k):getBase()[k];},set(t,k,v){getBase()[k]=v;return true;},has(t,k){return k in MINE||k in getBase();}});
try{Object.defineProperty(window,"RPG",{configurable:true,get(){return px;},set(v){if(prev&&prev.set)prev.set(v);else baseVal=v||{};}});}catch(e){window.RPG=px;}

/* 팩(legends/*.json 30여 개, 약 1MB)은 첫 화면에 필요 없어서 게임이 뜬 뒤 쉬는 틈에 받는다(부하 줄이기, tools/loadsize.js).
   도감을 열면 바로 받고, 혹시 init이 안 불려도 25초 뒤에는 받는다. 받기 전에는 loaded=false라 고리들이 그냥 쉰다 */
let kicked=false;
function kick(){if(kicked)return;kicked=true;loadPacks();}
function later(){if(window.requestIdleCallback)requestIdleCallback(kick,{timeout:5000});else setTimeout(kick,1500);}
setTimeout(kick,25000);
window.Legends={load:kick,get S(){return S;},rank,L,packs,add,open,close,render,cond,place,atPlace,season,packStat,whenText,
  filter(o){o=o||{};if(o.q!=null)fq=String(o.q).toLowerCase();if(o.cat)fcat=o.cat;if(o.pack)fpack=o.pack;if(o.tab)tab=o.tab;if(ppOpen)render();},
  start(id){const l=LG(id);if(l&&S.step[l.id]==null&&!S.done[l.id])begin(l);return !!l;},
  fire(id){const l=LG(id);if(!l)return false;if(S.step[id]==null)begin(l);const sp=curStep(l);if(!sp)return false;runStep(l,sp);return true;},
  egg(id){const g=L.eggs.find(x=>x.id===id);if(g&&!S.eggs[id])egg(g);},
  __fast(){initT=-1e9;lastBegin=-1e9;},get loaded(){return loaded;},get AP(){return AP;},syncQuest,
  reset(){S=S0();save();for(const o of AP.values())dropApp(o);syncQuest();}};
})();
