/* Walkable lecture rooms, authored for the game rather than surveyed floor plans.
   Dormant until Rooms builds a selected classroom. All canvas maps are room-owned. */
(function(){
"use strict";
const W=10.8,D=12.4,H=3.95,rows=[-1.94,-.58,.78,2.14,3.5],banks=[-2.44,2.44];
const seats=[-1.05,0,1.05];
const view={id:"seat",pos:[-1.38,1.22,.98],look:[0,1.95,-6]};
const palettes=[
  [0x335668,0xf5cf9b,0x526971,"#315572"],
  [0x813f36,0xf7ce96,0x664339,"#963e32"],
  [0x325f54,0xd3ae7a,0x3c5244,"#276458"],
  [0x566587,0xf0d9ab,0x363d58,"#455573"]
];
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

function create(dong,label){
  const {L}=window.PlayKit;
  const id=String(dong||"");
  let hash=7;for(const ch of id||label||"SNU")hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
  return {n:label||L("{s}동 강의실","Bldg {s} classroom",id),icon:"📐",
    sub:L("교탁에서 슬라이드를 넘겨 보세요","Change slides at the lectern"),
    dong:id,first:true,batch:true,bounds:{x0:-W/2,x1:W/2,z0:-D/2,z1:D/2},h:H,
    spawn:{x:0,z:4.51,yaw:0,cam:0,pitch:.03},
    cams:[{...view,n:L("학생석","Student seat")},{id:"lectern",n:L("강단","Lectern"),pos:[-2.05,1.66,-4.98],look:[.35,.76,1.15]},
      {id:"window",n:L("창가","Window"),pos:[-4.92,1.88,4.93],look:[.65,1.48,-3.24]},
      {id:"slides",walk:"slides",n:L("슬라이드","Slides"),yaw:-.28,pitch:-.18},
      {id:"board",walk:"board",n:L("칠판","Board"),yaw:0,pitch:-.2},
      {id:"desk",walk:"desk",n:L("필기 노트","Notebook"),yaw:-1.25,pitch:.54}],
    build(c){build(c,id,hash,L);}};
}

function build(c,id,seed,L){
  const {TH:T,scene,box:B,panel:P,mat:M}=c;
  const theme=lectureTheme(id,L);
  const [fabric,timber,trim,accent]=palettes[seed%palettes.length];
  let state=seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const tr=t=>window.I18N?.lang==="en"?window.I18N.t(t):t;
  const paint=(g,col,x,y,w,h)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  function text(g,s,x,y,font,col){g.fillStyle=col;g.font=font;g.fillText(s,x,y);}
  function line(g,coords,col,w){
    g.beginPath();g.moveTo(...coords[0]);for(let j=1;j<coords.length;j++)g.lineTo(...coords[j]);
    g.strokeStyle=col;g.lineWidth=w;g.stroke();
  }
  function grain(g,w,h,count,max){
    for(let i=0;i<count;i++)paint(g,i%2?"#fff1":"#21160512",random()*w,random()*h,1+random()*max,.45+random());
  }
  function basic(map){return new T.MeshBasicMaterial({map,toneMapped:false});}
  function texture(w,h,f,rx,rz){const t=c.tex(w,h,f,rx,rz);t.anisotropy=c.low?2:4;return t;}
  const white=M(0xf3f2eb,.82),metal=M(0x454c50,.39,{metalness:.16}),black=M(0x1a2025,.7);
  const oak=M(timber,.55,{map:texture(512,128,(g,w,h)=>{
    paint(g,"#f9f4e6",0,0,w,h);grain(g,w,h,1500,110);
    for(let j=0;j<24;j++){const y=random()*h;line(g,[[0,y],[120,y-1],[280,y+1],[512,y]],"#694a2e22",.5);}
  })});
  const upholstery=M(fabric,.95,{map:texture(128,96,(g,w,h)=>{
    const gr=g.createRadialGradient(64,24,0,64,36,92);
    gr.addColorStop(0,"#fff");gr.addColorStop(.63,"#e8e8e8");gr.addColorStop(1,"#929292");
    paint(g,gr,0,0,w,h);
    for(let i=0;i<h;i+=2)paint(g,"#0001",0,i,w,.75);
    grain(g,w,h,2600,.7);g.setLineDash([2,1]);g.strokeStyle="#ddd8";g.lineWidth=.75;g.strokeRect(5,4,w-10,h-8);
  })}),edge=M(trim,.6),border=M(0x756554,.74);
  const strip=M(0xfff7e8,.75,{emissive:0xfff7e8,emissiveIntensity:2.8});
  const sunlit=M(0xfff0cc,.53,{map:oak.map,emissive:0xffcb85,emissiveIntensity:.42});
  const wall=M(0xffffff,.9,{map:texture(256,256,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,0,h);
    for(const [u,t] of [[0,"#bcb5a5"],[.09,"#f3ede0"],[.58,"#ebe6df"],[.87,"#d9d3c6"],[1,"#a49b8e"]])gr.addColorStop(u,t);
    paint(g,gr,0,0,w,h);grain(g,w,h,3000,1);
  })});
  const ceiling=M(0xf4f2ef,.94,{map:texture(128,128,(g,w,h)=>{
    paint(g,"#fcfbf9",0,0,w,h);paint(g,"#a39e99",0,0,w,1);paint(g,"#a39e99",0,0,1,h);
    grain(g,w,h,1700,.6);
  },16,18)});

  // The sun stripes and contact occlusion share one world-space baked floor map.
  const floor=M(0xffffff,.72,{map:texture(c.low?512:1024,c.low?512:1024,(g,w,h)=>{
    paint(g,"#a49c8e",0,0,w,h);
    const u=w/18,v=h/20;
    for(let x=0;x<18;x++)for(let y=0;y<20;y++){
      const b=179+Math.round(random()*16);
      paint(g,"rgb("+b+","+(b-4)+","+(b-10)+")",x*u,y*v,u-.6,v-.6);}
    grain(g,w,h,21000,2);
    g.save();g.scale(w/W,h/D);g.translate(W/2,D/2);
    g.save();g.transform(1,.29,0,1,0,1.5);g.shadowBlur=6;g.shadowColor="#ffeda4";
    for(let n=0;n<5;n++)for(const x of [-3.9,1.07])
      paint(g,"#ffefba59",x,-5.52+n*2.24,x<0?4.85:1.7,1.98);
    g.restore();
    function shade(x,z,a,b,alpha){
      g.save();g.translate(x,z);g.scale(a,b);
      const gr=g.createRadialGradient(0,0,0,0,0,1);
      gr.addColorStop(0,"rgba(31,23,15,"+alpha+")");gr.addColorStop(.6,"rgba(32,24,17,"+alpha*.64+")");
      gr.addColorStop(1,"rgba(30,20,12,0)");paint(g,gr,-1,-1,2,2);g.restore();
    }
    for(const x of banks)for(const z of rows){
      shade(x,z+.18,2.42,.84,.33);
      for(const j of seats)shade(x+j,z+.48,.48,.44,.33);
      for(const dx of [-1.37,0,1.37])shade(x+dx,z,.118,.4,.68);
    }
    shade(-2.18,-4.2,1.45,.77,.65);g.restore();
    for(const a of [0,1]){
      const gr=g.createLinearGradient(0,0,a?0:w,a?h:0);
      for(const [t,col] of [[0,"#2617008f"],[.06,"#21170000"],[.94,"#21170000"],[1,"#2617008f"]])gr.addColorStop(t,col);
      paint(g,gr,0,0,w,h);}
  })});
  c.shell({floor,wall,ceil:ceiling,lights:[],amb:1.65,sky:0xfff8e8,ground:0xc4b9b2});
  const daylight=new T.DirectionalLight(0xfff2d4,1.42);
  daylight.position.set(-9,7,-2.6);scene.add(daylight);
  if(!c.low){
    daylight.castShadow=true;
    const q=daylight.shadow.camera;
    Object.assign(q,{left:-8,right:8,top:7,bottom:-7,near:.1,far:22});q.updateProjectionMatrix();
    daylight.shadow.mapSize.set(1024,1024);daylight.shadow.normalBias=.028;daylight.shadow.bias=-.00035;
  }
  const fill=new T.DirectionalLight(0xd9e7ff,.65);
  fill.position.set(2,1,4);scene.add(fill);
  for(const x of [-5.36,5.36])B(.07,.13,D,border,x,.065,0);
  for(const z of [-6.16,6.16])B(W,.13,.07,border,0,.065,z);
  for(const x of [-3.55,0,3.55])for(const z of [-4.26,-1.45,1.36,4.17]){
    B(1.86,.1,.39,white,x,H-.06,z,{cast:false});B(1.76,.016,.315,strip,x,H-.117,z,{cast:false});}
  for(const z of [-2.8,2.8])for(const x of [-1.8,1.8]){
    B(.92,.04,.48,metal,x,H-.021,z,{cast:false});
    for(let j=0;j<9;j++)B(.92,.03,.031,white,x,H-.047,z+(j-4)*.053,{cast:false});
  }

  // Deep metal window reveals, fixed mullions and a continuous hillside panorama.
  const landscape=basic(texture(c.low?512:1024,256,(g,w,h)=>{
    g.scale(w/1024,1);
    const gr=g.createLinearGradient(0,0,0,h);
    gr.addColorStop(0,"#82b6e3");gr.addColorStop(.51,"#e6f2f1");gr.addColorStop(1,"#dbe1b4");
    paint(g,gr,0,0,1024,h);
    for(let k=0;k<3;k++){
      const col=["#9cb1b1","#849e8b","#617d62"][k];
      for(let i=0;i<1024;i++){
        const y=84+29*k+18*Math.sin(.017*i+k)+14*Math.cos(.037*i+seed)+3*random()+2*Math.sin(.17*i);
        paint(g,col,i,y,1,200);}
    }
    for(let b=0;b<9;b++){
      const x=b*136-40,y=128+random()*62;
      paint(g,"#c7c4ac",x,y,112,142);paint(g,"#eff0df",x-2,y,116,4);
      for(let i=0;i<11;i++)for(let j=0;j<6;j++)paint(g,random()<.2?"#94aaa9":"#798d94",x+4+i*9.6,y+9+j*17,7,11);
    }
    for(let i=0;i<3500;i++){
      const x=random()*1024,y=202+72*random()+18*Math.sin(x*.025);
      g.beginPath();g.arc(x,y,2+random()*11,0,Math.PI*2);
      g.fillStyle=["#617e50","#819451","#95a853","#67864a","#789748"][i%5];g.fill();}
    paint(g,"#fffbeb30",0,0,1024,h);
  }));
  const win={ry:Math.PI/2};
  P(11.2,2.51,landscape,-5.37,2.09,0,win);
  for(let j=-5;j<=5;j++)B(.19,2.55,j%2?.13:.065,metal,-5.28,2.09,j*1.12);
  for(const y of [.85,2.64,3.33])B(.19,.075,11.25,metal,-5.28,y,0);
  B(.36,.12,11.5,oak,-5.19,.78,0);B(.32,.19,11.47,white,-5.19,3.49,0);
  for(let j=-2;j<=2;j++){
    const drop=.2+random()*.51;
    B(.03,drop,2.2,white,-5.09,3.43-drop/2,j*2.24);
    B(.065,.036,2.2,border,-5.09,3.43-drop,j*2.24);
  }
  c.solid(-5.4,-5.09,-5.73,5.73);

  // Front, rear and side walls, exit and corridor glazing.
  const slat=M(0xffffff,.86,{map:texture(192,256,(g,w,h)=>{
    paint(g,"#72503b",0,0,w,h);
    for(let i=0;i<16;i++)paint(g,i%3?"#ba8656":"#ca935f",i*12+1,0,10,h);
    grain(g,w,h,5500,.8);
  },6,1)});
  P(10.78,3.78,slat,0,2.02,-6.16);
  const exitSign=basic(texture(256,80,(g,w,h)=>{
    paint(g,"#147250",0,0,w,h);text(g,tr(L("출구","EXIT")),16,55,"bold 44px sans-serif","#fff");
    line(g,[[160,39],[224,39]],"#f8fff8",8);line(g,[[201,17],[224,39],[201,61]],"#f8fff8",8);
  }));
  const doorGlass=basic(texture(64,256,(g,w,h)=>{
    const gr=g.createLinearGradient(0,0,48,246);
    gr.addColorStop(0,"#cadbdb");gr.addColorStop(.4,"#8dacae");gr.addColorStop(1,"#677775");
    paint(g,gr,0,0,w,h);paint(g,"#fff8",0,22,64,12);paint(g,"#eef6e944",0,140,64,28);
  }));
  function door(x,z,ry,name){
    const to=c.group(x,0,z,ry);
    B(1.56,2.49,.12,metal,0,1.245,-.06,{to});
    for(const side of [-1,1]){
      B(.71,2.41,.065,oak,side*.37,1.205,.03,{to});
      B(.25,.98,.028,edge,side*.37,1.67,.07,{to});
      P(.22,.948,doorGlass,side*.37,1.67,.09,{to});
      for(const y of [.88,1.16])B(.026,.027,.068,metal,side*.093,y,.10,{to});
      B(.035,.36,.036,metal,side*.093,1.02,.145,{to});
      B(.69,.155,.024,border,side*.37,.101,.065,{to});
    }
    B(.55,.21,.09,metal,0,2.685,0,{to});
    P(.51,.17,exitSign,0,2.685,.05,{to});
    c.spot({id:name,x,z,r:.55,n:L("밖으로 나가기","Go outside"),fn:()=>{window.Rooms.close();return false;}});
  }
  for(const z of [-4.69,4.69]){door(5.23,z,-Math.PI/2,z<0?"front-door":"side-door");c.solid(5.05,5.4,z-.79,z+.79);}
  for(let j=-2;j<=2;j++){
    B(.1,1.78,1.32,edge,5.337,1.74,j*1.39);
    B(.08,.08,1.32,oak,5.25,.85,j*1.39);
  }
  B(10.67,.97,.1,oak,0,.53,6.09);
  for(let i=-3;i<=3;i++)if(i)B(1.23,1.92,.105,edge,i*1.44,2.31,6.095);
  door(0,6,Math.PI,"exit");c.solid(-.79,.79,5.82,6.2);
  // A small series of screen-printed wave studies on the acoustic panels.
  for(let j=-1;j<=1;j++){
    const print=basic(texture(192,256,(g,w,h)=>{
      const col=["#ffcc82","#6fd4bb","#ffa786"][j+1];
      paint(g,"#ebdfca",0,0,w,h);paint(g,"#143045",6,6,180,244);
      text(g,"SNU     /     "+id,18,32,"bold 13px monospace","#f1efdf");
      if(theme)illustrate(g,theme,j+1,18,51,156,133);
      else for(let k=0;k<33;k++){
        const points=Array.from({length:68},(_,i)=>[19+i*2.3,76+2.85*k+Math.sin(.1*i)*23*Math.cos(.08*k+.1*i*(2+j))]);
        line(g,points,col,1.06);
      }
      text(g,(theme?.motif||"WAVES")+"   0"+(j+2),17,220,"bold 24px sans-serif","#f1efdf");
      paint(g,col,18,228,154,3);
    }));
    P(.77,1.03,print,5.275,1.78,j*1.39,{ry:-Math.PI/2});
    P(.77,1.03,print,2.88*j+(j===0?1.44:0),2.26,6.025,{ry:Math.PI});
  }
  const clockFace=basic(texture(128,128,(g,w,h)=>{
    g.translate(64,64);
    for(let i=0;i<60;i++){
      g.rotate(Math.PI/30);paint(g,"#1f3447",-1,-61,2,i%5?4:11);
    }
    text(g,"SNU",-12,-22,"bold 12px sans-serif",accent);
  }));
  const clock=c.group(5.3,3.018,0,-Math.PI/2);
  c.cyl(.305,.305,.08,metal,0,0,0,{to:clock,seg:32,rx:Math.PI/2});
  c.cyl(.276,.276,.05,white,0,0,.03,{to:clock,seg:32,rx:Math.PI/2});
  clockFace.transparent=true;
  P(.548,.548,clockFace,0,0,.059,{to:clock});
  const hands=[0,1].map(i=>{
    const pivot=c.group(0,0,.07+.02*i,0,clock);pivot.userData.live=true;
    B(.018,.145+.07*i,.01,i?edge:black,0,.07+.035*i,0,{to:pivot});
    return pivot;
  });
  c.anim(()=>{
    const h=window.__g?.hourOf?.()??10.12;
    hands[0].rotation.z=-h*Math.PI/6;hands[1].rotation.z=-h*Math.PI*2;
  });

  const leftBoard=texture(512,256,drawBoard),boardTex=texture(512,256,drawPeriod);
  function themeBoard(g,i){
    text(g,theme.motif+"   /   0"+(i+1),28,42,"bold 21px monospace","#fae296");
    text(g,tr(theme.titles[i]),28,85,"bold 27px sans-serif","#fffbdc");
    illustrate(g,theme,i,28,98,456,140);
  }
  function drawPeriod(g,w,h){
    paint(g,"#164138",0,0,w,h);grain(g,w,h,4300,52);
    if(theme)return themeBoard(g,1);
    text(g,"PERIOD  /  02",32,46,"bold 22px monospace","#e7ebaa");
    text(g,"f = 1 / T       v = f λ",32,100,"italic 34px serif","#e8ece6");
    line(g,[[44,182],[474,182]],"#e7e8d9",1.25);
    line(g,[[44,232],[44,125]],"#e7e8d9",1.25);
    for(let j=0;j<180;j++){
      const p=i=>[44+i*2.33,182-34*Math.sin(i*Math.PI/50)];
      line(g,[p(j),p(j+1)],"#e7edce",2+random());
    }
    line(g,[[44,152],[44,130],[277,130],[277,152]],"#f8d898",2);
    text(g,"T",156,155,"italic 23px serif","#f8d898");
  }
  function drawBoard(g,w,h){
    paint(g,"#164138",0,0,w,h);grain(g,w,h,4300,52);
    if(theme)return themeBoard(g,0);
    text(g,"WAVE  /  01",32,46,"bold 22px monospace","#e7ebaa");
    text(g,"y = A sin (kx − ωt)",32,100,"italic 34px serif","#e8ece6");
    line(g,[[32,189],[476,189]],"#d5e6c3",1.5);
    for(let j=0;j<180;j++){
      const p=i=>[32+i*2.45,189-34*Math.sin(i*.093)];
      line(g,[p(j),p(j+1)],"#e7edce",2+random());
    }
  }
  for(const x of [-3.71,3.71]){
    const board=M(0xffffff,.96,{map:x<0?leftBoard:boardTex});
    B(2.46,1.6,.1,metal,x,1.93,-6.04);P(2.37,1.49,board,x,1.93,-5.983);
    B(2.46,.044,.14,white,x,1.13,-5.935);
    for(let j=0;j<3;j++)B(.083,.022,.022,white,x+j*.16,1.164,-5.922);
    B(.2,.065,.13,border,x-.48,1.185,-5.918);
    B(.32,.48,.3,black,x,3.36,-5.964);
    for(let j=-2;j<=2;j++)B(.25,.018,.03,metal,x,3.36+j*.063,-5.81);
  }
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
      const a=Math.PI*i/80;
      return [80+i*2.5,310-(sum?47*(Math.sin(a)+Math.sin(a*2)):72*Math.sin(a*frequency))];
    }),col,6);
    if(page!==2)wave(1,accent,false);if(page===1)wave(2,"#de7a35",false);
    if(page===2)wave(1,"#dc6540",true);
    text(g,["y = A sin (kx − ωt)","v = f λ","y = y₁ + y₂"][page],80,492,"italic 32px serif","#163f61");
    g.restore();
  }
  const screenMap=texture(c.low?512:960,c.low?288:540,slide);
  const projection=basic(screenMap);
  B(4.67,2.65,.11,black,0,2.14,-5.923);P(4.55,2.55,projection,0,2.14,-5.865);
  B(4.88,.125,.23,white,0,3.53,-5.89);
  B(.49,.21,.38,white,0,3.46,-.42);
  B(.063,.39,.063,metal,0,3.72,-.42);
  B(.104,.094,.05,strip,.11,3.462,-.626);
  // Lectern and console share a live texture.
  B(1.12,.96,.61,oak,-2.19,.48,-4.14);
  B(1.02,.82,.05,edge,-2.19,.485,-3.81);
  B(1.25,.06,.78,metal,-2.19,.99,-4.14);
  B(.14,.24,.065,black,-2.15,1.13,-4.057);
  B(.58,.34,.055,black,-2.15,1.31,-4.12);
  P(.54,.303,projection,-2.15,1.31,-4.152,{ry:Math.PI});
  B(.39,.02,.13,black,-2.15,1.03,-4.405);
  c.cyl(.013,.013,.31,black,-2.67,1.166,-4.27,{rx:.42});
  c.cyl(.024,.028,.12,metal,-2.67,1.306,-4.34,{rx:1.13});
  c.solid(-2.82,-1.56,-4.53,-3.75);
  c.solid(-3.69,-3.29,-5.22,-4.82);
  c.host({key:"lecturer",role:"prof",top:"#394561",x:-3.49,z:-5.02,dir:.35,
    name:L("교수님께 질문하기","Ask the professor"),
    lines:theme?[theme.question,theme.note]:[L("파도가 더 자주 오는데 속력은 같다면, 마루 사이 거리는 어떻게 될까요?","If waves arrive more often at the same speed, what happens to the distance between crests?"),
      L("파장이 짧아지죠. 교탁에서 다음 화면을 넘겨 확인해 보세요.","Their wavelength gets shorter. Try the next slide at the lectern.")]});
  c.spot({id:"slides",x:-.87,z:-2.95,r:1.02,pick:[0,2.14,-5.88,4.55,2.55,.13],n:L("다음 슬라이드","Next slide"),fn(){
    page=(page+1)%3;
    const t=screenMap.image;slide(t.getContext("2d"),t.width,t.height);screenMap.needsUpdate=true;
    return tr(titles[page])+"   "+(page+1)+" / 3";
  }});
  let hasInk=true;
  c.spot({id:"board",x:3.7,z:-4.22,r:.98,pick:[3.71,1.93,-6,2.37,1.49,.12],n:L("칠판 지우기 / 복원","Erase or restore the board"),fn(){
    const canvas=boardTex.image,g=canvas.getContext("2d");
    if(!hasInk)drawPeriod(g,canvas.width,canvas.height);
    else paint(g,"#164138",0,0,canvas.width,canvas.height);
    hasInk=!hasInk;boardTex.needsUpdate=true;
    return hasInk?L("칠판에 필기를 복원했어요.","The notes are back on the board."):L("칠판이 깨끗해졌다.","The board is clean.");
  }});

  // Rows are separated into two banks. Leave both side aisles and a clear central path.
  const paper=M(0xfff9ee,.87),ink=M(0x354a58,.56),red=M(0xbf4c32,.75);
  const notebook=basic(texture(128,128,(g,w,h)=>{
    paint(g,"#fffcf4",0,0,w,h);
    for(let j=10;j<h;j+=8){paint(g,"#acc9dc",0,j,w,1);paint(g,"#33465d",12,j-4,18+random()*78,1);}
  }));
  for(const x of banks)for(const z of rows){
    const light=x<0&&(z<2||seed%2);
    B(3.15,.061,.58,light?sunlit:oak,x,.735,z);
    B(3.11,.24,.045,edge,x,.54,z-.237);
    B(3.07,.033,.39,metal,x,.554,z);
    for(const dx of [-1.37,0,1.37]){
      B(.076,.708,.091,metal,x+dx,.354,z);
      B(.087,.045,.49,metal,x+dx,.03,z);
    }
    for(const dx of seats){
      const u=x+dx,v=z+.485;
      B(.446,.067,.42,upholstery,u,.441,v);
      B(.45,.27,.066,upholstery,u,.79,v+.2,{rx:.135});
      B(.412,.036,.365,edge,u,.399,v);
      B(.391,.036,.038,edge,u,.664,v+.15);
      for(const sign of [-1,1]){
        B(.029,.737,.031,metal,u+.186*sign,.395,v+.162,{rx:.065});
        B(.029,.437,.031,metal,u+.186*sign,.229,v-.163,{rx:.075});
      }
      if((dx<0&&x>0&&z===rows[3])||random()<.31){
        const ry=(random()-.5)*.45;
        B(.226,.022,.281,ink,u,.779,z,{ry});P(.213,.266,notebook,u,.792,z,{rx:-Math.PI/2,rz:ry});
        B(.011,.012,.15,red,u+.16,.772,z,{ry:-.16});
      }else if(random()<.22){
        c.cyl(.044,.034,.142,paper,u+.3,.84,z);
        c.cyl(.047,.047,.014,black,u+.3,.917,z);
      }
    }
    c.solid(x-1.58,x+1.58,z-.29,z+.72);
  }
  c.spot({id:"seat",x:-.82,z:1.01,r:.77,n:L("학생석에서 보기","View from the seat"),fn(){
    window.Rooms?.setCam("seat");return false;
  }});
  c.spot({id:"desk",x:.36,z:2.54,r:.76,pick:[1.39,.79,2.14,.39,.08,.42],n:L("필기 노트 읽기","Read a notebook"),d:theme?.note||L("같은 속력으로 가는 파동은 주파수가 두 배가 되면 파장이 절반이 된다.","At a fixed speed, doubling the frequency halves the wavelength.")});
}
window.LectureRoom={create};
})();
