/* Kwanjeong Library 8A, 62-1. Playable interpretation of a bay, not a floor plan.
   The folded sun fins follow central-library.js. The satchel echoes the 'seat'
   story in legends/p01-gwanak-legends.json without changing quest/save state. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-kwanjeong"])return;
const K=window.PlayKit,{L}=K;
Rooms.register("gw-kwanjeong",{
  dong:"62-1",floor:8,first:true,batch:true,icon:"📖",
  n:L("관정관 8A 열람실","Kwanjeong Library 8A"),
  sub:L("창가 끝의 낡은 가방을 찾아보세요","Look for an old satchel by the window"),
  h:4.5,bounds:{x0:-9.24,x1:9.24,z0:-7,z1:7},
  spawn:{x:0,z:4.9,cam:0,pitch:.018},
  cams:[
    {id:"window",n:L("창가","Window"),viewSpot:()=>"weather",pos:[.54,1.59,-6.26],look:[1.62,1.54,-12.26]},
    {id:"seat",n:L("열람석","Desk"),viewSpot:()=>"lamp",pos:[-1.95,1.27,1.75],look:[-3.93,.775,.65]},
    {id:"bag",n:L("낡은 가방","Satchel"),viewSpot:s=>s.read&&!s.replied?"reply":"note",
      pos:[5.68,1.39,-5.53],look:[6.15,.92,-6.36]},
    {id:"sky",n:L("풍경 전환","Change sky"),use:"weather"},
    {id:"lift",n:L("2층 스터디가든","2F Study Garden"),use:"lift"}
  ],
  build(c){
    const {TH:T,scene,low,mat,tex,box,cyl,panel,solid,spot,visitData:stay}=c;
    const pi=Math.PI,sides=[-1,1],banks=[-6.81,-3.18,3.18,6.81];
    const levels=[-2.82,-1.45,-.08,1.29,2.66];
    const en=window.I18N?.lang==="en";
    let seed=6201;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const basic=(color,map=null,o={})=>new T.MeshBasicMaterial({color,map,toneMapped:false,...o});
    const no={cast:false};
    const ink=mat(0x212c33,.54),brass=mat(0xcaa064,.39,{metalness:.31}),metal=mat(0xa6a7a0,.36,{metalness:.48});
    const white=mat(0xf1eee4,.64),slate=mat(0x32434d,.81),dark=mat(0x142735,.72),wall=mat(0xe0dad0);
    const lamp=basic(0xfff6df),paper=mat(0xfff7e7),stud=mat(0xf7d59c,.32);
    const veneer=tex(512,128,(g,w,h)=>{
      g.fillStyle="#c49465";g.fillRect(0,0,w,h);
      for(let i=0;i<1350;i++){
        const x=rand()*w-80,y=rand()*h;
        g.strokeStyle=rand()<.5?"#68330e23":"#ffe4bd32";g.lineWidth=.18+rand()*.75;
        g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+25,y+2,x+89,y-1,x+90+rand()*95,y-.6);g.stroke();
      }
    });
    const oak=mat(0xfff6e3,.44,{map:veneer}),edge=mat(0x85533a,.67,{map:veneer});
    const floor=tex(low?768:1024,low?640:896,(g,w,h)=>{
      g.scale(w/18.48,h/14);g.translate(9.24,7);
      g.fillStyle="#706962";g.fillRect(-9.24,-7,18.48,14);
      for(let k=-10;k<10;k++)for(let j=-7;j<7;j++){
        const v=Math.floor(141+rand()*11);
        g.fillStyle='rgb('+v+','+(v-5)+','+(v-13)+')';
        g.fillRect(k,j,.991,.991);g.fillStyle="#ffffff18";g.fillRect(k,j,.99,.016);
      }
      const shade=(x,z,a,b,v)=>{
        g.save();g.translate(x,z);g.scale(a,b);g.globalAlpha=v;
        const p=g.createRadialGradient(0,0,.14,0,0,1);
        p.addColorStop(0,"#241408");p.addColorStop(.55,"#251a0cab");p.addColorStop(1,"#24140300");
        g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore();
      };
      for(const x of banks){
        shade(x,0,1.8,5,.68);
        for(const z of levels)for(const s of sides){
          shade(x+s*.98,z,.55,.53,.87);shade(x+s*.64,z,.22,.51,.8);
        }
      }
      for(const s of sides){
        shade(s*5.36,-6.51,5,1.3,.84);
        for(let j=0;j<5;j++)shade(s*(2.64+1.32*j),-5.71,.57,.48,.9);
        shade(s*8.8,0,.96,8,.7);shade(s*3.96,-6.7,1.18,.78,.8);
        shade(s*8.33,5.36,.98,.98,.82);shade(s*4,6.62,6,.92,.6);
      }
      const im=g.getImageData(0,0,w,h),p=im.data;
      for(let i=0;i<p.length;i+=4){const v=(rand()-.5)*15;p[i]+=v;p[i+1]+=v;p[i+2]+=v;}
      g.putImageData(im,0,0);
    });
    const ceiling=tex(128,128,(g,w,h)=>{
      g.fillStyle="#aeaaa2";g.fillRect(0,0,w,h);g.fillStyle="#e7e3dc";g.fillRect(1,1,126,126);
      g.fillStyle="#78777150";for(let i=4;i<128;i+=5)for(let j=4;j<128;j+=5)g.fillRect(i,j,1,1);
    },14,11);
    c.shell({openFront:true,floor:mat(0xffffff,.71,{map:floor}),wall,ceil:mat(0xffffff,.85,{map:ceiling}),
      lights:[],sky:0xfff4de,ground:0xd5c2b3,amb:1.18});
    const hemi=scene.children.find(o=>o.isHemisphereLight);
    const sun=new T.DirectionalLight(0xffedce,1.86),bounce=new T.DirectionalLight(0xffeddc,.77);
    sun.position.set(3.1,6.2,-12);bounce.position.set(2,5,4);scene.add(sun,bounce);
    if(!low){
      sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00036;sun.shadow.normalBias=.023;
      Object.assign(sun.shadow.camera,{left:-11,right:11,top:8,bottom:-8,near:.5,far:32});
    }
    // One light imprint replaces dozens of individual shadow casting window frames on mobile.
    const imprint=tex(768,512,(g,w,h)=>{
      g.scale(w/18.48,h/14);g.save();g.transform(1,0,-.26,1,0,0);
      const grad=g.createLinearGradient(0,0,0,9.1);
      for(const [p,v] of [[0,"#ffffefc8"],[.5,"#ffdc9395"],[1,"#fff1b200"]])grad.addColorStop(p,v);
      g.shadowColor="#ffe7b868";g.shadowBlur=5;g.fillStyle=grad;
      for(let k=0;k<14;k++)for(const [y,b] of [[.4,3.47],[3.99,4.84]])g.fillRect(k*1.32+.05,y,1.195,b);
      g.restore();g.globalCompositeOperation="destination-out";
      for(const s of sides)for(const d of sides){
        g.strokeStyle="#221616c1";g.lineWidth=.42;g.beginPath();g.moveTo(9.24+s*3.96,.1);
        g.lineTo(9.24+s*3.96+d*3.38-2.34,9);g.stroke();
      }
    });
    const pools=basic(0xffedda,imprint,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    panel(18.48,14,pools,0,.003,0,{rx:-pi/2});
    const light={day:1,dusk:0,rain:0,hour:12};
    const daylight=new T.Color(0xffecd3),evening=new T.Color(0xff9a51),cool=new T.Color(0x89aeca);
    let preset=stay.sky||0,glowOn=stay.lamps??true;
    const moods=[null,{h:18.28,r:0},{h:22,r:0},{h:14,r:1},{h:12,r:0}];
    const names=[L("캠퍼스 시간과 날씨로 돌아왔어요.","Following campus time and weather."),
      L("창밖 미리보기  노을","Sky preview  Sunset"),L("창밖 미리보기  야경","Sky preview  Night"),
      L("창밖 미리보기  소나기","Sky preview  Rain"),L("창밖 미리보기  맑은 낮","Sky preview  Daylight")];
    const clamp=v=>Math.min(1,Math.max(0,v));
    function updateLight(t,dt){
      const chosen=moods[preset],h=chosen?.h??K.hour(),r=chosen?.r??(K.rain()?1:0);
      const day=clamp(Math.min((h-5)/1.75,(19.6-h)/2.05));
      const dusk=Math.max(0,1-Math.min(Math.abs(h-6),Math.abs(h-18.28))/1.28)*(1-r);
      const a=dt?1-Math.exp(-3.4*dt):1;
      light.hour=h;light.day+=(day-light.day)*a;light.dusk+=(dusk-light.dusk)*a;light.rain+=(r-light.rain)*a;
      const d=light.day,u=light.dusk,w=light.rain;
      sun.color.copy(daylight).lerp(evening,u).lerp(cool,Math.max(w,1-d-u));
      sun.intensity=.2+(d*1.72+u*.85)*(1-w*.8);
      hemi.intensity=.77+.52*d-.12*w;
      bounce.intensity=.71+.16*(1-d);
      pools.opacity=(.46*d+.22*u)*(1-w);
      pools.color.copy(daylight).lerp(evening,u);
    }
    updateLight(0,0);c.anim(updateLight);
    window.KwanjeongVista(c,light);

    // A clear two-bay central opening flanked by paired steel diagonals.
    const frame=mat(0x45474a,.41,{metalness:.36});
    const champagne=mat(0xe0cfab,.41,{metalness:.26});
    const girder=mat(0xe8e7dd,.52);
    const glass=basic(0xc4dfea,null,{transparent:true,opacity:.062,depthWrite:false});
    panel(18.48,4.5,glass,0,2.25,-6.98);
    // Rain on two planes. Fine drops cling to the pane while streaks slide
    // past the sun fins. Build their shared tiles only on the first wet frame.
    let droplets,streaks;
    function rainLayer(moving){
      let seed=48;
      const rnd=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296);
      const map=tex(384,384,(g,w,h)=>{
        for(let i=0;i<(moving?98:370);i++){
          const x=rnd()*w,y=rnd()*h,r=.4+1.43*rnd()**3;
          g.globalAlpha=.38+.61*rnd();
          if(moving){
            g.strokeStyle="#eefbff96";g.lineWidth=.61+r*.26;
            g.beginPath();g.moveTo(x,y);g.lineTo(x-2,y+6+11*r);g.stroke();
          }else{
            g.fillStyle="#17415e80";g.beginPath();g.ellipse(x,y,r,r*1.4,.1,0,2*pi);g.fill();
            g.fillStyle="#fafdfe";g.beginPath();g.arc(x-.23*r,y+.53*r,.48*r,0,2*pi);g.fill();
          }
        }
      },moving?5:9,moving?1.22:2.19);
      const sheet=panel(18.48,4.5,basic(0xffffff,map,{transparent:true,depthWrite:false}),0,2.25,moving?-7.22:-6.964);
      sheet.renderOrder=moving?1:2;return sheet;
    }
    c.anim(t=>{
      if(light.rain>.01&&!droplets){droplets=rainLayer(false);streaks=rainLayer(true);}
      if(!droplets)return;
      droplets.visible=streaks.visible=light.rain>.01;
      if(!droplets.visible)return;
      droplets.material.opacity=.9*light.rain;streaks.material.opacity=.63*light.rain;
      streaks.material.map.offset.set(t*.13%1,t*1.45%1);
    });
    for(let i=-7;i<=7;i++){
      const x=i*1.32;
      box(.058,4.5,.14,frame,x,2.25,-6.915,no);
      box(.024,4.5,.02,champagne,x-.013,2.25,-6.836,no);
      for(let row=0;row<2;row++){
        const y=1.125+row*2.25;
        box(.048,2.237,.33,champagne,x,y,-7.185,{ry:(row?1:-1)*pi*16/180,cast:false});
      }
    }
    box(18.48,.049,.1,frame,0,2.32,-6.93,no);
    box(18.48,.32,.18,frame,0,.16,-6.91,no);
    box(18.48,.135,.35,slate,0,4.43,-6.81,no);
    for(const s of sides){
      const x=s*3.96;
      box(.91,.32,.49,metal,x,.16,-6.64);
      box(.8,.072,.52,slate,x,.32,-6.64);
      for(const f of sides){
        const dx=3.16*f,h=4.27,len=Math.hypot(dx,h);
        const beam=c.group(x+dx/2,2.36,-6.63);
        beam.rotation.z=-Math.atan2(dx,h);
        box(.276,len,.35,girder,0,0,0,{to:beam});
        box(.198,len,.014,white,0,0,.178,{to:beam,cast:false});
        for(const y of [-1.94,1.77]){
          box(.299,.18,.372,champagne,0,y,0,{to:beam});
          for(const lr of sides)cyl(.026,.026,.02,metal,.087*lr,y,.19,{to:beam,rx:pi/2,seg:8,cast:false});
        }
      }
      // Full-depth blades, cable trays, and acoustic slots give an accurate scale at eye level.
      for(let j=0;j<9;j++)box(.064,.175,14,oak,s*(.89+j*.107),4.405,0,no);
      box(.043,.038,14,lamp,s*1.815,4.354,0,no);
      box(.26,.3,14,white,s*4.98,4.35,0,no);
      for(const z of [-4.9,-1.66,1.66,4.9]){
        box(.3,.043,1.63,slate,s*5.43,4.462,z,no);
        for(let i=-2;i<=2;i++)box(.027,.03,1.61,metal,s*5.43+i*.055,4.433,z,no);
      }
      // Side wall acoustic timber panels and a bronze kick plate.
      box(.126,.19,14,frame,9.163*s,.095,0,no);
      box(.115,1.05,14,oak,9.16*s,.711,0,no);
      for(let j=0;j<33;j++)box(.05,2.78,.057,edge,9.134*s,2.72,-6.8+j*.425,no);
      for(const z of [-4.39,0,4.39]){
        box(.269,4.5,.32,white,s*9.09,2.25,z);
        box(.036,2.7,.047,lamp,s*8.951,2.45,z,no);
      }
    }
    for(let i=-1;i<=1;i++)box(18.48,.22,.32,white,0,4.38,4.52*i,no);
    // Shallow enamel wayfinding with a brass edge. These labels are drawn once.
    function label(text,caption,width,height,x,y,z,ry=0){
      const face=tex(768,192,(g,w,h)=>{
        g.fillStyle="#152d38";g.fillRect(0,0,w,h);g.fillStyle="#ffd282";g.fillRect(0,h-6,w,6);
        g.font="bold 99px sans-serif";g.fillText(text,33,128,207);
        g.fillStyle="#c39e69";g.fillRect(254,38,3,112);
        g.fillStyle="#fffbed";g.font="bold 53px sans-serif";g.fillText(caption,292,98,446);
        g.font="500 21px sans-serif";g.letterSpacing="2.2px";g.fillText("KWANJEONG   /   READING ROOM",295,137,435);
      });
      const pivot=c.group(x,y,z,ry);
      box(width+.036,height+.03,.09,ink,0,0,0,{to:pivot,cast:false});
      panel(width,height,basic(0xffffff,face),0,0,.05,{to:pivot});
    }
    label("8A",en?"Kwanjeong Library":L("관정관 열람실","Kwanjeong Library"),2.034,.496,0,3.11,-3.54);
    for(const s of sides)box(.018,1.14,.018,ink,.85*s,3.92,-3.54,no);
    for(const s of sides){
      const x=s*4.96;
      box(7.96,4.46,.244,edge,x,2.23,6.861,no);
      box(7.82,2.93,.18,oak,x,1.62,6.696,no);
      for(let i=0;i<16;i++)box(.021,2.94,.034,edge,s*(1.28+i*.484),1.62,6.59,no);
      box(7.82,.032,.115,lamp,x,3.127,6.643,no);
      box(.91,2.48,.09,slate,s*.472,1.24,6.87);
      box(.78,1.89,.016,mat(0x628491,.21),s*.472,1.398,6.807,no);
      box(.048,.78,.061,brass,s*.156,1.086,6.747,no);
      box(.08,2.61,.19,metal,s*.982,1.305,6.81,no);
    }
    label("8F",en?"Exit":L("나가는 곳","Exit"),1.42,.35,0,2.82,6.69,pi);
    spot({id:"exit",x:0,z:6.68,r:.66,n:L("열람실 나가기","Leave the reading room"),fn(){Rooms.close();return false;}});

    // Recessed lift beside the rear corridor doors.
    const liftX=3.23;
    box(2.17,2.65,.21,ink,liftX,1.325,6.458);
    box(1.92,2.47,.061,frame,liftX,1.235,6.322);
    for(const s of sides){
      box(.904,2.385,.052,metal,liftX+s*.458,1.197,6.26);
      box(.053,2.389,.021,champagne,liftX+s*.915,1.202,6.226);
      box(.041,2.362,.012,slate,liftX+s*.047,1.202,6.227);
    }
    box(1.93,.014,.19,metal,liftX,.011,6.188);
    box(.135,.329,.083,ink,liftX+1.23,1.16,6.484);
    cyl(.038,.038,.016,lamp,liftX+1.23,1.114,6.431,{rx:pi/2,cast:false});
    label("2F",en?"Study Garden":L("스터디가든","Study Garden"),1.55,.374,liftX,2.956,6.463,pi);
    solid(liftX-1.093,liftX+1.093,6.211,7);
    spot({id:"lift",n:L("엘리베이터로 2층 스터디가든 가기","Take the lift to the 2F Study Garden"),
      x:liftX,z:5.94,r:.904,fn(){IndoorAccess.goFloor("gw-kwanjeong","gw-studygarden");return false;}});
    // Shared fabric and moulded backs, repeating workstation clusters.
    const weave=tex(96,96,(g,w,h)=>{
      g.fillStyle="#efece7";g.fillRect(0,0,w,h);
      for(let i=0;i<48;i++){
        g.fillStyle=i%2?"#25252122":"#56515035";
        g.fillRect(i*2,0,1,h);g.fillRect(0,i*2,w,1);
      }
    });
    const cloth=[0x4d8180,0xaa633d,0x536777,0x939a82].map(color=>mat(color,.97,{map:weave}));
    const backGeo=new T.CylinderGeometry(.418,.412,.33,low?6:12,1,true,pi-.64,1.28);
    const cover=cloth.map(m=>{const a=m.clone();a.side=T.DoubleSide;return a;});
    function chair(x,z,ry,i){
      const p=c.group(x,0,z,ry);
      const B=(w,h,d,m,x,y,z)=>box(w,h,d,m,x,y,z,{to:p,cast:false});
      B(.5,.089,.474,cloth[i],0,.471,0);
      B(.464,.048,.441,ink,0,.414,0);
      for(const a of sides){
        for(const b of sides)B(.029,.411,.032,frame,a*.188,.209,b*.185);
        B(.035,.39,.026,ink,a*.215,.562,-.178);
        B(.034,.161,.028,ink,a*.235,.591,.093);
        B(.051,.038,.371,edge,a*.241,.667,-.031);
      }
      c.add(new T.Mesh(backGeo,cover[i]),0,.795,.166,{to:p,cast:false});
    }
    const deskLamp=mat(0xfffbde,.44,{emissive:0xffda93,emissiveIntensity:1.5});
    const glowMap=tex(128,128,(g,w,h)=>{
      const p=g.createRadialGradient(64,64,5,64,64,64);
      p.addColorStop(0,"#ffedbcce");p.addColorStop(.61,"#ffd99849");p.addColorStop(1,"#ffc57600");
      g.fillStyle=p;g.fillRect(0,0,w,h);
    });
    const glow=basic(0xfff7e4,glowMap,{opacity:.68,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    if(!glowOn){deskLamp.emissiveIntensity=0;glow.opacity=0;}
    const pane=mat(0xa2bebe,.6);
    const monitor=tex(384,240,(g,w,h)=>{
      g.fillStyle="#122937";g.fillRect(0,0,w,h);
      g.fillStyle="#2c4856";g.fillRect(0,0,w,18);g.fillRect(10,27,73,204);
      g.fillStyle="#fbcd85";g.font="bold 14px monospace";g.fillText("FFT / WAVES",105,51);
      for(let i=0;i<12;i++){g.fillStyle=i===5?"#3bbfb8":"#7d9fa9";g.fillRect(22,41+i*15,25+rand()*29,4);}
      for(let k=0;k<2;k++){
        g.beginPath();g.strokeStyle=k?"#ffd485":"#68e4ed";g.lineWidth=2;
        for(let j=0;j<249;j++)g.lineTo(103+j,122+Math.sin(j*.1+k*1.7)*(23+19*Math.sin(j*.022)));
        g.stroke();
      }
      for(let i=0;i<4;i++){g.fillStyle="#638397";g.fillRect(102,182+i*11,153+rand()*97,3);}
    });
    const lcd=basic(0xffffff,monitor);
    const keyboard=basic(0xffffff,tex(512,192,(g,w,h)=>{
      g.fillStyle="#171d20";g.fillRect(0,0,w,h);
      const rows=["1234567890-=","QWERTYUIOP[]","ASDFGHJKL;","ZXCVBNM,./",""];
      g.font="13px monospace";g.textAlign="center";
      for(let i=0;i<5;i++)for(let j=0;j<14;j++){
        const y=3+i*38,x=5+j*36;
        if(i===4&&j>3&&j<10)continue;
        const keyW=i===4&&j===3?248:32;
        g.fillStyle="#3d4549";g.fillRect(x,y,keyW,32);g.fillStyle="#30383c";g.fillRect(x+1,y+2,keyW-2,29);
        g.fillStyle="#eef2eb";g.fillText(rows[i][j-1]||"",x+16,y+18);
      }
    }));
    const shadow=basic(0x160b00,glowMap,{transparent:true,opacity:.8,depthWrite:false});
    const contact=(x,z,w,d)=>panel(w,d,shadow,x,.784,z,{rx:-pi/2});

    function laptop(x,z,ry){
      const p=c.group(x,.782,z,ry);
      box(.373,.018,.245,metal,0,.01,0,{to:p});
      box(.328,.006,.119,ink,0,.021,-.038,{to:p,cast:false});
      panel(.325,.117,keyboard,0,.025,-.038,{to:p,rx:-pi/2});
      box(.124,.002,.08,slate,0,.02,.072,{to:p,cast:false});
      box(.12,.002,.076,metal,0,.021,.072,{to:p,cast:false});
      const hinge=c.group(0,.019,-.118,0,p);hinge.rotation.x=-.24;
      box(.37,.237,.011,slate,0,.117,0,{to:hinge});
      panel(.349,.215,lcd,0,.119,.006,{to:hinge});
    }
    const mug=mat(0xf1e7d4,.37),coffee=mat(0x442107,.25),red=mat(0x994733);
    function book(x,z,ry,i){
      const p=c.group(x,.783,z,ry),m=[red,slate,brass][i%3];
      box(.175,.035,.252,m,0,.018,0,{to:p});box(.171,.027,.24,paper,.004,.018,0,{to:p});
      box(.111,.001,.028,paper,0,.036,-.06,{to:p,cast:false});
      box(.185,.012,.013,ink,.032,.045,.022,{to:p,ry:-.26});
    }
    function cup(x,z){
      cyl(.047,.032,.102,mug,x,.833,z);
      cyl(.043,.043,.004,coffee,x,.884,z,no);
      cyl(.042,.037,.044,edge,x,.829,z,no);
    }
    for(const [i,x] of banks.entries()){
      const z=-.08;
      box(1.484,.063,6.85,oak,x,.749,z);
      box(1.467,.061,6.82,edge,x,.688,z);
      box(.053,.373,6.786,pane,x,.993,z);
      box(.069,.037,6.793,metal,x,1.195,z);
      box(.121,.071,6.796,metal,x,.823,z);
      solid(x-1.261,x+1.261,z-3.41,z+3.41);
      for(let j=-1;j<=1;j++){
        box(.024,1.49,.025,frame,x,3.69,z+j*2.97,no);
        box(.024,1.49,.025,frame,x+.14,3.69,z+j*2.97,no);
      }
      box(.278,.116,6.883,slate,x,2.933,z,no);
      box(.252,.016,6.849,lamp,x,2.871,z,no);
      for(let j=0;j<=5;j++){
        const f=-3.49+j*1.365;
        box(1.39,.676,.054,white,x,.347,f);
        box(1.415,.071,.069,ink,x,.045,f,no);
        if(j===5)break;
        const zz=levels[j];
        box(.062,.317,.049,ink,x,1.33,zz);
        box(.841,.059,.098,white,x,1.475,zz);
        box(.809,.018,.089,deskLamp,x,1.444,zz,no);
        for(const s of sides){
          const X=x+s*.409;
          panel(.731,1.18,glow,X,.782,zz,{rx:-pi/2});
          chair(x+s*(.997+.061*rand()),zz,-s*pi/2+(rand()-.5)*.17,(i+j+(s>0?1:0))%4);
          box(.011,.054,.135,ink,x+s*.062,.826,zz-.381,no);
          for(const n of sides)box(.006,.025,.031,paper,x+s*.07,.826,zz-.381+n*.034,no);
          if((i===1&&s===1&&j===3)||(j+2*i+s+2)%6===2)laptop(X,zz,s*pi/2);
          else if((i+j)%3===0)book(X,zz+.037,s*pi/2+.17,j);
          if((j+i*2+(s>0?1:0))%4===0)cup(X-s*.158,zz+.353);
        }
      }
    }
    // Window counters and the quiet seats, with a centre aisle to the glass.
    for(const s of sides){
      box(6.6,.061,.69,oak,5.28*s,.749,-6.19);
      box(6.6,.069,.645,edge,5.28*s,.685,-6.19);
      solid(s*1.98,s*8.58,-6.98,-5.303);
      for(let i=0;i<5;i++){
        const x=(2.64+i*1.32)*s;
        if(i<4)box(.054,.667,.627,edge,x+.643*s,.334,-6.19);
        chair(x,-5.656,pi+.07*(i-2),(i+1)%4);
        if(s===-1&&i===3)laptop(x,-6.13,0);
        if(i===0||i===4)book(x,-6.12,.26,i);
        if(i===1)cup(x-.33,-6.21);
        if(i%2===0){
          cyl(.008,.008,2.19,ink,x,3.4,-6.119,no);
          cyl(.059,.059,.134,brass,x,2.245,-6.119);
          cyl(.094,.227,.156,slate,x,2.114,-6.119);
          cyl(.21,.208,.012,lamp,x,2.03,-6.119,no);
        }
      }
    }
    // Vertical ferns in the quiet corners. The crossed leaf veins share geometry.
    const green=[mat(0x466949),mat(0x618154),mat(0x264f46)];
    for(const s of sides){
      const x=s*8.33,z=5.36;
      cyl(.411,.296,.64,white,x,.33,z);cyl(.375,.38,.05,edge,x,.651,z);
      solid(x-.41,x+.41,z-.41,z+.41);
      for(let i=0;i<(low?18:30);i++){
        const az=rand()*pi*2,a=.28+rand()*.84,l=.48+rand()*.826;
        const stem=c.group(x,.635,z,az);stem.rotation.z=a;
        box(.013,l,.013,green[2],0,l/2,0,{to:stem,cast:false});
        for(const f of sides){
          const leaf=cyl(.002,.064,l*.31,green[i%3],0,l*.86,0,{to:stem,seg:5,cast:false});
          leaf.scale.z*=.28;leaf.rotation.z=f*.26;
        }
      }
    }
    // Reversible desk lights and a room-only sky preview. Never advance the game clock.
    spot({id:"lamp",x:-1.82,z:3.38,r:.8,n:L("열람등 켜고 끄기","Toggle reading lights"),fn(){
      glowOn=!glowOn;stay.lamps=glowOn;deskLamp.emissiveIntensity=glowOn?1.5:0;glow.opacity=glowOn?.68:0;
      return glowOn?L("열람등을 켰어요.","Reading lights on."):L("열람등을 껐어요.","Reading lights off.");
    }});
    spot({id:"window",x:0,z:-6.41,r:.91,n:L("창밖 내다보기","Look out the window"),fn(){
      Rooms.setCam("window");return L("풍경 전환을 누르면 이 자리에서 노을과 야경을 볼 수 있어요.","Choose Change sky for sunset or night views.");
    }});
    spot({id:"weather",x:1.71,z:-5.88,r:.73,n:L("풍경 전환","Change sky"),fn(){
      preset=(preset+1)%moods.length;stay.sky=preset;return names[preset];
    }});
    // An old leather bag and a changing handwritten card in the corner.
    const patina=tex(512,256,(g,w,h)=>{
      g.fillStyle="#8a4932";g.fillRect(0,0,w,h);
      for(let i=0;i<16500;i++){
        const x=rand()*w,y=rand()*h;
        g.fillStyle=rand()<.5?"#431f114a":"#fbb78154";g.fillRect(x,y,1+rand()*1.6,.5+rand());
      }
      const shade=g.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,"#ffd29b59");shade.addColorStop(.1,"#ffdeb623");shade.addColorStop(.93,"#461d1124");shade.addColorStop(1,"#361005ad");
      g.fillStyle=shade;g.fillRect(0,0,w,h);
      g.strokeStyle="#eccba496";g.lineWidth=2;g.setLineDash([7,5]);g.strokeRect(11,11,w-22,h-22);
    });
    const leather=mat(0xffffff,.68,{map:patina}),seam=mat(0x512d1e,.61);
    contact(6.317,-6.228,.76,.435);contact(5.926,-6.142,.321,.236);
    const bag=c.group(6.317,.784,-6.228,-.237);
    const strap=(w,h,d,m,x,y,z)=>box(w,h,d,m,x,y,z,{to:bag});
    strap(.401,.275,.141,leather,0,.146,0);
    strap(.417,.151,.164,seam,0,.205,.005);
    strap(.412,.14,.166,leather,0,.209,.008);
    const loop=new T.CatmullRomCurve3([[-.085,.283,0],[-.066,.354,0],[0,.368,0],[.066,.354,0],[.085,.283,0]].map(v=>new T.Vector3(...v)));
    c.add(new T.Mesh(new T.TubeGeometry(loop,16,.013,8,false),seam),0,0,0,{to:bag});
    strap(.071,.021,.009,brass,0,.241,.093);
    strap(.052,.004,.002,leather,0,.241,.098);
    for(const s of sides){
      strap(.046,.009,.046,brass,s*.085,.293,0);
      strap(.035,.225,.019,seam,s*.134,.15,.091);
      strap(.047,.053,.024,brass,s*.134,.105,.1);
      strap(.032,.031,.013,seam,s*.134,.106,.112);
      cyl(.006,.006,.006,brass,s*.134,.198,.103,{to:bag,rx:pi/2});
      for(let i=0;i<3;i++)cyl(.003,.003,.005,ink,s*.134,.137+i*.013,.102,{to:bag,rx:pi/2});
    }
    const memo=c.group(6.141,.964,-6.057,-.23);memo.rotation.x=-.18;
    const cardTex=tex(512,384,(g,w,h)=>paint(g,w,h,0));
    function paint(g,w,h,i){
      g.fillStyle=["#ffdc82","#fff3d4","#b7ead7"][i];g.fillRect(0,0,w,h);
      g.fillStyle="#8f693a26";g.fillRect(0,0,w,41);
      for(let k=0;k<5;k++)g.fillRect(22,86+63*k,468,2);
      const lines=en?[["Stepped out","Back soon"],["Take a break.","You earned it."],["One page at a time.","You've got this."]]:
        [[L("자리 비움","Stepped out"),L("곧 옴","Back soon")],
         [L("가끔은 쉬어 가도","Take a break."),L("괜찮아.","You earned it.")],
         [L("한 장씩, 천천히.","One page at a time."),L("응원해!","You've got this.")]];
      g.fillStyle="#2d3a40";g.font="bold 58px serif";g.textAlign="center";
      g.fillText(lines[i][0],256,155,459);g.fillText(lines[i][1],256,241,454);
      g.fillStyle="#be6653";g.font="36px serif";g.fillText("8A    /    062",256,329);
    }
    panel(.229,.172,basic(0xffffff,cardTex),0,0,0,{to:memo});
    const pin=cyl(.009,.009,.008,red,0,.074,.006,{rx:pi/2,to:memo});pin.castShadow=false;
    const cards=c.group(5.926,.787,-6.142,.16);
    for(let i=0;i<6;i++)box(.142,.007,.113,i%2?paper:stud,0,.005+i*.007,0,{ry:rand()*.38,to:cards});
    const redraw=i=>{const e=cardTex.image;paint(e.getContext("2d"),e.width,e.height,i);cardTex.needsUpdate=true;};
    let read=!!stay.read,replied=!!stay.replied;
    if(read)redraw(replied?2:1);
    spot({id:"note",x:6.15,z:-5.12,r:.92,n:L("가방의 쪽지 읽기","Read the note on the bag"),fn(){
      read=true;stay.read=true;redraw(replied?2:1);Rooms.setCam("bag");
      return replied?L("네가 쓴 쪽지가 맨 위에 놓여 있어요.","Your reply is on top."):
        L("“가끔은 쉬어 가도 괜찮아.” 답장을 남겨 볼까요?","“Take a break. You earned it.” Would you like to leave a reply?");
    }});
    book(4.074,-6.139,.09,2);
    spot({id:"reply",x:4.04,z:-5.12,r:.79,n:L("응원 쪽지 남기기","Leave a note"),fn(){
      if(!read)return L("오른쪽 낡은 가방에 붙은 쪽지를 먼저 읽어 보세요.","First read the note on the bag to your right.");
      if(replied)return L("다음 사람이 읽을 수 있게 가방에 남겨 두었어요.","You left a note for the next reader.");
      replied=true;stay.replied=true;redraw(2);Rooms.setCam("bag");
      return L("“한 장씩, 천천히. 응원해!” 네 답장을 가방에 끼워 뒀어요.","“One page at a time. You've got this.” You tucked your reply into the bag.");
    }});
    c.host({key:"kwanjeong",role:"grad",top:"#425c65",x:-1.46,z:-4.91,dir:.32,
      name:L("창가의 학생과 대화","Talk to the student"),
      lines:[L("오른쪽 창가에 누가 가방을 두고 갔어. 졸업한 선배라던데.","Someone left a bag by the windows on the right. I heard they already graduated."),
      L("시험 기간이면 거기에 쪽지가 하나씩 늘어나더라.","Every exam season, more notes turn up there.")]});
    solid(-1.63,-1.28,-5.04,-4.76);
  }
});
})();
