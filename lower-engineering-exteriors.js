/* Road-facing screens and entrances in the lower engineering campus. */
window.LowerEngineeringExteriors=function({stairWall35,TR,TL,facadeEdges,along,workshopBay,cladding,box,fbox,incline,signQuad,panelTilt,gh,roof,eaveRing,trimPlan,quad,tri,trimUV,tileUV,chemicalInstituteEntry}){
function lowerCampusFront(S,F,Tm,I){
  const {P,Y0,YT,FH}=I;
  const pane=(e,from,to,y,wall,left,right,bottom,top,metal=TR.W,divisions=[.5])=>
    workshopBay(F,Tm,e,from,to,y,y+FH,wall,{left,right,bottom,top,depth:.20,frame:.075,
      frameDepth:.07,verticals:divisions,metal,glassTile:TL.GDARK});
  for(const e of facadeEdges(P)){
    const w=e.L;
    if(S.id==="35"&&e.n[1]<-.85){
      const offset=1.47;
      cladding(F,e,0,1,Y0,Y0+FH,TL.GREY,-offset);
      box(Tm,along(e,.5,-offset/2),Y0+FH-.18,w,.21,offset+.08,e.ry,TR.ROOF,.70);
      for(const t of [.06,.94])box(Tm,along(e,t,-.32),Y0,.30,FH,.37,e.ry,TR.SILVER,.90);
      for(const t of [0,1])box(Tm,along(e,t,-offset/2),Y0,.10,FH,offset,e.ry,TR.SILVER,.85);
      // Three groups of external screens hang from the north curtain wall.
      const bayCount=Math.max(1,Math.round(w/3.35)),bay=w/bayCount,storey=(YT-Y0-FH)/3;
      for(let row=0;row<3;row++)for(let i=0;i<bayCount;i++){
        const y=Y0+FH+row*storey;
        workshopBay(F,Tm,e,i*bay,(i+1)*bay,y,y+storey,TL.GREY,{left:.08,right:bay-.08,bottom:.25,top:storey-.29,
          depth:.11,frame:.067,verticals:[.48],horizontals:[.73],metal:TR.SILVER,glassTile:TL.GREYR});
        if(i%3!==0)for(let j=0;j<7;j++)box(Tm,along(e,(i+.48)/bayCount,.24),y+.61+j*.40,bay*.83,.074,.18,e.ry,TR.SILVER,.89);
      }
    }else if(S.id==="35"&&stairWall35(e)){
      // 창 없는 연보랏빛 회색 계단실이 본채 지붕보다 한 층 남짓 높이 솟는다.
      const tint=[.66,.64,.69],top=YT+4.7,ground=Math.min(gh(...along(e,0,.5)),gh(...along(e,1,.5)))-.5;
      const back=along(e,.52,-4.1),side=along(e,-.02,-4.6),Q=[e.a,e.c,back,side];
      cladding(F,e,0,1,Math.min(Y0,ground),YT,TL.WHITE,.03,tint);
      for(const q of facadeEdges(Q))cladding(F,q,0,1,YT-.1,top,TL.WHITE,.02,tint);
      roof(Tm,Q,top,TR.ROOF,.86);eaveRing(Tm,Q,.06,top-.02,top+.16,top+.1,TR.SILVER);
    }else if(S.id==="37"){
      if(e.n[1]>.90){
        for(let j=0;j<S.fl;j++){
          const y=Y0+j*FH;
          pane(e,0,w*.50,y,TL.WHITE,w*.38,w*.455,.83,FH-.63,TR.SILVER,[]);
          pane(e,w*.50,w,y,TL.WHITE,w*.08,w*.27,.78,FH-.68,TR.DARK);
        }
        box(Tm,along(e,.81,.67),Y0+FH*2.2,w*.18,.31,1.36,e.ry,TR.W);
      }else if(w>13){
        const n=Math.round(w/6.8);
        for(let i=0;i<=n;i++)box(Tm,along(e,i/n,.12),Y0,.41,YT-Y0,.37,e.ry,TR.W,.96);
      }
    }else if(S.id==="41"&&e.n[0]<-.92){
      for(let j=0;j<2;j++){
        const y=Y0+j*FH;
        // A short pair and a wider three-light group flank a blind centre panel.
        pane(e,0,w*.44,y,TL.GREY,w*.075,w*.32,.95,FH-.52,TR.W,[.5]);
        pane(e,w*.44,w,y,TL.GREY,w*.07,w*.50,.95,FH-.52,TR.W,[.34,.68]);
      }
    }else if(S.id==="42-1"&&e.n[1]<-.9){
      const spine=.24*w;
      for(let j=0;j<S.fl;j++){
        const y=Y0+j*FH;
        pane(e,0,spine,y,TL.GREY,.11,spine-.14,.09,FH-.12,TR.SILVER,[.5]);
        if(j===0||j===2){
          pane(e,spine,w,y,TL.YELLOW,w*.12,w*.224,j===0?.91:1.42,j===0?2.02:2.22,TR.W,[]);
        }else workshopBay(F,Tm,e,spine,w,y,y+FH,TL.YELLOW,null);
      }
      const side=facadeEdges(P).find(a=>a.n[0]<-.90);
      if(side){
        const t=side.a[1]<side.c[1]?.08:.92;
        cladding(F,side,t-.055,t+.055,Y0,Y0+2.85,TL.STORE,.085);
        box(Tm,along(side,t,.41),Y0+2.87,side.L*.14,.17,1.02,side.ry,TR.SILVER);
      }
    }else if(S.id==="44-1"&&(e.n[1]<-.2||e.n[0]<-.58)){
      for(let j=1;j<S.fl;j++){
        const y=Y0+j*FH;
        box(Tm,along(e,.5,.24),y+.11,w+.035,.075,.58,e.ry,TR.SILVER,.95);
        const n=Math.max(1,Math.round(w/2.65));
        if(w>2.4)for(let k=0;k<n;k++){
          const t=(k+.32)/n;
          incline(Tm,along(e,t,.05),y+.83,along(e,t,.45),y+.22,.046,TR.SILVER);
        }
      }
    }
  }
}

// Public campus-map elevations. Each wall is fitted to its existing game footprint.
function campusAnnex(b,S,F,Tm,P){
  if(S.id==="21-1")return pharmacyStore(b,F,Tm,P);
  const edges=facadeEdges(P);
  const front=edges.reduce((best,e)=>e.n[1]>best.n[1]?e:best);
  const floor=gh(...along(front,.5,.5)),sides=edges.map(e=>gh(...along(e,.5,0))),low=Math.min(floor,...sides)-.18;
  const h=4.1,cap=floor+h;
  for(const e of edges)cladding(F,e,0,1,low,cap,TL.WHITE,0);
  roof(Tm,P,cap,TR.ROOF,.87);eaveRing(Tm,P,.11,cap,cap+.18,cap+.15,TR.TEAL);
  box(Tm,along(front,.31,.52),floor+2.37,2.24,.17,1.16,front.ry,TR.SILVER);
  const top=cap+.18;
  b.fl=1;b.ground=low;b.top=top;b.H=top-low;b.h=top-floor;if(b.labelS)b.labelS.position.y=top+3;
  return {fl:1,Y0:floor,top,approach:[front.a,front.c]};
}
/* 21-1동 약대 시약창고(로드뷰 1212805249, 2026-07). 흰 네모 판을 두른 키 3.4m 창고가 43동 북쪽 벽까지 이어지고,
   북쪽 절반은 키가 낮아 노출 콘크리트 틀 안쪽으로 판벽이 들어가 있다. 납작한 흰 지붕이 조금 나온다. */
function pharmacyStore(b,F,Tm,P){
  const edges=facadeEdges(P),front=edges.reduce((best,e)=>e.n[0]>best.n[0]?e:best);
  const south=front.a[1]>front.c[1]?front.a:front.c,north=south===front.a?front.c:front.a,L=front.L;
  const v=[(south[0]-north[0])/L,(south[1]-north[1])/L],s=p=>(p[0]-north[0])*v[0]+(p[1]-north[1])*v[1],cut=4.7;
  // 43동 북쪽 벽선까지 늘인다
  const wall=q=>{const t=(513.2+(q[0]-56.9)*.4026-q[1])/(v[1]-v[0]*.4026);return [q[0]+v[0]*t,q[1]+v[1]*t];};
  const tall=trimPlan(P,p=>s(p)-cut).map(p=>s(p)>L-.6?wall(p):p),shed=trimPlan(P,p=>cut-s(p));
  const floor=gh(...along(front,.5,.6)),low=Math.min(...tall.concat(P).map(p=>gh(...p)))-.25,cap=floor+3.35,capN=floor+2.62;
  const panels=(Q,y)=>{for(const e of facadeEdges(Q)){
    cladding(F,e,0,1,low,y,TL.WHITE,0,.93);
    const n=Math.max(1,Math.round(e.L/1.9)),m=Math.max(2,Math.round((y-floor)/.9));
    for(let i=0;i<=n;i++)box(Tm,along(e,i/n,.012),low,.028,y-low,.024,e.ry,TR.ROOF,.86);
    for(let j=1;j<m;j++)box(Tm,along(e,.5,.012),floor+j*(y-floor)/m-.014,e.L,.028,.024,e.ry,TR.ROOF,.86);
  }};
  panels(tall,cap);panels(shed,capN);
  for(const [Q,y] of [[tall,cap],[shed,capN]]){roof(Tm,Q,y,TR.ROOF,.9);eaveRing(Tm,Q,.24,y,y+.13,y+.1,TR.W);}
  // 북쪽 절반 앞의 노출 콘크리트 틀(판벽이 안쪽 1.1m 뒤에 보인다)
  const at=(m,d)=>[north[0]+v[0]*m+front.n[0]*d,north[1]+v[1]*m+front.n[1]*d],K=TR.W,ry=front.ry;
  box(Tm,at(cut/2,.55),floor+1.95,cut,.52,1.15,ry,K,.74);
  box(Tm,at(.42,.55),floor-.3,.84,2.26,1.15,ry,K,.74);box(Tm,at(cut-.1,.55),floor-.3,.2,2.26,1.15,ry,K,.74);
  box(Tm,at(cut/2,.6),floor-.3,cut,.34,1.3,ry,K,.80);
  const top=cap+.13;
  b.fl=1;b.ground=low;b.top=top;b.H=top-low;b.h=top-floor;if(b.labelS)b.labelS.position.y=top+3;
  return {fl:1,Y0:floor,top,approach:[front.a,front.c]};
}

// The imagery shows 330's pale plant and arched glass return beside the lighter,
// twin-bay vehicle hall. Both sit inside the single existing campus outline.
function serviceHalls(b,S,F,Tm,P){
  const low=Math.min(...P.map(p=>gh(...p)))-.2,street=gh(-52.2,1384.2),base=Math.max(low,street-.42);
  const finish=(foot,y,h,tile)=>{for(const e of facadeEdges(foot))cladding(F,e,0,1,y,y+h,tile,0);
    roof(Tm,foot,y+h,TR.ROOF,.88);};
  const plant=trimPlan(trimPlan(P,p=>p[0]+71.3),p=>1372.1-p[1]),workshop=trimPlan(P,p=>-71.3-p[0]);
  const high=base+10.4;
  finish(plant,low,base+5.89-low,TL.GREY);
  const plantCore=trimPlan(plant,p=>1360-p[1]),plantEnd=trimPlan(trimPlan(plant,p=>p[1]-1360),p=>p[0]+59.74);
  finish(plantCore,base+5.89,high-base-5.89,TL.GREY);
  finish(plantEnd,base+5.89,high-base-5.89,TL.GREY);
  // Concrete panels have separated vertical seams, with tall slit glazing.
  for(const e of facadeEdges(plant)){
    if(e.L<8||e.n[1]>.7||e.n[0]<-.7)continue;
    const n=Math.ceil(e.L/4.2);
    for(let i=1;i<n;i++)box(Tm,along(e,i/n,.028),base,.038,high-base,.055,e.ry,TR.ROOF,.66);
    box(Tm,along(e,.5,.031),base+5.42,e.L,.05,.061,e.ry,TR.ROOF,.66);
  }
  const east=facadeEdges(plant).filter(e=>e.n[0]>.9).sort((a,b)=>b.L-a.L)[0];
  for(const u of [.18,.40,.74])box(Tm,along(east,u,.04),base+4.1,.87,2.55,.075,east.ry,TR.TEAL,.62);
  const shedTop=base+5.30;
  finish(workshop,low,shedTop-low,TL.SHED);
  const curved=(cx,z0,z1,rx,rise,y,tile,glazed)=>{
    const N=12,nz=glazed?7:12;
    function arch(a,z){
      const c=Math.cos(a),s=Math.sin(a),unit=Math.hypot(c/rx,s/rise);
      return [cx+rx*c,y+rise*s,z,c/rx/unit,s/rise/unit,0,...(glazed?tileUV(TL.GTEAL,.30+.10*c,.57+.16*s):trimUV(tile,.4+.18*c,.42+.3*s)),glazed?.85:.97];}
    for(let k=0;k<N;k++){const a0=Math.PI*k/N,a1=Math.PI*(k+1)/N;
      quad(glazed?F:Tm,arch(a0,z0),arch(a1,z0),arch(a1,z1),arch(a0,z1));
      for(const z of [z0,z1]){
        const p=arch(a0,z),q=arch(a1,z),bottom=[cx,y,z,0,0,z===z1?1:-1,...trimUV(tile,.54,.5),glazed?.63:.93];
        if(glazed){
          for(const v of [p,q,bottom]){v[3]=0;v[4]=0;v[5]=z===z1?1:-1;[v[6],v[7]]=tileUV(TL.GTEAL,.42+(v[0]-cx)/rx*.14,.54+(v[1]-y)/rise*.18);v[8]=.86;}
        }
        tri(glazed?F:Tm,...(z===z1?[bottom,p,q]:[bottom,q,p]));
      }
      if(k%2===0||glazed){const x=cx+rx*Math.cos(a0);
        box(Tm,[x,(z0+z1)/2],y+rise*Math.sin(a0),.061,.066,z1-z0,0,TR.ROOF,.72);}
      if(glazed||k%2===0)for(let n=0;n<=nz;n++){
        const z=z0+n*(z1-z0)/nz,a=arch(a0,z),c=arch(a1,z);
        incline(Tm,[a[0],z],a[1]+.040,[c[0],z],c[1]+.040,.064,glazed?TR.DARK:TR.SILVER);
      }
    }
  };
  curved(-78.12,1331.0,1389.85,6.85,1.82,shedTop,TR.SILVER,false);
  curved(-65.25,1360.0,1372.43,5.5,4.0,base+5.89,TR.ROOF,true);
  b.walkThrough=(x,z,pad=0)=>x>-71.3+pad&&z>1372.43+pad;
  // The glazed stair volume returns onto the visible southern wall.
  for(let row=0;row<3;row++)for(let bay=0;bay<5;bay++){
    const x=-70.69+bay*2.18;
    fbox(F,[x+1.06,1372.28],base+row*1.98,2.12,1.90,.20,0,TL.GTEAL,2.12,1.90);
  }
  for(let k=1;k<6;k++){
    const a=Math.PI*k/6,x=-65.25+5.5*Math.cos(a),y=base+5.89+4*Math.sin(a);
    incline(Tm,[-65.25,1372.47],base+5.89,[x,1372.47],y,.105,TR.DARK);
  }
  const v=[-78.13,1391.38];
  for(const side of [-1,1])box(Tm,[v[0]+side*3.23,v[1]],base+.12,5.47,4.52,.10,0,TR.W,.84);
  b.ground=low;b.fl=3;b.top=Math.max(high,base+9.98);b.h=b.H=b.top-low;if(b.labelS)b.labelS.position.y=b.top+4;
  return {fl:3,Y0:base,workshopBays:2,roofSections:2};
}

// 311's principal elevation faces the south-east bend. The long, lower glazed
// bays are separated by tall stone piers. The diagram in the campus map and the
// east and south street photographs show a higher north wing behind this block.
function chemicalFront(b,S,F,Tm,P,base,FH){
  const rear=trimPlan(P,p=>1450.3-p[1]),edge=facadeEdges(P);
  const top=base+FH*5,street=gh(74.0,1468),lowTop=Math.min(top-.68*FH,street+3.05*FH);
  for(const e of edge){
    if(e.L<.5)continue;
    const n=Math.max(1,Math.round(e.L/4.0)),bay=e.L/n;
    const ground=Math.min(base,gh(...along(e,.5,0)))-.14;
    for(let i=0;i<n;i++){
      const lo=i*bay,hi=lo+bay,front=(e.n[0]>.70||e.n[1]>.8)&&along(e,.5,0)[1]>1451;
      const apron=front?Math.max(ground,Math.min(lowTop-2.0*FH,street)):base+FH*.6;
      if(apron>ground+.02)workshopBay(F,Tm,e,lo,hi,ground,apron,TL.WHITE,null);
      const middle=lowTop-FH;
      workshopBay(F,Tm,e,lo,hi,apron,middle,TL.WHITE,{left:.12*bay,right:.88*bay,bottom:.12,top:middle-apron-.22,frame:.088,depth:.32,metal:TR.DARK,glassTile:TL.GTEAL,verticals:[.49],horizontals:[.54]});
      workshopBay(F,Tm,e,lo,hi,middle,lowTop,TL.WHITE,{left:.13*bay,right:.87*bay,bottom:.71,top:FH-1.02,frame:.076,depth:.27,metal:TR.SILVER,glassTile:TL.GTEAL,verticals:[.48],horizontals:[]});
      if(front)box(Tm,along(e,(i+.5)/n,.024),middle-.16,bay-.01,.61,.14,e.ry,TR.W);
    }
  }
  roof(Tm,P,lowTop,TR.ROOF,.85);eaveRing(Tm,P,.17,lowTop-.03,lowTop+.41,lowTop+.15,TR.W);
  for(const e of facadeEdges(rear)){
    const n=Math.max(1,Math.round(e.L/4.5)),bay=e.L/n;
    for(let i=0;i<n;i++)workshopBay(F,Tm,e,i*bay,(i+1)*bay,lowTop+.10,top,TL.WHITE,
      {left:.25*bay,right:.78*bay,bottom:.55,top:top-lowTop-.76,depth:.21,frame:.074,metal:TR.SILVER,glassTile:TL.GTEAL,verticals:[.55],horizontals:[]});
  }
  roof(Tm,rear,top,TR.ROOF,.86);eaveRing(Tm,rear,.11,top-.05,top+.52,top+.18,TR.W);
  const east=edge.find(e=>e.n[0]>.9&&along(e,.5,0)[1]>1453);
  const northEntry=edge.find(e=>e.n[0]>.95&&Math.min(e.a[1],e.c[1])<1425);
  if(northEntry)chemicalInstituteEntry(Tm,northEntry,top);
  if(east){
    const y=lowTop+.56;
    box(Tm,along(east,.51,-1.88),y,east.L*.63,.17,2.95,east.ry,TR.W);
    for(let i=0;i<12;i++)box(Tm,along(east,.18+i*.06,-.38),y+.17,.084,.47,2.92,east.ry,TR.SILVER);
  }
  const west=edge.filter(e=>e.n[0]<-.90).sort((a,b)=>b.L-a.L)[0];
  if(west)window.CampusInscriptions?.place(Tm,"311-edrc",along(west,.20,.18),west.n,lowTop-.91,4.3,.91);
  b.fl=5;b.h=22.7;b.ground=base;b.top=top+.52;b.H=b.top-base;b.floorSource="서울시 건축물대장 표제부";if(b.labelS)b.labelS.position.y=b.top+5;
  return {fl:5,Y0:base,lowRoof:lowTop,top:b.top,approach:east?[east.a,east.c]:[]};
}

function engineeringStreetFaces(b,S,F,Tm,I){
  const {P,Y0,YT,FH}=I,edges=facadeEdges(P);
  // On the campus footprint 31-1 is the silver north return of 31. A separate
  // solid here would intersect the existing hall and double its collision mask.
  if(S.id==="31"){
    const e=edges.find(q=>q.n[1]<-.92&&q.L>45);
    if(e){
      const center=(-90.1-e.a[0])/(e.c[0]-e.a[0]),l=center-8.0/e.L,r=center+8.0/e.L;
      cladding(F,e,l,r,Y0,YT,TL.GREY,.24);
      for(let f=0;f<S.fl;f++){
        const y=Y0+f*FH;
        cladding(F,e,l+(r-l)*.40,r-.022,y+.30,y+FH-.30,TL.GTEAL,.27);
        box(Tm,along(e,(l+r)*.5,.35),y+FH-.25,(r-l)*e.L,.22,.76,e.ry,TR.SILVER);
        for(let j=1;j<=3;j++)box(Tm,along(e,l+(r-l)*(.37+j*.14),.30),y+.28,.09,FH-.52,.11,e.ry,TR.SILVER);
      }
      box(Tm,along(e,(l+r)*.5,.29),YT,(r-l)*e.L+.19,.30,.71,e.ry,TR.SILVER);
    }
  }
  if(S.id==="33"||S.id==="36"){
    for(const e of edges){
      if(e.L<18)continue;
      // The low concrete railing has open slots below a projecting flat cap.
      box(Tm,along(e,.5,.17),YT+I.par+.34,e.L+.14,.18,.40,e.ry,TR.W);
      const bays=Math.max(2,Math.round(e.L/(S.id==="36"?4.05:5.45)));
      for(let j=0;j<=bays;j++)box(Tm,along(e,j/bays,.15),YT+I.par,.18,.37,.30,e.ry,TR.W);
    }
  }
  if(S.id==="312"){
    // Projecting western lab is lower than the rear slab. The black fascia
    // wraps all three outside faces. The narrow piers rise beyond the cap.
    const e=edges.filter(o=>o.n[0]<-.85).sort((a,b)=>b.L-a.L)[0];
    if(!e)return;
    const wing=[along(e,.32,.02),along(e,.89,.02),along(e,.89,3.0),along(e,.32,3.0)];
    const apron=gh(...along(e,.67,3.2))-.17,top=Math.min(YT-FH*.9,apron+3.2*FH);
    const floor=Math.min(apron,...wing.map(p=>gh(...p)-.23));
    for(const side of facadeEdges(wing).filter(side=>side.n[0]<.7)){
      cladding(F,side,0,1,floor,top,TL.WHITE,0);
      const n=side.L>5?4:1;
      for(let j=0;j<n;j++)box(Tm,along(side,j/n,.065),floor,.042,top-floor,.060,side.ry,TR.SILVER,.79);
      for(let j=1;j<=3;j++)box(Tm,along(side,.5,.09),floor+(top-floor)*j/3-.35,side.L+.05,.33,.20,side.ry,TR.DARK,.78);
    }
    roof(Tm,wing,top,TR.ROOF,.9);
    for(const u of [.32,.89])box(Tm,along(e,u,3.02),floor,.24,top-floor+.67,.28,e.ry,TR.SILVER);
  }
  if(S.id==="314"){
    const e=edges.find(edge=>edge.L>55&&edge.n[0]>.85);
    if(!e)return;
    // 길 쪽 긴 면(카카오 로드뷰 2026-08: 1213023483, 1213023477). 옅은 회색 금속판 사이로 층 높이의 4분의 3을 차지하는 긴 유리 띠 네 줄,
    // 아래 줄일수록 남쪽 끝에서 더 들어간 자리에서 시작한다. 1층은 짙은 유리벽과 가운데 현관, 남쪽 끝은 열린 작업장. 높이는 길 바닥에서 잰 것.
    const w=e.L,south=e.a[1]>e.c[1],T=u=>south?u/w:1-u/w,span=(l,r)=>south?[l,r]:[w-r,w-l],street=u=>gh(...along(e,T(u),1.3))+.05,R=street(w/2),top=I.YT,unit=3.6,start=[13.5,10,6.5,3];
    const bay=(l,r,y,h,o)=>{const [a,b]=span(l,r);workshopBay(F,Tm,e,a,b,y,y+h,TL.GREY,o);},clad=(l,r,lo,hi)=>{if(r-l>.05&&hi-lo>.05){const [a,b]=span(l,r);cladding(F,e,a/w,b/w,lo,hi,TL.GREY,0);}};
    const bar=(l,r,y,h,d0,d1,trim,k)=>box(Tm,along(e,T((l+r)/2),(d0+d1)/2),y,r-l,h,d1-d0,e.ry,trim,k),base=R+2.45;
    for(let k=0;k<4;k++){
      const y=base+unit*k,l=start[k],n=Math.round((w-l-1.2)/4.8),c=(w-l-1.2)/n;
      clad(0,l,y,y+unit);clad(w-1.2,w,y,y+unit);
      for(let j=0;j<n;j++)bay(l+c*j,l+c*(j+1),y,unit,{left:0,right:c,bottom:.62,top:3.38,depth:.16,frame:.06,frameDepth:.07,verticals:[.25,.5,.75],horizontals:[.28],metal:TR.SILVER,glassTile:TL.GTEAL});
      bar(l,w-1.2,y+3.36,.10,0,.52,TR.SILVER,.95);bar(l,w-1.2,y+.52,.07,0,.24,TR.SILVER,.9);
    }
    clad(0,w,base+unit*4,top);
    // 1층
    const low=Math.min(Y0,R-3.4),deep=(l,r,lo)=>{const [a,b]=span(l,r);cladding(F,{...e,a:along(e,a/w,-.9),c:along(e,b/w,-.9),L:b-a},0,1,lo,base,TL.STORE,0);};
    clad(0,11.5,low,base);clad(43,w,low,base);
    {const [l,r]=[4.2,10.8],y=street(7.5);bar(l,r,y,2.35,.02,.10,TR.DARK,.8);}
    deep(11.5,35,Math.min(street(12),street(34))-.4);deep(35,43,street(39)-.3);
    for(let u=11.5;u<=35.1;u+=4.7)bar(u-.16,u+.16,low,base-low,-.9,.04,TR.SILVER,.86);
    for(const h of [.75,1.65])bar(11.5,35,R+h-.6,.07,-.92,-.80,TR.SILVER,.9);
    bar(34.8,42.6,R+1.55,.55,-.1,2.3,TR.W,.95);bar(42.6,43.1,low,base-low,-.9,.12,TR.SILVER,.9);
    for(const u of [35.2,42.2]){const q=along(e,T(u),2.0),g=gh(...q);box(Tm,q,g-.2,.24,R+1.6-g,.24,e.ry,TR.SILVER,.9);}
    for(const u of [48,52.5,57]){bar(u-1.1,u+1.1,R+.4,1.5,.02,.07,TR.DARK,.75);bar(u-1.2,u+1.2,R+1.9,.09,0,.12,TR.SILVER,.9);}
  }
}

return {lowerCampusFront,campusAnnex,serviceHalls,chemicalFront,engineeringStreetFaces,
  louver321(b,S,F,Tm,I){
    const front=I.LG;
    for(const edge of facadeEdges(I.P)){
      if(edge.L<8)continue;
      const bays=Math.round(edge.L/4.2);
      for(let k=0;k<=bays;k++){
        const post=along(edge,k/bays,0.54);
        box(Tm,post,I.Y0+I.FH,0.095,I.YT-I.Y0-I.FH+0.65,0.095,edge.ry,TR.SILVER,0.9);
      }
      for(const level of [2,3,4]){
        const y=I.Y0+level*I.FH-0.4;
        for(let strip=0;strip<4;strip++){
          box(Tm,along(edge,0.5,0.2+strip*0.29),y+strip*0.045,
              edge.L,0.1,0.16,edge.ry,TR.WOOD,0.85);
        }
      }
    }
    const core=along(front,0.83,-1.05), coreY=I.Y0-0.15, coreTop=I.YT+2.05;
    fbox(F,core,coreY,4.8,coreTop-coreY,3.7,front.ry,TL.STAIRG,3.0,2.4);
    box(Tm,core,coreTop,4.9,0.18,3.8,front.ry,TR.SILVER,0.95);
    // 열린 박공 퍼걸러. 능선과 처마 사이 목재 두 면 사이로 하늘이 보인다.
    const width=front.L*0.54,depth=8.6;
    for(const side of [-1,1]){
      const roofCenter=along(front,0.40,-depth/2);
      const dz=[-Math.sin(front.ry),Math.cos(front.ry)];
      for(let k=0;k<16;k++){
        const x=(k/15-0.5)*width;
        const q=[roofCenter[0]+Math.cos(front.ry)*x+dz[0]*side*depth/4,
                 roofCenter[1]+Math.sin(front.ry)*x+dz[1]*side*depth/4];
        panelTilt(Tm,q,I.YT+1.35,0.22,depth/2,front.ry,side*0.23,TR.WOOD);
      }
      const eave=[roofCenter[0]+dz[0]*side*depth/2,roofCenter[1]+dz[1]*side*depth/2];
      box(Tm,eave,I.YT+0.72,width+0.22,0.18,0.2,front.ry,TR.WOOD,0.9);
    }
    I.top=coreTop+0.18;
  },
  // 공대상상 12호 인쇄 16쪽과 설계사 준공사진. 중정, 남향 가로 차양과 동쪽 날개의 수직 차양.
  // https://junglim.com/snu-graduate-research-ctr/ (준공 지상 5층)
  // https://www.cndcon.co.kr/27 (부분 증축 지상 6층, 옥탑 위치는 추정)
  // https://eng.snu.ac.kr/sites/default/files/gongdaesangsang-12ho-2015nyeon_6weol.pdf
  architectureScreens(b,S,F,Tm,I){
    const base=I.Y0+I.FH, height=I.YT-base;
    const edges=facadeEdges(I.P);
    const ends=edges.filter(edge=>edge.n[0]>0.9 && edge.L>13);
    const solidEnd=ends.reduce((best,edge)=>!best||edge.a[1]>best.a[1]?edge:best,null);
    for(const edge of edges){
      if(edge.L<10)continue;
      const westScreen=edge.n[0]<-.90&&edge.L>13;
      const isEnd=ends.includes(edge)||westScreen, bays=Math.max(1,Math.round(edge.L/5));
      for(const t of [0,1]){
        box(Tm,along(edge,t,0.24),base,0.54,height,0.54,edge.ry,TR.W,1);
      }
      for(let k=0;isEnd && k<bays;k++){
        const bay=edge.L/bays;
        const fraction=edge===solidEnd||(westScreen&&edge.a[1]>828)?0.98:0.70;
        // 카카오 로드뷰 1213022426(2026-08): 길 쪽 끝벽은 나무색이 아니라 짙은 회색 세로 날개다.
        const frameMat=TR.SILVER,dull=westScreen?1:.62;
        const width=bay*fraction, center=(k+0.5)/bays;
        box(Tm,along(edge,center,0.11),base+0.22,width,height-0.45,0.25,edge.ry,frameMat,.60*dull);
        const blades=Math.ceil(width/0.42);
        for(let i=0;i<blades;i++){
          const t=center+((i+0.5)/blades-0.5)*width/edge.L;
          box(Tm,along(edge,t,0.28),base+0.24,0.12,height-0.48,0.22,edge.ry,frameMat,(i%4===1?.74:.92)*dull);
        }
      }
      if(edge.n[1]<-.9&&edge.L>42){
        const count=Math.round(edge.L/4.3);
        for(let k=0;k<count;k++){
          const t=(k+.5)/count;
          // 북쪽 긴 면은 콘크리트 기둥과 난간이 층마다 도는 깊은 격자다.
          box(Tm,along(edge,t,.36),base,.30,height,.62,edge.ry,TR.W,.96);
          for(let j=1;j<S.fl;j++)box(Tm,along(edge,t,.56),I.Y0+j*I.FH+1.02,edge.L/count-.30,.07,.07,edge.ry,TR.SILVER,.72);
        }
      }
      for(let level=1;level<S.fl;level++){
        if(isEnd && level>1)continue;
        if(edge.n[1]>.9&&edge.L>12){
          for(const t of [.15,.34,.54,.74,.91])box(Tm,along(edge,t,.21),I.Y0+level*I.FH,.12,I.FH,.26,edge.ry,TR.SILVER);
        }
        box(Tm,along(edge,0.5,0.34),I.Y0+level*I.FH-0.12,
            edge.L,0.36,0.62,edge.ry,TR.W,0.99);
      }
      if(edge===solidEnd)signQuad(Tm,S.si,along(edge,0.5,0.42),edge.n,I.YT-1.8,1.6,0.75);
    }
    const roofWing=edges.find(edge=>edge.n[1]>0.8 && edge.L>46);
    if(roofWing){
      const annex=along(roofWing,0.52,-8.0), length=roofWing.L*0.52;
      fbox(F,annex,I.YT+0.2,length,I.FH,9.8,roofWing.ry,TL.GREYR,I.FH,3.6);
      box(Tm,annex,I.YT+I.FH+0.2,length+0.3,0.28,10.1,roofWing.ry,TR.SILVER,0.94);
      I.top=I.YT+I.FH+0.48;I.floors=S.fl+1;
    }
  },
};
};
dispatchEvent(new Event("gwanak:lower-engineering"));
