/* Gate 5, Kwanjeong Maru and Heritage Lounge form one continuous walk.
   https://lib.snu.ac.kr/about/floor-guide/central-lib-facility/kwanjeongbuilding/
   https://www.archivecenter.net/YTYA/archive/srch/ArchiveNewSrchView.do?i_id=124314
   The section on p.13 dates from before the renumbering. Its levels 100.50
   and 105.00 are today's floors 1 and 2. Runs on pp.20-21 are estimated from
   the 7.5 m grid. Steps, furniture, gallery and exhibits are reconstructions.
   https://friends.snu.ac.kr/?mod=document&page_id=113&uid=197
   https://www.snu.ac.kr/snunow/snu_story?bbsidx=121458&md=v
   The 2026 Heritage Lounge replaces the former Study Garden. Keep its room
   key and the optional game activity. The walk covers the paired tables,
   part of the study booths and the crossing in front of the old library.
   https://www.snunews.com/news/articleView.html?idxno=35065
   https://gubo.kr/project/대신파이낸셜그룹-서울대학교-헤리티지-라운지/ */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-studygarden"])return;
const {L}=PlayKit,pi=Math.PI;
const start=24.25,H=4.5,run=1.25,width=3.32,top=38,gate=17.7;
const rear=-8.5,front=11.85,left=-79,cross=-56.65,aisle=1.51;
const study=H+2.4,rest=H+2.7;
const bands=[-1.56,-.39,.53];
// Facing uphill, the stone stairs take the left side of the wooden seats.
// Each of the three flights rises 1.5 m. The two landings are level.
function level(x,z,smooth){
  if(x>=-start)return 0;
  if(x<=-top)return H;
  const d=(-x-start)/run,slot=Math.floor(d),row=slot%4;
  const y=Math.floor(slot/4)*1.5+row*.5;
  if(row===3)return y;
  if(smooth)return y+(d-slot)*.5;
  return y+(z<bands[row] ? .5 : (1+Math.floor((d-slot)*3))/6);
}
const base={id:"steps",n:L("계단 아래","Lower steps"),walk:"base",yaw:pi/2,pitch:-.19};
const landing={id:"up",n:L("마루 위","Upper steps"),walk:"top",yaw:pi/2,pitch:.05};
const lift={id:"lift",n:L("8층 열람실","Reading room 8F"),use:"lift"};
const roof={id:"roof",n:L("5층 옥상정원","Rooftop garden 5F"),use:"roof"};
const mainDoor={id:"heritage",n:L("본관 연결 통로","Main Library passage"),walk:"walk",yaw:pi,pitch:-.093};
const lower={id:"gate",n:L("5번 출입구","Gate 5"),walk:"exit",yaw:pi,pitch:.01};
const canopy={id:"canopy",n:L("나무 그늘","Canopy"),viewSpot:()=>"leaves",
  pos:[-39.86,H+1.36,-1.35],look:[-40.56,H+1.37,-2.69]};
const journal={id:"journal",n:L("노트 보기","Journal"),viewSpot:()=>"notebook",
  pos:[-39.39,H+1.259,-.25],look:[-40.083,H+.805,-.25]};
for(const lowerEntry of [true,false]){
  Rooms.register(lowerEntry?"gw-maru":"gw-studygarden",{
    dong:"62-1",floor:lowerEntry?1:2,first:true,batch:true,icon:lowerEntry?"📚":"🌿",
    n:lowerEntry?L("관정마루","Kwanjeong Maru"):L("헤리티지 라운지","Heritage Lounge"),
    sub:lowerEntry?L("5번 출입구에서 관정마루를 지나 2층으로","From Gate 5 up the steps to Heritage Lounge"):
      L("2층 관악의 테이블과 빛의 길","Gwanak Table and Path of Light, 2F"),
    bounds:{x0:left,x1:7.45,z0:rear,z1:gate},h:2.4,far:110,level,
    spawn:lowerEntry?{x:0,z:gate-1.91,cam:0,pitch:-.021}:{x:-38.86,z:.045,cam:pi/2,pitch:.032},
    passageSpawn:{x:cross,z:6.75,cam:0,pitch:.023},
    cams:lowerEntry?[base,landing,canopy,lift,journal,lower,roof,mainDoor]:[canopy,journal,base,lift,lower,landing,roof,mainDoor],
    build
  });
}
function build(c){
  const {TH:T,scene,low,box,cyl,mat,panel,solid,partition,spot,tex}=c;
  const garden=c.visitData.garden||(c.visitData.garden={lights:true,studied:false,recorded:false});
  const en=window.I18N?.lang==="en",hour=PlayKit.hour(),night=hour<6||hour>=19;
  const basic=(color,map=null,extra)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...extra});
  const sides=[-1,1],no={cast:false},tau=2*pi;
  let seed=6212;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  scene.add(new T.HemisphereLight(0xfff9ed,0xbab8b1,1.68));
  const key=new T.DirectionalLight(0xfff2de,1.53),bounce=new T.DirectionalLight(0xeaf2ff,.56);
  key.position.set(1,4,2);bounce.position.set(-2,2,-3);scene.add(key,bounce);
  const warm=basic(0xfffcf0),slate=mat(0x353b3b),white=mat(0xfaf9f6),paper=mat(0xfff4db);
  const brass=mat(0xaf8446,.39,{metalness:.21}),fern=mat(0x2d584d),bronze=mat(0x584833);
  const oak=mat(0xd4a475),beech=mat(0xe3bb90),edge=mat(0x70412d),metal=mat(0xb0b8bb,.36,{metalness:.32});
  const dark=mat(0x1f2425),frame=mat(0x73787a),lit=basic(0xfff1c5);
  // Draw maps in metre-sized tiles. A few shared buffers serve all 27
  // treads, including their actual height in the tap raycast.
  function grit(g,w,h,scale){
    const data=g.getImageData(0,0,w,h),v=data.data;
    for(let k=0;k<v.length;k+=4){
      const n=(rand()-.5)*scale;
      v[k]+=n;v[k+1]+=n;v[k+2]+=n;
    }
    g.putImageData(data,0,0);
  }
  const boards=tex(512,512,(g,w,h)=>{
    const colors=["#874727","#95532e","#9d5b38","#774128","#b46939","#844328","#945235","#a76334"];
    for(let j=0;j<32;j++){
      let x=rand()*170-170,y=j*16;
      while(x<w){
        const d=66+Math.floor(rand()*211);
        g.fillStyle=colors[Math.floor(rand()*colors.length)];
        g.fillRect(x,y,d+1,16);
        for(let k=0;k<13;k++){
          g.fillStyle=rand()<.54?"#ffa58518":"#2f140c19";
          g.fillRect(x,y+rand()*16,d*rand(),.15+rand()*.95);
        }
        g.fillStyle="#270e0b32";g.fillRect(x,y,d,1);g.fillRect(x,y,1,16);x+=d;
      }
    }
    grit(g,w,h,11);
  },1,1);
  const limestone=tex(512,512,(g,w,h)=>{
    for(let i=0;i<4;i++)for(let j=0;j<6;j++){
      const v=Math.round(177+rand()*20),u=i*w/4,y=j*h/6;
      g.fillStyle="rgb("+v+","+(v+1)+","+(v-2)+")";g.fillRect(u,y,129,h/6+1);
      g.fillStyle="#27231177";g.fillRect(u,y,128,1);g.fillRect(u,y,1,h/6);
      g.fillStyle="#ffffff72";g.fillRect(u,y+1,128,1);
    }
    grit(g,w,h,17);
  },1,1);
  const marble=tex(256,256,(g,w,h)=>{
    g.fillStyle="#f2f0e5";g.fillRect(0,0,w,h);
    for(let i=0;i<17;i++){
      const x=rand()*w,y=rand()*h;
      g.strokeStyle="#655d4f0c";g.lineWidth=rand()*4;
      g.beginPath();g.moveTo(x-135,y-80);
      g.bezierCurveTo(x-138,y-12,x+8,y+3,x+175,y+125);g.stroke();
    }
    grit(g,w,h,14);
  },1,1);
  // One shared top-down material, including contact shadows on low.
  // Its coordinates are in the same metres as the plan and colliders.
  const W=-top-left,D=front-rear;
  let floorInk;
  const loungeFloor=tex(low?1024:2048,low?512:1024,(g,w,h)=>{
    floorInk=g;
    for(let y=0;y<h;y+=12)for(let x=0;x<w;x+=12){
      const b=207+Math.floor(rand()*5);
      g.fillStyle="rgb("+b+","+(b-9)+","+(b-18)+")";g.fillRect(x,y,12,12);
    }
    g.scale(w/W,h/D);g.translate(-left,-rear);
    const stonePath=(x,z,width,depth)=>{
      g.fillStyle="#ded9d1";g.fillRect(x,z,width,depth);
      for(let j=0;j<depth-.01;j+=.74){
        g.fillStyle="#4b331823";g.fillRect(x,j+z,width,.015);
      }
      for(let i=0;i<width-.01;i+=1.02){
        g.fillStyle="#59442f24";g.fillRect(x+i,z,.019,depth);
      }
    };
    for(const z of [rear,3.3]){
      g.fillStyle="#cfb38e";g.fillRect(left,z,W,z<0?5.18:5.64);
      for(let j=0;j<26;j++){
        const row=z+j*.21;
        let x=left-rand()*2.5;
        while(x<-top){
          g.fillStyle=rand()>.4?"#7546221c":"#fff1c840";
          const len=.6+rand()*3.7;
          g.fillRect(x,row,len,.21);
          g.fillStyle="#512d1718";g.fillRect(x,row,len,.009);
          g.fillRect(x,row,.009,.21);x+=len;
        }
      }
    }
    stonePath(left,8.95,W,front-8.95);
    stonePath(cross-aisle,rear,2*aisle,17.45);
    grit(g,w,h,20);
  });
  function shade(x,z,w,d,k=.32){
    const a=floorInk;
    a.save();a.translate(x,z);a.scale(w/2,d/2);
    const g=a.createRadialGradient(0,0,.25,0,0,1.22);
    g.addColorStop(0,"rgba(37,19,8,"+k+")");g.addColorStop(1,"rgba(37,19,8,0)");
    a.fillStyle=g;a.fillRect(-1.23,-1.23,2.46,2.46);a.restore();
  }
  function contact(x,z,w,d,k=.23){
    const a=floorInk;
    a.fillStyle="rgba(41,23,10,"+k+")";
    a.shadowBlur=low?7:15;a.shadowColor="#22160f99";
    a.fillRect(x-w*.5,z-d*.5,w,d);
    a.shadowBlur=0;a.shadowColor="#00000000";
  }
  // Recessed ceiling lights share a single diffuse map.
  const lighting=tex(256,256,(g,w,h)=>{
    g.fillStyle="#dfdcd7";g.fillRect(0,0,w,h);
    g.fillStyle="#c6c3bd";g.fillRect(0,0,w,1.5);
    g.fillStyle="#a8a7a4";g.fillRect(0,2,w,.5);
    const glow=g.createRadialGradient(128,128,7,128,128,110);
    glow.addColorStop(0,"#ffffff");glow.addColorStop(.12,"#fffdf594");glow.addColorStop(.4,"#ffffff30");glow.addColorStop(1,"#ffffff00");
    g.fillStyle=glow;g.fillRect(0,0,w,h);
    for(const [r,col] of [[13,"#b3afa9"],[12,"#f6f5f2"],[10,"#ffffff"]]){
      g.fillStyle=col;g.beginPath();g.arc(128,128,r,0,tau);g.fill();
    }
    g.fillStyle="#957a604f";g.beginPath();g.arc(128,209,4,0,tau);g.fill();
  },1,1);
  const ceiling=basic(0xffffff,lighting,{vertexColors:true});
  const mixed=(map,tone=0xffffff)=>basic(tone,map,{vertexColors:true});
  const floorWood=mixed(boards),floorTile=mixed(limestone,0xf6f5f0),rug=mixed(loungeFloor);
  const stone=mixed(marble),block=mixed(limestone,0xdadfe1),sideWood=mixed(boards,0xc2b09c);
  floorWood.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\nvarying vec3 deck;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\ndeck=position;");
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>\nvarying vec3 deck;")
      .replace("#include <map_fragment>",`#include <map_fragment>
        vec3 V=cameraPosition-deck;
        vec2 p=deck.xz-(7.8-deck.y)*V.xz/max(.25,V.y);
        vec2 b=fract(p/vec2(1.25,1.66))-.5;
        float k=clamp(V.y*.67,0.,1.)*smoothstep(-26.,-23.,deck.x+3.);
        float l=dot(b,b);
        diffuseColor.rgb+=vec3(.19,.18,.15)*(.07/(.071+l*9.))*(1.-.7*k);
      `);
  };
  const surfaces=new Map();
  function quad(m,points,wash=1){
    let a=surfaces.get(m);
    if(!a)surfaces.set(m,a={v:[],t:[],color:[],ix:[]});
    const i=a.v.length/3;
    for(const [x,y,z,u,v,t=1] of points){
      a.v.push(x,y,z);a.t.push(u,v);
      const light=t*wash;
      a.color.push(light,light,light);
    }
    a.ix.push(i,i+1,i+2,i,i+2,i+3);
  }
  function flat(m,left,right,back,front,y,span=4,lum=1){
    const down=m===ceiling;
    const p=(x,z)=>down?[x,y,z,x/1.25,z/1.66]:[x,y,z,z/span,x/span];
    const points=[p(left,front),p(right,front),p(right,back),p(left,back)];
    quad(m,down?points.reverse():points,lum);
  }
  function side(m,x,z0,z1,y0,y1,lum=1){
    const p=(z,y,k)=>[x,y,z,z/4.8,y/4.8,k];
    quad(m,[p(z1,y0,.74),p(z0,y0,.74),p(z0,y1,1),p(z1,y1,1)],lum);
  }
  function longWall(m,x0,x1,z,y0,y1,lum=1){
    const p=(x,y,k)=>[x,y,z,x/4.8,y/4.8,k];
    quad(m,[p(x0,y0,.74),p(x1,y0,.74),p(x1,y1,1),p(x0,y1,1)],lum);
  }
  function finish(){
    for(const [material,a] of surfaces){
      const g=new T.BufferGeometry();
      for(const [name,key,n] of [["position","v",3],["uv","t",2],["color","color",3]])
        g.setAttribute(name,new T.Float32BufferAttribute(a[key],n));
      g.setIndex(a.ix);
      const m=new T.Mesh(g,material);scene.add(m);
      if([floorWood,floorTile,rug,stone].includes(material))c.floor(m);
    }
  }
  // The path from the glass doors bends left into the 6.64 m wide hall.
  // Keep both adjacent wings out of navigation and shorten the camera boom
  // at the same boundaries. The two floors are never live as separate scenes.
  partition(-38,-2.85,width,gate);
  partition(left,-top,front,gate);
  partition(-top,7.45,rear,-width);
  flat(floorTile,-2.85,7.45,width,gate,0,4.8);
  flat(floorTile,-14,7.45,-width,width,0,4.8);
  flat(floorWood,-start,-14,-width,width,0);
  quad(rug,[[left,H,front,0,0],[-top,H,front,1,0],[-top,H,rear,1,1],[left,H,rear,0,1]]);
  flat(ceiling,-top,-16,-width,width,H+3.28);
  flat(ceiling,-16,7.45,-width,width,3.82);
  flat(ceiling,-2.85,7.45,width,gate,3.82);
  longWall(block,-2.85,-16,width,0,3.82);
  longWall(block,-16,-top,width,0,H+3.28);
  side(block,-2.85,width,gate,0,3.82);
  side(block,7.45,gate,-width,0,3.82);
  longWall(block,-16,7.45,-width,0,3.82);
  side(block,-top,width,-width,study,H+3.28);
  side(block,-top,-width,rear,H,study);
  side(block,-top,8.95,width,H,rest);
  side(block,left,rear,8.95,H,rest);
  longWall(block,left,-top,rear,H,study);
  const tactile=mat(0xe7b92f,.72);
  for(const [i,x] of [start-.39,top+.37].entries()){
    const y=i*H;
    box(.34,.01,5.08,tactile,-x,y+.005,.5,no);
    for(let j=0;j<84;j++)box(.27,.008,.022,oak,-x,y+.014,-1.98+j*.06,no);
  }
  for(let slot=0;slot<11;slot++){
    const sideX=-start-slot*run,course=slot%4;
    const y=1.5*Math.floor(slot/4)+.5*course;
    if(course===3){
      flat(floorWood,sideX-run,sideX,-width,width,y);
      continue;
    }
    const end=bands[course];
    flat(floorWood,sideX-run,sideX,-width,end,y+.5);
    side(sideWood,sideX,-width,end,y,y+.5);
    box(.023,.035,end+width,edge,sideX+.006,y+.486,(end-width)/2,no);
    for(let j=0;j<3;j++){
      const x=sideX-j*run/3,low=y+j/6,high=y+(j+1)/6;
      flat(stone,sideX-(j+1)*run/3,x,end,width,high,1.62);
      side(stone,x,end,width,low,high,.79);
      if(j<2)longWall(sideWood,x-run/3,x,end,high,y+.5);
      box(.018,.012,width-end,edge,x+.007,high-.012,(width+end)/2,no);
    }
  }
  // Wall of vertical wood strips beside the risers. The panel above the
  // gallery and a glazed footbridge frame the long view uphill.
  longWall(sideWood,-top,-16,-width,0,H+3.28);
  for(let j=0;j<194;j++){
    const x=-16.07-j*.113,lo=level(x,-width);
    const y=7.76-lo;
    box(.087,y,.041+rand()*.072,j%4===0?edge:j%5===1?beech:oak,x,lo+y*.5,-width+.029,no);
  }
  const clear=basic(0xbce1df,null,{transparent:true,opacity:.27,depthWrite:false,side:T.DoubleSide});
  box(2.99,.51,width*2,white,-17.38,4.245,0,no);
  box(2.99,.11,width*2,slate,-17.38,3.959,0,no);
  box(1.25,.32,width*2,white,-17.32,3.77,0,no);
  side(block,-16,width,-width,H,H+3.29);
  side(block,-16,-width,width,3.82,H);
  for(const sign of sides){
    const x=-17.38+sign*1.36;
    panel(2*width,1.16,clear,x,5.06,0,{ry:pi/2});
    box(.073,.064,2*width,metal,x,5.64,0,no);
    for(let j=-3;j<=3;j++){
      box(.024,1.07,.024,frame,x,5.04,j*.968,no);
      box(.062,.124,.083,metal,x,4.57,j*.968,no);
    }
  }
  spot({id:"base",x:-22.24,z:1.55,r:.92,
    n:L("관정마루 둘러보기","Look up the steps"),
    d:L("왼쪽 돌계단을 오르면 2층 헤리티지 라운지예요.","Climb the stone stairs on the left to Heritage Lounge.")});
  spot({id:"top",x:-39.14,z:1.32,r:.48,
    n:L("2층 관악라운지","Gwanak Lounge, 2F"),
    d:L("나무 옆 책상에 식물 노트가 놓여 있어요.","There is a field journal on the table beside the tree.")});
  // The far side of the doors suggests the plaza, without keeping a second
  // WebGL campus alive or downloading another copy of its assets.
  const sky=basic(0xffffff,tex(768,384,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h);
    a.addColorStop(0,night?"#111838":"#85b4de");a.addColorStop(.75,night?"#34415c":"#fcfcf5");
    a.addColorStop(1,night?"#1e2734":"#d5d7c8");
    g.fillStyle=a;g.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i+=2){
        const y=119+j*46+Math.sin(i*.013+j*2)*19+Math.cos(i*.04+j)*6+rand()*6;
        g.lineTo(i,y);
      }
      g.lineTo(w,h);g.closePath();
      g.fillStyle=night?["#212947","#171e33","#171c2b","#14191e"][j]:["#8fa7b1","#829a91","#63826c","#466c46"][j];g.fill();
    }
  }));
  panel(24,11,sky,0,2.64,25,{ry:pi});
  const paving=basic(night?0x36383d:0xc2c2be),leafy=mat(night?0x162024:0x5b763c);
  box(24,.2,8,paving,0,-.103,21.6,no);
  for(const side of sides){
    box(9.5,3.42,2,slate,side*7.55,1.69,18.62,no);
    box(1.12,.41,4,frame,side*3.33,.205,21.5,no);
    box(1.18,.61,4,leafy,side*3.33,.604,21.5,no);
    for(let i=0;i<6;i++){
      const x=side*(2.48+rand()*6),z=21.35+rand()*2.65;
      cyl(.034,.077,3.5,bronze,x,1.71,z,no);
      cyl(.74,1.34,2.12,leafy,x,3.14,z,no);
      cyl(.01,.83,1,leafy,x,4.63,z,no);
    }
  }
  box(5.6,.54,2,slate,0,3.584,18.65,no);
  longWall(block,7.45,2.8,gate,0,3.82);
  longWall(block,-2.8,-2.85,gate,0,3.82);
  panel(5.6,3.35,clear,0,1.675,gate);
  for(let i=-2;i<=2;i++)box(.062,3.35,.093,slate,1.4*i,1.675,gate-.025,no);
  for(const y of [.045,2.44,3.26])box(5.61,.084,.106,frame,0,y,gate-.041,no);
  for(const s of sides){
    box(.037,.67,.045,metal,s*.145,1.105,gate-.152,no);
    for(const y of [.8,1.41])box(.04,.035,.122,frame,s*.145,y,gate-.087,no);
  }
  box(5.6,.066,.014,metal,0,.9,gate-.021,no);
  box(4.704,.018,1.8,slate,0,.009,16.74,no);
  function sign(main,sub,w,h,x,y,z,ry=0){
    const ink=tex(640,144,g=>{
      g.fillStyle="#302e2b";g.fillRect(0,0,640,144);
      g.fillStyle="#f4f1eb";g.font="bold 59px sans-serif";g.textAlign="center";
      g.fillText(main,320,74,586);
      g.font="28px sans-serif";g.fillStyle="#e9c687";g.fillText(sub,320,121,590);
    });
    box(w+.035,h+.028,.077,bronze,x,y,z,{ry,cast:false});
    panel(w,h,basic(0xffffff,ink),x+Math.sin(ry)*.041,y,z+Math.cos(ry)*.041,{ry});
  }
  sign(L("5번 출입구","Gate 5"),"05     KWANJEONG",1.86,.44,0,2.883,gate-.091,pi);
  spot({id:"exit",x:0,z:gate-.44,r:.696,n:L("밖으로 나가기","Go outside"),fn(){Rooms.close();return false;}});
  // Exhibition walls and display cases. These graphic studies use only
  // procedural shapes and the in-game palette.
  const grain=tex(512,128,(g,w,h)=>{
    g.fillStyle="#dab48d";g.fillRect(0,0,w,h);
    for(let j=0;j<1750;j++){
      const x=rand()*660-150,y=rand()*h;
      g.lineWidth=.2+rand()*.8;g.strokeStyle=rand()<.5?"#5929042f":"#fff3d525";
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+55,y+rand()*4-2,x+50+rand()*110,y+rand()-.5);g.stroke();
    }
  });
  const veneer=mat(0xffefcd,.69,{map:grain}),walnut=mat(0x9d7657,.6,{map:grain});
  function artwork(index){
    return basic(0xffffff,tex(256,384,(g,w,h)=>{
      g.fillStyle=["#ebe0c5","#bbe0de","#e8e8e1","#ebe5cf","#ece6dd"][index];
      g.fillRect(0,0,w,h);
      const blues=["#587888","#3a5b50","#1f3031","#7f4a25","#d5c6a0"];
      g.fillStyle=blues[3];g.beginPath();g.arc(45+index*36,115,39,0,tau);g.fill();
      for(let k=0;k<3;k++){
        g.fillStyle=blues[(index+k)%5];
        g.beginPath();g.moveTo(0,316);
        for(let i=0;i<=w;i+=2)g.lineTo(i,177+42*k-(31-k*6)*Math.sin(i/38+index+k*.56)-rand()*5);
        g.lineTo(w,316);g.closePath();g.fill();
      }
      g.fillStyle="#211911";g.font="bold 15px serif";g.fillText("GWANAK     /     0"+(index+1),24,358);
      grit(g,w,h,21);
    }));
  }
  const art=Array.from({length:5},(_,i)=>artwork(i));
  function frameArt(x,z,ry,m,w,h){
    const g=c.group(x,1.61,z,ry),to={to:g,cast:false};
    box(w+.14,h+.14,.042,bronze,0,0,0,to);
    box(w+.119,h+.119,.024,white,0,0,.027,to);
    panel(w,h,m,0,0,.041,to);
    box(.21,.125,.017,paper,w/2+.23,-h/2+.19,.011,to);
  }
  for(let i=0;i<5;i++){
    frameArt(7.405,3.8+i*2.64,-pi/2,art[i],1.14,1.71);
    frameArt(-10.7-i*2.48,width-.03,pi,art[(i+2)%5],1.17,1.755);
  }
  // Entrance desk, gallery case and the controlled passage beside it.
  for(const [x,z,w,d] of [[-2.16,8.92,1.187,4.58],[5.603,8.6,1.01,3.274],[-20.98,-2.51,2.38,.87]]){
    solid(x-w/2,x+w/2,z-d/2,z+d/2);
    box(w-.13,.824,d-.081,walnut,x,.414,z,no);
    box(w,.082,d,veneer,x,.865,z,no);
    box(w-.03,.033,d-.045,lit,x,.797,z,no);
    if(x>-3&&x<0){
      box(.311,.462,.721,slate,x,1.151,z-.74,no);
      box(.09,.225,.48,paper,x+.26,1.014,z+.44,no);
    }else{
      box(w*.96,.263,d*.97,clear,x,1.037,z,no);
      for(let i=-1;i<=1;i++){
        const px=x+i*w*.304,pz=z+i*d*.221;
        box(.21,.071,.274,fern,px,.942,pz,{ry:.19});
        box(.19,.05,.261,paper,px,.951,pz,{ry:.19});
      }
    }
  }
  for(const [i,z] of [-2.95,-1.97,-.88,.88,2.95].entries()){
    box(1.389,.889,.206,metal,-4.622,.444,z,no);
    box(1.407,.065,.214,slate,-4.622,.922,z,no);
    box(.227,.021,.142,lit,-4.265,.961,z,no);
    if(i>0)box(.042,.514,.317,clear,-4.62,.487,z-.236,no);
    solid(-5.33,-3.91,z-.126,z+.126);
  }
  sign(L("← 관정마루","← Kwanjeong Maru"),"02    HERITAGE LOUNGE",3.01,.686,.05,2.48,-3.23);
  for(const s of sides)box(.014,.998,.014,slate,.05+s*1.19,3.306,-3.23,no);
  // The lift goes to the reading room or to the garden. Taking the stairs to 2F
  // stays inside this scene. The campus doorway remains the same on exit.
  const liftX=4.472;
  box(3.827,3.82,.356,walnut,liftX,1.91,-3.163,no);
  box(2.451,2.59,.361,slate,liftX,1.295,-3.144,no);
  for(const s of sides)box(1.096,2.409,.365,metal,liftX+s*.56,1.2045,-3.132,no);
  sign(L("8층 열람실","8F Reading Room"),"↑     8A     /     KWANJEONG",2.145,.498,liftX,2.987,-2.929);
  box(.144,.348,.104,dark,liftX+1.4,1.218,-2.956,no);
  box(.077,.079,.048,lit,liftX+1.4,1.261,-2.887,no);
  solid(liftX-1.928,liftX+1.928,-width,-2.864);
  spot({id:"lift",x:liftX,z:-2.226,r:.888,n:L("8층 열람실로 이동","Go to the 8F reading room"),
    pick:[liftX,1.408,-2.91,2.435,2.815,.095],fn(){
      IndoorAccess.goFloor(c.def.id,"gw-kwanjeong");return false;
    }});
  const call=liftX-1.632;
  sign(L("5층 정원","Garden"),"5F",.538,.417,call,1.83,-2.911);
  box(.144,.348,.104,dark,call,1.218,-2.956,no);
  box(.077,.079,.048,lit,call,1.261,-2.887,no);
  spot({id:"roof",x:call,z:-2.226,r:.754,n:L("5층 옥상정원으로","Go to the 5F rooftop garden"),
    pick:[call,1.529,-2.895,.55,1.1,.083],fn(){
      IndoorAccess.goFloor(c.def.id,"gw-roofwalk");return false;
    }});
  // The 2026 layout has a low central ceiling, a slightly higher rest area
  // and an atrium open toward the old library. Keep the two axes free.
  const plaster=basic(0xe0d7cb),cove=basic(0xfff9e9),trim=mat(0x726453);
  const skyPanel=basic(night?0x65768a:0xf8f5e9);
  function soffit(a,b,z0,z1,y,m=plaster){
    box(b-a,.091,z1-z0,m,(a+b)/2,y+.0455,(z0+z1)/2,no);
  }
  for(const [a,b,p,q] of [[left,cross-aisle,-75.66,-61.73],[cross+aisle,-top,-52.45,-40.39]]){
    soffit(a,b,3.32,8.95,rest);
    box(b-a,.3,.095,white,(a+b)/2,study+.15,3.32,no);
    // Wide luminous ceiling pockets. Only the concealed rectangles are raised.
    const z0=-1.207,z1=1.207;
    soffit(a,b,rear,z0,study);
    soffit(a,b,z1,3.32,study);
    soffit(a,p,z0,z1,study);soffit(q,b,z0,z1,study);
    soffit(p,q,z0,z1,study+.57,cove);
    for(const z of [z0,z1])box(q-p,.57,.047,white,(p+q)/2,study+.285,z,no);
    for(const x of [p,q])box(.035,.57,z1-z0,white,x,study+.285,0,no);
    for(let i=1;i<6;i++)box(.126,.117,z1-z0,white,p+(q-p)*i/6,study+.529,0,no);
    for(let x=a+.61;x<b;x+=1.79){
      for(const z of [-7.42,-4.32,-2.61,2.64,4.7,7.55]){
        const y=z>3?rest:study;
        cyl(.048,.048,.018,trim,x,y-.007,z,no);
        cyl(.032,.032,.01,lit,x,y-.019,z,no);
      }
    }
  }
  const passage=cross-aisle;
  for(let i=0;i<28;i++){
    const x=passage+.067+i*.107;
    box(.047,.137,17.45,i===5||i===22?cove:walnut,x,study-.018,.225,no);
  }
  soffit(passage,cross+aisle,rear,8.95,study+.05,dark);
  for(const x of [passage,cross+aisle])box(.11,.53,5.64,white,x,study+.046,6.13,no);
  // The masonry and windows of the older building run past the white
  // openings, on a separate rhythm. Their 4F skylight only needs one face.
  const rough=mat(0xb3aaa0,.95),oldWindow=basic(night?0x5a5142:0x394547);
  const atrium=H+11.44;
  soffit(left,-top,8.95,front,atrium,skyPanel);
  longWall(block,-top,left,front,H,atrium);
  longWall(block,left,-top,8.86,rest+.04,atrium);
  for(const x of [left,-top]){
    const start=x===left?8.95:front,end=x===left?front:8.95;
    side(block,x,start,end,H,atrium);
  }
  for(let i=0;i<11;i++){
    const x=left+W*(i+.5)/11,w=W/11;
    const door=i===5||i===6;
    box(.38,11.425,.411,rough,x-w/2+.185,H+5.71,front-.192,no);
    for(const u of [0,1,2]){
      const y=H+u*3.94;
      if(u===0&&door)continue;
      box(w-.35,.217,.47,rough,x+.184,y+.72,front-.245,no);
      box(w-.48,2.112,.124,oldWindow,x+.184,y+1.876,front-.076,no);
      for(const a of [-1,1])box(.039,2.112,.061,slate,x+.184+a*.56,y+1.876,front-.154,no);
      box(w-.38,.087,.074,slate,x+.184,y+2.289,front-.15,no);
    }
    box(.082,.114,2.9,frame,x,atrium-.069,10.4,no);
  }
  partition(left,-top,front-.455,front);
  const bay=(a,b,n)=>{
    for(let i=0;i<=n;i++){
      const x=a+(b-a)*i/n;
      box(.596,2.714,.783,white,x,H+1.357,8.798,no);
      box(.609,.324,.791,rough,x,H+.162,8.798,no);
      partition(x-.298,x+.298,8.397,9.193);
      contact(x,8.798,.698,.85);
    }
  };
  bay(left+.304,passage-.315,5);bay(cross+aisle+.315,-top-.304,4);
  box(W,8.77,.609,white,left+W/2,rest+4.381,8.862,no);
  const flag=basic(0xffffff,tex(128,384,(g,w,h)=>{
    g.fillStyle="#121b34";g.fillRect(0,0,w,h);
    g.textAlign="center";g.fillStyle="#fff2dd";g.font="38px serif";g.fillText("SNU",64,242);
    g.fillRect(26,258,76,2);g.font="19px serif";g.fillText("1946",64,287);
  }),{side:T.DoubleSide});
  for(let i=0;i<7;i++){
    const x=left+2.2+i*5.725;
    panel(1.12,4.806,flag,x,H+5.69,10.352,{ry:pi/2});
    box(.046,.065,1.331,slate,x,H+8.091,10.352,no);
    for(const j of sides)box(.012,3.37,.012,slate,x,H+9.768,10.352+j*.54,no);
  }
  // An original silhouette, at the end of the cross axis.
  const ridge=tex(768,320,(g,w,h)=>{
    g.fillStyle="#dfdac2";g.fillRect(0,0,w,h);
    for(let j=0;j<8;j++){
      g.fillStyle=["#b9b09a","#bdb79d","#ab9e7d","#98805e","#907851","#785731","#60492c","#4b3829"][j];
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<w;i++){
        const u=i/w;
        g.lineTo(i,154+21*j-89*Math.sin(u*pi)-12*Math.sin(u*23+j)-9*Math.cos(i*.062)+rand()*12);
      }
      g.lineTo(w,h);g.fill();
    }
    grit(g,w,h,33);
  });
  panel(6.531,2.33,basic(0xffffff,ridge),cross,H+1.332,rear+.046);
  spot({id:"ridge",x:cross,z:-6.73,r:.91,n:L("관악산 능선 살펴보기","Look at the ridge"),
    d:L("뒤를 돌아 빛의 길을 걸으면 본관의 옛 창이 보여요.","Turn around and follow the Path of Light to the windows of the old building.")});
  // The old facade has a glazed double door at the crossing.
  const portal=basic(0xffffff,tex(128,128,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h);
    for(const [i,c] of [[0,"#819697"],[.367,"#cad5cd"],[.65,"#e7e3d4"],[1,"#9f9c91"]])a.addColorStop(i,c);
    g.fillStyle=a;g.fillRect(0,0,w,h);
    g.fillStyle="#fff9e7c8";g.fillRect(0,58,w,5);g.fillRect(0,65,w,1);
  })),bar=mat(0x696358,.48);
  box(3.19,2.72,.214,slate,cross,H+1.36,front-.261,no);
  box(3.02,2.61,.055,portal,cross,H+1.305,front-.383,no);
  for(const s of sides){
    const x=cross+s*1.154;
    box(.571,2.575,.028,oldWindow,x,H+1.308,front-.426,no);
    for(const v of [.008,.855])box(.032,2.615,.042,bar,cross+s*v,H+1.307,front-.436,no);
    box(.85,.04,.031,bar,cross+s*.43,H+.82,front-.437,no);
    box(.04,.745,.063,brass,cross+s*.16,H+1.07,front-.474,no);
  }
  box(3.15,.344,.051,slate,cross,H+2.445,front-.451,no);
  sign(L("본관 4층","Main Library 4F"),"HERITAGE LIBRARY",2.326,.348,cross,H+2.451,front-.487,pi);
  spot({id:"walk",x:cross,z:9.275,r:1.33,n:L("본관 4층으로","Main Library 4F"),
    pick:[cross,H+1.3,front-.514,2.73,2.59,.11],fn(){
      IndoorAccess.crossLibrary(c.def.id);return false;
    }});
  // The two halves of the Gwanak Table stop short of the north-south
  // walkway. One continuous top per half avoids seams across the returns.
  const linen=mat(0xe1ceaa),chairWood=mat(0x94633f),seatSide=mat(0xac8056);
  const joint=mat(0x563e2b),pendant=basic(0xfffcdb);
  function seat(x,z,angle){
    const g=c.group(x,H,z,angle+(rand()-.5)*.14);
    const to={to:g,cast:false};
    box(.433,.05,.397,chairWood,0,.397,0,to);
    box(.424,.059,.389,linen,0,.447,-.013,to);
    for(const s of sides){
      box(.037,.39,.039,chairWood,s*.198,.198,-.162,{...to,rx:.065});
      box(.033,.76,.044,chairWood,s*.201,.378,.184,{...to,rx:.046});
      box(.031,.032,.344,chairWood,s*.197,.329,-.012,to);
    }
    box(.472,.127,.041,seatSide,0,.718,.231,{...to,rx:.149});
    for(const s of sides)box(.078,.127,.038,seatSide,.268*s,.717,.218,{...to,ry:s*.289,rx:.149});
    shade(x,z,.947,.79);
    solid(x-.237,x+.237,z-.227,z+.227);
  }
  const slabSize=.598,armSize=.609,armD=1.896,round=.562;
  function table(a,b,near,far){
    const length=b-a,mid=(a+b)*.5;
    const outline=new T.Shape();
    const point=(x,z)=>outline.lineTo(x,-z);
    const corner=(x,z,u,v)=>outline.quadraticCurveTo(x,-z,u,-v);
    function branch(cx,s){
      const l=cx-s*armSize,r=cx+s*armSize,d=s*slabSize,k=s*round;
      point(l-k,d);corner(l,d,l,d+k);
      point(l,s*armD);point(r,s*armD);
      point(r,d+k);corner(r,d,r+k,d);
    }
    outline.moveTo(a,-slabSize);
    branch(near,1);
    point(b,slabSize);point(b,-slabSize);
    branch(far,-1);point(a,-slabSize);outline.closePath();
    const geometry=new T.ExtrudeGeometry(outline,{steps:1,depth:.061,bevelEnabled:false,curveSegments:7});
    const uv=geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-a)/length,.5+uv.getY(i)/3.8);
    geometry.rotateX(-pi/2);
    const surface=c.add(new T.Mesh(geometry,veneer),0,H+.69,0,no);
    surface.name="gwanak-table";
    contact(mid,0,length-.08,1.381);
    solid(a,b,-.606,.606);
    box(length-.21,.121,.139,chairWood,mid,H+.619,0,no);
    for(let j=0;j<=5;j++){
      const x=a+.16+(length-.32)*j/5;
      box(.126,.129,.952,chairWood,x,H+.144,0,no);
      for(const s of sides)box(.102,.682,.097,seatSide,x,H+.341,s*.479,no);
    }
    for(const [s,x] of [[1,near],[-1,far]]){
      const z=.5*s*armD;
      solid(x-armSize,x+armSize,0,2*z);contact(x,z,1.23,armD);
      for(const u of sides)box(.096,.706,.091,seatSide,x+u*.471,H+.353,z*1.78,no);
      const l=x-a-1.777,r=b-x-1.777,n=Math.round(17*l/(l+r));
      // 17 along the edge, one on each return and one at its end.
      for(let j=0;j<17;j++){
        const u=j<n?a+.413+l*j/(n-1):b-.413-r*(j-n)/(16-n);
        seat(u,s*(.847+rand()*.132),s>0?0:pi);
      }
      for(const u of sides)seat(x+u*.895,s*1.542,u*pi/2);
      seat(x,s*2.179,s===1?0:pi);
      box(length-.53,.039,.047,bronze,mid,H+1.765,s*.214,no);
      box(length-.536,.013,.036,pendant,mid,H+1.74,s*.214,no);
      for(let i=1;i<5;i++){
        const px=a+i*length/5;
        const g=c.group(px,H+1.765,0);
        for(const u of sides){
          const x0=u*.741,dy=1.203,d=Math.hypot(x0,dy);
          box(.004,d,.004,dark,x0*.5,dy*.5,s*.217,{to:g,rz:Math.atan2(x0,dy),cast:false});
        }
      }
      for(let j=0;j<6;j++){
        const u=a+(j+.59)*length/6;
        box(.174,.009,.058,trim,u,H+.754,s*.066,no);
        box(.063,.009,.043,slate,u-.04,H+.758,s*.066,no);
        if(rand()<.43&&u<b-1.4){
          const k=rand();
          box(.196,.031,.25,k<.5?fern:walnut,u,H+.766,s*.384,{ry:k*.31});
          box(.183,.022,.238,paper,u,H+.77,s*.384,{ry:k*.31});
        }
      }
    }
  }
  table(-53.77,-39.65,-43.16,-50.01);
  table(-74.72,-60.13,-69.35,-64.75);
  function setLights(on){garden.lights=on;pendant.color.set(on?0xfffcdb:0x665747);}
  setLights(garden.lights);
  const sw=-51.83;
  box(.212,.063,.122,dark,sw,H+.781,.512,no);
  box(.125,.014,.057,pendant,sw,H+.818,.512,no);
  spot({id:"lamps",x:sw,z:1.584,r:.781,pick:[sw,H+.806,.506,.25,.144,.128],
    n:L("펜던트 조명 조절","Toggle pendant lights"),fn(){
      setLights(!garden.lights);
      return garden.lights?L("테이블 위 조명을 켰어요.","The lights above the table are on."):L("테이블 위 조명을 껐어요.","The lights above the table are off.");
    }});
  // One-metre desks, 70 cm deep, in oak study bays behind the lounge.
  // Leave a gap at each bank for the cross-aisles and end walkways.
  const amber=basic(0x9e9078,null,{transparent:true,opacity:.165,depthWrite:false,side:T.DoubleSide});
  const orb=new T.SphereGeometry(1,12,8);
  function ball(m,x,y,z,w,h,d){
    const q=c.add(new T.Mesh(orb,m),x,y,z,no);
    q.scale.set(w,h,d);return q;
  }
  const cushion=mat(0xe9dcc5),gray=mat(0x897e72);
  for(const [a,b,n] of [[-74.49,-59.85,11],[-54.47,-39.88,11]]){
    const gap=(b-a)/n;
    partition(a,b,-3.564,-3.198);
    contact((a+b)*.5,-3.376,b-a,.645);
    for(let i=0;i<=n;i++){
      const x=a+gap*i;
      box(.057,2.393,.407,veneer,x,H+1.195,-3.38,no);
      if(i===n)break;
      const u=x+gap*.5;
      box(gap,.516,.321,veneer,u,H+.258,-3.38,no);
      box(gap,.037,.422,oak,u,H+.527,-3.38,no);
      box(gap,.037,.387,veneer,u,H+1.914,-3.38,no);
      box(gap,.274,.345,veneer,u,H+2.263,-3.38,no);
      if(i===0||i===n-1){
        box(gap,2.1,.336,veneer,u,H+1.051,-3.38,no);continue;
      }
      panel(gap-.05,1.58,amber,u,H+1.31,-3.419);
      if(i%4===2){
        for(let j=-1;j<=1;j++)box(.23,.051,.32,j!==0?gray:fern,u+j*.006,H+.583+.051*(j+1),-3.379,{ry:j*.111,cast:false});
      }
    }
    for(const s of sides){
      const x=s<0?a:b;
      box(.107,2.4,1.797,veneer,x,H+1.2,-7.59,no);partition(x-.05,x+.05,rear,-6.69);
    }
    const m=10;
    for(let i=0;i<m;i++){
      const x=a+(b-a)*(i+.5)/m;
      if(i!==0){
        const edge=x-(b-a)/(2*m);
        box(.066,2.4,1.812,veneer,edge,H+1.2,-7.594,no);
      }
      box(1.25,.414,.686,walnut,x,H+.207,-8.14,no);
      box(1.248,.093,.674,cushion,x,H+.448,-8.131,no);
      box(1.25,.448,.135,cushion,x,H+.671,-8.383,no);
      const desk=box(1,.054,.7,veneer,x,H+.726,-7.164,no);
      desk.name="focus-surface";
      cyl(.032,.032,.71,dark,x,H+.356,-7.144,no);
      ball(lit,x-.497,H+1.522,-7.31,.081,.081,.081);
      box(.188,.065,.064,bronze,x-.58,H+1.522,-7.31,no);
      shade(x,-7.17,1.24,1.77);
    }
    solid(a,b,rear,-6.685);
    for(let i=0;i<6;i++){
      const x=a+1.352+i*2.43;
      box(2.196,.055,.704,paper,x,H+.73,-3.954,no);
      for(const s of sides){
        box(.063,.706,.67,veneer,x+s*1.03,H+.35,-3.943,no);
        seat(x+s*.5,-4.62,pi);
      }
    }
    solid(a,b,-4.312,-3.602);
  }
  // A recess of white gravel under the existing black stair. It is a
  // background feature and has no path up to the next floor.
  const wellX=-49.824,wellZ=6.39;
  const stepsW=4.27,stepsD=3.794;
  const iron=mat(0x211e1d),pebble=tex(256,256,(g,w,h)=>{
    const spill=g.createLinearGradient(0,0,0,h);
    for(const [offset,color] of [[0,"#f2eadd"],[.17,"#c6bcae"],[.42,"#71675d"],[.85,"#a19083"],[1,"#faebcf"]])spill.addColorStop(offset,color);
    g.fillStyle=spill;g.fillRect(0,0,w,h);grit(g,w,h,104);
  });
  solid(wellX-stepsW/2,wellX+stepsW/2,wellZ-stepsD/2,wellZ+stepsD/2);
  box(stepsW,.026,stepsD,basic(0xffffff,pebble),wellX,H+.015,wellZ,no);
  for(const s of sides){
    for(const p of [0,1,2,3]){
      const x=wellX+s*stepsW*.5;
      box(.025,.406,.025,iron,x,H+.205,wellZ+stepsD*(p/3-.5),no);
    }
    box(stepsW,.033,.033,iron,wellX,H+.413,wellZ+s*stepsD*.5,no);
    box(.033,.033,stepsD,iron,wellX+s*stepsW*.5,H+.413,wellZ,no);
  }
  shade(wellX,wellZ,stepsW*1.46,stepsD*1.46,.53);
  for(let i=0;i<7;i++){
    ball(i%2?dark:frame,wellX+rand()*3.56-1.78,H+.105,wellZ+rand()*3-1.5,.11+rand()*.147,.172,.219);
  }
  // Looking out of the old building, the return landing is over the
  // gravel on the left. The lower flight meets the floor at the right.
  // The upper flight, seen through glass, disappears at the soffit.
  const mid=wellX-1.469,x0=wellX-.812,x1=wellX+2.128;
  const rise=1.872,turnZ=wellZ-.437,zFront=turnZ+.717,zBack=turnZ-.717;
  const crest=H+rise,rail=.806,runX=x1-x0;
  box(1.335,.35,2.883,iron,mid,crest-.175,turnZ,no);
  function steel(a,y,b,v,depth,h,z){
    const dx=b-a,dy=v-y;
    box(Math.hypot(dx,dy),h,depth,iron,(a+b)*.5,(y+v)*.5,z,{rz:Math.atan2(dy,dx),cast:false});
  }
  for(const s of sides){
    const line=turnZ+s*1.438,landing=s>0?zFront:zBack,up=-s*rise/runX;
    panel(1.323,rail,clear,mid,crest+rail*.5,line);
    box(1.348,.044,.047,iron,mid,crest+rail,line,no);
    steel(x0,crest-.16,x1,crest-.16+up*runX,1.423,.318,landing);
    for(const j of sides){
      const z=landing+j*.708;
      steel(x0,crest-.128,x1,crest-.128+up*runX,.039,.397,z);
      steel(x0,crest+rail,x1,crest+rail+up*runX,.041,.044,z);
      for(let i=0;i<=3;i++){
        const a=x0+i*runX/3;
        if(crest+(a-x0)*up>rest)continue;
        box(.031,rail,.036,iron,a,crest+(a-x0)*up+rail*.5,z,no);
      }
      const edge=(x,y)=>[x,crest+(x-x0)*up+y,z,0,0];
      quad(clear,[edge(x0,0),edge(x1,0),edge(x1,rail),edge(x0,rail)]);
    }
    for(let i=0;i<10;i++){
      const a=(i+.5)*runX/10,y=crest+a*up;
      if(y>rest+.14)break;
      box(runX/10+.004,.172,1.357,iron,x0+a,y-.018,landing,no);
    }
    const x=mid-.642;
    box(.038,rail,.04,iron,x,crest+rail*.5,line,no);
  }
  const sideX=mid-.649;
  panel(2.868,rail,clear,sideX,crest+rail*.5,turnZ,{ry:pi/2});
  box(.045,.044,2.889,iron,sideX,crest+rail,turnZ,no);
  box(.168,.259,1.419,iron,x1-.061,H+.131,zFront,no);
  // Book rails, benches and the small nest seats between the two walkways.
  const spines=[fern,paper,walnut,slate,gray,beech,white,chairWood];
  function rack(a,b,z){
    const x=(a+b)/2,w=b-a;
    partition(a,b,z-.202,z+.201);contact(x,z,w,.56);
    for(const s of sides)box(.034,1.845,.296,iron,x+s*(w/2-.079),H+.923,z,no);
    for(let i=0;i<3;i++){
      const y=H+.716+.434*i;
      box(w,.045,.328,veneer,x,y,z,no);
      box(w,.342,.038,oak,x,y+.171,z,no);
      box(w,.025,.028,lit,x,y-.025,z+.104,no);
      for(let j=0;j<6;j++){
        const u=a+(j+.5)*w/6,h=.21+rand()*.086,m=spines[Math.floor(rand()*spines.length)];
        for(const s of sides){
          box(.196,h,.022,m,u,y+.026+h*.5,z+s*.078,{rx:-s*.272,cast:false});
          box(.137,.018,.013,m===paper?gray:paper,u,y+.064+h*.48,z+s*.09,no);
        }
      }
    }
  }
  rack(-69.612,-64.761,3.774);rack(-47.136,-42.54,3.774);
  function sofa(x,z,n){
    const w=.69*n;
    solid(x-w/2,x+w/2,z-.395,z+.396);
    contact(x,z,w,.726);
    box(w,.283,.737,walnut,x,H+.188,z,no);
    for(let i=0;i<n;i++){
      const u=x+(i-(n-1)*.5)*.69;
      box(.681,.166,.668,cushion,u,H+.372,z,no);
      box(.686,.486,.153,cushion,u,H+.604,z-.314,{rx:-.078,cast:false});
    }
    box(w,.022,.039,lit,x,H+.179,z+.374,no);
  }
  sofa(-75.929,3.88,6);
  sofa(-45.34,5.632,5);
  for(const x of [-75.68,-45.282]){
    const z=x<-60?5.109:6.93;
    cyl(.293,.293,.044,walnut,x,H+.516,z,no);
    cyl(.049,.049,.488,iron,x,H+.239,z,no);
    cyl(.187,.187,.023,iron,x,H+.019,z,no);
    solid(x-.25,x+.25,z-.25,z+.25);shade(x,z,.85,.85);
  }
  for(let i=0;i<4;i++){
    const x=-65.484+i*1.739;
    for(const s of sides){
      const z=6.578+s*.944;
      solid(x-.305,x+.305,z-.33,z+.33);
      shade(x,z,1.04,.914);
      box(.622,.138,.615,linen,x,H+.371,z,no);
      box(.632,.408,.084,linen,x,H+.574,z+s*.306,no);
      for(const u of sides){
        box(.032,.736,.034,seatSide,x+u*.301,H+.367,z+s*.316,no);
        box(.032,.599,.034,seatSide,x+u*.301,H+.299,z-s*.261,no);
        box(.046,.054,.616,seatSide,x+u*.301,H+.596,z+s*.024,no);
      }
    }
    cyl(.298,.298,.043,walnut,x,H+.467,6.58,no);
    cyl(.042,.042,.431,iron,x,H+.216,6.58,no);
    solid(x-.243,x+.243,6.339,6.822);shade(x,6.58,1.02,1.02);
  }
  // Retain the botany exercise with a potted tree at the first table.
  {
    const x=-40.56,z=-2.655;
    cyl(.243,.198,.472,trim,x,H+.236,z,no);
    cyl(.244,.244,.019,joint,x,H+.462,z,no);
    shade(x,z,1.115,1.397);solid(x-.23,x+.23,z-.23,z+.23);
    // Tapered living branches, each the exact distance between two forks.
    const treeZ=0,tree=c.group(-40.56,H+.168,-2.655);
    tree.scale.set(.317,.413,.293);
    const bark=mat(0x7b5940,.84,{map:grain});
    const V=T.Vector3,up=new V(0,1,0),temp=new V();
    function branch(a,b,r){
      temp.subVectors(b,a);
      const stick=cyl(.76,1,temp.length()+r*.37,bark,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,{seg:8,to:tree});
      stick.scale.x*=r;stick.scale.z*=r;stick.quaternion.setFromUnitVectors(up,temp.normalize());
    }
    // Curved lanceolate leaves, folded along the midrib. One geometry,
    // one draw call for the crown and low rosettes, even on mobile.
    const vertices=[],indices=[],colors=[];
    const width=[.015,.27,.305,.24,.008],bend=[0,.085,.119,.103,-.018];
    for(let y=0;y<5;y++)for(let x=-1;x<=1;x++){
      const w=width[y]*x;
      vertices.push(w,y/4,bend[y]+Math.abs(w)*.265);
      const tone=x===0?1.13:x===1?.9:.98;
      colors.push(tone,tone,tone);
      if(y>0&&x<1){const a=(y-1)*3+x+1;indices.push(a,a+1,a+3,a+1,a+4,a+3);}
    }
    const blade=new T.BufferGeometry();
    blade.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
    blade.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    blade.setIndex(indices);blade.computeVertexNormals();
    const leaves=new T.InstancedMesh(blade,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),low?795:1280);
    const leafPose=new T.Object3D(),tint=new T.Color();
    let count=0;
    function leaf(p,az,pitch,len,w,shade){
      leafPose.position.copy(p);leafPose.rotation.set(pitch,az,rand()*.43-.215,"YXZ");
      leafPose.scale.set(w,len,len);leafPose.updateMatrix();
      leaves.setMatrixAt(count,leafPose.matrix);
      tint.setHSL(.246+rand()*.102,.48+rand()*.31,shade*.65+.074*rand());
      leaves.setColorAt(count++,tint);
    }
    const root=new V(0,.686,treeZ),fork=new V(-.089,1.407,treeZ+.086);
    branch(root,fork,.139);
    for(let i=0;i<9;i++){
      const a=tau*i/9;
      branch(new V(0,1.021,treeZ),new V(.331*Math.sin(a),.69,treeZ+.331*Math.cos(a)),.058);
    }
    for(let i=0;i<9;i++){
      const a=i*2.3999,k=i/8,sin=Math.sin(a),cos=Math.cos(a);
      const elbow=new V((.36-.23*k)*sin,2.026+k*.715,treeZ+(.39-.27*k)*cos);
      const stem=new V(elbow.x+sin*(.59-.47*k),2.211+k*1.92,elbow.z+cos*(.64-.52*k));
      branch(fork,elbow,.041+k*.028);branch(elbow,stem,.036+k*.016);
      for(let j=0;j<5;j++){
        const b=a+(j-2)*.556,l=.686+rand()*.27-k*.22;
        const end=new V(stem.x+Math.sin(b)*l,stem.y+.178+.367*rand(),stem.z+Math.cos(b)*l);
        branch(stem,end,.021);
        const n=low?2:4;
        for(let f=0;f<n;f++){
          const theta=b+(f-n*.5)*.411;
          const tip=new V(end.x+.273*Math.sin(theta),end.y+rand()*.285-.09,end.z+.273*Math.cos(theta));
          branch(end,tip,.0086);
          for(let v=0;v<6;v++)leaf(tip,v*2.4+theta,.45+rand()*1.77,.173+rand()*.17,.166+rand()*.137,.21+k*.095);
        }
      }
    }
    for(let i=0;i<(low?17:19);i++){
      const a=i*2.3999,r=.29+Math.sqrt(rand())*.8;
      const p=new V(Math.sin(a)*r,.711,treeZ+Math.cos(a)*r);
      if(Math.abs(p.x)<.95)p.z=Math.min(p.z,treeZ+.61);
      for(let j=0;j<10;j++)leaf(p,j*2.4+a,.18+j*.144,.34+(1.33-r)*.553+rand()*.173,.213+rand()*.205,.21);
    }
    leaves.count=count;leaves.castShadow=!low;leaves.receiveShadow=!low;
    leaves.computeBoundingSphere();tree.add(leaves);
    // A short field exercise. The drawing appears only after inspecting
    // the tree. Repaint the existing paper map rather than swapping meshes.
    function write(g,w,h){
      g.fillStyle="#fff6dc";g.fillRect(0,0,w,h);
      g.fillStyle="#b0a07830";for(let i=0;i<14;i++)g.fillRect(15,86+i*31,w-30,1.8);
      g.fillStyle="#426450";g.font="bold 36px serif";
      g.fillText(en?"Field notes":L("식물 관찰 기록","Field notes"),25,58,279);
      g.font="bold 24px sans-serif";g.fillStyle="#9c6533";
      g.fillText("KWANJEONG   /   02",386,55);
      g.font="26px sans-serif";g.fillStyle="#303e35";
      const lines=garden.recorded?
        (en?["Glossy oval leaf","Clear central vein","Smooth edge"]:
          [L("윤기 나는 타원형 잎","Glossy oval leaf"),L("선명한 가운데 잎맥","Clear central vein"),L("매끈한 잎 가장자리","Smooth edge")]):
        (en?["Shape","Veins","Margin"]:[L("잎 모양","Shape"),L("잎맥","Veins"),L("잎 가장자리","Margin")]);
      for(let j=0;j<lines.length;j++)g.fillText(lines[j],29,137+j*93,259);
      g.fillStyle="#45331a24";g.fillRect(316,0,12,h);
      g.fillStyle="#3f734b";g.font="bold 23px sans-serif";
      g.fillText("No. 062-1",24,460);
      if(!garden.recorded)return;
      g.save();g.translate(421,404);g.rotate(.38);
      g.fillStyle="#57854d";g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(-119,-61,-93,-194,0,-292);
      g.bezierCurveTo(93,-194,119,-61,0,0);g.fill();
      g.strokeStyle="#d0d987";g.lineWidth=4;g.beginPath();g.moveTo(0,31);g.lineTo(0,-281);
      for(const k of sides)for(let i=0;i<7;i++){
        const y=-32-28*i;g.moveTo(0,y);g.lineTo(k*(47+24*Math.sin(i*.66)),y-44);
      }
      g.stroke();g.restore();
    }
    const notes=tex(640,512,write);
    const book=c.group(-40.083,H+.751,-.25,pi/2);
    box(.467,.032,.361,fern,0,.018,0,{to:book});
    box(.449,.023,.348,paper,0,.036,0,{to:book});
    panel(.443,.342,basic(0xffffff,notes),0,.048,0,{rx:-pi/2,to:book});
    box(.016,.013,.173,slate,.241,.012,.01,{to:book,ry:-.201});
    box(.017,.016,.039,brass,.224,.013,.098,{to:book,ry:-.201});
    spot({id:"leaves",x:-39.96,z:-2.029,r:.574,n:L("나뭇잎 관찰하기","Examine the leaves"),
      pick:[x,H+1.29,z,1.109,1.87,.962],fn(){
        garden.studied=true;
        return L("타원형 잎에 잎맥이 또렷해요. 바로 옆 긴 책상 끝에 노트가 있어요.",
          "An oval leaf with a clear central vein. Look for the journal at the near end of the long table.");
      }});
    spot({id:"notebook",x:-39.243,z:-.25,r:.531,n:L("식물 노트 작성하기","Complete the journal"),
      pick:[-40.083,H+.81,-.25,.397,.115,.518],fn(){
        if(!garden.studied)return L("긴 책상 옆 작은 나무의 잎부터 살펴보세요.","First inspect the tree beside the long table.");
        if(!garden.recorded){
          garden.recorded=true;const canvas=notes.image;
          write(canvas.getContext("2d"),canvas.width,canvas.height);notes.needsUpdate=true;
        }
        Rooms.setCam("journal");
        return L("관찰한 잎의 모양과 잎맥을 노트에 그려 넣었어요.","You sketched the leaf and its veins in the field journal.");
      }});
    c.host({key:"study-garden",role:"grad",top:"#b68d4e",x:-39.138,z:-2.893,dir:-.471,
      name:L("식물을 관찰하는 학생과 대화","Talk to the botany student"),
      lines:[L("나무 옆 긴 책상 끝에 내 노트를 펴 뒀어. 잎을 관찰하고 그려 볼래?",
        "I left my journal on the table beside this tree. Want to sketch a leaf?"),
        L("조용한 자리가 필요하면 엘리베이터로 8층에 올라가 봐.","For a quiet seat, take the lift to the eighth floor.")]});
    solid(-39.306,-38.971,-3.042,-2.744);
  }
  finish();
}
})();
