/* 표시, 편의 옵션 (ui-options.js) — window.UIOpt, window.Labels
   사용자 "건물 표기 끄는 옵션도 넣자. 편의 옵션들도 할 수 있게 하고" (2026-11-29).
   - 공통 이름표 레지스트리: 머리 위 글씨판, 표식을 만드는 곳에서 한 줄 `window.Labels&&Labels.register(kind,obj)`.
     종류: building(건물 이름표, G.NAMED[].labelS는 여기서 직접 본다), landmark(랜드마크, 체육시설, 정류장, 등산로 글씨판), tour(명소 글씨판),
     dong(건물 벽 동 번호), npc, player(다른 플레이어), me(내 이름표), damage(피해 숫자), marker(빛기둥, 퀘스트 표식).
     끄기는 visible을 건드리지 않고 three.js 레이어(30번)로 옮긴다. 원래 모듈이 매 프레임 visible을 바꿔도 서로 싸우지 않고, 켜면 원래 레이어로 돌아온다.
   - 설정 창(#ui-set)에 '표시', '편의' 칸과 위쪽 칸 바로가기 줄을 붙인다. 알림 종류별 켜기는 ui-notify.js push가 UIOpt.noteOff를 묻는다.
   - 저장: localStorage "gwanak.uiopt.v1"(try/catch) + RPGSave.register("uiopt"). 다른 모듈이 가진 설정(자동 줍기 Items.S.auto,
     자동 이동 QuestNav.settings.run, 미니맵 Panels, 흔들림 __uiLayout)은 그 모듈 값을 그대로 읽고 쓴다.
   - 이 파일은 index.html 앞쪽(i18n.js 다음)에서 읽혀 다른 모듈보다 먼저 Labels가 있다. 화면 쪽은 __g가 생긴 뒤에 붙는다.
   API: UIOpt = {get(k), set(k,v), on(fn), DEF, camK(), sitcomRate(), noteOff(type,text), restMs(), open()}
        Labels = {register(kind,obj), on(kind), apply(kind?), count(kind), KINDS} */
(function(){
"use strict";
if(window.UIOpt)return;
const $=id=>document.getElementById(id);
const T=(f,d)=>{try{const v=f();return v===undefined||v===null?d:v;}catch(_){return d;}};
function L(ko,en){try{if(window.I18N&&I18N.L)I18N.L(ko,en);}catch(_){}return ko;}
const KEY="gwanak.uiopt.v1";
const DEF={lbBuilding:"on",lbNear:150,lbLandmark:true,lbTour:true,lbDong:true,lbNpc:true,lbPlayer:true,lbMe:true,lbTitle:true,lbDamage:true,lbMarker:true,
  nQuest:true,nEvent:true,nSitcom:true,nRadio:true,nFriend:true,sitcomFreq:1,
  camSens:1,camInvX:false,camInvY:false,camDist:null,colorSafe:false,restMin:60,vib:true,fewConfirm:false};
let S=Object.assign({},DEF);
try{const o=JSON.parse(localStorage.getItem(KEY)||"null");if(o&&typeof o==="object")for(const k in DEF)if(k in o)S[k]=o[k];}catch(_){}
let sT=0;const save=()=>{clearTimeout(sT);sT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch(_){}},300);};
const subs=[];
function get(k){return k in S?S[k]:DEF[k];}
function set(k,v){if(EXT[k]){try{EXT[k].set(v);}catch(_){}fire(k,v);return;}if(!(k in DEF))return;S[k]=v;save();apply(k);fire(k,v);}
function fire(k,v){for(const f of subs)try{f(k,v);}catch(_){}}
(function reg(n){if(window.RPGSave&&RPGSave.register){try{RPGSave.register("uiopt",{collect:()=>Object.assign({},S),apply:v=>{if(!v||typeof v!=="object")return;for(const k in DEF)if(k in v)S[k]=v[k];save();for(const k in DEF)apply(k);}});}catch(_){}return;}if(n<240)setTimeout(()=>reg(n+1),500);})(0);

/* ───────── 이름표 레지스트리 ───────── */
const KINDS=["building","landmark","tour","dong","npc","player","me","damage","marker"];
const OPTK={building:"lbBuilding",landmark:"lbLandmark",tour:"lbTour",dong:"lbDong",npc:"lbNpc",player:"lbPlayer",me:"lbMe",damage:"lbDamage",marker:"lbMarker"};
const REG=new Map(KINDS.map(k=>[k,new Set()]));
const HID=30,HMASK=(1<<HID)>>>0;
function setL(x,h){const Ls=x&&x.layers;if(!Ls)return;const u=x.userData||(x.userData={});
  if(h){if(u.lbM==null)u.lbM=Ls.mask;Ls.mask=HMASK;}else if(u.lbM!=null){Ls.mask=u.lbM;delete u.lbM;}}
function hideObj(o,h){try{if(o.traverse)o.traverse(x=>setL(x,h));else setL(o,h);}catch(_){}}
function kindOn(k){if(k==="building")return get("lbBuilding")!=="off";return get(OPTK[k])!==false;}
function register(kind,obj){if(!obj||!REG.has(kind))return obj;REG.get(kind).add(obj);hideObj(obj,!kindOn(kind));return obj;}
let bLast="on";
function bTick(){const G=window.__g;if(!G||!G.NAMED||!G.P)return;const m=get("lbBuilding");if(m==="on"&&bLast==="on")return;bLast=m;
  const nd=+get("lbNear")||150;for(const b of G.NAMED){const s=b.labelS;if(!s)continue;hideObj(s,m==="off"||(m==="near"&&Math.hypot(b.c[0]-G.P.x,b.c[1]-G.P.z)>nd));}}
function applyKind(k){if(k==="building"){bTick();return;}const h=!kindOn(k);for(const o of REG.get(k))hideObj(o,h);}
setInterval(bTick,400);
// 떨어져 나간 글씨판(말풍선, 지난 팝업)은 레지스트리에서 뺀다(세 번 연속 부모가 없을 때)
setInterval(()=>{for(const set of REG.values())for(const o of set){if(o.parent){o.__lbD=0;continue;}o.__lbD=(o.__lbD||0)+1;if(o.__lbD>2)set.delete(o);}},12000);
window.Labels={KINDS,register,unregister:(kind,obj)=>REG.get(kind)?.delete(obj),on:kindOn,apply:k=>{for(const x of k?[k]:KINDS)applyKind(x);},count:k=>k==="building"?T(()=>__g.NAMED.length,0):(REG.get(k)||new Set()).size};

/* ───────── 다른 모듈 값을 그대로 쓰는 항목 ───────── */
const EXT={
  autoPick:{get:()=>T(()=>!!Items.S.auto,true),set:v=>{Items.S.auto=!!v;}},
  autoRun:{get:()=>T(()=>QuestNav.settings.run,true)?"run":"walk",set:v=>{T(()=>QuestNav.set("run",v==="run"));}},
  minimap:{get:()=>T(()=>!Panels.list().find(p=>p.id==="mini").closed,true),set:v=>{const p=T(()=>Panels.get("mini"),null);if(p)v?p.open():p.close();}},
  calm:{get:()=>T(()=>!!__uiLayout.state.calm,false),set:v=>{T(()=>__uiLayout.setA11y({calm:!!v}));const c=$("ui-calm");if(c)c.checked=!!v;}}};
const val=k=>EXT[k]?EXT[k].get():get(k);

/* ───────── 적용 ───────── */
function apply(k){const B=document.body;
  const kind=KINDS.find(x=>OPTK[x]===k);if(kind)applyKind(kind);if(k==="lbNear"){bLast="";bTick();}
  if(k==="lbTitle"){T(()=>RPGX._story.setTag());}
  if(!B)return;
  if(k==="colorSafe")B.classList.toggle("uo-cb",!!get("colorSafe"));
  if(k==="nRadio")B.classList.toggle("uo-noradio",get("nRadio")===false);
  if(k==="camDist"&&get("camDist")!=null){const G=window.__g;if(G)try{G.camDist=+get("camDist");}catch(_){}}}
// 진동: 끄면 navigator.vibrate가 아무것도 안 한다
try{if(navigator.vibrate){const ov=navigator.vibrate.bind(navigator);navigator.vibrate=function(p){return get("vib")===false?false:ov(p);};}}catch(_){}

const NOTE_FRIEND=/접속|is online|님 접속/;
window.UIOpt={DEF,get:k=>val(k),set,on:f=>{if(typeof f==="function")subs.push(f);},
  camK:()=>{const s=Math.max(0.2,Math.min(3,+get("camSens")||1));return [s*(get("camInvX")?-1:1),s*(get("camInvY")?-1:1)];},
  sitcomRate:()=>get("nSitcom")===false?0:Math.max(0,+get("sitcomFreq")||0),
  restMs:()=>{const m=+get("restMin");return m>0?m*60e3:0;},
  titleOn:()=>get("lbTitle")!==false,
  noteOff:(type,text)=>{text=String(text||"");
    if(get("nFriend")===false&&type==="social"&&NOTE_FRIEND.test(text))return true;
    if(get("nQuest")===false&&type==="quest")return true;
    if(get("nEvent")===false&&type==="event")return true;
    if(get("nSitcom")===false&&/시트콤|시끌|Sitcom/.test(text))return true;
    return false;},
  open:()=>{T(()=>__ui.openSettings());setTimeout(()=>{const s=$("uo-disp");if(s)s.scrollIntoView({block:"start"});},60);}};

/* ───────── 설정 창 ───────── */
const CSS=`
body.uo-cb{--rose:#e69f00;--teal:#56b4e9}
body.uo-cb .lo,body.uo-cb .dn,body.uo-cb .warn b{color:#e69f00!important}body.uo-cb .up{color:#56b4e9!important}
body.uo-noradio #radioTick{display:none!important}
#ui-set .uo-nav{display:flex;flex-wrap:wrap;gap:4px;position:sticky;top:-2px;z-index:2;background:#1b2733f2;padding:4px 0 6px;margin:-4px 0 0}
#ui-set .uo-nav button{min-height:32px;padding:0 11px;border-radius:999px;font-size:12.5px}
#ui-set .uo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:0 12px}
#ui-set .uo-sub{margin:10px 0 2px;font-size:12.5px;color:var(--amber)}
#ui-set .uo-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}
#ui-set .uo-row>span:first-child{min-width:110px}
#ui-set .ui-seg button{min-height:32px}
#ui-set [hidden]{display:none!important}`;
const chk=(k,t)=>`<label class="ui-chk"><input type="checkbox" data-uo="${k}"> ${t}</label>`;
const seg=(k,t,opts)=>`<div class="uo-row"><span>${t}</span><span class="ui-seg" role="group" aria-label="${t}" data-uos="${k}">${opts.map(([v,n])=>`<button type="button" data-v="${v}">${n}</button>`).join("")}</span></div>`;
const rng=(k,t,min,max,step,unit,id)=>`<label class="ui-sl"${id?` id="${id}"`:""}><span>${t}</span><input type="range" min="${min}" max="${max}" step="${step}" data-uor="${k}" data-unit="${unit}"><output></output></label>`;
function dispHTML(){return `<h3>${L("표시","Display")}</h3>
  ${seg("lbBuilding",L("건물 이름표","Building names"),[["on",L("켜기","On")],["near",L("가까울 때만","Nearby only")],["off",L("끄기","Off")]])}
  ${rng("lbNear",L("보이는 거리","Show within"),30,300,10,"m","uo-near")}
  <div class="uo-grid">${chk("lbLandmark",L("랜드마크, 정류장 글씨판","Landmark and stop signs"))}${chk("lbTour",L("명소 글씨판","Sight signs"))}${chk("lbDong",L("건물 벽 동 번호","Building numbers on walls"))}
  ${chk("lbNpc",L("NPC 이름표","NPC name tags"))}${chk("lbPlayer",L("다른 플레이어 이름표","Other players' name tags"))}${chk("lbMe",L("내 이름표","My name tag"))}
  ${chk("lbTitle",L("칭호 표시","Show titles"))}${chk("lbDamage",L("피해 숫자 팝업","Damage numbers"))}${chk("lbMarker",L("빛기둥, 퀘스트 표식","Light beams and quest markers"))}${chk("minimap",L("미니맵","Minimap"))}</div>
  <div class="uo-sub">${L("알림","Notifications")}</div>
  <div class="uo-grid">${chk("nQuest",L("퀘스트","Quests"))}${chk("nEvent",L("사건, 이벤트","Happenings and events"))}${chk("nSitcom",L("시트콤","Sitcom"))}${chk("nRadio",L("라디오 자막","Radio captions"))}${chk("nFriend",L("친구 접속","Friends coming online"))}</div>
  ${seg("sitcomFreq",L("시트콤 자동 장면","Sitcom scenes"),[["0",L("끄기","Off")],["0.5",L("가끔","Rarely")],["1",L("보통","Normal")],["2",L("자주","Often")]])}
  <p class="note">${L("끈 알림은 화면에 띄우지 않고 🔔 알림 센터에만 남아요.","Muted notifications skip the screen and only go to the 🔔 notification center.")} <button type="button" data-uoa="dispdef">${L("표시 기본값","Display defaults")}</button></p>`;}
function convHTML(){return `<h3>${L("편의","Convenience")}</h3>
  <div class="uo-grid">${chk("autoPick",L("자동 줍기","Auto pickup"))}${chk("vib",L("진동 (휴대폰)","Vibration (phone)"))}${chk("fewConfirm",L("확인 창 줄이기 (싼 물건은 바로 사기)","Fewer confirmations (buy cheap items right away)"))}
  ${chk("colorSafe",L("색약 친화 색 (빨강, 초록 구분 강화)","Color-blind friendly colors (red and green)"))}${chk("calm",L("흔들림, 번쩍임 줄이기","Reduce shake and flashing"))}</div>
  ${seg("autoRun",L("자동 이동 속도","Auto-move speed"),[["walk",L("걷기","Walk")],["run",L("뛰기","Run")]])}
  ${rng("camSens",L("카메라 감도","Camera sensitivity"),30,200,10,"%")}
  <div class="uo-grid">${chk("camInvX",L("카메라 좌우 반전","Invert camera left and right"))}${chk("camInvY",L("카메라 상하 반전","Invert camera up and down"))}</div>
  ${rng("camDist",L("카메라 거리","Camera distance"),8,220,1,"m")}
  ${seg("restMin",L("휴식 안내","Break reminders"),[["0",L("끄기","Off")],["30",L("30분","30 min")],["60",L("1시간","1 hour")],["90",L("1시간 반","90 min")],["120",L("2시간","2 hours")]])}
  <div class="uo-row"><button type="button" data-uoa="keys">⌨️ ${L("단축키 보기","Shortcuts")}</button><button type="button" data-uoa="scale">🔎 ${L("UI 크기, 글자 크기","UI and text size")}</button><button type="button" data-uoa="sound">🔊 ${L("음악, 효과음, 환경음","Music, effects, ambience")}</button></div>
  <div class="uo-row"><span>💾 ${L("저장 슬롯","Save slots")}</span><button type="button" data-uoa="save1">${L("슬롯 1에 저장","Save to slot 1")}</button><button type="button" data-uoa="save2">${L("슬롯 2에 저장","Save to slot 2")}</button><button type="button" data-uoa="save3">${L("슬롯 3에 저장","Save to slot 3")}</button><button type="button" data-uoa="saves">📂 ${L("저장, 불러오기","Save and load")}</button></div>`;}
function secOf(body,sel){const el=body.querySelector(sel);return el?el.closest("section"):null;}
function sync(root){
  root.querySelectorAll("[data-uo]").forEach(i=>{i.checked=val(i.dataset.uo)!==false;});
  root.querySelectorAll("[data-uos]").forEach(g=>{const v=String(val(g.dataset.uos));g.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));});
  root.querySelectorAll("[data-uor]").forEach(i=>{const k=i.dataset.uor;let v=val(k);if(k==="camSens")v=Math.round((+v||1)*100);if(k==="camDist"&&v==null)v=Math.round(T(()=>__g.camDist,65));i.value=v;i.nextElementSibling.textContent=i.value+(i.dataset.unit||"");});
  const nr=root.querySelector("#uo-near");if(nr)nr.hidden=get("lbBuilding")!=="near";}
function bind(root){
  root.addEventListener("change",e=>{const i=e.target;if(i.dataset&&i.dataset.uo){set(i.dataset.uo,i.checked);sync(root);}});
  root.addEventListener("input",e=>{const i=e.target;if(!i.dataset||!i.dataset.uor)return;const k=i.dataset.uor;i.nextElementSibling.textContent=i.value+(i.dataset.unit||"");set(k,k==="camSens"?i.value/100:+i.value);});
  root.addEventListener("keydown",e=>{if(e.target.matches&&e.target.matches("input"))e.stopPropagation();});
  root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const g=b.closest("[data-uos]");
    if(g){const k=g.dataset.uos,v=b.dataset.v;set(k,/^-?[\d.]+$/.test(v)?+v:v);sync(root);return;}
    const a=b.dataset.uoa;if(!a)return;const body=root.closest(".ui-body")||root;
    if(a==="dispdef"){for(const k in DEF)if(/^(lb|n[A-Z]|sitcom)/.test(k))set(k,DEF[k]);set("minimap",true);sync(root);}
    else if(a==="keys"){T(()=>__ui.closeSettings());T(()=>HUD.help());}
    else if(a==="scale"){const s=secOf(body,'input[data-k="ui"]');s&&s.scrollIntoView({block:"start"});}
    else if(a==="sound"){const s=secOf(body,"#ui-musNow");s&&s.scrollIntoView({block:"start"});}
    else if(/^save\d$/.test(a)){const ok=T(()=>RPGSave.save(a.slice(4)),false);if(!ok&&(!window.RPGSave?.save||!window.__rpg?.started))T(()=>__g.toast(L("아직 저장할 게임이 없어요","Nothing to save yet")));}
    else if(a==="saves"){T(()=>__ui.closeSettings());T(()=>GameMenu.open("save"));}});}
function inject(){const s=$("ui-set");if(!s||s.__uo)return;const body=s.querySelector(".ui-body");if(!body)return;s.__uo=1;
  const d=document.createElement("section");d.id="uo-disp";d.innerHTML=dispHTML();
  const c=document.createElement("section");c.id="uo-conv";c.innerHTML=convHTML();
  const snd=secOf(body,"#ui-musNow");const after=snd?snd.nextSibling:body.firstChild;body.insertBefore(d,after);body.insertBefore(c,d.nextSibling);
  bind(d);bind(c);
  const nav=document.createElement("nav");nav.className="uo-nav";nav.setAttribute("aria-label",L("설정 칸 바로가기","Jump to settings section"));
  const jumps=[["🔊",L("소리","Sound"),()=>secOf(body,"#ui-musNow")],["👁",L("표시","Display"),()=>d],["🧰",L("편의","Convenience"),()=>c],["🖥",L("화면","Graphics"),()=>secOf(body,"#ui-gfx-seg")],["⌨️",L("조작","Controls"),()=>secOf(body,".ui-keys")]];
  for(const [i,n,f] of jumps){const b=document.createElement("button");b.type="button";b.textContent=i+" "+n;b.onclick=()=>{const el=f();if(el)el.scrollIntoView({block:"start",behavior:document.body.classList.contains("ui-calm")?"auto":"smooth"});};nav.appendChild(b);}
  body.prepend(nav);
  // 창을 열 때마다 다른 곳에서 바뀐 값(자동 줍기, 미니맵 등)을 다시 읽는다
  new MutationObserver(()=>{if(!s.hidden){sync(d);sync(c);}}).observe(s,{attributes:true,attributeFilter:["hidden"]});sync(d);sync(c);}
function boot(){const st=document.createElement("style");st.id="uo-css";st.textContent=CSS;document.head.appendChild(st);
  apply("colorSafe");apply("nRadio");
  new MutationObserver(inject).observe(document.body,{childList:true});inject();
  (function w(n){const G=window.__g;if(!(G&&G.P)){if(n<600)setTimeout(()=>w(n+1),300);return;}
    for(const s of G.STOPS||[])if(s.label)register("landmark",s.label);
    if(get("camDist")!=null)apply("camDist");bLast="";bTick();})(0);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
})();
