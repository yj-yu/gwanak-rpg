/* 여러 건물이 같이 쓰는 1층 로비 (room-atrium.js) window.AtriumRoom
   건물 나이와 재료에 따라 세 가지로 짓는다.
     old    1970년대 콘크리트 건물: 황동 줄눈을 넣은 인조석 바닥, 아래쪽만 짙게 칠한 벽, 낮은 텍스 천장과 네모 판등, 은색 알루미늄 창
     brick  벽돌 건물: 안쪽까지 붉은 벽돌, 화강석 바닥, 흰 석고 천장과 매입등, 짙은 갈색 창틀
     glass  2000년대 이후 유리 건물: 큰 자기질 타일, 노출콘크리트와 나무 벽, 검은 창살 유리벽, 줄 조명
   세 로비 모두 현관 유리문, 승강기, 계단실, 안쪽 복도, 층별 안내판, 게시판, 자판기, 정수기, 분리수거함, 소화전함이 있다.
   구운 빛은 세 가지 모양마다 하나씩(atrium-old, atrium-brick, atrium-glass) 나눠 쓴다. 동마다 다른 것은 색과 글, 작은 작품과 그림뿐이다.
   실내 사진을 구하지 못한 건물이 많아 크기와 배치는 어림이다(재료는 바깥 재료와 지은 때를 따른다). 작은 전시와 그림은 지어낸 것이다. */
(function(){
"use strict";
const KITS=["indoor-door","indoor-fix","indoor-floor","indoor-desk","yard-booth"];
const GLASS=/^(?:4|16-1|32-1|44-1|56-1|105|111|300|314|316)$/,GLASS_NAME=/국제백신|코웨이|삼성전자|혁신센터|체육문화/;
const BRICK=/^(?:65|69|76|113|125|125-1|126|127|131|132|133|138|139|941|941-1)$/,BRICK_NAME=/919|아파트|게스트하우스|어린이집/;
const eraOf=(dong,label)=>GLASS.test(dong)||GLASS_NAME.test(label)?"glass":BRICK.test(dong)||BRICK_NAME.test(label)?"brick":"old";
const SIZE={old:[12.6,10.4,2.95],brick:[13.2,10.8,3.3],glass:[14.4,11.2,4.4]};
function create(dong,label,kind){
  const {L}=window.PlayKit;
  const translate=s=>window.I18N?.lang==="en"?(window.I18N.t?.(s)||s):s;
  let seed=27;
  for(const ch of String(dong||label))seed=(Math.imul(31,seed)+ch.codePointAt(0))>>>0;
  const science=kind==="science",gallery=kind==="gallery",social=kind==="social";
  const accent=science?0x126574:gallery?0x9d341e:social?0x43533e:[0x205365,0x655259,0x465d4e][seed%3];
  const ex=science?L("빛의 궤도","Orbits of light"):gallery?L("겹친 시간","Layers of time"):social?L("책의 탑","Tower of books"):L("관악의 능선","Gwanak ridgeline");
  const era=eraOf(String(dong||""),String(label||"")),[W,D,H]=SIZE[era],f=-D/2,b=D/2;
  // 작은 전시대, 안내대, 그림 앞
  const px=-2.75,pz=f+3.5,dx=W/2-2.0,dz=b-2.9,az=f+4.55;
  return {
    dong,light:"atrium-"+era,bright:era==="glass"?.88:.95,icon:"🏛️",first:true,batch:true,kits:KITS,bg:0xcfdfe8,far:70,n:label||L("{s}동 로비","Bldg {s} lobby",dong),
    sub:L("1층 로비  작은 전시, {s}","1F lobby  Small exhibit, {s}",translate(ex)),
    h:H,bounds:{x0:-W/2,x1:W/2,z0:f,z1:b},spawn:{x:0,z:b-1.75,yaw:0,cam:.06,pitch:.03},
    cams:[{id:"exhibit",n:ex,pos:[px+1.15,1.5,pz+1.5],look:[px,1.18,pz]},
      {id:"lounge",n:L("창가","Window seats"),pos:[W/2-1.3,1.6,f+1.1],look:[-W/2+1.2,1.0,b-2.4]},
      {id:"sculpture",walk:"sculpture",n:L("회전 작품","Sculpture"),yaw:0,pitch:.16},
      {id:"lighting",walk:"lighting",n:L("조명","Lighting"),yaw:-Math.PI/2,pitch:.24},
      {id:"palette",walk:"palette",n:L("벽 그림","Wall painting"),yaw:-Math.PI/2,pitch:-.02},
      {id:"exit",walk:"exit",n:L("출구","Exit"),yaw:Math.PI,pitch:-.02}],
    build:c=>build(c,{dong,label,L,translate,seed,science,gallery,social,accent,ex,era,W,D,H,f,b,px,pz,dx,dz,az})
  };
}
// 그림판을 그릴 때마다 한 번씩 쉬어(yield) 화면이 멈추지 않게 한다
function* build(c,q){
  const {TH:T,scene,mat,tex,group,panel,solid,spot}=c,{dong,label,L,translate,seed,science,gallery,social,accent,ex,era,W,D,H,f,b,px,pz,dx,dz,az}=q;
  const pi=Math.PI,HP=pi/2,old=era==="old",brick=era==="brick",modern=era==="glass";
  let s=seed;
  const rnd=()=>((s=Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  const box=(w,h,d,m,x,y,z,to,ry=0)=>c.box(w,h,d,m,x,y,z,{to,ry,cast:false});
  const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const part=(id,x,y,z,o)=>c.part(id,x,y,z,{age:.1,...o});

  /* 재료 */
  const dark=mat(0x263036,.45),bronze=mat(0xb08a52,.35,{metalness:.5}),gold=mat(0xe5ae58,.29,{metalness:.15}),cloth=mat(accent,.9),paper=mat(0xf4f1e8,.85),brass=mat(0xb9995a,.35,{metalness:.7});
  const frame=old?0xc6cacc:brick?0x4a3a30:0x26292c,fm=mat(frame,.45,{metalness:.35});
  const wall=c.surf("paint",{c:old?0xe9e6dc:0xefeee9}),floor=old?c.surf("terrazzo",{c:0xc3bfb4,tint:true}):brick?c.surf("granite",{c:0xb3aca1}):c.surf("porcelain",{c:0xb2b3b1});
  const rear=brick?c.surf("brick",{c:0x93503c}):modern?c.surf("conc-form",{c:0xb3b2ae}):wall,left=brick?c.surf("brick",{c:0x93503c}):wall;
  const ceil=old?c.surf("ceil-tile",{c:0xf0eee8}):c.surf("paint",{c:0xf5f4f0});
  const dado=old?c.surf("paint",{c:0x9aa59f}):null,stair=old?c.surf("terrazzo",{c:0xb0aca2,tint:true}):brick?c.surf("granite",{c:0x9d968b}):c.surf("porcelain",{c:0xb4b5b3});

  /* 벽: 구멍 [시작, 끝, 아래, 위] 을 뺀 자리를 두께 있는 상자로 채운다 */
  const TK=.28;
  function side(sd,m,holes=[],y1=H){
    const lr=sd==="L"||sd==="R",len=lr?D:W,out=(lr?W/2:D/2)+TK/2,sg=sd==="L"||sd==="F"?-1:1,e=lr?0:TK;
    const put=(a,z,lo,hi)=>{if(z-a<.004||hi-lo<.004)return;const mid=(a+z)/2,y=(lo+hi)/2;
      if(lr)box(TK,hi-lo,z-a,m,sg*out,y,mid);else box(z-a,hi-lo,TK,m,mid,y,sg*out);};
    let u=-len/2-e;for(const [a,z,lo,hi] of holes){put(u,a,0,y1);put(a,z,0,lo);put(a,z,hi,y1);u=z;}put(u,len/2+e,0,y1);
  }
  c.floor(panel(W,D,floor,0,0,0,{rx:-HP}));
  panel(W,D,ceil,0,H,0,{rx:HP});
  if(old){for(let x=-Math.floor(W/2);x<=W/2;x++)box(.008,.003,D,brass,x+.3,.0006,0);for(let z=-Math.floor(D/2);z<=D/2;z++)box(W,.003,.008,brass,0,.0006,z+.2);}

  /* ── 안쪽 벽: 복도, 승강기, 계단실 ── */
  const ca=-1.25,cb=1.25,ch=2.42,sa=2.15,sb=5.05,sh=old?2.62:brick?2.9:3.4;
  side("F",rear,[[ca,cb,0,ch],[sa,sb,0,sh]]);
  // 복도: 양쪽 문 넷, 끝의 창
  const cd=7.2,cz=f-TK-cd/2,hall=c.surf("vinyl",{c:old?0xb9bdb0:0xbfc1bd});
  panel(cb-ca,cd+TK,hall,0,-.001,cz+TK/2,{rx:-HP});panel(cb-ca,cd,c.surf("ceil-tile",{c:0xf0eee8}),0,ch+.02,cz,{rx:HP});
  for(const k of [-1,1]){
    panel(cd,ch+.02,wall,k*cb,ch/2,cz,{ry:-k*HP});part("skirt",k*cb,0,cz,{size:[cd,1,1],c:0x55534f,yaw:-k*HP});
    for(const [i,z] of [f-1.9,f-5.3].entries())part(i===k*.5+.5?"door-steel-in":"door-wood",k*cb,0,z,{yaw:-k*HP,c:old?0xa98a66:brick?0x7d5b40:0xc49a6c});
  }
  const ez=f-TK-cd;box(cb-ca,.95,.1,wall,0,.475,ez-.05);box(cb-ca,.2,.1,wall,0,ch-.08,ez-.05);for(const k of [-1,1])box(.35,ch,.1,wall,k*1.075,ch/2,ez-.05);
  part("win-slide",0,.95,ez-.05,{size:[1.8,1.38,1],c:frame});c.window(0,1.64,ez+.02,1.8,1.38,{sky:1});
  for(let i=0;i<3;i++){const z=f-1.5-i*2.3;part("light-panel",0,ch+.02,z,{size:[.295,0,1.195],c:0xffffff});c.lamp(0,ch+.008,z,.26,1.16,{c:0xfffaf0});}
  part("exit-hang",0,ch-.34,f-.7,{size:[1,.36,1]});part("extinguisher",cb-.16,0,f-3.4,{yaw:-HP});
  // 승강기
  const ex0=-3.35;part("elev-frame",ex0,0,f,{size:[1,2.1,1]});for(const k of [-1,1])part("elev-leaf",ex0+k*.25,.01,f+.012,{size:[.5,2.09,1]});part("elev-panel",ex0+.82,1.05,f);
  // 계단실: 오른쪽으로 올라 계단참에서 되돌아 오른다. 왼쪽 아래는 분리수거함 자리
  const sm=(sa+sb)/2,n=11,ri=.168,run=.29,sz=f-.35,lz=sz-(n-1)*run,ly=n*ri,ld=1.45,sw=sb-sa,lane=sw/2-.06;
  const shaft=3.75;
  panel(sw,sz-lz+ld+.4,floor,sm,0,(f+lz-ld)/2,{rx:-HP});
  for(const k of [sa,sb])panel(f-TK-lz+ld,shaft,wall,k,shaft/2,(f-TK+lz-ld)/2,{ry:k===sa?HP:-HP});
  panel(sw,shaft-ly-1.0,wall,sm,(shaft+ly+1)/2+.6,lz-ld);panel(sw,ly+.9,wall,sm,(ly+.9)/2,lz-ld);part("win-slide",sm,ly+.9,lz-ld-.04,{size:[sw,1.15,1],c:frame});c.window(sm,ly+1.45,lz-ld+.03,sw,1.1,{sky:1});
  panel(sw,f-TK-lz+ld,ceil,sm,shaft,(f-TK+lz-ld)/2,{rx:HP});if(shaft>sh)panel(sw,shaft-sh,wall,sm,(shaft+sh)/2,f-TK-.004,{ry:pi});
  for(let i=0;i<n;i++){
    const x=sb-lane/2,y=(i+1)*ri,z=sz-i*run;
    if(i<n-1){box(lane,ri,run+.03,stair,x,y-ri/2,z-run/2);box(lane,.006,.035,dark,x,y+.001,z-.03);}
    const y2=ly+(i+1)*ri,z2=lz+i*run;if(i<n-1){box(lane,ri,run+.03,stair,sa+lane/2,y2-ri/2,z2+run/2);}
  }
  box(sw,.16,ld,stair,sm,ly-.08,lz-ld/2);
  for(let i=0;i<3;i++)box(.012,.004,ld,brass,sm,ly+.002,lz-ld/2);
  const slope=Math.atan2(ri,run),len=(n-1)*run/Math.cos(slope),rail=(x,y0,z0,dir)=>{// 계단 옆 난간: 살과 손잡이
    const my=y0+(n-1)*ri/2+.9,mz=z0+dir*(n-1)*run/2,g=group(x,my,mz);g.rotation.x=-dir*slope*-1;
    c.cyl(.022,.022,len+.3,old?mat(0x9a6a40,.5):mat(0xc9cccd,.3,{metalness:.7}),x,my,mz,{rx:HP-dir*slope,cast:false});
    if(modern){const pane=box(.012,.72,len,mat(0xcfe0de,.05,{transparent:true,opacity:.22,depthWrite:false}),x,my-.46,mz);pane.rotation.x=-dir*slope;}
    else for(let i=0;i<n;i++)box(.016,.84,.016,fm,x,y0+i*ri+.5,z0+dir*(i*run+.1));
  };
  rail(sb-lane-.03,0,sz,-1);rail(sa+lane+.03,ly,lz,1);
  const under=box(lane,.12,len+.1,ceil,sa+lane/2,ly+(n-1)*ri/2-.02,lz+(n-1)*run/2);under.rotation.x=-slope;
  part("light-panel",sm,shaft-.005,lz-ld/2,{size:[1.195,0,.295],c:0xffffff});c.lamp(sm,shaft-.02,lz-ld/2,1.16,.26,{c:0xfffaf0});
  part("sort-4",sa+.86,0,f-.95);
  solid(sa,sb,f-.4,f+.05);solid(ca,cb,f-.4,f+.03);
  part("hydrant-box",cb+.46,0,f,{c:old?0xe4e0d4:0xc9cccd});part("aed",-1.72,1.28,f);

  yield;
  // 층별 안내판과 건물 이름
  const card=(w,h,px0,face)=>tex(px0,Math.round(px0*h/w),face);
  const name=translate(label||L("{s}동","Building {s}",dong)),floors=[4,3,2,1];
  part("panel-sign",-5.0,.92,f,{size:[.9,1.4,1],c:modern?0x2f3a45:0xe9e9e5});
  const ink=modern?"#f2f4f4":"#22303a",soft=modern?"#9fb0bb":"#6c7a83";
  panel(.86,1.36,new T.MeshStandardMaterial({map:card(.86,1.36,512,(g,w,h)=>{
    g.fillStyle=modern?"#2f3a45":"#ecebe6";g.fillRect(0,0,w,h);g.fillStyle=ink;
    g.font="bold 92px sans-serif";g.fillText(String(dong||"SNU"),34,112);g.font="bold 30px sans-serif";g.fillText(name,36,160,w-72);
    g.fillStyle=soft;g.fillRect(36,186,w-72,2);g.font="22px sans-serif";g.fillText(translate(L("층별 안내","Floor guide")),36,224);
    floors.forEach((n0,i)=>{const y=270+i*118;g.fillStyle=n0===1?"#c8503c":soft;g.fillRect(36,y,6,84);g.fillStyle=ink;g.font="bold 46px sans-serif";g.fillText(n0+"F",62,y+48);
      g.font="24px sans-serif";g.fillText(translate(n0===1?L("로비, 안내대","Lobby, front desk"):L("강의실, 연구실","Classrooms, labs")),160,y+34,w-200);
      g.fillStyle=soft;for(let k=0;k<4-(i%2);k++){g.fillRect(160+k*44,y+52,30,30);}
      if(n0===1){g.fillStyle="#c8503c";g.font="bold 20px sans-serif";g.fillText(translate(L("현재 위치","You are here")),w-150,y+76,120);}});
  }),roughness:.55}),-5.0,1.62,f+.023);
  panel(2.4,.42,new T.MeshStandardMaterial({transparent:true,depthWrite:false,roughness:.5,map:tex(768,134,(g,w,h)=>{g.fillStyle=brick||modern?"#f7f5ee":"#2b3338";g.textAlign="center";g.font="bold 76px sans-serif";g.fillText(name,w/2,96,w-24);})}),0,ch+(modern?.62:.27),f+.012);

  yield;
  /* ── 현관: 유리문 두 짝, 옆 유리, 위 유리 ── */
  const fw=modern?W-.8:brick?6.6:5.6,fh=modern?H-.35:brick?2.95:2.55,dh=2.3;
  side("B",modern?wall:left===rear&&brick?rear:wall,[[-fw/2,fw/2,0,fh]]);
  const zc=b+TK/2,cols=[-.96,.96];for(let x=.96+(fw/2-.96)/Math.round((fw/2-.96)/1.45);x<fw/2-.05;x+=(fw/2-.96)/Math.round((fw/2-.96)/1.45))cols.push(x,-x);
  cols.push(-fw/2+.03,fw/2-.03);cols.sort((a,z)=>a-z);
  for(const x of cols)part("mullion",x,0,zc,{size:[1,fh,1],c:frame,yaw:pi});
  for(let i=0;i<cols.length-1;i++){
    const a=cols[i]+.03,z=cols[i+1]-.03,m=(a+z)/2,w=z-a,door=Math.abs(m)<.1;
    for(const y of door?[dh+.04,fh-.03]:[.04,dh+.04,fh-.03])part("transom",m,y,zc,{size:[w,1,1],c:frame,yaw:pi});
    if(!door)part("glass-pane",m,.07,zc,{size:[w,dh-.06,1]});if(fh-dh>.3)part("glass-pane",m,dh+.07,zc,{size:[w,fh-dh-.13,1]});
  }
  for(const k of [-1,1]){part("leaf-glass",k*.468,.012,zc,{size:[.925,dh-.03,1]});part("pull-bar",k*.1,.82,zc-.012,{size:[1,.66,1],yaw:pi});}
  c.window(0,fh/2,b-.02,fw-.1,fh-.1,{ry:pi,sky:1});part("exit-hang",0,H-.02-(modern?.62:.30),b-.55,{size:[1,modern?.62:.30,1]});
  const mat2=c.surf("rubber",{c:0x3c4043});c.floor(panel(2.6,1.5,mat2,0,.004,b-.8,{rx:-HP}));
  part("umb-bag",1.75,0,b-.42,{yaw:pi});solid(1.5,2.0,b-.6,b);
  // 문밖 포장과 산기슭
  const ground=c.surf("granite",{c:0xa7a39b});panel(60,12,ground,0,-.02,b+TK+6,{rx:-HP});if(modern)panel(12,60,ground,-W/2-TK-6,-.021,0,{rx:-HP});
  const hill=tex(c.low?512:1024,256,()=>{}),view=basic(0xffffff,hill);{const g=hill.image.getContext("2d"),h=256;// 조금씩 그리며 쉰다
    g.scale((c.low?512:1024)/1024,1);const sky=g.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#9cc4e4");sky.addColorStop(.5,"#e8f1ef");sky.addColorStop(1,"#dbe1b4");g.fillStyle=sky;g.fillRect(0,0,1024,h);
    for(let k=0;k<3;k++){g.fillStyle=["#a9bcbc","#8fa695","#6f8a6c"][k];for(let i=0;i<1024;i+=2)g.fillRect(i,92+27*k+17*Math.sin(.017*i+k)+12*Math.cos(.037*i+seed%7)+2*rnd(),2,200);}
    yield;for(let k=0;k<6;k++){const x=k*190-40+rnd()*40,y=132+rnd()*36;g.fillStyle="#c5c1b1";g.fillRect(x,y,128,140);g.fillStyle="#8b9ca4";for(let i=0;i<8;i++)for(let j=0;j<5;j++)g.fillRect(x+7+i*15,y+10+j*17,10,10);}
    for(let i=0;i<2600;i++){if(i%240===0)yield;const x=rnd()*1024,y=206+50*rnd()+12*Math.sin(x*.025);g.beginPath();g.arc(x,y,2+rnd()*11,0,pi*2);g.fillStyle=["#617e50","#819451","#95a853","#67864a","#789748"][i%5];g.fill();}
  hill.needsUpdate=true;}
  panel(52,12,view,0,4.2,b+12,{ry:pi});panel(52,12,view,-W/2-12,4.2,0,{ry:HP});

  yield;
  /* ── 창가: 앉는 자리 ── */
  if(modern){
    const a=f+1.3,z=b-.35,k=Math.round((z-a)/1.45),u=(z-a)/k,x=-W/2-TK/2;side("L",wall,[[a,z,0,H-.3]]);
    for(let i=0;i<=k;i++)part("mullion",x,0,a+i*u,{size:[1,H-.3,1],c:frame,yaw:HP});
    for(let i=0;i<k;i++)for(const [y,h] of [[.04,2.26],[2.36,H-.3-2.42]]){part("transom",x,y,a+(i+.5)*u,{size:[u-.06,1,1],c:frame,yaw:HP});part("glass-pane",x,y+.03,a+(i+.5)*u,{size:[u-.06,h,1],yaw:HP});}
    box(.14,.07,z-a,fm,x,H-.33,(a+z)/2);c.window(-W/2-.02,(H-.3)/2,(a+z)/2,z-a,H-.4,{ry:HP,sky:1});
  }else{
    const hs=[[f+3.0,f+5.6],[b-3.9,b-1.1]],sill=.86,head=old?2.5:2.7;side("L",left,hs.map(([a,z])=>[a,z,sill,head]));
    for(const [a,z] of hs){const m=(a+z)/2,w=z-a;for(const k of [-1,1])part("win-slide",-W/2-TK/2,sill,m+k*w/4,{size:[w/2,head-sill,1],c:frame,yaw:HP});
      box(.18,.035,w+.06,old?mat(0xd9d6cc,.5):stair,-W/2-.04,sill+.01,m);c.window(-W/2-.02,(sill+head)/2,m,w,head-sill,{ry:HP,sky:1});
      part("fcu",-W/2+.125,0,m-.68,{size:[1.25,1,1],c:0xdedcd3,yaw:HP});part("fcu",-W/2+.125,0,m+.68,{size:[1.25,1,1],c:0xdedcd3,yaw:HP});solid(-W/2,-W/2+.27,m-1.35,m+1.35);}
  }
  const lx=-W/2+(modern?.75:.85),lz0=b-2.5,sofa=old?0x5d6368:brick?0x6d3f33:0x5d6368;
  part("sofa-2",lx,0,lz0-.95,{size:[1.42,1,1],c:sofa,yaw:.0});part("sofa-2",lx,0,lz0+.95,{size:[1.42,1,1],c:sofa,yaw:pi});part("table-low",lx,0,lz0,{size:[.95,.42,.5],c:old?0x7a5a40:0xd8c19c});solid(-W/2,lx+.72,lz0-1.35,lz0+1.35);
  part("plant-palm",-W/2+.65,0,b-.62,{c:0xefece4,s:old?.95:1.08});solid(-W/2,-W/2+1,b-1,b);
  // 자판기와 정수기: 승강기 옆 왼쪽 벽
  part("vend-can",-W/2+.44,0,f+1.05,{yaw:HP});part("vend-coffee",-W/2+.38,0,f+1.95,{yaw:HP});solid(-W/2,-W/2+.85,f+.5,f+2.3);
  part("water",-W/2+.25,0,f+2.55,{yaw:HP,c:0xf1f1ee});solid(-W/2,-W/2+.5,f+2.3,f+2.8);

  yield;
  /* ── 오른쪽 벽: 그림, 긴 의자, 게시판 ── */
  side("R",wall);
  const pw=2.7,ph=1.35,py=1.62;
  box(.05,ph+.09,pw+.09,old?mat(0x7a5a40,.5):dark,W/2-.025,py,az);
  part("bench-soft",W/2-.34,0,az,{size:[2.2,1,1],c:old?0x7d5a3c:0x3f5a52,yaw:-HP});solid(W/2-.6,W/2,az-1.15,az+1.15);
  part("board-pin",W/2,.9,f+1.35,{size:[1.9,1.2,1],c:old?0x3f5f7f:0x8d9194,yaw:-HP});
  const notes=tex(512,320,(g,w,h)=>{g.clearRect(0,0,w,h);
    for(let i=0;i<8;i++){const x=14+i%4*124+rnd()*12,y=14+(i>>2)*150+rnd()*14,a=80+rnd()*18,t=122;g.fillStyle="#00000030";g.fillRect(x+3,y+4,a,t);g.fillStyle=["#fbfaf3","#f3efe0","#dfeaf0","#f7e4c8"][i%4];g.fillRect(x,y,a,t);
      g.fillStyle=["#33566f","#9a4b3a","#3d6b52"][i%3];g.fillRect(x+8,y+9,a-16,16+rnd()*30);g.fillStyle="#55606a";for(let j=0;j<8;j++)g.fillRect(x+8,y+58+j*7,a-18-rnd()*26,2);g.fillStyle="#c94436";g.fillRect(x+a/2-2,y+3,4,4);}});
  panel(1.86,1.16,new T.MeshStandardMaterial({map:notes,transparent:true,depthWrite:false,roughness:.8}),W/2-.024,1.5,f+1.35,{ry:-HP});
  if(old){// 아래쪽 짙은 칠. 창과 문 자리는 비켜 간다
    const t=.006,band=(sd,a,z)=>{const w=z-a,m=(a+z)/2;if(sd==="F")box(w,1.08,t,dado,m,.54,f+t/2);else if(sd==="B")box(w,1.08,t,dado,m,.54,b-t/2);else box(t,1.08,w,dado,(sd==="L"?-1:1)*(W/2-t/2),.54,m);};
    band("F",-W/2,ca);band("F",cb,sa);band("F",sb,W/2);band("R",f,b);band("B",-W/2,-fw/2);band("B",fw/2,W/2);band("L",f,f+3.0);band("L",f+5.6,b-3.9);band("L",b-1.1,b);
  }
  const sk=(a,z,y,x0,z0,yaw)=>part("skirt",x0,0,z0,{size:[z-a,1.1,1],c:old?0x5b5a57:brick?0x6e6a63:0x3a3c3e,yaw});
  sk(-W/2,ca,0,(-W/2+ca)/2,f,0);sk(cb,sa,0,(cb+sa)/2,f,0);sk(sb,W/2,0,(sb+W/2)/2,f,0);sk(f,b,0,W/2,0,-HP);

  yield;
  /* ── 안내대 ── */
  const front=modern?c.surf("wood-slat",{c:0xb98a5c}):old?c.surf("wood-panel",{c:0xa97a49}):c.surf("wood-panel",{c:0x7d5738}),top=modern?mat(0xe9e8e3,.35):mat(0x4a4642,.35);
  box(.06,1.04,2.3,front,dx-.34,.52,dz);for(const k of [-1,1])box(.72,1.04,.05,front,dx+.0,.52,dz+k*1.13);box(.80,.05,2.4,top,dx-.02,1.065,dz);box(.6,.03,2.2,paper,dx+.06,.74,dz);box(.10,.09,2.3,dark,dx-.31,.045,dz);
  solid(dx-.42,dx+.42,dz-1.2,dz+1.2);
  box(.04,.30,.50,dark,dx+.02,1.33,dz-.55);box(.05,.10,.10,dark,dx+.05,1.14,dz-.55);
  panel(.46,.26,basic(0xffffff,tex(384,216,(g,w,h)=>{
    g.fillStyle="#102a32";g.fillRect(0,0,w,h);g.fillStyle="#a9e7ea";g.font="bold 34px sans-serif";g.fillText(translate(L("로비 조명","LOBBY LIGHTS")),26,56);
    g.fillStyle="#ebb967";g.fillRect(26,82,w*.62,12);for(let i=0;i<5;i++){g.fillStyle=i%2?"#47656e":"#5f8088";g.fillRect(26+i*66,122,54,58);}
  })),dx-.004,1.33,dz-.55,{ry:-HP});
  part("sign-stand",dx-.75,0,dz+1.55,{c:0xc9cccd,yaw:-HP});solid(dx-.95,dx-.55,dz+1.38,dz+1.72);
  part("plant-fig",W/2-.5,0,b-.5,{c:0x4a4d50,s:1.1});solid(W/2-.85,W/2,b-.85,b);
  c.host({key:"guide",role:"admin",top:"#3f5749",x:dx+.95,z:dz+.35,dir:-HP,tx:dx-.95,tz:dz+.5,
    name:L("안내 데스크에 물어보기","Talk to the guide"),
    lines:[L("유리 상자 안의 작품에 다가가면 돌리거나 멈출 수 있어요.","Walk up to the piece in the glass case to turn it on or off."),
      L("오른쪽 벽의 그림은 색을 바꿀 수 있어요. 조명도 바꿔 보세요.","Change the colors of the art on the right wall and try a different lighting setting.")]});

  yield;
  /* ── 기둥, 천장 ── */
  const colx=modern?3.5:2.95,colz=f+5.9;
  for(const k of [-1,1]){
    if(modern)c.cyl(.3,.3,H,c.surf("conc"),k*colx,H/2,colz,{seg:28});else{box(.55,H,.55,brick?c.surf("brick",{c:0x93503c}):wall,k*colx,H/2,colz);if(old)box(.562,1.08,.562,dado,k*colx,.54,colz);}
    solid(k*colx-.3,k*colx+.3,colz-.3,colz+.3);
  }
  const lamp=(id,x,z,w,d,o,cc,i=1)=>{part(id,x,o.y??H,z,o);c.lamp(x,H-.012,z,w,d,{ry:o.yaw||0,c:cc,i});};
  if(old)for(const x of [-4.3,0,4.3])for(const z of [f+1.5,f+4.0,f+6.5,f+9.0])lamp("light-panel",x,z,.57,.57,{size:[.595,0,.595],c:0xffffff},0xfffaf0);
  else if(brick)for(let i=0;i<5;i++)for(let j=0;j<4;j++)lamp("downlight",(i-2)*2.5,f+1.35+j*2.7,.13,.13,{s:1.2,c:0xfff3de},0xfff1da,7);
  else for(let i=0;i<5;i++){const x=(i-2)*2.55;for(const k of [-1,1])lamp("light-line",x,k*2.45,4.7,.05,{size:[4.8,1,1],c:0xffffff,yaw:HP,y:H+.05},0xfff6e6,2.6);}
  for(const [x,z] of old?[[2.2,f+2.7],[-2.2,b-2.6]]:brick?[[0,f+2.7],[0,b-3.2]]:[])part("ac-cassette",x,H,z,{});
  for(const x of [-W*.3,W*.3])for(const z of [f+2.2,b-2.2]){part("sprinkler",x,H,z,{});part("smoke",x*.45,H,z+.9,{});}
  part("cctv-ceil",1.4,H,b-1.3,{});for(const x of [-1.5,1.5])part("speaker-ceil",x,H,.2,{});

  /* ── 둘러볼 곳 ── */
  // 전시 조명은 빛나는 면의 밝기와 창밖 색만 바꾼다(빛의 수는 그대로)
  const wash=mat(0xfff7e8,.7,{emissive:0xffe9c0,emissiveIntensity:.9});box(.05,.03,pw*.9,wash,W/2-.12,py+ph/2+.16,az);
  const halo=mat(0xf6f2e8,.6,{emissive:0xffe2b4,emissiveIntensity:.25});box(.56,.012,.56,halo,px,.948,pz);
  let show=false;
  spot({id:"lighting",x:dx-1.15,z:dz-.55,r:.9,pick:[dx,1.33,dz-.55,.2,.42,.62],n:L("조명 전환","Switch lighting"),fn(){
    show=!show;halo.emissiveIntensity=show?1.5:.25;wash.emissiveIntensity=show?2.6:.9;view.color.set(show?0x93adbb:0xffffff);
    return show?L("전시 조명","Exhibit lighting"):L("일반 조명","Daylighting");
  }});
  spot({id:"exit",x:0,z:b-.62,r:.51,pick:[0,1.2,b+.1,2.0,2.4,.3],n:L("밖으로 나가기","Go outside"),fn:()=>{window.Rooms.close();return false;}});
  // 유리 상자 속 작은 작품
  const base=.92,cs=.66,ch2=.78;
  box(cs,base,cs,mat(0xf1efe9,.7),px,base/2,pz);box(cs-.05,.03,cs-.05,dark,px,.015,pz);box(cs+.02,.03,cs+.02,dark,px,base+.008,pz);
  const clear=mat(0xdfeeee,.04,{transparent:true,opacity:.12,depthWrite:false});
  for(const k of [-1,1]){box(cs,ch2,.008,clear,px,base+.02+ch2/2,pz+k*(cs/2-.004));box(.008,ch2,cs,clear,px+k*(cs/2-.004),base+.02+ch2/2,pz);}box(cs,.01,cs,clear,px,base+.02+ch2,pz);
  for(const a of [-1,1])for(const k of [-1,1])box(.007,ch2,.007,mat(0xb7cfcc,.2),px+a*(cs/2-.003),base+.02+ch2/2,pz+k*(cs/2-.003));
  panel(.34,.12,basic(0xffffff,tex(256,90,(g,w,h)=>{g.fillStyle="#f7f5ee";g.fillRect(0,0,w,h);g.fillStyle="#24323a";g.font="bold 26px sans-serif";g.fillText(translate(ex),14,40,w-28);g.fillStyle="#8a949a";g.fillRect(14,56,150,3);g.fillRect(14,68,110,3);})),px,.72,pz+cs/2+.004);
  solid(px-cs/2,px+cs/2,pz-cs/2,pz+cs/2);
  const art=group(px,base+.028,pz);art.scale.setScalar(.335);art.userData.live=true;
  const batch=(geo,material,n,pose)=>{
    const mesh=new T.InstancedMesh(geo,material,n);
    for(let i=0;i<n;i++){const p=new T.Object3D();pose(p,i);p.updateMatrix();mesh.setMatrixAt(i,p.matrix);}
    art.add(mesh);
  };
    const unit=new T.BoxGeometry(1,1,1);
    if(science){
      const sphere=new T.SphereGeometry(1,16,10);
      const rim=new T.TorusGeometry(.92,.021,8,54);
      const count=3+seed%3;
      const align=(p,i)=>{p.rotation.order="YXZ";p.rotation.y=i*pi/count;p.rotation.x=.35;};
      batch(rim,bronze,count,(p,i)=>{align(p,i);p.position.y=1;});
      batch(sphere,cloth,count,(p,i)=>{
        align(p,i);p.position.set(.92*Math.cos(i*1.32),.92*Math.sin(i*1.32),0).applyQuaternion(p.quaternion);
        p.position.y+=1;p.scale.setScalar(.114);
      });
      batch(sphere,gold,1,p=>{p.scale.setScalar(.37);p.position.y=1;});
      batch(unit,dark,1,p=>{p.position.y=.33;p.scale.set(.031,.67,.031);});
    }else if(social){
      const count=17+seed%4;
      function book(p,i){p.position.y=.052+i*.102;p.rotation.y=i*.21;
        p.scale.set(1.14,.1,.72);}
      batch(unit,paper,count,(p,i)=>{book(p,i);p.scale.set(1.1,.066,.68);});
      batch(unit,cloth,count*2,(p,i)=>{book(p,i>>1);p.position.y+=i%2 ? .042:-.042;p.scale.y=.016;});
      batch(unit,bronze,count,(p,i)=>{book(p,i);p.translateX(-.548);p.scale.x=.044;});
    }else if(gallery){
      const n=20+seed%8;
      const panelPose=(p,i)=>{p.position.y=.05+i*1.91/n;p.rotation.y=i*.113;p.scale.set(1.29,.053,.58);};
      batch(unit,bronze,n,(p,i)=>panelPose(p,i));
      batch(unit,cloth,n,(p,i)=>{panelPose(p,i);p.scale.set(1.12,.03,.55);p.position.y+=.037;});
    }else{
      const n=17;
      const heights=(i,k)=>.38+Math.max(0,1-Math.hypot(i-8,k-8)/10)*(.82+.31*Math.sin(i*.97+seed)+.37*Math.cos(k*.52));
      batch(unit,cloth,n*n,(p,i)=>{const x=i%n,z=Math.floor(i/n),h=heights(x,z);
        p.position.set((x-8)*.068,h/2,(z-8)*.068);p.scale.set(.06,h,.06);});
      batch(unit,gold,n*n,(p,i)=>{const x=i%n,z=Math.floor(i/n);
        p.position.set((x-8)*.068,heights(x,z)+.024,(z-8)*.068);p.scale.set(.061,.048,.061);});
    }
  let moving=true;
  c.anim((t,dt)=>{if(moving)art.rotation.y+=dt*.33;});
  spot({id:"sculpture",x:px,z:pz+1.35,r:.95,pick:[px,1.2,pz,.8,1.5,.8],n:L("{s} 회전 제어","Control {s}",translate(ex)),fn(){
    moving=!moving;
    return moving?L("작품이 다시 회전합니다.","The sculpture is turning again."):L("작품을 멈췄습니다. 가까이에서 살펴보세요.","The sculpture is still. Step closer to see the details.");
  }});
    const palettes=[["#112c39","#e7bc6b","#d06c49","#d9d2c8"],["#efdbbd","#7e4136","#e69851","#4e6456"],["#b8cfd1","#16394a","#efefdf","#33708b"]];
    let current=seed%palettes.length;
    function paint(g,w,h){
      const p=palettes[current];
      g.fillStyle=p[0];g.fillRect(0,0,w,h);
      if(science||gallery){
        // Periodic trajectories in the research wings, fan folds in the art studios.
        g.save();g.translate(w/2,h/2);g.scale(w,h);
        if(science){
          for(let j=0;j<27;j++){
            g.beginPath();g.lineWidth=.0022;g.strokeStyle=p[1+j%3];
            for(let i=0;i<=300;i++){
              const a=i*pi/150;
              g.lineTo(.427*Math.cos(a*(2+seed%4)+j*.036),.41*Math.sin(a*3+j*.046));
            }
            g.stroke();
          }
        }else{
          for(let j=0;j<33;j++){
            g.rotate(.16+seed%6*.013);
            g.fillStyle=p[(j+1)%4];g.fillRect(-.43,-.26,.86,.52);
            g.fillStyle=p[j%4];g.fillRect(-.4,-.23,.8,.46);
            g.scale(.945,.945);
          }
        }
        g.restore();return;
      }
      g.fillStyle=p[1];g.beginPath();g.arc(w*(.35+.06*(seed%4)),h*.32,h*.216,0,2*pi);g.fill();
      for(let j=0;j<8;j++){
        const y=h*(.47+j*.078);
        g.beginPath();g.moveTo(0,h);
        for(let i=0;i<=240;i++){
          const u=i/240;
          g.lineTo(w*u,y+h*(.093*Math.sin(u*6+j+seed)+.035*Math.sin(u*12.5+j*2)+.012*Math.cos(u*36+j)));
        }
        g.lineTo(w,h);g.closePath();g.fillStyle=p[(2+j)%4];g.fill();
      }
    }
  yield;
  const canvas=tex(c.low?512:1024,c.low?256:512,paint),wallArt=panel(pw,ph,new T.MeshStandardMaterial({map:canvas,roughness:.75}),W/2-.052,py,az,{ry:-HP});wallArt.name="lobby-painting";
  spot({id:"palette",x:W/2-2.35,z:az,r:1.02,pick:[W/2-.06,py,az,.16,ph,pw],n:L("그림 색감 바꾸기","Change the palette"),fn(){
    current=(current+1)%palettes.length;
    const cn=canvas.image;paint(cn.getContext("2d"),cn.width,cn.height);canvas.needsUpdate=true;
    return [L("능선의 밤","Night on the ridge"),L("가을 볕","Autumn light"),L("푸른 새벽","Blue dawn")][current];
  }});
}
window.AtriumRoom={create,era:eraOf};
})();
