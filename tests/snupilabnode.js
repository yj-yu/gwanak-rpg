// 138동 컴퓨터연구소 3D 실내 공간(snupi-lab.js: 5F SNUPI 512호 & 6F 민상렬 홀) Node 검증: node tests/snupilabnode.js
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const root=path.join(__dirname,"..");
const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;
const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};

const src=rd("snupi-lab.js");
const html=rd("index.html");

ok("index.html data-idle에 snupi-lab.js 등록",/data-idle="[^"]*\bsnupi-lab\.js\b/.test(html));
ok("snupi-lab.js 문법 정상",(()=>{try{new Function(src);return true;}catch(e){console.error(e);return false;}})());
ok("가운뎃점 없음",!src.includes("\u00b7"));
ok("밤샘/철야/새벽까지 소재 없음",!/밤샘|철야|새벽까지/.test(src));

// 3D 씬 생성까지 VM에서 실제 실행 검증 (THREE 목업)
const signs=[],spots=[],entries=[],acts=[],toasts=[],scenesRendered=[];
const noop=()=>{};
const ctx2d={
  fillStyle:"",strokeStyle:"",lineWidth:1,font:"",
  fillRect:noop,strokeRect:noop,fillText:noop,beginPath:noop,moveTo:noop,lineTo:noop,
  quadraticCurveTo:noop,arc:noop,ellipse:noop,stroke:noop,fill:noop,
  createLinearGradient:()=>({addColorStop:noop})
};
const elById={},listeners={};
const listen=(type,fn)=>{listeners[type]=fn;};
const mkEl=(tag,id)=>{
  const el={
    tagName:(tag||"div").toUpperCase(),id:id||"",className:"",innerHTML:"",textContent:"",hidden:false,
    width:512,height:512,dataset:{},style:{},children:[],
    classList:{add:noop,remove:noop,toggle:noop},
    getContext:()=>ctx2d,
    addEventListener:listen,setPointerCapture:noop,
    getBoundingClientRect:()=>({left:0,top:0,width:800,height:600}),
    appendChild(c){this.children.push(c);if(c.id)elById[c.id]=c;return c;},
    querySelectorAll:()=>[]
  };
  if(id)elById[id]=el;
  return el;
};
const doc={
  head:mkEl("head"),body:mkEl("body"),hidden:false,
  createElement:t=>mkEl(t),
  getElementById:id=>{
    if(id==="snupi-css")return null;
    return elById[id]||mkEl("div",id);
  }
};
class Vec3{
  constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}
  set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}
  lerp(v,a){this.x+=(v.x-this.x)*a;this.y+=(v.y-this.y)*a;this.z+=(v.z-this.z)*a;return this;}
}
class Color{
  constructor(c){this.c=c||0;}
  setHex(c){this.c=c;return this;}
  copy(o){this.c=o.c;return this;}
  lerp(){return this;}
  get r(){return 0.5;}get g(){return 0.6;}get b(){return 0.4;}
}
class Obj3{
  constructor(){
    this.children=[];this.visible=true;this.name="";
    this.position=new Vec3();this.rotation=new Vec3();this.scale={set:noop,setScalar:noop};
  }
  add(...a){this.children.push(...a);return this;}
  translateX(x){this.position.x+=x;return this;}
  translateZ(z){this.position.z+=z;return this;}
  updateMatrix(){}
  lookAt(){return this;}
}
class Geo{
  constructor(n=36){
    this.args=Array.from(arguments);
    const arr=new Float32Array(n*3);
    this.attributes={position:{count:n,array:arr,getX:i=>arr[i*3],getY:i=>arr[i*3+1],getZ:i=>arr[i*3+2],setY:(i,v)=>{arr[i*3+1]=v;},needsUpdate:false}};
  }
  rotateX(){return this;}
  setAttribute(k,v){this.attributes[k]=v;}
  computeVertexNormals(){}
}
const THREE={
  BackSide:1,DoubleSide:2,RepeatWrapping:1000,PCFSoftShadowMap:2,ACESFilmicToneMapping:4,
  Color,Vector2:function(){this.set=noop;},Vector3:Vec3,
  Raycaster:function(){this.setFromCamera=noop;this.intersectObjects=()=>[];},
  Scene:class extends Obj3{constructor(){super();this.fog=null;}},
  Group:class extends Obj3{},
  Mesh:class extends Obj3{constructor(g,m){super();this.geometry=g;this.material=m;}},
  Points:class extends Obj3{constructor(g,m){super();this.geometry=g;this.material=m;}},
  LineSegments:class extends Obj3{constructor(g,m){super();this.geometry=g;this.material=m;}},
  Fog:function(c,n,f){this.color=new Color(c);this.near=n;this.far=f;},
  BufferGeometry:Geo,BufferAttribute:function(arr,s){this.array=arr;this.count=arr.length/s;this.getY=i=>arr[i*3+1];this.setY=(i,v)=>{arr[i*3+1]=v;};},
  PlaneGeometry:class extends Geo{},BoxGeometry:class extends Geo{},CylinderGeometry:class extends Geo{},
  SphereGeometry:class extends Geo{},DodecahedronGeometry:class extends Geo{},ConeGeometry:class extends Geo{},TorusGeometry:class extends Geo{},
  MeshStandardMaterial:function(o){Object.assign(this,o);},MeshLambertMaterial:function(o){Object.assign(this,o);},
  MeshBasicMaterial:function(o){Object.assign(this,o);this.color=new Color(o&&o.color);},
  MeshPhysicalMaterial:function(o){Object.assign(this,o);},
  PointsMaterial:function(o){Object.assign(this,o);},LineBasicMaterial:function(o){Object.assign(this,o);},
  ShaderMaterial:function(o){Object.assign(this,o);},
  CanvasTexture:function(){this.repeat={set:noop};this.dispose=noop;},
  HemisphereLight:class extends Obj3{constructor(s,g,i){super();this.color=new Color(s);this.groundColor=new Color(g);this.intensity=i;}},
  DirectionalLight:class extends Obj3{constructor(c,i){super();this.color=new Color(c);this.intensity=i;this.shadow={mapSize:{set:noop},camera:{},autoUpdate:true,needsUpdate:false};}},
  PointLight:class extends Obj3{constructor(c,i){super();this.color=new Color(c);this.intensity=i;}},
  PerspectiveCamera:class extends Obj3{constructor(){super();this.aspect=1.6;this.updateProjectionMatrix=noop;}},
  WebGLRenderer:function(){this.setPixelRatio=noop;this.setSize=noop;this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>4};this.render=s=>scenesRendered.push(s);}
};
const G={
  P:{x:0,z:0,inside:null,riding:false},
  BYDONG:new Map([["138",{dong:"138",c:[323,686]}],["302",{dong:"302",c:[126,1489]}]]),
  freeSpot:(x,z)=>[x,z],closeCard:noop
};
const X={bcard:null};
let wire;
const PlayKit={
  L:(ko,en,...a)=>{let i=0;return ko.replace(/\{[s#]\}/g,()=>String(a[i++]));},
  E:s=>String(s),T:(f,d)=>{try{const v=f();return v===undefined?d:v;}catch(_){return d;}},
  G:()=>G,X:()=>X,hour:()=>14,rain:()=>false,
  snd:noop,toast:m=>toasts.push(m),
  store:(_,f)=>({S:f(),save:noop}),
  sign:(x,z,l)=>signs.push({x,z,l}),
  spot:(t,fn,h)=>spots.push({t,fn,h}),
  entry:(id,o)=>entries.push({id,o}),
  act:(l,f,p)=>acts.push({l,f,p}),
  ready:fn=>{wire=fn;fn(G);}
};
let rafCb=null;
const ctx={
  window:null,document:doc,location:{search:""},console,PlayKit,THREE,Math,
  innerWidth:1280,innerHeight:720,devicePixelRatio:1,
  performance:{now:()=>1000},
  requestAnimationFrame:fn=>{rafCb=fn;return 1;},cancelAnimationFrame:()=>{rafCb=null;},
  addEventListener:listen,removeEventListener:noop,setTimeout:()=>1,clearTimeout:noop
};
ctx.window=ctx;
vm.runInNewContext(src,ctx);
const SL=ctx.window.SnupiLab;

ok("SnupiLab 초기화, 138동 표지판, E 스팟, FunHub 입구 등록",
  !!(SL&&SL.ready&&signs.length===1&&spots.length===1&&entries.some(e=>e.id==="snupilab")));

// 138동 & 302동 건물 카드 훅 확인
X.bcard({dong:"138"});
X.bcard({dong:"302"});
ok("138동(512호 & 6층 민상렬 홀) 및 302동 건물 카드 진입 버튼 등록",
  acts.some(a=>/512호/.test(a.l))&&acts.some(a=>/민상렬 홀/.test(a.l))&&acts.length>=3,acts.map(a=>a.l));

// 5층 512호 3D 씬 생성 & 렌더 프레임 검증
const opened=SL.open("512","day");
if(rafCb)rafCb(1016);
ok("5층 SNUPI 연구실 512호 3D 씬 빌드 & 렌더링 성공",
  opened&&SL.isOpen()&&SL.state().room==="512"&&scenesRendered.length>=1&&SL.S().visits512===1);

// 6층 민상렬 홀 층 전환 + 4가지 분위기 전환 + 카메라 프리셋 + 1인칭 전환 + 닫기
SL.switchRoom("hall");
for(const m of ["mist","sunset","night","day"])SL.setMood(m);
SL.setCam("terrace");
SL.setViewMode("first");
if(rafCb)rafCb(1050);
ok("6층 민상렬 홀 전환, 4가지 창밖 분위기, 옥상 정원 카메라 프리셋, 1인칭 전환 성공",
  SL.state().room==="hall"&&SL.state().mood==="day"&&SL.state().viewMode==="first"&&SL.S().visitsHall===1&&scenesRendered.length>=2);

// Keep each mesh, sharing only identical shapes within its own scene.
function repeated(scene,Type,args,n,materials){
  const rows=[];
  function visit(o){
    const a=o.geometry;
    if(a instanceof Type&&a.args.length===args.length&&args.every((v,i)=>v===a.args[i]))rows.push(o);
    o.children.forEach(visit);
  }
  visit(scene);
  return rows.length===n&&new Set(rows).size===n&&
    new Set(rows.map(o=>o.geometry)).size===1&&new Set(rows.map(o=>o.material)).size===materials;
}
for(const [label,scene] of [["512호",scenesRendered[0]],["6층",scenesRendered[1]]]){
  const count=label==="512호"?9:15;
  ok(label+" 화분 잎의 두 가지 크기",repeated(scene,THREE.DodecahedronGeometry,[.2,0],count,1)&&
    repeated(scene,THREE.DodecahedronGeometry,[.28,0],count,1));
  ok(label+" 안개와 구름의 두 가지 도형",repeated(scene,THREE.SphereGeometry,[1,12,8],10,1)&&
    repeated(scene,THREE.SphereGeometry,[1,10,8],21,1));
}
ok("책상 상판 8개와 홀 의자 다리 48개",repeated(scenesRendered[0],THREE.BoxGeometry,[1.52,.045,.78],8,1)&&
  repeated(scenesRendered[1],THREE.CylinderGeometry,[.016,.014,.44,6],48,1));

// As in WebGLShadowMap, a completed pass consumes the light's needsUpdate flag.
const sunAt=s=>s.children.find(o=>o instanceof THREE.DirectionalLight&&o.castShadow);
const sh=sunAt(scenesRendered[1]).shadow;
let at=1050;
function shadowFrame(){
  rafCb(at+=50);
  const dirty=sh.autoUpdate||sh.needsUpdate;
  sh.needsUpdate=false;
  return !!dirty;
}
const key=type=>listeners[type]({key:"w",preventDefault:noop,stopImmediatePropagation:noop});
ok("움직이는 로봇 그림자는 계속 갱신",sunAt(scenesRendered[0]).shadow.autoUpdate);
ok("홀 첫 그리기 후 멈춘 장면의 그림자 재사용",shadowFrame()&&!shadowFrame());
SL.setViewMode("third");
ok("아바타가 나타날 때 다시 그림",shadowFrame()&&!shadowFrame());
key("keydown");
ok("걷는 동안 갱신",shadowFrame()&&shadowFrame());
key("keyup");
ok("멈춘 자세를 한 번 그린 뒤 재사용",shadowFrame()&&!shadowFrame());
SL.setCam("vista");
ok("전망 시점에서 사라진 아바타의 그림자 지우기",shadowFrame()&&!shadowFrame());
SL.setMood("sunset");
ok("해가 옮겨지면 그림자 갱신",shadowFrame()&&!shadowFrame());
if(listeners.webglcontextrestored)listeners.webglcontextrestored();
ok("그래픽 복구 직후 그림자 다시 계산",shadowFrame()&&!shadowFrame());
SL.switchRoom("512");SL.switchRoom("hall");
ok("층을 오간 뒤 다시 그리기",shadowFrame()&&!shadowFrame());

SL.close();
ok("실내 공간 나가기 시 상태 정리 및 rAF 중지",!SL.isOpen()&&rafCb===null);

// index.html uses a node index for b.door. Node 0 is valid too.
ok("138동 노드가 없을 때 건물 중심 기준 유지",signs[0]?.x===309&&signs[0]?.z===696);
for(const [door,x,z] of [[1,323,702],[0,303,682],[-1,309,696]]){
  const n=spots.length;
  wire({...G,NODES:[[300,680,91],[320,700,94]],
    BYDONG:new Map([["138",{door,c:[323,686]}]]),freeSpot:(u,v)=>[u+1,v-1]});
  const sign=signs[n],spot=spots[n];
  ok("138동 입구 "+door+" 표지판과 빈자리 일치",
    sign?.x===x+1&&sign?.z===z-1&&SL.signPos?.x===sign.x&&SL.signPos.z===sign.z,sign);
  Object.assign(G.P,{x:x+1+6.4,z:z-1});
  const near=spot?.t();G.P.riding=true;const riding=spot?.t();G.P.riding=false;
  G.P.inside={};const inside=spot?.t();G.P.inside=null;G.P.x+=.2;
  ok("138동 입구 "+door+" 반경 내 도보에서만 입장 안내",near&&!riding&&!inside&&!spot.t()&&spot.h().includes("512"));
}

console.log(fail?`\n${fail} FAIL`:"\nALL OK");
process.exit(fail?1:0);
