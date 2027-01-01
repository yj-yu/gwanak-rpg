// 작은 실내 공간 엔진(rooms.js)과 36동 단풍 동방, 합주실(room-danfung.js) Node 검증: node tests/roomsnode.js
// 브라우저 없이 THREE와 화면을 흉내 내어 등록, 입구, 방 만들기, 방 사이 이동, 합주, 나갈 때 동아리 활동 기록, 자원 해제를 본다.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i===undefined?"":i).slice(0,300)));if(!c)fail++;};
const eng=rd("rooms.js"),room=rd("room-danfung.js"),html=rd("index.html");

ok("문법: rooms.js, room-danfung.js",(()=>{try{new Function(eng);new Function(room);return true;}catch(e){console.error(e);return false;}})());
ok("가운뎃점 없음",!eng.includes("·")&&!room.includes("·"));
const idle=(/data-idle="([^"]*)"/.exec(html)||[])[1]||"";
const il=idle.split(/\s+/);
const ride=il.indexOf("ride-models.js");
ok("data-idle에서 탑승 모델 직후 실내 엔진과 단풍 동방을 차례로 읽음",ride>=0&&il[ride+1]==="rooms.js"&&il[ride+2]==="room-danfung.js",il.slice(0,ride+3));
ok("index.html: 실내에 있는 동안 본 장면 그리기를 쉼",/if\(!window\.__indoor\b[^;\n]*\)renderer\.render\(scene,camera\)/.test(html));

const noop=()=>{};let disposed=0,rendered=0,now=1000,retired=0,lost=0;
const ctx2d=new Proxy({},{get:(t,k)=>k==="createLinearGradient"?()=>({addColorStop:noop}):noop,set:()=>true});
const els={};
const mkEl=(tag,id)=>{const el={tagName:tag,id:id||"",hidden:false,textContent:"",innerHTML:"",style:{},dataset:{},width:1,height:1,
  classList:{add:noop,remove:noop,toggle:noop},getContext:()=>ctx2d,addEventListener:noop,setPointerCapture:noop,cloneNode:()=>mkEl(tag,id),replaceWith:noop,
  getBoundingClientRect:()=>({left:0,top:0,width:800,height:600}),appendChild(c){if(c.id)els[c.id]=c;return c;},querySelectorAll:()=>[],onclick:null};
  if(id)els[id]=el;return el;};
const document={hidden:false,head:mkEl("head"),body:mkEl("body"),createElement:t=>mkEl(t),getElementById:id=>id==="rooms-css"||id==="rmWait"?els[id]||null:(els[id]||mkEl("div",id))};
class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}copy(v){return this.set(v.x,v.y,v.z);}lerp(){return this;}setScalar(){return this;}}
class O3{constructor(){this.children=[];this.position=new V3();this.rotation=new V3();this.scale=new V3(1,1,1);this.visible=true;}
  add(...a){this.children.push(...a);return this;}lookAt(){}traverse(f){f(this);for(const c of this.children)c.traverse(f);}}
class Geo{dispose(){disposed++;}}
function Mat(o){Object.assign(this,o);this.isMaterial=true;this.dispose=()=>{disposed++;};}
const THREE={EventDispatcher:class extends require("../three.min.js").EventDispatcher{},RepeatWrapping:1,PCFSoftShadowMap:2,ACESFilmicToneMapping:4,SRGBColorSpace:"srgb",Color:function(){},Vector2:function(){this.set=noop;},Vector3:V3,
  Scene:class extends O3{},Group:class extends O3{},Mesh:class extends O3{constructor(g,m){super();this.geometry=g;this.material=m;this.isMesh=true;}},
  PlaneGeometry:Geo,BoxGeometry:Geo,CylinderGeometry:Geo,SphereGeometry:Geo,MeshStandardMaterial:Mat,
  CanvasTexture:function(){this.repeat={set:noop};this.dispose=()=>{disposed++;};},
  HemisphereLight:class extends O3{},PointLight:class extends O3{constructor(){super();this.shadow={mapSize:{set:noop}};}},
  PerspectiveCamera:class extends O3{updateProjectionMatrix(){}},Raycaster:function(){this.setFromCamera=noop;this.intersectObjects=()=>[];},
  WebGLRenderer:function(){this.setPixelRatio=noop;this.setSize=noop;this.shadowMap={};this.render=()=>{rendered++;shared.addEventListener("dispose",listener);};this.dispose=()=>{retired++;};this.forceContextLoss=()=>{lost++;};}};
const shared=new THREE.EventDispatcher(),listener=()=>{};
const signs=[],spots=[],entries=[],acts=[],cards=[],toasts=[],activity=[];
const G={P:{x:0,z:0,inside:null,riding:false},NODES:[[10,700]],freeSpot:(x,z)=>[x,z],closeCard:noop,
  BYDONG:new Map([["36",{dong:"36",c:[28.6,716.8],door:0}],["138",{dong:"138",c:[323,686],door:0}]])};
const X={bcard:null};
const PlayKit={L:(ko,en,...a)=>{let i=0;return a.length?ko.replace(/\{[s#]\}/g,()=>a[i++]):ko;},E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  X:()=>X,ready:f=>f(G),sign:(x,z,l)=>signs.push({x,z,l}),spot:(test,fn,hint)=>spots.push({test,fn,hint}),entry:(id,o)=>entries.push({id,o}),
  card:(t)=>cards.push(t),act:(l,f)=>acts.push({l,f}),toast:t=>toasts.push(t),snd:noop};
let raf=null;
const win={document,PlayKit,THREE,location:{search:""},navigator:{userAgent:"node"},innerWidth:1280,innerHeight:720,devicePixelRatio:1,
  performance:{now:()=>now},requestAnimationFrame:f=>{raf=f;return 1;},cancelAnimationFrame:()=>{raf=null;},addEventListener:noop,removeEventListener:noop,
  setTimeout:(f)=>{f();return 0;},clearTimeout:noop,console,__g:G,
  Clubs:{state:()=>({joined:["danfung"],day:{act:{}}}),activity:(id,b)=>activity.push([id,b&&b.dong])}};
win.window=win;vm.createContext(win);
try{vm.runInContext(eng,win);vm.runInContext(room,win);}catch(e){console.error(e);ok("모듈 실행",false,String(e));}
const R=win.Rooms;
ok("Rooms 준비, 방 등록",R&&R.ready&&R.defs.danfung&&R.defs["danfung-jam"]&&R.defs.snupi512&&R.defs.snupi512.link,Object.keys(R&&R.defs||{}));
ok("36동 문 앞 표지판과 E 입구는 동방 하나만(합주실은 동방을 거쳐서)",signs.length===1&&spots.length===1&&Math.abs(signs[0].x-12)<0.01,signs);
ok("실내 공간 목록 입구 등록",entries.length===1&&entries[0].id==="rooms");
acts.length=0;X.bcard({dong:"36"});const a36=acts.length;X.bcard({dong:"138"});X.bcard({dong:"301"});
ok("36동 건물 카드에만 단추 하나",a36===1&&acts.length===1,{a36,all:acts.length});
acts.length=0;R.list();ok("목록에 단풍 동방과 138동 연구실(합주실은 숨김)",cards.length===1&&acts.length===2,acts.map(a=>a.l));

ok("동방 열기",R.open("danfung")===true&&win.__indoor===true&&R.state().room==="danfung",R.state());
let ck=R.check();ok("동방: 시작 자리 안 막힘, 둘러볼 곳 8개 모두 닿음",ck&&!ck.spawnBlocked&&!ck.unreachable.length&&R.state().spots.length===8,ck);
for(let i=0;i<5&&raf;i++){now+=16;raf(now);}
ok("동방 그리기 5프레임",rendered===5,rendered);
ok("살펴보기는 글을 띄움",R.use("sofa")===true&&R.use("없는곳")===false);
const d0=disposed;R.use("tojam");
ok("문으로 합주실 이동, 앞 방 자원 해제",R.state().room==="danfung-jam"&&disposed>d0+20&&activity.length===0,{st:R.state(),d:disposed-d0});
ck=R.check();ok("합주실: 시작 자리 안 막힘, 둘러볼 곳 7개 모두 닿음",ck&&!ck.spawnBlocked&&!ck.unreachable.length&&R.state().spots.length===7,ck);
R.use("jam");ok("악기를 다 잡기 전에는 합주 안 됨",!win.RoomDanfung.jammed);
for(const p of ["drums","guitar","bass","keys"]){now+=5000;R.use(p);}
ok("네 악기 잡음",Object.keys(win.RoomDanfung.tried).length===4,win.RoomDanfung.tried);
R.use("jam");ok("연주가 울리는 동안에는 합주를 못 시작함",!win.RoomDanfung.jammed);
now+=5000;R.use("jam");ok("합주 완료",win.RoomDanfung.jammed===true);
for(let i=0;i<3&&raf;i++){now+=16;raf(now);}
ok("실내 렌더러가 공유 부품의 해제 통지를 기다림",shared.hasEventListener("dispose",listener)&&retired===0&&lost===0);
R.close();
// This test clock runs the delayed retirement callback immediately.
ok("나간 뒤 렌더러와 문맥을 돌려주고 공유 부품의 연결도 해제",retired===1&&lost===1&&!shared.hasEventListener("dispose",listener));
ok("나가면 본 장면 그리기 재개, 부원은 동아리 활동으로 기록",win.__indoor===false&&!R.isOpen()&&activity.length===1&&activity[0][0]==="danfung"&&activity[0][1]==="36",activity);
R.open("danfung");R.close();ok("합주 없이 드나들면 활동 기록 안 함",activity.length===1);
ok("다시 나온 뒤 두 번째 문맥까지 해제",retired===2&&lost===2&&!shared.hasEventListener("dispose",listener));
ok("138동 연구실 연결은 SnupiLab이 없으면 안내만",(()=>{R.open("snupi512");return toasts.length===1;})(),toasts);
// Trigger a fresh renderer and at least one shared-resource listener per visit.
let released=0;
for(let i=0;i<40;i++){
  const started=R.open("danfung");
  const before=rendered;
  if(i%2===0)R.use("tojam");
  now+=16;raf?.(now);
  const attached=shared.hasEventListener("dispose",listener);
  R.close();
  if(started&&rendered===before+1&&attached&&!raf&&!win.__indoor&&!R.isOpen()&&
      retired===i+3&&lost===retired&&!shared.hasEventListener("dispose",listener))released++;
}
ok("동방을 40회 다시 열고 닫으면 매번 렌더러, 프레임 예약, 해제 통지를 정리",released===40,{released,retired,lost});
process.exit(fail?1:0);
