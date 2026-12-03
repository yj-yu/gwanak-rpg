/* Road-facing screens and entrances in the lower engineering campus. */
window.LowerEngineeringExteriors=function({TR,TL,facadeEdges,along,workshopBay,cladding,box,fbox,incline,signQuad,panelTilt}){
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

return {lowerCampusFront,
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
        const frameMat=westScreen?TR.SILVER:TR.WOOD;
        const width=bay*fraction, center=(k+0.5)/bays;
        box(Tm,along(edge,center,0.11),base+0.22,width,height-0.45,0.25,edge.ry,frameMat,westScreen?.65:.8);
        const blades=Math.ceil(width/0.42);
        for(let i=0;i<blades;i++){
          const t=center+((i+0.5)/blades-0.5)*width/edge.L;
          box(Tm,along(edge,t,0.28),base+0.24,0.12,height-0.48,0.22,edge.ry,frameMat,0.96);
        }
      }
      if(edge.n[1]<-.9&&edge.L>42){
        const count=Math.round(edge.L/4.3);
        for(let k=0;k<count;k++){
          const t=(k+.5)/count;
          for(let j=0;j<3;j++)box(Tm,along(edge,t,.23),base+j*height/3+.34,.16,height/3-.50,.40,edge.ry,TR.SILVER,.8);
          for(let j=1;j<4;j++)box(Tm,along(edge,t,.19),base+j*height/4-.19,edge.L/count-.20,.18,.30,edge.ry,TR.SILVER,.77);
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
