"use strict";
/* Street-facing science and pharmacy elevations. Loaded with the first idle campus assets. */
window.ScienceStreetExteriors=function({
  SPEC,TL,W1,T,NT,gh,frame,lowSide,streetFace,slab,walls,box,bar,sign,
  canopy,steps,ring,roof,capEave,capParapet,rail,penthouse,acUnits,columns,blockPoly,facadeBand,
  groundRange,normRaw,offsetPoly,outN,cell,clamp,tileUV,quad,tri,dome,drum,observatoryOpening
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
  const glass=opt.glassAt!=null?opt.glassAt*M.len:M.len*.28;
  const pilotEnd=id==="27"?streetFace(P,[-.41,.91]):null;
  const tile=c=>{
    const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>.80;
    if(end)return TL.BRX;
    if(crossing&&c.f===0&&main.u(c.md)<2/bayCount)return -1;
    if(crossing&&c.f===1&&main.front(c.e))return -1;
    if(id==="27"&&c.f===1&&pilotEnd.u(c.md)>.98&&Math.abs(c.s)>M.len*.28)return TL.WHITE;
    if(opt.glassAt!==false&&c.side===ls&&Math.abs(c.s-glass)<3.45)return TL.DG;
    if(c.f<0)return opt.base||TL.STONEW;
    if(c.f===0&&opt.ground)return opt.ground;
    return TL.BR;
  };
  const r=slab(A,P,{nf,FH,seed:Number(id),M,tile}),top=r.YT;
  capEave(A,P,top,.87,.48);roofGuard(A,P,top+.47);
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
  if(id==="24"){
    const u=main.u(M.at(glass,ls*M.wid/2)),w=main.length*.074;
    for(let f=1;f<3;f++){
      const bays=Math.round(main.length/3.8),base=r.Y+f*FH;
      for(let k=0;k<bays;k++){
        if(Math.abs((k+.5)/bays-u)*main.length<w*.52)continue;
        box(A,main.point((k+.035)/bays,.31),base+.24,.18,FH-.26,.63,main.angle,TL.WHITE);
      }
      facadeBand(A,main,0,1,base-.08,.36,.59,.19,TL.WHITE);
    }
    for(let f=0;f<nf;f++){
      const y=r.Y+f*FH;
      box(A,main.point(u,.12),y,w,FH,.24,main.angle,TL.DG);
      for(const dx of [-.49,0,.49])box(A,main.point(u+dx*w/main.length,.27),y,.085,FH,.10,main.angle,TL.CPX);
      box(A,main.point(u,.27),y+1.82,w,.082,.10,main.angle,TL.CPX);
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
SPEC["24"]=natsci70("24",4,{glassAt:-0.3});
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
    if(west(c.e))return c.f===4?(entryBay(c.e)?TL.DG:TL.SLIT):TL.WHITE;
    if(!F.front(c.e))return c.e.L<11?TL.WHITE:TL.SLIT;
    const u=F.u(c.md);
    if(u<0.45)return TL.SLIT;
    if((c.f===4&&u<0.96)||(c.f<4&&u<0.80))return TL.DG;
    return TL.WHITE;
  };
  walls(A,P,{Y0:y,FH,f0:()=>2,f1:nf,tile:facade,seed:283,bay:1.66});
  observatoryOpening(A,road,0,1,0,upper,2*FH,TL.WHITE,
    {left:road.length*.57,right:road.length*.80,bottom:.01,top:1.62*FH,depth:.6,frame:.21,
      verticals:[.33,.67],horizontals:[.54],glassTile:TL.DG,glassShade:.58});
  observatoryOpening(A,road,0,1,0,y+4*FH,FH,TL.WHITE,
    {left:.12,right:road.length-.12,bottom:.25,top:FH-.37,depth:.24,frame:.13,
      verticals:Array.from({length:23},(_,k)=>(k+1)/24),horizontals:[.34],glassTile:TL.DG,glassShade:.56});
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
    const material=f===4?TL.DARK:TL.CPX;
    facadeBand(A,road,0,1,y+f*FH-.16,f===4?.30:.065,.22,.07,material);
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
  sign(A,"28",road.point(0.93,0.02),road.n,upper+1.3,1.0);
  return {top:top+2.15+radius,fl:nf,r};
};
/* 21동 약학관1: 회색 벽돌 판 + 흰 콘크리트 격자 5층, 입구 흰 캐노피 상자, 위 흰 처마 */
SPEC["21"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=5;
  const street=streetFace(P,[.93,.38]);
  const tile=c=>{const end=Math.abs(c.e.n[0]*M.ax[0]+c.e.n[1]*M.ax[1])>.7;
    if(end)return TL.GRX;
    if(street.front(c.e)&&c.f>=0)return -1;
    return c.f<0?TL.STONE:TL.GR;
  };
  const r=slab(A,P,{nf,FH,seed:21,M,tile});const YT=r.Y+nf*FH;capEave(A,P,YT,0.9,0.8);
  const bays=Math.round(street.length/6.05);
  for(let f=0;f<nf;f++){
    const base=r.Y+f*FH;
    for(let k=0;k<bays;k++){
      const width=street.length/bays;
      observatoryOpening(A,street,k/bays,(k+1)/bays,-.27,base,FH,TL.GRX,
        {left:width*.20,right:width*.82,bottom:.78,top:2.76,depth:.48,frame:.08,verticals:[.5],horizontals:[.76],glassTile:TL.DG,glassShade:.60});
    }
    facadeBand(A,street,0,1,base-.04,.56,.72,.025,TL.WHITE);
    if(f===1||f===2){
      for(const h of [.56,.98])facadeBand(A,street,0,1,base+h,.037,.06,.32,TL.CPX);
      for(let k=0;k<bays*2;k++)box(A,street.point((k+.5)/(bays*2),.32),base+.25,.045,.75,.05,street.angle,TL.CPX);
    }
  }
  for(let k=0;k<=bays;k++)box(A,street.point(k/bays,.075),r.Y,.37,nf*FH,.49,street.angle,TL.WHITE);
  const sD=M.len*0.3;canopy(A,M,sD,ls,r.Y+3.3,8,3.2,false);box(A,M.at(sD,ls*(M.wid/2+1.6)),r.Y+3.65,8,1.1,3.2,M.ry,TL.WHITE);steps(A,M,sD,ls,6,r.Y,4);
  for(const ds of [-4.2,4.2])box(A,M.at(sD+ds,ls*(M.wid/2+1.4)),gh(...M.at(sD+ds,ls*(M.wid/2+1.4)))-0.2,0.35,1.1,2.8,M.ry,TL.WHITE);
  sign(A,"21",M.at(sD,ls*(M.wid/2+3.25)),[M.ay[0]*ls,M.ay[1]*ls],r.Y+3.95,0.75);
  penthouse(A,M,-M.len*0.3,0,YT+0.25,6,3,5);
  return {top:YT+0.8,fl:nf,r};};
/* 29동 약학관2: 베이지 타일 3층 긴 동, 가운데 4층 탑(큰 격자창), 가운데 유리문 입구 */
SPEC["29"]=(A,b,P)=>{const M=frame(P);const ls=lowSide(M);const FH=3.6,nf=3;
  const walk=streetFace(P,[-.98,.19]);
  const tile=c=>{if(c.f===0&&c.side===ls&&Math.abs(c.s)<3)return TL.GLASS;return c.f<0?TL.TILEX:TL.TILE;};
  const r=slab(A,P,{nf,FH,seed:29,M,tile});const YT=r.Y+nf*FH;capParapet(A,P,YT,0.6,TL.TILEX,W1,TL.BEIGE);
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
  const TP=blockPoly(M,0,11,ls,0.6,M.wid-0.6);walls(A,TP,{Y0:r.Y,FH,fmin:0,f0:()=>nf,f1:nf+1,tile:c=>(c.e.L>8&&c.k%3===1)?TL.GLC:TL.TILEX,seed:291},null);
  capParapet(A,TP,YT+FH,0.5,TL.TILEX,W1,TL.BEIGE);
  // The campus elevation shows a square, bronze-framed clerestory at the
  // top of the masonry tower, separated from the ground-floor entrance.
  const glazing=3.32,base=YT+.06,center=ls*(M.wid/2+.69);
  box(A,M.at(0,center),base,glazing,3.00,.10,M.ry,TL.DG,W1,true);
  for(const x of [-glazing/2,-glazing/6,glazing/6,glazing/2])
    box(A,M.at(x,center+ls*.09),base,.073,3.00,.095,M.ry,TL.DARK,[.69,.50,.36]);
  for(const dy of [0,1.00,2.00,2.95])
    box(A,M.at(0,center+ls*.10),base+dy,glazing,.063,.11,M.ry,TL.DARK,[.69,.50,.36]);
  canopy(A,M,0,ls,r.Y+3.0,6,1.8,false);steps(A,M,0,ls,6,r.Y,3);
  sign(A,"29",M.at(0,ls*(M.wid/2+0.65)),[M.ay[0]*ls,M.ay[1]*ls],YT+FH-1.4,1.1);
  return {top:YT+FH+0.65,fl:nf,r};};
/* 139-1동 기초과학공동기기원: 밝은 회색 금속 패널 3층 상자, 한쪽 끝 유리 로비와 짙은 처마, 옥상 안테나 */
SPEC["139-1"]=(A,b,P)=>{
  const F=streetFace(P,[.87,.48]),M=frame(P),FH=5.18,nf=2;
  A.approach=F.n;
  const r=slab(A,P,{nf,FH,seed:1391,M,skip:e=>F.front(e),tile:c=>{
    if(c.f<0)return TL.CPX;
    if(F.front(c.e)&&c.f===0)return TL.GLASS;
    return c.f===1&&c.k%3!==2?TL.CPW:TL.CPX;
  }});
  const top=r.Y+nf*FH;capParapet(A,P,top,.5,TL.CPX,W1,TL.CPX);
  const cuts=[0,.145,.285,.39,.50,.605,.710,.815,.915,1],widths=[.89,1.02,.63,.49,.90,.51,1,.52,.60];
  for(let f=0;f<2;f++)for(let k=0;k<cuts.length-1;k++){
    const u=cuts[k],v=cuts[k+1],width=(v-u)*F.length;
    if(f===0&&u>=.50){
      facadeBand(A,F,u,v,r.Y,FH,.16,-.37,TL.GLC);
      continue;
    }
    const aperture=widths[k]*(f===0?.63:1),base=f===0?FH*.60:FH*(k%3===0?.50:.45);
    observatoryOpening(A,F,u,v,0,r.Y+f*FH,FH,TL.CPX,
      {left:(width-aperture)/2,right:(width+aperture)/2,bottom:base,top:base+aperture,depth:.22,frame:.048,verticals:[],horizontals:k%3===1?[.57]:[],glassTile:TL.DG,glassShade:.43});
  }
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
  const fold=[[0,-.12],[.15,.53],[.37,.62],[.52,-.22],[1,-.22]];
  for(let j=1;j<fold.length;j++){
    const a=west.point(...fold[j-1]),b=west.point(...fold[j]),thin=[a,b,[b[0]-.20*west.n[0],b[1]-.20*west.n[1]],[a[0]-.20*west.n[0],a[1]-.20*west.n[1]]];
    walls(A,thin,{Y0:r.Y,FH,fmin:r.fmin,f1:levels,seed:1411+j,bay:2.82,tint:ceramic,
      skip:e=>e.n[0]*west.n[0]+e.n[1]*west.n[1]<.68,
      tile:c=>c.f===Math.floor((gh(...c.md)-r.Y)/FH)&&j===4?TL.GLC:c.f>0&&j===1?TL.TILE:TL.TILEX});
    for(let f=0;f<levels;f++)bar(A,a,b,r.Y+f*FH+.22,.13,.17,TL.CPX,course);
  }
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
/* 143동. 캠퍼스맵 안뜰 사진과 연구센터 반대편 사진에서 두 개 층 높이의 유리 기단,
   그 위로 꺾이는 황갈색 수직 차양과 유리 연결통로를 확인했다. 크기·칸 간격은 추정.
   https://map.snu.ac.kr/web/facility_detail.action?inst_seq=166&convinType=Y */
SPEC["143"]=(A,b,P)=>{
  const levels=6,FH=4.30,Y=groundRange(P)[0]+.12,entry=P.reduce((best,p)=>
    Math.hypot(p[0]-155,p[1]-420)<Math.hypot(best[0]-155,best[1]-420)?p:best);
  const court=streetFace(P,[-.75,-.66]),base=Y+2*FH,top=Y+levels*FH;
  A.approach=court.n;A.back=streetFace(P,[.75,.66]).n;
  // The street passes the outside of the convex western corner. The two
  // open portico levels sit behind individual piers and flat soffits.
  const covered=e=>{const a=P[e.i],c=P[(e.i+1)%P.length];
    return (a[0]+c[0])*.5<161&&Math.min(a[1],c[1])<439&&Math.max(a[1],c[1])>420;};
  const r=slab(A,P,{nf:2,FH,Y,seed:143,skip:covered,tile:c=>c.e.L<5?TL.CPX:TL.GLASS});
  for(let i=0;i<P.length;i++){
    if(!covered({i}))continue;
    const a=P[i],c=P[(i+1)%P.length],len=Math.hypot(c[0]-a[0],c[1]-a[1]),n=outN(a,c,P);
    const at=(t,d)=>[a[0]+(c[0]-a[0])*t+n[0]*d,a[1]+(c[1]-a[1])*t+n[1]*d],count=Math.max(2,Math.round(len/5.0)),ang=Math.atan2(c[1]-a[1],c[0]-a[0]);
    for(let floor=0;floor<2;floor++){
      const y=Y+floor*FH;
      for(let k=0;k<count;k++)cell(A,at(k/count,-1.12),at((k+1)/count,-1.12),n,y,y+FH,y,FH,TL.DG,143+k+floor*8,floor,[.63,.67,.65],.89);
      bar(A,at(0,-.42),at(1,-.42),y+FH-.41,2.56,.38,TL.CPX,[.86,.84,.80]);
      for(let k=0;k<count;k++)box(A,at(k/count,.13),y,.57,FH,.73,ang,TL.CPX,[.85,.81,.76]);
    }
    const bed=at(.51,1.24),soil=gh(...bed)+.05;
    box(A,bed,soil-.10,len*.83,.54,1.38,ang,TL.STONE);
    box(A,at(.51,1.23),soil+.40,len*.81,.37,1.26,ang,TL.WHITE,[.17,.31,.14]);
  }
  const upper=offsetPoly(P,.48);
  walls(A,upper,{Y0:Y,FH,f0:()=>2,f1:levels,seed:144,bay:3.1,
    tile:c=>c.e.L<4.5?TL.FINW:TL.GLC});
  capEave(A,upper,top,.18,.50);ring(A,upper,.22,base-.27,base+.13,base+.13,TL.CPX,W1,.10);
  for(let i=0;i<upper.length;i++){
    const a=upper[i],c=upper[(i+1)%upper.length],n=outN(a,c,upper),len=Math.hypot(c[0]-a[0],c[1]-a[1]);
    if(len<4.3)continue;
    const facingCourt=n[0]*court.n[0]+n[1]*court.n[1]>.18,
      at=(t,off)=>[a[0]+(c[0]-a[0])*t+n[0]*off,a[1]+(c[1]-a[1])*t+n[1]*off];
    const angle=Math.atan2(c[1]-a[1],c[0]-a[0]),count=Math.max(2,Math.round(len/(facingCourt?1.05:.89)));
    for(let k=0;k<count;k++){
      const bold=k%4===0;
      box(A,at((k+.5)/count,.24),base+.08,bold?.17:.105,top-base-.13,bold?.54:.36,angle,
        TL.WHITE,facingCourt?[.68,.43,.25]:[.64,.34,.23]);
    }
    for(let f=2;f<levels;f++)bar(A,at(0,.17),at(1,.17),Y+f*FH+.09,.54,.21,TL.CPX,[.85,.80,.75]);
    if(facingCourt)for(let k=1;k<count;k+=5)box(A,at(k/count,-.66),Y,.55,2*FH,.58,angle,TL.CPX);
  }
  // The bridge leaves the bend of 143 and meets the 20/21 junction. Keep the
  // courtyard open beneath the deck; the aerial and street pictures show its roof and sides.
  const landing=[136.9,407.6],dx=landing[0]-entry[0],dz=landing[1]-entry[1],L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L;
  const bridge=(t,d)=>[entry[0]+dx*t+nx*d,entry[1]+dz*t+nz*d],deck=Y+FH+.42,ceiling=deck+3.1;
  for(const off of [-1.35,1.35]){
    bar(A,bridge(0,off),bridge(1,off),deck,.13,2.96,TL.GLC,[.79,.86,.85]);
    for(let k=0;k<=8;k++)box(A,bridge(k/8,off),deck,.09,2.97,.12,Math.atan2(dz,dx),TL.WHITE);
    bar(A,bridge(0,off),bridge(1,off),deck+.89,.14,.12,TL.WHITE);
  }
  bar(A,entry,landing,deck-.32,2.92,.35,TL.WHITE);bar(A,entry,landing,ceiling-.10,2.95,.19,TL.CPX);
  sign(A,"143",court.point(.87,.83),court.n,base-.95,1.1);
  return {top:top+.50,fl:levels,r};
};


};
window.dispatchEvent(new Event("gwanak:science-exteriors"));
