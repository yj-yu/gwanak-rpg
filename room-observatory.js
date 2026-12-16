/* SNU Astronomy public event 174965 lists a tour of 46 and viewing
   through a 1 m telescope. Visitor route, floor assignments, sky and
   instruments are game interpretations. No real sky or tracking data. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-observatory"])return;
const {L}=PlayKit,pi=Math.PI,tau=pi*2,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const hall=L("46동 관측 안내실","Bldg 46 Hall"),dome=L("46동 관측 돔","Bldg 46 Dome");
const target=L("관측 대상","Target"),journal=L("관측 일지","Logbook"),eye=L("접안부","Eyepiece");
const names=[L("달","Moon"),L("토성","Saturn"),L("나선 은하","Spiral galaxy")];
const angles=[-.48,0,.51];
const orbit=L("공전 모형","Orrery"),exit=L("출구","Exit");
const liftUp=L("2층 관측 돔","2F Dome"),liftDown=L("1층 안내실","1F Hall");
function random(seed){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}
for(const upper of [false,true]){
  const id=upper?"gw-dome":"gw-observatory",to=upper?"gw-observatory":"gw-dome";
  const lift=upper?liftDown:liftUp,dx=upper?3.7:4.7,dz=upper?3.7:4.44;
  Rooms.register(id,{
    dong:"46",floor:upper?2:1,batch:true,first:true,icon:"🔭",n:upper?dome:hall,
    sub:upper?L("접안부에서 두 원이 겹칠 때 초점을 맞춰요","At the eyepiece, match the two circles"):
      L("왼쪽에서 관측 대상을 고르고 2층으로 가세요","Pick a target on the left, then take the lift"),
    h:upper?10.6:4.1,bounds:{x0:-7,x1:7,z0:upper?-7:-6,z1:upper?7:6},
    spawn:{x:0,z:upper?4.81:4.02,cam:0,pitch:upper?-.31:.04},
    liftSpawn:{x:upper?2.99:4.7,z:upper?3.36:3.15,cam:upper?.71:.54,pitch:upper?-.23:.05},
    cams:[
      upper?{id:"scope",walk:"scope",n:eye,pitch:-.34}:{id:"orbit",walk:"orbit",n:orbit,pitch:.14},
      {id:"target",walk:"target",n:target,pitch:0},
      upper?{id:"sky",pos:[-3.4,1.28,4.64],look:[0,3.98,-1.25],n:L("돔 전경","Dome view")}:
        {id:"journal",walk:"journal",n:journal},
      {id:"lift",walk:"lift",n:lift,yaw:upper?-pi*.75:pi,pitch:-.19},
      {id:"exit",walk:"exit",n:exit,yaw:pi,pitch:-.18}
    ],
    build(c){
      const {TH:T,scene,low,mat:M,box:B,cyl:C,panel:P,tex,spot,solid,visitData:data}=c;
      data.target??=0;data.seen??=0;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const navy=M(0x13273d),steel=M(0x647287,.36),white=M(0xf2f1e9,.35);
      const rim=M(0xd29549,.36),dark=M(0x18212a),gold=flat(0xffc166),light=flat(0xfff4cd);
      const rand=random(46);
      const floor=tex(1024,1024,(g,w,h)=>{
        g.fillStyle=upper?"#26374a":"#c3b7a4";g.fillRect(0,0,w,h);
        for(let i=0;i<24000;i++){
          g.fillStyle=i%2?"#13214018":"#fff3bf21";g.fillRect(rand()*w,rand()*h,2,1.6);
        }
        g.translate(w/2,h/2);g.scale(w/14,h/(upper?14:12));
        g.strokeStyle=upper?"#83acbd":"#665440";g.lineWidth=.026;
        for(const r of [1.62,1.69,2.23,3.15,5.64,5.71]){
          g.beginPath();g.arc(0,0,r,0,tau);g.stroke();
        }
        for(let i=0;i<120;i++){
          g.fillStyle=upper?"#ffcc79":"#8c673b";g.fillRect(-.016,5.35,.032,i%5?.09:.24);g.rotate(tau/120);
        }
        for(const [x,z,r] of [[0,0,2.1],[-4,upper?-.27:-3.65,1.5],[4,upper?-.27:-3.65,1.5]]){
          const a=g.createRadialGradient(x,z,0,x,z,r);
          a.addColorStop(0,"#030916d7");a.addColorStop(1,"#03091600");
          g.fillStyle=a;g.fillRect(x-r,z-r,r*2,r*2);
        }
      });
      c.shell({floor:M(0xffffff,.52,{map:floor}),wall:upper?navy:0xd8d5cc,ceil:upper?navy:0xe6e4d8,
        lights:[],amb:upper?1.28:1.51,sky:upper?0xc4d9ff:0xfff8ed,ground:0xabb1c2});
      const sun=new T.DirectionalLight(upper?0xc3dfff:0xffecd2,2.05);
      sun.position.set(-5,10,5);scene.add(sun);
      if(!low){
        sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.015;
        Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.2,far:34});
      }
      function sign(text,x,y,z,width,ry=0){
        const map=tex(384,84,(g,w,h)=>{
          g.fillStyle="#102339";g.fillRect(0,0,w,h);g.fillStyle="#fec468";g.fillRect(0,0,7,h);
          g.font="bold 45px sans-serif";g.textAlign="center";g.fillStyle="#fff6df";g.fillText(tr(text),w/2,59,w-28);
        });
        P(width,width*84/384,flat(0xffffff,map),x,y,z,{ry});
      }
      // The ground-floor exit and the dome exit both restore the original host.
      for(const elevator of [false,true]){
        const a=upper&&elevator?pi/4:0,x=elevator?(upper?4.66:dx):0,z=upper?6.59*Math.cos(a):5.83;
        const q=c.group(x,0,z,a),o={to:q,cast:false};
        B(2.11,2.88,.21,dark,0,1.44,0,o);
        for(const s of sides){
          B(.973,2.43,.046,elevator?steel:navy,s*.5,1.22,-.118,o);
          B(.04,.61,.068,rim,s*.168,1.23,-.16,o);
          B(.034,2.5,.027,gold,s*.994,1.25,-.16,o);
        }
        sign(elevator?lift:exit,x-.19*Math.sin(a),2.67,z-.19*Math.cos(a),1.78,pi+a);
        sign(elevator?(upper?"▼ 1F":"▲ 2F"):exit,x-.18*Math.sin(a),1.83,z-.18*Math.cos(a),.74,pi+a);
        if(!upper)solid(x-1.06,x+1.06,z-.2,6);
      }
      spot({id:"exit",x:0,z:upper?5.53:4.99,r:.34,n:L("천문대 나가기","Leave the observatory"),fn(){Rooms.close();return false;}});
      spot({id:"lift",x:dx,z:dz,r:.63,n:lift,fn(){IndoorAccess.goFloor(id,to);return false;}});
      const kit={...c,navy,steel,white,rim,dark,gold,light,flat,sign,sun};
      if(upper)buildDome(kit);else buildHall(kit);
      const z=upper?-.26:-3.69;
      const screen=tex(512,256,()=>{}),g=screen.image.getContext("2d");
      function update(){
        if(upper){
          const a=angles[data.target],rear=2.055*Math.sin(.91);
          c.def.cams[0].yaw=Math.atan2(-rear*Math.sin(a),2.73-rear*Math.cos(a));
        }
        g.fillStyle="#071729";g.fillRect(0,0,512,256);
        g.textAlign="center";g.font="bold 32px sans-serif";g.fillStyle="#a1bed7";g.fillText(tr(target),256,49,454);
        g.fillStyle="#ffcc80";g.font="bold 56px sans-serif";g.fillText(tr(names[data.target]),256,148,462);
        for(let i=0;i<3;i++){
          g.beginPath();g.arc(210+i*46,209,i===data.target?11:6,0,tau);
          g.fillStyle=i===data.target?"#ffb750":"#87a8c0";g.fill();
        }
        screen.needsUpdate=true;
      }
      B(1.96,.96,.73,navy,-4,.48,z);B(2.04,.075,.82,steel,-4,1,z);
      B(1.92,1.01,.1,dark,-4,1.65,z);P(1.82,.91,flat(0xffffff,screen),-4,1.65,z+.058);
      for(let i=-1;i<=1;i++)C(.047,.05,.04,i?light:gold,-4+i*.18,1.06,z+.22,off);
      solid(-5.04,-2.96,z-.46,z+.46);update();
      spot({id:"target",x:-4,z:z+2.87,r:.91,n:L("다음 관측 대상","Next target"),fn(){
        data.target=(data.target+1)%3;update();
        return tr(names[data.target])+"  /  "+tr(upper?eye:liftUp);
      }});
      const nx=upper?2.95:-2.27,nz=upper?.23:1.03;
      c.host({key:id,role:upper?"prof":"student",top:upper?"#86443a":"#275a85",x:nx,z:nz,dir:upper?-1.04:.84,
        name:L("천문대 해설사와 대화","Talk to a guide"),
        lines:upper?[L("접안부에서 흰 원과 금빛 원을 겹쳐 보세요.","At the eyepiece, line up the white and gold circles."),
          L("관측을 마치면 1층 일지에 그림이 남아요.","Your sightings appear in the downstairs logbook.")]:
          [L("왼쪽에서 대상을 정하고 출구 옆 승강기를 타세요.","Pick a target on the left. The lift is by the exit."),
           L("오른쪽 일지에는 이번 방문에서 본 천체만 기록돼요.","The logbook on the right shows sightings from this visit.")]});
      solid(nx-.21,nx+.21,nz-.21,nz+.21);
    }
  });
}

function buildHall(c){
  const {TH:T,box:B,cyl:C,panel:P,tex,mat:M,flat,light,rim,navy,white,steel,sign,sun,visitData:data}=c;
  const view=flat(0xffffff,tex(768,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#70b9ec");grad.addColorStop(1,"#fff8ec");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    const rnd=random(46);
    for(let j=0;j<5;j++){
      g.fillStyle=["#99bcca","#748f9e","#537476","#395b4c","#244337"][j];
      g.beginPath();g.moveTo(0,h);
      for(let i=0;i<=w;i++)g.lineTo(i,108+25*j+31*Math.sin(.012*i+j)+9*Math.sin(.049*i)+rnd()*(2+j*3));
      g.lineTo(w,h);g.fill();
    }
  }));
  for(const s of sides){
    P(9.8,2.36,view,s*6.92,2.04,0,{ry:-s*pi/2});
    for(let i=-4;i<=4;i++)B(.105,2.46,.057,navy,s*6.82,2.04,i*1.21,off);
    for(const y of [.83,3.26])B(.15,.093,9.91,navy,s*6.82,y,0,off);
    for(let i=0;i<5;i++)B(1.82,.049,.24,light,s*3.72,3.96,-4.8+i*2.4,off);
    for(let i=0;i<20;i++)B(.061,3.92,.14,rim,s*(1.76+.24*i),1.96,-5.86,off);
    B(.77,.12,2.43,navy,s*5.97,.43,1.01);
    for(const j of sides)B(.56,.39,.12,steel,s*5.97,.2,1.01+j*.9);
    c.solid(s*5.54,s*6.42,-.24,2.28);
  }
  const banner=tex(768,320,(g,w,h)=>{
    sky(g,w,h,950);
    g.fillStyle="#ffe6ab";g.font="bold 63px sans-serif";g.textAlign="center";
    g.fillText(tr(L("관악의 밤하늘","Night over Gwanak")),384,148,670);
    g.font="38px monospace";g.fillStyle="#b7ddff";g.fillText("SNU   /   46",384,222);
  });
  P(4.91,2.05,flat(0xffffff,banner),0,2.59,-5.69);
  C(1.54,1.57,.22,navy,0,.12,0,{seg:64});
  C(1.43,1.39,.49,steel,0,.47,0,{seg:64});
  C(1.52,1.52,.065,rim,0,.744,0,{seg:64});
  C(1.49,1.49,.049,navy,0,.8,0,{seg:64});
  c.solid(-1.54,1.54,-1.54,1.54);
  const sphere=new T.SphereGeometry(1,24,16);
  const ball=(m,x,y,z,r,to)=>{
    const b=c.add(new T.Mesh(sphere,m),x,y,z,{to,cast:false});b.scale.setScalar(r);return b;
  };
  ball(flat(0xffca55),0,1.41,0,.26);C(.037,.067,.58,rim,0,1.116,0);
  const arms=[];
  for(let i=0;i<4;i++){
    const r=.48+i*.297;
    c.add(new T.Mesh(new T.TorusGeometry(r,.007,5,72),rim),0,.838,0,{rx:pi/2,cast:false});
    const arm=c.group(0,0,0);arm.userData.live=true;arms.push(arm);
    C(.014,.03,.43+i*.121,rim,r,1.047+i*.0605,0,{to:arm});
    ball(M([0xbaac98,0xe6904b,0x549ee6,0xd65930][i]),r,1.263+i*.121,0,[.055,.087,.112,.068][i],arm);
  }
  let running=true,next=0;
  c.anim((t,dt)=>{
    if(running)for(let i=0;i<4;i++)arms[i].rotation.y+=dt*.53/(.48+i*.297)**1.5;
    if(t<next)return;next=t+1;
    const h=PlayKit.hour(),night=h<6||h>=19,wet=PlayKit.rain(),dusk=h<8||h>=17;
    sun.position.x=h<12?-6:6;sun.intensity=night?.44:wet?1.07:1.97;
    sun.color.setHex(wet||night?0xb7d3ff:dusk?0xffb374:0xfff1dc);
    view.color.setHex(night?0x233664:wet?0x889cb4:dusk?0xffa05d:0xffffff);
  });
  c.spot({id:"orbit",n:L("공전 모형 멈추기","Pause orrery"),x:0,z:2.66,r:.56,fn(s){
    running=!running;s.n=running?L("공전 모형 멈추기","Pause orrery"):L("공전 모형 돌리기","Start orrery");
    return L("안쪽 행성일수록 한 바퀴를 빨리 돌아요.","Inner planets complete an orbit sooner.");
  }});
  const log=tex(640,480,(g,w,h)=>{
    sky(g,w,h,430);
    g.textAlign="center";g.font="bold 47px sans-serif";g.fillStyle="#ffd794";
    g.fillText(tr(journal),w/2,73,555);
    for(let i=0;i<3;i++){
      const seen=data.seen&(1<<i);
      g.fillStyle=seen?"#68ebce":"#d1dbec";g.font="bold 40px sans-serif";g.fillText(tr(names[i]),w/2,170+i*118,280);
      g.beginPath();g.arc(112,153+i*118,43,0,tau);g.strokeStyle=g.fillStyle;g.lineWidth=3;g.stroke();
      if(seen){g.save();g.translate(112,153+i*118);g.scale(.16,.16);object(g,i);g.restore();}
      g.fillText(seen?"✓":"—",528,170+i*118);
    }
  });
  B(2.39,2.48,.19,navy,4,1.24,-3.7);P(2.28,1.71,flat(0xffffff,log),4,1.53,-3.59);
  c.solid(2.79,5.21,-3.84,-3.54);
  c.spot({id:"journal",x:4,z:-.26,r:.81,n:L("이번 방문 기록 읽기","Read this visit’s log"),fn(){
    const seen=names.filter((_,i)=>data.seen&(1<<i));
    return seen.length?tr(journal)+"  "+seen.length+"/3  "+seen.map(tr).join(", "):
      L("아직 비어 있어요. 2층 접안부에서 초점을 맞춰 보세요.","No sightings yet. Focus at the eyepiece on 2F.");
  }});
}

function buildDome(c){
  const {TH:T,box:B,cyl:C,tex,mat:M,flat,light,rim,navy,white,steel,dark,gold,visitData:data}=c;
  const R=6.84,H=3.08,step=tau/40;
  for(let i=0;i<40;i++){
    const a=step*i,x=Math.sin(a),z=Math.cos(a),o={ry:a,cast:false};
    B(1.09,H,.16,i%5?steel:navy,R*x,H/2,R*z,o);
    B(.063,H,.14,navy,(R-.13)*x,H/2,(R-.13)*z,o);
    for(const y of [.22,H-.15])B(1.06,.033,.051,gold,(R-.22)*x,y,(R-.22)*z,o);
    for(let j=0;j<2;j++){
      const b=a+j*step/2,d=b+step/2;
      c.partition(R*Math.sin(b),R*Math.sin(d),R*Math.cos(b),R*Math.cos(d));
    }
  }
  const stars=flat(0xffffff,tex(1536,512,(g,w,h)=>sky(g,w,h,2600)));stars.side=T.BackSide;
  c.add(new T.Mesh(new T.SphereGeometry(6.96,56,20,0,tau,0,pi/2),stars),0,H,0,off);
  const metal=M(0x94aac5,.6,{side:T.BackSide,map:tex(128,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,w,0);
    for(const [p,color] of [[0,"#334252"],[.12,"#8798a5"],[.91,"#a4b3c5"],[1,"#475968"]])grad.addColorStop(p,color);
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle="#24394e";g.fillRect(0,0,6,h);
    for(let i=0;i<4;i++)g.fillRect(0,i*64,w,1);
  },26,1)});
  const mount=c.group();mount.userData.live=true;
  const gap=.41;
  c.add(new T.Mesh(new T.SphereGeometry(R,56,20,-pi/2+gap,tau-2*gap,0,pi/2),metal),0,H,0,{to:mount,cast:false});
  for(const s of sides){
    const rail=c.group(0,H,0,s*gap,mount);
    c.add(new T.Mesh(new T.TorusGeometry(R-.055,.036,6,32,0.5*pi),gold),0,0,0,{to:rail,ry:pi/2,cast:false});
  }
  C(1.38,1.43,.29,navy,0,.15,0,{seg:48});
  C(1.34,1.34,.044,gold,0,.31,0,{seg:48});
  C(.96,1.29,.73,steel,0,.69,0,{seg:48});
  C(1.19,1.19,.22,navy,0,1.15,0,{seg:48});
  c.solid(-1.44,1.44,-1.44,1.44);
  for(const s of sides){
    const to=mount;
    B(.35,2.07,.84,white,s*.91,2.28,0,{to});
    B(.058,1.59,.86,steel,s*.91,2.13,0,{to});
    C(.49,.49,.61,navy,s*.92,3.31,0,{rz:pi/2,to,seg:32});
    C(.3,.3,.055,rim,s*1.24,3.31,0,{rz:pi/2,to,seg:32});
  }
  const tube=c.group(0,3.31,0,0,mount);tube.rotation.x=-.91;
  const band=(r,h,y,m)=>C(r,r,h,m,0,y,0,{to:tube,seg:40});
  band(.647,2.68,.13,white);
  for(const y of [-1.21,-.65,.64,1.49])band(.682,.114,y,navy);
  for(const y of [-1.3,1.4])band(.66,.034,y,rim);
  band(.568,.18,-1.38,steel);band(.29,.28,-1.58,dark);
  band(.18,.29,-1.85,navy);band(.2,.075,-2,gold);
  band(.135,.034,-2.055,dark);
  for(let i=0;i<8;i++)C(.026,.026,.8,steel,.59*Math.sin(i*pi/4),1.92,.59*Math.cos(i*pi/4),{to:tube});
  band(.656,.16,2.31,white);band(.57,.022,2.4,dark);
  C(.08,.08,.95,rim,.52,-.68,.52,{to:tube});
  let yaw=angles[data.target];
  c.anim((t,dt)=>{
    yaw+=(angles[data.target]-yaw)*(1-Math.exp(-dt*3));
    mount.rotation.y=yaw;
  });
  c.spot({id:"scope",x:0,z:2.73,r:.8,n:L("접안부로 보기","Look through the eyepiece"),fn(){
    eyepiece(c);return false;
  }});
}

function sky(g,w,h,count){
  const rnd=random(86),grad=g.createLinearGradient(0,0,w,h);
  grad.addColorStop(0,"#010717");grad.addColorStop(.54,"#19294c");grad.addColorStop(1,"#080d1a");
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(let i=0;i<count;i++){
    const k=.6+2*rnd()**6;
    g.fillStyle=["#f7d698","#87b6f1","#eff6ff"][i%3];g.globalAlpha=.25+.75*rnd();
    g.fillRect(w*rnd(),h*rnd(),k,k);
  }
  g.globalAlpha=1;
}
function object(g,i){
  const rnd=random(207);
  const disc=(x,y,r,color)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill();
  };
  if(i===2){
    g.rotate(-.51);g.scale(1,.59);
    for(let j=0;j<12500;j++){
      const r=rnd()**.78*194,a=j%2*pi+.025*r+1.08*(rnd()+rnd()-1);
      g.globalAlpha=(1-r/208)*.68;
      disc(r*Math.cos(a),r*Math.sin(a),.5+3*rnd()**3,j%4?"#a5caff":"#ffc69e");
    }
    g.globalAlpha=1;
    const glow=g.createRadialGradient(0,0,3,0,0,60);
    glow.addColorStop(0,"#ffffec");glow.addColorStop(1,"#ffaf5500");disc(0,0,60,glow);
    return;
  }
  g.rotate(i?-.34:.37);
  const ring=a=>{
    for(let j=114;j<198;j+=2){
      g.beginPath();g.ellipse(0,0,j,j*.247,0,a,a+pi);
      g.lineWidth=2;g.strokeStyle=j>163&&j<171?"#392f28a0":j%6?"#e6cb9ec9":"#a59883ce";g.stroke();
    }
  };
  if(i)ring(pi);
  const r=i?87:154;
  g.save();disc(0,0,r,i?"#e4c494":"#d5d5cf");g.clip();
  if(i){
    for(let y=-r;y<r;y+=4){
      g.fillStyle=["#a56739aa","#e1ae76a1","#fff8cec0","#85644f98"][Math.floor(rnd()*4)];
      g.fillRect(-r,y,2*r,1+3*rnd());
    }
  }else{
    for(let j=0;j<2200;j++){
      const x=2*r*(rnd()-.5),y=2*r*(rnd()-.5),s=j<24?14+22*rnd():1+7*rnd()**4;
      disc(x,y,s,"#fff9ec66");disc(x-s*.16,y-s*.23,s,"#33384d42");
    }
  }
  const shade=g.createRadialGradient(-r*.56,-r*.37,0,-r*.44,-r*.32,1.42*r);
  shade.addColorStop(0,"#fffee72d");shade.addColorStop(.6,"#18233927");shade.addColorStop(.94,"#080f21ed");
  disc(0,0,r,shade);g.restore();
  if(i)ring(0);
}

function eyepiece(c){
  const data=c.visitData,i=data.target;
  function layer(n){const a=document.createElement("canvas");a.width=a.height=n;return a;}
  const lens=layer(640),sharp=layer(640),soft=layer(40),g=lens.getContext("2d"),p=sharp.getContext("2d");
  sky(p,640,640,1050);p.translate(320,320);object(p,i);
  soft.getContext("2d").drawImage(sharp,0,0,40,40);
  const zoomIn=L("확대","Zoom in"),zoomOut=L("축소","Zoom out");
  let phase=0,locked=false,zoom=false,dirty=true,ready=false,miss=0;
  const action={n:L("초점 고정","Lock focus"),fn(s){
    if(locked){zoom=!zoom;s.n=zoom?zoomOut:zoomIn;}
    else if(ready){locked=true;data.seen|=1<<i;s.n=zoomIn;}
    else miss=1.4;
    dirty=true;return false;
  }};
  function draw(dt){
    if(locked&&!dirty)return;
    dirty=false;phase+=dt*1.56;miss-=dt;
    const delta=locked?0:Math.cos(phase),k=zoom?450:320;
    ready=Math.abs(delta)<.23;
    g.fillStyle="#030712";g.fillRect(0,0,640,640);
    g.save();g.translate(320,320);
    g.beginPath();g.arc(0,0,262,0,tau);g.clip();
    g.drawImage(sharp,-k,-k,k*2,k*2);
    if(!locked){
      g.globalAlpha=Math.min(1,Math.abs(delta)*1.34);g.drawImage(soft,-k,-k,k*2,k*2);g.globalAlpha=1;
      for(const r of [217,217+delta*39]){
        g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=4;g.strokeStyle=ready?"#69ffb7":r===217?"#ffbf63":"#fafcff";g.stroke();
      }
    }
    g.restore();
    g.textAlign="center";g.fillStyle="#f3cf91";g.font="bold 32px sans-serif";
    g.fillText(tr(names[i])+"  /  "+tr(L("모의 관측","Simulation")),320,40,590);
    g.fillStyle=ready?"#69ffb7":"#f4f6ff";g.font="bold 28px sans-serif";
    g.fillText(tr(locked?L("일지에 기록했어요. 이동하면 돌아가요.","Logged. Move to return."):
      miss>0?L("초록색으로 바뀔 때 눌러 보세요.","Press when the circles turn green."):
      L("두 원이 겹치면 눌러요","Tap when the circles meet")),320,622,600);
  }
  draw(0);c.inspect(lens,action,draw);
}
})();
