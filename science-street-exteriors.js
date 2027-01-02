"use strict";
/* Street-facing science and pharmacy elevations. Loaded with the first idle campus assets. */
window.ScienceStreetExteriors=function({
  SPEC,TL,W1,T,NT,gh,frame,lowSide,streetFace,slab,walls,box,bar,sign,
  canopy,steps,ring,roof,capEave,capParapet,rail,penthouse,acUnits,columns,blockPoly,facadeBand,
  groundRange,normRaw,offsetPoly,outN,cell,clamp,tileUV,quad,tri,dome,drum,observatoryOpening,sawFin
}) {
// The original wings have narrow brick end walls. The white beams turn along
// the classroom elevations; they stop at the white corner columns on the gable.
// Four faces follow both endpoint elevations. This also keeps retaining walls
// continuous when a sloping access road passes a flat building terrace.
function slopingStrip(A,a,b,loA,loB,hiA,hiB,width,tile,tint=1){
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),n=[-dz/len,0,dx/len];
  const v=(p,y,side,normal,u,w)=>{
    const q=[p[0]+side*n[0]*width/2,y,p[1]+side*n[2]*width/2];
    return [...q,...normal,...tileUV(tile,u,w),(1799*NT+tile+.5)/NT,.5,tint,tint,tint];
  };
  const up=[0,1,0];quad(A,v(a,hiA,1,up,0,0),v(b,hiB,1,up,1,0),v(b,hiB,-1,up,1,1),v(a,hiA,-1,up,0,1));
  for(const side of [-1,1]){
    const normal=[n[0]*side,0,n[2]*side];
    const pts=[v(a,loA,side,normal,0,0),v(b,loB,side,normal,1,0),v(b,hiB,side,normal,1,1),v(a,hiA,side,normal,0,1)];
    quad(A,...(side===1?pts:pts.reverse()));
  }
}
function roofGuard(A,P,y){
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const count=Math.max(1,Math.round(length/4.6));
    bar(A,a,b,y+.52,.23,.24,TL.WHITE);
    for(let j=0;j<count;j++){
      const q=[a[0]+(b[0]-a[0])*j/count,a[1]+(b[1]-a[1])*j/count];
      box(A,q,y,.24,.54,.24,Math.atan2(b[1]-a[1],b[0]-a[0]),TL.WHITE);
    }
  }
}
function balcony(A,F,u,y,width,solid){
  const depth=1.30,left=u-(width-.12)/2/F.length,right=2*u-left;
  box(A,F.point(u,depth/2),y-.15,width,.36,depth,F.angle,TL.WHITE);
  box(A,F.point(u,.09),y+.20,width*.64,2.77,.14,F.angle,TL.GLC);
  for(const x of [left,u,right])box(A,F.point(x,depth-.06),y+.19,.055,.96,.055,F.angle,TL.CPX);
  for(const v of [.28,.59,.94]){
    bar(A,F.point(left,depth-.06),F.point(right,depth-.06),y+.19+v,.05,.055,TL.CPX);
    for(const x of [left,right])bar(A,F.point(x,.035),F.point(x,depth-.06),y+.19+v,.05,.055,TL.CPX);
  }
  if(solid)facadeBand(A,F,left,right,y+.17,.49,.105,depth-.04,TL.WHITE);
}
// On 23 the bottom storey has a through passage. The same strip controls both
// wall cuts and the walk-under exception, leaving the laboratory wings solid.
function passage23(A,b,face,y,h,left,right,width){
  const a=face.point(left,0),c=face.point(right,0),backL=face.point(left,-width),backR=face.point(right,-width);
  const end=face.point((left+right)/2,-width/2);
  for(const [line,back] of [[a,backL],[c,backR]])bar(A,line,back,y-.25,.21,h+.27,TL.CPX);
  box(A,end,y+h-.23,(right-left)*face.length,.26,width,face.angle,TL.CONC);
  const mid=(left+right)/2,span=(right-left)*face.length;
  for(let k=0;k<14;k++){
    const near=face.point(mid,2.1-(width+4.2)*k/14),far=face.point(mid,2.1-(width+4.2)*(k+1)/14);
    const h1=gh(...near)+.055,h2=gh(...far)+.055;
    slopingStrip(A,near,far,h1-.22,h2-.22,h1,h2,span,TL.STONE);
  }
  b.walkThrough=(x,z,pad=0)=>{const u=face.u([x,z]);return u>left+pad/face.length&&u<right-pad/face.length;};
}
function natsci70(id,nf,opt){return (A,b,P)=>{
  const M=frame(P),ls=lowSide(M),FH=3.75;
  const main=streetFace(P,id==="23"?[-.4,.9]:M.ay.map(n=>ls*n));
  const crossing=id==="23",bayCount=Math.round(main.length/3.6);
  const glass=(opt.glassAt||.28)*M.len;
  const hasShaft=opt.glassAt!==false;
  const pilotEnd=id==="27"?streetFace(P,[-.41,.91]):null;
  const tile=c=>{
    const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>.80;
    if(end)return TL.BRX;
    if(crossing&&c.f===0&&main.u(c.md)<2/bayCount)return -1;
    if(crossing&&c.f===1&&main.front(c.e))return -1;
    if(id==="27"&&c.f===1&&pilotEnd.u(c.md)>.98&&Math.abs(c.s)>M.len*.28)return TL.WHITE;
    if(hasShaft&&c.side===ls&&Math.abs(c.s-glass)<3.45)return TL.DG;
    if(c.f<0)return opt.base||TL.STONEW;
    if(c.f===0&&opt.ground)return opt.ground;
    return TL.BR;
  };
  const r=slab(A,P,{nf,FH,bay:3.2,seed:Number(id),M,tile}),top=r.YT;
  capEave(A,P,top,1.35,.5);roofGuard(A,P,top+.47);
  // 긴 두 면의 골조(2026-08 로드뷰 1213022611, 1213022587): 층마다 내민 흰 보, 칸 사이마다 아래가 넓은 콘크리트 날개벽.
  // 맨 위층만 두 칸에 하나씩 곧은 기둥이 처마 밑 들보까지 올라간다. 칸 3.2m, 내민 깊이는 사진 비례 추정.
  for(const sg of [-1,1]){
    const F=streetFace(P,M.ay.map(v=>v*sg)),bays=Math.max(1,Math.round(F.length/3.2)),shaft=hasShaft&&sg===ls?F.u(M.at(glass,sg*M.wid/2)):null;
    const clear=u=>shaft!==null&&Math.abs(u-shaft)*F.length<3.9,low=opt.pilotis||id==="23"?1:0;
    for(let f=Math.max(1,low);f<nf;f++)facadeBand(A,F,0,1,r.Y+f*FH-.10,.50,f===nf-1?.62:.98,f===nf-1?.27:.45,TL.WHITE);
    for(let k=0;k<=bays;k++){
      const u=clamp(k/bays,.0016,.9984);if(clear(u))continue;
      for(let f=low;f<nf-1;f++){
        const base=r.Y+f*FH;if(base+FH<gh(...F.point(u,.6))||id==="23"&&f<2&&F.front({n:main.n}))continue;
        sawFin(A,F,u,base+(f?.38:-.2),base+FH-.08,f?.86:.42,f?.34:.34,.20);
      }
      if(k%2===0){box(A,F.point(u,.20),r.Y+(nf-1)*FH+.38,.24,FH-.38,.44,F.angle,TL.WHITE);box(A,F.point(u,.62),top-.30,.24,.34,1.2,F.angle,TL.WHITE);}
    }
  }
  for(const sg of [-1,1]){
    const end=streetFace(P,M.ax.map(x=>sg*x));
    for(const u of [.014,.986])facadeBand(A,end,u-.014,u+.014,r.Y-.27,top-r.Y+.31,.28,.025,TL.WHITE);
    if(id==="24"){
      const u=.51,w=Math.min(2.52,end.length*.15),lo=r.Y+.31,hi=top-.18;
      box(A,end.point(u,.08),lo,w,hi-lo,.13,end.angle,TL.GLC);
      for(let f=1;f<nf;f++)box(A,end.point(u,.165),r.Y+f*FH,w,.24,.13,end.angle,TL.CPX);
      box(A,end.point(u,.59),r.Y+FH-.3,w+.45,.48,1.20,end.angle,TL.WHITE);
      continue;
    }
    const count=id==="27"?2:id==="22"||id==="25"?3:nf-1;
    for(let f=nf-count;f<nf;f++){
      if(id==="25"&&end.n[1]>.7&&f===1)continue;
      balcony(A,end,.50,r.Y+f*FH,id==="22"?4.90:id==="27"?3.14:3.74,id==="22");
    }
  }
  if(id==="27"){
    const lane=window.__g.D.r.find(road=>road.p[0][0]===-89.1&&road.p[0][1]===504.2&&road.p.at(-1)[0]===-75.3);
    if(lane)for(const side of [-1,1]){
      const points=lane.p.map((q,i)=>{
        const prev=lane.p[Math.max(0,i-1)],next=lane.p[Math.min(lane.p.length-1,i+1)];
        const dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz);
        const edge=[q[0]-side*dz/len*2.21,q[1]+side*dx/len*2.21];
        return {edge,top:Math.max(gh(...q),gh(...edge))+(i===0?.16:.70)};
      });
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],len=Math.hypot(b.edge[0]-a.edge[0],b.edge[1]-a.edge[1]),steps=Math.ceil(len/1.9);
        const pt=t=>a.edge.map((v,k)=>v+t*(b.edge[k]-v)),h=t=>a.top+t*(b.top-a.top);
        for(let k=0;k<steps;k++){
          const lo=k/steps,hi=(k+1)/steps,l=pt(lo),r=pt(hi);
          slopingStrip(A,l,r,Math.min(h(lo)-.17,gh(...l)-.35),Math.min(h(hi)-.17,gh(...r)-.35),h(lo),h(hi),.26,TL.WHITE,.83);
        }
      }
    }
  }
  if(id==="23"){
    passage23(A,b,main,r.Y,FH,0,2/bayCount,M.wid+.1);
    for(let k=0;k<bayCount;k++){
      const w=main.length/bayCount;
      observatoryOpening(A,main,k/bayCount,(k+1)/bayCount,-.18,r.Y+FH,FH,TL.BRX,
        {left:.13,right:w-.13,bottom:.76,top:FH-.23,depth:.22,frame:.066,verticals:[.48],horizontals:[.80],glassTile:TL.DG,glassShade:.72});
      if(k%2===1)box(A,main.point(k/bayCount,.30),r.Y+FH+.12,.18,FH-.14,.66,main.angle,TL.WHITE);
    }
    facadeBand(A,main,0,1,r.Y+FH,.47,.50,.08,TL.WHITE);
  }
  if(id==="24"&&window.WoodlandTrees){
    // 비탈 한가운데 건물 높이만 한 느티나무와 남쪽의 소나무 셋, 북쪽의 작은 활엽수(로드뷰 1213022611). u 는 북쪽 끝에서 잰 비율, d 는 벽에서 m
    const west=streetFace(P,[-.93,-.37]),L=west.length,at=(m,d,width,height)=>{const [x,z]=west.point(m/L,d);return {x,z,y:gh(x,z)-.1,width,height,yaw:m};};
    b.mesh.add(WoodlandTrees.instances("broad",[at(44.7,8.3,18,17),at(25.5,9,6.6,6.4),at(19.5,7.5,5.6,5.8),at(72,8.5,6.5,7.6)]),
      WoodlandTrees.instances("pine",[at(57,9,5.4,8),at(60.8,10.3,4.8,7),at(74,10,5.4,8)]));
  }
  if(id==="24"){
    // 주차 마당에서 현관 단으로 오르는 넓은 돌계단 둘(로드뷰 1213022611). 자리는 사진 비례 추정.
    const west=streetFace(P,[-.93,-.37]);
    for(const u of [.375,.79]){
      const far=12.2,near=4.6,g0=gh(...west.point(u,far)),g1=gh(...west.point(u,near)),count=Math.max(4,Math.ceil((g1-g0)/.15)),step=(far-near)/count;
      for(let i=0;i<count;i++){const d=far-(i+.5)*step,q=west.point(u,d),y=Math.max(g0+(g1-g0)*(i+1)/count,gh(...q))+.07;
        box(A,q,Math.min(gh(...q),y)-.35,6.4,y-Math.min(gh(...q),y)+.35,step+.01,west.angle,TL.STONE,[1.22,1.17,1.10]);}
      for(const s of [-3.35,3.35])slopingStrip(A,west.point(u+s/west.length,far),west.point(u+s/west.length,near),g0-.3,g1-.3,g0+.24,g1+.24,.3,TL.STONE,1.05);
    }
  }
  if(opt.pilotis)columns(A,M,-M.len/2+3.75,M.len/2-3.75,7.5,ls,r.Y,r.Y+FH,.60);
  const end=streetFace(P,id==="25"?[-.36,.93]:M.ax),nr=end.n;
  if(id==="23")sign(A,id,main.point(.53,.90),main.n,top+.035,.80,.40);
  else sign(A,id,end.point(id==="25"?.15:.87,.13),nr,top-1.33,1.09);
  if(id==="25"){
    const span=Math.min(4.34,end.length*.48);
    const q=end.point(.50,1.4),y=Math.max(r.Y,gh(...q))+.09;
    box(A,end.point(.50,.91),y+2.96,span,.43,1.86,end.angle,TL.WHITE);
    const deck=y+3.39,left=.5-(span/2-.09)/end.length,right=1-left;
    for(let i=0;i<5;i++)box(A,end.point(left+(right-left)*i/4,1.70),deck,.045,.99,.055,end.angle,TL.WHITE);
    for(const u of [left,right])box(A,end.point(u,.08),deck,.045,.99,.055,end.angle,TL.WHITE);
    for(const rise of [.27,.58,.96]){
      bar(A,end.point(left,1.70),end.point(right,1.70),deck+rise,.055,.05,TL.WHITE);
      for(const u of [left,right])bar(A,end.point(u,.08),end.point(u,1.70),deck+rise,.055,.05,TL.WHITE);
    }
    box(A,end.point(.50,.13),y,2.54,2.82,.20,end.angle,TL.GLC);
    for(const x of [-1.24,0,1.24])box(A,end.point(.50+x/end.length,.27),y,.065,2.82,.09,end.angle,TL.DARK);
    box(A,end.point(.50,.27),y+2.32,2.54,.07,.09,end.angle,TL.DARK);
    CampusInscriptions.place(A,"25-entry",end.point(.50,1.86),nr,y+2.99,.86,.37);
  }
  penthouse(A,M,-M.len*0.2,0,top+.25,7,3,6);acUnits(A,M,0,M.len*0.3,-ls*2.5,top+.25,6);
  return {top:top+1.23,fl:nf,r};};}
SPEC["22"]=natsci70("22",4,{});
SPEC["23"]=natsci70("23",4,{ground:TL.STONEW,base:TL.STONE,glassAt:0.4});
SPEC["24"]=natsci70("24",4,{glassAt:false});
SPEC["25"]=natsci70("25",4,{ground:TL.GLASS,pilotis:true,glassAt:0.35});
SPEC["27"]=natsci70("27",4,{ground:TL.GLASS,pilotis:true,glassAt:false,endWin:false});
/* 28동. 서울대학교 2022-12-15 준공 사진. 지상 5층, 2층 원호 유리 로비와
   그 위로 내민 비대칭 석재 정면. https://www.snu.ac.kr/snunow/press?bbsidx=139177&md=v */
SPEC["28"]=(A,b,P)=>{
  // The accessibility survey places the lower entry on the north side and
  // the first-floor-above-grade crossing entrance on the opposite slope.
  const F=streetFace(P,[.35,-.94]),road=streetFace(P,[.32,.95]),nf=5,FH=4.95;
  // West end and bevel adjoining the upper crossing as seen from the 27/28 path.
  const west=e=>e.n[0]<-.80||e.n[0]<-.26&&e.n[1]>.75;
  const entryBay=e=>e.n[0]<-.25&&e.n[1]>.75;
  const setback=4.45;
  function insetCrossing(points){return points.map(q=>{
    const distance=(q[0]-road.center[0])*road.n[0]+(q[1]-road.center[1])*road.n[1];
    const shift=setback*clamp(1+distance/9,0,1);
    return [q[0]-road.n[0]*shift,q[1]-road.n[1]*shift];
  });}
  const basePolygon=insetCrossing(P);
  const r=slab(A,basePolygon,{nf:1,FH,Y:groundRange(P)[0]+.12,seed:281,tile:c=>F.front(c.e)?TL.GLASS:TL.STONEW});
  const y=r.Y,upper=y+2*FH,top=y+nf*FH;
  capEave(A,basePolygon,y+FH,0.15,0.25);
  // 로비의 전면이 중앙에서 볼록해지며, 오른쪽 끝에서 석재 벽으로 돌아간다.
  const lobby=insetCrossing(F.inset(2.6));
  walls(A,lobby,{Y0:y,FH,f0:()=>1,f1:2,tile:c=>west(c.e)||c.e.n[1]>.42?TL.DARK:TL.GLC,seed:282});
  const curve=[[0.09,-2.6],[0.13,-1.52],[0.20,-0.98],[0.28,-0.78],[0.62,-0.78],[0.78,-1.08],[0.91,-1.8],[0.95,-2.6]];
  for(let i=1;i<curve.length;i++){
    const pa=F.point(...curve[i-1]),pb=F.point(...curve[i]);
    const n=normRaw(pa,pb);
    if(n[0]*F.n[0]+n[1]*F.n[1]<0){n[0]*=-1;n[1]*=-1;}
    const bays=Math.max(1,Math.round(Math.hypot(pb[0]-pa[0],pb[1]-pa[1])/3.4));
    const at=t=>[pa[0]+(pb[0]-pa[0])*t,pa[1]+(pb[1]-pa[1])*t];
    for(let j=0;j<bays;j++)cell(A,at(j/bays),at((j+1)/bays),n,y+FH+0.45,upper,y+FH,FH,i<6?TL.GLC:TL.WHITE,282+i*10+j,1,W1,1);
  }
  ring(A,P,0.23,upper-0.26,upper,upper,TL.WHITE,W1);
  const facade=c=>{
    if(road.front(c.e))return -1;
    if(west(c.e))return TL.WHITE;
    if(!F.front(c.e))return c.e.L<11?TL.WHITE:TL.SLIT;
    const u=F.u(c.md);
    if(u<0.45)return TL.SLIT;
    if((c.f===4&&u<0.96)||(c.f<4&&u<0.80))return TL.DG;
    return TL.WHITE;
  };
  walls(A,P,{Y0:y,FH,f0:()=>2,f1:nf,tile:facade,seed:283,bay:1.66});
  // 로드뷰 1213022587(2026-08): 큰 창이 아니라 층 높이의 좁은 세로 틈창이 불규칙하게 이어진다.
  // 위 덩어리는 1m 더 내밀고 동쪽 끝 앞에서 멈추며, 두 덩어리 사이는 짙은 줄눈처럼 들어가 보인다.
  const mid=upper+1.42*FH,span=road.length;
  function slitWall(u0,u1,offset,y0,h,cuts){
    const W=(u1-u0)*span,edge=[0,...cuts.slice(1).map((c,i)=>(c+cuts[i])/2),1];
    for(let i=0;i<cuts.length;i++){
      const a=edge[i],c=edge[i+1],w=(c-a)*W,mx=(cuts[i]-a)*W,hw=.21;
      observatoryOpening(A,road,u0+(u1-u0)*a,u0+(u1-u0)*c,offset,y0,h,TL.WHITE,
        {left:Math.max(.05,mx-hw),right:Math.min(w-.05,mx+hw),bottom:h*.13,top:h*.90,depth:.34,frame:.045,verticals:[],horizontals:[],glassTile:TL.DG,glassShade:.42});
    }
  }
  slitWall(0,1,0,upper,mid-upper,[.16,.205,.25,.30,.335,.37,.42,.455,.49,.545,.58,.62,.67,.705,.75,.785,.82,.865,.90,.935]);
  slitWall(0,.86,1.0,mid+.30,top-mid-.30,[.20,.25,.30,.335,.385,.42,.455,.52,.555,.60,.64,.70,.735,.78,.82,.90]);
  walls(A,[road.point(.86,0),road.point(1,0),road.point(1,-.5),road.point(.86,-.5)],{Y0:mid,FH:top-mid,fmin:0,f1:1,seed:284,skip:e=>!road.front(e),tile:()=>TL.WHITE});
  box(A,road.point(.43,.42),mid+.18,span*.86,.14,1.16,road.angle,TL.DARK,[1.1,1.1,1.1]);
  box(A,road.point(.43,.5),top-.06,span*.86,.40,1.0,road.angle,TL.WHITE);
  for(const u of [.001,.859])box(A,road.point(u,.5),mid+.30,.10,top-mid-.30,1.0,road.angle,TL.WHITE);
  facadeBand(A,road,0,1,mid-.02,.24,.10,.02,TL.DARK);
  for(const [u0,u1,f] of [[0.44,0.97,4],[0.44,0.81,2]]){
    facadeBand(A,F,u0,u1,y+f*FH,0.28,0.36,0.14,TL.WHITE);
    facadeBand(A,F,u0,u1,y+(f===4?5:4)*FH-0.36,0.36,0.36,0.14,TL.WHITE);
  }
  // The 2026 crossing view shows a pair of round supports sharing a plinth.
  // One branches out at the head; the remaining columns stand behind it.
  const underside=upper-.25;
  function roundColumn(base,head,radius){
    const foot=road.point(base,-.68),cap=road.point(head,-.68);
    const bottom=y+FH+.08,sides=16;
    const tiltX=(cap[0]-foot[0])/(underside-bottom),tiltZ=(cap[1]-foot[1])/(underside-bottom);
    function vertex(i,high){
      const angle=2*Math.PI*i/sides,nx=Math.cos(angle),nz=Math.sin(angle);
      const normal=new T.Vector3(nx,-(nx*tiltX+nz*tiltZ),nz).normalize();
      const pt=high?cap:foot,uv=tileUV(TL.WHITE,.23+i/sides*.4,high?.81:.14);
      return [pt[0]+radius*nx,high?underside:bottom,pt[1]+radius*nz,...normal.toArray(),...uv,
        (1799*NT+TL.WHITE+.5)/NT,.5,.89,.86,.79];
    }
    for(let i=0;i<sides;i++)quad(A,vertex(i,false),vertex(i+1,false),vertex(i+1,true),vertex(i,true));
  }
  for(const [base,head,radius] of [[.61,.525,.46],[.66,.675,.45],[.79,.80,.43],[.90,.91,.42],[.05,.05,.40],[.25,.25,.40]])roundColumn(base,head,radius);
  for(const f of [2,3,4]){
    if(f>2)continue;const material=TL.DARK;
    facadeBand(A,road,0,1,y+f*FH-.16,.16,.22,.07,material);
  }
  const soffitWidth=road.length*.96;
  box(A,road.point(.5,-2.12),underside-.12,soffitWidth,.15,4.65,road.angle,TL.CPX,[.48,.47,.44]);
  // Level granite paving under the overhang and a low edge above the sloping approach.
  const landing=y+FH+.10;
  box(A,road.point(.5,-1.96),landing-.23,soffitWidth,.23,5.22,road.angle,TL.STONE);
  for(const [l,r] of [[.02,.39],[.59,.98]]){
    const q=road.point((l+r)/2,.56),floor=gh(...q)-.12;
    if(floor<landing+.12)box(A,q,floor,(r-l)*road.length,landing+.12-floor,.30,road.angle,TL.WHITE);
  }
  const stairBase=gh(...road.point(.49,2.7)),rise=Math.max(.30,landing-stairBase);
  const treads=Math.ceil(rise/.165);
  for(let i=0;i<treads;i++){
    const q=road.point(.49,.78+i*.31),ground=gh(...q)-.10;
    const h=landing-(i+1)*rise/(treads+1)-ground;
    if(h>0)box(A,q,ground,road.length*.20,h,.325,road.angle,TL.STONE);
  }
  for(const [l,r] of [[.02,.39],[.59,.98]]){
    const pieces=Math.ceil((r-l)*road.length/2);
    for(let i=0;i<pieces;i++){
      const q=road.point(l+(r-l)*(i+.5)/pieces,.46),base=gh(...q)-.14;
      if(base<landing)box(A,q,base,(r-l)*road.length/pieces+.02,landing-base,.44,road.angle,TL.WHITE);
    }
  }
  capParapet(A,P,top,0.45,TL.WHITE,W1);
  const shadePanels=5;
  for(let i=0;i<shadePanels;i++){
    const u=0.03+0.40*(i+0.5)/shadePanels;
    box(A,F.point(u,-3.2),top+1.06,F.length*0.40/shadePanels-0.06,0.14,4.0,F.angle,TL.SOLAR);
    box(A,F.point(u,-3.2),top+0.15,0.1,0.91,0.1,F.angle,TL.DARK);
  }
  // Keep the Cosmos Hall planetarium at its main-branch footprint on the rebuilt roof.
  const M=frame(P),radius=clamp(Math.min(M.wid*.34,6.4),4.2,6.4);
  const centre=M.at(M.len*.14,lowSide(M)*M.wid*.12),drumRadius=radius+.35;
  drum(A,centre,top+.15,top+1.8,drumRadius,TL.DARK,28);
  const rim=Array.from({length:24},(_,i)=>{
    const angle=i*Math.PI*2/24;
    return [centre[0]+Math.cos(angle)*drumRadius,centre[1]+Math.sin(angle)*drumRadius];
  });
  ring(A,rim,.22,top+1.8,top+2.15,top+2.15,TL.WHITE,W1,.1);
  dome(A,centre,top+2.15,radius,TL.DOME,28,9);
  sign(A,"28",road.point(0.06,0.02),road.n,upper+1.0,1.1);
  return {top:top+2.15+radius,fl:nf,r};
};
/* 21동 약학관1. 동쪽 찻길 면(로드뷰 1212805217, 2026-07): 위 두 층은 흰 바닥판과 유리 난간을 두른 1.5m 깊이 발코니,
   그 뒤에 갈색 벽돌과 짙은 띠창, 6m 마다 흰 칸막이벽. 길 높이 층은 벽돌벽에 띠창, 맨 위는 들보가 보이는 깊은 처마.
   길이 남쪽으로 내려가며 아래층이 드러난다. 서쪽 면은 아직 거리에서 확인하지 못해 회색 벽돌 격자를 그대로 둔다. */
SPEC["21"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.45,nf=6,up=nf-2;
  const street=streetFace(P,[.93,.38]);
  const tile=c=>{const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>.7;
    if(end)return TL.BRX;
    if(street.front(c.e))return -1;
    return c.f<0?TL.STONE:TL.GR;
  };
  // 위 발코니 바닥이 북쪽 길에서 3.4m, 처마 밑이 약 10m 위다.
  const Y=gh(137.5,432)+3.4-up*FH;
  const r=slab(A,P,{nf,FH,Y,seed:21,M,tile});const YT=r.Y+nf*FH;capEave(A,P,YT,0.9,0.8);
  const bays=Math.round(street.length/6.05),bw=street.length/bays;
  const guardPos=[],guardIdx=[];
  for(let f=0;f<nf;f++){
    const base=r.Y+f*FH,gallery=f>=up,off=gallery?-1.45:-.05;
    for(let k=0;k<bays;k++){
      if(base+FH<Math.min(gh(...street.point(k/bays,.8)),gh(...street.point((k+1)/bays,.8))))continue;
      observatoryOpening(A,street,k/bays,(k+1)/bays,off,base,FH,TL.BRX,
        {left:.42,right:bw-.42,bottom:gallery?.95:1.45,top:gallery?2.72:2.95,depth:.20,frame:.08,verticals:[.25,.5,.75],horizontals:gallery?[.70]:[],glassTile:TL.DG,glassShade:.46});
      if(gallery)box(A,street.point((k+.5)/bays,off+.10),base,.17,FH,.24,street.angle,TL.WHITE);
    }
    if(!gallery)continue;
    facadeBand(A,street,0,1,base-.12,.52,1.86,-.55,TL.WHITE);
    for(let k=0;k<=bays;k+=2)box(A,street.point(clamp(k/bays,.002,.998),-.70),base,.20,FH,1.5,street.angle,TL.WHITE);
    const z=.30,lo=base+.40,hi=base+1.50;
    for(let k=0;k<bays*4;k++){const p=street.point(k/(bays*4),z);box(A,p,lo,.05,hi-lo,.05,street.angle,TL.CPX);}
    const p=street.point(0,z),q=street.point(1,z),i=guardPos.length/3;
    guardPos.push(p[0],lo+.06,p[1],q[0],lo+.06,q[1],q[0],hi,q[1],p[0],hi,p[1]);guardIdx.push(i,i+1,i+2,i,i+2,i+3);
    bar(A,p,q,hi,.05,.05,TL.CPX);
  }
  for(let k=0;k<=bays;k++)box(A,street.point(clamp(k/bays,.003,.997),-.25),YT-.34,.26,.36,2.1,street.angle,TL.WHITE);
  if(guardIdx.length){
    const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(guardPos,3));g.setIndex(guardIdx);g.computeVertexNormals();
    const guard=new T.Mesh(g,new T.MeshLambertMaterial({color:0xc4dcd8,transparent:true,opacity:.30,side:T.DoubleSide,depthWrite:false}));
    guard.name="21-glass-guards";b.mesh.add(guard);
  }
  const sD=M.len*0.3;canopy(A,M,sD,ls,r.Y+3.3,8,3.2,false);box(A,M.at(sD,ls*(M.wid/2+1.6)),r.Y+3.65,8,1.1,3.2,M.ry,TL.WHITE);steps(A,M,sD,ls,6,r.Y,4);
  for(const ds of [-4.2,4.2])box(A,M.at(sD+ds,ls*(M.wid/2+1.4)),gh(...M.at(sD+ds,ls*(M.wid/2+1.4)))-0.2,0.35,1.1,2.8,M.ry,TL.WHITE);
  sign(A,"21",M.at(sD,ls*(M.wid/2+3.25)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+3.95,0.75);
  penthouse(A,M,-M.len*0.3,0,YT+0.25,6,3,5);
  return {top:YT+0.8,fl:5,r};};
/* 29동 약학관2: 베이지 타일 3층 긴 동, 가운데 4층 탑(큰 격자창), 가운데 유리문 입구 */
SPEC["29"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const walk=streetFace(P,[-.98,.19]);
  const tile=c=>{if(c.f===0&&c.side===ls&&Math.abs(c.s)<3)return TL.GLASS;return c.f<0?TL.TILEX:TL.TILE;};
  // 로드뷰 1213022462: 황토가 아니라 때 탄 흰 타일이다
  const pale=[1.0,1.06,1.17];
  const r=slab(A,P,{nf,FH,seed:29,M,tint:pale,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.6,TL.TILEX,pale,TL.BEIGE);
  // Retained west footway, with its steps at the south end (u=0 from the lane).
  const start=.07,stop=.988,width=1.72,count=56,stairCount=8,heights=[];
  const stairRun=stairCount*.30,totalRun=walk.length*(stop-start);
  const uAt=i=>stop-(i<=stairCount?i*.30:stairRun+(i-stairCount)*(totalRun-stairRun)/(count-stairCount))/walk.length;
  const foot=i=>gh(...walk.point(uAt(i),width+.32));
  // A short flight followed by one continuous parapet and horizontal handrail.
  // End stations pin the treads to the existing terrain at both approaches.
  for(let i=0;i<=count;i++)heights.push(foot(i)+.045+Math.min(1.33,1.33*i/stairCount,1.33*(count-i)/5));
  for(let i=0;i<count;i++){
    const a=uAt(i),b=uAt(i+1),stair=i<stairCount,ga=foot(i),gb=foot(i+1);
    const ha=stair?heights[i+1]:heights[i],hb=heights[i+1];
    const deckA=walk.point(a,width/2),deckB=walk.point(b,width/2);
    slopingStrip(A,deckA,deckB,ga-.21,gb-.21,ha,hb,width,TL.STONE);
    if(stair){
      const len=(a-b)*walk.length;
      box(A,walk.point((a+b)/2,width/2),Math.min(ga,gb)-.3,len,ha-Math.min(ga,gb)+.3,width,walk.angle,TL.STONE);
    }else{
      const edgeA=walk.point(a,width),edgeB=walk.point(b,width);
      slopingStrip(A,edgeA,edgeB,ga-.26,gb-.26,ha+.06,hb+.06,.17,TL.CONC,.61);
      slopingStrip(A,edgeA,edgeB,ha+.8,hb+.8,ha+.85,hb+.85,.065,TL.DARK,.87);
      if(i%2===0)box(A,edgeA,ha,.062,.84,.062,walk.angle,TL.CPX);
    }
  }
  window.ZoneNatsci.walk29=(x,z)=>{
    const u=walk.u([x,z]),d=(x-walk.center[0])*walk.n[0]+(z-walk.center[1])*walk.n[1];
    if(u<start||u>stop||d<0||d>width)return;
    const distance=(stop-u)*walk.length;
    const station=distance<stairRun?distance/.30:stairCount+(count-stairCount)*(distance-stairRun)/(totalRun-stairRun);
    const i=Math.min(count-1,Math.floor(station));
    return i<stairCount?heights[i+1]:heights[i]+(heights[i+1]-heights[i])*(station-i);
  };
  const TP=blockPoly(M,0,11,ls,0.6,M.wid-0.6);walls(A,TP,{Y0:r.Y,FH,fmin:0,f0:()=>nf,f1:nf+1,tint:pale,tile:c=>(c.e.L>8&&c.k%3===1)?TL.GLC:TL.TILEX,seed:291},null);
  capParapet(A,TP,YT+FH,0.5,TL.TILEX,pale,TL.BEIGE);
  // The campus elevation shows a square, bronze-framed clerestory at the
  // top of the masonry tower, separated from the ground-floor entrance.
  const glazing=3.32,base=YT+.06,center=ls*(M.wid/2+.69);
  box(A,M.at(0,center),base,glazing,3.00,.10,M.ry,TL.DG,W1,true);
  for(const x of [-glazing/2,-glazing/6,glazing/6,glazing/2])
    box(A,M.at(x,center+ls*.09),base,.11,3.00,.095,M.ry,TL.BEIGE,[.80,.62,.60]);
  for(const dy of [0,1.00,2.00,2.95])
    box(A,M.at(0,center+ls*.10),base+dy,glazing,.10,.11,M.ry,TL.BEIGE,[.80,.62,.60]);
  // 현관 위로 앞면 가운데를 넓게 덮는 회청색 차양
  box(A,M.at(0,ls*(M.wid/2+1.15)),r.Y+2.95,11.5,.62,2.3,M.ry,TL.CPX,[.80,.87,.92]);steps(A,M,0,ls,6,r.Y,3);
  sign(A,"29",M.at(0,ls*(M.wid/2+0.65)),[M.ay[0]*ls,M.ay[1]*ls],YT+FH-1.4,1.1);
  return {top:YT+FH+0.65,fl:nf,r};};
/* 139-1동 기초과학공동기기원(로드뷰 1213023571, 1213022476, 1213022473, 1213022470, 2026-08). 순환도로 쪽은 세로 이음의 폭이 제각각인
   회녹색 금속판 두 층에 크기가 다른 네모 창이 흩어지고, 오른쪽 아래는 들어간 유리 로비와 얇고 짙은 처마다. 뒤 골목을 따라서는
   거푸집 구멍이 보이는 밝은 노출 콘크리트가 낮게 이어진다. 처마 밑에 가는 띠창, 아래에 창살 달린 작은 창과 짙은 하역문.
   지도 외곽선에 없는 서쪽 끝 17m 도 짓는다. 골목 땅은 게임이 실물보다 가팔라 작은 창은 땅에서 잰 높이로 둔다. */
SPEC["139-1"]=(A,b,P)=>{
  const F=streetFace(P,[.87,.48]),S=streetFace(P,[-.474,.881]),FH=5.18,nf=2,metal=[.62,.70,.69],pale=[1.72,1.98,2.62];
  const move=(p,q,k)=>[p[0]+q[0]*k,p[1]+q[1]*k],line=(t,k=0)=>move(S.point(t/S.length),F.right,k),split=S.length-10.7;
  const tall=[line(split),line(S.length),line(S.length,F.length),line(split,F.length)];
  A.approach=F.n;
  const [gmin]=groundRange(tall),Y=gmin+.12,top=Y+nf*FH,side=streetFace(tall,S.n),joint=[.30,.33,.33];
  const r=slab(A,tall,{nf,FH,Y,seed:1391,skip:e=>F.front(e)||S.n[0]*e.n[0]+S.n[1]*e.n[1]>.92,tile:()=>TL.CPX,tint:metal});
  capParapet(A,tall,top,.5,TL.CPX,metal,TL.CPX);
  // 금속판 이음: 벽에서 1cm 앞의 가는 짙은 줄
  const seam=(face,x0,x1,y0,y1)=>{const n=face.n,V=(x,y)=>{const q=face.point(x/face.length,.012);return [q[0],y,q[1],n[0],0,n[1],...tileUV(TL.CPX,.12,.2),(1799*NT+TL.CPX+.5)/NT,.5,...joint];};quad(A,V(x0,y0),V(x1,y0),V(x1,y1),V(x0,y1));};
  const noise=(k,j)=>{const v=Math.sin(k*127.1+j*311.7)*43758.5;return v-Math.floor(v);};
  const seams=(face,x0,x1,y0,y1,id)=>{const n=Math.max(1,Math.round((x1-x0)/.95));let last=x0;
    for(let i=1;i<=n;i++){const x=i===n?x1:x0+(x1-x0)*(i-.3+.6*noise(id,i))/n;seam(face,x-.018,x+.018,y0,y1);
      const y=y0+(y1-y0)*(.12+.76*noise(id+3,i));seam(face,last,x,y-.016,y+.016);last=x;}};
  const cuts=[0,.145,.285,.39,.50,.605,.710,.815,.915,1],widths=[.89,1.02,.63,.49,.90,.51,1,.52,.60];
  for(let f=0;f<2;f++)for(let k=0;k<cuts.length-1;k++){
    const u=cuts[k],v=cuts[k+1],width=(v-u)*F.length,y0=r.Y+f*FH;
    if(f===0&&u>=.50){
      facadeBand(A,F,u,v,r.Y,FH,.16,-.37,TL.GLC);
      continue;
    }
    const aperture=widths[k]*(f===0?.63:1),base=f===0?FH*.60:FH*(k%3===0?.50:.45),left=(width-aperture)/2,x=u*F.length;
    observatoryOpening(A,F,u,v,0,y0,FH,TL.CPX,
      {left,right:left+aperture,bottom:base,top:base+aperture,depth:.22,frame:.048,verticals:[],horizontals:k%3===1?[.57]:[],glassTile:TL.DG,glassShade:.43,tint:metal});
    seams(F,x,x+left-.06,y0,y0+FH,k*7+f);seams(F,x+left+aperture+.06,x+width,y0,y0+FH,k*7+f+40);
  }
  const plain=(face,x0,x1,y0,y1,tint=pale,tile=TL.CONC)=>{const n=face.n,k=.84+.16*Math.abs(n[0]);
    for(let x=x0;x<x1-.02;x+=3.6)for(let y=y0;y<y1-.02;y+=3.6){const c=Math.min(x1,x+3.6),h=Math.min(y1,y+3.6),V=(X,H)=>{const q=face.point(X/face.length);return [q[0],H,q[1],n[0],0,n[1],...tileUV(tile,(X-x)/3.6,(H-y)/3.6),(1799*NT+tile+.5)/NT,.5,...tint.map(v=>v*k)];};
      quad(A,V(x,y),V(c,y),V(c,h),V(x,h));}};
  const low=q=>Math.min(...q.map(p=>gh(...p)));
  plain(side,0,side.length,low(tall)-.6,top,metal,TL.CPX);seams(side,.02,side.length-.02,low(tall)-.6,top,90);
  // 골목 쪽 화강석 턱
  facadeBand(A,side,0,1,low([side.point(0,1),side.point(1,1)])-.3,.75,1.05,.52,TL.STONE,[1.2,1.16,1.12]);
  // 낮은 콘크리트 덩어리 둘: 외곽선 안쪽과, 1.6m 물러난 서쪽 끝
  const west=[line(-16.8,1.6),line(-.02,1.6),line(-.02,8.8),line(-16.8,8.8)],body=[line(0),line(split),line(split,F.length),...P.slice(3)];
  const block=(Q,n,windows,door,roofY)=>{const face=streetFace(Q,S.n),w=face.length/n,mid=roofY-3.5,foot=roofY-7;
    walls(A,Q,{Y0:foot-3.5,FH:3.5,fmin:0,f1:3,seed:77,tint:pale,tile:c=>c.e.i===face.i||(Q===west&&c.e.n[0]*F.n[0]+c.e.n[1]*F.n[1]<-.9)?-1:TL.CONC});
    capParapet(A,Q,roofY,.12,TL.CONC,pale,TL.CONC);
    for(let k=0;k<n;k++){const u=k/n,v=(k+1)/n,g=gh(...face.point((k+.5)/n,.9));
      observatoryOpening(A,face,u,v,0,mid,3.5,TL.CONC,{left:k%2?.02:.22,right:w-(k%2?.22:.02),bottom:1.45,top:2.05,depth:.2,frame:.04,verticals:[.33,.67],glassTile:TL.DG,glassShade:.55,tint:pale});
      if(k%2===0)box(A,face.point(u+.01/face.length,.10),mid+1.25,.34,1.1,.42,face.angle,TL.CONC,pale.map(v=>v*.92));
      if(windows.includes(k)){const sill=Math.max(.12,Math.min(2.1,g+1.65-foot)),x=(w-1.2)/2;
        observatoryOpening(A,face,u,v,0,foot,3.5,TL.CONC,{left:x,right:x+1.2,bottom:sill,top:sill+1.25,depth:.24,frame:.045,verticals:[.17,.33,.5,.67,.83],glassTile:TL.DG,glassShade:.45,tint:pale});
        box(A,face.point((k+.5)/n,.12),foot+sill+1.25,1.5,.12,.34,face.angle,TL.CONC,pale.map(v=>v*.86));box(A,face.point(u+(x-.07)/face.length,.12),foot+sill-.35,.13,1.6,.34,face.angle,TL.CONC,pale.map(v=>v*.86));}
      else if(k===door)observatoryOpening(A,face,u,v,0,foot,3.5,TL.CONC,{left:.35,right:w-.55,bottom:Math.max(.02,Math.min(1.2,g-foot)),top:3.42,depth:1.1,frame:.02,glassTile:TL.DARK,glassShade:.3,tint:pale});
      else plain(face,u*face.length,v*face.length,foot,mid);
    }
    if(door!=null)for(const o of [.06,.32])box(A,face.point((door+1)/n+o/face.length,.14),foot-1,.15,roofY-foot+1,.15,face.angle,TL.CPX,[.86,.92,1.02]);
    plain(face,0,face.length,low(Q)-.6,foot);
    return foot;};
  const roofY=low(west)+6.9;block(body,7,[2,4,6],0,roofY+1.1);const foot=block(west,5,[1,3],null,roofY);
  // 서쪽 끝 벽: 큰 창과 작은 창 하나씩
  const end=streetFace(west,F.n.map(v=>-v)),g=gh(...end.point(.8,.8)),h=roofY-3.5-foot;
  plain(end,0,end.length,low(west)-.6,foot);plain(end,0,end.length,roofY-3.5,roofY);
  for(const [u,v,x,size,y] of [[0,.5,.85,.95,1.45],[.5,1,end.length/2-3.0,1.6,.95]])
    observatoryOpening(A,end,u,v,0,foot,h,TL.CONC,{left:x,right:x+size,bottom:Math.max(.1,g+y-foot),top:Math.max(.1,g+y-foot)+size*1.03,depth:.2,frame:.045,verticals:[],glassTile:TL.DG,glassShade:.6,tint:pale});
  // 지도 외곽선 밖이라 걷는 이가 뚫지 않게 따로 막는다
  b.bb[0]=Math.min(b.bb[0],...west.map(p=>p[0]));
  b.postAt=(x,z,pad=0)=>{const q=[x-west[0][0],z-west[0][1]],s=q[0]*S.right[0]+q[1]*S.right[1],t=q[0]*F.right[0]+q[1]*F.right[1];return s>-pad&&s<16.8+pad&&t>-pad&&t<7.2+pad;};
  const access=F.point(.73,1.35),entryY=Math.max(r.Y,gh(...access),window.Roads?.surfaceH?.(...access)||0)+.10;
  const canopyY=Math.max(r.Y+FH-.22,entryY+2.75);
  facadeBand(A,F,.50,.99,canopyY,.36,2.4,.90,TL.DARK,[1.20,1.20,1.20]);
  for(const t of [.51,.74,.96]){const q=F.point(t,.97),base=Math.min(entryY,gh(...q))-.16;
    box(A,q,base,.24,canopyY-base,.30,F.angle,TL.CPX);}
  box(A,F.point(.73,-.21),entryY,2.50,2.47,.16,F.angle,TL.GLC);
  for(const x of [-1.22,0,1.22])box(A,F.point(.73+x/F.length,-.11),entryY,.065,2.47,.06,F.angle,TL.DARK);
  sign(A,"139-1",F.point(.88,.04),F.n,top-1.52,1);
  return {top:top+.65,fl:nf,r};};

/* 142동 약학관5: 주황 벽돌과 꺾이는 현관 옆 파란 142동 판 */
SPEC["142"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=4.81,nf=5;
  const south=streetFace(P,[-.16,.99]),north=streetFace(P,[.16,-.99]);
  const r=slab(A,P,{nf,FH,seed:142,M,skip:e=>e.i===south.i||e.i===north.i,tile:c=>c.f<0?TL.OBX:(c.e.L<6?TL.OBX:TL.OB)});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.7,TL.OBX,W1,TL.WHITE);
  for(const gable of [south,north])for(let f=0;f<nf;f++){
    const bays=gable===south?6:3;
    for(let k=0;k<bays;k++){
      const w=gable.length/bays;
      observatoryOpening(A,gable,k/bays,(k+1)/bays,0,r.Y+f*FH,FH,TL.OBX,
        {left:w*.385,right:w*.615,bottom:1.06,top:3.42,depth:.25,frame:.071,verticals:[],horizontals:[.53,.82],glassTile:TL.DG,glassShade:.61});
    }
  }
  // Stone-faced edge separating the upper garden from the service lane.
  // The three surveyed turns follow the outside of the mapped road bend.
  const shoulder=[[207.5,589.2],[215.3,587.1],[222.1,585.5],[225.8,582.9],[233.7,570.7]];
  for(let k=1;k<shoulder.length;k++){
    const a=shoulder[k-1],b=shoulder[k],h=p=>gh(...p);
    slopingStrip(A,a,b,h(a)-.35,h(b)-.35,h(a)+.94,h(b)+.94,.43,TL.STONE,.69);
    slopingStrip(A,a,b,h(a)+.94,h(b)+.94,h(a)+1.07,h(b)+1.07,.51,TL.CONC,.79);
  }
  const face=streetFace(P,M.ay.map(n=>n*ls));
  CampusInscriptions.place(A,"142-entry",face.point(.62,.08),face.n,r.Y+FH-.24,1.70,.62);canopy(A,M,M.len*0.2,ls,r.Y+2.7,3,1.4,false);
  penthouse(A,M,0,0,YT+0.15,5,2.6,4,TL.OBX);
  return {top:YT+0.85,fl:nf,r};};
/* 141동 약학관4: 베이지 타일 3층 작은 동, 둥근 지붕 박공(흰 아치 테) */
SPEC["141"]=(A,b,P)=>{
  const M=frame(P),levels=4,FH=4.22,F=streetFace(P,[1,0]);
  // The east entrance is one storey higher than the opposite street. Anchor
  // the entrance floor to the parking court and let the basement meet the slope.
  const entranceGrade=gh(...F.point(.68,2.4))+.23;
  const west=streetFace(P,[-.98,.22]),north=streetFace(P,[-.13,-.99]);
  const r=slab(A,P,{nf:levels,FH,seed:141,Y:entranceGrade,M,skip:e=>west.front(e)||north.front(e),tile:c=>F.front(c.e)||c.f===0||c.e.L<8?TL.TILEX:TL.TILE});
  const top=r.Y+levels*FH,ceramic=[1.01,.83,.86],course=[.66,.75,.77];
  capParapet(A,P,top,.48,TL.TILEX,ceramic,TL.BEIGE);
  // 서쪽 끝(로드뷰 1213022467, 2026-08): 왼쪽은 가운데가 접혀 나온 크림색 돌판 탑에 층마다 회청 띠, 가운데는 물러난 계단실에 가는 가로창 셋과
  // 동 번호, 오른쪽은 분홍 타일에 하늘색 띠와 모퉁이 푸른 유리 기둥. 길에서 돌계단으로 올라 콘크리트 차양 밑 문으로 든다
  const WL=west.length,wx=(x,d=0)=>west.point(x/WL,d),G1=r.Y-FH,cream=[1.22,1.12,.90],grey=[.42,.52,.58],sky=[.52,.80,1.02],crest=top+1.6;
  const sheet=(p,q,y0,y1,tile,tint)=>{const dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);let n=[dz/len,-dx/len];if(n[0]*west.n[0]+n[1]*west.n[1]<0)n=n.map(v=>-v);const sh=.84+.16*Math.abs(n[0]);
    for(let x=0;x<len-.02;x+=3.6)for(let y=y0;y<y1-.02;y+=3.6){const c=Math.min(len,x+3.6),h=Math.min(y1,y+3.6),V=(X,H)=>[p[0]+dx*X/len,H,p[1]+dz*X/len,n[0],0,n[1],...tileUV(tile,(X-x)/3.6,(H-y)/3.6),(1799*NT+tile+.5)/NT,.5,...tint.map(v=>v*sh)];
      quad(A,V(x,y),V(c,y),V(c,h),V(x,h));}};
  const floorAt=(...xs)=>Math.min(...xs.map(([x,d])=>gh(...wx(x,d))))-.6,foldAt=WL*.425,stairX=WL*.66,pinkX=WL*.77;
  const tower=[[0,-.1],[foldAt,1.45],[stairX,.55]],low0=floorAt([0,0],[foldAt,1.5],[stairX,.6]),low1=floorAt([stairX,0],[WL,0]);
  for(let i=1;i<tower.length;i++){const p=wx(...tower[i-1]),q=wx(...tower[i]);sheet(p,q,low0,crest,TL.CPX,cream);
    for(let k=0;k<=levels;k++)bar(A,p,q,G1+k*FH+.12,.10,.52,TL.CPX,grey);}
  sheet(wx(0,-.1),wx(0,-3.2),top,crest,TL.CPX,cream);roof(A,[wx(0,-.1),wx(foldAt,1.45),wx(stairX,.55),wx(stairX,-3.2),wx(0,-3.2)],crest,TL.ROOF);
  bar(A,wx(stairX,.55),wx(stairX,-3.2),low0,.02,crest-low0,TL.CPX,cream);
  sheet(wx(stairX,-.9),wx(pinkX,-.9),low1,top+.5,TL.TILEX,ceramic);bar(A,wx(pinkX,-.95),wx(pinkX,.16),low1,.05,top+.5-low1,TL.TILEX,ceramic);
  sheet(wx(pinkX,.16),wx(WL,.16),low1,top+.5,TL.TILEX,ceramic);bar(A,wx(WL,.16),wx(WL,-.3),low1,.05,top+.5-low1,TL.TILEX,ceramic);
  for(let k=0;k<=levels;k++)for(const o of [0,.24])bar(A,wx(pinkX,.17),wx(WL,.17),G1+k*FH+.1+o,.04,.15,TL.CPX,sky);
  for(const k of [1.55,2.6,3.6]){const y=G1+k*FH;bar(A,wx(stairX+.06,-.86),wx(pinkX-.06,-.86),y,.06,.62,TL.DG,[.8,.86,.9]);bar(A,wx(stairX,-.80),wx(pinkX,-.80),y-.09,.16,.09,TL.CPX,[.8,.82,.84]);}
  sign(A,"141",wx((stairX+pinkX)/2,-.86),west.n,G1+2.12*FH,.62);
  // 모퉁이 유리 기둥과 그 밑 작은 창
  {const x0=WL-1.75,y0=G1+.42*FH,glass=[.62,.86,1.0];box(A,wx((x0+WL+.25)/2,-.35),y0,WL+.25-x0,top+.35-y0,1.5,west.angle,TL.GLASS,glass);box(A,wx((x0+WL+.25)/2,-.35),y0-.14,WL+.4-x0,.16,1.66,west.angle,TL.CPX,[.75,.8,.84]);
    for(let y=y0+1.4;y<top;y+=1.4)box(A,wx((x0+WL+.25)/2,-.35),y,WL+.30-x0,.06,1.55,west.angle,TL.CPX,[.8,.86,.9]);
    box(A,wx(WL-.75,.17),G1+.25,.55,1.05,.06,west.angle,TL.DG,[.6,.64,.68]);}
  // 문, 차양, 참과 돌계단, 쇠난간
  {const land0=stairX-1.1,land1=pinkX+.25,deck=G1+.02,out=1.95,plain=[1.22,1.22,1.2],foot=(x)=>gh(...wx(x,out*.6));
    box(A,wx((stairX+pinkX)/2,-.84),deck,pinkX-stairX-.35,2.35,.10,west.angle,TL.DG,[.66,.70,.74]);
    for(const o of [-.42,0,.42])box(A,wx((stairX+pinkX)/2+o*(pinkX-stairX),-.77),deck,.06,2.35,.06,west.angle,TL.CPX,[.72,.76,.8]);
    box(A,wx((stairX+pinkX)/2-.1,.45),deck+2.75,pinkX-stairX+1.5,.62,2.7,west.angle,TL.ROOF,[1.12,1.10,1.02]);
    box(A,wx((land0+land1)/2,out/2),floorAt([land0,out],[land1,out]),land1-land0,deck-floorAt([land0,out],[land1,out]),out,west.angle,TL.ROOF,plain);
    const n=Math.max(2,Math.min(16,Math.round((deck-foot(land1+2))/.165))),tread=.30,rise=(deck-foot(land1+n*tread))/n;
    for(let k=1;k<n;k++){const x=land1+(k-.5)*tread,g=gh(...wx(x,out))-.4;box(A,wx(x,out/2),g,tread+.01,deck-k*rise-g,out,west.angle,TL.STONE,[1.22,1.2,1.16]);}
    const post=(x,y)=>box(A,wx(x,out-.07),y,.045,1.0,.045,west.angle,TL.CPX,[.8,.84,.86]);
    for(let x=land0+.05;x<land1;x+=.36)post(x,deck);for(let k=1;k<n;k++)post(land1+(k-.5)*tread,deck-k*rise);
    for(const y of [.98,.12])bar(A,wx(land0,out-.07),wx(land1,out-.07),deck+y,.05,.05,TL.CPX,[.8,.84,.86]);bar(A,wx(land0+.03,.6),wx(land0+.03,out-.07),deck+.98,.05,.05,TL.CPX,[.8,.84,.86]);
    slopingStrip(A,wx(land1,out-.07),wx(land1+(n-1)*tread,out-.07),deck+.95,deck-(n-1)*rise+.95,deck+1.01,deck-(n-1)*rise+1.01,.05,TL.CPX,.84);
    window.ZoneNatsci.westSteps141=(x,z)=>{const q=[x-west.center[0],z-west.center[1]],u=west.u([x,z])*WL,d=q[0]*west.n[0]+q[1]*west.n[1];
      if(d<-.8||d>out||u<land0||u>land1+(n-1)*tread)return;return u<land1?deck:deck-rise*Math.min(n-1,Math.floor((u-land1)/tread)+1);};}
  for(let f=r.fmin;f<levels;f++)for(let k=0;k<5;k++){
    const y=r.Y+f*FH,w=north.length/5;
    if(k===0||k===2||k===4){
      facadeBand(A,north,k/5,(k+1)/5,y,FH,.25,-.10,TL.TILEX,ceramic);
    }else{
      observatoryOpening(A,north,k/5,(k+1)/5,-.18,y,FH,TL.TILEX,
        {left:.18,right:w-.18,bottom:.90,top:2.76,depth:.23,frame:.08,verticals:[.49],horizontals:[.76],glassTile:TL.DG,glassShade:.56});
    }
    facadeBand(A,north,k/5,(k+1)/5,y+.22,.17,.13,.075,TL.CPX,course);
  }
  // Short tile courses wrap both the main corner and the projecting east bay.
  for(let f=0;f<levels;f++)facadeBand(A,F,0,1,r.Y+f*FH+.19,.18,.12,.08,TL.CPX,course);
  // Form the rounded tiled bay around the long dark window in the middle of the front.
  const u=.52,w=F.length*.64,tt=[1.0,.80,.83];
  const corner=(t,side=0)=>F.point(u+(t-.5)*w/F.length,side+.38+1.08*Math.sin(Math.PI*t));
  const bay=Array.from({length:15},(_,k)=>corner(k/14));bay.push(F.point(u+w/(2*F.length),-.16),F.point(u-w/(2*F.length),-.16));
  const y1=r.Y+FH*.72,y2=r.Y+FH*2.97,glassLo=r.Y+FH*1.46,glassHi=r.Y+FH*2.02;
  // The curved band has four individual lights and substantial tiled walls
  // above and below them. Keep the glass sampling continuous around the bend.
  const windowVertex=(p,y,n,t,v)=>{
    const uv=tileUV(TL.DG,.38+t*.20,.38+v*.23);
    return [p[0],y,p[1],n[0],0,n[1],...uv,(1799*NT+TL.GLC+.5)/NT,.5,.59,.71,.68];
  };
  for(let i=0;i<14;i++){
    const a=bay[i],c=bay[i+1],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz),n=[-dz/L,dx/L];
    bar(A,a,c,y1,.22,glassLo-y1,TL.TILEX,tt);
    bar(A,a,c,y1+.20,.25,.15,TL.CPX,course);
    bar(A,a,c,glassHi,.22,y2-glassHi,TL.TILEX,tt);
    quad(A,windowVertex(a,glassLo,n,i/14,0),windowVertex(c,glassLo,n,(i+1)/14,0),
      windowVertex(c,glassHi,n,(i+1)/14,1),windowVertex(a,glassHi,n,i/14,1));
  }
  for(const t of [0,.18,.44,.70,1]){
    box(A,corner(t,.045),glassLo,.23,glassHi-glassLo,.13,F.angle,TL.TILEX,tt);
  }
  for(const t of [.19,.47,.76]){
    const q=F.point(u+(t-.5)*w/F.length,-.01);
    box(A,q,r.Y+FH*.15,w*.18,FH*.39,.11,F.angle,TL.GLC,tt);
  }
  box(A,F.point(.70,.06),r.Y,1.46,2.28,.16,F.angle,TL.GLC);
  for(const t of [.70-.79/F.length,.70+.79/F.length])box(A,F.point(t,.13),r.Y,.09,2.36,.17,F.angle,TL.BEIGE);
  box(A,F.point(.70,.24),r.Y+2.29,1.82,.14,.49,F.angle,TL.TILEX,tt);
  for(let k=0;k<3;k++)box(A,F.point(.70,.35+k*.31),r.Y-.145*(k+1),2.33,.145,.34,F.angle,TL.BEIGE);
  roof(A,bay,y2,TL.TILEX);
  // 동측 입면 정상에서는 타일 박공의 낮은 능선과 반원형 유리 채광창이 보인다.
  const yBase=top+.42,half=2.60,depth=1.65,height=1.54;
  const vertex=(x,y,z,tile,n)=>{
    const p=F.point(u+x/F.length,z),uv=tileUV(tile,.5+x/(2*half),.08+.84*y/height);
    return [p[0],yBase+y,p[1],n[0],n[1],n[2],...uv,(1799*NT+tile+.5)/NT,.5,...tt];
  };
  const front=[F.n[0],0,F.n[1]],back=[-F.n[0],0,-F.n[1]],frontDepth=.18;
  for(const [z,n] of [[frontDepth,front],[-depth,back]]){
    tri(A,vertex(-half,0,z,TL.TILEX,n),vertex(half,0,z,TL.TILEX,n),vertex(0,height,z,TL.TILEX,n));
  }
  for(const end of [-half,half]){
    const slope=new T.Vector3(Math.cos(F.angle)*Math.sign(end)*height/half,1,Math.sin(F.angle)*Math.sign(end)*height/half).normalize();
    const n=slope.toArray();
    quad(A,vertex(end,0,frontDepth,TL.BEIGE,n),vertex(end,0,-depth,TL.BEIGE,n),vertex(0,height,-depth,TL.BEIGE,n),vertex(0,height,frontDepth,TL.BEIGE,n));
  }
  const apex=vertex(0,.16,frontDepth+.018,TL.GLC,front);
  for(let i=0;i<16;i++){
    const arc=k=>vertex(.77*Math.cos(k*Math.PI/16),.16+.56*Math.sin(k*Math.PI/16),frontDepth+.018,TL.GLC,front);
    tri(A,apex,arc(i),arc(i+1));
  }
  // From the east court the stair climbs west to the upper north-side gallery.
  const run=6.75,width=1.94,count=22,low=.042,high=low+run/north.length;
  const ground=gh(...north.point(low,1.27)),deck=Math.max(ground+3.32,r.Y+.35),rise=deck-ground;
  for(let k=0;k<count;k++){
    const u=low+(high-low)*(k+.5)/count,q=north.point(u,1.27),floor=ground+rise*(k+1)/count;
    const base=Math.min(gh(...q)-.18,floor-.18);
    box(A,q,base,run/count+.015,floor-base,width,north.angle,TL.STONE);
  }
  for(const offset of [.26,2.28]){
    const a=north.point(low,offset),b=north.point(high,offset);
    slopingStrip(A,a,b,ground-.2,deck-.18,ground+.40,deck+.75,.19,TL.BEIGE);
  }
  const center=high+1.26/north.length,q=north.point(center,1.27);
  box(A,q,deck-.36,2.56,.36,2.26,north.angle,TL.BEIGE);
  box(A,north.point(center,2.30),deck,2.55,.88,.19,north.angle,TL.BEIGE);
  for(const u of [high+.04,center+.05]){
    const at=north.point(u,1.87),bottom=gh(...at)-.12;
    if(deck>bottom+.36)box(A,at,bottom,.30,deck-bottom-.32,.32,north.angle,TL.BEIGE);
  }
  // A separate outdoor stair leads off the lower south service road into the
  // narrow court between 139 and 141. Its endpoints clear both footprints.
  const foot=[237.8,716.25],head=[244.95,709.5],dx=head[0]-foot[0],dz=head[1]-foot[1];
  const length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length,angle=Math.atan2(dz,dx),span=2.56;
  const point=(t,off=0)=>[foot[0]+t*dx-off*uz,foot[1]+t*dz+off*ux];
  const southFootY=gh(...foot)+.06,southLandingY=gh(...head)+.10,treads=Math.max(6,Math.ceil((southLandingY-southFootY)/.17));
  for(let k=0;k<treads;k++){
    const t=(k+.5)/treads,q=point(t),h=southFootY+(southLandingY-southFootY)*(k+1)/treads,base=Math.min(h-.16,gh(...q)-.28);
    box(A,q,base,length/treads+.012,h-base,span,angle,TL.STONE);
  }
  for(const side of [-1,1])slopingStrip(A,point(0,side*span/2),point(1,side*span/2),southFootY-.26,southLandingY-.22,southFootY+.25,southLandingY+.48,.16,TL.BEIGE);
  window.ZoneNatsci.southSteps141=(x,z)=>{
    const along=(x-foot[0])*ux+(z-foot[1])*uz,cross=-(x-foot[0])*uz+(z-foot[1])*ux;
    if(along<0||along>length||Math.abs(cross)>span/2)return;
    return southFootY+(southLandingY-southFootY)*Math.min(treads,Math.floor(along/length*treads)+1)/treads;
  };
  window.ZoneNatsci.steps141=(x,z)=>{
    const u=north.u([x,z]),d=(x-north.center[0])*north.n[0]+(z-north.center[1])*north.n[1];
    if(d<.31||d>2.22||u<low||u>high+2.54/north.length)return;
    return u>=high?deck:ground+rise*Math.min(count,Math.floor((u-low)*north.length/run*count)+1)/count;
  };
  sign(A,"141",F.point(u,.09),F.n,top-.98,1.38,.88);
  return {top:yBase+height,fl:levels,r};};
/* 143동 신약개발연구센터. 길 쪽(로드뷰 1212805207, 2026-07): 1층은 연두빛 U형 유리 상자와 들인 현관 둘, 그 위 회색 석재 띠,
   위 네 층은 붉은 벽돌에 층 높이의 좁은 창과 넓은 창이 번갈아 서고 층마다 얇은 금속 띠가 지난다. 두 층짜리가 아닌 통유리 칸이 드문드문 섞인다.
   서쪽 둥근 모서리만 흰 세로 살과 유리다. 칸 3.3m, 층고 4.05m 는 사진 비례로 잰 값. 뒤뜰 쪽은 같은 벽돌로 추정. */
SPEC["143"]=(A,b,P)=>{
  const levels=6,FL=4.4,FU=4.05,entry=P.reduce((best,p)=>
    Math.hypot(p[0]-155,p[1]-420)<Math.hypot(best[0]-155,best[1]-420)?p:best);
  const court=streetFace(P,[-.75,-.66]),grade=gh(...court.point(.70,2)),base=grade+4.75,Y=base-2*FL,top=base+4*FU;
  A.approach=court.n;A.back=streetFace(P,[.75,.66]).n;
  // 서쪽 볼록한 모서리의 네 변
  const curved=e=>{const a=P[e.i],c=P[(e.i+1)%P.length];
    return (a[0]+c[0])*.5<161&&Math.min(a[1],c[1])<439&&Math.max(a[1],c[1])>420;};
  const r=slab(A,P,{nf:2,FH:FL,Y,seed:143,skip:e=>court.front(e)||e.i<2,tile:c=>c.k%4===2?TL.GLASS:TL.UGL});
  // 길 쪽 1층: u 는 북동 끝 0 에서 남서 모서리 1
  const L=court.length,low=Math.min(...[0,.25,.5,.75,1].map(u=>gh(...court.point(u,.5))))-.6,floor=grade+.42;
  const ugl=(u0,u1,off,head)=>{const w=(u1-u0)*L,n=Math.max(1,Math.round(w/3.6));
    for(let k=0;k<n;k++)facadeBand(A,court,u0+(u1-u0)*k/n,u0+(u1-u0)*(k+1)/n,low,head-low,.30,off-.15,TL.UGL,k%3===1?[.90,.96,.94]:W1);
    for(const u of [u0,u1])box(A,court.point(u+(u===u0?1:-1)*.04/L,off/2-1.1),low,.08,head-low,off+2.2,court.angle,TL.UGL);};
  ugl(0,.60,1.05,base-.42);facadeBand(A,court,0,.602,base-.42,.14,1.35,.45,TL.CPX,[.70,.76,.78]);
  ugl(.745,.806,.05,base-.70);ugl(.90,1,.05,base-.70);
  for(const [u0,u1,doors] of [[.60,.745,0],[.806,.90,1]]){
    const w=(u1-u0)*L,n=Math.max(2,Math.round(w/1.7));
    for(let k=0;k<n;k++)cell(A,court.point(u0+(u1-u0)*k/n,-2.2),court.point(u0+(u1-u0)*(k+1)/n,-2.2),court.n,floor,base-.7,floor,base-.7-floor,TL.DG,1430+k+doors*9,0,W1,.8);
    box(A,court.point((u0+u1)/2,-1.1),base-.80,w,.12,2.25,court.angle,TL.CPX,[.55,.56,.57]);
    if(doors)for(let k=0;k<=4;k++)box(A,court.point(u0+(u1-u0)*(.14+.72*k/4),-2.08),floor,.09,2.35,.10,court.angle,TL.BEIGE,[.86,.74,.50]);
    if(doors)box(A,court.point((u0+u1)/2,-2.08),floor+2.3,w*.74,.09,.10,court.angle,TL.BEIGE,[.86,.74,.50]);
  }
  facadeBand(A,court,.60,1,base-.72,.72,.55,.12,TL.STONE,[1.28,1.24,1.20]);
  // 현관 앞 낮은 단과 두 줄 난간, 남서 끝 계단
  const deck=court.point(.775,.35),dn=3.1;
  box(A,deck,low,.37*L,floor-low,2*dn-1.2,court.angle,TL.STONE,[1.2,1.19,1.17]);
  for(let i=0;i<3;i++)box(A,court.point(.93,dn-.02+i*.32),low,.07*L,floor-low-.14*(i+1),.34,court.angle,TL.STONE,[1.1,1.09,1.07]);
  for(const h of [.38,.66,.94])bar(A,court.point(.592,dn-.35),court.point(.885,dn-.35),floor+h,.05,.05,TL.CPX);
  for(let k=0;k<=8;k++)box(A,court.point(.592+.293*k/8,dn-.35),floor,.05,.96,.05,court.angle,TL.CPX);
  // 서쪽 모퉁이(로드뷰 1212805213, 2026-07): 1층은 벽 안으로 물러난 맑은 유리벽이고 모난 콘크리트 기둥이 위층을 받친다.
  // 북서쪽은 길에서 넓은 화강석 계단으로 오르고, 서쪽은 화단 뒤로 유리벽이 이어진다
  {const p0=P[0],p1=P[1],p2=P[2],inner=offsetPoly(P,-2.4),mid=[(p0[0]+p1[0])/2,(p0[1]+p1[1])/2],n1=outN(p0,p1,P),n2=outN(p1,p2,P);
    const out=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d],lerp=(a,c,t)=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],deckY=gh(...out(mid,n1,4.4))+1.6,head=base-.34;
    const i0=out(p0,n1,-2.4),i1=inner[1],i2=out(p2,n2,-2.4),L1=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),L2=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]),a1=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),a2=Math.atan2(p2[1]-p1[1],p2[0]-p1[0]);
    for(const [a,c,n,id] of [[i0,i1,n1,1460],[i1,i2,n2,1470]]){const L=Math.hypot(c[0]-a[0],c[1]-a[1]),m=Math.max(2,Math.round(L/2.7));
      for(let k=0;k<m;k++)cell(A,lerp(a,c,k/m),lerp(a,c,(k+1)/m),n,deckY,head,deckY,head-deckY,TL.GLASS,id+k,0,W1,.72);}
    roof(A,[p0,p1,p2,i2,i1,i0],deckY,TL.ROOF,[1.25,1.24,1.22]);
    // 물러난 자리의 천장과 끝막이
    for(const [a,c,ang,n,L] of [[p0,p1,a1,n1,L1],[p1,p2,a2,n2,L2]])box(A,out(lerp(a,c,.5),n,-1.2),head,L+1.2,.16,2.5,ang,TL.CPX,[.62,.64,.66]);
    box(A,out(p2,n2,-1.2),low,.3,head-low,2.5,a2,TL.ROOF,[1.2,1.2,1.18]);
    for(const [a,c,ang,n,ts] of [[p0,p1,a1,n1,[.10,.5,.86]],[p1,p2,a2,n2,[.10,.36,.62,.88]]])for(const t of ts){const q=out(lerp(a,c,t),n,-.34),g=Math.min(deckY,gh(...q))-.5;box(A,q,g,.5,head-g,.5,ang,TL.ROOF,[1.12,1.13,1.12]);}
    // 서쪽 밑벽과 계단 북쪽 옆은 콘크리트
    box(A,out(lerp(p0,p1,.004),n1,1.0),low-.6,.2,deckY-low+.55,2.2,a1,TL.ROOF,[1.2,1.2,1.18]);
    box(A,out(lerp(p1,p2,.5),n2,.02),low-.6,L2+.1,deckY-low+.6,.24,a2,TL.ROOF,[1.2,1.2,1.18]);
    const rise=.155,tread=.34,m=Math.max(1,Math.round((deckY-gh(...out(mid,n1,4.2)))/rise)),W=L1+.05;
    for(let k=0;k<m;k++){const top=deckY-.015-k*rise,d=.02+(k+.5)*tread,g=Math.min(...[0,1].map(t=>gh(...out(lerp(p0,p1,t),n1,d))))-.4;
      if(top>g)box(A,out(mid,n1,d),g,W,top-g,tread+.01,a1,TL.ROOF,(k%2?[1.30,1.29,1.27]:[1.22,1.21,1.19]));}
    window.ZoneNatsci.steps143=(x,z)=>{const u=((x-p0[0])*(p1[0]-p0[0])+(z-p0[1])*(p1[1]-p0[1]))/L1,d=(x-p0[0])*n1[0]+(z-p0[1])*n1[1];
      if(u<.3||u>L1-.3||d<-2.3||d>m*tread)return;return deckY-(d<0?0:rise*Math.min(m,Math.floor(d/tread)+1));};}
  // 위 네 층
  const big=new Set(["2:5","3:8","5:8","4:3"]);
  walls(A,P,{Y0:base-2*FU,FH:FU,f0:()=>2,f1:levels,seed:144,bay:3.3,
    tile:c=>curved(c.e)?TL.GLC:c.e.L<3.2?TL.RBX:court.front(c.e)&&big.has(c.f+":"+c.k)?TL.GLC:TL.PHB});
  capEave(A,P,top,.45,.42);ring(A,P,.18,base-.10,base+.10,base+.10,TL.CPX,W1,.10);
  for(let i=0;i<P.length;i++){
    if(!curved({i}))continue;
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(len<2)continue;
    const at=(t,off)=>[a[0]+(c[0]-a[0])*t+n[0]*off,a[1]+(c[1]-a[1])*t+n[1]*off];
    const angle=Math.atan2(c[1]-a[1],c[0]-a[0]),count=Math.max(2,Math.round(len/1.25));
    for(let k=0;k<count;k++)for(let f=0;f<4;f++)box(A,at((k+.5)/count,.34),base+f*FU+.2,.13,FU-.3,.62,angle,TL.CPX,[.93,.97,1.02]);
    for(let f=0;f<=4;f++)bar(A,at(0,.20),at(1,.20),base+f*FU-.08,.62,.20,TL.CPX,[.80,.85,.88]);
  }
  // The bridge leaves the bend of 143 and meets the 20/21 junction. Keep the
  // courtyard open beneath the deck; the aerial and street pictures show its roof and sides.
  const landing=[136.9,407.6],dx=landing[0]-entry[0],dz=landing[1]-entry[1],LB=Math.hypot(dx,dz),nx=-dz/LB,nz=dx/LB;
  const bridge=(t,d)=>[entry[0]+dx*t+nx*d,entry[1]+dz*t+nz*d],deckY=base+.05,ceiling=deckY+3.1;
  for(const off of [-1.35,1.35]){
    bar(A,bridge(0,off),bridge(1,off),deckY,.13,2.96,TL.GLC,[.79,.86,.85]);
    for(let k=0;k<=8;k++)box(A,bridge(k/8,off),deckY,.09,2.97,.12,Math.atan2(dz,dx),TL.WHITE);
    bar(A,bridge(0,off),bridge(1,off),deckY+.89,.14,.12,TL.WHITE);
  }
  bar(A,entry,landing,deckY-.32,2.92,.35,TL.WHITE);bar(A,entry,landing,ceiling-.10,2.95,.19,TL.CPX);
  sign(A,"143",court.point(.03,1.06),court.n,base-1.75,1.1);
  return {top:top+.50,fl:levels,r};
};


};
window.dispatchEvent(new Event("gwanak:science-exteriors"));
