/* Bldg 49. The B1 atrium with the media wall and exhibition rooms 215 and 215-1 on 2F.
   Sources: www.sowayo.kr/snu-building49-remodeling (photo of the present atrium, existing and planned plans, sections),
   design.snu.ac.kr exhibition photos (2016 graduate show, gallery interior), the design major's 2025 student guide (media wall, 215, 215-1).
   Atrium, from the photo and plans: white walls with square openings, skylight between white beams 0.8 m deep, a steel framed glazed end,
   a semicircular stair landing with five line stainless rails, dark stone treads, grey mottled tile, frosted half globe wall lamps,
   columns and a corridor on the south side, about 4.5 m to 1F and 3.6 m per floor above.
   Gallery, from the photos: low white ceiling, black tracks and spots, white partitions, a dark wood end wall, narrow windows with navy blinds.
   Estimated: size of the media wall, exact stair runs, room 215 plan. The building is being remodelled (design chosen in 2024).
   The printing activity, the folding display and the artwork are original. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-design"])return;
const {L}=PlayKit,pi=Math.PI,off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const lobby=L("지하 1층 미디어월","B1 Media Wall"),gallery=L("2층 215호 전시실","2F Gallery 215");
const exit=L("출구","Exit"),press=L("포스터 찍기","Print poster"),frame=L("215-1호 전시","Gallery 215-1");
const titles=[L("관악산의 아침","Morning on Gwanak"),L("자하연의 물결","Ripples on Jahayeon"),L("천문대의 밤","Observatory at Night")];
const inks=[L("주홍과 남색","Vermilion and navy"),L("노랑과 청록","Yellow and teal"),L("분홍과 보라","Pink and violet")];
const colors=[["#fc502e","#102b50"],["#ffb600","#00514f"],["#fa649c","#351c67"]];
const label=a=>(a.no?"#"+a.no:tr(L("견본","Sample")))+"   "+tr(titles[a.scene])+"   /   "+tr(inks[a.ink]);

// Original two-ink prints. Both floors use these same instructions, passing
// just the three integers per edition across the elevator.
function poster(g,a){
  const [warm,cool]=colors[a.ink],paper="#ffefd2";
  g.fillStyle=paper;g.fillRect(0,0,800,500);
  function disc(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,pi*2);g.fill();
  }
  function ridge(y,h,color,phase){
    g.fillStyle=color;g.beginPath();g.moveTo(0,500);
    for(let x=0;x<=800;x+=4){
      const f=x*.014+phase;
      g.lineTo(x,y+h*(.64*Math.cos(.54*f)+.24*Math.cos(1.85*f)+.09*Math.sin(5*f)+.05*Math.sin(16*f)));
    }
    g.lineTo(800,500);g.fill();
  }
  if(a.scene===0){
    disc(525,194,151,warm);
    for(let j=0;j<14;j++){g.fillStyle=paper;g.fillRect(354,200+j*10,338,1+j*.44);}
    ridge(294,106,cool,.86);
    ridge(389,76,paper,3.4);
    ridge(408,72,warm,3.6);
    for(let i=0;i<71;i++){
      const x=i*11+15,y=380+Math.sin(x*.014)*49+Math.sin(x*.08)*15;
      g.fillStyle=cool;g.beginPath();g.moveTo(x,y);g.lineTo(x-22,500);g.lineTo(x+22,500);g.fill();
    }
  }else if(a.scene===1){
    disc(394,236,190,warm);ridge(222,57,cool,2.1);
    for(let j=-9;j<=9;j++){
      g.strokeStyle=paper;g.lineWidth=5;g.beginPath();g.moveTo(400,310);
      g.quadraticCurveTo(400+j*10,-134+33*Math.abs(j),400+j*22,310);g.stroke();
    }
    for(let i=0;i<18;i++){
      g.fillStyle=i%4?paper:warm;
      g.fillRect(0,302+i*11,800,2+.23*i);
      g.fillStyle=warm;g.fillRect(270+Math.sin(i*4)*32+i*5,306+i*11,264-i*11,6);
    }
  }else{
    g.fillStyle=cool;g.fillRect(0,0,800,500);
    for(let j=0;j<105;j++)disc((j*371)%800,(j*j*59)%311,1+j%4,paper);
    disc(575,140,87,warm);disc(547,112,75,cool);
    disc(333,352,174,paper);disc(333,352,128,warm);
    g.fillStyle=cool;g.fillRect(313,174,39,187);
    g.fillStyle=paper;g.fillRect(134,349,398,151);
    for(let i=0;i<11;i++){g.fillStyle=cool;g.fillRect(157+i*33,387,18,113);}
    ridge(470,86,warm,1.4);
  }
  g.fillStyle=paper;g.fillRect(0,0,800,14);g.fillRect(0,486,800,14);
  g.fillRect(0,0,14,500);g.fillRect(786,0,14,500);
  g.fillStyle=cool;g.fillRect(30,31,116,57);
  g.fillStyle=paper;g.textAlign="center";g.font="bold 34px monospace";g.fillText("49/"+(a.scene+1),88,72);
}
function paint(map,a){poster(map.image.getContext("2d"),a);map.needsUpdate=true;}

for(const upper of [false,true]){
  const id=upper?"gw-printroom":"gw-design",lift=upper?lobby:gallery;
  const cam=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
  const guides=upper?[
    cam("motif",L("도안","Motif"),-.26,.02),cam("ink",L("잉크","Ink"),.26,.02),
    cam("print",press,0,.42),cam("frame",frame,0,-.02)
  ]:[
    cam("wall",L("미디어월","Media wall"),0,-.09),
    cam("left",L("왼쪽 시점","Left view"),-.785,-.09),cam("right",L("오른쪽 시점","Right view"),.785,-.09)
  ];
  if(!upper)for(const guide of guides)guide.focus={x:0,y:2.37,z:-6.03};
  const Z1=upper?6.6:8.4,DZ=Z1-1.62,LX=upper?5.4:.2,EX=upper?0:-2.9;
  Rooms.register(id,{
    n:upper?gallery:lobby,dong:"49",floor:upper?2:-1,icon:"🎨",batch:true,first:true,
    kits:upper?["in-art-show","indoor-fix","indoor-door","indoor"]:["in-art-show","indoor-fix","indoor-door"],
    sub:upper?L("도안과 잉크를 고르고 215호에서 인쇄하세요","Pick a motif and ink, then print in 215"):
      L("화면을 접고 양옆으로 걸어 두 작품을 찾아보세요","Fold the screen and walk sideways to reveal both prints"),
    h:upper?2.9:16,far:120,bright:upper?1:1.12,bounds:upper?{x0:-7,x1:7,z0:-6.6,z1:6.6}:{x0:-7.2,x1:4.6,z0:-6.6,z1:8.4},
    spawn:upper?{x:1.5,z:4.69,cam:.28,pitch:.04}:{x:-1.3,z:6.3,cam:-.10,pitch:-.12},
    liftSpawn:upper?{x:3.65,z:4.88,cam:.60,pitch:.03}:{x:-.3,z:6.0,cam:-.02,pitch:-.12},
    cams:[...guides,cam("lift",lift,pi,-.08),cam("exit",exit,pi,-.08)],
    *build(c){
      const {TH:T,mat:M,solid,spot,visitData:d,part}=c,A=window.ArtRooms(c);
      d.draft??={scene:2,ink:2};
      d.editions??=[{scene:0,ink:0,no:0},{scene:1,ink:1,no:0}];
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const kit={...c,A,d,flat,upper,black:M(0x1a1c1f,.55),white:c.surf("paint",{c:0xe9ebe9}),put:(id,x,y,z,o={})=>part(id,x,y,z,{age:.05,...o}),
        // a small print from the same instructions, drawn into the sheet of signs
        print:(a,x,y,z,w,o={})=>A.sign([],x,y,z,w,w*.625,{...o,draw(g,u,v,p,q){g.save();g.translate(u,v);g.scale(p/800,q/500);poster(g,a);g.restore();}})};
      if(upper){yield* room215(kit);workshop(kit);}else{yield* atrium(kit);screen(kit);}
      yield;
      A.lift(LX,Z1,pi,lift,upper?"2F":"B1");solid(LX-.75,LX+.95,Z1-.3,Z1);
      A.door(EX,Z1-.06,pi,exit);solid(EX-1.05,EX+1.05,Z1-.3,Z1);
      for(const x of [EX,LX])spot({id:x===LX?"lift":"exit",n:x===LX?lift:exit,x,z:DZ,r:.57,pick:[x,1.15,Z1-.08,1.9,2.3,.3],fn(){
        if(x===LX)IndoorAccess.goFloor(id,upper?"gw-design":"gw-printroom");else Rooms.close();
        return false;
      }});
      const nx=upper?-2.37:-3.2,nz=upper?1.9:1.5;
      solid(nx-.25,nx+.25,nz-.25,nz+.25);
      c.host({key:id,role:"student",x:nx,z:nz,dir:.92,top:upper?"#ac4c38":"#287c83",
        name:L("전시 안내","Ask the exhibitor"),
        lines:upper?[L("가운데 작업대에서 도안과 잉크를 바꾼 뒤 왼쪽 문으로 들어가세요.","Choose a motif and ink at the middle desk, then take the left door."),
          L("찍은 포스터는 옆방과 지하 미디어월에 걸려요.","Your print goes up next door and on the basement media wall.")]:
          [L("화면을 접으면 왼쪽에 최신작, 오른쪽에 그전 작품이 보여요.","Fold the display. The latest print appears on the left, the previous one on the right."),
          L("엘리베이터를 타고 215호에서 직접 한 장 찍어 보세요.","Take the lift to 215 to make your own print.")]});
      yield* A.done();
    }
  });
}

/* B1 atrium. Facing the media wall (west, -z): stairs along the north wall on the right, columns and corridor on the left. */
function* atrium(c){
  const {A,box:B,cyl:C,surf,put,solid,white,black,mat:M,flat}=c,X0=-7.2,X1=4.6,Z0=-6.6,Z1=8.4,H=16,F=[0,4.5,8.1,11.7],S=-4.6,len=Z1-Z0,mz=(Z0+Z1)/2;
  const tile=surf("porcelain",{c:0x9f9a8f}),stone=surf("granite",{c:0x4b4d4f}),grid=M(0x8d9395,.45,{metalness:.35}),day=A.out(flat(0xf4f8fa)),room=flat(0xfff2dc),soft=surf("paint",{c:0xf1f1ee});
  A.quads([[X0,X1,Z0,Z1]],tile,{floor:true});
  // North wall (x = 4.6) with room windows, east wall with the lift, corridor back wall
  const zw=[-4.2,-.4,3.4,7.0];for(let k=0;k<4;k++){const y0=F[k],y1=k<3?F[k+1]:H;
    if(!k){B(.24,y1,len,white,X1+.12,y1/2,mz);continue;}
    B(.24,.95,len,white,X1+.12,y0+.475,mz);B(.24,y1-y0-2.75,len,white,X1+.12,(y1+y0+2.75)/2,mz);let a=Z0;for(const z of [...zw,null]){const b=z==null?Z1:z-1.05;if(b>a)B(.24,1.8,b-a,white,X1+.12,y0+1.85,(a+b)/2);if(z!=null){B(.02,1.8,2.1,room,X1+.22,y0+1.85,z,off);for(const q of [-1,0,1])B(.06,1.8,.05,grid,X1+.14,y0+1.85,z+q*1.02,off);B(.06,.05,2.1,grid,X1+.14,y0+1.30,z,off);a=z+1.05;}}}
  B(X1-X0,H,.24,white,(X0+X1)/2,H/2,Z1+.12);B(.2,H,len,soft,X0-.1,H/2,mz);yield;
  // South side: four columns, slabs, square openings, rails, corridor lights and doors
  const cols=[-4.6,-.6,3.4,7.4];for(const z of cols){B(.5,H-.9,.5,white,S,(H-.9)/2,z);c.solid(S-.25,S+.25,z-.25,z+.25);}
  for(let k=1;k<4;k++){const y=F[k];B(-S+X0<0?S-X0+.25:2.8,.36,len,white,(X0+S+.25)/2,y-.18,mz,off);B(.02,.05,len,stone,S+.26,y-.02,mz,off);A.quads([[X0,S+.25,Z0,Z1,y+.004]],tile);
    B(.5,.62,len,white,S,y+3.6-.36-.31>H-.9?y+3.1:y+2.93,mz,off);
    let a=Z0;for(const z of [...cols,Z1+.25]){const b=z-.25,l=b-a;if(l>.4){const n=Math.max(1,Math.round(l/1.8));for(let i=0;i<n;i++)put("rail-bar",S+.12,y,a+l*(i+.5)/n,{yaw:pi/2,size:[l/n,1,1]});}a=z+.25;}}
  for(let k=0;k<4;k++){const y=F[k],top=k<3?F[k+1]-.36:H-1;for(let i=0;i<4;i++){const z=-4.8+3.75*i;put("light-line",-5.9,top,z,{yaw:pi/2,size:[1.2,1,1],c:0xffffff});if(!i)A.strip(-5.9,top-.07,mz,.06,12.5,2.5,{c:0xfffaf0,i:1.8,down:1});if(i%2===0)put("door-wood",X0,y,z+1.2,{yaw:pi/2,c:k%2?0x8b9194:0xd9cfbd});}}
  yield;
  // Glazed west end above the media wall: close steel transoms, one heavy column
  B(X1-X0+.3,4.55,.24,white,(X0+X1)/2,2.275,Z0-.12);B(X1-X0+.3,.5,.3,white,(X0+X1)/2,4.6,Z0-.05,off);
  A.sky(-1.3,9,Z0-4,40,30,0,0);A.woods([-14,12,-2,6.6,Z0-8,Z0-4.6],90,3.2,{seed:49});
  for(let x=S;x<=X1+.01;x+=1.15)B(.06,H-5.2,.10,grid,x,(H+3.8)/2,Z0-.05,off);for(let y=5.2;y<H-.9;y+=.62)B(X1-S,.045,.07,grid,(S+X1)/2,y,Z0-.05,off);C(.14,.14,H-5.2,white,0,(H+3.8)/2,Z0+.18,{seg:18});
  const frost=c.panel(X1-S,3.2,surf("glass-frost",{c:0xe6eeee,a:.80}),(S+X1)/2,6.4,Z0-.10);frost.userData.noBake=true;A.glaze((S+X1)/2,9.6,Z0,X1-S-.2,9.6,4,{ry:0,sky:1});
  B(S-X0,H-4.8,.24,white,(X0+S)/2,(H+4.8)/2,Z0-.12);
  // Skylight: seven bays between white beams
  for(let i=0;i<=7;i++){const z=Z0+.25+i*(len-.5)/7;B(X1-X0,.8,.34,white,(X0+X1)/2,H-.4,z);if(i<7){const w=(len-.5)/7,z2=z+w/2;B(X1-S,.02,w-.34,day,(S+X1)/2,H+.08,z2,off);for(const x of [-2.4,0,2.4])B(.05,.10,w-.34,grid,x,H-.02,z2,off);A.strip((S+X1)/2,H-.1,z2,X1-S-.3,w-.5,2.4,{c:0xfff8ee,i:1.6,down:1});for(const x of [-2.6,1.9]){C(.07,.07,.22,soft,x,H-.91,z,{seg:14,cast:false});}}}for(const x of [-2.6,1.9])A.strip(x,H-1.05,mz,.06,14,3.5,{c:0xfff0d8,i:1,down:1});
  B(S-X0+.3,.2,len,white,(X0+S)/2,H-.9,mz,off);for(const x of [X0,X1])B(.3,.9,len,white,x+(x<0?-.1:.12),H-.35,mz,off);yield;
  // Stairs along the north wall: flight, half round landing, flight, repeated on each floor
  const W=3.9;for(let k=0;k<3;k++){const y=F[k],rise=(F[k+1]-y)/2,e=rise/1.8;put("flight-49",W,y,-.5,{yaw:-pi/2,size:[.85,e,1]});put("landing-49",X1,y+rise,3.87,{yaw:-pi/2});put("flight-49",W,y+rise,5.62,{yaw:-pi/2,size:[.85,e,1]});put("door-wood",W,F[k+1],Z1,{yaw:pi,c:0x8b9194});}
  for(let k=1;k<4;k++){const y=F[k];B(1.42,.30,-.5-Z0,white,W,y-.15,(Z0-.5)/2,off);A.quads([[3.19,X1,Z0,-.5,y+.004]],tile);for(let i=0;i<3;i++)put("rail-bar",3.24,y,Z0+1.02+2.03*i,{yaw:pi/2,size:[2.03,1,1]});}
  solid(3.05,X1,-.75,8.4);solid(2.72,3.2,2.3,5.5);
  for(const z of [-3.6,-1.6]){put("lamp-half",X1,2.25,z,{yaw:-pi/2});c.lamp(X1-.14,2.25,z,.2,.2,{ry:-pi/2,c:0xfff0dc,i:1,down:0});}for(const z of cols){put("lamp-half",S+.25,2.25,z,{yaw:pi/2});c.lamp(S+.39,2.25,z,.2,.2,{ry:pi/2,c:0xfff0dc,i:1,down:0});}for(const x of [-1.4,1.7])put("lamp-half",x,2.55,Z1,{yaw:pi});
  // Corridor wall: a row of prints, floor plan
  [[0,1],[2,0],[1,2]].forEach(([scene,ink],i)=>c.print({scene,ink},X0+.012,1.6,-3.0+3.75*i,1.1,{ry:pi/2}));
  A.sign([{t:"49",s:1.4},{t:lobby,s:.7},{t:L("3층  디자인 스튜디오","3F  Design studios"),s:.5,b:500},{t:L("2층  215호, 215-1호 전시실","2F  Galleries 215, 215-1"),s:.5,b:500},{t:L("1층  현관","1F  Entrance"),s:.5,b:500}],1.75,1.55,Z1-.012,.86,1.1,{ry:pi,bg:"#f6f6f3",fg:"#26282a"});
  put("extinguisher",-4.35,0,Z1-.2,{yaw:pi});
}

/* Rooms 215 and 215-1: low white ceiling, black tracks, white partitions, dark wood end wall, narrow windows. */
function* room215(c){
  const {A,box:B,surf,put,solid,white,black,mat:M,flat}=c,X=7,Z0=-6.6,Z1=6.6,H=2.9;
  A.quads([[-X,X,Z0,Z1]],surf("deco-oak",{c:0xb8a48d,tint:true}),{floor:true});
  const ceil=surf("paint",{c:0xf0f0ec});B(2*X+.4,.1,Z1-Z0+.4,ceil,0,H+.05,0,off);
  B(2*X+.4,H,.2,surf("wood-panel",{c:0x5a4638}),0,H/2,Z0-.1);B(2*X+.4,H,.2,white,0,H/2,Z1+.1);B(.2,H,Z1-Z0,white,-X-.1,H/2,0);
  // Narrow windows with navy roller blinds on the right
  const zs=[-4.9,-3.1,1.9,3.7],w=.62,y0=.55,y1=2.45;let a=Z0;for(const z of [...zs,null]){const b=z==null?Z1:z-w/2;B(.24,H,b-a,white,X+.12,H/2,(a+b)/2);if(z!=null){B(.24,y0,w,white,X+.12,y0/2,z);B(.24,H-y1,w,white,X+.12,(H+y1)/2,z);B(.28,.03,w+.04,white,X+.11,y0+.015,z,off);a=z+w/2;
    put("win-fix",X+.14,y0,z,{yaw:-pi/2,size:[w,y1-y0,1],c:0x2f3235});const h=[.75,1.25,.6,1.05][zs.indexOf(z)];put("blind-roll",X+.02,y1-h,z,{yaw:-pi/2,size:[w-.04,h,1],c:0x22345c});c.window(X+.08,(y0+y1-h)/2,z,w-.08,y1-h-y0,{ry:-pi/2,sky:1});}}
  A.sky(42,5,0,90,36,-pi/2,13);A.woods([X+3.6,X+7,-6,1.2,-9,9],90,2.6,{seed:215,ry:-pi/2});yield;
  // Ceiling: cassettes, diffusers, downlights, black tracks with black spots, a projector
  for(const [x,z] of [[-3.6,3.4],[3.6,3.4],[3.6,-3.6],[-3.6,-2.6]])put("ac-cassette",x,H,z);for(const [x,z] of [[0,5.2],[-6,1.4],[6,1.4],[-1.4,-5.4],[1.4,-5.4]])put("speaker-ceil",x,H,z,{s:1.7});
  for(const x of [-5.6,-1.9,1.9,5.6])for(const z of [-5.4,-2.0,2.2,5.6]){put("downlight",x,H,z,{c:0xfff3de});c.lamp(x,H-.012,z,.12,.12,{c:0xfffaf2,i:5,down:1});}
  const track=(x,z,l,along)=>B(along?.035:l,.028,along?l:.035,black,x,H-.014,z,off),aim=(x,z,yaw)=>{put("track-spot",x,H-.028,z,{yaw,c:0x1c1d1f});c.lamp(x+.10*Math.sin(yaw),H-.2,z+.10*Math.cos(yaw),.07,.07,{c:0xfff8ec,i:9,down:1});};
  track(0,2.2,4.6);for(const x of [-1.6,-.5,.5,1.6])aim(x,2.2,pi);track(3.76,-4.4,4.4);for(const x of [2.3,3.3,4.3,5.3])aim(x,-4.4,pi);track(-3.76,-3.3,4.4);for(const x of [-5.4,-3.9,-2.4])aim(x,-3.3,pi);track(-5.5,2.6,5.4,true);for(const z of [.8,2.4,4.0])aim(-5.5,z,-pi/2);
  put("projector",4.6,H-.5,3.4,{yaw:-pi/2,size:[1,.5,1]});
  // Prints along the left wall, ply chairs, extinguisher
  [[0,0],[1,1],[2,2],[1,0],[0,2],[2,1]].forEach(([scene,ink],i)=>{const z=.95+.82*i;c.print({scene,ink},-X+.03,1.62,z,.62,{ry:pi/2});B(.02,.41,.645,black,-X+.018,1.62,z,off);});
  for(const [x,z,r] of [[4.7,.75,pi+.2],[5.45,.85,pi-.15],[-5.9,-1.0,.5]]){put("chair-lib",x,0,z,{yaw:r,c:0xc79c69});solid(x-.24,x+.24,z-.27,z+.27);}
  put("extinguisher",1.5,0,Z1-.2,{yaw:pi});put("exit-sign",0,2.66,Z1,{yaw:pi});
}

// Two continuous sheets of triangles, one per print. Each vertical ridge
// travels from the right edge of its strip to the middle and toward the
// visitor. At an oblique angle the nearer faces hide the other edition.
function screen(c){
  const {TH:T,d,tex,flat,box:B,spot,put}=c;
  const w=5.6,h=3.5,count=64,pitch=w/count;
  const sheets=[];
  for(let side=0;side<2;side++){
    const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*12),3);
    const uv=[],index=[];
    for(let i=0;i<count;i++){
      const l=i/count,r=(i+1)/count,k=4*i;
      uv.push(l,0,r,0,r,1,l,1);
      index.push(k,k+1,k+2,k,k+2,k+3);
    }
    geo.setAttribute("position",pos);geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    const map=tex(800,500,g=>poster(g,d.editions[side]));
    const obj=c.add(new T.Mesh(geo,flat(0xffffff,map)),0,.62,-6.03,off);
    obj.userData.live=true;
    sheets.push(pos);
  }
  function shape(k){
    const depth=k*pitch*1.09;
    for(let i=0;i<count;i++){
      const x=i*pitch-w/2,ridge=x+pitch*(1-.5*k),j=4*i;
      sheets[0].setXYZ(j,x,0,0).setXYZ(j+1,ridge,0,depth).setXYZ(j+2,ridge,h,depth).setXYZ(j+3,x,h,0);
      sheets[1].setXYZ(j,ridge,0,depth).setXYZ(j+1,x+pitch,0,0).setXYZ(j+2,x+pitch,h,0).setXYZ(j+3,ridge,h,depth);
    }
    for(const a of sheets)a.needsUpdate=true;
  }
  let fold=0;
  shape(0);
  c.anim((_,dt)=>{
    const goal=d.folded?1:0;
    if(fold===goal)return;
    fold+=Math.sign(goal-fold)*Math.min(Math.abs(goal-fold),dt*1.7);
    shape(fold*fold*(3-2*fold));
  });
  const {A,black,white,cyl:C}=c;
  B(5.86,3.76,.10,black,0,2.37,-6.12,off);B(6.02,.05,.16,A.steel,0,4.27,-6.10,off);B(6.02,.05,.16,A.steel,0,.47,-6.10,off);for(const s of [-1,1])B(.05,3.84,.16,A.steel,s*3.0,2.37,-6.10,off);
  c.solid(-7.2,4.6,-6.6,-5.88);
  const close=L("화면 접기","Fold display"),open=L("화면 펼치기","Flatten display");
  const wall=spot({id:"wall",n:close,x:0,z:1.77,r:1.29,pick:[0,2.38,-6.01,5.8,3.75,.27],fn(){
    d.folded=!d.folded;wall.n=d.folded?open:close;
    return d.folded?L("좌우로 걸어 보세요. 보는 쪽에 따라 그림이 바뀝니다.","Walk left or right to see different prints."):label(d.editions[0]);
  }});
  for(const s of [-1,1]){
    const x=s*4.1;
    // A white plinth with the letter of the print it belongs to
    B(.34,.96,.34,white,s*3.62,.49,-5.35);B(.31,.012,.31,black,s*3.62,.006,-5.35,off);A.sign([s<0?"A":"B"],s*3.62,.74,-5.176,.22,.22,{bg:"#e9ebe9",fg:"#26282a"});
    c.solid(s*3.62-.2,s*3.62+.2,-5.6,-5.12);A.sign([{t:s<0?"A":"B"}],x,.008,-1.9,.42,.42,{rx:-pi/2,bg:"#26282a",fg:"#f1efe8"});
    spot({id:s<0?"left":"right",n:s<0?L("왼쪽 작품 보기","See left print"):L("오른쪽 작품 보기","See right print"),
      x,z:-1.9,r:.9,pick:[s*3.62,.5,-5.35,.5,1.1,.5],fn(){
        d.folded=true;wall.n=open;return label(d.editions[s<0?0:1]);
      }});
  }
}

function workshop(c){
  const {TH:T,A,box:B,cyl:C,panel:P,tex,spot,put,d,white,black,flat,mat:M,surf}=c;
  // White partition panels, 2.4 m high and 1.5 m wide, keep the two rooms and their doorways.
  function divider(x0,x1,z0,z1){
    const w=x1-x0,q=z1-z0,n=Math.max(1,Math.round(Math.max(w,q)/1.5));
    for(let i=0;i<n;i++)w>q?B(w/n-.006,2.4,.09,white,x0+w*(i+.5)/n,1.21,(z0+z1)/2):B(.09,2.4,q/n-.006,white,(x0+x1)/2,1.21,z0+q*(i+.5)/n);
    B(w>q?w:.05,.02,w>q?.05:q,black,(x0+x1)/2,.01,(z0+z1)/2,off);
    c.partition(x0,x1,z0,z1);
  }
  divider(-2.48,2.48,-.11,.11);
  divider(-.11,.11,-6.6,-4.52);
  divider(-.11,.11,-2.28,0);
  for(const s of [-1,1]){
    const x=s*3.76;
    divider(s*6-.96,s*6+.96,-.11,.11);
    // short returns make the L shape of the gallery panels
    B(.09,2.4,.9,white,s*2.44,1.21,.50);c.partition(s*2.44-.06,s*2.44+.06,0,.95);
    A.sign([s<0?"215":"215-1"],s*5.55,1.72,.052,.46,.22,{bg:"#e9ebe9",fg:"#26282a"});
  }
  const preview=tex(800,500,g=>poster(g,d.draft));
  B(1.92,1.20,.03,black,0,1.60,.062);
  P(1.86,1.1625,flat(0xffffff,preview),0,1.60,.079);
  put("table-print",0,0,.86,{size:[3.2,.74,.75]});
  c.solid(-1.66,1.66,.11,1.28);
  for(let i=0;i<3;i++){
    const x=.62+i*.34;// ink drums and a drawdown strip
    C(.075,.075,.30,M(0x26282b,.5),x,.742+.075,.80,{rx:pi/2});C(.077,.077,.05,M(parseInt(colors[i][0].slice(1),16),.45),x,.817,.93,{rx:pi/2});C(.077,.077,.05,M(parseInt(colors[i][1].slice(1),16),.45),x,.817,.68,{rx:pi/2});
    c.print({scene:i,ink:i},-.45-i*.46,.746,.90,.42,{rx:-pi/2});
  }
  B(.9,.004,.6,M(0x2f6b57,.8),-.2,.743,.86,off);
  for(const s of [-1,1]){
    const motif=s<0;
    const n=motif?L("다음 도안","Next motif"):L("잉크 바꾸기","Change ink");
    A.sign([motif?L("도안","Motif"):L("잉크","Ink")],s*.95,.60,1.242,.44,.14,{bg:"#26282a",fg:"#f6f4ee"});
    spot({id:motif?"motif":"ink",x:s*.9,z:3.3,n,r:.82,pick:[s*.8,.95,.86,1.5,.7,.9],fn(){
      const key=motif?"scene":"ink";
      d.draft[key]=(d.draft[key]+1)%3;
      paint(preview,d.draft);
      return tr(titles[d.draft.scene])+"   /   "+tr(inks[d.draft.ink]);
    }});
  }
  // A single shared print texture feeds the tray and the frame next door.
  const sheet=tex(800,500,g=>poster(g,d.editions[0])),art=flat(0xffffff,sheet);
  const x=-3.76,z=-5.45;
  put("riso",x,0,z);c.solid(x-.95,x+.85,z-.5,z+.5);
  const tray=P(.40,.25,art,x-.6,.705,z,{rx:-pi/2,rz:pi/2});
  tray.userData.live=true;
  let progress=1;
  function feed(){tray.position.x=x-.24-progress*.36;tray.position.y=.735-.03*progress;}
  feed();
  c.anim((_,dt)=>{if(progress<1){progress=Math.min(1,progress+dt*1.4);feed();}});
  A.sign([press],x,1.72,-6.59,1.0,.20,{bg:"#f1efe8",fg:"#26282a"});
  spot({id:"print",x,z:-3.95,n:press,r:.8,pick:[x,.6,z,1.6,1.3,1],fn(){
    const last=d.editions[0];
    if(last.no&&last.scene===d.draft.scene&&last.ink===d.draft.ink)
      return L("이미 걸린 작품이에요. 도안이나 잉크를 바꿔 보세요.","Already on display. Change the motif or ink.");
    d.editions=[{...d.draft,no:last.no+1},last];d.folded=false;
    paint(sheet,d.editions[0]);progress=0;feed();
    return tr(L("215-1호와 지하 미디어월에 전시했어요.","On display in 215-1 and on the B1 media wall."))+"  #"+(last.no+1);
  }});
  // Hand printing corner: screen frame, drying rack, paper
  put("table-print",-5.9,0,-3.1,{size:[1.7,.74,.9],yaw:pi/2});c.solid(-6.4,-5.4,-4.0,-2.2);put("screen-press",-5.9,.742,-3.0,{yaw:pi/2});put("rack-dry",-1.1,0,-5.7,{yaw:0});c.solid(-1.5,-.7,-6.1,-5.3);
  for(let i=0;i<5;i++)B(.42,.035,.30,M([0xf3f0e6,0xe9d9b8,0xd7e0de,0xf0e6e2,0xe6e6df][i],.9),-6.45,.232+.036*i,-3.6,{ry:(i%3-1)*.05});
  // 215-1: the framed print on the dark wood wall, plinths and stacked editions
  B(1.98,1.255,.035,black,-x,1.58,-6.575);
  P(1.92,1.20,art,-x,1.58,-6.555);
  spot({id:"frame",x:-x,z:-3.3,n:L("작품 정보","Print details"),r:1.05,
    pick:[-x,1.58,-6.5,2.1,1.4,.23],fn:()=>label(d.editions[0])});
  const pl=surf("paint",{c:0xf3f2ee}),stand=(x,z,w,h,q)=>{B(w,h-.012,q,pl,x,.012+(h-.012)/2,z);B(w-.03,.012,q-.03,black,x,.006,z,off);c.solid(x-w/2,x+w/2,z-q/2,z+q/2);};
  stand(6.2,-1.7,.6,.9,.6);stand(1.05,-5.8,.6,.9,.6);stand(6.1,-5.9,.9,.8,.6);
  for(const [px,pz,py,n] of [[6.2,-1.7,.9,9],[1.05,-5.8,.9,6],[6.1,-5.9,.8,12]]){for(let i=0;i<n;i++)B(.40,.006,.27,M([0xf4f0e4,0xf0e4cf,0xe7ebe8][i%3],.9),px,py+.004+.0065*i,pz,{ry:.02*Math.sin(i*2.3)});c.print({scene:n%3,ink:(n+1)%3},px,py+.012+.0065*n,pz,.38,{rx:-pi/2});}
  c.solid(-x-1.05,-x+1.05,-6.6,-6.3);
}
})();
