/* Kwanjeong Library 8A, 62-1. Metres, +X towards the entrance and -Z towards the mountain.
   The library's floor guide locates the two cores and the desks by the entrance.
   https://lib.snu.ac.kr/about/floor-guide/central-lib-facility/kwanjeongbuilding/8f/
   The 728 places, clear aisle and furniture are based on the opening panorama.
   https://friends.snu.ac.kr/?mod=document&page_id=118&uid=786
   The exterior is 165 by 30 m. Room limits, seat distribution and furniture
   sizes are estimates, not a survey. The satchel is original game scenery. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-kwanjeong"])return;
const K=window.PlayKit,{L}=K;
const X=46.25,Z=14.375,H=4.5,pi=Math.PI,sides=[-1,1];
const rows=Array.from({length:14},(_,i)=>40.9-i*3.5).concat([-31,-34.5,-38,-41.5]);
const banks=[3.55,9.36],pitch=.91,deskW=5*pitch;
const sill=Z-.985,bench=Z-2.26;
Rooms.register("gw-kwanjeong",{
  dong:"62-1",floor:8,first:true,batch:true,icon:"📖",
  n:L("관정관 8A 열람실","Kwanjeong Library 8A"),
  sub:L("이성의 방, 오른쪽 창가의 낡은 가방을 찾아보세요","Reason Hall, look for the satchel by the right windows"),
  h:H,far:2700,bounds:{x0:-X,x1:X,z0:-Z,z1:Z},
  spawn:{x:43.37,z:0,cam:pi/2,pitch:.01},
  cams:[
    {id:"window",n:L("창가","Window"),viewSpot:()=>"weather",pos:[.31,1.62,-Z+.35],look:[1.03,2.11,-Z-5.28]},
    {id:"seat",n:L("열람석","Desk"),viewSpot:()=>"lamp",pos:[38.88,1.325,-.95],look:[40.58,.855,-3.2]},
    {id:"bag",n:L("낡은 가방","Satchel"),viewSpot:s=>s.read&&!s.replied?"reply":"note",
      pos:[5.83,1.382,-sill+.752],look:[6.242,.97,-sill+.057]},
    {id:"sky",n:L("풍경 전환","Change sky"),use:"weather"},
    {id:"lift",n:L("2층 헤리티지 라운지","2F Heritage Lounge"),use:"lift"},
    {id:"roof",n:L("5층 옥상정원","Rooftop garden 5F"),use:"roof"}
  ],
  build(c){
    const {TH:T,scene,low,mat,tex,box,cyl,panel,solid,spot,visitData:stay}=c;

    const en=window.I18N?.lang==="en";
    let seed=6201;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const basic=(color,map=null,o={})=>new T.MeshBasicMaterial({color,map,toneMapped:false,...o});
    const no={cast:false};
    const ink=mat(0x212c33,.54),brass=mat(0xcaa064,.39,{metalness:.31}),metal=mat(0xa6a7a0,.36,{metalness:.48});
    const white=mat(0xf1eee4,.64),slate=mat(0x32434d,.81);
    const lamp=basic(0xfff6df),paper=mat(0xfff7e7),stud=mat(0xf7d59c,.32);
    const veneer=tex(512,128,(g,w,h)=>{
      g.fillStyle="#e5c08e";g.fillRect(0,0,w,h);
      for(let i=0;i<1350;i++){
        const x=rand()*w-80,y=rand()*h;
        g.strokeStyle=rand()<.5?"#68330e23":"#ffe4bd32";g.lineWidth=.18+rand()*.75;
        g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+25,y+2,x+89,y-1,x+90+rand()*95,y-.6);g.stroke();
      }
    });
    const oak=mat(0xfff6eb,.58,{map:veneer}),edge=mat(0x85533a,.67,{map:veneer});

    // One repeated textile and one contact tile per desk block. No shadow pass per chair.
    const floor=tex(512,512,(g,w,h)=>{
      g.fillStyle="#315583";g.fillRect(0,0,w,h);
      const p=g.getImageData(0,0,w,h),a=p.data;
      for(let row=0;row<8;row++)for(let col=0;col<8;col++){
        const tint=rand()*6-3;
        for(let j=0;j<64;j++){
          const thread=rand()*8-4;
          for(let i=0;i<64;i++){
            const x=col*64+i,y=row*64+j,k=4*(x+w*y);
            const v=tint+thread+(rand()-.5)*32-(i===0||j===0?7:0);
            for(let n=0;n<3;n++)a[k+n]+=v;
          }
        }
      }
      g.putImageData(p,0,0);
    },X/2,Z/2);
    const ceiling=tex(320,320,(g,w,h)=>{
      g.fillStyle="#c9c7bf";g.fillRect(0,0,w,h);
      g.fillStyle="#f3f1eb";g.fillRect(5,1,w-10,h-2);
      for(let i=12;i<w-7;i+=6)for(let j=4;j<h;j+=6){
        g.fillStyle="#69605147";g.fillRect(i,j,1.6,1.6);
      }
    },2*X/2.5,23);
    // The two long sides and the distant end are glazed. Build their frames below.
    c.shell({openFront:true,floor:mat(0xffffff,.91,{map:floor}),
      wall:basic(0,null,{visible:false}),ceil:mat(0xffffff,.85,{map:ceiling}),
      lights:[],sky:0xfff6e9,ground:0xc1c6d2,amb:1.46});
    const hemi=scene.children.find(o=>o.isHemisphereLight);
    const sun=new T.DirectionalLight(0xffedce,1.86),bounce=new T.DirectionalLight(0xfff3e9,.77);
    sun.position.set(3.1,6.2,-12);bounce.position.set(-3,5,8);scene.add(sun,bounce);
    const imprint=tex(512,256,(g,w,h)=>{
      for(let j=0;j<9;j++){
        const grad=g.createLinearGradient(0,0,0,h);
        grad.addColorStop(0,"#fff4d4ae");grad.addColorStop(.48,"#fff2ca55");grad.addColorStop(1,"#ffe39d00");
        g.save();g.transform(1,0,-.19,1,j*64,0);g.fillStyle=grad;
        g.fillRect(5,3,57,123);g.fillRect(5,139,52,116);g.restore();
      }
    },X/5,1);
    const pools=basic(0xffedda,imprint,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    for(const s of sides)panel(2*X,7,pools,0,.003,s*(Z-3.5),{rx:-pi/2,rz:s>0?pi:0});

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
      sun.intensity=.42+(d*1.39+u*.85)*(1-w*.8);
      hemi.intensity=1.21+.52*d-.12*w;
      bounce.intensity=1.04+.24*(1-d);
      pools.opacity=(.29*d+.18*u)*(1-w);
      pools.color.copy(daylight).lerp(evening,u);
    }
    updateLight(0,0);c.anim(updateLight);
    window.KwanjeongVista(c,light);

    const frame=mat(0x626972,.47,{metalness:.26});
    const champagne=mat(0xddc096,.54,{metalness:.23});
    const girder=mat(0xdddeda,.72),glass=basic(0xcae4f1,null,{transparent:true,opacity:.085,depthWrite:false});
    const trim=mat(0x8a9097,.67);
    const warm=basic(0xfffdf7);
    // The 1.25 m fins and the 16 degree folds match the exterior. A staggered
    // intermediate rail leaves half-height and full-height strips of glass.
    function windows(count,x,z,angle){
      const g=c.group(x,0,z,angle),w=count*1.25,flat={to:g,cast:false};
      panel(w,H,glass,0,H/2,0,flat);
      box(w,.19,.23,frame,0,.095,.053,flat);
      box(w,.13,.26,trim,0,H-.065,.035,flat);
      for(let i=0;i<=count;i++){
        const a=i*1.25-w/2;
        box(.061,H,.23,frame,a,H/2,.028,flat);
        box(.026,H,.021,champagne,a+.014,H/2,.15,flat);
        if(i===count)continue;
        const x=a+.625;
        box(1.19,.061,.2,frame,x,i%2===0?1.31:3.14,.02,flat);
        box(.043,H,.151,trim,x,H/2,.011,flat);
        for(const s of sides){
          const offset=s*.3125*(i%2===0?1:-1);
          box(.333,2.23,.078,champagne,x+offset,2.25+s*1.125,-.163,
            {to:g,ry:s*16*pi/180,cast:false});
        }
      }
    }
    windows(74,0,-Z,0);
    windows(74,0,Z,pi);
    windows(23,-X,0,pi/2);
    for(const s of sides){
      for(let i=0;i<8;i++){
        const x=-36.25+i*11.25,z=s*(Z-.368);
        for(const dx of sides){
          const d=dx*1.43;
          box(.348,Math.hypot(H,d),.393,girder,x+d/2,H/2,z,{rz:Math.atan2(d,H),cast:false});
          box(.459,.23,.53,frame,x+d,.115,z,no);
        }
        box(1.09,.19,.604,white,x,H-.102,z,no);
      }
      solid(-X,X,s*(Z-.586),s*Z);
    }
    // Continuous recessed rails and inlaid light panels across the central aisle.
    for(let i=0;i<36;i++){
      const x=(i-17.5)*2.5;
      box(.28,.041,2*Z,trim,x,H-.023,0,no);
      for(let j=0;j<10;j++)box(.269,.025,1.13,warm,x,H-.055,(j-4.5)*2.74,no);
    }

    // Rain in two layers. Fine drops cling to the pane while streaks slide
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
      },moving?24:45,moving?1.22:2.19);
      const sheet=c.group(0,0,0);
      sheet.userData.live=true;
      const wet=basic(0xffffff,map,{transparent:true,depthWrite:false});
      for(const s of sides)panel(2*X,H,wet,0,H/2,s*(Z+(moving?.44:-.03)),{ry:s>0?pi:0,to:sheet}).renderOrder=moving?1:2;
      return {sheet,material:wet};
    }
    c.anim(t=>{
      if(light.rain>.01&&!droplets){droplets=rainLayer(false);streaks=rainLayer(true);}
      if(!droplets)return;
      droplets.sheet.visible=streaks.sheet.visible=light.rain>.01;
      if(!droplets.sheet.visible)return;
      droplets.material.opacity=.9*light.rain;streaks.material.opacity=.63*light.rain;
      streaks.material.map.offset.set(t*.13%1,t*1.45%1);
    });

    // Shelving wraps the two cores, with sight lines through the middle
    // and paths along both sets of windows. Keep the floor path unobstructed.
    const shelf=tex(1024,768,(g,w,h)=>{
      const colours=["#c6b592","#526378","#9d5542","#f2dfba","#d8c098","#6e7655","#48706a","#ddd8c8","#313a42"];
      g.fillStyle="#43312a";g.fillRect(0,0,w,h);
      for(let r=0;r<10;r++)for(let i=0;i<7;i++){
        const W=w/7,D=h/10,y=r*D,x=i*W;
        const wash=g.createLinearGradient(0,y,0,y+D);
        wash.addColorStop(0,"#302420");wash.addColorStop(1,"#77543b");
        g.fillStyle=wash;g.fillRect(x,y,W,D);
        let u=x+4;
        if(rand()>.19&&r>0)while(u<x+W-21){
          const b=4+rand()*6,hb=38+rand()*25;
          g.fillStyle=colours[Math.floor(rand()*colours.length)];g.fillRect(u,y+D-4-hb,b,hb);
          g.fillStyle="#fffbe699";g.fillRect(u,y+D-13,b,5);g.fillRect(u+1,y+D-1-hb,1.5,23);
          if(rand()>.58)g.fillRect(u+1,y+D-hb+3,b-2,2);
          u+=b+1;
          if(rand()<.05)break;
        }
        g.fillStyle="#c69961";g.fillRect(x,y,W,5);g.fillRect(x,y,6,D);
      }
    });
    const stacks=mat(0xfff3de,.75,{map:shelf});
    const coreX=-17.75,coreW=19.9,coreD=7.5;
    for(const s of sides){
      const z=7.5*s;
      c.partition(coreX-coreW/2,coreX+coreW/2,z-coreD/2,z+coreD/2);
      box(coreW-.13,H,coreD-.13,edge,coreX,H/2,z,no);
      for(const end of sides){
        const x=coreX+end*(coreW/2-.04);
        panel(coreD,H-.29,stacks,x,2.196,z,{ry:end*pi/2});
        for(let m=0;m<=7;m++)box(.11,H-.17,.052,oak,x,2.17,z-coreD/2+m*coreD/7,no);
        for(let i=0;i<=10;i++)box(.15,.033,coreD,oak,x,.091+(H-.29)*i/10,z,no);
        box(.23,.041,coreD,lamp,x,H-.16,z,no);
      }
      for(let j=0;j<3;j++){
        for(const a of sides)panel(coreW/3,H-.38,stacks,coreX+(j-1)*coreW/3,2.2,z+a*(coreD/2-.04),{ry:a<0?pi:0});
      }
      box(coreW,.135,coreD,edge,coreX,.068,z,no);
      box(coreW,.159,coreD,edge,coreX,H-.08,z,no);
    }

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

    // Separate the window aisle from the arrival hall. Keep the existing
    // exit and lift interactions at the near end of the walk.
    const back=X-.19;
    box(.3,H,2*Z,white,X-.15,H/2,0,no);
    for(const s of sides){
      box(.164,H,12.88,oak,back-.164,H/2,s*7.8,no);
      for(let i=0;i<38;i++)box(.036,3.65,.021,edge,back-.254,1.86,s*(1.58+i*.335),no);
      box(.086,.084,12.8,ink,back-.26,.045,s*7.8,no);
      box(.096,.05,12.8,lamp,back-.26,3.79,s*7.8,no);
      box(.105,2.71,1.23,slate,back-.154,1.355,s*.622,no);
      box(.052,2.21,1.069,mat(0x749098,.22),back-.232,1.47,s*.622,no);
      box(.063,.74,.046,brass,back-.293,1.104,s*.194,no);
    }
    label("8A",L("이성의 방","Reading Room"),2.72,.67,back-.28,3.41,0,-pi/2);
    label("8F",L("나가는 곳","Exit"),1.43,.351,back-.282,2.914,1.91,-pi/2);
    const loungeZ=5.79,roofZ=9.16;
    for(const liftZ of [loungeZ,roofZ]){
      box(.19,2.62,2.16,ink,back-.341,1.31,liftZ,no);
      for(const side of sides){
        box(.064,2.418,.971,metal,back-.472,1.21,liftZ+side*.493,no);
        box(.021,2.394,.04,champagne,back-.515,1.2,liftZ+side*.961,no);
      }
      box(.09,.33,.141,ink,back-.318,1.16,liftZ+1.23,no);
      cyl(.039,.039,.013,lamp,back-.368,1.09,liftZ+1.23,{rz:pi/2,cast:false});
      label(liftZ===loungeZ?"2F":"5F",liftZ===loungeZ?L("헤리티지 라운지","Heritage Lounge"):L("옥상정원","Roof garden"),1.73,.423,back-.321,2.94,liftZ,-pi/2);
    }
    solid(X-.71,X,-Z,Z);
    spot({id:"exit",x:back-.97,z:0,r:.82,n:L("열람실 나가기","Leave the reading room"),fn(){Rooms.close();return false;}});
    spot({id:"lift",x:back-1.06,z:loungeZ,r:.904,n:L("엘리베이터로 2층 헤리티지 라운지 가기","Take the lift to the 2F Heritage Lounge"),
      fn(){IndoorAccess.goFloor("gw-kwanjeong","gw-studygarden");return false;}});

    spot({id:"roof",x:back-1.06,z:roofZ,r:.904,n:L("엘리베이터로 5층 옥상정원 가기","Take the lift to the 5F garden"),
      pick:[back-.528,1.36,roofZ,.097,2.71,2.1],
      fn(){IndoorAccess.goFloor("gw-kwanjeong","gw-roofwalk");return false;}});

    // One moulded swivel chair mesh reused at every table. The off-white
    // shell narrows at the base and wraps a recessed slate-coloured back.
    function chairMesh(){
      const v=[],rgb=[],idx=[],colour=new T.Color();
      function q(t,a,b,d,e){
        colour.set(t);const k=v.length/3;
        v.push(...a,...b,...d,...e);
        for(let i=0;i<4;i++)rgb.push(colour.r,colour.g,colour.b);
        idx.push(k,k+1,k+2,k,k+2,k+3);
      }
      const cream=0xe6e5dc,lightGrey=0xbdc1bd,grey=0x6a767d,dark=0x363f4c;
      const rect=(y,w,z,d)=>[[-w,y,z-d],[w,y,z-d],[w,y,z+d],[-w,y,z+d]];
      function rim(a,b,col){
        for(let j=0;j<4;j++)q(col,a[j],a[(j+1)%4],b[(j+1)%4],b[j]);
      }
      // Seat, cushion and central column.
      const pan=rect(.425,.208,-.011,.185),edge=rect(.459,.239,-.012,.221),pad=rect(.493,.228,-.012,.21);
      rim(pan,edge,lightGrey);rim(edge,pad,grey);q(dark,...pad);q(lightGrey,...pan);
      rim(rect(.102,.029,0,.029),rect(.426,.03,0,.03),grey);
      for(let j=0;j<5;j++){
        const a=2*pi*j/5,cs=Math.cos(a),sn=Math.sin(a);
        const p=(r,y,w)=>[r*cs-w*sn,y,r*sn+w*cs];
        q(cream,p(0,.14,-.029),p(.291,.083,-.019),p(.291,.083,.019),p(0,.14,.029));
        for(const s of sides)q(lightGrey,p(0,.14,s*.029),p(.291,.083,s*.019),p(.291,.065,s*.019),p(0,.096,s*.029));
        q(dark,p(.29,.077,0),p(.29,.002,0),p(.23,.002,0),p(.23,.077,0));
        q(dark,p(.265,.065,-.027),p(.265,.002,-.027),p(.265,.002,.027),p(.265,.065,.027));
      }
      for(const s of sides){
        const a=[s*.172,.492,.198],b=[s*.243,.975,.268];
        const u=[s*.139,.572,.202],w=[s*.209,.94,.261];
        q(cream,a,b,w,u);
        q(cream,[0,.507,.246],a,u,[0,.574,.247]);
        q(cream,[0,.985,.307],[0,.948,.302],w,b);
        q(0x525e64,[0,.574,.247],u,w,[0,.948,.302]);
        q(lightGrey,a,[s*.172,.492,.175],[s*.243,.975,.247],b);
        q(lightGrey,b,[s*.243,.975,.247],[0,.985,.284],[0,.985,.307]);
        q(cream,a,[0,.507,.246],[0,.432,.166],[s*.184,.432,.161]);
        q(grey,[s*.228,.448,-.028],[s*.228,.671,-.028],[s*.228,.671,.036],[s*.228,.448,.036]);
        q(lightGrey,[s*.205,.671,-.132],[s*.268,.671,-.132],[s*.268,.671,.155],[s*.205,.671,.155]);
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute("position",new T.Float32BufferAttribute(v,3));
      geometry.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
      geometry.setIndex(idx);geometry.computeVertexNormals();
      return geometry;
    }
    const seats=new T.InstancedMesh(chairMesh(),new T.MeshStandardMaterial({
      vertexColors:true,roughness:.79,side:T.DoubleSide
    }),rows.length*2*banks.length*10+8);
    seats.name="kwanjeong-8a-seats";
    const at=new T.Matrix4();
    let count=0;
    function chair(x,z,ry){
      at.makeRotationY(ry+(rand()-.5)*.126);
      seats.setMatrixAt(count++,at.setPosition(x,0,z));
    }

    const deskLamp=mat(0xfffbde,.44,{emissive:0xffda93,emissiveIntensity:1.5});
    const glowMap=tex(128,128,(g,w,h)=>{
      const p=g.createRadialGradient(64,64,5,64,64,64);
      p.addColorStop(0,"#ffedbcce");p.addColorStop(.61,"#ffd99849");p.addColorStop(1,"#ffc57600");
      g.fillStyle=p;g.fillRect(0,0,w,h);
    });
    const glow=basic(0xfff7e4,glowMap,{opacity:.68,blending:T.AdditiveBlending,transparent:true,depthWrite:false});
    if(!glowOn){deskLamp.emissiveIntensity=0;glow.opacity=0;}

    const shadow=basic(0x160b00,glowMap,{transparent:true,opacity:.8,depthWrite:false});
    const contact=(x,z,w,d)=>panel(w,d,shadow,x,.784,z,{rx:-pi/2});
    const shadeMap=tex(256,448,(g,w,h)=>{
      const fade=(x,z,dx,dz,a)=>{
        g.save();g.translate(x,z);g.scale(dx,dz);
        const p=g.createRadialGradient(0,0,.1,0,0,1);
        p.addColorStop(0,"rgba(0,0,0,"+a+")");p.addColorStop(1,"rgba(0,0,0,0)");
        g.fillStyle=p;g.fillRect(-1,-1,2,2);g.restore();
      };
      fade(w/2,h/2,119,317,.88);
      for(const s of sides){
        for(let j=0;j<5;j++)fade(w/2+s*78,h/2+(j-2)*73,48,44,.77);
        for(const d of sides)fade(w/2+s*47,h/2+d*169,24,28,1);
      }
    });
    const ao=basic(0x060d18,shadeMap,{transparent:true,depthWrite:false,opacity:.86});
    const red=mat(0x994733);
    function book(x,z,ry,i){
      const p=c.group(x,.783,z,ry),m=[red,slate,brass][i%3];
      box(.175,.035,.252,m,0,.018,0,{to:p});box(.171,.027,.24,paper,.004,.018,0,{to:p});
      box(.111,.001,.028,paper,0,.036,-.06,{to:p,cast:false});
      box(.185,.012,.013,ink,.032,.045,.022,{to:p,ry:-.26});
    }
    // Opposing workstations have 910 mm per place. Shallow metal stands,
    // pale beech tops and dark legs preserve the view along the room.
    for(const [i,x] of rows.entries())for(const s of sides)for(const [j,bank] of banks.entries()){
      const z=bank*s,w=deskW;
      box(1.5,.06,w,oak,x,.752,z,no);
      box(1.48,.025,w-.016,edge,x,.712,z,no);
      box(1.39,.009,.008,edge,x,.785,z,no);
      solid(x-1.224,x+1.224,z-w/2,z+w/2);
      panel(3.2,5.6,ao,x,.009,z,{rx:-pi/2});
      for(const dx of sides){
        for(const dz of sides)box(.063,.702,.064,ink,x+.59*dx,.351,z+dz*(w/2-.154),no);
        box(.072,.121,w-.198,ink,x+dx*.49,.645,z,no);
      }
      for(let k=-2;k<=2;k++){
        const atZ=z+k*pitch;
        for(const dx of sides)chair(x+dx*(.981+.065*rand()),atZ,dx*pi/2);
        // Slender, inverted Y-shaped reading lights between each pair of seats.
        box(.26,.022,.082,ink,x,.794,atZ,no);
        for(const a of sides)box(.011,.378,.016,frame,x+a*.048,.981,atZ,{rz:a*.258,cast:false});
        box(.408,.021,.046,metal,x+.058,1.167,atZ,no);
        box(.362,.009,.042,deskLamp,x+.074,1.151,atZ,no);
        panel(1.42,.824,glow,x,.795,atZ,{rx:-pi/2});
        if(k===0&&((i+j*3+s)%5===1||i===0&&j===0&&s<0)){
          book(x+.421,atZ-.154,pi/2+.18,i);contact(x+.42,atZ-.15,.507,.373);
        }
      }
    }
    // Four pairs by the glass. Adjustable desks flank the entrance as in
    // the floor guide. Leave a clear route behind the two note interactions.
    const glassEdge=basic(0x95d8da);
    for(const s of sides)for(const adjusted of [false,true]){
      const x=adjusted?43.913:5.085,z=s*sill,width=adjusted?2.62:3.59;
      box(width,.061,.668,oak,x,.751,z,no);
      box(width-.034,.039,.653,edge,x,.702,z,no);
      solid(x-width/2,x+width/2,s*(sill-.853),s*Z);
      for(const d of sides){
        const px=x+d*(width/2-.17);
        box(.105,.361,.162,white,px,.208,z,no);
        box(.081,.379,.118,metal,px,.513,z,no);
        box(.108,.05,.631,white,px,.025,z,no);
        chair(x+d*(adjusted?.624:1.04),z-s*.535,s<0?0:pi);
        if(adjusted){
          box(.207,.038,.113,ink,px-d*.207,.68,z-s*.29,no);
          box(.091,.018,.021,glassEdge,px-d*.207,.679,z-s*.349,no);
        }
      }
      panel(width,1.32,ao,x,.009,z-s*.202,{rx:-pi/2});
    }
    seats.count=count;seats.computeBoundingSphere();scene.add(seats);

    // Reversible desk lights and a room-only sky preview. Never advance the game clock.
    spot({id:"lamp",x:41.9,z:-1.05,r:.8,n:L("열람등 켜고 끄기","Toggle reading lights"),fn(){
      glowOn=!glowOn;stay.lamps=glowOn;deskLamp.emissiveIntensity=glowOn?1.5:0;glow.opacity=glowOn?.68:0;
      return glowOn?L("열람등을 켰어요.","Reading lights on."):L("열람등을 껐어요.","Reading lights off.");
    }});
    spot({id:"window",x:0,z:-Z+.94,r:.91,n:L("창밖 내다보기","Look out the window"),fn(){
      Rooms.setCam("window");return L("풍경 전환을 누르면 이 자리에서 노을과 야경을 볼 수 있어요.","Choose Change sky for sunset or night views.");
    }});
    spot({id:"weather",x:1.71,z:-Z+1.26,r:.73,n:L("풍경 전환","Change sky"),fn(){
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
    contact(6.317,-sill-.038,.76,.435);contact(5.926,-sill+.048,.321,.236);
    const bag=c.group(6.317,.784,-sill-.038,-.237);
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
    const memo=c.group(6.141,.964,-sill+.133,-.23);memo.rotation.x=-.18;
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
    const cards=c.group(5.926,.787,-sill+.048,.16);
    for(let i=0;i<6;i++)box(.142,.007,.113,i%2?paper:stud,0,.005+i*.007,0,{ry:rand()*.38,to:cards});
    const redraw=i=>{const e=cardTex.image;paint(e.getContext("2d"),e.width,e.height,i);cardTex.needsUpdate=true;};
    let read=!!stay.read,replied=!!stay.replied;
    if(read)redraw(replied?2:1);
    spot({id:"note",pick:[6.28,.97,-sill,.6,.52,.41],x:6.15,z:-bench,r:.92,n:L("가방의 쪽지 읽기","Read the note on the bag"),fn(){
      read=true;stay.read=true;redraw(replied?2:1);Rooms.setCam("bag");
      return replied?L("네가 쓴 쪽지가 맨 위에 놓여 있어요.","Your reply is on top."):
        L("“가끔은 쉬어 가도 괜찮아.” 답장을 남겨 볼까요?","“Take a break. You earned it.” Would you like to leave a reply?");
    }});
    book(4.074,-sill+.051,.09,2);
    spot({id:"reply",pick:[4.074,.83,-sill,.44,.18,.34],x:4.04,z:-bench,r:.79,n:L("응원 쪽지 남기기","Leave a note"),fn(){
      if(!read)return L("오른쪽 낡은 가방에 붙은 쪽지를 먼저 읽어 보세요.","First read the note on the bag to your right.");
      if(replied)return L("다음 사람이 읽을 수 있게 가방에 남겨 두었어요.","You left a note for the next reader.");
      replied=true;stay.replied=true;redraw(2);Rooms.setCam("bag");
      return L("“한 장씩, 천천히. 응원해!” 네 답장을 가방에 끼워 뒀어요.","“One page at a time. You've got this.” You tucked your reply into the bag.");
    }});
    c.host({key:"kwanjeong",role:"grad",top:"#425c65",x:-1.46,z:-Z+1.21,dir:.32,
      name:L("창가의 학생과 대화","Talk to the student"),
      lines:[L("오른쪽 창가에 누가 가방을 두고 갔어. 졸업한 선배라던데.","Someone left a bag by the windows on the right. I heard they already graduated."),
      L("시험 기간이면 거기에 쪽지가 하나씩 늘어나더라.","Every exam season, more notes turn up there.")]});
    solid(-1.63,-1.28,-Z+1.06,-Z+1.36);
  }
});
})();
