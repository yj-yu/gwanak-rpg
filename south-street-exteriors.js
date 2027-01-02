"use strict";
/* Public street and campus photographs are indexed in the field review by building. */
window.SouthStreetExteriors=function({SPEC,TL,TR,GLASS_START,gh,boxT,quad,tri,trimUV,offsetRaw,longestEdge,edgeFacing,outN,streetFacade,policyWindows,inset,flat,ring,walls,cylinder,facadeLettering,surveyPaving,facilityFrame,facilityFace,boxF,API,letterFace,hipRoof,surveyEdge,tileUV,BAYM,FLM,G,T,clamp,activeBuilding}){
function* mediaLectureHall(F,Tm,P,base,S){
  const main=[[28.1,-136.3],[43.3,-132.4],[61.7,-199.5],[45.6,-203.6]];
  const fan=[[48,-150.3],[57.5,-135.1],[65.8,-140.2],[73.3,-149.4],[76.9,-160.4],[76.4,-172],[75.1,-176.2],[53.9,-169.6]];
  const fh=S.fh,hi=base+S.fl*fh;
  let count=0;
  for(let i=0;i<main.length;i++){
    yield;
    const a=main[i],c=main[(i+1)%main.length],n=outN(a,c,main),side=streetFacade(F,Tm,a,c,n);
    const w=side.w,long=w>25,bays=long?Math.round(w/5.4):3;
    for(let f=0;f<S.fl;f++){
      const y=base+f*fh,depth=f?.72:.38;
      side.panel(0,w,y,fh,-depth,TL.GCL,bays*2);
      side.slab(0,w,-depth,.08,y-.12,.20,TR.W);
      for(let j=0;j<=bays;j++){
        const u=w*j/bays,half=f?.15:.23;
        side.slab(Math.max(0,u-half),Math.min(w,u+half),-depth,.09,y,fh,TR.W);
      }
      if(!long)side.slab(0,w,-depth,.18,y+fh-.31,.31,TR.LG);
      count+=bays;
    }
  }
  flat(Tm,main,hi,TR.RG);ring(Tm,main,.10,hi-.12,hi+.42,TR.LG,hi+.12);
  yield;
  // 둥근 짙은 회색 동(1213022712, 1213022735, 2026-08). 아래까지 같은 금속판이 내려오고, 앞마당 쪽 북동 모서리만
  // 안으로 깊게 들어가 흰 원기둥 둘(밑동 청록)이 윗부분을 받친다. 안쪽 벽은 어두운 유리 현관이다.
  const court=gh(78,-159),under=court+10.1,fanTop=Math.max(court+16.4,base+4.38*fh),low=Math.min(base,court)-.6;
  const porch=[[76.7,-163],[67.2,-162.6],[68.7,-174.2]],lower=[...fan.slice(0,5),...porch,fan[7]];
  for(let i=0;i<lower.length;i++){
    const a=lower[i],c=lower[(i+1)%lower.length],n=outN(a,c,lower),s=streetFacade(F,Tm,a,c,n),w=s.w,door=i===6;
    s.panel(0,w,low,under-low,0,door?GLASS_START+2:TL.DGRb,Math.max(1,Math.round(w/(door?1.9:3.8))));
    if(door){for(let u=0;u<=w;u+=w/6)s.slab(u-.04,u+.04,0,.1,court,10,TR.LG);for(const y of [2.4,5,7.6])s.slab(0,w,0,.09,court+y,.07,TR.LG);}
    else if(i>1&&i<4)for(const t of [.3,.7]){const u=w*t;s.panel(u-.6,u+.6,court+5.6,2,.04,GLASS_START+2);s.slab(u-.66,u+.66,0,.09,court+5.52,.08,TR.W);}
    count++;
  }
  for(const [x,z] of [[74.5,-165.9],[72.8,-173.3]]){
    const foot=gh(x,z)-.2,N=16;
    for(const [y0,y1,r,tone] of [[foot,court+.95,.49,TR.TE],[court+.95,under,.47,TR.W]])for(let j=0;j<N;j++){
      const v=(k,y)=>{const t=k/N*Math.PI*2;return [x+Math.cos(t)*r,y,z+Math.sin(t)*r,Math.cos(t),0,Math.sin(t),...trimUV(tone,.5,.5),.96];};
      quad(Tm,v(j,y0),v(j+1,y0),v(j+1,y1),v(j,y1));
    }
  }
  for(let i=0;i<fan.length;i++){
    const a=fan[i],c=fan[(i+1)%fan.length],n=outN(a,c,fan),s=streetFacade(F,Tm,a,c,n);
    s.panel(0,s.w,under,fanTop-under,0,TL.DGRb,Math.max(1,Math.round(s.w/3.8)));
    // 띄엄띄엄 난 흰 테두리 네모 창
    if(i>0&&i<6)for(const t of s.w>9?[.28,.72]:[.5]){const u=s.w*t,y=under+(fanTop-under)*.34;s.panel(u-.55,u+.55,y,1.75,.04,GLASS_START+2);s.slab(u-.62,u+.62,0,.09,y-.09,.09,TR.W);}
    count++;
  }
  flat(Tm,fan,under-.035,TR.DG,.6,[],true);flat(Tm,fan,fanTop,TR.RF);
  ring(Tm,fan,.10,fanTop-.18,fanTop+.19,TR.LG,fanTop+.04);
  return {top:hi+.42,count};
}
// Hoam's hotel, guest house and official residence have different elevations at
// their two ends. Use the street grade at each entry, with a continuous roof.
// 호암교수회관(로드뷰 2026-07: 1212805722, 1212805728, 1212805734). 짙은 적갈색 벽돌 두 층에 흰 콘크리트 인방, 위에 물러난 한 층이 더 있다.
// 땅이 남쪽으로 높아져 남쪽 끝에서는 아래층이 묻힌다. 서쪽 어귀는 화강석 계단 위 청동 기둥과 넓은 철판 차양, 그 위로 세모 지붕 유리 홀이 솟는다.
function* facultyHouse(F,Tm,P,ground,S){
  const brick=TL.FAMILY_END,fh=4.35,front=edgeFacing(P,[-1,-.05]),mid=[(front.a[0]+front.c[0])/2,(front.a[1]+front.c[1])/2];
  const base=gh(mid[0]+front.n[0]*3.2,mid[1]+front.n[1]*3.2)+1.35;
  const attic=inset(P,4.4);let count=0;
  const storeys=[[P,base,fh],[P,base+fh,fh]];if(attic)storeys.push([attic,base+2*fh,3.3]);
  let hi=base;
  for(const [f,[outline,y,h]] of storeys.entries()){
    yield;
    for(let i=0;i<outline.length;i++){
      const a=outline[i],c=outline[(i+1)%outline.length],n=outN(a,c,outline),s=streetFacade(F,Tm,a,c,n),w=s.w;
      const entry=f<2&&segDistance(...mid,a,c)<.4;
      if(f===0)s.panel(0,w,Math.min(gh(...a),gh(...c),ground)-.5,y-Math.min(gh(...a),gh(...c),ground)+.5,entry?-3.7:0,entry?TL.STNb:brick,Math.max(1,Math.round(w/3.6)));
      if(entry){entrance(s,w,y,h,f);continue;}
      const buried=f===0&&gh(...s.at(w*.5,1))>y+.9,bays=w<4.2||buried?0:Math.max(1,Math.round(w/6.3)),width=f===2?.38:.62;
      if(!bays)s.panel(0,w,y,h,0,brick);
      else policyWindows(F,Tm,s,n,0,w,y,h,bays,brick,{width,sill:f===2?1.15:.80,head:f===2?2.35:2.95,glass:GLASS_START+2,verticals:f===2?[.5]:[.34,.67],horizontals:[],depth:.30});
      // 이름은 어귀 남쪽 벽 위에 낱글자로 붙었다
      if(f===1&&segDistance(686.4,-642.8,a,c)<1)facadeLettering(F,"125",s.at(w*.5,.04),n,y+h+.05);
      // 창 위를 가로지르는 흰 콘크리트 인방
      for(let j=0;j<bays;j++){const m=w*(j+.5)/bays,d=w/bays*width/2+.32;s.slab(m-d,m+d,-.05,.13,y+(f===2?2.35:2.95),.24,TR.W);}
      count+=bays;
    }
    hi=y+h;if(f===0)continue;const rim=.85;
    for(const [a,c] of streetEdges(outline)){
      const n=outN(a,c,outline),s=streetFacade(F,Tm,a,c,n);s.panel(0,s.w,hi,rim,0,brick,Math.max(1,Math.round(s.w/3.6)));
    }
    flat(Tm,outline,hi+.08,TR.RF);ring(Tm,outline,.09,hi+rim-.06,hi+rim+.10,TR.LG,hi+rim-.02);hi+=rim;
  }
  // 아래 층 어귀: 벽이 3.7m 물러난 화강석 계단과 청동 기둥. 위 층은 유리 홀
  function entrance(s,w,y,h,f){
    const m=w*.5,half=Math.min(w*.5,6.6),side=[s.at(1)[0]-s.at(0)[0],s.at(1)[1]-s.at(0)[1]];
    if(f===0){
      const deep=-3.7,street=gh(...s.at(m,.6))+.05,steps=9;
      s.panel(0,w,y,h,deep,GLASS_START+2,6);
      for(let j=0;j<=6;j++)s.slab(w*j/6-.05,w*j/6+.05,deep,deep+.10,y,h-.4,TR.BR);
      for(let j=0;j<steps;j++){const d1=-.05-j*.34,yy=street+(y-street)*(j+1)/steps;s.slab(m-half*.72,m+half*.72,deep,d1,yy-.16,.16,TR.LG);}
      for(const u of [m-half*.72-.55,m+half*.72+.55])s.slab(u-.5,u+.5,deep,.15,street-.4,y-street+.95,TR.LG);
      for(const [l,r] of [[0,m-half*.72-1.05],[m+half*.72+1.05,w]])if(r-l>.1){s.panel(l,r,street-.4,y-street+.4,0,brick);s.panel(l,r,y,h,0,brick);}
      for(const u of [m-half*.6,m-half*.2,m+half*.2,m+half*.6])boxT(Tm,s.at(u,-3.0),y,.26,3.14,.26,0,TR.BR);
      // 차양: 앞이 얇은 짙은 철판
      s.slab(m-half-1.6,m+half+1.6,-3.6,3.3,y+3.10,.62,TR.DG);s.slab(m-half-1.7,m+half+1.7,-3.6,3.42,y+3.66,.10,TR.LG);
      count+=6;
    }else{
      const g=3.9,l=m-g,r=m+g,eave=y+h-.2,peak=eave+2.7,V=(u,d,yy,N)=>{const p=s.at(u,d);return [p[0],yy,p[1],...N,...tileUV(GLASS_START+1,(u-l)/(r-l),Math.min(1,(yy-y)/(peak-y))),1,0,0];};
      const N0=[front.n[0],0,front.n[1]];
      s.panel(0,l,y,h,0,brick,2);s.panel(r,w,y,h,0,brick,2);s.panel(l,r,y,eave-y,-.15,GLASS_START+1,4);
      tri(F,V(l,-.15,eave,N0),V(r,-.15,eave,N0),V(m,-.15,peak,N0));
      const slope=(peak-eave)/g,len=Math.hypot(slope,1);
      for(const [e,sg] of [[l,-1],[r,1]]){const N=[side[0]*sg*slope/len,1/len,side[1]*sg*slope/len];quad(F,V(e,-.15,eave,N),V(e,-8,eave,N),V(m,-8,peak,N),V(m,-.15,peak,N));}
      for(let j=0;j<=4;j++){const u=l+(r-l)*j/4,yy=eave+(peak-eave)*(1-Math.abs(u-m)/g);s.slab(u-.045,u+.045,-.16,-.04,y,yy-y,TR.DG);}
      for(const yy of [y+1.45,y+2.9,eave])s.slab(l,r,-.16,-.05,yy-.03,.07,TR.DG);
      count+=4;
    }
  }
  return {top:hi+.1,count};
}
const streetEdges=P=>P.map((p,i)=>[p,P[(i+1)%P.length]]);
function segDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);}
// 층마다 가로로 이어진 띠창(126동과 127동 북쪽)
// Older zone scripts still expect a complete exterior in one call.
function staged(build){
  // A final true requests a generator for either the wall or the annex builder.
  return (...args)=>{
    const work=build(...args);
    if(args[args.length-1]===true)return work;
    let r;do r=work.next();while(!r.done);
    return r.value;
  };
}
function* ribbon(s,y,floors,fh,wall,glass){
  const bays=Math.max(1,Math.round(s.w/1.2/3));
  for(let f=0;f<floors;f++){
    yield;
    const v=y+f*fh;s.panel(0,s.w,v,1.62,0,wall,bays);s.panel(0,s.w,v+1.62,fh-1.62-.12,-.16,glass,bays);
    s.slab(0,s.w,-.18,.03,v+1.56,.07,TR.LG);s.panel(0,s.w,v+fh-.12,.12,0,wall,bays);
    for(let j=1;j<bays*3;j++)s.slab(s.w*j/bays/3-.022,s.w*j/bays/3+.022,-.17,-.10,v+1.62,fh-1.74,TR.DG);
  }
  return bays*floors;
}
// 호암동관 126(1212805709, 1212805715): 분홍 도는 베이지 타일 띠와 남색 띠창, 가운데 큰 남색 유리 탑, 서쪽 끝 베이지 계단탑과 차양. 양 끝 벽은 벽돌
function* hoamAnnex(F,Tm,P,ground,S){
  const north=edgeFacing(P,[-.4,-.92]),fh=S.fh,y=ground+.9,top=y+S.fl*fh+.55,tile=TL.APW;let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w,low=Math.min(gh(...a),gh(...c),ground)-.4;
    s.panel(0,w,low,y-low,0,TL.STNb,Math.max(1,Math.round(w/3.6)));
    if(w>30)count+=yield* ribbon(s,y,S.fl,fh,tile,GLASS_START+2);
    else{const b=Math.max(1,Math.round(w/3.6));for(let f=0;f<S.fl;f++)s.panel(0,w,y+f*fh,fh,0,TL.FAMILY_END,b);count+=b;}
    s.panel(0,w,y+S.fl*fh,.55,0,w>30?tile:TL.FAMILY_END,Math.max(1,Math.round(w/3.6)));
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.07,top-.10,top+.06,TR.LG,top+.01);
  const s=streetFacade(F,Tm,north.a,north.c,north.n),w=s.w,o=s.at(0),q=s.at(1),ux=q[0]-o[0],uz=q[1]-o[1],west=ux>0?u=>u:u=>w-u;
  const box=(u0,u1,d,lo,hi,face,trim)=>{const l=Math.min(u0,u1),r=Math.max(u0,u1);
    s.panel(l,r,lo,hi-lo,d,face,Math.max(1,Math.round((r-l)/3.6)));
    for(const [u,k] of [[l,-1],[r,1]])facilityFace(F,s.at(u,-.2),s.at(u,d),[ux*k,uz*k],lo,hi,face,1);
    s.slab(l-.06,r+.06,-.3,d+.08,hi,.14,trim);};
  // 유리 탑: 폭 7.6m, 2.2m 나옴
  {const m=west(30.2),l=m-3.8,r=m+3.8,lo=gh(...s.at(m,2.4))+.9,hi=top+1.0;s.slab(l,r,-.1,2.25,lo-1.4,1.4,TR.LG);box(l,r,2.2,lo,hi,GLASS_START+2,TR.DG);
    for(let j=0;j<=5;j++)s.slab(l+(r-l)*j/5-.035,l+(r-l)*j/5+.035,2.16,2.27,lo,hi-lo,TR.DG);
    for(let v=lo+1.65;v<hi;v+=1.65)s.slab(l,r,2.18,2.26,v,.06,TR.DG);}
  // 서쪽 계단탑: 층마다 작은 창 하나
  {const l0=west(5.2),r0=west(10.6),l=Math.min(l0,r0),r=Math.max(l0,r0),lo=gh(...s.at((l+r)/2,3.2))-.3,hi=top+2.5;box(l,r,3.0,lo,hi,tile,TR.LG);
    for(let f=0;f<S.fl;f++){const v=y+f*fh+1.0;s.panel((l+r)/2-.75,(l+r)/2+.75,v,1.05,3.03,GLASS_START+2);s.slab((l+r)/2-.8,(l+r)/2+.8,3.0,3.10,v-.07,.07,TR.LG);}
    const a=west(4.9),b=west(-1.2),x0=Math.min(a,b),x1=Math.max(a,b),d=gh(...s.at((x0+x1)/2,2))+2.75;s.slab(x0,x1,-.3,3.4,d,.5,TR.LG);
    s.panel(Math.min(west(1.1),west(4.3)),Math.max(west(1.1),west(4.3)),d-2.7,2.55,.05,GLASS_START+2,2);}
  return {top:top+2.7,count};
}
// 호암 스테이 A동 127(1212805722): 찻길 쪽 긴 면은 흰 띠와 파란 띠창, 서쪽 날개와 뒤는 적갈색 벽돌에 흰 창틀. 둘이 만나는 곳에 푸른 유리 계단탑
function* hoamStay(F,Tm,P,ground,S){
  const fh=S.fh,y=ground+.35,top=y+S.fl*fh,brick=TL.FAMILY_END;let count=0,tower=null;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w,low=Math.min(gh(...a),gh(...c),ground)-.4;
    const white=n[1]<-.5&&(a[0]+c[0])/2>680;if(white&&w>30)tower={s,w};
    s.panel(0,w,low,y-low,0,white?TL.STNb:brick,Math.max(1,Math.round(w/3.6)));
    if(white){count+=yield* ribbon(s,y,S.fl,fh,TL.MTLb,GLASS_START+2);if(w<20)s.panel(w*.44,w*.56,y,S.fl*fh,.10,brick);}
    else for(let f=0;f<S.fl;f++){
      yield;
      const bays=Math.max(1,Math.round(w/4.6));policyWindows(F,Tm,s,n,0,w,y+f*fh,fh,bays,brick,{width:.40,sill:.95,head:2.35,glass:GLASS_START+1,verticals:[.5],horizontals:[],trim:TR.W});count+=bays;
    }
    s.panel(0,w,top,.7,0,white?TL.MTLb:brick,Math.max(1,Math.round(w/3.6)));
  }
  flat(Tm,P,top+.5,TR.RF);ring(Tm,P,.10,top+.58,top+.74,TR.BR,top+.62);
  if(tower){
    const {s,w}=tower,o=s.at(0),q=s.at(1),ux=q[0]-o[0],uz=q[1]-o[1],near=s.at(0)[0]<s.at(w)[0]?0:w,l=near?w-5.6:0,r=l+5.6,lo=gh(...s.at((l+r)/2,1.6))-.2,hi=top+.6;
    s.panel(l,r,lo,hi-lo,1.5,GLASS_START+2,2);for(const [u,k] of [[l,-1],[r,1]])facilityFace(F,s.at(u,-.2),s.at(u,1.5),[ux*k,uz*k],lo,hi,GLASS_START+2,1);
    for(let j=0;j<=4;j++)s.slab(l+(r-l)*j/4-.035,l+(r-l)*j/4+.035,1.46,1.57,lo,hi-lo,TR.LG);
    for(let v=lo+1.65;v<hi;v+=1.65)s.slab(l,r,1.48,1.56,v,.06,TR.LG);
    // 유리 위 베이지 마구리
    s.panel(l,r,hi,2.4,1.5,TL.APW,2);for(const [u,k] of [[l,-1],[r,1]])facilityFace(F,s.at(u,-.2),s.at(u,1.5),[ux*k,uz*k],hi,hi+2.4,TL.APW,1);s.slab(l,r,-4,1.5,hi+2.3,.12,TR.LG);
  }
  return {top:top+.75,count};
}
function guestHouse(F,Tm,P,ground,S){
  const entry=edgeFacing(P,[-.93,.35]),fh=S.fh,base=gh(795,-625)+.10,hi=base+S.registeredHeight;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const front=i===entry.i,bays=Math.max(1,Math.round(w/5.45));
    const left=w*.115,right=w*.455,core=w*.401;
    s.panel(0,w,Math.min(ground,base)-.8,base-Math.min(ground,base)+.8,0,TL.REDb,bays);
    for(let f=0;f<2;f++){
      const y=base+f*fh;
      const runs=front?[[0,left],[right,w]]:[[0,w]];
      for(const [l,r] of runs){
        const qty=Math.max(1,Math.round((r-l)/5.45));
        policyWindows(F,Tm,s,n,l,r,y,fh,qty,TL.REDb,{width:.63,sill:.83,head:fh-.76,glass:GLASS_START+1});
        if(f)for(let j=0;j<qty;j++){
          const m=l+(r-l)*(j+.5)/qty,d=(r-l)/qty*.35;
          s.slab(m-d,m+d,-.1,.47,y+fh-.65,.17,TR.W);s.slab(m-d,m+d,-.1,.27,y+.70,.16,TR.W);
        }
        count+=qty;
      }
      if(front){
        const dark=GLASS_START+2;
        s.panel(left,core-w*.044,y,fh,-1.85,f?TL.REDb:dark,3);
        for(const x of [left,core-w*.044])s.slab(x-.07,x+.07,-1.9,.04,y,fh,TR.LG);
        // Shallow curved stone stair tower with a continuous dark window in the centre.
        const profile=[[-.056,.10],[-.038,.37],[-.018,.46],[.018,.46],[.039,.35],[.054,.10]];
        for(let j=0;j<profile.length-1;j++){
          const a=s.at(core+w*profile[j][0],profile[j][1]),b=s.at(core+w*profile[j+1][0],profile[j+1][1]);
          facilityFace(F,a,b,n,y,y+fh,j===2?dark:TL.CJ_STONE,1);
        }
        s.slab(core-w*.018,core+w*.018,.46,.50,y+fh*.48,.06,TR.DG);
      }
    }
    s.panel(0,w,base+2*fh,hi-base-2*fh,0,TL.REDb,bays);
    if(front){
      surveyPaving(Tm,s.at,.14,w-.14,0,12,TR.RF,.072);
      for(let x=2;x<w-1;x+=2.65)surveyPaving(Tm,s.at,x,x+.08,7.4,12,TR.W,.094);
      s.slab(left-.50,core-.037*w,-.65,2.65,base+fh-.72,.64,TR.BK);
      s.slab(left-.50,core-.037*w,-.65,2.65,base+fh-.72,.085,TR.LG);
      s.slab(core-w*.056,core+w*.054,-.17,.48,hi,.36,TR.LG);
    }
  }
  flat(Tm,P,hi,TR.RF);ring(Tm,P,.13,hi-.16,hi+.05,TR.BR);
  return {top:hi+.61,count};
}
function officialResidence(F,Tm,P,ground,S){
  const street=edgeFacing(P,[.90,-.12]),base=gh(...street.a)*.4+gh(...street.c)*.6,fh=S.fh,top=base+S.registeredHeight;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const front=i===street.i,bays=Math.max(1,Math.round(w/(front?8.5:7.8)));
    s.panel(0,w,Math.min(ground,base)-.6,base-Math.min(ground,base)+.6,0,TL.STNb,bays);
    for(let f=0;f<S.fl;f++){
      const y=base+f*fh;
      const projection=front&&f===1,wall=front&&f<2?TL.WHITE_END:TL.BTL_BLANK;
      if(f===0&&!front||f===2&&front){
        const cut=w*(f===0?.32:.57),width=Math.min(w*.17,2.75);
        s.panel(0,cut,y,fh,0,wall);s.panel(cut+width,w,y,fh,0,wall,Math.ceil((w-cut-width)/4));
        policyWindows(F,Tm,s,n,cut,cut+width,y,fh,1,wall,{width:.98,sill:1.05,head:2.52,glass:GLASS_START+2,verticals:[],horizontals:[]});
      }else{
        const face=projection?streetFacade(F,Tm,s.at(0,1.32),s.at(w,1.32),n):s;
        policyWindows(F,Tm,face,n,0,w,y,fh,bays,wall,{width:front?.82:.64,sill:1.05,head:fh-.59,verticals:[.28,.61],horizontals:[]});
        if(projection){
          for(const x of [0,w])s.slab(x-.08,x+.08,-.02,1.34,y,fh,TR.W);
          s.slab(0,w,-.03,1.43,y-.13,.14,TR.W);s.slab(0,w,-.03,1.43,y+fh-.14,.15,TR.W);
        }
      }
      count+=bays;
    }
    s.panel(0,w,base+3*fh,top-base-3*fh,0,TL.BTL_BLANK,bays);
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.09,top-.15,top,TR.LG);
  return {top,count};
}
// The 128 warehouse roof is separate from the open parking shelter on the south drive.
function hoamStore(F,Tm,P,ground,S){
  const roof=ground+S.fh,front=edgeFacing(P,[.30,1]);
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    s.panel(0,w,ground-.8,.8,0,TL.REDb,3);
    if(i===front.i)policyWindows(F,Tm,s,n,0,w,ground,S.fh,1,TL.REDb,{width:.30,sill:.92,head:2.19,glass:GLASS_START+2,horizontals:[]});
    else if(Math.abs(n[0])>.8)policyWindows(F,Tm,s,n,0,w,ground,S.fh,2,TL.REDb,{width:.27,sill:1.13,head:2.27,glass:GLASS_START+2,horizontals:[]});
    else s.panel(0,w,ground,S.fh,0,TL.REDb,3);
  }
  flat(Tm,P,roof,TR.RG);ring(Tm,P,.06,roof-.15,roof+.21,TR.BR,roof+.01);
  const n=front.n,s=streetFacade(F,Tm,front.a,front.c,n),w=s.w;
  s.slab(.16,w-.16,-.09,1.17,roof+.26,.12,TR.TE);
  for(const x of [.3,w-.30])s.slab(x-.043,x+.043,.93,1.02,roof-.43,.74,TR.DG);
  const length=16.6,depth=5.9,angle=-.39,cs=Math.cos(angle),sn=Math.sin(angle);
  const pad=(u,v)=>[738.1+cs*u-sn*v,-658.9+sn*u+cs*v],base=gh(...pad(0,0));
  for(const v of [-depth/2,depth/2])for(const u of [-length/2,0,length/2]){
    const p=pad(u,v),foot=gh(...p)-.09;
    const seat=base+2.95+.07*v;
    boxT(Tm,p,foot,.14,Math.max(.22,seat-foot),.14,angle,TR.DG);
  }
  // Slatted timber screens with a bench below each run leave the bays open.
  for(const u of [-length*.32,0,length*.32]){
    const v=-depth*.42,p=pad(u,v);
    for(let j=-4;j<=4;j++)boxT(Tm,pad(u+j*.27,v),base+.45,.095,2.31,.10,angle,TR.BR);
    boxT(Tm,pad(u,v+.30),base+.43,2.65,.12,.56,angle,TR.BR);
    for(const j of [-1,1])boxT(Tm,pad(u+j*.98,v+.28),gh(...p)-.06,.11,.53,.4,angle,TR.DG);
  }
  const roofY=v=>base+3.03+.07*v;
  const corner=(u,v,offset)=>{const p=pad(u,v);return [p[0],roofY(v)+offset,p[1],0,1,0,...trimUV(TR.DG,.5,.5),.83];};
  quad(Tm,corner(-length/2,-depth/2,0),corner(-length/2,depth/2,0),corner(length/2,depth/2,0),corner(length/2,-depth/2,0));
  for(const v of [-depth/2,depth/2])boxT(Tm,pad(0,v),roofY(v)-.23,length+.16,.25,.12,angle,TR.DG);
  return {top:roof+.38,count:5};
}
SPEC["83"].exterior=staged(mediaLectureHall);
SPEC["125"].exterior=staged(facultyHouse);
SPEC["126"].exterior=staged(hoamAnnex);
SPEC["127"].exterior=staged(hoamStay);
SPEC["125-2"].exterior=guestHouse;
SPEC["121"].exterior=officialResidence;
SPEC["128"].exterior=hoamStore;
// Each curved roof follows its own footprint. A rectangular bounding box creates a
// full-width black overhang on the oblique ends of the shorter apartment wings.
function barrel(Tm,P,y,tile,rise){
  const roof=offsetRaw(P,-.36),axis=longestEdge(P),n=axis.n;
  const v=p=>(p[0]-axis.a[0])*n[0]+(p[1]-axis.a[1])*n[1];
  const minimum=Math.min(...roof.map(v)),width=Math.max(...roof.map(v))-minimum;
  const height=p=>{const t=2*(v(p)-minimum)/width-1;return y+rise*(1-t*t);};
  const triangles=THREE.ShapeUtils.triangulateShape(roof.map(p=>new THREE.Vector2(...p)),[]);
  function clip(poly,pos,sign){
    const result=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],l=sign*(v(a)-pos),r=sign*(v(b)-pos);
      if(l>=0)result.push(a);
      if((l>0&&r<0)||(r>0&&l<0)){const t=l/(l-r);result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
    }
    return result;
  }
  for(let i=0;i<10;i++){
    const l=minimum+width*i/10,r=minimum+width*(i+1)/10;
    const slope=-4*rise*(2*((i+.5)/10)-1)/width,len=Math.hypot(1,slope);
    for(const indices of triangles){
      const strip=clip(clip(indices.map(j=>roof[j]),l,1),r,-1);
      for(const face of [1,-1]){
        const vertex=p=>[p[0],height(p)-(face<0?.16:0),p[1],-n[0]*slope/len*face,face/len,-n[1]*slope/len*face,...trimUV(tile,.5,.5),face>0?.97:.67];
        for(let j=1;j<strip.length-1;j++)tri(Tm,vertex(strip[0]),vertex(strip[face>0?j+1:j]),vertex(strip[face>0?j:j+1]));
      }
    }
  }
  for(let i=0;i<roof.length;i++){
    const a=roof[i],b=roof[(i+1)%roof.length],side=outN(a,b,roof);
    const steps=Math.max(1,Math.ceil(Math.abs(v(a)-v(b))/width*10));
    const vertex=(t,h)=>{const p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];return [p[0],height(p)+h,p[1],side[0],0,side[1],...trimUV(TR.LG,.5,.5),.88];};
    for(let j=0;j<steps;j++)quad(Tm,vertex(j/steps,0),vertex((j+1)/steps,0),vertex((j+1)/steps,-.16),vertex(j/steps,-.16));
  }
}
// 교수아파트(카카오 로드뷰 2025-07, 2026-07: 1198672706, 1212804956, 1198672735). 아래 세 층은 베이지 벽돌, 위 두 층은 흰 벽이고
// 발코니마다 세로살 난간이 있다. 찻길 쪽 끝 벽은 유리 발코니, 작은 창, 넓은 창, 모서리 발코니 차례. 길가 동은 축대만큼 1층이 높다.
function facultyApartments(F,Tm,P,ground,S){
  const main=longestEdge(P),street=Math.max(...P.map(p=>p[0]))>575,fh=2.75;
  const y=ground+(street?3.1:.35),top=y+S.fl*fh+.38;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],n=outN(a,b,P),s=streetFacade(F,Tm,a,b,n),w=s.w;
    const long=Math.abs(n[0]*main.n[0]+n[1]*main.n[1])>.74,east=!long&&n[0]>.5&&w>12;
    const foot=Math.min(gh(...a),gh(...b),ground)-.3;
    s.panel(0,w,foot,y-foot,0,TL.BEIb,Math.max(1,Math.round(w/3.6)));
    s.panel(0,w,y+S.fl*fh,.38,0,TL.WHITE_END,Math.max(1,Math.round(w/3.6)));
    for(const h of [-.08,3*fh-.07])s.slab(0,w,-.04,.10,y+h,.13,TR.W);
    for(let f=0;f<S.fl;f++){
      const level=y+fh*f,wall=f<3?TL.BEIb:TL.WHITE_END;
      const solid=(l,r)=>{if(r-l>.03)s.panel(l,r,level,fh,0,wall,Math.max(1,Math.round((r-l)/3.6)));};
      const hole=(l,r,width)=>{policyWindows(F,Tm,s,n,l,r,level,fh,1,wall,{width,sill:.92,head:2.24,glass:GLASS_START+1,horizontals:[],trim:TR.W});count++;};
      const balcony=(l,r)=>{s.panel(l,r,level,fh,0,TL.APS);count++;};
      if(long){
        const bays=Math.max(1,Math.round(w/4.1));
        for(let j=0;j<bays;j++){
          const l=w*j/bays,r=w*(j+1)/bays;
          if(j%4===2)hole(l,r,.54);
          else{solid(l,l+.34);balcony(l+.34,r-.10);solid(r-.10,r);}
        }
      }else if(east){
        const k=w/19;
        solid(0,.4*k);balcony(.4*k,4.2*k);solid(4.2*k,5.2*k);hole(5.2*k,8.3*k,.74);solid(8.3*k,9.4*k);balcony(9.4*k,13.4*k);solid(13.4*k,14.5*k);
        // 모서리 발코니: 벽에서 0.85m 나온 유리 상자, 층마다 흰 바닥판
        const l=14.5*k,r=w+.85,o=s.at(0),q=s.at(1),side=[q[0]-o[0],q[1]-o[1]];
        s.slab(l,r,-.05,.93,level-.07,.15,TR.W);if(f===S.fl-1)s.slab(l,r,-.05,.93,level+fh-.07,.15,TR.W);
        s.panel(l,r,level+.08,fh-.15,.85,TL.APS);
        facilityFace(F,s.at(l,0),s.at(l,.85),[-side[0],-side[1]],level+.08,level+fh-.07,TL.APS);
        facilityFace(F,s.at(r,-1.9),s.at(r,.85),side,level+.08,level+fh-.07,TL.APS);
        solid(l,w);count++;
      }else{
        const m=w*.5;solid(0,m-4.4);hole(m-4.4,m-1.2,.62);solid(m-1.2,m+1.2);hole(m+1.2,m+4.4,.62);solid(m+4.4,w);
      }
    }
    // 긴 면에는 얇은 처마가 짙은 회색 줄로 나온다
    if(long)s.slab(-.35,w+.35,-.25,.62,top-.02,.11,TR.DG);
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.05,top-.05,top+.22,TR.LG,top+.02);
  return {top:top+.22,count};
}
SPEC["122"].exterior=facultyApartments;
function facade(F,Tm,P,dir){
  const edge=edgeFacing(P,dir);
  return streetFacade(F,Tm,edge.a,edge.c,edge.n);
}
function smallAnnex(F,Tm,P,y,S){
  const store=S===SPEC["98-2"],front=edgeFacing(P,store?[0,1]:[-.85,-.50]);
  const roof=gh(...front.a)*.5+gh(...front.c)*.5+S.fh;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],s=streetFacade(F,Tm,a,c,outN(a,c,P)),w=s.w;
    const floor=Math.min(gh(...a),gh(...c),roof-S.fh)-.16;
    s.panel(0,w,floor,roof-floor,0,TL.CJ_STONE,Math.max(1,Math.round(w/2.4)));
    if(i===front.i){
      const bays=store?5:2,l=store?.19:w*.16,r=store?w-.19:w*.84;
      const sill=Math.max(floor,roof-S.fh+.07),head=roof-(store?.40:.50);
      s.panel(l,r,sill,head-sill,.045,store?TL.MTLb:TL.STNb,bays);
      for(let j=0;j<=bays;j++){const u=l+(r-l)*j/bays;s.slab(u-.035,u+.035,.045,.095,sill,head-sill,TR.DG);}
      s.slab(l-.10,r+.10,-.02,store?.25:.43,head,.14,TR.LG);
    }
  }
  flat(Tm,P,roof,TR.RF);ring(Tm,P,.09,roof-.13,roof+.06,TR.LG);
  return {count:store?5:2,top:roof+.06};
}
SPEC["85-1"].exterior=SPEC["98-2"].exterior=smallAnnex;
function details(F,Tm,b,key,P,y,top){
  const span=top-y;
  const streetTrees={
    "82":[[287,-10,7.2,5.5],[295,-17,8.5,6.3],[299,-31,6.7,5.0]],
    "85":[[212,-596,5.9,4.8],[198,-603,7,4.1],[223,-580,5.7,3.9]],
    "86":[[165,-746,5.4,4.3],[176,-736,5.9,4.9],[183,-730,5.0,4.0]],
    "101":[[-70,-160,5.8,4.3],[-62,-153,6.7,4.8],[-83,-146,5.3,4.6]],
    "125-2":[[795,-637,4.1,2.9],[814,-607,4.7,3.1],[824,-613,5.6,4.8]],
    "137":[[184,-510,6.2,4],[192,-515,7.0,4.6],[185,-524,3.7,3.5]]
  };
  const plants=streetTrees[key]||[];
  if(plants.length&&window.WoodlandTrees){
    const positions=plants.filter(([x,z])=>!window.Roads?.isRoad(x,z)&&!window.Roads?.isSidewalk(x,z))
      .map(([x,z,height,width],i)=>({x,z,y:gh(x,z)-.06,height,width,yaw:i*2.2,color:0xa4b692}));
    if(positions.length){const grove=WoodlandTrees.instances("broad",positions);grove.name="street-garden-"+key;b.mesh.add(grove);}
  }
  if(key==="102"){
    const s=facade(F,Tm,P,[.52,-.85]),w=s.w,span=Math.min(14,w*.60);
    for(const u of [w/2-span*.44,w/2+span*.44])s.slab(u-.13,u+.13,3.08,3.39,y-.12,3.35,TR.LG);
  }else if(key==="125-1"){
    const s=facade(F,Tm,P,[-1,0]),w=s.w,l=w*.20,r=w*.74;
    // Metal roof ribs can be seen through the underside of the main doorway canopy.
    for(let i=0;i<=7;i++){const x=l+(r-l)*i/7;s.slab(x-.052,x+.052,.08,6.15,y+4.86,.18,TR.DG);}
  }else if(key==="86"){
    const s=facade(F,Tm,P,[-.60,.80]),w=s.w,l=.11*w,r=.94*w;
    for(let i=0;i<33;i++){const x=l+(r-l)*i/32;s.slab(x-.09,x+.09,.02,.48,y+span*.52,span*.43,TR.BE);}
    s.slab(l,r,-.04,.66,y+span*.50,.32,TR.BE);
  }else if(key==="82"){
    const e=edgeFacing(P,[-.25,.97]),s=streetFacade(F,Tm,e.a,e.c,e.n),w=s.w;
    for(let j=1;j<=4;j++){const x=w*j/5;s.slab(x-.21,x+.21,-.08,.48,y,span-.47,TR.W);}
    s.slab(w*.24,w*.72,-.06,1.95,y+SPEC[key].fh-.30,.28,TR.LG);
  }else if(key==="104-1"){
    const e=edgeFacing(P,[.86,.5]),s=streetFacade(F,Tm,e.a,e.c,e.n),w=s.w;
    for(let f=1;f<SPEC[key].fl;f++){
      const level=y+f*SPEC[key].fh;
      s.slab(0,w,-.04,.17,level-.10,.16,TR.LG);
      for(let j=1;j<=5;j++){const u=w*j/6;s.slab(u-.08,u+.08,-.03,.19,level+.77,2.65,TR.BR);}
    }
  }else if(key==="105"){
    // The north end (105-1) is a glazed bay on round supports. Silver louvres
    // form a separate strip between its long windows and the cylindrical stair.
    const e=edgeFacing(P,[.48,-.88]),s=streetFacade(F,Tm,e.a,e.c,e.n),w=s.w,l=w*.48,r=w*.96,fh=SPEC[key].fh;
    s.panel(0,l,y,3*fh,0,TL.STNb,4);s.panel(r,w,y,3*fh,0,TL.STNb);
    s.panel(l,r,y,fh,-1.45,TL.STO,3);s.slab(l,r,-1.50,2.73,y+fh-.36,.38,TR.LG);
    for(let f=1;f<3;f++){
      const level=y+f*fh;s.panel(l,r,level+.18,fh-.48,2.61,GLASS_START+2,4);
      s.slab(l,r,-.04,2.75,level-.15,.27,TR.W);
      for(const u of [l,r])s.slab(u-.09,u+.09,-.05,2.77,level,fh,TR.W);
      for(let j=0;j<6;j++){const u=l+(r-l)*j/5;s.slab(u-.049,u+.049,2.60,2.80,level,fh,TR.LG);}
      for(let j=0;j<4;j++)s.slab(l,r,2.65,2.91,level+.17+j*.145,.058,TR.LG);
      for(let j=0;j<14;j++)s.slab(w*.32,l-.23,.08,.46,level+.08+j*fh/14,.078,TR.LG);
    }
    for(const u of [l+.51,r-.63]){const q=s.at(u,2.20);cylinder(F,Tm,q,.35,gh(...q)-.14,y+fh-.10,TL.WHITE_END,TR.LG);}
    // 동쪽 정면(카카오 로드뷰 2026-08, 1213023547): 가운데 짙은 유리탑이 지붕 위로 솟아 박공 유리지붕을 이고,
    // 그 앞에 낮은 은색 차양이 있다. 위 두 층 창 위쪽에는 가로 차양 두 줄이 창과 창 사이 짧은 기둥에 걸려 길게 지난다.
    const side=facade(F,Tm,P,[.90,.48]),span=side.w,center=span*.51,l1=center-2.45,r1=center+2.45,eave=y+3*fh+.95,ridge=eave+1.9;
    side.panel(l1,r1,y,eave-y,.22,GLASS_START+2,4);
    for(let k=0;k<=5;k++){const u=l1+(r1-l1)*k/5;side.slab(u-.045,u+.045,.10,.33,y,eave-y,TR.DG);}
    for(let h=1.25;h<eave-y;h+=1.25)side.slab(l1,r1,.20,.29,y+h,.055,TR.LG);
    side.slab(l1-.12,r1+.12,.02,.36,eave-.1,.16,TR.DG);
    {// 박공: 앞은 유리 세모, 지붕은 뒤로 7m 물러가는 유리 두 면
      const n=[side.at(0,1)[0]-side.at(0)[0],side.at(0,1)[1]-side.at(0)[1]],o=side.at(0),q=side.at(1),t=[q[0]-o[0],q[1]-o[1]],g=(u,v)=>tileUV(GLASS_START+2,u,v);
      const V=(u,d,h,N,uv)=>{const p=side.at(u,d);return [p[0],h,p[1],...N,...uv,1,0,0];},N0=[n[0],0,n[1]],k=1.9/2.45,m=Math.hypot(k,1);
      tri(F,V(l1,.22,eave,N0,g(0,0)),V(r1,.22,eave,N0,g(1,0)),V(center,.22,ridge,N0,g(.5,1)));
      for(const [e0,sg] of [[l1,-1],[r1,1]]){const N1=[t[0]*sg*k/m,1/m,t[1]*sg*k/m];quad(F,V(e0,.30,eave,N1,g(0,0)),V(e0,-7,eave,N1,g(1,0)),V(center,-7,ridge,N1,g(1,1)),V(center,.30,ridge,N1,g(0,1)));}
      const back=[-n[0],0,-n[1]];tri(F,V(l1,-7,eave,back,g(0,0)),V(r1,-7,eave,back,g(1,0)),V(center,-7,ridge,back,g(.5,1)));
      const E=(u,h,d)=>{const p=side.at(u,d);return [p[0],h,p[1],...N0,...trimUV(TR.DG,.5,.5),1];};
      for(const u of [l1,r1]){quad(Tm,E(u,eave-.12,.32),E(center,ridge-.12,.32),E(center,ridge+.10,.32),E(u,eave+.10,.32));quad(Tm,E(u,eave+.10,.32),E(center,ridge+.10,.32),E(center,ridge+.10,-7),E(u,eave+.10,-7));}
    }
    side.slab(center-5.1,center+4.1,-.05,3.3,y+3.45,.42,TR.LG);
    for(const u of [center-4.7,center+3.7]){const q=side.at(u,3.0);boxT(Tm,q,gh(...q)-.2,.26,y+3.45-gh(...q)+.2,.26,0,TR.LG);}
    const bays=Math.max(1,Math.round(span/BAYM)),step=span/bays;
    for(let f=1;f<3;f++)for(const [x0,x1] of [[span*.02,l1-.25],[r1+.25,span*.985]]){
      for(const h of [2.36,2.62])side.slab(x0,x1,.30,.74,y+f*fh+h,.09,TR.LG);
      for(let b=0;b<=bays;b++){const u=b*step;if(u>x0+.1&&u<x1-.1)side.slab(u-.11,u+.11,0,.50,y+f*fh+.2,2.6,TR.LG);}
    }
    // 북동쪽 둥근 모서리: 금속판에 층마다 유리블록 창
    for(let f=0;f<3;f++)for(let j=-1;j<2;j++){
      const A=v=>{const a=(20+15*(j+v))*Math.PI/180;return [246.3+2.70*Math.sin(a),835.6-2.70*Math.cos(a)];},a0=(20+15*(j+.5))*Math.PI/180;
      facilityFace(F,A(0),A(1),[Math.sin(a0),-Math.cos(a0)],y+f*fh+.35,y+f*fh+3.6,GLASS_START+2,1);
      const p=A(0);boxT(Tm,p,y+f*fh+.35,.07,3.25,.07,-a0,TR.LG);
    }
  }else if(key==="126"){
    const s=facade(F,Tm,P,[0,-1]),w=s.w,l=w*.39,r=w*.55;
    s.panel(l,r,y,span+1.18,.58,TL.GBL,3);
    s.slab(l-.16,l+.04,-.04,.62,y,span+1.26,TR.DG);
    s.slab(r-.04,r+.16,-.04,.62,y,span+1.26,TR.DG);
    s.slab(l-.19,r+.19,-.06,.77,top+1.14,.22,TR.DG);
  }else if(key==="137-1"){
    const s=facade(F,Tm,P,[0,1]),w=s.w;
    for(const t of [.09,.51,.91]){
      const q=s.at(w*t,.86),ground=gh(...q)-.12;
      cylinder(F,Tm,q,.21,ground,y+SPEC[key].fh+.08,TL.WHITE_END,TR.W);
    }
    s.slab(0,w,-.02,1.19,y+SPEC[key].fh-.18,.21,TR.LG);
    // 2026-07 로드뷰: 서쪽 길 면은 북쪽 40%가 창 거의 없는 짙은 회갈색 벽돌이고, 나머지 위 네 층은 청록 창과 회색 판 기둥, 그 밑은 벽돌에 긴 청록 띠창 하나.
    // 벽돌에는 두꺼운 흰 돌 테를 두른 가로 틈창 세 개와 흰 문틀의 쌍여닫이문, 세로 홈통이 붙는다.
    const q=facade(F,Tm,P,[-.92,.39]),north=q.at(0)[1]<q.at(q.w)[1],W=q.w,fh=SPEC[key].fh;
    const X=(a,b)=>north?[W*a,W*b]:[W*(1-b),W*(1-a)];
    const face=(a,b,y0,h,d,tile,bays)=>{const [l,r]=X(a,b);q.panel(l,r,y0,h,d,tile,bays);};
    const bar=(a,b,d0,d1,y0,h,trim)=>{const [l,r]=X(a,b);q.slab(l,r,d0,d1,y0,h,trim);};
    const foot=t=>gh(...q.at(north?W*t:W*(1-t),.8));
    const low=Math.min(foot(.02),foot(.2),foot(.4),foot(.7),foot(.98))-.6,D=.44;
    // 회갈색 벽돌 칸이 따로 없어 137동 창 칸(CampusFacades60 의 language)에서 창 아래 벽돌 허리만 잘라 어둡게 쓴다
    const brick=(a,b,y0,y1)=>{
      const [l,r]=X(a,b),cols=Math.max(1,Math.round((r-l)/3.4)),rows=Math.max(1,Math.round((y1-y0)/.78)),[p,c]=[q.at(l,D),q.at(r,D)],ux=(c[0]-p[0])/(r-l),uz=(c[1]-p[1])/(r-l),n=[-.923,.385];
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const V=(u,v)=>{const s=(r-l)*(i+u)/cols,t=tileUV(66,.02+.96*u,.012+.19*v);return [p[0]+ux*s,y0+(y1-y0)*(j+v)/rows,p[1]+uz*s,n[0],0,n[1],t[0],t[1],.66,0,0];};
        quad(F,V(0,0),V(1,0),V(1,1),V(0,1));
      }
    };
    brick(0,.4,low,top);
    bar(.396,.404,0,D+.01,low,top-low,TR.BR);
    bar(.328,.333,D,D+.09,low,top-low,TR.DG);
    for(const [a,b,f] of [[.06,.17,3.45],[.205,.315,2.55],[.02,.10,1.75]]){
      const y0=y+fh*f;
      bar(a,b,D-.1,D+.34,y0,.16,TR.LG);bar(a,b,D-.1,D+.34,y0+1.0,.16,TR.LG);
      for(const u of [a+.004,b-.004])bar(u-.004,u+.004,D-.1,D+.34,y0,1.16,TR.LG);
      face(a+.006,b-.006,y0+.16,.84,D+.04,TL.GBL,1);
    }
    const door=foot(.27)+.05;
    face(.235,.305,door,2.3,D+.05,TL.GCL,1);
    for(const u of [.235,.27,.305])bar(u-.003,u+.003,D,D+.13,door,2.3,TR.W);
    bar(.228,.312,D-.05,D+.42,door+2.3,.55,TR.W);
    // 띠창 아래 벽돌 허리와 위 네 층의 회색 판 기둥, 창턱 띠
    brick(.4,.80,low,y+fh*.28);
    brick(.4,.80,y+fh*.80,y+fh*.98);
    for(let j=0;j<=6;j++){const u=.404+.594*j/6;bar(u-.011,u+.011,.05,D+.16,y+fh*.98,top-y-fh*.98,TR.LG);}
    for(let f=1;f<SPEC[key].fl;f++)bar(.40,1,.05,D+.02,y+fh*f-.08,.92,TR.LG);
  }else if(key==="201"){
    const e=edgeFacing(P,[0,-1]),s=streetFacade(F,Tm,e.a,e.c,e.n),w=s.w;
    // The service facade has two rectangular grilles low in the stone wall.
    for(const t of [.28,.70]){
      const l=w*t-1.32,r=w*t+1.32,h=gh(...s.at(w*t,.10))+.88;
      s.panel(l,r,h,.78,.034,TL.DGRb);
      for(let j=0;j<8;j++)s.slab(l,r,.045,.11,h+.09*j,.031,TR.LG);
    }
  }
}
// 153동 우정원. 경영대 쪽에서 보이는 밝은 기둥과 두세 칸씩 묶인 녹색 창.
// 층수와 높이는 건축물대장, 창 폭과 깊이는 학교 사진 대조 기록으로 추정했다.
function woojeongHall(F,Tm,P,ground,S){
  const base=window.BuildingGeometry.perimeterGrade(P,gh),top=base+S.registeredHeight;
  const first=base+5.16,fh=(top-.68-first)/(S.fl-1),wall=TL.WHITE_END;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],n=outN(a,b,P),side=streetFacade(F,Tm,a,b,n);
    const w=side.w,bays=Math.max(1,Math.round(w/5.6)),narrow=w/bays<4.8;
    // 경영대 쪽 보도에서 서쪽으로 약 2.7 m 내려간다. 기둥 사이마다 기단 높이만 낮춘다.
    const span=w/bays,jamb=span*.106;
    const tile=narrow?window.CampusFacades60?.wallTile("132",TL.BGP,TL)
      :window.CampusFacades60?.wallTile("82",TL.MTL,TL);
    for(let k=0;k<bays;k++){
      const l=k*span,r=l+span,grade=gh(...side.at(l+span/2));
      const plinth=base+clamp(Math.round((grade-base)*2)*.5,-1.5,1),lo=Math.min(ground-.60,plinth-.30);
      side.panel(l,r,lo,plinth-lo,0,TL.STNb);
      policyWindows(F,Tm,side,n,l,r,plinth,first-plinth,1,wall,{
        glass:GLASS_START+1,width:.71,sill:.25,head:first-plinth-.39,depth:.65,
        verticals:narrow?[.5]:[1/3,2/3],horizontals:[.76],trim:TR.LG
      });
      // 위층 창틀은 기존 두 칸과 세 칸 창을 함께 쓰고 가까이 올 때만 입체로 올린다.
      if(k===0)side.panel(0,jamb,first,(S.fl-1)*fh,0,wall);
      side.panel(r-jamb,Math.min(w,r+jamb),first,(S.fl-1)*fh,0,wall);
      for(let floor=1;floor<S.fl;floor++){
        side.panel(l+jamb,r-jamb,first+(floor-1)*fh,fh,0,tile??TL.WTE);
      }
    }
    count+=bays*S.fl;
  }
  ring(Tm,P,.19,first-.34,first+.08,TR.W);
  flat(Tm,P,top-.68,S.roofT);
  ring(Tm,P,.09,top-.68,top,TR.W,top-.68);
  return {top,count};
}

function cjCenter(F,Tm,P,y,S){
  // 152동은 서울대 국제협력본부의 안내에 나온 2층 유리 건물. 동쪽 끝은 열린 차양 아래의 진입 공간이다.
  const {at,rect,w,d,ry,u}=facilityFrame(P,[.99986,-.0168],[.0168,.99986]);
  const fh=S.fh,top=y+2*fh, end=w-1.1,lobby=w-7.2;
  const ground=rect(.80,1.05,lobby,d-1.05),upper=rect(.15,.35,w-5.0,d-.35);
  let count=walls(F,ground,y,-1,1,fh,(e,k,nb,f)=>{
    if(f<0)return TL.CJ_STONE;
    return e.n[0]>.85&&k<nb/2?TL.BRNb:TL.GCL;
  });
  count+=walls(F,upper,y,1,2,fh,()=>TL.GCL,{bay:2.85});
  ring(Tm,upper,.16,y+fh-.42,y+fh+.16,TR.DG);
  flat(Tm,upper,top+.1,TR.DG);ring(Tm,upper,.42,top-.12,top+.31,TR.DG);
  for(const z of [.10,d-.10])boxT(Tm,at((lobby+end)/2,z),top-.14,end-lobby+.7,.49,.53,ry,TR.DG);
  boxT(Tm,at(end,d/2),top-.14,.54,.49,d+.35,ry,TR.DG);
  for(let i=1;i<=6;i++)boxT(Tm,at(lobby+(end-lobby)*i/7,d/2),top,.18,.24,d,ry,TR.DG);
  for(const z of [1.0,d-1.0])boxT(Tm,at(end-.16,z),y-.2,.43,top-y+.12,.43,ry,TR.DG);
  // 자연석 문주와 낮은 명패 벽은 한쪽을 비워 로비로 들어가는 통로를 둔다.
  const stone=rect(end-.62,d*.54,end,d-.5);
  count+=walls(F,stone,y,0,1,fh*1.3,()=>TL.CJ_STONE,{bay:2.9});
  flat(Tm,stone,y+fh*1.30,TR.BE);
  const low=rect(end+.1,d*.57,end+.76,d-.55);
  count+=walls(F,low,y,0,1,1.48,()=>TL.CJ_STONE,{bay:2.7});
  flat(Tm,low,y+1.48,TR.BE);
  facilityFace(F,at(end+.78,d*.58),at(end+.78,d-.66),u,y+.19,y+1.34,TL.CJ_SIGN);
  boxF(F,Tm,at(lobby+.45,d*.34),y,1.05,fh-.2,d*.35,ry,TL.STO,TR.DG,fh);
  // In the north service lane, the glass sits above a planted retaining wall.
  // Its stepping stonework follows the lane while the shrubs share one draw.
  const planted=[],normal=[-u[1],u[0]].map(q=>-q);
  for(let j=0;j<15;j++){
    const l=.62+j*(w-5.2)/15,r=.62+(j+1)*(w-5.2)/15,p=at((l+r)/2,-.81);
    const toe=gh(...at((l+r)/2,-1.60))-.25,lid=Math.max(toe+1.8,y+1.08);
    facilityFace(F,at(l,-1.57),at(r,-1.57),normal,toe,lid,TL.STNb,2);
    boxT(Tm,p,lid-.10,r-l+.012,.14,1.55,ry,TR.LG);
    planted.push({x:p[0],z:p[1],y:lid+.80,width:3.30,height:1.86+(j%3)*.26,yaw:j*2.3});
  }
  if(window.WoodlandTrees){const hedge=WoodlandTrees.instances("broad",planted,true);hedge.name="cj-lane-planting";activeBuilding().mesh.add(hedge);}
  surveyPaving(Tm,at,1.2,w-4,-7.55,-1.61,TR.RF);
  for(let u=2.2;u<w-4;u+=2.55)surveyPaving(Tm,at,u,u+.09,-6.50,-1.78,TR.W,.065);
  return {top:top+.35,count};
}
function scienceCenter(F,Tm,P,y,S){
  // 101동. 지상 6층, 저층 공용부 위 두 벽돌 동과 상층 보행교.
  const {at,rect,w,d,ry,v}=facilityFrame(P,[.68394,.72954],[.72954,-.68394]);
  const fh=S.fh,deck=y+2*fh,top=y+6*fh;
  const lobby=P.map(p=>{
    const isInnerCorner=p[1]>-129&&p[0]>-74;
    return isInnerCorner?[p[0]+v[0]*2.25,p[1]+v[1]*2.25]:p;
  });
  let count=walls(F,lobby,y,0,2,fh,(e,k,nb,f)=>f===0?TL.STO:TL.GCL);
  ring(Tm,P,.34,deck-.6,deck+.14,TR.RB,deck-.2);flat(Tm,P,deck+.04,TR.LG);
  const main=rect(.8,1.2,.584*w,d-1.15),end=rect(.791*w,.307*d,w-.35,d-.5);
  for(const wing of [main,end]){
    count+=walls(F,wing,y,2,6,fh,()=>TL.ASIA,{bay:2.85});
    for(let f=3;f<=6;f++)ring(Tm,wing,.10,y+f*fh-.08,y+f*fh+.06,TR.LG);
    flat(Tm,wing,top+.04,TR.RF);ring(Tm,wing,.10,top,top+.42,TR.RB,top+.1);
  }
  // Deep shade under the projecting dark eave and silver window heads
  // distinguishes the long brick lecture wing from the narrow stair tower.
  ring(Tm,main,.58,top-.41,top-.12,TR.DG);
  const link=rect(.582*w,d*.74,.793*w,d-.80);
  count+=walls(F,link,y,2,5,fh,()=>TL.GCL);
  flat(Tm,link,y+5*fh+.04,TR.LG);
  const len=(.791-.584)*w, cx=(.791+.584)*w/2, bridgeZ=d*.42, walk=y+5.25*fh;
  boxT(Tm,at(cx,bridgeZ),walk,len+.3,.29,2.15,ry,TR.DG);
  for(const dz of [-1,1]){
    for(const height of [.36,.98])boxT(Tm,at(cx,bridgeZ+dz),walk+height,len,.055,.055,ry,TR.DG);
    for(let i=0;i<=6;i++)boxT(Tm,at(cx+len*(i/6-.5),bridgeZ+dz),walk+.28,.045,.72,.045,ry,TR.LG);
  }
  // 옥상에서 내려다본 큰 동의 도로 쪽 상부 발코니, 작은 동 모서리의 동 번호판.
  const fa=at(2.1,1.12),fb=at(.57*w,1.12);
  facilityFace(F,fa,fb,[-v[0],-v[1]],top-1.64,top-.22,TL.GCL,7);
  boxT(Tm,at(.292*w,1.08),top-.24,.55*w,.22,1.0,ry,TR.DG);
  const ea=at(w-2.65,.307*d-.05),eb=at(w-.42,.307*d-.05);
  facilityFace(F,ea,eb,[-v[0],-v[1]],top-.58,top+.18,TL.ASIA_SIGN);
  cylinder(F,Tm,at(w-1.2,.307*d+.35),.42,y,deck-.37,TL.STL,TR.LG);
  return {top:top+.42,count};
}
function lotteCenter(F,Tm,P,y,S){
  // 온고당 준공 자료. 남북 연구동 사이의 채광 아트리움은 동서로 열리고 동측이 주출입구다.
  const {at,rect,w,d,ry,u}=facilityFrame(P,[1,0],[0,1]),fh=S.fh,top=y+S.fl*fh;
  const end=w-4.6,north=d*.292,south=d*.727;
  const wings=[rect(.3,.1,end,north),rect(.3,south,end,d-.3)];
  let count=0;
  for(const wing of wings){
    count+=walls(F,wing,y,-1,S.fl,fh,(e,k,nb,f)=>{
      if(Math.abs(e.n[0])>.7)return e.n[0]>.7&&f===0?TL.GCL:TL.REDb;
      if(f===0)return TL.STO;
      return f<=2?(k%4===0?TL.REDb:TL.GCL):(k%4===0?TL.REDb:TL.GBL);
    });
    for(let f=1;f<=S.fl;f++)ring(Tm,wing,.085,y+f*fh-.09,y+f*fh+.05,TR.LG);
    flat(Tm,wing,top+.12,TR.RF);ring(Tm,wing,.09,top,top+.34,TR.RB,top+.1);
  }
  // 남, 북면은 교수실이 층별로 다른 깊이로 돌출하고, 사이에는 열린 라운지가 보인다.
  for(const [z,sign] of [[.10,-1],[d-.30,1]]){
    for(let level=3;level<6;level++){
      const runs=level===4?[.27,.61]:[.17,.45,.76];
      for(const t of runs){
        const width=5.6,depth=level===5?1.08:1.62, cy=y+level*fh;
        boxF(F,Tm,at(end*t,z+sign*(depth*.5-.10)),cy,width,fh-.16,depth,ry,TL.GBL,null,fh);
        for(const dx of [-width/2,width/2])boxT(Tm,at(end*t+dx,z+sign*.6),cy,.22,fh,depth+.4,ry,TR.LG);
        boxT(Tm,at(end*t,z+sign*.52),cy-.08,width+.33,.24,depth+.55,ry,TR.LG);
      }
    }
  }
  const core=rect(3.5,north-.03,end-3.9,south+.03);
  count+=walls(F,core,y,-1,6,fh,()=>TL.GCL);
  flat(Tm,core,top-.03,TR.LG);
  boxF(F,Tm,at(end*.51,(north+south)/2),top-.01,end*.74,.82,(south-north)*.66,ry,TL.GTE,null,.82);
  boxT(Tm,at(end*.51,(north+south)/2),top+.82,end*.76,.17,(south-north)*.69,ry,TR.LG);
  const lobby=rect(end-4.1,north+.35,w-.12,south-.35);
  count+=walls(F,lobby,y,0,1,fh,()=>TL.GTE);
  count+=walls(F,lobby,y,1,3,fh,()=>TL.DGRb);
  facilityFace(F,at(w-.08,north+.35),at(w-.08,south-.35),u,y+fh*1.15,y+fh*2.68,TL.LOTTE_SIGN);
  for(const extension of [[end-3.7,w-.05,3],[end-3.7,end+.77,5],[.1,3.7,3],[.1,3.7,5]]){
    const [x0,x1,f]=extension,deep=x1-x0,cy=y+f*fh;
    boxT(Tm,at((x0+x1)/2,(north+south)/2),cy,deep+.30,.28,south-north+.25,ry,TR.LG);
    const face=x1>end/2?x1:x0;
    boxT(Tm,at(face,(north+south)/2),cy+1.1,.07,.07,south-north,ry,TR.DG);
    for(let k=0;k<=8;k++)boxT(Tm,at(face,north+(south-north)*k/8),cy+.26,.045,.88,.045,ry,TR.LG);
  }
  // Concrete plinth on the west parking side, with four narrow high lights.
  const west=[at(.04,north+.1),at(.04,south-.1)],n=[-u[0],-u[1]];
  const face=streetFacade(F,Tm,west[0],west[1],n);
  face.panel(0,face.w,y-fh,fh*1.49,.16,TL.STNb,4);
  for(let i=0;i<4;i++){const l=face.w*(.13+i*.21);face.panel(l,l+.52,y-.93,1.36,.19,GLASS_START+2);}
  for(const z of [north*.58,south+(d-south)*.46]){
    // 막힌 박공의 좁고 연속된 청록 세로창
    for(let f=0;f<6;f++)facilityFace(F,at(end+.04,z-.57),at(end+.04,z+.57),u,y+f*fh+.05,y+(f+1)*fh-.10,TL.GTE);
  }
  for(const z of [1.0,north-.75,south+.75,d-1.0])boxT(Tm,at(end+.13,z),y,.49,fh,.49,ry,TR.LG);
  return {top:top+.99,count};
}
function environmentDeck(F,Tm,P){
  const a=P[9],c=P[8],n=outN(c,a,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
  const foot=gh(...s.at(w*.7,4.12)),deck=foot+2.35,cover=deck+2.85;
  s.slab(0,w,-.03,4.35,deck-.24,.24,TR.LG);
  s.panel(0,w,foot-.2,deck-foot,3.92,TL.BRNb,5);
  // Keep an open utility bay in the return and a separate flight beside it.
  for(let j=0;j<=5;j++){
    const u=j*w/5;
    s.slab(u-.07,u+.07,4.09,4.24,deck,cover-deck,TR.BR);
    s.slab(u-.075,u+.075,-.03,4.30,cover-.12,.12,TR.BR);
  }
  for(let i=0;i<=8;i++)s.slab(0,w,.48*i-.03,.48*i+.03,cover-.07,.08,TR.BR);
  for(const y of [.22,.53,.85])s.slab(0,w,4.08,4.13,deck+y,.041,TR.LG);
  const steps=14;
  for(let i=0;i<steps;i++){
    const u=w+3.70*(1-(i+.5)/steps),y=foot+(deck-foot)*(i+1)/steps;
    s.slab(u-.14,u+.14,2.99,4.35,foot-.09,y-foot+.09,TR.LG);
    if(i%3===0)s.slab(u-.035,u+.035,4.28,4.34,y,.90,TR.BR);
    s.slab(u-.14,u+.14,4.26,4.35,y+.88,.07,TR.BR);
  }
}
// 신관의 외피는 마감 칸에 없는 빛깔이라 흰 칸에 색을 곱해 그린 뒤 같은 재질(Tm)에 이어 붙인다. 그리기 호출은 늘지 않는다.
const linearRGB=hex=>{const c=[16,8,0].map(k=>(parseInt(hex.slice(1),16)>>k&255)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return [c[0]/.84,c[1]/.82,c[2]/.77];};
function tinted(Tm){
  const acc=window.BuildingGeometry.acc(true),t=trimUV(TR.W,.5,.5);
  const face=(q,n,c,k)=>quad(acc,...q.map(p=>[...p,...n,...t,c[0]*k,c[1]*k,c[2]*k]));
  function box(s,l,r,d0,d1,y,h,c){
    if(r-l<.01||h<.01)return;const o=s.at(0),x=s.at(1),m=s.at(0,1),t3=[x[0]-o[0],0,x[1]-o[1]],n3=[m[0]-o[0],0,m[1]-o[1]],P=(u,d,v)=>{const q=s.at(u,d);return [q[0],y+v,q[1]];};
    face([P(l,d1,0),P(r,d1,0),P(r,d1,h),P(l,d1,h)],n3,c,.94);
    face([P(r,d1,0),P(r,d0,0),P(r,d0,h),P(r,d1,h)],t3,c,.90);face([P(l,d0,0),P(l,d1,0),P(l,d1,h),P(l,d0,h)],t3.map(v=>-v),c,.90);
    face([P(l,d1,h),P(r,d1,h),P(r,d0,h),P(l,d0,h)],[0,1,0],c,1);face([P(l,d0,0),P(r,d0,0),P(r,d1,0),P(l,d1,0)],[0,-1,0],c,.6);
  }
  const plate=(s,l,r,d,y,h,c,k=1)=>{const o=s.at(0),m=s.at(0,1),P=(u,v)=>{const q=s.at(u,d);return [q[0],y+v,q[1]];};face([P(l,0),P(r,0),P(r,h),P(l,h)],[m[0]-o[0],0,m[1]-o[1]],c,k);};
  const flush=()=>{const at=Tm.p.length/3,n=acc.p.length/3;for(const k of ["p","n","u","c"])for(const v of acc[k])Tm[k].push(v);if(Tm.u1)for(let i=0;i<n*2;i++)Tm.u1.push(0);for(const v of acc.indices)Tm.indices.push(v+at);};
  return {box,plate,flush};
}
// 105동 신관(카카오 로드뷰 2026-08: 1213023541, 1213023535, 1213023528). 길 쪽 면은 북쪽 절반이 유리벽과 그 위 아연 비늘판,
// 남쪽 절반과 나머지 두 면은 짙은 청회색 세로 날개와 좁은 창, 적갈색 판이 섞인 외피다. 날개 윗끝은 들쭉날쭉하다.
function* geneticsAnnex(F,Tm,b,frame){
  const {at,coordinates,w,seam}=frame,depth=13.55;
  const P=[at(0,seam),at(w,seam),at(w,depth),at(0,depth)],groundP=[P[0],P[1],at(w,1.2),at(0,1.2)];
  const low=gh(...at(w+4,-4)),base=low+1.34,height=22.6,fh=3.25,fu=(height-fh)/5,top=base+height,level=f=>f?base+fh+(f-1)*fu:base;
  const ink=tinted(Tm),SLATE=linearRGB("#74818f"),SLATE2=linearRGB("#626e7c"),RUST=linearRGB("#8b6c63"),GROOVE=linearRGB("#6f5249"),ZINC=linearRGB("#95a3b4"),SEAM=linearRGB("#76838f");
  // 날개 외피: u 는 l 에서 r 까지, flip 이면 거울로 놓는다
  const skin=(s,l,r,flip,loggia)=>{
    const W=r-l,X=(a,b2)=>flip?[r-b2,r-a]:[l+a,l+b2],lo=level(1)-.12,mid=level(3)+.55,box=(a,b2,d0,d1,y,h,c)=>ink.box(s,...X(a,b2),d0,d1,y,h,c);
    for(let f=1;f<6;f++){const [a,b2]=X(0,W);s.panel(a,b2,level(f),fu,-.10,GLASS_START+2,Math.max(1,Math.round(W/1.7)));ink.box(s,a,b2,-.12,-.03,level(f)-.10,.42,SLATE2);}
    ink.box(s,...X(0,W),-.5,.02,lo-.28,.30,SLATE2);
    for(let q=0,k=0;q<W-.3;k++){
      const m=[[0,.92,.30,.7,SLATE],[1.42,3.42,.12,.1,RUST],[3.95,4.62,.52,.45,SLATE],[5.12,5.92,.34,.15,SLATE2],[6.42,7.62,.46,-.35,SLATE],[8.12,8.72,.56,.35,SLATE2],[9.2,10.1,.36,.05,SLATE],[10.62,11.55,.50,.55,SLATE]];
      for(const [a,b2,d,up,c] of m){const x0=q+a,x1=Math.min(W,q+b2);if(x1-x0<.35)continue;
        if(c===RUST){
          const hole=loggia===k?[level(2)+1.55,level(3)+1.10]:null,cut=hole?[[lo,hole[0]],[hole[1],top+up]]:[[lo,top+up]];
          for(const [y0,y1] of cut){box(x0,x1,-.08,d,y0,y1-y0,RUST);for(let y=y0+.5;y<y1-.1;y+=.55)ink.plate(s,...X(x0,x1),d+.012,y,.045,GROOVE);}
          if(hole){const [g0,g1]=X(x0-1.1,x1+.5);s.panel(g0,g1,hole[0],hole[1]-hole[0],-1.5,GLASS_START+2,2);box(x0-1.1,x1+.5,-1.5,.62,hole[0]-.16,.22,SLATE2);box(x0-1.1,x1+.5,-1.5,.62,hole[1]-.04,.22,SLATE2);
            for(const u of [x0-1.1,x1+.38])box(u,u+.12,-1.5,.60,hole[0],hole[1]-hole[0],SLATE2);s.panel(g0+.1,g1-.1,hole[0]+.10,.95,.56,GLASS_START+1,1);}
        }else{// 날개는 셋째 층 위에서 한 번 어긋난다
          const sh=(k*3+Math.round(a))%2?.22:-.18;box(x0,x1,-.08,d,lo,mid-lo,c);box(Math.max(0,x0+sh),Math.min(W,x1+sh),-.08,d+.04,mid+.16,top+up-mid-.16,c===SLATE?SLATE2:SLATE);
        }}
      q+=11.62;
    }
  };
  // 아연 비늘판: 세로로 긴 판을 반 장씩 어긋나게 잇는다
  const scales=(s,l,r,y0,y1)=>{ink.plate(s,l,r,.02,y0,y1-y0,ZINC);const n=Math.max(1,Math.round((r-l)/.95)),c=(r-l)/n;
    for(let k=0;k<=n;k++)ink.plate(s,Math.max(l,l+c*k-.018),Math.min(r,l+c*k+.018),.032,y0,y1-y0,SEAM);
    for(let k=0;k<n;k++)for(let y=y0+(k%2?.55:1.5);y<y1-.2;y+=1.9)ink.plate(s,l+c*k,l+c*(k+1),.034,y,.035,SEAM);};
  for(let i=0;i<P.length;i++){
    yield;
    const upperA=P[i],upperC=P[(i+1)%4],normal=outN(upperA,upperC,P),upper=streetFacade(F,Tm,upperA,upperC,normal);
    const a0=groundP[i],c0=groundP[(i+1)%4],n0=outN(a0,c0,groundP),g=streetFacade(F,Tm,a0,c0,n0),W=upper.w;
    const foot=Math.min(low,gh(...a0),gh(...c0))-.45;g.panel(0,g.w,foot,base-foot,0,TL.STNb);
    if(i===1){
      // u=0 이 북쪽(본관 쪽)인지에 따라 뒤집는다
      const near=coordinates(upper.at(0))[1]<seam+.2,U=(p,q)=>near?[p,q]:[W-q,W-p],[l,r]=U(0,12),bays=6,stile=(f,dep)=>{for(let k=0;k<=bays;k++){const u=l+(r-l)*k/bays;upper.slab(u-.04,u+.04,dep,.02,level(f),f?fu:fh,TR.LG);}};
      upper.panel(l,r,base,fh,-1.08,TL.STO,4);stile(0,-1.08);
      for(let f=1;f<4;f++){upper.panel(l,r,level(f),fu,-.16,TL.GCL,4);stile(f,-.18);for(const h of [fu*.30,fu-.10])upper.slab(l,r,-.18,.03,level(f)+h,.08,TR.LG);}
      const [zl,zr]=U(0,8.3),[gl,gr]=U(8.3,12);scales(upper,zl,zr,level(4),top);
      for(let f=4;f<6;f++){upper.panel(gl,gr,level(f),fu,-.16,GLASS_START+1,3);for(let k=0;k<=3;k++){const u=gl+(gr-gl)*k/3;upper.slab(u-.04,u+.04,-.18,.02,level(f),fu,TR.LG);}upper.slab(gl,gr,-.18,.03,level(f)+fu*.5,.08,TR.LG);}
      upper.slab(l,r,-.1,.10,level(4)-.12,.20,TR.LG);
      const [sl,sr]=U(12,W);skin(upper,sl,sr,near,0);
      const [cl,cr]=U(2.6,12.2);upper.slab(cl,cr,-1.1,3.9,base+2.95,.46,TR.DG);
      for(const u of [cl+.3,cr-.3]){const q=upper.at(u,3.55);upper.slab(u-.17,u+.17,3.38,3.72,Math.min(base,gh(...q)-.2),base+2.95-Math.min(base,gh(...q)-.2),TR.LG);}
    }else if(i===0){
      upper.panel(0,W,base,level(4)-base,0,TL.MTLb,7);scales(upper,0,W,level(4),top);
    }else{
      upper.panel(0,W,base-.60,fh+.60,-3.35,TL.STO,4);upper.slab(0,W,-3.38,.08,base+fh-.28,.28,TR.LG);
      for(const t of [.09,.51,.91]){const p=upper.at(t*W,-.46);cylinder(F,Tm,p,.34,gh(...p)-.2,base+fh,TL.WHITE_END,TR.W);}
      skin(upper,0,W,i===2?coordinates(upper.at(0))[0]>w/2:false,i===2?0:-1);
    }
  }
  yield;
  flat(Tm,[at(0,1.17),at(w,1.17),at(w,depth),at(0,depth)],base+fh-.13,TR.LG,.78,null,true);
  for(const u of [1.12,w*.43,w-1.25]){
    const p=at(u,depth-.62),floor=gh(...p);
    cylinder(F,Tm,p,.24,floor-.15,base+fh-.13,TL.WHITE_END,TR.W);
  }
  // The broad approach flight connects the high lobby to the east forecourt.
  // The service lane passes farther south underneath the overhanging floors.
  const doorV=seam+3.12,halfWidth=3.68,steps=8,run=.49,landing=1.05,toeU=w+landing+steps*run;
  const angle=Math.atan2(13.6,22.5);
  // The road-facing corner carries the brick end of the auditorium over the
  // raised garden terrace. The lane behind it stays open along the west side.
  const bayEnd=depth-2.85;
  const wing=[at(w-5.1,1.19),at(w,1.19),at(w,bayEnd),at(w-5.1,bayEnd)];
  for(let i=0;i<wing.length;i++){
    const a=wing[i],b=wing[(i+1)%wing.length],bottom=Math.min(gh(...a),gh(...b),base)-.30;
    const s=streetFacade(F,Tm,a,b,outN(a,b,wing));
    s.panel(0,s.w,bottom,base-bottom,-.04,TL.STNb);
    s.panel(0,s.w,base,fh,-.04,TL.STO,Math.max(1,Math.round(s.w/2.4)));
  }
  const terraceStart=doorV+halfWidth,terraceEnd=depth-.28,terraceWidth=3.9;
  const terrace=[at(w,terraceStart),at(w+terraceWidth,terraceStart),at(w+terraceWidth,terraceEnd),at(w,terraceEnd)];
  flat(Tm,terrace,base,TR.BR);
  for(let i=0;i<3;i++){
    const a=terrace[i],b=terrace[i+1],bottom=Math.min(low,gh(...a),gh(...b))-.45;
    const s=streetFacade(F,Tm,a,b,outN(a,b,terrace));
    s.panel(0,s.w,bottom,base-bottom,0,TL.STNb,Math.max(1,Math.round(s.w/2.1)));
    if(i>0)s.rail(0,s.w,base,0);
  }
  for(let j=0;j<steps;j++){
    const u=toeU-(j+.5)*run,p=at(u,doorV),toe=Math.min(low,gh(...p))-.22,lid=low+(base-low)*(j+1)/steps;
    boxT(Tm,p,toe,run+.008,lid-toe,2*halfWidth,angle,TR.LG);
  }
  boxT(Tm,at(w+landing/2,doorV),low-.21,landing+.02,base-low+.21,2*halfWidth,angle,TR.LG);
  ink.flush();
  yield;
  if(window.WoodlandTrees){
    const planting=[[w+1.5,5.5,6.4,3.6,base],[w+4.9,terraceStart+1.3,2.5,1.6,null],[w+5.1,6.9,1.4,1.3,null]];
    const garden=WoodlandTrees.instances("pine",planting.map(([u,v,height,width,level])=>{
      const [x,z]=at(u,v);return {x,z,y:(level??gh(x,z))-.05,height,width,color:0xc0cfb1};
    }));
    garden.name="genetics-entrance-garden";b.mesh.add(garden);
  }
  API.geneticsSteps=(x,z)=>{
    const [u,v]=coordinates([x,z]);
    if(v>=terraceStart&&v<=terraceEnd&&u>=w&&u<=w+terraceWidth)return base;
    if(Math.abs(v-doorV)>halfWidth||u<w-.09||u>toeU)return null;
    return u<w+landing?base:low+(base-low)*Math.min(steps,1+Math.floor((toeU-u)/run))/steps;
  };
  flat(Tm,P,top-.25,TR.RF);ring(Tm,P,.05,top-.12,top,TR.LG,top-.25);
  b.walkThrough=(x,z,pad=0)=>{
    const [u,v]=coordinates([x,z]);return (u>=-.1&&u<2.85-pad&&v>seam+1&&v<depth)||(v>depth-2.82+pad&&v<depth+.12&&u>1&&u<w-1);
  };
  return top;
}
// 132동(카카오 로드뷰 2026-08: 1213023559 동쪽 정면, 1213023551 남쪽 면, 1213022476 북쪽 면). 자리와 높이는 화면 점을 벽면 좌표로 옮겨 잰 것이다.
// 위 세 층은 화강석 띠와 띠창이 번갈고, 동쪽 면에는 층마다 뚫린 어두운 칸 둘, 가운데 두 층 높이 짙은 유리, 1층은 기둥 뒤로 들어간 유리와 붉은 화강석 차양이 있다.
function mediaInstitute(F,Tm,P,ground,S){
  const pink=TR.PK,W0=TL.BGP,STONE=TL.BGPb,ribbon=window.CampusFacades60?.wallTile("132",W0,TL)??W0,fh=S.fh;
  const east=edgeFacing(P,[.88,.47]),s=streetFacade(F,Tm,east.a,east.c,east.n),W=s.w,road=gh(...s.at(W/2,9))+.05,floor=road+.42;
  const p0=s.at(0),p1=s.at(1),yaw=Math.atan2(p1[1]-p0[1],p1[0]-p0[0]),row=f=>road+.10+fh*f,crown=row(4),top=crown+1.1,lintel=road+2.75,win=1.0,head=2.9;
  const post=(p,r,lo,hi,k)=>{for(let i=0;i<12;i++){const V=(j,y)=>{const a=j*Math.PI/6;return [p[0]+r*Math.cos(a),y,p[1]+r*Math.sin(a),Math.cos(a),0,Math.sin(a),...trimUV(pink,.5,.5),k];};quad(Tm,V(i,lo),V(i+1,lo),V(i+1,hi),V(i,hi));}};
  const pillar=(u,y,h)=>boxT(Tm,s.at(u,-.16),y,.46,h,.34,yaw,pink,.46);
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),side=streetFacade(F,Tm,a,c,n),w=side.w,front=i===east.i,north=n[1]<-.8,bays=Math.max(1,Math.round(w/BAYM));
    const low=Math.min(gh(...side.at(.3,.6)),gh(...side.at(w/2,.6)),gh(...side.at(w-.3,.6)))-.6;
    side.panel(0,w,crown,top-crown,0,STONE,bays);
    if(front)continue;
    const first=north?1:0;
    for(let f=first;f<4;f++){side.panel(0,w,row(f),fh,0,ribbon,bays);count+=bays;}
    for(let y0=low,y1=row(first);y0<y1-.05;){const h=Math.min(fh,y1-y0);side.panel(0,w,y1-h,h,0,STONE,bays);y1-=h;if(y1-y0<=.05)break;}
    if(north||n[1]>.8){// 동쪽 모서리의 짙은 적갈색 세로띠
      const u=Math.hypot(side.at(0)[0]-east.a[0],side.at(0)[1]-east.a[1])<1||Math.hypot(side.at(0)[0]-east.c[0],side.at(0)[1]-east.c[1])<1?.18:w-.18,q=side.at(u,.03);
      boxT(Tm,q,low,.36,crown+.35-low,.30,Math.atan2(side.at(1)[1]-side.at(0)[1],side.at(1)[0]-side.at(0)[0]),TR.BR,1.3);
    }
    if(n[1]>.8)letterFace(F,"132",side.at(w-2.0,.03),n,top-1.0,1.7,.78);
  }
  // 동쪽 정면
  const holes=[[10.0,13.6],[29.7,33.4]],tall=[19.3,23.9];
  s.panel(0,W,lintel,row(1)-lintel,0,STONE,Math.round(W/BAYM));
  for(let f=1;f<4;f++){
    const y=row(f),run=f===3?[[0,10],[13.6,29.7],[33.4,W]]:[[0,10],[13.6,tall[0]],[tall[1],29.7],[33.4,W]];
    for(const [l,r] of run){const k=Math.max(1,Math.round((r-l)/3.3));s.panel(l,r,y,fh,0,ribbon,k);count+=k;}
    for(const [l,r] of holes){
      s.panel(l,r,y,win,0,STONE,1);s.panel(l,r,y+head,fh-head,0,STONE,1);s.panel(l,r,y+win,head-win,-1.7,TL.DGRb,1);
      s.slab(l,r,-1.7,-.01,y+win-.1,.1,TR.LG);s.slab(l,r,-1.7,-.01,y+head,.1,TR.DG);
      for(const u of [l,r]){s.slab(u-.06,u+.06,-1.7,-.34,y+win,head-win,TR.LG);pillar(u,y+win,head-win);}
    }
  }
  {// 2층과 3층을 잇는 짙은 유리 칸
    const [l,r]=tall,y=row(1),lo=y+win-.25,hi=row(2)+head;
    s.panel(l,r,y,lo-y,0,STONE,1);s.panel(l,r,lo,hi-lo,-.30,GLASS_START+2,3);s.panel(l,r,hi,row(3)-hi,0,STONE,1);
    s.slab(l,r,-.30,0,lo-.06,.06,TR.LG);
    for(let k=0;k<=3;k++){const u=l+(r-l)*k/3;s.slab(u-.05,u+.05,-.32,-.14,lo,hi-lo,TR.BR);}
    for(const h of [1.25,2.9,hi-lo-1.45])s.slab(l,r,-.31,-.17,lo+h,.10,TR.BR);
    for(const u of [l,r])pillar(u,lo,hi-lo);
  }
  // 들어간 1층: 유리벽과 분홍 화강석 원기둥, 양 끝은 돌판
  s.panel(0,W,floor-1.2,lintel-floor+1.2,-3.3,TL.STO,Math.round(W/BAYM));
  s.slab(0,W,-3.3,0,lintel-.08,.10,TR.LG);s.slab(0,W,-3.3,-.04,floor-.3,.3,TR.LG);
  for(const [l,r] of [[0,14.6],[14.6,30.6],[30.6,W]]){const lo=Math.min(gh(...s.at(l+.2,.5)),gh(...s.at((l+r)/2,.5)),gh(...s.at(r-.2,.5)))-.6;if(lo<floor)s.panel(l,r,lo,floor-lo,-.03,STONE,Math.round((r-l)/BAYM));}
  for(const u of [.45,5.0,9.8,13.7,18.4,24.8,30.2,34.6,39.3,W-.45]){const q=s.at(u,-.42);post(q,.38,floor-.1,lintel,.46);}
  for(const [l,r] of [[.95,4.5],[5.5,9.3],[35.1,38.8],[39.8,W-.95]])s.panel(l,r,floor-.9,lintel-floor+.55,-.40,STONE,1);
  // 현관 차양: 붉은 화강석 두른 두꺼운 판, 밝은 두겁, 앞의 원기둥 둘. 넓은 계단 세 단과 오른쪽 경사로 난간
  const cl=18.8,cr=29.8,deep=5.6,under=road+3.12;
  boxT(Tm,s.at((cl+cr)/2,deep/2),under,cr-cl,1.28,deep,yaw,pink,.40);
  s.slab(cl-.12,cr+.12,0,deep+.12,under+1.28,.26,TR.CR);s.slab(cl+.05,cr-.05,.02,deep-.05,under-.07,.08,TR.CR);
  for(const u of [19.7,24.9]){const q=s.at(u,4.9);post(q,.43,gh(...q)-.3,under,.30);}
  {const lo=Math.min(gh(...s.at(14.8,6)),gh(...s.at(30.4,6)),gh(...s.at(22,6)))-.4;s.slab(14.6,30.6,-.02,6.1,Math.min(lo,floor-.5),floor-Math.min(lo,floor-.5),TR.LG);}
  for(let j=0;j<2;j++)s.slab(15.2,25.0,6.1+.36*j,6.46+.36*j,floor-1.1,1.1-.14*(j+1),TR.LG);
  s.slab(14.3,14.75,.1,6.9,floor-.9,1.62,TR.CR);
  for(const d of [5.0,6.9]){for(const h of [.45,.88])s.slab(25.4,33.2,d-.03,d+.03,floor+h-.1,.06,TR.LG);for(let u=25.4;u<33.3;u+=1.3)s.slab(u-.03,u+.03,d-.03,d+.03,floor-.6,1.42,TR.LG);}
  s.slab(25.2,33.4,5.0,6.9,floor-1.1,.95,TR.LG);
  flat(Tm,P,top-.35,TR.RF);ring(Tm,P,.06,top-.14,top,TR.LG,top-.35);
  return {top,count};
}
SPEC["132"].exterior=mediaInstitute;
SPEC["101"].exterior=scienceCenter;
SPEC["152"].exterior=cjCenter;
SPEC["152-1"].exterior=lotteCenter;
SPEC["153"].exterior=woojeongHall;
function* admissionsHall(F,Tm,P,unused,S){
  const edge=edgeFacing(P,[0,1]),u=[(edge.c[0]-edge.a[0])/edge.L,(edge.c[1]-edge.a[1])/edge.L];
  const at=(t,d)=>[edge.a[0]+u[0]*t*edge.L+edge.n[0]*d,edge.a[1]+u[1]*t*edge.L+edge.n[1]*d];
  const base=gh(...at(.5,.2))+.05,fh=S.fh,roof=base+fh*S.fl,ry=Math.atan2(u[1],u[0]);
  const bay=(l,r,back,lo,hi,tile,count=1)=>{
    const rows=Math.max(1,Math.round((hi-lo)/fh));
    const columns=Math.max(count,Math.round(edge.L*(r-l)/BAYM));
    for(let f=0;f<rows;f++)facilityFace(F,at(l,back),at(r,back),edge.n,lo+(hi-lo)*f/rows,lo+(hi-lo)*(f+1)/rows,tile,columns);
  };
  let count=walls(F,P,base,-2,5,fh,(e,k,nb,f)=>e.i===edge.i?-1:f<0?TL.REDb:TL.RED);
  // Two brick blocks surround the glass stair. Each contains a stack of deep open loggias.
  for(const [l,r] of [[0,.275],[.725,1]])bay(l,r,0,base,roof,TL.REDb,2);
  for(const [l,r] of [[.275,.365],[.635,.725]]){
    bay(l,r,0,base,roof,TL.REDb);
    for(const t of [l,r])boxT(Tm,at(t,-.91),base,.12,roof-base,1.85,ry,TR.RB,.78);
  }
  for(let floor=0;floor<S.fl;floor++){
    yield;
    const bottom=base+floor*fh,hi=bottom+fh;
    bay(.43,.57,-.80,bottom,hi,floor===0?TL.STO:TL.GTE);
    if(floor>0){
      for(const t of [.465,.50,.535])boxT(Tm,at(t,-.67),bottom,.045,fh,.073,ry,TR.DG);
      for(const t of [.32,.67])boxT(Tm,at(.5,-.67),bottom+fh*t,edge.L*.14,.05,.07,ry,TR.DG);
    }
    for(const [l,r] of [[.365,.43],[.57,.635]]){
      bay(l,r,-1.80,bottom,hi,TL.STO);
      boxT(Tm,at((l+r)/2,-.86),bottom-.06,(r-l)*edge.L,.15,1.84,ry,TR.BE);
      if(floor>0){
        boxT(Tm,at((l+r)/2,-.18),bottom+.94,(r-l)*edge.L,.055,.06,ry,TR.LG);
        for(const t of [.12,.5,.88])boxT(Tm,at(l+(r-l)*t,-.18),bottom,.035,.96,.035,ry,TR.LG);
      }
    }
  }
  bay(.313,.687,0,base+2.85,base+3.72,TL.REDb,2);
  facadeLettering(F,"150",at(.5,.05),edge.n,base+2.90);
  letterFace(F,"150-N",at(.835,.012),edge.n,roof-.98,1.35,.66);
  // Perforated brick vents form square fields on the two solid front wings.
  for(const t of [.165,.835])for(let f=1;f<5;f++){
    yield;
    const y=base+f*fh+1.21,side=1.32;
    boxT(Tm,at(t,.011),y,side,side,.029,ry,TR.BR,.59);
    for(let row=0;row<8;row++)for(let col=0;col<6;col++){
      const x=(col-2.5+(row%2-.5)*.32)*.197;
      boxT(Tm,at(t+x/edge.L,.046),y+.051+row*.155,.131,.080,.071,ry,TR.RB,.95);
    }
  }
  for(const t of [.405,.595]){
    boxT(Tm,at(t,-.97),base,.08,2.81,.08,ry,TR.LG);
    boxT(Tm,at(t,-.91),base+1.05,.05,.39,.04,ry,TR.LG);
  }
  flat(Tm,P,roof,TR.RF);ring(Tm,P,.10,roof-.1,roof+.18,TR.BE);
  for(const t of [.205,.795]){
    const width=edge.L*.27,center=at(t,-3.65);
    boxF(F,Tm,center,roof,width,2.35,5.0,ry,TL.GCL,TR.LG,2.35);
    // Shallow pitched steel caps project over both glazed stair heads.
    const top=[[t-width/edge.L*.56,roof+2.55],[t,roof+3.12],[t+width/edge.L*.56,roof+2.55]];
    for(let i=0;i<2;i++){
      const v=(j,d)=>{const [x,z]=at(top[j][0],d);return[x,top[j][1],z,0,1,0,...trimUV(TR.DG,j-i,d===-.78?0:1),1];};
      quad(Tm,v(i,-.78),v(i+1,-.78),v(i+1,-6.46),v(i,-6.46));
    }
  }
  return {top:roof+3.12,count:count+32};
}
SPEC["150"].exterior=staged(admissionsHall);

function* publicPolicyAnnex(F,Tm,P,ground,S){
  // Surveyed footprint has a high L-shaped block and a low pavilion across the courtyard.
  const o=P[10],v0=P[9],length=Math.hypot(v0[0]-o[0],v0[1]-o[1]),ux=(v0[0]-o[0])/length,uz=(v0[1]-o[1])/length;
  const at=(u,v)=>[o[0]+ux*u-uz*v,o[1]+uz*u+ux*v];
  const bridge=gh(...P[1])+1.52,fh=S.fh,mainTop=bridge+S.fl*fh,brick=TL.BTL_BLANK;
  const high=[[0,0],[length,0],[length,45.4],[37.4,45.4],[37.4,32.7],[37.4,20],[0,20]].map(([u,v])=>at(u,v));
  const pavilion=[[18.95,32.7],[37.4,32.7],[37.4,45.4],[18.95,45.4]].map(([u,v])=>at(u,v));
  // The street-side brick wing continues at full width up to the pavilion junction.
  let count=0;
  for(let i=0;i<high.length;i++){
    const a=high[i],c=high[(i+1)%high.length],n=outN(a,c,high),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const north=i===0,east=i===1,hinge=i===4||i===5,inner=hinge||i===3,end=i===6;
    const join=i===3;
    const bays=Math.max(1,Math.round(w/(inner?5.1:5.85))),sash=inner?[.35,.67]:[.5];
    for(let f=-2;f<S.fl;f++){
      const y=bridge+f*fh;
      if(y+fh<Math.min(gh(...a),gh(...c))-.28)continue;
      if(join&&y+fh<=bridge+fh*1.31)continue; // shared wall with the planted-court pavilion
      if(east){
        // The east road sees tan brick, a projecting brick stair blade and a
        // small pale return wing. Their rooflines and window rhythms differ.
        const nearNorth=Math.hypot(s.at(0)[0]-high[1][0],s.at(0)[1]-high[1][1])<1;
        const l=nearNorth?0:w*.74,r=nearNorth?w*.26:w,edge=nearNorth?r:l;
        const face=streetFacade(F,Tm,s.at(l,.68),s.at(r,.68),n);
        policyWindows(F,Tm,face,n,0,r-l,y,fh,2,TL.WHITE_END,{width:.52,sill:.98,head:fh-.68,glass:GLASS_START+2,verticals:[],horizontals:[]});
        policyWindows(F,Tm,s,n,nearNorth?r:0,nearNorth?w:l,y,fh,6,brick,{width:.72,sill:1.0,head:fh-.66,verticals:[.45],horizontals:[]});
        const thickness=.52;
        for(const u of [edge-.26,edge+.26]){
          const v=s.at(u,1.65),p=s.at(u,-.02),normal=[(v[1]-p[1])/1.67,(p[0]-v[0])/1.67].map(a=>a*(u<edge?-1:1));
          facilityFace(F,p,v,normal,y,y+fh+(f===4?2.2:0),brick);
        }
        s.panel(edge-thickness/2,edge+thickness/2,y,fh+(f===4?2.2:0),1.65,brick);
        if(f===4)s.slab(l,r,-.06,.86,y+fh-.12,.25,TR.W);
      }else if(i===2||end){
        // Cream/white end wall with narrow stacked stair lights and a blue high number.
        if(w>5)policyWindows(F,Tm,s,n,0,w,y,fh,Math.max(1,Math.floor(w/6.5)),TL.WHITE_END,{width:.39,sill:.95,head:2.55,verticals:[],horizontals:[.28]});
        else s.panel(0,w,y,fh,0,brick);
        if(end&&f===4)letterFace(F,"57-1",s.at(.59*w,.02),n,y+2.58,4.8,1.03);
      }else{
        let l=0,r=w;
        if(hinge){
          // Recessed glass return at the inside corner of the two wings.
          const corner=at(37.4,20),first=Math.hypot(...s.at(0).map((q,k)=>q-corner[k]))<1;
          l=first?0:w-Math.min(w*.29,4.4);r=first?Math.min(w*.29,4.4):w;
          s.panel(l,r,y,fh,-.32,TL.GCL,2);
          s.slab(l,l+.09,-.34,.03,y,fh,TR.LG);s.slab(r-.09,r,-.34,.03,y,fh,TR.LG);
          s.slab(l,r,-.34,.02,y-.025,.075,TR.LG);
          [l,r]=first?[r,w]:[0,l];
        }
        // The upper four storeys are brick. The entrance floor and the visible
        // basement use pale panels in the school's courtyard photograph.
        if(join){
          const strip=.76*w;
          policyWindows(F,Tm,s,n,l,strip,y,fh,1,f<=0?TL.WHITE_END:brick,{width:.78,sill:1.25,head:2.69,verticals:[.34,.67],horizontals:[]});
          s.panel(strip,w,y,fh,0,f<=0?TL.WHITE_END:brick,2);
          s.panel(strip,strip+.57,y,fh,-.11,TL.GCL);
        }else{
          policyWindows(F,Tm,s,n,l,r,y,fh,bays,f<=0?TL.WHITE_END:brick,{
            width:inner?.85:.68,sill:inner?1.29:.96,head:inner?2.72:fh-.58,verticals:sash,horizontals:[],glass:GLASS_START+2});
        }
      }
      s.slab(0,w,-.055,.12,y-.03,.13,TR.W);
      count+=bays;yield;
    }
    s.slab(0,w,-.08,.32,mainTop-.22,.24,TR.W);
    if(inner||north){
      for(let j=0;j<=bays;j++){const t=w*j/bays;s.slab(t-.047,t+.047,-.32,-.21,mainTop,.68,TR.LG);}
      s.slab(0,w,-.50,.57,mainTop+.68,.16,TR.W);
    }
  }
  flat(Tm,high,mainTop,TR.RF);ring(Tm,high,.08,mainTop-.12,mainTop+.29,TR.W);
  const lowTop=bridge+fh*1.31;
  for(let i=0;i<pavilion.length;i++){
    if(i===1)continue;
    const a=pavilion[i],c=pavilion[(i+1)%4],n=outN(a,c,pavilion),s=streetFacade(F,Tm,a,c,n);
    const floor=ground-1;
    s.panel(0,s.w,floor,bridge-floor,0,brick,Math.ceil(s.w/3.8));
    if(i===2){
      s.panel(0,s.w,bridge,lowTop-bridge-.50,0,brick,Math.ceil(s.w/3.3));
      letterFace(F,"57-1-low",s.at(s.w*.46,.025),n,lowTop-2.1,4.0,1.25);
    }else s.panel(0,s.w,bridge,lowTop-bridge-.50,-.25,TL.GCL,Math.ceil(s.w/2.65));
    s.slab(0,s.w,-.27,.13,lowTop-.50,.50,TR.W);
    if(i!==2)for(let j=0;j<=Math.ceil(s.w/3);j++){const x=s.w*j/Math.ceil(s.w/3);s.slab(x-.065,x+.065,-.29,.025,bridge,lowTop-bridge-.50,TR.LG);}
  }
  flat(Tm,pavilion,lowTop,TR.LG);ring(Tm,pavilion,.24,lowTop-.14,lowTop+.14,TR.W);
  const rotation=Math.atan2(uz,ux);
  for(let k=0;k<16;k++)boxT(Tm,at(19.4+k*1.16,39.1),lowTop+.014,.045,.035,12.25,rotation,TR.W);
  for(let j=0;j<11;j++)boxT(Tm,at(28.16,33.2+j*1.16),lowTop+.015,18.12,.034,.047,rotation,TR.W);
  surveyPaving(Tm,at,1.1,36.8,20.15,32.5,TR.BR);
  return {top:mainTop+2.2,count};
}
SPEC["57-1"].exterior=staged(publicPolicyAnnex);

function* daelimHall(F,Tm,P,base,S){
  const front=edgeFacing(P,[0,1]),north=edgeFacing(P,[0,-1]),fh=S.fh;
  const top=base+S.fl*fh,brick=TL.DAELIM,glass=GLASS_START+2;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P);
    const {w,at,panel,slab,rail}=streetFacade(F,Tm,a,c,n);
    const cells=i===front.i?9:i===north.i?8:1,bay=w/cells;
    count+=cells*S.fl;
    if(cells===1){
      // Both end walls carry the high number. The east one has a narrow vertical stair slot.
      for(let f=0;f<S.fl;f++){
        const y=base+f*fh,slot=i===((front.i+1)%P.length);
        if(slot){
          panel(0,.49*w,y,fh,0,brick,3);panel(.59*w,w,y,fh,0,brick,2);
          panel(.49*w,.59*w,y,fh,-.13,TL.STO);
        }else panel(0,w,y,fh,0,brick,Math.round(w/3.6));
        slab(0,w,-.025,.035,y, .13,TR.LG);
      }
      letterFace(F,"137-2",at(w*(i===((front.i+1)%P.length)?.16:.84),.02),n,top-2.15,4.18,1.24);
      continue;
    }
    for(let f=0;f<S.fl;f++)for(let j=0;j<cells;j++){
      if(j===0)yield;
      const l=j*bay,r=l+bay,y=base+f*fh,south=i===front.i;
      // The main opening is three storeys high with a continuous glass wall at the back.
      if(south&&j>=6&&j<=7&&f>=1&&f<=3){
        const lo=base+fh,depth=3.9;
        panel(l,r,y,fh-.59,-depth,TL.GCL,2);
        panel(l,r,y+fh-.59,.59,-depth,TL.STNb,2);
        if(j===6&&f===1){
          slab(l,l+.10,-depth,0,lo,3*fh,TR.BR);
          slab(l+2*bay-.10,l+2*bay,-depth,0,lo,3*fh,TR.BR);
          slab(l,l+2*bay,-depth,.025,lo-.15,.17,TR.LG);
          slab(l,l+2*bay,-depth,.025,lo+3*fh-.22,.22,TR.LG);
          rail(l+.14,l+2*bay-.14,lo,.015);
          // Low eastward flight is visible inside the two-bay opening.
          for(let step=0;step<9;step++){
            const u=l+bay+step*.32;
            slab(u,u+.32,-depth,-1.0,lo, .16*(step+1),TR.LG);
          }
        }
        continue;
      }
      const terrace=south&&((f>=3&&j===1)||(f===1&&j===2)||(f===2&&j===3)||(f===4&&j===4))||
        !south&&f>=1&&((j===2&&f>1)||(j===5&&f<4));
      if(terrace){
        const d=1.75;
        panel(l,r,y,fh,-d,TL.STO);
        slab(l,l+.10,-d,0,y,fh,TR.BE);slab(r-.10,r,-d,0,y,fh,TR.BE);
        const notch=south&&j===1&&f>=3;
        if(!notch||f===3){
          slab(l,r,-d,.02,y-.12,.14,TR.LG);
          rail(l+.09,r-.09,y,0);
        }
        if(!notch)slab(l,r,-d,.02,y+fh-.20,.20,TR.LG);
        continue;
      }
      if(f===0){
        panel(l,r,y,fh,-.78,TL.STO,2);
        slab(l,l+.27,-.8,0,y,fh,TR.LG);
        slab(l,r,-.8,.05,y+fh-.39,.39,TR.LG);
      }else if(south&&f===4&&j>=6&&j<=7){
        panel(l,r,y,fh,0,brick,2);
      }else{
        const left=l+bay*.095,right=r-bay*.095,sill=.62,head=fh-.34;
        panel(l,left,y,fh,0,brick);panel(right,r,y,fh,0,brick);
        panel(left,right,y,sill,0,brick,2);
        panel(left,right,y+head,fh-head,0,brick,2);
        panel(left,right,y+sill,head-sill,-.18,glass);
        for(const u of [left,(left+right)*.5,right])slab(u-.045,u+.045,-.20,.01,y+sill,head-sill,TR.DG);
        for(const h of [sill,head-.51,head])slab(left,right,-.20,.015,y+h-.03,.06,TR.LG);
      }
      if(f>0)slab(l,r,-.05,.05,y-.08,.16,TR.LG);
    }
  }
  const roof=P.slice(),cut=streetFacade(F,Tm,front.a,front.c,front.n),bay=front.L/9;
  roof.splice(front.i+1,0,cut.at(bay),cut.at(bay,-1.75),cut.at(2*bay,-1.75),cut.at(2*bay));
  flat(Tm,roof,top,TR.LG);
  ring(Tm,roof,.07,top-.16,top+.19,TR.LG);
  for(let i=0;i<roof.length;i++){
    const a=roof[i],c=roof[(i+1)%roof.length],side=streetFacade(F,Tm,a,c,outN(a,c,roof));
    side.rail(0,side.w,top-.05,-.12);
  }
  const {rect,w,d}=facilityFrame(P,[.99792,-.06443],[.06443,.99792]);
  const head=rect(w*.25,d*.20,w*.65,d*.41);
  walls(F,head,top,0,1,.65,()=>TL.STNb);flat(Tm,head,top+.65,TR.RF);
  return {top:top+.85,count};
}
SPEC["137-2"].exterior=staged(daelimHall);

// DMP's 2017 completion photos show a glazed head with a white open roof
// screen, attached to the narrower red wing at the old hospital forecourt.
function vetHall(F,Tm,P,base,S){
  const west=[[175.7,-621],[191.1,-581.3],[200,-584.7],[209.2,-560.9],[229.6,-568.8],[223,-585.9],[221,-601.4],[208.5,-633.6]];
  const east=[[245.6,-594.6],[252.3,-577.2],[255.7,-580],[259.1,-572.9],[265.8,-576.1],[263.8,-580.3],[271.2,-583.8],[246.3,-635.7],[238.8,-632.2],[231.2,-634],[227.7,-628],[241.4,-609.2]];
  const bridge=[west[5],east[0],east[east.length-1],west[6]];
  let count=0,top=base;
  for(const [wing,floors] of [[west,7],[east,S.fl]]){
    const hi=base+floors*S.fh;
    count+=walls(F,wing,base,0,floors,S.fh,(e,k,nb,f)=>{
      if(e.L<8)return TL.STNb;
      if(e.L<18&&k===Math.floor(nb/2))return TL.GTE;
      return f===0?TL.STO:TL.STN;
    });
    flat(Tm,wing,hi+.10,TR.LG);ring(Tm,wing,.12,hi,hi+.47,TR.W,hi+.18);
    top=Math.max(top,hi+.47);
  }
  const deck=base+4*S.fh,roof=base+6*S.fh;
  count+=walls(F,bridge,base,4,6,S.fh,()=>TL.GTE,{bay:2.9});
  flat(Tm,bridge,deck-.06,TR.LG,.8,[],true);flat(Tm,bridge,roof+.08,TR.RF);
  ring(Tm,bridge,.09,deck-.25,deck+.03,TR.LG);ring(Tm,bridge,.08,roof-.07,roof+.21,TR.LG);
  return {top,count};
}
SPEC["85"].exterior=vetHall;
function* hospitalPaving(Tm,line,laneLength,ground){
  // Use the same cross-section on both sides of every join. Keep the narrow
  // outer strips on the curved apron and span the middle in double widths.
  const cols=[0,1,2,3,4,6,8,10,12,14,16,17,18,19,20,21,22,23,24];
  // Sample a shared driveway corner once, retaining just two cross-sections.
  // The UVs still span each tile. quad copies its inputs into the existing trim mesh.
  let prev=new Float64Array(cols.length*3),next=new Float64Array(prev.length);
  const corner=()=>[0,0,0,0,1,0,0,0,1],p=corner(),q=corner(),r=corner(),s=corner();
  const uv=[];
  for(const tile of [TR.LG,TR.W,TR.BE,TR.RF])
    uv[tile]=[trimUV(tile,0,0),trimUV(tile,1,0),trimUV(tile,1,1),trimUV(tile,0,1)];
  function copyCorner(v,row,i,t){
    v[0]=row[i];v[1]=row[i+1];v[2]=row[i+2];v[6]=t[0];v[7]=t[1];
  }
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    // roads.js starts the uphill grade 5 m past the second bend. Fit the
    // rounded transition without subdividing all 35 m of the straight.
    const bend=i===3?Math.min(length,8):0,lead=Math.ceil(bend/.46);
    const pitch=i<=2 ? .31 : i>laneLength ? .46 : 1.75;
    const n=lead+Math.ceil((length-bend)/pitch);
    for(let j=i===1?0:1;j<=n;j++){
      const t=j===n?1:!lead?j/n:j<=lead?(j/lead)*bend/length:
        (bend+(length-bend)*(j-lead)/(n-lead))/length;
      const x0=a[0]+(b[0]-a[0])*t,z0=a[1]+(b[1]-a[1])*t;
      const dx=a[2]+(b[2]-a[2])*t,dz=a[3]+(b[3]-a[3])*t;
      for(let k=0;k<cols.length;k++){
        const u=cols[k]/12-1,x=x0+dx*u,z=z0+dz*u;
        next[3*k]=x;next[3*k+1]=ground(x,z)+.08;next[3*k+2]=z;
      }
      if(j)for(let k=1;k<cols.length;k++){
        const l=cols[k-1],foot=i>1&&i<laneLength&&l>=18;
        const tile=foot&&l===18?TR.W:foot&&l<23?TR.BE:l===0||l===23||i===line.length-1?TR.LG:TR.RF;
        const tex=uv[tile],right=k*3,left=right-3;
        copyCorner(p,prev,left,tex[0]);copyCorner(q,prev,right,tex[1]);
        copyCorner(r,next,right,tex[2]);copyCorner(s,next,left,tex[3]);
        quad(Tm,p,q,r,s);
      }
      const swap=prev;prev=next;next=swap;
      if(j&&(j%16===0||j===n))yield;
    }
  }
}
// Central outer ring of OSM relation 9741477. The 80 sign is on the old brick
// end, overlooking the driveway to the two-storey glass lobby joining the new wing.
// Store only the footprint on the building, never the facade writer or its arrays.
const foyerEdges=[[3.32,4.58],[-2.26,2.44]];
function foyerStops(rails,[x,z],[nx,nz]){
  function at(px,pz,pad=0){
    const d=(px-x)*nx+(pz-z)*nz;
    if(d< -pad||d>rails[0][1]+pad)return false;
    const u=(px-x)*nz-(pz-z)*nx;
    for(const [side,end] of rails)if(d<end+pad&&Math.abs(u-side)<.28+pad)return true;
    return false;
  }
  // A save in the new footprint can walk out in either direction.
  const p=window.__g?.P;
  if(!p||!at(p.x,p.z))return at;
  let outside=false;
  return (px,pz,pad)=>{
    if(!outside)outside=!at(p.x,p.z);
    return outside&&at(px,pz,pad);
  };
}
function* centralVetHospital(F,Tm,cleaned,unused,S){
  const P=activeBuilding().p,brick=P.slice(0,8).concat(P.slice(12)),lobby=P.slice(7,13);
  const fh=S.fh,base=gh(182.7,-689.5)+.08,roof=base+fh*3;
  const point=(i,t,depth=0)=>{
    const a=P[i],b=P[(i+1)%P.length],n=outN(a,b,P);
    return [a[0]+(b[0]-a[0])*t+n[0]*depth,a[1]+(b[1]-a[1])*t+n[1]*depth];
  };
  const ang=i=>Math.atan2(P[(i+1)%P.length][1]-P[i][1],P[(i+1)%P.length][0]-P[i][0]);
  let count=walls(F,brick,base,-2,3,fh,(e,k,nb,f)=>{
    if(e.i===brick.length-1)return -1;
    if(f<0||e.L<6||e.i===0)return TL.REDb;
    return e.i===brick.length-2?TL.GCL:TL.RED;
  });
  flat(Tm,brick,roof,TR.W);ring(Tm,brick,.19,roof-.12,roof+.32,TR.LG);
  // Three rows of silver-framed paired horizontal windows, alternating with narrow lights.
  const yard=13,n=outN(P[yard],P[0],P),L=Math.hypot(P[yard][0]-P[0][0],P[yard][1]-P[0][1]),a=ang(yard),cs=Math.cos(a),sn=Math.sin(a);
  function panel(start,end,lo,hi){if(end<=start)return;facilityFace(F,point(yard,start),point(yard,end),n,lo,hi,TL.REDb,Math.max(1,Math.round((end-start)*L/3.6)));}
  const baseWall=Math.min(gh(...P[yard]),gh(...P[0]),base)-.6;
  if(baseWall<base)panel(0,1,baseWall,base);
  for(let floor=0;floor<3;floor++){
    yield;
    const lo=base+floor*fh,low=lo+.89,high=lo+fh-.67;
    panel(0,1,lo,low);panel(0,1,high,lo+fh);
    let end=0;
    for(let bay=0;bay<4;bay++)for(const [offset,w] of [[.23,2.45],[.73,.85]]){
      const center=(bay+offset)/4,half=w/(L*2),left=center-half,right=center+half;
      panel(end,left,low,high);end=right;
      const emit=(kind,vertices,normal)=>{
        const world=[cs*normal[0]+n[0]*normal[2],normal[1],sn*normal[0]+n[1]*normal[2]];
        const corners=vertices.map(([du,y,v],j)=>{const p=point(yard,center+du/L,v),u=j===1||j===2?1:0,h=j>1?1:0;
          return [p[0],y,p[1],...world,...(kind==="glass"?tileUV(GLASS_START,u,h):trimUV(kind==="reveal"?TR.RB:TR.LG,u,h)),.93,0,0];});
        quad(kind==="glass"?F:Tm,...corners);
      };
      window.FacadeOpening.write(emit,{left:-w/2,right:w/2,bottom:low,top:high,depth:.19,frame:.065,horizontals:[.62],verticals:w>1?[.5]:[]});
    }
    panel(end,1,low,high);
  }
  for(const t of [.26,.56,.86])boxT(Tm,point(yard,t,.08),base,.18,roof-base,.21,a,TR.LG,.84);
  const northNormal=outN(P[0],P[1],P),northWidth=Math.hypot(P[0][0]-P[1][0],P[0][1]-P[1][1]);
  letterFace(F,"vet-sign",point(0,.38,.11),northNormal,roof-2.21,5.4,1.42);
  letterFace(F,"vet-number",point(0,.069,.11),northNormal,roof-.92,1.2,.75);
  // Exposed return stair with alternating flights on the northwest brick end.
  const stairRise=fh/2,steps=13,stairBase=gh(...point(0,.71,1.6))+.03;
  for(let flight=0;flight<4;flight++){
    yield;
    const dir=flight%2?1:-1,near=flight%2?.85:1.88,y=stairBase+flight*stairRise;
    for(let k=0;k<steps;k++){
      const t=.71+dir*((k+.5)/steps-.5)*.31;
      boxT(Tm,point(0,t,near),y+stairRise*(k+1)/steps-.14,northWidth*.31/steps+.025,.17,.94,ang(0),TR.LG);
      if(k%3===0)boxT(Tm,point(0,t,near+.46),y+stairRise*k/steps,.04,.82,.04,ang(0),TR.LG);
    }
    // A continuous white cheek and dark metal handrail follow each flight.
    const start=.71-dir*.155,end=.71+dir*.155;
    for(const [offset,low,high,material] of [[near+.51,-.26,.45,TR.W],[near+.51,.82,.89,TR.LG],[near-.49,-.25,.04,TR.LG]]){
      const corners=[[start,y+low],[end,y+stairRise+low],[end,y+stairRise+high],[start,y+high]].map(([t,h],k)=>{
        const p=point(0,t,offset);
        return [p[0],h,p[1],northNormal[0],0,northNormal[1],...trimUV(material,k===1||k===2?1:0,k>1?1:0),.98];
      });
      quad(Tm,...corners);
    }
    const landing=.71+dir*.187;
    boxT(Tm,point(0,landing,1.39),y+stairRise-.15,.89,.16,2.12,ang(0),TR.W);
    boxT(Tm,point(0,landing,2.43),y+stairRise,.89,.68,.095,ang(0),TR.W);
  }
  yield;
  // VMTH emergency center, photos 05 and 06. The glass vestibule has a pair of
  // sliding doors. The white fascia sits below the two-storey glass curtain.
  const floor=gh(...point(10,.5,.6))+.08,lobbyH=2*fh+.16,ceiling=floor+lobbyH,front=10;
  count+=walls(F,lobby,floor,-2,2,lobbyH/2,(e,k,nb,row)=>row<0?TL.STNb:e.i===front-7?-1:TL.GCL);
  flat(Tm,lobby,ceiling,TR.W);ring(Tm,lobby,.21,ceiling-.11,ceiling+.19,TR.LG);
  const normal=outN(P[front],P[front+1],P),face=streetFacade(F,Tm,P[front],P[front+1],normal),wide=face.w;
  const mid=wide*.5,head=2.46,left=mid-1.65,right=mid+1.65;
  // A single grid, with no second set of painted bars through the opening.
  face.slab(-.28,wide+.28,-.19,1.37,ceiling-.11,.46,TR.W);
  // Folded metal fascia with a dark drip line. Keep the glazed corner visible.
  face.slab(-.28,wide+.28,1.36,1.41,ceiling-.115,.048,TR.DG);
  for(const u of [0,wide])face.slab(u-.084,u+.084,-.052,.18,floor-.21,lobbyH+.1,TR.LG);
  for(const [l,r,lo] of [[0,left,0],[right,wide,0],[left,right,head]])
    face.panel(l,r,floor+lo,lobbyH-lo,0,GLASS_START);
  for(let i=0;i<=6;i++){
    const x=i*wide/6,y=i<2||i>4?0:head;
    face.slab(x-.027,x+.027,-.028,.055,floor+y,lobbyH-y,TR.DG);
  }
  for(const y of [head,4.42,6.4])face.slab(0,wide,-.01,.07,floor+y,.055,TR.DG);
  // Silver jambs and clear sidelights. Set the moving panes one track back.
  face.panel(left,mid-.94,floor,head,.57,GLASS_START+1);
  face.panel(mid-.94,mid+.94,floor,head,.50,GLASS_START+1,2);
  face.panel(mid+.94,right,floor,head,.57,GLASS_START+1);
  for(const edge of [left,right])
    facilityFace(F,face.at(edge,0),face.at(edge,.57),edge===left?[-normal[1],normal[0]]:[normal[1],-normal[0]],floor,floor+head,GLASS_START+1);
  for(const u of [-1.65,-.94,0,.94,1.65]){
    const t=u ? .034 : .017;
    face.slab(mid+u-t,mid+u+t,.48,u ? .64 : .54,floor,head,TR.W);
  }
  // The etched bands are flat, without extra boxes or another material.
  const stripe=(l,r,d,y,h)=>{
    const p=(u,v)=>{const [x,z]=face.at(u,d);
      return [x,floor+y+v,z,normal[0],0,normal[1],...trimUV(TR.W,.5,.5),.84];};
    quad(Tm,p(l,0),p(r,0),p(r,h),p(l,h));
  };
  for(const y of [.04,.9,1.01,2.33]){
    const h=y===.9 ? .071 : .026;
    stripe(left,mid-.94,.593,y,h);
    stripe(mid-.94,mid+.94,.523,y,h);
    stripe(mid+.94,right,.593,y,h);
  }
  face.slab(left-.11,right+.11,-.08,1.10,floor+head,.45,TR.W);
  face.slab(left-.14,right+.14,-.08,1.12,floor+head+.45,.05,TR.LG);
  letterFace(F,"vet-emergency",face.at(mid,1.10),normal,floor+head+.04,3.35,.37);
  // VMTH emergency department, exterior views 05 and 06. Rail lengths and
  // spacing estimated from the doors. Leave the central walk to the desk open.
  yield;
  const rails=foyerEdges;
  for(const [side,end] of rails){
    const x=mid+side,rightSide=side>0,rise=rightSide ? .14 : .09;
    const foot=Math.min(floor-.3,gh(...face.at(x,end)),gh(...face.at(x)))-.19;
    const seat=floor+rise,grip=floor+.94;
    face.slab(x-.114,x+.114,.02,end,foot,seat-foot-.024,TR.LG);
    face.slab(x-.135,x+.135,.02,end+.016,seat-.024,.05,TR.W);
    face.slab(x-.031,x+.031,.028,end-.018,grip-.055,.06,TR.LG);
    face.slab(x-.036,x+.036,.029,end-.019,grip+.005,.032,TR.BR);
    const n=rightSide?28:12;
    for(let j=0;j<=n;j++){
      const thick=j%4===0,size=thick ? .044 : .021;
      boxT(Tm,face.at(x,.07+(end-.14)*j/n),seat+.022,size,grip-seat-.075,size,ang(front),thick?TR.LG:TR.W,1,true);
    }
  }
  // Long, stepped roof plants identifiable in the overhead imagery. Span, height and clearances are approximate.
  for(const [x,z,w,h,d] of [[191.0,-688.4,4.55,1.25,8.7],[192.5,-681.0,4.55,.86,5.9],[195.1,-666.7,5.2,1.14,7.6]]){
    const ry=-.19;boxT(Tm,[x,z],roof+.02,w,h,d,ry,TR.LG);boxT(Tm,[x,z],roof+h,w+.17,.13,d+.17,ry,TR.W);
  }
  // Connect the existing apron to the Gwanak-ro sidewalk. The street end
  // follows the edge of the northbound lane. Widths between them are estimates.
  const site=window.BuildingGeometry.hospitalAccess;
  const destination=point(front,.5,.14);
  const lane=site.approach.map(([x,z])=>[x,z,4.4]);
  const drive=[...lane,[171.7,-707.3,4.35],[172.1,-697.7,4.0],
    [175.3,-688.2,3.9],[178.2,-681,3.6],[...destination,wide*.51]];
  const ground=(x,z)=>window.Roads?.surfaceH?.(x,z)??gh(x,z);
  const line=drive.map(([x,z,half],i)=>{
    if(i===0)return [x,z,-.471*half,.882*half];
    const a=drive[i-1],b=drive[Math.min(drive.length-1,i+1)],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return [x,z,-(b[1]-a[1])/length*half,(b[0]-a[0])/length*half];
  });
  yield;
  yield* hospitalPaving(Tm,line,lane.length,ground);
  {
    // Entrance sign mentioned by the hospital's visitor directions. Both
    // faces share the clinic lettering already on the building.
    const board=site.board,rot=.77,co=Math.cos(rot),si=Math.sin(rot);
    const place=(u,d=0)=>[board[0]+co*u-si*d,board[1]+si*u+co*d];
    const rail=ground(...board)+1.04;
    for(const u of [-1.3,1.3]){
      const base=ground(...place(u))-.25;
      boxT(Tm,place(u),base,.17,rail-base+.04,.17,rot,TR.DG,.86);
    }
    boxT(Tm,board,rail,3.61,1.04,.15,rot,TR.TE,.57);
    boxT(Tm,board,rail+1.04,3.7,.065,.22,rot,TR.W,.93);
    boxT(Tm,board,rail-.042,3.64,.047,.17,rot,TR.LG,.82);
    for(const flip of [-1,1]){
      letterFace(F,"vet-sign",place(-.31,.075*flip),[-si*flip,co*flip],rail+.17,2.63,.70);
      const arrow=(u,v)=>[...place(u,.09*flip),v];
      const vertex=([x,z,h])=>[x,rail+h,z,-si*flip,0,co*flip,...trimUV(TR.W,.5,.5),1];
      const corners=[arrow(1.04,.23),arrow(1.04,.81),arrow(1.59,.52)].map(vertex);
      tri(Tm,...(flip===1?corners.reverse():corners));
    }
  }
  // Keep the original foyer active until the new approach is complete.
  activeBuilding().postAt=foyerStops(rails,face.at(mid),normal);
  return {top:Math.max(roof+1.42,ceiling+.23),count};
}
SPEC["vet-center"].exterior=staged(centralVetHospital);
function* graduateHall906(F,Tm,P,unused,S){
  const north=edgeFacing(P,[0,-1]),courtWing=edgeFacing(P,[-1,0]);
  const end=surveyEdge(P,1); // surveyed southern end, beyond the long courtyard wall
  const westIndex=(north.i+P.length-1)%P.length,wa=P[westIndex],wc=north.a;
  const west={a:wa,c:wc,i:westIndex,L:Math.hypot(wc[0]-wa[0],wc[1]-wa[1]),n:outN(wa,wc,P)};
  const fh=S.fh,nf=S.fl,base=gh(...north.a)+.15,roof=base+nf*fh;
  const frame=e=>{
    const ux=(e.c[0]-e.a[0])/e.L,uz=(e.c[1]-e.a[1])/e.L,ry=Math.atan2(uz,ux);
    return {ry,at:(u,d=0)=>[e.a[0]+ux*u+e.n[0]*d,e.a[1]+uz*u+e.n[1]*d]};
  };
  const nfacing=frame(north),width=north.L,at=nfacing.at;
  // North terraces and inset loggia follow the surveyed footprint.
  const terraceEnd=width*.34,stackStart=width*.76,stackEnd=width*.945;
  const split=(range,y,d,tile,n)=>facilityFace(F,at(range[0],d),at(range[1],d),north.n,y,y+fh,tile,n);
  const northSlab=(u0,u1,d0,d1,y,h,material)=>boxT(Tm,at((u0+u1)/2,(d0+d1)/2),y,u1-u0,h,d1-d0,nfacing.ry,material);
  const railing=(edge,start,end,depth,y)=>{
    const {at,ry}=frame(edge),length=end-start;
    boxT(Tm,at((start+end)/2,depth),y+.89,length,.055,.058,ry,TR.DG);
    const posts=Math.max(2,Math.round(length/.40));
    // The slab and top rail enclose both ends of every interior post.
    for(let j=0;j<=posts;j++)boxT(Tm,at(start+length*j/posts,depth),y+.015,.032,.88,.035,ry,TR.LG,1,j>0&&j<posts);
  };
  const flankBalcony=(e,f,u)=>{
    const {at,ry}=frame(e),span=Math.min(3.25,e.L*.27),y=base+f*fh;
    boxT(Tm,at(u,.44),y-.19,span,.21,1.05,ry,TR.W);
    railing(e,u-span*.49,u+span*.49,.95,y);
    for(const side of [-1,1])boxT(Tm,at(u+side*(span/2-.07),.44),y,.13,.94,1.04,ry,TR.W);
  };
  // Each courtyard elevation starts at the shared inside corner.
  const elbow=courtWing.c,leftIndex=(courtWing.i+1)%P.length,leftEnd=P[(leftIndex+1)%P.length];
  const left={a:elbow,c:leftEnd,n:outN(elbow,leftEnd,P),L:Math.hypot(leftEnd[0]-elbow[0],leftEnd[1]-elbow[1])};
  const right={a:elbow,c:courtWing.a,n:courtWing.n,L:courtWing.L};
  const minH=Math.min(...P.map(q=>gh(...q))),lowest=base+(Math.floor((minH-base)/fh)-1)*fh;
  const count=walls(F,P,base,Math.floor((minH-base)/fh)-1,nf,fh,(e,k,nb,f)=>{
    if(e.i===north.i||e.i===leftIndex||e.i===courtWing.i)return -1;
    if(f<0)return TL.STNb;
    if(e.i===west.i){
      const balconyBay=Math.floor(nb*.68);
      if(f>=1&&k===balconyBay)flankBalcony(e,f,e.L*(k+.5)/nb);
      return k===balconyBay?TL.STO:TL.BTL_BLANK;
    }
    if(e.i===end.i){
      const inset=Math.floor(nb*.30),u=e.L*(k+.5)/nb;
      if(f>0&&k===inset){
        flankBalcony(e,f,u);
        const {at,ry}=frame(e);
        boxT(Tm,at(u,.99),base+f*fh,Math.min(3.25,e.L*.27),.53,.13,ry,TR.W);
      }
      return k===inset?TL.STO:k<inset?TL.WHITE_END:k===nb-1?TL.BTL:TL.BTL_BLANK;
    }
    return TL.BTL;
  });

  const yardFrame=frame(right);
  const yardBase=gh(...yardFrame.at(3,1.6))+.06,storey=(roof-yardBase)/nf;
  const galleryWidth=right.L/Math.round(right.L/BAYM)*2,galleryDepth=1.85;
  const leftPanelByFloor=[0,2,-1,0,1,-1,2];
  function* roomRows(e,start,number){
    const {at,ry}=frame(e),bay=(e.L-start)/number;
    // Ground-floor rooms and the courtyard entry recede behind a pale beam and piers.
    const back=1.15;
    facilityFace(F,at(start,-back),at(e.L,-back),e.n,lowest,yardBase,TL.STNb,number);
    for(let k=0;k<number;k++){
      const a=start+k*bay,c=a+bay;
      facilityFace(F,at(a,-back),at(c,-back),e.n,yardBase,yardBase+storey,
        e===left&&k===0?TL.STO:TL.WTE);
      if(k%2===0)boxT(Tm,at(a+.13,.01),lowest,.30,yardBase+storey-lowest,.39,ry,TR.W);
    }
    const span=e.L-start;
    boxT(Tm,at((start+e.L)/2,-back/2),yardBase+storey-.21,span,.25,back+.13,ry,TR.W);
    for(const u of [start,e.L])boxT(Tm,at(u,-back/2),lowest,.15,yardBase+storey-lowest,back+.03,ry,TR.BE);
    for(let f=1;f<nf;f++){
      yield;
      const y=yardBase+f*storey;
      for(let k=0;k<number;k++){
        const u=start+k*bay;
        const stairGlass=e===right&&k===2&&f>=nf-3;
        if(stairGlass){
          facilityFace(F,at(u,-.12),at(u+bay,-.12),e.n,y,y+storey,GLASS_START);
          for(let j=0;j<=3;j++)boxT(Tm,at(u+bay*j/3,-.018),y,.057,storey,.11,ry,TR.LG);
          for(const h of [0,.52])boxT(Tm,at(u+bay/2,-.027),y+h*storey,bay,.058,.12,ry,TR.LG);
        }else{
          facilityFace(F,at(u),at(u+bay),e.n,y,y+storey,TL.BTL);
        }
        // Selected pairs of room lights share a timber infill at sill height.
        if(k+1<number&&((e===left&&k===leftPanelByFloor[f-1])||
           (e===right&&k%5===0&&(f%3===1||f===nf-1)))){
          boxT(Tm,at(u+bay,.022),y+storey*1.02/FLM,bay*1.92/BAYM,storey*1.86/FLM,.045,ry,TR.DK);
        }
      }
    }
    // The five courtyard downspouts land on piers or turn under the entrance beam.
    const beam=yardBase+storey,stand=.29,radius=.085;
    const outward=new T.Vector3(e.n[0],0,e.n[1]);
    function tube(path,r,material){
      const points=path.map(([u,y,d])=>{const q=at(u,d);return new T.Vector3(q[0],y,q[1]);});
      const uv=trimUV(material,.5,.5);
      let previous;
      points.forEach((p,i)=>{
        const tangent=new T.Vector3();
        if(i)tangent.add(p.clone().sub(points[i-1]).normalize());
        if(i+1<points.length)tangent.add(points[i+1].clone().sub(p).normalize());
        tangent.normalize();
        const across=new T.Vector3().crossVectors(outward,tangent).normalize();
        const face=new T.Vector3().crossVectors(tangent,across);
        const ring=Array.from({length:8},(_,j)=>{
          const angle=j*Math.PI/4;
          const n=across.clone().multiplyScalar(Math.cos(angle)).addScaledVector(face,Math.sin(angle));
          return [p.x+n.x*r,p.y+n.y*r,p.z+n.z*r,n.x,n.y,n.z,...uv,1];
        });
        if(previous)for(let j=0;j<8;j++){
          const next=(j+1)%8;
          quad(Tm,previous[j],previous[next],ring[next],ring[j]);
        }
        previous=ring;
      });
    }
    function stack(u,footU,footD,hopper=false){
      const ground=Math.min(yardBase,gh(...at(footU,footD)))-.10;
      const pipe=[[u,roof+.10,0],[u,roof-.18,stand],[u,beam+.53,stand]];
      if(footU!==u)pipe.push([footU,beam-.04,stand]);
      if(footD!==stand)pipe.push([footU,beam-.25,stand],[footU,beam-.60,footD]);
      pipe.push([footU,ground,footD]);
      tube(pipe,radius,TR.BK);
      if(hopper)boxT(Tm,at(u,.16),roof-.25,.30,.31,.35,ry,TR.BK);
      for(let f=1;f<nf;f+=2){
        const y=yardBase+(f+.48)*storey;
        tube([[u,y+.04,stand],[u,y-.04,stand]],radius+.017,TR.DG);
        boxT(Tm,at(u,stand/2),y-.035,.064,.07,stand,ry,TR.DG);
      }
    }
    if(e===left){
      stack(4*bay,4*bay,stand);
      stack(2*bay-.78,2*bay+.10,stand);
      stack(.36,.13,stand,true);
    }else{
      stack(start+.18,start+.18,stand,true);
      const stairEdge=start+2*bay,trunk=stairEdge-.10*bay,sill=yardBase+(nf-3)*storey;
      stack(trunk,trunk,-back+.12);
      boxT(Tm,at(stairEdge+bay/2,.035),sill-.09,bay+.19,.12,.49,ry,TR.LG);
      tube([[stairEdge+.16*bay,sill-.07,.23],[stairEdge+.16*bay,sill-.22,.23],[trunk,sill-.59,stand]],.074,TR.BK);
    }
  }
  yield* roomRows(left,0,5);
  yield* roomRows(right,galleryWidth,Math.round((right.L-galleryWidth)/BAYM));

  yield;
  // Open galleries belong to the first two bays of the long wing, around the
  // corner from the five columns of room windows on the short wing.
  const galleryPoint=yardFrame.at,galleryYaw=yardFrame.ry;
  facilityFace(F,galleryPoint(0,-galleryDepth),galleryPoint(galleryWidth,-galleryDepth),right.n,lowest,yardBase,TL.STNb,2);
  for(let f=0;f<nf;f++){
    const y=yardBase+f*storey;
    facilityFace(F,galleryPoint(0,-galleryDepth),galleryPoint(galleryWidth,-galleryDepth),right.n,y,y+storey,f?TL.GTE:TL.STO,2);
    boxT(Tm,galleryPoint(galleryWidth/2,-galleryDepth/2+.04),y-.30,galleryWidth,.37,galleryDepth+.20,galleryYaw,TR.W,1.45);
    if(f===0)continue;
    for(const h of [.49,.96])boxT(Tm,galleryPoint(galleryWidth/2,-.05),y+h,galleryWidth,.049,.048,galleryYaw,TR.DG);
    const posts=Math.ceil(galleryWidth/.86);
    for(let j=0;j<=posts;j++)boxT(Tm,galleryPoint(galleryWidth*j/posts,-.05),y+.06,.033,.90,.04,galleryYaw,TR.DG,1,j>0&&j<posts);
  }
  // The side reveals and the roof soffit enclose the recess right down to grade.
  for(const u of [0,galleryWidth])
    boxT(Tm,galleryPoint(u,-galleryDepth/2),lowest,.15,roof-lowest,galleryDepth+.04,galleryYaw,TR.BE);
  boxT(Tm,galleryPoint(galleryWidth/2,-galleryDepth/2),roof-.35,galleryWidth,.38,galleryDepth+.12,galleryYaw,TR.BE);

  facilityFace(F,at(0),at(width),north.n,lowest,base,TL.STNb,9);
  for(let f=0;f<nf;f++){
    yield;
    const y=base+f*fh,inset=f>=nf-2;
    split([0,terraceEnd],y,inset?-2.40:0,inset?TL.GCL:TL.BTL,3);
    split([terraceEnd,stackStart],y,0,TL.BTL,4);
    split([stackStart,stackEnd],y,-1.55,TL.STO,2);
    split([stackEnd,width],y,0,TL.BTL_BLANK,1);
    northSlab(stackStart,stackEnd,-1.65,.15,y-.15,.19,TR.W);
    if(f)railing(north,stackStart,stackEnd,.12,y);
    for(const u of [stackStart,stackEnd])northSlab(u-.09,u+.09,-1.6,.03,y,.99*fh,TR.BE);
    if(inset)for(const u of [0,terraceEnd])northSlab(Math.max(0,u-.09),u+.09,-2.45,.08,y,fh,TR.BE);
  }
  northSlab(0,terraceEnd,-2.50,.16,roof-2*fh-.13,.24,TR.W);
  railing(north,.2,terraceEnd-.2,.12,roof-2*fh+.08);
  flat(Tm,P,roof+.10,TR.RF);
  ring(Tm,P,.08,roof,roof+.34,TR.CR,roof+.11);
  // Capped stair head above the open stack, and the screen above the two-storey loggia.
  const stackCap=roof+1.75,westCap=roof+1.28;
  for(const [u0,u1] of [[stackStart-.36,stackStart+.18],[stackEnd-.12,width]]){
    const boxWidth=u1-u0;
    boxF(F,Tm,at((u0+u1)/2,-1.76),roof,boxWidth,stackCap-roof,3.65,nfacing.ry,TL.BTL_BLANK,TR.CR,fh);
  }
  northSlab(stackStart-.35,width,-3.65,.11,stackCap-.26,.28,TR.BE);
  northSlab(0,.36,-3.18,.14,roof,.97,TR.BE);
  northSlab(terraceEnd-.32,terraceEnd,-3.18,.14,roof,.97,TR.BE);
  northSlab(.0,terraceEnd,-3.21,.14,westCap-.37,.38,TR.BE);
  northSlab(.15,terraceEnd-.10,-2.75,.16,roof-.35,.45,TR.BE);
  for(const u of [.35,terraceEnd/2,terraceEnd-.35])northSlab(u-.065,u+.065,-1.25,-1.11,westCap+.05,.94,TR.DG);
  northSlab(.2,terraceEnd-.2,-1.28,-1.09,westCap+.48,.47,TR.DG);
  const endFrame=frame(west);
  letterFace(F,"906-N",endFrame.at(west.L*.26,.05),west.n,roof-2.0,1.95,.85);

  yield;
  // The communal stair climbs from the footway onto the forecourt beside the
  // parking portal. Heights follow the rendered terrain at both landings.
  const foot=[608.0,-94.5],head=[616.8,-72.8],dx=head[0]-foot[0],dz=head[1]-foot[1],length=Math.hypot(dx,dz);
  const ux=dx/length,uz=dz/length,rotation=Math.atan2(uz,ux);
  const stair=(s,w)=>[foot[0]+ux*s-uz*w,foot[1]+uz*s+ux*w];
  const steps=Math.ceil(length/.68),run=length/steps,treads=[];
  for(let i=0;i<steps;i++){
    const s=(i+.5)*run;
    const grade=[-2,0,2].map(w=>gh(...stair(s,w)));
    const y=Math.max(...grade)+.12,low=Math.min(...grade)-.16;
    treads.push(y);
    boxT(Tm,stair(s,0),low,run+.014,y-low,4.16,rotation,TR.BE);
    if(i%4===0||i===steps-1)for(const w of [-2.04,2.04])boxT(Tm,stair(s,w),y,.047,.94,.047,rotation,TR.LG);
  }
  for(const w of [-2.04,2.04])for(const h of [.47,.92]){
    const vertex=(s,side,y)=>{const q=stair(s,w+side);return [q[0],y,q[1],0,1,0,...trimUV(TR.LG,.5,.5),1];};
    for(let i=1;i<steps;i++){
      const a=(i-.5)*run,c=a+run,ya=treads[i-1]+h,yc=treads[i]+h;
      quad(Tm,vertex(a,-.045,ya),vertex(a,.045,ya),vertex(c,.045,yc),vertex(c,-.045,yc));
    }
  }
  API.stair906=(x,z)=>{
    const rx=x-foot[0],rz=z-foot[1],s=rx*ux+rz*uz;
    if(s<0||s>=length||Math.abs(rz*ux-rx*uz)>2.08)return null;
    return treads[Math.floor(s/run)];
  };
  const center=[608.3,-66.6],inX=.83,inZ=.558,angle=Math.atan2(inZ,inX),size=7.4,depth=6.8;
  const portal=(s,w)=>[center[0]+inX*s-inZ*w,center[1]+inZ*s+inX*w],mouth=gh(...center),ceiling=mouth+3.43;
  for(const w of [-size/2,size/2]){
    const q=portal(depth*.5,w),low=Math.min(mouth,gh(...q))-.30;
    boxT(Tm,q,low,depth,.02+ceiling-low,.42,angle,TR.LG);
  }
  boxT(Tm,portal(depth*.5,0),ceiling,depth+.20,.54,size+.49,angle,TR.LG);
  boxT(Tm,portal(.02,0),ceiling-.21,.18,.25,size-.26,angle,TR.DG);
  boxT(Tm,portal(depth-.12,0),mouth-.20,.25,ceiling-mouth+.22,size,angle,TR.BK,.56);
  const groundVertex=(s,w,y,material,shade)=>{
    const q=portal(s,w);
    return [q[0],y??(gh(...q)+.10),q[1],0,1,0,...trimUV(material,.5,.5),shade];
  };
  // A retaining bank covers the sidewalls and meets the grass beyond them.
  for(const side of [-1,1]){
    const outer=size/2+3.6,inner=size/2+.21;
    quad(Tm,groundVertex(-.06,side*inner,ceiling+.55,TR.GR,.89),groundVertex(depth,side*inner,ceiling+.55,TR.GR,.9),
      groundVertex(depth+1.1,side*outer,null,TR.GR,.93),groundVertex(.6,side*outer,null,TR.GR,.92));
  }
  // The roof belongs to the planted forecourt above the mouth.
  flat(Tm,[portal(.24,-size/2),portal(depth,-size/2),portal(depth,size/2),portal(.24,size/2)],ceiling+.56,TR.GR);
  for(let i=0;i<8;i++){
    const a=-15+15*i/8,c=a+15/8,w0=size/2+.085*(-a),w1=size/2+.085*(-c);
    quad(Tm,groundVertex(a,-w0,null,TR.DG,.86),groundVertex(c,-w1,null,TR.DG,.86),
      groundVertex(c,w1,null,TR.DG,.86),groundVertex(a,w0,null,TR.DG,.86));
  }
  return {top:westCap+.98,count};
}
SPEC["906"].exterior=staged(graduateHall906);
// Small, flat-roofed concrete bungalows on the observatory hillside. The west
// side of 107-1 projects over the slope. 107-3 has a long wall of barred windows.
function forestBungalow(F,Tm,P,ground,S){
  const front=edgeFacing(P,[-1,-.2]),porch=S.sunroom;
  const entry=edgeFacing(P,[0,-1]),side=streetFacade(F,Tm,entry.a,entry.c,entry.n);
  const floor=porch?Math.max(...P.map(p=>gh(...p)))+.12:gh(...side.at(.81,.5))+.14,roof=floor+3.05;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],b=P[(i+1)%P.length],n=outN(a,b,P),face=streetFacade(F,Tm,a,b,n),w=face.w;
    const foot=Math.min(ground,gh(...a),gh(...b))-.18,project=porch&&i===front.i;
    face.panel(0,w,foot,floor-foot,project?-1.12:0,TL.STNb,2);
    if(project){
      face.slab(0,w,-1.16,.15,floor-.22,.22,TR.LG);
      for(const u of [.68,w-.68])face.slab(u-.13,u+.13,-.12,.13,foot,floor-foot,TR.LG);
    }
    const glazed=porch&&(i===front.i||n[1]<-.35),bays=porch?2:Math.max(1,Math.round(w/4.4));
    const sill=glazed?.43:porch?.77:.58,head=glazed?2.85:2.52;
    policyWindows(F,Tm,face,n,0,w,floor,3.05,bays,TL.WHITE_END,{width:glazed?.94:.48,sill,head,
      depth:.14,glass:GLASS_START+(porch?1:2),verticals:[.5],horizontals:glazed?[.27]:[]});
    if(!porch){
      // The bars stand in front of the glass and continue past both ends of
      // each sash. Flat strips retain the narrow spacing at overview distance.
      const bay=w/bays;
      for(let j=0;j<bays;j++){
        const left=(j+.26)*bay,right=(j+.74)*bay,gaps=Math.ceil((right-left)/.15);
        for(let k=0;k<=gaps;k++){
          const u=left+(right-left)*k/gaps;
          face.panel(u-.017,u+.017,floor+sill-.08,head-sill+.16,.065,TL.MTLb);
        }
        face.slab(left-.04,right+.04,.035,.095,floor+sill-.06,.053,TR.LG);
        face.slab(left-.04,right+.04,.035,.095,floor+head+.03,.05,TR.LG);
      }
    }
    if(glazed&&i===front.i){
      face.slab(.07,w-.07,-.17,.10,floor+.35,.27,TR.W);
      face.slab(.04,w-.04,-.19,.16,roof-.10,.13,TR.LG);
    }
    if(!porch&&i===entry.i){
      face.slab(.15,Math.min(2.0,w-.15),-.06,1.0,floor+2.28,.12,TR.BE);
      face.slab(.14,.32,-.02,.65,floor+.05,2.30,TR.BE);
      face.slab(.31,1.28,-.04,.055,floor+.015,2.18,TR.CR);
      face.slab(.42,.77,.052,.077,floor+1.37,.52,TR.DG);
      face.slab(1.12,1.18,.06,.12,floor+.85,.17,TR.DG);
      const foot=Math.min(gh(...face.at(.23,.55)),gh(...face.at(1.46,.55)),floor)-.09;
      face.slab(.19,1.51,-.04,.55,foot,floor-foot,TR.LG);
      const a=face.at(0),e=face.at(1),ux=e[0]-a[0],uz=e[1]-a[1];
      API.bungalowStep=(x,z)=>{
        const dx=x-a[0],dz=z-a[1],u=ux*dx+uz*dz,d=n[0]*dx+n[1]*dz;
        if(u>=.19&&u<=1.51&&d>=-.04&&d<=.55)return floor;
      };
    }
    count+=bays;
  }
  if(window.WoodlandTrees){
    const b=G.BYDONG.get(porch?"107-1":"107-3"),[cx,cz]=b.c;
    const trees=porch?[[-8,-6,7.7],[-6,6.7,9.1],[5,-7,8.3],[8,5,9.4],[-1,8.8,6.6],[-10,2,5.5]]:
      [[-6,-9,9.0],[-7,4,7.4],[5,-12,8.4],[7,-1,7.6],[8,9,8.1],[1,13,7.5],[-9,-3,5.0]];
    const grove=WoodlandTrees.instances("pine",trees.map(([dx,dz,h])=>{
      const x=cx+dx,z=cz+dz;
      return {x,z,y:gh(x,z)-.09,height:h,width:h*.53,color:0xb8c6a3};
    }));
    grove.name="bungalow-pines";b.mesh.add(grove);
  }
  flat(Tm,P,roof,TR.RF);ring(Tm,P,porch?.13:.21,roof-.19,roof+.10,porch?TR.LG:TR.CR,roof+.015);
  return {top:roof+.10,count};
}
SPEC["107-1"].exterior=forestBungalow;
SPEC["107-3"].exterior=forestBungalow;
function* staffApartments(F,Tm,P,minGround,S){
  const {at,w,d}=facilityFrame(P,[.93525,-.35399],[.35399,.93525]);
  // Three joined blocks follow the parking court. Their ends and roofs step down
  // from the ten-storey middle block; the parked-car elevation faces northwest.
  const cuts=[0,.27*w,.72*w,w],fronts=[.9,3.15,.45],floors=[8,S.fl,9],fh=S.fh;
  // Rooms open onto the north parking court. Uphill soil at the rear should
  // never determine the level of these doors.
  const columns=Math.ceil(w),columnsWidth=w/columns;
  let threshold=minGround;
  for(let i=0;i<=columns;i++)for(const v of [-1,0,1,2,3.15])
    threshold=Math.max(threshold,gh(...at(i*columnsWidth,v)));
  const base=threshold+.08;
  // 2026년 7월 로드뷰(1212805664): 짙은 벽돌, 층마다 흰 띠, 흰 창틀의 넓은 창, 동마다 앞을 보는 박공
  const room={width:.60,sill:.95,head:2.42,glass:GLASS_START+1,verticals:[.34,.67],horizontals:[],trim:TR.W};
  const highest=base+S.fl*fh;
  let count=0;
  for(let k=0;k<3;k++){
    const l=cuts[k],r=cuts[k+1],front=fronts[k],nf=floors[k],top=base+nf*fh;
    const pts=[at(l,front),at(r,front),at(r,d),at(l,d)];
    for(let i=0;i<4;i++){
      yield;
      const a=pts[i],c=pts[(i+1)%4],n=outN(a,c,pts);
      const face=streetFacade(F,Tm,a,c,n),{w:span,at:point,panel,slab,rail}=face;
      const frontFace=i===0,rear=i===2,neighbor=i===1?k+1:i===3?k-1:-1;
      if(i===0||i===2||neighbor<0||neighbor>=3)
        panel(0,span,minGround-.4,base-minGround+.4,0,TL.STNb,Math.max(1,Math.round(span/3.6)));
      for(let f=0;f<nf;f++){
        const y=base+f*fh;
        if(!frontFace&&!rear){
          // At a joint, only the exposed return is visible at this floor.
          if(neighbor>=0&&neighbor<3&&f<floors[neighbor]){
            if(fronts[neighbor]>front)
              facilityFace(F,at(i===1?r:l,front),at(i===1?r:l,fronts[neighbor]),n,y,y+fh,TL.DRKb);
            continue;
          }
          const bays=Math.max(1,Math.round(span/3.5));
          panel(0,span,y,fh,0,TL.DRKb,bays);count+=bays;
        }else if(rear){
          const bays=Math.max(2,Math.round(span/3.45));
          policyWindows(F,Tm,face,n,0,span,y,fh,bays,TL.DRKb,room);count+=bays;
        }else{
          const bays=k===1?6:4,bay=span/bays;count+=bays;
          for(let j=0;j<bays;j++){
            const a=j*bay,b=a+bay,balcony=(j===1||k===1&&j===4)&&f>=nf-5;
            if(!balcony){
              const stair=k===1&&j===2;
              if(stair){
                const left=a+bay*.25,right=b-bay*.25;
                panel(a,left,y,fh,0,TL.DRKb);panel(right,b,y,fh,0,TL.DRKb);
                panel(left,right,y,fh,0,TL.BEIb);
                panel(left+bay*.095,right-bay*.095,y+fh*.37,fh*.25,.018,GLASS_START+2);
              }else if(f===0&&(j===1||k===1&&j===4)){
                panel(a,b,y,fh,-.95,TL.STO);
                slab(a,a+.16,-1,.03,y,fh,TR.BE);slab(b-.16,b,-1,.03,y,fh,TR.BE);
                slab(a,b,-1,.12,y+fh-.28,.28,TR.BE);
              }else policyWindows(F,Tm,face,n,a,b,y,fh,1,TL.DRKb,room);
              continue;
            }
            const depth=1.08;
            panel(a,b,y,fh,depth-.15,TL.FAMILY);
            for(const u of [a,b]){
              const sideN=u===a?[ -n[1],n[0] ]:[ n[1],-n[0] ];
              facilityFace(F,point(u,0),point(u,depth),sideN,y,y+fh,GLASS_START+1);
              slab(u-.055,u+.055,0,depth,y,fh,TR.W);
            }
            slab(a-.09,b+.09,-.03,depth+.11,y-.09,.16,TR.W);
            rail(a+.07,b-.07,y,depth+.08);
            if(f===nf-1)slab(a-.15,b+.15,-.04,depth+.21,top-.12,.20,TR.BE);
          }
        }
        slab(0,span,-.045,.075,y-.08,.17,TR.W);
      }
    }
    // 앞을 보는 낮은 박공: 처마는 양옆, 용마루는 앞뒤로
    const rise=Math.min(2.6,(r-l)*.17),m=(l+r)/2,o=.45,N=[-.35399,-.93525],U=[.93525,-.35399],k1=rise/((r-l)/2),L=Math.hypot(1,k1);
    const v=(q,y,n,t,c)=>[q[0],y,q[1],...n,...trimUV(t,.5,.5),c];
    for(const side of [-1,1]){
      const e=side<0?l-o:r+o,drop=top-o*k1,nn=[U[0]*side*k1/L,1/L,U[1]*side*k1/L],R=[at(e,front-o),at(m,front-o),at(m,d+o),at(e,d+o)],Y=[drop,top+rise,top+rise,drop];
      quad(Tm,...R.map((q,i)=>v(q,Y[i]+.12,nn,TR.DG,.95)));quad(Tm,...R.map((q,i)=>v(q,Y[i]-.02,[0,-1,0],TR.DG,.5)).reverse());
      for(const [z,s] of [[front-o,1],[d+o,-1]]){// 박공 끝의 흰 띠
        const f=[at(e,z),at(m,z),at(m,z),at(e,z)],h=[drop-.12,top+rise-.12,top+rise+.13,drop+.13];quad(Tm,...f.map((q,i)=>v(q,h[i],[N[0]*s,0,N[1]*s],TR.W,1)));
      }
    }
    for(const [z,s] of [[front,1],[d,-1]])tri(Tm,...[[l,top],[r,top],[m,top+rise]].map(([u,y])=>v(at(u,z),y,[N[0]*s,0,N[1]*s],TR.BR,1)));
  }
  yield;
  // A raised threshold meets a short paved approach to the parking lane. Sample
  // the lane end first, then use the very same triangles for drawing and walking.
  const road=window.Roads,oldSurface=road?.surfaceH,oldLift=road?.lift;
  if(!oldSurface||!oldLift)return {top:highest+.88,count};
  const origin=at(0,0),north=-12,rows=Array.from({length:12},(_,i)=>north+i).concat(3.15);
  const heights=[];
  for(let i=0;i<=columns;i++){
    const u=i*columnsWidth,lane=at(u,north),edge=Math.max(gh(...lane),oldSurface(...lane))+.035;
    heights.push(rows.map(v=>{
      if(v>=-1)return base+.015;
      const q=at(u,v),t=(v-north)/(-1-north);
      return Math.max(edge*(1-t)+(base+.015)*t,gh(...q)+.035);
    }));
  }
  for(let i=0;i<columns;i++)for(let j=0;j<rows.length-1;j++){
    const vertex=(col,row)=>{
      const q=at(col*columnsWidth,rows[row]);
      return [q[0],heights[col][row],q[1],0,1,0,...trimUV(j===rows.length-2?TR.LG:TR.DG,.5,.5),.94];
    };
    // Split explicitly at the same diagonal as the interpolation below.
    tri(Tm,vertex(i,j),vertex(i+1,j),vertex(i,j+1));
    tri(Tm,vertex(i+1,j),vertex(i+1,j+1),vertex(i,j+1));
  }
  function approach(x,z){
    const dx=x-origin[0],dz=z-origin[1],u=dx*.93525-dz*.35399,v=dx*.35399+dz*.93525;
    if(!(u>=0&&u<=w&&v>=north&&v<=rows[rows.length-1]))return null;/* 숫자가 아닌 자리도 여기서 걸러 낸다 */
    const i=Math.min(columns-1,Math.floor(u/columnsWidth)),a=u/columnsWidth-i;
    const j=Math.min(rows.length-2,Math.floor(v-north)),b=(v-rows[j])/(rows[j+1]-rows[j]);
    const h=heights[i],k=heights[i+1];
    return a+b<=1?h[j]+a*(k[j]-h[j])+b*(h[j+1]-h[j]):
      k[j+1]+(1-a)*(h[j+1]-k[j+1])+(1-b)*(k[j]-k[j+1]);
  }
  // Parked cars in the northern court face the apartments. Keep the entrances
  // and central access lane clear; paint sits on the ramp, not at a single Y.
  const paint=(u,v)=>{
    const q=at(u,v);
    return [q[0],approach(...q)+.006,q[1],0,1,0,...trimUV(TR.W,.5,.5),1];
  };
  for(const group of [[.03,3],[.66,5]])for(let j=0;j<group[1];j++){
    const u=w*group[0]+j*2.47;
    for(let v=-7;v< -2;v++)
      quad(Tm,paint(u,v),paint(u+.078,v),paint(u+.078,v+1),paint(u,v+1));
  }
  // Finish the ends of the embankment all the way down to the existing ground.
  for(const i of [0,columns])for(let j=0;j<rows.length-1;j++){
    const normal=i===0?[-.93525,0,.35399]:[.93525,0,-.35399];
    const v=(row,top)=>{
      const q=at(i*columnsWidth,rows[row]);
      return [q[0],top?heights[i][row]:gh(...q)-.05,q[1],...normal,...trimUV(TR.LG,.5,.5),.86];
    };
    quad(Tm,v(j,false),v(j+1,false),v(j+1,true),v(j,true));
  }
  road.surfaceH=(x,z)=>approach(x,z)??oldSurface(x,z);
  road.lift=(x,z)=>{const h=approach(x,z);return h==null?oldLift(x,z):h-G.hAt(x,z);};
  return {top:highest+.88,count};
}
SPEC["936"].exterior=staged(staffApartments);
function environmentalSafetyHall(F,Tm,P,ground,S){
  const front=edgeFacing(P,[.22,.98]),base=gh(...front.a)*.5+gh(...front.c)*.5,top=base+S.registeredHeight,fh=S.fh;
  let count=0;
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w;
    const frame=n[1]>.75||n[0]<-.90,bays=Math.max(1,Math.round(w/2.55));
    const masonry=frame?TL.DGRb:TL.BTL_BLANK;
    s.panel(0,w,ground-.60,Math.max(.6,base-ground+.60),0,masonry,bays);
    for(let f=0;f<2;f++){
      const y=base+fh*f;
      if(frame){
        const port=i===front.i&&f===0,l=port?w*.35:w,r=port?w*.58:w;
        if(l>.1)policyWindows(F,Tm,s,n,0,l,y,fh,Math.max(1,Math.round(l/2.55)),masonry,{width:.54,sill:f?.65:1.42,head:fh-.45,depth:.42,glass:GLASS_START+2,verticals:[],horizontals:[.29]});
        if(port){
          s.panel(l,r,y,fh,-1.54,TL.STO,2);s.slab(l,l+.19,-1.56,.02,y,fh,TR.DG);s.slab(r-.19,r,-1.56,.02,y,fh,TR.DG);
          s.slab(l,r,-1.55,.05,y+fh-.42,.42,TR.DG);
          policyWindows(F,Tm,s,n,r,w,y,fh,Math.max(1,Math.round((w-r)/2.55)),masonry,{width:.53,sill:1.42,head:fh-.45,glass:GLASS_START+2,verticals:[]});
        }
      }else if(w<10)s.panel(0,w,y,fh,0,masonry,bays);
      else policyWindows(F,Tm,s,n,0,w,y,fh,Math.max(2,Math.floor(w/6.2)),masonry,{width:.45,sill:1.19,head:fh-.83});
      count+=bays;
    }
    s.panel(0,w,base+2*fh,top-base-2*fh,0,masonry,bays);
    if(i===front.i)facadeLettering(F,"98",s.at(.81*w,.03),n,top-1.45);
  }
  flat(Tm,P,top,TR.RF);ring(Tm,P,.07,top-.17,top,TR.DG);
  return {top,count};
}
SPEC["98"].exterior=environmentalSafetyHall;
// 944. The campus aerial separates a long southwest solar roof from the
// northeast plant roof. SNU's completion photo shows glazing above a shared deck.
function samsungLab(F,Tm,P,base,S){
  const {at,rect,w,d,ry}=facilityFrame(P,[.736474,-.676465],[.676465,.736474]);
  const fh=S.fh,deck=base+4*fh,top=base+S.fl*fh;
  let count=0;
  // 아래 두 층(2026년 7월 로드뷰 1212805556): 초록 유리 사이의 주황 기둥과 회색 비늘살, 그 위 넓은 테라코타 판 띠와 파란 유리 틈, 남색 현관 차양.
  // 땅이 13m 오르므로 8.6m 토막마다 땅에 닿는 층을 골라 층 높이 단위로 올린다
  const tone=(rgb,draw)=>{const start=Tm.c.length;draw();for(let j=start;j<Tm.c.length;j+=3)for(let c=0;c<3;c++)Tm.c[j+c]*=rgb[c];};
  const AMBER=[.80,.43,.18],CLAY=[.70,.27,.115],NAVY=[.035,.075,.32];
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),len=s.w,seg=Math.max(1,Math.round(len/8.6));
    const level=u=>Math.max(0,Math.min(2,Math.round((gh(...s.at(u,1.6))-base)/fh-.12)));
    for(let k=0;k<seg;k++){
      const l=len*k/seg,r=len*(k+1)/seg,g=level((l+r)/2),y=base+g*fh,m=Math.max(1,Math.round((r-l)/2.64)),step=(r-l)/m;count+=m*4;
      s.panel(l,r,base-1.2,y-base+1.2,0,TL.STNb,m);
      s.panel(l,r,y,2*fh,-.05,GLASS_START+1,m);
      for(let f=g+2;f<4;f++)s.panel(l,r,base+f*fh,fh,0,TL.SAMSUNG_GLASS,2);
      tone(AMBER,()=>{for(let q=0;q<m;q++)s.slab(l+q*step,l+q*step+.27,-.06,.08,y,fh+.1,TR.W);});
      for(let q=0;q<m;q++){
        s.slab(l+(q+.5)*step,l+(q+.5)*step+.18,-.06,.05,y,fh+.1,TR.LG);
        if((q+k)%2)for(const lo of [.2,2.65])for(let t=0;t<7;t++)s.slab(l+(q+.5)*step+.2,l+(q+1)*step-.02,-.05,.02,y+lo+t*.31,.17,TR.LG);
      }
      for(const h of [0,2.45,fh+.02])s.slab(l,r,-.06,.06,y+h,.14,TR.LG);
      s.panel(l,r,y+fh+.95,2.8,-.02,GLASS_START+2,m);
      tone(CLAY,()=>s.slab(l+.42,r-.42,-.06,.12,y+fh+.95,2.8,TR.W));
      s.slab(l,r,-.05,.07,y+2*fh-.1,.14,TR.LG);
    }
    if(n[0]*.671+n[1]*.742>.9&&len>60){// 현관: 남색 차양과 테라코타 덩어리
      const near=s.at(0)[0]<s.at(len)[0],U=t=>near?t:len-t,L=Math.min(U(57),U(72)),R=Math.max(U(57),U(72)),l=Math.min(U(72),U(80)),r=Math.max(U(72),U(80)),y=gh(...s.at((L+R)/2,3.2));
      tone(NAVY,()=>s.slab(L,R,0,6.4,y+5.0,.75,TR.W));for(const u of [L+.9,R-.9])s.slab(u-.16,u+.16,5.5,5.82,y-1.2,6.3,TR.LG);
      tone(CLAY,()=>s.slab(l,r,.1,3.6,y+3.6,8.6,TR.W));
    }
  }
  flat(Tm,P,deck+.04,TR.RF);
  ring(Tm,P,.12,deck-.12,deck+.30,TR.LG);
  const southwest=rect(.012*w,.374*d,.427*w,.971*d);
  const northeast=rect(.750*w,.030*d,.987*w,.802*d);
  for(const wing of [southwest,northeast]){
    count+=walls(F,wing,base,4,S.fl,fh,()=>TL.SAMSUNG_GLASS,{bay:5.5});
    flat(Tm,wing,top+.05,TR.RF);
    ring(Tm,wing,.13,top-.10,top+.42,TR.LG);
    for(let i=0;i<wing.length;i++){
      const a=wing[i],b=wing[(i+1)%wing.length],n=outN(a,b,wing);
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]),bays=Math.round(length/2.8);
      for(let k=1;k<bays;k++){
        const t=k/bays,c=[a[0]+(b[0]-a[0])*t+n[0]*.10,a[1]+(b[1]-a[1])*t+n[1]*.10];
        boxT(Tm,c,deck,.15,top-deck,.32,Math.atan2(b[1]-a[1],b[0]-a[0]),k%3===0?TR.BE:TR.LG,.93,true);
      }
    }
  }
  // The orange surrounds turn the corner at upper window level. They frame
  // the glass with four narrow profiles rather than covering it with a panel.
  function frame(a,b,y,h,n){
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),angle=Math.atan2(dz,dx);
    const pt=t=>[a[0]+dx*t+n[0]*.28,a[1]+dz*t+n[1]*.28];
    function bar(t,lo,width,height){
      const start=Tm.c.length;
      boxT(Tm,pt(t),lo,width,height,.54,angle,TR.W,1);
      for(let j=start;j<Tm.c.length;j+=3){Tm.c[j+1]*=.34;Tm.c[j+2]*=.095;}
    }
    bar(.5,y,len,.42);bar(.5,y+h-.42,len,.42);
    for(const t of [0,1])bar(t,y,.44,h);
  }
  const v=[.676465,.736474],u=[.736474,-.676465];
  frame(at(.012*w,.374*d),at(.24*w,.374*d),top-2.1*fh,fh,[-v[0],-v[1]]);
  frame(at(.012*w,.374*d),at(.012*w,.67*d),top-2.1*fh,fh,[-u[0],-u[1]]);
  frame(at(.750*w,.47*d),at(.750*w,.79*d),top-2.65*fh,.85*fh,[-u[0],-u[1]]);
  frame(at(.482*w,.365*d),at(.724*w,.368*d),deck-1.38*fh,1.36*fh,[-v[0],-v[1]]);
  // On the roof plan, two solar canopies share the southwest roof. Mechanical
  // equipment is grouped on the other roof, leaving the middle garden open.
  for(const x of [.096*w,.260*w]){
    const width=.147*w,depth=.49*d,z=.67*d,y=top+1.75;
    for(const a of [-.42,.42])for(const b of [-.42,.42])
      boxT(Tm,at(x+a*width,z+b*depth),top+.06,.16,1.69,.16,ry,TR.DG,.84);
    boxT(Tm,at(x,z),y,width,.14,depth,ry,TR.DG,.82);
    for(let i=0;i<4;i++)for(let j=0;j<5;j++){
      const panel=rect(x+width*(i/4-.5)+.06,z+depth*(j/5-.5)+.06,
        x+width*((i+1)/4-.5)-.06,z+depth*((j+1)/5-.5)-.06);
      quad(F,...panel.map(([px,pz],k)=>[px,y+.16,pz,0,1,0,...tileUV(TL.SOL,k===1||k===2?1:0,k>1?1:0),1,0,0]));
    }
  }
  for(const z of [.19,.35,.51,.67])boxT(Tm,at(.912*w,z*d),top+.06,.067*w,1.55,.115*d,ry,TR.LG,.90);
  const garden=rect(.49*w,.52*d,.63*w,.77*d);
  flat(Tm,garden,deck+.13,TR.RG);
  cylinder(F,Tm,at(.720*w,.682*d),5.1,deck+.05,deck+.64*fh,TL.GTE,TR.RG);
  return {top:top+1.92,count};
}
SPEC["944"].exterior=samsungLab;
// 2026년 7월 로드뷰(1212805746): 밖으로 내민 청회색 금속 처마 띠, 길 쪽(북)은 큰 유리와 짙은 나무벽, 서쪽은 유리 가게 앞. 동쪽과 남쪽은 보이지 않아 흰 벽 그대로
function hoamOffice(F,Tm,P,ground,S){
  const top=ground+S.registeredHeight,eave=ground+2.62,Q=offsetRaw(P,-.95);
  let count=0;
  for(let i=0;i<P.length;i++){
    const j=(i+1)%P.length,a=P[i],c=P[j],n=outN(a,c,P),s=streetFacade(F,Tm,a,c,n),w=s.w,north=n[1]<-.8,west=n[0]<-.8;
    s.panel(0,w,ground-.55,.59,0,TL.STNb);
    // t 는 북서쪽 모서리에서 잰 거리
    const far=s.at(0),near=s.at(w),flip=north?far[0]>near[0]:far[1]>near[1],span=(p,q)=>flip?[w-q,w-p]:[p,q];
    if(north||west){
      const glass=north?[[.35,3.25,2]]:[[.35,1.75,1],[2.0,w-.35,Math.round((w-2.4)/2.3)]];
      s.panel(0,w,ground,eave-ground,0,TL.STNb,2);
      for(const [p,q,cells] of glass){
        const [l,r]=span(p,q);s.panel(l,r,ground+.10,2.42,.04,GLASS_START+1,cells);count+=cells;
        for(let k=0;k<=cells;k++){const u=l+(r-l)*k/cells;s.slab(u-.045,u+.045,.02,.13,ground+.06,2.5,TR.LG);}
        for(const h of [.06,1.02,2.46])s.slab(l,r,.02,.12,ground+h,.08,TR.LG);
      }
      if(north){// 짙은 갈색 나무 판벽
        const [l,r]=span(3.45,w-.05);s.slab(l,r,.01,.09,ground+.04,eave-ground-.04,TR.BR,.8);
        for(let u=l+.12;u<r-.05;u+=.24)s.slab(u-.02,u+.02,.085,.11,ground+.06,eave-ground-.08,TR.SO,.62);
      }
    }else if(w<8)s.panel(0,w,ground,2.95,0,TL.WHITE_END,3);
    else{policyWindows(F,Tm,s,n,0,w,ground,2.95,3,TL.WHITE_END,{width:.57,sill:1.08,head:2.46});count+=3;}
    // 세로 이음이 있는 금속 처마 띠
    const f=streetFacade(F,Tm,Q[i],Q[j],n),yaw=Math.atan2(Q[j][1]-Q[i][1],Q[j][0]-Q[i][0]),ribs=Math.round(f.w/.48);
    boxT(Tm,f.at(f.w/2,-.05),eave,f.w,top+.02-eave,.10,yaw,TR.LG,.80);
    for(let k=0;k<=ribs;k++)f.slab(f.w*k/ribs-.014,f.w*k/ribs+.014,-.01,.03,eave+.02,top-eave-.04,TR.LG);
  }
  flat(Tm,Q,eave+.01,TR.LG,.72,[],true);flat(Tm,Q,top,TR.RF);ring(Tm,Q,.04,top-.03,top+.07,TR.LG);
  return {top:top+.07,count};
}
SPEC["127-1"].exterior=hoamOffice;
return {details,environmentDeck,geneticsAnnex:staged(geneticsAnnex)};
};
dispatchEvent(new Event("gwanak:south-street"));
