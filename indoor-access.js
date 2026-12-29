/* Campus interiors. Only the selected room's builder is fetched. Keep course
   registration, NPCs, meals and quest credit in the normal building card. */
(function(){
"use strict";
if(window.IndoorAccess||/[?&]rooms=0/.test(location.search))return;
const version=(/[?&]v=([a-z0-9]+)/i.exec(document.currentScript?.src||"")||[])[1];
const requests=new Map();
const L=(ko,en)=>{window.I18N?.L(ko,en);return window.I18N?.lang==="en"?en:ko;};
const entryNames=()=>({
  agorium:L("아고리움 1층 사랑채","Agorium 1F Sarangchae"),
  dain:L("아고리움 지하 1층 다인홀","Agorium B1 Dain Hall"),
  broadcast:L("IBK커뮤니케이션센터 방송영상스튜디오","IBK Communication Center Broadcast Studio"),
  tank:L("선형수조실험동 예인수조","Towing Tank"),
  pharmacy:L("약학박물관 1층 가산약학역사실","Pharmacy Museum 1F Gasan History Gallery"),
  exchange:L("약학박물관 3층 백우현홀","Pharmacy Museum 3F Baek Woo Hyun Hall"),
  balance:L("약학박물관 4층 약학전시홀","Pharmacy Museum 4F Exhibition Hall"),
  physics:L("과학교육관 물리 실험실","Physics labs, Science Education"),
  pottery:L("미술대학 210호 물레실","Fine Arts Ceramics Studio 210"),
  law:L("법학도서관 2층 신간 연속간행물실","Law Library 2F Current Periodicals"),
  lawstacks:L("법학도서관 3층 단행본서고","Law Library 3F Monograph Stacks"),
  pungsan:L("풍산마당 1층 공연 준비","Pungsan Madang 1F Soundcheck"),
  culture:L("문화관 뉴하우스 콘서트홀 미리보기","New House concert hall preview"),
  music:L("음악대학 3층 연습실","College of Music 3F Practice Room"),
  haedong:L("해동첨단공학관 2층 메인홀","Haedong Main Hall 2F"),
  council:L("해동첨단공학관 3층 304호 대회의실","Haedong Conference Room 304"),
  bloom:L("농생대 2층 로비의 상상 정원","CALS 2F Imaginary Garden"),
  commons:L("생활관 라운지","Residence lounge"),
  library:L("본관 제3A열람실","Main Library Reading Room 3A"),
  mediahall:L("본관 1층 지식문화의 전당","Main Library 1F, SNU Commons"),
  heritage:L("본관 4층 헤리티지 라이브러리","Main Library 4F, Heritage Library"),
  kwanjeong:L("관정관 8A 열람실","Kwanjeong Library 8A"),
  roofwalk:L("5층 9번 문과 옥상정원","Gate 9 and rooftop garden on 5F"),
  maru:L("1층 5번 출입구에서 걷기","Walk from Gate 5 on 1F"),
  studygarden:L("관정관 2층 헤리티지 라운지","Kwanjeong Heritage Lounge 2F"),
  admin:L("행정관 1층과 SNU 커먼즈","Administration and SNU Commons"),
  kyujanggak:L("규장각 지하 1층 전시실","Kyujanggak B1 Gallery"),
  moalobby:L("미술관 1층 중앙홀","MoA 1F atrium"),
  moa:L("미술관 2층 조각 전시실","MoA 2F sculpture gallery"),
  moalight:L("미술관 3층 빛 전시실","MoA 3F light gallery"),
  dure:L("두레문예관 공연장","Dure Theater"),
  rehearsal:L("두레문예관 연습실","Dure rehearsal room"),
  jahayeon:L("자하연 2층 학생식당","Jahayeon 2F Student Dining"),
  staffdining:L("자하연 3층 교직원식당","Jahayeon 3F Faculty and Staff Dining"),
  slab:L("제1공학관 315호 S-Lab","Engineering 1, S-Lab 315"),
  seminar:L("제1공학관 417호 세미나실","Engineering 1, Seminar Room 417"),
  observatory:L("천문대 관측 안내실","Observatory visitor hall"),
  dome:L("천문대 관측 돔","Observatory dome"),
  lookout:L("전망대 3층 제3식당","Lookout 3F Cafeteria"),
  foodcourt:L("전망대 4층 푸드코트","Lookout 4F Food Court"),
  duremidam:L("전망대 5층 두레미담","Lookout 5F Duremidam"),
  studio:L("예술복합연구동 101호 영상제작스튜디오","Arts Research Center, Video Studio 101"),
  woosuk:L("우석갤러리 2층 전시","Woosuk Gallery, 2F"),
  design:L("예술관연구동 지하 1층 미디어월","Design Center B1 Media Wall"),
  printroom:L("예술관연구동 215호 전시실","Design Center Gallery 215"),
  pool:L("포스코스포츠센터 3층 수영장","POSCO Sports Center 3F Pool"),
  poolview:L("포스코스포츠센터 4층 수영장 전망대","POSCO Sports Center 4F Pool Overlook"),
  gym:L("종합체육관 농구장과 탁구장","Gym basketball and table tennis"),
  museum:L("박물관 1층 상설전시실","Museum 1F permanent galleries"),
  cafeteria:L("학생회관 식당","Student Center cafeteria"),
  lecture:L("강의실","Lecture hall"),
  gallery:L("전시 로비","Exhibition lobby"),
  science:L("과학 전시실","Science gallery"),
  social:L("휴게 라운지","Student lounge"),
  vmth:L("동물병원 1층 대기실","Veterinary Hospital 1F Waiting Room"),
  general:L("건물 로비","Entrance lobby")
});
const buildings=new Map([["13","physics"],["21","pharmacy"],["42","tank"],["46","observatory"],["49","design"],["52","pottery"],["54","music"],["60","admin"],["62","library"],["62-1","kwanjeong"],["63","cafeteria"],["64","broadcast"],["67","dure"],["70","museum"],["71","gym"],["71-2","pool"],["72","law"],["73","culture"],["74","studio"],["75-1","lookout"],["80","vmth"],["100","pungsan"],["103","kyujanggak"],["109","jahayeon"],["151","moa"],["200","bloom"],["301","slab"],["303","haedong"],["920","agorium"]]);
// Only residential wings. 920 is the amenities center and 113 is a dining hall.
const residence=d=>/^(?:90[0-6]|91[5-9]|92[1-6]|93[1-5])$/.test(d);
// Each building has one default entry and zero or more other floors.
// Use the same destinations for deep links, menu buttons and lift validation.
const floors=new Map(),lifts=new Map(),builders=new Map();
function connect(main,...others){
  floors.set(main,others);
  const stops=[main,...others.map(o=>o.room)];
  for(const {room,builder} of others)builders.set(room,builder||main);
  for(const stop of stops)lifts.set("gw-"+stop,stops.filter(room=>room!==stop));
}
connect("agorium",{floor:-1,room:"dain"});
connect("law",{floor:3,room:"lawstacks"});
connect("haedong",{floor:3,room:"council"});
connect("library",{floor:1,room:"mediahall",builder:"mediahall"},{floor:4,room:"heritage",builder:"heritage"});
connect("kwanjeong",{floor:1,room:"maru",builder:"studygarden"},{floor:2,room:"studygarden",builder:"studygarden"},
  {floor:5,room:"roofwalk",builder:"roofwalk"});
connect("moa",{floor:3,room:"moalight"},{floor:1,room:"moalobby"});
connect("dure",{floor:3,room:"rehearsal"});
connect("observatory",{floor:2,room:"dome"});
connect("slab",{floor:4,room:"seminar"});
connect("jahayeon",{floor:3,room:"staffdining"});
connect("design",{floor:2,room:"printroom"});
connect("pool",{floor:4,room:"poolview"});
connect("studio",{floor:2,room:"woosuk"});
connect("pharmacy",{floor:3,room:"exchange"},{floor:4,room:"balance"});
connect("lookout",{floor:4,room:"foodcourt"},{floor:5,room:"duremidam"});
function route(b){
  if(!b||b.collapsed||b.wingOf||b.shelterType||!(b.dong||b.inCampus&&b.name))return null;
  const d=String(b.dong||"");
  if(buildings.has(d))return buildings.get(d);
  if(residence(d)||(!d&&b.k==="dorm"&&/^919[ACD]$/.test(b.name)))return "commons";
  if(b.k==="art"||/박물관|미술관|전시관/.test(b.name))return "gallery";
  if(b.k==="library"||b.k==="dorm"||b.k==="club"||b.k==="food")return "social";
  if(b.k==="lecture"||window.__g?.LECT_AT?.has(b))return "lecture";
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
const ARTS=new Set(["music","pottery","design","studio","gym","pool"]);// 공통 도구 room-arts.js 를 함께 받는 방
async function dedicated(kind){
  const builder=builders.get(kind)||kind;
  if(kind==="roofwalk"&&!window.BuildingGeometry)await load("building-geometry.js");
  const script=load("room-"+builder+".js");
  if(kind==="kwanjeong"||kind==="roofwalk"||kind==="library")await Promise.all([script,load("kwanjeong-vista.js")]);// 창밖 풍경
  else if(ARTS.has(builder))await Promise.all([script,load("room-arts.js")]);
  else await script;
  const def=Rooms.defs[kind==="cafeteria"?"gw-dining":"gw-"+kind];
  if(!def)throw Error("Missing room "+kind);
  return def;
}
async function prepare(b,floor){
  const main=route(b);if(!main)throw Error("No room for building");
  const kind=floors.get(main)?.find(o=>String(floor)===String(o.floor))?.room||main;
  if(!window.Rooms)await load("rooms.js");
  if(!window.Rooms||Rooms.off)throw Error("Missing room engine");
  if(!window.RoomLook)await load("rooms-look.js").catch(()=>{});// 부품, 표면 결, 구운 빛. 못 받아도 방은 연다
  if(buildings.has(String(b.dong)))return Rooms.prepare(await dedicated(kind));
  const module=kind==="lecture"?"lecture":kind==="commons"?"commons":"atrium";
  await load("room-"+module+".js");
  const d=String(b.dong||""),name=(window.I18N?.lang==="en"&&b.en)||b.label||b.name;
  const factory={lecture:window.LectureRoom,commons:window.CommonsRoom,atrium:window.AtriumRoom}[module];
  const def=factory.create(d,name||entryNames()[kind],kind);
  def.id="gw-"+kind+"-"+(d||b.i);
  return Rooms.prepare(def);
}
let token=0;
function discard(def){Rooms.discard?.(def);return false;}
// Only the current floor is live. Keep the entrance and progress while its
// replacement loads; never reopen the building if the visitor already left.
async function goFloor(from,to,via){
  const destination=lifts.get(from)?.find(room=>"gw-"+room===to);
  return transfer(from,destination,null,via);
}
// The two buildings meet at grade here, despite their different floor numbers.
// Keep this public passage separate from each building's lift destinations.
function crossLibrary(from){
  if(from==="gw-maru"||from==="gw-studygarden")return transfer(from,"heritage",["62-1","62"]);
  if(from==="gw-heritage")return transfer(from,"studygarden",["62","62-1"]);
  return Promise.resolve(false);
}
async function transfer(from,destination,pair,via){
  if(!destination||window.Rooms?.state().room!==from)return false;
  const to="gw-"+destination;
  const job=++token;
  if(!Rooms.defs[to])Rooms.note(pair?L("연결 통로를 열고 있어요.","Opening the passage."):
    L("다음 층을 준비하고 있어요.","Preparing the next floor."));
  try{
    const def=await dedicated(destination);
    if(token!==job||Rooms.state().room!==from)return false;
    if(pair){
      if(Rooms.defs[from].dong!==pair[0]||def.dong!==pair[1]||!def.passageSpawn)return false;
      const next=await Rooms.prepare({...def,_pre:null,spawn:def.passageSpawn,passageFrom:from});
      if(token!==job||Rooms.state().room!==from)return discard(next);
      return Rooms.visit(next,null);
    }
    if(Rooms.defs[from].dong!==def.dong)return false;
    // Keep the ordinary entrance for new visits. A lift transfer can land
    // beside the destination door without mutating the shared definition.
    const stairs=via==="stairs"&&def.stairsFrom?.[from];
    const spawn=stairs||def.liftFrom?.[from]||def.liftSpawn;
    const next=await Rooms.prepare(spawn?{...def,_pre:null,spawn}:def);
    if(token!==job||Rooms.state().room!==from)return discard(next);
    return Rooms.visit(next,null);
  }catch(e){
    if(token===job&&Rooms.state().room===from)Rooms.note(L("이동하지 못했어요. 다시 눌러 주세요.","Could not change floors. Tap to retry."));
    console.warn("[rooms] floor",e);return false;
  }
}
async function visit(b,atDoor,button,floor){
  const g=window.__g;
  if(!g||window.__indoor||!route(b))return false;
  const job=++token,label=button?.textContent;
  if(button){button.disabled=true;button.textContent=L("실내 준비 중…","Opening room…");}
  try{
    const def=await prepare(b,floor),card=document.getElementById("card");
    if(job!==token||window.__indoor||b.collapsed||atDoor&&g.P.inside!==b||
       button&&(!button.isConnected||card?.hidden))return discard(def);
    const side=atDoor&&def?.commonsSpawn&&window.AdminHall?.atCommons?.(b,g.P.outPos);
    if(!def||!Rooms.visit(side?{...def,spawn:def.commonsSpawn}:def,atDoor?b:null))throw Error("Unable to open room");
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
  for(const alt of floors.get(k)||[]){
    const link=act(entryNames()[alt.room],()=>visit(b,true,link,alt.floor),false,"indoor-"+alt.floor+"f");
  }
}
function picks(g){
  const labels=entryNames();
  for(const id of ["920","64","42","21","13","52","200","54","72","73","100","303","919","62-1","62","63","301","46","49","74","75-1","151","67","71","71-2","70","80","103","109","60","138"]){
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
window.IndoorAccess={route,prepare,offer,picks,visit,goFloor,crossLibrary};
// Share a room without selecting a role, switching save slots or teleporting.
const query=new URLSearchParams(location.search),preview=query.get("interior");
if(window.RoomPreview){
  const {leave}=window.RoomPreview;
  const kind=query.get("k");// 여러 동이 같이 쓰는 방(강의실, 로비)을 캠퍼스 없이 띄울 때: &k=lecture lab art food general
  if(!buildings.has(preview)&&!residence(preview)&&!kind){leave();return;}
  addEventListener("DOMContentLoaded",async()=>{
    try{
      const def=await prepare({dong:preview,k:kind||undefined,name:""},query.get("floor"));
      if(!Rooms.visit(def,null))throw Error("Room unavailable");
      document.getElementById("preview-loading").hidden=true;
    }catch(error){
      console.warn("[rooms] preview",error);
      leave();
    }
  },{once:true});
  return;
}
if(preview&&/^\d{1,4}(?:-\d{1,3})?$/.test(preview)){
  addEventListener("DOMContentLoaded",()=>window.PlayKit?.ready(g=>{
    const b=g.BYDONG.get(preview);
    if(!route(b))return;
    const open=()=>{
      if(token||window.__indoor)return;
      const loader=document.getElementById("loading");
      if(loader&&!loader.hidden){setTimeout(open,200);return;}
      visit(b,false,null,new URLSearchParams(location.search).get("floor"));
    };
    open();
  }),{once:true});
}
})();
