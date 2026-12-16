/* SNU Co-op (snuco.snu.ac.kr/식당안내) lists student dining on 2F and
   faculty/staff dining on 3F. Layout, lift, meals and compressed pond view
   are original game scenery. No changes to campus meal purchases or saves. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-jahayeon"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1],off={cast:false};
const student=L("자하연 2층 학생식당","Jahayeon 2F Student Dining");
const staff=L("자하연 3층 교직원식당","Jahayeon 3F Faculty and Staff Dining");
const pond=L("자하연 물가","Pond view");
for(const upper of [false,true]){
  const id=upper?"gw-staffdining":"gw-jahayeon",other=upper?"gw-jahayeon":"gw-staffdining";
  const counter=upper?L("찻잎 고르기","Choose tea"):L("메뉴 고르기","Choose lunch");
  const seat=upper?L("창가 찻상","Tea table"):L("창가 자리","Window seat");
  const lift=upper?L("2층 학생식당","2F Student Dining"):L("3층 교직원식당","3F Staff Dining");
  Rooms.register(id,{
    dong:"109",floor:upper?3:2,n:upper?staff:student,icon:"🍲",first:true,batch:true,
    sub:L("왼쪽에서 고르고 창가에서 맛보세요","Choose at the left counter and try it by the window"),
    h:3.8,bounds:{x0:-10,x1:10,z0:-7,z1:7},
    spawn:{x:0,z:4.93,cam:0,pitch:.08},liftSpawn:{x:8,z:4.9,cam:.74,pitch:.09},
    cams:[
      {id:"order",walk:"order",n:counter,pitch:-.055},
      {id:"seat",walk:"seat",n:seat,pitch:.44},
      {id:"view",walk:"view",n:pond,pitch:upper?.38:.26},
      {id:"lift",walk:"lift",n:lift,yaw:pi,pitch:-.19},
      {id:"exit",walk:"exit",n:L("출구","Exit"),yaw:pi,pitch:-.2}
    ],
    build(c){
      const {TH:T,box:B,cyl:C,mat:M,tex,panel:P,solid,spot,scene,visitData:data}=c;
      let seed=109;
      const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const light=flat(0xffedbc),ink=M(0x293838),brass=M(0xc39150,.42),porcelain=M(0xfff9df,.29);
      const accent=M(upper?0x366864:0xb74625),oak=M(0xffffff,.52,{map:tex(256,128,(g,w,h)=>{
        g.fillStyle=upper?"#925a3e":"#d69e67";g.fillRect(0,0,w,h);
        for(let i=0;i<540;i++){g.fillStyle=i%2?"#30190023":"#fff3cd16";g.fillRect(rand()*w-30,rand()*h,rand()*130,.6);}
      })});
      function sign(label,x,y,z,w,back=false){
        const map=tex(512,112,(g,a,b)=>{
          g.fillStyle=upper?"#18453f":"#89381c";g.fillRect(0,0,a,b);
          g.fillStyle="#e7b96e";g.fillRect(0,0,11,b);
          g.font="bold 50px sans-serif";g.textAlign="center";g.fillStyle="#fff9de";
          g.fillText(window.I18N?.lang==="en"?I18N.t(label):label,256,74,466);
        });
        P(w,w*112/512,flat(0xffffff,map),x,y,z,{ry:back?pi:0});
      }
      const rows=upper?[-2.28,2.03]:[-2.74,.43,3.59];
      const tables=[];
      for(const z of rows)for(const x of (upper?[-3.49,3.49,7.6]:[-3.12,3.12,7.2]))tables.push([x,z]);
      const floor=tex(1024,768,(g,w,h)=>{
        g.scale(w/20,h/14);g.translate(10,7);
        g.fillStyle="#776b59";g.fillRect(-10,-7,20,14);
        for(let i=0;i<25;i++)for(let j=0;j<35;j++){
          g.fillStyle=upper?'hsl(29,36%,'+(47+rand()*9)+'%)':'hsl(41,20%,'+(73+rand()*5)+'%)';
          g.fillRect(i*1.6-11+(j%2)*.8,j*.4-7,1.59,.394);
        }
        for(const [x,z] of tables){
          g.save();g.translate(x,z);g.scale(2.1,1.71);
          const f=g.createRadialGradient(0,0,0,0,0,1);
          f.addColorStop(0,"#160f09ab");f.addColorStop(1,"#160f0900");
          g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
        }
      });
      c.shell({openFront:true,floor:M(0xffffff,.55,{map:floor}),wall:upper?0xd9c9ab:0xfff4dc,
        ceil:0xffefdf,lights:[],amb:1.52,sky:0xfff5e2,ground:0xe4cfb4});
      const watch=vista(c,upper,flat,rand);
      // Wide glazing with a low sill. Let the terrace and bank provide parallax.
      B(20,.49,.16,oak,0,.245,-6.94,off);
      for(let i=-5;i<5;i++)B(.064,3.8,.12,ink,i*2+1,1.9,-6.94,off);
      for(const y of [.51,2.85,3.68])B(20,.083,.14,ink,0,y,-6.92,off);
      for(const s of sides){
        B(.12,1.24,14,oak,9.92*s,.62,0,off);
        B(.14,.055,14,brass,9.92*s,1.25,0,off);
        B(10,1.24,.12,oak,s*5,.62,6.94,off);
      }
      for(let i=-4;i<=4;i++)B(.13,.19,14,oak,2.16*i,3.7,0,off);
      const linen=M(upper?0xffdb99:0xfff1d5,.72,{emissive:upper?0xde852e:0xffdf98,emissiveIntensity:1.08});
      for(const [x,z] of tables){
        if(upper){
          C(1.09,1.04,.1,oak,x,.78,z);C(.22,.4,.75,ink,x,.375,z);
          C(.56,.56,.018,accent,x,.842,z);
          C(.11,.14,.27,porcelain,x,.98,z);
          for(const s of sides)C(.065,.012,.36,accent,x+s*.064,1.2,z,{rz:-s*.52});
          C(.015,.015,1.1,ink,x,3.25,z,off);
          C(.23,.44,.39,linen,x,2.65,z,off);
          for(let i=0;i<6;i++){
            const a=i*pi/3,dx=Math.sin(a),dz=Math.cos(a);
            C(.122,.082,.032,porcelain,x+dx*.83,.86,z+dz*.83,off);
            const q=c.group(x+dx*1.32,0,z+dz*1.32,a);
            B(.51,.16,.48,accent,0,.43,0,{to:q});
            B(.51,.6,.08,oak,0,.74,.22,{to:q});
            for(const s of sides)B(.08,.38,.4,oak,s*.19,.19,0,{to:q});
          }
          solid(x-1.48,x+1.48,z-1.59,z+1.59);
        }else{
          B(2.75,.09,.91,oak,x,.77,z);
          B(2.44,.028,.4,linen,x,3.47,z,off);
          for(const s of sides){
            B(.08,.72,.8,ink,x+s*1.11,.36,z);
            B(2.55,.104,.42,accent,x,.45,z+s*.78);
            for(const a of sides)B(.092,.42,.37,ink,x+a,.21,z+s*.78);
          }
          B(.21,.14,.12,porcelain,x,.88,z);B(.13,.043,.02,porcelain,x,.97,z,off);
          solid(x-1.39,x+1.39,z-1,z+1);
        }
      }
      const options=upper?[L("녹차","Green tea"),L("유자차","Citron tea")]:[L("오늘의 정식","Set meal"),L("치즈돈가스","Cheese cutlet")];
      // Student service hatch or a tea cabinet with shelves of celadon.
      B(5.28,3.62,.26,oak,-7.09,1.81,-1.68);
      B(5.08,1.82,.12,ink,-7.09,1.88,-1.5,off);
      B(5.24,.97,1.11,accent,-7.09,.485,-.43);
      B(5.34,.105,1.22,upper?oak:porcelain,-7.09,1.02,-.43);
      solid(-9.78,-4.4,-1.83,.22);
      sign(upper?L("차 한 잔","Tea service"):L("자하연 한 그릇","Jahayeon Kitchen"),-7.09,3.12,-1.51,3.1);
      for(let i=0;i<2;i++){
        const x=-8.31+i*2.44;
        sign(options[i],-7.09,2.62-i*.407,-1.38,1.54);
        B(2.3,.036,.42,oak,x,1.56,-1.23,off);
        for(let j=-2;j<=2;j++){
          const dx=x+j*.405;
          C(.147,.105,.24,upper?accent:porcelain,dx,1.7,-1.22,off);
          C(.153,.15,.035,upper?brass:accent,dx,1.84,-1.22,off);
          C(.155,.105,.102,porcelain,dx,1.13,-.43,off);
          C(.129,.12,.009,upper?M(i?0xd3ad3a:0x779643):M(i?0xd3833c:0xbb4a29),dx,1.182,-.43,off);
        }
      }
      for(const isLift of [false,true]){
        const x=isLift?8:0;
        B(2.34,3.24,.25,ink,x,1.62,6.83,off);
        for(const s of sides){
          B(1.04,2.61,.1,isLift?M(0xadb3b2):oak,x+s*.532,1.31,6.64,off);
          B(.04,.72,.06,brass,x+s*.17,1.15,6.55,off);
        }
        sign(isLift?lift:L("나가는 곳","Exit"),x,2.93,6.62,2.17,true);
        sign(isLift?(upper?"▼  2F":"▲  3F"):L("출구","Exit"),x,1.89,6.57,isLift?.74:.48,true);
        solid(x-1.17,x+1.17,6.52,7);
      }
      spot({id:"exit",x:0,z:5.79,r:.33,n:L("식당 나가기","Leave dining hall"),fn(){Rooms.close();return false;}});
      spot({id:"lift",x:8,z:5.32,r:.72,n:lift,fn(){IndoorAccess.goFloor(id,other);return false;}});
      // A serving stays on this floor until the visit ends, even after a lift ride.
      const order=data[id]??={choice:-1,served:false};
      const pointer=B(1.48,.032,.043,light,-7.09,2.44,-1.34,off);pointer.userData.live=true;
      B(4.2,.091,.81,oak,0,.8,-6.39);
      for(const x of [-1.91,1.91])B(.11,.79,.66,ink,x,.395,-6.39);
      solid(-2.12,2.12,-6.83,-5.96);
      const tray=c.group(0,.85,-6.32);tray.userData.live=true;
      B(.68,.024,.42,ink,0,.014,0,{to:tray});
      const liquids=[M(0x77902c),M(0xe98b21)];
      const food=[M(0xae4526),M(0xc47824)];
      let centre,progress=1;
      if(upper){
        const cup=M(0xf1ead1,.23,{side:T.DoubleSide});
        c.add(new T.Mesh(new T.CylinderGeometry(.113,.073,.115,24,1,true),cup),0,.085,.02,{to:tray});
        C(.074,.074,.009,cup,0,.032,.02,{to:tray});
        centre=C(.105,.105,.003,liquids[0],0,.129,.02,{to:tray});
        C(.078,.073,.018,porcelain,.213,.039,-.022,{to:tray});
        C(.054,.054,.031,brass,.213,.065,-.022,{to:tray});
        C(.088,.085,.17,accent,-.212,.115,-.048,{to:tray});
        C(.055,.1,.04,brass,-.212,.21,-.048,{to:tray});
      }else{
        C(.158,.11,.038,porcelain,-.032,.053,0,{to:tray});
        centre=B(.207,.036,.123,food[0],-.036,.094,0,{to:tray});
        for(let i=-2;i<=2;i++)B(.006,.012,.118,brass,i*.039-.036,.114,0,{to:tray});
        C(.082,.055,.077,porcelain,-.241,.073,0,{to:tray});
        c.add(new T.Mesh(new T.SphereGeometry(.071,12,8),porcelain),-.241,.103,0,{to:tray}).scale.y=.58;
        C(.057,.054,.03,porcelain,.117,.049,-.121,{to:tray});
        C(.051,.051,.014,liquids[0],.117,.071,-.121,{to:tray});
        for(const a of sides)B(.009,.009,.257,brass,.22+a*.014,.034,0,{to:tray});
      }
      const windowSpot=spot({id:"seat",x:0,z:-5.19,r:.65,n:seat,fn(){
        if(order.choice<0)return L("먼저 왼쪽 카운터에서 골라 주세요.","Choose at the counter on the left first.");
        if(order.served)return L("카운터에서 다른 맛도 골라 보세요.","Try the other choice at the counter.");
        order.served=true;progress=0;refresh();
        return upper?L("따뜻한 차를 따랐어요. 연못에 오리가 보여요.","Tea is ready. Look for ducks on the pond."):
          L("한 상 차렸어요. 오른쪽 창가에서 오리를 찾아보세요.","Lunch is ready. Look for ducks by the right window.");
      }});
      function refresh(){
        pointer.visible=order.choice>=0;pointer.position.y=2.44-.407*order.choice;
        tray.visible=order.served;
        centre.material=(upper?liquids:food)[Math.max(0,order.choice)];
        windowSpot.n=order.served?options[order.choice]:upper?L("차 따르기","Pour tea"):L("식판 놓기","Set down lunch");
      }
      refresh();
      spot({id:"order",x:-7.09,z:1.47,r:.76,n:counter,fn(){
        order.choice=(order.choice+1)%2;order.served=false;refresh();
        return upper?(order.choice?L("유자차를 골랐어요. 창가 찻상으로 가세요.","Citron tea selected. Walk to the tea table."):L("녹차를 골랐어요. 창가 찻상으로 가세요.","Green tea selected. Walk to the tea table.")):
          (order.choice?L("치즈돈가스를 골랐어요. 창가로 가세요.","Cheese cutlet selected. Walk to the window."):L("정식을 골랐어요. 창가로 가세요.","Set meal selected. Walk to the window."));
      }});
      c.anim((t,dt)=>{
        if(progress>=1)return;
        progress=Math.min(1,progress+dt*1.35);
        if(upper){
          centre.position.y=.04+.089*progress;
          // c.cyl scales a unit cylinder. Keep the tea inside the tapered cup.
          centre.scale.x=centre.scale.z=.077+.028*progress;
        }
        else tray.position.z=-6.32+.3*(1-progress)**2;
      });
      spot({id:"view",x:6,z:-6.15,r:.75,n:L("오리 지켜보기","Watch the ducks"),fn(){
        watch();return L("오리 두 마리가 물살을 가르며 다가와요.","Two ducks paddle into view.");
      }});
      c.host({key:id,role:upper?"prof":"student",x:-2.16,z:5.64,dir:1.74,top:upper?"#655544":"#9b3924",
        name:upper?L("교수와 대화","Talk to a professor"):L("학생과 대화","Talk to a student"),
        lines:[L("왼쪽 카운터를 한 번 더 누르면 메뉴가 바뀌어요.","Use the counter again to change your selection."),
          L("오른쪽 끝 창가에 서면 오리가 헤엄치는 모습이 잘 보여요.","The far right window is a good spot to watch the ducks.")]});
      solid(-2.35,-1.97,5.46,5.82);
    }
  });
}
// An open wall and separate planes for the distant ridges, shore and water.
// No external scenery downloads, second renderer or reflection pass.
function vista(c,upper,flat,rand){
  const {TH:T,scene,box:B,panel:P,cyl:C,tex,low,mat:M}=c;
  const y=upper?-6.9:-3.4;
  const sky=flat(0xffffff,tex(1536,512,(g,w,h)=>{
    const f=g.createLinearGradient(0,0,0,h);
    f.addColorStop(0,"#73b5e8");f.addColorStop(.62,"#e2f5ff");g.fillStyle=f;g.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){
      g.fillStyle=["#89aec7","#688d99","#517c7d","#315c56"][i];
      g.beginPath();g.moveTo(0,h);
      for(let x=0;x<=w;x++){
        const v=260+i*53+37*Math.sin(.009*x+i*1.6)+18*Math.cos(.019*x)+7*Math.sin(.046*x+i)+rand()*(4+i*2);
        g.lineTo(x,v);
      }
      g.lineTo(w,h);g.fill();
    }
  }));
  P(106,34,sky,0,y+15,-39);
  const water=flat(0xffffff,tex(1024,512,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,"#224f49");grad.addColorStop(.36,"#529088");grad.addColorStop(.8,"#6fabb2");grad.addColorStop(1,"#366e78");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    for(let i=0;i<11000;i++){
      g.fillStyle=i%2?"#dcfff433":"#16505433";
      g.fillRect(rand()*w,rand()*h,rand()*16+1,rand()*1.3+.34);
    }
  },3,1));
  P(90,28,water,0,y,-20,{rx:-pi/2});
  const shore=M(0xb29c7d),trunk=M(0x523826),stone=M(0x787970);
  B(92,1.1,5,shore,0,y+.04,-33,off);
  B(92,1,4,shore,0,y+.1,-8,off);
  for(let i=-31;i<=31;i++){
    B(1.3,.54+rand()*.49,1.14,stone,i*1.12,y+.26,-30.65+rand()*.25,{ry:rand()*.62,cast:false});
  }
  for(const s of sides){
    B(32,.92,23,shore,29.45*s,y+.1,-20,off);
    for(let i=0;i<23;i++){
      B(1.14,.8+rand()*.53,1.27,stone,s*(13.63+Math.sin(i*.46)*.6),y+.18,-31+i,{ry:rand()*.8,cast:false});
    }
  }
  const season=PlayKit.season();
  const palette=season==="autumn"?[0xa44322,0xb97028,0xbbaa30,0x86382a]:
    season==="spring"?[0x477e48,0x6d9d47,0xffc6c9,0x2c6641]:[0x3a643d,0x4f7740,0x20483e,0x618349];
  const flecks=tex(256,128,g=>{
    g.fillStyle="#dadad2";g.fillRect(0,0,256,128);
    for(let i=0;i<3200;i++){
      g.fillStyle=i%2?"#35413157":"#ffffd673";g.fillRect(rand()*256,rand()*128,2+rand()*4,2);
    }
  });
  const leaves=palette.map(a=>M(a,.92,{map:flecks,vertexColors:true}));
  const crown=new T.IcosahedronGeometry(1,low?1:2),pos=crown.attributes.position;
  const colors=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),v=pos.getY(i),z=pos.getZ(i);
    const k=1+.14*Math.sin(8*x+3*z)*Math.cos(11*v+z),shade=.81+v*.43;
    pos.setXYZ(i,x*k,v*k,z*k);colors.push(shade,shade,shade);
  }
  crown.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  function tree(x,z,h,i){
    C(.115,.23,h,trunk,x,y+h/2,z,off);
    const m=leaves[i%4];
    for(let j=-1;j<=1;j++){
      if(j)C(.06,.106,1.94,trunk,x+j*.62,y+h-.56,z,{rz:-j*.74,cast:false});
      const obj=c.add(new T.Mesh(crown,m),x+j*1.42,y+h+(j?0:1.3)+rand()*.47,z+rand()-.5,{ry:rand()*pi,cast:false});
      obj.scale.set(1.66+rand()*.75,1.32+rand()*.84,1.8);
    }
  }
  for(let i=-11;i<=11;i++)tree(i*3.33,-34+rand(),3.4+rand()*2.4,i+11);
  for(const s of sides)for(let i=0;i<8;i++)tree(s*(14.95+rand()),-9-i*3,3.8+rand()*1.83,i);
  const glow=flat(0xffdfa4);
  for(let i=-6;i<=6;i++){
    C(.055,.067,2.46,trunk,i*5,y+1.72,-31,off);
    B(.33,.51,.33,glow,i*5,y+3,-31,off);
  }
  const sun=new T.DirectionalLight(0xffefd5,2.1);
  sun.position.set(-5,9,-12);scene.add(sun);
  if(!low){
    sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.014;
    Object.assign(sun.shadow.camera,{left:-13,right:13,top:11,bottom:-11,near:.1,far:38});
  }
  const reflected=flat(0xffd382,tex(128,256,g=>{
    for(let i=0;i<340;i++){
      const a=rand(),w=rand()*(10+a*28);
      g.fillStyle="rgba(255,255,255,"+(.72*(1-a))+")";
      g.fillRect(64+(rand()-.5)*a*68-w/2,a*256,w,2);
    }
  },5,1));
  reflected.transparent=true;reflected.depthWrite=false;
  const glints=P(25,6,reflected,0,y+.006,-27.38,{rx:-pi/2});
  glints.userData.live=true;
  const wake=flat(0xcde9da);
  wake.transparent=true;wake.opacity=.7;wake.depthWrite=false;
  const body=M(0xe2d7ba),head=M(0x175046),beak=M(0xfab23a);
  const ducks=sides.map(s=>{
    const d=c.group(0,y+.02,-17);
    d.userData.live=true;
    const o={to:d,cast:false};
    C(.215,.15,.24,body,0,.11,0,o).scale.z*=1.83;
    C(.127,.118,.23,head,0,.32,.23,o);
    B(.142,.047,.17,beak,0,.301,.4,o);
    for(const i of sides)B(.036,.014,1.35,wake,i*.39,.008,-.61,{...o,ry:-i*.36});
    return d;
  });
  // One animated surface for rain rings instead of an object per drop.
  const ripples=flat(0xffffff,tex(256,256,g=>{
    g.strokeStyle="#ddfaff";g.lineWidth=1.5;
    for(let i=0;i<36;i++){
      g.beginPath();g.arc(rand()*256,rand()*256,2+rand()*6,0,pi*2);g.stroke();
    }
  },5,4));
  ripples.depthWrite=false;ripples.transparent=true;
  const rain=P(26,20,ripples,0,y+.009,-20,{rx:-pi/2});
  rain.userData.live=true;
  let next=0,until=-1,clock=0,focus=0;
  c.anim((t,dt)=>{
    clock=t;
    focus+=((t<until?1:0)-focus)*(1-Math.exp(-dt*.82));
    for(let i=0;i<2;i++){
      const d=ducks[i],a=t*.19+i*.22;
      const x=(1-focus)*8*Math.sin(a)+focus*(5.3+i*1.36+.26*Math.sin(a));
      const z=(1-focus)*(-20+3.6*Math.cos(a))+focus*(-16.8-i*1.7+.52*Math.cos(a));
      const dx=x-d.position.x,dz=z-d.position.z;
      if(dx*dx+dz*dz>1e-8)d.rotation.y=Math.atan2(dx,dz);
      d.position.set(x,y+.027+.012*Math.sin(t*3+i),z);
    }
    if(glints.visible)reflected.map.offset.x=.03*Math.sin(t*2.7);
    water.map.offset.x=.011*Math.sin(t*.69)+.004*Math.cos(t*1.48);
    if(rain.visible){
      const frame=Math.floor(t*6);
      ripples.map.offset.set(frame*.327%1,frame*.619%1);
      ripples.opacity=.22+.12*Math.sin(12*t);
    }
    if(t<next)return;next=t+1;
    const hour=PlayKit.hour(),night=hour<6||hour>=19,wet=PlayKit.rain(),dusk=hour<8||hour>=17;
    const tint=night?0x213765:wet?0x9eacbd:dusk?0xffaa75:0xffffff;
    rain.visible=wet;
    glints.visible=night||dusk;reflected.opacity=night?.82:.45;
    for(let i=0;i<leaves.length;i++)leaves[i].color.setHex(palette[i]).multiplyScalar(night?.16:wet?.72:1);
    for(const m of [stone,shore,trunk,body,head,beak])m.color.setHex(m.userData.base??=m.color.getHex()).multiplyScalar(night?.26:wet?.77:1);
    sky.color.setHex(tint);water.color.setHex(tint);
    glow.color.setHex(night||dusk?0xffdc85:0xdde0cf);
    sun.position.x=(hour-12)*1.27;
    sun.color.setHex(wet||night?0xa2b7eb:dusk?0xffaa68:0xfff1dd);
    sun.intensity=night?.22:wet?.89:dusk?1.38:2.08;
    wake.opacity=night?.23:.68;
  });
  return ()=>{until=clock+12;};
}
})();
