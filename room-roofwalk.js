/* Kwanjeong 5F, Gate 9 and the main library roof.
   https://lib.snu.ac.kr/about/floor-guide/central-lib-facility/kwanjeongbuilding/5f/
   https://friends.snu.ac.kr/?mod=document&page_id=118&uid=824
   Use the exterior's metre frame. Garden details are original approximations. */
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
  bounds:{x0:west+.15,x1:east-.15,z0:3.6,z1:rim-.15},h:4.65,far:2700,
  spawn,level,
  cams:[
    {id:"lawn",n:L("잔디 길","Lawn"),walk:"lawn",yaw:pi/2},
    {id:"bench",n:L("긴 의자","Bench"),walk:"bench",yaw:0},
    {id:"deck",n:L("전망 데크","Lookout"),walk:"deck",yaw:pi,pitch:.125},
    {id:"gate9",n:L("9번 문","Gate 9"),walk:"gate9",yaw:-pi/2},
    {id:"read",n:L("8층 열람실","8F Reading room"),use:"read"}
  ],build
});
function build(c){
  const {TH:T,scene,low,mat,box,cyl,panel,solid,spot,floor,tex}=c;
  const no={cast:false},flat={rx:-pi/2,cast:false};
  const clamp=x=>Math.min(1,Math.max(0,x));
  let seed=62509;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const basic=(color,map=null,extra={})=>new T.MeshBasicMaterial({color,map,...extra});
  const light={day:1,dusk:0,rain:0,hour:12};
  const sky=new T.HemisphereLight(0xe6f2ff,0xfbe6ca,1.28);
  const sun=new T.DirectionalLight(0xffe4ba,1.75);
  sun.position.set(-12,16,9);scene.add(sky,sun);
  const pale=new T.Color(0xe4efff),night=new T.Color(0x9aafd7),dawn=new T.Color(0xffb270);
  const noon=new T.Color(0xffebcc),cool=new T.Color(0xb4c8e4);
  const glow=basic(0xffe0af),lamp=basic(0xe3ebf6);
  const glass=mat(0x4c6372,.24,{metalness:.37});
  const brass=mat(0xbea075,.46,{metalness:.14});
  let lastHour=-1,wet=false;
  function time(){
    const h=K.hour(),rain=K.rain();
    if(Math.abs(h-lastHour)<1/60&&wet===rain)return;
    lastHour=h;wet=rain;
    const day=clamp(Math.min((h-5)/1.75,(19.6-h)/2.05));
    const dusk=clamp(1-Math.min(Math.abs(h-6),Math.abs(h-18.28))/1.28)*(rain?0:1);
    Object.assign(light,{hour:h,day,dusk,rain:rain?1:0});
    sky.intensity=.36+day*1.08+dusk*.33;
    sky.color.copy(night).lerp(pale,day);
    sun.color.copy(noon).lerp(dawn,dusk).lerp(cool,rain?.85:1-day);
    sun.intensity=.22+day*(rain?.19:1.69)+dusk*.74;
    glow.color.set(0xffdeac).multiplyScalar(.56+.66*(1-day));
    lamp.color.set(0xecf6ff).multiplyScalar(.74+.52*(1-day));
    glass.emissive.set(0x425778).multiplyScalar(.082+.22*day);
    brass.color.set(0xc2ad8d).lerp(dawn,dusk*.44);
  }
  time();c.anim(time);
  window.KwanjeongVista(c,light,18);
  const iron=mat(0x373839,.61),frame=mat(0x706956,.53),bronze=mat(0x433c36,.56);
  const wall=mat(0xd7d3c9),rimMetal=mat(0xc4bdb0,.61),shadow=mat(0x373837);
  const timber=mat(0xa36740,.67),edge=mat(0x75442b,.69),soil=mat(0x494533);

  // Reusable surface tiles. Texture coordinates below follow the real
  // plank, paver and planting directions, including the short riser tops.
  function grain(g,w,h,strength){
    const p=g.getImageData(0,0,w,h);
    for(let i=0;i<p.data.length;i+=4){
      const t=strength*(rand()-.5);
      for(let k=0;k<3;k++)p.data[i+k]+=t;
    }
    g.putImageData(p,0,0);
  }
  function wood(g,w,h){
    g.fillStyle="#453730";g.fillRect(0,0,w,h);
    for(let i=0;i<16;i++){
      const x=i*32,u=rand()*24-10;
      g.fillStyle="rgb("+(146+u)+","+(108+u)+","+(81+u)+")";g.fillRect(x+1,0,30.9,h);
      for(let j=0;j<72;j++){
        g.fillStyle=rand()<.5?"#4824111c":"#ecd2a91a";
        g.fillRect(x+2+rand()*29,rand()*h,rand()*1.35,12+rand()*158);
      }
      g.fillStyle="#47372a";const y=5+Math.floor(rand()*(h-10));
      g.fillRect(x,y,32,1.3);
      for(const dx of [6,26])for(const dy of [-4,4])g.fillRect(x+dx,y+dy,1.6,1.6);
    }
    grain(g,w,h,10);
  }
  function paving(g,w,h){
    g.fillStyle="#646567";g.fillRect(0,0,w,h);
    for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){
      const t=125+rand()*22;
      g.fillStyle="rgb("+t+","+(t+1)+","+(t+6)+")";g.fillRect(x+1,y+1,31,31);
      g.fillStyle="#ffffff30";g.fillRect(x+1,y+1,30,.75);
    }
    grain(g,w,h,23);
  }
  function sod(g,w,h){
    g.fillStyle="#879b45";g.fillRect(0,0,w,h);
    for(let j=0;j<260;j++){
      const x=rand()*w,y=rand()*h,r=8+rand()*77,m=g.createRadialGradient(x,y,0,x,y,r);
      m.addColorStop(0,j%2?"#4958294f":"#c6c95a54");m.addColorStop(1,"#7f942f00");
      g.fillStyle=m;g.fillRect(x-r,y-r,2*r,2*r);
    }
    for(let i=0;i<48000;i++){
      g.fillStyle=i%2?"#d7de6d77":"#40582166";g.fillRect(rand()*w,rand()*h,rand()*2.1,rand()*3.1);
    }
    grain(g,w,h,17);
  }
  const plank=mat(0xffffff,.82,{map:tex(512,512,wood)});
  const stone=mat(0xffffff,.9,{map:tex(512,512,paving)});
  const turf=mat(0xffffff,.93,{map:tex(512,512,sod)});
  for(const m of [plank,stone,turf])m.map.wrapS=m.map.wrapT=T.RepeatWrapping;
  // Merge coplanar tiles and tread tops per material. One indexed mesh for
  // each finish doubles as the touch surface, with no duplicate colliders.
  const tops=new Map();
  function surface(x0,x1,z0,z1,y,m,stepX,stepZ){
    if(!tops.has(m))tops.set(m,{p:[],uv:[],index:[]});
    const {p,uv,index}=tops.get(m),i=p.length/3;
    for(const z of [z0,z1])for(const x of [x0,x1]){
      p.push(x,y,z);
      uv.push(x/stepX,z/stepZ);
    }
    index.push(i,i+2,i+1,i+2,i+3,i+1);
  }
  const [x0,x1,z0,z1]=yard.lawn;
  surface(west,east,3.41,15.4,0,plank,2.72,3.64);
  surface(west,east,15.4,z0,0,stone,3.2,3.2);
  surface(west,east,z1,lip,0,stone,3.2,3.2);
  surface(west,x0,z0,z1,0,stone,3.2,3.2);
  surface(x1,east,z0,z1,0,stone,3.2,3.2);
  surface(x0,x1,z0,z1,0,turf,5.26,4.2);
  // A thin edging breaks up the transition at the pavers.
  for(const z of [z0,z1])box(x1-x0,.027,.038,soil,(x1+x0)/2,.009,z,no);
  for(const x of [x0,x1])box(.038,.027,z1-z0,soil,x,.009,(z1+z0)/2,no);
  surface(west,east,crest,rim,deck,plank,2.72,3.64);
  const shade=tex(64,64,(g,w,h)=>{
    const q=g.createRadialGradient(32,32,1,32,32,32);
    q.addColorStop(0,"#000000b3");q.addColorStop(.46,"#00000060");q.addColorStop(1,"#00000000");
    g.fillStyle=q;g.fillRect(0,0,w,h);
  });
  const shadowMap=basic(0x191525,shade,{transparent:true,depthWrite:false,opacity:.64});
  const contact=(x,y,z,w,h)=>panel(w,h,shadowMap,x,y+.016,z,flat);
  // Timber stair flights. Visible treads, touch picking and the avatar all
  // use the same six risers, even when walking down from the upper deck.
  for(const x of yard.stairs){
    for(let j=0;j<rises;j++){
      const z=lip+j*run,h=step*(j+1);
      box(width,step,.021,edge,x,h-step/2,z+.01,no);
      box(width,.02,.024,timber,x,h-.011,z-.001,no);
      surface(x-width/2,x+width/2,z,z+run,h,plank,2.72,3.64);
    }
    contact(x,0,lip,6.4,.91);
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
  for(const [a,b,u,v] of yard.beds){
    const m=(a+b)/2,n=(u+v)/2,h=u===lip?1.02:.84,w=b-a,d=v-u;
    box(w,h,d,bronze,m,h/2,n,no);box(w-.1,.04,d-.1,soil,m,h+.018,n,no);
    solid(a,b,u,v);
    for(const z of [u,v])box(w,.036,.045,frame,m,h+.017,z,no);
    for(let x=a+1.8;x<b-.12;x+=1.8)box(.015,h,d+.008,shadow,x,h/2,n,no);
    const outside=u===lip?u:v;
    contact(m,0,outside,w*1.4,1.4);
    for(let x=a+.61;x<b-.22;x+=3.1){
      const z=outside+(u===lip?-.01:.01);
      box(.13,.103,.02,iron,x,.236,z,no);
      box(.087,.038,.024,glow,x,.239,z,no);
    }
  }
  for(const [x,z] of yard.benches){
    for(let i=-2;i<=2;i++)box(6,.075,.113,timber,x,.431,z+i*.125,no);
    box(5.93,.072,.55,edge,x,.369,z,no);
    for(const u of [-2.53,0,2.53]){
      const a=x+u;
      for(const dz of [-.239,.239])box(.081,.36,.05,iron,a,.18,z+dz,no);
      box(.081,.039,.528,iron,a,.022,z,no);
    }
    solid(x-3,x+3,z-.323,z+.323);
    contact(x,0,z,8.4,1.53);
    for(const dx of [-2.53,2.53])contact(x+dx,0,z,.72,1.03);
  }

  // Small multi-stem trees. Intersecting groups of leaves keep their
  // shape when the visitor turns or approaches along the planting bed.
  const bark=mat(0x7f705d),reed=mat(0x8c8061);
  const leafMap=tex(256,256,g=>{
    for(let i=0;i<760;i++){
      const a=rand()*pi*2,r=Math.pow(rand(),.58),q=Math.sin(5*a)*.08+1;
      const x=128+102*r*Math.cos(a)*q,y=126+108*r*Math.sin(a)*q;
      const light=.68+.30*rand()+.3*(1-y/256);
      g.fillStyle="rgb("+Math.floor(118*light)+","+Math.floor(152*light)+","+Math.floor(72*light)+")";
      g.beginPath();g.ellipse(x,y,3+rand()*4,4+rand()*7,a+.32,0,pi*2);g.fill();
    }
  });
  const leafMat=new T.MeshLambertMaterial({map:leafMap,side:T.DoubleSide,alphaTest:.37});
  const leafShape=new T.PlaneGeometry(),stems=[];
  function leaf(x,y,z,w,h,ry,rx,tint){
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,0,"YXZ"));
    matrix.scale(new T.Vector3(w,h,1));matrix.setPosition(x,y,z);stems.push([matrix,tint]);
  }
  const twig=(a,b,r0,r1,m)=>{
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const t=cyl(r1,r0,d.length(),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,{seg:6,cast:false});
    t.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
  };
  for(const [x,z,h] of yard.trees){
    const y=z>20?1.06:.88,drift=(rand()-.5)*.24;
    twig([x,y,z],[x+drift,y+h*.79,z],.079,.033,bark);
    for(let i=0;i<5;i++){
      const a=pi*.4*i+rand()*.6;
      const off=.34+rand()*.24,ox=x+drift+off*Math.cos(a),oz=z+off*Math.sin(a),cap=y+h*(.65+rand()*.24);
      twig([x+drift*.55,y+h*(.34+rand()*.21),z],[ox,cap,oz],.033,.012,bark);
      const tint=[0xc6ce92,0xe6e095,0xbdbf82,0xabb68c,0xf2e8b0][Math.floor(rand()*5)];
      const w=.92+rand()*.41;
      leaf(ox,cap,oz,w,w*1.02,a,-.19,tint);
      leaf(ox,cap,oz,w*.9,w*1.15,a+pi/2,.14,tint);
    }
    for(let i=0;i<4;i++)leaf(x+drift,y+h*.92,z,1.58,1.26,i*pi/4,.13,0xd6de9a);
    for(const s of [-1,1])twig([x+s*.64,y,z+.33],[x+drift*.61,y+h*.48,z],.019,.019,reed);
  }
  for(const [a,b,u,v] of yard.beds){
    const base=u===lip?1.06:.88;
    for(let x=a+.45;x<b-.3;x+=low?.54:.37){
      const ht=.28+rand()*.36;
      for(const z of [u+.42,v-.48]){
        leaf(x,base+ht*.43,z,1.23,ht,rand()-.45,0,0xb5c18c);
        leaf(x+.13,base+ht*.42,z,1.25,.72,rand()*pi,-.78,0x94ad71);
      }
    }
  }
  const leaves=new T.InstancedMesh(leafShape,leafMat,stems.length);
  stems.forEach(([m,tint],i)=>{leaves.setMatrixAt(i,m);leaves.setColorAt(i,new T.Color(tint));});
  leaves.computeBoundingSphere();scene.add(leaves);

  // Looking back from the lawn, the reading floors run above a darker
  // glass gallery. Keep the exterior's alternating half-height end bays.
  const shadeGold=mat(0x807565,.53,{metalness:.28}),mirror=mat(0x2b3b4d,.3,{metalness:.34});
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
        quad(a,b,15,15,rand()<.18?0x798794:0x475767);
        continue;
      }
      quad(a,m,15,15+fold,0xdec391);
      quad(m,b,15+fold,15,0xaca495);
      panelQuad([a,u,15],[b,u,15],[m,u,15+fold],null,new T.Color(0x665848));
    }
  }
  const screenGeometry=new T.BufferGeometry();
  screenGeometry.setAttribute("position",new T.Float32BufferAttribute(strips,3));
  screenGeometry.setAttribute("color",new T.Float32BufferAttribute(colour,3));
  screenGeometry.setIndex(out);screenGeometry.computeVertexNormals();
  const skin=new T.Mesh(screenGeometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.18,side:T.DoubleSide}));
  skin.name="kw-roof-screen";scene.add(skin);
  box(135,1,30,shadeGold,20.625,11,0,no);
  box(104,.8,23,frame,15,5.39,.42,no);
  box(104,4.24,22,mirror,15,7.9,.42,no);
  box(104,.54,23,brass,15,10.25,.42,no);
  for(let i=0;i<77;i++)box(.063,4.24,.138,frame,-36.8+i*1.36,7.9,11.46,no);
  box(34.6,14,24,wall,-28.7,3,1.02,no);
  box(30,18,24,wall,103,1,0,no);
  for(let i=0;i<25;i++){
    box(.048,7.1,.12,bronze,94.1+i*.96,1,12.01,no);
  }
  const transom=mat(0x60737f,.29,{metalness:.52});
  function bays(a,b,z){
    const n=Math.ceil((b-a)/1.53),w=(b-a)/n;
    box(b-a,.16,.32,frame,(a+b)/2,.08,z,no);
    box(b-a,4.59,.23,glass,(a+b)/2,2.41,z,no);
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*w;
      box(w-.06,rand()>.7?3.21:2.48,.18,rand()>.58?transom:mirror,x,1.8,z+.044,no);
      box(.056,4.62,.245,iron,a+i*w,2.42,z+.097,no);
    }
    for(const y of [1.02,3.45])box(b-a,.043,.31,frame,(a+b)/2,y,z+.03,no);
    box(b-a+.09,.37,.38,brass,(a+b)/2,4.83,z,no);
  }
  bays(-11.4,door,3.35);
  bays(door,57.5,12.85);
  box(.31,4.7,9.71,glass,door+.15,2.35,8.2,no);
  box(23,.43,10.45,frame,46,4.88,8.1,no);
  for(let i=-3;i<=3;i++)box(.155,4.7,.057,bronze,door,2.35,doorZ+i*1.46,no);
  box(.14,.068,9.61,rimMetal,door,1.09,8.2,no);
  for(const s of [-1,1]){
    box(.052,2.91,1.412,mirror,door-.036,1.46,doorZ+s*.728,no);
    box(.084,2.95,.036,rimMetal,door-.078,1.47,doorZ+s*.031,no);
    box(.093,.882,.051,brass,door-.143,1.21,doorZ+s*.153,no);
  }
  box(.25,.35,3.24,frame,door,3.04,doorZ,no);
  const gateLabel=tex(512,96,(g,w,h)=>{
    g.fillStyle="#27323b";g.fillRect(0,0,w,h);g.fillStyle="#f5eece";
    g.font="bold 59px sans-serif";g.textAlign="center";g.fillText("GATE   9",w/2,70);
  });
  panel(2.14,.401,basic(0xffffff,gateLabel),door-.162,3.15,doorZ,{ry:-pi/2});
  const arrow=tex(512,108,(g,w,h)=>{
    g.fillStyle="#27323b";g.fillRect(0,0,w,h);g.fillStyle="#faf3cf";
    g.font="bold 51px sans-serif";g.textAlign="center";g.fillText("8F   ↑   8A",w/2,72);
  });
  panel(1.6,.337,basic(0xffffff,arrow),door-1.72,2.51,3.73);
  for(let i=0;i<4;i++)box(1.4,.05,.3,lamp,29.9,4.978,4.1+i*2.26,no);
  solid(west,-11.36,3.55,13.14);
  solid(door-.18,east,3.55,13.13);
  for(const [x,z] of yard.plant){
    box(15.58,.21,15.28,shadow,x,.043,z,no);
    box(15.4,4.05,15.1,wall,x,2.025,z,no);
    box(15.72,.19,15.45,rimMetal,x,4.145,z,no);
    box(6.85,1.15,5.9,rimMetal,x,4.815,z+4.3,no);
    box(5.3,1.54,.076,shadow,x,2.85,z-7.56,no);
    for(let i=0;i<9;i++)box(5.24,.065,.18,frame,x,2.173+i*.17,z-7.62,no);
  }
  // The parapet and a clear metal fence enclose the higher deck.
  const rail=mat(0x585555,.42,{metalness:.32});
  function fence(x,z,len,angle,height){
    const g=c.group(x,0,z,angle);
    const block=(w,h,d,M,a,b)=>box(w,h,d,M,a,b,0,{to:g,cast:false});
    block(len,height+.14,.19,bronze,0,(height+.14)/2);
    for(const d of [.27,.53,.79,1.05])block(len,.022,.027,rail,0,height+d);
    block(len,.096,.118,timber,0,height+1.12);
    const count=Math.ceil(len/1.96);
    for(let i=0;i<=count;i++)block(.07,1.07,.065,rail,-len/2+i*len/count,height+.59);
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
