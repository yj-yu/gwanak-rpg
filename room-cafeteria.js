/* 학생회관 1층 식당(63동). 방의 틀과 6.8m 기둥 격자는 2025년 12월 1층 도면에서 잰 것이다(원점은 X1 + 60, Y11 + 47.55, 안쪽 홀은 Y4 에서 꺾인다).
   https://gsep.snu.ac.kr/boards/notice/39100/detail/news/notice/
   벽, 천장, 바닥, 식탁과 의자, 칸막이, 배식대, 퇴식구, 식판 수레의 모양과 색은 2024~2025년 사진을 눈으로 보고 맞췄다.
   https://place.map.kakao.com/973563067 https://ojsfile.ohmynews.com/STD_IMG_FILE/2024/0709/IE003322469_STD.jpg
   자리 수는 생협 안내의 1층 380석(지하 1층 제외)에 맞춘 384석. 칸막이와 등의 간격, 천장 높이, 부엌 안쪽은 사진 비례로 어림했다.
   음식과 63번 자리, 식판을 받고 돌려주는 차례는 이 방의 놀이다. 부품 묶음은 tools/blender/kit/in_food.py */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-dining"])return;
const {L}=PlayKit,pi=Math.PI;
const en=()=>window.I18N?.lang==="en",say=s=>en()&&window.I18N.t?I18N.t(s):s;
const H=2.95,x0=-23.8,x1=14.8,z0=-18.7,z1=6.7;
const stations=[-5.05,-1.68,1.68,5.05],counter=-2.92,aisle=-1.055,seatZ=.27;
const names=[L("식판 받기","Trays"),L("비빔밥","Bibimbap"),L("김밥","Gimbap"),L("식기 반납","Tray return")];
const ids=["tray","bibimbap","gimbap","return"];
function service(i){
  return {id:i===1?"menu":ids[i],n:names[i],walk:ids[i],pitch:i===0?.36:i===3?.39:.425,
    focus:{x:stations[i],y:1.065,z:-4.12,within:2.4}};
}
Rooms.register("gw-dining",{
  n:L("학생회관 식당","Student Center Cafeteria"),icon:"🍚",dong:"63",floor:1,
  sub:L("왼쪽 수레에서 식판을 받아요","Start with a tray from the cart on the left"),
  enter:L("학관 식당 들어가기","Enter the cafeteria"),
  kits:["in-food","in-food-serve","indoor-fix","indoor-door","indoor-small","indoor-floor"],
  batch:true,first:true,pitch:.04,bounds:{x0,x1,z0,z1},h:H,far:120,
  spawn:{x:-21.84,z:-1.82,cam:-1.465},
  cams:[
    {id:"hall",n:L("식당 전경","Dining hall"),pos:[-21.82,2.18,4.21],look:[-6.7,1.23,-.46]},
    service(0),service(1),service(2),
    {id:"seat",n:L("63번 자리","Table 63"),walk:"eat",yaw:-pi/2,pitch:.64,
      focus:{x:-.226,y:.89,z:seatZ,within:2.1}},
    service(3),
    {id:"wing",n:L("안쪽 홀","Side hall"),pos:[-9.47,1.64,-16.8],look:[-19.34,1.25,-5.12]}
  ],build
});
function build(c){
  const {TH,scene,low,box:B,panel:P,mat:M}=c,put=(id,x,y,z,o)=>c.part(id,x,y,z,Object.assign({age:.06},o));
  const WHITE=0xeeeeea,DARK=0x2b2f33,STEEL=0xc9cdcf,LIME=0x8db62e,TEAL=0x1f4a40,FROST=0xa9c6bf,OAK=0xb98a55,CHAIR=0xb9bd66,TOP=0xefede7;
  let seed=6331;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const unlit=(map,color=0xffffff)=>new TH.MeshBasicMaterial({map,color,toneMapped:false});
  const hour=PlayKit.hour(),day=Math.min(1,Math.max(0,Math.min(hour-6,19.8-hour)));
  const W=x1-x0,D=z1-z0,X=(x0+x1)/2,Z=(z0+z1)/2,ink=M(0x17191a,.7);
  // 글자와 그림은 모두 한 장에 그려 나눠 쓴다: [왼쪽, 위, 폭, 높이]
  const R={menuA:[0,0,512,288],menuB:[512,0,512,288],signA:[0,288,256,128],signB:[256,288,256,128],signC:[512,288,256,128],signT:[768,288,256,128],
    back:[0,416,512,96],band:[512,416,512,96],banner:[0,512,164,512],kiosk:[164,512,180,310],notes:[344,512,300,200],smoke:[344,712,92,120],no63:[436,712,192,96],hall:[512,928,512,96],
    howto:[644,512,190,268],price:[436,808,190,60],kiosk2:[834,512,190,144],shelf:[164,822,180,60],week:[834,656,190,268]};
  const sheet=c.tex(1024,1024,g=>{
    const T=(s,x,y,f,col,w,al="left")=>{g.fillStyle=col;g.font=f+" system-ui,sans-serif";g.textAlign=al;g.fillText(say(s),x,y,w);};
    const box=(r,col)=>{g.fillStyle=col;g.fillRect(...r);};
    [["A",R.menuA,L("비빔밥","Bibimbap"),"5,500","#c9502a"],["B",R.menuB,L("김밥","Gimbap"),"4,500","#3f7a2c"]].forEach(([k,r,n,won,col])=>{
      box(r,"#10312c");box([r[0],r[1],96,r[3]],"#1d7f7a");T(k,r[0]+48,r[1]+112,"800 88px","#fff",90,"center");
      T(L("배식대","Counter"),r[0]+48,r[1]+154,"600 24px","#d6ece6",84,"center");T(n,r[0]+124,r[1]+92,"800 62px","#fff",366);
      T(L("장국, 김치, 나물","Broth, kimchi, greens"),r[0]+126,r[1]+136,"500 26px","#cfe2dc",362);
      box([r[0]+126,r[1]+160,250,64],col);g.fillStyle="#fff";g.font="800 42px system-ui,sans-serif";g.fillText(won+(en()?" won":"원"),r[0]+142,r[1]+207,222);/*i18n-skip*/
      T(L("알레르기 표시는 식단표를 봐 주세요","See the weekly menu for allergens"),r[0]+126,r[1]+262,"500 20px","#93b3aa",362);
    });
    [[R.signA,L("배식대 A","Counter A")],[R.signB,L("배식대 B","Counter B")],[R.signC,L("배식대 C","Counter C")],[R.signT,L("식판, 수저","Trays, cutlery")]].forEach(([r,n])=>{
      box(r,"#1d7f7a");box([r[0],r[1]+92,r[2],36],"#f3f5f3");T(n,r[0]+128,r[1]+62,"800 46px","#fff",236,"center");T(L("줄은 오른쪽으로 서 주세요","Please queue to the right"),r[0]+128,r[1]+117,"600 19px","#245b54",240,"center");
    });
    box(R.back,"#e9efec");T(L("식기 반납","Tray return"),24,482,"800 54px","#1f5c49",240);T(L("잔반, 수저, 그릇, 식판 차례로","Leftovers, cutlery, bowls, then tray"),276,476,"600 23px","#3d5a52",226);
    box(R.band,"#2187b1");T(L("천원의 아침밥","1,000 won breakfast"),768,466,"800 44px","#fff",470,"center");T(L("평일 08:00부터 09:30까지","Weekdays 08:00 to 09:30"),768,497,"600 21px","#d5eef7",470,"center");
    // 세로 배너
    box(R.banner,"#cfae86");g.fillStyle="#fbf6ec";g.fillRect(14,612,136,206);g.fillRect(14,832,136,72);g.strokeStyle="#2a5c9c";g.lineWidth=2;g.strokeRect(20,618,124,194);g.strokeRect(20,838,124,60);
    T(L("천원의 아침밥","1,000 won breakfast"),82,572,"900 24px","#b8452f",140,"center");g.fillStyle="#e9e4d6";g.beginPath();g.ellipse(82,690,44,24,0,0,7);g.fill();g.fillStyle="#d2683a";g.beginPath();g.ellipse(82,684,30,14,0,0,7);g.fill();
    for(let i=0;i<6;i++){g.fillStyle=["#3f7a2c","#e6b53a","#f5f1e4"][i%3];g.fillRect(58+i*8,678+(i%2)*6,7,5);}
    T(L("학생회관 식당","Student Center"),82,752,"700 17px","#26496f",120,"center");T(L("연중 운영","All year round"),82,776,"600 13px","#26496f",120,"center");g.fillStyle="#1f5aa8";g.font="900 32px system-ui,sans-serif";g.textAlign="center";g.fillText("₩1,000",82,880,118);
    // 발매기 화면
    for(const [r,k] of [[R.kiosk,1],[R.kiosk2,0]]){const [x,y,w,h]=r;box(r,"#eef3f6");box([x,y,w,h*.1],"#25476e");T(L("식권 발매기","Meal tickets"),x+w/2,y+h*.075,"700 "+(k?17:12)+"px","#fff",w-20,"center");
      const u=k?[.30,.55]:[.24,.62],bh=h*(k?.18:.28);[[L("구성원","Members"),"#2f6fd0"],[L("비구성원","Visitors"),"#35b04a"]].forEach(([n,col],i)=>{box([x+w*.2,y+h*u[i],w*.6,bh],col);T(n,x+w/2,y+h*u[i]+bh*.62,"800 "+(k?22:18)+"px","#fff",w*.55,"center");});
      T(L("원하는 단추를 눌러 주세요","Tap to begin"),x+w/2,y+h*(k?.24:.19),"600 "+(k?13:10)+"px","#4b5b66",w-16,"center");}
    // 붙임쪽지 게시판, 금연, 차례 안내, 주간 식단
    box(R.notes,"#f7f4ee");T(L("오늘 학식 어땠어요?","How was lunch today?"),494,540,"800 20px","#b8452f",280,"center");
    for(let i=0;i<48;i++){g.fillStyle=["#f7c6c6","#bfe0ea","#f9e3a4","#cfe6bd","#e4cdeb"][i%5];const x=356+(i%12)*24+rand()*4,y=556+Math.floor(i/12)*36+rand()*6;g.fillRect(x,y,19,19);g.fillStyle="#00000055";g.fillRect(x+3,y+5,12,1.5);g.fillRect(x+3,y+9,9+rand()*3,1.5);}
    box(R.smoke,"#fbfbf9");g.strokeStyle="#c2302a";g.lineWidth=7;g.beginPath();g.arc(390,758,28,0,7);g.stroke();g.fillStyle="#333";g.fillRect(372,755,30,6);g.beginPath();g.moveTo(370,738);g.lineTo(410,778);g.stroke();T(L("금연","No smoking"),390,816,"800 18px","#c2302a",84,"center");
    box(R.no63,"#e99e3f");g.fillStyle="#152e2a";g.font="800 72px system-ui,sans-serif";g.textAlign="center";g.fillText("63",532,786);
    box(R.hall,"#eeeeea");T(L("학생식당","Students Cafeteria"),768,984,"800 58px","#1f6b4c",480,"center");g.fillStyle="#1f6b4c";g.font="600 22px system-ui,sans-serif";g.fillText("Students Cafeteria",768,1012);
    for(const [r,t,col] of [[R.howto,L("이용 차례","How it works"),"#1f5c49"],[R.week,L("주간 식단","This week"),"#25476e"]]){box(r,"#fdfdfb");box([r[0],r[1],r[2],36],col);T(t,r[0]+r[2]/2,r[1]+26,"800 21px","#fff",r[2]-16,"center");}
    [L("1. 식판과 수저","1. Tray and cutlery"),L("2. 배식대 A 또는 B","2. Counter A or B"),L("3. 빈자리에서 식사","3. Find a seat"),L("4. 퇴식구에 반납","4. Return your tray")].forEach((n,i)=>T(n,658,584+i*46,"700 17px","#2a3a35",166));
    g.strokeStyle="#b9c3cc";g.lineWidth=1;for(let i=0;i<=5;i++){g.beginPath();g.moveTo(842+i*35,704);g.lineTo(842+i*35,912);g.stroke();}for(let j=0;j<=6;j++){g.beginPath();g.moveTo(842,704+j*34.6);g.lineTo(1017,704+j*34.6);g.stroke();}
    for(let i=0;i<5;i++)for(let j=0;j<6;j++)for(let k=0;k<3;k++){g.fillStyle=j?"#55616b":"#25476e";g.fillRect(846+i*35,712+j*34.6+k*8,14+rand()*13,3);}
    box(R.price,"#f6f1e4");T(L("비빔밥 5,500원, 김밥 4,500원","Bibimbap 5,500, gimbap 4,500"),531,846,"700 17px","#5a3a22",182,"center");
    box(R.shelf,"#8a4a2c");T(L("오늘의 견본","Today's samples"),254,861,"800 21px","#fff3dc",172,"center");
  });
  const print=unlit(sheet);
  function card(w,h,r,x,y,z,o){
    const g=new TH.PlaneGeometry(w,h),u=g.attributes.uv,a=r[0]/1024,b=1-(r[1]+r[3])/1024;
    for(let i=0;i<4;i++)u.setXY(i,a+u.getX(i)*r[2]/1024,b+u.getY(i)*r[3]/1024);
    return c.add(new TH.Mesh(g,print),x,y,z,Object.assign({cast:false},o));
  }
  // 광택 흰 패널 벽: 0.95m 마다 세로 줄눈, 문 높이에 가로 줄눈 하나. a에서 b까지, n은 벽이 보는 쪽(+1, -1)
  function wall(axis,at,a,b,n,{top=H,base=true,col=WHITE,low:lo=.1}={}){
    const len=b-a,k=Math.max(1,Math.round(len/.95)),w=len/k,yaw=axis==="x"?(n>0?0:pi):n*pi/2,mid=(a+b)/2;
    if(axis==="x")B(len,H,.02,ink,mid,H/2,at-n*.012);else B(.02,H,len,ink,at-n*.012,H/2,mid);
    for(let i=0;i<k;i++){
      const u=a+w*(i+.5),x=axis==="x"?u:at+n*.008,z=axis==="x"?at+n*.008:u;
      put("bar-white",x,lo,z,{yaw,size:[w-.011,2.1-lo,.018],c:col});
      if(top>2.12)put("bar-white",x,2.111,z,{yaw,size:[w-.011,top-2.111,.018],c:col});
    }
    if(base)put("bar-metal",axis==="x"?mid:at+n*.012,0,axis==="x"?at+n*.012:mid,{yaw,size:[len,.1,.03],c:DARK});
  }
  function column(x,z,w=.82){
    B(w-.04,H,w-.04,ink,x,H/2,z);
    put("bar-white",x,.1,z,{size:[w,2,w],c:WHITE});put("bar-white",x,2.107,z,{size:[w,H-2.107,w],c:WHITE});put("bar-metal",x,0,z,{size:[w+.02,.1,w+.02],c:DARK});
    for(const i of [-1,1])for(const j of [-1,1])put("bar-steel",x+i*w/2,.1,z+j*w/2,{size:[.028,H-.1,.028],c:STEEL});
    c.partition(x-w/2,x+w/2,z-w/2,z+w/2);
  }

  // 바닥: 짙은 회색 석재 타일, 배식대 앞을 곧게 지나는 미색 띠
  const slate=c.surf("porcelain",{c:0x6d6f72}),ivory=c.surf("porcelain",{c:0xd5cfbf}),A=-2.72,E=-.3;
  for(const [a,b,m] of [[z0,A,slate],[A,E,ivory],[E,z1,slate]]){const f=c.floor(P(W,b-a,m,X,0,(a+b)/2,{rx:-pi/2}));if(m===ivory)f.name="floor";}
  P(W,D,c.surf("ceil-tile",{c:0xf0f0ec}),X,H,Z,{rx:pi/2});
  const columns=[];
  for(const x of [-19.2,-12.4])for(const z of [z0+.3,-10.7,-3.9])columns.push([x,z]);
  for(const x of [-19.2,-12.4,-5.6,1.2,8])columns.push([x,z1-.12]);
  for(const [x,z] of columns)column(x,z);
  for(const [x,z,ry] of [[-19.2,-3.9,0],[-12.4,-3.9,0],[-19.2,-10.7,0],[-12.4,-10.7,-pi/2]])card(.2,.26,R.smoke,x+(ry?-.42:0),1.5,z+(ry?0:.42),{ry});

  // 등: 300 x 1200 판등을 홀 길이로 이어 단 줄, 창가와 통로는 둥근 매입등
  const lamp=(x,z,turn)=>{put("light-panel",x,H,z,{size:turn?[.295,0,1.195]:[1.195,0,.295],c:0xffffff});c.lamp(x,H-.012,z,turn?.28:1.18,turn?1.18:.28,{c:0xfff8ec,i:1,down:1});};
  for(let i=0;i<16;i++)for(const z of [1,3.05])lamp(x0+1.5+i*2.4,z,false);
  for(const x of [-21.6,-18.85,-16.1,-10.4,-8.1])for(let j=0;j<6;j++)lamp(x,z0+1.5+j*2.4,true);
  const round=(x,y,z)=>{put("downlight",x,y,z,{c:0xfff6e4});c.lamp(x,y-.012,z,.12,.12,{c:0xfff0d8,i:1.4,down:1});};
  for(let i=0;i<19;i++)round(x0+1.3+i*2,H,5.2);
  // 통로 위 짙은 청록 내림 천장 두 줄과 그 사이 낮은 흰 천장
  for(const z of [-3.22,-1.22]){
    put("bar-metal",X,H-.2,z,{size:[W,.2,.66],c:TEAL});
    for(let i=0;i<32;i++)round(x0+.75+i*1.2,H-.2,z);
  }
  put("bar-white",X,H-.11,-2.22,{size:[W,.11,1.34],c:0xe9e9e5});
  for(const x of [-20.6,-13.8,-7,-.2,6.6,12.6])put("ac-cassette",x,H,2.02,{});
  for(const x of [-20.2,-9.2])for(const z of [-15.2,-6.6])put("ac-cassette",x,H,z,{});
  for(let i=0;i<9;i++){put("sprinkler",x0+2.2+i*4.2,H,4.1,{});put(i%2?"smoke":"speaker-ceil",x0+3.4+i*4.2,H,4.1,{});}

  // 식탁: 통로에서 창 쪽으로 뻗은 줄. 두 줄마다 초록 칸막이
  const setTable=(x,z,turn)=>put("table-snuco",x,0,z,{yaw:turn?pi/2:0,size:[1.196,.72,.75],c:TOP});
  const seat=(x,z,yaw)=>put("chair-snuco",x+(rand()-.5)*.05,0,z+(rand()-.5)*.03,{yaw:yaw+(rand()-.5)*.1,c:CHAIR,seed:Math.floor(rand()*255)});
  function rank(x,from,skip){// 1.2m 식탁 둘을 이은 여덟 자리
    for(const i of [0,1])setTable(x,from+.6+1.2*i,true);
    for(let j=0;j<4;j++)for(const s of [-1,1])if(!(skip&&s<0&&j===0))seat(x+s*.585,from+.3+.6*j,-s*pi/2);
    if(skip){c.solid(x-.38,x+.85,from-.02,from+2.42);c.solid(x-.85,x-.38,from+.58,from+2.42);}
    else c.solid(x-.85,x+.85,from-.02,from+2.42);
  }
  const first=-21.45,pitch=4.45;
  for(let k=0;k<=8;k++){
    const p=first+pitch*k;
    put("screen-panel",p,0,2.575,{yaw:pi/2,size:[5.45,1.1,1],c:0x2f755d});c.solid(p-.05,p+.05,-.17,5.32);
    if(k%2===0)put("plant-fig",p,0,5.72,{s:.82+.1*rand(),yaw:k,c:0xefece4});
    if(k<8)for(const x of [p+.95,p+pitch-.95])for(const z of [-.1,2.85])rank(x,z,Math.abs(x+.15)<.01&&z<0);
  }
  for(const x of [-22.3,-19.95,-17.6,-15.25])for(const z of [-17.69,-14.34,-10.21,-6.76])rank(x,z);
  // 안쪽 홀과 통로를 나누는 화단 칸막이
  for(const [a,n] of [[-17.4,5],[-9.75,4]]){
    for(let i=0;i<n;i++)put("planter-rail",-12.4,0,a+.6+1.2*i,{yaw:pi/2,seed:i*31+7});
    put("planter-end",-12.4,0,a,{yaw:pi});put("planter-end",-12.4,0,a+1.2*n,{yaw:0});c.solid(-12.62,-12.18,a-.02,a+1.2*n+.02);
  }

  // 벽. 부엌은 ㄱ자의 모서리에 있고 안쪽 벽은 카메라도 막는다
  c.partition(-6.82,x1,z0,-6.54);c.partition(6.8,x1,-6.54,-3.86);c.partition(-6.82,6.8,-6.54,-3.84);
  wall("x",z0,x0,-6.82,1);
  wall("z",x0,z0,-3.05,1);wall("z",x0,4.35,z1,1);
  wall("z",-6.82,z0,-3.9,-1,{top:2.1});
  for(let i=0;i<9;i++){// 안쪽 홀 옆벽 위의 검은 틀 고창(젖빛 유리)
    const z=z0+.82+i*1.64;put("bar-white",-6.86,2.14,z,{yaw:-pi/2,size:[1.56,H-2.18,.02],c:0xcfd8d6});put("bar-metal",-6.85,2.1,z+.82,{yaw:-pi/2,size:[.06,H-2.1,.06],c:DARK});
  }
  for(const y of [2.1,H-.05])put("bar-metal",-6.85,y,(z0-3.9)/2,{yaw:-pi/2,size:[14.8,.05,.06],c:DARK});
  B(.02,H,14.8,ink,-6.79,H/2,(z0-3.9)/2);
  put("door-steel-in",-6.84,0,-17.6,{yaw:-pi/2,c:0x5f9a92});put("hydrant-box",-6.84,0,-15.9,{yaw:-pi/2,c:0xc9cccd});put("extinguisher",-7.05,0,-15.2,{yaw:-pi/2});
  card(1.5,1,R.notes,-21.1,1.36,z0+.05);card(1.5,1,R.notes,-16.4,1.36,z0+.05);card(.62,.87,R.howto,-9.9,1.42,z0+.05);card(.62,.87,R.week,-9.15,1.42,z0+.05);
  put("clock",-14.6,2.42,z0+.03,{});put("tv",-11.1,1.5,z0+.02,{size:[1.45,.83,1]});card(1.38,.76,R.menuA,-11.1,1.915,z0+.088);

  // 서쪽 출입구: 짙은 틀 유리문과 바깥 홀
  for(const [z,h] of [[-3.02,H],[-2.36,2.2],[-1.04,2.2],[-.38,H]])put("bar-metal",x0,0,z,{size:[.12,h,.06],c:DARK});
  for(const [y,h] of [[2.2,.07],[H-.06,.06]])put("bar-metal",x0,y,-1.7,{size:[.12,h,2.7],c:DARK});
  for(const s of [-1,1]){put("leaf-glass",x0,.01,-1.7+s*.328,{yaw:pi/2,size:[.65,2.17,1]});for(const a of [1,-1])put("pull-bar",x0+a*.01,1.05,-1.7+s*.07,{yaw:a*pi/2,size:[1,.6,1]});put("glass-pane",x0,.02,-1.7+s*.99,{yaw:pi/2,size:[.6,2.16,1]});}
  put("glass-pane",x0,2.28,-1.7,{yaw:pi/2,size:[2.6,.6,1]});put("exit-sign",x0+.07,2.5,-1.7,{yaw:pi/2});
  P(3,4.4,slate,x0-1.5,-.004,-1.7,{rx:-pi/2});P(4.4,H,c.surf("paint",{c:0xe2ddd0}),x0-3,H/2,-1.7,{ry:pi/2});for(const s of [-1,1])P(3,H,c.surf("paint",{c:0xe2ddd0}),x0-1.5,H/2,-1.7+s*2.2,{ry:s<0?0:pi});
  P(3,4.4,c.surf("ceil-tile",{c:0xf0f0ec}),x0-1.5,H,-1.7,{rx:pi/2});round(x0-1.1,H,-2.6);round(x0-1.1,H,-.8);put("plant-fig",x0-2.4,0,-3.3,{c:0x4a4d50});
  // 나뭇결 벽 앞의 식권 발매기와 견본 선반
  B(.05,H,4.66,c.surf("wood-panel",{c:0xa68562}),x0+.0,H/2,2.0);put("bar-metal",x0+.03,0,2,{yaw:pi/2,size:[4.66,.1,.03],c:DARK});
  for(const [z,id,r] of [[.75,"kiosk-ticket"],[1.5,"kiosk-ticket"],[2.25,"kiosk-desk"]]){put(id,x0+.3,0,z,{yaw:pi/2});}
  card(.36,.6,R.kiosk,x0+.512,1.262,.75,{ry:pi/2,rx:0});
  c.solid(x0,x0+.6,.4,2.6);
  card(.46,.65,R.week,x0+.034,1.62,2.95,{ry:pi/2});card(.46,.65,R.howto,x0+.034,1.62,3.5,{ry:pi/2});
  put("bar-wood",x0+.28,0,3.72,{yaw:pi/2,size:[1.1,.86,.44],c:OAK});put("bar-wood",x0+.07,.86,3.72,{yaw:pi/2,size:[1.1,.5,.03],c:0x6b4a33});
  put("meal-bibim",x0+.30,.862,3.46,{yaw:pi/2});put("meal-gimbap",x0+.30,.862,3.98,{yaw:pi/2});card(1.06,.09,R.shelf,x0+.505,.79,3.72,{ry:pi/2});card(.5,.16,R.price,x0+.09,1.18,3.72,{ry:pi/2});c.solid(x0,x0+.52,3.15,4.3);

  // 부엌과 배식대: 가운데 A, B 는 열려 있고 C 는 셔터가 내려져 있다
  const KZ=-6.46,FZ=-4.24;
  P(6.9,H,c.surf("tile-white",{c:0xe6e9e7}),0,H/2,KZ);for(const s of [-1,1])P(2,H,c.surf("tile-white",{c:0xe6e9e7}),s*3.45,H/2,KZ+1,{ry:-s*pi/2});
  put("range-pots",-1.25,0,-5.98,{});put("range-pots",.62,0,-5.98,{});put("hood-steel",-.3,H,-5.86,{size:[3.9,1,1]});put("fridge-four",2.72,0,-6.02,{});put("shelf-steel",-2.62,0,-6.18,{});
  c.lamp(-.3,H-.64,-5.86,3.4,.1,{c:0xfff4e0,i:1.2,down:1});for(const x of [-2.4,2.4]){put("light-panel",x,H,-5.2,{size:[1.195,0,.295],c:0xffffff});c.lamp(x,H-.012,-5.2,1.18,.28,{c:0xffffff,i:1,down:1});}
  function bay(a,b){// 배식대 한 칸: 앞면, 스테인리스 틀, 청회색 유리 띠, 라임 초록 띠
    const w=b-a,m=(a+b)/2;put("serve-front",m,0,FZ,{size:[w,1,1],c:0x4a4d50});
    for(const [y,h] of [[1.75,.06],[2.35,.06],[H-.05,.05]])put("bar-steel",m,y,-4.56,{size:[w,h,.07],c:STEEL});
    for(const x of [a+.03,b-.03])put("bar-steel",x,.9,-4.56,{size:[.06,H-.9,.07],c:STEEL});
    const k=Math.round(w/1.14);
    for(let i=0;i<k;i++){const x=a+w*(i+.5)/k;put("bar-white",x,1.81,-4.56,{size:[w/k-.014,.54,.02],c:FROST});put("bar-white",x,2.41,-4.555,{size:[w/k-.008,H-2.46,.03],c:LIME});}
  }
  bay(-3.42,0);bay(0,3.42);bay(6.9,10.5);
  for(const x of [-1.71,1.71]){put("serve-glass",x,.9,FZ+.1,{size:[3.3,1,1]});}
  ["namul","meat","kimchi","salad","rice","rice","stew","soup"].forEach((k,i)=>put("pan-"+k,-2.97+.36*i,.9,FZ-.11,{}));
  ["fry","kimchi","namul","stew","soup","rice","fry","salad"].forEach((k,i)=>put("pan-"+k,.45+.36*i,.9,FZ-.11,{}));
  put("shutter",8.7,.9,-4.52,{size:[3.48,.95,1],c:0xb9bdbf});
  [["a",-3.2,R.signA],["b",.24,R.signB],["c",7.12,R.signC]].forEach(([k,x,r])=>{put("corner-"+k,x,2.42,-4.54,{});card(.72,.36,r,x+.66,2.66,-4.53);});
  for(const [x,r] of [[-1.2,R.menuA],[2.24,R.menuB]]){put("tv",x,1.8,-4.55,{size:[.98,.56,1]});card(.94,.52,r,x,2.08,-4.484);}
  // 식판 자리: 흰 벽 앞의 수레 둘
  wall("x",-4.56,-6.82,-3.42,1);card(1.24,.62,R.signT,-5.05,1.92,-4.535);
  put("tray-cart",-5.56,0,-4.2,{});put("tray-cart",-4.54,0,-4.2,{yaw:.02});put("tray-trolley",-6.3,0,-3.3,{yaw:pi/2+.1});c.solid(-6.7,-5.9,-3.84,-2.84);
  // 퇴식구
  put("return-unit",5.05,0,-4.32,{});
  for(const [a,b] of [[3.42,3.68],[6.42,6.9]]){put("bar-white",(a+b)/2,.1,-4.4,{size:[b-a-.004,H-.1,.98],c:WHITE});put("bar-metal",(a+b)/2,0,-4.4,{size:[b-a,.1,.99],c:DARK});put("bar-steel",a<4?b:a,.1,-3.91,{size:[.03,H-.1,.03],c:STEEL});}
  put("bar-white",5.05,2.07,-4.36,{size:[2.74,H-2.07,.9],c:WHITE});card(1.92,.36,R.back,5.05,2.36,-3.9);
  // 오른쪽 벽: 아침밥 띠, 정수기, 시계
  wall("x",-3.9,10.5,x1,1);put("bar-white",10.5,.1,-4.24,{yaw:-pi/2,size:[.66,H-.1,.02],c:WHITE});
  card(2.9,.54,R.band,12.75,1.72,-3.86);card(2.3,.42,R.hall,12.75,2.42,-3.86);put("water",11.1,0,-3.66,{c:0xf1f1ee});put("water",11.62,0,-3.66,{c:0xf1f1ee});c.solid(10.85,11.9,-3.9,-3.4);
  put("banner",14.25,0,-3.35,{c:0xcfae86});card(.57,1.66,R.banner,14.25,1.0,-3.33,{rx:-.122});

  // 동쪽 끝: 회색 틀 유리 칸막이와 그 너머 홀
  for(let i=0;i<=6;i++)put("bar-metal",x1,0,-3.9+i*(10.6/6),{size:[.09,H,.06],c:0x8d9194});
  for(const y of [.02,2.12,H-.06])put("bar-metal",x1,y,1.4,{size:[.09,.06,10.6],c:0x8d9194});
  for(let i=0;i<6;i++)put("glass-pane",x1,.08,-3.9+(i+.5)*(10.6/6),{yaw:-pi/2,size:[1.7,H-.14,1]});
  P(3.2,10.6,slate,x1+1.6,-.004,1.4,{rx:-pi/2});P(10.6,H,c.surf("paint",{c:0xe9e7e0}),x1+3.2,H/2,1.4,{ry:-pi/2});P(3.2,10.6,c.surf("ceil-tile",{c:0xf0f0ec}),x1+1.6,H,1.4,{rx:pi/2});
  for(const z of [-2.2,.6,3.4,5.6])round(x1+1.5,H,z);put("exit-hang",x1-.6,2.45,-1.9,{yaw:-pi/2,size:[1,.5,1]});put("clock",x1+3.17,2.3,3.4,{yaw:-pi/2});put("door-steel-in",x1+3.18,0,.2,{yaw:-pi/2,c:0x8f9497});
  // 창가 구석: 전자레인지 대, 분리수거함
  put("micro-bar",-22.5,0,z1-.62,{yaw:pi});c.solid(x0,-21.25,z1-1,z1);put("sort-4",13.55,0,z1-.62,{yaw:pi});c.solid(12.8,14.3,z1-.9,z1);

  // 창: 기둥 사이마다 짙은 틀 커튼월. 위에 고정창 한 줄
  const glaze=M(0xdcedfa,.12,{transparent:true,opacity:.12,depthWrite:false}),edges=[x0,...[-19.2,-12.4,-5.6,1.2,8].flatMap(x=>[x-.41,x+.41]),x1];
  for(let i=0;i<edges.length;i+=2){
    const a=edges[i],b=edges[i+1],w=b-a,m=(a+b)/2,k=Math.round(w/1.48);
    for(let j=0;j<=k;j++)put("bar-metal",a+.03+(w-.06)*j/k,0,z1,{size:[.062,H,.15],c:DARK});
    for(const [y,h] of [[0,.12],[2.12,.075],[H-.07,.07]])put("bar-metal",m,y,z1,{size:[w,h,.13],c:DARK});
    for(let j=0;j<k;j++)if((i/2+j)%2===0){const u=a+(w)*(j+.5)/k,v=w/k-.09;for(const s of [-1,1])put("bar-metal",u+s*(v/2-.03),.12,z1-.03,{size:[.055,2,.05],c:DARK});for(const y of [.12,2.06])put("bar-metal",u,y,z1-.03,{size:[v,.055,.05],c:DARK});}
    P(w,H,glaze,m,H/2,z1+.01,{ry:pi});c.window(m,H/2,z1,w,H-.2,{ry:pi,sky:1});
    if(i===0||i===10)put("blind-roll",m,1.75,z1-.1,{yaw:pi,size:[w-.1,H-1.8,1],c:0xc9c6bb});
  }

  outside(c,{day,rand,unlit,W,X,put});

  // 놀이: 식판 받기, 고르기, 63번 자리에서 먹기, 반납
  c.host({key:"cafeteria",role:"staff",top:"#ece3ce",x:-3.0,z:-5.1,dir:.16,tx:-3.37,tz:counter,
    name:L("배식대에 물어보기","Ask the cafeteria staff"),
    lines:[L("식판은 왼쪽 수레에 있어요. 비빔밥과 김밥 중에 골라 주세요.","Trays are on the carts to the left. Then choose bibimbap or gimbap."),
      L("오늘은 63번 자리가 비었어요. 다 드시면 오른쪽 퇴식구에 반납해 주세요.","Table 63 is free today. Please return your tray at the station on the right.")]});
  put("bar-wood",.16,.72,seatZ,{yaw:-pi/2,size:[.40,.02,.07],c:0x6b4a33});card(.36,.18,R.no63,.135,.835,seatZ,{ry:-pi/2});card(.36,.18,R.no63,.185,.835,seatZ,{ry:pi/2});
  const courses=["meal-bibim","meal-gimbap"].map(id=>put(id,-.27,.72,seatZ,{yaw:-pi/2})),empty=put("meal-done",-.27,.72,seatZ,{yaw:-pi/2});
  for(const m of [...courses,empty])m.hide(true);
  let held=false,choice=-1,done=false;
  const reminder=()=>done?L("오른쪽 퇴식구에 식판을 반납해요","Return the dishes at the station on the right"):
    choice>=0?L("배식대 맞은편 63번 자리에 음식이 나왔어요","Your meal is at table 63 across from the counter"):
    held?L("배식대 A의 비빔밥이나 B의 김밥을 골라요","Choose bibimbap at counter A or gimbap at counter B"):
    L("왼쪽 수레에서 먼저 식판을 받아요","Get a tray from the carts on the left first");
  for(const [i,x] of stations.entries())c.spot({id:ids[i],x,z:counter,r:1.19,
    pick:[x,1.5,-4.2,3.22,2.7,.8],n:names[i],fn(){
    if(i===0)held=true;
    if((i===1||i===2)&&held&&choice===-1){
      choice=i-1;courses[choice].hide(false);
    }
    if(i===3&&done){
      held=false;choice=-1;done=false;empty.hide(true);
      return L("잘 먹었습니다! 수저는 구멍에 넣고 식판은 컨베이어에 올렸어요.","All done! Cutlery in the slots, tray on the belt.");
    }
    return reminder();
  }});
  c.spot({id:"eat",x:aisle,z:seatZ-.15,r:.95,pick:[-.2,.836,seatZ,.82,.52,.83],n:L("63번 자리에서 식사하기","Eat at table 63"),fn(){
    if(choice<0||done)return reminder();
    courses[choice].hide(true);empty.hide(false);done=true;
    return choice===0?L("고추장에 비빈 따뜻한 밥 한 그릇을 비웠어요. 퇴식구에 식판을 반납해요.","You finished a warm bowl of bibimbap. Return your tray at the station."):
      L("김밥과 따뜻한 국물로 한 끼를 마쳤어요. 퇴식구에 식판을 반납해요.","Gimbap and hot soup hit the spot. Return your tray at the station.");
  }});
  c.spot({id:"exit",x:x0+.42,z:-1.7,r:.63,n:L("밖으로 나가기","Go outside"),fn:()=>{Rooms.close();return false;}});
}
// 창밖: 지붕 있는 나무 데크와 살 식탁, 잔디 쪽으로 내려가는 계단, 60동과 24동, 느티나무
function outside(c,{day,rand,unlit,W,X,put}){
  const {TH,scene,panel:P}=c;
  const sky=c.tex(768,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,day>.25?"#72b0e6":"#142243");
    grad.addColorStop(.72,day>.25?"#f7f7e8":"#545779");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.fillStyle=(day>.25?["#9ebcbd","#86aba1","#6d9780","#617d59"]:["#37445a","#2e4055","#1e3141","#142737"])[j];
      for(let i=0;i<w;i++)g.fillRect(i,129+j*12+18*Math.sin(i*.019+j)+6*Math.cos(i*.029)+rand()*4,1,h);
    }
  });
  const horizon=unlit(sky);
  P(158,54,horizon,0,8,71,{ry:pi});
  for(const s of [-1,1])P(75,54,horizon,77*s,8,34,{ry:-s*pi/2});
  // 상자들을 한 덩어리로 이어 한 번에 그린다. 빛은 받지 않고, 면이 보는 쪽에 따라 밝기만 다르다
  const pos=[],col=[],idx=[],q=new TH.Color(),v=new TH.Vector3(),n=new TH.Vector3(),m4=new TH.Matrix4(),unit=new TH.BoxGeometry(),up=unit.attributes.position,un=unit.attributes.normal,k=.10+.90*day;
  const O=(w,h,d,color,x,y,z,r=.78,to)=>{
    const o=pos.length/3;q.set(color);if(to)m4.makeRotationY(to[3]).setPosition(to[0],to[1],to[2]);
    for(let i=0;i<24;i++){
      v.set(up.getX(i)*w+x,up.getY(i)*h+y,up.getZ(i)*d+z);n.set(un.getX(i),un.getY(i),un.getZ(i));if(to){v.applyMatrix4(m4);n.transformDirection(m4);}
      const l=r*k*(n.y>.5?1.05:n.y<-.5?.62:1-.12*Math.abs(n.x));pos.push(v.x,v.y,v.z);col.push(q.r*l,q.g*l,q.b*l);
    }
    for(let i=0;i<36;i++)idx.push(o+unit.index.getX(i));
  };
  const slab=0x9e9c90,post=0xd9d7d0;
  O(156,.1,67,0x759453,0,-1.73,39.5);O(82,.1,28,slab,0,-.81,21,.9);
  O(W,.1,3.6,0x7a4a35,X,-.07,8.5);for(let i=0;i<30;i++)O(W,.004,.012,0x4d2d20,X,-.018,6.8+i*.12);
  for(let i=0;i<5;i++)O(W,.154,.34,slab,X,-.09-.15*i,10.46+.34*i,.9);
  O(W,.1,3.6,0x4b4a48,X,H-.01,8.5,1.2);O(W,.34,.16,post,X,H+.05,10.3,.85);
  for(const x of [-19.2,-12.4,-5.6,1.2,8])O(.42,H,.42,post,x,H/2,10.1,.85);
  for(let i=0;i<10;i++){const x=-20.8+i*3.6;put("table-oakt",x,0,8.1,{size:[1.2,.72,.75],c:0xb98a4e});for(const a of [-1,1])for(const s of [-1,1])put("chair-slat",x+a*.3,0,8.1+s*.55,{yaw:s>0?pi:0,c:0xb98a4e});}
  for(const [x,z,ry,w,h] of [[-22.2,39.5,-.395,21.8,20.3],[-28.79,82.8,1.176,85,20.3],[35.1,14.8,pi/2,34,18.6]]){
    const to=[x,-1.72,z,ry];O(w,h,.4,0xd7d6ce,0,h/2,0,.92,to);
    for(let f=0;f<5;f++)O(w-.3,2,.46,0x536c7f,0,h*(f+.49)/5,0,.9,to);
    const c0=Math.round(w/2.5);for(let i=0;i<=c0;i++)O(.25,h,.64,0xd7d6ce,w*(i/c0-.5),h/2,0,.92,to);
  }
  const leaves=unlit(null,new TH.Color().setScalar(.12+.82*day));leaves.alphaTest=.44;leaves.side=TH.DoubleSide;
  const grove=new TH.InstancedMesh(new TH.PlaneGeometry(),leaves,17);
  grove.visible=false;
  leaves.map=new TH.TextureLoader().load("tex/gate-zelkova.webp",()=>{grove.visible=true;})||null;
  if(leaves.map)leaves.map.colorSpace=TH.SRGBColorSpace;
  for(let j=0;j<grove.count;j++){
    const x=-36+j*4.4+rand()*2,z=16+rand()*6+Math.abs(x)*.24,size=5+rand()*4;
    O(.23,4,.23,0x64513d,x,1,z);
    const m=new TH.Matrix4().makeRotationY(pi+(rand()-.5)*.4);
    grove.setMatrixAt(j,m.scale(new TH.Vector3(size*.92,size,1)).setPosition(x,2.85,z));
  }
  const geo=new TH.BufferGeometry(),A=a=>new TH.BufferAttribute(new Float32Array(a),3);geo.setAttribute("position",A(pos));geo.setAttribute("color",A(col));geo.setIndex(idx);unit.dispose();
  c.add(new TH.Mesh(geo,new TH.MeshBasicMaterial({vertexColors:true,toneMapped:false})),0,0,0,{cast:false});
  scene.add(grove);
}
})();
