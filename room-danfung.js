/* 36동 공대 밴드 단풍 동방(B102)과 합주실(B101) (room-danfung.js): rooms.js 위에 올린 방 둘
   방 번호는 동아리 자료(clubs-data.js)에 적힌 실제 호수다. 36동 지하 방의 사진은 찾지 못해, 다른 대학 밴드 동아리방과 합주실의 흔한 모습으로 재료와 가구를 어림했다(실제와 다를 수 있음).
   동방: 두 색으로 칠한 벽, 비닐 바닥, 텍스 천장과 형광등, 누빔 소파, 낮은 탁자, 악기 보관함, 셋리스트 칠판, 통기타, 간식 냉장고, 공연 사진, 깃발.
   합주실: 흑백 네모 흡음판, 드럼, 기타 앰프, 베이스 앰프, 건반, 마이크, 믹서. 악기를 잡으면 두 마디를 연주하고(Web Audio 합성, 음원 파일 없음),
     네 악기를 다 잡아 본 뒤 믹서에서 합주를 하면 나갈 때 단풍 부원은 오늘 동아리 활동(Clubs.activity)으로 기록된다.
   곡 이름은 지어낸 것이고 가사는 없다. 쉬는 틈 로드(idle-mods.js, rooms.js 뒤). 부품 묶음은 tools/blender/kit/in_food_stage.py (in-food-band). API: window.RoomDanfung = {tried, jammed, play(part)} */
(function(){
"use strict";
if(window.RoomDanfung||!window.Rooms||Rooms.off||!window.PlayKit)return;
const K=window.PlayKit,{L,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const API=window.RoomDanfung={tried:{},jammed:false};
/* 부품, 표면 결, 구운 빛을 맡는 rooms-look.js 는 실내에 처음 들어갈 때만 받는다. 캠퍼스에서 곧장 이 방 문을 열면 아직 없을 수 있으니,
   36동 가까이 오면 미리 받고, 그래도 없으면 간단한 방을 먼저 보였다가 다 받은 뒤 같은 방을 다시 연다 */
const SRC=T(()=>document.currentScript.src,"")||"",mine=id=>id==="danfung"||id==="danfung-jam";let asked=false;
function fetchLook(){if(window.RoomLook||asked)return;asked=true;const s=document.createElement("script");s.src=SRC?SRC.replace("room-danfung.js","rooms-look.js"):"rooms-look.js";
  s.onload=()=>{const now=Rooms.state().room;if(Rooms.isOpen()&&mine(now))Rooms.open(now);};s.onerror=()=>{asked=false;};document.head.appendChild(s);}
K.ready(g=>T(()=>{const t=setInterval(()=>{const s=Rooms.defs.danfung.signPos;if(s&&Math.hypot(g.P.x-s.x,g.P.z-s.z)<70){clearInterval(t);fetchLook();}},3000);}));

/* ───────── 소리: 120bpm 두 마디, Am F C G ───────── */
let ac=null,out=null,busyUntil=0;
function actx(){if(T(()=>window.__audio.S.mute,false))return null;
  if(!ac){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ac=new AC();out=ac.createGain();out.gain.value=0.32;
    const lp=ac.createBiquadFilter();lp.type="lowpass";lp.frequency.value=5200;out.connect(lp);lp.connect(ac.destination);}
  if(ac.state==="suspended")T(()=>ac.resume());return ac;}
function tone(t,f,dur,type,v){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(v,t+0.012);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);
  o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+0.03);}
let nbuf=null;
function noise(t,dur,hp,v){if(!nbuf){nbuf=ac.createBuffer(1,ac.sampleRate*0.3,ac.sampleRate);const d=nbuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nbuf;f.type="highpass";f.frequency.value=hp;
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(0.0008,t+dur);s.connect(f);f.connect(g);g.connect(out);s.start(t);s.stop(t+dur+0.02);}
function kick(t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(45,t+0.12);
  g.gain.setValueAtTime(0.9,t);g.gain.exponentialRampToValueAtTime(0.001,t+0.22);o.connect(g);g.connect(out);o.start(t);o.stop(t+0.25);}
const B=0.5,ROOT=[110,87.31,130.81,98],THIRD=[1.189,1.26,1.26,1.26];// Am은 단3도, 나머지는 장3도
const PARTS={
  drums(t){for(let i=0;i<8;i++){if(i%2===0)kick(t+i*B);else{noise(t+i*B,0.16,1400,0.5);tone(t+i*B,190,0.09,"triangle",0.25);}
    noise(t+i*B,0.04,7000,0.16);noise(t+i*B+B/2,0.04,7000,0.11);}kick(t+7.5*B);},
  bass(t){for(let i=0;i<16;i++)tone(t+i*B/2,ROOT[i>>2]/2,B/2*0.9,"triangle",0.55);},
  guitar(t){for(let i=0;i<8;i++){const r=ROOT[i>>1];for(const m of [1,1.498,2])tone(t+i*B,r*m,B*0.85,"sawtooth",0.085);}},
  keys(t){for(let i=0;i<16;i++){const c=i>>2,r=ROOT[c]*2,n=[1,THIRD[c],1.498,THIRD[c]][i%4];tone(t+i*B/2,r*n,B*0.7,"sine",0.2);}}
};
function play(part,bars){const a=actx(),now=performance.now();if(now<busyUntil)return false;bars=bars||1;busyUntil=now+bars*4000;
  if(a){const t0=a.currentTime+0.06;for(let b=0;b<bars;b++)for(const p of (part==="all"?Object.keys(PARTS):[part]))PARTS[p](t0+b*4);}
  API.playing=part;return true;}
API.play=play;
const busy=()=>performance.now()<busyUntil;

/* ───────── 그림(캔버스 텍스처) ───────── */
const F="'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";
function banner(k,w,h){k.fillStyle="#7a1f1a";k.fillRect(0,0,w,h);k.fillStyle="#f6d9a8";k.textAlign="center";
  k.font="96px "+F;k.fillText("🍁",w*0.16,h*0.66);k.font="bold 92px "+F;k.fillText(tr(L("단풍","Danfung")),w*0.56,h*0.56);
  k.font="30px "+F;k.fillText(tr(L("공과대학 밴드","Engineering Band")),w*0.56,h*0.82);}
function setlist(k,w,h){k.fillStyle="#f7f7f2";k.fillRect(0,0,w,h);k.strokeStyle="#9aa0a8";k.lineWidth=10;k.strokeRect(5,5,w-10,h-10);
  k.fillStyle="#b3261e";k.font="bold 40px "+F;k.fillText(tr(L("이번 주 셋리스트","This week's setlist")),36,64);
  k.fillStyle="#1f2a44";k.font="32px "+F;
  [L("1. 버들골 블루스","1. Beodeulgol Blues"),L("2. 셔틀은 떠나고","2. The Shuttle Has Left"),L("3. 301동 오르막","3. Uphill to Bldg 301"),L("4. 종강 (앵콜)","4. Last Day of Term (encore)")].forEach((s,i)=>k.fillText(tr(s),44,118+i*43));
  k.fillStyle="#2f7d5b";k.font="26px "+F;k.fillText(tr(L("합주는 B101, 끝나면 줄 정리!","Rehearsal in B101. Coil the cables after!")),44,h-24);}
const plate=label=>(k,w,h)=>{k.fillStyle="#2f3438";k.fillRect(0,0,w,h);k.fillStyle="#f1efe8";k.textAlign="center";k.font="bold 46px "+F;k.fillText(label,w/2,h*0.70);};
// 보관함에 붙은 스티커: 글 없이 단풍잎, 번개, 별, 동그라미
const sticker=i=>(k,w,h)=>{const c=["#d9482f","#f2b63c","#3b7d6a","#35507d","#e9e4d6","#7a3f7d","#1f2126","#d98a9b"][i];k.fillStyle=c;k.beginPath();if(i%3===0)k.arc(w/2,h/2,w*0.44,0,7);else k.rect(w*0.08,h*0.14,w*0.84,h*0.72);k.fill();
  k.fillStyle=i===4?"#c23b2a":"#fbf6e8";k.beginPath();if(i%2){[[.56,.18],[.34,.54],[.50,.54],[.42,.84],[.68,.44],[.52,.44]].forEach(([x,y],n)=>n?k.lineTo(x*w,y*h):k.moveTo(x*w,y*h));}else for(let n=0;n<10;n++){const a=n*Math.PI/5-Math.PI/2,r=w*(n%2?0.13:0.30);k[n?"lineTo":"moveTo"](w/2+Math.cos(a)*r,h/2+Math.sin(a)*r);}k.fill();};
function photo(i){return (k,w,h)=>{k.fillStyle="#fbfaf5";k.fillRect(0,0,w,h);const hue=[12,205,280,38,150,330][i%6];
  const g=k.createLinearGradient(0,0,0,h*0.78);g.addColorStop(0,`hsl(${hue},55%,22%)`);g.addColorStop(1,`hsl(${hue},70%,48%)`);k.fillStyle=g;k.fillRect(8,8,w-16,h*0.74);
  k.fillStyle="rgba(255,240,200,.85)";for(let j=0;j<3;j++){k.beginPath();k.arc(w*(0.25+j*0.25),h*0.2,5,0,7);k.fill();}
  k.fillStyle="#15151a";for(let j=0;j<4;j++){const x=w*(0.2+j*0.2);k.beginPath();k.arc(x,h*0.5,7,0,7);k.fill();k.fillRect(x-6,h*0.54,12,h*0.2);}};}

/* ───────── 공용 도구 ───────── */
const PI=Math.PI;
// 그림은 한 장(1024 x 512)에 모은다: [왼쪽, 위, 폭, 높이]
const CELL={setlist:[0,0,512,320],banner:[512,0,512,192],b101:[0,328,200,80],b102:[208,328,200,80]};
for(let i=0;i<6;i++)CELL["photo"+i]=[512+i*84,200,82,96];for(let i=0;i<8;i++)CELL["sticker"+i]=[i*64,420,60,60];
const sheet=c=>c.tex(1024,512,g=>{const D={setlist,banner,b101:plate("B101"),b102:plate("B102")};for(let i=0;i<6;i++)D["photo"+i]=photo(i);for(let i=0;i<8;i++)D["sticker"+i]=sticker(i);
  for(const n in D){const [x,y,w,h]=CELL[n];g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();g.textAlign="left";D[n](g,w,h);g.restore();}});
// 작은 상자와 그림 조각을 한 덩어리로 이어 붙여 한 번에 그린다. 상자의 색은 꼭짓점에 담는다
function pile(c){
  const Q=c.TH,P=[],N=[],C=[],U=[],I=[],q=new Q.Color(),m=new Q.Matrix4(),e=new Q.Euler(),v=new Q.Vector3(),box=new Q.BoxGeometry(),flat=new Q.PlaneGeometry();
  const push=(g,w,h,d,col,cell,x,y,z,ry,rx,rz)=>{const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,o=P.length/3;q.set(col);m.makeRotationFromEuler(e.set(rx||0,ry||0,rz||0,"YXZ")).setPosition(x,y,z);
    for(let i=0;i<p.count;i++){v.set(p.getX(i)*w,p.getY(i)*h,p.getZ(i)*d).applyMatrix4(m);P.push(v.x,v.y,v.z);v.set(n.getX(i),n.getY(i),n.getZ(i)).transformDirection(m);N.push(v.x,v.y,v.z);C.push(q.r,q.g,q.b);U.push(cell?(cell[0]+u.getX(i)*cell[2])/1024:0,cell?1-(cell[1]+cell[3]-u.getY(i)*cell[3])/512:0);}
    for(let i=0;i<g.index.count;i++)I.push(o+g.index.getX(i));};
  return {box:(w,h,d,col,x,y,z,ry,rx,rz)=>push(box,w,h,d,col,null,x,y,z,ry,rx,rz),pic:(w,h,name,x,y,z,ry,rz)=>push(flat,w,h,1,0xffffff,CELL[name],x,y,z,ry,0,rz),
    mesh(mat){const g=new Q.BufferGeometry(),A=(a,n)=>new Q.BufferAttribute(new Float32Array(a),n);g.setAttribute("position",A(P,3));g.setAttribute("normal",A(N,3));g.setAttribute("color",A(C,3));g.setAttribute("uv",A(U,2));g.setIndex(I);box.dispose();flat.dispose();return c.add(new Q.Mesh(g,mat),0,0,0,{cast:false});}};
}
// 네 벽을 띠 하나로(안쪽을 본다). off 만큼 안으로 띄운다
function band(c,y0,y1,mat,off){const b=c.def.bounds,o=off||0,x0=b.x0+o,x1=b.x1-o,z0=b.z0+o,z1=b.z1-o,P=[],N=[],I=[];
  for(const [ax,az,bx,bz,nx,nz] of [[x0,z0,x1,z0,0,1],[x1,z1,x0,z1,0,-1],[x0,z1,x0,z0,1,0],[x1,z0,x1,z1,-1,0]]){const k=P.length/3;P.push(ax,y0,az,bx,y0,bz,bx,y1,bz,ax,y1,az);for(let i=0;i<4;i++)N.push(nx,0,nz);I.push(k,k+1,k+2,k,k+2,k+3);}
  const Q=c.TH,g=new Q.BufferGeometry();g.setAttribute("position",new Q.BufferAttribute(new Float32Array(P),3));g.setAttribute("normal",new Q.BufferAttribute(new Float32Array(N),3));g.setAttribute("uv",new Q.BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);return c.add(new Q.Mesh(g,mat),0,0,0,{cast:false});}
function shell(c,floor,ceil){const b=c.def.bounds,W=b.x1-b.x0,D=b.z1-b.z0,f=c.floor(c.panel(W,D,floor,0,0,0,{rx:-PI/2}));f.name="floor";c.panel(W,D,ceil,0,c.def.h,0,{rx:PI/2});}
const put=(c,id,x,y,z,o)=>c.part(id,x,y,z,Object.assign({age:0.10},o));
// 겉모습 모듈이 아직 없을 때 잠깐 보이는 방: 자리만 같은 상자들
function plain(c,wall,list){fetchLook();c.shell({floor:0x7d8083,wall,ceil:0xdcd8cf,lights:[[-1.4,0],[1.6,0]]});for(const [w,h,d,col,x,y,z] of list)c.box(w,h,d,c.mat(col,0.8),x,y,z);}

/* ───────── 동방 B102 ───────── */
function dressRoom(c){
  const H=c.def.h;shell(c,c.surf("vinyl",{c:0x92948f}),c.surf("ceil-tile",{c:0xe9e6dd}));
  band(c,0,1.15,c.surf("paint",{c:0x5d6a72}));band(c,1.15,H,c.surf("paint",{c:0xe8e0cf}));band(c,1.14,1.165,c.mat(0x3b444a,0.7),0.003);band(c,0,0.08,c.mat(0x26282b,0.7),0.006);
  const bits=pile(c),pics=pile(c);
  for(const x of [-1.35,1.45]){put(c,"light-tube",x,H,0,{c:0xeef0ee});c.lamp(x,H-0.31,0,1.2,0.22,{c:0xfff8ea,i:1.7,down:1});}
  put(c,"duct-round",0,2.27,-2.13,{size:[6.36,0.46,0.46],c:0xdedfda});put(c,"smoke",0.1,H,0.9,{});
  c.panel(2.7,1.9,c.surf("carpet",{c:0x74302b}),-1.35,0.011,0,{rx:-PI/2});
  // 소파와 낮은 탁자: 구겨진 악보와 머그, 드럼 스틱
  put(c,"sofa-tuft",-2.77,0,0,{yaw:PI/2,s:1.10,c:0x6f4b36});bits.box(0.40,0.40,0.11,0xd99a3a,-2.86,0.66,0.58,PI/2-0.2,-0.42,0.1);c.solid(-3.2,-2.3,-1.2,1.2);
  c.box(0.62,0.028,1.16,c.surf("oak",{c:0xd9c3a6}),-1.55,0.40,0);for(const a of [-1,1])for(const b of [-1,1])bits.box(0.028,0.386,0.028,0x1f2023,-1.55+a*0.28,0.193,b*0.54);bits.box(0.56,0.014,1.06,0x2a2b2e,-1.55,0.13,0);
  put(c,"papers",-1.50,0.414,-0.30,{yaw:1.7});put(c,"mug",-1.68,0.414,0.12,{yaw:2,c:0x2e3033});put(c,"cup",-1.42,0.414,0.30,{c:0xd9482f});put(c,"cup",-1.70,0.414,0.36,{c:0xf2b63c});for(const k of [0,1])bits.box(0.40,0.014,0.014,0xd8b98f,-1.46+k*0.03,0.424+k*0.006,0.02+k*0.05,0.9+k*0.25);c.solid(-1.9,-1.2,-0.6,0.6);
  // 칠판, 보관함, 통기타와 작은 앰프
  put(c,"board",-0.5,0.86,-2.298,{size:[1.88,1.18,1],c:0xf4f5f3});pics.pic(1.76,1.08,"setlist",-0.5,1.46,-2.255,0);
  const doors=[0x8fa3b3,0xc9803f,0x8fa3b3,0x6f9a8c,0xd8d5c9,0x8fa3b3];doors.forEach((col,i)=>{const x=1.24+i*0.305;put(c,"locker-2",x,0,-2.03,{c:col});if(i!==4)pics.pic(0.11,0.11,"sticker"+i,x+(i%2?0.03:-0.05),1.34-(i%3)*0.22,-1.755,0,(i%3-1)*0.24);if(i%2)pics.pic(0.09,0.09,"sticker"+(7-i),x-0.04,0.72+(i%3)*0.08,-1.755,0,-0.2);});
  bits.box(0.98,0.13,0.37,0x1d1e21,1.72,1.875,-2.05,0.06);bits.box(0.30,0.012,0.02,0xb9bcbd,1.72,1.89,-1.86,0.06);put(c,"backpack",2.55,1.805,-2.04,{yaw:-0.4,c:0x35507d});c.solid(0.95,3.2,-2.3,-1.75);
  put(c,"guitar-a",-2.74,0,-1.86,{yaw:0.34,c:0xd9a866});put(c,"guitar-a",-2.16,0,-1.90,{yaw:-0.10,c:0xb9793f});c.solid(-3.2,-1.9,-2.3,-1.6);
  put(c,"amp-combo",-1.60,0,-2.10,{yaw:0.08,c:0xb8a57a});c.solid(-1.88,-1.32,-2.3,-1.92);
  // 작은 냉장고: 문 둘, 자석, 위에 놓인 컵
  bits.box(0.50,0.86,0.50,0xe9e9e5,2.94,0.45,1.35);bits.box(0.03,0.26,0.485,0xf5f5f2,2.675,0.735,1.35);bits.box(0.03,0.555,0.485,0xf5f5f2,2.675,0.318,1.35);for(const y of [0.66,0.52])bits.box(0.018,0.10,0.018,0xb4b8ba,2.652,y,1.15);bits.box(0.44,0.03,0.46,0x2a2b2e,2.95,0.015,1.35);
  [[0.80,1.44,0xd9482f],[0.72,1.36,0xf2b63c],[0.40,1.42,0x3b7d6a],[0.34,1.30,0x35507d]].forEach(([y,z,col])=>bits.box(0.008,0.035,0.05,col,2.657,y,z,0,0.2));put(c,"cup",2.86,0.88,1.24,{c:0xf4f1ea});put(c,"tumbler",2.98,0.88,1.42,{c:0x3f5f7f});c.solid(2.6,3.2,1.05,1.65);
  // 깃발, 사진 줄, 문 둘
  pics.pic(1.90,0.712,"banner",-3.188,1.86,0,PI/2);
  for(let i=0;i<6;i++){const x=-2.4+i*0.5,y=1.55+(i%2)*0.05;pics.pic(0.27,0.316,"photo"+i,x,y,2.284,PI,i%2?0.06:-0.05);bits.box(0.014,0.036,0.012,0xc9a26a,x,y+0.158,2.276);}bits.box(3.0,0.004,0.004,0x5a5148,-1.15,1.735,2.282);
  put(c,"door-steel-in",3.196,0,-0.6,{yaw:-PI/2,c:0x7f8f98});put(c,"door-wood",2.2,0,2.296,{yaw:PI,c:0xa87f55});pics.pic(0.25,0.10,"b101",3.192,1.62,0.14,-PI/2);pics.pic(0.25,0.10,"b102",1.50,1.62,2.292,PI);
  put(c,"coat-rack",2.92,0,0.55,{c:0x26282a});c.solid(2.76,3.08,0.39,0.71);put(c,"clock",0.72,2.0,2.296,{yaw:PI,c:0x232527});put(c,"switch",1.62,1.22,2.296,{yaw:PI});put(c,"outlet",-1.62,0.32,-2.297,{});
  const coil=new c.TH.InstancedMesh(new c.TH.TorusGeometry(0.115,0.010,6,26),c.mat(0x1b1c1e,0.6),4),mt=new c.TH.Matrix4();for(let i=0;i<4;i++)coil.setMatrixAt(i,mt.makeRotationY(PI/2+i*0.05).setPosition(3.17-i*0.018,1.62-i*0.008,1.02+(i%2)*0.02));c.add(coil,0,0,0,{cast:false});bits.box(0.06,0.02,0.02,0xc9cccd,3.17,1.735,1.03);
  bits.mesh(new c.TH.MeshStandardMaterial({vertexColors:true,roughness:0.62}));pics.mesh(new c.TH.MeshStandardMaterial({map:sheet(c),roughness:0.7,alphaTest:0.5}));
}
function buildRoom(c){
  if(window.RoomLook&&c.part)dressRoom(c);else plain(c,0xe9e2d3,[[0.85,0.42,2.1,0x6f4b36,-2.72,0.21,0],[0.22,0.55,2.1,0x6f4b36,-3.06,0.68,0],[0.62,0.36,1.1,0x7a5632,-1.55,0.18,0],[1.8,1.1,0.03,0xf4f5f3,-0.5,1.45,-2.28],[1.83,1.8,0.5,0x8fa3b3,2.0,0.9,-2.04],[0.5,0.86,0.5,0xe9e9e5,2.94,0.43,1.35],[0.04,2.1,0.9,0x7f8f98,3.18,1.05,-0.6],[0.9,2.1,0.04,0xa87f55,2.2,1.05,2.28]]);
  if(!window.RoomLook||!c.part)for(const q of [[-3.2,-2.3,-1.2,1.2],[-1.9,-1.2,-0.6,0.6],[0.95,3.2,-2.3,-1.75],[-3.2,-1.9,-2.3,-1.6],[2.6,3.2,1.05,1.65]])c.solid(...q);

  c.spot({id:"sofa",x:-2.1,z:0.9,n:L("소파에 앉아 보기","Sit on the sofa"),fn:()=>L("푹 꺼진 소파에 앉았다. 합주 끝나고 여기 앉으면 일어나기가 제일 어렵다.","You sink into the saggy sofa. After rehearsal, getting up from here is the hardest part.")});
  c.spot({id:"setlist",x:-0.5,z:-1.6,n:L("셋리스트 칠판 보기","Read the setlist board"),fn:()=>L("이번 주 셋리스트. 네 번째 곡 옆에 누가 '앵콜 안 나오면 그냥 함'이라고 적어 놨다.","This week's setlist. Next to the fourth song someone wrote 'if nobody calls for an encore, we play it anyway'.")});
  c.spot({id:"lockers",x:1.9,z:-1.4,n:L("악기 보관함 보기","Look at the instrument lockers"),fn:()=>L("악기 보관함. 칸마다 스티커가 붙어 있고, 피크는 늘 한 개씩 모자란다.","Instrument lockers. Every door has stickers, and there is always one pick fewer than there should be.")});
  c.spot({id:"acoustic",x:-2.3,z:-1.3,r:0.9,n:L("통기타 쳐 보기","Strum the acoustic guitar"),fn:()=>{if(actx()&&!busy()){const t=ac.currentTime+0.05;[110,164.8,220,261.6,329.6].forEach((f,i)=>tone(t+i*0.035,f,1.4,"triangle",0.16));}
    return L("통기타를 한 번 쳤다. 줄이 살짝 풀려 있어서 조율부터 했다.","You strum the acoustic once. The strings had slipped a little, so you tuned it first.");}});
  c.spot({id:"fridge",x:2.3,z:1.35,r:0.9,n:L("간식 냉장고 열기","Open the snack fridge"),fn:()=>L("간식 냉장고. 한 캔 꺼내면 한 캔 채워 두는 게 이 방의 규칙이다.","The snack fridge. Take a can, put a can back. That is the rule of this room.")});
  c.spot({id:"photos",x:-1.2,z:1.7,n:L("공연 사진 보기","Look at the gig photos"),fn:()=>L("정기 공연 사진들. 다들 무대 위에서는 평소보다 조금 더 멋있다.","Photos from the regular gigs. Everyone looks a little cooler on stage than usual.")});
  c.spot({id:"tojam",x:2.6,z:-0.6,r:0.9,n:L("합주실 B101로 가기","Go to rehearsal room B101"),fn:()=>{setTimeout(()=>Rooms.open("danfung-jam"),0);return false;}});
  c.spot({id:"exit",x:2.2,z:1.75,r:0.7,n:L("복도로 나가기","Leave to the hallway"),fn:()=>{setTimeout(()=>Rooms.close(),0);return false;}});
}

/* ───────── 합주실 B101 ───────── */
function dressJam(c){
  const H=c.def.h,b=c.def.bounds;shell(c,c.surf("carpet-tile",{c:0x4d5157}),c.surf("ceil-tile",{c:0xdad7ce}));
  band(c,0,H,c.surf("paint",{c:0x6a6e73}));band(c,0,0.09,c.mat(0x1f2023,0.7),0.006);
  const bits=pile(c),pics=pile(c),Q=c.TH;
  for(const x of [-1.8,1.8]){put(c,"light-tube",x,H,-0.35,{yaw:PI/2,c:0xeef0ee});c.lamp(x,H-0.31,-0.35,0.22,1.2,{c:0xfff3df,i:1.8,down:1});}put(c,"ac-cassette",0,H,1.35,{});put(c,"smoke",0.95,H,0.2,{});
  // 흑백 네모 흡음판 세 줄(문 자리만 비운다)
  const tile=(x,z,yaw,i)=>{for(let r=0;r<3;r++)put(c,"foam-tile",x,0.56+r*0.5,z,{yaw,c:(i+r)%2?0x2b2d31:0xa6a8aa,far:30});};
  for(let i=0;i<14;i++){tile(-3.25+i*0.5,b.z0,0,i);tile(-3.25+i*0.5,b.z1,PI,i);}for(let i=0;i<10;i++){const z=-2.3+i*0.5;if(z<1.4)tile(b.x0,z,PI/2,i);tile(b.x1,z,-PI/2,i);}
  band(c,0.52,0.56,c.mat(0x2a2b2e,0.7),0.004);
  // 카펫 깐 단 위의 드럼
  c.box(2.5,0.15,1.92,c.surf("carpet",{c:0x34363b}),0,0.075,-1.62);bits.box(2.52,0.03,0.03,0xb4b8ba,0,0.14,-0.655);
  put(c,"drum-kit",0,0.15,-1.56,{c:0x7a1f24});const brass=c.mat(0xc7a24a,0.30,{metalness:0.75});
  const cym=[[-0.80,1.012,-1.84,0.182],[-0.55,1.328,-1.32,0.210],[0.62,1.198,-1.44,0.260]].map(([x,y,z,r])=>{const m=c.cyl(r*0.15,r,0.016,brass,x,y,z,{cast:false,seg:28});m.userData.live=true;return m;});c.solid(-1.25,1.25,-2.6,-0.66);
  // 기타 앰프와 베이스 앰프, 받침에 세운 기타 둘, 바닥의 이펙터
  const g1=put(c,"amp-half",-3.22,0,-0.95,{yaw:PI/2,c:0x2a2b2d}),g2=put(c,"amp-half",3.20,0,-0.95,{yaw:-PI/2,s:1.08,c:0x5a4a35});put(c,"guitar-e",-3.02,0,-0.06,{yaw:PI/2-0.25,c:0x8a2a24});put(c,"guitar-b",3.00,0,-0.02,{yaw:-PI/2+0.25,c:0x2f4f6f});c.solid(-3.5,-2.72,-1.4,0.24);c.solid(2.72,3.5,-1.4,0.24);
  bits.box(0.20,0.022,0.52,0x1d1e21,-2.50,0.014,-1.02);[0xc9482f,0x3b7d6a,0xe0b23c,0x4a6fa5].forEach((col,i)=>{bits.box(0.115,0.045,0.072,col,-2.50,0.047,-1.21+i*0.125);bits.box(0.02,0.012,0.02,0xd5d8da,-2.465,0.075,-1.21+i*0.125);bits.box(0.016,0.014,0.016,0x111214,-2.535,0.076,-1.21+i*0.125);});
  // 건반, 마이크, 바닥 모니터, 스피커
  put(c,"keys-x",2.72,0,1.3,{yaw:PI/2});c.solid(2.45,3.5,0.55,2.05);put(c,"mic-boom",0,0,0.3,{});c.solid(-0.12,0.12,0.18,0.42);
  for(const a of [-1,1]){put(c,"mon-wedge",a*1.76,0,-0.34,{yaw:a*-0.95});c.solid(a*1.50,a*2.02,-0.58,-0.10);put(c,"pa-tripod",a*3.06,0,-2.16,{yaw:a*-0.62});}c.solid(-3.5,-2.75,-2.6,-1.85);c.solid(2.75,3.5,-2.6,-1.85);
  // 믹서와 노트북이 놓인 탁자
  c.box(1.06,0.026,0.52,c.surf("oak",{c:0xc9ad88}),-1.2,0.735,2.30);for(const x of [-0.50,0.50])for(const z of [-0.22,0.22])bits.box(0.03,0.72,0.03,0x1f2023,-1.2+x,0.36,2.30+z);
  bits.box(0.56,0.055,0.40,0x2a2d33,-1.36,0.785,2.30,0,-0.10);for(let i=0;i<8;i++){const x=-1.58+i*0.063;for(let k=0;k<4;k++)bits.box(0.014,0.018,0.014,[0xc9482f,0x4a6fa5,0xd5d8da,0xe0b23c][k],x,0.826-k*0.004,2.44-k*0.05);bits.box(0.006,0.004,0.13,0x0f1012,x,0.812,2.20);bits.box(0.016,0.016,0.026,0xe9e9e5,x,0.814,2.16+((i*5)%7)*0.014);}
  put(c,"laptop",-0.90,0.748,2.32,{yaw:PI-0.2,c:0x3a3d41});c.solid(-1.75,-0.65,2.0,2.6);const led=new Q.InstancedMesh(new Q.BoxGeometry(0.018,0.008,0.012),new Q.MeshBasicMaterial({color:0x39d98a}),8),mt=new Q.Matrix4();for(let i=0;i<8;i++)led.setMatrixAt(i,mt.makeTranslation(-1.58+i*0.063,0.836,2.475));c.add(led,0,0,0,{cast:false});
  // 바닥에 늘어진 케이블 둘
  for(const q of [[[-2.95,0.02,-0.95],[-2.3,0.012,-0.2],[-1.5,0.012,0.5],[-1.45,0.012,1.4],[-1.5,0.012,2.1]],[[2.95,0.02,-0.95],[2.2,0.012,0.0],[0.9,0.012,0.75],[-0.4,0.012,1.5],[-1.0,0.012,2.1]]])c.add(new Q.Mesh(new Q.TubeGeometry(new Q.CatmullRomCurve3(q.map(p=>new Q.Vector3(...p))),28,0.0065,5),c.mat(0x17181a,0.6)),0,0,0,{cast:false});
  // 문과 연습 중 표시등
  put(c,"door-steel-in",-3.496,0,2.0,{yaw:PI/2,c:0x59636b});pics.pic(0.25,0.10,"b102",-3.44,1.62,1.32,PI/2);put(c,"extinguisher",-3.34,0,1.30,{yaw:PI/2});c.solid(-3.5,-3.2,1.16,1.44);
  const sign=c.mat(0xf3e9e4,0.5,{emissive:0xd6362c,emissiveIntensity:0.25}),box=c.box(0.05,0.15,0.46,sign,-3.47,2.30,2.0,{cast:false});box.userData.live=true;
  bits.mesh(new Q.MeshStandardMaterial({vertexColors:true,roughness:0.55}));pics.mesh(new Q.MeshStandardMaterial({map:sheet(c),roughness:0.7,alphaTest:0.5}));
  let still=true;c.anim(t=>{const on=busy(),p=API.playing,beat=on?Math.abs(Math.sin(t*PI*2)):0,dr=on&&(p==="drums"||p==="all");
    if(!on&&still)return;still=!on;cym.forEach((m,i)=>{m.rotation.z=(i===1?-0.10:i===2?0.12:0)+(dr?Math.sin(t*9+i*2)*0.12:0);});
    g1.set(-3.22,0,-0.95,{s:on&&(p==="guitar"||p==="all")?1+beat*0.03:1});g2.set(3.20,0,-0.95,{s:1.08*(on&&(p==="bass"||p==="all")?1+beat*0.04:1)});sign.emissiveIntensity=on?1.6:0.25;});
  cym[1].rotation.z=-0.10;cym[2].rotation.z=0.12;
}
function buildJam(c){
  if(window.RoomLook&&c.part)dressJam(c);else{plain(c,0x6a6e73,[[2.5,0.15,1.9,0x34363b,0,0.075,-1.62],[0.56,0.56,0.42,0x7a1f24,0,0.45,-1.5],[0.4,0.36,0.4,0x7a1f24,0.55,0.6,-1.35],[0.36,1.0,0.76,0x2a2b2d,-3.22,0.5,-0.95],[0.36,1.0,0.8,0x5a4a35,3.2,0.5,-0.95],[0.36,0.1,1.3,0x1b1c20,2.72,0.9,1.3],[1.06,0.75,0.52,0x8a6f52,-1.2,0.37,2.3],[0.04,2.1,0.9,0x59636b,-3.48,1.05,2.0]]);
    for(const q of [[-1.25,1.25,-2.6,-0.66],[-3.5,-2.72,-1.4,0.24],[2.72,3.5,-1.4,0.24],[2.45,3.5,0.55,2.05],[-1.75,-0.65,2.0,2.6]])c.solid(...q);}

  const part=(id,msg)=>()=>{if(!play(id))return L("지금 연주가 울리는 중이다. 끝나고 잡자.","Something is still playing. Wait for it to finish.");API.tried[id]=1;return msg;};
  c.spot({id:"drums",x:0,z:-0.5,n:L("드럼 치기","Play the drums"),fn:part("drums",L("드럼 스틱을 잡았다. 쿵 짝 쿵쿵 짝.","You pick up the sticks. Boom, clap, boom boom, clap."))});
  c.spot({id:"guitar",x:-2.4,z:-0.6,n:L("기타 치기","Play the guitar"),fn:part("guitar",L("앰프를 켜고 파워 코드를 긁었다. 방이 꽉 찬다.","You switch on the amp and hit power chords. The room fills up."))});
  c.spot({id:"bass",x:2.4,z:-0.6,n:L("베이스 치기","Play the bass"),fn:part("bass",L("베이스를 잡았다. 티는 안 나도 빠지면 다들 안다.","You take the bass. Nobody notices it until it is gone."))});
  c.spot({id:"keys",x:2.1,z:1.3,r:0.9,n:L("건반 치기","Play the keyboard"),fn:part("keys",L("건반으로 코드를 짚었다. 곡이 갑자기 부드러워졌다.","You lay down chords on the keys. The song suddenly softens."))});
  c.spot({id:"mic",x:0,z:0.95,r:0.7,n:L("마이크 잡기","Take the mic"),fn:()=>L("아, 아. 마이크 테스트. 하나 둘 셋. 목소리가 생각보다 크게 나와서 조금 놀랐다.","Check, check. One two three. Your voice comes out louder than expected and you jump a little.")});
  c.spot({id:"jam",x:-1.2,z:1.55,r:0.9,n:L("합주 시작하기","Start the full rehearsal"),fn:()=>{const n=Object.keys(API.tried).length;
    if(n<4)return L("합주를 하려면 드럼, 기타, 베이스, 건반을 한 번씩 잡아 보세요. (지금 {#}/4)","To rehearse together, try the drums, guitar, bass and keyboard once each. ({#}/4 so far)",n);
    if(!play("all",2))return L("지금 연주가 울리는 중이다. 끝나고 잡자.","Something is still playing. Wait for it to finish.");
    API.jammed=true;K.snd("good");
    return joined()?L("네 파트가 한 박자에 들어왔다. 한 곡이 완성됐다. 나가면 오늘 동아리 활동으로 기록돼요.","All four parts land on the same beat. A song comes together. It counts as today's club activity when you leave.")
      :L("네 파트가 한 박자에 들어왔다. 한 곡이 완성됐다. 단풍에 가입하면 합주가 동아리 활동으로 기록돼요.","All four parts land on the same beat. A song comes together. Join Danfung and rehearsals will count as club activity.");}});
  c.spot({id:"toroom",x:-2.9,z:2.0,r:0.8,n:L("동방 B102로 가기","Go to club room B102"),fn:()=>{setTimeout(()=>Rooms.open("danfung"),0);return false;}});
}

const joined=()=>T(()=>window.Clubs.state().joined.includes("danfung"),false);
// 방을 완전히 나갈 때(방 사이 이동이 아닐 때) 합주를 동아리 활동으로 기록한다. 하루 한 번은 Clubs가 지킨다
function leave(switching){if(switching||!API.jammed)return;API.jammed=false;API.tried={};
  if(!joined())return;
  T(()=>{const g=window.__g,b=g.BYDONG.get("36");if(!window.Clubs.state().day.act.danfung)window.Clubs.activity("danfung",b);});}

const COMMON={dong:"36",icon:"🎸",onClose:leave,far:30};
Rooms.register("danfung",Object.assign({},COMMON,{
  // The rounded end of the driveway extends beyond the lane query.
  signSite:{from:[10.8,738.8],x:11.3,z:739.3,ry:Math.PI/4},
  kits:["in-food-band","indoor-store","indoor-fix","indoor-door","indoor-small"],
  n:L("단풍 동방","Danfung club room"),sub:L("36동 B102호, 공대 밴드 단풍","Bldg 36 B102, Danfung Engineering Band"),
  sign:[L("🎸 단풍 동방","🎸 Danfung"),L("36동 B102, B101 합주실","Bldg 36 B102, B101")],
  enter:L("🎸 단풍 동방 들어가기 (36동 B102)","🎸 Enter the Danfung club room (Bldg 36 B102)"),
  bounds:{x0:-3.2,x1:3.2,z0:-2.3,z1:2.3},h:2.5,spawn:{x:1.2,z:0.5,yaw:Math.PI},
  cams:[{id:"wide",n:L("방 전체","Whole room"),pos:[2.9,2.1,2.0],look:[-1.2,0.9,-0.6]},{id:"board",n:L("칠판","Board"),pos:[-0.5,1.5,0.2],look:[-0.5,1.45,-2.3]}],
  build:buildRoom}));
Rooms.register("danfung-jam",Object.assign({},COMMON,{hidden:true,
  kits:["in-food-band","indoor-fix","indoor-door","indoor-small"],
  n:L("단풍 합주실","Danfung rehearsal room"),sub:L("36동 B101호, 악기를 잡아 보세요","Bldg 36 B101. Pick up an instrument"),
  bounds:{x0:-3.5,x1:3.5,z0:-2.6,z1:2.6},h:2.6,bg:0x0e0f12,spawn:{x:-1.7,z:0.9,yaw:Math.PI/2},
  cams:[{id:"wide",n:L("방 전체","Whole room"),pos:[-3.0,2.2,2.3],look:[0.8,0.8,-1.2]},{id:"drums",n:L("드럼","Drums"),pos:[0,1.5,0.9],look:[0,0.8,-1.7]}],
  build:buildJam}));
})();
