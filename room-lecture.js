/* 여러 동이 같이 쓰는 강의실 (room-lecture.js) window.LectureRoom
   동마다 그 건물에 있을 법한 강의실 하나를 고른다: 평면 강의실, 계단식 대형 강의실, 옛 수강 의자 강의실, 세미나실.
   근거와 어림은 /tmp/ctx/in/lecture.md 의 요약을 project/memory/gwanak-rooms.md 에 옮겨 두었다. 재료는 서울대 강의실 시공 사진(2023~2026)에서 읽은 것:
   평면은 흰 접이 책상과 검은 그물 의자, 비닐 바닥, 매입 막대등, 뒷벽 흡음판. 계단식은 휘어진 고정 책상과 접이 좌석, 앞벽 나무판, 부채꼴 선형등.
   강의 내용과 그림은 지어낸 것이다. 그림판은 방을 열 때 그리고 나가면 지운다. */
(function(){
"use strict";
const KITS=["indoor","indoor-desk","indoor-fix","indoor-door","indoor-small"];
const accents=["#315572","#963e32","#276458","#455573"];
// 계단식 대형 강의실: [앞벽 꾸밈, 가운데 좌석, 옆 좌석, 줄]. 수강편람에서 그 동의 가장 큰 방(온라인 강의로 보이는 400명 넘는 정원은 뺀다)에 가까운 모양을 고른다
// 구운 빛을 같은 모양끼리 나눠 쓰므로(light) 모양은 열 가지로 묶어 둔다
const HALLS={"8":["perf",7,3,8],"10-1":["maple",7,3,8],"12":["green",7,4,9],"14":["walnut",7,3,9],"15":["walnut",7,3,9],"16":["green",7,4,9],"18":["green",7,4,9],
  "26":["maple",9,5,9],"28":["green",9,5,9],"43":["walnut",9,4,9],"43-1":["green",9,5,9],"43-2":["maple",7,3,8],"56":["green",7,4,9],"57":["maple",7,3,8],"58":["maple",9,5,9],
  "61":["walnut",7,3,9],"83":["walnut",9,4,9],"84":["walnut",9,4,9],"101":["maple",7,3,8],"140":["felt",7,3,6],"201":["maple",7,4,9],"220":["maple",7,3,8],"221":["maple",7,3,8],
  "222":["maple",7,4,9],"223":["maple",7,4,9],"942":["felt",9,5,9]};
// 1970년대와 80년대 건물의 수강 의자 강의실
const OLD=/^(?:1|2|3|5|6|7|9|10|11|19|22|23|24|25|27|29|30|31|32|40|45|66|137-1)$/;
// 연구동과 작은 건물의 세미나실
const SMALL=/^(?:4[78]|48-1|81|97|98|104-1|129|135|137|139-1|141|142|150|152|310|331|940|943|946)$/;
// Fictional lectures by field. The same diagram follows a class from the
// posters to the blackboard and slides, without adding any new texture maps.
function lectureTheme(id,L){
  if(/^(?:[1-9]|1[0-7]|10-1|57-1|5[789]|61|83|84|137|140|152-1|152|220|223)$/.test(id))return {
    motif:"STORY",titles:[L("관악산의 첫 문장","An opening line"),L("자하연의 시점","A pond's point of view"),L("장면 너머의 시간","Time between scenes")],
    captions:[L("해가 뜨기 전, 산은 한 줄의 먹빛이었다.","Before dawn the mountain was a single brushstroke."),
      L("나는 물 위에서 거꾸로 선 산을 본다.","I see the mountain upside down in the pond."),
      L("눈을 한 번 깜빡이자 달이 떠 있었다.","I blinked once and there was the moon.")],
    question:L("같은 산을 연못 속에서 보면 문장이 어떻게 달라질까요?","How would the sentence change if you saw the mountain in a pond?"),
    note:L("시점을 옮기면 같은 풍경도 다른 이야기가 된다.","A change of viewpoint can turn one landscape into two stories.")};
  if(/^(?:30|3[1-9]|32-1|43(?:-1|-2)?|44-1|104-1|135|302|310|331|500|94[023])$/.test(id))return {
    motif:"SPAN",titles:[L("아치교의 곡선","The arch bridge"),L("사장교의 부채꼴","The cable-stayed bridge"),L("현수교의 주케이블","The suspension bridge")],
    captions:[L("굽은 아치가 하중을 양쪽으로 전달한다.","The arch transfers the load to its supports."),
      L("비스듬한 케이블이 상판과 주탑을 직접 잇는다.","Diagonal stays connect the deck directly to the towers."),
      L("행어가 상판을 주케이블에 매단다.","Hangers suspend the deck from the main cables.")],
    question:L("두 번째 다리와 세 번째 다리의 케이블이 어떻게 다른가요?","How do the cables differ on the second and third bridges?"),
    note:L("상판에서 선을 따라가 보자. 주탑으로 곧장 가면 사장교, 주케이블에 매달리면 현수교.","Follow a cable from the deck. Does it go to a tower or up to a main cable?")};
  if(/^(?:20|21|29|81|82|85|86|141|142|201|203|221|222)$/.test(id))return {
    motif:"LEAF",titles:[L("잎맥의 결","Patterns in leaves"),L("깃털처럼 갈라진 잎맥","Pinnate veins"),L("손바닥처럼 퍼진 잎맥","Palmate veins")],
    captions:[L("빛을 등지고 잎을 들면 맥이 선명해진다.","Hold a leaf to the light to see its veins."),
      L("중앙의 굵은 맥에서 양옆으로 가지가 뻗는다.","Side veins branch from a single midrib."),
      L("여러 굵은 맥이 잎자루 쪽에서 퍼져 나간다.","Several main veins spread from the base.")],
    question:L("잎자루에서 출발한 굵은 선은 몇 갈래로 나뉘나요?","How many main veins start at the base?"),
    note:L("잎을 그릴 때 외곽선보다 잎맥을 먼저 그려 보자.","Try drawing the veins of a leaf before tracing its outline.")};
  return null;
}
function illustrate(g,theme,i,x,y,w,h){
  const tau=Math.PI*2;
  g.save();g.translate(x,y);g.scale(w/800,h/250);g.beginPath();g.rect(0,0,800,250);g.clip();
  function stroke(c,width,pts){
    g.strokeStyle=c;g.lineWidth=width;g.beginPath();
    for(const [x,y] of pts)g.lineTo(x,y);g.stroke();
  }
  function disk(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  }
  const ink="#1b3c47",ochre="#f4b363",paper="#fff3d0";
  g.fillStyle=theme.motif==="LEAF"?"#143934":ink;g.fillRect(0,0,800,250);
  if(theme.motif==="STORY"){
    const sky=g.createLinearGradient(0,0,0,220);
    sky.addColorStop(0,["#677095","#318da0","#172945"][i]);
    sky.addColorStop(1,["#f9bc93","#ffe9bc","#9f6681"][i]);
    g.fillStyle=sky;g.fillRect(0,0,800,250);disk(620-i*145,92,50,i?paper:ochre);
    for(let k=0;k<4;k++){
      const ridge=u=>118+k*31+31*Math.sin(u*.014+k*5)+11*Math.cos(u*.037+k)+4*Math.sin(.142*u);
      g.fillStyle=["#ac8384","#6b7385","#2a5463","#123743"][k];g.beginPath();g.moveTo(0,250);
      for(let u=0;u<=800;u+=2)g.lineTo(u,ridge(u));g.lineTo(800,250);g.fill();
      if(i===1){
        for(let u=0;u<800;u+=3)stroke("#8fc7c9",3,[[u,163],[u,163+Math.max(0,168-ridge(u))*.83]]);
        for(let j=0;j<48;j++){const u=j*137%800,v=168+j*27%77;stroke(paper,1,[[u,v],[u+23,v]]);}
      }
    }
    for(let k=0;k<3;k++){const u=128+27*k,v=65-14*(k%2);stroke(paper,3,[[u-12,v-4],[u,v],[u+12,v-5]]);}
  }else if(theme.motif==="SPAN"){
    for(let j=0;j<40;j++)stroke("#2b505a",1,[[j*20,0],[j*20,250]]);
    for(const u of [180,620])stroke(paper,12,[[u,i?35:154],[u,216]]);
    for(let k=0;k<=20;k++){
      const u=180+22*k,t=(u-400)/220;
      if(i===1)stroke(ochre,2,[[u<=400?180:620,35],[u,154]]);
      else stroke(ochre,2,[[u,154],[u,i?113-78*t*t:51+103*t*t]]);
    }
    for(const s of [-1,1]){
      const u=400+220*s;
      if(i===1)for(let j=1;j<=7;j++)stroke(ochre,2,[[u,35],[u+19*j*s,154]]);
      if(i===2)stroke(ochre,5,[[u,35],[u+137*s,154]]);
      disk(u,i?35:154,8,paper);
    }
    if(i!==1)stroke(ochre,7,Array.from({length:81},(_,j)=>[180+5.5*j,(i?113:51)+(i?-78:103)*(j/40-1)**2]));
    stroke(paper,8,[[22,154],[778,154]]);
    for(let j=0;j<3;j++)stroke("#78c0c2",2,[[0,210+j*9],[800,210+j*9]]);
  }else{
    for(let k=-2;k<=2;k++){
      g.save();g.translate(400+k*157,135);g.rotate(k*.17);g.scale(1-.06*Math.abs(k),1-.08*Math.abs(k));
      g.fillStyle=["#427f5b","#659854","#779c59","#639763","#387953"][k+2];g.beginPath();
      g.moveTo(0,-117);g.bezierCurveTo(-98,-36,-63,54,0,77);g.bezierCurveTo(63,54,98,-36,0,-117);g.fill();
      stroke(paper,3,[[0,106],[0,71],[0,-105]]);
      for(const s of [-1,1])for(let j=0;j<5;j++){
        const dx=s*(37+14*Math.sin(j*.79));
        if(i===2)stroke(paper,2,[[0,70],[s*(22+7*j),-79+26*j]]);
        else stroke(ochre,2,[[0,49-j*29],[dx*(i?1:.67),27-j*29]]);
      }
      g.restore();
    }
  }
  g.restore();
}

function planOf(id){
  if(HALLS[id]){
    const [style,mid,side,rows]=HALLS[id],seat=.55,pitch=1.02,W=(mid+2*side)*seat+2.45,D=3.5+(rows-1)*pitch+2.05;
    return {type:"hall",style,mid,side,rows,seat,pitch,rise:.16,R:16,W,D,H:4.7,z0:-D/2+3.5};
  }
  if(OLD.test(id))return {type:"old",W:8.7,D:10.8,H:2.95};
  if(SMALL.test(id))return {type:"seminar",W:6.6,D:8.7,H:2.6};
  return {type:"flat",W:9.6,D:13.2,H:2.72};
}
// 계단 높이: 첫 줄 책상 앞에서 뒤로 한 줄에 한 단씩 16cm 오른다. 단의 앞턱은 책상과 같은 호를 따른다
const tierAt=(p,x,z)=>(Math.hypot(x,z-p.z0+p.R)-p.R+.32)/p.pitch;
const levelOf=p=>(x,z,smooth)=>{
  const t=tierAt(p,x,z);
  return p.rise*Math.max(0,Math.min(p.rows-1,smooth?t-.5:Math.floor(t)));
};

const hashOf=s=>{let h=7;for(const ch of s)h=(Math.imul(h,31)+ch.charCodeAt(0))>>>0;return h;};
// 구운 빛 파일 이름. 이름이 같은 방은 책상, 의자, 물건, 창과 등의 자리가 모두 같고 색과 강의 내용만 다르다
const shapeOf=p=>"lecture-"+(p.type==="hall"?p.style+"-"+(p.mid+2*p.side)*p.rows:p.type);
function create(dong,label){
  const {L}=window.PlayKit,id=String(dong||""),p=planOf(id),{W,D,H}=p,f=-D/2,hash=hashOf(id||label||"SNU");
  const level=p.type==="hall"?levelOf(p):null,up=(x,z)=>level?.(x,z)||0;
  // 걸어갈 자리와 거기서 볼 곳. note 는 공책이 놓인 자리 [x, 높이, z, 방향], sit 은 앉아 보기 단추가 뜨는 통로
  let P;
  if(p.type==="hall"){
    const r=p.R+2*p.pitch,q=p.R+4*p.pitch,zc=p.z0-p.R,on=(d,u)=>[d*Math.sin(u/d),zc+d*Math.cos(u/d)],aisle=p.mid*p.seat/2+.52,u=(p.mid-1)/2*p.seat,[nx,nz]=on(r,u);
    P={lect:[-W/2+1.75,f+1.62],slides:[-W/2+3.35,f+2.3],board:p.style==="green"?[W/2-2.2,f+1]:[W/2-2.35,f+1.75],desk:on(r+.12,aisle),sit:on(q+.3,-aisle),seat:on(q+.42,0),note:[nx,p.rise*2+.732,nz+.02,-u/r]};
  }else if(p.type==="old")P={lect:[-W/2+1.45,f+1.4],slides:[-1.35,f+1.85],board:[2.35,f+.95],desk:[1.32,f+3.95],sit:[-1.32,f+5.6],seat:[0,f+5.76],note:[.63+.19,.735,f+2.95+.93-.17,.08]};
  else if(p.type==="seminar")P={lect:[W/2-1.02,f+1.2],slides:[.95,f+1.35],board:[W/2-.85,-.9],desk:[1.75,f+4.5],sit:[1.75,f+6.1],seat:[-.72,f+7.42],note:[.78,.732,f+4.5,1.45]};
  else P={lect:[-W/2+1.55,f+1.55],slides:[-1.55,f+2.02],board:[2.55,f+.95],desk:[1.18,f+5.32],sit:[-1.18,f+6.6],seat:[-.37,f+6.72],note:[.41,.732,f+5.1,.06]};
  const S=p.type==="hall"?[p.style==="green"?0:-.35,2.62,f+.12]:p.type==="seminar"?[-.35,1.5,f+.1]:[0,1.72,f+.16];
  const aim=(a,x,y,z)=>({yaw:Math.atan2(a[0]-x,a[1]-z),pitch:Math.atan2(1.56+up(a[0],a[1])-y,Math.hypot(a[0]-x,a[1]-z))});
  const bd=p.type==="hall"&&p.style!=="green"?[W/2-1.75,1.32,f+.75]:p.type==="seminar"?[W/2,1.45,-.9]:[2.55,1.5,f];
  const eye=1.19+up(P.seat[0],P.seat[1]),back=D/2;
  const kind=p.type==="hall"?L("계단식 강의실","Tiered lecture hall"):p.type==="seminar"?L("세미나실","Seminar room"):L("강의실","Classroom");
  const view={id:"seat",pos:[P.seat[0],eye,P.seat[1]],look:[S[0],S[1]-.25,S[2]]};
  const rear=p.type==="hall"?[p.mid*p.seat/2+.5,back-.8]:p.type==="old"?[1.32,back-.75]:p.type==="seminar"?[.95,back-.55]:[1.18,back-.8];
  return {n:label||L("{s}동 강의실","Bldg {s} classroom",id),icon:"📐",kits:p.type==="hall"&&p.style!=="green"?[...KITS,"indoor-floor"]:KITS,bg:0xc9dbe6,
    sub:kind+"  "+L("교탁에서 슬라이드를 넘겨 보세요","Change slides at the lectern"),
    dong:id,light:shapeOf(p),first:true,batch:true,bounds:{x0:-W/2,x1:W/2,z0:-D/2,z1:D/2},h:H,far:70,level:level||undefined,
    spawn:{x:rear[0],z:rear[1],yaw:0,cam:Math.atan2(rear[0]-S[0]*.6,rear[1]-S[2]),pitch:p.type==="hall"?.16:.05},
    cams:[{...view,n:L("학생석","Student seat")},
      {id:"lectern",n:L("강단","Lectern"),pos:[P.lect[0]+.35,1.66,P.lect[1]-.55],look:[.6,.9+(level?.7:0),f+D*.72]},
      p.type==="hall"?{id:"window",n:L("맨 뒷줄","Back row"),pos:[-W/2+.7,up(-W/2+.7,back-.7)+1.75,back-.6],look:[1.2,1.1,f+1]}
        :{id:"window",n:L("창가","Window"),pos:[-W/2+(p.type==="seminar"?.7:1),1.72,back-.7],look:[W*.18,1.15,f+1.2]},
      {id:"slides",walk:"slides",n:L("슬라이드","Slides"),...aim(P.slides,...S)},
      {id:"board",walk:"board",n:L("칠판","Board"),...aim(P.board,...bd)},
      {id:"desk",walk:"desk",n:L("필기 노트","Notebook"),...aim(P.desk,P.note[0],P.note[1],P.note[2])}],
    build:c=>build(c,id,hash,L,p,P,S,bd)};
}

// 그림판을 그릴 때마다 한 번씩 쉬어(yield) 화면이 멈추지 않게 한다
function* build(c,id,seed,L,p,at,S,bd){
  const {TH:T,scene,box:B,panel:F,mat:M}=c,{type,W,D,H}=p,f=-D/2,hall=type==="hall";
  const theme=lectureTheme(id,L),accent=accents[seed%4];
  // 난수 두 줄기: random 은 동마다 다른 색과 그림, place 는 모양마다 같은 자리(구운 그림자와 어긋나지 않게)
  const stream=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296),random=stream(seed),place=stream(hashOf(shapeOf(p)));
  const pick=a=>a[Math.floor(random()*a.length)],lay=a=>a[Math.floor(place()*a.length)];
  const tr=t=>window.I18N?.lang==="en"?window.I18N.t(t):t;
  const paint=(g,col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  function text(g,s,x,y,font,col){g.fillStyle=col;g.font=font;g.fillText(s,x,y);}
  function line(g,coords,col,w){
    g.beginPath();g.moveTo(...coords[0]);for(let j=1;j<coords.length;j++)g.lineTo(...coords[j]);
    g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  const basic=map=>new T.MeshBasicMaterial({map,toneMapped:false});
  const PI=Math.PI,HALF=PI/2;

  /* 재료 */
  const style=p.style,maple=style==="maple"||style==="perf";
  const white=M(0xf1f0ec,.7),alu=M(0xb4b8ba,.42,{metalness:.55}),dark=M(0x24272a,.6);
  const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.08,...o});
  const wall=c.surf("paint",{c:hall&&style==="felt"?0xd6d8d8:0xecebe5});
  const floor=hall?c.surf(style==="green"?"vinyl":"carpet-tile",{c:style==="green"?0xa7a79c:style==="felt"?0x4f565c:0x6a6d70})
    :type==="seminar"?c.surf("carpet-tile",{c:pick([0x5d656c,0x66625c,0x56616b])}):type==="old"?c.surf(seed%2?"terrazzo":"vinyl",{c:seed%2?0xb4b0a6:0xcfc8b4})
    :c.surf("vinyl",{c:id==="302"?0xa9b487:pick([0xd0c9b6,0xb9beb9,0xa9b487])});
  const ceil=hall?c.surf("paint",{c:style==="green"?0xe6dfcd:0xf2f1ec}):c.surf("ceil-tile",{c:0xf0eee8});

  /* 벽: 구멍을 뺀 자리를 두께 있는 상자로 채워 창턱의 깊이가 그대로 보인다. side L R F B, 구멍 [시작,끝,아래,위] */
  function side(s,mat,holes=[],y0=0,y1=H,thick=.26,inset=0){
    const lr=s==="L"||s==="R",len=lr?D:W,out=(lr?W/2:D/2)+thick/2-inset,sg=s==="L"||s==="F"?-1:1;
    const put=(a,b,lo,hi)=>{if(b-a<.004||hi-lo<.004)return;const m=(a+b)/2,y=(lo+hi)/2;
      if(lr)B(thick,hi-lo,b-a,mat,sg*out,y,m);else B(b-a,hi-lo,thick,mat,m,y,sg*out);};
    let u=-len/2-(lr?0:.26);const end=len/2+(lr?0:.26);
    for(const [a,b,lo,hi] of holes){put(u,a,y0,y1);put(a,b,y0,lo);put(a,b,hi,y1);u=b;}
    put(u,end,y0,y1);
  }

  /* 바닥과 천장 */
  if(!hall)c.floor(F(W,D,floor,0,0,0,{rx:-HALF}));
  F(W,D,ceil,0,H,0,{rx:HALF});

  /* ── 그림판 ── */
  const [sx,sy]=S,sw=hall?(W>12?5.6:4.6):type==="seminar"?1.9:type==="old"?2.4:2.9,sh=sw*9/16;
  const chalk=type!=="seminar"&&!(hall&&style!=="green"),ink=chalk?"#f4f4e4":"#24313c",hi=chalk?"#fae296":"#b8432c";
  const bw=type==="seminar"?2.6:hall?(style==="green"?W-.9:1.76):type==="old"?6:7.2,bh=1.16,by=hall&&style!=="green"?1.32:1.5;
  const long=chalk?bw/2:bw,tw=chalk?(c.low?768:1024):768,th=Math.round(tw*bh/long);
  function haze(g,w,h){// 지우개 자국만 옅게 남은 빈 판
    g.clearRect(0,0,w,h);
    for(let i=0;i<24;i++){const x=random()*w,y=random()*h,r=50+random()*130;
      g.save();g.translate(x,y);g.rotate(-.35+random()*.3);g.scale(1,.28);const q=g.createRadialGradient(0,0,0,0,0,r);
      q.addColorStop(0,chalk?"rgba(230,238,226,.06)":"rgba(70,90,110,.05)");q.addColorStop(1,"rgba(255,255,255,0)");paint(g,q,-r,-r,2*r,2*r);g.restore();}
  }
  // 화면이 내려와 가운데를 가리므로 필기는 바깥쪽 2m 안에 모은다
  function lesson(g,w,h,i){
    haze(g,w,h);
    const u=h/256,room=(chalk?bw/2-sw/2-.12:bw)-.16,s=Math.min(1,room/(488*u*long/w));g.save();
    const box=488*u*s;g.translate(chalk?(i?w-box-12*u:16*u):14*u,6*u);g.scale(u*s,u*s);
    if(theme){
      text(g,theme.motif+"   /   0"+(i+1),4,34,"bold 21px monospace",hi);
      text(g,tr(theme.titles[i]),4,74,"bold 27px sans-serif",ink);
      illustrate(g,theme,i,4,90,456,136);
    }else{
      text(g,i?"PERIOD  /  02":"WAVE  /  01",8,38,"bold 22px monospace",hi);
      text(g,i?"f = 1 / T       v = f λ":"y = A sin (kx − ωt)",8,92,"italic 34px serif",ink);
      line(g,[[14,174],[452,174]],ink,1.4);if(i)line(g,[[14,222],[14,116]],ink,1.4);
      const pt=j=>[14+j*2.36,174-34*Math.sin(j*(i?PI/50:.093))];
      for(let j=0;j<180;j++)line(g,[pt(j),pt(j+1)],ink,2+random());
      if(i){line(g,[[14,144],[14,122],[250,122],[250,144]],hi,2);text(g,"T",126,146,"italic 23px serif",hi);}
    }
    g.restore();
  }
  const inked=t=>M(0xffffff,.8,{map:t,transparent:true,depthWrite:false});
  // 칠판 부품 앞에 필기 판을 얹는다. to 는 벽이나 보드 틀의 좌표
  const writing=(maps,w,x,z,to)=>maps.forEach((m,i)=>F(w/maps.length-.002,bh,inked(m),x-w/2+(i+.5)*w/maps.length,by,z,{to}));
  yield;const erasable=c.tex(tw,th,(g,w,h)=>lesson(g,w,h,1));yield;
  let page=0;
  const titles=theme?.titles||[L("파동의 원리","Wave motion"),L("주파수와 파장","Frequency and wavelength"),L("두 파동의 합","Adding two waves")];
  function slide(g,w,h){
    g.save();g.scale(w/960,h/540);
    paint(g,"#f5f7f2",0,0,960,540);paint(g,accent,0,0,28,540);
    text(g,"SNU     /     GWANAK       +       "+id,72,62,"bold 22px sans-serif",accent);
    text(g,"0"+(page+1)+"    /    03",774,62,"bold 20px monospace",accent);
    text(g,tr(titles[page]),72,145,"bold 54px sans-serif","#1b3145");
    if(theme){
      illustrate(g,theme,page,80,183,800,250);
      g.fillStyle="#1b3145";g.font="27px sans-serif";g.fillText(tr(theme.captions[page]),80,493,800);
      g.restore();return;
    }
    for(let i=0;i<=10;i++)paint(g,"#dae3e6",80+i*80,190,1,239);
    for(let i=0;i<=6;i++)paint(g,"#dae3e6",80,190+i*40,800,1);
    paint(g,"#94aab6",80,309,800,2);
    const wave=(frequency,col,sum)=>line(g,Array.from({length:321},(_,i)=>{
      const a=PI*i/80;
      return [80+i*2.5,310-(sum?47*(Math.sin(a)+Math.sin(a*2)):72*Math.sin(a*frequency))];
    }),col,6);
    if(page!==2)wave(1,accent,false);if(page===1)wave(2,"#de7a35",false);
    if(page===2)wave(1,"#dc6540",true);
    text(g,["y = A sin (kx − ωt)","v = f λ","y = y₁ + y₂"][page],80,492,"italic 32px serif","#163f61");
    g.restore();
  }
  const screenMap=c.tex(c.low?512:960,c.low?288:540,slide),lit=basic(screenMap);yield;

  /* ── 앞벽 ── */
  if(hall&&style!=="green"){
    const cover=maple?c.surf(style==="perf"?"wood-perf":"wood-panel",{c:0xd3a877}):style==="walnut"?c.surf("wood-panel",{c:0x5b4030}):c.surf("fabric",{c:0x4a4e53});
    side("F",wall);B(W-.02,3.95,.08,cover,0,2.045,f+.04);part("skirt",0,0,f+.08,{size:[W,1.1,1],c:0x2f3133});
    if(style==="walnut")for(let x=-Math.floor(W/2.4)*1.2;x<W/2;x+=1.2)B(.012,3.95,.012,dark,x,2.045,f+.081,{cast:false});
  }else side("F",wall);
  const zs=hall&&style!=="green"?f+.1:f+.09;
  if(type==="seminar"){// 벽걸이 큰 화면과 낮은 장
    part("tv",sx,sy-sh/2-.01,f,{size:[sw+.02,sh+.02,1]});F(sw,sh,lit,sx,sy,f+.063);
    part("table-low",sx,0,f+.26,{size:[1.7,.46,.42],c:0xe9e7e2});c.solid(sx-.87,sx+.87,f,f+.48);
  }else{// 내려온 스크린과 천장 빔프로젝터
    part("screen",sx,sy-sh/2-.05,zs,{size:[sw+.09,sh+.13,1]});F(sw,sh,lit,sx,sy,zs+.075);
    const pz=zs+sw*1.28,py=H-(hall?.9:.45);part("projector",sx,py,pz,{size:[1,H-py,1],yaw:PI});
  }
  for(const s of [-1,1])if(type!=="seminar")part("speaker-wall",s*(W/2-(hall?.55:.42)),hall?3.72:H-.38,zs-.01,{c:0x232527,yaw:-s*.3,tilt:[.16,0]});
  if(chalk){
    const n=Math.ceil(bw/3.7),q=bw/n;for(let i=0;i<n;i++)part("board",-bw/2+(i+.5)*q,by-bh/2-.02,f,{size:[q,1.2,1],c:0x2f4a3d});
    const first=c.tex(tw,th,(g,w,h)=>lesson(g,w,h,0));yield;writing([first,erasable],bw-.06,0,f+.034);
  }else if(type==="seminar"){
    const to=c.group(W/2,0,bd[2],-HALF);part("board",W/2,by-bh/2-.02,bd[2],{size:[bw,1.2,1],c:0xf4f5f3,yaw:-HALF});writing([erasable],bw-.06,0,.034,to);
  }else{// 바퀴 달린 화이트보드
    const to=c.group(bd[0],0,bd[2],-.2);part("board-mobile",bd[0],0,bd[2],{size:[1.8,1.2,1],c:0xf4f5f3,yaw:-.2});writing([erasable],bw,0,.03,to);
    c.solid(bd[0]-1,bd[0]+1,bd[2]-.34,bd[2]+.34);
  }
  // 전자 교탁. 안내 화면은 듣는 쪽에서 안 보인다
  const [lx,lz]=at.lect;
  part("podium",lx,0,lz,{c:type==="old"?0xd9d6cd:0xc3c6c7,yaw:type==="seminar"?-.5:.12});c.solid(lx-.66,lx+.66,lz-.42,lz+.42);
  c.host({key:"lecturer",role:"prof",top:"#394561",x:type==="seminar"?lx-.1:lx-.05,z:type==="seminar"?lz-.02:lz-.02,dir:.15,
    name:L("교수님께 질문하기","Ask the professor"),
    lines:theme?[theme.question,theme.note]:[L("파도가 더 자주 오는데 속력은 같다면, 마루 사이 거리는 어떻게 될까요?","If waves arrive more often at the same speed, what happens to the distance between crests?"),
      L("파장이 짧아지죠. 교탁에서 다음 화면을 넘겨 확인해 보세요.","Their wavelength gets shorter. Try the next slide at the lectern.")]});

  yield;
  /* ── 책상과 의자 ── */
  const cloth=id==="302"?0x2c2e31:pick([0x2c2e31,0x3a4656,0x5f6467]),books=[M(0x3b5a78,.7),M(0xa9483a,.7)];
  const sheet=basic(c.tex(128,176,(g,w,h)=>{
    paint(g,"#fffcf4",0,0,w,h);paint(g,"#d98b7a",20,0,1,h);
    for(let j=16;j<h-6;j+=9){paint(g,"#b9cfdd",0,j,w,1);if(j<h*.8)paint(g,"#33465d",26,j-5,24+random()*70,1.6);}
  }));
  // 사람이 다녀간 자리: 책, 노트북, 텀블러, 종이 몇 개
  function litter(x,y,z,yaw){
    const v=place(),t=yaw+place()*.5-.25;if(v>.32)return;
    if(v<.07)part("book-stack",x,y,z,{yaw:t,s:.86});else if(v<.13)part("laptop",x,y,z,{yaw,c:lay([0xb9bcbf,0x3a3d41,0xe6e3dc])});else if(v<.19)part("papers",x,y,z,{yaw:t,s:.9});
    else if(v<.24)part("book-open",x,y,z,{yaw:t,s:.85});else if(v<.29)part("tumbler",x+.12,y,z-.05,{c:lay([0xc9cccd,0x2f4a5f,0xd8d2c4,0x6f8a78]),yaw:t});else part("mug",x-.1,y,z,{c:0xf0eee8,yaw:t});
  }
  const bag=(x,y,z,yaw)=>part("backpack",x,y,z,{yaw,c:lay([0x2e3440,0x3a3b3d,0x6f7468]),s:.92,tilt:[-.12,0]});
  const notebook=(x,y,z,ry)=>{B(.23,.012,.32,books[0],x,y+.007,z,{ry});const q=c.group(x,y+.0145,z,ry);F(.21,.30,sheet,0,0,0,{rx:-HALF,to:q});B(.009,.009,.14,books[1],x+Math.cos(ry)*.16,y+.006,z-Math.sin(ry)*.16,{ry:ry+.3,cast:false});};

  if(type==="flat"){
    // 두 사람 책상 세 줄로 여덟 단. 문 옆 뒤쪽 한 자리는 비운다(46석)
    const top=id==="302"||seed%3?0xf0efeb:0xd9c4a0;
    for(let i=0;i<8;i++)for(let k=0;k<3;k++){
      if(i===7&&k===2)continue;
      const x=(k-1)*2.36,z=f+2.72+i*1.17;
      part("desk-flip",x,0,z,{size:[1.5,1,1],c:top,yaw:(place()-.5)*.02});
      for(const s of [-1,1]){
        const out=place()<.2;part("chair-class",x+s*.37+(place()-.5)*.05,0,z+(out?.72:.47)+place()*.05,{c:cloth,yaw:PI+(place()-.5)*(out?.7:.2)});
        if(!(k===1&&i===2&&s>0))litter(x+s*.37,.73,z+.03,0);if(place()<.09)bag(x+s*.62,0,z+.36,PI);
      }
      c.solid(x-.75,x+.75,z-.3,z+.74);
    }
  }else if(type==="old"){
    const plastic=pick([0x3f5f86,0x5b6063,0x4e6f63]);
    for(let i=0;i<7;i++)for(let k=0;k<9;k++){
      const b=Math.floor(k/3),x=(b-1)*2.65+(k%3-1)*.63+(place()-.5)*.04,z=f+2.95+i*.93+(place()-.5)*.05,yaw=PI+(place()-.5)*.12;
      if(i===6&&k===8)continue;
      const open=place()<.62||i===1&&k===5;
      part(open?"chair-tablet":"chair-tablet-down",x,0,z,{c:plastic,yaw});
      if(open&&!(i===1&&k===5))litter(x+.17,.735,z-.17,0);
    }
    for(let i=0;i<7;i++)for(let b=0;b<3;b++)c.solid((b-1)*2.65-.95,(b-1)*2.65+.95,f+2.95+i*.93-.36,f+2.95+i*.93+.46);
  }else if(type==="seminar"){
    // 흰 접이 책상을 네모나게 이어 스무 자리
    const top=seed%2?0xf0efeb:0xd9c4a0,desk=(x,z,yaw)=>part("desk-flip",x,0,z,{size:[1.5,1,1],c:top,yaw}),chair=(x,z,yaw)=>part("chair-mesh",x+(place()-.5)*.08,0,z+(place()-.5)*.08,{c:0x1e1f21,yaw:yaw+(place()-.5)*.5});
    for(let i=0;i<3;i++){const z=f+2.75+i*1.5;
      for(const s of [-1,1]){desk(s*1.15-.35,z,s*HALF);for(const d of [-.38,.38]){chair(s*1.72-.35,z+d,-s*HALF);if(!(s>0&&i===1&&d>0))litter(s*1.1-.35,.73,z+d,s*HALF);}}
    }
    for(const s of [-1,1]){desk(s*.75-.35,f+6.8,0);for(const d of [-.38,.38])chair(s*.75-.35+d,f+7.42,PI);}
    c.solid(-1.45-.35,-.85-.35,f+2,f+7.1);c.solid(.85-.35,1.45-.35,f+2,f+7.1);c.solid(-1.85,1.15,f+6.5,f+7.1);
  }else{
    /* 계단식: 단 윗면과 앞면을 호를 따라 깐 판 하나로 만든다. 방 벽에 맞춰 x 로 나눈다 */
    const {rows,pitch,rise,R,z0,mid,side:sd,seat}=p,zc=z0-R,N=c.low?18:30,X=j=>-W/2+W*j/N,zAt=(r,x)=>Math.min(D/2,zc+Math.sqrt(r*r-x*x));
    const pos=[],idx=[],nose=[],nIdx=[];
    const quad=(P,I,a,b,c1,d)=>{const n=P.length/3;P.push(...a,...b,...c1,...d);I.push(n,n+1,n+2,n+1,n+3,n+2);};
    for(let k=0;k<rows;k++){
      const r0=R+k*pitch-.32,r1=k===rows-1?R+99:r0+pitch,y=k*rise;
      for(let j=0;j<N;j++){
        const xa=X(j),xb=X(j+1),za=k?zAt(r0,xa):f,zb=k?zAt(r0,xb):f,ya=k===rows-1?D/2:zAt(r1,xa),yb=k===rows-1?D/2:zAt(r1,xb);
        quad(pos,idx,[xa,y,ya],[xb,y,yb],[xa,y,za],[xb,y,zb]);
        if(k){
          quad(pos,idx,[xa,y,za],[xb,y,zb],[xa,y-rise,za],[xb,y-rise,zb]);
          for(const [h0,h1,d0,d1] of [[y+.003,y+.003,0,.045]])quad(nose,nIdx,[xa,h1,za+d1],[xb,h1,zb+d1],[xa,h0,za+d0],[xb,h0,zb+d0]);
          quad(nose,nIdx,[xa,y+.003,za-.002],[xb,y+.003,zb-.002],[xa,y-.03,za-.002],[xb,y-.03,zb-.002]);
        }
      }
    }
    const shape=(P,I)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;};
    // 앞면이 위와 앞을 보도록 감긴 방향을 확인한다
    const tiers=new T.Mesh(shape(pos,idx),floor);tiers.receiveShadow=!c.low;scene.add(tiers);c.floor(tiers);
    const lip=new T.Mesh(shape(nose,nIdx),style==="green"?alu:dark);lip.userData.live=true;scene.add(lip);
    const top=style==="green"?0x2b2d2f:style==="perf"||maple?0xd2b084:0xc9a679,chair=style==="green"||style==="perf"?"row-seat":"row-soft",tint=style==="green"||style==="perf"?0xc08a52:style==="felt"?0x35506e:style==="walnut"?0x3a3f45:0x3a3f45;
    const aisle=mid*seat/2+1.05;
    for(let i=0;i<rows;i++){
      const r=R+i*pitch,y=i*rise,arc=u=>u/r;
      const blocks=[[-mid*seat/2,mid],[aisle,sd],[-aisle-sd*seat,sd]];
      for(const [u0,n] of blocks){
        const parts=Math.ceil(n/3),len=n*seat/parts;
        for(let j=0;j<parts;j++){
          const a=arc(u0+(j+.5)*len),x=r*Math.sin(a),z=zc+r*Math.cos(a);
          part("desk-row",x,y,z,{size:[len+.012,1,1],c:top,yaw:a});
          // 책상과 의자를 함께 막는다
          const ca=Math.cos(a),sa=Math.abs(Math.sin(a)),cx=x+Math.sin(a)*.2,cz=z+Math.cos(a)*.2,hx=len/2*ca+.4*sa,hz=len/2*sa+.40*ca;c.solid(cx-hx,cx+hx,cz-hz,cz+hz);
        }
        for(let j=0;j<n;j++){
          const a=arc(u0+(j+.5)*seat),q=r+.42;part(chair,q*Math.sin(a),y,zc+q*Math.cos(a),{c:tint,yaw:a+PI});
          if(!(i===2&&n===mid&&j===n-1))litter(r*Math.sin(a),y+.73,zc+r*Math.cos(a)+.02,a);
        }
      }
    }
  }

  yield;
  /* ── 옆벽, 창, 문 ── */
  const door=(x,y,z,ry,name)=>{
    const ex=Math.cos(ry),ez=-Math.sin(ry),nx=Math.sin(ry),nz=Math.cos(ry);// 벽을 따라가는 쪽과 방 안쪽
    part("door-wood",x,y,z,{yaw:ry,c:hall?0x8f6a48:type==="old"?0x9c7a55:0xc49a6c});part("exit-sign",x,y+2.32,z,{yaw:ry});
    part("switch",x+ex*.68,y+1.2,z+ez*.68,{yaw:ry});part("outlet",x-ex*.82,y+.3,z-ez*.82,{yaw:ry});
    c.spot({id:name,x:x+nx*.62,z:z+nz*.62,r:.5,pick:[x,y+1.05,z,Math.abs(ex)+.16,2.1,Math.abs(ez)+.16],n:L("밖으로 나가기","Go outside"),fn:()=>{window.Rooms.close();return false;}});
  };
  if(!hall){
    // 창: 알루미늄 틀 네 짝 미닫이. 창 사이 기둥이 방 안으로 나온다
    const bays=type==="seminar"?2:type==="old"?3:3,sill=type==="old"?.86:.92,head=H-(type==="old"?.42:.30),cw=.52,span=(D-.5)/bays,holes=[];
    for(let i=0;i<bays;i++)holes.push([f+.25+i*span+cw/2,f+.25+(i+1)*span-cw/2,sill,head]);
    side("L",wall,holes);
    for(const [a,b] of holes){
      const m=(a+b)/2,w=b-a,h=head-sill;
      for(const s of [-1,1])part("win-slide",-W/2-.13,sill,m+s*w/4,{size:[w/2,h,1],c:type==="old"?0xd3d6d7:0xd3d6d7,yaw:HALF});
      B(.14,.03,w,white,-W/2-.06,sill+.012,m);
      c.window(-W/2-.02,sill+h/2,m,w,h,{ry:HALF,sky:1});
      for(const s of [-1,1]){const d=.24+place()*(s>0?.7:.95);part("blind-roll",-W/2+.045,head-d,m+s*w/4,{size:[w/2-.05,d,1],c:type==="old"?0xc9c6bb:0xeceae3,yaw:HALF});}
      const n=Math.round(w/1.9);for(let j=0;j<n;j++)part("fcu",-W/2+.125,0,a+(j+.5)*w/n,{size:[w/n-.06,1,1],c:0xdedcd3,yaw:HALF});
      c.solid(-W/2,-W/2+.27,a,b);
    }
    for(let i=0;i<=bays;i++){const z=f+.25+i*span,a=Math.max(f,z-cw/2),b=Math.min(D/2,z+cw/2);B(.24,H,b-a,wall,-W/2+.12,H/2,(a+b)/2);c.solid(-W/2,-W/2+.24,a,b);}
    // 창밖 관악 산기슭
    const hill=c.tex(c.low?512:1024,256,()=>{}),far=basic(hill);{const g=hill.image.getContext("2d"),h=256;// 조금씩 그리며 쉰다
      g.scale((c.low?512:1024)/1024,1);const q=g.createLinearGradient(0,0,0,h);
      q.addColorStop(0,"#9cc4e4");q.addColorStop(.5,"#e6f0ee");q.addColorStop(1,"#dbe1b4");paint(g,q,0,0,1024,h);
      for(let k=0;k<3;k++)for(let i=0;i<1024;i+=2)paint(g,["#a9bcbc","#8fa695","#6f8a6c"][k],i,86+27*k+17*Math.sin(.017*i+k)+12*Math.cos(.037*i+seed%7)+2*random(),2,200);
      yield;for(let b=0;b<8;b++){const x=b*147-30,y=140+random()*52;paint(g,"#cbc7b2",x,y,108,140);paint(g,"#eeeedd",x-2,y,112,4);
        for(let i=0;i<10;i++)for(let j=0;j<6;j++)paint(g,random()<.2?"#a7bbba":"#7c9098",x+5+i*10,y+10+j*17,6.5,10);}
      for(let i=0;i<2600;i++){if(i%240===0)yield;const x=random()*1024,y=206+64*random()+14*Math.sin(x*.025);g.beginPath();g.arc(x,y,2+random()*11,0,PI*2);g.fillStyle=["#617e50","#819451","#95a853","#67864a","#789748"][i%5];g.fill();}
    hill.needsUpdate=true;}
    yield;F(46,11.5,far,-W/2-9,3.4,0,{ry:HALF});
    // 복도 쪽 벽과 문 둘
    const high=type==="old"?[-1.6,.35,2.3].map(z=>[z-.72,z+.72,2.12,H-.28]):[];
    side("R",wall,high);
    for(const [a,b,y0,y1] of high){B(.05,y1-y0,b-a,c.surf("glass-frost"),W/2+.1,(y0+y1)/2,(a+b)/2);for(const z of [a+.02,(a+b)/2,b-.02])B(.07,y1-y0,.04,alu,W/2+.08,(y0+y1)/2,z);for(const y of [y0+.02,y1-.02])B(.07,.04,b-a,alu,W/2+.08,y,(a+b)/2);}
  }
  const rw=D/2;
  if(type==="flat"||type==="old"){door(W/2,0,rw-1.05,-HALF,"exit");door(W/2,0,f+1.05,-HALF,"front-door");}
  else if(type==="seminar")door(W/2,0,rw-.78,-HALF,"exit");
  else{
    const yb=(p.rows-1)*p.rise,ax=W/2-1.12;
    for(const s of ["L","R"])side(s,wall);
    side("B",wall);
    door(ax,yb,rw,PI,"exit");door(-ax,yb,rw,PI,"side-door");door(W/2,0,f+1.35,-HALF,"front-door");
    // 옆벽 아래 나무판이나 흡음판. 위는 흰 벽
    const lo=maple?c.surf(style==="perf"?"wood-perf":"wood-panel",{c:0xd3a877}):style==="walnut"?c.surf("felt",{c:0x8b8f90}):style==="felt"?c.surf("felt",{c:0x666c72}):null;
    if(lo){
      const y1=3.35;for(const s of [-1,1]){const a=s>0?f+2.05:f+.09,b=rw;B(.05,y1,b-a,lo,s*(W/2-.025),y1/2,(a+b)/2);B(.06,.03,b-a,maple?M(0xb98d5f,.5):alu,s*(W/2-.03),y1+.012,(a+b)/2);}
      for(let i=0;i<4;i++){const w=(2*ax-1.3)/4;B(w-.03,y1-yb-.12,.05,lo,-ax+.65+(i+.5)*w,(y1+yb)/2+.04,rw-.025);}
    }else{// 옛 대형 강의실: 허리 높이 나무 띠와 타공 흡음판
      const holes=c.surf("wood-perf",{c:0xc9a06c});
      for(const s of [-1,1]){B(.03,.12,D-.2,M(0x8f6a48,.6),s*(W/2-.015),2.42,0);for(let i=0;i<4;i++){const z=f+3.7+i*(D-4.4)/4+.9;B(.05,1.3,(D-4.4)/4-.16,holes,s*(W/2-.025),3.25,z);}}
    }
    part("extinguisher",W/2-.2,0,f+2.3,{yaw:-HALF});for(const s of [-1,1])part("skirt",0,(s>0?yb:0),s*rw-(s<0?-.08:0),{size:[W,1.1,1],c:0x3a3c3e,yaw:s>0?PI:0});
  }

  /* ── 뒷벽 ── */
  const face=basic(c.tex(128,128,(g,w,h)=>{
    paint(g,"#fbfbf8",0,0,w,h);g.translate(64,64);
    for(let i=0;i<60;i++){g.rotate(PI/30);paint(g,"#1f2c36",-1,-60,i%5?1.2:3,i%5?4:11);}
  }));
  function clock(x,y,z,ry){
    const to=c.group(x,y,z,ry);c.cyl(.165,.165,.045,dark,0,0,.022,{to,seg:28,rx:HALF});
    const disk=new T.Mesh(new T.CircleGeometry(.152,28),face);c.add(disk,0,0,.046,{to,cast:false});
    const hands=[0,1].map(i=>{const q=c.group(0,0,.05+.006*i,0,to);q.userData.live=true;B(.011-.003*i,.08+.05*i,.004,dark,0,.032+.022*i,0,{to:q,cast:false});return q;});
    c.anim(()=>{const h=window.__g?.hourOf?.()??10.12;hands[0].rotation.z=-h*PI/6;hands[1].rotation.z=-h*PI*2;});
  }
  // 게시판: 파란 천에 안내지 몇 장(글은 읽히지 않는 줄무늬)
  const pins=()=>inked(c.tex(512,256,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    for(let i=0;i<8;i++){const x=16+i%4*122+random()*14,y=14+(i>>2)*118+random()*14,a=78+random()*18,b=98;paint(g,"#00000030",x+3,y+4,a,b);paint(g,pick(["#fbfaf3","#f3efe0","#dfeaf0","#f7e4c8"]),x,y,a,b);
      paint(g,pick(["#33566f","#9a4b3a","#3d6b52"]),x+7,y+8,a-14,12+random()*26);for(let j=0;j<6;j++)paint(g,"#55606a",x+7,y+48+j*7,a-16-random()*26,2);paint(g,"#c94436",x+a/2-2,y+3,4,4);}
  }));
  const notice=(x,y,z,ry,w=1.8,h=.9)=>{part("board-pin",x,y-h/2-.03,z,{size:[w+.06,h+.06,1],c:0x3f5f7f,yaw:ry});F(w-.03,h-.03,pins(),0,0,.0235,{to:c.group(x,y,z,ry)});};
  if(!hall){
    side("B",wall);
    if(type==="flat"){
      const felt=c.surf("felt",{c:0x7f8b98});B(W-.5,H-.3,.05,felt,0,(H-.3)/2+.12,rw-.025);clock(0,2.25,rw-.05,PI);notice(W/2,1.5,-.6,-HALF);
    }else if(type==="old"){notice(-.9,1.55,rw,PI,3.6,1.1);clock(2.4,2.35,rw,PI);}
    else{notice(-1.1,1.5,rw,PI);clock(.7,2.15,rw,PI);}
    part("skirt",W/2,0,0,{size:[D,1,1],c:0x55534f,yaw:-HALF});part("skirt",0,0,f,{size:[W,1,1],c:0x55534f});part("skirt",0,0,rw-(type==="flat"?.05:0),{size:[W,1,1],c:0x55534f,yaw:PI});
    // 뒤 구석 휴지통과 소화기
    c.cyl(.135,.115,.30,dark,W/2-.24,.15,rw-(type==="seminar"?1.55:.26));part("extinguisher",W/2-.18,0,rw-1.95,{yaw:-HALF});
  }else clock(0,(p.rows-1)*p.rise+2.35,rw-.05,PI);

  yield;
  /* ── 천장의 등과 냉난방기 ── */
  if(!hall){
    const xs=type==="flat"?[-3.35,-1.15,1.15,3.35]:type==="old"?[-2.7,0,2.7]:[-1.55,1.55],n=type==="flat"?5:type==="old"?4:3,sq=type==="seminar";
    for(const x of xs)for(let i=0;i<n;i++){
      const z=f+(sq?1.5:1.55)+i*(D-(sq?3:3.1))/(n-1),w=sq?.595:.295,d=sq?.595:1.195;
      part("light-panel",x,H,z,{size:[w,0,d],c:0xffffff});c.lamp(x,H-.012,z,w-.03,d-.03,{c:0xfffaf0});
    }
    const cs=type==="flat"?[-3.2,.9,4.6]:type==="old"?[-2.1,2.1]:[.3];cs.forEach((z,i)=>part("ac-cassette",type==="old"?1.35:0,H,z,{}));
    for(const z of [-D*.3,D*.12]){part("smoke",W*.36,H,z,{});part("sprinkler",-W*.4,H,z+.6,{});}
    if(type!=="seminar")for(const z of [f+D*.36,f+D*.76])for(const x of [-W*.27,W*.27])part("speaker-ceil",x,H,z,{});
  }else{
    if(style==="green"){// 칠한 보와 관이 드러난 천장, 매단 막대등
      for(let z=f+1.6;z<rw;z+=2.7)B(W,.42,.34,ceil,0,H-.21,z);
      part("duct-round",-W*.36,H-.58,0,{size:[D-.4,.9,.9],c:0xe6e0cf,yaw:HALF});for(const [x,r] of [[-W*.31,.045],[W*.35,.055]])c.cyl(r,r,D-.3,M(0xd9d2c0,.7),x,H-.5,0,{rx:HALF});
      const cols=Math.round(W/2.6);
      for(let k=0;k<cols;k++)for(let i=0;i<5;i++){const x=(k-(cols-1)/2)*2.5,z=f+1.9+i*2.45,y=H-.72;part("light-line",x,y,z,{size:[1.5,1,1],c:0xffffff});for(const s of [-.55,.55])part("light-wire",x+s,y,z,{size:[1,.72,1]});c.lamp(x,y-.066,z,1.44,.05,{c:0xfffaf0,i:2.8});}
    }else if(style==="felt"){
      for(let i=0;i<6;i++)for(let k=0;k<Math.round(W/1.9);k++){const x=(k-(Math.round(W/1.9)-1)/2)*1.85,z=f+1.2+i*(D-2)/5;part("downlight",x,H,z,{s:1.15,c:0xfff3de});c.lamp(x,H-.014,z,.12,.12,{c:0xfff1da,i:6});}
    }else{// 가는 선형등이 앞에서 뒤로 부채꼴
      const n=Math.round(W/1.55);
      for(let k=0;k<n;k++){
        const t=k-(n-1)/2,xa=t*.95,xb=t*1.5,za=f+1.9,zb=rw-.7,len=Math.hypot(xb-xa,zb-za),yaw=Math.atan2(-(zb-za),xb-xa);
        for(const s of [-1,1]){const m=.5+s*.25,x=xa+(xb-xa)*m,z=za+(zb-za)*m;part("light-line",x,H+.05,z,{size:[len/2-.05,1,1],c:0xffffff,yaw});c.lamp(x,H-.014,z,len/2-.1,.05,{ry:yaw,c:0xfffaf1,i:2.6});}
      }
    }
    for(const x of [-W*.24,W*.24])for(const z of [f+3.1,rw-3])if(style!=="green")part("ac-cassette",x,H,z,{});
  }

  /* ── 둘러볼 곳 ── */
  c.spot({id:"slides",x:at.slides[0],z:at.slides[1],r:1.02,pick:[sx,sy,zs+.05,sw,sh,.13],n:L("다음 슬라이드","Next slide"),fn(){
    page=(page+1)%3;
    const t=screenMap.image;slide(t.getContext("2d"),t.width,t.height);screenMap.needsUpdate=true;
    return tr(titles[page])+"   "+(page+1)+" / 3";
  }});
  let hasInk=true;
  const pickBoard=type==="seminar"?[W/2-.04,by,bd[2],.12,bh,bw]:chalk?[(bw/2+sw/2)/2,by,f+.05,bw/2-sw/2,bh,.12]:[bd[0],by,bd[2],bw,bh,.3];
  c.spot({id:"board",x:at.board[0],z:at.board[1],r:.98,pick:pickBoard,n:L("칠판 지우기 / 복원","Erase or restore the board"),fn(){
    const canvas=erasable.image,g=canvas.getContext("2d");
    if(!hasInk)lesson(g,canvas.width,canvas.height,1);else haze(g,canvas.width,canvas.height);
    hasInk=!hasInk;erasable.needsUpdate=true;
    return hasInk?L("칠판에 필기를 복원했어요.","The notes are back on the board."):L("칠판이 깨끗해졌다.","The board is clean.");
  }});
  c.spot({id:"seat",x:at.sit[0],z:at.sit[1],r:.77,n:L("학생석에서 보기","View from the seat"),fn(){window.Rooms?.setCam("seat");return false;}});
  const [nx,ny,nz,na]=at.note;notebook(nx,ny,nz,na);
  c.spot({id:"desk",x:at.desk[0],z:at.desk[1],r:.62,pick:[nx,ny+.03,nz,.42,.12,.46],n:L("필기 노트 읽기","Read a notebook"),d:theme?.note||L("같은 속력으로 가는 파동은 주파수가 두 배가 되면 파장이 절반이 된다.","At a fixed speed, doubling the frequency halves the wavelength.")});
}
window.LectureRoom={create,plan:planOf};
})();
