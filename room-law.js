/* Law Library, 72. https://law.snu.ac.kr/page/location.php lists current
   periodicals on 2F and monographs plus bound periodicals on 3F. The four
   stone pillars, glass roof and pediment borrow from the historic facade
   in photos/law-library.jpg (EllalineSeoul, CC0). The view of it from the
   reading area, dimensions, furnishings, lift, titles and stories are fiction. */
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
  const guides=stories.map(a=>cam(a.key,upper?L("{s} 서가","Shelf {s}",a.key):a.title,0,upper?.055:.12));
  if(upper)guides.push(cam("read",desk,0,.23));
  Rooms.register(id,{
    dong:"72",floor:upper?3:2,batch:true,first:true,icon:"📖",n:upper?stacks:news,
    sub:upper?L("청구기호에 맞는 제본 잡지를 찾아 열람대에서 읽어 보세요","Find the bound issue by call number and read it at the stand"):
      L("관악의 수수께끼를 고르고 3층에서 후속 기사를 찾아보세요","Choose a campus mystery and find its follow-up on 3F"),
    h:upper?5.2:8.6,bounds:{x0:-8,x1:8,z0:-8,z1:8},
    spawn:{x:0,z:5.03,cam:0,pitch:upper?-.025:-.155},
    liftSpawn:{x:4.71,z:4.51,cam:.488,pitch:upper?.015:-.15},
    cams:[...guides,cam("lift",lift,pi,-.1),cam("exit",exit,pi,-.1)],
    build(c){
      const {TH:T,mat:M,box:B,panel:P,tex,solid,spot,visitData:d}=c;
      d.found??=0;
      let seed=72;
      const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const warm=flat(0xffedb4),ebony=M(0x262721),glass=M(0x185d52,.34),brass=M(0xd09c56,.34,{metalness:.35});
      const oak=M(0xffffff,.58,{map:tex(256,128,(g,w,h)=>{
        g.fillStyle=upper?"#824632":"#ab6336";g.fillRect(0,0,w,h);
        for(let i=0;i<510;i++){
          g.strokeStyle=i%2?"#31140938":"#ffda991d";g.beginPath();
          const x=rnd()*w,y=rnd()*h;g.moveTo(x-98,y);g.quadraticCurveTo(x,y+rnd()*2,x+96,y);g.stroke();
        }
      })});
      const stone=M(0xffffff,.76,{map:tex(128,128,(g,w,h)=>{
        g.fillStyle="#c9c7b9";g.fillRect(0,0,w,h);
        for(let j=0;j<5400;j++){g.fillStyle=j%2?"#fff5":"#30241234";g.fillRect(rnd()*w,rnd()*h,1.3,1);}
      },4,4)});
      function sign(s,x,y,z,w,back=false){
        const map=tex(512,96,(g,W,H)=>{
          g.fillStyle="#193c38";g.fillRect(0,0,W,H);g.strokeStyle="#bc9b67";g.lineWidth=3;g.strokeRect(5,5,502,86);
          g.fillStyle="#ffedc0";g.font="bold 52px sans-serif";g.textAlign="center";g.fillText(tr(s),256,67,466);
        });
        P(w,w*96/512,flat(0xffffff,map),x,y,z,{ry:back?pi:0});
      }
      const kit={...c,upper,d,rnd,flat,warm,ebony,glass,brass,oak,stone,sign};
      architecture(kit);
      if(upper)archives(kit);else periodicals(kit);
      for(const x of [0,5.7]){
        B(2.67,3.13,.3,ebony,x,1.565,7.84);
        for(const side of sides){
          B(1.2,2.49,.14,x?stone:oak,x+side*.61,1.25,7.64);
          B(.037,.75,.11,brass,x+side*.14,1.17,7.52);
          B(.043,3.14,.08,brass,x+side*1.31,1.57,7.65);
        }
        sign(x?lift:exit,x,2.8,7.67,2.41,true);
        sign(x?(upper?"▼ 2F":"▲ 3F"):"EXIT",x,1.79,7.53,1.04,true);
        solid(x-1.35,x+1.35,7.46,8);
        spot({id:x?"lift":"exit",n:x?lift:exit,x,z:6.06,r:.63,pick:[x,1.56,7.72,2.67,3.12,.5],fn(){
          if(x)IndoorAccess.goFloor(id,upper?"gw-law":"gw-lawstacks");else Rooms.close();
          return false;
        }});
      }
      const nx=-2.87,nz=3.47;
      solid(nx-.25,nx+.25,nz-.25,nz+.25);
      c.host({key:id,role:"admin",x:nx,z:nz,dir:1.04,top:"#284840",name:L("사서에게 묻기","Ask the librarian"),
        lines:upper?[L("앞쪽 세 서가에는 잡지를 한 권으로 묶어 보관해요. 청구기호의 첫 글자를 보세요.","The three shelves ahead hold bound journals. Check the first letter of your call number."),
          L("찾은 책은 중앙 열람대에 펼쳐 두었어요.","Find your volume open on the central reading stand.")]:
          [L("진열대의 잡지 한 권을 골라 보세요. 후속 기사가 실린 책의 청구기호를 적어 드릴게요.","Pick a magazine. I’ll mark the call number for the sequel."),
           L("위층에서 뒷이야기를 읽으면 표지에 금색 도장이 찍혀요.","Read the sequel upstairs to earn a gold seal on the cover.")]});
    }
  });
}

function architecture(c){
  const {TH:T,scene,low,mat:M,box:B,cyl:C,panel:P,tex,upper,rnd,flat,warm,ebony,glass,oak,stone,brass}=c;
  const h=c.def.h,night=PlayKit.hour()<6||PlayKit.hour()>=19,wet=PlayKit.rain();
  const floor=tex(low?512:1024,low?512:1024,(g,w,h)=>{
    g.scale(w/16,h/16);g.translate(8,8);
    const patch=(x,z,w,d,col)=>{g.fillStyle=col;g.fillRect(x-w/2,z-d/2,w,d);};
    function shade(x,z,w,d){
      g.save();g.translate(x,z);g.scale(w,d);
      const grad=g.createRadialGradient(0,0,.1,0,0,1);
      grad.addColorStop(0,"#1f0e08cf");grad.addColorStop(1,"#1f0e0800");
      patch(0,0,2,2,grad);g.restore();
    }
    patch(0,0,16,16,"#655036");
    for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
      patch(i,j,.989,.989,"hsl(34,18%,"+(68+rnd()*6)+"%)");
      if(i%2&&j%2)patch(i,j,.22,.22,"#4b5653");
    }
    patch(0,1,2.92,14,upper?"#692c2c":"#195150");
    for(const s of sides)for(const x of [1.22,1.31])patch(s*x,1,.036,14,"#ceab72");
    for(let j=0;j<18000;j++)patch(rnd()*16-8,rnd()*16-8,.028,.018,j%2?"#341b0933":"#ffebad40");
    if(!night&&!wet){
      g.save();g.transform(1,-.53,0,1,0,0);
      for(let j=-4;j<5;j++)patch(-4.43,j*1.6-3,7.2,1.47,"#ffdf8d62");g.restore();
    }
    for(const s of sides){
      shade(s*5.7,2.23,2,2.1);shade(s*6.2,-2.42,2.25,3.67);
      shade(s*7.95,0,.85,14);shade(0,s*8,13,1);
    }
    for(const x of [-3,0,3])shade(x,upper?-5.86:-1.36,2.13,1.15);
    if(upper)shade(0,.53,1.6,.85);
  });
  c.shell({wall:stone,ceil:upper?oak:flat(night?0x4b7282:0xd4effa),floor:M(0xffffff,.62,{map:floor}),
    amb:upper?1.3:1.54,ground:0xd4b098,lights:[]});
  const sun=new T.DirectionalLight(night?0xcadeff:0xffedd2,night||wet?1.05:2.05);
  sun.position.set(-8,9,4);scene.add(sun);
  if(!low){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.022;
    Object.assign(sun.shadow.camera,{left:-12,right:12,bottom:-11,top:11,near:.05,far:33});
  }
  const vista=flat(night?0x354e68:wet?0x9ab6cd:0xffffff,tex(768,384,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#74b1cc");sky.addColorStop(.6,"#fce3b3");
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.fillStyle=["#9baeb2","#5d818b","#386c68","#25453e"][j];
      for(let x=0;x<w;x++)g.fillRect(x,114+j*52+Math.sin(x*.016+j*3)*37+Math.cos(x*.037+j)*17+rnd()*11,1,h);
    }
    for(let i=0;i<750;i++){
      const x=rnd()*w,y=264+Math.sin(x*.034)*31+rnd()*143;
      g.fillStyle=["#336454","#a8ae55","#e2b243","#a45f2f","#7f8438"][i%5];
      g.beginPath();g.arc(x,y,4+rnd()*15,0,2*pi);g.fill();
    }
  }));
  for(const s of sides){
    P(14.4,h-1.44,vista,s*7.94,h/2,-.4,{ry:-s*pi/2});
    for(let j=-4;j<=5;j++)B(.15,h,.066,ebony,s*7.84,h/2,j*1.6-1.2,off);
    for(const y of [.7,h-.7,h-1.63])B(.18,.088,14.6,ebony,s*7.84,y,-.4,off);
    B(.46,.08,14.6,oak,s*7.76,.7,-.4,off);
    B(.4,.45,16,oak,s*7.8,.225,0,off);
    c.solid(s*7.54,s*8,-8,8);
    // Shared long reading table, shaded brass lamps, hand rests and chairs.
    const x=s*5.7;
    B(2.96,.12,1.31,oak,x,.75,2.23);
    B(2.89,.035,1.27,brass,x,.674,2.23,off);
    for(const a of sides){
      const px=x+a*.7;
      C(.109,.144,.05,brass,px,.843,2.23,off);C(.02,.02,.34,brass,px,1.024,2.23,off);
      C(.134,.134,.43,glass,px,1.19,2.23,{rz:pi/2,cast:false});
      B(.38,.022,.236,warm,px,1.105,2.23,off);
      for(const b of sides){
        B(.1,.72,.1,oak,x+a*1.31,.36,2.23+b*.52);
        B(.63,.014,.38,glass,px,.818,2.23+b*.407,off);
        const z=2.23+b*.85;
        B(.59,.095,.52,glass,px,.45,z);
        B(.59,.48,.076,glass,px,.72,z+b*.24);
        for(const u of sides)B(.05,.44,.44,oak,px+u*.241,.22,z);
      }
    }
    c.solid(x-1.5,x+1.5,1.09,3.38);
    const geo=new T.SphereGeometry(1,8,5),greens=[M(0x13483c),M(0x4d732e),M(0x809339)];
    for(const z of [-4.69,5.84]){
      const px=z>0?-3.71*s:6.68*s;
      C(.34,.23,.69,stone,px,.345,z);C(.31,.31,.032,ebony,px,.69,z);
      C(.021,.061,1.57,oak,px,1.43,z,off);
      for(let j=0;j<48;j++){
        const angle=j*2.4,r=.1+rnd()*.28;
        const leaf=c.add(new T.Mesh(geo,greens[j%3]),px+Math.sin(angle)*r,1.09+j*.027,z+Math.cos(angle)*r,{rx:rnd()-.5,ry:angle,cast:false});
        leaf.scale.set(.125,.028,.345);
      }
      c.solid(px-.34,px+.34,z-.34,z+.34);
    }
  }
  for(let j=-4;j<=4;j++){
    B(16,.22,.13,upper?oak:ebony,0,h-.12,j*1.83,off);
    if(!upper)B(.09,.14,16,ebony,j*1.83,h-.09,0,off);
  }
  for(const x of [-5,0,5])for(const z of [-3.66,1.83,5.49]){
    C(.018,.018,.81,brass,x,h-.56,z,off);
    C(.39,.42,.11,brass,x,h-.97,z,off);C(.41,.38,.085,warm,x,h-1.059,z,off);
  }
  B(16,h,.2,upper?oak:stone,0,h/2,7.91,off);
  for(let i=0;i<40;i++)B(.073,h,.11,oak,i*.4-7.8,h/2,7.765,off);
}

function portico(c){
  const {TH:T,box:B,cyl:C,panel:P,flat,stone,brass,ebony,glass,oak,tex,rnd}=c;
  const blocks=tex(512,256,(g,w,h)=>{
    g.fillStyle="#6d675d";g.fillRect(0,0,w,h);
    for(let j=0;j<8;j++)for(let i=-1;i<8;i++){
      g.fillStyle="hsl(37,12%,"+(64+rnd()*10)+"%)";g.fillRect(i*64+j%2*32,j*32,63,31);
    }
    for(let i=0;i<23000;i++){g.fillStyle=i%2?"#35271826":"#fff4";g.fillRect(rnd()*w,rnd()*h,1,1);}
  },3,2.33);
  P(16,6.22,c.mat(0xffffff,.84,{map:blocks}),0,3.11,-7.92);
  B(15.8,.24,3.04,stone,0,.12,-6.46,off);B(15.93,.12,3.3,stone,0,.06,-6.35,off);
  c.partition(-8,8,-8,-4.7);
  // Sunlit transom behind the old facade, visually continuous with the atrium roof.
  const skylight=flat(PlayKit.hour()<6||PlayKit.hour()>=19?0x4b7282:0xe4f4f9);
  P(16,2.41,skylight,0,7.399,-7.905);
  for(let j=-5;j<=5;j++)B(.054,2.43,.09,ebony,j*1.45,7.4,-7.83,off);
  B(16,.092,.18,ebony,0,6.201,-7.793,off);
  const pane=flat(0xffffff,tex(128,256,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,w,h);a.addColorStop(0,"#225556");a.addColorStop(.46,"#94b5a5");a.addColorStop(1,"#3b7378");
    g.fillStyle=a;g.fillRect(0,0,w,h);
    for(let i=0;i<72;i++){g.fillStyle="#d5f3e223";g.fillRect(0,3.6*i,w,1);}
  }));
  for(const s of sides){
    for(const x of [2.58*s,5.96*s])for(const upper of [true,false]){
      const y=upper?4.13:1.75,w=upper?.75:1.22;
      B(w+.16,1.67,.14,ebony,x,y,-7.82);P(w,1.53,pane,x,y,-7.738);
      B(w+.33,.13,.29,stone,x,y-.9,-7.74);B(w+.46,.091,.25,stone,x,y+.9,-7.74);
      B(w,.053,.09,ebony,x,y-.414,-7.72,off);
    }
    for(const x of [1.36*s,4.08*s]){
      C(.24,.285,4.87,stone,x,3.043,-5.59,{seg:8});
      for(const [y,r,len] of [[.48,.37,.5],[.75,.316,.07],[.88,.309,.07],[5.41,.291,.08],[5.56,.347,.2]])
        C(r,r,len,stone,x,y,-5.59,{seg:8});
    }
    B(.87,2.43,.19,ebony,s*.45,1.46,-7.7);
    B(.72,2.22,.12,glass,s*.45,1.46,-7.58);
    B(.034,.81,.13,brass,s*.104,1.47,-7.48);
    B(.14,2.69,.46,stone,s*1.02,1.59,-7.59);
    B(1.31,.11,.44,stone,s*.55,3.16,-7.62,{rz:-s*.39});
    B(5.18,.125,3.06,stone,s*2.43,6.94,-6.49,{rz:-s*.297});
  }
  B(9.69,.57,2.95,stone,0,5.938,-6.493);
  B(9.98,.13,3.07,stone,0,6.24,-6.46);
  B(3.68,.45,.08,oak,0,5.949,-4.974,off);
  const plaque=tex(768,96,(g,w,h)=>{
    g.fillStyle="#662e21";g.fillRect(0,0,w,h);g.fillStyle="#f7d499";g.font="bold 63px serif";g.textAlign="center";
    g.fillText("館  書  圖  法  山  崇",384,71);
  });
  P(3.54,.427,flat(0xffffff,plaque),0,5.95,-4.92);
  const triangle=new T.Shape();triangle.moveTo(-4.8,0);triangle.lineTo(4.8,0);triangle.lineTo(0,1.47);triangle.closePath();
  c.add(new T.Mesh(new T.ShapeGeometry(triangle),stone),0,6.22,-5.02,off);
  // A relief of balanced scales and a pair of laurel branches.
  B(.053,.91,.074,brass,0,6.888,-4.97,off);B(1.95,.047,.074,brass,0,7.15,-4.97,off);
  for(const s of sides){
    for(const a of sides)B(.018,.46,.056,brass,s*.88+a*.123,6.952,-4.96,{rz:a*.53,cast:false});
    C(.275,.105,.135,brass,s*.88,6.686,-4.939,off);
    for(let i=0;i<9;i++)B(.31-.017*i,.12,.047,brass,s*(1.48+.216*i),6.535+.004*i*i,-4.977,{rz:s*(i*.08+.26),cast:false});
  }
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
  const {box:B,panel:P,d,flat,oak,brass,ebony,tex,sign,spot,solid}=c;
  portico(c);
  const posters=stories.map((a,i)=>flat(0xffffff,tex(320,434,g=>cover(g,a,d.found&(1<<i)))));
  for(const side of sides){
    for(let k=-1;k<=1;k++){
      const x=side*(6.12+k*.68);
      B(.68,2.1,.4,oak,x,1.05,-2.47);
      for(let j=0;j<3;j++){
        B(.68,.07,.27,brass,x,.34+.58*j,-2.166,off);
        P(.35,.47,posters[(k+j+1)%3],x,.62+.58*j,-2.169,{rx:-.24});
      }
    }
    solid(side*5.1,side*7.14,-2.67,-2.02);
  }
  const rims=[];
  function select(i){rims.forEach((r,j)=>r.color.setHex(i===j?0xffca61:0x5b4833));}
  for(const [i,a] of stories.entries()){
    const x=(i-1)*3,z=-1.36;
    B(1.69,.09,1.04,ebony,x,.065,z);
    B(1.54,.62,.91,oak,x,.398,z);
    B(1.65,.04,1.01,brass,x,.727,z,off);
    B(1.66,.095,1.01,oak,x,.783,z);
    const rim=flat(0x5b4833);rims.push(rim);
    B(.83,1.087,.13,rim,x,1.358,z,{rx:-.235,cast:false});
    P(.74,1.004,posters[i],x,1.375,z+.067,{rx:-.235});
    for(const s of sides){
      for(let j=0;j<4;j++)B(.28,.051,.41,j%2?ebony:oak,x+.586*s,.854+j*.052,z+.067,{ry:.05*j*s,cast:false});
      P(.28,.38,posters[i],x+.586*s,1.037,z+.067,{rx:-pi/2});
    }
    sign(a.title,x,.425,z+.465,1.45);
    solid(x-.86,x+.86,z-.54,z+.54);
    spot({id:a.key,x,z:.64,r:.88,n:L("기사 고르기","Choose article"),pick:[x,.96,z,1.74,1.94,1.08],fn(){
      d.selected=i;select(i);
      return tr(a.clue)+"  "+tr(L("3층","3F"))+"  "+a.code;
    }});
  }
  select(d.selected);
}

// Monographs in the side bays, then the three end bays of bound journals.
// Bright and dark rails are shared by hundreds of books after static batching.
function shelves(c,x,z,angle,letter){
  const {group,box:B,panel:P,oak,brass,ebony,mat:M,rnd,tex,flat}=c;
  const to=group(x,0,z,angle),opts={to,cast:false};
  const palette=[0x752929,0x1d493e,0x4c3441,0x8c653e,0x2a3b53,0x883a2c,0x747556].map(v=>M(v));
  B(2.81,3.16,.16,ebony,0,1.58,-.223,opts);
  for(const s of sides){
    B(.142,3.26,.67,oak,s*1.321,1.63,0,{to});
    B(.036,3.01,.052,brass,s*1.321,1.64,.346,opts);
  }
  B(2.88,.145,.78,oak,0,3.194,0,{to});
  B(2.78,.23,.66,oak,0,.115,0,{to});
  for(let j=0;j<=6;j++){
    const y=.222+j*.437;
    B(2.54,.055,.58,oak,0,y,.015,{to});
    B(2.53,.009,.027,brass,0,y,.317,opts);
    if(j===6)continue;
    let left=-1.234;
    for(let i=0;i<26;i++){
      const w=letter?.13:.065+rnd()*.084;
      if(left+w>1.23)break;
      const h=letter?.373:.238+rnd()*.14,px=left+w/2,pz=.073+rnd()*.025;
      const color=palette[letter?(j+letter.charCodeAt(0))%7:Math.floor(rnd()*7)];
      B(w-.008,h,.347,color,px,y+.028+h/2,pz,opts);
      B(w-.022,.018,.014,brass,px,y+.028+h*.73,pz+.175,opts);
      if(i%3===0)B(w-.027,.044,.012,c.stone,px,y+.101,pz+.175,opts);
      left+=w;
    }
  }
  if(letter){
    const plaque=tex(384,106,g=>{
      g.fillStyle="#153d36";g.fillRect(0,0,384,106);
      g.fillStyle="#ffebaf";g.textAlign="center";g.font="bold 72px serif";g.fillText(letter,192,79);
      for(const x of [27,251])g.fillRect(x,51,106,3);
    });
    P(1.75,.485,flat(0xffffff,plaque),0,3.151,.416,opts);
    const token=B(.76,.093,.065,flat(0xffcd70),x,1.52,z+.372,off);
    token.userData.live=true;token.visible=false;
    return token;
  }
}
function archives(c){
  const {d,spot,solid,sign,box:B,panel:P,oak,ebony,brass,warm,stone,tex,flat}=c;
  d.selected??=0;
  B(16,5.2,.24,ebony,0,2.6,-7.8,off);
  for(const s of sides){
    for(const z of [-3.35,-.43]){
      shelves(c,6.69*s,z,-s*pi/2,null);
    }
    c.partition(6.25*s,7.08*s,-4.8,1.01);
    for(let j=0;j<17;j++)B(.11,5.18,.22,oak,s*(4.56+j*.205),2.59,-7.6,off);
    for(const x of [1.5,4.52]){
      B(.23,5.16,.55,oak,x*s,2.58,-6.11,off);
      B(.047,4.82,.1,brass,x*s,2.58,-5.8,off);
    }
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*3;
    for(let j=0;j<17;j++){
      const a=(j-8)*pi/17;
      B(.31,.165,.53,oak,x+1.49*Math.sin(a),3.12+1.49*Math.cos(a),-6.1,{rz:-a,cast:false});
      B(.27,.047,.045,warm,x+1.389*Math.sin(a),3.12+1.389*Math.cos(a),-5.86,{rz:-a,cast:false});
    }
  }
  sign(L("제본 연속간행물","Bound Periodicals"),0,3.832,-5.69,2.08);
  c.partition(-4.64,4.64,-8,-5.39);
  sign(tr(L("청구기호","Call number"))+"   "+stories[d.selected].code,0,1.211,-5.557,1.59);
  const markers=[];
  stories.forEach(({key},i)=>{
    const x=(i-1)*3;
    markers.push(shelves(c,x,-5.99,0,key));
    spot({id:key,x,z:-3.62,n:L("제본 잡지 찾기","Find a bound issue"),r:.98,pick:[x,1.68,-5.96,2.84,3.34,.93],fn(){
      const a=stories[d.selected];
      if(a.code[0]!==key)return tr(L("청구기호를 다시 확인하세요.","Check your call number."))+"  "+a.code;
      d.volume=d.selected;update();
      return a.code+"   "+tr(a.title)+"   /   "+tr(L("중앙 열람대에 펼쳤어요.","Open on the reading stand."));
    }});
  });
  // An inclined open book with two rigid page blocks and a cloth bookmark.
  const z=.53;
  B(1.9,.11,1.2,ebony,0,.074,z);B(1.65,.81,1,oak,0,.49,z);
  B(1.91,.073,1.19,brass,0,.899,z);B(1.92,.08,1.2,oak,0,.95,z);
  sign(desk,0,.561,z+.506,1.34);
  solid(-.97,.97,z-.61,z+.61);
  const pages=[];
  for(const s of sides){
    const x=s*.39;
    B(.789,1.046,.085,ebony,x,1.392,z,{rx:-.744});
    B(.756,1.007,.081,stone,x,1.447,z+.061,{rx:-.744});
    const map=tex(320,434,()=>{});pages.push(map);
    P(.746,1.001,flat(0xffffff,map),x,1.479,z+.097,{rx:-.744});
  }
  B(.048,1.2,.025,brass,0,1.436,z+.173,{rx:-.744,cast:false});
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
