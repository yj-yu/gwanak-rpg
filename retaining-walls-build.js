/* 석축과 가드레일 (retaining-walls.js + retaining-walls-build.js)
   길 옆이 잔디 비탈로 흐려진 곳을 실제처럼 수직 석축, 위쪽 평지, 가드레일로 바꾼다.
   - 142동 약학관5 북서쪽 주차장: 카카오 로드뷰(2026-08-03, panoid 1213022455)에서 길이 높은 할석 석축 밑을 지나고
     석축 위에 아연 도금 W빔 가드레일, 그 뒤로 건물 1층 높이의 주차장이 보인다. 게임은 같은 자리가 잔디 언덕이었다.
     석축 선은 게임 도로의 바깥 가장자리를 따른다. 위 평지 높이는 142동 바닥(109.54m) 바로 밑.
   retaining-walls.js(부팅 때): roads.js 평평한 바닥(RoadSmoothPads)에 석축 안쪽으로 3.4m 들인 다각형을 넣는다.
     평지는 다각형 밖 2m까지 이어지고 그 바깥 경사는 석축 몸체 속에 묻힌다. 석축 바깥 면은 지형 칸 사이 흙 쐐기를 덮도록 0.45m 내민다.
   이 파일(첫 화면 뒤 쉬는 틈, idle-mods.js): 첫 화면 내려받기 크기를 늘리지 않으려고 나눴다.
   - 석축, 차도 재질을 같이 쓰는 주차면과 주차선, 부품 상자로 교체할 가드레일을 나눠 그린다.
   - 충돌: __g.buildingAt 감싸기. 석축 선에서 도로 쪽 0.1m부터 안쪽 0.9m 띠를 걷기(pad 0)에서 막는다. 주차장 입구는 석축 높이가 0에 가까워지는 동쪽 끝.
   - 데스크톱 900m, 휴대폰 560m 밖이면 숨긴다. */
(function(){
"use strict";
const API=window.RetainingWalls;if(!API||API.off||!API.SITES)return;
const SITES=API.SITES,{PAD_IN,FACE_T,RAIL_IN}=API.C,sub=API.sub,len=API.len;
/* 할석 쌓기 텍스처: 1.6m 한 칸이 512px. 가로로 이어지게 돌 길이를 감싼다. */
function stoneTexture(){const N=512,c=document.createElement("canvas");c.width=c.height=N;const x=c.getContext("2d");
  let s=142;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
  x.fillStyle="#7d786f";x.fillRect(0,0,N,N);
  // 사진의 할석은 높이가 고르지 않은 회백색 돌을 엇갈려 쌓았고 줄눈이 가늘다. 돌마다 네 모서리를 조금씩 비틀어 그린다.
  let y=0;const rows=[];while(y<N){let h=Math.round(46+rnd()*40);if(N-y<100)h=N-y;rows.push([y,h]);y+=h;}
  for(const [y0,h] of rows){let xx=Math.floor(rnd()*N),done=0;while(done<N){const w=Math.round(70+rnd()*120),wd=Math.min(w,N-done);
      const g=168+Math.floor(rnd()*40),tint=Math.floor(rnd()*12)-4,j=()=>(rnd()-.5)*7;
      const q=[[2+j(),2+j()],[wd-2+j(),2+j()],[wd-2+j(),h-2+j()],[2+j(),h-2+j()]];
      for(const sx of [xx,xx-N]){x.fillStyle=`rgb(${g+tint},${g+tint-2},${g-6})`;x.beginPath();q.forEach((p,i)=>x[i?"lineTo":"moveTo"](sx+p[0],y0+p[1]));x.closePath();x.fill();
        // 깬 면의 결: 잔 얼룩, 위 모서리 밝게, 아래 모서리 그늘
        for(let k=0;k<18;k++){const px=sx+5+rnd()*(wd-10),py=y0+5+rnd()*(h-10),r=2+rnd()*9,v=rnd()<.5;x.fillStyle=v?`rgba(255,252,244,${.05+rnd()*.08})`:`rgba(40,38,34,${.04+rnd()*.07})`;x.beginPath();x.arc(px,py,r,0,7);x.fill();}
        x.fillStyle="rgba(255,252,245,.2)";x.fillRect(sx+4,y0+3,wd-8,3);x.fillStyle="rgba(0,0,0,.16)";x.fillRect(sx+4,y0+h-6,wd-8,3);}
      xx=(xx+wd)%N;done+=wd;}}
  // 물때: 아래로 갈수록 조금 어둡게
  const gr=x.createLinearGradient(0,0,0,N);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(30,34,24,.12)");x.fillStyle=gr;x.fillRect(0,0,N,N);
  const T=new THREE.CanvasTexture(c);T.wrapS=T.wrapT=THREE.RepeatWrapping;if("colorSpace" in T&&THREE.SRGBColorSpace)T.colorSpace=THREE.SRGBColorSpace;T.anisotropy=4;return T;}

function build(G){const t0=performance.now();const T=THREE,sH=(x,z)=>Roads.surfaceH(x,z);
  const SP=[],SU=[],SN=[],SI=[];// 석축
  let CP=[],CC=[],CN=[],CI=[];// 정점색 묶음
  const MISC=[CP,CC,CN,CI],RAIL=[[],[],[],[]],into=q=>{[CP,CC,CN,CI]=q;};// 가드레일은 부품 상자(kit-rail.js)가 바꿔 끼울 수 있게 따로 묶는다
  const col=h=>{const c=new T.Color(h);return [c.r,c.g,c.b];};
  const quad=(P,U,Nn,I,a,b,c,d,n,uv)=>{const k=P.length/3;P.push(...a,...b,...c,...d);for(let i=0;i<4;i++)Nn.push(...n);if(U)U.push(...uv);I.push(k,k+1,k+2,k,k+2,k+3);};
  const cquad=(a,b,c,d,n,color)=>{quad(CP,null,CN,CI,a,b,c,d,n);for(let i=0;i<4;i++)CC.push(...color);};
  const cbox=(cx,cy,cz,w,h,dpt,ang,color)=>{// 축 회전 상자(위, 네 옆면)
    const ca=Math.cos(ang),sa=Math.sin(ang),P=(u,y,v)=>[cx+u*ca-v*sa,cy+y,cz+u*sa+v*ca],hw=w/2,hd=dpt/2;
    const v=[P(-hw,0,-hd),P(hw,0,-hd),P(hw,0,hd),P(-hw,0,hd),P(-hw,h,-hd),P(hw,h,-hd),P(hw,h,hd),P(-hw,h,hd)];
    cquad(v[4],v[7],v[6],v[5],[0,1,0],color);
    const nrm=(u,w2)=>[u*ca-w2*sa,0,u*sa+w2*ca];
    cquad(v[0],v[4],v[5],v[1],nrm(0,-1),color);cquad(v[2],v[6],v[7],v[3],nrm(0,1),color);
    cquad(v[1],v[5],v[6],v[2],nrm(1,0),color);cquad(v[3],v[7],v[4],v[0],nrm(-1,0),color);};
  // Carry the street surface across the driveway joint. The aggregate is
  // dark in linear space, so compensate the paint and coping in vertex colour.
  const asphalt=Roads.surfaceMaterials?.asphalt;
  const tint=(hex,k)=>col(hex).map(v=>asphalt?v*k:v);
  const STEEL=col("#c4cbd0"),STEEL2=col("#9ea7ad"),ASPH=asphalt?[1,1,1]:col("#55585a");
  const LINE=tint("#e6e4dc",7.5),CAP=tint("#d6d3cc",5);
  // 위 주차면의 끝부터 길까지 내려오는 한 차 폭의 진입판. 그린 두 삼각형으로
  // 발밑도 보간해 지형 격자의 턱이나 대각선 반대쪽의 높이가 끼어들지 않게 한다.
  function driveway(S,a,b,inner){
    const dx=b[0]-a[0],dz=b[1]-a[1],vx=(inner[0]-a[0])*1.7,vz=(inner[1]-a[1])*1.7;
    const x0=inner[0]-vx,z0=inner[1]-vz,det=dx*vz-dz*vx,n=10,low=[],high=[];
    // At the uphill corner, the end of the street is higher than the parking
    // plane. Make one transition from the last post to the wall, ending before
    // the door. The 0.34 diagonal meets the wall at z=582.02. Keep the
    // approach below the sill. Two triangles and foot height share this plane.
    const [p,q]=S.close;
    const run=(x,z)=>inner[1]-z+.34*(x-inner[0]),depth=run(...p);
    const grade=([x,z])=>(sH(x,z)+.018-(S.lv(x)+.03))/run(x,z);
    const rise=Math.min(.06,Math.max(0,grade(p),grade(S.innerLine.at(-1))));
    if(rise>0){
      S.entryNormal=new T.Vector3(-S.slope-.34*rise,1,rise).normalize().toArray();
      S.entryLift=(x,z)=>Math.max(0,run(x,z)*rise);
      const t=depth/(depth-run(...q));
      S.landing=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
    }
    for(let i=0;i<=n;i++){
      const x=x0+dx*i/n,z=z0+dz*i/n;
      low.push([x,sH(x,z)+.009,z]);
      high.push([x+vx,S.deckY(x+vx,z+vz),z+vz]);
      if(i)cquad(low[i-1],high[i-1],high[i],low[i],[0,1,0],ASPH);
    }
    S.apron=(x,z)=>{
      const t=((x-x0)*vz-(z-z0)*vx)/det,v=(dx*(z-z0)-dz*(x-x0))/det;
      if(t<0||t>1||v<0||v>1)return null;
      const i=Math.min(n-1,Math.floor(n*t)),u=n*t-i;
      return v>=u?(1-v)*low[i][1]+(v-u)*high[i][1]+u*high[i+1][1]
        :(1-u)*low[i][1]+(u-v)*low[i+1][1]+v*high[i+1][1];
    };
  }
  for(const S of SITES){
    S.deckY=(x,z)=>S.lv(x)+.03+(S.entryLift?.(x,z)||0);
    const W=S.wall,I=S.innerLine,lv=S.lv,top=p=>lv(p[0])+.12;let run=0,wallM=0,maxH=0;S.open=new Set();
    // 길이 주차면 높이에 닿는 마디(동쪽 진입로)는 석축과 가드레일 없이 연다.
    const rise=(p,n)=>top(p)-sH(p[0]+n[0]*.4,p[1]+n[1]*.4);
    {// 남쪽 끝 마구리(도로에서 보이는 끝면)
      const a=W[0],ia=I[0],g=Math.min(sH(a[0],a[1]),sH(ia[0],ia[1]))-.45,t=sub(W[1],a),l=len(t),ty=top(a);
      quad(SP,SU,SN,SI,[ia[0],g,ia[1]],[a[0],g,a[1]],[a[0],ty,a[1]],[ia[0],ty,ia[1]],[-t[0]/l,0,-t[1]/l],[0,(g-ty)/1.6,FACE_T/1.6,(g-ty)/1.6,FACE_T/1.6,0,0,0]);}
    for(let i=0;i<W.length-1;i++){const a=W[i],b=W[i+1],ia=I[i],ib=I[i+1],seg=len(sub(b,a));
      const t=sub(b,a),nx=-t[1]/seg*-S.sgn,nz=t[0]/seg*-S.sgn;// 바깥(도로 쪽) 법선
      const ta=top(a),tb=top(b),ha=rise(a,[nx,nz]),hb=rise(b,[nx,nz]);
      if(ha<.35&&hb<.35){
        S.open.add(i);
        if(S.id==="142-parking"&&i===W.length-2)driveway(S,a,b,ia);
        continue;
      }
      const ga=Math.min(sH(a[0],a[1]),sH(ia[0],ia[1]))-.45,gb=Math.min(sH(b[0],b[1]),sH(ib[0],ib[1]))-.45;
      const u0=run/1.6,u1=(run+seg)/1.6;
      // 바깥 면: 아래는 땅 속 0.45m, 위는 갓돌 밑
      quad(SP,SU,SN,SI,[a[0],ga,a[1]],[b[0],gb,b[1]],[b[0],tb,b[1]],[a[0],ta,a[1]],[nx,0,nz],[u0,(ga-ta)/1.6,u1,(gb-tb)/1.6,u1,0,u0,0]);
      // 갓돌 윗면과 안쪽 면(평지 위로 0.12m)
      cquad([a[0],ta,a[1]],[ia[0],top(ia),ia[1]],[ib[0],top(ib),ib[1]],[b[0],tb,b[1]],[0,1,0],CAP);// 갓돌: 다듬은 밝은 돌 한 색
      quad(SP,SU,SN,SI,[ib[0],lv(ib[0])-.3,ib[1]],[ia[0],lv(ia[0])-.3,ia[1]],[ia[0],top(ia),ia[1]],[ib[0],top(ib),ib[1]],[-nx,0,-nz],[u1,0,u0,0,u0,.26,u1,.26]);
      maxH=Math.max(maxH,ha,hb);run+=seg;wallM+=seg;
      // 가드레일: 2m마다 기둥, 도로 쪽으로 W빔 두 줄 무늬. 주차면 기울기를 따라간다.
      const ang=Math.atan2(t[1],t[0]),rc=[a[0]-nx*RAIL_IN,a[1]-nz*RAIL_IN],rd=[b[0]-nx*RAIL_IN,b[1]-nz*RAIL_IN];
      into(RAIL);const posts=Math.max(1,Math.round(seg/2));for(let k=(i===0?0:1);k<=posts;k++){const f=k/posts,px=rc[0]+(rd[0]-rc[0])*f,pz=rc[1]+(rd[1]-rc[1])*f;cbox(px,lv(px)-.05,pz,.12,.86,.1,ang,STEEL2);}
      const steps=Math.max(1,Math.ceil(seg/2));for(let k=0;k<steps;k++){const f0=k/steps,f1=(k+1)/steps,mx=rc[0]+(rd[0]-rc[0])*(f0+f1)/2,mz=rc[1]+(rd[1]-rc[1])*(f0+f1)/2,y=lv(mx);
        const beam=(dy,h,off,c)=>cbox(mx+nx*off,y+dy,mz+nz*off,seg/steps+.04,h,.04,ang,c);
        beam(.47,.31,.08,STEEL);beam(.55,.05,.105,STEEL2);beam(.68,.05,.105,STEEL2);}
      into(MISC);
    }
    // Lay out one row across the wall joints. Restarting the spacing at each joint
    // left a 1.7 m bay. Keep the paint parallel to the sloped parking surface.
    if(S.stallRun){
      const [a,b]=S.stallRun.map(i=>I[i]),v=sub(b,a),length=len(v);
      const ux=v[0]/length,uz=v[1]/length,n=Math.floor((length-.24)/2.5);
      const mark=(u,d)=>{
        const x=a[0]+ux*u-uz*d*S.sgn;
        return [x,lv(x)+.041,a[1]+uz*u+ux*d*S.sgn];
      };
      const ny=1/Math.hypot(1,S.slope),normal=[-S.slope*ny,ny,0];
      for(let i=0;i<=n;i++){
        const u=length/2+(i-n/2)*2.5,l=u-.06*S.sgn,r=u+.06*S.sgn;
        cquad(mark(r,.2),mark(l,.2),mark(l,5.2),mark(r,5.2),normal,LINE);
      }
    }
    // 아스팔트 주차면: 석축 안쪽 선과 건물 쪽 꼭짓점으로 닫은 다각형
    if(S.landing){
      const xyz=([x,z])=>[x,S.deckY(x,z),z];
      cquad(xyz(I.at(-2)),xyz(S.landing),xyz(S.close[0]),xyz(I.at(-1)),S.entryNormal,ASPH);
    }
    const poly=S.landing?I.slice(0,-1).concat([S.landing],S.close.slice(1)):I.concat(S.close);
    const tri=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(p[0],p[1])),[]);
    const k0=CP.length/3;for(const p of poly){CP.push(p[0],lv(p[0])+.03,p[1]);CN.push(0,1,0);CC.push(...ASPH);}
    for(const f of tri){const a=poly[f[0]],b=poly[f[1]],c=poly[f[2]],cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cr<0)CI.push(k0+f[0],k0+f[1],k0+f[2]);else CI.push(k0+f[0],k0+f[2],k0+f[1]);}
    S.stats={wallM:+wallM.toFixed(1),maxH:+maxH.toFixed(2),level:S.level};API.stats.wallM+=wallM;API.stats.maxH=Math.max(API.stats.maxH,+maxH.toFixed(2));API.stats.sites++;API.sites.push({id:S.id,...S.stats});
  }
  const geo=(P,Nn,I,U,C)=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("normal",new T.Float32BufferAttribute(Nn,3));if(U)g.setAttribute("uv",new T.Float32BufferAttribute(U,2));if(C)g.setAttribute("color",new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeBoundingSphere();return g;};
  const stone=new T.Mesh(geo(SP,SN,SI,SU),new T.MeshLambertMaterial({map:stoneTexture(),side:T.DoubleSide}));
  const metal=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const lot=geo(CP,CN,CI,null,CC);
  if(asphalt){
    // Same two-metre tile and orientation as roads.js. A zero lane
    // width gives an open surface, without simulated tyre tracks.
    const uv=new Float32Array(CP.length/3*2);
    for(let i=0,j=0;i<CP.length;i+=3){
      const scale=CC[i]===ASPH[0] ? .5 : 2;
      uv[j++]=CP[i]*scale;uv[j++]=CP[i+2]*scale;
    }
    lot.setAttribute("uv",new T.BufferAttribute(uv,2));
    lot.setAttribute("gwLane",new T.BufferAttribute(new Float32Array(CP.length),3));
  }
  const misc=new T.Mesh(lot,asphalt||metal);
  stone.name="rwall-stone";misc.name="rwall-misc";stone.receiveShadow=misc.receiveShadow=true;stone.castShadow=misc.castShadow=false;
  into(RAIL);const rail=API.railMesh=new T.Mesh(geo(CP,CN,CI,null,CC),metal);rail.name="rwall-rail";rail.receiveShadow=true;into(MISC);
  G.scene.add(stone);G.scene.add(misc);G.scene.add(rail);API.meshes=[stone,misc,rail];
  // 멀리서는 숨긴다
  const mob=matchMedia&&matchMedia("(pointer:coarse)").matches,FAR=mob?560:900;const C0=stone.geometry.boundingSphere.center;
  setInterval(()=>{const c=G.camera.position,v=Math.hypot(c.x-C0.x,c.z-C0.z)<FAR;stone.visible=misc.visible=rail.visible=v;},700);
  // 충돌: 석축 띠
  const band=API.band;
  if(G.buildingAt&&!G.buildingAt._rwall){const ob=G.buildingAt;const f=function(x,z,pad){const r=ob.apply(this,arguments);if(r)return r;if(pad>0)return null;
      if(x<200||x>240||z<570||z>612)return null;const S=band(x,z);return S?(S.pseudo||(S.pseudo={p:S.wall,c:S.wall[Math.floor(S.wall.length/2)],name:window.I18N?I18N.L("석축","Retaining wall"):"석축",label:window.I18N?I18N.L("석축","Retaining wall"):"석축",dong:"",h:0,H:0,top:S.level+1,ground:S.level,_rwall:1})):null;};
    for(const k in ob)if(!(k in f))f[k]=ob[k];f._rwall=1;G.buildingAt=f;}
  // 걷는 높이: 지형 칸이 굵어 석축 안쪽 1~2m는 평지가 최대 0.6m 꺼진다. 아스팔트 면 안에서는 그 면 높이로 걷는다.
  const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
  for(const S of SITES)S.deck=S.innerLine.concat(S.close);
  if(Roads.surfaceH&&!Roads.surfaceH._rwall){const orig=Roads.surfaceH;const fs=function(x,z){if(x>205&&x<238&&z>572&&z<604)for(const S of SITES){
        if(pip(x,z,S.deck))return S.deckY(x,z);
        const y=S.apron?.(x,z);if(y!=null)return y;
      }
      return orig.apply(this,arguments);
    };
    for(const k in orig)if(!(k in fs))fs[k]=orig[k];fs._rwall=1;Roads.surfaceH=fs;}
  API.stats.ms=Math.round(performance.now()-t0);API.stats.wallM=+API.stats.wallM.toFixed(1);API.ready=true;}

const t0=performance.now();
function boot(){const G=window.__g;
  if(!G||!G.scene||!G.camera||!G.buildingAt||!window.THREE)return setTimeout(boot,400);
  if(!(window.Roads&&(Roads.ready||Roads.off))&&performance.now()-t0<60000)return setTimeout(boot,400);
  if(!window.Roads||Roads.off){API.ready=true;API.skipped="roads off";return;}
  try{build(G);}catch(e){console.warn("[RWALL]",e);API.error=String(e&&e.stack||e);API.ready=true;}}
boot();
})();
