/* 138동 컴퓨터연구소 3D 실내 공간: 5층 SNUPI 연구실 512호 & 6층 민상렬 홀 (snupi-lab.js) — window.SnupiLab
   건물 안으로 직접 들어가 걸어 다닐 수 있는 고품질 Three.js 3D 실내 공간 모듈 (쉬는 틈 idle-mods.js 로드, 초기 부팅 용량 0B).
   1) 5층 SNUPI 연구실 512호 (room: "512"):
      - 노출 콘크리트 천장, 케이블 트레이, 4-Way 천장형 에어컨, 연속 일자형 LED 조명, 따뜻한 회색 카펫 타일
      - 전면 통유리 화이트보드 벽면, 크림 베이지 라운드 파티션 데스크 8석, 헤드레스트 메쉬 의자, 듀얼 스튜디오 모니터
      - 이동식 롤링 화이트보드, 2단 원통형 360도 공기청정기(회전 클린부스터), 롤스크린 뒤로 펼쳐지는 관악산 창가
      - SNUPI 로보틱스 코너: 4족 보행 로봇 Snoopy, 휴머노이드 Charlie Brown, 관절 로봇팔 워크벤치, 마스코트 Derpy
   2) 6층 민상렬 홀 (room: "hall"):
      - 270도 다각형 통유리 커튼월과 브론즈 멀리언, 원형 구조 기둥, 대형 스피커 바, 짙은 천장의 매립 선형 조명
      - 85인치 대형 4K 스탠드 스크린(클릭으로 관악산 풍경 / SNUPI 세미나 / 민상렬 홀 콘서트 슬라이드 전환)
      - 내추럴 오크 세미나 테이블과 크림 베이지 의자, 클래식 콘서트용 그랜드 피아노
      - 유리 난간과 단풍 화분이 어우러진 6층 야외 옥상 정원 테라스 + 3D 다층 관악산 파노라마 전망
   3) 조작 및 감상 기능:
      - WASD / 화살표 이동, 드래그 시점 회전, 휠 줌, 바닥 클릭 자동 이동, 3인칭/1인칭 전환(V), 깔끔 포토 모드(H)
      - 4가지 창밖 분위기 실시간 전환: ☀️ 맑은 낮 / 🌧️ 비 오는 관악산 / 🌅 황금 노을 / 🌙 밤 야경
      - 5F <-> 6F 엘리베이터 층 이동, 의자 앉기 및 주요 지점 클릭/E 둘러보기
   저장: localStorage gwanak-snupilab-v1 + RPGSave.register("snupilab"). ?snupilab=0 끄기.
   API: window.SnupiLab = { ready, off, ROOMS, MOODS, open, close, switchRoom, setMood, setViewMode, setCam, isOpen, state, S } */
(function(){
"use strict";
if(window.SnupiLab)return;
const API=window.SnupiLab={ready:false};
if(typeof document==="undefined"||/[?&]snupilab=0/.test(location.search)){API.off=true;return;}
const K=window.PlayKit;if(!K){console.warn("snupi-lab.js: play-kit.js가 먼저 필요");API.off=true;return;}
const {L,E,T}=K;
const EN=()=>T(()=>window.I18N&&I18N.lang==="en",false);
const tr=s=>EN()?T(()=>I18N.t(s),s):s;
const $=id=>document.getElementById(id);

const ST=K.store("snupilab",()=>({v:1,visits512:0,visitsHall:0,lastRoom:"512",lastMood:"auto"}));
const S=()=>ST.S;API.S=S;

const ROOMS={
  "512":{
    id:"512",floor:"5F",
    n:L("SNUPI 연구실 512호","SNUPI Lab Room 512"),
    sub:L("138동 컴퓨터연구소 5층 | 관악산 전망 연구 공간","Bldg 138 5F | AI & Robotics Research Studio"),
    bounds:{x0:-7.1,x1:7.1,z0:-5.1,z1:5.1},
    spawn:{x:-0.45,z:3.1,yaw:Math.PI},
    cams:[
      {id:"wide",n:L("전체 뷰","Overview"),pos:[3.5,1.88,4.7],look:[-2.0,1.45,-4.0]},
      {id:"desks",n:L("연구원 데스크","Desks"),pos:[0.1,1.72,3.4],look:[-4.2,1.15,-2.2]},
      {id:"robots",n:L("로봇 코너","Robots"),pos:[1.5,1.72,0.5],look:[4.9,1.0,-3.6]},
      {id:"window",n:L("관악산 창가","Gwanaksan"),pos:[0.0,1.78,-1.2],look:[0.0,3.2,-35.0]},
      {id:"board",n:L("화이트보드","Whiteboard"),pos:[-1.2,1.65,2.2],look:[-7.2,1.5,-0.6]}
    ]
  },
  "hall":{
    id:"hall",floor:"6F",
    n:L("민상렬 홀","Min Sang-ryul Hall"),
    sub:L("138동 컴퓨터연구소 6층 | 270도 통유리 관악산 전망 홀 & 옥상 정원","Bldg 138 6F | 270-Degree Panoramic Gwanaksan Hall & Rooftop Garden"),
    bounds:{x0:-8.1,x1:8.1,z0:-10.8,z1:5.8},
    spawn:{x:0.45,z:3.1,yaw:Math.PI},
    cams:[
      {id:"wide",n:L("홀 전체","Hall View"),pos:[4.5,2.05,4.95],look:[-1.4,1.95,-7.2]},
      {id:"seminar",n:L("세미나 테이블","Seminar"),pos:[2.3,1.85,3.8],look:[-2.2,1.55,-4.8]},
      {id:"vista",n:L("관악산 파노라마","Panorama"),pos:[0.0,2.0,0.8],look:[0.0,3.4,-36.0]},
      {id:"terrace",n:L("야외 옥상 정원","Terrace"),pos:[1.5,1.88,-9.4],look:[-2.0,3.6,-55.0]},
      {id:"screen",n:L("85인치 스크린","Screen"),pos:[-1.2,1.75,0.6],look:[-4.6,1.8,-4.9]}
    ]
  }
};
API.ROOMS=ROOMS;

const MOODS={
  day:{id:"day",i:"☀️",n:L("맑은 낮","Clear Day"),skyTop:0x3f8ae0,skyBot:0xd8effd,fog:0xc6dff2,fogNear:34,fogFar:175,sunCol:0xfff6e5,sunInt:1.35,vistaCol:0xfff9ee,vistaInt:1.15,hemiSky:0xe3f3ff,hemiGnd:0xa89a86,hemiInt:1.05,inInt:0.55,sunPos:[14,18,-28],rain:false,stars:false},
  mist:{id:"mist",i:"🌧️",n:L("비 오는 관악산","Misty Rain"),skyTop:0x9eb0b8,skyBot:0xe2eaec,fog:0xd0dbde,fogNear:20,fogFar:118,sunCol:0xe8f0f4,sunInt:0.55,vistaCol:0xdce8ec,vistaInt:0.95,hemiSky:0xe2ecee,hemiGnd:0x969a96,hemiInt:1.15,inInt:0.85,sunPos:[8,16,-24],rain:true,stars:false},
  sunset:{id:"sunset",i:"🌅",n:L("황금 노을","Golden Dusk"),skyTop:0x3b447d,skyBot:0xf6a36b,fog:0xeaa880,fogNear:32,fogFar:170,sunCol:0xffa964,sunInt:1.4,vistaCol:0xffbe82,vistaInt:1.1,hemiSky:0xffcfa0,hemiGnd:0x7a5f50,hemiInt:0.9,inInt:0.75,sunPos:[-22,9,-26],rain:false,stars:false},
  night:{id:"night",i:"🌙",n:L("밤 야경","Night View"),skyTop:0x0a1124,skyBot:0x1c2c4c,fog:0x132038,fogNear:28,fogFar:150,sunCol:0x88a8e6,sunInt:0.24,vistaCol:0x6080b8,vistaInt:0.42,hemiSky:0x3a4f78,hemiGnd:0x2b2824,hemiInt:0.55,inInt:1.35,sunPos:[10,14,-24],rain:false,stars:true}
};
API.MOODS=MOODS;

/* ───────── 런타임 상태 ───────── */
let ov=null,cv=null,renderer=null,camera=null;
let openFlag=false,curRoom="512",curMood="mist",viewMode="third",hideUI=false,hallSlide=0;
let rafId=0,lastT=0,animT=0,built={};
let camYaw=0.22,camPitch=0.06,camDist=3.0,freeCam=null;
let avatar={x:-0.45,z:3.1,yaw:Math.PI,tx:null,tz:null,sit:null,bob:0};
let keys={},dragging=false,dragMoved=false,lx=0,ly=0,ray=null,ndc=null;
let curToastTimer=0,keyDownFn=null,keyUpFn=null,resizeFn=null;

function isOpen(){return openFlag;}
API.isOpen=isOpen;
API.state=()=>({open:openFlag,room:curRoom,mood:curMood,viewMode,hideUI,hallSlide,avatar:{x:avatar.x,z:avatar.z}});

/* ───────── 절차적 캔버스 텍스처 ───────── */
function mkCanvasTex(w,h,drawFn,repX,repY){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d");
  if(g)drawFn(g,w,h);
  const t=new THREE.CanvasTexture(c);
  if(repX||repY){
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(repX||1,repY||1);
  }
  if(renderer&&renderer.capabilities&&renderer.capabilities.getMaxAnisotropy){
    t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  }
  return t;
}

function texWood(){
  return mkCanvasTex(512,512,(g,w,h)=>{
    g.fillStyle="#d4b183";g.fillRect(0,0,w,h);
    const rows=8,rh=h/rows;
    const tones=["#d9b789","#ceaa7b","#dfbE92","#c8a272","#d6b384"];
    for(let r=0;r<rows;r++){
      const off=(r%2)*110;
      for(let c=-1;c<4;c++){
        const x=c*180+off,y=r*rh;
        g.fillStyle=tones[(r*3+c+9)%tones.length];
        g.fillRect(x+1,y+1,178,rh-2);
        g.strokeStyle="rgba(118,80,38,0.18)";g.lineWidth=1;
        for(let k=0;k<7;k++){
          g.beginPath();g.moveTo(x+2,y+6+k*(rh-10)/7);g.lineTo(x+176,y+6+k*(rh-10)/7+((k%2)?1:-1));g.stroke();
        }
        g.strokeStyle="rgba(92,62,32,0.32)";g.strokeRect(x+0.5,y+0.5,179,rh-1);
      }
    }
  },5,4);
}

function texCarpet(){
  return mkCanvasTex(256,256,(g,w,h)=>{
    g.fillStyle="#7e7974";g.fillRect(0,0,w,h);
    for(let y=0;y<2;y++)for(let x=0;x<2;x++){
      g.fillStyle=(x+y)%2?"#7a7570":"#837d78";
      g.fillRect(x*128,y*128,128,128);
      g.strokeStyle="rgba(45,42,40,0.2)";g.strokeRect(x*128+0.5,y*128+0.5,127,127);
    }
    for(let i=0;i<1600;i++){
      g.fillStyle=i%2?"rgba(255,255,255,0.045)":"rgba(20,18,16,0.055)";
      g.fillRect((i*37)%w,(i*73)%h,2,2);
    }
  },8,6);
}

function texConcrete(){
  return mkCanvasTex(512,512,(g,w,h)=>{
    g.fillStyle="#7b8088";g.fillRect(0,0,w,h);
    for(let y=0;y<4;y++)for(let x=0;x<2;x++){
      g.fillStyle=(x+y)%2?"#767b83":"#81868e";
      g.fillRect(x*256+1,y*128+1,254,126);
      g.strokeStyle="rgba(45,49,56,0.28)";g.strokeRect(x*256+0.5,y*128+0.5,255,127);
      // 폼타이 홀
      g.fillStyle="rgba(42,45,50,0.45)";
      for(const dx of [40,216])for(const dy of [30,98]){
        g.beginPath();g.arc(x*256+dx,y*128+dy,3.2,0,Math.PI*2);g.fill();
      }
    }
    for(let i=0;i<1200;i++){
      g.fillStyle=i%2?"rgba(255,255,255,0.03)":"rgba(0,0,0,0.04)";
      g.fillRect((i*53)%w,(i*97)%h,3,2);
    }
  },3,3);
}

function texPurifierMesh(){
  return mkCanvasTex(256,128,(g,w,h)=>{
    g.fillStyle="#f4f5f7";g.fillRect(0,0,w,h);
    // LG PuriCare 360 미세 흡입구 도트 패턴
    g.fillStyle="rgba(110,118,128,0.52)";
    for(let y=28;y<h-10;y+=8){
      for(let x=(y%16?4:0);x<w;x+=8){
        g.beginPath();g.arc(x,y,1.6,0,Math.PI*2);g.fill();
      }
    }
  },2,1);
}

function texWhiteboard(isWall){
  return mkCanvasTex(1024,512,(g,w,h)=>{
    // IMG_5011: 밝고 깨끗한 글로시 화이트 유리 보드 + 산뜻한 유리 패널 이음선 & 미니 연구 다이어그램
    g.fillStyle="#f9fbfd";g.fillRect(0,0,w,h);
    const sheen=g.createLinearGradient(0,0,w,h*0.7);
    sheen.addColorStop(0,"rgba(255,255,255,0.8)");sheen.addColorStop(0.5,"rgba(232,240,248,0.22)");sheen.addColorStop(1,"rgba(255,255,255,0.5)");
    g.fillStyle=sheen;g.fillRect(0,0,w,h);
    if(isWall){
      // 통유리 화이트보드 세로 패널 미세 이음선 (IMG_5011 왼쪽 벽!)
      g.strokeStyle="rgba(170,184,198,0.38)";g.lineWidth=2;
      for(let x=256;x<w;x+=256){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
      g.fillStyle="rgba(30,58,95,0.82)";g.font="bold 28px sans-serif";
      g.fillText("SNUPI LAB  |  World Foundation Models & Physical AI",54,74);
      const boxes=[[64,126,205,88,"Perception\n(Vision / Audio)"],[345,126,230,88,"World Model\n(Latent Rollout)"],[655,126,225,88,"Physical Action\n(Go2 / G1 / Arm)"]];
      boxes.forEach(([x,y,bw,bh,txt],idx)=>{
        g.fillStyle=["rgba(59,130,246,0.08)","rgba(16,185,129,0.08)","rgba(245,158,11,0.09)"][idx];
        g.fillRect(x,y,bw,bh);
        g.strokeStyle=["#3b82f6","#10b981","#f59e0b"][idx];g.lineWidth=3;
        g.strokeRect(x,y,bw,bh);
        g.fillStyle="#334155";g.font="bold 20px sans-serif";
        txt.split("\n").forEach((ln,i)=>g.fillText(ln,x+16,y+38+i*28));
        if(idx<2){
          g.strokeStyle="#64748b";g.beginPath();g.moveTo(x+bw+8,y+bh/2);g.lineTo(boxes[idx+1][0]-10,y+bh/2);g.stroke();
        }
      });
      g.strokeStyle="#0f766e";g.lineWidth=3;g.beginPath();
      for(let i=0;i<=36;i++){
        const px=72+i*11,py=410-Math.exp(-i/11)*115+Math.sin(i*0.9)*3;
        if(i===0)g.moveTo(px,py);else g.lineTo(px,py);
      }
      g.stroke();
      g.fillStyle="#64748b";g.font="17px monospace";
      g.fillText("L_world = E[ || s_{t+1} - f(s_t, a_t) ||^2 ]",72,448);
      const notes=[["#fef08a",665,288,"Go2 Demo OK!"],["#bbf7d0",795,296,"6F Seminar\nThu 14:00"],["#fecdd3",726,380,"Tea Time 3PM"]];
      notes.forEach(([col,x,y,t])=>{
        g.fillStyle=col;g.fillRect(x,y,116,70);
        g.fillStyle="#334155";g.font="bold 15px sans-serif";
        t.split("\n").forEach((l,i)=>g.fillText(l,x+10,y+26+i*20));
      });
    }else{
      // 이동식 화이트보드는 IMG_5011처럼 산뜻하고 넉넉한 여백 + 구석의 작은 SNUPI 메모!
      g.strokeStyle="rgba(180,192,204,0.35)";g.lineWidth=4;g.strokeRect(8,8,w-16,h-16);
      g.fillStyle="rgba(30,58,95,0.68)";g.font="bold 28px sans-serif";
      g.fillText("SNUPI 512  —  Our New Home!",48,68);
      g.strokeStyle="rgba(37,99,235,0.55)";g.lineWidth=3;
      g.strokeRect(52,102,220,76);g.strokeRect(326,102,220,76);
      g.beginPath();g.moveTo(276,140);g.lineTo(320,140);g.stroke();
      g.fillStyle="#334155";g.font="bold 20px sans-serif";
      g.fillText("World Model",92,147);g.fillText("Robot Policy",366,147);
      g.fillStyle="#fef08a";g.fillRect(830,360,136,84);
      g.fillStyle="#334155";g.font="bold 17px sans-serif";
      g.fillText("6F Hall",852,395);g.fillText("View Check!",846,422);
    }
  });
}

function texMonitor(kind){
  return mkCanvasTex(512,300,(g,w,h)=>{
    g.fillStyle=kind===1?"#0f172a":"#111827";g.fillRect(0,0,w,h);
    g.fillStyle="#1e293b";g.fillRect(0,0,w,28);
    g.fillStyle="#ef4444";g.beginPath();g.arc(16,14,5,0,7);g.fill();
    g.fillStyle="#f59e0b";g.beginPath();g.arc(32,14,5,0,7);g.fill();
    g.fillStyle="#22c55e";g.beginPath();g.arc(48,14,5,0,7);g.fill();
    g.fillStyle="#94a3b8";g.font="13px monospace";
    g.fillText(kind===0?"train_world_model.py - SNUPI":kind===1?"vla_policy_sim.py - Robotics":"eval_dashboard - Gwanak",72,18);
    if(kind===0){
      const cols=["#60a5fa","#34d399","#f472b6","#e2e8f0","#fbbf24"];
      for(let i=0;i<12;i++){
        g.fillStyle=cols[i%cols.length];
        g.fillRect(24+(i%3)*18,46+i*19,90+((i*67)%170),8);
      }
      // 오른쪽 작은 그래프
      g.strokeStyle="#38bdf8";g.lineWidth=3;g.beginPath();
      for(let i=0;i<24;i++){const x=320+i*7,y=240-Math.exp(-i/8)*130;if(!i)g.moveTo(x,y);else g.lineTo(x,y);}
      g.stroke();
    }else if(kind===1){
      // 3D 그리드 + 로봇 바운딩박스 시뮬레이션 뷰
      g.strokeStyle="rgba(56,189,248,0.28)";g.lineWidth=1;
      for(let i=0;i<10;i++){g.beginPath();g.moveTo(30,60+i*22);g.lineTo(482,60+i*22);g.stroke();}
      for(let i=0;i<12;i++){g.beginPath();g.moveTo(30+i*40,60);g.lineTo(30+i*40,260);g.stroke();}
      g.strokeStyle="#34d399";g.lineWidth=3;g.strokeRect(175,92,160,120);
      g.fillStyle="#34d399";g.font="bold 15px monospace";g.fillText("AGENT TRAJECTORY 98.4%",182,84);
    }else{
      g.fillStyle="#38bdf8";g.font="bold 20px sans-serif";g.fillText("SNUPI CLUSTER",34,76);
      for(let i=0;i<4;i++){
        g.fillStyle="#1e293b";g.fillRect(34,98+i*42,440,26);
        g.fillStyle=["#22c55e","#38bdf8","#a78bfa","#fbbf24"][i];
        g.fillRect(34,98+i*42,260+i*38,26);
      }
    }
  });
}

function texHallScreen(slide){
  return mkCanvasTex(1024,576,(g,w,h)=>{
    if(slide===0){
      // 사진 1(IMG_5012)의 선명한 코발트 하늘 + 황금빛 숲 언덕 월페이퍼!
      const sg=g.createLinearGradient(0,0,0,h*0.42);
      sg.addColorStop(0,"#0d2d8a");sg.addColorStop(0.55,"#2563eb");sg.addColorStop(1,"#bae6fd");
      g.fillStyle=sg;g.fillRect(0,0,w,h);
      // 산등성이 위 흰 구름 띠
      g.fillStyle="rgba(255,255,255,0.88)";
      for(let i=0;i<9;i++){g.beginPath();g.ellipse(540+i*62,152+Math.sin(i*1.3)*20,105,34,0,0,7);g.fill();}
      // 멀리 짙은 남청 능선
      g.fillStyle="#143252";g.beginPath();g.moveTo(0,255);
      g.quadraticCurveTo(260,150,515,212);g.quadraticCurveTo(790,155,w,235);g.lineTo(w,h);g.lineTo(0,h);g.fill();
      // 황금 햇살이 비추는 초록/골드 언덕 (IMG_5012 특유의 진한 명암!)
      const hg=g.createLinearGradient(120,180,w*0.85,h);
      hg.addColorStop(0,"#c7b838");hg.addColorStop(0.32,"#6f9922");hg.addColorStop(0.65,"#224916");hg.addColorStop(1,"#09140a");
      g.fillStyle=hg;g.beginPath();g.moveTo(0,355);
      g.quadraticCurveTo(310,165,570,225);g.quadraticCurveTo(820,285,w,395);g.lineTo(w,h);g.lineTo(0,h);g.fill();
      // 언덕 햇살 골짜기 하이라이트 & 짙은 나무 실루엣
      g.fillStyle="rgba(240,214,76,0.34)";
      g.beginPath();g.moveTo(150,350);g.quadraticCurveTo(380,210,590,275);g.quadraticCurveTo(430,320,260,415);g.fill();
      g.fillStyle="#0d1d0c";
      for(let i=0;i<42;i++){
        const tx=i*26,ty=390+Math.sin(i*0.6)*48+((i%3)*12);
        g.beginPath();g.arc(tx,ty,18+(i%4)*8,0,7);g.fill();
      }
      g.fillStyle="#081208";g.beginPath();g.moveTo(0,475);g.quadraticCurveTo(420,415,w,500);g.lineTo(w,h);g.lineTo(0,h);g.fill();
      // 상단 맥OS 미세 메뉴 바
      g.fillStyle="rgba(255,255,255,0.28)";g.fillRect(0,0,w,20);
    }else if(slide===1){
      const bg=g.createLinearGradient(0,0,w,h);
      bg.addColorStop(0,"#0f172a");bg.addColorStop(1,"#1e3a5f");
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      g.fillStyle="#38bdf8";g.font="bold 26px sans-serif";g.fillText("SNU ICT BLDG 138  |  6F MIN SANG-RYUL HALL",64,86);
      g.fillStyle="#ffffff";g.font="bold 56px sans-serif";g.fillText("SNUPI LAB Weekly Seminar",64,176);
      g.fillStyle="#cbd5e1";g.font="28px sans-serif";
      g.fillText("Multimodal Agents  /  World Foundation Models  /  Physical AI",64,234);
      const cards=[["🤖","Embodied Agents","#38bdf8"],["🌍","World Models","#34d399"],["⚡","On-Device AI","#fbbf24"]];
      cards.forEach(([ic,lb,col],i)=>{
        const cx=64+i*305,cy=295;
        g.fillStyle="rgba(255,255,255,0.08)";g.fillRect(cx,cy,280,190);
        g.strokeStyle=col;g.lineWidth=3;g.strokeRect(cx,cy,280,190);
        g.font="48px sans-serif";g.fillText(ic,cx+24,cy+72);
        g.fillStyle="#f8fafc";g.font="bold 26px sans-serif";g.fillText(lb,cx+24,cy+136);
      });
    }else{
      const bg=g.createLinearGradient(0,0,w,h);
      bg.addColorStop(0,"#2a1f1b");bg.addColorStop(1,"#4a3728");
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      g.strokeStyle="#f4c76b";g.lineWidth=4;g.strokeRect(36,36,w-72,h-72);
      g.fillStyle="#f4c76b";g.font="bold 28px serif";g.fillText(tr(L("138동 컴퓨터연구소 6층 민상렬 홀","Bldg 138 ICT  6F Min Sang-ryul Hall")),80,120);
      g.fillStyle="#fff7e6";g.font="bold 62px serif";g.fillText(tr(L("민상렬 홀 콘서트 ++","Min Sang-ryul Hall Concert ++")),80,220);
      g.fillStyle="#e2d5c3";g.font="28px sans-serif";
      g.fillText(tr(L("관악산 사계절 전망과 함께하는 캠퍼스 실내악 무대","Chamber Music Overlooking Four Seasons of Gwanaksan")),80,290);
      g.fillText("Gwanaksan Panoramic Chamber Concert Series",80,340);
      g.fillStyle="#f4c76b";g.font="24px sans-serif";
      g.fillText("♪  6F Rooftop Garden & Multipurpose Hall  ♪",80,450);
    }
  });
}

function texPlaque(line1,line2,accent){
  return mkCanvasTex(512,180,(g,w,h)=>{
    g.fillStyle="#182230";g.fillRect(0,0,w,h);
    g.fillStyle=accent||"#38bdf8";g.fillRect(0,0,16,h);
    g.strokeStyle="rgba(255,255,255,0.22)";g.lineWidth=3;g.strokeRect(2,2,w-4,h-4);
    g.fillStyle="#ffffff";g.font="bold 44px sans-serif";g.fillText(line1,38,84);
    g.fillStyle="#cbd5e1";g.font="24px sans-serif";g.fillText(line2,38,136);
  });
}

function texPoster(title,sub,col){
  return mkCanvasTex(256,340,(g,w,h)=>{
    g.fillStyle="#f8fafc";g.fillRect(0,0,w,h);
    g.fillStyle=col;g.fillRect(0,0,w,68);
    g.fillStyle="#ffffff";g.font="bold 22px sans-serif";g.fillText(title,16,42);
    g.fillStyle="#334155";g.font="bold 14px sans-serif";g.fillText(sub,16,96);
    // 추상 연구 도표
    g.fillStyle="rgba(15,23,42,0.06)";g.fillRect(16,114,224,110);
    g.strokeStyle=col;g.lineWidth=4;g.beginPath();
    g.moveTo(28,204);g.lineTo(84,162);g.lineTo(140,174);g.lineTo(222,126);g.stroke();
    g.fillStyle="#64748b";
    for(let i=0;i<5;i++)g.fillRect(16,242+i*16,140+((i*37)%80),7);
  });
}

/* ───────── 3D 공용 빌더: 관악산 파노라마 전망 ───────── */
function buildGwanaksanVista(scene){
  const grp=new THREE.Group();
  // 그라데이션 스카이 돔 (관악산 위로 탁 트인 하늘!)
  const skyMat=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{topCol:{value:new THREE.Color(0x3f8ae0)},botCol:{value:new THREE.Color(0xd8effd)}},
    vertexShader:"varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:"uniform vec3 topCol;uniform vec3 botCol;varying vec3 vP;void main(){float t=clamp((vP.y+4.0)/78.0,0.0,1.0);gl_FragColor=vec4(mix(botCol,topCol,pow(t,0.75)),1.0);}"
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(210,24,16),skyMat);
  grp.add(sky);

  // 관악산 앞사면(+Z)을 화사하게 비추는 산악 전용 태양광 (역광 암흑 방지, 능선 입체감 극대화!)
  const vistaLight=new THREE.DirectionalLight(0xfff9ee,1.15);
  vistaLight.position.set(28,32,46);
  scene.add(vistaLight);

  // 밤하늘 별빛 (night 모드에서 표시)
  const spPos=new Float32Array(220*3);
  for(let i=0;i<220;i++){
    const a=Math.PI+Math.random()*Math.PI;
    const r=135+Math.random()*30;
    spPos[i*3]=Math.cos(a)*r;
    spPos[i*3+1]=18+Math.random()*75;
    spPos[i*3+2]=-Math.abs(Math.sin(a)*r);
  }
  const starGeo=new THREE.BufferGeometry();
  starGeo.setAttribute("position",new THREE.BufferAttribute(spPos,3));
  const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xfff6d6,size:1.1,transparent:true,opacity:0.95}));
  stars.visible=false;
  grp.add(stars);

  // 3겹 관악산 3D 산맥 (IMG_5012 구도: 창 상단 30~40%는 탁 트인 하늘, 아래 60~70%에 대각선으로 웅장하게 솟은 관악산 숲과 화강암 봉우리!)
  function mkRidge(w,d,zOff,yOff,peakH,colLow,colHigh,seed,opts){
    const geo=new THREE.PlaneGeometry(w,d,64,24);
    geo.rotateX(-Math.PI/2);
    const pos=geo.attributes.position;
    const cols=new Float32Array(pos.count*3);
    const cL=new THREE.Color(colLow),cH=new THREE.Color(colHigh),cRock=new THREE.Color(0xadb5bd),tmp=new THREE.Color();
    const peakX=(opts&&opts.peakX)!=null?opts.peakX:-0.18;
    const slopeR=(opts&&opts.slopeR)!=null?opts.slopeR:0.42;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);
      const nx=x/(w*0.5),nz=(z+d*0.5)/d;
      const env=Math.sin(Math.min(1,Math.max(0,nz))*Math.PI)*(1-nx*nx*0.18);
      // 좌측-중앙에 웅장한 주봉, 우측으로 부드럽게 흐르는 관악산 실루엣!
      const p1=Math.exp(-Math.pow((nx-peakX)*2.1,2))*0.82;
      const p2=Math.exp(-Math.pow((nx-peakX-0.46)*2.7,2))*0.42;
      const p3=Math.exp(-Math.pow((nx-peakX+0.44)*2.5,2))*0.54;
      const ridgeWave=Math.sin(x*0.075+seed)*0.16+Math.cos(x*0.17-seed*1.4)*0.1+Math.sin(x*0.032+z*0.06)*0.14;
      const rightOpen=nx>0.05?Math.max(0.32,1-nx*slopeR):1;
      const h=Math.max(0.06,(0.22+p1+p2+p3+ridgeWave)*rightOpen)*peakH*env;
      const y=h+yOff;
      pos.setY(i,y);
      const t=Math.min(1,Math.max(0,(y-yOff)/Math.max(1,peakH*0.92)));
      tmp.copy(cL).lerp(cH,t);
      if(opts&&opts.crag&&t>0.58)tmp.lerp(cRock,Math.min(0.82,(t-0.58)*2.1));
      cols[i*3]=tmp.r;cols[i*3+1]=tmp.g;cols[i*3+2]=tmp.b;
    }
    geo.setAttribute("color",new THREE.BufferAttribute(cols,3));
    geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
    m.position.z=zOff;
    return m;
  }
  // 계곡 바닥 잔디/숲 (6층 옥상 테라스 아래로 내려다보이는 푸른 관악 계곡)
  const valley=new THREE.Mesh(new THREE.PlaneGeometry(320,220),new THREE.MeshLambertMaterial({color:0x3c6b3a}));
  valley.rotation.x=-Math.PI/2;valley.position.set(0,-10.5,-95);grp.add(valley);

  // 1겹: 가까운 푸른 소나무 앞능선 (z: -38..-62, 테라스에서 26m 이상 떨어져 탁 트임!)
  grp.add(mkRidge(170,26,-50,-10.5,18.5,0x2f6838,0x5ea153,1.2,{peakX:-0.26,slopeR:0.55}));
  // 2겹: 관악산 웅장한 주능선 & 화강암 암릉 (z: -66..-104, 창 상단에 멋진 산등성이 실루엣!)
  grp.add(mkRidge(250,38,-85,-10.5,33.5,0x356947,0x739874,3.7,{peakX:-0.16,slopeR:0.42,crag:true}));
  // 3겹: 먼 연주대 정상 & 푸른 원경 능선 (z: -102..-148)
  grp.add(mkRidge(320,46,-125,-10.5,48,0x52738c,0x9fb5c8,6.4,{peakX:0.12,slopeR:0.25,crag:true}));
  // 먼 관악산 연주대 정상 기상 레이더 돔 포인트!
  const radar=new THREE.Mesh(new THREE.SphereGeometry(1.15,10,8),new THREE.MeshBasicMaterial({color:0xf8fafc}));
  radar.position.set(17,31.2,-124);grp.add(radar);

  // 창밖 계곡의 울창한 소나무 & 활엽수 군락 (옥상 테라스 난간 너머 계곡 아래에서 솟아올라 산자락과 자연스럽게 이어짐!)
  const treeCols=[0x3b7d42,0x4c914b,0x61a354,0x2f6b38,0x76b05c];
  const crownGeo=new THREE.DodecahedronGeometry(1,0);
  const trunkMat=new THREE.MeshLambertMaterial({color:0x5a4332});
  const trunkGeo=new THREE.CylinderGeometry(0.14,0.22,3.4,6);
  for(let i=0;i<56;i++){
    const tx=-48+(i*1.75)+Math.sin(i*3.1)*1.5;
    const tz=-19.5-Math.abs(Math.sin(i*2.1))*18.0;
    // 테라스 바로 정면(x: -4..+6, z > -24)은 계곡 숲 높이를 살짝 낮춰 시야 개방!
    const nearCenter=(tx>-5&&tx<7&&tz>-25);
    const ty=(nearCenter?-7.6:-6.2)+Math.cos(i*1.7)*1.2+(tz<-26?1.6:0);
    const sc=1.45+(i%4)*0.38;
    const tg=new THREE.Group();
    const trk=new THREE.Mesh(trunkGeo,trunkMat);trk.position.y=1.5;tg.add(trk);
    const c1=new THREE.Mesh(crownGeo,new THREE.MeshLambertMaterial({color:treeCols[i%treeCols.length]}));
    c1.scale.set(sc*1.15,sc*1.2,sc);c1.position.y=3.2+sc*0.45;tg.add(c1);
    const c2=new THREE.Mesh(crownGeo,new THREE.MeshLambertMaterial({color:treeCols[(i+2)%treeCols.length]}));
    c2.scale.set(sc*0.85,sc*0.92,sc*0.85);c2.position.set(sc*0.52,2.7+sc*0.3,0.3);tg.add(c2);
    tg.position.set(tx,ty,tz);
    grp.add(tg);
  }
  // 좌/우측 측면 숲 (6층 민상렬 홀 270도 통유리 양옆으로 보이는 푸른 수관, 하늘은 시원하게 개방!)
  for(let i=0;i<16;i++){
    const tg=new THREE.Group();
    const sc=1.35+(i%3)*0.38;
    const c1=new THREE.Mesh(crownGeo,new THREE.MeshLambertMaterial({color:treeCols[(i+1)%treeCols.length]}));
    c1.scale.set(sc*1.12,sc*1.15,sc);c1.position.y=1.9+sc*0.35;tg.add(c1);
    tg.position.set(17.5+(i%3)*4.8,-4.2+(i%2)*1.1,-16+i*1.75);
    grp.add(tg);
  }
  for(let i=0;i<12;i++){
    const tg=new THREE.Group();
    const sc=1.35+(i%3)*0.35;
    const c1=new THREE.Mesh(crownGeo,new THREE.MeshLambertMaterial({color:treeCols[(i+3)%treeCols.length]}));
    c1.scale.set(sc*1.1,sc*1.15,sc);c1.position.y=1.8+sc*0.35;tg.add(c1);
    tg.position.set(-18.5-(i%3)*4.5,-4.0+(i%2)*1.0,-16+i*1.9);
    grp.add(tg);
  }

  // 하늘 위 부드러운 햇살 구름 + 능선 사이 산안개 띠
  const mists=[],mistGeo=new THREE.SphereGeometry(1,12,8);
  const mistMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.28,depthWrite:false});
  for(let i=0;i<10;i++){
    const m=new THREE.Mesh(mistGeo,mistMat);
    m.scale.set(13+(i%3)*6,2.1+(i%2)*0.9,4.2);
    m.position.set(-70+i*16,7.5+(i%3)*3.2,-58-(i%3)*18);
    grp.add(m);mists.push(m);
  }
  const clouds=[],cloudGeo=new THREE.SphereGeometry(1,10,8);
  const cloudMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.78,depthWrite:false});
  for(let i=0;i<7;i++){
    const cg=new THREE.Group();
    for(const [dx,dy,sx,sy] of [[-4,0,6.5,2.2],[0,1.2,8.0,2.8],[4.5,-0.2,6.0,2.0]]){
      const puff=new THREE.Mesh(cloudGeo,cloudMat);
      puff.scale.set(sx,sy,2.8);puff.position.set(dx,dy,0);cg.add(puff);
    }
    cg.position.set(-68+i*24,28+(i%3)*6,-125-(i%2)*20);
    grp.add(cg);clouds.push(cg);
  }

  // 비 오는 날 빗줄기 (mist 모드에서 표시)
  const rnN=240,rnPos=new Float32Array(rnN*6);
  for(let i=0;i<rnN;i++){
    const x=(Math.random()-0.5)*30,y=Math.random()*12-1,z=-7.2-Math.random()*9;
    rnPos.set([x,y,z,x-0.06,y+0.55,z],i*6);
  }
  const rnGeo=new THREE.BufferGeometry();
  rnGeo.setAttribute("position",new THREE.BufferAttribute(rnPos,3));
  const rain=new THREE.LineSegments(rnGeo,new THREE.LineBasicMaterial({color:0xdde8f0,transparent:true,opacity:0.45}));
  rain.visible=false;
  grp.add(rain);

  scene.add(grp);
  return {grp,skyMat,stars,mists,mistMat,clouds,cloudMat,rain,vistaLight};
}

/* ───────── 3D 공용 빌더: 아바타, 화분, 의자, 노트북 ───────── */
function buildAvatar(){
  const g=new THREE.Group();
  let shirtHex="#3b82f6";
  try{
    const col=window.__g&&__g.P&&__g.P.obj&&__g.P.obj.children[0]&&__g.P.obj.children[0].material&&__g.P.obj.children[0].material.color;
    if(col)shirtHex="#"+col.getHexString();
  }catch(_){}
  const skin=new THREE.MeshStandardMaterial({color:0xf3d1b0,roughness:0.7});
  const shirt=new THREE.MeshStandardMaterial({color:shirtHex,roughness:0.65});
  const pants=new THREE.MeshStandardMaterial({color:0x2b3445,roughness:0.8});
  const hair=new THREE.MeshStandardMaterial({color:0x222024,roughness:0.85});
  const legGeo=new THREE.CylinderGeometry(0.085,0.075,0.68,8);
  const legL=new THREE.Mesh(legGeo,pants);legL.position.set(-0.11,0.34,0);legL.castShadow=true;
  const legR=new THREE.Mesh(legGeo,pants);legR.position.set(0.11,0.34,0);legR.castShadow=true;
  const torso=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.56,0.24),shirt);torso.position.y=0.95;torso.castShadow=true;
  const armGeo=new THREE.CylinderGeometry(0.065,0.055,0.48,8);
  const armL=new THREE.Mesh(armGeo,shirt);armL.position.set(-0.27,0.92,0);armL.castShadow=true;
  const armR=new THREE.Mesh(armGeo,shirt);armR.position.set(0.27,0.92,0);armR.castShadow=true;
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.19,14,12),skin);head.position.y=1.42;head.castShadow=true;
  const cap=new THREE.Mesh(new THREE.SphereGeometry(0.20,14,10,0,Math.PI*2,0,Math.PI*0.58),hair);cap.position.y=1.45;
  g.add(legL,legR,torso,armL,armR,head,cap);
  return {grp:g,legL,legR,armL,armR};
}

// Keep one set of shapes per room. Each plant still has its own pose and pot colour.
function plantBuilder(){
  const potGeo=new THREE.CylinderGeometry(0.26,0.2,0.42,12);
  const soilGeo=new THREE.CylinderGeometry(0.24,0.24,0.04,10),soilMat=new THREE.MeshLambertMaterial({color:0x3f2e22});
  const heights=[0,1,2].map(i=>0.55+i*0.28);
  const stems=heights.map(h=>new THREE.CylinderGeometry(0.02,0.03,h,5));
  const leaves=[0.2,0.28].map(r=>new THREE.DodecahedronGeometry(r,0));
  const leafMat=new THREE.MeshLambertMaterial({color:0x3c7a47});
  const stemMat=new THREE.MeshLambertMaterial({color:0x4c3a2b});
  return function mkPlant(scale,potCol){
    const g=new THREE.Group();
    const pot=new THREE.Mesh(potGeo,new THREE.MeshStandardMaterial({color:potCol||0xd8cfc4,roughness:0.8}));
    pot.position.y=0.21;pot.castShadow=true;g.add(pot);
    const soil=new THREE.Mesh(soilGeo,soilMat);
    soil.position.y=0.41;g.add(soil);
    for(let i=0;i<6;i++){
      const a=i*1.05+0.3,h=heights[i%3];
      const st=new THREE.Mesh(stems[i%3],stemMat);
      st.position.set(Math.cos(a)*0.07,0.4+h*0.45,Math.sin(a)*0.07);
      st.rotation.z=-Math.cos(a)*0.22;st.rotation.x=Math.sin(a)*0.22;g.add(st);
      const lf=new THREE.Mesh(leaves[i%2],leafMat);
      lf.scale.set(1.2,0.55,1.0);
      lf.position.set(Math.cos(a)*0.22,0.44+h,Math.sin(a)*0.22);
      lf.castShadow=true;g.add(lf);
    }
    g.scale.setScalar(scale||1);
    return g;
  };
}

function mkLaptop(x,y,z,ry,col){
  const g=new THREE.Group();
  const m=new THREE.MeshStandardMaterial({color:col||0xb8c0cc,metalness:0.55,roughness:0.35});
  const base=new THREE.Mesh(new THREE.BoxGeometry(0.36,0.018,0.25),m);g.add(base);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(0.36,0.23,0.014),m);
  lid.position.set(0,0.115,-0.12);lid.rotation.x=-0.18;g.add(lid);
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(0.33,0.20),new THREE.MeshBasicMaterial({color:0x38bdf8}));
  scr.position.set(0,0.116,-0.112);scr.rotation.x=-0.18;g.add(scr);
  g.position.set(x,y,z);g.rotation.y=ry||0;
  return g;
}

/* ───────── SNUPI 로봇 3D 모델 (Snoopy Go2, Charlie Brown G1, Franka Arm, Derpy) ───────── */
function buildSnoopy(){
  const g=new THREE.Group();
  const white=new THREE.MeshStandardMaterial({color:0xf3f5f8,roughness:0.35,metalness:0.15});
  const dark=new THREE.MeshStandardMaterial({color:0x1f242d,roughness:0.55,metalness:0.3});
  const cyan=new THREE.MeshBasicMaterial({color:0x38bdf8});
  const body=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.16,0.62),white);body.position.y=0.42;body.castShadow=true;g.add(body);
  const topTrim=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.04,0.52),dark);topTrim.position.y=0.51;g.add(topTrim);
  const head=new THREE.Group();head.position.set(0,0.44,0.34);
  const visor=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.13,0.14),dark);head.add(visor);
  const lidar=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.048,0.04,12),cyan);
  lidar.rotation.x=Math.PI/2;lidar.position.set(0,-0.02,0.075);head.add(lidar);
  g.add(head);
  const legs=[];
  for(const [lx,lz] of [[-0.17,0.22],[0.17,0.22],[-0.17,-0.22],[0.17,-0.22]]){
    const lg=new THREE.Group();lg.position.set(lx,0.4,lz);
    const up=new THREE.Mesh(new THREE.BoxGeometry(0.065,0.22,0.08),dark);up.position.y=-0.1;up.castShadow=true;lg.add(up);
    const lo=new THREE.Mesh(new THREE.CylinderGeometry(0.032,0.026,0.22,8),white);lo.position.set(0,-0.28,-0.02);lg.add(lo);
    const paw=new THREE.Mesh(new THREE.SphereGeometry(0.036,8,8),dark);paw.position.set(0,-0.39,-0.02);lg.add(paw);
    g.add(lg);legs.push(lg);
  }
  return {grp:g,body,head,legs};
}

function buildCharlie(){
  const g=new THREE.Group();
  const sil=new THREE.MeshStandardMaterial({color:0xe5e9f0,roughness:0.32,metalness:0.42});
  const obs=new THREE.MeshStandardMaterial({color:0x1b2029,roughness:0.5,metalness:0.35});
  const glow=new THREE.MeshBasicMaterial({color:0x60a5fa});
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(0.46,0.5,0.05,24),new THREE.MeshStandardMaterial({color:0x2b3342,roughness:0.6}));
  pad.position.y=0.025;g.add(pad);
  const legGeo=new THREE.BoxGeometry(0.11,0.56,0.12);
  const lL=new THREE.Mesh(legGeo,obs);lL.position.set(-0.11,0.34,0);lL.castShadow=true;g.add(lL);
  const lR=new THREE.Mesh(legGeo,obs);lR.position.set(0.11,0.34,0);lR.castShadow=true;g.add(lR);
  const torso=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.44,0.20),sil);torso.position.y=0.84;torso.castShadow=true;g.add(torso);
  const chest=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.14,0.22),obs);chest.position.y=0.88;g.add(chest);
  const badge=new THREE.Mesh(new THREE.PlaneGeometry(0.14,0.04),glow);badge.position.set(0,0.89,0.112);g.add(badge);
  const head=new THREE.Mesh(new THREE.SphereGeometry(0.135,14,12),obs);head.scale.set(0.95,1.05,1.0);head.position.y=1.22;g.add(head);
  const eye=new THREE.Mesh(new THREE.BoxGeometry(0.16,0.032,0.04),glow);eye.position.set(0,1.23,0.12);g.add(eye);
  const armL=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.042,0.44,8),sil);armL.position.set(-0.24,0.82,0);g.add(armL);
  const armR=new THREE.Group();armR.position.set(0.24,1.0,0);
  const aR=new THREE.Mesh(new THREE.CylinderGeometry(0.048,0.042,0.44,8),sil);aR.position.y=-0.18;armR.add(aR);
  g.add(armR);
  return {grp:g,armR,head};
}

function buildRobotArmBench(){
  const g=new THREE.Group();
  const tbl=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.06,0.85),new THREE.MeshStandardMaterial({color:0xf3f4f6,roughness:0.4}));
  tbl.position.y=0.76;tbl.castShadow=true;tbl.receiveShadow=true;g.add(tbl);
  const legMat=new THREE.MeshStandardMaterial({color:0x9aa3af,metalness:0.5,roughness:0.4});
  for(const [lx,lz] of [[-0.68,-0.36],[0.68,-0.36],[-0.68,0.36],[0.68,0.36]]){
    const lg=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.75,0.05),legMat);lg.position.set(lx,0.375,lz);g.add(lg);
  }
  const white=new THREE.MeshStandardMaterial({color:0xf8fafc,roughness:0.28,metalness:0.2});
  const blue=new THREE.MeshStandardMaterial({color:0x2563eb,roughness:0.35,metalness:0.4});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.13,0.14,14),blue);base.position.set(-0.22,0.86,0);g.add(base);
  const j1=new THREE.Group();j1.position.set(-0.22,0.93,0);
  const seg1=new THREE.Mesh(new THREE.CylinderGeometry(0.052,0.058,0.42,10),white);seg1.position.y=0.2;j1.add(seg1);
  const elbow=new THREE.Mesh(new THREE.SphereGeometry(0.065,10,10),blue);elbow.position.y=0.41;j1.add(elbow);
  const j2=new THREE.Group();j2.position.y=0.41;
  const seg2=new THREE.Mesh(new THREE.CylinderGeometry(0.042,0.048,0.36,10),white);seg2.position.set(0.16,0.06,0);seg2.rotation.z=-1.2;j2.add(seg2);
  const grip=new THREE.Mesh(new THREE.BoxGeometry(0.1,0.09,0.05),blue);grip.position.set(0.35,0.12,0);j2.add(grip);
  j1.add(j2);g.add(j1);
  // 조작 테스트 컬러 큐브 3개 + 머그
  [[0.22,0.83,0.12,0xef4444],[0.36,0.83,-0.08,0x3b82f6],[0.28,0.83,-0.22,0xfbbf24]].forEach(([x,y,z,col])=>{
    const cb=new THREE.Mesh(new THREE.BoxGeometry(0.08,0.08,0.08),new THREE.MeshStandardMaterial({color:col,roughness:0.4}));
    cb.position.set(x,y,z);cb.castShadow=true;g.add(cb);
  });
  // Derpy 미니 호랑이 마스코트 (테이블 모서리)
  const derpy=new THREE.Group();derpy.position.set(0.56,0.87,0.26);
  const dBody=new THREE.Mesh(new THREE.SphereGeometry(0.085,10,10),new THREE.MeshStandardMaterial({color:0xf97316,roughness:0.7}));
  const dHead=new THREE.Mesh(new THREE.SphereGeometry(0.075,10,10),new THREE.MeshStandardMaterial({color:0xfb923c,roughness:0.7}));
  dHead.position.y=0.12;
  const earGeo=new THREE.ConeGeometry(0.03,0.05,5);
  const e1=new THREE.Mesh(earGeo,dBody.material);e1.position.set(-0.045,0.19,0);
  const e2=new THREE.Mesh(earGeo,dBody.material);e2.position.set(0.045,0.19,0);
  derpy.add(dBody,dHead,e1,e2);g.add(derpy);
  return {grp:g,j1,j2};
}

/* ───────── ROOM 1: 138동 5층 SNUPI 연구실 512호 (IMG_5011 기반) ───────── */
function buildRoom512(){
  const scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0xcbd6da,26,115);
  const vista=buildGwanaksanVista(scene);
  const anims=[],colliders=[],spots=[];

  const hemi=new THREE.HemisphereLight(0xdff1ff,0x928a82,1.0);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff6e5,1.1);
  sun.position.set(10,16,-22);sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-10;sun.shadow.camera.right=10;sun.shadow.camera.top=10;sun.shadow.camera.bottom=-10;
  scene.add(sun);
  const inLights=[];
  for(const [lx,lz] of [[-3.5,-2],[-3.5,2.5],[2.8,-2],[2.8,2.5]]){
    const pl=new THREE.PointLight(0xf6f9ff,0.65,13,1.5);pl.position.set(lx,3.1,lz);scene.add(pl);inLights.push(pl);
  }

  // 1) 바닥 (따뜻한 회색 카펫 타일) & 바닥 콘센트 박스
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(15.4,11.4),new THREE.MeshStandardMaterial({map:texCarpet(),roughness:0.92}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.name="floor";scene.add(floor);
  const outMat=new THREE.MeshStandardMaterial({color:0xb8bec6,metalness:0.6,roughness:0.35});
  for(const [ox,oz] of [[0.6,3.4],[-1.5,0.5],[2.4,0.8]]){
    const ob=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.012,0.18),outMat);ob.position.set(ox,0.006,oz);scene.add(ob);
  }

  // 2) 노출 콘크리트 천장 + 보 + 4-Way 천장형 에어컨 + 케이블 트레이 + 연속 LED 조명 줄 (IMG_5011 핵심!)
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(15.4,11.4),new THREE.MeshStandardMaterial({map:texConcrete(),roughness:0.86,emissive:0x42474f,emissiveIntensity:0.5}));
  ceil.rotation.x=Math.PI/2;ceil.position.y=3.5;scene.add(ceil);
  const beamMat=new THREE.MeshStandardMaterial({color:0x6d727b,roughness:0.84,emissive:0x32363d,emissiveIntensity:0.4});
  for(const bz of [-3.4,0.0,3.4]){
    const bm=new THREE.Mesh(new THREE.BoxGeometry(15.4,0.28,0.42),beamMat);bm.position.set(0,3.36,bz);scene.add(bm);
  }
  // 은색 케이블 트레이 & 배관
  const pipeMat=new THREE.MeshStandardMaterial({color:0x9aa3ae,metalness:0.6,roughness:0.4});
  for(const tx of [-5.2,0.8,5.0]){
    const tray=new THREE.Mesh(new THREE.BoxGeometry(0.32,0.05,10.6),pipeMat);tray.position.set(tx,3.32,0);scene.add(tray);
  }
  // 중앙 4-Way 화이트 천장형 에어컨
  const ac=new THREE.Group();ac.position.set(0.2,3.42,0.2);
  ac.add(new THREE.Mesh(new THREE.BoxGeometry(1.15,0.12,1.15),new THREE.MeshStandardMaterial({color:0xf1f3f5,roughness:0.4})));
  const ventMat=new THREE.MeshBasicMaterial({color:0x2b3038});
  for(const [vx,vz,w,d] of [[0,-0.46,0.72,0.07],[0,0.46,0.72,0.07],[-0.46,0,0.07,0.72],[0.46,0,0.07,0.72]]){
    const v=new THREE.Mesh(new THREE.BoxGeometry(w,0.02,d),ventMat);v.position.set(vx,-0.06,vz);ac.add(v);
  }
  scene.add(ac);
  // 연속 직선형 화이트 LED 조명 5줄 + 천장 서스펜션 와이어 (IMG_5011 시그니처!)
  const ledMat=new THREE.MeshBasicMaterial({color:0xffffff});
  const rodMat=new THREE.MeshStandardMaterial({color:0x8c949e,metalness:0.7,roughness:0.3});
  const ledGeo=new THREE.BoxGeometry(0.09,0.055,10.2);
  const rodGeo=new THREE.CylinderGeometry(0.008,0.008,0.36,5);
  for(const lx of [-5.8,-3.1,-0.3,2.5,5.3]){
    const bar=new THREE.Mesh(ledGeo,ledMat);bar.position.set(lx,3.12,0);scene.add(bar);
    for(const rz of [-4.2,-1.4,1.4,4.2]){
      const rod=new THREE.Mesh(rodGeo,rodMat);rod.position.set(lx,3.31,rz);scene.add(rod);
    }
  }

  // 3) 벽면 (왼쪽 전면 유리 화이트보드 벽 + 뒤쪽 관악산 통창 & 화이트 롤블라인드 + 오른쪽 벽/출입문)
  const wallMat=new THREE.MeshStandardMaterial({color:0xf0eee9,roughness:0.82});
  const mulMat=new THREE.MeshStandardMaterial({color:0x272321,roughness:0.45,metalness:0.4});
  // 왼쪽 벽 + 전면 유리 화이트보드 (PlaneGeometry로 텍스트 좌우반전 없이 또렷하게!)
  const wL=new THREE.Mesh(new THREE.BoxGeometry(0.22,3.5,11.4),wallMat);wL.position.set(-7.7,1.75,0);scene.add(wL);
  const wallWBBack=new THREE.Mesh(new THREE.BoxGeometry(0.03,2.18,9.8),new THREE.MeshStandardMaterial({color:0xe5eaef,roughness:0.3}));
  wallWBBack.position.set(-7.57,1.65,-0.2);scene.add(wallWBBack);
  const wallWB=new THREE.Mesh(new THREE.PlaneGeometry(9.7,2.12),new THREE.MeshStandardMaterial({map:texWhiteboard(true),roughness:0.15,metalness:0.06}));
  wallWB.rotation.y=Math.PI/2;wallWB.position.set(-7.55,1.65,-0.2);scene.add(wallWB);
  spots.push({x:-6.6,z:-0.2,r:2.1,n:L("전면 유리 화이트보드","Full-Wall Glass Whiteboard"),d:L("SNUPI 연구실의 월드 모델과 에이전트 아이디어가 빼곡히 피어나는 벽면 화이트보드입니다.","Full-length glass whiteboard for World Foundation Model & agent discussions.")});

  // 오른쪽 벽 + 512호 문패 + 연구 포스터 3장
  const wR=new THREE.Mesh(new THREE.BoxGeometry(0.22,3.5,11.4),wallMat);wR.position.set(7.7,1.75,0);scene.add(wR);
  const door=new THREE.Mesh(new THREE.BoxGeometry(0.08,2.3,1.25),new THREE.MeshStandardMaterial({color:0x363b42,roughness:0.5}));
  door.position.set(7.56,1.15,4.1);scene.add(door);
  const plaqueBack=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.36,0.96),new THREE.MeshStandardMaterial({color:0x182230}));
  plaqueBack.position.set(7.57,1.88,2.85);scene.add(plaqueBack);
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(0.92,0.34),new THREE.MeshBasicMaterial({map:texPlaque("SNUPI LAB","Bldg 138  Room 512","#38bdf8")}));
  plaque.rotation.y=-Math.PI/2;plaque.position.set(7.548,1.88,2.85);scene.add(plaque);
  [["World Models","ICLR / CoRL",0x2563eb,-0.5],["Physical AI","Embodied VLA",0x059669,0.75],["Safe Agents","Multimodal AI",0xd97706,2.0]].forEach(([t,s,col,pz])=>{
    const fr=new THREE.Mesh(new THREE.BoxGeometry(0.04,1.12,0.82),new THREE.MeshStandardMaterial({color:0x22262e}));
    fr.position.set(7.56,1.85,pz);scene.add(fr);
    const p=new THREE.Mesh(new THREE.PlaneGeometry(0.74,1.02),new THREE.MeshBasicMaterial({map:texPoster(t,s,"#"+col.toString(16).padStart(6,"0"))}));
    p.rotation.y=-Math.PI/2;p.position.set(7.535,1.85,pz);scene.add(p);
  });

  // 앞쪽 벽 (z = +5.7)
  const wF=new THREE.Mesh(new THREE.BoxGeometry(15.6,3.5,0.22),wallMat);wF.position.set(0,1.75,5.7);scene.add(wF);

  // 뒤쪽 관악산 전망 창가 벽 (z = -5.7): 높은 블랙 프레임 통창 + 오른쪽 화이트 롤블라인드!
  const lowerWall=new THREE.Mesh(new THREE.BoxGeometry(15.6,0.58,0.22),wallMat);lowerWall.position.set(0,0.29,-5.7);scene.add(lowerWall);
  const upperHdr=new THREE.Mesh(new THREE.BoxGeometry(15.6,0.38,0.22),wallMat);upperHdr.position.set(0,3.32,-5.7);scene.add(upperHdr);
  for(const mx of [-7.5,-4.6,-1.6,1.4,4.5,7.5]){
    const m=new THREE.Mesh(new THREE.BoxGeometry(0.13,2.75,0.16),mulMat);m.position.set(mx,1.95,-5.7);scene.add(m);
  }
  const glassMat=new THREE.MeshPhysicalMaterial({color:0xe8f4ff,transparent:true,opacity:0.14,roughness:0.1,metalness:0.1});
  const winPane=new THREE.Mesh(new THREE.PlaneGeometry(15.0,2.6),glassMat);winPane.position.set(0,1.88,-5.68);scene.add(winPane);
  // IMG_5011처럼 오른쪽 창에 화이트 롤스크린이 살짝 내려오고, 왼쪽~가운데 창은 관악산 뷰 시원하게 개방!
  const blindMat=new THREE.MeshStandardMaterial({color:0xf8f7f3,roughness:0.9});
  for(const [bx,bw,bh] of [[-6.05,2.8,0.45],[2.95,2.95,0.62],[6.0,2.85,0.72]]){
    const bl=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,0.04),blindMat);bl.position.set(bx,3.12-bh/2,-5.56);scene.add(bl);
  }

  // 4) 연구원 워크스테이션 8석 (IMG_5011: 크림 베이지 방음 파티션 + 흰색 데스크 + 블랙 메쉬 헤드레스트 의자 + 모니터!)
  const deskMat=new THREE.MeshStandardMaterial({color:0xf6f7f9,roughness:0.42});
  const partMat=new THREE.MeshStandardMaterial({color:0xe3d6c5,roughness:0.9});
  const chairDark=new THREE.MeshStandardMaterial({color:0x1b1f26,roughness:0.65});
  const legWhite=new THREE.MeshStandardMaterial({color:0xe2e5ea,roughness:0.5});
  const monTex=[texMonitor(0),texMonitor(1),texMonitor(2)];

  const deskGeo=new THREE.BoxGeometry(1.52,0.045,0.78);
  const legGeo=new THREE.BoxGeometry(0.04,0.72,0.68);
  const pedestalGeo=new THREE.BoxGeometry(0.4,0.56,0.54);
  const backPanelGeo=new THREE.BoxGeometry(1.54,0.52,0.045);
  const sidePanelGeo=new THREE.BoxGeometry(0.045,0.52,0.78);
  const bezelGeo=new THREE.BoxGeometry(0.68,0.40,0.03);
  const screenGeo=new THREE.PlaneGeometry(0.63,0.35);
  const standGeo=new THREE.BoxGeometry(0.06,0.16,0.06);
  const keyboardGeo=new THREE.BoxGeometry(0.36,0.018,0.13);
  const mugGeo=new THREE.CylinderGeometry(0.036,0.032,0.09,8);
  const seatGeo=new THREE.BoxGeometry(0.48,0.07,0.46);
  const backGeo=new THREE.BoxGeometry(0.46,0.54,0.05);
  const headrestGeo=new THREE.BoxGeometry(0.28,0.14,0.05);
  const stemGeo=new THREE.CylinderGeometry(0.03,0.03,0.42,8);
  const baseGeo=new THREE.CylinderGeometry(0.28,0.28,0.04,5);
  function mkWorkstation(cx,cz,rotY,idx){
    const g=new THREE.Group();
    const top=new THREE.Mesh(deskGeo,deskMat);top.position.y=0.74;top.castShadow=true;top.receiveShadow=true;g.add(top);
    // 책상 다리 + 이동식 서랍통
    for(const lx of [-0.7,0.7]){
      const leg=new THREE.Mesh(legGeo,legWhite);leg.position.set(lx,0.36,0);g.add(leg);
    }
    const ped=new THREE.Mesh(pedestalGeo,deskMat);ped.position.set(0.45,0.3,0.06);ped.castShadow=true;g.add(ped);
    // 크림 베이지 패브릭 파티션 (앞 + 옆면 + 상단 부드러운 라운드 트림)
    const pBack=new THREE.Mesh(backPanelGeo,partMat);pBack.position.set(0,0.98,-0.39);pBack.castShadow=true;g.add(pBack);
    const pSide=new THREE.Mesh(sidePanelGeo,partMat);pSide.position.set(-0.76,0.98,0);pSide.castShadow=true;g.add(pSide);
    // 모니터 (짝수 번은 블랙 울트라와이드, 홀수 번은 실버 화이트 스튜디오 디스플레이)
    const isWhiteMon=idx%2===1;
    const bezel=new THREE.Mesh(bezelGeo,new THREE.MeshStandardMaterial({color:isWhiteMon?0xf1f5f9:0x171a20,roughness:0.35}));
    bezel.position.set(-0.08,1.06,-0.22);bezel.castShadow=true;g.add(bezel);
    const scr=new THREE.Mesh(screenGeo,new THREE.MeshBasicMaterial({map:monTex[idx%3]}));
    scr.position.set(-0.08,1.06,-0.203);g.add(scr);
    const stand=new THREE.Mesh(standGeo,new THREE.MeshStandardMaterial({color:0xcbd2db,metalness:0.6,roughness:0.3}));
    stand.position.set(-0.08,0.82,-0.24);g.add(stand);
    // 키보드 & 머그컵
    const kb=new THREE.Mesh(keyboardGeo,chairDark);kb.position.set(-0.08,0.77,0.06);g.add(kb);
    const mug=new THREE.Mesh(mugGeo,new THREE.MeshStandardMaterial({color:[0xf8fafc,0x38bdf8,0xfbbf24,0x34d399][idx%4]}));
    mug.position.set(0.46,0.81,-0.12);g.add(mug);
    // IMG_5011 "Our new home!" 이스터에그: 앞줄 왼쪽 책상 위 새 모니터 박스!
    if(idx===6){
      const box=new THREE.Mesh(new THREE.BoxGeometry(0.56,0.18,0.42),new THREE.MeshStandardMaterial({color:0xf8fafc,roughness:0.5}));
      box.position.set(-0.34,0.85,0.05);box.rotation.y=0.08;g.add(box);
      const stripe=new THREE.Mesh(new THREE.BoxGeometry(0.42,0.02,0.28),new THREE.MeshBasicMaterial({color:0x60a5fa}));
      stripe.position.set(-0.34,0.945,0.05);stripe.rotation.y=0.08;g.add(stripe);
    }
    // 블랙 에르고노믹 메쉬 의자 + 헤드레스트 (IMG_5011 시그니처!)
    const ch=new THREE.Group();ch.position.set(-0.06,0,0.54);ch.rotation.y=(idx%3-1)*0.16;
    const seat=new THREE.Mesh(seatGeo,chairDark);seat.position.y=0.45;seat.castShadow=true;ch.add(seat);
    const back=new THREE.Mesh(backGeo,chairDark);back.position.set(0,0.74,0.22);back.rotation.x=0.08;back.castShadow=true;ch.add(back);
    const hrest=new THREE.Mesh(headrestGeo,chairDark);hrest.position.set(0,1.1,0.24);ch.add(hrest);
    const stem=new THREE.Mesh(stemGeo,chairDark);stem.position.y=0.22;ch.add(stem);
    const base=new THREE.Mesh(baseGeo,chairDark);base.position.y=0.04;ch.add(base);
    g.add(ch);

    g.position.set(cx,0,cz);g.rotation.y=rotY;
    scene.add(g);
    colliders.push({x0:cx-0.84,x1:cx+0.84,z0:cz-0.55,z1:cz+0.55});
  }
  // 왼쪽-중앙 마주보는 데스크 2포드 (등 맞댄 4석 x 2포드 = 8석, IMG_5011 깔끔한 배치!)
  [[-4.9,-3.35],[-3.35,-3.35],[-4.9,-2.52],[-3.35,-2.52]].forEach(([x,z],i)=>mkWorkstation(x,z,i<2?Math.PI:0,i));
  [[-4.9,0.55],[-3.35,0.55],[-4.9,1.38],[-3.35,1.38]].forEach(([x,z],i)=>mkWorkstation(x,z,i<2?Math.PI:0,i+4));
  spots.push({x:-2.1,z:1.5,r:1.8,n:L("SNUPI 연구원 데스크","SNUPI Researcher Workstations"),d:L("크림색 방음 파티션과 듀얼 스튜디오 모니터, 에르고노믹 메쉬 의자가 나란히 놓인 512호 연구 좌석입니다.","Cozy acoustic-partition workstations with dual displays and ergonomic chairs.")});

  // 5) 이동식 롤링 화이트보드 (IMG_5011 오른쪽 중앙, 양면 PlaneGeometry!)
  const mwb=new THREE.Group();mwb.position.set(2.35,0,0.75);mwb.rotation.y=-0.22;
  const wbCore=new THREE.Mesh(new THREE.BoxGeometry(2.14,1.28,0.04),new THREE.MeshStandardMaterial({color:0xd8dde4,roughness:0.35}));
  wbCore.position.y=1.42;wbCore.castShadow=true;mwb.add(wbCore);
  const wbTex=texWhiteboard(false);
  const wbFront=new THREE.Mesh(new THREE.PlaneGeometry(2.06,1.2),new THREE.MeshStandardMaterial({map:wbTex,roughness:0.18}));
  wbFront.position.set(0,1.42,0.024);mwb.add(wbFront);
  const wbBack=new THREE.Mesh(new THREE.PlaneGeometry(2.06,1.2),new THREE.MeshStandardMaterial({color:0xf8fafc,roughness:0.2}));
  wbBack.rotation.y=Math.PI;wbBack.position.set(0,1.42,-0.024);mwb.add(wbBack);
  const fMat=new THREE.MeshStandardMaterial({color:0xd8dde4,metalness:0.4,roughness:0.35});
  for(const sx of [-1.07,1.07]){
    const post=new THREE.Mesh(new THREE.BoxGeometry(0.05,1.98,0.05),fMat);post.position.set(sx,1.0,0);mwb.add(post);
    const foot=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.05,0.58),fMat);foot.position.set(sx,0.06,0);mwb.add(foot);
  }
  const tray=new THREE.Mesh(new THREE.BoxGeometry(2.1,0.04,0.12),fMat);tray.position.set(0,0.78,0.07);mwb.add(tray);
  scene.add(mwb);
  colliders.push({x0:1.25,x1:3.45,z0:0.35,z1:1.15});

  // 6) 시그니처 2단 원통형 360도 공기청정기 (IMG_5011 중앙 앞쪽, 미세 타공 텍스처!)
  const pur=new THREE.Group();pur.position.set(0.6,0,1.85);
  const pMeshMat=new THREE.MeshStandardMaterial({map:texPurifierMesh(),roughness:0.34});
  const pWhite=new THREE.MeshStandardMaterial({color:0xf4f5f7,roughness:0.3});
  const pDark=new THREE.MeshStandardMaterial({color:0x1b1e24,roughness:0.48});
  const drum1=new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.25,0.48,22),pMeshMat);drum1.position.y=0.24;drum1.castShadow=true;pur.add(drum1);
  const ringMid=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.075,22),pDark);ringMid.position.y=0.51;pur.add(ringMid);
  const drum2=new THREE.Mesh(new THREE.CylinderGeometry(0.23,0.24,0.46,22),pMeshMat);drum2.position.y=0.77;drum2.castShadow=true;pur.add(drum2);
  const topCollar=new THREE.Mesh(new THREE.CylinderGeometry(0.225,0.225,0.04,22),pDark);topCollar.position.y=1.01;pur.add(topCollar);
  const booster=new THREE.Group();booster.position.y=1.06;
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(0.215,0.215,0.055,22),pWhite);disc.rotation.x=0.65;disc.position.y=0.11;booster.add(disc);
  const fan=new THREE.Mesh(new THREE.CylinderGeometry(0.165,0.165,0.06,18),pDark);fan.rotation.x=0.65;fan.position.y=0.11;booster.add(fan);
  pur.add(booster);
  scene.add(pur);
  colliders.push({x0:0.3,x1:0.9,z0:1.55,z1:2.15});
  anims.push(t=>{booster.rotation.y=Math.sin(t*0.65)*0.75;});
  spots.push({x:0.6,z:1.85,r:1.5,n:L("360도 클린부스터 공기청정기","360-Degree Smart Air Purifier"),d:L("512호의 쾌적한 연구 공기를 책임지는 시그니처 2단 원통형 공기청정기입니다.","Keeping the studio air crisp and fresh all day long.")});

  // 7) SNUPI 로보틱스 코너 (오른쪽 창가: Snoopy Go2 + Charlie Brown G1 + Franka 로봇팔 & Derpy)
  const matR=new THREE.Mesh(new THREE.PlaneGeometry(4.4,3.4),new THREE.MeshStandardMaterial({color:0x2b3340,roughness:0.85}));
  matR.rotation.x=-Math.PI/2;matR.position.set(4.8,0.01,-3.2);matR.receiveShadow=true;scene.add(matR);
  const snoopy=buildSnoopy();snoopy.grp.position.set(3.9,0,-2.6);snoopy.grp.rotation.y=-0.6;scene.add(snoopy.grp);
  const charlie=buildCharlie();charlie.grp.position.set(5.8,0,-3.7);charlie.grp.rotation.y=-0.5;scene.add(charlie.grp);
  const bench=buildRobotArmBench();bench.grp.position.set(4.5,0,-4.45);scene.add(bench.grp);
  colliders.push({x0:3.6,x1:5.4,z0:-5.0,z1:-3.9});
  anims.push(t=>{
    snoopy.body.position.y=0.42+Math.sin(t*2.4)*0.015;
    snoopy.head.rotation.y=Math.sin(t*1.1)*0.22;
    charlie.armR.rotation.z=0.35+Math.sin(t*2.2)*0.32;
    charlie.head.rotation.y=Math.sin(t*0.9)*0.2;
    bench.j1.rotation.y=Math.sin(t*0.8)*0.65;
    bench.j2.rotation.z=Math.sin(t*1.4)*0.22;
  });
  spots.push({x:4.4,z:-2.6,r:2.2,n:L("SNUPI 로보틱스 코너 (Snoopy & Charlie Brown)","SNUPI Robotics Bay (Snoopy & Charlie Brown)"),d:L("4족 보행 로봇 Snoopy, 휴머노이드 Charlie Brown, 그리고 관절 로봇팔이 물리 지능(Physical AI)을 시연하는 공간입니다.","Quadruped robot Snoopy, humanoid Charlie Brown, and the articulated manipulator arm in action!")});

  // 8) 입구 쪽 아담한 티 테이블, H100 GPU 서버 랙 & 실내 관엽식물
  const cred=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.85,0.55),new THREE.MeshStandardMaterial({color:0xcfa97e,roughness:0.65}));
  cred.position.set(4.4,0.425,5.2);cred.castShadow=true;scene.add(cred);
  const kettle=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.13,0.22,10),new THREE.MeshStandardMaterial({color:0x1f2937,metalness:0.6,roughness:0.3}));
  kettle.position.set(3.9,0.96,5.2);scene.add(kettle);
  // 미니 GPU 서버 랙 (전면 좌측 코너)
  const rack=new THREE.Group();rack.position.set(-6.9,0,4.85);
  const rBody=new THREE.Mesh(new THREE.BoxGeometry(0.75,1.85,0.85),new THREE.MeshStandardMaterial({color:0x181c24,roughness:0.38,metalness:0.45}));
  rBody.position.y=0.925;rBody.castShadow=true;rack.add(rBody);
  const rLeds=[];
  for(let i=0;i<6;i++){
    const lm=new THREE.MeshBasicMaterial({color:i%2?0x38bdf8:0x34d399});
    const lb=new THREE.Mesh(new THREE.BoxGeometry(0.54,0.03,0.02),lm);
    lb.position.set(0,0.42+i*0.24,-0.435);rack.add(lb);rLeds.push(lm);
  }
  scene.add(rack);
  colliders.push({x0:-7.4,x1:-6.4,z0:4.3,z1:5.4});
  anims.push(t=>{rLeds.forEach((m,i)=>m.color.setHex(Math.sin(t*3.2+i*1.1)>0?(i%2?0x38bdf8:0x34d399):0x1e3a5f));});
  spots.push({x:-6.2,z:4.4,r:1.7,n:L("SNUPI GPU 클러스터 랙","SNUPI GPU Cluster Rack"),d:L("멀티모달 파운데이션 모델과 월드 모델을 학습시키는 연구실 전용 GPU 서버 캐비닛입니다.","Dedicated GPU cluster powering multimodal & world model training.")});

  const mkPlant=plantBuilder();
  scene.add(mkPlant(1.35,0xe5dfd6).translateX(-5.6).translateZ(5.0));
  scene.add(mkPlant(1.2,0xd8d0c4).translateX(6.7).translateZ(-4.8));
  scene.add(mkPlant(1.05,0xe5dfd6).translateX(6.6).translateZ(4.9));

  // 창가 햇살 빛기둥 (부드러운 투명 플레인)
  const shaftMat=new THREE.MeshBasicMaterial({color:0xfff4d6,transparent:true,opacity:0.06,side:THREE.DoubleSide,depthWrite:false});
  const shafts=[];
  for(const sx of [-2.4,0.8,3.6]){
    const sh=new THREE.Mesh(new THREE.PlaneGeometry(2.4,4.2),shaftMat);
    sh.position.set(sx,1.6,-3.8);sh.rotation.x=-0.55;scene.add(sh);shafts.push(sh);
  }

  return {scene,vista,hemi,sun,inLights,shaftMat,anims,colliders,spots,screenMat:null,
    moving:[booster,snoopy.grp,charlie.grp,bench.grp]};
}

/* ───────── ROOM 2: 138동 6층 민상렬 홀 & 야외 옥상 정원 (IMG_5012 기반!) ───────── */
function buildRoomHall(){
  const scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0xcbd6da,28,125);
  const vista=buildGwanaksanVista(scene);
  const anims=[],colliders=[],spots=[];

  const hemi=new THREE.HemisphereLight(0xdff1ff,0x9e8f7d,1.0);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff5e2,1.2);
  sun.position.set(12,18,-26);sun.castShadow=true;
  // The only moving shadow caster in the hall is the avatar.
  // The robots in 512 still cast animated shadows every frame.
  sun.shadow.autoUpdate=false;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-12;sun.shadow.camera.right=12;sun.shadow.camera.top=12;sun.shadow.camera.bottom=-12;
  scene.add(sun);
  const inLights=[];
  for(const [lx,lz] of [[-4.2,-2],[0.0,-1.5],[4.2,-1.5],[-2.5,3.2],[3.0,3.2]]){
    const pl=new THREE.PointLight(0xfff6e8,0.6,15,1.5);pl.position.set(lx,3.9,lz);scene.add(pl);inLights.push(pl);
  }

  // 1) 따뜻한 밝은 오크 원목 마루 바닥 (IMG_5012!)
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(18.0,13.0),new THREE.MeshStandardMaterial({map:texWood(),roughness:0.55}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.name="floor";scene.add(floor);

  // 2) 짙은 우드-토프 천장 + 매립 선형 LED 조명 띠 + 우측 모던 링 펜던트 조명 (IMG_5012 상단!)
  const ceil=new THREE.Mesh(new THREE.PlaneGeometry(18.2,13.2),new THREE.MeshStandardMaterial({color:0x60544b,roughness:0.84,emissive:0x4a3f37,emissiveIntensity:0.72}));
  ceil.rotation.x=Math.PI/2;ceil.position.y=4.35;scene.add(ceil);
  const cLedMat=new THREE.MeshBasicMaterial({color:0xfff9ee});
  for(const cz of [-4.2,-1.4,1.6,4.2]){
    for(const cx of [-5.2,-1.4,2.4,5.8]){
      const st=new THREE.Mesh(new THREE.BoxGeometry(2.3,0.03,0.15),cLedMat);
      st.position.set(cx,4.33,cz);scene.add(st);
    }
  }
  const ringLamp=new THREE.Mesh(new THREE.TorusGeometry(0.95,0.028,8,36),cLedMat);
  ringLamp.rotation.x=Math.PI/2;ringLamp.position.set(3.2,3.75,-1.8);scene.add(ringLamp);

  // 3) 270도 통유리 커튼월 + 브론즈 멀리언 + 시그니처 원형 기둥 & 사각 스피커 기둥 (IMG_5012 완벽 재현!)
  const mulMat=new THREE.MeshStandardMaterial({color:0x2b231f,roughness:0.42,metalness:0.45});
  const colMat=new THREE.MeshStandardMaterial({color:0x4e3e36,roughness:0.52,metalness:0.25});
  const glassMat=new THREE.MeshPhysicalMaterial({color:0xeef7ff,transparent:true,opacity:0.14,roughness:0.08,metalness:0.15});

  // 뒤쪽 대형 통유리 커튼월 (z = -6.5, x: -9..+9, 오른쪽 x: +4.8..+7.4는 야외 옥상 정원으로 나가는 개방 통로!)
  const backGlassL=new THREE.Mesh(new THREE.PlaneGeometry(13.8,4.25),glassMat);
  backGlassL.position.set(-2.1,2.15,-6.5);scene.add(backGlassL);
  const backGlassR=new THREE.Mesh(new THREE.PlaneGeometry(1.6,4.25),glassMat);
  backGlassR.position.set(8.2,2.15,-6.5);scene.add(backGlassR);
  // IMG_5012 시그니처: 상단 유리에 은은히 비치는 천장 LED 반사 빛줄기!
  const reflMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0.12,depthWrite:false});
  for(const rx of [-6.0,-3.3,-0.5,1.8]){
    for(const ry of [3.15,3.72]){
      const rf=new THREE.Mesh(new THREE.PlaneGeometry(1.35,0.1),reflMat);
      rf.position.set(rx,ry,-6.46);rf.rotation.z=0.09;scene.add(rf);
    }
  }
  // 뒤쪽 수직 멀리언
  for(const mx of [-8.9,-6.6,-4.3,-2.0,0.3,2.6,4.8,7.4,8.9]){
    const m=new THREE.Mesh(new THREE.BoxGeometry(0.1,4.35,0.14),mulMat);m.position.set(mx,2.18,-6.5);scene.add(m);
  }
  // 뒤쪽 수평 트랜섬 2줄 (하단 + 중단, IMG_5012 비율!)
  for(const my of [0.68,2.55,4.28]){
    const hL=new THREE.Mesh(new THREE.BoxGeometry(13.8,0.09,0.14),mulMat);hL.position.set(-2.1,my,-6.5);scene.add(hL);
    const hR=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.09,0.14),mulMat);hR.position.set(8.2,my,-6.5);scene.add(hR);
  }
  // 오른쪽 전면 통유리 커튼월 (x = +9.0, z: -6.5..+6.5)
  const rightGlass=new THREE.Mesh(new THREE.PlaneGeometry(13.0,4.25),glassMat);
  rightGlass.rotation.y=-Math.PI/2;rightGlass.position.set(9.0,2.15,0);scene.add(rightGlass);
  for(const mz of [-4.2,-1.9,0.4,2.7,5.0]){
    const m=new THREE.Mesh(new THREE.BoxGeometry(0.14,4.35,0.1),mulMat);m.position.set(9.0,2.18,mz);scene.add(m);
  }
  for(const my of [0.68,2.55,4.28]){
    const h=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.09,13.0),mulMat);h.position.set(9.0,my,0);scene.add(h);
  }
  // 왼쪽 뒤쪽 통유리 (x = -9.0, z: -6.5..0.5) + 왼쪽 앞쪽 우드 아트월
  const leftGlass=new THREE.Mesh(new THREE.PlaneGeometry(7.0,4.25),glassMat);
  leftGlass.rotation.y=Math.PI/2;leftGlass.position.set(-9.0,2.15,-3.0);scene.add(leftGlass);
  for(const mz of [-4.2,-1.9,0.4]){
    const m=new THREE.Mesh(new THREE.BoxGeometry(0.14,4.35,0.1),mulMat);m.position.set(-9.0,2.18,mz);scene.add(m);
  }
  for(const my of [0.68,2.55,4.28]){
    const h=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.09,7.0),mulMat);h.position.set(-9.0,my,-3.0);scene.add(h);
  }
  const warmWall=new THREE.MeshStandardMaterial({color:0xefeae0,roughness:0.8});
  const wLF=new THREE.Mesh(new THREE.BoxGeometry(0.24,4.35,6.1),warmWall);wLF.position.set(-9.0,2.18,3.5);scene.add(wLF);
  const wFront=new THREE.Mesh(new THREE.BoxGeometry(18.2,4.35,0.24),warmWall);wFront.position.set(0,2.18,6.5);scene.add(wFront);
  const hallPlaqueBack=new THREE.Mesh(new THREE.BoxGeometry(1.44,0.46,0.03),new THREE.MeshStandardMaterial({color:0x182230}));
  hallPlaqueBack.position.set(-6.2,2.15,6.36);scene.add(hallPlaqueBack);
  const hallPlaque=new THREE.Mesh(new THREE.PlaneGeometry(1.4,0.42),new THREE.MeshBasicMaterial({map:texPlaque(tr(L("6F 민상렬 홀","6F Min Sang-ryul Hall")),"Bldg 138  Min Sang-ryul Hall","#f4c76b")}));
  hallPlaque.position.set(-6.2,2.15,6.335);hallPlaque.rotation.y=Math.PI;scene.add(hallPlaque);

  // 시그니처 내부 기둥들 (IMG_5012: 좌중앙 사각 기둥 + 상단 비상등 + 스피커 바 + 우중앙 슬림 원형 브론즈 기둥!)
  const sqPier=new THREE.Mesh(new THREE.BoxGeometry(0.42,4.35,0.42),colMat);sqPier.position.set(-2.0,2.18,-5.9);sqPier.castShadow=true;scene.add(sqPier);
  const spkBar=new THREE.Mesh(new THREE.BoxGeometry(0.95,0.16,0.2),new THREE.MeshStandardMaterial({color:0x15171c,roughness:0.4}));
  spkBar.position.set(-2.0,2.62,-5.62);scene.add(spkBar);
  const chime=new THREE.Mesh(new THREE.BoxGeometry(0.36,0.14,0.1),new THREE.MeshStandardMaterial({color:0xf1ede6,roughness:0.45}));
  chime.position.set(-2.0,3.92,-5.64);scene.add(chime);
  const rndCol=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,4.35,18),colMat);rndCol.position.set(3.2,2.18,-5.9);rndCol.castShadow=true;scene.add(rndCol);

  // 유리 벽 충돌 (야외 옥상 정원 통로 x: 4.8..7.4만 열어둠!)
  colliders.push({x0:-9.2,x1:4.75,z0:-6.7,z1:-6.2});
  colliders.push({x0:7.45,x1:9.2,z0:-6.7,z1:-6.2});

  // 4) 85인치 대형 4K 스탠드 스크린 (IMG_5012 왼쪽 통유리 앞!)
  const scrGrp=new THREE.Group();scrGrp.position.set(-4.6,0,-4.9);scrGrp.rotation.y=0.14;
  const scrFrame=new THREE.Mesh(new THREE.BoxGeometry(3.15,1.82,0.08),new THREE.MeshStandardMaterial({color:0x14171d,roughness:0.35}));
  scrFrame.position.y=1.95;scrFrame.castShadow=true;scrGrp.add(scrFrame);
  const screenMat=new THREE.MeshBasicMaterial({map:texHallScreen(hallSlide)});
  const scrFace=new THREE.Mesh(new THREE.PlaneGeometry(3.04,1.72),screenMat);scrFace.position.set(0,1.95,0.044);scrGrp.add(scrFace);
  const scrLegMat=new THREE.MeshStandardMaterial({color:0x22262e,metalness:0.5,roughness:0.4});
  for(const lx of [-1.05,1.05]){
    const p=new THREE.Mesh(new THREE.BoxGeometry(0.08,1.1,0.08),scrLegMat);p.position.set(lx,0.55,-0.02);scrGrp.add(p);
    const ft=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.05,0.72),scrLegMat);ft.position.set(lx,0.025,0.02);scrGrp.add(ft);
  }
  scene.add(scrGrp);
  colliders.push({x0:-6.3,x1:-2.9,z0:-5.5,z1:-4.4});
  spots.push({x:-4.4,z:-3.7,r:2.4,action:"slide",n:L("85인치 대형 스크린 (클릭해 화면 전환)","85-Inch Display (Click to Switch Slide)"),d:L("클릭하거나 E를 누르면 관악산 능선, SNUPI 세미나, 민상렬 홀 콘서트 화면으로 바뀝니다.","Click or press E to switch between Gwanaksan wallpaper, SNUPI Seminar, and Hall Concert.")});

  // 5) 내추럴 허니오크 세미나 테이블 + 크림 베이지 의자 + 노트북 (IMG_5012 배치!)
  const oakMat=new THREE.MeshStandardMaterial({color:0xc9965b,roughness:0.48});
  const blackLeg=new THREE.MeshStandardMaterial({color:0x1e2127,metalness:0.4,roughness:0.5});
  const chairCream=new THREE.MeshStandardMaterial({color:0xe5ded3,roughness:0.82});

  const tableLeg=new THREE.BoxGeometry(0.05,0.73,0.05);
  function mkHallTable(cx,cz,w,d,rotY){
    const g=new THREE.Group();
    const top=new THREE.Mesh(new THREE.BoxGeometry(w,0.055,d),oakMat);top.position.y=0.75;top.castShadow=true;top.receiveShadow=true;g.add(top);
    for(const lx of [-w/2+0.12,w/2-0.12]){
      const f1=new THREE.Mesh(tableLeg,blackLeg);f1.position.set(lx,0.365,-d/2+0.1);g.add(f1);
      const f2=new THREE.Mesh(tableLeg,blackLeg);f2.position.set(lx,0.365,d/2-0.1);g.add(f2);
      const bar=new THREE.Mesh(new THREE.BoxGeometry(0.04,0.04,d-0.2),blackLeg);bar.position.set(lx,0.04,0);g.add(bar);
    }
    g.position.set(cx,0,cz);g.rotation.y=rotY||0;
    scene.add(g);
    const hw=(rotY?d:w)*0.5+0.15,hd=(rotY?w:d)*0.5+0.15;
    colliders.push({x0:cx-hw,x1:cx+hw,z0:cz-hd,z1:cz+hd});
  }
  const seatGeo=new THREE.BoxGeometry(0.46,0.06,0.44);
  const backGeo=new THREE.BoxGeometry(0.46,0.42,0.055);
  const legGeo=new THREE.CylinderGeometry(0.016,0.014,0.44,6);
  function mkHallChair(cx,cz,rotY){
    const g=new THREE.Group();
    const seat=new THREE.Mesh(seatGeo,chairCream);seat.position.y=0.45;seat.castShadow=true;g.add(seat);
    const back=new THREE.Mesh(backGeo,chairCream);back.position.set(0,0.68,0.20);back.rotation.x=0.1;back.castShadow=true;g.add(back);
    for(const [lx,lz] of [[-0.19,-0.17],[0.19,-0.17],[-0.19,0.17],[0.19,0.17]]){
      const lg=new THREE.Mesh(legGeo,blackLeg);lg.position.set(lx,0.22,lz);g.add(lg);
    }
    g.position.set(cx,0,cz);g.rotation.y=rotY||0;scene.add(g);
  }
  // 앞열 발표 테이블 + 중앙 세미나 롱테이블 + 오른쪽 테이블
  mkHallTable(-3.4,-2.6,3.2,0.85,0);
  mkHallTable(-1.0,0.2,4.2,0.92,Math.PI/2);
  mkHallTable(3.2,-0.8,3.6,0.88,Math.PI/2);
  // 노트북 & 텀블러 소품
  scene.add(mkLaptop(-3.8,0.79,-2.55,0.1,0xcbd5e1));
  scene.add(mkLaptop(-1.1,0.79,-0.6,1.45,0x64748b));
  scene.add(mkLaptop(-0.85,0.79,0.8,-1.5,0xcbd5e1));
  scene.add(mkLaptop(3.05,0.79,-1.2,1.55,0x94a3b8));
  scene.add(mkLaptop(3.15,0.79,0.15,1.4,0xe2e8f0));
  // 크림 베이지 의자 배치
  [[-4.3,-3.3,Math.PI],[-3.4,-3.3,Math.PI],[-2.5,-3.3,Math.PI],[-1.75,-0.9,-Math.PI/2],[-1.75,0.3,-Math.PI/2],[-1.75,1.4,-Math.PI/2],[-0.25,-0.6,Math.PI/2],[-0.25,0.7,Math.PI/2],[2.4,-1.6,-Math.PI/2],[2.4,-0.3,-Math.PI/2],[3.95,-1.5,Math.PI/2],[3.95,-0.2,Math.PI/2]].forEach(([x,z,r])=>mkHallChair(x,z,r));
  spots.push({x:-1.0,z:0.2,r:2.2,action:"sit",sitPos:{x:-0.25,z:0.7,yaw:Math.PI/2},n:L("민상렬 홀 세미나 테이블 (앉기)","Seminar Table (Sit Down)"),d:L("관악산을 바라보며 세미나와 토론이 열리는 원목 테이블입니다.","Warm oak seminar tables overlooking Gwanaksan.")});

  // 6) 우측 코너 클래식 그랜드 피아노 (민상렬홀 콘서트++ 오마주!)
  const piano=new THREE.Group();piano.position.set(6.4,0,3.8);piano.rotation.y=-2.4;
  const pBlack=new THREE.MeshStandardMaterial({color:0x111318,roughness:0.15,metalness:0.4});
  const pBody=new THREE.Mesh(new THREE.BoxGeometry(1.55,0.34,1.95),pBlack);pBody.position.y=0.92;pBody.castShadow=true;piano.add(pBody);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.04,1.88),pBlack);lid.position.set(0.28,1.38,0);lid.rotation.z=0.45;piano.add(lid);
  const keysM=new THREE.Mesh(new THREE.BoxGeometry(1.32,0.05,0.24),new THREE.MeshBasicMaterial({color:0xfafaf5}));keysM.position.set(0,0.76,0.92);piano.add(keysM);
  for(const [lx,lz] of [[-0.62,0.75],[0.62,0.75],[0,-0.78]]){
    const lg=new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.035,0.75,8),pBlack);lg.position.set(lx,0.375,lz);piano.add(lg);
  }
  const benchP=new THREE.Mesh(new THREE.BoxGeometry(0.76,0.48,0.34),pBlack);benchP.position.set(0,0.24,1.35);piano.add(benchP);
  scene.add(piano);
  colliders.push({x0:5.2,x1:7.8,z0:2.5,z1:5.1});
  spots.push({x:5.6,z:3.1,r:2.0,n:L("민상렬 홀 콘서트 그랜드 피아노","Min Sang-ryul Hall Concert Grand Piano"),d:L("관악산 풍경을 배경으로 클래식 실내악이 울려 퍼지는 민상렬 홀 콘서트++의 무대 피아노입니다.","Concert grand piano for the famous Gwanaksan chamber music recitals.")});

  // 7) 6층 야외 옥상 정원 테라스 (z: -6.5..-11.6, 콘크리트 턱 + 유리 난간 + 단풍/대나무 화분 + 원목 벤치!)
  const deck=new THREE.Mesh(new THREE.BoxGeometry(18.6,0.16,5.3),new THREE.MeshStandardMaterial({color:0xa39788,roughness:0.86}));
  deck.position.set(0,-0.08,-9.15);deck.receiveShadow=true;deck.name="floor";scene.add(deck);
  const curb=new THREE.Mesh(new THREE.BoxGeometry(18.6,0.42,0.28),new THREE.MeshStandardMaterial({color:0xbfb9b0,roughness:0.85}));
  curb.position.set(0,0.21,-11.72);scene.add(curb);
  const railGlass=new THREE.Mesh(new THREE.PlaneGeometry(18.4,0.92),new THREE.MeshPhysicalMaterial({color:0xdff2ff,transparent:true,opacity:0.24,roughness:0.1}));
  railGlass.position.set(0,0.88,-11.72);scene.add(railGlass);
  const railTop=new THREE.Mesh(new THREE.BoxGeometry(18.6,0.055,0.075),new THREE.MeshStandardMaterial({color:0xc2cad4,metalness:0.75,roughness:0.25}));
  railTop.position.set(0,1.34,-11.72);scene.add(railTop);
  const postGeo=new THREE.BoxGeometry(0.045,0.92,0.045);
  for(let rx=-9;rx<=9;rx+=2.25){
    const post=new THREE.Mesh(postGeo,railTop.material);post.position.set(rx,0.88,-11.72);scene.add(post);
  }
  // 사진 1 가운데 통유리 바로 바깥에 보이는 단풍/관목 화분 & 테라스 나무들!
  const mkPlant=plantBuilder();
  [[-6.5,-8.4,1.6],[-0.5,-8.2,2.05],[0.6,-8.6,1.5],[3.4,-9.6,1.45],[-4.5,-10.2,1.65]].forEach(([px,pz,sc])=>{
    scene.add(mkPlant(sc,0x6e6862).translateX(px).translateZ(pz));
  });
  // 야외 원목 전망 벤치
  for(const bx of [-3.2,2.2]){
    const bch=new THREE.Mesh(new THREE.BoxGeometry(1.9,0.44,0.52),oakMat);bch.position.set(bx,0.22,-10.5);bch.castShadow=true;scene.add(bch);
  }
  spots.push({x:2.2,z:-9.8,r:2.3,action:"sit",sitPos:{x:2.2,z:-10.45,yaw:Math.PI},n:L("6층 야외 옥상 정원 전망 벤치 (앉기)","6F Rooftop Garden Bench (Sit)"),d:L("138동 6층 옥상 정원에서 탁 트인 관악산 능선과 산바람을 온몸으로 느껴 보세요!","Take in the sweeping Gwanaksan mountain view from the 6F rooftop garden!")});

  // 실내 햇살 빛기둥
  const shaftMat=new THREE.MeshBasicMaterial({color:0xfff4d6,transparent:true,opacity:0.055,side:THREE.DoubleSide,depthWrite:false});
  for(const sx of [-3.2,1.2,5.0]){
    const sh=new THREE.Mesh(new THREE.PlaneGeometry(2.8,4.6),shaftMat);
    sh.position.set(sx,1.9,-4.5);sh.rotation.x=-0.52;scene.add(sh);
  }

  return {scene,vista,hemi,sun,inLights,shaftMat,anims,colliders,spots,screenMat};
}

/* ───────── 씬 분위기(낮/비/노을/밤) 적용 ───────── */
function applyMood(roomObj,moodId){
  const m=MOODS[moodId]||MOODS.day;
  roomObj.scene.fog.color.setHex(m.fog);
  roomObj.scene.fog.near=m.fogNear||30;
  roomObj.scene.fog.far=m.fogFar||160;
  roomObj.vista.skyMat.uniforms.topCol.value.setHex(m.skyTop);
  roomObj.vista.skyMat.uniforms.botCol.value.setHex(m.skyBot);
  roomObj.vista.stars.visible=!!m.stars;
  roomObj.vista.rain.visible=!!m.rain;
  roomObj.vista.mistMat.opacity=m.rain?0.42:m.id==="night"?0.06:0.22;
  if(roomObj.vista.cloudMat){
    roomObj.vista.cloudMat.color.setHex(m.id==="sunset"?0xffd0a8:m.id==="night"?0x243454:m.rain?0xdde5e8:0xffffff);
    roomObj.vista.cloudMat.opacity=m.id==="night"?0.18:m.rain?0.55:0.78;
  }
  if(roomObj.vista.vistaLight){
    roomObj.vista.vistaLight.color.setHex(m.vistaCol||0xfff9ee);
    roomObj.vista.vistaLight.intensity=m.vistaInt!=null?m.vistaInt:1.0;
  }
  roomObj.sun.color.setHex(m.sunCol);
  roomObj.sun.intensity=m.sunInt;
  roomObj.sun.position.set(m.sunPos[0],m.sunPos[1],m.sunPos[2]);
  roomObj.sun.shadow.needsUpdate=true;
  roomObj.hemi.color.setHex(m.hemiSky);
  roomObj.hemi.groundColor.setHex(m.hemiGnd);
  roomObj.hemi.intensity=m.hemiInt;
  for(const pl of roomObj.inLights)pl.intensity=m.inInt;
  if(roomObj.shaftMat)roomObj.shaftMat.opacity=m.id==="sunset"?0.09:m.id==="day"?0.055:0.0;
}

function defaultMoodFromGame(){
  if(K.rain())return "mist";
  const h=K.hour();
  if(h>=17.5&&h<19.8)return "sunset";
  if(h>=19.8||h<6)return "night";
  return "day";
}

/* ───────── UI & CSS ───────── */
function css(){
  if($("snupi-css"))return;
  const s=document.createElement("style");s.id="snupi-css";
  s.textContent=`
#snupi-ov{position:fixed;inset:0;z-index:120;background:#11161f;overflow:hidden;user-select:none;font-family:inherit}
#snupi-cv{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#snupi-cv:active{cursor:grabbing}
.sn-top{position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;pointer-events:none;transition:opacity .2s}
.sn-pill{pointer-events:auto;display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:7px 11px;border-radius:14px;background:rgba(16,22,32,.78);backdrop-filter:blur(10px);color:#f3f5f8;border:1px solid rgba(255,255,255,.16);box-shadow:0 8px 28px rgba(0,0,0,.35);font-size:12.5px}
.sn-pill b{font-size:13.5px}
.sn-pill button{font:inherit;font-size:12px;font-weight:600;padding:4px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#f3f5f8;cursor:pointer}
.sn-pill button:hover{background:rgba(255,255,255,.18)}
.sn-pill button.on{background:#38bdf8;color:#0b1220;border-color:#38bdf8}
.sn-pill button.exit{background:#e9776b;color:#fff;border-color:#e9776b}
.sn-bot{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:7px;max-width:95vw;pointer-events:none;transition:opacity .2s}
.sn-note{pointer-events:none;padding:7px 14px;border-radius:12px;background:rgba(16,22,32,.84);color:#fef3c7;border:1px solid rgba(254,243,199,.28);font-size:12.5px;max-width:520px;text-align:center;line-height:1.45;opacity:0;transition:opacity .25s}
.sn-note.show{opacity:1}
.sn-hint{font-size:11.5px;color:#cbd5e1}
#snupi-ov.clean .sn-top,#snupi-ov.clean .sn-bot{opacity:0;pointer-events:none;visibility:hidden}
@media(max-width:1000px),(max-height:480px){
 #snupi-ov{--sn-edge:max(8px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))}
 .sn-bot{width:100%;max-width:calc(100% - 2 * var(--sn-edge));bottom:max(8px,env(safe-area-inset-bottom,0px))}
 .sn-bot .sn-pill{max-width:100%;box-sizing:border-box}
 .sn-pill{justify-content:center;gap:4px;padding:5px}
 .sn-pill button{padding:4px 6px;min-height:36px;min-width:36px}
 #snCams{width:100%;justify-content:center}
 #snCams button{flex:auto}
 .sn-top{left:var(--sn-edge);gap:5px}
 .sn-top,#snupi-ov .sn-unhide{top:max(8px,env(safe-area-inset-top,0px));right:var(--sn-edge)}
}
@media(max-height:480px){
 #snSub,.sn-bot .sn-hint{display:none}
}
.sn-unhide{position:absolute;top:12px;right:12px;display:none;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.3);background:rgba(16,22,32,.72);color:#fff;font:inherit;font-size:12px;cursor:pointer}
#snupi-ov.clean .sn-unhide{display:block}`;
  document.head.appendChild(s);
}

function showNote(msg,ms){
  const el=$("snNote");if(!el)return;
  el.textContent=msg;el.classList.add("show");
  clearTimeout(curToastTimer);
  curToastTimer=setTimeout(()=>el.classList.remove("show"),ms||4200);
}

function syncHeader(){
  if(!ov)return;
  const rm=ROOMS[curRoom];
  const tEl=$("snTitle"),sEl=$("snSub");
  if(tEl)tEl.textContent=`${rm.floor} ${tr(rm.n)}`;
  if(sEl)sEl.textContent=tr(rm.sub);
  ov.querySelectorAll("[data-rm]").forEach(b=>b.classList.toggle("on",b.dataset.rm===curRoom));
  ov.querySelectorAll("[data-md]").forEach(b=>b.classList.toggle("on",b.dataset.md===curMood));
  const vBtn=$("snView");
  if(vBtn)vBtn.textContent=viewMode==="first"?tr(L("👁️ 1인칭","👁️ 1st Person")):tr(L("🚶 3인칭","🚶 3rd Person"));
  const cWrap=$("snCams");
  if(cWrap&&cWrap.dataset.room!==curRoom){
    cWrap.dataset.room=curRoom;
    cWrap.innerHTML=rm.cams.map((c,i)=>`<button type="button" data-cam="${c.id}">[${i+1}] ${E(tr(c.n))}</button>`).join("");
    cWrap.querySelectorAll("[data-cam]").forEach(b=>b.onclick=()=>setCam(b.dataset.cam));
  }
}

function ensureOverlay(){
  if(ov)return;
  css();
  ov=document.createElement("div");ov.id="snupi-ov";ov.hidden=true;
  ov.innerHTML=`
    <canvas id="snupi-cv"></canvas>
    <div class="sn-top">
      <div class="sn-pill">
        <b id="snTitle"></b>
        <span class="sn-hint" id="snSub"></span>
      </div>
      <div class="sn-pill">
        <button type="button" data-rm="512">🤖 ${E(L("5F 512호","5F Rm 512"))}</button>
        <button type="button" data-rm="hall">🏔️ ${E(L("6F 민상렬 홀","6F Min Sang-ryul Hall"))}</button>
        <button type="button" data-md="day">☀️</button>
        <button type="button" data-md="mist">🌧️</button>
        <button type="button" data-md="sunset">🌅</button>
        <button type="button" data-md="night">🌙</button>
        <button type="button" id="snView">🚶 ${E(L("3인칭","3rd Person"))}</button>
        <button type="button" id="snHide">📷</button>
        <button type="button" class="exit" id="snExit">🚪 ${E(L("나가기","Exit"))}</button>
      </div>
    </div>
    <button type="button" class="sn-unhide" id="snUnhide">👁️ ${E(L("메뉴 보기 (H)","Show UI (H)"))}</button>
    <div class="sn-bot">
      <div class="sn-note" id="snNote"></div>
      <div class="sn-pill">
        <span id="snCams" style="display:flex;gap:5px;flex-wrap:wrap"></span>
        <span class="sn-hint">| ${E(L("WASD 이동, 드래그 회전, 바닥 클릭 이동, E 둘러보기","WASD move, Drag orbit, Click floor to walk, E inspect"))}</span>
      </div>
    </div>`;
  document.body.appendChild(ov);
  cv=$("snupi-cv");

  ov.querySelectorAll("[data-rm]").forEach(b=>b.onclick=()=>switchRoom(b.dataset.rm));
  ov.querySelectorAll("[data-md]").forEach(b=>b.onclick=()=>setMood(b.dataset.md));
  $("snView").onclick=()=>setViewMode(viewMode==="third"?"first":"third");
  $("snHide").onclick=()=>{hideUI=true;ov.classList.add("clean");};
  $("snUnhide").onclick=()=>{hideUI=false;ov.classList.remove("clean");};
  $("snExit").onclick=()=>close();

  // 포인터 드래그 회전 & 바닥/지점 클릭 이동
  cv.addEventListener("pointerdown",e=>{
    dragging=true;dragMoved=false;lx=e.clientX;ly=e.clientY;
    try{cv.setPointerCapture(e.pointerId);}catch(_){}
  });
  cv.addEventListener("pointermove",e=>{
    if(!dragging)return;
    const dx=e.clientX-lx,dy=e.clientY-ly;
    if(Math.hypot(dx,dy)>3)dragMoved=true;
    lx=e.clientX;ly=e.clientY;
    freeCam=null;
    camYaw-=dx*0.0065;
    camPitch=Math.max(-0.35,Math.min(1.05,camPitch+dy*0.005));
  });
  cv.addEventListener("pointerup",e=>{
    dragging=false;
    if(!dragMoved)onTap(e);
  });
  cv.addEventListener("wheel",e=>{
    e.preventDefault();
    freeCam=null;
    camDist=Math.max(1.8,Math.min(11.5,camDist+e.deltaY*0.005));
  },{passive:false});
}

function ensureRenderer(){
  if(renderer)return;
  renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  cv.addEventListener("webglcontextrestored",()=>{
    if(built.hall)built.hall.sun.shadow.needsUpdate=true;
  });
  if("toneMapping" in renderer&&THREE.ACESFilmicToneMapping){
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;
  }
  camera=new THREE.PerspectiveCamera(56,16/9,0.1,260);
  ray=new THREE.Raycaster();
  ndc=new THREE.Vector2();
}

// Bake the local transforms once. On its first update the scene still
// propagates the world matrix to every child. Keep paths to moving nodes live.
function fixFurnishings(room){
  const moving=new Set([room.sun,...room.vista.mists,...room.vista.clouds,...(room.moving||[])]);
  function prepare(o){
    if(moving.has(o))return true;
    let live=false;
    for(const child of o.children)if(prepare(child))live=true;
    o.updateMatrix();
    o.matrixAutoUpdate=false;
    o.matrixWorldAutoUpdate=live;
    return live;
  }
  prepare(room.scene);
}

function getRoomObj(id){
  if(!built[id]){
    built[id]=id==="hall"?buildRoomHall():buildRoom512();
    fixFurnishings(built[id]);
    built[id].avatar=buildAvatar();
    built[id].scene.add(built[id].avatar.grp);
  }
  return built[id];
}

function resize(){
  if(!renderer||!camera||!ov||ov.hidden)return;
  const w=window.innerWidth||960,h=window.innerHeight||600;
  renderer.setSize(w,h,false);
  camera.aspect=w/Math.max(1,h);
  camera.updateProjectionMatrix();
}

/* ───────── 충돌 & 클릭 이동 / 인터랙션 ───────── */
function blocked(roomObj,x,z){
  const b=ROOMS[curRoom].bounds;
  if(x<b.x0||x>b.x1||z<b.z0||z>b.z1)return true;
  for(const c of roomObj.colliders){
    if(x>c.x0-0.28&&x<c.x1+0.28&&z>c.z0-0.28&&z<c.z1+0.28)return true;
  }
  return false;
}

function interactNear(clickPt){
  const ro=getRoomObj(curRoom);
  const px=clickPt?clickPt.x:avatar.x,pz=clickPt?clickPt.z:avatar.z;
  let best=null,bd=99;
  for(const sp of ro.spots){
    const d=Math.hypot(px-sp.x,pz-sp.z);
    if(d<(clickPt?sp.r*1.1:sp.r+0.8)&&d<bd){bd=d;best=sp;}
  }
  if(!best)return false;
  if(best.action==="slide"&&ro.screenMat){
    hallSlide=(hallSlide+1)%3;
    const old=ro.screenMat.map;
    ro.screenMat.map=texHallScreen(hallSlide);
    ro.screenMat.needsUpdate=true;
    if(old&&old.dispose)old.dispose();
    K.snd("click");
    showNote(`🖥️ ${tr(best.n)}`,2800);
    return true;
  }
  if(best.action==="sit"&&best.sitPos){
    if(avatar.sit){avatar.sit=null;showNote(tr(L("자리에서 일어났어요","Stood up")),2000);}
    else{
      avatar.sit=best.sitPos;avatar.x=best.sitPos.x;avatar.z=best.sitPos.z;avatar.yaw=best.sitPos.yaw;avatar.tx=avatar.tz=null;
      K.snd("good");
      showNote(`🪑 ${tr(best.d)}`,4200);
    }
    return true;
  }
  K.snd("click");
  showNote(`✨ ${tr(best.n)} — ${tr(best.d)}`,4500);
  return true;
}

function onTap(e){
  if(!ray||!camera||!cv)return;
  const r=cv.getBoundingClientRect();
  ndc.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera);
  const ro=getRoomObj(curRoom);
  const floors=ro.scene.children.filter(o=>o.name==="floor");
  const hits=ray.intersectObjects(floors,false);
  if(!hits.length)return;
  const pt=hits[0].point;
  freeCam=null;
  if(interactNear(pt))return;
  avatar.sit=null;
  const b=ROOMS[curRoom].bounds;
  avatar.tx=Math.max(b.x0,Math.min(b.x1,pt.x));
  avatar.tz=Math.max(b.z0,Math.min(b.z1,pt.z));
}

function calcThirdCam(){
  const b=ROOMS[curRoom].bounds;
  const ox=Math.sin(camYaw)*Math.cos(camPitch)*camDist;
  const oz=Math.cos(camYaw)*Math.cos(camPitch)*camDist;
  const oy=Math.sin(camPitch)*camDist;
  let k=1;
  const minX=b.x0-0.1,maxX=b.x1+0.1,minZ=b.z0-0.1,maxZ=b.z1+0.35;
  if(avatar.x+ox<minX&&ox<0)k=Math.min(k,(minX-avatar.x)/ox);
  if(avatar.x+ox>maxX&&ox>0)k=Math.min(k,(maxX-avatar.x)/ox);
  if(avatar.z+oz<minZ&&oz<0)k=Math.min(k,(minZ-avatar.z)/oz);
  if(avatar.z+oz>maxZ&&oz>0)k=Math.min(k,(maxZ-avatar.z)/oz);
  k=Math.max(0.35,Math.min(1,k));
  const cx=avatar.x+ox*k,cz=avatar.z+oz*k;
  const cy=Math.max(1.15,Math.min(curRoom==="hall"?3.95:3.1,1.62+oy*k));
  const lx=avatar.x-Math.sin(camYaw)*3.2,lz=avatar.z-Math.cos(camYaw)*3.2;
  const ly=Math.max(0.6,1.52-Math.sin(camPitch)*1.8);
  return {pos:new THREE.Vector3(cx,cy,cz),look:new THREE.Vector3(lx,ly,lz)};
}

/* ───────── 룸 전환 / 무드 / 시점 / 카메라 프리셋 ───────── */
function switchRoom(roomId){
  curRoom=ROOMS[roomId]?roomId:"512";
  const sp=ROOMS[curRoom].spawn;
  avatar.x=sp.x;avatar.z=sp.z;avatar.yaw=sp.yaw;avatar.tx=avatar.tz=null;avatar.sit=null;
  freeCam=null;camYaw=0.26;camPitch=0.06;camDist=2.9;
  const ro=getRoomObj(curRoom);
  applyMood(ro,curMood);
  if(camera){
    const c=calcThirdCam();
    camera.position.set(c.pos.x,c.pos.y,c.pos.z);
    camera.lookAt(c.look);
  }
  const st=S();
  st.lastRoom=curRoom;
  if(curRoom==="512")st.visits512=(st.visits512||0)+1;
  else st.visitsHall=(st.visitsHall||0)+1;
  ST.save();
  syncHeader();
  K.snd("click");
  showNote(`${ROOMS[curRoom].floor} ${tr(ROOMS[curRoom].n)} — ${tr(ROOMS[curRoom].sub)}`,3800);
}
API.switchRoom=switchRoom;

function setMood(moodId){
  if(!MOODS[moodId])return;
  curMood=moodId;
  S().lastMood=moodId;ST.save();
  applyMood(getRoomObj(curRoom),curMood);
  syncHeader();
  K.snd("click");
  showNote(`${MOODS[curMood].i} ${tr(MOODS[curMood].n)}`,2200);
}
API.setMood=setMood;

function setViewMode(mode){
  viewMode=mode==="first"?"first":"third";
  freeCam=null;
  syncHeader();
  K.snd("click");
}
API.setViewMode=setViewMode;

function setCam(presetId){
  const c=ROOMS[curRoom].cams.find(x=>x.id===presetId);
  if(!c)return;
  freeCam={pos:new THREE.Vector3(...c.pos),look:new THREE.Vector3(...c.look)};
  if(camera){camera.position.set(c.pos[0],c.pos[1],c.pos[2]);camera.lookAt(freeCam.look);}
  K.snd("click");
  showNote(`🎥 ${tr(c.n)}`,2000);
}
API.setCam=setCam;

/* ───────── 메인 3D 실내 루프 ───────── */
function tick(now){
  if(!openFlag)return;
  rafId=requestAnimationFrame(tick);
  if(document.hidden){lastT=now;return;}
  const dt=Math.min(0.05,(now-lastT)/1000);
  lastT=now;animT+=dt;

  const ro=getRoomObj(curRoom);
  // 1) 이동 처리 (WASD/화살표 또는 바닥 클릭 목적지)
  let ix=0,iz=0;
  if(keys.w||keys.arrowup)iz++;
  if(keys.s||keys.arrowdown)iz--;
  if(keys.a||keys.arrowleft)ix--;
  if(keys.d||keys.arrowright)ix++;
  let vx=0,vz=0;
  if(ix||iz){
    freeCam=null;avatar.sit=null;avatar.tx=avatar.tz=null;
    const fx=-Math.sin(camYaw),fz=-Math.cos(camYaw);
    const rx=-fz,rz=fx;
    vx=fx*iz+rx*ix;vz=fz*iz+rz*ix;
  }else if(avatar.tx!=null&&avatar.tz!=null){
    const dx=avatar.tx-avatar.x,dz=avatar.tz-avatar.z,d=Math.hypot(dx,dz);
    if(d<0.18){avatar.tx=avatar.tz=null;}
    else{vx=dx/d;vz=dz/d;}
  }
  const vl=Math.hypot(vx,vz);
  if(vl>0.01){
    vx/=vl;vz/=vl;
    const spd=3.3;
    const nx=avatar.x+vx*spd*dt,nz=avatar.z+vz*spd*dt;
    if(!blocked(ro,nx,avatar.z))avatar.x=nx;
    if(!blocked(ro,avatar.x,nz))avatar.z=nz;
    avatar.yaw=Math.atan2(vx,vz);
    avatar.bob+=dt*10;
  }

  // 아바타 자세 업데이트 (카메라 프리셋 감상 모드나 1인칭에서는 아바타 숨김)
  const av=ro.avatar;
  const visible=viewMode!=="first"&&!freeCam;
  const y=avatar.sit?-0.22:vl>0.01?Math.abs(Math.sin(avatar.bob))*0.04:0;
  const pos=av.grp.position;
  if(!ro.sun.shadow.autoUpdate&&(visible!==av.grp.visible||visible&&(
    vl>0.01||pos.y!==y||pos.x!==avatar.x||pos.z!==avatar.z||av.grp.rotation.y!==avatar.yaw
  )))ro.sun.shadow.needsUpdate=true;
  av.grp.visible=visible;
  pos.set(avatar.x,y,avatar.z);
  av.grp.rotation.y=avatar.yaw;
  const sw=vl>0.01?Math.sin(avatar.bob)*0.45:0;
  av.legL.rotation.x=avatar.sit?-1.1:sw;
  av.legR.rotation.x=avatar.sit?-1.1:-sw;
  av.armL.rotation.x=-sw*0.7;
  av.armR.rotation.x=sw*0.7;

  // 2) 카메라 업데이트
  if(freeCam){
    camera.position.lerp(freeCam.pos,Math.min(1,dt*6));
    camera.lookAt(freeCam.look);
  }else if(viewMode==="first"){
    const ey=avatar.sit?1.25:1.58;
    camera.position.set(avatar.x,ey,avatar.z);
    const ch=Math.cos(camPitch),sy=Math.sin(camPitch);
    camera.lookAt(avatar.x-Math.sin(camYaw)*ch*6,ey-sy*6,avatar.z-Math.cos(camYaw)*ch*6);
  }else{
    const c=calcThirdCam();
    camera.position.lerp(c.pos,Math.min(1,dt*10));
    camera.lookAt(c.look);
  }

  // 3) 산안개, 구름, 빗줄기, 로봇/공기청정기 애니메이션
  for(let i=0;i<ro.vista.mists.length;i++){
    const m=ro.vista.mists[i];
    m.position.x+=dt*(0.45+(i%3)*0.15);
    if(m.position.x>85)m.position.x=-85;
  }
  if(ro.vista.clouds){
    for(let i=0;i<ro.vista.clouds.length;i++){
      const c=ro.vista.clouds[i];
      c.position.x+=dt*(0.28+(i%2)*0.12);
      if(c.position.x>95)c.position.x=-95;
    }
  }
  if(ro.vista.rain.visible){
    const a=ro.vista.rain.geometry.attributes.position;
    for(let i=0;i<a.count;i+=2){
      let y=a.getY(i)-14*dt;
      if(y<-1.5)y=10.5;
      a.setY(i,y);a.setY(i+1,y+0.55);
    }
    a.needsUpdate=true;
  }
  for(const fn of ro.anims)fn(animT,dt);

  renderer.render(ro.scene,camera);
}

/* ───────── 열기 / 닫기 ───────── */
function bindKeys(){
  if(keyDownFn)return;
  keyDownFn=e=>{
    if(!openFlag)return;
    const k=e.key.toLowerCase();
    if(["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright","e","v","h","escape","1","2","3","4","5"].includes(k)){
      e.preventDefault();e.stopImmediatePropagation();
    }
    if(k==="escape"){close();return;}
    if(k==="v"){setViewMode(viewMode==="third"?"first":"third");return;}
    if(k==="h"){hideUI=!hideUI;ov&&ov.classList.toggle("clean",hideUI);return;}
    if(k==="e"){interactNear(null);return;}
    if(/^[1-5]$/.test(k)){
      const c=ROOMS[curRoom].cams[+k-1];
      if(c)setCam(c.id);
      return;
    }
    keys[k]=true;
  };
  keyUpFn=e=>{keys[e.key.toLowerCase()]=false;};
  resizeFn=()=>resize();
  addEventListener("keydown",keyDownFn,true);
  addEventListener("keyup",keyUpFn,true);
  addEventListener("resize",resizeFn);
}

function unbindKeys(){
  if(keyDownFn){removeEventListener("keydown",keyDownFn,true);keyDownFn=null;}
  if(keyUpFn){removeEventListener("keyup",keyUpFn,true);keyUpFn=null;}
  if(resizeFn){removeEventListener("resize",resizeFn);resizeFn=null;}
  keys={};
}

function open(roomId,moodId){
  if(!window.THREE){K.toast(L("3D 엔진이 준비 중이에요","3D engine is loading"));return false;}
  ensureOverlay();
  ensureRenderer();
  curMood=MOODS[moodId]?moodId:(S().lastMood&&MOODS[S().lastMood]?S().lastMood:defaultMoodFromGame());
  hideUI=false;ov.classList.remove("clean");
  ov.hidden=false;
  openFlag=true;window.__indoor=true;
  resize();
  switchRoom(roomId||S().lastRoom||"512");
  bindKeys();
  lastT=performance.now();
  if(!rafId)rafId=requestAnimationFrame(tick);
  return true;
}
API.open=open;

let cleanupTimer=0;
function close(){
  openFlag=false;window.__indoor=false;
  if(rafId){cancelAnimationFrame(rafId);rafId=0;}
  unbindKeys();
  if(ov)ov.hidden=true;
  K.snd("click");
  // A quick return reuses both rooms. Only the most recent exit
  // schedules cleanup. The lights own separate shadow render targets.
  clearTimeout(cleanupTimer);
  cleanupTimer=setTimeout(()=>{
    if(openFlag||!renderer)return;
    const seen=new Set();
    function release(v){
      if(!v||seen.has(v))return;
      seen.add(v);v.dispose();
    }
    function material(m){
      if(!m||seen.has(m))return;
      for(const k in m)if(m[k]?.isTexture)release(m[k]);
      release(m);
    }
    function drop(o){
      release(o.geometry);
      if(o.isLight&&o.shadow)release(o.shadow);
      if(Array.isArray(o.material))o.material.forEach(material);
      else material(o.material);
    }
    for(const id in built)built[id].scene.traverse(drop);
    built={};
    renderer.renderLists.dispose();
    renderer.setSize(1,1,false);
  },4000);
}
API.close=close;

/* ───────── 138동, 302동 건물 카드 연동 + 138동 앞 3D 표지판 & FunHub 등록 ───────── */
K.ready(G=>{
  try{
    const b138=G.BYDONG&&(G.BYDONG.get("138")||G.BYDONG.get(138));
    if(b138?.c){
      const door=G.NODES?.[b138.door];
      const bx=door?door[0]+3:b138.c[0]-14;
      const bz=door?door[1]+2:b138.c[1]+10;
      const sp=T(()=>G.freeSpot(bx,bz,b138.c[0],b138.c[1]),[bx,bz]);
      API.signPos={x:sp[0],z:sp[1]};
      const marker=K.sign(sp[0],sp[1],[L("138동 컴퓨터연구소","Bldg 138 ICT"),L("5F SNUPI 512 / 6F 민상렬 홀","5F SNUPI 512 / 6F Hall")],{bg:"#172536",fg:"#7dd3fc"});
      // The path and sidewalk drop by 2.2 m when Roads finishes grading.
      // Put only the sign on the strip between them. Keep the door prompt at sp.
      const roads=window.Roads;
      if(marker&&roads&&!roads.off&&Math.hypot(sp[0]-340.3,sp[1]-708.4)<.05){
        roads.whenReady?.(()=>{
          const x=339.05,z=706.9,y=roads.groundHeight?.(x,z);
          if(!Number.isFinite(y)||roads.isRoad?.(x,z)||G.buildingAt?.(x,z,.35))return;
          marker.position.set(x,y-.01,z);
          marker.rotation.y=.42;
          API.signPos={x,z};
        });
      }
      K.spot(()=>{
        if(openFlag||G.P.inside||G.P.riding)return false;
        return Math.hypot(G.P.x-sp[0],G.P.z-sp[1])<6.5;
      },()=>open("512"),()=>L("🤖 138동 실내 들어가기 (5F SNUPI 512호 & 6F 민상렬 홀)","🤖 Enter Bldg 138 (5F SNUPI 512 & 6F Min Sang-ryul Hall)"));
    }
  }catch(_){}

  const X=K.X();
  if(X&&!X._snupilab){
    X._snupilab=1;
    const bb=X.bcard;
    X.bcard=(b,...a)=>{
      const res=bb?bb(b,...a):undefined;
      try{
        const d=b&&String(b.dong||"");
        if(d==="138"){
          K.act("🤖 "+L("5층 SNUPI 연구실 512호 들어가기 (3D)","Enter 5F SNUPI Lab Rm 512 (3D)"),()=>{G.closeCard();open("512");},true);
          K.act("🏔️ "+L("6층 민상렬 홀 & 관악산 전망 들어가기 (3D)","Enter 6F Min Sang-ryul Hall (3D)"),()=>{G.closeCard();open("hall");});
        }else if(d==="302"){
          K.act("🤖 "+L("SNUPI 연구실 방문 (138동 512호 / 6층 민상렬 홀)","Visit SNUPI Lab (Bldg 138 512 / 6F Hall)"),()=>{G.closeCard();open("512");});
        }
      }catch(_){}
      return res;
    };
  }

  K.entry("snupilab",{
    icon:"🤖",
    label:L("138동 SNUPI 512호 & 민상렬 홀","Bldg 138 SNUPI 512 & Hall"),
    sub:L("직접 걸어 다니는 3D 연구실(512호)과 관악산 통유리 6층 민상렬 홀","Walkable 3D SNUPI Lab Room 512 & 6F Min Sang-ryul Hall"),
    fn:()=>open("512"),
    badge:()=>"3D"
  });

  API.ready=true;
  console.log("[SNUPILAB] ready");
});
})();
