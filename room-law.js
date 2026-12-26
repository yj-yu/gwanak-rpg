/* 법학도서관(72동) 2층 신간 연속간행물실과 3층 단행본서고.
   https://law.snu.ac.kr/page/location.php 는 2층에 신간 연속간행물, 3층에 단행본과 제본 연속간행물을 둔다.
   안마당에 남은 옛 국산법학도서관 정면은 photos/law-library.jpg(EllalineSeoul, CC0)를 보고 지었다: 팔각 화강석 기둥 넷, 엇갈린 마름돌 벽,
   붉은 현판, 박공, 유리 띠창과 살구빛 천장판, 은회색 판벽과 난간, 검은 네모가 박힌 돌바닥. 박공의 돋을새김은 옮기지 않고 저울과 월계 가지로 새로 만들었다.
   정면과 열람 자리가 한 방에 보이는 것, 치수, 가구, 승강기, 잡지 제목과 이야기는 지어낸 것. 기록: project/memory/gwanak-in-lib.md */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-law"])return;
const {L}=PlayKit,pi=Math.PI,off={cast:false},sides=[-1,1];
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const news=L("2층 신간 연속간행물실","2F Current Periodicals"),stacks=L("3층 단행본서고","3F Monograph Stacks");
const exit=L("출구","Exit"),desk=L("열람대","Reading stand");
const stories=[
  {key:"A",code:"B-12",color:"#075965",title:L("연못 위의 길","Across the Pond"),
    clue:L("오리 가족은 왜 다리 한쪽만 쓸까요?","Why do the ducks stick to one side of the bridge?"),
    answer:L("발자국을 따라가니 한쪽 판자에만 미끄럼 방지 천이 깔려 있었어요.","Only one side had a strip of non-slip fabric for tiny webbed feet.")},
  {key:"B",code:"C-07",color:"#8a332d",title:L("빈 의자의 주인","The Empty Seat"),
    clue:L("비어 있는 창가 자리에 매일 털이 쌓여요.","Who leaves fur on the empty window seat every day?"),
    answer:L("일출 사진을 확대하니 고양이 두 마리가 교대로 햇볕을 쬐고 있었어요.","A closer look at a sunrise photo revealed two cats taking turns in the sun.")},
  {key:"C",code:"A-23",color:"#34416e",title:L("느티나무 그늘","Zelkova Shade"),
    clue:L("아무도 옮기지 않은 벤치가 매년 더 그늘져요.","Why does the same bench get shadier every year?"),
    answer:L("해마다 같은 날 찍은 사진을 겹치니 나뭇가지가 벤치 위로 뻗어 가요.","Photos from the same day each year show branches reaching farther over the bench.")}
];
const cam=(id,n,yaw=0,pitch=0)=>({id,n,walk:id,yaw,pitch});
for(const upper of [false,true]){
  const id=upper?"gw-lawstacks":"gw-law",lift=upper?news:stacks;
  const guides=stories.map(a=>cam(a.key,upper?L("{s} 서가","Shelf {s}",a.key):a.title,0,upper?.05:.12));
  if(upper)guides.push(cam("read",desk,0,.23));
  Rooms.register(id,{
    dong:"72",floor:upper?3:2,batch:true,first:true,icon:"📖",n:upper?stacks:news,
    kits:["in-lib","indoor","indoor-desk","indoor-store","indoor-fix","indoor-door","indoor-floor"],
    sub:upper?L("청구기호에 맞는 제본 잡지를 찾아 열람대에서 읽어 보세요","Find the bound issue by call number and read it at the stand"):
      L("관악의 수수께끼를 고르고 3층에서 후속 기사를 찾아보세요","Choose a campus mystery and find its follow-up on 3F"),
    h:upper?2.9:10.8,bounds:{x0:-8,x1:8,z0:upper?-15:-8,z1:8},
    spawn:{x:0,z:5.03,cam:0,pitch:upper?.02:-.2},
    liftSpawn:{x:4.71,z:4.51,cam:.488,pitch:upper?.03:-.19},
    cams:[...guides,cam("lift",lift,pi,-.04),cam("exit",exit,pi,-.04)],
    *build(c){
      const {TH:T,mat:M,tex,solid,spot,visitData:d}=c;
      d.found??=0;
      let seed=72;
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[rnd()*a.length|0];
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const oak=c.surf("wood-panel",{c:0xb98a58}),stone=c.surf("granite",{c:0xb3b2ab,s:.6}),dark=M(0x2a2c2e,.5),steel=M(0xbfc3c5,.32,{metalness:.7});
      // 글자판은 한 장에 모은다: 출구, 승강기, 열람대, 서가 글자, 책 제목
      const cards=[],sheet=tex(1024,1024,(g,w,h)=>{
        g.fillStyle="#e9e7df";g.fillRect(0,0,w,h);const F="'Noto Sans KR','Apple SD Gothic Neo',sans-serif";
        const plate=(x,y,a,b,t,size,bg,fg,sub)=>{g.fillStyle=bg;g.fillRect(x,y,a,b);g.fillStyle=fg;g.textAlign="center";g.font="700 "+size+"px "+F;g.fillText(tr(t),x+a/2,y+b/2+size*(sub?.12:.36),a-24);if(sub){g.font="500 "+Math.round(size*.42)+"px "+F;g.fillText(sub,x+a/2,y+b/2+size*.78,a-24);}};
        plate(0,0,512,110,exit,50,"#2f3a45","#ffffff","EXIT");plate(512,0,512,110,lift,42,"#2f3a45","#ffffff",upper?"▼ 2F":"▲ 3F");plate(0,110,512,90,desk,40,"#2f3a45","#ffffff");
        plate(512,110,512,90,L("제본 연속간행물","Bound Periodicals"),36,"#2f3a45","#ffffff","BOUND PERIODICALS");
        stories.forEach((a,i)=>{plate(i*200,200,192,192,a.key,120,"#24405c","#ffffff");plate(i*341,392,336,72,a.title,32,"#f6f3ea","#2b2f33");plate(i*341,464,336,80,L("청구기호","Call number"),24,"#f6f3ea","#4a5058",a.code);});
        // 현판: 오른쪽부터 읽는 한자 일곱 자 菊山法學圖書館
        g.fillStyle="#6b2a22";g.fillRect(0,560,900,110);g.strokeStyle="#4d1b15";g.lineWidth=6;g.strokeRect(3,563,894,104);g.fillStyle="#e9cf9c";g.font="700 72px 'Noto Serif KR','Nanum Myeongjo',serif";[..."館書圖學法山菊"].forEach((s,i)=>g.fillText(s,75+i*125,641));
        g.save();g.translate(0,690);g.fillStyle="#54331f";g.fillRect(0,0,96,330);g.fillStyle="#efe2c6";g.font="700 50px "+F;const name=tr(L("법학도서관","Law Library"));
        if(/[가-힣]/.test(name))[...name].forEach((s,i)=>g.fillText(s,48,62+i*60));else{g.translate(35,165);g.rotate(pi/2);g.font="700 44px "+F;g.fillText(name,0,0,300);}
        g.restore();
      });
      const card=(x,y,z,ry,w,h,cutout)=>cards.push([x,y,z,ry,w,h,cutout]);
      const kit={...c,upper,d,rnd,pick,flat,oak,stone,dark,steel,card,sheet};
      if(upper)room3(kit);else yield* atrium(kit);
      yield;
      // 큰 탁자와 의자: 두 층이 같다
      for(const s of sides){
        const x=s*5.7,z=2.23;c.part("table-lib",x,0,z,{size:[2.7,.735,1.2],c:0xc39a68});solid(x-1.5,x+1.5,1.09,3.38);
        for(const a of [-.9,0,.9])for(const b of sides)c.part("chair-lib",x+a,0,z+b*(.74+rnd()*.1),{yaw:b>0?pi:0,c:0xa97a49});
        c.part("lib-lamp",x,.735,z,{size:[2.2,1,1],c:0x2a2c2e});c.lamp(x,1.155,z,2.1,.04,{i:.5,c:0xfff0d8});
        c.part("it-books",x-.7,.735,z+.3,{yaw:.4,c:pick([0x7a3b36,0x2f4a63,0x49604e])});c.part(s>0?"it-laptop":"it-note",x+.45,.735,z-.28,{yaw:pi,c:0x3a3d41});c.part("it-cup",x+.9,.735,z+.2,{c:0xd9d5ca});
      }
      // 뒷벽: 유리문 출구와 승강기
      const face=7.86;
      for(const x of [0,5.7]){
        if(x){c.box(1.12,2.12,.02,dark,x,1.06,face+.1,off);c.part("elev-frame",x,0,face,{yaw:pi,size:[1.1,2.1,1]});for(const s of sides)c.part("elev-leaf",x+s*.275,0,face+.05,{yaw:pi,size:[.55,2.1,1]});c.part("elev-panel",x-.85,1.05,face,{yaw:pi});}
        else{c.panel(1.9,2.3,flat(0xdfe6e6),x,1.15,face+.1,{ry:pi});c.part("frame-door",x,0,face,{yaw:pi,size:[1.9,2.3,1],c:0x3a3c3e});for(const s of sides){c.part("leaf-glass",x+s*.46,0,face,{yaw:pi,size:[.90,2.24,1]});c.part("pull-bar",x+s*.12,.8,face-.014,{yaw:pi,size:[1,.6,1]});}}
        card(x,2.62,face-.02,pi,1.86,.40,[x?512:0,0,512,110]);
        solid(x-1.35,x+1.35,7.46,8);
        spot({id:x?"lift":"exit",n:x?lift:exit,x,z:6.06,r:.63,pick:[x,1.56,7.72,2.67,3.12,.5],fn(){
          if(x)IndoorAccess.goFloor(id,upper?"gw-law":"gw-lawstacks");else Rooms.close();
          return false;
        }});
      }
      c.part("exit-sign",1.28,2.62,face,{yaw:pi});c.part("extinguisher",-1.35,0,face-.13,{yaw:pi});c.part("hydrant-box",-2.4,0,face,{yaw:pi,c:0xc9cccd});c.part("switch",1.25,1.2,face,{yaw:pi});
      const nx=-2.87,nz=3.47;
      solid(nx-.25,nx+.25,nz-.25,nz+.25);
      c.host({key:id,role:"admin",x:nx,z:nz,dir:1.04,top:"#284840",name:L("사서에게 묻기","Ask the librarian"),
        lines:upper?[L("앞쪽 세 서가에는 잡지를 한 권으로 묶어 보관해요. 청구기호의 첫 글자를 보세요.","The three shelves ahead hold bound journals. Check the first letter of your call number."),
          L("찾은 책은 중앙 열람대에 펼쳐 두었어요.","Find your volume open on the central reading stand.")]:
          [L("진열대의 잡지 한 권을 골라 보세요. 후속 기사가 실린 책의 청구기호를 적어 드릴게요.","Pick a magazine. I’ll mark the call number for the sequel."),
           L("위층에서 뒷이야기를 읽으면 표지에 금색 도장이 찍혀요.","Read the sequel upstairs to earn a gold seal on the cover.")]});
      yield;
      if(upper)archives(kit);else periodicals(kit);
      {
        const p=[],n=[],u=[],ix=[];
        for(const [x,y,z,ry,w,h,[a,b,e,f]] of cards){
          const k=p.length/3,cx=Math.cos(ry),sx=Math.sin(ry);
          for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){p.push(x+cx*i*w/2,y+j*h/2,z-sx*i*w/2);n.push(sx,0,cx);u.push((a+(i+1)/2*e)/1024,1-(b+(1-j)/2*f)/1024);}
          ix.push(k,k+1,k+2,k,k+2,k+3);
        }
        const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("normal",new T.Float32BufferAttribute(n,3));g.setAttribute("uv",new T.Float32BufferAttribute(u,2));g.setIndex(ix);
        c.add(new T.Mesh(g,M(0xffffff,.55,{map:sheet})),0,0,0,off).name="law-signs";
      }
    }
  });
}

/* ───────── 2층: 옛 정면이 서 있는 안마당 ───────── */
function* atrium(c){
  const {TH:T,box:B,cyl:C,panel:P,mat:M,surf,tex,rnd,pick,flat,stone,dark,steel,card,def}=c;
  const H=def.h,hour=PlayKit.hour(),night=hour<6||hour>=19;
  // 번쩍이는 회색 돌바닥에 검은 좁은 네모를 줄줄이 박았다
  c.floor(P(16,16,surf("granite",{c:0xbdbcb6,s:.55,r:-.08}),0,0,0,{rx:-pi/2})).name="floor";
  const inlay=M(0x17181a,.25);for(let j=0;j<17;j++)for(let i=0;i<13;i++)P(.62,.085,inlay,-7.5+i*1.25+(j%2?.62:0),.002,-4.0+j*.72,{rx:-pi/2});
  // 살구빛 광택 천장판과 이음 줄
  const salmon=M(0xdcb2a1,.3,{metalness:.1}),seam=M(0x7d5c50,.6);
  P(16,16,salmon,0,H,0,{rx:pi/2});for(let i=1;i<14;i++)B(.012,.006,16,seam,-8+i*1.2,H-.003,0,off);for(let j=1;j<27;j++)B(16,.006,.008,seam,0,H-.003,-8+j*.6,off);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=-6+i*4,z=-4.4+j*3.4;c.part("downlight",x,H,z,{s:1.4,c:0xffffff});c.lamp(x,H-.012,z,.2,.2,{i:9});}
  yield;
  // 은회색 알루미늄 판벽: 폭 1.6m, 높이 2.16m 판을 틈 12mm 로 이었다
  const alu=M(0x979b9e,.34,{metalness:.55}),gap=M(0x3c3f41,.7);
  const cover=(ax,at,a,b,y0,y1,ry)=>{// 벽 한 조각을 판으로 채운다
    const nx=Math.max(1,Math.round((b-a)/1.6)),ny=Math.max(1,Math.round((y1-y0)/2.16)),w=(b-a)/nx,h=(y1-y0)/ny,s=ax==="z"?Math.sin(ry):Math.cos(ry);
    const q=(m,u,y,p,r,o)=>ax==="z"?P(p,r,m,at+s*o,y,u,{ry}):P(p,r,m,u,y,at+s*o,{ry});
    q(gap,(a+b)/2,(y0+y1)/2,b-a,y1-y0,0);for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)q(alu,a+w*(i+.5),y0+h*(j+.5),w-.012,h-.012,.012);
  };
  cover("z",-8,-8,8,0,H,pi/2);cover("x",8,-8,8,3.4,H,pi);
  const plain=surf("paint",{c:0xe9e7e0});P(16,3.4,plain,0,1.7,8,{ry:pi});
  for(const [a,b] of [[-8,-1.5],[1.5,4.3],[7.1,8]])P(b-a,3.4,plain,(a+b)/2,1.7,7.86,{ry:pi});B(16,.14,.2,alu,0,3.42,7.9,off);
  // 오른쪽: 위층 복도 둘이 열려 있고 가는 난간이 지난다
  const z0=-3.6,z1=5.2,floors=[4.2,7.5];
  cover("z",8,-8,z0,0,H,-pi/2);cover("z",8,z1,8,0,H,-pi/2);cover("z",8,z0,z1,0,floors[0]-.1,-pi/2);cover("z",8,z0,z1,floors[0]+2.55,floors[1]-.1,-pi/2);cover("z",8,z0,z1,floors[1]+2.55,H,-pi/2);
  const zm=(z0+z1)/2,D=z1-z0;
  for(const y of floors){
    P(2.2,D,surf("vinyl",{c:0xb9b6ad}),9.1,y,zm,{rx:-pi/2});P(2.2,D,surf("ceil-600",{c:0xf1f0ec}),9.1,y+2.5,zm,{rx:pi/2});P(D,2.5,plain,10.2,y+1.25,zm,{ry:-pi/2});P(2.2,2.5,plain,9.1,y+1.25,z0);P(2.2,2.5,plain,9.1,y+1.25,z1,{ry:pi});B(.2,.24,D,alu,8.02,y-.03,zm,off);
    for(let i=0;i<4;i++){const z=z0+D*(i+.5)/4;c.part("light-panel",9.1,y+2.5,z,{size:[.295,0,1.195]});c.lamp(9.1,y+2.488,z,.28,1.18);}
    for(let i=0;i<=6;i++)B(.03,1.06,.05,steel,7.98,y+.53,z0+.1+(D-.2)*i/6,off);for(let k=0;k<6;k++)C(k===5?.022:.008,k===5?.022:.008,D-.1,steel,7.98,y+.16+k*.18,zm,{rx:pi/2,seg:8,cast:false});
    c.part("door-wood",10.2,y,zm-1.6,{yaw:-pi/2,c:0xb98a55});c.part("door-wood",10.2,y,zm+1.9,{yaw:-pi/2,c:0xb98a55});c.part("shelf-lib1",10.05,y,zm+.1,{yaw:-pi/2,c:0xdcdbd3});
  }
  yield;

  /* 옛 정면 */
  const wallZ=-7.55,porch=.3,colZ=-5.35,top=porch+6.7;
  c.partition(-8,8,-8,-4.35);
  B(16,.15,3.9,stone,0,.075,-6.1,off);B(15.2,.15,3.5,stone,0,.225,-6.2,off);
  P(15.2,3.5,surf("granite",{c:0xb3b2ab,s:.55,r:-.06}),0,porch+.002,-6.2,{rx:-pi/2});
  // 켜마다 엇갈린 화강석 마름돌. 한 장이 3.6 x 1.8m
  const ashlar=tex(1024,512,(g,w,h)=>{
    g.fillStyle="#6f6e69";g.fillRect(0,0,w,h);const rows=[74,92,70,96,84,96];let y=0;
    rows.forEach((r,j)=>{let x=-(j*83)%190;while(x<w){const b=120+((j*37+x*7)%5+5)%5*28,l=158+((x*13+j*29)%7+7)%7*4;g.fillStyle=`rgb(${l},${l-1},${l-6})`;g.fillRect(x+1.6,y+1.6,b-3.2,r-3.2);g.fillStyle="#ffffff2c";g.fillRect(x+1.6,y+1.6,b-3.2,2);g.fillStyle="#0000002e";g.fillRect(x+1.6,y+r-4,b-3.2,2.4);x+=b;}y+=r;});
    for(let i=0;i<34000;i++){g.fillStyle=i%2?"#2f2e2b26":"#ffffff30";g.fillRect(rnd()*w,rnd()*h,1.6,1.6);}
    for(let i=0;i<26;i++){const x=rnd()*w,a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,"#3f3d3820");a.addColorStop(1,"#3f3d3800");g.fillStyle=a;g.fillRect(x,0,8+rnd()*40,h);}
  },16/3.6,(top-porch)/1.8);
  P(16,top-porch,M(0xffffff,.8,{map:ashlar}),0,(top+porch)/2,wallZ);
  B(16,.62,.34,stone,0,porch+.31,wallZ+.05,off);B(16,.2,.42,stone,0,top+.10,wallZ+.12,off);B(16,.36,.24,stone,0,top+.36,wallZ+.02,off);
  // 창: 돌 창대와 인방, 회색 틀, 안쪽의 연두빛 블라인드
  const blind=M(0xa9cdb8,.7,{emissive:0x5f8f78,emissiveIntensity:night?.9:.35}),frame=0x7e8386;
  const window_=(x,y,w,h,n)=>{
    P(w,h,blind,x,y+h/2,wallZ+.012);for(let i=0;i<n;i++)c.part("win-fix",x-w/2+w*(i+.5)/n,y,wallZ+.05,{size:[w/n,h,1],c:frame});
    B(w+.02,.05,.06,M(0x7e8386,.4,{metalness:.4}),x,y+h*.26,wallZ+.075,off);
    B(w+.36,.13,.24,stone,x,y-.065,wallZ+.08,off);B(w+.42,.15,.2,stone,x,y+h+.075,wallZ+.07,off);
  };
  for(const x of [-6.35,-3.15,.05,3.2,6.4])window_(x,porch+4.0,.80,1.55,1);
  window_(-6.35,porch+.78,1.15,1.65,1);window_(-3.1,porch+.78,1.75,1.65,2);window_(3.25,porch+.78,1.05,1.65,1);window_(6.4,porch+.78,1.15,1.65,1);
  // 가운데 유리문과 작은 박공
  P(1.95,2.3,M(0x20262a,.3),.1,porch+1.15,wallZ+.014);c.part("frame-door",.1,porch,wallZ+.03,{size:[1.95,2.3,1],c:0x2c2f31});for(const s of sides){c.part("leaf-glass",.1+s*.47,porch,wallZ+.045,{size:[.92,2.22,1]});c.part("pull-bar",.1+s*.1,porch+.75,wallZ+.06,{size:[1,.7,1]});}
  B(2.6,.2,.3,stone,.1,porch+2.46,wallZ+.1,off);
  const gable=(w,h,d,m,x,y,z)=>{const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,steps:1});return c.add(new T.Mesh(g,m),x,y,z,off);};
  gable(2.5,.52,.14,stone,.1,porch+2.56,wallZ);for(const s of sides)B(1.38,.09,.32,stone,.1+s*.64,porch+2.86,wallZ+.12,{rz:-s*.395,cast:false});
  B(.28,1.14,.05,dark,1.95,porch+1.62,wallZ+.03,off);card(1.95,porch+1.62,wallZ+.06,0,.25,1.08,[0,690,96,330]);
  yield;
  // 팔각 기둥 넷, 처마, 흰 천장의 매입등 넷
  for(const x of [-4.2,-1.4,1.4,4.2])c.part("law-col",x,porch,colZ,{});
  const BW=9.9,fz=colZ+.52,depth=fz-wallZ,mid=(fz+wallZ)/2;
  B(BW,.62,depth,stone,0,top+.31,mid,off);P(BW-.7,depth-.7,surf("paint",{c:0xf2f0ea}),0,top-.004,mid,{rx:pi/2});for(const x of [-3.6,-1.2,1.2,3.6]){c.part("downlight",x,top-.006,mid,{s:1.2,c:0xfff3de});c.lamp(x,top-.02,mid,.16,.16,{i:4,c:0xfff0d8});}
  B(3.7,.50,.05,dark,0,top+.33,fz+.02,off);card(0,top+.33,fz+.05,0,3.6,.44,[0,560,900,110]);
  B(BW+.5,.14,depth+.35,stone,0,top+.69,mid+.12,off);
  // 박공: 비스듬한 처마돌과 안쪽 바탕, 저울과 월계 가지
  const PY=top+.76,PW=BW+.5,PH=1.72,ang=Math.atan2(PH,PW/2),len=Math.hypot(PH,PW/2);
  gable(PW-.5,PH-.2,.1,surf("granite",{c:0xc8c5bb,s:.7}),0,PY,fz-.28);gable(PW-.5,PH-.2,depth-.4,stone,0,PY,wallZ);
  for(const s of sides){B(len+.16,.20,depth+.55,stone,s*(PW/4+.03),PY+PH/2+.05,mid+.2,{rz:-s*ang,cast:false});B(len+.22,.09,depth+.75,stone,s*(PW/4+.05),PY+PH/2+.19,mid+.28,{rz:-s*ang,cast:false});}
  const rel=M(0xdcd9ce,.75),rz=fz-.15;
  B(.05,.95,.05,rel,0,PY+.62,rz,off);B(1.0,.045,.05,rel,0,PY+1.0,rz,off);C(.07,.07,.06,rel,0,PY+1.1,rz,{rx:pi/2,seg:14,cast:false});C(.16,.22,.08,rel,0,PY+.17,rz,{seg:16,cast:false});
  const leafG=new T.SphereGeometry(1,8,6);
  for(const s of sides){
    for(const a of sides)B(.014,.36,.02,rel,s*.46+a*.075,PY+.83,rz,{rz:a*.42,cast:false});C(.17,.08,.06,rel,s*.46,PY+.63,rz,{seg:14,cast:false});
    for(let i=0;i<13;i++){const t=i/12,x=s*(.62+1.05*Math.sin(t*1.9)*.62+.35*t),y=PY+.16+.98*t;for(const a of sides){const m=c.add(new T.Mesh(leafG,rel),x+a*.055,y+.03,rz,{rz:-s*(.5-t*1.1)+a*.75,cast:false});m.scale.set(.032,.082,.022);}}
    for(let i=0;i<9;i++){const x=s*(1.55+i*.27),h=.62-i*.055;for(let k=0;k<2;k++){const m=c.add(new T.Mesh(leafG,rel),x,PY+.13+h*(.25+k*.38),rz-.01,{rz:s*(.9+k*.5+i*.05),cast:false});m.scale.set(.045,.15,.03);}}
  }
  // 정면 뒤 위쪽의 유리 띠창
  const gy0=top+.54,skyC=flat(night?0x2b3a4c:0xeaf3f7);
  P(16,H-gy0,skyC,0,(H+gy0)/2,-7.95);for(let i=0;i<=18;i++)B(.055,H-gy0,.12,steel,-8+i*16/18,(H+gy0)/2,-7.86,off);for(const y of [gy0+.05,gy0+1.35])B(16,.055,.12,steel,0,y,-7.86,off);
  for(let i=0;i<9;i++)c.window(-7.1+i*1.775,(H+gy0)/2,-7.8,1.7,H-gy0-.1,{ry:0,sky:night?.1:1.6});
  // 흰 화분
  for(const s of sides)for(const z of [-4.02,5.84]){const px=z>0?-3.71*s:6.68*s;c.part(s*z>0?"plant-palm":"plant-fig",px,0,z,{yaw:rnd()*6,s:1.15,c:0xf0efeb});c.solid(px-.34,px+.34,z-.34,z+.34);}
}

/* ───────── 3층: 철제 서가가 줄지은 서고 ───────── */
function room3(c){
  const {panel:P,surf,rnd,pick,def}=c,H=def.h,b=def.bounds,D=b.z1-b.z0,zm=(b.z0+b.z1)/2;
  const wall=surf("paint",{c:0xebe9e2}),base=c.mat(0x5b5751,.6);
  c.floor(P(16,D,surf("vinyl",{c:0xb7b4aa}),0,0,zm,{rx:-pi/2})).name="floor";P(16,D,surf("ceil-tile",{c:0xf4f3ef}),0,H,zm,{rx:pi/2});
  P(D,H,wall,-8,H/2,zm,{ry:pi/2});P(D,H,wall,8,H/2,zm,{ry:-pi/2});P(16,H,wall,0,H/2,b.z0);P(16,H,wall,0,H/2,7.86,{ry:pi});
  for(const s of sides)c.box(.012,.1,D,base,s*7.994,.05,zm,off);
  // 양면 서가 열한 줄, 칸마다 여섯 단. 앞쪽 끝은 나무 막음판
  const rows=11,step=1.44,n=9,u=.92,zf=-5.6,rows3={};
  for(let i=0;i<rows;i++){
    const x=(i-(rows-1)/2)*step;c.solid(x-.25,x+.25,zf-n*u,zf);
    for(let k=0;k<n;k++){
      const z=zf-u*(k+.5);c.part("shelf-lib2",x,0,z,{yaw:pi/2,size:[u,1,1],c:0xc9ccc9});
      for(let j=0;j<6;j++)for(const s of sides)if(rnd()<.94){const w=(rnd()<.75?.84:.45+rnd()*.35),bound=rnd()<.28;c.part(bound?"books-set":pick(["books-a","books-b","books-c"]),x+s*.125,.115+.325*j,z+(rnd()-.5)*(.86-w)*.9,{yaw:s*pi/2,size:[w/.86,1,1],c:pick([0x5d2a2e,0x26364f,0x2f4a3c,0x4a3b2c])});}
    }
    c.part("shelf-end",x,0,zf+.012,{c:0xb98d5f});c.part("shelf-end",x,0,zf-n*u-.012,{yaw:pi,c:0xb98d5f});
  }
  // 옆벽의 단면 서가
  for(const s of sides){for(let k=0;k<6;k++){const z=-4.55+u*k;c.part("shelf-lib1",s*7.86,0,z,{yaw:-s*pi/2,size:[u,1,1],c:0xc9ccc9});for(let j=0;j<6;j++)if(rnd()<.95)c.part(pick(["books-a","books-b","books-c","books-set"]),s*7.86,.115+.325*j,z,{yaw:-s*pi/2,size:[.97*(.7+rnd()*.3),1,1],c:pick([0x5d2a2e,0x26364f,0x2f4a3c])});}c.solid(s*7.72,s*8,-5.05,.55);}
  c.part("book-truck",-5.2,0,-3.6,{yaw:.35,c:0x5f7f94});c.solid(-5.65,-4.75,-3.95,-3.25);
  for(const s of sides)for(const z of [5.84]){const px=-3.71*s;c.part("plant-fig",px,0,z,{yaw:rnd()*6,s:.95,c:0xf0efeb});c.solid(px-.3,px+.3,z-.3,z+.3);}
  // 형광등 줄: 서가 사이 통로마다, 앞쪽은 가로 줄
  for(let i=0;i<rows-1;i++)for(let k=0;k<4;k++){const x=(i-(rows-2)/2)*step,z=zf-1.1-k*2.05;if(i%2===0){c.part("light-panel",x,H,z,{size:[.295,0,1.195]});c.lamp(x,H-.012,z,.28,1.18);}}
  for(const z of [-4.3,-1.6,1.1,3.8,6.4])for(const x of [-6,-3,0,3,6]){c.part("light-panel",x,H,z,{size:[1.195,0,.295]});c.lamp(x,H-.012,z,1.18,.28);}
  for(const [x,z] of [[-4.5,-.2],[4.5,-.2],[0,-9.4]])c.part("ac-cassette",x,H,z,{});for(let i=0;i<4;i++)c.part("sprinkler",-5+i*3.4,H,2.4,{});
}

function cover(g,a,completed){
  const cream="#fff0c7",gold="#ffbe5c";
  g.fillStyle=a.color;g.fillRect(0,0,320,434);
  g.strokeStyle=cream;g.lineWidth=2;g.strokeRect(9,9,302,416);
  g.fillStyle=cream;g.font="bold 22px serif";g.textAlign="center";g.fillText("GWANAK   /   72",160,49);
  g.font="bold 36px sans-serif";g.fillText(tr(a.title),160,111,284);
  g.fillStyle=gold;g.beginPath();g.arc(160,230,72,0,2*pi);g.fill();
  if(a.key==="A"){
    for(let i=0;i<7;i++){
      g.strokeStyle=i%2?cream:a.color;g.lineWidth=8;g.beginPath();
      g.moveTo(24,253+11*i);g.bezierCurveTo(137,296+11*i,192,190+11*i,296,248+11*i);g.stroke();
    }
  }else if(a.key==="B"){
    g.fillStyle=cream;g.fillRect(98,258,127,15);g.fillRect(100,191,13,131);g.fillRect(209,270,12,52);
    for(let i=0;i<3;i++)g.fillRect(108,191+i*17,49,9);
  }else{
    g.strokeStyle=cream;g.lineWidth=9;
    for(let i=-3;i<=3;i++){
      g.beginPath();g.moveTo(160,325);g.quadraticCurveTo(160,256,160+42*i,180+Math.abs(i)*25);g.stroke();
    }
  }
  g.fillStyle=cream;g.font="bold 35px monospace";g.fillText(a.code,160,388);
  if(completed){
    g.beginPath();g.arc(255,360,39,0,2*pi);g.fillStyle=gold;g.fill();
    g.fillStyle=a.color;g.font="bold 43px sans-serif";g.fillText("✓",255,376);
  }
}
function periodicals(c){
  const {box:B,panel:P,d,flat,oak,dark,steel,tex,card,spot,solid,part,rnd}=c;
  const posters=stories.map((a,i)=>flat(0xffffff,tex(320,434,g=>cover(g,a,d.found&(1<<i)))));
  // 비스듬한 네 단 진열 서가: 정면 양옆과 옆벽
  for(const s of sides){
    for(let k=-1;k<=1;k++)part("mag-shelf",s*(6.12+k*.905),0,-2.35,{c:0xd9d6cc});
    solid(s*4.76,s*7.48,-2.67,-2.02);
    if(s<0){for(let k=0;k<3;k++)part("mag-shelf",-7.74,0,4.55+k*.905,{yaw:pi/2,c:0xd9d6cc});solid(-8,-7.4,4.05,6.85);}
  }
  const rims=[];
  function select(i){rims.forEach((r,j)=>r.color.setHex(i===j?0xffca61:0x5b4833));}
  for(const [i,a] of stories.entries()){
    const x=(i-1)*3,z=-1.36;
    B(1.5,.08,.92,dark,x,.04,z);B(1.54,.66,.91,oak,x,.41,z);B(1.66,.035,1.01,oak,x,.757,z);
    const rim=flat(0x5b4833);rims.push(rim);
    B(.80,1.05,.03,rim,x,1.33,z+.02,{rx:-.235,cast:false});P(.74,1.004,posters[i],x,1.335,z+.042,{rx:-.235});B(.86,.05,.16,oak,x,.80,z+.16,off);
    for(const s of sides){B(.012,.62,.20,steel,x+s*.30,1.05,z-.13,{rx:-.235,cast:false});for(let j=0;j<4;j++)B(.28,.018,.38,j%2?dark:oak,x+.586*s,.786+j*.019,z+.12,{ry:.05*j*s,cast:false});P(.28,.38,posters[i],x+.586*s,.864,z+.12,{rx:-pi/2});}
    card(x,.44,z+.462,0,1.3,.279,[i*341,392,336,72]);
    solid(x-.86,x+.86,z-.54,z+.54);
    spot({id:a.key,x,z:.64,r:.88,n:L("기사 고르기","Choose article"),pick:[x,.96,z,1.74,1.94,1.08],fn(){
      d.selected=i;select(i);
      return tr(a.clue)+"  "+tr(L("3층","3F"))+"  "+a.code;
    }});
  }
  select(d.selected);
}

function archives(c){
  const {d,spot,solid,box:B,panel:P,oak,dark,steel,card,tex,flat}=c;
  d.selected??=0;
  // 가운데 줄 셋의 막음판에 글자를 붙인다. 찾은 서가에는 금빛 표시가 켜진다
  const markers=[],zf=-5.585;
  card(0,2.55,-4.9,0,1.9,.334,[512,110,512,90]);for(const s of sides)B(.012,.22,.012,steel,s*.8,2.79,-4.91,off);
  stories.forEach(({key},i)=>{
    const x=(i-1)*2.88;
    card(x,1.62,zf+.03,0,.34,.34,[i*200,200,192,192]);
    const token=B(.4,.05,.03,flat(0xffcd70),x,1.40,zf+.03,off);token.userData.live=true;token.visible=false;markers.push(token);
    spot({id:key,x,z:-4.2,n:L("제본 잡지 찾기","Find a bound issue"),r:.98,pick:[x,1.1,-5.9,1.5,2.2,1.0],fn(){
      const a=stories[d.selected];
      if(a.code[0]!==key)return tr(L("청구기호를 다시 확인하세요.","Check your call number."))+"  "+a.code;
      d.volume=d.selected;update();
      return a.code+"   "+tr(a.title)+"   /   "+tr(L("중앙 열람대에 펼쳤어요.","Open on the reading stand."));
    }});
  });
  // An inclined open book with two rigid page blocks and a cloth bookmark.
  const z=.53;
  B(1.7,.08,1.0,dark,0,.04,z);B(1.65,.84,1,oak,0,.50,z);B(1.92,.045,1.2,oak,0,.95,z);
  card(0,.62,z+.503,0,1.2,.211,[0,110,512,90]);
  solid(-.97,.97,z-.61,z+.61);
  const pages=[],paper=c.mat(0xf0e8d2,.9);
  for(const s of sides)B(.05,.42,.05,oak,s*.6,1.1,z-.16,{rx:-.25,cast:false});
  for(const s of sides){
    const x=s*.39;
    B(.789,1.046,.03,dark,x,1.392,z,{rx:-.744});
    B(.756,1.007,.05,paper,x,1.427,z+.035,{rx:-.744});
    const map=tex(320,434,()=>{});pages.push(map);
    P(.746,1.001,c.mat(0xffffff,.85,{map}),x,1.446,z+.056,{rx:-.744});
  }
  B(.03,1.1,.006,c.mat(0x9a3b2f,.7),.02,1.452,z+.062,{rx:-.744,cast:false});
  function update(){
    const a=stories[d.selected],ready=d.volume===d.selected;
    markers.forEach((token,i)=>{token.visible=ready&&a.code[0]===stories[i].key;});
    cover(pages[0].image.getContext("2d"),a,d.found&(1<<d.selected));
    const g=pages[1].image.getContext("2d");
    g.fillStyle="#f6e9c6";g.fillRect(0,0,320,434);
    g.fillStyle=a.color;g.textAlign="center";g.font="bold 39px serif";g.fillText(a.code,160,82);
    const text=tr(ready?a.answer:a.clue);
    const words=text.split(" "),lines=[];
    let line="";
    g.font="bold 22px sans-serif";
    for(const w of words){
      const next=line+" "+w;
      if(line&&g.measureText(next)?.width>263){lines.push(line);line=w;}
      else line=next.trim();
    }
    lines.push(line);
    lines.forEach((l,i)=>g.fillText(l,160,148+i*34,267));
    g.fillRect(97,381,126,3);
    for(const map of pages)map.needsUpdate=true;
  }
  update();
  spot({id:"read",n:L("뒷이야기 읽기","Read the sequel"),x:0,z:2.45,r:.87,pick:[0,1.04,z,1.95,2.08,1.26],fn(){
    const a=stories[d.selected];
    if(d.volume!==d.selected)return tr(L("서가에서 이 책을 먼저 찾아보세요.","Find this volume in the stacks first."))+"  "+a.code;
    d.found|=1<<d.selected;update();
    const count=stories.filter((_,i)=>d.found&(1<<i)).length;
    return tr(a.answer)+"   ✓ "+count+"/3";
  }});
}
})();
