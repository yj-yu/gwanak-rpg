/* 해동첨단공학관(303동) 2층 메인홀과 3층 304호 대회의실
   근거: 준공 사진(캐나다우드 2024-06, 노컷뉴스 2024-04-25, 실내조경 시공)과 센터 안내(메인홀 393.43제곱미터, 304호 112제곱미터 24~28석).
   사진에서 읽은 것: 회색 연마 콘크리트 바닥, 거푸집 자국이 남은 콘크리트 벽, 0.58m 집성재 기둥, 두 방향으로 엇갈려 가운데가 위로 말려 올라간 집성재 격자 천장,
   검은 판으로 싸고 둥근 분출구 여섯을 단 위층 복도, 합판 화분 상자, 짙은 회색 계단석 아홉 단과 옆 디딤단, 검은 창살의 앞 유리벽과 나무 가로보.
   크기와 자리는 사진의 원근으로 잰 어림이다. 304호는 사진이 없어 면적과 좌석 수만 맞췄다. 화면의 빛 놀이는 지어낸 전시다.
   Haedong Advanced Engineering Center, 2F hall and 3F room 304. Finishes follow published photographs, dimensions are estimates. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-haedong"])return;
const {L}=PlayKit,pi=Math.PI,HP=pi/2,no={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const hall=L("해동첨단공학관 2층 메인홀","Haedong Main Hall 2F");
const meeting=L("3층 304호 대회의실","3F Conference Room 304");
const lobby=L("2층 메인홀","2F Main Hall"),exit=L("출구","Exit");
const shapes=[L("물결","Wave"),L("매듭","Knot"),L("꽃잎","Petals")];
const hues=[L("바다","Ocean"),L("노을","Sunset"),L("오로라","Aurora")];
const palettes=[["#10d9fa","#5078ff","#d6ffff"],["#ff8951","#eb3469","#ffefaa"],["#5effc2","#bc60ff","#f5d9ff"]];
const ratios=[[1,2],[3,2],[5,4]];
const title=p=>tr(shapes[p.shape])+" / "+tr(hues[p.color]);
const cam=(id,n,yaw=0,pitch=0)=>({id,n,walk:id,yaw,pitch});
const send=L("2층에 보내기","Send to 2F"),pattern=L("파형","Waveform"),palette=L("빛깔","Color");
const sculpture=L("빛의 파동","Light waves"),bleachers=L("계단석","Terraces");

/* 메인홀 크기. 앞(+z)이 테라스 유리벽, 뒤가 계단석. 계단석 아홉 단(0.42 x 0.85m), 오른쪽 디딤단은 반 높이 열여덟 단 */
const X0=-8.4,X1=7.4,ZF=12.8,ZR=-16.4,TZ=-6,TR=.42,TD=.85,TN=9,TL=-4.4,TM=.9,TX=2.3,TOP=TR*TN,TE=TZ-TD*TN;
function climb(x,z,smooth){
  if(x<TL-.05||x>TX+.1)return 0;
  if(x<TM-.05)return z<TE?TOP:0;
  const t=(TZ-z)/(TD/2);
  return TOP/18*Math.max(0,Math.min(18,smooth?t+.5:Math.floor(t)+1));
}

for(const upper of [false,true]){
  const id=upper?"gw-council":"gw-haedong";
  const guides=upper?[
    cam("shape",pattern,0,.2),cam("color",palette,0,.2),cam("send",send,0,.2),
    cam("lift",lobby,pi,-.02)
  ]:[
    cam("wave",sculpture,HP,-.06),cam("seats",bleachers,0,-.12),
    cam("lift",meeting,-HP,-.02)
  ];
  Rooms.register(id,{
    dong:"303",floor:upper?3:2,first:true,batch:true,icon:"💡",far:80,bg:0xc6d8e4,
    kits:upper?["in-eng","indoor","indoor-door","indoor-fix"]:["in-eng","indoor-door","indoor-floor","indoor-fix"],
    n:upper?meeting:hall,sub:upper?
      L("파형과 빛깔을 골라 2층에 보내세요","Choose a waveform and color to send to the hall"):
      L("계단석에 올라 나무 격자 천장을 올려다보세요","Climb the terraces and look up at the timber lattice"),
    h:upper?2.9:20.5,bounds:upper?{x0:-4.48,x1:4.48,z0:-6.25,z1:6.25}:{x0:X0,x1:X1,z0:ZR,z1:ZF},level:upper?undefined:climb,
    spawn:upper?{x:-3.2,z:3.55,cam:-.33,pitch:.04}:{x:-.35,z:9.4,cam:.04,pitch:-.13},
    liftSpawn:upper?{x:3.2,z:3.55,cam:.33,pitch:.04}:{x:5.35,z:-7.6,cam:2.45,pitch:-.12},
    cams:[...guides,cam("exit",exit,pi,-.05)],
    build:c=>build(c,id,upper)
  });
}

function* build(c,id,upper){
  const {TH:T,mat:M,box:B,visitData:d}=c;
  d.live??={shape:0,color:0};d.preview??={...d.live};
  const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const kit={...c,id,d,upper,flat,part:(id,x,y,z,o)=>c.part(id,x,y,z,{age:.08,...o}),
    dark:M(0x26292e,.55),white:M(0xf1f0ea,.8),metal:M(0x9ba4aa,.4,{metalness:.4}),blue:M(0x334756,.7)};
  if(upper)yield* conference(kit);else yield* atrium(kit);
  // 문 둘: 나가는 문과 승강기. s 는 방 안쪽
  const doors=upper?[["exit",-2.7,6.25,pi],["lift",2.7,6.25,pi]]:[["exit",.29,ZF,pi],["lift",X1,-9,-HP]];
  for(const [key,x,z,ry] of doors){
    const isLift=key==="lift",nx=Math.sin(ry),nz=Math.cos(ry),n=isLift?(upper?lobby:meeting):exit;
    if(isLift){
      kit.part("elev-frame",x,0,z,{size:[1.1,2.1,1],yaw:ry});for(const k of [-1,1])kit.part("elev-leaf",x+nz*k*.275+nx*.012,.01,z-nx*k*.275+nz*.012,{size:[.55,2.09,1],yaw:ry});
      kit.part("elev-panel",x+nz*.88,1.05,z-nx*.88,{yaw:ry});
    }else if(upper){kit.part("door-steel-2",x,0,z,{yaw:ry,c:0x6f665c});kit.part("exit-sign",x,2.32,z,{yaw:ry});}
    if(isLift){// 어느 층으로 가는지 알려 주는 판
      const sign=c.tex(512,94,(g,w,h)=>{g.fillStyle="#1b2730";g.fillRect(0,0,w,h);g.fillStyle="#f8faff";g.font="bold 48px sans-serif";g.textAlign="center";g.fillText((upper?"▼  ":"▲  ")+tr(n),256,64,461);});
      c.panel(1.35,.25,flat(0xffffff,sign),x+nx*.025,2.42,z+nz*.025,{ry});
    }
    c.solid(x-Math.abs(nz)*.9-.02,x+Math.abs(nz)*.9+.02,z-Math.abs(nx)*.9-.02,z+Math.abs(nx)*.9+.02);
    c.spot({id:key,n,x:x+nx*(upper?.95:1.1),z:z+nz*(upper?.95:1.1),r:.59,pick:[x,1.2,z,Math.abs(nz)*2+.4,2.4,Math.abs(nx)*2+.4],fn(){
      if(isLift)IndoorAccess.goFloor(id,upper?"gw-haedong":"gw-council");
      else Rooms.close();
      return false;
    }});
  }
  const nx=upper?-3.85:-4.7,nz=upper?1.0:3.4;
  c.solid(nx-.22,nx+.22,nz-.22,nz+.22);
  c.host({key:id,role:"student",x:nx,z:nz,dir:upper?1.06:.8,top:"#256087",
    name:L("전시 도우미","Exhibition guide"),
    lines:upper?[
      L("영사막 앞 양쪽 조절대로 빛의 움직임과 색을 골라 보세요.","Try the two controls in front of the screen to change the movement and color."),
      L("가운데 버튼으로 보내면 메인홀에서 같은 모양이 빛으로 떠올라요.","Use the middle switch to see your design in lights downstairs.")]:
      [L("여기는 2층 메인홀이에요. 승강기는 계단석 오른쪽 통로에 있어요.","Welcome to the main hall. The lift is along the passage to the right of the terraces."),
       L("304호에서 빛의 파동을 직접 디자인해 보세요.","Design your own light waves in room 304.")]});
}

// One analytic curve drives the projector preview, hall and moving lamps.
function trace(p,t,out){
  const [a,b]=ratios[p.shape];
  out.x=Math.cos(a*t+.4);out.y=Math.sin(b*t);
}
function draw(g,p){
  const [start,end,accent]=palettes[p.color];
  const bg=g.createLinearGradient(0,0,0,540);
  bg.addColorStop(0,"#071326");bg.addColorStop(1,"#101b35");
  g.fillStyle=bg;g.fillRect(0,0,960,540);
  g.fillStyle="#8098bd5e";
  for(let i=0;i<48;i++)for(let j=0;j<27;j++)g.fillRect(10+i*20,10+j*20,1.3,1.3);
  const ink=g.createLinearGradient(135,0,810,0);
  ink.addColorStop(0,start);ink.addColorStop(.55,accent);ink.addColorStop(1,end);
  const uv={};
  g.strokeStyle=ink;
  for(let i=-10;i<=10;i++){
    g.globalAlpha=i===0?1:.17;g.lineWidth=i===0?4:1.7;g.beginPath();
    for(let j=0;j<=440;j++){
      trace(p,j*pi/220,uv);
      g.lineTo(480+uv.x*(317+i*3.2),270+uv.y*(173-i*1.8));
    }
    g.stroke();
  }
  g.globalAlpha=1;g.fillStyle=accent;g.font="bold 24px monospace";g.textAlign="left";
  g.fillText("303    /    HAEDONG",28,39);
  g.textAlign="right";g.fillText(ratios[p.shape].join(" : "),927,39);
  g.textAlign="center";g.font="bold 29px sans-serif";g.fillText(title(p),480,514,740);
}

/* ───────── 2층 메인홀 ───────── */
// 격자 천장의 높이: 가운데 뚫린 자리(타원)로 갈수록 한 번 내려왔다가 위로 말려 올라간다
const OX=-2.4,OZ=-1,OA=4.6,OB=6,rho=(x,z)=>Math.hypot((x-OX)/OA,(z-OZ)/OB);
function vault(x,z){
  const r=rho(x,z),k=Math.max(0,Math.min(1,(1.32-r)/.32)),dip=6.5-.45*k*k*(3-2*k);
  return r>=1?dip:dip+3.6*Math.pow(Math.min(1,(1-r)/.46),1.55);
}
function* atrium(c){
  const {TH:T,scene,box:B,panel:P,tex,d,dark,flat,solid,spot,part,low}=c;
  const conc=c.surf("conc",{c:0x9b9d9e}),form=c.surf("conc",{c:0xaeada8}),paint=c.surf("paint",{c:0xeeede8}),soot=c.surf("carpet-tile",{c:0x3d3f43}),pale=c.surf("conc",{c:0xb4b5b3}),ply=c.surf("maple",{c:0xd2a772,tint:true});
  const W=X1-X0,D=ZF-ZR,cx=(X0+X1)/2,cz=(ZF+ZR)/2,H=20.5,GL=0xbd7a43,BK=0x232629;
  c.floor(P(W,D,conc,cx,0,cz,{rx:-HP}));
  P(D,H,form,X0,H/2,cz,{ry:HP});P(D,H,form,X1,H/2,cz,{ry:-HP});
  // 노출콘크리트의 거푸집 줄눈(0.9 x 1.8m)과 폼타이 구멍. 사람이 보는 8m 까지만
  const joint=c.mat(0x7f7d78,.95),tie=c.mat(0x6b6964,1);
  for(const s of [-1,1]){
    const x=s<0?X0+.0015:X1-.0015;
    for(let j=1;j<=8;j++)B(.003,.006,D,joint,x,j*.9,cz,no);
    for(let i=0;i<=16;i++){const z=ZF-.2-i*1.8;B(.003,7.6,.006,joint,x,3.8,z,no);for(let j=0;j<8;j++)for(const k of [.45,1.35])if(z-k>ZR)c.cyl(.016,.016,.004,tie,x,j*.9+.45,z-k,{rz:HP,seg:8,cast:false});}
  }
  // 두 점을 잇는 집성재. 단면은 h x w, 아랫면 가운데가 p, q 를 지난다
  const m4=new T.Matrix4(),q4=new T.Quaternion(),ax=new T.Vector3(),ay=new T.Vector3(),az=new T.Vector3(),UP=new T.Vector3(0,1,0),SIDE=new T.Vector3(0,0,1);
  function beam(p,q,h,w,o={}){
    ax.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);const len=ax.length();ax.multiplyScalar(1/len);
    az.crossVectors(ax,Math.abs(ax.y)>.98?SIDE:UP).normalize();ay.crossVectors(az,ax);
    q4.setFromRotationMatrix(m4.makeBasis(ax,ay,az));
    part("glulam",(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,{size:[len+(o.lap||0),h,w],c:o.c||GL,q:[q4.x,q4.y,q4.z,q4.w]});
  }
  const post=(x,z,y0,y1,w=.58)=>beam([x,y0,z-w/2],[x,y1,z-w/2],w,w);

  /* 기둥과 격자 천장 */
  for(const [x,z] of [[2.65,12],[2.65,6.3],[2.65,-.2],[2.65,-6.6],[2.65,-12.6],[-3,8.4],[-5.9,12],[-5,-6.9],[-5,-12.4]]){
    post(x,z,.06,6.5);part("shoe-col",x,0,z);solid(x-.33,x+.33,z-.33,z+.33);
  }
  const lz=-7.6,a35=35*pi/180,step=1.32,tints=[0xbd7a43,0xb5733d,0xc4824b,0xb87840],crossing=[];
  const edge=(p,h=.62,w=.2)=>beam(p[0],p[1],h,w);
  edge([[X0+.12,6.36,lz],[X0+.12,6.36,ZF-.2]]);edge([[X1-.12,6.36,lz],[X1-.12,6.36,ZF-.2]]);edge([[X0,6.36,lz],[X1,6.36,lz]]);edge([[X0,6.36,ZF-.25],[X1,6.36,ZF-.25]]);
  for(const s of [1,-1]){
    const dx=s*Math.sin(a35),dz=Math.cos(a35),nx=dz,nz=-dx;
    for(let k=-14;k<=14;k++){
      const bx=-.5+nx*k*step,bz=2.5+nz*k*step;
      // 네모난 천장 안에 드는 부분만
      let t0=-40,t1=40;for(const [o,v,lo,hi] of [[bx,dx,X0+.1,X1-.1],[bz,dz,lz,ZF-.2]]){const a=(lo-o)/v,b=(hi-o)/v;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));}
      if(t1-t0<.5)continue;
      const n=Math.max(1,Math.round((t1-t0)/1.15)),u=(t1-t0)/n;
      for(let i=0;i<n;i++){
        const A=[bx+dx*(t0+i*u),bz+dz*(t0+i*u)],E=[bx+dx*(t0+(i+1)*u),bz+dz*(t0+(i+1)*u)];
        if(rho((A[0]+E[0])/2,(A[1]+E[1])/2)<.56)continue;
        beam([A[0],vault(...A)+(s>0?0:.02),A[1]],[E[0],vault(...E)+(s>0?0:.02),E[1]],s>0?.48:.44,.13,{lap:.05,c:tints[(k+i*3+60)%4]});
      }
      if(s>0)for(let j=-14;j<=14;j++){// 두 방향이 만나는 자리의 검은 철물
        const ex=-.5+dz*j*step,ez=2.5+dx*j*step,den=2*Math.sin(a35)*Math.cos(a35),t=((ex-bx)*dz+(ez-bz)*Math.sin(a35))/den,x=bx+dx*t,z=bz+dz*t;
        if(x>X0+.3&&x<X1-.3&&z>lz+.2&&z<ZF-.4&&rho(x,z)>.6)crossing.push([x,z,k+2*j]);
      }
    }
    yield;
  }
  for(const [x,z,k] of crossing){
    const y=vault(x,z);part("plate-x",x,y+.24,z,{yaw:pi/4});
    if((k%4+4)%4===0&&rho(x,z)>.8){part("spot-can",x,y,z);c.lamp(x,y-.2,z,.06,.06,{c:0xffefd2,i:16});}
  }
  /* 위층: 가운데가 뚫린 바닥판 셋, 검은 테와 철망 난간, 구름다리, 기운 기둥, 나무 살 천장, 천창 */
  const ring=48,ea=OA*1.06,eb=OB*1.04,hole=new T.Shape([[X0,ZR],[X1,ZR],[X1,ZF],[X0,ZF]].map(p=>new T.Vector2(...p))),ell=new T.Path();ell.absellipse(OX,OZ,ea,eb,0,2*pi,true);hole.holes.push(ell);
  const slab=new T.ShapeGeometry(hole,ring/2),band=new T.BufferGeometry(),bp=[],bi=[];
  for(let i=0;i<=ring;i++){const a=i/ring*2*pi,x=OX+ea*Math.cos(a),z=OZ+eb*Math.sin(a);bp.push(x,0,z,x,.5,z);if(i<ring)bi.push(i*2,i*2+2,i*2+1,i*2+1,i*2+2,i*2+3);}
  band.setAttribute("position",new T.Float32BufferAttribute(bp,3));band.setIndex(bi);band.computeVertexNormals();
  const fascia=c.mat(BK,.5,{side:T.DoubleSide}),slats=c.surf("wood-slat",{c:0xb98050});
  for(const [i,y] of [8,11.9,15.8].entries()){
    c.add(new T.Mesh(slab,i<2?paint:slats),0,y,0,{rx:HP,cast:false});c.add(new T.Mesh(band,fascia),0,y,0,no);
    const n=22;for(let k=0;k<n;k++){const a=(k+.5)/n*2*pi,b=(k+1)/n*2*pi,e=k/n*2*pi,x=OX+(ea+.12)*Math.cos(a),z=OZ+(eb+.12)*Math.sin(a),lx=(ea+.12)*(Math.cos(b)-Math.cos(e)),lz2=(eb+.12)*(Math.sin(b)-Math.sin(e));part("rail-net",x,y+.5,z,{size:[Math.hypot(lx,lz2),1,1],yaw:Math.atan2(-lz2,lx)});}
  }
  for(const [x,z,s] of [[OX-3.6,OZ-4.6,1],[OX+3.6,OZ-4.6,-1],[OX-3.6,OZ+4.6,1],[OX+3.6,OZ+4.6,-1]]){beam([x-1.1*s,8.5,z],[x+1.0*s,11.8,z],.36,.36);beam([x-1.1*s,12.4,z],[x+1.0*s,15.7,z],.36,.36);}
  B(2*ea+.6,.3,1.7,paint,OX,12.05,OZ+1.6,no);for(const s of [-1,1]){B(2*ea+.6,.34,.03,dark,OX,12.05,OZ+1.6+s*.86,no);for(let k=0;k<6;k++)part("rail-net",OX+(k-2.5)*1.6,12.2,OZ+1.6+s*.8,{size:[1.6,1,1],yaw:s>0?0:pi});}
  P(W,H-8.4,paint,cx,(H+8.4)/2,ZF-.01,{ry:pi});P(W,H-8.4,paint,cx,(H+8.4)/2,ZR+.01);
  const sky=flat(0xf2f8ff);P(2*ea+2,2*eb+2,sky,OX,H-.02,OZ,{rx:HP});for(let k=-4;k<=4;k++)B(.12,.45,2*eb+2,dark,OX+k*1.25,H-.3,OZ,no);for(let k=-4;k<=4;k++)B(2*ea+2,.2,.08,dark,OX,H-.2,OZ+k*1.6,no);
  c.lamp(OX,H-.6,OZ,2*ea+1,2*eb+1,{c:0xeef5ff,i:1.05});
  yield;

  /* 앞 유리벽과 테라스 */
  const bay=W/10,zg=ZF-.04;
  for(let i=0;i<=10;i++)part("mullion",X0+i*bay,0,zg,{size:[1,8,1.2],c:BK,yaw:pi});
  for(let i=0;i<10;i++){
    const x=X0+(i+.5)*bay,door=i===4||i===5;
    for(const y of door?[2.36,4.5,6.4]:[.04,2.36,4.5,6.4])part("transom",x,y,zg,{size:[bay-.06,1,1],c:BK,yaw:pi});
    for(const [y,h] of door?[[2.4,2.06],[4.54,1.82],[6.44,1.5]]:[[.08,2.24],[2.4,2.06],[4.54,1.82],[6.44,1.5]])part("glass-pane",x,y,zg,{size:[bay-.06,h,1]});
    if(door){// 검은 테 유리문
      const s=i===4?1:-1;part("glass-pane",x,.08,zg,{size:[bay-.3,2.2,1]});for(const k of [-1,1])B(.08,2.3,.06,dark,x+k*(bay/2-.08),1.17,zg,no);B(bay-.1,.12,.06,dark,x,.07,zg,no);B(bay-.1,.1,.06,dark,x,2.27,zg,no);
      part("pull-bar",x+s*(bay/2-.2),.85,zg-.03,{size:[1,.6,1],yaw:pi});
    }
  }
  beam([X0,3.3,ZF-.3],[X1,3.3,ZF-.3],.36,.24);
  c.window(cx,4.05,ZF-.1,W-.1,7.9,{ry:pi,sky:1});part("exit-hang",.29,2.46,ZF-.42,{size:[1,.5,1]});
  const out=c.surf("granite",{c:0x9c9a94});P(40,5.2,out,cx,-.02,ZF+2.6,{rx:-HP});
  for(let i=0;i<12;i++)part("rail-net",X0-1+(i+.5)*1.5,0,ZF+4.6,{size:[1.5,1,1],yaw:pi});
  // 창밖: 관악산과 숲
  let seed=9;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const hills=(w0,h0,near)=>tex(low?512:1024,w0,(g,w,h)=>{
    g.scale(w/1024,h/256);const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,"#9dc6e8");q.addColorStop(.55,"#e9f2f1");g.fillStyle=q;g.fillRect(0,0,1024,256);
    for(let k=0;k<4;k++){g.fillStyle=(near?["#7f9a82","#62805f","#4c6d47","#3b5b38"]:["#a4b8bc","#849f93","#65866a","#4f7350"])[k];for(let i=0;i<1024;i+=2)g.fillRect(i,(near?30:78)+k*30+26*Math.sin(.0085*i+k*1.7)+10*Math.sin(.031*i+k)+3*rnd(),2,256);}
    for(let i=0;i<(near?3600:2200);i++){const x=rnd()*1024,y=(near?96:178)+rnd()*(near?160:84);g.beginPath();g.arc(x,y,3+rnd()*11,0,7);g.fillStyle=["#3f6238","#587d45","#6d8f4c","#4a6f3e","#7c9a54"][i%5];g.fill();}
  });
  P(64,16,flat(0xffffff,hills(256,16,false)),cx,3.2,ZF+20,{ry:pi});yield;
  const wood2=flat(0xf0f4ee,hills(256,12,true));P(30,12,wood2,cx,4.2,ZR-7);

  /* 계단석, 디딤단, 위쪽 바닥 */
  const tm=(TL+TM)/2,tw=TM-TL,sm=(TM+TX)/2,sw=TX-TM;
  for(let k=0;k<TN;k++){
    const y=(k+1)*TR,z=TZ-(k+.5)*TD;B(tw,TR,TD+.02,soot,tm,y-TR/2,z,no);part("step-nose",tm,y,TZ-k*TD,{size:[tw,1,1]});
    B(.05,y+.16,TD+.01,ply,TL-.03,(y+.16)/2,z,no);
    for(const j of [0,1]){const h=k*TR+(j+1)*TR/2,zz=TZ-(k+(j+.5)/2)*TD;B(sw,TR/2,TD/2+.02,pale,sm,h-TR/4,zz,no);part("step-nose",sm,h,TZ-(k+j/2)*TD,{size:[sw,1,1]});}
    B(.05,y,TD+.01,pale,TX-.024,y/2,z,no);// 통로 쪽 옆면
  }
  const land=c.floor(P(TX-TL,TE-ZR,conc,(TL+TX)/2,TOP,(TE+ZR)/2,{rx:-HP}));B(.05,TOP,TE-ZR,ply,TL-.03,TOP/2,(TE+ZR)/2,no);B(.05,TOP,TE-ZR,pale,TX-.024,TOP/2,(TE+ZR)/2,no);land.name="terrace-top";
  const steps=new T.BufferGeometry(),sp=[],si=[];for(let i=0;i<18;i++){const y=TOP/18*(i+1),za=TZ-i*TD/2,zb=za-TD/2,n=sp.length/3;sp.push(TM,y,za,TX,y,za,TM,y,zb,TX,y,zb);si.push(n,n+1,n+2,n+1,n+3,n+2);}
  steps.setAttribute("position",new T.Float32BufferAttribute(sp,3));steps.setIndex(si);steps.computeVertexNormals();const pickSteps=c.floor(new T.Mesh(steps,c.mat(0xffffff,1,{visible:false})));pickSteps.userData.noBake=true;scene.add(pickSteps);
  // 손잡이: 통로 쪽과 합판 옆판 위
  const slope=Math.atan2(TR,TD),run=Math.hypot(TOP,TN*TD);
  const handrail=(x,top)=>{const r=c.cyl(.02,.02,run,dark,x,TOP/2+top,(TZ+TE)/2,{rx:HP+slope,seg:8,cast:false});for(let k=0;k<=6;k++){const t=k/6;B(.022,top+.1,.022,dark,x,TOP*t+top/2,TZ-(TZ-TE)*t,no);}return r;};
  handrail(TX-.05,1.0);handrail(TL-.03,1.02);for(const [x,z,w] of [[TL-.03,(TE+ZR)/2,TE-ZR]]){for(let i=0;i<2;i++)part("rail-bar",x,TOP,ZR+(i+.5)*w/2,{size:[w/2,1,1],yaw:-HP});}
  for(let i=0;i<2;i++)part("rail-bar",TX-.03,TOP,ZR+(i+.5)*(TE-ZR)/2,{size:[(TE-ZR)/2,1,1],yaw:HP});
  solid(TL-.08,TM-.06,TE+.05,TZ);solid(TX-.02,TX+.12,ZR,TZ);solid(TL-.1,TL+.02,ZR,TZ);
  // 계단석 뒤 유리벽(숲), 양옆 통로 위의 위층 바닥
  for(let i=0;i<=4;i++)part("mullion",TL+i*(TX-TL)/4,TOP,ZR+.05,{size:[1,8.1-TOP,1],c:BK});for(let i=0;i<4;i++){const w=(TX-TL)/4,x=TL+(i+.5)*w;for(const [y,h] of [[TOP+.06,2.5],[TOP+2.62,1.6]]){part("glass-pane",x,y,ZR+.05,{size:[w-.06,h,1]});part("transom",x,y+h+.03,ZR+.05,{size:[w-.06,1,1],c:BK});}}
  c.window((TL+TX)/2,TOP+2.15,ZR+.1,TX-TL-.1,4.2,{sky:.8});
  for(const [a,b,z] of [[X0,TL-.05,-9.2],[TX+.05,X1,-7.2]]){B(b-a,.3,z-ZR,paint,(a+b)/2,TOP-.17,(z+ZR)/2,no);B(b-a,.34,.03,dark,(a+b)/2,TOP-.15,z+.02,no);const n=Math.round((b-a)/1.5);for(let i=0;i<n;i++)part("rail-net",a+(i+.5)*(b-a)/n,TOP,z-.08,{size:[(b-a)/n,1,1]});}
  P(TL-X0,ZF,paint,(X0+TL)/2,TOP+4.1,ZR+.02);P(X1-TX,8,form,(TX+X1)/2,4,ZR+.02);
  for(let i=0;i<=2;i++)part("mullion",X0+.05+i*1.95,0,ZR+.05,{size:[1,3.4,1],c:BK});for(let i=0;i<2;i++){part("glass-pane",X0+.05+(i+.5)*1.95,.05,ZR+.05,{size:[1.89,3.3,1]});part("transom",X0+.05+(i+.5)*1.95,2.3,ZR+.05,{size:[1.89,1,1],c:BK});}
  c.window((X0+TL)/2,1.7,ZR+.1,3.8,3.2,{sky:.8});part("door-steel-2",(TX+X1)/2+.4,0,ZR+.03,{c:0x4c5054});
  for(const z of [-9.4,-12,-14.6])for(const x of [4.1,6]){part("downlight",x,TOP-.32,z,{s:1.1,c:0xfff3de});c.lamp(x,TOP-.33,z,.13,.13,{c:0xfff1da,i:6});}
  for(const z of [4.4,-2.2])part("door-steel-in",X1,0,z,{c:0x4c5054,yaw:-HP});
  yield;

  /* 벽 A: 검은 판으로 싼 위층 복도, 분출구 여섯, 합판 밑면과 간접등 */
  const za=10.6,zb=-9.1,len=za-zb,zm=(za+zb)/2,tilt=Math.atan(.4/1.5),n=22;
  B(1.95,1.5,len,dark,-7.42,3.8,zm,no);B(2.05,.03,len,ply,-7.38,3.04,zm,no);
  for(let i=0;i<n;i++)part("clad",-6.35,3.05,za-(i+.5)*len/n,{size:[len/n-.006,1.56,1],c:0x2a2422,yaw:HP,tilt:[0,-tilt]});
  B(.5,.05,len,dark,-6.17,4.57,zm,no);
  for(let i=0;i<6;i++)part("jet",-6.13,3.86,8.7-i*1.5,{yaw:HP,tilt:[0,-tilt]});
  const warm=flat(0xffdca8);B(.025,.018,len-.4,warm,-6.44,3.018,zm,no);c.lamp(-6.55,3.015,zm,.14,len-.4,{c:0xffc98a,i:2});
  for(let i=0;i<13;i++)part("rail-bar",-6.02,4.58,za-(i+.5)*len/13,{size:[len/13,.62,1],yaw:HP});
  // 벽 B 의 작은 덩어리
  for(let i=0;i<8;i++)part("clad",X1-.55,3.6,6.8-(i+.5)*.9,{size:[.894,1.3,1],c:0x2a2422,yaw:-HP});B(.52,1.3,7.2,dark,X1-.27,4.25,3.2,no);

  /* 합판 화분 상자 */
  const line=[[-6.9,6.9],[-7.4,1.6],[-7.7,-1.4]],soil=c.mat(0x3a2f27,.95);
  for(let i=0;i<2;i++){
    const [xa,z0]=line[i],[xb,z1]=line[i+1],l=Math.hypot(xb-xa,z1-z0),k=Math.max(2,Math.round(l/1.8)),yaw=Math.atan2(z0-z1,xb-xa);
    for(let j=0;j<k;j++){const t=(j+.5)/k;part("ply-face",xa+(xb-xa)*t-.03,0,z0+(z1-z0)*t,{size:[l/k-.004,1.1,1],yaw});}
    solid(X0,Math.max(xa,xb)+.04,z1,z0);
  }
  B(1.55,.06,.06,ply,-7.65,1.07,6.92,no);for(const [z,w] of [[6.9,1.5],[-1.4,.7]])B(w,1.1,.05,ply,X0+w/2,.55,z,no);
  const bed=new T.Shape([[X0,6.88],[-6.92,6.88],[-7.42,1.6],[-7.72,-1.38],[X0,-1.38]].map(p=>new T.Vector2(...p)));c.add(new T.Mesh(new T.ShapeGeometry(bed),c.mat(0x3a2f27,.95,{side:T.DoubleSide})),0,.94,0,{rx:HP,cast:false});
  const green=["plant-fig","plant-palm","plant-snake","plant-fig","plant-snake"];for(let i=0;i<15;i++){const t=(i+.5)/15,z=6.6-t*7.7,edgeX=z>1.6?-6.9-.5*(6.9-z)/5.3:-7.4-.3*(1.6-z)/3,id=green[i%5];part(id,X0+.35+(edgeX-X0-.65)*((i*7%5)/4),.62,z,{c:0x3a2f27,s:id==="plant-palm"?.62:.72+(i%3)*.12,yaw:i*2.4,far:60});}
  for(const [xa,z0,xb,z1] of [[-6.86,6.9,-7.36,1.6],[-7.36,1.6,-7.66,-1.4]]){const l=Math.hypot(xb-xa,z1-z0),s=B(.02,.02,l,warm,(xa+xb)/2,.03,(z0+z1)/2,{ry:Math.atan2(xa-xb,z0-z1),cast:false});s.name="planter-glow";c.lamp((xa+xb)/2+.08,.03,(z0+z1)/2,.12,l,{c:0xffc98a,i:2.2,ry:Math.atan2(xa-xb,z0-z1),down:0});}
  for(let i=0;i<5;i++)B(.018,.3,.018,dark,-6.96-.09*i,1.24,6.7-i*1.25,no);
  yield;

  /* 검은 화면과 앞에 떠다니는 빛. 빛의 줄만 움직이고 그림은 다시 올리지 않는다 */
  const SZ=9,SY=1.78,SW=2.7,SH=SW*9/16,k0=SW/960;
  B(.07,SH+.1,SW+.1,dark,X0+.05,SY,SZ,no);
  const screen=flat(0xffffff,tex(960,540,g=>draw(g,d.live)));P(SW,SH,screen,X0+.09,SY,SZ,{ry:HP});yield;
  const count=45,colors=palettes[d.live.color];
  const balls=new T.InstancedMesh(new T.SphereGeometry(1,12,8),flat(0xffffff),count);
  const glow=tex(64,64,(g,w,h)=>{
    const grad=g.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,"#fff");grad.addColorStop(.25,"#ffffff60");grad.addColorStop(1,"#ffffff00");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  });
  const flare=new T.InstancedMesh(new T.PlaneGeometry().rotateY(HP),new T.MeshBasicMaterial({
    map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false
  }),count);
  for(const obj of [balls,flare]){
    obj.frustumCulled=false;obj.userData.live=true;scene.add(obj);obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for(let i=0;i<count;i++)obj.setColorAt(i,new T.Color(colors[2]).lerp(new T.Color(colors[0]),i/count));
  }
  d.phase??=0;
  const matrix=new T.Matrix4(),uv={};
  function pose(){
    for(let i=0;i<count;i++){
      const a=d.phase-i*.023,r=.05*(1-i/count)+.004;
      trace(d.live,a,uv);
      const z=SZ-uv.x*317*k0,y=SY-uv.y*173*k0,x=X0+.3+.09*Math.cos(a*4);
      balls.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(x,y,z));
      flare.setMatrixAt(i,matrix.makeScale(1,7*r,7*r).setPosition(x+.05,y,z));
    }
    balls.instanceMatrix.needsUpdate=flare.instanceMatrix.needsUpdate=true;
  }
  pose();
  c.anim((_,dt)=>{if(!d.paused){d.phase=(d.phase+dt*.74)%(pi*2);pose();}});
  const pause=L("빛 멈추기","Freeze light"),play=L("빛 움직이기","Move light");
  spot({id:"wave",n:d.paused?play:pause,x:-5.5,z:SZ,r:1.2,pick:[X0+.2,SY,SZ,.5,SH+.3,SW+.3],fn(s){
    d.paused=!d.paused;s.n=d.paused?play:pause;return title(d.live);
  }});
  part("bot-guide",-3.9,0,2.2,{yaw:.5});solid(-4.15,-3.65,1.95,2.45);
  spot({id:"seats",n:L("계단석에서 보기","View from the terraces"),x:-1.6,z:TZ+1.0,r:.93,pick:[tm,1.9,(TZ+TE)/2,tw,3.6,TZ-TE],fn(){
    const action={n:L("일어서기","Stand up"),fn(){end();return false;}};
    const end=c.follow(action,(_,cam)=>{
      cam.position.set(-1.1,3.35,-9.7);cam.lookAt(-1.7,3.75,4);
    });
    return false;
  }});
}

/* ───────── 304호 대회의실: 디귿자로 이은 회의 탁자와 스물네 자리 ───────── */
function* conference(c){
  const {TH:T,box:B,cyl:C,panel:P,spot,solid,tex,white,dark,flat,d,part,low}=c,X=4.48,Z=6.25,H=2.9;
  const carpet=c.surf("carpet-tile",{c:0x5a6067}),wall=c.surf("paint",{c:0xecebe5}),oak=c.surf("wood-panel",{c:0xb98a5c}),wood=c.surf("wood-slat",{c:0xa9774a});
  c.floor(P(2*X,2*Z,carpet,0,0,0,{rx:-HP}));P(2*X,2*Z,c.surf("ceil-600",{c:0xf3f2ee}),0,H,0,{rx:HP});
  P(2*X,H,wall,0,H/2,Z,{ry:pi});P(2*Z,H,wood,-X,H/2,0,{ry:HP});
  // 앞벽: 가운데 화면, 양쪽 나무판
  P(2*X,H,wall,0,H/2,-Z);for(const s of [-1,1])B(1.7,H-.1,.04,oak,s*3.55,H/2,-Z+.02,no);
  for(const [x,z,w,ry] of [[0,-Z+.0,2*X,0],[0,Z,2*X,pi],[-X,0,2*Z,HP],[X,0,2*Z,-HP]])part("skirt",x,0,z,{size:[w,1,1],c:0x3a3c3e,yaw:ry});
  for(const s of [-1,1]){for(let i=0;i<5;i++)part("conf-top",s*1.25,0,-2.9+i*1.4,{size:[1.4,1,1],yaw:-s*HP});}
  part("conf-top",0,0,3.4+.375,{size:[3.25,1,1],yaw:pi});
  for(const s of [-1,1])for(let j=0;j<10;j++){
    const z=-3.25+j*.7;part("chair-mesh",s*1.93,0,z,{c:0x1e1f21,yaw:-s*HP+((j*7+s)%5-2)*.07});
    part("mic-goose",s*1.02,.735,z,{yaw:s*HP});
  }
  for(let j=0;j<4;j++){part("chair-mesh",-1.08+j*.72,0,4.42,{c:0x1e1f21,yaw:pi+((j*3)%4-1.5)*.08});part("mic-goose",-1.08+j*.72,.735,3.52,{});}
  solid(-2.25,-.84,-3.65,4.2);solid(.84,2.25,-3.65,4.2);solid(-1.75,1.75,3.38,4.72);yield;
  // 창: 검은 틀 여섯 칸과 창밖 숲, 흰 롤스크린
  const sill=.82,head=2.55,w=11.7/6;
  B(.2,sill,2*Z,wall,X+.1,sill/2,0,no);B(.2,H-head,2*Z,wall,X+.1,(H+head)/2,0,no);for(const s of [-1,1])B(.2,H,.4,wall,X+.1,H/2,s*(Z-.2),no);
  for(let i=0;i<6;i++){const z=-5.85+(i+.5)*w;part("win-fix",X+.09,sill,z,{size:[w,head-sill,1],c:0x2f3235,yaw:-HP});part("blind-roll",X-.05,head-.3-(i%3)*.16,z,{size:[w-.06,.3+(i%3)*.16,1],c:0xeceae3,yaw:-HP});}
  B(.16,.03,11.7,white,X+.02,sill,0,no);c.window(X-.01,(sill+head)/2,0,11.6,head-sill,{ry:-HP,sky:1});solid(X-.02,X,-Z,Z);
  let seed=5;const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  P(26,9,flat(0xffffff,tex(low?512:1024,256,(g,w,h)=>{
    g.scale(w/1024,1);const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,"#a7cdec");q.addColorStop(.5,"#eef4ef");g.fillStyle=q;g.fillRect(0,0,1024,h);
    for(let j=0;j<3;j++){g.fillStyle=["#aebfc3","#7d9b90","#587c62"][j];for(let i=0;i<1024;i+=2)g.fillRect(i,80+j*34+28*Math.cos(.012*i+1.4*j)+8*Math.sin(.05*i),2,256);}
    for(let i=0;i<2400;i++){g.fillStyle=["#2f5a3a","#558350","#6f8f48","#8a9f4f"][i%4];g.beginPath();g.arc(rnd()*1024,176+rnd()*90,3+rnd()*11,0,7);g.fill();}
  })),X+6,2.6,0,{ry:-HP});yield;
  // 천장: 줄 조명 넷, 냉난방기, 빔프로젝터
  for(const x of [-2.6,-.87,.87,2.6])for(const z of [-2.7,2.7]){part("light-line",x,H+.05,z,{size:[4.6,1,1],c:0xffffff,yaw:HP});c.lamp(x,H-.014,z,.05,4.5,{c:0xfff6e6,i:2.6});}
  for(const z of [-3.2,3.4])part("ac-cassette",0,H,z,{});for(const [x,z] of [[-3.4,-3],[3.4,3]]){part("smoke",x,H,z,{});part("sprinkler",x,H,-z,{});}for(const s of [-1,1])part("speaker-ceil",s*1.7,H,0,{});
  part("projector",0,H-.42,-.6,{size:[1,.42,1],yaw:pi});
  const preview=tex(960,540,g=>draw(g,d.preview)),display=flat(0xffffff,preview),SW=3.7,SH=SW*9/16,SY=1.66;
  part("screen",0,SY-SH/2-.05,-Z+.03,{size:[SW+.09,SH+.13,1]});P(SW,SH,display,0,SY,-Z+.105);yield;
  function refresh(){
    draw(preview.image.getContext("2d"),d.preview);preview.needsUpdate=true;
  }
  for(const i of [-1,0,1]){
    const id=i===0?"send":i<0?"shape":"color",n=i===0?send:i<0?pattern:palette;
    const x=i*1.63;
    B(.62,.74,.42,oak,x,.37,-5.42);B(.68,.04,.5,dark,x,.76,-5.42);
    B(.50,.30,.03,dark,x,.98,-5.52,{rx:-.32,cast:false});P(.46,.259,display,x,.985,-5.503,{rx:-.32});
    const caption=tex(384,48,(g,w,h)=>{
      g.fillStyle="#192433";g.fillRect(0,0,w,h);
      g.fillStyle="#ffffff";g.font="bold 35px sans-serif";g.textAlign="center";
      g.fillText(tr(n),w/2,37,350);
    });
    P(.4,.05,flat(0xffffff,caption),x,.66,-5.208);
    C(.045,.05,.03,flat([0x54ecff,0xffc36b,0xf77baf][i+1]),x,.795,-5.27,no);
    solid(x-.36,x+.36,-5.7,-5.16);
    spot({id,n,x,z:-4.6,r:.54,pick:[x,.65,-5.42,.8,1.3,.6],fn(){
      if(!i){
        d.live={...d.preview};d.paused=false;d.phase=0;
        return tr(L("2층 상영 중","On display on 2F"))+"   "+title(d.live);
      }
      d.preview[id]=(d.preview[id]+1)%3;refresh();return title(d.preview);
    }});
  }
}
})();
