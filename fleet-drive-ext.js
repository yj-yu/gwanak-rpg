// Enhanced road handling, rolling/steering wheels, 1st-person cockpit view, and mobile wheel/pedal controls.
// Adapted from yj-yu/koreaworld-rpg (commits 251f7467, 55651251, f279c57d, e4b386a9, 00728cff) for gwanak-rpg (+Z forward).
(function(){
"use strict";
const T=window.THREE;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const L=(k,e)=>window.I18N&&I18N.L?I18N.L(k,e):k;

/* ───────── 1. 속도 감응 조향 및 차체 동역학 (handling) ───────── */
function steerRoad(D,spec,input,dt,slide){
  const speed=Math.abs(D.v||0),bus=spec.id==="shuttle",moto=spec.kind==="moto";
  const base=Math.max(1.3,spec.wb||spec.len*(bus?.62:.61));
  const grip=bus?5.2:moto?10.5:(spec.height||1.5)>1.62?8:9.5;
  const maxSteer=spec.steer||(moto?.56:.46);
  const maxAngle=Math.min(maxSteer/(1+speed/38),Math.atan2(1.9*grip*base,speed*speed+1e-6));
  const cur=D.steerRad||0;
  const rate=input*cur<0?12:input?10-Math.min(4,speed*.14):13;
  const target=clamp(input,-1,1)*maxAngle;
  const next=cur+(target-cur)*-Math.expm1(-dt*rate*(bus?.78:1));
  D.steerRad=next;
  D.steer=clamp(next/Math.max(.2,maxSteer),-1,1);
  const yaw=Math.tan(next)*(D.v||0)/base;
  const load=yaw*speed/grip;
  return yaw/Math.sqrt(1+load*load)*(slide?1.55:1);
}

function bodyDynamics(D,spec,acc,brk,drift,dt){
  const speed=Math.abs(D.v||0),moto=spec.kind==="moto",bus=spec.id==="shuttle";
  const steerRad=D.steerRad||0;
  // +Z forward, +X left: braking pitches nose down (+rotX), accel squats nose up (-rotX).
  // Turning left (steerRad < 0, v > 0): cars lean right (+rotZ), moto leans left (-rotZ).
  const dir=D.v<0?-1:1;
  const leanTarget=moto
    ? clamp(steerRad*dir*Math.min(1,speed/18)*.62,-.42,.42)
    : clamp(-steerRad*dir*Math.min(1,speed/26)*(bus?.08:.12)-(drift||0)*.075,-.085,.085);
  const pitchTarget=(!moto&&speed>.6)
    ? clamp((brk*.034-acc*.018)*Math.min(1,speed/4)*(bus?.75:1),-.035,.055)
    : 0;
  const k=1-Math.exp(-dt*11);
  D.dynRoll=(D.dynRoll||0)+(leanTarget-(D.dynRoll||0))*k;
  D.dynPitch=(D.dynPitch||0)+(pitchTarget-(D.dynPitch||0))*k;
  return {pitch:D.dynPitch,roll:D.dynRoll};
}

/* ───────── 2. 바퀴 회전 및 앞바퀴 조향 (wheelRig) ───────── */
function wheelRig(model){
  const kit=window.FleetKit?.wheelRig?.(model);if(kit)return kit;// 블렌더로 만든 차는 바퀴가 따로 있다
  const body=model?.getObjectByName?.("body");
  const wheels=body?.userData?.wheels;
  if(!body||!wheels?.length||!body.geometry?.attributes?.position)return null;
  if(body.userData._wheelRelease)body.userData._wheelRelease();
  const baseGeo=body.geometry;
  const basePos=baseGeo.attributes.position.array;
  const baseNorm=baseGeo.attributes.normal?.array;
  let minI=Infinity,maxEnd=0;
  for(const w of wheels){if(w.i<minI)minI=w.i;if(w.end>maxEnd)maxEnd=w.end;}
  if(minI<0||maxEnd>basePos.length)return null;
  const cloned=baseGeo.clone();
  body.geometry=cloned;
  // Traffic keeps this handle when a kit replaces the temporary body.
  // Keep all references to the old geometry in one releasable state.
  let drive={body,wheels,baseGeo,basePos,baseNorm,cloned,dstPos:cloned.attributes.position,dstNorm:cloned.attributes.normal};
  let angle=0,lastSteer=NaN,next=null;
  const r0=wheels[0].r||.34;
  function update(travel,steerRad=0){
    // 달리는 사이에 블렌더 모양으로 갈아입었으면 새 바퀴를 굴린다
    if(!drive)return void (next||=window.FleetKit?.wheelRig?.(model))?.update(travel,steerRad);
    const {wheels,basePos,baseNorm,dstPos,dstNorm}=drive;
    if(dstPos.array.length!==basePos.length){release();return;}
    const sAngle=clamp(-steerRad,-.62,.62);
    if(!travel&&Math.abs(lastSteer-sAngle)<1e-4)return;
    lastSteer=sAngle;
    if(travel)angle=(angle+travel/r0)%(Math.PI*2);
    const c=Math.cos(angle),s=Math.sin(angle);
    const outP=dstPos.array,outN=dstNorm?.array;
    for(let k=0;k<wheels.length;k++){
      const w=wheels[k],turn=w.z>0?sAngle:0,u=Math.cos(turn),v=Math.sin(turn);
      const wx=w.x,wy=w.r,wz=w.z;
      for(let i=w.i;i<w.end;i+=3){
        const a=basePos[i]-wx,b=basePos[i+1]-wy,d=basePos[i+2]-wz;
        const f=b*s+d*c;
        outP[i]=wx+a*u+f*v;
        outP[i+1]=wy+b*c-d*s;
        outP[i+2]=wz+f*u-a*v;
      }
      if(baseNorm&&outN){
        for(let i=w.i;i<w.end;i+=3){
          const a=baseNorm[i],b=baseNorm[i+1],d=baseNorm[i+2];
          const f=b*s+d*c;
          outN[i]=a*u+f*v;
          outN[i+1]=b*c-d*s;
          outN[i+2]=f*u-a*v;
        }
      }
    }
    dstPos.clearUpdateRanges();
    dstPos.addUpdateRange(minI,maxEnd-minI);
    dstPos.needsUpdate=true;
    if(dstNorm){
      dstNorm.clearUpdateRanges();
      dstNorm.addUpdateRange(minI,maxEnd-minI);
      dstNorm.needsUpdate=true;
    }
  }
  function release(){
    if(!drive)return;
    const {body,baseGeo,cloned}=drive;
    drive=null;
    if(body.geometry===cloned){body.geometry=baseGeo;cloned.dispose();}
    delete body.userData._wheelRelease;
  }
  body.userData._wheelRelease=release;
  return {update,release,count:wheels.length};
}

/* ───────── 3. 1인칭 운전석 콕핏 및 디지털 계기판 (cockpit) ───────── */
function createCockpit(){
  if(!T)return null;
  let cabin=null,fp=false,lookYaw=0,lookPitch=0,lastLook=0,dragging=false,dragId=null,lastX=0,lastY=0;
  const headEuler=new T.Euler(0,0,0,"YXZ"),turnQ=new T.Quaternion(),fwdQ=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
  const eyeLocal=new T.Vector3(),worldQ=new T.Quaternion();

  function buildCabin(){
    const grp=new T.Group(),orient=new T.Group(),shell=new T.Group();
    grp.name="driver-cabin";
    orient.rotation.y=Math.PI; // Maps -Z interior geometry cleanly onto +Z vehicle forward.
    grp.add(orient);orient.add(shell);
    const parts=()=>{
      const p=[],c=[],color=new T.Color();
      const add=(g,tint,x,y,z,tilt=0)=>{
        g.rotateX(tilt).translate(x,y,z);color.setHex(tint);
        const pos=g.attributes.position,nrm=g.attributes.normal;
        const idx=g.index?g.index.array:null,len=idx?idx.length:pos.count;
        for(let k=0;k<len;k++){
          const i=idx?idx[k]:k;
          const l=.56+.28*nrm.getY(i)+.16*nrm.getZ(i);
          p.push(pos.getX(i),pos.getY(i),pos.getZ(i));
          c.push(color.r*l,color.g*l,color.b*l);
        }
        g.dispose();
      };
      const block=(w,h,d,...rest)=>add(new T.BoxGeometry(w,h,d),...rest);
      function mesh(name){
        const geo=new T.BufferGeometry();
        geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
        geo.setAttribute("color",new T.Float32BufferAttribute(c,3));
        const m=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true}));
        m.name=name;return m;
      }
      return {add,block,mesh};
    };
    const a=parts(),b=parts(),frame=parts();
    a.block(1,.43,.51,0x343940,0,-.567,-.86);
    a.block(1,.021,.48,0x545b65,0,-.35,-.856);
    a.block(1,.012,.015,0xb2bec9,0,-.401,-.602);
    a.block(1,.075,.17,0x303139,0,.36,-.54);
    for(const s of [-1,1]){
      a.block(.037,.86,.065,0x383c44,s*.487,.014,-.79,.6);
      a.block(.06,.48,1.44,0x282e36,s*.47,-.52,-.22);
      a.block(.064,.014,1.4,0x929ba6,s*.47,-.319,-.22);
      for(let j=0;j<4;j++)a.block(.082,.005,.018,0x131821,s*.069,-.42-.01*j,-.599);
    }
    shell.add(a.mesh("dashboard"));
    b.add(new T.TorusGeometry(.18,.019,10,44),0x24272c,0,0,0);
    b.block(.021,.023,.04,0xbcc4cc,0,.18,0);
    b.block(.34,.034,.028,0x343840,0,-.015,0);
    b.block(.31,.006,.03,0xa9b7c1,0,-.028,0);
    b.block(.029,.155,.024,0x60656a,0,-.1,0);
    b.add(new T.CylinderGeometry(.064,.078,.058,16),0x333840,0,0,.002,Math.PI/2);
    const wheel=b.mesh("steering-wheel");
    wheel.position.set(0,-.422,-.474);
    const display=typeof document!=="undefined"?document.createElement("canvas"):null;
    let ctx=null,map=null;
    if(display){
      display.width=384;display.height=128;
      ctx=display.getContext&&display.getContext("2d");
      if(ctx){
        map=new T.CanvasTexture(display);
        map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
      }
    }
    const cluster=new T.Mesh(new T.PlaneGeometry(.332,.111),new T.MeshBasicMaterial(map?{map}:{color:0x171d27}));
    cluster.name="instrument-panel";cluster.position.set(0,-.224,-.692);cluster.rotation.x=-.33;
    frame.block(.35,.129,.035,0x10161f,0,-.231,-.715,-.33);
    frame.block(.326,.082,.08,0x242a33,0,-.314,-.718);
    orient.add(wheel,frame.mesh("instrument-housing"),cluster);
    let lastKey="";
    function gauges(kmhSigned){
      const kmh=Math.round(kmhSigned);
      const gear=kmh<0?"R":kmh>0?"D":"P";
      const key=gear+":"+Math.abs(kmh);
      if(!ctx||key===lastKey)return;
      lastKey=key;
      const spd=Math.abs(kmh);
      ctx.fillStyle="#0b111a";ctx.fillRect(0,0,384,128);
      ctx.textAlign="center";ctx.fillStyle="#eefaff";ctx.font="bold 76px system-ui";
      ctx.fillText(String(spd),192,78);
      ctx.font="bold 24px system-ui";ctx.fillStyle="#afbdcc";ctx.fillText("km/h",192,109);
      ctx.font="bold 42px system-ui";ctx.fillStyle=gear==="R"?"#ffad60":gear==="D"?"#67eacb":"#8ea0b5";
      ctx.fillText(gear,64,76);
      for(let i=0;i<8;i++){
        ctx.fillStyle=spd>i*10?"#67eacb":"#2c4054";
        ctx.fillRect(281+9*i,85-6*i,6,14+6*i);
      }
      if(map)map.needsUpdate=true;
    }
    return {grp,orient,wheel,shell,gauges,hidden:[],host:null,id:null};
  }

  function restoreExterior(){
    if(!cabin)return;
    for(const item of cabin.hidden)item.o.visible=item.v;
    cabin.hidden.length=0;
  }

  function leave(){
    if(!cabin)return;
    restoreExterior();
    cabin.grp.visible=false;
    if(cabin.grp.parent)cabin.grp.removeFromParent();
    cabin.host=null;cabin.id=null;
    dragging=false;dragId=null;
  }

  function bindLook(canvas){
    if(!canvas||canvas.__gwCockpitLook)return;
    canvas.__gwCockpitLook=1;
    canvas.addEventListener("pointerdown",e=>{
      if(!fp||e.button>0)return;
      dragging=true;dragId=e.pointerId;lastX=e.clientX;lastY=e.clientY;lastLook=performance.now();
    },{passive:true});
    addEventListener("pointermove",e=>{
      if(!fp||!dragging||e.pointerId!==dragId)return;
      const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
      lookYaw=clamp(lookYaw-dx*.0055,-1.45,1.45);
      lookPitch=clamp(lookPitch+dy*.004,-.32,.36);
      lastLook=performance.now();
    },{passive:true});
    const end=e=>{if(e.pointerId===dragId){dragging=false;dragId=null;}};
    addEventListener("pointerup",end,{passive:true});
    addEventListener("pointercancel",end,{passive:true});
  }

  function isEnclosed(id,spec){
    return !!(spec&&spec.kind!=="moto"&&id!=="drone"&&id!=="quadruped");
  }

  function update(cam,D,dt,kmhScale=1.2,canvas=null){
    if(!fp||!D?.on||!D.mesh){leave();return false;}
    if(canvas)bindLook(canvas);
    const mesh=D.mesh,spec=D.spec||{},id=D.id;
    const enclosed=isEnclosed(id,spec);
    const len=spec.len||spec.length||4.5,wid=spec.wid||spec.width||1.85,hgt=spec.height||(id==="shuttle"?3.1:id==="bongo"?2.54:1.48);
    const seat=mesh.userData?.seats?.[0],bus=id==="shuttle";
    const manual=dragging||performance.now()-lastLook<1200;
    if(!manual){
      const k=Math.exp(-dt*5);
      lookYaw*=k;lookPitch*=k;
      if(Math.abs(lookYaw)<1e-3)lookYaw=0;
      if(Math.abs(lookPitch)<1e-3)lookPitch=0;
    }
    if(enclosed){
      const c=cabin||=buildCabin();
      if(c.host!==mesh||c.id!==id){
        restoreExterior();
        if(c.grp.parent!==mesh)mesh.add(c.grp);
        for(const ch of mesh.children){
          if(ch===c.grp||!ch.visible)continue;
          c.hidden.push({o:ch,v:ch.visible});
          ch.visible=false;
        }
        c.host=mesh;c.id=id;lookYaw=0;lookPitch=0;
      }
      const x=seat?Math.abs(seat[0]):.21*wid;
      const y=seat?Math.min(hgt-.13,seat[1]+(bus?.86:.76)):(bus?1.78:hgt*.78);
      const z=seat?seat[2]:(bus?.4*len:.06*len);
      c.grp.visible=true;
      c.grp.position.set(x,y,z);
      // Inside orient (rotated PI around Y), +X shifts toward vehicle -X, centering the dash at vehicle x=0.
      c.shell.position.x=x;
      c.shell.scale.x=Math.max(1.35,wid);
      c.wheel.rotation.set(-.36,0,-(D.steerRad!=null?D.steerRad:(D.steer||0)*(spec.steer||.46))*3.2);
      c.gauges((D.v||0)*kmhScale);
      mesh.updateMatrixWorld(true);
      eyeLocal.set(x,y,z);
      mesh.localToWorld(cam.position.copy(eyeLocal));
      mesh.getWorldQuaternion(worldQ);
      cam.quaternion.copy(worldQ).multiply(fwdQ).multiply(turnQ.setFromEuler(headEuler.set(-lookPitch,lookYaw,0,"YXZ")));
      return true;
    }
    leave();
    const ey=id==="pcx"?1.45:id==="drone"?1.35:1.55;
    const ez=id==="pcx"?-.05:.15;
    mesh.updateMatrixWorld(true);
    eyeLocal.set(0,ey,ez);
    mesh.localToWorld(cam.position.copy(eyeLocal));
    mesh.getWorldQuaternion(worldQ);
    cam.quaternion.copy(worldQ).multiply(fwdQ).multiply(turnQ.setFromEuler(headEuler.set(-lookPitch,lookYaw,0,"YXZ")));
    return true;
  }

  return {
    get on(){return fp;},
    set(v){fp=!!v;if(!fp)leave();return fp;},
    toggle(){return this.set(!fp);},
    leave,
    update,
    get cabin(){return cabin;}
  };
}

/* ───────── 4. 모바일 회전 핸들 및 압력 조절 페달 (mobileDrive) ───────── */
function createMobileDrive(opts={}){
  if(typeof document==="undefined")return null;
  const PREF="gwanak-rpg:drive-control";
  const LOCK=110*Math.PI/180,DEAD=2*Math.PI/180;
  const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms);}catch(_){}};
  if(!document.getElementById("gw-drv-css")){
    const st=document.createElement("style");st.id="gw-drv-css";
    st.textContent=`
body.gw-wheel-mode #joy,body.gw-wheel-mode #mob-brake{display:none!important}
body.ph-sheet #gw-wheel,body.ph-sheet #gw-drive-mode,body.ph-sheet #gw-drive-view,body.ph-sheet #gw-pedals,
body.smash #gw-wheel,body.smash #gw-drive-mode,body.smash #gw-drive-view,body.smash #gw-pedals,
body.ui-typing #gw-wheel,body.ui-typing #gw-drive-mode,body.ui-typing #gw-drive-view,body.ui-typing #gw-pedals,
body.gm-title-on #gw-wheel,body.gm-title-on #gw-drive-mode,body.gm-title-on #gw-drive-view,body.gm-title-on #gw-pedals{display:none!important}
#gw-wheel,#gw-drive-mode,#gw-drive-view,#gw-pedals,.gw-pedal{pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#gw-wheel{position:fixed;z-index:9;left:max(14px,env(safe-area-inset-left,0px));bottom:calc(var(--ph-cb,var(--hud-bar-h,62px)) + 14px + env(safe-area-inset-bottom,0px));width:clamp(108px,min(34vw,30vh),136px);height:clamp(108px,min(34vw,30vh),136px);border-radius:50%;background:#1421384a}
#gw-wheel i{display:block;position:absolute;inset:0;border-radius:50%;border:12px solid #111c2ee0;box-shadow:inset 0 0 0 2px #eeeeee99,0 0 0 2px #cbd5e1b0,0 4px 14px #0006;pointer-events:none}
#gw-wheel.held i{border-color:#142438;box-shadow:inset 0 0 0 2px #66ddff,0 0 0 2px #cbd5e1}
#gw-wheel i::before,#gw-wheel i::after{content:"";position:absolute;left:50%;transform:translateX(-50%)}
#gw-wheel i::before{top:-13px;width:7px;height:14px;border-radius:2px;background:#54e0ff}
#gw-wheel i::after{top:30%;width:40%;height:40%;border-radius:50%;background:#182637;box-shadow:inset 0 0 0 2px #9eacbe}
#gw-wheel b{position:absolute;left:43%;width:14%;height:52%;top:50%;background:linear-gradient(90deg,#64748b,#253245 30% 70%,#64748b);transform-origin:top}
#gw-wheel b:first-child{transform:rotate(84deg)}#gw-wheel b:last-child{transform:rotate(-84deg)}
#gw-drive-mode,#gw-drive-view{position:fixed;z-index:9;min-width:52px;height:38px;padding:0 10px;border-radius:20px;background:#101b2de0;color:#eef6ff;border:1px solid #ffffff66;font:700 12px/1 system-ui;box-shadow:0 4px 10px #0005}
#gw-drive-mode{left:max(14px,env(safe-area-inset-left,0px));bottom:calc(var(--ph-cb,var(--hud-bar-h,62px)) + 158px + env(safe-area-inset-bottom,0px))}
#gw-drive-view{left:calc(max(14px,env(safe-area-inset-left,0px)) + 64px);bottom:calc(var(--ph-cb,var(--hud-bar-h,62px)) + 158px + env(safe-area-inset-bottom,0px))}
#gw-drive-view.on{background:#1b475ce8;border-color:#66ddff;color:#ffffff}
#gw-pedals{position:fixed;z-index:9;right:calc(max(12px,env(safe-area-inset-right,0px)) + 84px);bottom:calc(var(--ph-cb,var(--hud-bar-h,62px)) + 14px + env(safe-area-inset-bottom,0px));display:flex;gap:8px;align-items:flex-end}
#gw-pedals[hidden],#gw-wheel[hidden],#gw-drive-mode[hidden],#gw-drive-view[hidden]{display:none!important}
.gw-pedal{width:62px;height:clamp(68px,19vh,86px);border-radius:14px;border:2px solid var(--pedal);background:linear-gradient(180deg,#16283bde,#0c1625ed);color:#fff;font:700 11px/1.15 system-ui;padding:4px 2px;box-shadow:0 4px 12px #0006;overflow-wrap:anywhere;--power:0%}
.gw-pedal::before{content:"";display:block;margin:0 auto 5px;width:62%;height:20px;background:repeating-linear-gradient(#d1dded8c 0 2px,transparent 2px 6px)}
#gw-brake{--pedal:#ff9685}#gw-gas{--pedal:#60efcf}
.gw-pedal.held{background:linear-gradient(to top,var(--pedal) var(--power),#101b2d var(--power));text-shadow:0 1px 3px #000,0 0 4px #000b;transform:scale(.96)}
#gw-brake.reverse{--pedal:#f6b44b}
#gw-brake.reverse::before{content:"R";background:none;font:800 17px/20px system-ui}
html body.hx-imm #gw-wheel,html body.hx-imm #gw-pedals,html body.hx-imm #gw-drive-mode,html body.hx-imm #gw-drive-view{visibility:visible!important}
`;
    document.head.appendChild(st);
  }
  const mk=(tag,props,...ch)=>{const el=document.createElement(tag);Object.assign(el,props);el.append(...ch);return el;};
  const modeBtn=mk("button",{type:"button",id:"gw-drive-mode",hidden:true});
  modeBtn.setAttribute("aria-label",L("운전 조작 전환","Switch driving controls"));
  const viewBtn=mk("button",{type:"button",id:"gw-drive-view",hidden:true,textContent:L("👁 시점","👁 View")});
  viewBtn.setAttribute("aria-label",L("1인칭 운전석 시점 전환","Toggle first-person cockpit view"));
  const rim=mk("i",{},mk("b",{}),mk("b",{}),mk("b",{}));
  const wheel=mk("div",{id:"gw-wheel",hidden:true},rim);
  wheel.setAttribute("aria-label",L("핸들","Steering wheel"));
  const brake=mk("button",{type:"button",id:"gw-brake",className:"gw-pedal",textContent:L("제동/후진","Brake/R")});
  const gas=mk("button",{type:"button",id:"gw-gas",className:"gw-pedal",textContent:L("가속","Gas")});
  const pedals=mk("div",{id:"gw-pedals",hidden:true},brake,gas);
  document.body.append(wheel,modeBtn,viewBtn,pedals);

  const input={steer:0,gas:false,brake:false,reverse:false,throttle:0,brakePressure:0};
  let useWheel=true,ground=false,pid=null,cx=0,cy=0,angle=null,travel=0,returnFrom=0,remaining=0,locked=false,hubX=null,radius=60;
  try{useWheel=localStorage.getItem(PREF)!=="stick";}catch(_){}

  function turn(rad){
    travel=clamp(rad,-LOCK,LOCK);
    const x=Math.max(0,Math.abs(travel)-DEAD)/(LOCK-DEAD);
    input.steer=x?Math.sign(travel)*x*(.60+.40*x):0;
    rim.style.transform=travel?"rotate("+travel+"rad)":"";
    if(x<.85)locked=false;
    if(!locked&&x===1){locked=true;buzz(12);}
  }
  function releaseWheel(smooth){
    pid=angle=hubX=null;wheel.classList.remove("held");
    returnFrom=travel;remaining=smooth&&input.steer?1:0;
    if(!remaining)turn(0);
  }
  const onWheelMove=e=>{
    if(pid!==e.pointerId)return;
    if(hubX!==null){turn(travel+(e.clientX-hubX)/Math.max(20,radius)*LOCK);hubX=e.clientX;return;}
    const x=e.clientX-cx,y=e.clientY-cy;
    if(x*x+y*y<144){angle=null;return;}
    const a=Math.atan2(y,x);
    if(angle!=null){
      const d=a-angle,arc=Math.atan2(Math.sin(d),Math.cos(d));
      if(Math.abs(arc)<Math.PI*.8)turn(travel+arc);
    }
    angle=a;
  };
  wheel.onpointerdown=e=>{
    if(wheel.hidden||pid!==null)return;
    e.preventDefault();e.stopPropagation();
    const r=wheel.getBoundingClientRect();
    radius=r.width/2;cx=r.left+radius;cy=r.top+r.height/2;remaining=0;
    if(Math.hypot(e.clientX-cx,e.clientY-cy)<radius*.32)hubX=e.clientX;
    pid=e.pointerId;try{wheel.setPointerCapture(pid);}catch(_){}
    wheel.classList.add("held");onWheelMove(e);
  };
  wheel.onpointermove=onWheelMove;
  for(const ev of ["pointerup","pointercancel","lostpointercapture"]){
    wheel.addEventListener(ev,e=>{if(pid===e.pointerId)releaseWheel(ev==="pointerup");});
  }

  function bindPedal(btn,heldKey,levelKey,start,rise){
    const fingers=new Set();
    let owner=null,y0=0,anchor=1,target=1;
    function apply(v){
      if(input[levelKey]===v)return;
      input[levelKey]=v;
      btn.style.setProperty("--power",Math.round(v*100)+"%");
    }
    function set(on,e){
      input[heldKey]=on;btn.classList.toggle("held",on);
      if(btn===brake){
        const spd=opts.getSpeed?opts.getSpeed():0;
        input.reverse=on&&!input.gas&&spd<=.3;
        btn.classList.toggle("reverse",input.reverse);
      }
      if(!on){apply(0);return;}
      buzz(btn===gas?6:input.reverse?20:12);
      owner=e?e.pointerId:null;y0=e?e.clientY:0;anchor=target=1;apply(start);
    }
    btn.onpointerdown=e=>{
      e.preventDefault();e.stopPropagation();
      try{btn.setPointerCapture(e.pointerId);}catch(_){}
      const first=fingers.size===0;fingers.add(e.pointerId);
      if(first)set(true,e);
    };
    btn.onpointermove=e=>{
      if(!fingers.has(e.pointerId))return;
      if(!fingers.has(owner)){owner=e.pointerId;y0=e.clientY;anchor=target;}
      if(owner!==e.pointerId)return;
      const dy=e.clientY-y0;
      target=clamp(anchor-Math.sign(dy)*Math.max(0,Math.abs(dy)-4)/35,.08,1);
      if(target<input[levelKey])apply(target);
    };
    const end=e=>{
      if(!fingers.delete(e.pointerId))return;
      if(fingers.size===0)set(false);
    };
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=end;
    return {
      reset(){fingers.clear();set(false);},
      update(dt){if(input[heldKey]&&input[levelKey]<target)apply(Math.min(target,input[levelKey]+dt*(1-start)/rise));}
    };
  }
  const accel=bindPedal(gas,"gas","throttle",.4,.18);
  const stop=bindPedal(brake,"brake","brakePressure",.7,.08);
  function clear(){releaseWheel(false);accel.reset();stop.reset();}

  function syncModeUI(){
    const touch=document.body.classList.contains("touch")||(window.matchMedia&&matchMedia("(pointer:coarse)").matches);
    const on=ground&&touch;
    const active=on&&useWheel;
    modeBtn.hidden=!on;
    modeBtn.textContent=useWheel?L("스틱","Stick"):L("핸들","Wheel");
    viewBtn.hidden=!on;
    viewBtn.classList.toggle("on",!!(opts.isCockpit&&opts.isCockpit()));
    wheel.hidden=pedals.hidden=!active;
    document.body.classList.toggle("gw-wheel-mode",active);
    window.__gwTouchDrive=active?input:null;
    if(!active)clear();
  }
  function swap(){
    clear();useWheel=!useWheel;
    try{localStorage.setItem(PREF,useWheel?"wheel":"stick");}catch(_){}
    syncModeUI();
  }
  let tap=null,lastTap=-Infinity;
  modeBtn.onpointerdown=e=>{if(e.pointerType==="touch")tap={id:e.pointerId,x:e.clientX,y:e.clientY};};
  modeBtn.onpointercancel=()=>{tap=null;};
  modeBtn.onpointerup=e=>{
    if(tap?.id!==e.pointerId)return;
    e.stopPropagation();lastTap=e.timeStamp;
    if(Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<16)swap();
    tap=null;
  };
  modeBtn.onclick=e=>{e.stopPropagation();if(!e.detail||e.timeStamp-lastTap>500)swap();};
  viewBtn.onclick=e=>{e.stopPropagation();opts.onToggleView&&opts.onToggleView();viewBtn.blur();syncModeUI();};

  addEventListener("blur",clear);
  addEventListener("pagehide",clear);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)clear();});

  return {
    show(on){if(!!on!==ground){clear();ground=!!on;}syncModeUI();},
    update(dt){
      if(!(dt>0)||!ground)return;
      if(remaining>0){
        remaining=Math.max(0,remaining-dt/.16);
        turn(returnFrom*remaining*remaining);
      }
      accel.update(dt);stop.update(dt);
    },
    clear,
    syncView(){viewBtn.classList.toggle("on",!!(opts.isCockpit&&opts.isCockpit()));},
    get input(){return input;},
    get active(){return ground&&useWheel;}
  };
}

window.FleetDriveExt={steerRoad,bodyDynamics,wheelRig,createCockpit,createMobileDrive};
})();
