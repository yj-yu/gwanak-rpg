/* 표시, 편의 설정. 이름표를 숨길 때는 30번 레이어를 써서 원본의 visible과 분리한다.
   기존 게임 옵션은 해당 모듈의 값을 읽고 쓴다. window.UIOpt, window.Labels. */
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
  if(h){if(u.lbM==null)u.lbM=Ls.mask;if(Ls.mask!==HMASK)Ls.mask=HMASK;}else if(u.lbM!=null){Ls.mask=u.lbM;delete u.lbM;}}
function hideObj(o,h){try{if(o.traverse)o.traverse(x=>setL(x,h));else setL(o,h);}catch(_){}}
function kindOn(k){if(k==="building")return get("lbBuilding")!=="off";return get(OPTK[k])!==false;}
function register(kind,obj){if(!obj||!REG.has(kind))return obj;REG.get(kind).add(obj);hideObj(obj,!kindOn(kind));return obj;}
let bLast="on";
function bTick(){const G=window.__g;if(!G||!G.NAMED||!G.P)return;const m=get("lbBuilding");if(m==="on"&&bLast==="on")return;bLast=m;
  const nd=+get("lbNear")||150,r2=nd*nd,P=G.P;
  for(const b of G.NAMED){
    const s=b.labelS;if(!s)continue;
    const hide=m==="off"||(m==="near"&&(nd<0||(b.c[0]-P.x)**2+(b.c[1]-P.z)**2>r2));
    // 단일 이름표에는 자식 순회가 필요 없다. 나중에 교체되거나 자식이 붙은 경우도 반영한다.
    if(s.children?.length)hideObj(s,hide);else setL(s,hide);
  }
}
function applyKind(k){if(k==="building"){bTick();return;}const h=!kindOn(k);for(const o of REG.get(k))hideObj(o,h);}
setInterval(bTick,400);
// 떨어져 나간 글씨판(말풍선, 지난 팝업)은 레지스트리에서 뺀다(세 번 연속 부모가 없을 때)
setInterval(()=>{for(const set of REG.values())for(const o of set){if(o.parent){o.__lbD=0;continue;}o.__lbD=(o.__lbD||0)+1;if(o.__lbD>2)set.delete(o);}},12000);
// Only the player's private name sprite belongs to us. Title children share
// cached materials, and other sprites on the player may have separate owners.
function releaseMe(o){
  if(o.parent||!o.isSprite||!o.userData?.informationLabel||!REG.get("me").delete(o))return false;
  o.material.map?.dispose();
  o.material.dispose();
  return true;
}
window.Labels={KINDS,register,releaseMe,unregister:(kind,obj)=>REG.get(kind)?.delete(obj),on:kindOn,apply:k=>{for(const x of k?[k]:KINDS)applyKind(x);},count:k=>k==="building"?T(()=>__g.NAMED.length,0):(REG.get(k)||new Set()).size};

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
  open:()=>T(()=>{__ui.openSettings();jump("display");})};

/* 설정은 한 번만 만들고 원래 입력을 유지한다. 늦게 붙은 칸도 현재 선택을 따른다. */
const PAGES=[
  ["sound","volume",L("소리","Sound"),"Sound"],
  ["screen","monitor",L("화면","Graphics"),"Video"],
  ["display","target",L("표시","Display"),"HUD"],
  ["play","sliders",L("편의","Convenience"),"Play"],
  ["keys","keys",L("조작","Controls"),"Keys"]
];
const CSS=`
body.uo-cb{--rose:#e69f00;--teal:#56b4e9}
body.uo-cb .lo,body.uo-cb .dn,body.uo-cb .warn b{color:#e69f00!important}body.uo-cb .up{color:#56b4e9!important}
body.uo-noradio #radioTick{display:none!important}
${PAGES.map(([id])=>`#ui-set [data-page="${id}"]>section[data-pref]:not([data-pref="${id}"]){display:none}`).join("\n")}
#ui-set .uo-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr));gap:0 12px}
#ui-set .uo-sub{margin:10px 0 2px;font-size:12.5px;color:var(--amber)}
#ui-set .uo-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:4px 0}
#ui-set .uo-row>span:first-child{min-width:110px}
#ui-set .ui-seg{flex-wrap:wrap;max-width:100%}
#ui-set .ui-seg button{min-height:36px;flex:auto;padding:5px 9px}
#ui-set .uo-row button{white-space:normal;overflow-wrap:anywhere}
#ui-set [hidden]{display:none!important}`;
const chk=(k,t)=>`<label class="ui-chk"><input type="checkbox" data-uo="${k}"> ${t}</label>`;
const seg=(k,t,opts)=>`<div class="uo-row"><span>${t}</span><span class="ui-seg" role="group" aria-label="${t}" data-uos="${k}">${opts.map(([v,n])=>`<button type="button" data-v="${v}">${n}</button>`).join("")}</span></div>`;
const rng=(k,t,min,max,step,unit,id)=>`<label class="ui-sl"${id?` id="${id}"`:""}><span>${t}</span><input type="range" min="${min}" max="${max}" step="${step}" data-uor="${k}" data-unit="${unit}"><output></output></label>`;
function dispHTML(){return `<h3>${L("이름표와 알림","Labels and notifications")}</h3>
  ${seg("lbBuilding",L("건물 이름표","Building names"),[["on",L("켜기","On")],["near",L("가까울 때만","Nearby only")],["off",L("끄기","Off")]])}
  ${rng("lbNear",L("보이는 거리","Show within"),30,300,10,"m","uo-near")}
  <div class="uo-grid">${chk("lbLandmark",L("랜드마크, 정류장 글씨판","Landmark and stop signs"))}${chk("lbTour",L("명소 글씨판","Sight signs"))}${chk("lbDong",L("건물 벽 동 번호","Building numbers on walls"))}
  ${chk("lbNpc",L("NPC 이름표","NPC name tags"))}${chk("lbPlayer",L("다른 플레이어 이름표","Other players' name tags"))}${chk("lbMe",L("내 이름표","My name tag"))}
  ${chk("lbTitle",L("칭호 표시","Show titles"))}${chk("lbDamage",L("피해 숫자 팝업","Damage numbers"))}${chk("lbMarker",L("빛기둥, 퀘스트 표식","Light beams and quest markers"))}${chk("minimap",L("미니맵","Minimap"))}</div>
  <div class="uo-sub">${L("알림","Notifications")}</div>
  <div class="uo-grid">${chk("nQuest",L("퀘스트","Quests"))}${chk("nEvent",L("사건, 이벤트","Happenings and events"))}${chk("nSitcom",L("시트콤","Sitcom"))}${chk("nRadio",L("라디오 자막","Radio captions"))}${chk("nFriend",L("친구 접속","Friends coming online"))}</div>
  ${seg("sitcomFreq",L("시트콤 자동 장면","Sitcom scenes"),[["0",L("끄기","Off")],["0.5",L("가끔","Rarely")],["1",L("보통","Normal")],["2",L("자주","Often")]])}
  <p class="note">${L("끈 알림은 화면에 띄우지 않고 🔔 알림 센터에만 남아요.","Muted notifications skip the screen and only go to the 🔔 notification center.")} <button type="button" data-uoa="dispdef">${L("표시 기본값","Display defaults")}</button></p>`;}
function convHTML(){return `<h3>${L("플레이 편의","Gameplay")}</h3>
  <div class="uo-grid">${chk("autoPick",L("자동 줍기","Auto pickup"))}${chk("vib",L("진동 (휴대폰)","Vibration (phone)"))}${chk("fewConfirm",L("확인 창 줄이기 (싼 물건은 바로 사기)","Fewer confirmations (buy cheap items right away)"))}
  ${chk("colorSafe",L("색약 친화 색 (빨강, 초록 구분 강화)","Color-blind friendly colors (red and green)"))}</div>
  ${seg("autoRun",L("자동 이동 속도","Auto-move speed"),[["walk",L("걷기","Walk")],["run",L("뛰기","Run")]])}
  ${rng("camSens",L("카메라 감도","Camera sensitivity"),30,200,10,"%")}
  <div class="uo-grid">${chk("camInvX",L("카메라 좌우 반전","Invert camera left and right"))}${chk("camInvY",L("카메라 상하 반전","Invert camera up and down"))}</div>
  ${rng("camDist",L("카메라 거리","Camera distance"),8,220,1,"m")}
  ${seg("restMin",L("휴식 안내","Break reminders"),[["0",L("끄기","Off")],["30",L("30분","30 min")],["60",L("1시간","1 hour")],["90",L("1시간 반","90 min")],["120",L("2시간","2 hours")]])}
  <div class="uo-row"><button type="button" data-uoa="keys">⌨️ ${L("단축키 보기","Shortcuts")}</button><button type="button" data-uoa="scale">🔎 ${L("UI 크기, 글자 크기","UI and text size")}</button><button type="button" data-uoa="sound">🔊 ${L("음악, 효과음, 환경음","Music, effects, ambience")}</button></div>
  <div class="uo-row"><span>💾 ${L("저장 슬롯","Save slots")}</span><button type="button" data-uoa="save1">${L("슬롯 1에 저장","Save to slot 1")}</button><button type="button" data-uoa="save2">${L("슬롯 2에 저장","Save to slot 2")}</button><button type="button" data-uoa="save3">${L("슬롯 3에 저장","Save to slot 3")}</button><button type="button" data-uoa="saves">📂 ${L("저장, 불러오기","Save and load")}</button></div>`;}
function jump(tab){
  const b=$("ui-set")?.querySelector('.uo-nav [data-tab="'+tab+'"]');
  if(b){b.click();b.focus({preventScroll:true});}
}
function sync(root){
  root.querySelectorAll("[data-uo]").forEach(i=>{i.checked=val(i.dataset.uo)!==false;});
  root.querySelectorAll("[data-uos]").forEach(g=>{const v=String(val(g.dataset.uos));g.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));});
  root.querySelectorAll("[data-uor]").forEach(i=>{const k=i.dataset.uor;let v=val(k);if(k==="camSens")v=Math.round((+v||1)*100);if(k==="camDist"&&v==null)v=Math.round(T(()=>__g.camDist,65));i.value=v;i.nextElementSibling.textContent=i.value+(i.dataset.unit||"");});
  const nr=root.querySelector("#uo-near");if(nr)nr.hidden=get("lbBuilding")!=="near";}
function bind(root){
  root.addEventListener("change",e=>{const i=e.target;if(i.dataset&&i.dataset.uo){set(i.dataset.uo,i.checked);sync(root);}});
  root.addEventListener("input",e=>{const i=e.target;if(!i.dataset||!i.dataset.uor)return;const k=i.dataset.uor;i.nextElementSibling.textContent=i.value+(i.dataset.unit||"");set(k,k==="camSens"?i.value/100:+i.value);});
  root.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const g=b.closest("[data-uos]");
    if(g){const k=g.dataset.uos,v=b.dataset.v;set(k,/^-?[\d.]+$/.test(v)?+v:v);sync(root);return;}
    const a=b.dataset.uoa;if(!a)return;
    if(a==="dispdef"){for(const k in DEF)if(/^(lb|n[A-Z]|sitcom)/.test(k))set(k,DEF[k]);set("minimap",true);sync(root);}
    else if(a==="keys"){T(()=>__ui.closeSettings());T(()=>HUD.help());}
    else if(a==="scale")jump("screen");
    else if(a==="sound")jump("sound");
    else if(/^save\d$/.test(a)){const ok=T(()=>RPGSave.save(a.slice(4)),false);if(!ok&&(!window.RPGSave?.save||!window.__rpg?.started))T(()=>__g.toast(L("아직 저장할 게임이 없어요","Nothing to save yet")));}
    else if(a==="saves"){T(()=>__ui.closeSettings());T(()=>GameMenu.open("save"));}});}
function inject(){const s=$("ui-set");if(!s)return;if(s.__uo)return s.__uo();
  const body=s.querySelector(".ui-body");if(!body)return;
  const d=document.createElement("section");d.id="uo-disp";d.dataset.pref="display";d.innerHTML=dispHTML();
  const c=document.createElement("section");c.id="uo-conv";c.dataset.pref="play";c.innerHTML=convHTML();
  body.prepend(d,c);
  bind(d);bind(c);
  const nav=document.createElement("nav");nav.className="uo-nav hx-cats";nav.setAttribute("aria-label",L("설정 칸 바로가기","Jump to settings section"));
  function show(b){
    const id=b.dataset.tab;
    if(body.dataset.page===id)return;
    body.dataset.page=id;
    for(const t of nav.children)t.setAttribute("aria-pressed",String(b===t));
    body.scrollTop=0;
  }
  for(const [id,icon,name,en] of PAGES){
    const b=document.createElement("button");b.type="button";b.dataset.tab=id;b.title=name;
    b.innerHTML=window.UIRefine?.svg?.(icon)||"";
    const label=document.createElement("span");label.textContent=window.I18N?.lang==="en"?en:name;
    b.append(label);b.onclick=()=>show(b);nav.append(b);
  }
  nav.onkeydown=e=>{
    const delta=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;
    if(!delta)return;
    e.stopPropagation();e.preventDefault();
    const buttons=[...nav.children],n=buttons.length;
    const b=buttons[(buttons.indexOf(e.target)+delta+n)%n];show(b);b.focus();
  };
  body.before(nav);show(nav.firstElementChild);
  // 창을 열 때마다 다른 곳에서 바뀐 값(자동 줍기, 미니맵 등)을 다시 읽는다
  s.__uo=()=>{sync(d);sync(c);};s.__uo();}
function boot(){const st=document.createElement("style");st.id="uo-css";st.textContent=CSS;document.head.appendChild(st);
  apply("colorSafe");apply("nRadio");
  addEventListener("gwanak:settings",inject);inject();
  (function w(n){const G=window.__g;if(!(G&&G.P)){if(n<600)setTimeout(()=>w(n+1),300);return;}
    for(const s of G.STOPS||[])if(s.label)register("landmark",s.label);
    if(get("camDist")!=null)apply("camDist");bLast="";bTick();})(0);}
if(document.readyState==="loading")addEventListener("DOMContentLoaded",boot);else boot();
})();
