/* 301. cse.snu.ac.kr/ko/about/facilities lists S-Lab 315, four meeting
   rooms and seminar room 417. The wood, track lights and floor graphics
   reference the S-Lab photo. Plan, lift, furniture and project are imagined. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-slab"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const labs=[
  ["A",-1,2.9,L("A 건물","A Towers"),L("건물 높이 바꾸기","Change tower height"),[L("저층","Low"),L("중층","Mid"),L("고층","Tall")]],
  ["B",1,2.9,L("B 숲","B Grove"),L("나무 색 바꾸기","Change foliage"),[L("여름","Summer"),L("가을","Autumn"),L("봄","Spring")]],
  ["C",-1,-4.1,L("C 버스","C Bus"),L("버스 색 바꾸기","Change bus colour"),[L("파랑","Blue"),L("주황","Orange"),L("초록","Green")]],
  ["D",1,-4.1,L("D 하늘","D Sky"),L("하늘 바꾸기","Change sky"),[L("한낮","Noon"),L("노을","Dusk"),L("한밤","Night")]]
];
const foliage=[0x44975d,0xc7642a,0xef9eb6],paint=[0x1675e3,0xf66c17,0x18ae73];
const lab=L("301동 315호 S-Lab","301 S-Lab 315"),seminar=L("301동 417호 세미나실","301 Seminar Room 417");
const model=L("캠퍼스 모형","Campus model"),slides=L("발표 화면","Presentation"),board=L("화이트보드","Whiteboard");
const hex=n=>"#"+n.toString(16).padStart(6,"0");
// One canvas feeds all displays on a floor. Upload only after an edit.
function draw(map,plan,page){
  const g=map.image.getContext("2d"),[height,season,bus,sky]=plan;
  const grad=g.createLinearGradient(0,0,0,288);
  grad.addColorStop(0,["#62b9ec","#755b9e","#122140"][sky]);grad.addColorStop(1,["#e2f5ff","#ffba78","#36619c"][sky]);
  g.fillStyle=grad;g.fillRect(0,0,512,288);
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function disk(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();}
  disk(397,sky===1?124:59,25,sky===2?"#fcfff7":"#fff3b5");
  for(let i=0;i<3;i++){
    g.beginPath();g.moveTo(0,212);
    for(let x=0;x<=512;x++)g.lineTo(x,118+i*27+24*Math.sin(.019*x+i)+8*Math.sin(.05*x-2*i)+3*Math.cos(.24*x));
    g.lineTo(512,212);g.fillStyle=["#557e92","#375e6c","#204b49"][i];g.fill();
  }
  rect(0,199,512,44,"#5d8656");rect(0,219,512,27,"#364858");
  for(let x=0;x<512;x+=36)rect(x,231,17,2,"#fff5bf");
  for(let i=0;i<2;i++){
    const x=175+i*99,n=3+height*2-i;
    rect(x,201-n*17,93,n*17,"#ded1bd");
    for(let j=0;j<n;j++)for(let k=0;k<5;k++)rect(x+5+k*17,188-j*17,13,9,sky===2?"#ffe792":"#416680");
  }
  for(let x of [21,61,114,152,391,419,464,506]){
    rect(x-2,180,4,32,"#67452f");disk(x,177+9*Math.sin(x),19,hex(foliage[season]));
  }
  rect(110,190,102,35,hex(paint[bus]));rect(115,195,93,14,"#102638");
  for(const x of [127,193])disk(x,225,7,"#172130");
  rect(0,0,512,32,"#13273c");g.font="bold 18px sans-serif";g.textAlign="center";g.fillStyle="#fff";
  g.fillText(page?tr(L("설계 요약","Design summary")):"S-LAB    /    301",256,23);
  g.textAlign="left";
  if(page){
    // Keep the summary within the portrait viewport at the front of the room.
    rect(143,32,226,212,"#13273cf9");g.font="bold 19px sans-serif";
    labs.forEach((a,i)=>{
      g.fillStyle="#a6e6cd";g.fillText(tr(a[3]),158,78+45*i,103);
      g.fillStyle="#fff";g.fillText(tr(a[5][plan[i]]),271,78+45*i,84);
    });
  }
  rect(0,244,512,44,"#122538");g.font="bold 18px sans-serif";
  if(page){
    for(let i=0;i<4;i++)rect(168+i*46,263,38,5,["#a6e6cd",hex(foliage[season]),hex(paint[bus]),"#ffe199"][i]);
  }else labs.forEach((a,i)=>{g.fillStyle="#ffe199";g.fillText(a[0],12+128*i,272);
    g.fillStyle="#fff";g.fillText(tr(a[5][plan[i]]),37+128*i,272,88);});
  map.needsUpdate=true;
}
for(const upper of [false,true]){
  const id=upper?"gw-seminar":"gw-slab",to=upper?"gw-slab":"gw-seminar";
  const lift=upper?L("3층 S-Lab","3F S-Lab"):L("4층 세미나실","4F Seminar");
  const w=upper?7:12,d=upper?6:8;
  Rooms.register(id,{
    first:true,batch:true,dong:"301",icon:"💻",floor:upper?4:3,n:upper?seminar:lab,
    sub:upper?L("모형에서 버스를 운행하고 설계를 발표해 보세요","Run the model bus and present your design"):
      L("회의실 네 곳에서 모형을 설계하고 4층에서 확인하세요","Design in four meeting rooms and see your model on 4F"),
    bounds:{x0:-w,x1:w,z0:-d,z1:d},h:3.92,
    spawn:{x:0,z:d-1.82,cam:0,pitch:.06},liftSpawn:{x:upper?3.75:2,z:upper?3.68:6.48,cam:.38,pitch:.11},
    cams:[
      ...(upper?[
        {id:"model",walk:"model",n:model,pitch:.31},
        {id:"slides",walk:"slides",n:slides,pitch:-.09},
        {id:"board",walk:"board",n:board,pitch:-.07},
        {id:"seat",n:L("모형 전경","Model view"),pos:[0,2.97,5.55],look:[0,1.09,-.17]}
      ]:labs.map(([key,s,z,n])=>({id:key,n,walk:key,yaw:-s*pi/2,pitch:-.052}))),
      {id:"lift",walk:"lift",n:lift,yaw:pi,pitch:-.15}
    ],
    build(c){
      const {TH:T,scene,low,box:B,cyl:C,panel:P,mat:M,tex,spot,solid,partition}=c;
      const data=c.visitData,plan=data.plan??=[0,0,0,0];
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const ivory=M(0xeeeae1),metal=M(0x787c81,.42),ink=M(0x20252b,.55),olive=M(0x98a16c);
      const lamp=flat(0xfffadc),frame=M(0xdddcd6,.46),dark=M(0x293e47);
      const colours=[M(0xda6536),M(0xa5b738),M(0x478486),M(0xcf983c)];
      const display=tex(512,288,()=>{});draw(display,plan,false);
      const pixels=flat(0xffffff,display);
      let seed=301;
      const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const wood=M(0xffffff,.46,{map:tex(384,128,(g,a,h)=>{
        g.fillStyle=upper?"#ae7b54":"#e1b673";g.fillRect(0,0,a,h);
        for(let i=0;i<1200;i++){
          g.fillStyle=i%2?"#4a270f1e":"#fff7db2d";g.fillRect(rand()*a-58,rand()*h,rand()*146,.64);
        }
      })});
      const floor=tex(low?1024:1536,low?768:1024,(g,a,h)=>{
        g.scale(a/(2*w),h/(2*d));g.translate(w,d);
        g.fillStyle=upper?"#635b51":"#85837e";g.fillRect(-w,-d,2*w,2*d);
        for(let x=-w;x<w;x++)for(let z=-d;z<d;z++){
          g.fillStyle=upper?"#989083":"#a6a49f";g.fillRect(x,z,.993,.993);
        }
        for(let i=0;i<21500;i++){
          g.fillStyle=i%2?"#48301d1b":"#ffffff22";g.fillRect(rand()*w*2-w,rand()*d*2-d,.044,.031);
        }
        function shadow(x,z,sx,sz){
          g.save();g.translate(x,z);g.scale(sx,sz);
          const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,"#161517bb");f.addColorStop(1,"#16151700");
          g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
        }
        if(upper){shadow(0,0,4.3,2.8);return;}
        g.lineWidth=.053;g.strokeStyle="#fffbe0";g.setLineDash([.19,.11]);
        for(const z of [2.9,-4.1]){
          g.beginPath();g.moveTo(-7.85,z);g.lineTo(7.85,z);g.stroke();
          for(const s of sides)shadow(s*9.52,z,1.8,2.2);
        }
        g.beginPath();g.moveTo(0,5.9);g.lineTo(0,-6.37);g.stroke();
        for(const s of sides)for(const z of [-.57,4.63])shadow(s*2.64,z,2.14,1.56);
        g.setLineDash([]);g.fillStyle="#6d7363";g.beginPath();g.arc(0,1.08,.97,0,pi*2);g.fill();g.stroke();
        g.fillStyle="#fffbef";g.font="bold .35px sans-serif";g.textAlign="center";g.fillText("S-LAB",0,1.19);
      });
      c.shell({floor:M(0xffffff,.5,{map:floor}),wall:upper?0xe7dfd2:0xc7c9b2,ceil:0xd0d0cc,
        amb:1.66,sky:0xfff9eb,ground:0xe7d6bc,lights:[]});
      const sun=new T.DirectionalLight(0xffefd3,1.75);sun.position.set(7,10,5);scene.add(sun);
      if(!low){
        sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.018;
        Object.assign(sun.shadow.camera,{left:-14,right:14,top:12,bottom:-12,near:.1,far:38});
      }
      const glass=flat(0xffffff,tex(768,192,(g,a,h)=>{
        const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#87c4e5");sky.addColorStop(1,"#f9eed6");
        g.fillStyle=sky;g.fillRect(0,0,a,h);
        for(let i=0;i<4;i++){
          g.fillStyle=["#96baca","#668e95","#486e5f","#294d40"][i];g.beginPath();g.moveTo(0,h);
          for(let x=0;x<=a;x++)g.lineTo(x,87+24*i+Math.sin(x*.018+i)*17+Math.sin(x*.052)*7+rand()*i*2);
          g.lineTo(a,h);g.fill();
        }
      }));
      let next=0;
      c.anim(t=>{
        if(t<next)return;next=t+1;
        const h=PlayKit.hour(),night=h>=19||h<6,wet=PlayKit.rain(),dusk=h>=17||h<8;
        glass.color.setHex(night?0x20305a:wet?0x9cb3c3:dusk?0xffb270:0xffffff);
        sun.intensity=night?.3:wet?.84:1.75;sun.position.z=h<12?-5:5;
        sun.color.setHex(night||wet?0xb7c8f3:dusk?0xffb873:0xfff1dc);
      });
      function sign(str,x,y,z,wide,ry=0){
        const map=tex(384,96,(g,a,h)=>{
          g.fillStyle="#18343c";g.fillRect(0,0,a,h);g.fillStyle="#ffbe5d";g.fillRect(0,0,10,h);
          g.font="bold 49px sans-serif";g.fillStyle="#fff";g.textAlign="center";g.fillText(tr(str),192,66,348);
        });
        P(wide,wide/4,flat(0xffffff,map),x,y,z,{ry});
      }
      for(const s of sides){
        B(.12,.15,d*2,ink,s*(w-.07),.075,0,off);
        B(.12,3.92,.14,frame,s*2.63,1.96,-d+.08,off);
        const x=upper?s*(w-.08):s*8.61;
        if(upper){
          P(9.6,2.45,glass,x,2.05,0,{ry:-s*pi/2});
          for(let j=-4;j<=4;j++)B(.09,2.53,.07,ink,x-s*.06,2.05,j*1.18,off);
          B(.25,.067,9.71,wood,x-s*.11,.81,0,off);
        }else{
          P(6.55,2.39,glass,x,2.03,-7.91);
          for(let j=-2;j<=2;j++)B(.058,2.42,.1,ink,x+j*1.43,2.04,-7.85,off);
        }
      }
      // A suspended rail grid and downward spots, no per-bulb light passes.
      for(let i=-1;i<=1;i++){
        const z=i*(upper?3.67:5.35);
        B(2*w,.084,.092,metal,0,3.46,z,off);
        for(let j=-2;j<=2;j++){
          const x=j*(upper?2.54:4.52);
          C(.076,.143,.21,frame,x,3.32,z,off);C(.137,.137,.025,lamp,x,3.203,z,off);
          C(.018,.018,.45,metal,x,3.68,z,off);
        }
      }
      for(const s of sides)B(.095,.091,2*d,metal,s*3.8,3.46,0,off);
      for(const door of [true,false]){
        const x=door?0:3.75;
        B(2.15,3.17,.21,ink,x,1.59,d-.11,off);
        for(const s of sides){
          B(.987,2.59,.063,door?wood:metal,x+s*.507,1.3,d-.24,off);
          if(door)B(.59,.86,.047,olive,x+s*.52,1.73,d-.29,off);
          B(.045,.68,.076,frame,x+s*.17,1.21,d-.314,off);
        }
        sign(door?L("출구","Exit"):lift,x,2.88,d-.23,1.89,pi);
        if(!door)sign(upper?"▼ 3F":"▲ 4F",x,1.85,d-.32,.77,pi);
        solid(x-1.09,x+1.09,d-.38,d);
      }
      spot({id:"exit",x:0,z:d-.89,r:.47,n:L("제1공학관 나가기","Leave Engineering 1"),fn(){Rooms.close();return false;}});
      spot({id:"lift",x:3.75,z:d-1.36,r:.68,n:lift,fn(){IndoorAccess.goFloor(id,to);return false;}});
      function chair(x,z,ry,seat){
        const q=c.group(x,0,z,ry),o={to:q};
        C(.046,.06,.4,ink,0,.25,0,o);B(.52,.082,.49,seat,0,.47,0,o);
        B(.49,.47,.07,seat,0,.786,.218,{...o,rx:.085});
        for(const s of sides){
          B(.62,.044,.059,ink,0,.073,0,{...o,ry:s*.77});
          for(const a of sides)C(.047,.047,.065,ink,s*.195,.046,a*.195,{...o,rx:pi/2});
        }
      }
      function monitor(x,z){
        B(.63,.41,.043,frame,x,1.18,z,off);B(.058,.24,.041,metal,x,.94,z,off);
        B(.26,.017,.189,metal,x,.83,z,off);P(.589,.331,pixels,x,1.199,z+.025);
        B(.4,.023,.142,frame,x,.837,z+.263,off);B(.067,.039,.096,ink,x+.27,.84,z+.273,off);
      }
      function table(x,z,a,b){
        B(a,.081,b,wood,x,.778,z);
        for(const s of sides)for(const j of sides)B(.075,.75,.075,metal,x+s*(a/2-.13),.375,z+j*(b/2-.13));
      }
      const kit={...c,wood,ink,ivory,frame,metal,olive,sign,chair,table,monitor,pixels,display,plan,colours,flat};
      if(upper)showcase(kit);else studio(kit);
      const hostZ=upper?2.52:1.42;
      c.host({key:id,role:upper?"prof":"student",top:upper?"#716454":"#1d6370",x:-1.38,z:hostZ,dir:.39,
        name:upper?L("발표자와 대화","Talk to the presenter"):L("팀원과 대화","Talk to a teammate"),
        lines:upper?[L("모형에서 셔틀을 멈추거나 출발시켜 보세요.","Use the model to pause or start the shuttle."),
          L("3층에서 정한 색과 건물 높이가 그대로 보여요.","The colours and building height come from your design on 3F.")]:
          [L("바닥 점선을 따라 네 회의실에 가 보세요. 화면에서 설계를 바꿀 수 있어요.","Follow the dotted lines into four meeting rooms. Use each screen to change the design."),
           L("출구 옆 승강기를 타고 4층에서 모형을 움직여 보세요.","Use the lift by the exit to run the model on 4F.")]});
      solid(-1.58,-1.18,hostZ-.2,hostZ+.2);
    }
  });
}
function studio(c){
  const {box:B,panel:P,wood,ink,ivory,olive,sign,chair,table,monitor,pixels,display,plan,colours,solid,partition}=c;
  B(5.14,3.04,.19,ink,0,1.85,-7.81,off);
  P(4.93,2.77,pixels,0,1.85,-7.7);
  for(const s of sides){
    // Recessed computer bays and a shelf of books on the back wall.
    const x=s*3.83;
    B(2.27,3.58,.33,wood,x,1.79,-7.82);
    B(2.08,1.31,.06,olive,x,1.44,-7.61,off);
    table(x,-7.17,2.31,.84);
    for(const j of sides){
      monitor(x+j*.53,-7.32);chair(x+j*.53,-6.36,0,ink);
    }
    solid(x-1.17,x+1.17,-8,-6.03);
    for(let i=0;i<3;i++){
      B(2.27,.066,.42,wood,x,2.11+i*.48,-7.49,off);
      for(let j=-7;j<=7;j++){
        const h=.23+((j+9)*7+i*2)%5*.042;
        B(.097,h,.198,colours[(j+8+i)%4],x+j*.105,2.148+i*.48+h*.5,-7.44,off);
      }
    }
    for(const z of [-.57,4.63]){
      const a=s*2.64;
      table(a,z,2.27,1.03);
      for(const j of sides){
        chair(a+j*.55,z+.857,0,j===s?colours[1]:ink);
        chair(a+j*.55,z-.857,pi,j===s?ivory:colours[0]);
        if(z<0)monitor(a+j*.55,z-.19);
        else B(.38,.025,.26,ivory,a+j*.5,.838,z,{ry:j*.17,cast:false});
      }
      solid(a-1.15,a+1.15,z-1.14,z+1.14);
    }
    // Each side has two separate walk-in bays. Every opening is 2.2 m clear.
    for(const z of [-.6,6.24]){
      B(6.91,3.92,.17,ivory,s*8.55,1.96,z,off);
      partition(s*5.09,s*12,z-.085,z+.085);
    }
    for(const [a,b] of [[-8,-5.2],[-3,1.8],[4,6.24]]){
      const z=(a+b)/2;
      B(.18,3.92,b-a,wood,s*5.1,1.96,z,off);
      for(const side of sides)B(.04,1.83,b-a-.24,olive,s*5.1+side*.108,1.86,z,off);
      partition(s*5.24,s*4.96,a,b);
    }
  }
  labs.forEach(([key,s,z,label,action,options],i)=>{
    const x=s*9.62;
    B(.24,1.36,2.2,wood,s*5.1,3.24,z,off);
    for(const side of sides){
      B(.29,2.6,.085,colours[i],s*5.1,1.3,z+side*1.1,off);
      B(.05,.77,.96,colours[i],s*5.1+side*.14,3.01,z,off);
    }
    sign(label,s*4.914,3.01,z,1.92,-s*pi/2);
    table(x,z,1.37,2.6);
    for(const j of sides)for(const k of sides)chair(x+j*.46,z+k*1.66,k===1?0:pi,colours[i]);
    solid(x-.71,x+.71,z-1.98,z+1.98);
    B(.088,1.79,3.07,ink,s*11.86,1.84,z,off);
    P(2.922,1.644,pixels,s*11.805,1.84,z,{ry:-s*pi/2});
    sign(label,s*11.797,3.04,z,1.92,-s*pi/2);
    // A tactile sample for each design choice, visible below the monitor.
    const sample=preview(c,i,x,z,s);
    sample(plan[i]);
    const toggle=c.spot({id:key,x:s*7.38,z,r:.84,n:action,fn(){
      plan[i]=(plan[i]+1)%options.length;sample(plan[i]);draw(display,plan,false);
      return tr(label)+"  "+tr(options[plan[i]]);
    }});
    // Give manual walkers the same activity on the other side of the table.
    c.spot({...toggle,id:key+"-far",x:s*11.06,r:.52});
  });
}
function preview(c,i,x,z,s){
  const {box:B,cyl:C,ink,metal,ivory,wood,flat}=c;
  B(.67,.04,1.18,ink,x,.845,z,off);
  if(i===0){
    const pair=c.group(x,.865,z);pair.userData.live=true;
    for(const j of sides){
      const h=j===1?.32:.23;
      B(.28,h,.31,ivory,0,h/2,j*.19,{to:pair});
      for(let k=0;k<3;k++)B(.012,h*.18,.24,metal,-s*.145,h*(.2+.3*k),j*.19,{to:pair});
    }
    return n=>{pair.scale.y=.68+.42*n;};
  }
  if(i===1){
    const leaves=c.mat(foliage[0]);
    for(let j=-1;j<=1;j++){
      C(.026,.04,.22,wood,x,.973,z+j*.32,off);
      C(.016,.166,.36,leaves,x,1.21-.045*Math.abs(j),z+j*.32,off);
    }
    return n=>leaves.color.setHex(foliage[n]);
  }
  if(i===2){
    const paintwork=c.mat(paint[0]);
    B(.29,.22,.8,paintwork,x,1.022,z,off);
    B(.302,.087,.772,ink,x,1.07,z,off);
    B(.29,.025,.81,ivory,x,1.144,z,off);
    for(const j of sides)C(.074,.074,.32,ink,x,.94,z+j*.23,{rz:pi/2,cast:false});
    return n=>paintwork.color.setHex(paint[n]);
  }
  const bulb=flat(0xffffff);
  C(.12,.15,.04,metal,x,.887,z,off);C(.018,.018,.28,metal,x,1.04,z,off);
  C(.094,.24,.22,bulb,x,1.23,z,off);
  return n=>bulb.color.setHex([0xe5faff,0xffad56,0x7376e5][n]);
}
function showcase(c){
  const {box:B,cyl:C,panel:P,mat:M,wood,ink,ivory,metal,chair,table,pixels,display,plan,flat,solid,spot}=c;
  const [height,season,bus,sky]=plan;
  B(5.55,3.12,.13,ink,0,1.87,-5.84,off);P(5.32,2.99,pixels,0,1.87,-5.76);
  const panel=M(0xf2efe7);
  B(3.52,1.97,.11,metal,4.62,1.76,-5.86,off);
  B(3.42,1.87,.06,panel,4.62,1.76,-5.76,off);
  const notes=c.group(4.62,1.76,-5.718);notes.userData.live=true;
  // Hand-drawn shuttle route and stop diagram on the whiteboard.
  const sketch=c.tex(576,288,(g,w,h)=>{
    g.fillStyle="#f8f7ee";g.fillRect(0,0,w,h);
    g.fillStyle="#123d55";g.font="bold 34px sans-serif";g.textAlign="center";
    g.fillText(tr(L("셔틀 노선 구상","Shuttle concept")),288,52,486);
    g.strokeStyle=hex(paint[bus]);g.lineWidth=8;g.beginPath();g.ellipse(288,168,203,61,0,0,2*pi);g.stroke();
    for(let i=0;i<6;i++){
      const a=i*pi/3;g.beginPath();g.arc(288+203*Math.cos(a),168+61*Math.sin(a),12,0,2*pi);
      g.fillStyle="#fff";g.fill();g.stroke();
    }
  });
  P(3.35,1.72,flat(0xffffff,sketch),0,0,0,{to:notes});
  B(1.06,1.09,.69,wood,-3.93,.545,-4.37);
  B(1.24,.073,.86,ink,-3.93,1.11,-4.37);
  B(.52,.035,.33,ivory,-3.93,1.176,-4.37,off);
  solid(-4.58,-3.28,-4.83,-3.91);
  table(0,0,4.3,2.36);
  for(const s of sides){
    for(const z of [-.71,0,.71])chair(s*2.58,z,s*pi/2,ink);
    for(const x of [-1.51,-.52,.52,1.51])chair(x,s*1.56,s===1?0:pi,ink);
  }
  solid(-2.93,2.93,-1.9,1.9);
  B(3.94,.082,2.14,ink,0,.86,0,off);
  const landscape=c.tex(768,384,(g,w,h)=>{
    g.fillStyle=["#98bd78","#b29763","#345657"][sky];g.fillRect(0,0,w,h);
    for(const [colour,width] of [["#ece3c1",54],["#434c51",45],["#ffdf76",2.8]]){
      if(width<3)g.setLineDash([12,10]);
      g.strokeStyle=colour;g.lineWidth=width;g.beginPath();
      g.ellipse(w/2,h/2,327,136,0,0,pi*2);g.stroke();
    }
  });
  P(3.9,2.12,M(0xffffff,.72,{map:landscape}),0,.905,0,{rx:-pi/2});
  const pane=flat([0x416383,0xf5b064,0xffdf83][sky]),leaf=M(foliage[season]);
  for(let i=0;i<2;i++){
    const x=-.33+i*.63,n=3+height*2-i;
    B(.54,.138*n,.44,ivory,x,.91+n*.069,-.18);
    B(.58,.036,.49,metal,x,.925+n*.138,-.18,off);
    for(let j=0;j<n;j++)for(const s of sides)B(.475,.082,.008,pane,x,.977+j*.138,-.18+s*.222,off);
  }
  for(const s of sides)for(let j=0;j<6;j++){
    const x=s*(.84+j%3*.2),z=(j<3?-.31:.21)+.046*(j%3);
    C(.025,.028,.22,wood,x,1.018,z,off);
    C(.016,.135,.304,leaf,x,1.181+.035*(j%3),z,off);
  }
  const shuttle=c.group(0,0,0);shuttle.userData.live=true;
  const o={to:shuttle};
  B(.136,.102,.342,M(paint[bus]),0,.995,0,o);
  B(.141,.047,.324,ink,0,1.019,0,o);
  B(.133,.016,.335,ivory,0,1.054,0,o);
  B(.114,.021,.008,flat(0xfff3b4),0,.976,.173,o);
  for(const z of [-.103,.103])C(.034,.034,.153,ink,0,.94,z,{to:shuttle,rz:pi/2});
  // Park on the near side in clear view when the visitor enters.
  let run=false,phase=pi/2,stop=phase,speed=0,summary=false;
  c.anim((t,dt)=>{
    // Convert linear speed to angular speed on the ellipse. Brake into
    // the next pass of the near stop, including when pressed mid-turn.
    const tangent=Math.hypot(1.66*Math.sin(phase),.751*Math.cos(phase));
    const target=run?1.22:Math.min(1.22,Math.sqrt(3.1*(stop-phase)));
    speed+=Math.max(-2.2*dt,Math.min(1.65*dt,target-speed));
    phase=Math.min(stop,phase+dt*speed/tangent);
    if(phase===stop)speed=0;
    shuttle.position.set(1.66*Math.cos(phase),0,.751*Math.sin(phase));
    shuttle.rotation.y=Math.atan2(-1.66*Math.sin(phase),.751*Math.cos(phase));
  });
  const pause=L("셔틀 정류장에 세우기","Park shuttle"),start=L("셔틀 출발","Start shuttle");
  spot({id:"model",x:0,z:3.33,r:.89,n:start,fn(s){
    run=!run;s.n=run?pause:start;
    stop=run?Infinity:pi/2+2*pi*Math.ceil((phase-pi/2)/(2*pi));
    return run?L("셔틀이 출발했어요.","The shuttle is moving."):L("가까운 쪽 정류장에 멈출게요.","Stopping on the near side.");
  }});
  spot({id:"slides",x:0,z:-2.38,r:.77,n:L("발표 화면 전환","Switch slides"),fn(){
    summary=!summary;draw(display,plan,summary);
    return summary?L("3층 회의실에서 고른 설계예요.","Your design choices from 3F."):L("모형의 완성 모습이에요.","Here is the finished design.");
  }});
  spot({id:"board",x:4.62,z:-3.17,r:.8,n:L("노선도 지우기 / 복원","Erase or restore route"),fn(){
    notes.visible=!notes.visible;return false;
  }});
  spot({id:"seat",x:-3.82,z:1.93,r:.62,n:L("모형 내려다보기","See model from above"),fn(){Rooms.setCam("seat");return false;}});
}
})();
