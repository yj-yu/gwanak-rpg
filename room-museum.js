/* Building 70. Original ceramic forms, ink landscape and hands-on replica
   exhibit. The gallery is a game design, not a survey or catalogue of exhibits. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-museum"])return;
const {L}=PlayKit;
Rooms.register("gw-museum",{
  dong:"70",first:true,batch:true,icon:"🏺",
  n:L("서울대학교 박물관","SNU Museum"),
  sub:L("흙과 빛, 오른쪽 작업대에서 토기를 맞춰 보세요","Clay and light, fit the pottery at the right workbench"),
  bounds:{x0:-7.2,x1:7.2,z0:-7,z1:7},h:4.8,
  spawn:{x:0,z:5.15,cam:0,pitch:.008},
  cams:[
    {id:"jar",n:L("백자","Porcelain"),pos:[.72,1.82,1.29],look:[0,1.66,-1.28]},
    {id:"bench",n:L("청자","Celadon"),pos:[-2.65,1.61,.87],look:[-4.36,1.34,-.01]},
    {id:"studio",n:L("복원실","Studio"),pos:[3.5,1.69,5.4],look:[4.02,1.05,4.19]}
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
    c.shell({floor:mat(0xffffff,.53,{map:floor}),wall:navy,ceil:ink,lights:[],sky:0xfff2de,ground:0xb8a899,amb:1.03});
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
      for(let i=0;i<16;i++)box(.061,4.66,.15,oak,s*(5.08+.133*i),2.33,-6.858,off);
      for(let i=0;i<71;i++)box(.109,4.34,.063,i%6===0?bronze:oak,s*7.116,2.3,-6.866+.196*i,off);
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
        box(.187,.127,14,ink,7.062*s,y,0,off);box(.024,.034,14,led,6.958*s,y,0,off);
      }
      // Door: frosted glass, recessed pull, and lintel.
      box(.94,2.543,.136,ink,s*.489,1.273,6.864,off);
      box(.82,2.17,.041,mat(0x657777,.43),s*.489,1.324,6.786,off);
      box(.038,.741,.094,bronze,s*.139,1.101,6.695,off);
      box(.226,3.19,.316,oak,s*1.085,1.595,6.827,off);
      for(let i=0;i<29;i++)box(.073,4.44,.123,oak,s*(1.37+i*.2),2.306,6.901,off);
      box(5.52,.026,.079,led,s*4.1,.205,6.811,off);
    }
    function sign(title,sub){
      const t=tex(512,128,(g,w,h)=>{
        g.fillStyle="#102428";g.fillRect(0,0,w,h);
        g.fillStyle="#ffe7b1";g.textAlign="center";g.font="600 55px serif";g.fillText(title,256,66,475);
        g.fillStyle="#efe9d9";g.font="18px sans-serif";g.fillText(sub,256,105,482);
      });
      return plain(0xffffff,t);
    }
    box(1.97,.58,.09,bronze,0,2.899,6.793,off);
    panel(1.916,.53,sign(en?"Exit":L("나가는 곳","Exit"),"S N U    M U S E U M"),0,2.9,6.733,{ry:pi});
    spot({id:"exit",x:0,z:6.76,r:.71,n:L("박물관 나가기","Leave the museum"),fn(){Rooms.close();return false;}});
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
    spot({id:"moon",x:0,z:.103,r:1.074,n:L("달항아리 돌리기","Turn the moon jar"),fn(){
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
        spot({id:(s<0?"celadon":"clay")+(high?"2":""),x:x-s*.938,z,r:1.24,
          n:s<0?L("청자 살펴보기","Inspect celadon"):L("토기 살펴보기","Inspect pottery"),
          d:s<0?L("비취색 표면에 꽃잎이 박혀 있어요. 옆 진열장의 둥근 병에도 같은 꽃이 보여요.",
            "Petals are set into a jade-green surface. The round pot in the next case has matching flowers."):
            L("갈색 그릇에 빗금이 층층이 새겨져 있어요. 입구 쪽 작업대에서 조각을 맞춰 보세요.",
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
    spot({id:"light",x:-1.807,z:4.16,r:.73,n:L("전시 조명 전환","Switch exhibition lights"),fn(){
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
    spot({id:"restore",x:4,z:4.775,r:1.27,n:L("토기 조각 맞추기","Fit a pottery fragment"),fn(){
      if(fitted===3){Rooms.setCam("studio");return L("복원한 토기의 이음새를 찾아보세요.","Look for the joins in the reconstructed pot.");}
      const piece=shards[fitted];
      piece.position.set(ring.position.x,.98,ring.position.z);
      piece.rotation.y=fitted*pi/2;bulbs[fitted].color.setHex(0xffdb85);
      return steps[fitted++];
    }});
    c.host({key:"museum-70",role:"grad",top:"#345b56",x:-2.23,z:1.42,dir:.48,
      name:L("전시 해설사와 대화","Talk to the gallery guide"),
      lines:[L("가운데 달항아리를 돌려 보면 앞뒤에 다른 꽃가지가 숨어 있어요.","Turn the central jar and look for different blossoms on the two sides."),
        L("입구 오른쪽에 있는 복제 토기는 직접 맞춰 봐도 돼요. 세 조각이면 완성이에요.","Try the replica to the right of the entrance. Fit the three loose pieces to finish it.")]});
    solid(-2.4,-2.06,1.267,1.573);
  }
});
})();
