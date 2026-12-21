/* SNU Museum, Building 70. Three permanent galleries arranged around
   the information desk and the courtyard. The public visitor plan at
   museum.snu.ac.kr/v2/exhibition/permanent/archaeological/ gives the
   order and circulation. Dimensions are fitted to the campus footprint.
   All exhibits, paintings, garments and the hands-on replica are original. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-museum"])return;
const {L}=PlayKit;
const bounds={x0:-44.71,x1:12.35,z0:-34.56,z1:21.74};
Rooms.register("gw-museum",{
  dong:"70",first:true,batch:true,icon:"🏺",
  n:L("서울대학교 박물관 1층","SNU Museum 1F"),
  sub:L("중정 왼쪽은 미술과 민속, 오른쪽은 고고역사실입니다","Art and folk life to the left, archaeology to the right"),
  bounds,h:4.8,far:92,
  spawn:{x:-20,z:18.166,cam:-.047,pitch:-.021},
  cams:[
    {id:"jar",n:L("백자","Porcelain"),pos:[.72,1.82,1.29],look:[0,1.66,-1.28],viewSpot:()=>"moon"},
    {id:"bench",n:L("청자","Celadon"),pos:[-2.65,1.61,.87],look:[-4.36,1.34,-.01],viewSpot:()=>"celadon"},
    {id:"studio",n:L("복원실","Studio"),pos:[3.6,1.68,5.284],look:[4.02,1.17,4.19],viewSpot:()=>"restore"},
    {id:"ceramics",n:L("달항아리","Moon jar"),walk:"moon",yaw:0,pitch:-.021,focus:{x:0,y:1.64,z:-1.28,within:3.7}},
    {id:"table",n:L("토기 맞추기","Clay puzzle"),walk:"restore",yaw:0,pitch:.298,focus:{x:4,y:1.19,z:4.15,within:2.8}},
    {id:"painting",n:L("전통미술실","Traditional art"),walk:"painting",yaw:Math.PI/2},
    {id:"folk",n:L("인류민속실","Folk life"),walk:"sash",yaw:0,pitch:.094},
    {id:"outside",n:L("출구로 걷기","Walk to exit"),walk:"exit",yaw:Math.PI}
  ],
  build(c){
    const {TH:T,scene,low,mat,tex,box,panel,cyl,solid,spot,group}=c;
    const pi=Math.PI,tau=2*pi,sides=[-1,1],en=window.I18N?.lang==="en";
    let seed=701;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const plain=(color,map=null,extra={})=>new T.MeshBasicMaterial({color,map,toneMapped:false,...extra});
    const ink=mat(0x141e24,.64),bronze=mat(0xb38b54,.32,{metalness:.42}),stone=mat(0x524c42,.64),
      eggshell=mat(0xe4d3b1,.82),navy=mat(0x153238,.81),led=plain(0xffe7ad),off={cast:false};
    function halo(g,x,y,a,b,col,alpha=1){
      g.save();g.translate(x,y);g.scale(a,b);g.globalAlpha=alpha;
      const grad=g.createRadialGradient(0,0,.07,0,0,1);
      grad.addColorStop(0,col);grad.addColorStop(1,col+"00");
      g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
    }
    function grain(g,w,h,strength){
      const im=g.getImageData(0,0,w,h),p=im.data;
      for(let i=0;i<p.length;i+=4){
        const k=(rand()-.5)*strength;
        p[i]+=k;p[i+1]+=k;p[i+2]+=k;
      }
      g.putImageData(im,0,0);
    }
    const oak=mat(0xffffff,.56,{map:tex(384,128,(g,w,h)=>{
      g.fillStyle="#ae6b3f";g.fillRect(0,0,w,h);
      for(let i=0;i<510;i++){
        const x=rand()*450-110,y=rand()*128;
        g.strokeStyle=rand()<.5?"#471d0f30":"#ffda9850";g.lineWidth=rand()*.9;
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+35,y+rand()*5,x+rand()*120+90,y);g.stroke();
      }
    })});
    const floor=tex(low?512:1024,low?512:1024,(g,w,h)=>{
      g.scale(w/14.4,h/14);g.translate(7.2,7);
      g.fillStyle="#322d27";g.fillRect(-7.2,-7,14.4,14);
      for(let i=-6;i<6;i++)for(let j=-7;j<7;j++){
        const v=69+(rand()*10|0);
        g.fillStyle="rgb("+v+","+(v-3)+","+(v-6)+")";g.fillRect(i*1.2,j,1.19,.99);
        g.fillStyle="#fff5dc25";g.fillRect(i*1.2,j,1.19,.012);
      }
      for(const s of sides){
        halo(g,s*6.81,0,.71,10,"#ffc66f",.32);
        halo(g,s*6.32,0,.17,9,"#ffd79c",.18);
        for(const z of [-3.75,-.01]){
          halo(g,s*4.36,z,2.74,2.72,"#fed588",.49);
          halo(g,s*4.36,z,1.51,1.43,"#090709");
          halo(g,s*4.36,z,1.24,1.16,"#090709");
        }
        halo(g,s*4,4.19,2.25,1.15,"#100a07",.91);
        halo(g,s*4,4.19,1.73,.64,"#090608",.74);
        for(const z of [-5.4,-1.8,1.8,5.4]){
          halo(g,s*2.2,z,.97,.146,"#ffe2b2",.13);
        }
        halo(g,s*2,6.94,4.1,.45,"#fcbf77",.33);
      }
      halo(g,0,-6.51,5.68,1.36,"#f5a648",.46);
      halo(g,0,-1.28,3.85,3.85,"#ffdb98",.53);
      halo(g,0,-1.28,1.96,1.96,"#080609",.94);
      halo(g,0,-1.28,1.65,1.65,"#080609",.92);
      g.strokeStyle="#dec38e80";g.lineWidth=.023;
      for(const r of [1.82,1.92]){g.beginPath();g.arc(0,-1.28,r,0,tau);g.stroke();}
      for(let i=0;i<48;i++){
        g.save();g.translate(0,-1.28);g.rotate(i*tau/48);g.fillStyle="#dec38e80";g.fillRect(1.82,0,i%6?.045:.099,.016);g.restore();
      }
      halo(g,0,1.32,.78,1.93,"#fff4d1",.15);
      grain(g,w,h,13);
    });
    // The front vestibule faces along -Z. The rotated reference axes are
    // parallel to the west entrance. Only the visitor zones are walkable.
    let r=701845;
    const sample=()=>((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296);
    const b=(w,h,d,m,x,y,z,ry=0)=>box(w,h,d,m,x,y,z,{cast:false,ry});
    const disc=(rt,rb,h,m,x,y,z,seg=12)=>cyl(rt,rb,h,m,x,y,z,{seg,cast:false});
    const sand=mat(0xd5c9b6),paper=mat(0xffebcc),caseMetal=mat(0x312d2a),
      charcoal=mat(0x302b29),white=mat(0xf4eee4),maroon=mat(0x70222a),
      warmEdge=plain(0xffdda1),coolEdge=plain(0xd9f7ff),foyerGlass=plain(0x7bbdcb,null,
        {transparent:true,opacity:.1,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
    const paving=tex(512,512,(g,w,h)=>{
      g.fillStyle="#776e64";g.fillRect(0,0,w,h);
      for(let i=0;i<4;i++)for(let j=0;j<4;j++){
        g.fillStyle="hsl(37,22%,"+(67+sample()*6)+"%)";g.fillRect(1+128*i,1+128*j,126,126);
        for(let k=0;k<380;k++){
          g.fillStyle=k%3?"#67574312":"#fff6d935";
          g.fillRect(i*128+sample()*125,j*128+sample()*125,3.4,.9);
        }
      }
    },15,15);
    c.shell({floor:mat(0xffffff,.28,{map:paving}),wall:sand,ceil:white,lights:[],
      sky:0xfff2e3,ground:0xcac1b5,amb:1.169});
    // Warm patches from the case lights are baked into each gallery floor.
    const roomFloor=(x0,x1,z0,z1,color,lit,lamps)=>{
      const w=x1-x0,d=z1-z0,W=low?384:640,H=low?512:896;
      const image=tex(W,H,(g,a,b)=>{
        g.fillStyle=color;g.fillRect(0,0,a,b);
        g.save();g.scale(a/w,b/d);g.translate(-x0,-z0);
        for(const [x,z,u,v] of lamps)halo(g,x,z,u,v,lit,.66);
        g.strokeStyle="#13191b32";g.lineWidth=.024;
        for(let i=0;i<w;i+=.96)for(let j=0;j<d;j+=1.44)g.strokeRect(x0+i,z0+j,.949,1.435);
        g.restore();grain(g,a,b,7);
      });
      panel(w,d,mat(0xffffff,.35,{map:image}),(x0+x1)/2,.006,(z0+z1)/2,{rx:-pi/2});
    };
    const displayStone=mat(0xd1c2a5,.72);
    const passage=(x0,x1,z0,z1,m=sand)=>{
      const x=(x1+x0)*.5,z=(z1+z0)*.5,w=x1-x0,d=z1-z0;
      b(w,4.8,d,m,x,2.4,z);
      b(w+.029,.135,d+.029,charcoal,x,.068,z);
      c.partition(x0,x1,z0,z1);
    };
    const lintel=(x,z,w,m=oak,y=3.08)=>{
      b(.364,4.8-y,w+.07,m,x,(4.8+y)/2,z);
      b(.43,.104,w+.102,charcoal,x,y,z);
      for(const s of sides)b(.401,y,.087,m,x,y/2,z+s*(w-.068)/2);
    };
    // Openings follow the museum plan: Traditional Art and Folk Life
    // share the left passage. Archaeology is on the right across the court.
    passage(-26.727,-26.422,13.292,21.74);
    passage(-26.727,-26.422,-6.172,9.676);
    passage(-26.727,-26.422,-34.56,-9.788);
    lintel(-26.58,11.484,3.616);lintel(-26.58,-7.98,3.616);
    passage(-44.71,-26.727,-4.993,-4.658,displayStone);
    passage(-7.52,-7.212,5.972,7.04);
    passage(-7.52,-7.212,-22.14,2.386);
    lintel(-7.37,4.179,3.586);
    passage(-7.52,12.35,-34.56,-22.14);
    passage(-7.52,12.35,6.998,7.23);
    // Keep the glass and the wall linings outside the camera path.
    solid(-44.71,-44.258,-17.196,21.74);
    solid(11.719,12.35,7.531,21.339);
    solid(6.933,7.212,-7.019,6.998);
    solid(-7.212,-6.933,-7.019,2.383);
    solid(-7.212,-6.933,5.964,6.998);
    solid(-7.212,7.212,6.823,6.998);
    passage(7.212,12.35,-22.14,6.998,charcoal);
    passage(-26.422,-7.52,-34.56,-21.301);
    passage(-13.705,-13.52,15.82,21.74,white);
    // The glass doors remain centered on the entrance axis.

    const key=new T.DirectionalLight(0xffebd3,1.68);
    key.position.set(-3.15,5.5,3.4);key.target.position.set(0,.6,-1.25);scene.add(key,key.target);
    if(!low){
      key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.013;key.shadow.bias=-.00024;
      Object.assign(key.shadow.camera,{left:-7.5,right:7.5,bottom:-6,top:6,near:.3,far:20});
    }
    const rim=new T.DirectionalLight(0xffd89f,.98);rim.position.set(3,1.4,-4);
    const wash=new T.PointLight(0xffdb96,5.7,6,1.86);wash.position.set(.8,3.4,-2.7);
    scene.add(rim,wash);
    const shade=plain(0xffffff,tex(96,96,g=>halo(g,48,48,48,48,"#170c06")),{transparent:true,depthWrite:false});
    const shadow=(x,y,z,w,d=w)=>panel(w,d,shade,x,y+.002,z,{rx:-pi/2});
    // A painting on fibre paper, with staggered dry brush ridges and pine trees.
    const mural=tex(1024,448,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,"#c59068");sky.addColorStop(.56,"#f9e9bd");sky.addColorStop(1,"#8ca5a1");
      g.fillStyle=sky;g.fillRect(0,0,w,h);
      halo(g,690,144,151,151,"#ffdf8f",.99);
      g.fillStyle="#ce4e2d";g.beginPath();g.arc(690,144,63,0,tau);g.fill();
      for(let j=0;j<5;j++){
        let v=0;
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<=w;x+=2){
          v=.89*v+(rand()-.5)*9;
          const y=179+j*51+28*Math.sin(.016*x+j*2)+12*Math.sin(.043*x-j)+24*Math.sin(.009*x+j)+v;
          g.lineTo(x,y);
        }
        const grad=g.createLinearGradient(0,100+j*55,0,260+j*45);
        grad.addColorStop(0,["#938471","#526968","#33545a","#223945","#132529"][j]);
        grad.addColorStop(1,j===4?"#13292c":"#bdc9b5");
        g.lineTo(w,h);g.fillStyle=grad;g.fill();
      }
      for(const s of sides)for(let i=0;i<14;i++){
        const x=512+s*(270+rand()*242),y=412+rand()*37,l=45+rand()*124;
        g.fillStyle="#132c2de3";g.fillRect(x,y-l,3,l);
        for(let j=0;j<12;j++){
          const t=l*(.18+j*.069);g.beginPath();g.ellipse(x+(rand()-.5)*26,y-t,l*(.31-t/l*.22),l*.055,.09*s,0,tau);g.fill();
        }
      }
      g.strokeStyle="#172120";
      for(let i=0;i<7;i++){
        const x=316+i*13,y=95+16*Math.sin(i*.58);g.lineWidth=1.6;
        g.beginPath();g.moveTo(x-6,y-3);g.quadraticCurveTo(x-1,y-2,x,y);g.quadraticCurveTo(x+3,y-5,x+7,y-4);g.stroke();
      }
      for(let x=128;x<1024;x+=128){g.fillStyle="#49372922";g.fillRect(x,0,1.5,h);g.fillStyle="#ffffff22";g.fillRect(x+2,0,1,h);}
      grain(g,w,h,18);
    });
    box(9.87,4.36,.17,bronze,0,2.33,-6.85,off);
    panel(9.74,4.24,plain(0xffffff,mural),0,2.33,-6.745);
    box(10.01,.12,.21,ink,0,.124,-6.81,off);
    box(9.88,.027,.15,led,0,.219,-6.782,off);
    // Narrow luminous bronze tracks and timber screens carry across the entire bay.
    for(const s of sides){
      for(let i=0;i<12;i++)box(.061,4.66,.15,oak,s*(5.421+.133*i),2.33,-21.97,off);
      for(let i=0;i<71;i++)if(s>0||i<46||i>66)box(.109,4.34,.063,i%6===0?bronze:oak,s*7.116,2.3,-6.866+.196*i,off);
      for(let i=0;i<31;i++)box(.107,.088,14,stone,s*(.11+.222*i),4.751,0,off);
      for(const x of [2.22,5.2]){
        box(.176,.16,13.91,ink,s*x,4.573,0,off);
        box(.019,.026,13.91,bronze,s*x,4.485,0,off);
        for(let i=0;i<7;i++){
          const z=-6+i*2;
          cyl(.083,.083,.22,ink,s*x,4.346,z,off);
          cyl(.073,.073,.019,led,s*x,4.23,z,off);
        }
      }
      for(const y of [.25,4.295]){
        box(.187,.127,s>0?14:9.18,ink,7.062*s,y,s>0?0:-2.375,off);box(.024,.034,s>0?14:9.18,led,6.958*s,y,s>0?0:-2.375,off);
      }
    }
    function sign(title,sub){
      const t=tex(512,128,(g,w,h)=>{
        g.fillStyle="#102428";g.fillRect(0,0,w,h);
        g.fillStyle="#ffe7b1";g.textAlign="center";g.font="600 55px serif";g.fillText(title,256,66,475);
        g.fillStyle="#efe9d9";g.font="18px sans-serif";g.fillText(sub,256,105,482);
      });
      return plain(0xffffff,t);
    }
    for(const s of sides)box(.013,.87,.013,bronze,s*1.25,4.336,-3.702,off);
    box(2.874,.741,.079,bronze,0,3.56,-3.702,off);
    panel(2.82,.7,sign(en?"Clay and Light":L("흙과 빛","Clay and Light"),"S N U    M U S E U M     /     7 0"),0,3.56,-3.655);
    // The wheel-thrown profiles wrap a shared atlas. Lower and upper rims
    // curve inward to catch the key light, with a dark glazed core inside.
    function glaze(base,type){
      const w=type===0?1024:512,h=w/2;
      const map=tex(w,h,(g,w,h)=>{
        g.fillStyle=base;g.fillRect(0,0,w,h);
        for(let i=0;i<300;i++){
          const y=rand()*h;
          g.fillStyle=rand()>.5?"#3818110b":"#fffce511";g.fillRect(0,y,w,rand()*1.76);
        }
        g.save();g.scale(w/1024,h/512);
        if(type===0){
          // Cobalt blossoms borne on tapered, branching stems.
          for(let i=0;i<3;i++){
            const x=128+324*i;
            g.save();g.translate(x,357);g.scale(i===1?-1:1,1);
            g.lineCap="round";
            for(let j=0;j<6;j++){
              const a=j*.406-1.054,l=78+rand()*112;
              const u=Math.sin(a)*l,v=-Math.cos(a)*l;
              g.strokeStyle="#18426ecb";g.lineWidth=j===2?5:2;
              g.beginPath();g.moveTo(-19,0);g.quadraticCurveTo(-14,-65,u,v);g.stroke();
              for(let k=2;k<=5;k++){
                const t=k/6,p=1-t;
                const xx=-19*p*p-28*t*p+u*t*t,yy=-130*t*p+v*t*t;
                g.fillStyle=k%2?"#184681cc":"#3a7198b0";
                g.beginPath();g.ellipse(xx+(k%2?8:-8),yy,4,16,a+(k%2?.95:-.95),0,tau);g.fill();
              }
              for(let k=0;k<5;k++){
                const aa=k*tau/5;
                g.fillStyle=k%2?"#255c96c7":"#14407fb5";g.beginPath();
                g.ellipse(u+Math.sin(aa)*9,v+Math.cos(aa)*9,7,11,-aa,0,tau);g.fill();
              }
              g.fillStyle="#fff5cd";g.beginPath();g.arc(u,v,3.5,0,tau);g.fill();
            }
            g.restore();
          }
        }else if(type===1){
          for(let i=0;i<16;i++)for(let j=0;j<3;j++){
            const x=(i+j*.5)*64,y=154+j*83;
            g.lineWidth=3;g.strokeStyle="#1f594f";g.fillStyle="#e2dbbe";
            g.beginPath();g.arc(x,y,20,0,tau);g.stroke();
            for(let k=0;k<6;k++){
              const a=k*tau/6;g.beginPath();g.ellipse(x+Math.sin(a)*8,y+Math.cos(a)*8,3,7,-a,0,tau);g.fill();
            }
          }
        }else{
          for(let i=0;i<64;i++)for(let j=0;j<7;j++){
            const x=i*16,y=139+j*32,off=j%2?12:-12;
            g.lineWidth=5;g.strokeStyle="#3a221caa";
            g.beginPath();g.moveTo(x,y);g.lineTo(x+off,y+23);g.stroke();
            g.lineWidth=2;g.strokeStyle="#eab281aa";g.beginPath();g.moveTo(x+3,y);g.lineTo(x+off+3,y+23);g.stroke();
          }
        }
        g.fillStyle=["#25436fa3","#2a5d54a0","#492416c0"][type];
        for(const y of [95,103,380,386])g.fillRect(0,y,1024,3);
        const ao=g.createLinearGradient(0,0,0,512);
        ao.addColorStop(0,"#1b120bd9");ao.addColorStop(.115,"#291f1424");ao.addColorStop(.31,"#fffdf300");
        ao.addColorStop(.69,"#1f150900");ao.addColorStop(1,"#2819069b");g.fillStyle=ao;g.fillRect(0,0,1024,512);
        g.restore();grain(g,w,h,type===2?29:11);
      });
      return mat(0xffffff,[.19,.24,.84][type],{map,side:T.DoubleSide});
    }
    const cobalt=glaze("#faf3dc",0),jade=glaze("#77ae9c",1),clay=glaze("#ad6946",2);
    function lathe(profile,segments=low?30:48,angle=tau){
      return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments,0,angle);
    }
    const orb=lathe([[.31,0],[.314,.053],[.32,.072],[.37,.099],[.45,.134],[.53,.19],[.61,.263],
      [.691,.354],[.747,.45],[.788,.564],[.807,.68],[.811,.788],[.795,.899],[.77,1.009],
      [.727,1.108],[.661,1.21],[.581,1.289],[.482,1.354],[.376,1.416],[.283,1.46],
      [.263,1.493],[.265,1.551],[.276,1.571],[.271,1.583],[.241,1.583],[.237,1.568],
      [.234,1.499],[.248,1.442],[.308,1.402]],low?48:80);
    const neck=lathe([[.134,0],[.143,.033],[.122,.072],[.128,.143],[.168,.24],[.229,.372],
      [.253,.448],[.258,.516],[.241,.579],[.173,.632],[.111,.647],[.06,.677],[.06,.71],
      [.083,.718],[.083,.744],[.059,.744],[.051,.733],[.051,.685]]);
    const bowl=lathe([[.089,0],[.095,.029],[.086,.042],[.139,.064],[.191,.1],[.218,.154],[.231,.214],
      [.224,.218],[.209,.163],[.184,.114],[.151,.092],[.084,.064],[0,.058]]);
    const pot=lathe([[.115,0],[.156,.042],[.196,.123],[.227,.219],[.223,.272],[.198,.341],
      [.158,.388],[.16,.438],[.194,.462],[.192,.476],[.169,.479],[.145,.454],[.139,.38]]);
    function vessel(geo,m,x,y,z,scale=1,ry=0){
      const mesh=c.add(new T.Mesh(geo,m),x,y,z,{ry});
      mesh.scale.setScalar(scale);
      return mesh;
    }
    // Central moon jar on a rotating light table. The offset profile and glaze
    // both turn, so that the inspection controls work even on a static floor.
    for(const [rad,y,height,m] of [[1.173,.06,.12,ink],[1.102,.144,.055,led],[1.143,.192,.051,bronze],
      [1.125,.421,.422,navy],[1.129,.64,.017,bronze],[1.142,.703,.101,stone],[.924,.788,.056,eggshell]]){
      cyl(rad,rad,height,m,0,y,-1.28,{seg:low?42:72,cast:false});
    }
    shadow(0,.816,-1.28,1.39);
    const rotator=vessel(orb,cobalt,0,.817,-1.28,1,-.84);
    rotator.scale.z=.974;rotator.userData.live=true;
    cyl(.254,.254,.028,ink,0,2.148,-1.28,off);
    solid(-.87,.87,-2.155,-.405);solid(-1.17,1.17,-1.773,-.787);solid(-.48,.48,-2.45,-.11);
    panel(.706,.175,sign(en?"Moon Jar":L("백자 달항아리","Moon Jar"),"01     /     PORCELAIN"),0,.427,-.144);
    let angle=rotator.rotation.y;
    c.anim((t,dt)=>{if(angle-rotator.rotation.y>1e-4)rotator.rotation.y+=(angle-rotator.rotation.y)*(1-Math.exp(-4.1*dt));});
    spot({id:"moon",pick:[0,1.51,-1.28,1.44,1.52,1.4],x:0,z:.917,r:1.074,n:L("달항아리 돌리기","Turn the moon jar"),fn(){
      angle+=pi*.52;return L("둥근 어깨를 따라 푸른 꽃가지가 이어져요. 다시 돌려 반대편을 보세요.",
        "Follow the blue blossoms around the shoulder. Turn it again to see the other side.");
    }});
    // Recessed cases. The frosted seams, shadow pads and light panels are shared.
    const glass=plain(0xc1edf1,null,{transparent:true,opacity:.049,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
    const labels=[
      sign(en?"Celadon":L("상감청자","Inlaid celadon"),"02     /     CELADON"),
      sign(en?"Earthenware":L("빗살무늬 토기","Comb-pattern pottery"),"03     /     EARTHENWARE")
    ];
    for(const s of sides){
      const x=4.36*s,m=s<0?jade:clay;
      for(const z of [-.01,-3.75]){
        const high=z< -1;
        box(1.823,.109,1.42,ink,x,.056,z,off);
        box(1.693,.042,1.31,led,x,.132,z,off);
        box(1.821,.734,1.451,navy,x,.516,z,off);
        box(1.841,.026,1.468,bronze,x,.882,z,off);
        box(1.78,.062,1.399,eggshell,x,.919,z,off);
        box(1.775,1.172,1.351,glass,x,1.535,z,off);
        for(const u of sides)for(const f of sides)box(.019,1.222,.019,bronze,x+.884*u,1.518,z+.672*f,off);
        box(1.824,.043,1.42,led,x,2.125,z,off);
        box(1.87,.093,1.455,ink,x,2.184,z,off);
        panel(.863,.215,labels[s<0?0:1],x,.638,z+.728);
        panel(.863,.215,labels[s<0?0:1],x-s*.913,.638,z,{ry:-s*pi/2});
        const main=high?pot:neck;
        vessel(main,m,x-.29*s,.953,z,high?1.49:1.2,.81);
        vessel(bowl,m,x+.429*s,.953,z+.101,1.19);
        shadow(x-.29*s,.95,z,.85);shadow(x+.429*s,.95,z+.101,.61);
        solid(x-.941,x+.941,z-.753,z+.753);
        spot({id:(s<0?"celadon":"clay")+(high?"2":""),x:x-s*1.518,z,r:1.24,pick:[x,1.493,z,1.81,1.348,1.421],
          n:s<0?L("청자 살펴보기","Inspect celadon"):L("토기 살펴보기","Inspect pottery"),
          d:s<0?L("비취색 표면에 꽃잎이 박혀 있어요. 옆 진열장의 둥근 병에도 같은 꽃이 보여요.",
            "Petals are set into a jade-green surface. The round pot in the next case has matching flowers."):
            L("갈색 그릇에 빗금이 층층이 새겨져 있어요. 옆 작업대에서 조각을 맞춰 보세요.",
            "Look at the rows of diagonal grooves. Try fitting fragments at the bench near the entrance.")});
      }
    }
    // A quiet seat opposite the reconstruction studio.
    const linen=mat(0x9b573e,.89);
    for(const x of [-5.195,-2.805])box(.149,.405,.787,ink,x,.202,4.19);
    box(3.21,.099,.82,oak,-4,.448,4.19);
    for(let i=0;i<4;i++)box(.753,.096,.761,linen,-5.17+i*.78,.543,4.19,off);
    solid(-5.61,-2.39,3.78,4.6);
    const intro=sign(en?"Exhibition light":L("전시 조명","Exhibition light"),"04     /     LIGHT");
    box(.347,.931,.316,ink,-2.037,.469,4.191);
    box(.448,.058,.3,bronze,-2.037,.959,4.191,off);
    cyl(.082,.082,.032,led,-2.037,1.003,4.191,off);
    panel(.32,.121,intro,-2.037,.852,4.353);
    solid(-2.265,-1.807,4.021,4.354);
    let warm=true;
    spot({id:"light",pick:[-2.053,1.146,4.19,.509,.56,.31],x:-1.451,z:4.203,r:.73,n:L("전시 조명 전환","Switch exhibition lights"),fn(){
      warm=!warm;
      key.color.setHex(warm?0xffebd3:0xdceaff);rim.color.setHex(warm?0xffd89f:0xa7d7ff);
      led.color.setHex(warm?0xffe7ad:0xc6e9ff);wash.color.setHex(warm?0xffdb96:0xa2cdff);
      return warm?L("따뜻한 빛에서 흙의 붉은색이 또렷해져요.","In warm light, the reds in the clay stand out."):
        L("서늘한 빛 아래서 청자의 푸른빛을 찾아보세요.","Notice the blues of the celadon in cooler light.");
    }});
    // The workshop uses a replica divided into sectors. Each successful
    // fit moves the same physical fragment from its felt pad to the vessel.
    const deskZ=4.19;
    box(3.09,.12,1.18,oak,4,.836,deskZ);
    box(2.703,.012,1.016,navy,4,.905,deskZ,off);
    for(const x of [2.704,5.296]){
      box(.192,.788,1.049,oak,x,.393,deskZ);box(.21,.081,1.059,ink,x,.042,deskZ,off);
    }
    box(2.74,.334,.098,oak,4,.58,3.79);
    solid(2.455,5.546,3.6,4.78);
    panel(1.28,.32,sign(en?"Reassembly":L("토기 복원 체험","Fit the fragments"),"05     /     REPLICA"),4,.612,3.846);
    const lampMat=plain(0xfff2c9);
    for(const x of [2.591,5.409]){
      cyl(.089,.119,.046,bronze,x,.923,3.766);
      cyl(.016,.016,.844,ink,x,1.354,3.766,off);
    }
    box(2.896,.085,.156,ink,4,1.756,3.766,off);
    box(2.793,.017,.124,lampMat,4,1.704,3.783,off);
    const ring=cyl(.396,.4,.065,eggshell,4,.946,4.19,{seg:36});
    shadow(4,.911,4.19,1.11);shadow(4,.979,4.19,.58);
    const fragment=lathe([[.131,0],[.186,.051],[.234,.129],[.262,.219],[.258,.28],[.207,.39],
      [.182,.411],[.191,.448],[.212,.467],[.209,.484],[.184,.484],[.17,.437],[.155,.404],
      [.185,.376],[.236,.276],[.241,.214],[.214,.143],[.166,.068],[.111,.023]],low?12:20,pi/2-.012);
    const shards=[];
    for(let i=0;i<4;i++){
      const mesh=vessel(fragment,clay,4,.98,4.19,1,pi*(i-1)/2);
      if(i===0)continue;
      mesh.userData.live=true;
      const x=[4,3.111,4.838,5.063][i],z=[4,4.235,4.415,3.933][i];
      mesh.position.set(x,.912,z);mesh.rotation.y=i===2?-.375:1.53;
      shards.push(mesh);
    }
    const checklist=tex(256,384,(g,w,h)=>{
      g.fillStyle="#e9d7b2";g.fillRect(0,0,w,h);g.fillStyle="#14313b";
      g.font="bold 22px monospace";g.fillText("SNU   /   070",18,40);
      g.lineWidth=3;g.strokeStyle="#614d37";
      g.beginPath();g.arc(128,153,82,0,tau);g.moveTo(128,71);g.lineTo(128,235);g.moveTo(46,153);g.lineTo(210,153);g.stroke();
      for(let j=0;j<5;j++)g.fillRect(18,263+j*21,j===4?104:220,2);
    });
    panel(.176,.268,plain(0xffffff,checklist),2.81,.915,4.308,{rx:-pi/2});
    for(let i=0;i<3;i++){
      cyl(.011,.011,.173,oak,2.932+.031*i,.924,4.32,{rx:pi/2,cast:false});
      cyl(.005,.014,.057,eggshell,2.932+.031*i,.924,4.206,{rx:-pi/2,cast:false});
    }
    const bulbs=[];
    for(let i=0;i<3;i++){
      const m=plain(0x403c34);
      bulbs.push(m);box(.152,.023,.014,m,3.788+.212*i,.836,4.783,off);
    }
    let fitted=0;
    const steps=[
      L("첫 조각을 붙였어요. 옆 조각의 빗금을 맞춰 볼까요?","One fragment fitted. Align the grooves of the next piece."),
      L("입구가 둥글게 이어져요. 이제 마지막 조각만 남았어요.","The rim is taking shape. One last piece."),
      L("복제 토기를 완성했어요. 둘러보기에서 복원실을 눌러 가까이 볼 수 있어요.","Replica complete! Choose Studio in Views to look closely.")
    ];
    spot({id:"restore",pick:[4,1.027,4.192,3.044,.647,1.261],x:4,z:5.783,r:1.27,n:L("토기 조각 맞추기","Fit a pottery fragment"),fn(){
      if(fitted===3){Rooms.setCam("studio");return L("복원한 토기의 이음새를 찾아보세요.","Look for the joins in the reconstructed pot.");}
      const piece=shards[fitted];
      piece.position.set(ring.position.x,.98,ring.position.z);
      piece.rotation.y=fitted*pi/2;bulbs[fitted].color.setHex(0xffdb85);
      return steps[fitted++];
    }});
    const signboard=(text,sub,x,y,z,w,ry=0)=>{
      b(w+.058,w*.25+.052,.11,caseMetal,x,y,z,ry);
      panel(w,w*.25,sign(text,sub),x+.061*Math.sin(ry),y,z+.061*Math.cos(ry),{ry});
    };
    const doorPane=plain(0xffffff,tex(192,384,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,45,h);
      sky.addColorStop(0,"#a7c3cb");sky.addColorStop(.42,"#e7eed5");
      sky.addColorStop(.68,"#6b8970");sky.addColorStop(.72,"#b4baa3");sky.addColorStop(1,"#7e927f");
      g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let j=0;j<380;j++){
        const x=w*sample(),y=233+27*Math.sin(x*.027)-70*sample();
        halo(g,x,y,9,8,j%3?"#335038":"#799356",.43);
      }
      for(let j=0;j<11;j++){
        g.fillStyle="#b9d7db49";g.fillRect(w*sample(),0,3+sample()*12,h);
      }
      g.fillStyle="#ecf4e987";g.fillRect(0,204,w,29);
    }));
    for(let i=0;i<8;i++){
      const x=-20+(i-3.5)*1.481;
      panel(1.47,3.746,doorPane,x,1.884,21.645,{ry:pi});
      b(.082,3.8,.116,caseMetal,x-.735,1.916,21.61);
      for(const h of [.141,2.432,3.777])b(1.501,.111,.139,caseMetal,x,h,21.596);
    }
    for(const s of sides){
      b(.486,4.78,1.004,displayStone,-20+s*2.61,2.39,21.21);
      b(.052,.815,.059,bronze,-20+s*.201,1.21,21.499);
      solid(-20+s*2.61-.25,-20+s*2.61+.25,20.69,21.74);
    }
    signboard(L("출구","Exit"),"S N U   M U S E U M",-20,2.948,21.523,1.839,pi);
    spot({id:"exit",x:-20,z:20.165,r:1.242,n:L("박물관 나가기","Leave the museum"),fn(){Rooms.close();return false;}});
    const smallLight=(x,z,h=4.741)=>{
      disc(.143,.143,.062,charcoal,x,h,z);disc(.117,.117,.019,led,x,h-.036,z);
    };
    for(const z of [9.25,13.44,17.74])for(let j=0;j<8;j++)smallLight(-24.16+j*4.61,z);
    for(const x of [-24.99,-9.09])for(const z of [5.35,1,-3.23,-7.43,-11.714,-15.93,-19.52])smallLight(x,z);
    // Rooflight over the small enclosed courtyard behind the reception desk.
    const cx=-17.219,cz=-6.253,cw=12.65,cd=14.09;
    const skylight=plain(0xffffff,tex(256,256,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,"#80aacc");sky.addColorStop(1,"#f3ede2");g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let i=0;i<23;i++)halo(g,sample()*w,sample()*h,44,19,"#fffffb",.49);
    }));
    panel(cw,cd,skylight,cx,4.72,cz,{rx:pi/2});
    // Pine boughs above a planted court. The exterior continues each
    // trunk above the ceiling line. Keep the ground shadows in one tile.
    const trees=[[-20.71,-4.2],[-14.26,-7.56],[-18.26,-10.655]];
    let plot=703;
    const sprig=()=>((plot=Math.imul(plot,22695477)+1>>>0)/4294967296);
    const soil=tex(384,384,(g,w,h)=>{
      g.fillStyle="#717c44";g.fillRect(0,0,w,h);
      for(let i=0;i<270;i++)halo(g,sprig()*w,sprig()*h,14+sprig()*37,14+sprig()*32,
        ["#b9b574","#464d28","#707128","#abab5d"][i%4],.42);
      for(let i=0;i<12600;i++){
        g.fillStyle=["#ecdc9663","#4141294a","#3a512245"][i%3];g.fillRect(sprig()*w,sprig()*h,2.85,.9);
      }
      g.save();g.scale(w/cw,h/cd);g.translate(cw/2-cx,cd/2-cz);
      for(const [x,z] of trees){
        halo(g,x-.24,z+1.09,3.5,3.67,"#112a1a",.94);
        halo(g,x,z,.78,.59,"#141d0d",.95);
      }
      for(const s of sides){
        halo(g,cx+cw*s/2,cz,1.3,15,"#152414",.77);
        halo(g,cx,cz+cd*s/2,15,1.3,"#152414",.77);
      }
      g.restore();
    });
    panel(cw,cd,mat(0xffffff,.92,{map:soil}),cx,.013,cz,{rx:-pi/2});
    const needles=plain(0xffffff,tex(256,192,(g,w,h)=>{
      // Cut-out fans share one alpha-tested texture and one plane batch.
      for(let j=0;j<185;j++){
        const a=sprig()*tau,p=Math.sqrt(sprig());
        const x=127+Math.cos(a)*101*p,y=101+Math.sin(a)*45*p+22*Math.abs(x-127)/107;
        const tone=(y-60)*.43+25*sprig();
        g.strokeStyle=tone<24?"#638b49":tone<37?"#416739":tone<50?"#2f573d":"#1b392d";
        g.lineWidth=1.63;
        g.beginPath();
        for(let k=-5;k<=5;k++){
          const b=k*.27+(x-127)*.006,d=7+sprig()*16;
          g.moveTo(x,y);g.lineTo(x+Math.sin(b)*d,y-Math.cos(b)*d);
        }
        g.stroke();
      }
    }),{side:T.DoubleSide,alphaTest:.46});
    const bark=mat(0x634333),up=new T.Vector3(0,1,0);
    function branch(a,v,base){
      const axis=v.clone().sub(a),d=axis.length(),p=a.clone().lerp(v,.5);
      const o=disc(base*.5,base,d+.022,bark,p.x,p.y,p.z,7);
      o.quaternion.setFromUnitVectors(up,axis.normalize());
    }
    const edge=(x,z,w,turn)=>{
      const o=group(x,0,z,turn);
      for(const [h,d,y,m] of [[.332,.269,.166,stone],[.095,.152,2.814,caseMetal],[.261,.21,4.591,caseMetal]]){
        box(w,h,d,m,0,y,0,{to:o,cast:false});
      }
      for(let i=0;i<=8;i++)box(.083,4.7,.124,caseMetal,(i/8-.5)*w,2.35,0,{to:o,cast:false});
      panel(w,4.529,foyerGlass,0,2.339,0,{to:o,cast:false});
    };
    for(const s of sides){
      edge(cx+s*cw/2,cz,cd,pi/2);edge(cx,cz+s*cd/2,cw,0);
    }
    // A transparent perimeter blocks walking and clicks. The camera stays
    // in the corridor when circling to either of the two side galleries.
    c.partition(cx-cw/2-.147,cx+cw/2+.147,cz-cd/2-.147,cz+cd/2+.147);
    const green=[mat(0x46643c),mat(0x658047),mat(0x98ac5c)],leaf=new T.IcosahedronGeometry(1);
    for(let i=0;i<57;i++){
      const a=sample()*tau,r=3.21+sample()*2.07,sc=.28+sample()*.671;
      const m=new T.Mesh(leaf,i%4===0?stone:green[i%3]);m.scale.set(sc,sc*(.39+sample()*.48),sc*.915);
      c.add(m,cx+Math.cos(a)*r,.176,cz+Math.sin(a)*r,off);
    }
    for(const [x,z] of trees){
      const bend=new T.Vector3(x+.18,1.79,z+.163),tip=new T.Vector3(x-.219,4.741,z-.157);
      branch(new T.Vector3(x,.02,z),bend,.174);branch(bend,tip,.093);
      for(let i=0;i<13;i++){
        const a=i*2.399+x,sc=sample(),rise=sample();
        const t=(i+.49)/14,w=.81+sc*.42;
        const u=x+w*Math.cos(a),v=z+w*Math.sin(a),h=2.41+t*1.931+rise*.169;
        branch(bend.clone().lerp(tip,t*.866),new T.Vector3(u,h,v),.046);
        for(let j=0;j<3;j++){
          const b=a+j*tau/3,off=j?.486:0;
          panel(1.858-j*.128,1.291,needles,u+off*Math.sin(b),h+j*.064,v+off*Math.cos(b),
            {ry:b,rx:j===2?1.321:-.33});
        }
      }
    }
    // Freestanding information counter with a lowered end and a diagram.
    b(7.739,.904,1.486,oak,-18.543,.454,4.098);
    b(7.938,.074,1.592,caseMetal,-18.543,.934,4.098);
    b(6.071,.233,1.373,oak,-18.006,1.004,4.102);
    b(6.245,.067,1.494,stone,-18.006,1.143,4.092);
    b(6.05,.033,.034,led,-18.039,.852,4.87);
    solid(-22.527,-14.569,3.29,4.905);
    signboard(L("안내","Information"),"I N F O R M A T I O N",-19.46,.611,4.878,1.711);
    for(const x of [-20.1,-16.55]){
      b(.147,.311,.119,ink,x,1.309,3.894);b(.695,.418,.064,charcoal,x,1.541,3.864);
    }
    // Both the desk sign and its readable version use the same metre grid.
    // The highlighted breaks are the actual openings in the room partitions.
    function drawPlan(g,w){
      g.save();g.scale(w/780,w/780);
      const page="#fbf8ef",ink="#1d3937",paper="#fffdf8",hall="#e9e6da",accent="#b53319";
      const px=x=>33.375+(x-bounds.x0)*12.5,pz=z=>122+(z-bounds.z0)*12.5;
      const area=(x0,x1,z0,z1,tint)=>{
        g.fillStyle=tint;g.fillRect(px(x0),pz(z0),(x1-x0)*12.5,(z1-z0)*12.5);
      };
      const label=(title,x,y,sz,color=ink,weight=700,align="center",cap=695)=>{
        g.font=weight+" "+sz+"px sans-serif";g.textAlign=align;g.textBaseline="middle";
        g.fillStyle=color;g.fillText(title,x,y,cap);
      };
      g.fillStyle=page;g.fillRect(0,0,780,960);
      label(L("서울대학교 박물관","SNU Museum"),33,66,45,ink,750,"left",507);
      label("70    /    1F",746,66,34,ink,600,"right",194);
      area(-44.71,12.35,-34.56,21.74,hall);
      area(-44.71,-26.73,-4.66,21.74,"#235364");
      area(-44.71,-26.73,-34.56,-4.99,"#873e36");
      area(-7.21,7.21,-22.14,7,"#87602f");
      area(-26.42,-7.52,-34.56,-21.3,"#cbcabe");
      area(-7.52,12.35,-34.56,-22.14,"#dcd9cc");
      area(7.21,12.35,-22.14,7,"#dcd9cc");
      area(cx-cw/2,cx+cw/2,cz-cd/2,cz+cd/2,"#b8cfaa");
      area(-13.52,12.35,7.23,21.74,"#e1d6bd");
      area(-22.527,-14.569,3.29,4.905,ink);
      for(const [x,z,num,name] of [
        [-35.72,8.6,"01",L("전통미술실","Traditional Art")],
        [-35.72,-19.78,"02",L("인류민속실","Folk Life")],
        [0,-7.57,"03",L("고고역사실","Archaeology")]]){
        label(num,px(x),pz(z)-33,45,paper);
        label(name,px(x),pz(z)+25,32,paper,700,"center",num==="03"?163:195);
      }
      for(const [x,z,t,cap] of [[-17.22,-6.25,L("중정","Garden"),135],[-16.97,-27.95,L("강당","Auditorium"),195],
        [-.54,14.42,L("휴게실","Lounge"),205]])label(t,px(x),pz(z),30,ink,600,"center",cap);
      // Notch the colored gallery walls exactly where players can pass.
      for(const [x,z,a] of [[-26.58,11.484,1],[-26.58,-7.98,1],[-7.37,4.179,-1]]){
        area(x-1.63,x+1.63,z-1.78,z+1.78,hall);
        g.strokeStyle=ink;g.lineWidth=6;g.lineJoin="round";
        g.beginPath();g.moveTo(px(x)+a*9,pz(z)-11);g.lineTo(px(x)-a*3,pz(z));g.lineTo(px(x)+a*9,pz(z)+11);g.stroke();
      }
      g.beginPath();g.arc(px(-19.46),pz(5.94),12,0,tau);g.fillStyle=accent;g.fill();
      g.strokeStyle=page;g.lineWidth=4;g.stroke();
      label(L("안내대","Info desk"),px(-18.55),pz(9.26),31,accent,700,"center",154);
      g.strokeStyle=ink;g.lineWidth=6;
      g.beginPath();g.moveTo(px(-20),858);g.lineTo(px(-20),799);g.moveTo(px(-20)-16,815);
      g.lineTo(px(-20),799);g.lineTo(px(-20)+16,815);g.stroke();
      label(L("출입구","Entrance"),px(-20),895,34);
      g.fillStyle=ink;g.fillRect(619,909,125,5);g.fillRect(619,899,5,15);g.fillRect(739,899,5,15);
      label("10 m",681.5,880,30);
      g.restore();
    }
    const printMap=plain(0xffffff,tex(312,384,drawPlan));
    let visitorMap;
    spot({id:"map",x:-19.46,z:5.94,r:1.68,n:L("1층 안내도","1F visitor map"),
      pick:[-18.21,1.03,4.023,8.653,2.176,1.779],fn(){
        if(!visitorMap){
          visitorMap=window.document.createElement("canvas");
          visitorMap.width=780;visitorMap.height=960;
          drawPlan(visitorMap.getContext("2d"),780);
        }
        const close=c.inspect(visitorMap,{n:L("안내도 닫기","Close map"),fn(){close?.();return false;}},()=>{});
        return false;
      }});
    b(1.043,2.172,.138,caseMetal,-14.445,1.093,4.451);
    panel(.968,1.192,printMap,-14.445,1.45,4.535);
    solid(-15,-13.886,4.362,4.555);
    signboard(L("전통미술실","Traditional Art"),"01   /   ART",-26.256,3.652,11.484,2.588,pi/2);
    signboard(L("인류민속실","Folk Life"),"02   /   PEOPLE",-26.256,3.652,-7.98,2.588,pi/2);
    signboard(L("고고역사실","Archaeology"),"03   /   HISTORY",-7.664,3.652,4.179,2.588,-pi/2);
    signboard(L("강당","Auditorium"),"113",-17.91,3.425,-21.189,2.307);
    for(const x of [-20.858,-18.874,-16.89,-14.906]){
      b(1.923,2.819,.088,oak,x,1.412,-21.229);
      b(.043,.79,.076,bronze,x+(x<-18?.77:-.77),1.239,-21.149);
    }

    // Traditional Art. Dark lacquer, circular rooflights and a red end
    // wall carry the composition of the museum's published gallery view.
    roomFloor(-44.71,-26.716,-4.71,21.74,"#282122","#cf905d",
      [[-43.78,8.3,3.48,10.98],[-35,-3.755,10.99,2.69],[-35,20.98,8.84,1.856],[-31.12,5.91,4.23,10.321]]);
    b(17.77,.099,26.12,charcoal,-35.7,4.642,8.54);
    b(.305,4.664,26.113,maroon,-44.531,2.334,8.534);
    for(const x of [-40.679,-30.793]){
      b(.201,.097,22.69,ink,x,4.426,8.391);
      b(.118,.079,22.53,coolEdge,x,4.36,8.391);
      for(const z of [-1.69,3.376,8.456,13.532,18.613])smallLight(x,z,4.238);
    }
    for(const z of [.772,8.594,16.323]){
      disc(1.43,1.539,.192,stone,-35.7,4.496,z,24);
      disc(1.332,1.483,.073,white,-35.7,4.372,z,24);
      disc(.7,.752,.016,coolEdge,-35.7,4.327,z,24);
    }
    // Six sections of one continuous brush drawing, with narrow borders.
    const blossom=plain(0xffffff,tex(1024,384,(g,w,h)=>{
      g.fillStyle="#eac380";g.fillRect(0,0,w,h);
      const pr=(x,y,r,s,a,col)=>{
        g.beginPath();g.ellipse(x,y,r,s,a,0,tau);g.fillStyle=col;g.fill();
      };
      for(let i=0;i<15600;i++)pr(sample()*w,sample()*h,.91,.6,0,i%2?"#e8d59d77":"#5f382010");
      for(let k=0;k<3;k++){
        g.fillStyle=["#bd8e48","#857444","#435a4c"][k];g.beginPath();g.moveTo(0,h);
        for(let u=0;u<=w+3;u+=3)g.lineTo(u,h-94+36*k-26*Math.sin(.021*u+4*k)-28*Math.cos(.008*u-k)+sample()*7);
        g.lineTo(w,h);g.fill();
      }
      pr(742,119,57,57,0,"#b4482d");
      for(let k=0;k<26;k++){
        const x=22+k*39,y=355+sample()*58;
        g.strokeStyle=k%2?"#3c4834":"#56482c";g.lineWidth=4.4;
        g.beginPath();g.moveTo(x,y);
        const u=x+sample()*138-69,v=83+sample()*170;
        g.bezierCurveTo(x-53,276,u+13,292,u,v);g.stroke();
        for(let i=0;i<23;i++){
          const a=i*2.4;
          pr(u+Math.cos(a)*(13+sample()*25),v+Math.sin(a)*29,7+sample()*13,4+sample()*7,a,
            ["#d56137","#b83326","#f3e0ac","#c06149"][k%4]);
        }
        pr(u,v,8,7,0,"#ecad38");
        for(const j of [-1,1])pr((x+u)/2+31*j,266+k%6*11,34,9,-j*.54,k%2?"#415843":"#606433");
      }
      grain(g,w,h,17);
    }));
    for(let j=0;j<6;j++){
      const z=4.27+1.613*j;
      b(.144,3.328,1.522,bronze,-44.306,2.263,z);b(.131,3.166,1.41,paper,-44.205,2.263,z);
      const geom=new T.PlaneGeometry(1.24,2.811),uv=geom.attributes.uv;
      for(let n=0;n<uv.count;n++)uv.setX(n,(5-j+uv.getX(n))/6);
      c.add(new T.Mesh(geom,blossom),-44.131,2.261,z,{ry:pi/2,cast:false});
      b(.36,.043,1.347,warmEdge,-44.092,3.964,z);
    }
    b(.572,.408,10.094,charcoal,-44.12,.213,8.262);
    solid(-44.71,-43.787,3.21,13.313);
    spot({id:"painting",x:-40.818,z:8.32,r:1.311,pick:[-44.16,2.24,8.304,.357,3.25,9.66],
      n:L("꽃 병풍 살펴보기","Look at the flower screen"),
      fn(){
        // Step back optically while keeping the visitor beside the work.
        // The six panels share one illustration. Show the outer edges even
        // in portrait and keep the bottom visible over the album cases.
        const action={n:L("가까이 보기","See detail"),fn(){end?.();return false;}};
        let aspect=0,fov=0;
        const end=c.follow(action,(_,cam)=>{
          if(aspect===cam.aspect&&fov===cam.fov)return;
          aspect=cam.aspect;fov=cam.fov;
          const half=Math.tan(fov*pi/360)*aspect;
          const fit=(window.innerHeight||720)<=470&&aspect>1?.65:.877;
          const d=Math.min(16.485,Math.max(4.87,4.89/(half*fit)));
          cam.position.set(-44.131+d,Math.max(2.261,.87+.165*d),8.303);
          cam.lookAt(-44.131,2.261,8.303);
        });
        return L("여섯 폭을 가로지르는 산등성이를 따라가 보세요.",
          "Follow the mountain ridge across all six panels.");
      }});
    // Ink albums on supports under glass. Each pair of leaves shares a case.
    const pages=plain(0xffffff,tex(224,128,(g,w,h)=>{
      g.fillStyle="#efd89f";g.fillRect(0,0,w,h);
      g.fillStyle="#5d3d26";for(let i=0;i<18;i++)for(let j=0;j<10;j++){
        if(i===9||sample()<.13)continue;
        g.fillRect(i*11+13,11+j*10,5.5,3.1);
        g.fillRect(i*11+14,9+j*10,3.1,7.6);
      }
      g.fillStyle="#603835";g.fillRect(110,0,4,h);g.fillStyle="#b64026";g.fillRect(14,93,18,19);
    }));
    const table=(x,z,w,d)=>{
      b(w-.178,.191,d-.17,ink,x,.101,z);b(w,.633,d,caseMetal,x,.514,z);
      b(w+.062,.039,d+.062,bronze,x,.838,z);b(w,.043,d,paper,x,.872,z);
      b(w,.463,d,foyerGlass,x,1.14,z);
      for(const i of sides)for(const j of sides)b(.022,.455,.022,caseMetal,x+i*w/2,1.136,z+j*d/2);
      for(const i of sides){
        b(w+.07,.022,.032,caseMetal,x,1.375,z+i*d/2);b(.032,.022,d+.07,caseMetal,x+i*w/2,1.375,z);
      }
      solid(x-w/2,x+w/2,z-d/2,z+d/2);shadow(x,.009,z,w*1.6,d*1.65);
    };
    for(const x of [-38.12,-32.422])for(const z of [1.583,8.292,15.351]){
      table(x,z,1.42,3.549);
      for(const j of [-1,0,1]){
        b(.904,.079,.552,oak,x,.925,z+j*1.091);
        panel(.8,.481,pages,x,.969,z+j*1.091,{rx:-pi/2});
      }
    }
    const inkPanel=plain(0xffffff,mural);
    for(const z of [-4.55,21.574])for(const x of [-40.732,-35.51,-30.34]){
      const s=z<0?1:-1;
      b(4.84,3.257,.258,ink,x,2.104,z);
      b(4.577,2.84,.074,bronze,x,2.099,z+s*.161);
      panel(4.28,2.428,inkPanel,x,2.099,z+s*.204,{ry:s>0?0:pi});
      b(4.548,.053,.275,warmEdge,x,3.64,z+s*.263);
      b(4.72,.689,.688,caseMetal,x,.346,z+s*.295);
      solid(x-2.401,x+2.401,z-.686,z+.686);
    }

    // Folk Life. A free-standing costume display and bright perimeter
    // showcases contrast with the much darker room to the south.
    roomFloor(-44.71,-26.724,-34.56,-4.969,"#8b796a","#efcc98",
      [[-43.72,-19,3.89,17],[-35,-32.76,11,4.27],[-34.82,-8.081,10,4.416],[-31,-20.96,3.98,10]]);
    b(17.903,.172,29.28,white,-35.723,4.67,-19.722);
    const veil=plain(0xffffff,tex(128,192,(g,w,h)=>{
      const f=g.createLinearGradient(0,0,0,h);
      f.addColorStop(0,"#8597a2");f.addColorStop(.23,"#eee8dc");f.addColorStop(.66,"#fff6de");f.addColorStop(1,"#aa8d69");
      g.fillStyle=f;g.fillRect(0,0,w,h);
    }));
    const silk=[mat(0xd5b475),mat(0x763442),mat(0x263c53),mat(0xe9d8b5),mat(0x637e73),mat(0xa46445)];
    function vitrine(x,z,w,turn){
      const o=group(x,0,z,turn),part=(w,h,d,m,u,y,v)=>box(w,h,d,m,u,y,v,{to:o,cast:false});
      part(w,.379,1.29,white,0,.206,.649);part(w,.541,1.28,sand,0,4.17,.644);
      part(w,.044,1.309,coolEdge,0,3.88,.65);
      panel(w,3.533,veil,0,2.13,.066,{to:o,cast:false});
      panel(w,3.466,foyerGlass,0,2.133,1.25,{to:o,cast:false});
      for(const s of [-1,-.5,0,.5,1])part(.023,3.491,.046,stone,s*(w-.04)/2,2.14,1.28);
      const r=Math.abs(Math.cos(turn)),t=Math.abs(Math.sin(turn));
      const a=x+Math.sin(turn)*.66,d=z+Math.cos(turn)*.66,W=r*w+t*1.323,D=t*w+r*1.323;
      solid(a-W/2,a+W/2,d-D/2,d+D/2);
    }
    function dress(x,y,z,i,rot=0){
      const o=group(x,y,z,rot),coat=silk[(2*i+3)%6],skirt=silk[(2*i+2)%6];
      const part=(w,h,d,m,u,y,v,rz=0)=>box(w,h,d,m,u,y,v,{to:o,cast:false,rz});
      // The garments hang from a narrow wood form and a brass stand.
      part(.442,.053,.366,ink,0,.038,0);
      cyl(.033,.033,1.678,bronze,0,.861,0,{to:o,cast:false,seg:7});
      cyl(.077,.091,.201,oak,0,1.687,0,{to:o,cast:false,seg:10});
      cyl(.181,.492,1.141,skirt,0,.706,0,{to:o,cast:false,seg:20});
      cyl(.485,.493,.031,coat,0,.146,0,{to:o,cast:false,seg:20});
      cyl(.217,.222,.382,coat,0,1.424,0,{to:o,cast:false,seg:18});
      for(const s of sides){
        part(.244,.639,.233,coat,s*.281,1.264,0,.207*s);
        part(.232,.114,.229,skirt,s*.355,.946,0,.207*s);
        part(.056,.342,.022,paper,s*.087,1.541,.188,.53*s);
        part(.047,.37,.033,maroon,.084+s*.053,1.201,.218,.22*s);
        part(.119,.064,.055,maroon,.092+s*.062,1.391,.246,.216*s);
      }
    }
    vitrine(-35.568,-34.516,16.489,0);vitrine(-44.667,-25.115,13.326,pi/2);
    for(let j=0;j<5;j++)dress(-41.94+j*3.184,.408,-33.871,j);
    for(let k=0;k<3;k++)for(let j=0;j<3;j++){
      const z=-29.433+4.219*k,y=1.108+.775*j;
      b(.157,.306,2.646,silk[(j+2*k)%6],-44.126,y,z);
      for(const s of sides)b(.168,.311,.198,silk[3],-44.11,y,z+s*1.111);
      b(.195,.35,.363,silk[(j+2*k+2)%6],-44.111,y,z);
      b(.065,.64,.076,maroon,-43.987,y-.22,z);
    }
    for(const z of [-26.4,-18.75,-11.056])for(const x of [-41.05,-35.76,-30.334])smallLight(x,z,4.525);
    const plinth=(x,z)=>{
      b(2.048,.298,1.738,caseMetal,x,.163,z);b(2.1,.048,1.784,stone,x,.331,z);
      b(2.009,.151,1.694,ink,x,2.819,z);b(1.908,.034,1.625,coolEdge,x,2.728,z);
      b(1.96,2.38,1.64,foyerGlass,x,1.542,z);
      for(const a of sides)for(const btm of sides)b(.061,2.481,.061,ink,x+a*.971,1.548,z+btm*.817);
      solid(x-1.059,x+1.059,z-.904,z+.904);
    };
    plinth(-35.3,-23.908);dress(-35.3,.364,-23.908,3);
    spot({id:"sash",x:-35.3,z:-20.829,r:1.533,pick:[-35.3,1.68,-23.91,2.1,2.82,1.877],
      n:L("한복 살펴보기","See the hanbok"),
      d:L("소매 끝의 배색과 가슴에 맨 옷고름이 유리 너머로 보입니다.",
        "Look through the glass for the contrasting cuffs and the knot of the jacket ribbons.")});
    b(.192,4.721,11.678,maroon,-44.543,2.38,-11.328);
    for(const z of [-14.573,-11.24,-7.98]){
      b(.11,2.47,2.031,ink,-44.41,2.132,z);
      b(.07,2.31,1.864,paper,-44.311,2.132,z);
      panel(1.702,1.965,pages,-44.268,2.142,z,{ry:pi/2});
    }
    for(const x of [-31.573,-39.67]){
      table(x,-14.126,1.719,4.6);
      for(let j=-1;j<=1;j++){
        b(1.101,.087,.596,silk[(j+3)%6],x,.972,-14.136+j*1.38);
        b(.146,.13,.62,maroon,x,1,-14.136+j*1.38);
      }
    }

    // Low tables and an open passage to the lounge next to the entrance.
    b(.393,4.712,13.69,caseMetal,12.091,2.372,14.474);
    for(let j=0;j<6;j++){
      panel(2.111,3.526,doorPane,11.833,2.26,8.63+j*2.204,{ry:-pi/2});
      b(.147,.089,2.174,caseMetal,11.804,1.348,8.63+j*2.204);
    }
    const seatSet=(x,z)=>{
      for(const s of sides){
        const t=z+s*1.284;
        b(2.761,.378,.871,oak,x,.206,t);
        b(2.774,.129,.894,silk[4],x,.469,t);
        b(2.764,.573,.147,silk[4],x,.738,t+s*.378);
        solid(x-1.4,x+1.4,t-.448,t+.448);
      }
      b(1.73,.085,.765,oak,x,.514,z);
      for(const s of sides)b(.142,.48,.661,ink,x+s*.69,.241,z);
      solid(x-.87,x+.87,z-.404,z+.404);
    };
    for(const x of [-5.214,1.589,8.091])for(const z of [11.5,18.42])seatSet(x,z);
    signboard(L("휴게실","Lounge"),"LOUNGE",1,2.586,7.337,2.09);
    // Beyond the mural, a second gallery runs to the rear of the east wing.
    roomFloor(-7.21,7.21,-22.14,6.998,"#302e30","#b28555",
      [[0,-20.15,8.61,3.831],[-5.71,-13.344,2.737,8.41],[5.72,-13.412,2.71,9.255]]);
    panel(14.38,13.94,mat(0xffffff,.53,{map:floor}),0,.014,-.02,{rx:-pi/2});
    b(14.44,.127,28.98,ink,0,4.684,-7.55);
    b(14.424,4.713,.143,navy,0,2.371,6.9);
    b(.12,4.741,12.577,navy,7.112,2.378,-.097);
    b(.12,4.741,9.262,navy,-7.112,2.378,-2.36);
    b(10.24,4.62,.356,caseMetal,0,2.302,-7.101);
    c.partition(-5.12,5.12,-7.311,-6.69);
    for(let i=0;i<5;i++)b(2.034,.051,.092,led,-4.068+i*2.034,3.87,-7.355);
    for(const s of sides){
      vitrine(s*7.086,-14.372,13.44,-s*pi/2);
      for(let i=0;i<6;i++){
        const z=-9.32-i*2.053;
        b(.811,.539,1.43,caseMetal,s*6.412,.649,z);
        vessel(i%2?bowl:pot,clay,s*6.415,.93,z,1.174);
        b(.367,.139,.226,paper,s*6.057,.946,z+.449);
        smallLight(s*3.959,z,4.572);
      }
    }
    plinth(0,-14.592);
    b(1.4,.421,1.331,stone,0,.537,-14.593);
    vessel(neck,jade,0,.77,-14.583,1.73);
    signboard(L("고고역사실","Archaeology"),"03   /   HISTORY",0,2.764,-21.979,3.447);
    b(12.979,.383,.471,oak,-.049,4.443,6.622);
    signboard(L("안내대로","To the lobby"),"1F",-7.087,3.45,4.179,2.179,pi/2);
    c.host({key:"museum-70",role:"grad",top:"#345b56",x:-2.23,z:1.42,dir:.48,
      name:L("전시 해설사와 대화","Talk to the gallery guide"),
      lines:[L("가운데 달항아리를 돌려 보면 앞뒤에 다른 꽃가지가 숨어 있어요.","Turn the central jar and look for different blossoms on the two sides."),
        L("이 방의 복제 토기는 직접 맞춰 봐도 돼요. 세 조각이면 완성이에요.","Try the replica at this workbench. Fit the three loose pieces to finish it.")]});
    solid(-2.4,-2.06,1.267,1.573);
  }
});
})();
