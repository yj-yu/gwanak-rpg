/* 151동 미술관 MoA: 1층 중앙홀(gw-moalobby), 2층(gw-moa, 뒤 전시실과 앞 계단식 강의실), 3층 전시실(gw-moalight).
   2005년 준공 사진과 단면, 2026년 전시 사진에서 읽은 재료와 짜임으로 다시 지었다(2026-12-26). 근거와 어림은 project/memory/gwanak-indoor-show.md
     가운데가 지하부터 천창까지 트인 중정이고, 노출콘크리트 계단이 하얗게 빛나는 세로 골 판 사이를 돌아 오른다.
     2층 앞쪽은 비스듬한 흰 단이 끝으로 갈수록 높아지고, 나무 계단이 단을 가르며 3층으로 이어진다. 강의실 위는 3층까지 트였다.
   건물 좌표: x -29.5(뒤) ~ 30.5(정문 마당 쪽 끝), z +-12.1, 높이는 1층 바닥이 0. 2층과 3층 방은 x 에 X, y 에 -Y[층] 을 더한 자리다.
   전시된 매듭, 빛의 숲, 조각난 정문, 그림은 모두 이 게임이 지어낸 작품이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-moa"])return;
const {L}=PlayKit,pi=Math.PI;
const sculpture=L("2층 조각 전시실","2F Sculpture"),light=L("3층 빛 전시실","3F Light"),lobby=L("1층 중앙홀","1F Atrium");
const Y=[0,0,5.32,11.1],X=20.6,TOP=[0,4.05,4.6,4.05];                    // 층 바닥, 층마다 천장 높이(3층 4m 는 한국건축가협회 작품 소개)
const W0=-6.87,W1=6.31,N=-2.68,S=8.35,BACK=12.1,TIP=30.5,TAIL=-29.5,CORE=11.75,ROOF=Y[3]+TOP[3],LOW=-4.9;
const first={a:N,step:.25125,half:16,mid:.74,h:Y[2]};                    // 1층에서 2층(z 를 따라 오른다)
const second={a:-4.25,step:9.6/34,half:17,mid:.96,h:Y[3]-Y[2]};          // 2층에서 3층(x 를 따라 오른다)
const ramp={a:14.6,step:.4,n:34,z0:-8.1,z1:-5.8,h:Y[3]-Y[2]};            // 강의실 단을 가르는 나무 계단
const tier={a:15.5,run:1.62,n:7,up:2.84/7,tilt:[-.03,.04,-.02,.06,0,.05,0]},HOLE={x0:15.2,x1:28.2,z:8.2};
const edge=(k,z)=>tier.a+tier.run*k+tier.tilt[k]*z;
function rise(s,v,smooth){
  const a=(v-s.a)/s.step,b=(v-s.a-s.mid)/s.step-s.half;
  const t=Math.max(0,Math.min(s.half,a))+Math.max(0,Math.min(s.half,b));
  return (smooth?t:Math.ceil(t))*s.h/(s.half*2);
}
function hallFloor(x,z,smooth){
  x-=X;
  if(z>ramp.z0&&z<ramp.z1&&x>=ramp.a){const t=Math.min(ramp.n,(x-ramp.a)/ramp.step);return (smooth?t:Math.ceil(t))*ramp.h/ramp.n;}
  if(x>=15.18&&Math.abs(z)<1.18){const t=Math.min(20,(x-15.18)/.58);return (smooth?t:Math.ceil(t))*.142;}
  if(x>=15){let h=0;for(let k=0;k<tier.n;k++)if(x>=edge(k,z))h=(k+1)*tier.up;return h;}
  if(z>=6.1&&z<S&&x<8.8)return rise(second,x,smooth);
  return 0;
}
const dice=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);

/* 재료마다 한 덩어리로 모으는 도구. 그리기 호출이 재료 수만큼만 는다. 면은 앞에서 볼 때 반시계 방향으로 준다 */
const CUBE=[[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]],
  [[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]];
function studio(c,f){
  const T=c.TH,y0=Y[f],ox=f===1?0:X,bags=new Map(),hues=new Map(),signs=[];
  const M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),O=new T.Vector3(),ONE=new T.Vector3(1,1,1),V=new T.Vector3();
  const paint=c.mat(0xffffff,.6,{vertexColors:true}),metal=c.mat(0xffffff,.3,{vertexColors:true,metalness:.72});
  const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const rgb=h=>{let a=hues.get(h);if(!a){const k=new T.Color(h);hues.set(h,a=[k.r,k.g,k.b]);}return a;};
  function open(k){
    const m=k.isMaterial?k:k.m;let b=bags.get(m);
    if(!b)bags.set(m,b={p:[],n:[],c:m.vertexColors?[]:null,t:m.map?[]:null});
    b.k=k.isMaterial?null:rgb(k.h);return b;
  }
  function tri(b,A,B,D,n){
    for(const P of [A,B,D]){b.p.push(P[0]+ox,P[1]-y0,P[2]);b.n.push(n[0],n[1],n[2]);if(b.c)b.c.push(b.k[0],b.k[1],b.k[2]);}
  }
  function cross(a,d){const n=[a[1]*d[2]-a[2]*d[1],a[2]*d[0]-a[0]*d[2],a[0]*d[1]-a[1]*d[0]],l=Math.hypot(n[0],n[1],n[2])||1;return [n[0]/l,n[1]/l,n[2]/l];}
  const less=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  function quad(k,A,B,C,D,uv){
    const b=open(k),n=cross(less(B,A),less(D,A));tri(b,A,B,C,n);tri(b,A,C,D,n);
    if(b.t){const [p,q,r,s]=uv||[[0,0],[1,0],[1,1],[0,1]];b.t.push(...p,...q,...r,...p,...r,...s);}
  }
  // 둥근 판: 가운데 o, 가로 u, 세로 v. u x v 쪽을 본다
  function disc(k,o,u,v,r,inner=0,n=16){
    const b=open(k),N0=cross(u,v),p=(R,t)=>[0,1,2].map(i=>o[i]+R*(u[i]*Math.cos(t)+v[i]*Math.sin(t)));
    for(let i=0;i<n;i++){const a=i*2*pi/n,e=(i+1)*2*pi/n;if(inner){tri(b,p(inner,a),p(r,a),p(r,e),N0);tri(b,p(inner,a),p(r,e),p(inner,e),N0);}else tri(b,o,p(r,a),p(r,e),N0);}
  }
  function at(w,h,d,k,x,y,z,o={}){
    M.compose(O.set(x,y,z),Q.setFromEuler(E.set(o.rx||0,o.ry||0,o.rz||0)),ONE);
    for(const F of CUBE)quad(k,...F.map(p=>{V.set(p[0]*w,p[1]*h,p[2]*d).applyMatrix4(M);return [V.x,V.y,V.z];}));
  }
  // 세로 벽: (x0,z0) 에서 (x1,z1) 로 간다. +x 로 가면 +z, -x 로 가면 -z, -z 로 가면 +x, +z 로 가면 -x 를 본다
  function wall(k,x0,z0,x1,z1,a,b,holes){
    const len=Math.hypot(x1-x0,z1-z0),p=(u,y)=>[x0+(x1-x0)*u/len,y,z0+(z1-z0)*u/len];
    if(!holes)return quad(k,p(0,a),p(len,a),p(len,b),p(0,b));
    const g=open(k),v=(u,y)=>new T.Vector2(u,y),ring=[v(0,a),v(len,a),v(len,b),v(0,b)],cut=holes.map(h=>h.map(q=>v(q[0],q[1])));
    const all=ring.concat(...cut),n=cross(less(p(len,a),p(0,a)),less(p(0,b),p(0,a)));
    for(const t of T.ShapeUtils.triangulateShape(ring,cut)){
      const [A,B,D]=t.map(i=>all[i]),turn=(B.x-A.x)*(D.y-A.y)-(B.y-A.y)*(D.x-A.x)<0;
      const [i,j,q]=(turn?[A,D,B]:[A,B,D]).map(s=>p(s.x,s.y));tri(g,i,j,q,n);
    }
  }
  const flat=(k,x0,x1,z0,z1,y)=>quad(k,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0]);
  const roof=(k,x0,x1,z0,z1,y)=>quad(k,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]);
  function sign(x,y,z,w,h,text,ry=0,ink="#f3f4ec",paper="#213339"){signs.push([x,y,z,w,h,text,ry,ink,paper]);}
  function pour(walk){
    if(signs.length){// 안내판은 캔버스 한 장에 모두 그린다
      const rows=Math.ceil(signs.length/2),map=c.tex(1024,rows*112,g=>{
        g.textAlign="center";g.textBaseline="middle";g.font="bold 52px sans-serif";
        signs.forEach((s,i)=>{const gx=i%2*512,gy=(i>>1)*112;g.fillStyle=s[8];g.fillRect(gx,gy,512,112);g.fillStyle=s[7];g.fillText(window.I18N?.lang==="en"?I18N.t(s[5]):s[5],gx+256,gy+59,470);});
      }),m=new T.MeshBasicMaterial({map,toneMapped:false,color:0xf2f2f0});
      signs.forEach(([x,y,z,w,h,,ry],i)=>{
        const a=Math.cos(ry)*w/2,b=-Math.sin(ry)*w/2,u0=i%2/2+.002,u1=u0+.496,v1=1-(i>>1)/rows-.004,v0=v1-1/rows+.008;
        quad(m,[x-a,y-h/2,z-b],[x+a,y-h/2,z+b],[x+a,y+h/2,z+b],[x-a,y+h/2,z-b],[[u0,v0],[u1,v0],[u1,v1],[u0,v1]]);
      });
    }
    for(const [m,b] of bags){
      const g=new T.BufferGeometry(),F=(a,n)=>new T.Float32BufferAttribute(a,n);
      g.setAttribute("position",F(b.p,3));g.setAttribute("normal",F(b.n,3));if(b.c)g.setAttribute("color",F(b.c,3));if(b.t)g.setAttribute("uv",F(b.t,2));
      const o=c.add(new T.Mesh(g,m),0,0,0,{cast:false});o.receiveShadow=false;if(walk.has(m))c.floor(o);
    }
  }
  // 계단처럼 비탈진 곳을 누를 수 있게 하는 안 보이는 판
  const hidden=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
  function slope(w,d,x,y,z,turn,tilt){const p=new T.Mesh(new T.PlaneGeometry(w,d),hidden);p.rotation.order="YXZ";p.position.set(x+ox,y-y0,z);p.rotation.set(-pi/2-tilt,turn,0);p.userData.noBake=true;c.scene.add(p);c.floor(p);}
  return {at,quad,disc,wall,flat,roof,sign,pour,slope,ox,y0,P:h=>({m:paint,h}),K:h=>({m:metal,h}),G:h=>({m:glow,h}),
    part:(id,x,y,z,o)=>c.part(id,x+ox,y-y0,z,o),lamp:(x,y,z,w,d,o)=>c.lamp(x+ox,y-y0,z,w,d,o),shine:(x,y,z,w,h,o)=>c.window(x+ox,y-y0,z,w,h,o)};
}

// 세로 골이 있는 반투명 판(폭 0.6m, 가로 이음 2.2m). 뒤의 형광등으로 하얗게 빛난다. 한 장이 2.4 x 2.2m
function ribbed(g,w,h){
  const a=g.createLinearGradient(0,0,0,h);
  for(const [t,k] of [[0,"#dfe6f0"],[.12,"#f3f6fb"],[.46,"#ffffff"],[.8,"#edf2f9"],[1,"#d3dce8"]])a.addColorStop(t,k);
  g.fillStyle=a;g.fillRect(0,0,w,h);
  for(let x=0;x<w;x+=5){g.fillStyle="#7d8fa824";g.fillRect(x,0,1.6,h);g.fillStyle="#ffffff66";g.fillRect(x+2.4,0,1.2,h);}
  for(let i=0;i<4;i++){
    const x=i*w/4,s=g.createLinearGradient(x,0,x+w/4,0);
    s.addColorStop(0,"#6d7f9a4d");s.addColorStop(.08,"#ffffff00");s.addColorStop(.5,"#ffffff40");s.addColorStop(.93,"#ffffff00");s.addColorStop(1,"#5c6e8a44");
    g.fillStyle=s;g.fillRect(x,0,w/4,h);g.fillStyle="#54657f99";g.fillRect(x,0,1.8,h);g.fillStyle="#ffffff";g.fillRect(x+2,0,3,h);
  }
  g.strokeStyle="#70829c88";g.lineWidth=1.6;g.beginPath();g.moveTo(0,h-5);for(let x=0;x<=w;x+=2)g.lineTo(x,h-5+Math.sin(x*pi/w*16)*2.2);g.stroke();
}
// 창밖: 하늘, 겹친 관악산 자락, 나무
function outside(g,w,h){
  const sky=g.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#9cc6e4");sky.addColorStop(.55,"#eaf2f4");sky.addColorStop(1,"#c9d0c4");
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  ["#a9bfc9","#8dabaf","#6f918c","#557a68","#3f6148"].forEach((k,j)=>{
    g.fillStyle=k;g.beginPath();g.moveTo(0,h);
    for(let x=0;x<=w;x+=2){const u=x*1536/w;g.lineTo(x,h*(.36+.115*j)+h*(.11*Math.sin(.006*u+j*1.3)+.05*Math.sin(.021*u+j)+.014*Math.sin(.054*u))*(1-j*.16)+(j>2?Math.sin(u*.33+j)*2.4+Math.cos(u*.71)*1.8:0));}
    g.lineTo(w,h);g.fill();
  });
}

function* hall(c,f,art){
  const {TH:T,spot,solid,partition}=c,Z=studio(c,f),{at,quad,disc,wall,flat,roof,sign,slope,P,K,G,ox,y0,part,lamp,shine}=Z;
  const white=c.surf("paint",{c:0xf2f1ec}),conc=c.surf("conc",{c:0x94958d}),ply=c.surf("maple",{c:0xc49c6a,tint:1});
  const board=c.surf("oak",{c:0x8c6947,tint:1}),slab=c.surf("conc",{c:0x8f8d85,r:-.2}),plank=c.surf("oak",{c:0x57402f,tint:1,s:1.35});
  const ceil=f===3?c.surf("paint",{c:0xd9d4c9}):white,ground=[0,board,slab,plank];
  const ribs=new T.MeshBasicMaterial({map:c.tex(512,512,ribbed,1,1),toneMapped:false,color:0xf6f8fb});
  const view=new T.MeshBasicMaterial({map:c.tex(1024,256,outside),toneMapped:false}),sky=new T.MeshBasicMaterial({color:0xf3f8ff,toneMapped:false});
  const upper=f===1?G(0xdde1e4):white;// 1층에서 올려다보이는 위층 면은 구운 자리 밖이라 고른 밝기로 둔다
  const steel=K(0xc6c9ca),dim=K(0x8f9496),line=G(0xf3f8ff),band=P(0x36423f),frame=P(0xefeee9),black=P(0x1b1c1e);
  function tint(){// 창밖과 천창은 시각과 비를 따른다
    const h=PlayKit.hour(),n=h<6||h>=19,wet=PlayKit.rain(),dusk=h<8||h>=17;
    view.color.setHex(n?0x24344f:wet?0xa3afb8:dusk?0xffc49c:0xffffff);sky.color.setHex(n?0x3b4a66:wet?0xc3ccd4:dusk?0xffe3c8:0xf3f8ff);
  }
  tint();let next=1;c.anim(t=>{if(t>next){tint();next=t+1;}});
  const link=(id,x,z,n,to,via,r=.56)=>spot({id,x:x+ox,z,n,r,fn(){IndoorAccess.goFloor(c.def.id,to,via);return false;}});
  // 빛나는 세로 골 벽. 그림은 건물 좌표에 맞춰 이어진다
  const lit=(x0,z0,x1,z1,a,b)=>{const wide=x0!==x1,u=v=>v/2.4,p=wide?x0:z0,q=wide?x1:z1;
    quad(ribs,[x0,a,z0],[x1,a,z1],[x1,b,z1],[x0,b,z0],[[u(p),a/2.2],[u(q),a/2.2],[u(q),b/2.2],[u(p),b/2.2]]);};
  const can=(x,y,z,i=30)=>{part("downlight",x,y,z,{s:1,age:.04});lamp(x,y-.01,z,.14,.14,{i});};
  const aim=(x,y,z,yaw,i=70,k=0xf0efec)=>{part("spot",x,y,z,{yaw,c:k,age:.04});lamp(x+Math.sin(yaw)*.1,y-.2,z+Math.cos(yaw)*.1,.08,.08,{i,c:0xfff7ec});};
  // 천장의 검은 홈과 거기 달린 스포트. yaws 를 차례로 돌려 쓴다
  function slot(x0,z0,x1,z1,y,n,yaws,i=70){
    const wide=x0!==x1,len=Math.hypot(x1-x0,z1-z0),k=Math.ceil(len/4);
    for(let j=0;j<k;j++){const t=(j+.5)/k;part("slot",x0+(x1-x0)*t,y,z0+(z1-z0)*t,{size:[len/k,1,1],yaw:wide?0:pi/2,age:.04});}
    for(let j=0;j<n;j++){const t=(j+.5)/n;aim(x0+(x1-x0)*t,y-.002,z0+(z1-z0)*t,yaws[j%yaws.length]+(j%3-1)*.12,i);}
  }
  // 바닥판 끝: 짙은 유리 띠, 아래 선 조명, 유리 난간. yaw 는 빈 곳 쪽
  function brink(x0,z0,x1,z1,y,yaw,rail=true,dark=band){
    const len=Math.hypot(x1-x0,z1-z0),sx=Math.sin(yaw),sz=Math.cos(yaw),wide=x0!==x1;
    wall(dark,x0+sx*.004,z0+sz*.004,x1+sx*.004,z1+sz*.004,y-.9,y-.02);
    at(wide?len:.05,.03,wide?.05:len,steel,(x0+x1)/2+sx*.005,y-.012,(z0+z1)/2+sz*.005);
    at(wide?len:.035,.03,wide?.035:len,line,(x0+x1)/2+sx*.02,y-.92,(z0+z1)/2+sz*.02);
    if(!rail)return;
    const n=Math.max(1,Math.round(len/1.25));
    for(let j=0;j<n;j++){const t=(j+.5)/n;part("rail-glass",x0+(x1-x0)*t,y,z0+(z1-z0)*t,{size:[len/n,1,1],yaw,age:.05});}
  }
  /* 노출콘크리트 계단: 톱니 옆면이 그대로 보인다. 빈 쪽은 유리 난간, 벽 쪽은 손잡이 */
  function flight(s,wide,base,mid,w){
    const t=s.h/s.half/2,b=s.step*s.half,put=(a,l,y,h,k,dw=0)=>at(wide?l:w+dw,h,wide?w+dw:l,k,wide?a:mid,y,wide?mid:a);
    const open=wide?mid-w/2:mid+w/2,shut=wide?mid+w/2-.07:mid-w/2+.07,yaw=wide?pi:pi/2,ang=Math.atan2(t,s.step);
    for(let j=0;j<2;j++){
      const a=s.a+j*(b+s.mid),y=base+j*s.h/2;
      for(let i=0;i<s.half;i++){
        const q=y+t*(i+1);put(a+s.step*(i+.5),s.step+.012,q-.18,.36,conc);put(a+s.step*i+.025,.02,q+.001,.004,dim,-.2);
      }
      const n=4,run=b/n;
      for(let i=0;i<n;i++){const v=a+run*(i+.5),h=y+t*((v-a)/s.step+1);part("rail-glass-fall",wide?v:open,h,wide?open:v,{size:[run,run*t/s.step/.66,1],yaw,age:.05});}
      const v=a+b/2,h=y+s.h/4+t,d=Math.hypot(b,s.h/2),r=wide?{rz:ang}:{rx:-ang};
      const bar=(k,q,cz,up)=>at(wide?d:q,q,wide?q:d,k,wide?v:cz,h+up,wide?cz:v,r);
      bar(steel,.036,shut,.86);bar(line,.03,open+(wide?-.01:.01),-.42);
      for(let i=0;i<4;i++){const u=a+b*(i+.5)/4,hy=y+t*((u-a)/s.step+1);at(wide?.02:.07,.02,wide?.07:.02,steel,wide?u:shut-.035,hy+.83,wide?shut+.035:u);}
      if(!j){// 중간 참
        const p=a+b+s.mid/2,q=y+s.h/2;put(p,s.mid,q-.18,.36,conc);
        part("rail-glass",wide?p:open,q,wide?open:p,{size:[s.mid,1,1],yaw,age:.05});
        at(wide?s.mid:.036,.036,wide?.036:s.mid,steel,wide?p:shut,q+.86,wide?shut:p);at(wide?s.mid:.03,.03,wide?.03:s.mid,line,wide?p:open+.01,q-.4,wide?open-.01:p);
      }
    }
  }
  flight(first,false,0,-5.56,2.62);
  flight(second,true,Y[2],7.225,2.25);
  yield;

  /* 중정: 지하 바닥에서 천창까지 */
  flat(conc,W0,W1,-S,S,LOW);wall(white,W0,-S,W1,-S,LOW,-1);roof(white,W0,W1,-S,N,-1);
  lit(W1,S,W0,S,LOW,Y[2]);
  if(f===1)lit(W1,S,W0,S,Y[2],Y[3]);
  else{lit(W1,S,-4.25,S,Y[2],Y[3]);lit(-4.25,S,W0,S,Y[2]+2.7,Y[3]);}
  lit(W0,S,W0,N,LOW,Y[3]);lit(W1,-1.84,W1,S,LOW,Y[3]-.3);
  wall(upper,W0,S,W0,N,Y[3],ROOF);wall(upper,W1,-1.84,W1,6.11,Y[3]-.3,ROOF);
  if(f<3)wall(upper,W1,S,W0,S,Y[3],ROOF);
  for(const [a,b,z] of [[W0,1.7,.6],[W0,6.4,3.1],[W0,-2.6,5.2],[W1,2.4,.9],[W1,7.7,4.4]]){const s=a===W0?1:-1;disc(black,[a+s*.004,b,z],[0,0,-s],[0,1,0],.075);}// 판에 드문드문 난 둥근 구멍
  for(const [x,y] of [[-3.4,1.2],[2.7,3.4],[5.1,8.1],[-1.1,7.2],[.6,-1.7]])disc(black,[x,y,S-.004],[-1,0,0],[0,1,0],.075);
  // 바닥판 끝과 난간
  brink(W0,N,W1,N,0,0,false);
  brink(W0,N,W1,N,Y[2],0);brink(W1,N,W1,-1.84,Y[2],-pi/2);
  brink(-4.25,N,W1,N,Y[3],0);brink(W1,N,W1,-1.84,Y[3],-pi/2);brink(-4.25,S,-4.25,N,Y[3],pi/2);
  brink(W1,S,-4.25,S,Y[3],pi,f===3);
  wall(conc,W1,6.1,W1,S,Y[3]-.36,Y[3]);
  at(2.62,.36,2.25,conc,-5.56,Y[2]-.181,7.225);at(2.6,.02,.05,steel,-5.56,Y[2]-.008,6.12);
  // 천창: 깊은 흰 우물을 가로지르는 철골 보
  const hole=[-3.85,5.9,-2.25,6.0],deep=ROOF+1.9;
  roof(upper,W0,W1,N,hole[2],ROOF);roof(upper,W0,W1,hole[3],S,ROOF);roof(upper,W0,hole[0],hole[2],hole[3],ROOF);roof(upper,hole[1],W1,hole[2],hole[3],ROOF);
  wall(white,hole[0],hole[2],hole[1],hole[2],ROOF,deep);wall(white,hole[1],hole[3],hole[0],hole[3],ROOF,deep);wall(white,hole[0],hole[3],hole[0],hole[2],ROOF,deep);wall(white,hole[1],hole[2],hole[1],hole[3],ROOF,deep);
  roof(sky,hole[0],hole[1],hole[2],hole[3],deep);
  for(let i=0;i<4;i++){
    const x=hole[0]+(i+.5)*(hole[1]-hole[0])/4,d=hole[3]-hole[2],m=(hole[2]+hole[3])/2;
    at(.20,.02,d,frame,x,ROOF+.62,m);at(.02,.34,d,frame,x,ROOF+.80,m);at(.20,.02,d,frame,x,ROOF+.98,m);
    for(const z of [-.4,3.8])aim(x,ROOF+.61,z+(i%2)*.7,i%2?0:pi,40,0x9a9ea0);
  }
  for(let i=1;i<3;i++)at(hole[1]-hole[0],.06,.06,frame,1.025,deep-.12,hole[2]+i*(hole[3]-hole[2])/3);
  lamp(1.025,deep-.1,1.875,hole[1]-hole[0]-.1,hole[3]-hole[2]-.1,{i:.22,c:0xeaf2ff});
  // 빛나는 벽이 내는 빛
  const mid=f<3?y0+2.6:Y[3]-3;
  shine(f===1?-.28:1.03,mid,S-.03,f===1?13.1:10.5,5.1,{ry:pi,sky:.13});shine(W0+.02,mid,2.83,10.9,5.1,{ry:pi/2,sky:.13});shine(W1-.02,mid,2.1,7.9,5.1,{ry:-pi/2,sky:.13});

  /* 중정 북쪽에 겹친 세 층의 복도. 지금 층은 넓게, 다른 층은 보이는 만큼만 */
  for(let j=1;j<4;j++){
    const y=Y[j],h=y+TOP[j],back=j===f&&f>1?-BACK:-S,m=j===3&&f===3?ceil:j===1?white:upper;
    flat(ground[j],W0,CORE,back,N,y);flat(ground[j],W1,CORE,N,-1.84,y);roof(m,W0,CORE,back,N,h);roof(m,W1,CORE,N,-1.84,h);
    if(j<3)wall(j===1?white:upper,W0,N,W1,N,h,Y[j+1]-.9);
    wall(white,CORE,-1.84,W1,-1.84,y,h);
    if(j!==f){const k=j===1?white:upper;wall(k,W0,-S,CORE,-S,y,h);wall(k,CORE,-S,CORE,-1.84,y,h);wall(k,W0,N,W0,-S,y,h);}
    if(j>1)flat(ground[j],W0,-4.25,6.1,S,y+.001);if(j===3)flat(plank,W0,-4.25,N,6.1,y);
  }
  roof(upper,W0,-4.25,6.1,S,Y[3]-.9);wall(upper,-4.25,6.1,W0,6.1,Y[3]-.9,Y[3]);
  // 1층 유리벽: 중정을 바닥에서 천장까지 맑은 유리로 막았다
  for(let i=0,n=8,w=(W1+4.25)/n;i<n;i++)part("glass-wall",-4.25+w*(i+.5),0,N,{size:[w,TOP[1],1],age:.04});
  // 승강기: 스테인리스 문 하나
  for(let j=1;j<4;j++){
    const y=Y[j];part("elev-frame",8.81,y,-1.905,{size:[1.1,2.1,1],yaw:pi,age:.05});
    for(const s of [-1,1])part("elev-leaf",8.81+s*.275,y+.005,-1.86,{size:[.548,2.1,1],yaw:pi,age:.05});
    at(1.36,2.36,.03,dim,8.81,y+1.18,-1.856);part("elev-panel",7.98,y+1.1,j===1&&f===1?-1.89:-1.842,{yaw:pi,age:.05});
  }
  yield;

  function reception(){
    /* 1층 중앙홀: 들어서면 왼쪽이 유리벽 너머 중정, 오른쪽이 긴 안내대와 유리 선반 */
    const H=TOP[1];
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){// 헤어라인 알루미늄 판(1.09 x 1.01m)
      const x=W1+(i+.5)*(CORE-W1)/5,y=(j+.5)*H/4;if(Math.abs(x-8.81)<.7&&y<2.2)continue;at((CORE-W1)/5-.012,H/4-.012,.03,K((i+j)%2?0xb7b9b8:0xaeb1b0),x,y,-1.872);
    }
    at(CORE-W1,.03,.03,line,9.03,H-.03,-1.93);lamp(9.03,H-.05,-1.95,5.2,.05,{i:2});
    part("column-wrap",W1,0,-2.45,{size:[.46,H,.46],c:0xf1f0eb,age:.04});
    // 끝 벽: 합판과 앞으로 드러난 흰 철골
    wall(ply,W0+.02,N,W0+.02,-S,0,H);wall(white,W0,-S,CORE,-S,0,H);
    for(let i=1;i<5;i++)at(.006,H,.008,P(0x6d5232),W0+.024,H/2,-S+i*1.134);
    const up=[0,0,Math.SQRT1_2,Math.SQRT1_2];
    for(const z of [-7.9,-3.05])part("beam-h",W0+.17,H/2,z,{size:[H,1,1],q:up,c:0xeceae4,age:.05});
    at(.22,.22,Math.hypot(4.7,H)-.2,frame,W0+.17,H/2,-5.475,{rx:Math.atan2(H,4.7)});
    // 유리 선반 진열장과 상품. 책, 상자, 잔, 엽서 묶음은 지어낸 색면이다
    const r=dice(151),goods=[0xd9b48a,0x7f9fae,0xc96f5a,0xe7e1d2,0x3f5566,0x9db19a,0xd3c04f,0x8a7ba6,0xf0eee8,0x2f3336].map(P);
    for(let i=0;i<7;i++){
      const x=-3.0+1.2*(i+.5);part("shelf-glass",x,0,-S+.02,{size:[1.2,1,1],c:0xeceae4,age:.04});
      for(let j=0;j<6;j++)for(let u=-.5;u<.42;){
        const k=r(),w=k<.3?.05+.03*r():k<.7?.12+.08*r():.2+.07*r(),h=k<.3?.2+.09*r():k<.7?.09+.1*r():.13+.13*r(),d=k<.7?.12+.05*r():.03;
        at(w,h,d,goods[Math.floor(r()*goods.length)],x+u+w/2,.455+.56*j+h/2,-S+.24+.03*r(),k>=.7?{rx:-.16}:{});u+=w+(k<.3&&r()<.7?.004:.06+.1*r());
      }
      lamp(x,3.86,-S+.16,1.1,.12,{i:2.4});
    }
    // 긴 안내대: 앞면 위쪽이 유리 진열 띠
    part("counter-show",1.17,0,-6.05,{size:[8,1,1],c:0xe3e4e1,age:.04});solid(-2.92,5.23,-S,-5.55);
    for(let i=0;i<13;i++)at(.16+.05*(i%3),.012+.02*(i%4),.12,goods[i*3%goods.length],-2.5+i*.62,.735+.01*(i%4),-5.86+.02*(i%2));
    for(const x of [-1.1,3.6])part("pc",x,1.05,-6.12,{yaw:pi,age:.05});
    for(let i=0;i<6;i++)at(.21,.006+.012*i,.297,i%2?P(0xe9e6dc):P(0x53748c),1.05+i*.26,1.053+.006*i,-5.93);
    part("papers",2.75,1.05,-6.05,{yaw:.2,age:.05});part("mug",-.45,1.05,-6.2,{c:0xf0eee8,age:.05});
    sign(1.17,.42,-5.684,1.35,.24,L("안내","Information"),0,"#33383a","#dfe0dd");
    // 천장: 엇갈려 흩어진 둥근 매입등과 벽 옆 검은 틈
    for(let i=0;i<9;i++)for(let j=0;j<3;j++){const x=-5.7+i*2.02+(j%2)*.95,z=-7.35+j*1.95+(i%2)*.34;if(x<11.2)can(x,H,z,j?20:16);}
    for(const [a,b,z] of [[W0,CORE,-S+.03],[W0,W1,N-.09],[W1,CORE,-1.93]])at(b-a,.012,.05,black,(a+b)/2,H-.004,z);
    for(const x of [8.0,10.4])part("sprinkler",x,H,-4.9,{age:.05});part("smoke",3.1,H,-4.2,{age:.05});part("speaker-ceil",-1.3,H,-6.0,{age:.05});
    // 드나드는 문: 가운데 두 짝이 미끄러지는 유리문
    const D0=-6.44,D1=-3.12,DH=3.1,dm=(D0+D1)/2;
    wall(white,CORE,-S,CORE,D0,0,H);wall(white,CORE,D1,CORE,-1.84,0,H);wall(white,CORE,D0,CORE,D1,DH,H);
    for(const z of [D0,D1])at(.36,DH,.02,dim,CORE+.17,DH/2,z);at(.36,.02,D1-D0,dim,CORE+.17,DH-.01,dm);
    for(let i=0;i<4;i++){const z=D0+(i+.5)*(D1-D0)/4;part("glass-pane",CORE+(i%3?.05:.1),.02,z,{size:[.82,2.42,1],yaw:-pi/2,age:.04});part("glass-pane",CORE+.1,2.52,z,{size:[.82,.56,1],yaw:-pi/2,age:.04});}
    for(const z of [D0,-5.61,-3.95,D1])at(.06,DH,.045,steel,CORE+.09,DH/2,z);
    for(const z of [-4.81,-4.75])at(.05,2.42,.03,steel,CORE+.05,1.23,z);
    at(.14,.09,D1-D0,steel,CORE+.09,2.48,dm);at(.12,.012,D1-D0,steel,CORE+.06,.007,dm);
    for(const z of [-4.92,-4.64])at(.03,.62,.026,dim,CORE+.0,1.16,z);
    flat(P(0xb5b2aa),CORE,CORE+7,-14,6,-.02);quad(view,[CORE+7,-1.5,-20],[CORE+7,-1.5,12],[CORE+7,9,12],[CORE+7,9,-20]);
    shine(CORE-.02,DH/2,dm,D1-D0,DH,{ry:-pi/2,sky:.5});
    part("exit-sign",CORE-.004,3.42,dm,{yaw:-pi/2,age:.04});sign(CORE-.006,2.2,-7.4,1.2,.27,L("나가는 곳","Exit"),-pi/2);
    spot({id:"exit",x:10.53,z:-4.78,r:.694,n:L("미술관 나가기","Leave MoA"),fn(){Rooms.close();return false;}});
    // 승강기 앞: 2층과 3층
    link("lift",8.1,-2.86,sculpture,"gw-moa");link("express",9.62,-2.86,light,"gw-moalight");
    sign(7.36,2.62,-1.90,1.2,.27,sculpture,pi);sign(10.26,2.62,-1.90,1.2,.27,light,pi);
    partition(W1,CORE,-1.84,S);partition(-CORE,W0,-S,S);
    solid(-4.26,W1+.02,N-.03,S);solid(W0,-4.25,8.22,S);solid(6.06,6.56,-2.7,-1.84);
    link("steps",-5.57,6.51,sculpture,"gw-moa","stairs");sign(-5.55,Y[2]+1.63,S-.012,1.17,.28,sculpture,pi);
    spot({id:"shop",x:-3.7,z:-6.6,r:.62,pick:[-2.4,1.5,-8.1,1.3,2.6,.6],n:L("유리 선반 둘러보기","Browse the glass shelves"),fn(){
      return L("엽서와 작은 도록, 손바닥만 한 조각이 바닥부터 천장까지 놓여 있어요.","Postcards, slim catalogues and palm-sized sculptures fill the shelves from floor to ceiling.");
    }});
    // 파란 안내 포스터
    const ink=c.tex(512,768,(g,w,h)=>{
      const a=g.createLinearGradient(0,h,w,0);a.addColorStop(0,"#112f60");a.addColorStop(.45,"#0048bf");a.addColorStop(1,"#197dd4");
      g.fillStyle=a;g.fillRect(0,0,w,h);g.font="bold 131px sans-serif";g.fillStyle="white";g.fillText("MoA",42,164);g.font="bold 25px sans-serif";g.fillText("SNU MUSEUM OF ART",48,219);
      for(let i=0;i<31;i++){g.beginPath();g.moveTo(-3,342+i*18);g.bezierCurveTo(199,459+i*7,215,148+i*24,520,383+i*9);g.lineWidth=3.6;g.strokeStyle=i===15?"#ffde77":"#c8efffa3";g.stroke();}
      g.font="bold 51px sans-serif";g.fillText("1F",43,731);
    });
    c.panel(1.9,2.85,new T.MeshStandardMaterial({map:ink,roughness:.7}),W0+.36,2.0,-4.78,{ry:pi/2});at(.03,2.85,1.9,frame,W0+.34,2.0,-4.78);
    c.host({key:"gw-moalobby",role:"grad",top:"#2e446b",x:5.75,z:-6.21,dir:.56,name:L("미술관 안내","Museum information"),
      lines:[L("파란 포스터 앞에서 왼쪽으로 꺾으면 2층 계단이에요.","Turn left at the blue poster for the stairs to 2F."),
        L("2층에서 바꾼 조각의 색으로 3층의 빛도 물들어요.","The colour you choose for the sculpture on 2F also lights up 3F.")]});
    solid(5.556,5.945,-6.397,-6.02);
    const b=first.step*first.half,h=first.h/2;for(let j=0;j<2;j++)slope(2.62,Math.hypot(b,h),-5.56,h*(j+.5),first.a+j*(b+first.mid)+b/2,0,Math.atan2(h,b));
  }

  /* 앞쪽 끝: 2층 계단식 강의실과 그 위로 트인 3층. 두 층에서 모두 보이므로 함께 짓는다 */
  const epoxy=f>1&&c.surf("epoxy",{c:0xdcddd6,r:.12}),wood=f>1&&c.surf("wood-panel",{c:0x774c37});
  const soffit=Y[3]-.86,seam=P(0x7c5c38);
  function prow(){
    flat(epoxy,CORE,16.0,-BACK,BACK,Y[2]);
    // 비스듬한 흰 단 일곱
    const lip=P(0xb4b6ae);
    for(const [z0,z1] of [[1.18,BACK],[ramp.z1,-1.18],[-BACK,ramp.z0]])for(let k=0;k<tier.n;k++){
      const h=Y[2]+(k+1)*tier.up,b=k<tier.n-1,a0=edge(k,z0),a1=edge(k,z1),e0=b?edge(k+1,z0):TIP,e1=b?edge(k+1,z1):TIP;
      quad(epoxy,[a1,h,z1],[e1,h,z1],[e0,h,z0],[a0,h,z0]);quad(epoxy,[a0,h-tier.up,z0],[a1,h-tier.up,z1],[a1,h,z1],[a0,h,z0]);
      quad(lip,[a1,h+.002,z1],[a1+.035,h+.002,z1],[a0+.035,h+.002,z0],[a0,h+.002,z0]);
      wall(epoxy,e0,z0,a0,z0,Y[2],h);wall(epoxy,a1,z1,e1,z1,Y[2],h);
    }
    for(let i=0;i<20;i++){const x=15.18+.58*i,h=(i+1)*.142;at(.58,h,2.36,epoxy,x+.29,Y[2]+h/2,0);at(.03,.004,2.36,lip,x+.02,Y[2]+h+.001,0);}
    flat(epoxy,26.78,TIP,-1.18,1.18,Y[2]+2.84);
    // 나무 계단: 단을 가르며 3층으로. 옆은 세로 나무판과 유리 난간
    const {a,step,n,z0,z1}=ramp,t=ramp.h/n,b=a+step*n,w=z1-z0,zc=(z0+z1)/2;
    for(let i=0;i<n;i++){const h=Y[2]+(i+1)*t;at(step+.02,.05,w,wood,a+step*(i+.5),h-.025,zc);at(.02,t,w,wood,a+step*i+.02,h-t/2-.02,zc);at(.02,.003,w-.2,black,a+step*i+.04,h+.001,zc);}
    quad(wood,[a,Y[2],z1],[b,Y[2],z1],[b,Y[3]-.02,z1],[a,Y[2]+.12,z1]);quad(wood,[b,Y[2],z0],[a,Y[2],z0],[a,Y[2]+.12,z0],[b,Y[3]-.02,z0]);
    for(let i=0;i<14;i++){const run=step*n/14,x=a+run*(i+.5),h=Y[2]+t*((x-a)/step+1),size=[run,run*t/step/.4,1];
      part("rail-ramp",x,h,z1,{size,yaw:0,age:.05});part("rail-ramp-fall",x,h,z0,{size,yaw:pi,age:.05});}
    // 3층 바닥이 끝나는 둘레: 짙은 세로 나무판 턱과 유리 난간
    const {x0,x1,z:hz}=HOLE,lap=(ax,az,bx,bz,yaw)=>brink(ax,az,bx,bz,Y[3],yaw,true,wood);
    lap(x0,hz,x0,-hz,pi/2);lap(x1,hz,x0,hz,pi);lap(x0,-hz,x1,-hz,0);lap(x1,ramp.z1,x1,hz,-pi/2);
    // 3층 바닥 밑: 짙은 알루미늄 세로 날과 그 위 네모 형광등
    const fin=P(0x4a4d4f),deck=P(0x2b2d2f),tube=G(0xfdfbf2);
    roof(deck,CORE,x0,-BACK,BACK,soffit+.16);roof(deck,x0,TIP,-BACK,-hz,soffit+.16);roof(deck,x0,TIP,hz,BACK,soffit+.16);roof(deck,x1,TIP,-hz,hz,soffit+.16);
    for(let z=-BACK+.1;z<BACK;z+=.152){const side=Math.abs(z)>hz;at((side?TIP:x0)-CORE,.13,.026,fin,((side?TIP:x0)+CORE)/2,soffit+.066,z);if(!side)at(TIP-x1,.13,.026,fin,(TIP+x1)/2,soffit+.066,z);}
    for(const z of [-10.2,10.2])for(let i=0;i<6;i++){const x=13.4+i*2.95;at(1.2,.01,.30,tube,x,soffit+.150,z);if(f===2)lamp(x,soffit-.02,z,1.2,.3,{i:3});}
    for(const z of [-6.6,-3.4,0,3.4,6.6]){at(.3,.01,1.2,tube,13.4,soffit+.150,z);if(f===2)lamp(13.4,soffit-.02,z,.3,1.2,{i:3});}
    // 벽: 밝은 합판 사이로 흰 트러스가 같은 면에 드러난다. 기둥 간격 4m 는 겉모습(moa.js)과 같다
    for(const s of [-1,1]){
      const z=s*BACK,H=soffit+.1-Y[2],cx=(TIP+CORE)/2;
      s<0?wall(ply,CORE,z,TIP,z,Y[2],soffit+.16):wall(ply,TIP,z,CORE,z,Y[2],soffit+.16);
      for(const x of [14.5,18.5,22.5,26.5])at(.34,5.3,.05,frame,x,Y[2]+2.3,z-s*.02);
      for(let i=0;i<4;i++)at(Math.hypot(4,H)-.2,.24,.045,frame,16.5+i*4,Y[2]+H/2,z-s*.018,{rz:(i%2?1:-1)*Math.atan2(H,4)});
      at(TIP-CORE,.22,.05,frame,cx,Y[2]+2.32,z-s*.021);at(TIP-CORE,.12,.05,frame,cx,Y[2]+.06,z-s*.021);
      for(let i=0;i<15;i++){const x=12.4+i*1.22;at(.006,4.7,.004,seam,x,Y[2]+2.45,z-s*.003);}
    }
    wall(ply,TIP,-BACK,TIP,BACK,Y[2],soffit+.16);for(let z=-10.9;z<BACK;z+=1.22)at(.004,4.7,.006,seam,TIP-.003,Y[2]+2.45,z);
    wall(white,TIP,BACK,CORE,BACK,Y[3],ROOF);
    // 3층 창 둘: 비스듬히 잘린 북쪽 창과 끝 모서리 창. 자리와 크기는 겉모습의 잘린 자리와 같다
    const n0=21.8,n1=26.8,lean=2.6,b0=12.06,b1=14.0,q=[[n0,b0],[n1,b0],[n1+lean,b1],[n0+lean,b1]],c0=-11.9,c1=-9.9,d0=12.02,d1=14.03,e=[[c0,d0],[c1,d0],[c1,d1],[c0,d1]];
    wall(white,CORE,-BACK,TIP,-BACK,Y[3],ROOF,[q.map(([x,y])=>[x-CORE,y])]);wall(white,TIP,-BACK,TIP,BACK,Y[3],ROOF,[e.map(([z,y])=>[z+BACK,y])]);
    for(let i=0;i<4;i++){
      const [x,y]=q[i],[u,v]=q[(i+1)%4];quad(frame,[x,y,-BACK],[u,v,-BACK],[u,v,-BACK-.4],[x,y,-BACK-.4]);
      const [z,h]=e[i],[z2,h2]=e[(i+1)%4];quad(frame,[TIP,h,z],[TIP,h2,z2],[TIP+.4,h2,z2],[TIP+.4,h,z]);
    }
    part("glass-pane",(n0+n1+lean)/2,b0,-BACK-.3,{size:[n1+lean-n0,b1-b0,1],age:.04});at(.05,b1-b0,.05,dim,n0+3.8,(b0+b1)/2,-BACK-.3);
    part("glass-pane",TIP+.3,d0,(c0+c1)/2,{size:[c1-c0,d1-d0,1],yaw:pi/2,age:.04});
    quad(view,[4,8,-22],[46,8,-22],[46,20,-22],[4,20,-22]);quad(view,[41,8,-24],[41,8,4],[41,20,4],[41,20,-24]);
    if(f===3){shine((n0+n1+lean)/2,(b0+b1)/2,-BACK+.01,5,b1-b0,{ry:0,sky:.45});shine(TIP-.01,(d0+d1)/2,(c0+c1)/2,2,2,{ry:-pi/2,sky:.45});}
    // 3층 바닥과 천장
    flat(plank,CORE,x0,-BACK,BACK,Y[3]);flat(plank,x0,TIP,hz,BACK,Y[3]);flat(plank,x0,TIP,-BACK,-hz,Y[3]);flat(plank,x1,TIP,-hz,hz,Y[3]);flat(plank,x0,x1,-hz,z0,Y[3]-.01);
    roof(f===3?ceil:white,CORE,TIP,-BACK,BACK,ROOF);
    for(const z of [-10.4,10.4])slot(12.6,z,29.8,z,ROOF,f===3?8:5,z<0?[pi,pi-.3]:[0,.3],80);
    for(const z of [-3.4,3.4])slot(15.6,z,28.6,z,ROOF,5,z<0?[.5,2.6]:[-.5,-2.6],f===3?60:120);
    if(f===3)slot(13.4,-7.4,13.4,7.4,ROOF,4,[-pi/2,pi/2],60);
    // 아래위층에서 코어 너머가 비어 보이지 않게 막는 면
    if(f===2)wall(white,CORE,BACK,CORE,-BACK,Y[3],ROOF);
    else{wall(white,CORE,BACK,CORE,-BACK,Y[2],soffit+.16);quad(P(0xd6e2ea),[CORE+.02,Y[2]+.7,3.4],[CORE+.02,Y[2]+.7,-3.4],[CORE+.02,Y[2]+4.5,-3.4],[CORE+.02,Y[2]+4.5,3.4]);}
  }

  function lecture(){
    /* 2층 강의실: 화면, 좌식 의자, 드나드는 길 */
    const slides=[0xffffff,0xffbc91,0xaedbff],data=c.visitData;
    const slide=c.tex(1024,576,(g,w,h)=>{
      g.fillStyle="#0b293e";g.fillRect(0,0,w,h);const r=dice(135);
      for(let j=0;j<6;j++){
        g.fillStyle=["#3f6579","#527c85","#77a198","#97b7ad","#c1b488","#e5c888"][j];g.beginPath();g.moveTo(0,h);
        for(let x=0;x<=w;x+=2)g.lineTo(x,182+j*64+Math.sin(x*.008+j)*34+Math.sin(x*.019+j*1.3)*17+Math.sin(x*.112+j)*2+r()*5);
        g.lineTo(w,h);g.fill();
      }
      g.fillStyle="#fff5dd";g.font="bold 54px sans-serif";g.fillText("MoA",55,93);g.beginPath();g.arc(811,134,62,0,pi*2);g.fill();
      // 비스듬한 상자와 가운데 코어: 이 건물의 옆모습
      g.strokeStyle="#152b38";g.lineWidth=10;g.beginPath();g.moveTo(260,268);g.lineTo(764,268);g.lineTo(764,434);g.lineTo(260,326);g.closePath();g.fill();g.stroke();
      g.fillStyle="#152b38";g.fillRect(446,378,140,112);g.lineWidth=7;for(let i=0;i<10;i++){g.beginPath();g.moveTo(260+i*50,275);g.lineTo(310+i*50,321);g.lineTo(260+i*50,321);g.closePath();g.stroke();}
    });
    const film=new T.MeshBasicMaterial({map:slide,toneMapped:false,color:slides[data.slide||0]});
    at(.2,soffit-Y[2],11.07,white,CORE+.1,(soffit+Y[2])/2,.575);solid(ox+CORE,ox+CORE+.22,-4.99,6.11);
    part("screen",CORE+.21,Y[2]+.62,0,{size:[6.96,3.96,1],yaw:pi/2,age:.04});c.panel(6.8,3.83,film,ox+CORE+.21+.068,.69+3.83/2,0,{ry:pi/2});
    part("projector",19.4,Y[3]-1.9,0,{size:[1,ROOF-Y[3]+1.9,1],yaw:-pi/2,age:.05});
    part("desk-small",13.9,Y[2],-3.9,{yaw:pi/2+.1,c:0xb98a5c,age:.06});solid(ox+13.6,ox+14.2,-4.45,-3.35);
    // 다리 없는 좌식 의자: 단마다 비스듬한 턱을 따라 놓는다
    const r=dice(77);
    for(let k=0;k<tier.n;k++)for(const [z0,n] of [[2.0,7],[-5.2,4]])for(let i=0;i<n;i++){
      if(r()<.2)continue;const z=z0+i*1.02+r()*.12;part("seat-floor",edge(k,z)+.78+r()*.08,Y[2]+(k+1)*tier.up,z,{yaw:-pi/2+(r()-.5)*.35,c:0x1d1e20,age:.06});
    }
    solid(ox+15.18,ox+26.6,1.17,BACK);solid(ox+15.18,ox+26.6,ramp.z1,-1.17);solid(ox+14.6,ox+TIP,-BACK,ramp.z0+.02);solid(ox+14.6,ox+28.95,ramp.z1-.04,ramp.z1+.04);
    solid(ox+28.9,ox+TIP,-8.1,-5.7);solid(ox+30.1,ox+TIP,-BACK,BACK);
    slope(2.3,Math.hypot(ramp.step*ramp.n,ramp.h),ramp.a+ramp.step*ramp.n/2,Y[2]+ramp.h/2,(ramp.z0+ramp.z1)/2,pi/2,Math.atan2(ramp.h,ramp.step*ramp.n));
    spot({id:"auditorium",x:ox+26.94,z:0,r:.8,n:L("스크린 색 바꾸기","Tint the projection"),fn(){
      data.slide=((data.slide||0)+1)%slides.length;film.color.setHex(slides[data.slide]);
      return [L("한낮의 미술관","MoA at noon"),L("해 질 녘 미술관","MoA at dusk"),L("새벽의 미술관","MoA at dawn")][data.slide];
    }});
    spot({id:"ramp",x:ox+28.35,z:-6.95,r:.5,n:light,fn(){walkTo("gw-moalight",{x:X+29.25,z:-6.95,cam:pi/2,pitch:-.1});return false;}});
  }
  // 나무 계단으로 오갈 때는 승강기 앞이 아니라 계단 끝에 선다
  function walkTo(to,spawn){
    const from=c.def.id;Rooms.prepare({...Rooms.defs[to],_pre:null,spawn}).then(d=>{if(Rooms.state().room===from)Rooms.visit(d,null);else Rooms.discard?.(d);}).catch(e=>console.warn("[rooms] ramp",e));
  }

  // 트인 강의실 위에 매단 조각들. 바닥의 놋쇠 원에 서면 정문 모양으로 맞춰진다
  function suspended(){
    const ref=13.67,eye=1.56,k0=.8,wire=P(0x5b6a6d),r=dice(1135);
    for(const [u,y,v,h,width] of [[-2.1,.56,-2.1,3.82,.25],[-1.56,.56,-1.56,3.82,.196],[-2.21,3.82,-.91,3.82,.22],[-2.2,3.23,-1.37,3.23,.129],[-2.22,2.87,-1.36,2.87,.116],[-1.36,.55,.54,2.56,.528],[.54,2.56,2.44,.55,.528]]){
      const len=Math.hypot(v-u,h-y),n=Math.ceil(len/.139);
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,k=.394+.81*r(),z=k*k0*(u+(v-u)*t),cy=eye+k*k0*(y+(h-y)*t-eye),x=ref+11.72*k;
        at(.089*k,width*k*k0,len/n*k*k0*.944,art,x,Y[3]+cy,z,{rx:-Math.atan2(h-y,v-u)});at(.006,TOP[3]-cy,.006,wire,x,Y[3]+(TOP[3]+cy)/2,z);
      }
    }
    disc(G(0xe9c77a),[ref,Y[3]+.006,0],[1,0,0],[0,0,-1],.513,.44,48);at(.184,.004,.05,G(0xe9c77a),ref+.62,Y[3]+.004,0);
    solid(ox+HOLE.x0,ox+HOLE.x1,-HOLE.z,HOLE.z);solid(ox+30.1,ox+TIP,-BACK,BACK);
    spot({id:"align",x:ox+ref,z:0,r:.48,n:L("정문 맞춰 보기","Line up the gate"),fn(){Rooms.setCam("focus");return false;}});
    spot({id:"ramp",x:ox+29.0,z:-6.95,r:.55,n:sculpture,fn(){walkTo("gw-moa",{x:X+27.6,z:-6.95,cam:pi/2,pitch:-.16});return false;}});
    spot({id:"window",x:ox+25.6,z:-11.2,r:.7,pick:[ox+25.6,1.95,-12.1,7,2,.5],n:L("비스듬한 창 내다보기","Look out of the slanted window"),fn(){
      return L("유리 껍질이 여기서만 비스듬히 잘려 있어요. 관악산 자락도 창틀을 따라 기울어 보여요.","The glass skin is cut on a slant only here, so the slopes of Gwanaksan seem to lean with the frame.");
    }});
    // 옆 복도의 그림과 받침. 그림은 지어낸 색면이다
    const pics=["art-a","art-c","art-d","art-b","art-e","art-f"];
    [13.4,16.4,19.3].forEach((x,i)=>{part(pics[i],x,Y[3]+1.0,-BACK,{yaw:0,age:.04});part("card-wall",x+1.35,Y[3]+1.25,-BACK,{yaw:0,age:.04});});
    [14.4,18.1,21.7,25.2,28.4].forEach((x,i)=>{part(pics[(i+2)%6],x,Y[3]+1.0,BACK,{yaw:pi,age:.04});part("card-wall",x-1.35,Y[3]+1.25,BACK,{yaw:pi,age:.04});});
    for(const s of [-1,1]){part("bench-show",20.6,Y[3],s*9.55,{size:[1.9,1,1],c:0x1f2022,age:.05});solid(ox+19.6,ox+21.6,s*9.3,s*9.8);}
  }

  if(f===1)reception();
  else{
    /* 2층과 3층의 뒤쪽 전시실, 코어 둘레 */
    const y=y0,top=y+TOP[f],cut=f===2?8.84:W1;
    const blocks=(x,u,z,v)=>partition(ox+x,ox+u,z,v),stop=(x,u,z,v)=>solid(ox+x,ox+u,z,v);
    flat(ground[f],TAIL,W0,-BACK,-S,y);flat(ground[f],TAIL,-CORE,-S,S,y);flat(ground[f],TAIL,CORE,S,BACK,y);flat(ground[f],cut,CORE,6.11,S,y);
    roof(ceil,TAIL,-CORE,-BACK,BACK,top);roof(ceil,-CORE,W0,-BACK,-S,top);roof(ceil,-CORE,CORE,S,BACK,top);roof(ceil,cut,CORE,6.11,S,top);
    wall(white,TAIL,-BACK,CORE,-BACK,y,top);wall(white,CORE,BACK,TAIL,BACK,y,top);wall(white,TAIL,BACK,TAIL,-BACK,y,top);
    // 서쪽 코어와 동쪽 코어의 바깥 면
    wall(white,-CORE,-S,-CORE,S,y,top);wall(white,W0,-S,-CORE,-S,y,top);wall(white,-CORE,S,W0,S,y,top);wall(white,W0,N,W0,-S,y,top);
    wall(white,CORE,6.11,CORE,-1.84,y,top);wall(white,cut,6.11,CORE,6.11,y,top);
    if(f===2){
      // 2층 천장이 끝나 강의실의 높은 천장으로 넘어가는 턱
      for(const [a,b] of [[-BACK,-1.84],[6.11,BACK]])wall(white,CORE,b,CORE,a,top,soffit+.16);
      // 계단과 남쪽 복도 사이 벽. 1층에서 올라온 참 쪽만 2.7m 높이로 트였다
      const G1=S+.14;wall(white,-4.25,G1,cut,G1,y,top);wall(white,W0,G1,-4.25,G1,y+2.7,top);wall(white,-4.25,S,-4.25,G1,y,y+2.7);roof(white,W0,-4.25,S,G1,y+2.7);wall(white,cut,G1,cut,6.11,y,top);
      stop(W0,W1,N,6.1);blocks(-4.25,cut,8.334,8.49);blocks(8.74,cut,6.1,S);
      // 3층으로 오른 계단 끝의 참과 둘레 벽
      flat(plank,W1,cut,6.1,S,Y[3]);wall(white,W1,6.11,cut,6.11,Y[3],ROOF);wall(white,8.79,6.1,8.79,S,Y[3],ROOF);wall(white,8.8,S,W1,S,Y[3],ROOF);roof(white,W1,cut,6.1,S,ROOF);can(7.4,ROOF,7.2,30);
      sign(8.775,Y[3]+1.66,7.21,1.12,.27,light,-pi/2);
      link("steps",7.02,7.21,light,"gw-moalight","stairs");link("down",-5.55,6.62,lobby,"gw-moalobby","stairs");
      const b=second.step*second.half,h=second.h/2;for(let j=0;j<2;j++)slope(2.25,Math.hypot(b,h),second.a+j*(b+second.mid)+b/2,Y[2]+h*(j+.5),7.225,pi/2,Math.atan2(h,b));
    }else{stop(-4.25,W1,N,S);link("down",7.04,7.21,sculpture,"gw-moa","stairs");sign(8.0,y+1.87,6.122,1.16,.28,sculpture);}
    blocks(-CORE,W0,-S,S);blocks(W1,CORE,-1.84,6.11);
    for(const s of [-1,1])stop(TAIL,TIP,s*11.86,s*BACK);
    sign(8.81,y+2.56,-1.93,1.3,.3,lobby,pi);link("lobby",8.81,-2.75,lobby,"gw-moalobby");
    for(const d of [-1,1])sign(-9.34,y+1.72,d*(S+.012),2.3,.5,f===3?light:sculpture,d>0?0:pi);
    // 천장과 벽 사이 검은 틈
    at(CORE-TAIL,.012,.03,black,(CORE+TAIL)/2,top-.005,-BACK+.02);at(CORE-TAIL,.012,.03,black,(CORE+TAIL)/2,top-.005,BACK-.02);at(.03,.012,BACK*2,black,TAIL+.02,top-.005,0);
    // 홈 레일과 스포트, 매입등
    const go=f===2?90:80;
    for(const z of [-10.6,10.6])slot(-28.4,z,-12.8,z,top,7,z<0?[pi,pi-.25]:[0,.25],go);
    slot(-28.2,-8.6,-28.2,8.6,top,5,[-pi/2],go);slot(-13.2,-7.2,-13.2,7.2,top,5,[pi/2],go);
    slot(-10.8,-10.7,10.9,-10.7,top,8,[pi,pi+.25],go);slot(-10.8,10.35,10.9,10.35,top,7,[0,-.25],go);slot(-6,-5.2,5.9,-5.2,top,4,[pi/2,-pi/2],go);
    // 3층은 마루가 짙어 천장에 되비치는 빛이 모자라다. 사진의 따뜻한 회색 천장이 되도록 바닥에서 위로 옅은 빛을 보탠다(보이지 않는다)
    if(f===3)for(let x=-27;x<30;x+=4)for(const z of [-10.2,-5.4,0,5.4,10.2]){const gapped=x>-7.5&&x<12.5&&z>-3&&z<9||x>14&&x<29&&Math.abs(z)<9||x>-12.5&&x<-6&&Math.abs(z)<9;if(!gapped)lamp(x,y+.05,z,2,2,{i:.045,down:0,c:0xfff6ea});}
    if(f===2)for(const x of [-25.2,-20.6,-16])for(const z of [-6.4,-2.6,1.2,5])can(x,top,z,14);
    for(const [x,z] of [[-9,-9.4],[9.6,-4.4],[10.2,7.4],[-9,9.6]])can(x,top,z,28);
    part("sprinkler",-20.6,top,-8.2,{age:.05});part("smoke",-17.2,top,8.4,{age:.05});part("exit-hang",-10.6,top-.32,-9.7,{size:[1,.32,1],yaw:pi/2,age:.05});
    yield;prow();yield;
    if(f===3)suspended();else lecture();
    yield;corridor(y);
  }
  function corridor(y){
    if(f===2){
      // 북쪽 복도: 밑에서 빛이 새는 흰 상자 진열대 줄과 작은 나무 책상
      const r=dice(33),clay=[0xd8cbb4,0xb7785a,0x6f8b8f,0xe9e6dd,0x4c5a63].map(P);
      for(let i=0;i<8;i++){
        const x=-5.2+i*1.75;at(1.1,.74,.5,P(0xf2f2ee),x,y+.45,-11.6);at(1.0,.05,.4,line,x,y+.045,-11.6);lamp(x,y+.05,-11.28,1.0,.05,{i:2});
        for(let j=0,n=2+(i%2);j<n;j++){const h=.12+.2*r(),w=.09+.1*r();at(w,h,.09+.07*r(),clay[(i+j*2)%5],x-.32+j*.32,y+.82+h/2,-11.6+.06*(r()-.5),{ry:r()*1.5});}
        part("card",x+.42,y+.82,-11.42,{yaw:0,age:.04});
      }
      solid(ox-5.9,ox+7.7,-BACK,-11.32);
      part("desk-small",9.7,y,-11.2,{c:0xb98a5c,age:.06});solid(ox+9.15,ox+10.25,-11.5,-10.9);
      for(const [id,x] of [["art-c",-1.8],["art-f",3.2]])part(id,x,y+1.05,BACK,{yaw:pi,age:.04});
    }else{
      [["art-a",-3.4],["art-e",.4],["art-c",3.6],["art-b",7.4]].forEach(([id,x])=>{part(id,x,y+1.0,-BACK,{yaw:0,age:.04});part("card-wall",x+1.3,y+1.25,-BACK,{yaw:0,age:.04});});
      [["art-d",-4.4],["art-b",.2],["art-f",4.6]].forEach(([id,x])=>{part(id,x,y+1.0,BACK,{yaw:pi,age:.04});part("card-wall",x-1.25,y+1.25,BACK,{yaw:pi,age:.04});});
      part("bench-show",1.4,y,-8.3,{size:[1.8,1,1],c:0x1f2022,age:.05});solid(ox+.5,ox+2.3,-8.55,-8.05);
    }
  }
  return {...Z,walk:new Set([board,slab,plank].concat(epoxy||[])),line,black,frame};
}

Rooms.register("gw-moalobby",{
  dong:"151",first:true,batch:true,icon:"🎨",n:L("미술관 1층  중앙홀","MoA 1F  Atrium"),kits:["in-show","indoor-fix","indoor-door","indoor-small"],
  sub:L("유리 난간을 따라 계단을 올라 보세요","Follow the glass railing up the stairs"),
  bounds:{x0:-CORE,x1:CORE,z0:-S,z1:S},h:TOP[1],bright:.86,bg:0xdfe6ee,
  spawn:{x:8.17,z:-4.78,cam:1.928,pitch:-.106},
  liftSpawn:{x:8.51,z:-3.98,cam:1.35,pitch:-.09},
  stairsFrom:{"gw-moa":{x:-5.55,z:7.05,cam:0,pitch:.46}},
  level(x,z,smooth){return x<-4.25?rise(first,z,smooth):0;},
  cams:[
    {id:"climb",n:L("계단 오르기","Climb stairs"),walk:"steps",yaw:pi,pitch:.035},
    {id:"second",n:sculpture,use:"lift"},
    {id:"third",n:light,use:"express"},
    {id:"doors",n:L("출구 찾기","Find exit"),walk:"exit",yaw:-pi/2,pitch:-.24}
  ],
  *build(c){const Z=yield* hall(c,1);Z.pour(Z.walk);}
});
for(const upper of [false,true]){
  const id=upper?"gw-moalight":"gw-moa",other=upper?"gw-moa":"gw-moalight",f=upper?3:2,H=TOP[f];
  Rooms.register(id,{
    dong:"151",first:true,batch:true,icon:"🎨",kits:["in-show","indoor-fix","indoor-door"],
    n:upper?L("미술관 3층  빛의 숲","MoA 3F  Forest of Light"):L("미술관 2층  매듭","MoA 2F  Knot"),
    sub:upper?L("빛의 숲 사이로 걸어 보세요","Walk between the hanging lights"):
      L("매듭의 색을 바꿔 3층으로 가져가세요","Pick a colour for the knot and take it upstairs"),
    bounds:{x0:X+TAIL,x1:X+TIP,z0:-BACK,z1:BACK},h:upper?H:ROOF-Y[2],far:91,bright:upper?.86:.92,bg:0xdfe6ee,
    level:upper?null:hallFloor,
    liftSpawn:{x:5.768,z:-6.13,cam:2.138,pitch:-.084},
    liftFrom:{"gw-moalobby":{x:X+8.82,z:-4.224,cam:1.17,pitch:-.076}},
    stairsFrom:upper?{"gw-moa":{x:X+8.37,z:8.593,cam:-1.213,pitch:.034}}:{
      "gw-moalobby":{x:X-5.55,z:6.68,cam:-1.619,pitch:-.31},
      "gw-moalight":{x:X+7.52,z:7.21,cam:1.57,pitch:.461}
    },
    spawn:{x:0,z:5.5,cam:0,pitch:-.035},
    cams:[
      {id:"side",n:upper?L("숲길","Path"):L("옆모습","Side"),pos:upper?[2,1.65,3]:[3.7,1.75,1.8],look:[0,1.9,-1.35]},
      {id:"colour",n:L("물들이기","Tint"),use:"palette"},
      {id:"motion",n:upper?L("파동","Wave"):L("회전","Turn"),use:upper?"wave":"sculpture"},
      {id:"lift",n:upper?L("2층 직행","2F lift"):L("3층 직행","3F lift"),use:"lift"},
      upper?{id:"ring",n:L("바닥의 원","Ring"),walk:"align",yaw:-pi/2,pitch:-.057}:
        {id:"tiers",n:L("계단 강의실","Hall"),walk:"auditorium",yaw:pi/2,pitch:.128},
      upper?{id:"down",n:L("2층 계단","↓ 2F"),walk:"down",yaw:pi/2,pitch:.33}:
        {id:"climb",n:L("3층 계단","↑ 3F"),walk:"steps",yaw:-pi/2,pitch:-.021},
      {id:"home",n:L("1층 직행","1F lift"),use:"lobby"},
      upper?{id:"focus",n:L("숨은 정문","Gate"),pos:[X+13.67,1.56,0],look:[X+25.39,2.23,0]}:
        {id:"down",n:L("1층 계단","↓ 1F"),walk:"down",yaw:0,pitch:-.025}
    ],
    *build(c){
      const {TH:T,spot,solid,low,visitData:data}=c,sides=[-1,1],off={cast:false};
      const colors=[0xff542d,0x14cbbd,0x9664ff],names=[L("노을빛","Sunset"),L("청록빛","Teal"),L("보랏빛","Violet")];
      data.hue??=0;
      const accent=upper?new T.MeshBasicMaterial({color:colors[data.hue],toneMapped:false}):c.mat(colors[data.hue],.26,{metalness:.18});
      const Z=yield* hall(c,f,accent),{at,sign,P,K,G,line,black,part}=Z,y=Y[f],ash=P(0xb98457),iron=P(0x2a3036);
      // 뒤 전시실 안쪽 자리는 방 좌표(가운데 0)로 적는다
      const put=(w,h,d,k,x,yy,z,o)=>at(w,h,d,k,x-X,yy+y,z,o),place=(id,x,yy,z,o)=>part(id,x-X,yy+y,z,o),label=(x,yy,z,...o)=>sign(x-X,yy+y,z,...o);
      const soft=(inner,outer,add)=>{const m=new T.MeshBasicMaterial({toneMapped:false,transparent:true,depthWrite:false,map:c.tex(128,128,g=>{const a=g.createRadialGradient(64,64,0,64,64,64);a.addColorStop(0,inner);a.addColorStop(1,outer);g.fillStyle=a;g.fillRect(0,0,128,128);})});if(add)m.blending=T.AdditiveBlending;return m;};
      const glow=upper?soft("#ffffff8c","#ffffff00",true):soft("#121622a0","#12162200",false);
      // 바깥 벽의 비상구와 코어 뒷면의 승강기
      place("door-steel-2",0,0,12.08,{yaw:pi,c:0xd8d5cc,age:.05});place("exit-sign",0,2.42,12.09,{yaw:pi,age:.04});label(1.86,1.66,12.085,1.2,.27,L("나가는 곳","Exit"),pi);
      spot({id:"exit",x:0,z:11.2,r:.52,n:L("미술관 나가기","Leave MoA"),fn(){Rooms.close();return false;}});
      const lx=8.85;place("elev-frame",lx-.065,0,-6.12,{size:[1.5,2.3,1],yaw:-pi/2,age:.05});for(const s of sides)place("elev-leaf",lx-.02,.005,-6.12+s*.375,{size:[.748,2.3,1],yaw:-pi/2,age:.05});
      put(.012,2.5,1.72,K(0x8f9496),lx-.008,1.25,-6.12);place("elev-panel",lx-.002,1.1,-5.05,{yaw:-pi/2,age:.05});label(lx-.07,2.72,-6.12,1.5,.34,upper?sculpture:light,-pi/2);
      spot({id:"lift",x:8.05,z:-6.12,r:.72,n:upper?sculpture:light,fn(){IndoorAccess.goFloor(id,other);return false;}});
      // 색을 고르는 대. 여기서 고른 색이 다른 층까지 이어진다
      put(.78,.99,.6,P(0xf0f0ec),2.75,.495,3.5);colors.forEach((k,i)=>{put(.15,.03,.15,black,2.52+i*.23,.998,3.5);put(.12,.045,.12,G(k),2.52+i*.23,1.012,3.5);});put(.73,.06,.02,accent,2.75,.84,3.81);
      solid(2.36,3.14,3.2,3.8);
      const colour=()=>{const hex=colors[data.hue];accent.color.setHex(hex);if(upper)glow.color.setHex(hex);};colour();
      spot({id:"palette",x:2.75,z:3.88,n:L("작품 색 바꾸기","Change artwork colour"),fn(){data.hue=(data.hue+1)%3;colour();return names[data.hue];}});
      for(const s of sides){place("bench-show",s*5.45,0,4.25,{size:[2.6,1,1],c:0x1f2022,age:.05});solid(s*5.45-1.4,s*5.45+1.4,3.95,4.55);}
      if(!upper){
        // 끊어지지 않는 한 줄의 매듭. 낮은 회전 받침 위에서 돈다
        c.panel(5,5,glow,0,.006,-1,{rx:-pi/2});
        c.cyl(1.68,1.68,.16,c.mat(0x2a3036,.5),0,.08,-1,{seg:48,cast:false});c.cyl(1.6,1.6,.12,c.mat(0xf0efea,.6),0,.22,-1,{seg:48,cast:false});c.cyl(.13,.19,1.4,c.mat(0x2a3036,.5),0,.94,-1,{cast:false});
        const knot=c.add(new T.Mesh(new T.TorusKnotGeometry(1.02,.195,low?112:220,low?10:18,2,3),accent),0,1.99,-1,off);knot.userData.live=true;
        solid(-1.48,1.48,-2.48,.48);solid(-.82,.82,-2.68,.68);solid(-1.68,1.68,-1.82,-.18);
        let target=0;c.anim((t,dt)=>{knot.rotation.y+=(target-knot.rotation.y)*(1-Math.exp(-3*dt));});
        spot({id:"sculpture",x:0,z:.82,n:L("매듭 돌리기","Turn the knot"),fn(){
          target+=pi/3;return L("끊어지지 않는 한 줄이에요. 옆으로 걸으며 끝을 찾아보세요.","One continuous line. Walk around it and try to find an end.");
        }});
        // 마주 보는 벽의 나무 날 부조
        const halo=new T.MeshBasicMaterial({color:0xffd9a6,toneMapped:false,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,map:c.tex(32,128,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,"#ffffffcc");a.addColorStop(.5,"#ffffff55");a.addColorStop(1,"#ffffff00");g.fillStyle=a;g.fillRect(0,0,w,h);})});
        for(const s of sides){
          const wx=s<0?-8.9:8.85;put(.08,3.4,7,iron,wx-s*.04,2.26,-1);
          for(let i=0;i<48;i++)put(.27,1.6+1.19*Math.sin(.17*i+s),.098,i%5===0?accent:ash,wx-s*.24,2.26+.29*Math.sin(.35*i),-4.19+.136*i,{ry:.26});
          c.panel(7,3.4,halo,wx-s*.42,2.26,-1,{ry:-s*pi/2});solid(s*8.35,s*8.9,-4.5,2.5);
        }
        spot({id:"lighting",x:-7.7,z:-1,n:L("벽면 조명 전환","Switch wall lighting"),fn(){
          halo.opacity=halo.opacity>.1?0:.34;return L("나무 사이로 보이는 색을 따라가 보세요.","Follow the colour between the wooden fins.");
        }});
      }else{
        // 빛의 숲: 매단 빛 막대 한 덩어리(InstancedMesh). 가운데 길과 가로 길 둘은 비워 둔다
        const rows=[-4.35,-1.35,1.65],count=low?16:32;
        const tube=new T.MeshBasicMaterial({toneMapped:false,map:c.tex(32,128,(g,w,h)=>{
          const a=g.createLinearGradient(0,0,0,h);for(const [t,k] of [[0,"#434343"],[.23,"#777"],[.78,"#ddd"],[.95,"#fff"],[1,"#aaa"]])a.addColorStop(t,k);
          g.fillStyle=a;g.fillRect(0,0,w,h);for(let i=0;i<4;i++){g.fillStyle="#ffffff4d";g.fillRect(1+i*8,0,1,h);}
        })});tube.color=accent.color;
        const rods=c.add(new T.InstancedMesh(new T.CylinderGeometry(.033,.033,1,8),tube,6*count),0,0,0,off);
        rods.userData.live=true;rods.frustumCulled=false;rods.instanceMatrix.setUsage(T.DynamicDrawUsage);
        const tmp=new T.Object3D(),hang=H-.14;
        for(const s of sides)for(const z of rows){
          put(4.9,.1,.85,black,s*3.8,.05,z);put(4.9,.12,.8,black,s*3.8,H-.06,z);c.panel(7.6,3.3,glow,s*3.8,.007,z,{rx:-pi/2});
          solid(s*3.8-2.45,s*3.8+2.45,z-.425,z+.425);
        }
        let phase=0,running=true;
        function ripple(){
          let i=0;
          for(const s of sides)for(const z of rows)for(let j=0;j<count;j++){
            const q=j/(count-1),a=q*9+phase+s*z,h=2.1+.84*Math.sin(a)+.25*Math.cos(a*2+z);
            tmp.position.set(s*(1.48+4.64*q),hang-h/2,z+.28*Math.sin(q*11));tmp.scale.y=h;tmp.updateMatrix();rods.setMatrixAt(i++,tmp.matrix);
          }
          rods.instanceMatrix.needsUpdate=true;
        }
        ripple();c.anim((t,dt)=>{if(running){phase+=dt*1.55;ripple();}});
        spot({id:"wave",x:1.25,z:1.65,n:L("파동 멈추기 또는 재생","Pause or resume the wave"),fn(){
          running=!running;return running?L("빛이 다시 흘러요.","The lights are moving again."):L("멈춘 파도 사이를 걸어 보세요.","Walk between the frozen waves.");
        }});
        for(const s of sides){const wx=s<0?-8.9:8.85;for(let i=0;i<48;i++)put(.03,.04,.19,i%6?line:accent,wx-s*.016,2.0+1.05*Math.sin(i*.22+s),(s<0?-5.94:-4.2)+i*(s<0?.25:.22));}
        for(const [x,z,ry,p] of [[-6.2,-12.1,0,"art-b"],[-2.6,-12.1,0,"art-c"],[1.4,-12.1,0,"art-d"],[5.6,-12.1,0,"art-a"],[-6,12.1,pi,"art-e"],[-3,12.1,pi,"art-f"],[5.4,12.1,pi,"art-c"]]){place(p,x,1.0,z,{yaw:ry,age:.04});place("card-wall",x+(ry?-1.3:1.3),1.25,z,{yaw:ry,age:.04});}
      }
      c.host({key:id,role:"grad",top:"#355870",x:-2.65,z:3.44,dir:.65,name:L("전시 안내원과 대화","Talk to the gallery guide"),
        lines:[upper?L("오른쪽 첫 줄에서 빛을 멈추고 옆길로 들어가 보세요.","Pause the first row on your right and take a side path."):
          L("오른쪽 버튼으로 매듭을 물들여 보세요. 3층에서도 고른 색이 이어져요.","Use the buttons on your right to tint the knot. Your colour follows you upstairs."),
          L("창가 오른쪽에 다른 전시실로 가는 엘리베이터가 있어요.","The lift is on the right by the window.")]});
      solid(-2.83,-2.47,3.25,3.63);
      yield;Z.pour(Z.walk);
    }
  });
}
})();
