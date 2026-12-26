/* Kwanjeong 5F, Gate 9 and the main library roof.
   https://lib.snu.ac.kr/about/floor-guide/central-lib-facility/kwanjeongbuilding/5f/
   https://friends.snu.ac.kr/?mod=document&page_id=118&uid=824
   Use the exterior's metre frame. Garden details are original approximations.
   잔디, 데크, 포장, 화단, 긴 의자, 난간, 나무는 부품(in-lib-roof, green)과 결 있는 재질이고, 둘레 풍경은 캠퍼스에서 찍은 그림(RoomView "roof")이다.
   하늘 아래라 빛을 굽지 않는다. 해는 게임 시각의 실제 방위를 따르고, 그림자는 시각이 바뀔 때만 다시 그린다(고품질). */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-roofwalk"])return;
const K=window.PlayKit,{L}=K,pi=Math.PI;
const yard=window.BuildingGeometry.libraryGarden();
const [west,east,rim]=yard.edge,[door,doorZ]=yard.gate;
const {deck,lip,crest,run,step,rises,width}=yard;
function level(x,z,smooth=false){
  const k=(z-lip)/run;
  if(smooth)return Math.min(rises,Math.max(0,k+.5))*step;
  return z<lip?0:(z>=crest?deck:(Math.floor(k)+1)*step);
}
const spawn={x:30.8,z:doorZ,cam:pi,pitch:.036};
Rooms.register("gw-roofwalk",{
  dong:"62-1",floor:5,first:true,batch:true,icon:"🌿",
  n:L("5층 옥상정원","Rooftop garden, 5F"),
  sub:L("9번 문에서 잔디와 나무 데크로","From Gate 9 to the lawn and timber deck"),
  bounds:{x0:west+.15,x1:east-.15,z0:3.6,z1:rim-.15},h:4.65,far:420,kits:["in-lib-roof","green","indoor-door"],baked:false,
  spawn,level,
  cams:[
    {id:"lawn",n:L("잔디 길","Lawn"),walk:"lawn",yaw:pi/2},
    {id:"bench",n:L("긴 의자","Bench"),walk:"bench",yaw:0},
    {id:"deck",n:L("전망 데크","Lookout"),walk:"deck",yaw:pi,pitch:.125},
    {id:"gate9",n:L("9번 문","Gate 9"),walk:"gate9",yaw:-pi/2},
    {id:"read",n:L("8층 열람실","8F Reading room"),use:"read"}
  ],build
});
function* build(c){
  const {TH:T,scene,low,mat,box,cyl,panel,solid,spot,floor,tex,surf}=c;
  // 긴 방이라 저품질에서도 맞은편 끝까지 부품이 보이게 한다(기본 90m 는 저품질에서 54m 로 준다)
  const near_=c.part;c.part=(id,x,y,z,o)=>near_(id,x,y,z,{far:160,...o});
  const no={cast:false},clamp=x=>Math.min(1,Math.max(0,x));
  let seed=62509;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[rand()*a.length|0];
  const basic=(color,map=null,extra={})=>new T.MeshBasicMaterial({color,map,...extra});
  // ── 빛: 하늘빛 하나, 해(밤에는 달) 하나 ──
  const light={day:1,dusk:0,rain:0,hour:12};
  const sky=new T.HemisphereLight(0xdfeaff,0x9d9684,1.5),sun=new T.DirectionalLight(0xfff0d8,2.6);
  sun.target.position.set(16,0,20);scene.add(sky,sun,sun.target);
  if(!low){const s=sun.shadow,k=s.camera;sun.castShadow=true;s.mapSize.set(2048,2048);k.left=-52;k.right=52;k.top=34;k.bottom=-34;k.near=5;k.far=170;s.bias=-.0006;s.normalBias=.05;s.autoUpdate=false;}
  const view=window.RoomView?.(c,light,"roof");
  const pale=new T.Color(0xdde9ff),night=new T.Color(0x7f97cc),dawn=new T.Color(0xffa869),noon=new T.Color(0xfff2dc),cool=new T.Color(0xaec2e6);
  const glow=basic(0xffe0af),lamp=basic(0xe3ebf6);
  let lastHour=-1,wet=null;
  function time(){
    const h=K.hour(),rain=!!K.rain();
    if(Math.abs(h-lastHour)<1/60&&wet===rain)return;
    const moved=Math.abs(h-lastHour)>.12;lastHour=h;wet=rain;
    const day=clamp(Math.min((h-5)/1.75,(19.6-h)/2.05)),dusk=clamp(1-Math.min(Math.abs(h-6),Math.abs(h-18.28))/1.28)*(rain?0:1);
    Object.assign(light,{hour:h,day,dusk,rain:rain?1:0});
    sky.intensity=.36+day*2.05+dusk*.1;sky.color.copy(night).lerp(pale,day);
    sun.color.copy(noon).lerp(dawn,dusk).lerp(cool,rain?.85:1-day);
    sun.intensity=.18+day*(rain?.25:2.35)*(1-.35*dusk);
    glow.color.set(0xffdeac).multiplyScalar(.5+.6*(1-day));lamp.color.set(0xecf6ff).multiplyScalar(.72+.5*(1-day));
    if(moved){// 해의 실제 방위와 높이. 관정관이 남동쪽에 서 있어 한낮에는 그 그늘이 정원에 든다
      const rad=pi/180,H=(h-12.35)*15*rad,phi=37.46*rad,dec=6*rad,s=Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H);
      const a=pi+Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))-226.8*rad,up=Math.max(.24,day>.05?s:.7),q=Math.sqrt(1-Math.min(.97,up*up));
      sun.position.set(16+Math.cos(a)*q*80,up*80,20+Math.sin(a)*q*80);if(!low)sun.shadow.needsUpdate=true;
    }
  }
  time();c.anim(time);
  yield;
  // ── 재질 ──
  const stone=surf("porcelain",{c:0xa09a8f,tint:1,r:.42,s:.36}),roofing=surf("conc",{c:0x9a9890});
  const bronze=mat(0x6a5d50,.62),frame=mat(0x857b6d,.55),iron=mat(0x4a4c4f,.5),rimMetal=mat(0xc4c0b6,.5);
  const wall=surf("paint",{c:0xcfcbc0}),dark=mat(0x33373b,.7),soil=surf("rubber",{c:0x4b4031,tint:1}),timber=surf("oak",{c:0x8a5f40,tint:1,r:.3});
  const turf=mat(0xffffff,.95,{map:tex(512,512,(g,w,h)=>{// 짧게 깎은 잔디 바닥. 위에 풀포기 부품을 얹는다
    g.fillStyle="#6d7f3c";g.fillRect(0,0,w,h);
    for(let j=0;j<220;j++){const x=rand()*w,y=rand()*h,r=14+rand()*70,m=g.createRadialGradient(x,y,0,x,y,r),o=j%2?"#4f6530":"#8c9a4c";m.addColorStop(0,o+"50");m.addColorStop(1,o+"00");for(const [a,b] of [[0,0],[w,0],[-w,0],[0,h],[0,-h]]){g.save();g.translate(a,b);g.fillStyle=m;g.fillRect(x-r,y-r,2*r,2*r);g.restore();}}
    for(let i=0;i<30000;i++){g.fillStyle=["#a5b05b70","#39502470","#7f9446a0","#5c7034a0"][i&3];g.fillRect(rand()*w,rand()*h,1+rand(),1.5+rand()*2.6);}
  })});
  // 바깥 데크: 폭 14cm 긴 널, 널 사이 6mm 틈, 이음 자리의 나사못
  const plank=mat(0xffffff,.8,{map:tex(512,1024,(g,w,h)=>{
    const n=16,q=w/n;g.fillStyle="#3b2f26";g.fillRect(0,0,w,h);
    for(let i=0;i<n;i++){
      const u=rand()*26-13,x=i*q+.8,e=60+rand()*(h-120);g.fillStyle="rgb("+(150+u|0)+","+(118+u|0)+","+(90+u*.9|0)+")";g.fillRect(x,0,q-1.6,h);
      for(let j=0;j<70;j++){g.fillStyle=rand()<.55?"#3a241418":"#f0d9b41c";g.fillRect(x+rand()*(q-3),rand()*h,.6+rand()*1.3,40+rand()*300);}
      g.fillStyle="#3b2f26";g.fillRect(x,e,q-1.6,1.6);g.fillStyle="#4a443e";for(const a of [6,q-9])for(const b of [-7,7]){g.beginPath();g.arc(x+a,e+b,1.3,0,7);g.fill();}
    }
  })});
  for(const m of [turf,plank])m.map.wrapS=m.map.wrapT=T.RepeatWrapping;
  yield;
  // ── 바닥: 데크, 돌 포장, 잔디. 재질마다 메시 하나가 걷는 면이자 터치 면이다 ──
  const tops=new Map();
  function surface(x0,x1,z0,z1,y,m){
    const [su,sv]=m===plank?[2.24,4.48]:[4.6,4.6];
    if(!tops.has(m))tops.set(m,{p:[],uv:[],index:[]});
    const {p,uv,index}=tops.get(m),i=p.length/3;
    for(const z of [z0,z1])for(const x of [x0,x1]){p.push(x,y,z);uv.push(x/su,z/sv);}
    index.push(i,i+2,i+1,i+2,i+3,i+1);
  }
  const [x0,x1,z0,z1]=yard.lawn;
  surface(west,east,3.41,15.4,0,plank);
  surface(west,east,15.4,z0,0,stone);surface(west,east,z1,lip,0,stone);surface(west,x0,z0,z1,0,stone);surface(x1,east,z0,z1,0,stone);
  surface(x0,x1,z0,z1,0,turf);surface(west,east,crest,rim,deck,plank);
  for(const z of [z0,z1])box(x1-x0,.05,.012,iron,(x1+x0)/2,.012,z,no);
  for(const x of [x0,x1])box(.012,.05,z1-z0,iron,x,.012,(z1+z0)/2,no);
  for(const x of yard.stairs)for(let j=0;j<rises;j++){// 위 데크로 오르는 여섯 단
    const z=lip+j*run,h=step*(j+1);
    box(width,step,.021,timber,x,h-step/2,z+.01,no);box(width,.006,.05,iron,x,h+.002,z+.035,no);
    surface(x-width/2,x+width/2,z,z+run,h,plank);
  }
  for(const [material,{p,uv,index}] of tops){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setIndex(index);geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    if(material===turf)mesh.name="kj-grass";
    mesh.receiveShadow=!low;
    floor(mesh);scene.add(mesh);
  }
  // 가장자리로 비어져 나온 풀
  const lawn=[0x8ba14c,0x7b9142,0x97a755];
  for(const z of [z0+.05,z1-.05])for(let x=x0+.1;x<x1;x+=.22+rand()*.16){const s=.55+rand()*.35;c.part(rand()<.5?"turf-a":"turf-b",x,-.01,z+(rand()-.5)*.08,{yaw:rand()*6.3,s:[s,s*(.3+rand()*.25),s],c:pick(lawn)});}
  yield;
  // 저품질에는 그림자가 없으니 물건 밑 그늘을 판으로 넣는다
  const shade=low?basic(0x15120f,tex(64,64,(g,w,h)=>{
    const q=g.createRadialGradient(32,32,1,32,32,32);
    q.addColorStop(0,"#000000b3");q.addColorStop(.46,"#00000060");q.addColorStop(1,"#00000000");g.fillStyle=q;g.fillRect(0,0,w,h);
  }),{transparent:true,depthWrite:false,opacity:.62}):null;
  const contact=(x,y,z,w,h)=>{if(low)panel(w,h,shade,x,y+.016,z,{rx:-pi/2,cast:false});};
  // ── 화단: 짙은 금속판 상자, 흙, 낮은 관목과 풀, 작은 나무 ──
  const green=[0x7f9a52,0x6f8c48,0x8aa257,0x5f7f45];
  for(const [a,b,u,v] of yard.beds){
    const m=(a+b)/2,n=(u+v)/2,h=u===lip?1.02:.84,w=b-a,d=v-u;
    box(w,h,.04,bronze,m,h/2,u+.02);box(w,h,.04,bronze,m,h/2,v-.02);box(.04,h,d-.08,bronze,a+.02,h/2,n);box(.04,h,d-.08,bronze,b-.02,h/2,n);
    box(w-.08,.06,d-.08,soil,m,h-.09,n,no);solid(a,b,u,v);
    for(const z of [u+.035,v-.035])box(w,.014,.07,frame,m,h+.007,z,no);for(const x of [a+.035,b-.035])box(.07,.014,d-.14,frame,x,h+.007,n,no);
    for(let x=a+1.8;x<b-.12;x+=1.8)for(const z of [u-.001,v+.001])box(.008,h-.03,.004,dark,x,h/2,z,no);
    const outside=u===lip?u:v,side=u===lip?-1:1;contact(m,0,outside,w*1.25,1.2);
    for(let x=a+.61;x<b-.22;x+=3.1){box(.13,.103,.014,iron,x,.236,outside+side*.007,no);box(.087,.038,.018,glow,x,.239,outside+side*.008,no);}
    // 앞줄은 낮은 회양목과 맥문동, 뒤쪽은 철쭉과 억새
    const top=h-.06,front=outside-side*.42,rear=outside-side*(d-.62);
    for(let x=a+.42;x<b-.3;x+=.56+rand()*.12)c.part(Math.floor((x-a)/2.6)%2?"liriope":"boxwood-low",x,top,front+(rand()-.5)*.16,{yaw:rand()*6.3,s:.82+rand()*.3,c:pick(green)});
    for(let x=a+.7;x<b-.5;x+=1.05+rand()*.35){const k=rand();c.part(k<.5?"azalea":k<.72?"silvergrass":k<.86?"fern":"euonymus",x,top,(front+rear)/2+side*-.35+(rand()-.5)*.5,{yaw:rand()*6.3,s:k<.5?.62+rand()*.25:k<.72?.55+rand()*.2:k<.86?1.1:.55,c:pick(green)});}
    for(let x=a+.5;x<b-.3;x+=.62+rand()*.2)c.part(rand()<.6?"liriope":"meadow",x,top,rear+(rand()-.5)*.3,{yaw:rand()*6.3,s:.8+rand()*.4,c:pick(green)});
  }
  yard.trees.forEach(([x,z,h],i)=>{
    const y=z>20?.95:.77;c.part(i%2?"rf-tree-a":"rf-tree-b",x,y,z,{yaw:i*2.4,s:h/2.35,c:[0x7d9a4e,0x8fa552,0x6f8f4a,0x9aa654][i%4]});
  });
  yield;
  // ── 긴 의자: 잔디 둘레 일곱 ──
  for(const [x,z] of yard.benches){
    for(const s of [-1,1])c.part("rf-bench",x+s*1.5,0,z);
    solid(x-3,x+3,z-.323,z+.323);contact(x,0,z,7.6,1.3);
  }
  // ── 관정관: 잔디에서 돌아보면 유리 복도 위로 열람실 층의 접힌 금속판이 걸려 있다 ──
  // Looking back from the lawn, the reading floors run above a darker
  // glass gallery. Keep the exterior's alternating half-height end bays.
  const strips=[],colour=[],out=[];
  function panelQuad(a,b,d,e,v){
    const i=strips.length/3;
    strips.push(...a,...b,...d);
    for(let j=0;j<3;j++)colour.push(v.r,v.g,v.b);
    out.push(i,i+1,i+2);
    if(e){strips.push(...e);colour.push(v.r,v.g,v.b);out.push(i,i+2,i+3);}
  }
  for(const [x,count,y0,rows] of [[-46.875,108,10.5,6],[88.125,24,-9.75,15]]){
    const fold=.625*Math.tan(pi*16/180);
    for(let i=0;i<count;i++)for(let j=0;j<rows+i%2;j++){
      const a=x+1.25*i,b=a+1.25,m=a+.625,lo=y0+(j-.5*(i%2))*2.25;
      const u=Math.max(y0,lo),v=Math.min(24,lo+2.25);
      const quad=(x0,x1,z0,z1,col)=>{
        const hue=new T.Color(col).multiplyScalar(.91+rand()*.13);
        panelQuad([x0,u,z0],[x1,u,z1],[x1,v,z1],[x0,v,z0],hue);
      };
      if(j>=i%2&&j<rows&&(j+rows+Math.floor(i/2))%2===1){
        quad(a,b,15,15,rand()<.18?0x9fb4bf:0x5c6f7e);
        continue;
      }
      quad(a,m,15,15+fold,0xdec391);
      quad(m,b,15+fold,15,0xaca495);
      panelQuad([a,u,15],[b,u,15],[m,u,15+fold],null,new T.Color(0x665848));
    }
    yield;
  }
  const screenGeometry=new T.BufferGeometry();
  screenGeometry.setAttribute("position",new T.Float32BufferAttribute(strips,3));
  screenGeometry.setAttribute("color",new T.Float32BufferAttribute(colour,3));
  screenGeometry.setIndex(out);screenGeometry.computeVertexNormals();
  const skin=new T.Mesh(screenGeometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.40,metalness:.12,side:T.DoubleSide}));
  skin.name="kw-roof-screen";skin.castShadow=!low;scene.add(skin);
  const glass=view?view.mirror(0x33424c,.62):mat(0x4c6372,.24,{metalness:.37}),clear=view?view.mirror(0x55666d,.42):glass;
  box(135,1,30,frame,20.625,11,0);box(104,.8,23,frame,15,5.39,.42);
  box(104,4.24,22,glass,15,7.9,.42,no);box(104,.54,23,bronze,15,10.25,.42,no);
  for(let i=0;i<77;i++)box(.063,4.24,.138,frame,-36.8+i*1.36,7.9,11.46,no);
  box(34.6,14,24,wall,-28.7,3,1.02);box(30,18,24,wall,103,1,0);
  for(let i=0;i<25;i++)box(.048,7.1,.12,bronze,94.1+i*.96,1,12.01,no);
  // 9번 문이 난 유리 로비: 알루미늄 살과 두 높이 가로대, 안이 어둑하게 비치는 유리
  function bays(a,b,z){
    const n=Math.ceil((b-a)/1.53),w=(b-a)/n;
    box(b-a,.16,.32,frame,(a+b)/2,.08,z,no);box(b-a,4.59,.06,clear,(a+b)/2,2.41,z,no);
    for(let i=0;i<=n;i++)c.part("mullion",a+i*w,.1,z+.05,{size:[.06,4.62,1],c:0x35373a});
    for(const y of [1.02,3.45])box(b-a,.05,.16,iron,(a+b)/2,y,z+.05,no);
    box(b-a+.09,.37,.42,bronze,(a+b)/2,4.83,z);
  }
  bays(-11.4,door,3.35);bays(door,57.5,12.85);
  box(.06,4.7,9.5,clear,door+.02,2.35,8.1,no);box(23,.30,10.45,frame,46,4.88,8.1);
  for(let i=-3;i<=3;i++)if(i)c.part("mullion",door-.03,.02,doorZ+i*1.46,{yaw:pi/2,size:[.06,4.6,1],c:0x35373a});
  for(const s of [-1,1]){
    c.part("leaf-glass",door-.075,.01,doorZ+s*.728,{yaw:-pi/2,size:[1.40,2.86,1]});
    c.part("pull-bar",door-.115,.92,doorZ+s*.12,{yaw:-pi/2,size:[1,.9,1]});
    box(.10,2.95,.06,rimMetal,door-.05,1.47,doorZ+s*1.46,no);
  }
  box(.25,.35,3.24,bronze,door-.02,3.06,doorZ,no);
  const board=tex(512,256,(g,w,h)=>{
    g.fillStyle="#27323b";g.fillRect(0,0,w,h);g.textAlign="center";
    g.fillStyle="#f5eece";g.font="bold 62px sans-serif";g.fillText("GATE   9",w/2,86);
    g.fillStyle="#faf3cf";g.font="bold 54px sans-serif";g.fillText("8F   ↑   8A",w/2,210);
  }),paint=basic(0xe9e9e4,board);
  function plate(v,w,h,x,y,z,ry){const g=new T.PlaneGeometry(w,h),q=g.attributes.uv;for(let i=0;i<4;i++)q.setY(i,(1-v-.5)+q.getY(i)*.5);c.add(new T.Mesh(g,paint),x,y,z,{ry,cast:false});}
  plate(0,2.10,.52,door-.155,3.10,doorZ,-pi/2);plate(.5,1.5,.375,door-1.72,2.51,3.52,0);box(1.56,.43,.03,iron,door-1.72,2.51,3.50,no);
  for(let i=0;i<4;i++)box(1.4,.05,.3,lamp,29.9,4.978,4.1+i*2.26,no);
  solid(west,-11.36,3.55,13.14);
  solid(door-.18,east,3.55,13.13);
  yield;
  // ── 난간 너머: 본관 지붕 바닥과 기계실 둘 ──
  const main=window.__g?.B?.find?.(b=>b.dong==="62"),ring=[[59.15,72.54],[59.21,51.74],[66,51.81],[66.17,18.63],[60.86,18.58],[60.91,1.89],[-27.48,.89],[-27.57,27.7],[-37.33,27.58],[-37.42,52.2],[-29.56,52.31],[-29.67,71.56],[25.74,72.17]];
  const outer=(main?._clibP||main?.p)?.map(([x,z])=>[-(x-131.879276)*.728753064+(z-321.363956)*.684776586,-(x-131.879276)*.684776586-(z-321.363956)*.728753064])||ring;
  const shape=new T.Shape(outer.map(([x,z])=>new T.Vector2(x,-z))),slab=new T.ExtrudeGeometry(shape,{depth:.9,bevelEnabled:false});slab.rotateX(-pi/2);slab.translate(0,-.94,0);
  const roofSlab=new T.Mesh(slab,roofing);roofSlab.receiveShadow=!low;scene.add(roofSlab);
  outer.forEach(([a,b],i)=>{const [u,v]=outer[(i+1)%outer.length],w=Math.hypot(u-a,v-b);if(w<.3||(b+v)/2<36)return;c.add(new T.Mesh(new T.BoxGeometry(w,1.02,.24),wall),(a+u)/2,.45,(b+v)/2,{ry:-Math.atan2(v-b,u-a),cast:false});});
  for(const [x,z] of yard.plant){
    box(15.58,.21,15.28,dark,x,.043,z,no);box(15.4,4.05,15.1,wall,x,2.025,z);
    box(15.72,.19,15.45,rimMetal,x,4.145,z,no);box(6.85,1.15,5.9,rimMetal,x,4.815,z+4.3);
    box(5.3,1.54,.076,dark,x,2.85,z-7.56,no);
    for(let i=0;i<9;i++)box(5.24,.065,.18,frame,x,2.173+i*.17,z-7.62,{rx:.5,cast:false});
    for(const s of [-1,1]){box(1.0,2.1,.05,frame,x+s*5.4,1.25,z-7.57,no);box(3.2,.05,.03,dark,x+s*5.2,3.3,z-7.56,no);}
  }
  // ── 둘레 난간: 낮은 벽 위 각관 기둥과 가로 봉 넷, 나무 손잡이 ──
  function fence(x,z,len,angle,height){
    const h=height+.14,n=Math.round(len/1.96),w=len/n,ca=Math.cos(angle),sa=Math.sin(angle);
    box(len,h,.19,bronze,x,h/2,z,{ry:angle});box(len+.02,.02,.23,frame,x,h+.01,z,{ry:angle,cast:false});
    for(let i=0;i<n;i++){const t=-len/2+w*(i+.5);c.part("rf-rail",x+t*ca,h+.02,z-t*sa,{yaw:angle,size:[w,1,1]});}
  }
  fence((west+east)/2,rim-.022,east-west,0,deck);
  for(const x of [west,east]){
    fence(x,(rim+lip)/2,rim-lip,pi/2,deck);
    fence(x,(lip+13)/2,lip-13,pi/2,0);
  }

  // Looking around and resting only affect this view. A key, touch or
  // transfer away always releases the camera back to the same spot.
  function look(name,pos,yaw,pitch,span){
    let elapsed=0,release;
    const close={n:name,fn(){release?.();return false;}};
    release=c.follow(close,(dt,cam)=>{
      elapsed+=dt;
      const a=yaw+Math.sin(elapsed*.119)*span;
      cam.position.set(...pos);
      cam.lookAt(pos[0]-Math.sin(a)*8,pos[1]-pitch*8,pos[2]-Math.cos(a)*8);
    });
    return false;
  }
  const stand=L("일어서기","Stand up"),done=L("둘러보기 끝내기","Back to walking");
  spot({id:"lawn",n:L("잔디 길 둘러보기","Look down the lawn"),x:30.8,z:23,r:1.83,
    fn:()=>look(done,[30.8,1.59,23],pi/2,-.038,.38)});
  for(const [i,[x,z]] of yard.benches.entries()){
    const facing=z<20?pi:0;
    spot({id:i===1?"bench":"bench"+i,n:L("의자에 앉기","Sit on the bench"),
      x,z:z+(z<20?.92:-.92),r:1.35,pick:[x,.267,z,6,.56,.71],
      fn:()=>look(stand,[x,1.239,z],facing+.36,-.047,.24)});
  }
  spot({id:"deck",n:L("캠퍼스 내려다보기","Look out over campus"),x:8,z:36.51,r:1.5,
    fn:()=>look(done,[8,deck+1.566,37.11],pi-.075,.119,.37)});
  spot({id:"gate9",n:L("9번 문에서 2층으로","Gate 9 to 2F"),x:door-1.5,z:doorZ,r:1.64,
    pick:[door,1.63,doorZ,.42,3.26,3.05],
    fn(){IndoorAccess.goFloor(c.def.id,"gw-studygarden");return false;}});
  spot({id:"read",n:L("8층 열람실로","To the 8F reading room"),x:door-1.72,z:4.97,r:1.21,pick:[door-1.72,2.51,3.73,1.63,.39,.09],
    fn(){IndoorAccess.goFloor(c.def.id,"gw-kwanjeong");return false;}});
}
})();
