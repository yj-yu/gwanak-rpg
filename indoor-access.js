/* Campus interiors. Only the selected room's builder is fetched. Keep course
   registration, NPCs, meals and quest credit in the normal building card. */
(function(){
"use strict";
if(window.IndoorAccess||/[?&]rooms=0/.test(location.search))return;
const version=(/[?&]v=([a-z0-9]+)/i.exec(document.currentScript?.src||"")||[])[1];
const requests=new Map();
const L=(ko,en)=>{window.I18N?.L(ko,en);return window.I18N?.lang==="en"?en:ko;};
const entryNames=()=>({
  library:L("중앙도서관 열람실","Central Library reading room"),
  cafeteria:L("학생회관 식당","Student Center cafeteria"),
  lecture:L("강의실","Lecture hall"),
  gallery:L("전시 로비","Exhibition lobby"),
  science:L("과학 전시실","Science gallery"),
  social:L("휴게 라운지","Student lounge"),
  general:L("건물 로비","Entrance lobby")
});
function route(b){
  if(!b||b.collapsed||b.wingOf||b.shelterType||!(b.dong||b.inCampus&&b.name))return null;
  const d=String(b.dong||"");
  if(d==="62")return "library";
  if(d==="63")return "cafeteria";
  if(b.k==="art"||/박물관|미술관|전시관/.test(b.name))return "gallery";
  if(b.k==="library"||d==="62-1"||b.k==="dorm"||b.k==="club"||b.k==="food")return "social";
  if(d==="301"||b.k==="lecture"||window.__g?.LECT_AT?.has(b))return "lecture";
  return b.k==="lab"||/연구|과학/.test(b.name)?"science":"general";
}
function load(src){
  if(!requests.has(src))requests.set(src,new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src=src+(version?"?v="+version:"");
    script.onload=()=>resolve();
    script.onerror=()=>{script.remove();requests.delete(src);reject(Error(src));};
    document.head.appendChild(script);
  }));
  return requests.get(src);
}
async function prepare(b){
  const kind=route(b);if(!kind)throw Error("No room for building");
  if(!window.Rooms)await load("rooms.js");
  if(!Rooms||Rooms.off)throw Error("Missing room engine");
  const dedicated=kind==="library"||kind==="cafeteria";
  const src="room-"+(dedicated||kind==="lecture"?kind:"atrium")+".js";
  await load(src);
  if(dedicated)return Rooms.defs[kind==="library"?"gw-library":"gw-dining"];
  const d=String(b.dong||""),name=(window.I18N?.lang==="en"&&b.en)||b.label||b.name;
  const def=(kind==="lecture"?window.LectureRoom:window.AtriumRoom).create(d,name,kind);
  def.id="gw-"+kind+"-"+(d||b.i);
  return def;
}
let token=0;
async function visit(b,atDoor,button){
  const g=window.__g;
  if(!g||window.__indoor||!route(b))return false;
  const job=++token,label=button?.textContent;
  if(button){button.disabled=true;button.textContent=L("실내 준비 중…","Opening room…");}
  try{
    const def=await prepare(b),card=document.getElementById("card");
    if(job!==token||window.__indoor||b.collapsed||atDoor&&g.P.inside!==b||
       button&&(!button.isConnected||card?.hidden))return false;
    if(!def||!Rooms.visit(def,atDoor?b:null))throw Error("Unable to open room");
    if(card&&(button||atDoor))card.hidden=true;
    return true;
  }catch(e){
    console.warn("[rooms] enter",e);
    g.toast(L("실내를 불러오지 못했어요. 다시 눌러 주세요.","Could not load this room. Tap to retry."));
    return false;
  }finally{if(button){button.disabled=false;button.textContent=label;}}
}
function offer(b,act){
  const k=route(b);if(!k)return;
  const label=L("3D 둘러보기","Explore in 3D")+"  "+entryNames()[k];
  const btn=act(label,()=>visit(b,true,btn),true,"indoor-visit");
}
function picks(g){
  const labels=entryNames();
  for(const id of ["62","63","301","151","138","62-1","60"]){
    const b=g?.BYDONG.get(id),k=route(b);if(!k)continue;
    const name=L("{s}동","Bldg {s}").replace("{s}",id)+"  "+labels[k];
    const btn=g.act(name,()=>visit(b,false,btn),id==="62","indoor-"+id);
  }
}
// Capture movement before campus shortcuts, including the keyup after holding a key.
function indoorKey(e){
  if(!window.Rooms?.isOpen()||e.metaKey||e.ctrlKey||e.altKey)return;
  e.stopImmediatePropagation();
  if(e.key==="Enter"||e.code==="Space"&&e.target?.tagName==="BUTTON")return;
  Rooms.input(e);
}
addEventListener("keydown",indoorKey,true);addEventListener("keyup",indoorKey,true);
window.IndoorAccess={route,prepare,offer,picks,visit};
// Share a room without selecting a role, switching save slots or teleporting.
const preview=new URLSearchParams(location.search).get("interior");
if(preview&&/^\d{1,4}(?:-\d{1,3})?$/.test(preview)){
  addEventListener("DOMContentLoaded",()=>window.PlayKit?.ready(g=>{
    const b=g.BYDONG.get(preview);
    if(!route(b))return;
    const open=()=>{
      if(token||window.__indoor)return;
      const loader=document.getElementById("loading");
      if(loader&&!loader.hidden){setTimeout(open,200);return;}
      visit(b,false,null);
    };
    open();
  }),{once:true});
}
})();
