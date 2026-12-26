/* SNU POSCO Sports Center (71-2): the 3F pool and the 4F overlook.
   Sources: spolex.snu.ac.kr/intro/intro01.php (floors, photos), SNU News 2024-07 on the reopened pool
   (www.snunews.com/news/articleView.html?idxno=33285) and the contractor's 2024 completion photos.
   Nine 25 m lanes under a white barrel vault that comes down to the deck: deep and twin arches 2.7 m apart,
   a gridded skylight over the middle half, two large ducts, a glazed far end facing trees.
   Estimated: vault section (half width 14.6, crown 10.2), 2.25 m lanes, the wall under the overlook, the PT room plan.
   The swim is a pacing game. Timing uses game seconds, not a physical stopwatch. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-pool"])return;
const {L}=PlayKit,pi=Math.PI,tau=pi*2,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const pool=L("3층 수영장","3F Pool"),view=L("4층 수영장 전망대","4F Pool Overlook");
const start=L("25m 출발","Start 25 m"),replay=L("기록 재생","Replay swim"),exit=L("출구","Exit");
const best=L("최고 기록","Personal best"),pace=L("목표 시간","Target time"),camera=L("관람 시점","Replay camera");
const empty=L("3층 5번 레인에서 먼저 완주해 보세요.","Finish lane 5 on the third floor first.");
const time=t=>t.toFixed(2)+" s";
const goals=[18,15,13];
const splits=L("구간 기록","Split times");
function halves(last){
  return time(last.half)+"   /   "+time(last.time-last.half);
}
// Vault section: half ellipse. t is the angle in degrees from the right deck, d the distance inside the lining.
const VW=14.6,VH=10.2,BAY=2.7,Z0=-17;
const vault=(t,d=0)=>{const a=Math.cos(t*pi/180),b=Math.sin(t*pi/180),n=Math.hypot(a/VW,b/VH);return [VW*a-a/VW/n*d,VH*b-b/VH/n*d];};
for(const upper of [false,true]){
  const id=upper?"gw-poolview":"gw-pool",to=upper?"gw-pool":"gw-poolview";
  const lift=upper?pool:view,main=upper?replay:start;
  const cam=(id,n,pitch,yaw=0)=>({id,walk:id,n,pitch,yaw});
  const front=upper?13.86:-17;
  Rooms.register(id,{
    dong:"71-2",floor:upper?4:3,n:upper?view:pool,icon:"🏊",first:true,batch:true,
    kits:["in-art-pool","indoor-fix","indoor-door"],...(upper?{light:"gw-pool",level:()=>4}:{}),
    sub:upper?L("난간에서 마지막 25m 기록을 다시 보세요","Replay your last swim at the railing"):
      L("5번 레인에서 시작하고 박자에 맞춰 누르세요","Start at lane 5 and tap in rhythm"),
    bounds:{x0:-14,x1:14,z0:front,z1:20.65},h:upper?6.2:10.2,far:120,bright:upper?1.2:1.35,
    spawn:upper?{x:0,z:16.85,cam:0,pitch:.26}:{x:0,z:17.92,cam:0,pitch:.03},
    liftSpawn:upper?{x:7.2,z:18.2,cam:.5,pitch:.12}:{x:6.1,z:18.47,cam:.72,pitch:.05},
    cams:[cam("lane",main,upper?.35:.16),cam("settings",upper?camera:pace,upper?.30:.04),
      cam("record",best,upper?.30:.04),cam("lift",lift,-.10,pi),cam("exit",exit,-.10,pi),
      ...(upper?[]:[cam("splits",splits,-.16)])],
    *build(c){
      const {TH:T,visitData:data,box:B,panel:P,tex,spot,solid,surf}=c,A=window.ArtRooms(c),up=upper?4:0,y=0;
      data.goal??=0;data.side??=false;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const kit={...c,A,upper,y,flat,white:surf("paint",{c:0xe9ebe6}),steel:A.steel,dark:A.dark};
      yield* hall(kit);
      basin(kit);yield;
      if(upper){
        A.lift(8,20.655,pi,lift,"4F",4);A.door(11.6,20.60,pi,exit,{y:4});
        solid(-14,6.1,17.42,20.65);solid(6.1,9.3,20.1,20.65);solid(10.5,12.7,20.2,20.65);
      }else{
        A.lift(8,20.618,pi,lift,"3F");A.door(0,20.56,pi,exit);
        solid(6.75,9.25,20.2,20.65);solid(-1.1,1.1,20.3,20.65);
      }
      const ex=upper?11.6:0;
      spot({id:"lift",x:8,z:18.99,r:.62,n:lift,pick:[8,up+1.25,20.5,2.0,2.5,.4],fn(){IndoorAccess.goFloor(id,to);return false;}});
      spot({id:"exit",x:ex,z:18.99,r:.38,n:exit,pick:[ex,up+1.25,20.5,2.1,2.5,.42],fn(){Rooms.close();return false;}});
      const boards=[];
      for(const s of sides){
        // Free-standing display on a white post, one for the target and one for the best time.
        const x=5.75*s,z=14.62,h=upper?1.02:1.45,rx=upper?-.62:-.10;
        const g=c.group(x,up+h,z+.035);g.rotation.x=rx;
        B(1.26,.90,.05,kit.white,0,0,0,{to:g});B(1.30,.03,.07,A.steel,0,.45,0,{to:g});
        const map=tex(512,352,()=>{});P(1.18,.81,flat(0xffffff,map),0,0,.027,{to:g});boards.push(map);
        for(const k of sides)B(.045,h-.02,.045,A.steel,x+k*.36,up+h/2,z);
        B(.95,.03,.46,A.steel,x,up+.015,z);
        solid(x-.62,x+.62,z-.28,z+.28);
        const key=s<0?"settings":"record";
        spot({id:key,x,z:upper?16.4:17,r:.92,pick:[x,up+h,z,1.4,1.1,.6],
          n:s>0?L("기록 확인","Check times"):upper?L("관람 시점 바꾸기","Switch replay camera"):L("목표 시간 바꾸기","Change target time"),
          fn(){
            if(s>0)return data.last?tr(L("최근 기록","Last swim"))+" "+time(data.last.time)+"  /  "+tr(best)+" "+time(data.best):empty;
            if(upper)data.side=!data.side;else data.goal=(data.goal+1)%goals.length;
            update();
            return tr(upper?camera:pace)+"  "+setting();
          }});
      }
      // The finish board stands on the blue cabinet at the far end and is visible from both floors.
      const board=tex(768,216,()=>{}),by=y+1.86;
      const blue=c.mat(0x2a63b8,.45);
      B(2.5,1.18,.56,blue,0,y+.61,-16.42);B(2.56,.05,.60,A.steel,0,y+1.22,-16.42);for(const k of [-.62,0,.62])B(.008,1.02,.012,A.dark,k,y+.62,-16.135,off);
      B(3.44,1.06,.12,A.dark,0,by,-16.50);P(3.34,.94,flat(0xffffff,board),0,by,-16.437);
      if(!upper){
        solid(-1.75,1.75,-17,-16.1);
        spot({id:"splits",x:0,z:-13.85,r:1.16,n:splits,pick:[0,1.4,-16.42,3.4,2.2,.7],
          fn(){return data.last?tr(splits)+"   "+halves(data.last):empty;}});
      }
      function setting(){return upper?tr(data.side?L("측면","Side"):L("위에서","Overhead")):goals[data.goal]+" s";}
      function update(){
        const panel=board.image.getContext("2d");
        panel.fillStyle="#0b0d10";panel.fillRect(0,0,768,216);panel.textAlign="center";
        // Keep both splits in the middle so portrait visitors
        // standing at the end of the lane can see both times at once.
        panel.fillStyle="#7f8b93";panel.font="bold 54px sans-serif";
        panel.fillText("25 m",122,126,190);panel.fillText("5",648,130);
        panel.fillStyle="#2b3238";for(const x of [246,519])panel.fillRect(x,26,3,164);
        const last=data.last;
        if(last){
          for(let i=0;i<2;i++){
            panel.fillStyle="#b9c6cc";panel.font="bold 34px sans-serif";
            panel.fillText(i?"12.5 – 25 m":"0 – 12.5 m",384,40+103*i,225);
            panel.fillStyle="#ff7a3c";panel.font="bold 50px monospace";
            panel.fillText(time(i?last.time-last.half:last.half),384,93+103*i,225);
          }
        }else{
          panel.fillStyle="#b9c6cc";panel.font="bold 50px sans-serif";
          panel.fillText(tr(pace),384,78,224);
          panel.fillStyle="#ff7a3c";panel.font="bold 78px monospace";
          panel.fillText(goals[data.goal]+" s",384,167,224);
        }
        board.needsUpdate=true;
        boards.forEach((map,i)=>{
          const g=map.image.getContext("2d");
          g.fillStyle="#0b0d10";g.fillRect(0,0,512,352);g.textAlign="center";
          g.font="bold 54px sans-serif";g.fillStyle="#b9c6cc";
          g.fillText(tr(i?best:upper?camera:pace),256,80,470);
          g.fillStyle="#ff7a3c";g.font="bold 80px sans-serif";
          g.fillText(i?data.best?time(data.best):"--.-- s":setting(),256,211,470);
          g.fillStyle="#7f8b93";g.font="bold 38px sans-serif";g.fillText(tr(L("5번 레인","Lane 5"))+"   25 m",256,310,470);
          map.needsUpdate=true;
        });
      }
      yield;update();yield;
      if(upper)solid(-14,14,13.86,14.12);
      else{
        solid(-10.38,10.38,-12.93,12.86);
        for(const s of sides)solid(s*12.42,s*14,-17,17.9);
      }
      const swim=swimmer(kit);
      spot({id:"lane",x:0,z:upper?15.88:15.04,r:1.09,n:main,
        pick:upper?[0,4.6,13.95,3.4,1.2,.23]:[0,.1,12.2,2.18,.5,1.4],
        fn(){if(upper&&!data.last)return empty;run(kit,swim,update);return false;}});
      c.host({key:id,role:"student",top:upper?"#285998":"#e36222",x:-2.92,z:15.87,dir:.84,
        name:L("코치에게 묻기","Ask the coach"),
        lines:upper?[L("가운데 난간에서 마지막으로 완주한 경기를 볼 수 있어요.","Replay your last completed swim at the middle railing."),
          L("왼쪽 화면에서 측면과 위쪽 시점을 바꿔 보세요.","Switch between side and overhead views at the left screen.")]:
          [L("주황색 모자가 내 선수예요. 반초 간격으로 누르면 빨라져요.","Look for the orange cap. Tap every half second to speed up."),
           L("왼쪽에서 목표를 고르고 오른쪽에서 최고 기록을 보세요.","Choose your target on the left and check your best on the right.")]});
      solid(-3.14,-2.7,15.65,16.09);
      yield* A.done();
    }
  });
}

/* The hall: deck, vault, skylight, far glazing, overlook slab and the PT room behind it. */
function* hall(c){
  const {TH:T,upper,y,box:B,surf,part,white,steel,dark,A,solid,flat}=c,near=17.95,low=c.low;
  const deck=surf("porcelain",{c:0x8f8b85,s:.5}),tile=surf("tile-white",{c:0xe4e6e2}),stone=surf("porcelain",{c:0x776d60});
  // Deck around the basin; the edge is flush with the water (overflow gutter).
  const X=10.125,Z=12.5,D=[[-14.6,-X,-17,20.7,y],[X,14.6,-17,20.7,y],[-X,X,-17,-Z,y],[-X,X,Z,20.7,y]];
  A.quads(D,deck,{floor:!upper});
  const ring=(a,b,h)=>[[-X-b,-X-a,-Z-b,Z+b,h],[X+a,X+b,-Z-b,Z+b,h],[-X-a,X+a,-Z-b,-Z-a,h],[-X-a,X+a,Z+a,Z+b,h]];
  A.quads(ring(0,.35,y+.006),surf("porcelain",{c:0xd8d1bf,s:.5}));
  const slots=c.tex(64,64,(g,w,h)=>{g.fillStyle="#1d3565";g.fillRect(0,0,w,h);g.fillStyle="#0a1226";for(let i=0;i<4;i++)g.fillRect(3,i*16+3,w-6,8);g.fillStyle="#2f4f8d";for(let i=0;i<4;i++)g.fillRect(3,i*16+1,w-6,2);},1);
  slots.wrapS=slots.wrapT=T.RepeatWrapping;const gm=c.mat(0xffffff,.55,{map:slots}),G=A.quads(ring(.35,.60,y+.005),gm);
  {const p=G.geometry.attributes.position,uv=[];for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),side=i<12;uv.push(side?(Math.abs(x)-X-.35)/.25:(Math.abs(z)-Z-.35)/.25,(side?z:x)/.25);}G.geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));}
  // Vault lining, arches, ties, purlins
  const put=(id,x,h,z,o={})=>part(id,x,y+h,z,{age:.06,...o});
  for(let i=0;i<13;i++){const z=Z0+BAY*(i+.5);put("vault-side",0,0,z);put("vault-grid",0,0,z);if(i)put(i%2?"arch-deep":"arch-twin",0,0,Z0+BAY*i);}
  for(const s of sides)for(const t of [17,37,59,79]){const [x,h]=vault(t,.17);B(.10,.20,34.9,white,s*x,y+h,.48,{rz:s*(t-90)*pi/180,cast:false});}
  yield;
  // Daylight panes: skylight cells and the low strip windows behind the glass rail
  const pv=[],quad=(a,b,z0,z1,d,s=1)=>{const [x0,h0]=vault(a,d),[x1,h1]=vault(b,d),q=[[x0,h0,z0],[x1,h1,z0],[x1,h1,z1],[x0,h0,z0],[x1,h1,z1],[x0,h0,z1]];for(const [x,h,z] of s>0?q:q.reverse())pv.push(x*s,y+h,z);};
  for(let i=0;i<10;i++)quad(61+5.8*i,66.8+5.8*i,Z0,near+.15,-.03);
  for(const s of sides)for(let i=0;i<13;i++)quad(2,6.4,Z0+BAY*i+.22,Z0+BAY*(i+1)-.22,.05,s);
  const pg=new T.BufferGeometry();pg.setAttribute("position",new T.Float32BufferAttribute(pv,3));pg.computeVertexNormals();
  const pane=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),pm=new T.Mesh(pg,pane);c.scene.add(pm);
  for(const s of sides)for(let i=0;i<13;i++)c.window(s*14.42,y+.73,Z0+BAY*(i+.5),2.2,.72,{ry:-s*pi/2,sky:1});
  // the daylight itself sits on the panes, four strips across the vault
  for(let j=0;j<4;j++){const t=61+14.5*j,[x,h]=vault(t+7.25),w=vault(t)[0]-vault(t+14.5)[0];for(let i=0;i<13;i++)c.lamp(x,y+h+.03,Z0+BAY*(i+.5),w,2.5,{c:0xf2f7ff,i:1.5,down:1});}
  // and a weak sheet of sky above the vault, so that probes just outside the skylight are not black
  for(const s of sides)A.strip(s*4,y+10.6,Z0+17.5,8,35,8.75,{c:0xf2f7ff,i:.28,down:1});
  // Ducts: big round white, square galvanised with black nozzles, slim silver ones feeding from the far fans
  for(const s of sides){
    const [ax,ah]=vault(56,1.16),[bx,bh]=vault(42,.98),yaw=-s*pi/2;
    for(let i=0;i<12;i++){const z=Z0+1.6+BAY*(i+.5);put("duct-white",s*ax,ah,z,{yaw});put("duct-galv",s*bx,bh,z,{yaw,tilt:[0,0]});if(i<11)put("duct-slim",s*1.2,7.12,z+.45,{yaw:s*pi/2});}
    for(let i=1;i<10;i++){const [x,h]=vault(33,.72);put("flood-light",s*x,h,Z0+BAY*(i+.5),{yaw});}// off in daylight
  }
  yield;
  // Far end: glazing with nine heavy mullions, fan deck, ladder
  const top=x=>VH*Math.sqrt(Math.max(0,1-(x/VW)**2)),wide=h=>VW*Math.sqrt(Math.max(0,1-(h/VH)**2));
  for(let k=-9;k<=9;k++){const x=k*1.45,h=top(x);if(h<.6)continue;k%2?B(.055,h,.09,white,x,y+h/2,-17,off):B(.17,h,.24,white,x,y+h/2,-17,off);}
  for(const h of [.09,2.5,5,7.5])B(2*wide(h),h<1?.18:.09,.16,white,0,y+h,-17,off);
  A.glaze(0,y+4.6,-17,24,9,4.5,{ry:0,sky:1});
  put("fan-deck",0,6.56,-16.05);for(const s of sides){B(.03,6.5,.04,steel,3.25+s*.2,y+3.25,-16.3);B(.05,.05,.9,white,s*2.4,y+6.42,-16.55,off);}for(let k=1;k<21;k++)B(.4,.022,.03,steel,3.25,y+k*.31,-16.3,off);
  // Outside: trees close to the glass, a white building behind them on the right
  A.sky(0,y+9,-46,150,46);const wall=A.out(flat(0xb9bdb9)),glz=A.out(flat(0x5d6f79)),roof=A.out(flat(0xc3c8c6)),soil=A.out(flat(0x55603f));
  B(30,12,8,wall,9,y+4.6,-39,off);for(let j=0;j<4;j++)for(let i=0;i<9;i++)B(2.2,1.35,.1,glz,-3.6+i*3.15,y+1.6+j*2.6,-34.95,off);B(16,.35,9,roof,24,y+3.6,-30,off);B(120,.1,30,soil,0,y-.4,-32,off);
  A.woods([-18,18,-1.4,3.3,-22,-18.8],150,2.6,{seed:71});A.woods([-28,-4,-1,6.6,-30,-23],110,3.6,{seed:9});A.woods([-4,30,-1.4,3.9,-28,-22],90,3.1,{seed:33,c:0xe6f0d8});
  yield;
  // Side rails, chairs, guards, corner units
  for(const s of sides){
    const yaw=-s*pi/2,n=22,l=1.34;for(let i=0;i<n;i++)put("rail-glass",s*12.62,0,-16.2+l*(i+.5),{yaw,size:[l,1,1]});
    for(const z of [-14.2,-13.3,-9.8,-6.4,-5.5,-1.9,3.3,4.2,7.9,11.1,12])put("chair-patio",s*12.12,0,z+s*.2,{yaw:yaw+((z*7)%1)*.24,c:0xf0f0ec});
    put("guard-chair",s*11.95,0,s<0?.6:-.4,{yaw,c:s<0?0xc8262b:0xe07b2a});
    for(let i=0;i<7;i++)put("rail-glass",s*(3.2+l*(i+.5)),0,-16.32,{size:[l,1,1]});
    put("ac-tower",s*11.7,0,-15.7,{yaw:-s*.32});const k=c.mat(0x2a63b8,.45);B(1.0,.62,.6,k,s*10.45,y+.31,-15.8);B(1.04,.03,.64,k,s*10.45,y+.635,-15.8);
    if(!upper){solid(s*3.1,s*12.6,-17,-16.12);solid(s*9.9,s*12.6,-16.4,-15.4);for(const z of [-14.2,-13.3,-9.8,-6.4,-5.5,-1.9,3.3,4.2,7.9,11.1,12])solid(s*11.88,s*12.5,z+s*.2-.24,z+s*.2+.24);solid(s*11.42,s*12.5,s<0?.1:-.9,s<0?1.1:.1);}
    for(const z of [-11.25,11.25])put("ladder-pool",s*X,0,z,{yaw});
    // Backstroke flags 5 m from both ends
    for(const z of [-7.5,7.5]){c.cyl(.026,.026,2.3,steel,s*11.0,y+1.15,z);c.cyl(.09,.11,.03,steel,s*11.0,y+.015,z);if(!upper)solid(s*10.94,s*11.06,z-.06,z+.06);}
  }
  for(const z of [-7.5,7.5]){B(22,.012,.012,white,0,y+2.24,z,off);for(let j=0;j<35;j++)put("flag-swim",(j-17)*.62,2.235,z,{c:j%2?0xf2f2ee:0x1f5fae,yaw:(j%3-1)*.10});}
  // Lane ropes: 5 m of red at both ends, yellow and blue between
  for(let j=1;j<9;j++)for(let k=0;k<50;k++)put("lane-float",(j-4.5)*2.25,-.022,-12.25+k*.5,{yaw:pi/2,c:k<10||k>=40?0xc8262b:k%2?0x1f5fae:0xe9c22c});
  yield;
  // White lane signs on the near deck, two illustrated safety banners
  const free=L("자유수영","Free swim"),lv=[L("상급","Advanced"),L("중급","Intermediate"),L("초급","Beginner")];
  [-9,-4.5,4.5].forEach((x,i)=>{put("sign-taper",x,0,13.62);A.sign([{t:free,s:1.1},{t:lv[i],s:1.3,c:"#1f5fae"},{t:"▼",s:.8,c:"#1f5fae"}],x,y+.78,13.745,.26,.54,{rx:-.052,bg:"#f1f1ed",scale:1.3});if(!upper)solid(x-.24,x+.24,13.46,13.78);});
  for(let i=0;i<9;i++)for(const s of sides)A.sign([String(i+1)],(i-4)*2.25,y+.012,s*(Z+.175),.26,.26,{rx:-pi/2,ry:0,bg:"#d8d1bf",fg:"#1b2a4a"});
  yield;
  const rules=(x,z,ry,h)=>{B(.66,.05,.24,steel,x,y+h-1.0,z);A.sign([{t:L("안전 수칙","Pool safety"),s:.9,c:"#ffffff"},{t:" ",s:3.6},{t:L("뛰지 않기","No running"),s:.6},{t:L("뛰어들지 않기","No diving"),s:.6},{t:L("준비 운동 먼저","Warm up first"),s:.6}],x,y+h,z+.03*Math.cos(ry),.60,1.9,{ry,bg:"#f4f7f8",draw(g,u,v,w,k){
    g.fillStyle="#1f6fb8";g.fillRect(u,v,w,k*.20);g.lineWidth=w*.045;g.strokeStyle="#c92a22";for(let i=0;i<2;i++){const a=u+w*(.28+.44*i),b=v+k*.40,r=w*.19;g.fillStyle="#26384a";g.beginPath();g.arc(a,b-r*.45,r*.17,0,tau);g.fill();g.lineWidth=w*.04;g.strokeStyle="#26384a";g.beginPath();g.moveTo(a,b-r*.25);g.lineTo(a+(i?r*.35:0),b+r*.2);g.lineTo(a-r*.3,b+r*.62);g.moveTo(a+(i?r*.35:0),b+r*.2);g.lineTo(a+r*.42,b+r*.55);g.moveTo(a-r*.4,b);g.lineTo(a+r*.45,b-r*(i?.35:.1));g.stroke();g.strokeStyle="#c92a22";g.lineWidth=w*.035;g.beginPath();g.arc(a,b,r,0,tau);g.moveTo(a-r*.7,b-r*.7);g.lineTo(a+r*.7,b+r*.7);g.stroke();}
    g.strokeStyle="#cfd8dc";g.lineWidth=2;g.strokeRect(u+1,v+1,w-2,k-2);}});};
  rules(-7.7,-15.95,0,1.02);rules(7.7,-15.95,0,1.02);
  yield;
  // Near end: white tiled wall with changing-room doors below, overlook slab and the PT room above
  if(!upper){
    B(29.4,3.62,.2,tile,0,1.81,20.72);for(const s of sides)B(.5,3.62,2.85,tile,s*14.25,1.81,19.28);
    [[-5.2,L("여자 탈의실","Women's lockers")],[-8.8,L("남자 탈의실","Men's lockers")]].forEach(([x,n],i)=>{B(1.5,2.3,.06,surf("tile-white",{c:0x9aa1a3}),x,1.15,20.63,off);B(1.62,.09,.14,steel,x,2.32,20.6);for(const s of sides)B(.07,2.3,.14,steel,x+s*.78,1.15,20.6);A.sign([n],x,2.62,20.6,1.1,.26,{ry:pi,bg:i?"#2f5f9e":"#a23a4f",fg:"#ffffff"});});
    for(let i=0;i<5;i++)for(const z of [15.6,18.6]){part("light-line",-10+5*i,3.6,z,{size:[2.4,1,1],c:0xffffff,age:.05});}
    for(const z of [15.6,18.6])A.strip(0,3.53,z,22.4,.06,2.5,{c:0xfff8ec,i:11,down:1});
  }
  yield;
  B(29.2,.42,7.0,white,0,y+3.79,17.36,off);// overlook slab
  A.quads([[-14.6,14.6,13.86,17.5,y+4.004]],stone,{floor:upper});
  B(29.2,.10,.16,surf("porcelain",{c:0x8d877c}),0,y+4.05,13.95,off);
  for(let i=0;i<21;i++)put("rail-glass",-13.8+1.38*i,4.0,14.0,{yaw:pi,size:[1.38,1,1]});
  // Aluminium glass wall, tympanum above it
  const gz=17.5,alu=surf("paint",{c:0xc9cdce});
  for(let x=-14;x<=6.3;x+=1.45)B(.06,2.9,.10,alu,x,y+5.45,gz,off);for(const h of [4.05,6.1,6.9])B(20.4,.07,.10,alu,-3.95,y+h,gz,off);
  const gl=c.panel(20.4,2.85,A.glass,-3.95,y+5.47,gz);gl.userData.live=true;
  const V=[],F=[];for(let i=0;i<=30;i++){const [x,h]=vault(180*i/30);V.push(x,y+Math.max(h,6.94),near-.08,x,y+6.92,near-.08);if(i)F.push(2*i-2,2*i-1,2*i,2*i,2*i-1,2*i+1);}
  const eg=new T.BufferGeometry();eg.setAttribute("position",new T.Float32BufferAttribute(V,3));eg.setIndex(F);eg.computeVertexNormals();const em=surf("paint",{c:0xe4e7e1});em.side=T.DoubleSide;const end=new T.Mesh(eg,em);c.scene.add(end);
  B(29.2,.12,.9,white,0,y+6.96,17.72,off);
  yield;
  // PT room: rubber floor, rows of tube lights, treadmills facing the pool
  const pw=surf("paint",{c:0xe7e6e0}),rub=surf("rubber",{c:0x2a2b2d});
  A.quads([[-14,6.1,17.5,26,y+4.002]],rub);B(20.3,.1,8.6,surf("ceil-tile",{c:0xeceae4}),-3.95,y+7.0,21.8,off);B(20.3,3,.15,pw,-3.95,y+5.5,26,off);B(.15,3,8.5,pw,-14.05,y+5.5,21.75,off);B(.15,3,8.5,pw,6.1,y+5.5,21.75,off);
  for(let i=0;i<5;i++)for(let k=0;k<3;k++){part("light-line",-12+4*i,y+6.95,18.9+2.5*k,{size:[2.4,1,1],c:0xffffff,age:.05});if(!i)A.strip(-4,y+6.88,18.9+2.5*k,18.4,.06,3,{c:0xffffff,i:10,down:1});}
  for(let i=0;i<8;i++)put("treadmill",-12.6+1.75*i,4,19.2,{yaw:pi});for(let i=0;i<7;i++)put("bike-gym",-12+1.9*i,4,22.2,{yaw:pi});
  // lobby beside the PT room
  A.quads([[6.1,14.6,17.5,20.7,y+4.004]],stone,{floor:upper});B(8.6,3,.16,pw,10.3,y+5.5,20.74,off);B(.16,3,3.2,pw,14.1,y+5.5,19.1,off);B(8.6,.1,3.4,surf("ceil-tile",{c:0xeceae4}),10.3,y+6.98,19.1,off);
  for(const x of [8,11.6]){part("light-line",x,y+6.92,18.6,{size:[1.2,1,1],c:0xffffff,age:.05});c.lamp(x,y+6.85,18.6,1.2,.06,{c:0xfff8ec,i:14,down:1});}
  if(upper){
    solid(6.0,6.2,17.4,20.65);B(.44,.5,.34,dark,-13.3,4.25,14.75);B(.40,.46,.02,c.mat(0x111213,.9),-13.3,4.25,14.93,off);
  }
  c.sky=d=>pane.color.setHex(d.night?0x26344c:d.wet?0xaebcc4:d.dusk?0xffd9ae:0xfbfdfc);A.day(c.sky);
}

/* Basin and water. Two shaders: tiled walls with lane lines and caustics, and a surface that
   reflects the skylight grid and the far glazing by intersecting the vault analytically (no extra render). */
function basin(c){
  const {TH:T,y,A,scene}=c,X=10.125,Z=12.5,D=1.0,W=y-.018;
  const u={t:{value:0},sky:{value:new T.Color(1,1,1)},yard:{value:new T.Color(1,1,1)}};
  const P=[],N=[],q=(a,b,e,d,n)=>{for(const p of [a,b,e,a,e,d]){P.push(...p);N.push(...n);}};
  const x=X,z=Z,h=y,f=y-D;q([-x,f,z],[x,f,z],[x,f,-z],[-x,f,-z],[0,1,0]);q([-x,f,-z],[x,f,-z],[x,h,-z],[-x,h,-z],[0,0,1]);q([x,f,z],[-x,f,z],[-x,h,z],[x,h,z],[0,0,-1]);q([-x,f,z],[-x,f,-z],[-x,h,-z],[-x,h,z],[1,0,0]);q([x,f,-z],[x,f,z],[x,h,z],[x,h,-z],[-1,0,0]);
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(N,3));
  const vs="varying vec3 w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*p;}",tail="\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
  const bed=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:`varying vec3 w,n;uniform float t;uniform vec3 sky;
float cau(vec2 p){float a=sin(p.x+1.7*sin(p.y*.8+t))+sin(p.y*1.3+1.1*sin(p.x*.9-t*.8))+sin(p.x*1.6-p.y*1.2+t*.6);return exp(-a*a*5.);}
void main(){float far=clamp(distance(w,cameraPosition)*.045,0.,1.);
 vec2 k=.5+.5*vec2(sin(w.z*2.7+t*1.1),sin(w.x*2.9-t*.9));vec3 q=w;q.x+=(.02+.06*far)*sin(w.z*3.1+t*1.6+k.x*2.);q.z+=(.02+.05*far)*sin(w.x*3.7-t*1.3+k.y*2.);
 vec2 s=abs(n.y)>.5?q.xz:abs(n.z)>.5?q.xy:q.zy;
 vec3 c=vec3(.20,.66,.84);vec2 e=abs(fract(s/.25)-.5)*.25,fw=fwidth(s);float d=min(e.x,e.y);c*=mix(1.,.80,smoothstep(.125-.006-max(fw.x,fw.y),.125,max(e.x,e.y))*(1.-far));
 float l=abs(fract(q.x/2.25+.5)-.5)*2.25,b=0.;
 if(n.y>.5){b=max(step(l,.125)*step(abs(q.z),10.5),step(l,.5)*step(abs(abs(q.z)-10.5),.125));}
 else if(abs(n.z)>.5){float v=q.y-(${y.toFixed(2)});b=max(step(l,.125)*step(v,-.12)*step(-.86,v),step(l,.42)*step(abs(v+.42),.10));}
 c=mix(c,vec3(.018,.040,.115),b);
 float r=cau(w.xz*2.6)*.65+cau(w.zx*3.4+3.)*.5;c*=.60+.24*smoothstep(-14.,14.,-w.z)+r*(n.y>.5?.62:.30);
 gl_FragColor=vec4(c*sky*.86,1.);${tail}}`}));
  bed.userData.live=true;scene.add(bed);
  const sg=new T.PlaneGeometry(2*X,2*Z).rotateX(-pi/2);
  const surf=new T.Mesh(sg,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,vertexShader:vs,fragmentShader:`varying vec3 w,n;uniform float t;uniform vec3 sky,yard;
vec2 wave(vec2 p){vec2 g=vec2(0.);float a=.026,f=1.7,r=.4;for(int i=0;i<6;i++){vec2 d=vec2(cos(r),sin(r));g+=d*a*cos(dot(d,p)*f+t*(.9+f*.28));r+=2.17;f*=1.42;a*=.84;}return g;}
void main(){vec3 V=w-cameraPosition;float L=length(V);V/=L;vec2 g=wave(w.xz)/(1.+L*.05);vec3 N=normalize(vec3(-g.x,1.,-g.y)),R=reflect(V,N);R.y=abs(R.y)+.002;
 float F=.025+.975*pow(1.-clamp(dot(-V,N),0.,1.),5.);vec2 k=1./vec2(${(VW*VW).toFixed(2)},${(VH*VH).toFixed(2)});
 float a=R.x*R.x*k.x+R.y*R.y*k.y,b=w.x*R.x*k.x,e=w.x*w.x*k.x-1.,s=(-b+sqrt(max(b*b-a*e,0.)))/a;vec3 p=vec3(w.x,0.,w.z)+R*s,C;
 if(p.z<-17.){float m=(-17.-w.z)/R.z;p=vec3(w.x,0.,w.z)+R*m;C=mix(vec3(.13,.19,.09),vec3(.80,.90,.95),smoothstep(3.6,6.5,p.y+sin(p.x*1.7)*.7))*yard;C=mix(C,vec3(.7)*sky,step(abs(fract(p.x/2.9+.5)-.5)*2.9,.10));}
 else if(p.z>17.4){C=vec3(.42,.41,.38)*sky;}
 else{float q=degrees(atan(p.y/${VH.toFixed(1)},p.x/${VW.toFixed(1)}));vec2 z=abs(fract(vec2((q-61.)/5.8,(p.z+17.)/1.35))-.5);float r=step(.46,max(z.x,z.y)),in1=step(61.,q)*step(q,119.);
  C=mix(vec3(.52,.55,.53)*(.8+.2*step(.3,fract(q*.75))),mix(vec3(1.25),vec3(.62),r),in1)*sky;C*=1.-.35*step(abs(fract((p.z+17.)/2.7+.5)-.5)*2.7,.16);}
 float T1=exp(-.36/max(.12,-V.y));vec3 S=vec3(.018,.38,.54)*sky;float A=1.-(1.-F)*T1;
 gl_FragColor=vec4((C*F+(1.-F)*(1.-T1)*S)/A,A);${tail}gl_FragColor.rgb*=A;}`}));
  surf.position.set(0,W,0);surf.renderOrder=1;surf.userData.live=true;scene.add(surf);
  c.anim(t=>{u.t.value=t;});
  A.day(d=>{u.sky.value.set(d.night?0x5f7290:d.wet?0xb9c4c8:d.dusk?0xffe0bd:0xffffff);u.yard.value.set(d.out);});
}

// Articulated freestyle figure in a full-length suit. Above-water recovery
// alternates with the pull below the surface. Reuse the geometry for the cap,
// limbs and a small wake; nothing new is allocated for each stroke.
// The joints are plain nodes. Two instanced meshes, body and spray, copy them,
// so the whole figure costs two draw calls.
function swimmer(c){
  const {TH:T,y,mat:M,flat}=c;
  const group=c.group(0,y+.07,11.54);group.userData.live=true;group.visible=false;
  const suit=0x152f4d,stripe=0x2c95ae,cap=0xff6422,foam=null,parts=[[],[]];
  const sphere=new T.SphereGeometry(1,12,8);
  const oval=(to,m,x,h,z,a,b,d)=>{
    const node=new T.Object3D();node.position.set(x,h,z);node.scale.set(a,b,d);to.add(node);parts[m===foam?1:0].push([node,m]);return node;
  };
  const body=c.group(0,0,0,0,group);
  oval(body,suit,0,0,-.13,.213,.143,.451);
  oval(body,stripe,0,.061,-.34,.242,.095,.14);
  oval(body,cap,0,.05,-.566,.13,.151,.17);
  oval(body,suit,0,.039,-.696,.102,.069,.064);
  const arms=[],legs=[],spray=[];
  for(const s of sides){
    const arm=c.group(s*.216,0,-.39,0,body);
    oval(arm,suit,0,0,-.155,.07,.069,.19);
    const elbow=c.group(0,0,-.306,0,arm);
    oval(elbow,stripe,0,0,-.187,.059,.049,.213);
    const leg=c.group(s*.091,0,.147,0,group);
    oval(leg,suit,0,0,.21,.089,.084,.275);
    const knee=c.group(0,0,.45,0,leg);
    oval(knee,suit,0,0,.184,.065,.065,.231);
    oval(knee,stripe,0,.026,.436,.062,.049,.125);
    arms.push({arm,elbow});legs.push({leg,knee});
    for(let j=0;j<5;j++)spray.push(oval(group,foam,0,0,0,.043,.017,.082));
  }
  const marker=c.box(1.82,.027,.114,flat(0xffbd38),0,y+.065,12.42,off);
  marker.userData.live=true;marker.visible=false;
  const tone=new T.Color(),drawn=[M(0xffffff,.6,{flatShading:false}),flat(0xc9ffff)].map((m,k)=>{
    const mesh=new T.InstancedMesh(sphere,m,parts[k].length);
    mesh.frustumCulled=mesh.visible=false;mesh.userData.live=true;c.scene.add(mesh);
    if(!k)parts[0].forEach(([,color],i)=>mesh.setColorAt(i,tone.setHex(color)));
    return mesh;
  });
  const show=v=>{group.visible=marker.visible=v;for(const mesh of drawn)mesh.visible=v;};
  return {
    hide(){show(false);},
    pose(t,d,goal){
      show(true);
      group.position.z=11.32-d*.914;
      marker.position.z=12.42-24.84*Math.min(1,t/goal);
      const a=d*2.98;
      body.rotation.z=.32*Math.sin(a);
      group.position.y=y+.045+.018*Math.sin(2*a);
      for(let i=0;i<2;i++){
        const p=a+i*pi,k=3*a+i*pi;
        // Upper arm moves from extension to submerged pull, then recovery.
        arms[i].arm.rotation.x=-p;
        arms[i].arm.rotation.y=sides[i]*.26*Math.sin(p);
        arms[i].elbow.rotation.x=-.22-1.13*Math.max(0,-Math.sin(p));
        legs[i].leg.rotation.x=.179*Math.sin(k);
        legs[i].knee.rotation.x=-.23*Math.max(0,Math.sin(k+.6));
      }
      for(let j=0;j<spray.length;j++){
        const f=(j*.173+t*1.67)%1;
        spray[j].position.set((j%2?1:-1)*(.13+.34*f),.018+.092*Math.sin(f*pi),.8+1.07*f);
      }
      group.updateWorldMatrix(true,true);
      drawn.forEach((mesh,k)=>{
        parts[k].forEach(([node],i)=>mesh.setMatrixAt(i,node.matrixWorld));
        mesh.instanceMatrix.needsUpdate=true;
      });
    }
  };
}

function run(c,swim,update){
  const {upper,visitData:data,y}=c,last=data.last;
  const goal=upper?last.goal:goals[data.goal],samples=[0];
  const stroke=L("팔 젓기","Stroke"),back=L("걷기로 돌아가기","Back to deck"),pause=L("일시 정지","Pause"),play=L("계속 보기","Resume");
  let t=0,d=0,half=0,boost=0,press=-1,paused=false,done=false,finish,whole=-1;
  const action={n:upper?pause:stroke,fn(s){
    if(done){finish();return false;}
    if(upper){paused=!paused;s.n=paused?play:pause;return false;}
    const delta=t-press;
    if(delta>=.32){
      boost=delta<.8?1:.58;
      press=t;
    }
    return false;
  }};
  function track(dt,cam){
    if(done||paused)return;
    if(upper){
      t=Math.min(last.time,t+dt);
      const i=Math.min(Math.floor(t*10),last.samples.length-2);
      const end=i===last.samples.length-2?last.time:(i+1)/10;
      const a=last.samples[i],b=last.samples[i+1];
      d=t>=last.time?25:a+(b-a)*(t-i/10)/Math.max(.00001,end-i/10);
    }else{
      // Fixed integration steps bound the error when rendering is slow.
      for(let left=dt;left>1e-8&&d<25;){
        const speed=1.28+.97*boost;
        const step=Math.min(left,.02,(25-d)/speed);
        const previous=d;
        t+=step;left-=step;d+=speed*step;boost=Math.max(0,boost-.81*step);
        if(previous<12.5&&d>=12.5)half=t-(d-12.5)/speed;
        if(t>=samples.length/10){
          samples.push(previous+speed*(step-(t-samples.length/10)));
        }
      }
      if(d>=25-1e-7){
        d=25;
        if((samples.length-1)/10<t-1e-7)samples.push(25);
        else samples[samples.length-1]=25;
        data.last={time:t,half,goal,samples};data.best=Math.min(data.best??Infinity,t);
        update();
      }
    }
    swim.pose(t,d,goal);
    const z=11.32-d*.914;
    if(upper&&data.side){
      cam.position.set(6.4,y+3.51,z);cam.lookAt(0,y,z);
    }else{
      cam.position.set(0,y+(upper?6.82:1.93),z+(upper?1.21:3.37));cam.lookAt(0,y,z-(upper?.22:1.09));
    }
    if(d>=25){
      done=true;action.n=back;
      const result=upper?replay:t<=goal?L("목표 달성","Target met"):L("완주","Finished");
      Rooms.note(tr(result)+"   "+time(t)+"   /   "+tr(best)+" "+time(data.best),8000);
    }else if(!upper&&whole!==Math.floor(d)){
      whole=Math.floor(d);action.n=tr(stroke)+"   "+whole+" / 25 m";
    }
  }
  finish=c.follow(action,track,()=>swim.hide());
  Rooms.note(tr(upper?replay:L("반초마다 눌러 노란 선을 앞질러 보세요","Tap every half second to beat the yellow line"))+"   "+goal+" s",2900);
}
})();
