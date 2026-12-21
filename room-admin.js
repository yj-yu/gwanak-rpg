/* Building 60, public part of the first floor after the October 2026 opening.
   https://health.snu.ac.kr/일반공지/?mod=document&uid=5891 (attachment 1)
   https://www.snu.ac.kr/about/president/news?bbsidx=177272&md=v
   https://www.snunews.com/news/articleView.html?idxno=35688
   Main entrance at x=0, Commons entrance two bays to the left. The drawing
   is unscaled. Estimate a 7.2 m bay from the exterior span and twelve bays.
   Lounge furniture is one possible layout. Keep the game's ticket, stamp,
   campus walks and desk host together in the lobby, local to each visit.
   No document images, real reservations or changes to the player's save. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-admin"])return;
const K=window.PlayKit,{L}=K;
const pi=Math.PI,TAU=pi*2,sides=[-1,1],bay=7.2;
const left=-39.87,right=10.77,back=-11.614,front=4.08,lobby=6.68;
const entrance=-2*bay,axis=-4*bay,split=-1.5*bay;
Rooms.register("gw-admin",{
  dong:"60",floor:1,first:true,batch:true,icon:"🏛️",far:78,
  n:L("행정관 1층","Administration 1F"),
  sub:L("오른쪽에서 번호표를 뽑거나 왼쪽 라운지로 걸어가세요.","Take a ticket on the right or walk left to the lounge."),
  bounds:{x0:left,x1:right,z0:back,z1:lobby},h:5.85,
  spawn:{x:-1.494,z:2.802,cam:-.336,pitch:-.095},
  commonsSpawn:{x:entrance,z:1.67,cam:1.236,pitch:.069},
  cams:[
    {id:"desk",n:L("안내 데스크","Reception"),walk:"counter",yaw:.33,pitch:.27},
    {id:"ticket",n:L("번호표 발권기","Ticket kiosk"),walk:"ticket",yaw:0,pitch:.276},
    {id:"seats",n:L("창가 좌석","Window seats"),walk:"sofa",yaw:2.38,pitch:.135},
    {id:"lecture",n:L("렉처홀","Lecture hall"),walk:"screen",yaw:0,pitch:-.054},
    {id:"forum",n:L("회의실","Meeting room"),walk:"meeting",yaw:.117,pitch:.014},
    {id:"entry",n:L("커먼즈 출입구","Commons doors"),walk:"lounge",yaw:pi,pitch:-.065},
    {id:"guide",n:L("캠퍼스 산책","Campus walks"),walk:"guide",yaw:0,pitch:.02},
    {id:"gate",n:L("행정관 나가기","Leave the hall"),walk:"exit",yaw:pi,pitch:-.049}
  ],
  build(c){
    const {TH:T,scene,low,mat,box,cyl,panel,tex,solid,partition,spot,group}=c;
    const en=window.I18N?.lang==="en";
    const text=(ko,other)=>en?other:ko;
    const h=K.hour(),night=h<6||h>=19,dusk=!night&&(h>=17||h<8),wet=K.rain();
    let seed=6060;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const basic=(color,map=null,extra)=>new T.MeshBasicMaterial({color,map,toneMapped:false,...extra});
    const no={cast:false},cream=mat(0xf0eadc),trim=mat(0xd9b26a,.34,{metalness:.44});
    const bronze=mat(0x765830,.37,{metalness:.31}),navy=mat(0x142f49,.61),black=mat(0x24292c,.68);
    const slate=mat(0x485861),paper=mat(0xfff8e8),amber=basic(0xffdfa0),glow=basic(0xfff5d8);
    const walnut=mat(0x553725),oak=mat(0xb27a4c,.68),pearl=mat(0xc8b599,.48),bark=mat(0x82553a);
    const silver=mat(0x9a9996,.33),ash=mat(0xbca492),ginger=mat(0xbb7754);
    const windowpane=basic(0xc6e3ef,null,{transparent:true,opacity:.085,side:T.DoubleSide,depthWrite:false});
    const day=basic(night?0xffe4ba:0xfffbf3);
    const draw=(g,s,x,y,size,col,max,font="sans-serif",weight=600)=>{
      g.fillStyle=col;g.font=weight+" "+size+"px "+font;g.textAlign="center";g.fillText(s,x,y,max);
    };
    const W=right-left,D=lobby-back,shade=[];
    function foot(x,z,w,d,r=.36,amount=.22){
      shade.push([x,z,w,d,r,amount]);
    }
    function tint(g,w,h,p){
      const a=g.createLinearGradient(0,0,0,h);
      for(const [t,color] of p)a.addColorStop(t,color);
      g.fillStyle=a;g.fillRect(0,0,w,h);
    }
    const face=basic(0xffffff,tex(128,256,(g,w,h)=>{
      tint(g,w,h,[[0,"#c3b9ab"],[.09,"#fcf9ef"],[.56,"#ede9de"],[.88,"#e8e2d6"],[1,"#b4a996"]]);
      g.fillStyle="#8376683a";g.fillRect(0,h-6,w,1);
    }));
    const acoustic=basic(0xffffff,tex(128,288,(g,w,h)=>{
      tint(g,w,h,[[0,"#171b21"],[.18,"#303237"],[.66,"#262733"],[1,"#14181b"]]);
      g.fillStyle="#13141e7c";
      for(let i=0;i<w;i+=4)g.fillRect(i,0,1,h);
      g.fillStyle="#080d17";g.fillRect(0,0,1,h);
    }));
    // The daylight bands and contact shadows are fixed to the floor, not to
    // the camera. They cost one texture and no updates while walking.
    function floor(g,w,h){
      g.save();g.scale(w/W,h/D);g.translate(-left,-back);
      g.fillStyle="#b5aca0";g.fillRect(left,back,W,D);
      for(let j=0;j<23;j++)for(let i=0;i<58;i++){
        const x=left+i*.9,z=back+j*.9,v=198+Math.floor(rand()*8);
        g.fillStyle=x<split?"rgb("+v+","+(v-4)+","+(v-9)+")":"rgb("+v+","+(v-7)+","+(v-15)+")";
        g.fillRect(x,z,.892,.892);
      }
      g.lineWidth=.021;
      for(const r of [2.59,2.66,3.05,3.12]){
        g.strokeStyle=r>3?"#cca46a":"#796040";
        g.beginPath();g.arc(0,-2.2,r,0,TAU);g.stroke();
      }
      function shine(x,z,rx,rz,color){
        g.save();g.translate(x,z);g.scale(rx,rz);
        const a=g.createRadialGradient(0,0,0,0,0,1);
        a.addColorStop(0,color);a.addColorStop(1,"#fff7d300");
        g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore();
      }
      for(let j=0;j<7;j++){
        const x=axis+j*bay-bay;
        shine(x,1.8,5.96,2.87,night?"#fff2c241":"#fffbd5ba");
        if(j<4)shine(x,back+1.16,5.54,4.23,night?"#ffcf8046":"#fffdf5bf");
      }
      if(!night&&!wet){
        g.fillStyle="#fffeeec4";
        for(let j=0;j<32;j++){
          const x=left+j*1.58;
          g.beginPath();g.moveTo(x,front);g.lineTo(x+1.38,front);
          g.lineTo(x+2.49,front-2.44);g.lineTo(x+1.11,front-2.44);g.fill();
        }
      }
      for(let i=0;i<11500;i++){
        g.fillStyle=i%2?"#796a5418":"#fffdf036";g.fillRect(left+rand()*W,back+rand()*D,.039,.043);
      }
      for(const [x,z,w,d,r,k] of shade){
        g.fillStyle="rgba(40,28,21,"+(k/5)+")";
        for(let i=0;i<8;i++){
          const t=r*i*i/49;
          g.fillRect(x-w/2-t,z-d/2-t,w+t+t,d+t+t);
        }
      }
      g.restore();
    }
    const stone=tex(512,512,(g,w,h)=>{
      g.fillStyle="#d2c8b7";g.fillRect(0,0,w,h);
      for(let k=0;k<28;k++){
        let y=rand()*740-190;g.beginPath();g.moveTo(0,y);
        for(let x=0;x<=w;x+=4){y+=rand()*9-3.1;g.lineTo(x,y+Math.sin(x*.04+k)*7);}
        g.strokeStyle=k%3?"#fffef52e":"#826d5d20";g.lineWidth=rand()**3*5+.4;g.stroke();
      }
      const shade=g.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,"#64472955");shade.addColorStop(.1,"#ffefcf3b");shade.addColorStop(.86,"#00000000");
      shade.addColorStop(1,"#27160762");g.fillStyle=shade;g.fillRect(0,0,w,h);
    },3,1);
    const limestone=mat(0xfffdf5,.58,{map:stone});
    const sunlight=night?.73:wet?1.24:1.54;
    scene.add(new T.HemisphereLight(night?0xd4dafa:0xfff8ed,0xe2d7ca,sunlight));
    const sun=new T.DirectionalLight(dusk?0xffd49a:0xfff7e1,night?.39:wet?.95:1.65);
    sun.position.set(-9,7,3);scene.add(sun);
    const fill=new T.DirectionalLight(0xffead2,night?1.03:.82);fill.position.set(1,5,5);scene.add(fill);
    const halo=new T.PointLight(0xffdc9d,night?13:8,8,2);halo.position.set(0,3.26,-2.2);scene.add(halo);
    // Interior of the reception and its high ceiling. Furniture and
    // the ticket machine are the visitor game, separate from the Commons.
    const rear=-3.585,roof=5.85;
    const wall=(a,b,z,m=face,t=roof)=>{
      box(b-a,t,.181,m,(a+b)/2,t/2,z,no);
      foot((a+b)/2,z,b-a,.192,.44,.254);
      partition(a,b,z-.09,z+.09);
    };
    const divider=(x,a,b,m=face,t=roof)=>{
      box(.184,t,b-a,m,x,t/2,(a+b)/2,no);
      foot(x,(a+b)/2,.205,b-a,.44,.24);
      partition(x-.092,x+.092,a,b);
    };
    // Keep the offices and the upstairs circulation outside the visit.
    solid(split,right,back,rear-.02);
    wall(split,4.855,rear,limestone);
    wall(4.855,right,rear,face);
    divider(right-.082,rear,front);
    box(right-split,.081,front-rear,cream,(split+right)/2,roof+.041,(front+rear)/2,no);
    for(const s of sides){
      for(let j=0;j<21;j++){
        const x=s*(3.38+.331*j);
        box(.149,.251,front-rear,oak,x,roof-.139,.253,no);
        if(j%6===0)box(.073,.025,front-rear,glow,x,roof-.264,.253,no);
      }
      box(.17,.42,7.72,cream,s*3.03,5.639,.258,no);
      for(let j=0;j<4;j++){
        const z=-2.433+j*1.82;
        box(.43,.055,.43,bronze,s*2.47,5.798,z,no);
        box(.363,.062,.363,glow,s*2.47,5.783,z,no);
      }
    }
    // Bronze lift and twin jambs beside the lobby.
    for(const x of [6.354,9.191]){
      box(2.356,3.021,.172,navy,x,1.513,-3.422,no);
      for(const d of sides)box(.942,2.736,.062,silver,x+d*.494,1.387,-3.302,no);
      box(.445,.083,.042,amber,x,2.887,-3.315,no);
      partition(x-1.237,x+1.237,rear,-3.254);
    }
    // Four column lines on the way from the lobby into the lounge.
    function pillar(x,z){
      box(.743,3.612,.765,face,x,1.807,z,no);
      box(.779,.086,.792,ash,x,.043,z,no);
      box(.808,.075,.818,cream,x,3.54,z,no);
      partition(x-.39,x+.39,z-.396,z+.396);
      foot(x,z,.81,.81,.59,.331);
    }
    for(const x of [-4.5*bay,-3.5*bay,-2.5*bay,split]){
      pillar(x,-1.217);pillar(x,rear);
    }
    // Sightline from the visitor desk and the long window facing the lawn.
    const lawn=tex(1024,512,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h*.63);
      sky.addColorStop(0,night?"#12223d":wet?"#8396a4":dusk?"#7f98be":"#7eb7da");
      sky.addColorStop(1,night?"#5d708a":dusk?"#ffbc76":"#fff4cf");g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let k=0;k<3;k++){
        g.fillStyle=(night?["#323e55","#24344d","#192d3f"]:["#7f9ca6","#648682","#456958"])[k];
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<w+4;x+=3)g.lineTo(x,166+36*k+22*Math.sin(x*.017+k*3)+19*Math.cos(x*.026-k)-rand()*7);
        g.lineTo(w,h);g.fill();
      }
      for(const x of [61,451,736]){
        g.fillStyle=night?"#334250":"#ddd5c3";g.fillRect(x,218,213,108);
        for(let j=0;j<4;j++)for(let k=0;k<11;k++){
          g.fillStyle=night?(rand()<.35?"#ffcf77":"#182b48"):(rand()<.3?"#7e939e":"#4e6c7b");
          g.fillRect(x+6+k*18,225+j*22,16,15);
        }
      }
      g.fillStyle=night?"#202e2a":"#889d4e";g.fillRect(0,312,w,200);
      for(let i=0;i<4100;i++){
        g.fillStyle=i%2?"#fff99721":"#142f271f";g.fillRect(rand()*w,312+rand()*200,rand()*17,1);
      }
      g.fillStyle=night?"#454851":"#e2d6bd";g.fillRect(0,348,w,14);g.fillRect(0,456,w,38);
      // Leave breaks between tree crowns so that the ridge and the lawn
      // remain visible from seated height. Clear the paths at either end.
      const season=K.season(),autumn=season==="autumn",winter=season==="winter";
      for(const [x,b,r] of [[15,332,47],[87,328,26],[140,339,58],[192,329,39],
        [298,343,55],[438,328,37],[488,335,71],[616,321,28],[752,339,53],[812,321,34],[961,343,62]]){
        g.fillStyle="#28312454";g.beginPath();g.ellipse(x-15,b,r*.9,4,0,0,TAU);g.fill();
        const H=1.72*r;
        g.fillStyle="#50412c";g.fillRect(x-2,b-H,4,H);
        for(let i=0;i<13;i++){
          const s=(i%2?1:-1)*(.3+rand()*.6);
          g.strokeStyle="#50392ce0";g.lineWidth=1.11;g.beginPath();
          g.moveTo(x,b-H*(.38+rand()*.2));
          g.quadraticCurveTo(x+7*s,b-1.33*r,x+r*s,b-H-rand()*r*.51);g.stroke();
        }
        if(winter&&x%4!==0)continue;
        for(let i=0;i<362;i++){
          const a=rand()*TAU,t=Math.sqrt(rand()),dx=Math.sin(a)*t,dz=Math.cos(a)*t;
          const hue=autumn?16+rand()*26+(r%3)*7:winter?149:74+rand()*27+(x%9)*2;
          const l=(night?9:winter?27:37)-16*dz-7*dx+rand()*9;
          g.fillStyle="hsl("+hue+","+((autumn?51:29)+rand()*12)+"%,"+l+"%)";
          g.beginPath();g.arc(x+r*dx,b-H+dz*r*.91,1+rand()*5,0,TAU);g.fill();
        }
      }
      g.fillStyle=night?"#a7a087":"#ede2cd";
      for(const x of [245,652]){
        g.beginPath();g.moveTo(x-4,344);g.lineTo(x+4,344);g.lineTo(x+84,463);g.lineTo(x+30,463);g.fill();
      }
      g.fillStyle=night?"#12163280":"#ffefc62e";g.fillRect(0,0,w,h);
    });
    const vista=basic(0xffffff,lawn);
    const hills=basic(night?0x858c9c:0xfffcf1,lawn);
    // Two layers behind the glazing. The outside jambs and stone columns
    // shift in relation to the lawn as the player walks along the windows.
    for(const [x,w,m] of [[-30.25,31.5,vista],[-.01,29.02,hills],[24.7,20.46,vista]]){
      panel(w,10.66,m,x,2.94,13.17,{ry:pi});
    }
    for(const end of [left-3,right+6])panel(12.65,9.75,hills,end,2.5,8.711,{ry:end<left?pi/2:-pi/2});
    box(62.4,.12,11.452,ash,-13.3,-.074,8.924,no);
    for(const z of [9.51,10.452,11.648])box(62.4,.008,.027,cream,-13.3,-.009,z,no);
    for(let i=-5;i<=3;i++){
      const x=(i-.5)*bay;
      box(.768,7.62,.796,slate,x,3.799,6.308,no);
      for(const j of [-1,1])box(.16,7.62,.866,black,x+j*.295,3.799,6.308,no);
    }
    // Projecting piers and the low shrubs between the two entrances.
    // The shadow line and stair face are under the eye, behind the panes.
    const boxwood=mat(night?0x1b3121:0x40572f);
    for(const [x,w] of [[-32.62,14.9],[-8.358,4.85],[8.749,6.51]]){
      box(w,.311,1.043,slate,x,-.108,10.426,no);
      box(w+.04,.048,1.126,limestone,x,.076,10.426,no);
      const count=Math.round(w/.76);
      for(let i=0;i<count;i++){
        const h=.321+rand()*.199;
        const shrub=cyl(.32,.49,h,boxwood,x-w*.5+(i+.5)*w/count,.103+h*.5,10.425,{seg:7,cast:false});
        shrub.scale.x*=1.35;
      }
    }
    // Signs have a shared background. The caption and English line are
    // burned into a small card, independent of the visitor's clock.
    function plate(x,y,z,ry,w,title,sub,ink=0x282e32){
      const sign=basic(0xffffff,tex(384,106,(g,W,H)=>{
        g.fillStyle="#"+ink.toString(16).padStart(6,"0");g.fillRect(0,0,W,H);
        draw(g,title,W/2,56,43,"#fffdf2",W-25);
        draw(g,sub,W/2,90,21,"#c6d5cf",W-23);
      }));
      box(w+.046,.518,.079,bronze,x,y,z,{ry,cast:false});
      panel(w,.483,sign,x+.042*Math.sin(ry),y,z+.042*Math.cos(ry),{ry});
    }
    for(const [xa,xb] of [[left,-16.167],[-12.643,-3.382],[3.499,right]]){
      const span=xb-xa,mid=(xa+xb)/2,n=Math.round(span/1.442);
      box(span,.121,.217,black,mid,.061,front,no);
      box(span,2.418,.224,limestone,mid,4.321,front,no);
      for(let i=0;i<=n;i++)box(.045,3.112,.155,bronze,xa+span*i/n,1.56,front,no);
      box(span,.041,.137,bronze,mid,2.715,front,no);
      box(span,.054,.12,black,mid,3.103,front,no);
      panel(span,2.984,windowpane,mid,1.606,front,{ry:pi});
      for(const a of [1.126,1.193])box(span,.013,.012,paper,mid,a,front-.013,no);
      partition(xa,xb,front-.073,front+.105);
    }
    function vestibule(x,w,z,id,title,caption){
      const d=z-front,mid=front+d/2;
      box(w,.152,d+.23,black,x,2.784,mid,no);
      box(w-.11,.041,d-.14,cream,x,2.704,mid,no);
      box(w*.36,.059,.113,day,x,2.692,mid,no);
      box(w,2.461,.181,face,x,4.082,front,no);
      for(const a of sides){
        const X=x+w*a/2;
        for(const Z of [front,z])box(.107,2.844,.118,bronze,X,1.43,Z,no);
        partition(X-.055,X+.055,front,z+.056);
        panel(d,2.66,windowpane,X,1.35,mid,{ry:-a*pi/2});
        for(const Y of [.064,2.663])box(.102,.114,d,black,X,Y,mid,no);
        box(.058,2.669,.096,black,x+a*.905,1.334,z,no);
        box(.049,2.657,.094,bronze,x+a*.027,1.332,z,no);
        box(.038,.722,.046,trim,x+a*.207,1.126,z-.128,no);
        if(w>4)box(.052,2.648,.105,bronze,x+a*1.913,1.331,z,no);
      }
      for(const y of [.072,2.51,2.654])box(w,.092,.103,black,x,y,z,no);
      for(const y of [1.207,1.26])box(w,.024,.014,cream,x,y,z-.023,no);
      box(w-.09,.023,d-.09,slate,x,.018,mid,no);
      panel(w,2.552,windowpane,x,1.331,z,{ry:pi});
      plate(x,2.386,z-.087,pi,id==="exit"?1.871:2.166,title,caption);
      partition(x-w/2,x+w/2,z-.063,lobby+.021);
      spot({id,x,z:z-2.169,r:id==="exit"?1.72:1.201,pick:[x,1.386,z-.094,w-.17,2.73,.17],
        n:L("행정관 나가기","Leave the hall"),fn(){Rooms.close(false,id);return false;}});
    }
    vestibule(0,6.88,6.55,"exit",L("주출입구 1","Entrance 1"),"ADMINISTRATION");
    vestibule(entrance,3.54,6.101,"lounge",L("주출입구 2","Entrance 2"),"SNU COMMONS");
    for(let i=-13;i<=13;i++){
      box(.257,5.81,.25,i%3===0?oak:bark,i*.281,2.919,-3.271,no);
      box(.032,5.8,.048,walnut,i*.281-.092,2.918,-3.133,no);
    }
    for(const s of sides)box(.055,5.72,.09,amber,s*3.847,2.92,-3.145,no);
    box(6.22,2.03,.216,navy,0,2.42,-2.937,no);
    const title=tex(1024,320,(g,w,h)=>{
      const bg=g.createLinearGradient(0,0,w,h);
      bg.addColorStop(0,"#09233c");bg.addColorStop(.42,"#173c56");bg.addColorStop(1,"#092138");
      g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle="#d1ae73";g.lineWidth=3;g.strokeRect(8,8,w-16,h-16);
      g.fillStyle="#d5b071";g.fillRect(259,48,2,222);
      draw(g,"60",132,192,143,"#edca89",210,"serif");
      draw(g,"B U I L D I N G",132,249,19,"#ffeecc",205);
      draw(g,"S E O U L   N A T I O N A L   U N I V E R S I T Y",632,87,21,"#f1dcb8",658);
      draw(g,text(L("서울대학교 행정관","Administration Hall"),"Administration Hall"),632,194,79,"#fff8e4",692);
      draw(g,"I N F O R M A T I O N     /     1 F",632,259,25,"#e1c28a",597);
    });
    panel(6.142,1.94,basic(0xffffff,title),0,2.42,-2.814);
    for(const y of [1.385,3.455])box(6.25,.049,.28,trim,0,y,-2.929,no);
    // Brass-rimmed clock driven by the campus clock, not wall time.
    const dial=tex(256,256,(g,w,h)=>{
      g.fillStyle="#f8f0d6";g.fillRect(0,0,w,h);
      for(let k=0;k<60;k++){
        g.save();g.translate(128,128);g.rotate(k*TAU/60);g.fillStyle=k%5?"#9b967c":"#172b40";
        const a=k%5?1.1:3.4;g.fillRect(-a,-119,a*2,k%5?7:19);g.restore();
      }
      draw(g,"S N U",128,86,17,"#86653e",88,"serif");
    });
    const cy=4.472;
    cyl(.747,.747,.087,trim,0,cy,-2.980,{rx:pi/2,seg:56,cast:false});
    c.add(new T.Mesh(new T.CircleGeometry(.683,56),basic(0xffffff,dial)),0,cy,-2.921,no);
    const hands=[.306,.51].map((len,i)=>{
      const pivot=group(0,cy,-2.887+i*.025);pivot.userData.live=true;
      box(i?.034:.054,len,.021,navy,0,len*.41,0,{to:pivot,cast:false});return pivot;
    });
    cyl(.046,.046,.05,bronze,0,cy,-2.820,{rx:pi/2,cast:false});
    let last=-1;
    function syncClock(){
      const minute=Math.floor(K.hour()*60);if(minute===last)return;last=minute;
      hands[0].rotation.z=-TAU*minute/720;hands[1].rotation.z=-TAU*minute/60;
    }
    syncClock();c.anim(syncClock);
    // Open-backed annular service desk. Capped sectors leave the host standing inside.
    const dz=-2.2;
    function arc(r,inside,height,y,m){
      const a=-.18*pi,b=1.18*pi;
      const shape=new T.Shape();shape.absarc(0,0,r,a,b,false);
      shape.absarc(0,0,inside,b,a,true);shape.closePath();
      const mesh=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:height,curveSegments:low?24:42,bevelEnabled:false}),m);
      c.add(mesh,0,y+height,dz,{rx:pi/2,cast:false});
    }
    arc(1.885,1.43,.168,.007,bronze);arc(1.92,1.435,.772,.16,walnut);
    arc(1.976,1.349,.058,.906,amber);arc(2.043,1.29,.102,.954,cream);
    for(let i=0;i<101;i++){
      const a=pi*(-.18+i*1.36/100);
      box(.059,.704,.076,i%3?oak:bark,1.925*Math.cos(a),.537,dz+1.925*Math.sin(a),{ry:pi/2-a,cast:false});
    }
    for(let i=-4;i<=4;i++){
      const x=i*.448,D=Math.sqrt(2.066**2-Math.max(0,Math.abs(x)-.224)**2);
      solid(x-.226,x+.226,dz-Math.min(1.18,D),dz+D);
    }
    const info=tex(512,128,(g,w,h)=>{
      g.fillStyle="#102e40";g.fillRect(0,0,w,h);
      draw(g,text(L("방문 안내","Visitors"),"Visitors"),w/2,84,63,"#ffe2a9",440);
    });
    box(1.314,.335,.086,trim,0,.538,-.187,no);
    panel(1.29,.306,basic(0xffffff,info),0,.538,-.14);
    const torus=new T.TorusGeometry(1,.022,8,low?48:80);
    for(const [r,y] of [[2.01,4.194],[1.557,3.992]]){
      for(const [m,dy] of [[trim,.062],[glow,0]]){
        const o=new T.Mesh(torus,m);o.scale.set(r,r,1);
        c.add(o,0,y+dy,dz,{rx:pi/2,cast:false});
      }
      for(let i=0;i<4;i++){
        const a=pi/4+i*pi/2;box(.014,5.85-y,.014,black,r*Math.cos(a),(5.85+y)/2,dz+r*Math.sin(a),no);
      }
    }
    // Wait number and kiosk are deliberately tied to this visit only.
    let state=0;
    function display(g,w,h){
      g.fillStyle="#071c2b";g.fillRect(0,0,w,h);
      const label=state===2?L("안내 완료","VISIT COMPLETE"):L("호출 번호","NOW SERVING");
      draw(g,text(label,state===2?"VISIT COMPLETE":"NOW SERVING"),w/2,h*.256,41,"#cae5f4",w-32);
      draw(g,state===2?"SNU":state?"A060":"A059",w/2,h*.824,126,state===2?"#a0e4cf":"#ffca68",w-40,"monospace",700);
    }
    const num=tex(512,236,display),monitor=basic(0xffffff,num);
    const deskX=-.87;
    box(.32,.034,.237,black,deskX,1.07,-.875,no);
    box(.084,.25,.066,slate,deskX,1.2,-.876,no);
    box(.861,.429,.055,black,deskX,1.44,-.87,no);
    panel(.804,.37,monitor,deskX,1.44,-.838);
    for(let j=0;j<4;j++)box(.27,.019,.204,j%2?navy:paper,.804,1.07+j*.019,-.694,{ry:.24+j*.056,cast:false});
    box(.146,.167,.044,navy,.414,1.147,-.509,no);
    for(const x of [.37,.41,.45])box(.01,.143,.011,trim,x,1.261,-.507,no);
    c.host({key:"admin-reception",role:"admin",top:"#364664",x:-.043,z:-1.566,dir:.03,tx:-1.143,tz:.271,
      name:L("안내 직원과 대화","Talk to the receptionist"),
      lines:[L("오른쪽 발권기에서 번호표를 뽑고 데스크 가운데로 오세요.","Take a ticket on the right and come to the middle of the desk."),
        L("총장잔디에서 쉬다가 중앙도서관 쪽으로 올라가면 아크로폴리스 광장이 나와요.","After a rest on the lawn, walk toward the Central Library to find Acropolis Square.")]});
    const dx=2.98;
    box(.627,.067,.52,black,dx,.036,.48);
    box(.368,1.07,.324,navy,dx,.591,.48);
    box(.391,.037,.351,trim,dx,1.027,.48);
    box(.54,.516,.232,cream,dx,1.317,.48);
    box(.431,.127,.064,black,dx,1.516,.595,no);
    panel(.401,.115,monitor,dx,1.516,.629);
    const kiosk=tex(512,256,(g,w,h)=>{
      g.fillStyle="#143650";g.fillRect(0,0,w,h);
      g.fillStyle="#75d6c5";g.fillRect(24,24,464,151);
      draw(g,text(L("번호표 뽑기","Get ticket"),"Get ticket"),256,128,72,"#102e38",412);
      draw(g,"S N U    /    6 0",256,226,31,"#ffe1a2",411);
    });
    panel(.452,.23,basic(0xffffff,kiosk),dx,1.309,.598);
    box(.323,.034,.041,black,dx,1.14,.605,no);
    const ticket=group(dx,1.128,.626);ticket.userData.live=true;ticket.visible=false;
    const stub=tex(256,192,(g,w,h)=>{
      g.fillStyle="#fff9dc";g.fillRect(0,0,w,h);draw(g,"A060",128,106,74,"#112731",228,"monospace");
      for(let i=22;i<234;i+=5){g.fillStyle="#112731";g.fillRect(i,137,1+rand()*3,28);}
    });
    panel(.155,.11,basic(0xffffff,stub),0,-.043,.034,{to:ticket,rx:-.59});
    solid(2.673,3.293,.212,.748);
    let handed=0;
    c.anim((t,dt)=>{if(ticket.visible&&handed<1){handed=Math.min(1,handed+dt*2.41);ticket.scale.y=Math.max(.02,handed);}});
    spot({id:"ticket",x:dx,z:1.568,r:.883,pick:[dx,1.012,.49,.716,1.96,.65],n:L("방문 번호표 뽑기","Take a visitor ticket"),fn(){
      if(state===2)return L("이미 방문 도장을 받았어요.","You already received a visitor stamp.");
      if(state===1)return L("A060번, 가운데 안내 데스크로 와 주세요.","A060, please come to the centre desk.");
      state=1;ticket.visible=true;display(num.image.getContext("2d"),512,236);num.needsUpdate=true;
      return L("A060번이 나왔어요. 원형 데스크에서 방문 도장을 받아 보세요.","Your number is A060. Get your visitor stamp at the round desk.");
    }});
    const pass=group(.637,1.058,-.473,.132);pass.visible=false;pass.userData.live=true;
    const badge=tex(256,156,(g,w,h)=>{
      g.fillStyle="#fff2cd";g.fillRect(0,0,w,h);g.strokeStyle="#a73122";g.lineWidth=5;
      g.beginPath();g.arc(171,78,66,0,TAU);g.stroke();
      draw(g,"SNU",171,94,47,"#a73122",106,"serif");draw(g,"60",51,98,55,"#102839",85);
    });
    panel(.205,.127,basic(0xffffff,badge),0,.004,0,{to:pass,rx:-pi/2});
    spot({id:"counter",x:.187,z:.568,r:.843,pick:[.314,.555,-.317,1.219,1.187,.639],n:L("방문 도장 받기","Get a visitor stamp"),fn(){
      if(state===0)return L("오른쪽 발권기에서 먼저 번호표를 뽑아 주세요.","Please get a ticket from the kiosk on the right.");
      if(state===2)return L("60동 방문 도장이 찍힌 카드예요.","Your card bears the Building 60 stamp.");
      state=2;ticket.visible=false;pass.visible=true;display(num.image.getContext("2d"),512,236);num.needsUpdate=true;
      return L("방문 카드에 도장을 찍었어요. 오른쪽 안내판에서 다음 산책길을 골라 보세요.","Your card is stamped. Check the board on the right for a campus walk.");
    }});
    foot(0,-1.675,3.565,2.772,.72,.43);
    foot(2.98,.48,.65,.55,.36,.292);
    partition(-3.86,3.86,rear,-3.098);
    // A visitor can browse three printed walk suggestions without starting a quest.
    const places=[
      [L("총장잔디","Lawn"),"Lawn",L("행정관 앞 잔디밭에서 잠깐 쉬어 가세요.","Take a breather on the lawn in front of the building.")],
      [L("아크로폴리스","Acropolis"),"Acropolis",L("중앙도서관과 학생회관 사이의 계단 광장을 찾아보세요.","Look for the stepped plaza between the Central Library and the Student Center.")],
      [L("자하연","Jahayeon"),"Jahayeon",L("연못에 비친 나무를 보려면 자하연으로 걸어가세요.","Walk to Jahayeon to see trees reflected in the pond.")]
    ];
    let selected=0;
    function routes(g,w,h){
      g.fillStyle="#152c42";g.fillRect(0,0,w,h);
      draw(g,text(L("캠퍼스 산책","Campus walks"),"Campus walks"),w/2,112,57,"#fff0d4",455);
      g.fillStyle="#c69750";g.fillRect(38,157,w-76,3);
      for(let i=0;i<3;i++){
        const y=232+i*149;
        g.fillStyle=i===selected?"#f0ce8b":"#284660";g.fillRect(32,y-29,w-64,118);
        const color=i===selected?"#183453":"#f4ece1";
        draw(g,"0"+(i+1),94,y+48,46,color,88,"serif");
        draw(g,text(places[i][0],places[i][1]),309,y+44,39,color,291);
      }
      draw(g,"S N U   /   G W A N A K",w/2,697,24,"#e2c699",441);
    }
    const routeTex=tex(512,768,routes);
    box(1.473,2.63,.148,navy,5.42,1.355,-1.976,no);
    box(1.73,.101,.646,bronze,5.42,.06,-1.976,no);
    box(1.372,1.996,.019,trim,5.42,1.53,-1.896,no);
    panel(1.295,1.9,basic(0xffffff,routeTex),5.42,1.53,-1.88);
    solid(4.55,6.29,-2.308,-1.649);foot(5.42,-1.96,1.75,.683);
    spot({id:"guide",x:5.42,z:-.344,r:1.04,pick:[5.42,1.354,-1.966,1.486,2.724,.282],n:L("다음 산책길 보기","Browse campus walks"),fn(){
      selected=(selected+1)%places.length;routes(routeTex.image.getContext("2d"),512,768);routeTex.needsUpdate=true;
      return places[selected][2];
    }});
    // Commons. The former counter wing opens toward the lecture hall
    // between four rows of piers. Two clear lanes flank the seating.
    const edge=-2.5*bay,limit=-37.198,soffit=3.373;
    const surround=mat(0x393839,.65),steel=mat(0x777775,.39);
    const arch=basic(0xffffff,tex(128,128,(g,w,h)=>{
      tint(g,w,h,[[0,"#bbb9b4"],[.14,"#eeece5"],[.61,"#f6f5ef"],[1,"#cac6bc"]]);
      g.fillStyle="#b0ada450";g.fillRect(0,h-16,w,1);
    }));
    const coffers=basic(0xffffff,tex(128,128,(g,w,h)=>{
      const a=g.createLinearGradient(0,0,w,0);
      for(const [p,k] of [[0,"#efd5b7"],[.06,"#fff5e5"],[.23,"#ebdfce"],[.61,"#e5d7c9"],[.97,"#faecd7"],[1,"#d8b594"]]){
        a.addColorStop(p,k);
      }
      g.fillStyle=a;g.fillRect(0,0,w,h);
      g.fillStyle="#463c3312";
      for(let j=0;j<h;j+=2)g.fillRect(0,j,w,1);
    }));
    const plain=basic(night?0xb8aa9a:0xdcd7ce);
    panel(split-left,front-back,plain,(left+split)/2,soffit,(front+back)/2,{rx:pi/2});
    box(.175,roof-soffit+.044,front-rear,face,split,(roof+soffit)/2,(front+rear)/2,no);
    // Back of the meeting room and the service core stay closed.
    solid(edge,split,back,rear);
    divider(edge,back,-4.202,face,soffit);
    wall(edge,split,-9.121,face,soffit);
    divider(split,-9.186,-3.811,face,soffit);
    // A screen of clear panes looks into the small meeting room.
    // Leave its chairs out of the public path.
    const meeting=-14.4;
    for(const a of sides)box(.286,3.021,.225,oak,meeting+a*3.114,1.51,-3.955,no);
    panel(6.273,2.907,windowpane,meeting,1.579,-3.943);
    box(6.25,.116,.169,steel,meeting,.06,-3.94,no);
    for(const y of [1.019,1.067])box(6.267,.018,.034,cream,meeting,y,-3.932,no);
    box(6.382,.421,.15,face,meeting,3.146,-3.964,no);
    box(3.635,1.351,.064,silver,meeting,1.65,-9.002,no);
    box(3.548,1.282,.048,paper,meeting,1.653,-8.963,no);
    for(const z of [-5.131,-7.763])box(5.224,.057,.166,day,meeting,3.265,z,no);
    for(const x of [meeting-1.28,meeting+1.28]){
      box(.14,.707,1.145,ash,x,.353,-6.547,no);
    }
    box(4.077,.062,1.316,oak,meeting,.722,-6.547,no);
    foot(meeting,-6.547,4.141,1.514);
    for(const a of sides){
      for(let i=-2;i<=2;i++){
        chair(meeting+i*.788,-6.547+a*1.08,a===1?0:pi,cream);
      }
      chair(meeting+a*2.458,-6.547,a*pi/2,cream);
    }
    for(let j=0;j<=4;j++)box(.057,2.894,.062,steel,meeting+(j-2)*1.488,1.476,-3.827,no);
    plate(meeting,2.759,-3.757,0,1.87,L("공유 회의실","Meeting room"),"SNU COMMONS");
    spot({id:"meeting",x:meeting+.486,z:-.495,r:1.062,pick:[meeting,1.512,-3.788,5.925,2.81,.302],
      n:L("회의실 안내","Meeting room"),fn(){
        return L("소규모 회의와 토론을 위한 12인실이에요.","A room for discussions and meetings of up to 12 people.");
      }});
    // Clear sides and a window bay at the end of the lounge.
    divider(left+.081,back,front,face,soffit);
    divider(limit,-4.111,-1.051,face,soffit);
    wall(left,limit,-4.106,face,soffit);
    solid(left,limit,-4.11,front);
    divider(limit,-1.051,front,face,soffit);
    // Folded wall leaves reveal the full opening in front of the screen.
    for(const a of sides){
      const x=axis+a*9.53;
      for(let i=-2;i<=2;i++)box(.133,2.963,1.092,arch,x+i*.14,1.487,-4.448,no);
      box(.774,.067,1.596,steel,x,3.031,-4.322,no);
      partition(x-.359,x+.359,-5.038,-3.901);
      foot(x,-4.46,.844,1.103);
    }
    box(18.265,.039,.123,silver,axis,3.176,-4.146,no);
    box(18.321,.181,.816,face,axis,3.29,-4.155,no);
    // The library side of the hall. Distant shade, Acropolis steps and
    // granite posts live outside the standing area, behind glass.
    panel(36.3,9.582,hills,axis,3.04,back-7.609);
    for(let i=0;i<8;i++){
      box(33,.145,.581,i%2?limestone:ash,axis,.085+i*.141,back-3.26-i*.568,no);
    }
    box(32.48,.106,3.983,cream,axis,-.06,back-1.402,no);
    for(const x of [axis-7.21,axis-2.46,axis+2.46,axis+7.21]){
      box(.783,6.28,.772,slate,x,3.135,back-1.536,no);
    }
    for(const a of sides){
      const x=axis+a*8.385;
      panel(4.803,3.213,windowpane,x,1.637,back+.1);
      box(4.826,.198,.242,cream,x,.1,back+.117,no);
      for(let j=-2;j<=2;j++)box(.071,3.285,.143,black,x+j*1.192,1.674,back+.147,no);
      box(4.789,.343,.287,face,x,3.083,back+.181,no);
      for(const j of [.77,.837])box(4.711,.024,.027,cream,x,j,back+.14,no);
      box(4.656,.028,.178,day,x,2.888,back+.132,no);
    }
    wall(axis-6.094,axis+6.094,back+.071,face,soffit);
    box(11.329,3.122,.161,acoustic,axis,1.565,back+.192,no);
    for(let i=-3;i<=3;i++){
      if(!i)continue;
      const x=axis+(i<0?-1:1)*(3.878+(Math.abs(i)-1)*.596);
      for(let j=0;j<18;j++){
        box(.036,2.912,.039,surround,x-.273+j*.032,1.513,back+.319,no);
      }
    }
    // Low platform, side wings and folded bleachers, as at the opening.
    box(6.527,.227,1.799,oak,axis,.114,back+1.138,no);
    box(6.577,.026,1.867,ash,axis,.239,back+1.14,no);
    solid(axis-3.313,axis+3.313,back,back+2.091);foot(axis,back+1.15,6.668,1.972);
    for(const a of sides){
      const x=axis+a*10.427;
      box(.824,2.619,6.588,acoustic,x,1.31,-7.93,no);
      for(let j=0;j<5;j++){
        const y=.179+j*.297;
        box(.766,.245,5.746,slate,x-a*(.458-j*.035),y,-7.775,no);
        box(.768,.037,5.746,black,x-a*(.454-j*.035),y+.132,-7.775,no);
      }
      for(const b of sides)box(.836,1.76,.126,black,x-a*.143,.88,-7.781+b*2.903,no);
      box(.907,.707,6.627,face,x,2.967,-7.894,no);
      for(const j of [-1,0,1]){
        cyl(.134,.133,.09,steel,x-a*.45,2.876,-7.73+1.616*j,{rz:pi/2,seg:16,cast:false});
        cyl(.097,.096,.106,black,x-a*.461,2.876,-7.73+1.616*j,{rz:pi/2,seg:16,cast:false});
      }
      partition(x-.841,x+.841,-11.348,-4.557);
      foot(x,-7.902,1.886,6.702,.411,.293);
    }
    // Indirect strips spanning the lecture space, and the low lounge ceiling.
    for(let i=0;i<5;i++){
      const z=back+.902+i*1.465;
      panel(19.577,1.435,coffers,axis,3.33,z,{rx:pi/2});
      box(19.514,.211,.151,cream,axis,3.274,z+.71,no);
      box(19.497,.065,.021,glow,axis,3.298,z+.628,no);
    }
    for(let i=0;i<8;i++){
      const x=split-1.976-i*3.559;
      for(let j=-2;j<=2;j++){
        const z=.257+j*1.4;
        box(3.546,.058,1.393,arch,x,3.337,z,no);
        if(!(i%2)&&!(j%2))cyl(.062,.062,.014,day,x,3.301,z,{seg:10,cast:false});
      }
      for(const z of [-.977,3.513])box(3.484,.046,.097,glow,x,3.286,z,no);
    }
    // The lounge is set up for small groups. This is one arrangement,
    // not a claim that every chair is fixed to the floor.
    function chair(x,z,ry,m){
      const seat=group(x,0,z,ry);
      const part={to:seat,cast:false};
      const base=cyl(.253,.253,.064,m,0,.45,0,{...part,seg:12});
      base.scale.z*=.908;
      for(const s of sides){
        for(const d of sides)box(.019,.416,.019,silver,s*.176,.222,d*.151,part);
        box(.016,.274,.016,silver,s*.146,.572,.196,part);
      }
      const backrest=cyl(.201,.201,.042,m,0,.734,.219,{...part,rx:-pi/2+.083,seg:12});
      backrest.scale.z*=.713;
      foot(x,z,.393,.374,.318,.244);
    }
    function circle(x,z,a,cushion,withBook){
      cyl(.424,.424,.037,paper,x,.732,z,{seg:24,cast:false});
      cyl(.046,.046,.708,silver,x,.355,z,{seg:8,cast:false});
      cyl(.286,.286,.025,ash,x,.028,z,{seg:12,cast:false});
      for(let i=0;i<3;i++){
        const ry=a+i*TAU/3;
        chair(x+.749*Math.sin(ry),z+.749*Math.cos(ry),ry,i===0?cushion:cream);
      }
      if(withBook){
        box(.264,.022,.191,ginger,x+.065,.766,z-.032,{ry:.294,cast:false});
        box(.252,.019,.183,paper,x+.065,.772,z-.032,{ry:.294,cast:false});
        box(.264,.003,.193,navy,x+.065,.784,z-.032,{ry:.294,cast:false});
      }
      solid(x-.926,x+.926,z-.935,z+.935);
      foot(x,z,1.358,1.359,.496,.18);
    }
    const linen=mat(0xcdbdb3),felt=mat(0xb4a392);
    function sofa(x,z,ry,size){
      const g=group(x,0,z,ry);
      const width=size*.771+.148,part={to:g,cast:false};
      box(width,.219,.812,linen,0,.253,0,part);
      for(const d of sides){
        for(const k of sides)box(.051,.159,.048,steel,d*(width/2-.144),.086,k*.297,part);
        box(.128,.454,.781,cream,d*(width/2-.047),.45,0,part);
      }
      for(let j=0;j<size;j++){
        const p=(j-(size-1)/2)*.771;
        box(.751,.138,.606,paper,p,.406,-.075,part);
        box(.75,.528,.167,cream,p,.612,.302,{...part,rx:.162});
        if(j!==1){
          const o=box(.365,.301,.131,j?felt:ginger,p,.616,.144,part);
          o.rotation.set(.321,.323,-.062);
        }
      }
      foot(x,z,width,.866,.446,.272);
      solid(x-width/2-.039,x+width/2+.039,z-.453,z+.453);
    }
    for(const [x,ry] of [[-35.195,.176],[-31.619,-.266],[-24.217,.449],[-20.418,.057]]){
      circle(x,2.562,ry,felt,x<-27);
    }
    sofa(-28.179,3.33,0,3);
    box(1.248,.102,.547,cream,-28.179,.405,2.127,no);
    box(1.107,.368,.446,ash,-28.179,.201,2.127,no);
    solid(-28.831,-27.527,1.819,2.418);foot(-28.179,2.127,1.286,.551);
    // Keep a full-width aisle from the Commons entry to the lecture screen.
    for(const a of sides){
      const x=axis+a*6.12;
      circle(x,-6.348,a*.419,ash,true);
      sofa(x,-9.677,pi,2);
      circle(x+a*2.475,-8.449,.675,linen,false);
    }
    // The wide lobby opening has two small planters, outside both routes.
    const green=[mat(0x44705d),mat(0x738760)];
    function plant(x,z){
      cyl(.344,.283,.531,ash,x,.29,z,{seg:12,cast:false});
      cyl(.331,.331,.029,walnut,x,.557,z,{seg:12,cast:false});
      for(let i=0;i<13;i++){
        const twig=group(x,.56,z,i*2.399);
        twig.rotation.z=.191+rand()*.954;
        const l=.54+rand()*.72;
        const leaf=cyl(.022,.104,l,green[i%2],0,l*.445,0,{to:twig,seg:5,cast:false});
        leaf.scale.z*=.242;
      }
      solid(x-.366,x+.366,z-.366,z+.366);foot(x,z,.7,.7,.299,.295);
    }
    plant(9.552,3.236);plant(-36.341,-2.806);plant(-17.039,3.429);
    sofa(7.522,3.23,0,3);
    sofa(-7.214,3.23,0,3);
    spot({id:"sofa",x:-26.051,z:1.106,r:1.109,pick:[-28.179,.486,3.338,2.49,.848,1.058],
      n:L("창가에서 쉬기","By the window"),fn(){
        return night?L("창밖 건물에 아직 불이 켜진 방이 몇 개 남았어요.","A handful of windows are still lit."):
          L("잔디밭 너머로 관악산 능선이 펼쳐져요.","The ridge of Gwanaksan rises beyond the lawn.");
      }});
    plate(-7.147,2.289,-3.451,0,2.788,L("←  라운지와 렉처홀","←  Lounge and hall"),"SNU COMMONS");
    // Suspended signs face both ways along the public route.
    for(const d of sides){
      box(.024,.437,.024,bronze,split-.143,3.145,.953+d*.616,no);
      box(.024,.47,.024,bronze,-24.509+d*.73,3.117,-3.816,no);
    }
    const blade=(x,z,r,w,a,b)=>{
      for(const [i,[title,sub]] of [a,b].entries()){
        const rot=r+i*pi;
        plate(x+.041*Math.sin(rot),2.712,z+.041*Math.cos(rot),rot,w,title,sub);
      }
    };
    blade(-24.509,-3.816,0,1.83,[L("렉처홀","Lecture hall"),"LECTURE HALL"],
      [L("라운지","Lounge"),"SNU COMMONS"]);
    blade(split-.143,.953,-pi/2,1.706,[L("안내 데스크","Reception"),"LOBBY"],
      [L("라운지","Lounge"),"SNU COMMONS"]);
    // An interactive lecture slide. The projector only redraws on request.
    const slides=[
      [L("행정관 1층","First floor"),"SNU COMMONS",L("라운지에 서서 렉처홀 너머를 보세요. 반대편이 아크로폴리스예요.",
        "From the lounge, look across the lecture hall toward the Acropolis.")],
      [L("두 개의 광장","Two squares"),"ACROPOLIS",L("계단 광장은 중앙도서관 쪽, 잔디광장은 출입구 쪽에 있어요.",
        "The stepped plaza faces the library. The lawn faces the main entrance.")],
      [L("렉처홀","Lecture hall"),"120",L("라운지와 이어지는 이 홀에서 120명 정도가 함께 강연을 들을 수 있어요.",
        "This hall can host about 120 listeners and opens onto the lounge.")]
    ];
    let page=0;
    function project(g,w,h){
      g.fillStyle=page===1?"#24423d":"#1c3349";g.fillRect(0,0,w,h);
      g.fillStyle="#c89e72";g.fillRect(38,38,4,h-76);
      g.textAlign="left";g.font="600 18px sans-serif";g.fillStyle="#d8c194";
      g.fillText("S E O U L    /    6 0",72,78);
      g.fillStyle="#fbf6ed";g.font="bold 52px sans-serif";g.fillText(slides[page][0],70,173,368);
      g.font="24px serif";g.fillText(slides[page][1],73,229,327);
      if(page===0){
        g.fillStyle="#72a8a4";g.fillRect(464,88,203,171);
        g.fillStyle="#faf6dd";g.fillRect(491,113,141,63);
        g.fillStyle="#18434c";g.fillRect(491,186,141,44);
        g.fillStyle="#edbd80";g.fillRect(634,188,77,62);
        for(let i=0;i<4;i++)g.fillRect(496+39*i,168,8,13);
      }else if(page===1){
        for(let j=0;j<7;j++){
          g.fillStyle="#fff2db";g.fillRect(458+j*26,88+(6-j)*22,34,14);
          g.fillStyle="#a6c095";g.fillRect(465+j*26,243,23,31-j*2);
        }
      }else{
        g.fillStyle="#ffeacc";
        for(let i=0;i<12;i++)for(let j=0;j<10;j++){
          g.beginPath();g.arc(478+i*17,99+j*18,5,0,TAU);g.fill();
        }
      }
      for(let i=0;i<3;i++){
        g.fillStyle=page===i?"#f5c579":"#61747a";g.fillRect(71+i*28,296,18,4);
      }
    }
    const screen=tex(768,352,project);
    box(5.638,2.579,.138,black,axis,1.712,back+.355,no);
    panel(5.501,2.521,basic(0xfffbec,screen),axis,1.717,back+.43);
    for(const a of sides){
      box(.296,.694,.294,black,axis+a*3.313,2.243,back+.492,no);
      cyl(.094,.094,.064,surround,axis+a*3.313,2.088,back+.633,{rx:pi/2,seg:12,cast:false});
    }
    box(.673,1.04,.475,oak,axis-2.358,.747,back+1.147,no);
    box(.832,.09,.582,walnut,axis-2.358,1.301,back+1.147,{rx:.128,cast:false});
    box(.757,.799,.36,silver,axis-2.358,.747,back+1.239,no);
    spot({id:"screen",x:axis,z:-5.863,r:1.274,pick:[axis,1.716,back+.459,5.597,2.55,.15],
      n:L("다음 슬라이드","Next slide"),fn(){
        page=(page+1)%slides.length;
        project(screen.image.getContext("2d"),768,352);screen.needsUpdate=true;
        return slides[page][2];
      }});
    const deck=tex(low?1536:2048,low?552:744,floor);
    c.floor(panel(W,D,basic(0xffffff,deck),left+W/2,0,back+D/2,{rx:-pi/2}));
  }
});
})();
