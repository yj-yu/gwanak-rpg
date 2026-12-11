/* 36동 공대 밴드 단풍 동방(B102)과 합주실(B101) (room-danfung.js) — rooms.js 위에 올린 방 둘
   방 번호는 동아리 자료(clubs-data.js)에 적힌 실제 호수이고, 안의 가구와 배치는 사진 없이 지어낸 것이다(실제와 다를 수 있음).
   동방: 소파, 낮은 탁자, 악기 보관함, 셋리스트 칠판, 통기타, 간식 냉장고, 공연 사진, 깃발.
   합주실: 드럼, 기타 앰프, 베이스 앰프, 건반, 마이크, 믹서. 악기를 잡으면 두 마디를 연주하고(Web Audio 합성, 음원 파일 없음),
     네 악기를 다 잡아 본 뒤 믹서에서 합주를 하면 나갈 때 단풍 부원은 오늘 동아리 활동(Clubs.activity)으로 기록된다.
   곡 이름은 지어낸 것이고 가사는 없다. 쉬는 틈 로드(idle-mods.js, rooms.js 뒤). API: window.RoomDanfung = {tried, jammed, play(part)} */
(function(){
"use strict";
if(window.RoomDanfung||!window.Rooms||Rooms.off||!window.PlayKit)return;
const K=window.PlayKit,{L,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const API=window.RoomDanfung={tried:{},jammed:false};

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
function planks(k,w,h){k.fillStyle="#b08a5e";k.fillRect(0,0,w,h);for(let y=0;y<h;y+=32){for(let x=(y/32%2)*48-48;x<w;x+=96){
  k.fillStyle=`hsl(${28+Math.random()*6},${34+Math.random()*10}%,${50+Math.random()*10}%)`;k.fillRect(x+1,y+1,94,30);}}}
function carpet(k,w,h){k.fillStyle="#56617a";k.fillRect(0,0,w,h);for(let i=0;i<2600;i++){k.fillStyle=Math.random()<0.5?"rgba(255,255,255,.05)":"rgba(0,0,0,.09)";k.fillRect(Math.random()*w,Math.random()*h,2,2);}}
function foam(k,w,h){k.fillStyle="#4a4d57";k.fillRect(0,0,w,h);const n=8,s=w/n;for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const g=k.createLinearGradient(i*s,j*s,(i+1)*s,(j+1)*s);g.addColorStop(0,"#7c808c");g.addColorStop(1,"#484b55");k.fillStyle=g;k.fillRect(i*s+2,j*s+2,s-4,s-4);
  k.strokeStyle="rgba(0,0,0,.35)";k.beginPath();if((i+j)%2){for(let x=1;x<4;x++){k.moveTo(i*s+x*s/4,j*s+3);k.lineTo(i*s+x*s/4,(j+1)*s-3);}}else{for(let y=1;y<4;y++){k.moveTo(i*s+3,j*s+y*s/4);k.lineTo((i+1)*s-3,j*s+y*s/4);}}k.stroke();}}
function banner(k,w,h){k.fillStyle="#7a1f1a";k.fillRect(0,0,w,h);k.fillStyle="#f6d9a8";k.textAlign="center";
  k.font="96px "+F;k.fillText("🍁",w*0.16,h*0.66);k.font="bold 92px "+F;k.fillText(tr(L("단풍","Danfung")),w*0.56,h*0.56);
  k.font="30px "+F;k.fillText(tr(L("공과대학 밴드","Engineering Band")),w*0.56,h*0.82);}
function setlist(k,w,h){k.fillStyle="#f7f7f2";k.fillRect(0,0,w,h);k.strokeStyle="#9aa0a8";k.lineWidth=10;k.strokeRect(5,5,w-10,h-10);
  k.fillStyle="#b3261e";k.font="bold 40px "+F;k.fillText(tr(L("이번 주 셋리스트","This week's setlist")),36,64);
  k.fillStyle="#1f2a44";k.font="32px "+F;
  [L("1. 버들골 블루스","1. Beodeulgol Blues"),L("2. 셔틀은 떠나고","2. The Shuttle Has Left"),L("3. 301동 오르막","3. Uphill to Bldg 301"),L("4. 종강 (앵콜)","4. Last Day of Term (encore)")].forEach((s,i)=>k.fillText(tr(s),44,118+i*43));
  k.fillStyle="#2f7d5b";k.font="26px "+F;k.fillText(tr(L("합주는 B101, 끝나면 줄 정리!","Rehearsal in B101. Coil the cables after!")),44,h-24);}
function doorTex(label,col){return (k,w,h)=>{k.fillStyle="#"+col.toString(16).padStart(6,"0");k.fillRect(0,0,w,h);k.strokeStyle="rgba(0,0,0,.3)";k.lineWidth=6;k.strokeRect(10,10,w-20,h-20);
  k.fillStyle="#d9d4c6";k.fillRect(w*0.2,h*0.16,w*0.6,h*0.12);k.fillStyle="#222";k.textAlign="center";k.font="bold 30px "+F;k.fillText(label,w/2,h*0.245);
  k.fillStyle="#c9c9c9";k.beginPath();k.arc(w*0.82,h*0.55,10,0,7);k.fill();};}
function photo(i){return (k,w,h)=>{k.fillStyle="#fbfaf5";k.fillRect(0,0,w,h);const hue=[12,205,280,38,150,330][i%6];
  const g=k.createLinearGradient(0,0,0,h*0.78);g.addColorStop(0,`hsl(${hue},55%,22%)`);g.addColorStop(1,`hsl(${hue},70%,48%)`);k.fillStyle=g;k.fillRect(8,8,w-16,h*0.74);
  k.fillStyle="rgba(255,240,200,.85)";for(let j=0;j<3;j++){k.beginPath();k.arc(w*(0.25+j*0.25),h*0.2,5,0,7);k.fill();}
  k.fillStyle="#15151a";for(let j=0;j<4;j++){const x=w*(0.2+j*0.2);k.beginPath();k.arc(x,h*0.5,7,0,7);k.fill();k.fillRect(x-6,h*0.54,12,h*0.2);}};}

/* ───────── 공용 소품 ───────── */
function door(c,x,z,ry,label,col){c.panel(0.92,2.02,c.mat(0xffffff,0.7,{map:c.tex(256,512,doorTex(label,col))}),x,1.01,z,{ry});}
function guitar(c,x,z,ry,body,lean){const g=c.group(x,0,z,ry);g.rotation.x=-(lean||0.16);
  c.box(0.34,0.44,0.07,c.mat(body,0.45),0,0.36,0,{to:g});c.box(0.06,0.62,0.035,c.mat(0x6b4426,0.6),0,0.86,0,{to:g});c.box(0.09,0.16,0.035,c.mat(0x1c1c20,0.6),0,1.24,0,{to:g});return g;}
function amp(c,x,z,ry,w,h,col){const g=c.group(x,0,z,ry);c.box(w,h,0.36,c.mat(col,0.85),0,h/2,0,{to:g});
  const gr=c.panel(w*0.86,h*0.68,c.mat(0x3b3a36,0.95),0,h*0.42,0.185,{to:g});c.box(w*0.86,0.07,0.02,c.mat(0xcfc7b0,0.5),0,h*0.88,0.185,{to:g});return gr;}
function stand(c,x,z,h){c.cyl(0.015,0.015,h,c.mat(0x8f949c,0.4,{metalness:0.6}),x,h/2,z,{seg:6,cast:false});}

/* ───────── 동방 B102 ───────── */
function buildRoom(c){
  c.shell({floor:c.mat(0xffffff,0.75,{map:c.tex(256,256,planks,3,2)}),wall:0xe9e2d3,ceil:0xdcd8cf,lights:[[-1.2,0],[1.6,0]]});
  c.panel(2.6,1.7,c.mat(0x8a2e2a,0.98),-1.3,0.012,0.1,{rx:-Math.PI/2});
  // 소파와 낮은 탁자
  const sf=c.mat(0x5d6b52,0.95);c.box(0.85,0.42,2.1,sf,-2.72,0.21,0);c.box(0.22,0.55,2.1,sf,-3.06,0.68,0);
  c.box(0.85,0.2,0.2,sf,-2.72,0.52,-1.05);c.box(0.85,0.2,0.2,sf,-2.72,0.52,1.05);
  c.box(0.5,0.12,0.5,c.mat(0xe2a13a,0.9),-2.7,0.48,0.5,{ry:0.3});c.solid(-3.2,-2.3,-1.2,1.2);
  c.box(0.6,0.36,1.1,c.mat(0x5a3d22,0.7),-1.55,0.18,0);c.box(0.66,0.04,1.16,c.mat(0x7a5632,0.55),-1.55,0.38,0);
  c.box(0.24,0.012,0.32,c.mat(0xf5f2e8,0.9),-1.5,0.407,-0.25,{ry:0.2,cast:false});c.box(0.2,0.09,0.14,c.mat(0xd9482f,0.6),-1.6,0.445,0.3);c.solid(-1.9,-1.2,-0.6,0.6);
  // 칠판, 보관함, 통기타
  c.panel(1.8,1.12,c.mat(0xffffff,0.5,{map:c.tex(512,320,setlist)}),-0.5,1.45,-2.285);
  const lk=[0x4f6d8f,0x9c4a3a,0x55795a,0xb8923f];for(let i=0;i<4;i++){c.box(0.5,1.8,0.45,c.mat(lk[i],0.6),1.2+i*0.52,0.9,-2.06);c.box(0.03,0.12,0.02,c.mat(0xd8d8d8,0.4),1.38+i*0.52,1.0,-1.83,{cast:false});}
  c.solid(0.95,3.2,-2.3,-1.8);
  guitar(c,-2.75,-1.98,0.25,0xc98a3c);guitar(c,-2.2,-2.02,-0.1,0x8c5a2b);c.solid(-3.2,-1.9,-2.3,-1.65);
  // 냉장고, 깃발, 사진 줄, 문
  c.box(0.5,0.85,0.5,c.mat(0xf1f1ee,0.4),2.9,0.43,1.35);c.cyl(0.07,0.08,0.18,c.mat(0x2e3138,0.4),2.9,0.94,1.35);c.solid(2.6,3.2,1.05,1.65);
  c.panel(1.7,0.64,c.mat(0xffffff,0.8,{map:c.tex(512,192,banner)}),-3.185,1.85,0,{ry:Math.PI/2});
  for(let i=0;i<6;i++)c.panel(0.26,0.3,c.mat(0xffffff,0.7,{map:c.tex(96,112,photo(i))}),-2.4+i*0.5,1.55+(i%2)*0.06,2.285,{ry:Math.PI,rz:(i%2?0.06:-0.05)});
  c.box(3.0,0.008,0.008,c.mat(0x6b5d52,0.8),-1.15,1.76,2.28,{cast:false});
  door(c,3.185,-0.6,-Math.PI/2,"B101",0x93a0b3);door(c,2.2,2.285,Math.PI,"B102",0x7a6a55);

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
function buildJam(c){
  c.shell({floor:c.mat(0xffffff,0.98,{map:c.tex(256,256,carpet,4,3)}),wall:c.mat(0xffffff,0.98,{map:c.tex(256,256,foam,4,1.5)}),ceil:0x6a6d76,
    lights:[[0,-0.6,0xffe9cf,1.5],[-2,1.2,0xffe0cc,1.1],[2,1.2,0xd6e4ff,1.1]],amb:1.5});
  const chrome=c.mat(0xb9bec6,0.3,{metalness:0.7}),black=c.mat(0x1b1c20,0.7),brass=c.mat(0xc9a23f,0.35,{metalness:0.6});
  // 드럼
  c.box(2.4,0.15,1.7,c.mat(0x3b2d22,0.8),0,0.075,-1.7);
  const shell=c.mat(0x8f1d1d,0.4);
  c.cyl(0.28,0.28,0.42,shell,0,0.45,-1.6,{rx:Math.PI/2});c.cyl(0.285,0.285,0.02,c.mat(0xf2efe6,0.6),0,0.45,-1.385,{rx:Math.PI/2,cast:false});
  c.cyl(0.17,0.17,0.13,chrome,-0.42,0.78,-1.3);c.cyl(0.14,0.14,0.16,shell,-0.2,0.9,-1.62);c.cyl(0.15,0.15,0.17,shell,0.2,0.9,-1.62);c.cyl(0.2,0.2,0.36,shell,0.55,0.6,-1.35);
  const cym=[[-0.8,1.22,-1.85,0.25],[0.82,1.28,-1.85,0.27],[-0.75,0.98,-1.25,0.17]].map(([x,y,z,r])=>{stand(c,x,z,y);return c.cyl(r,r,0.012,brass,x,y,z);});
  c.cyl(0.17,0.17,0.07,black,0,0.62,-2.2);stand(c,0,-2.2,0.6);c.solid(-1.2,1.2,-2.6,-0.85);
  // 앰프, 기타, 베이스
  const g1=amp(c,-3.1,-0.9,Math.PI/2,0.72,0.62,0x26272c);guitar(c,-3.05,-0.1,Math.PI/2,0xb3261e,0.2);c.solid(-3.5,-2.75,-1.4,0.2);
  const g2=amp(c,3.1,-0.9,-Math.PI/2,0.7,0.95,0x2f3136);guitar(c,3.05,-0.05,-Math.PI/2,0x2b4a7a,0.2);c.solid(2.75,3.5,-1.4,0.2);
  // 건반
  c.box(0.36,0.08,1.25,black,2.75,0.86,1.3);c.box(0.2,0.012,1.15,c.mat(0xf4f2ea,0.4),2.68,0.906,1.3,{cast:false});
  c.box(0.03,0.86,0.03,chrome,2.75,0.43,0.85,{rx:0.5});c.box(0.03,0.86,0.03,chrome,2.75,0.43,1.75,{rx:-0.5});c.solid(2.45,3.5,0.6,2.0);
  // 마이크, 믹서, 스피커
  stand(c,0,0.3,1.42);c.cyl(0.035,0.028,0.16,black,0,1.46,0.34,{rx:1.1});c.cyl(0.16,0.16,0.02,black,0,0.01,0.3,{cast:false});c.solid(-0.12,0.12,0.18,0.42);
  c.box(0.9,0.72,0.5,c.mat(0x4a4038,0.8),-1.2,0.36,2.3);c.box(0.7,0.06,0.4,c.mat(0x2a2d34,0.5),-1.2,0.76,2.3,{rx:-0.18});
  const led=c.mat(0x1c1c20,0.5,{emissive:0x39d98a,emissiveIntensity:0.9});for(let i=0;i<6;i++)c.box(0.03,0.02,0.03,led,-1.45+i*0.1,0.81,2.2,{cast:false});c.solid(-1.7,-0.7,2.0,2.6);
  for(const sx of [-3.1,3.1]){stand(c,sx,-2.2,1.3);c.box(0.42,0.62,0.36,black,sx,1.55,-2.2,{ry:sx<0?0.6:-0.6});}c.solid(-3.5,-2.85,-2.6,-1.95);c.solid(2.85,3.5,-2.6,-1.95);
  // 문, 표시등
  door(c,-3.485,2.0,Math.PI/2,"B102",0x7a6a55);
  const sign=c.mat(0xffffff,0.6,{emissive:0xd6362c,emissiveIntensity:0.25});c.box(0.02,0.16,0.5,sign,-3.48,2.2,2.0,{cast:false});

  c.anim(t=>{const on=busy(),p=API.playing,beat=on?Math.abs(Math.sin(t*Math.PI*2)):0;
    const dr=on&&(p==="drums"||p==="all");cym.forEach((m,i)=>{m.rotation.z=dr?Math.sin(t*9+i*2)*0.12:0;});
    g1.scale.setScalar(on&&(p==="guitar"||p==="all")?1+beat*0.035:1);g2.scale.setScalar(on&&(p==="bass"||p==="all")?1+beat*0.045:1);
    sign.emissiveIntensity=on?1.6:0.25;});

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

const COMMON={dong:"36",icon:"🎸",onClose:leave};
Rooms.register("danfung",Object.assign({},COMMON,{
  n:L("단풍 동방","Danfung club room"),sub:L("36동 B102호, 공대 밴드 단풍","Bldg 36 B102, Danfung Engineering Band"),
  sign:[L("🎸 단풍 동방","🎸 Danfung"),L("36동 B102, B101 합주실","Bldg 36 B102, B101")],
  enter:L("🎸 단풍 동방 들어가기 (36동 B102)","🎸 Enter the Danfung club room (Bldg 36 B102)"),
  bounds:{x0:-3.2,x1:3.2,z0:-2.3,z1:2.3},h:2.5,spawn:{x:1.2,z:0.5,yaw:Math.PI},
  cams:[{id:"wide",n:L("방 전체","Whole room"),pos:[2.9,2.1,2.0],look:[-1.2,0.9,-0.6]},{id:"board",n:L("칠판","Board"),pos:[-0.5,1.5,0.2],look:[-0.5,1.45,-2.3]}],
  build:buildRoom}));
Rooms.register("danfung-jam",Object.assign({},COMMON,{hidden:true,
  n:L("단풍 합주실","Danfung rehearsal room"),sub:L("36동 B101호, 악기를 잡아 보세요","Bldg 36 B101. Pick up an instrument"),
  bounds:{x0:-3.5,x1:3.5,z0:-2.6,z1:2.6},h:2.6,bg:0x0e0f12,spawn:{x:-1.7,z:0.9,yaw:Math.PI/2},
  cams:[{id:"wide",n:L("방 전체","Whole room"),pos:[-3.0,2.2,2.3],look:[0.8,0.8,-1.2]},{id:"drums",n:L("드럼","Drums"),pos:[0,1.5,0.9],look:[0,0.8,-1.7]}],
  build:buildJam}));
})();
