/* 301동 3층 315호 S-Lab 과 4층 417호 세미나실 (room-slab.js)
   근거: 컴퓨터공학부 누리집의 시설 안내 사진(S-Lab, 세미나실)과 시설 예약 안내(417호 20석).
   S-Lab 은 위층 난간에서 내려다본 사진대로: 짙은 회색 바닥의 흰 점선과 동그라미, 자작 합판으로 짠 벽감 넷과 올리브색 안벽, 모서리를 깎은 단풍나무 탁자,
   연두와 빨강이 섞인 의자들, 네모난 관 틀에 매단 유리 등, 검은 철 계단과 다락 난간, 흰 배관이 드러난 천장, 흰 원기둥 로봇.
   417호는 방 사진이 없어 같은 학부 세미나실의 책상과 의자, 등, 창 방식을 20석 크기에 맞췄다. 치수는 어림이고 설계 놀이와 셔틀 모형은 지어낸 것이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-slab"])return;
const {L}=PlayKit,pi=Math.PI,HP=pi/2,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const labs=[
  ["A",-1,2.9,L("A 건물","A Towers"),L("건물 높이 바꾸기","Change tower height"),[L("저층","Low"),L("중층","Mid"),L("고층","Tall")]],
  ["B",1,2.9,L("B 숲","B Grove"),L("나무 색 바꾸기","Change foliage"),[L("여름","Summer"),L("가을","Autumn"),L("봄","Spring")]],
  ["C",-1,-4.1,L("C 버스","C Bus"),L("버스 색 바꾸기","Change bus colour"),[L("파랑","Blue"),L("주황","Orange"),L("초록","Green")]],
  ["D",1,-4.1,L("D 하늘","D Sky"),L("하늘 바꾸기","Change sky"),[L("한낮","Noon"),L("노을","Dusk"),L("한밤","Night")]]
];
const foliage=[0x44975d,0xc7642a,0xef9eb6],paint=[0x1675e3,0xf66c17,0x18ae73];
const lab=L("301동 315호 S-Lab","301 S-Lab 315"),seminar=L("301동 417호 세미나실","301 Seminar Room 417");
const model=L("캠퍼스 모형","Campus model"),slides=L("발표 화면","Presentation"),board=L("화이트보드","Whiteboard");
const hex=n=>"#"+n.toString(16).padStart(6,"0");
// One canvas feeds all displays on a floor. Upload only after an edit.
function draw(map,plan,page){
  const g=map.image.getContext("2d"),[height,season,bus,sky]=plan;
  const grad=g.createLinearGradient(0,0,0,288);
  grad.addColorStop(0,["#62b9ec","#755b9e","#122140"][sky]);grad.addColorStop(1,["#e2f5ff","#ffba78","#36619c"][sky]);
  g.fillStyle=grad;g.fillRect(0,0,512,288);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function disk(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();}
  disk(397,sky===1?124:59,25,sky===2?"#fcfff7":"#fff3b5");
  for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(0,212);
    for(let x=0;x<=512;x++)g.lineTo(x,118+i*27+24*Math.sin(.019*x+i)+8*Math.sin(.05*x-2*i)+3*Math.cos(.24*x));
    g.lineTo(512,212);g.fillStyle=["#557e92","#375e6c","#204b49"][i];g.fill();
  }
  rect(0,199,512,44,"#5d8656");rect(0,219,512,27,"#364858");
  for(let x=0;x<512;x+=36)rect(x,231,17,2,"#fff5bf");
  for(let i=0;i<2;i++){
    const x=175+i*99,n=3+height*2-i;
    rect(x,201-n*17,93,n*17,"#ded1bd");
    for(let j=0;j<n;j++)for(let k=0;k<5;k++)rect(x+5+k*17,188-j*17,13,9,sky===2?"#ffe792":"#416680");
  }
  for(let x of [21,61,114,152,391,419,464,506]){
    rect(x-2,180,4,32,"#67452f");disk(x,177+9*Math.sin(x),19,hex(foliage[season]));
  }
  rect(110,190,102,35,hex(paint[bus]));rect(115,195,93,14,"#102638");
  for(const x of [127,193])disk(x,225,7,"#172130");
  rect(0,0,512,32,"#13273c");g.font="bold 18px sans-serif";g.textAlign="center";g.fillStyle="#fff";
  g.fillText(page?tr(L("설계 요약","Design summary")):"S-LAB    /    301",256,23);
  g.textAlign="left";
  if(page){
    // Keep the summary within the portrait viewport at the front of the room.
    rect(143,32,226,212,"#13273cf9");g.font="bold 19px sans-serif";
    labs.forEach((a,i)=>{
      g.fillStyle="#a6e6cd";g.fillText(tr(a[3]),158,78+45*i,103);
      g.fillStyle="#fff";g.fillText(tr(a[5][plan[i]]),271,78+45*i,84);
    });
  }
  rect(0,244,512,44,"#122538");g.font="bold 18px sans-serif";
  if(page){
    for(let i=0;i<4;i++)rect(168+i*46,263,38,5,["#a6e6cd",hex(foliage[season]),hex(paint[bus]),"#ffe199"][i]);
  }else labs.forEach((a,i)=>{g.fillStyle="#ffe199";g.fillText(a[0],12+128*i,272);
    g.fillStyle="#fff";g.fillText(tr(a[5][plan[i]]),37+128*i,272,88);});
  map.needsUpdate=true;
}

const AX=[-4.23,-1.41,1.41,4.23];// 벽감 네 칸의 가운데
for(const upper of [false,true]){
  const id=upper?"gw-seminar":"gw-slab",to=upper?"gw-slab":"gw-seminar";
  const lift=upper?L("3층 S-Lab","3F S-Lab"):L("4층 세미나실","4F Seminar");
  const w=upper?4.3:7.2,d=upper?4.8:5.6,lx=upper?2.7:3.75;
  Rooms.register(id,{
    first:true,batch:true,dong:"301",icon:"💻",floor:upper?4:3,n:upper?seminar:lab,far:70,bg:0xc9dbe6,
    kits:upper?["indoor","indoor-desk","indoor-door","indoor-fix"]:["in-eng","indoor","indoor-door","indoor-fix"],
    sub:upper?L("모형에서 버스를 운행하고 설계를 발표해 보세요","Run the model bus and present your design"):
      L("벽감 회의실 네 곳에서 모형을 설계하고 4층에서 확인하세요","Design in the four meeting nooks and see your model on 4F"),
    bounds:{x0:-w,x1:w,z0:-d,z1:d},h:upper?2.72:4.9,
    spawn:{x:0,z:upper?3.75:3.7,cam:0,pitch:upper?.12:.05},liftSpawn:{x:upper?1.3:2.2,z:upper?3.75:3.7,cam:upper?.2:.38,pitch:.08},
    cams:[
      ...(upper?[
        {id:"model",walk:"model",n:model,pitch:.5},
        {id:"slides",walk:"slides",n:slides,pitch:-.09},
        {id:"board",walk:"board",n:board,pitch:-.02},
        {id:"seat",n:L("모형 전경","Model view"),pos:[0,2.25,1.75],look:[0,.85,-.55]}
      ]:labs.map(([key,,,n])=>({id:key,n,walk:key,yaw:0,pitch:.03}))),
      {id:"lift",walk:"lift",n:lift,yaw:pi,pitch:-.04}
    ],
    build:c=>build(c,upper,id,to,lift,w,d,lx)
  });
}
function* build(c,upper,id,to,lift,w,d,lx){
  const {TH:T,box:B,panel:P,mat:M,tex,spot,solid}=c,H=upper?2.72:4.9;
  const data=c.visitData,plan=data.plan??=[0,0,0,0];
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.08,...o});
  const ivory=M(0xeeeae1,.7),metal=M(0x787c81,.42,{metalness:.4}),ink=M(0x20252b,.55),frame=M(0xdddcd6,.46);
  const display=tex(512,288,()=>{});draw(display,plan,false);yield;
  const pixels=flat(0xffffff,display);
  // 문 위와 벽감 위의 이름표: 그림 한 장에 여러 칸
  const names=[L("출구","Exit"),(upper?"▼  ":"▲  ")+tr(lift),...(upper?[]:labs.map(a=>a[3]))],n=names.length;
  const plate=M(0xffffff,.6,{map:tex(384,72*n,(g,W)=>names.forEach((s,k)=>{g.fillStyle=k<2?"#1f2c33":"#2f3427";g.fillRect(0,72*k,W,72);g.fillStyle=k<2?"#ffbe5d":"#c4d463";g.fillRect(0,72*k,9,72);g.font="bold 40px sans-serif";g.fillStyle="#fff";g.textAlign="center";g.fillText(tr(s),196,72*k+51,350);}))});
  const sign=(k,x,y,z,W,ry=0)=>{const g=new T.PlaneGeometry(W,W*72/384),u=g.attributes.uv;for(let j=0;j<4;j++)u.setY(j,1-(k+1-u.getY(j))/n);return c.add(new T.Mesh(g,plate),x,y,z,{ry,cast:false});};
  // 들고 나는 문과 승강기
  const ox=upper?-2.7:0;
  if(upper){part("door-wood",ox,0,d,{yaw:pi,c:0xc49a6c});part("exit-sign",ox,2.42,d,{yaw:pi});}
  else{// 복도 쪽으로 난 유리문. 문밖은 환한 복도
    for(const s of sides){part("leaf-glass",s*.48,.01,d-.03,{size:[.95,2.12,1],yaw:pi});part("pull-bar",s*.1,.8,d-.045,{size:[1,.6,1],yaw:pi});B(.06,2.2,.09,metal,s*1.0,1.1,d-.03,off);}B(2.05,.07,.09,metal,0,2.17,d-.03,off);
    P(1.96,2.12,flat(0xe9efe9,tex(64,128,(g,W,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#f6f8f4");q.addColorStop(.62,"#dfe5dc");q.addColorStop(1,"#a9ada6");g.fillStyle=q;g.fillRect(0,0,W,h);})),0,1.07,d-.004,{ry:pi});c.window(0,1.07,d-.05,1.9,2.05,{ry:pi,sky:.35});
  }
  part("elev-frame",lx,0,d,{size:[1,2.05,1],yaw:pi});for(const s of sides)part("elev-leaf",lx+s*.25,.01,d-.012,{size:[.5,2.04,1],yaw:pi});part("elev-panel",lx-.82,1.05,d,{yaw:pi});sign(1,lx-1.32,1.62,d-.012,.62,pi);
  solid(ox-1.05,ox+1.05,d-.1,d);solid(lx-.65,lx+.65,d-.1,d);
  spot({id:"exit",x:ox,z:d-.95,r:.47,pick:[ox,1.1,d-.05,2,2.2,.2],n:L("제1공학관 나가기","Leave Engineering 1"),fn(){Rooms.close();return false;}});
  spot({id:"lift",x:lx,z:d-.95,r:.6,pick:[lx,1.1,d-.05,1.3,2.2,.2],n:lift,fn(){IndoorAccess.goFloor(id,to);return false;}});
  const kit={...c,w,d,H,part,flat,ink,ivory,frame,metal,sign,pixels,display,plan};
  if(upper)yield* showcase(kit);else yield* studio(kit);
  const hx=upper?-1.55:-.7,hz=1.45;
  c.host({key:id,role:upper?"prof":"student",top:upper?"#716454":"#1d6370",x:hx,z:hz,dir:.5,
    name:upper?L("발표자와 대화","Talk to the presenter"):L("팀원과 대화","Talk to a teammate"),
    lines:upper?[L("모형에서 셔틀을 멈추거나 출발시켜 보세요.","Use the model to pause or start the shuttle."),
      L("3층에서 정한 색과 건물 높이가 그대로 보여요.","The colours and building height come from your design on 3F.")]:
      [L("바닥 점선을 따라 벽감 회의실 네 곳에 가 보세요. 화면에서 설계를 바꿀 수 있어요.","Follow the dotted lines to the four meeting nooks. Use each screen to change the design."),
       L("출구 옆 승강기를 타고 4층에서 모형을 움직여 보세요.","Use the lift by the exit to run the model on 4F.")]});
  solid(hx-.2,hx+.2,hz-.2,hz+.2);
}

/* ───────── 315호 S-Lab ───────── */
function* studio(c){
  const {TH:T,box:B,cyl:C,panel:P,mat:M,tex,flat,part,ink,ivory,sign,pixels,display,plan,solid,w,d,H}=c;
  const ply=c.surf("maple",{c:0xc99c60,tint:true}),olive=c.surf("paint",{c:0x8f9b6a}),wall=c.surf("paint",{c:0xe9e7df}),floor=c.surf("epoxy",{c:0x63625e}),steel=M(0x1c1e20,.5,{metalness:.3});
  c.floor(P(2*w,2*d,floor,0,0,0,{rx:-HP}));P(2*w,2*d,c.surf("paint",{c:0xcfcec9}),0,H,0,{rx:HP});
  P(2*w,H,wall,0,H/2,-d);P(2*w,H,wall,0,H/2,d,{ry:pi});P(2*d,H,wall,-w,H/2,0,{ry:HP});P(2*d,H,wall,w,H/2,0,{ry:-HP});
  for(const [x,z,W,ry] of [[-w,0,2*d,HP],[w,0,2*d,-HP]])part("skirt",x,0,z,{size:[W,1,1],c:0x3a3c3e,yaw:ry});
  // 바닥 그림: 흰 점선과 겹동그라미
  const mark=P(12.8,9,M(0xffffff,.6,{transparent:true,depthWrite:false,map:tex(c.low?640:1024,c.low?450:720,(g,W)=>{
    const k=W/12.8;g.scale(k,k);g.translate(6.4,5.2);g.strokeStyle="#ecece6";g.fillStyle="#ecece6";
    const ring=(x,z,r,t,dash)=>{g.lineWidth=t;g.setLineDash(dash||[]);g.beginPath();g.arc(x,z,r,0,2*pi);g.stroke();};
    ring(-.55,-.5,1.62,.06);ring(-.55,-.5,1.42,.025);ring(-.55,-.5,.36,.05);g.setLineDash([]);
    g.save();g.translate(-.55,-.5);g.font="bold .22px sans-serif";g.textAlign="center";const s="S - L A B    3 0 1    S - L A B    3 1 5    ";for(let i=0;i<s.length;i++){g.save();g.rotate(i/s.length*2*pi);g.fillText(s[i],0,-1.44);g.restore();}g.restore();
    g.lineWidth=.045;
    for(const x of AX){const u=(x+.55)/Math.hypot(x+.55,2.85);g.setLineDash([.16,.11]);g.beginPath();g.moveTo(-.55+1.62*u,-.5-1.62*Math.sqrt(1-u*u));g.quadraticCurveTo(x,-2.3,x,-3.0);g.stroke();ring(x,-3.35,.32,.045);}
    g.setLineDash([.16,.11]);g.beginPath();g.moveTo(-.55,1.12);g.quadraticCurveTo(-.4,2.4,0,3.4);g.stroke();
    ring(4.6,1.62,1.0,.04,[.16,.11]);
  })}),0,.004,-.7,{rx:-HP});mark.renderOrder=1;yield;

  /* 합판 벽감 넷 */
  const dz=-4.1,deep=1.5,iw=2.5,t=.32,top=2.36;
  for(let i=0;i<=4;i++)B(t,top,deep,ply,-5.64+i*(iw+t),top/2,(dz-d)/2,off);
  B(5*t+4*iw,.42,deep,ply,0,top+.21,(dz-d)/2,off);B(5*t+4*iw,.03,deep+.02,ink,0,top+.435,(dz-d)/2,off);
  const strip=flat(0xfff6e4);
  labs.forEach(([key,,,label,action,options],i)=>{
    const x=AX[i];
    P(iw,top,olive,x,top/2,-d+.012);B(iw,.05,.66,ply,x,.735,-d+.34,off);B(iw,.12,.03,ply,x,.66,-d+.02,off);// 붙박이 책상
    part("board",x-.42,.98,-d+.012,{size:[1.45,1.15,1],c:0xf4f5f3});
    B(.92,.54,.03,ink,x+.72,1.52,-d+.03,off);P(.88,.495,pixels,x+.72,1.52,-d+.047);
    sign(i+2,x,top+.21,dz+.006,1.05);
    c.lamp(x,top-.012,-4.75,iw-.4,.05,{c:0xfff3df,i:4});B(iw-.4,.012,.05,strip,x,top-.006,-4.75,off);
    // 의자 둘: 벽감마다 다른 색
    part(i%2?"chair-split":"chair-shell",x-.62,0,-4.55,{c:[0xa7bd3a,0xa7bd3a,0xb8372c,0x8fae3c][i],yaw:pi+.25});part(i%2?"chair-shell":"chair-split",x+.45,0,-4.6,{c:[0x9db53a,0xb8372c,0x8fae3c,0xefeee8][i],yaw:pi-.2});
    const sample=preview(c,i,x-.72,-5.28,1);sample(plan[i]);
    c.spot({id:key,x,z:-3.35,r:.84,pick:[x,1.35,-4.7,iw,1.7,1.7],n:action,fn(){
      plan[i]=(plan[i]+1)%options.length;sample(plan[i]);draw(display,plan,false);
      return tr(label)+"  "+tr(options[plan[i]]);
    }});
  });
  solid(-w,w,-d,dz+.03);yield;

  /* 왼쪽 철 계단과 현관 위 다락 */
  const deck=2.5,edge=2.3,white=c.surf("paint",{c:0xf0efea});
  part("stair-loft",-w+.52,0,.79,{yaw:pi,size:[1,1.096,1.05]});solid(-w,-w+1.0,-.78,edge);
  B(2*w,.18,d-edge,white,0,deck-.11,(edge+d)/2,off);B(2*w,.24,.05,steel,0,deck-.10,edge,off);B(2*w,.02,d-edge,M(0x6b4a35,.6),0,deck-.01,(edge+d)/2,off);
  for(let i=0;i<9;i++)part("rail-bar",-w+1.0+(i+.5)*(2*w-1.0)/9,deck,edge+.06,{size:[(2*w-1.0)/9,1,1]});
  for(const x of [-2.55,2.55]){B(.12,deck-.2,.12,steel,x,(deck-.2)/2,edge+.12,off);solid(x-.08,x+.08,edge+.04,edge+.2);}
  for(const x of [-5.2,-2.6,0,2.6,5.2])for(const z of [3.1,4.6]){part("downlight",x,deck-.2,z,{s:1.1,c:0xfff3de});c.lamp(x,deck-.215,z,.13,.13,{c:0xffe9cc,i:6});}
  // 다락의 책꽂이: 아래에서 등만 보인다
  const spine=[0xda6536,0xa5b738,0x478486,0xcf983c].map(v=>M(v,.7)),shade=M(0x5d4a33,.8);
  for(const s of sides){B(3.4,1.7,.32,ply,s*3.6,deck+.85,d-.17,off);for(let r=0;r<3;r++){B(3.3,.44,.02,shade,s*3.6,deck+.36+r*.53,d-.335,off);for(let j=0;j<26;j++){const h=.24+((j*7+r*5)%5)*.03;if((j+r)%9)B(.09,h,.05,spine[(j*3+r)%4],s*3.6-1.55+j*.124,deck+.14+r*.53+h/2,d-.36,off);}}}
  yield;

  /* 가운데 탁자와 의자 */
  const seat=[["chair-mesh",0x1e1f21],["chair-split",0xa7bd3a],["chair-shell",0xa7bd3a],["chair-split",0xe9e9e4],["chair-shell",0xb8372c],["chair-mesh",0x1e1f21],["chair-shell",0x9db53a]];let k=0;
  const pull=(x,z,yaw)=>{const [id,col]=seat[k++%7];part(id,x,0,z,{c:col,yaw:yaw+((k*37)%11-5)*.05});};
  for(const [x,z,r] of [[-3.0,.05,.1],[1.75,-.55,-.12]]){
    part("table-hex",x,0,z,{yaw:r,c:0xe2b566});const co=Math.cos(r),si=Math.sin(r),at=(u,v)=>[x+u*co+v*si,z-u*si+v*co];
    for(const s of sides){for(const u of [-.62,.18])pull(...at(u,s*.92),r+(s>0?pi:0));pull(...at(s*1.52,0),r-s*HP);}
    solid(x-1.62,x+1.62,z-1.02,z+1.02);
  }
  part("table-disc",4.6,0,1.62,{c:0xe2b566});for(let i=0;i<3;i++){const a=i*2.1+.5;pull(4.6+Math.sin(a)*.86,1.62+Math.cos(a)*.86,a+pi);}solid(3.75,5.45,.8,2.35);
  part("lamp-arm",-5.2,0,-2.35,{yaw:.8});solid(-5.4,-5,-2.55,-2.15);
  part("bot-guide",3.05,0,2.55,{yaw:-2.4});solid(2.87,3.23,2.37,2.73);
  // 오른쪽 벽: 붙박이 책상과 흰 일체형 컴퓨터 셋
  B(.68,.05,2.7,ply,w-.34,.735,-2.55,off);for(const z of [-3.87,-1.23])B(.66,.72,.05,ply,w-.34,.36,z,off);P(2.7,1.45,olive,w-.006,1.52,-2.55,{ry:-HP});
  for(let i=0;i<3;i++){const z=-3.42+i*.87;part("pc-aio",w-.3,.76,z,{yaw:-HP});part("chair-mesh",w-1.05,0,z+.04*(i-1),{c:0x1e1f21,yaw:HP+.15*(i-1)});}
  solid(w-1.3,w,-3.95,-1.18);
  // 복도로 난 유리 칸막이: 반투명 연두 띠
  P(1.9,2.2,flat(0xf1f4ec),w-.004,1.12,.02,{ry:-HP});for(const z of [-.93,.02,.97])part("mullion",w-.02,0,z,{size:[1,2.3,.6],c:0x8d9396,yaw:-HP});for(const s of sides)part("glass-pane",w-.05,.05,.02+s*.475,{size:[.89,2.2,1],yaw:-HP});
  const lime=M(0xb9cf4a,.5,{transparent:true,opacity:.55,depthWrite:false});for(const [y,h] of [[1.0,.22],[1.32,.08],[1.5,.04]])P(1.84,h,lime,w-.075,y,.02,{ry:-HP});c.window(w-.03,1.12,.02,1.8,2.1,{ry:-HP,sky:.35});
  B(.04,2.2,1.15,M(0x4b3527,.6),w-.02,1.1,1.72,off);part("board-pin",w-.04,1.0,1.72,{size:[.95,.85,1],c:0x6f7f6a,yaw:-HP});

  /* 네모 관 틀에 매단 유리 등, 드러난 배관 */
  const fx=-.55,fz=-.5,fy=3.42,fw=3.6,fd=3.0,tube={c:0x8b8f92};
  for(const s of sides){part("tube-sq",fx,fy,fz+s*fd/2,{size:[fw,1,1],...tube});part("tube-sq",fx+s*fw/2,fy,fz,{size:[fd,1,1],yaw:HP,...tube});part("tube-sq",fx+s*fw/6,fy,fz,{size:[fd,1,1],yaw:HP,...tube});for(const u of sides)C(.006,.006,H-fy,ink,fx+s*fw/2,(H+fy)/2,fz+u*fd/2,{seg:6,cast:false});}
  for(const [x,z] of [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]]){const X=fx+x*fw/2,Z=fz+z*fd/2;part("lamp-glass",X,fy-.02,Z);c.lamp(X,fy-.66,Z,.16,.16,{c:0xffe6bd,i:9});}
  for(const x of [-5.1,3.7])for(const z of [-2.9,.2]){part("light-line",x,3.9,z,{size:[2.4,1,1],c:0xffffff,yaw:HP});for(const s of sides)part("light-wire",x,3.9,z+s*1.0,{size:[1,H-3.9,1]});c.lamp(x,3.83,z,.05,2.3,{ry:0,c:0xfffaf0,i:3.5});}
  part("duct-round",-.4,H-.42,-3.4,{size:[13.6,1.1,1.1],c:0xe6e7e4});part("duct-round",5.5,H-.35,.6,{size:[8.6,.8,.8],c:0xe6e7e4,yaw:HP});
  for(const [z,r] of [[1.2,.045],[1.45,.03],[-1.9,.05]])C(r,r,2*w-.2,ivory,0,H-.22,z,{rz:HP,seg:10,cast:false});
}
function preview(c,i,x,z,s){
  const {box:B,cyl:C,ink,metal,ivory,wood,flat}=c;
  B(.67,.04,1.18,ink,x,.845,z,off);
  if(i===0){
    const pair=c.group(x,.865,z);pair.userData.live=true;
    for(const j of sides){
      const h=j===1?.32:.23;
      B(.28,h,.31,ivory,0,h/2,j*.19,{to:pair});
      for(let k=0;k<3;k++)B(.012,h*.18,.24,metal,-s*.145,h*(.2+.3*k),j*.19,{to:pair});
    }
    return n=>{pair.scale.y=.68+.42*n;};
  }
  if(i===1){
    const leaves=c.mat(foliage[0]);
    for(let j=-1;j<=1;j++){
      C(.026,.04,.22,wood,x,.973,z+j*.32,off);
      C(.016,.166,.36,leaves,x,1.21-.045*Math.abs(j),z+j*.32,off);
    }
    return n=>leaves.color.setHex(foliage[n]);
  }
  if(i===2){
    const paintwork=c.mat(paint[0]);
    B(.29,.22,.8,paintwork,x,1.022,z,off);
    B(.302,.087,.772,ink,x,1.07,z,off);
    B(.29,.025,.81,ivory,x,1.144,z,off);
    for(const j of sides)C(.074,.074,.32,ink,x,.94,z+j*.23,{rz:pi/2,cast:false});
    return n=>paintwork.color.setHex(paint[n]);
  }
  const bulb=flat(0xffffff);
  C(.12,.15,.04,metal,x,.887,z,off);C(.018,.018,.28,metal,x,1.04,z,off);
  C(.094,.24,.22,bulb,x,1.23,z,off);
  return n=>bulb.color.setHex([0xe5faff,0xffad56,0x7376e5][n]);
}

/* ───────── 417호 세미나실: 스무 자리와 가운데 캠퍼스 모형 ───────── */
function* showcase(c){
  const {box:B,cyl:C,panel:P,mat:M,flat,part,ink,ivory,pixels,display,plan,solid,spot,w,d,H}=c;
  const [height,season,bus,sky]=plan,f=-d;
  const wall=c.surf("paint",{c:0xecebe6}),floor=c.surf("vinyl",{c:0x9aa97a});
  c.floor(P(2*w,2*d,floor,0,0,0,{rx:-HP}));P(2*w,2*d,c.surf("ceil-tile",{c:0xf0eee8}),0,H,0,{rx:HP});
  P(2*w,H,wall,0,H/2,f);P(2*w,H,wall,0,H/2,d,{ry:pi});P(2*d,H,wall,-w,H/2,0,{ry:HP});
  B(.05,2.3,2*d-3.1,c.surf("felt",{c:0x8d949c}),-w+.025,1.28,-.9,off);// 흡음판은 창 맞은편 벽에
  for(const [x,z,W,ry] of [[0,f,2*w,0],[0,d,2*w,pi],[-w,0,2*d,HP]])part("skirt",x,0,z,{size:[W,1,1],c:0x55534f,yaw:ry});
  // 창: 검은 틀, 롤스크린, 창 밑 냉난방 상자, 가운데 흰 기둥과 스피커
  const sill=.92,head=2.4,bays=[[f+.35,-.3],[.3,d-.35]];
  B(.26,sill,2*d,wall,w+.13,sill/2,0,off);B(.26,H-head,2*d,wall,w+.13,(H+head)/2,0,off);for(const [a,b] of [[f,f+.35],[-.3,.3],[d-.35,d]])B(.26,H,b-a,wall,w+.13,H/2,(a+b)/2,off);
  B(.24,H,.6,wall,w-.12,H/2,0,off);solid(w-.24,w,-.3,.3);part("speaker-wall",w-.24,2.2,0,{c:0x232527,yaw:-HP});
  const glass=flat(0xffffff,c.tex(c.low?512:1024,256,(g,W,h)=>{
    g.scale(W/1024,1);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#9fc9e8");q.addColorStop(1,"#f3eed9");g.fillStyle=q;g.fillRect(0,0,1024,h);
    let s=7;const r=()=>((s=s*16807%2147483647)/2147483647);
    for(let i=0;i<4;i++){g.fillStyle=["#a7bfc6","#839f9b","#5f8069","#456a4a"][i];for(let x=0;x<1024;x+=2)g.fillRect(x,88+28*i+22*Math.sin(x*.011+i*1.4)+8*Math.sin(x*.043+i),2,256);}
    for(let i=0;i<2200;i++){g.fillStyle=["#3f6238","#587d45","#6d8f4c","#7c9a54"][i%4];g.beginPath();g.arc(r()*1024,184+r()*76,3+r()*10,0,7);g.fill();}
  }));P(34,10,glass,w+7,2.8,0,{ry:-HP});yield;
  for(const [a,b] of bays){const m=(a+b)/2,W=b-a;for(const s of sides){part("win-slide",w+.13,sill,m+s*W/4,{size:[W/2,head-sill,1],c:0x2f3235,yaw:-HP});part("blind-roll",w-.045,head-(s>0?.42:.62),m+s*W/4,{size:[W/2-.05,s>0?.42:.62,1],c:0xeceae3,yaw:-HP});part("fcu",w-.125,0,m+s*W/4,{size:[W/2-.08,1,1],c:0xe9e9e6,yaw:-HP});}
    B(.14,.03,W,ivory,w+.06,sill+.01,m,off);c.window(w+.02,(sill+head)/2,m,W,head-sill,{ry:-HP,sky:1});solid(w-.27,w,a,b);}
  let next=0;c.anim(t=>{if(t<next)return;next=t+1;const h=PlayKit.hour(),night=h>=19||h<6;glass.color.setHex(night?0x2b3a66:PlayKit.rain()?0x9cb3c3:h>=17||h<8?0xffc089:0xffffff);});
  // 앞벽: 내려온 화면과 화이트보드
  const sx=-1.05,sw=3.0,sh=sw*9/16,sy=1.62;part("screen",sx,sy-sh/2-.05,f+.02,{size:[sw+.09,sh+.13,1]});P(sw,sh,pixels,sx,sy,f+.095);part("projector",sx,H-.42,f+3.75,{size:[1,.42,1],yaw:pi});
  part("board",2.35,.92,f,{size:[2.5,1.2,1],c:0xf4f5f3});
  const notes=c.group(2.35,1.52,f+.034);notes.userData.live=true;
  // 화이트보드의 셔틀 노선 그림. 지웠다 되살린다
  const sketch=c.tex(576,288,(g,W,h)=>{
    g.clearRect(0,0,W,h);
    g.fillStyle="#123d55";g.font="bold 34px sans-serif";g.textAlign="center";
    g.fillText(tr(L("셔틀 노선 구상","Shuttle concept")),288,52,486);
    g.strokeStyle=hex(paint[bus]);g.lineWidth=8;g.beginPath();g.ellipse(288,168,203,61,0,0,2*pi);g.stroke();
    for(let i=0;i<6;i++){
      const a=i*pi/3;g.beginPath();g.arc(288+203*Math.cos(a),168+61*Math.sin(a),12,0,2*pi);
      g.fillStyle="#fff";g.fill();g.stroke();
    }
  });
  P(2.3,1.15,M(0xffffff,.8,{map:sketch,transparent:true,depthWrite:false}),0,0,0,{to:notes});yield;
  // 스무 자리: 양옆 세 책상씩, 뒤에 네 책상. 검은 그물 의자
  let k=0;const chair=(x,z,yaw)=>part("chair-class",x,0,z,{c:0x3c4540,yaw:yaw+((k++*37)%9-4)*.045});
  const desk=(x,z,yaw)=>part("desk-flip",x,0,z,{size:[1.5,1,1],c:0xf0efeb,yaw});
  for(const s of sides)for(let i=0;i<3;i++){const z=-2.45+i*1.52,x=s*(s>0?2.72:2.95);desk(x,z,s*HP);for(const u of [-.37,.37])chair(x+s*.5,z+u,-s*HP);}
  solid(-3.85,-2.62,-3.25,1.4);solid(2.4,3.62,-3.25,1.4);
  for(const x of [-2.72,-1.2,1.2,2.72]){desk(x,2.35,0);for(const u of [-.37,.37])chair(x+u,2.85,pi);}
  solid(-3.5,-.45,2.05,3.1);solid(.45,3.5,2.05,3.1);
  /* 가운데 캠퍼스 모형: 2.4 x 1.3m. 원래 좌표에 K 를 곱해 줄인다 */
  const K=.62,mz=-.55,ty=.74;
  part("table-meet",0,0,mz,{size:[2.7,.73,1.5],c:0xd8c19c});solid(-1.4,1.4,mz-.8,mz+.8);
  const set=c.group(0,ty-.855*K,mz);set.scale.setScalar(K);const o0={...off,to:set};
  B(3.94,.05,2.14,ink,0,.88,0,o0);
  const landscape=c.tex(768,384,(g,W,h)=>{
    g.fillStyle=["#98bd78","#b29763","#345657"][sky];g.fillRect(0,0,W,h);
    for(const [colour,width] of [["#ece3c1",54],["#434c51",45],["#ffdf76",2.8]]){
      if(width<3)g.setLineDash([12,10]);
      g.strokeStyle=colour;g.lineWidth=width;g.beginPath();
      g.ellipse(W/2,h/2,327,136,0,0,pi*2);g.stroke();
    }
  });
  P(3.9,2.12,M(0xffffff,.72,{map:landscape}),0,.907,0,{rx:-HP,to:set});
  const pane=flat([0x416383,0xf5b064,0xffdf83][sky]),leaf=M(foliage[season]),trunk=M(0x7a5535,.8),roof=M(0x787c81,.5);
  for(let i=0;i<2;i++){
    const x=-.33+i*.63,n=3+height*2-i;
    B(.54,.138*n,.44,ivory,x,.91+n*.069,-.18,o0);
    B(.58,.036,.49,roof,x,.925+n*.138,-.18,o0);
    for(let j=0;j<n;j++)for(const s of sides)B(.475,.082,.008,pane,x,.977+j*.138,-.18+s*.222,o0);
  }
  for(const s of sides)for(let j=0;j<6;j++){
    const x=s*(.84+j%3*.2),z=(j<3?-.31:.21)+.046*(j%3);
    C(.025,.028,.22,trunk,x,1.018,z,o0);
    C(.016,.135,.304,leaf,x,1.181+.035*(j%3),z,o0);
  }
  const shuttle=c.group(0,set.position.y,mz);shuttle.scale.setScalar(K);shuttle.userData.live=true;
  const o={to:shuttle};
  B(.136,.102,.342,M(paint[bus]),0,.995,0,o);
  B(.141,.047,.324,ink,0,1.019,0,o);
  B(.133,.016,.335,ivory,0,1.054,0,o);
  B(.114,.021,.008,flat(0xfff3b4),0,.976,.173,o);
  for(const z of [-.103,.103])C(.034,.034,.153,ink,0,.94,z,{to:shuttle,rz:HP});
  // 들어왔을 때 가까운 쪽 정류장에 서 있다
  let run=false,phase=HP,stop=phase,speed=0,summary=false;
  c.anim((t,dt)=>{
    // 타원을 고른 빠르기로 돌고, 세우면 다음에 가까운 정류장을 지날 때 부드럽게 멈춘다
    const tangent=Math.hypot(1.66*Math.sin(phase),.751*Math.cos(phase));
    const target=run?1.22:Math.min(1.22,Math.sqrt(3.1*(stop-phase)));
    speed+=Math.max(-2.2*dt,Math.min(1.65*dt,target-speed));
    phase=Math.min(stop,phase+dt*speed/tangent);
    if(phase===stop)speed=0;
    shuttle.position.x=K*1.66*Math.cos(phase);shuttle.position.z=mz+K*.751*Math.sin(phase);
    shuttle.rotation.y=Math.atan2(-1.66*Math.sin(phase),.751*Math.cos(phase));
  });
  const pause=L("셔틀 정류장에 세우기","Park shuttle"),start=L("셔틀 출발","Start shuttle");
  spot({id:"model",x:0,z:1.05,r:.89,pick:[0,.95,mz,2.5,.6,1.4],n:start,fn(s){
    run=!run;s.n=run?pause:start;
    stop=run?Infinity:HP+2*pi*Math.ceil((phase-HP)/(2*pi));
    return run?L("셔틀이 출발했어요.","The shuttle is moving."):L("가까운 쪽 정류장에 멈출게요.","Stopping on the near side.");
  }});
  spot({id:"slides",x:-.6,z:-2.5,r:.77,pick:[sx,sy,f+.1,sw,sh,.15],n:L("발표 화면 전환","Switch slides"),fn(){
    summary=!summary;draw(display,plan,summary);
    return summary?L("3층 벽감 회의실에서 고른 설계예요.","Your design choices from 3F."):L("모형의 완성 모습이에요.","Here is the finished design.");
  }});
  spot({id:"board",x:1.95,z:-3.75,r:.8,pick:[2.35,1.52,f+.05,2.5,1.2,.15],n:L("노선도 지우기 / 복원","Erase or restore route"),fn(){
    notes.visible=!notes.visible;return false;
  }});
  spot({id:"seat",x:-1.95,z:.35,r:.62,n:L("모형 내려다보기","See model from above"),fn(){Rooms.setCam("seat");return false;}});
  // 천장: 매입 막대등 세 줄, 냉난방기
  for(const x of [-2.7,0,2.7])for(let i=0;i<4;i++){const z=f+1.35+i*2.25;part("light-panel",x,H,z,{size:[1.195,0,.15],c:0xffffff});c.lamp(x,H-.012,z,1.16,.12,{c:0xfffaf0});}
  for(const z of [-2.4,2.35])part("ac-cassette",1.35,H,z,{});part("smoke",-1.35,H,1.2,{});part("sprinkler",-1.35,H,-1.9,{});
  part("clock",-w+.05,2.18,-.9,{yaw:HP,c:0x26282a});part("switch",-1.95,1.2,d,{yaw:pi});part("extinguisher",-w+.18,0,d-.9,{yaw:HP});
}
})();
