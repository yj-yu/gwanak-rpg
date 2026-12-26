/* 71. Gymnasium: main arena and the table tennis room.
   Sources: athletics.snu.ac.kr/facility/list?facility_category_idx=7 (courts A, B, C and table tennis photos),
   www.snu.ac.kr/snunow/snu_story?bbsidx=140388 (2023 commencement: roof, stands, end wall),
   www.snunews.com/news/articleView.html?idxno=33889 (2025 entrance ceremony), snua.or.kr seqidx=8659 (arena 1,800 m2, about 3,200 seats).
   Three 28 x 15 m courts side by side run across the hall between two-tier stands.
   Estimated: 52 x 35 m arena, stand steps, the way from the arena to the table tennis room.
   Court, hoop and table sizes follow FIBA, IHF, FIVB and ITTF dimensions. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-gym"])return;
const {L}=PlayKit,pi=Math.PI;
const hoops=L("자유투","Free throw"),ping=L("탁구","Table tennis"),exit=L("출구","Exit");
// Rim of court B stays at (0, 3.05, -7.2); the baseline is 1.575 m behind it.
const courtZ=-2.6,BASE=-8.775,MID=BASE+14,X1=26,ZN=MID-17.5,ZS=MID+17.5;
const TX=9.4,TZ=30,WALL=25.35,END=34.5;// table tennis room under the south stand
Rooms.register("gw-gym",{
  dong:"71",batch:true,first:true,icon:"🏀",kits:["in-art-gym","indoor-fix"],
  n:L("71동 종합체육관","Bldg 71 Gymnasium"),
  sub:L("종목을 누르면 걸어가요. 도착하면 한 번 더 누르세요.","Pick a sport to walk there. Press again to play."),
  bounds:{x0:-X1,x1:X1,z0:ZN-12.3,z1:END+.4},h:13,far:130,bright:.70,
  spawn:{x:0,z:12.6,cam:0,pitch:-.045},
  cams:[
    {id:"hoops",n:hoops,walk:"shot",pitch:-.25},
    {id:"ping",n:ping,walk:"rally",pitch:.32},
    {id:"out",n:exit,walk:"exit",yaw:pi,pitch:-.12}
  ],
  *build(c){
    const {TH:T,scene,low,mat,tex,panel,box:B,cyl,solid,spot,anim,surf,part}=c,A=window.ArtRooms(c);
    const sides=[-1,1],off={cast:false},steel=A.steel,dark=A.dark;
    const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
    const red=mat(0xc63026),put=(id,x,y,z,o={})=>part(id,x,y,z,{age:.06,...o});
    solid(-X1,X1,ZN-12.3,ZN);solid(-X1,X1,END,END+.4);
    yield* arena();yield;yield* stands();yield* roof();yield* tennis();yield;
    const white=flat(0xfffdf8);

    /* ── 경기장 바닥, 줄, 골대 ── */
    function* arena(){
      A.quads([[-X1,X1,ZN,ZS]],surf("maple",{c:0xbe8e50,tint:true}),{floor:true});
      const P=[],C=[],col=new T.Color();
      const tri=(q,k)=>{col.set(k);for(const i of [0,1,2,0,2,3]){P.push(q[i][0],.004,q[i][1]);C.push(col.r,col.g,col.b);}};
      const line=(x0,z0,x1,z1,k,w=.05)=>{const l=Math.hypot(x1-x0,z1-z0),a=(x1-x0)/l*w/2,b=(z1-z0)/l*w/2;tri([[x0-a+b,z0-b-a],[x0-a-b,z0-b+a],[x1+a-b,z1+b+a],[x1+a+b,z1+b-a]],k);};
      const arc=(x,z,r,a0,a1,k,w=.05,dash=0)=>{const n=Math.max(6,Math.ceil(Math.abs(a1-a0)*r/(low?.5:.25)));for(let i=0;i<n;i++){if(dash&&i%2)continue;const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n,p=(t,s)=>[x+(r+s*w/2)*Math.cos(t),z+(r+s*w/2)*Math.sin(t)];tri([p(a,-1),p(b,-1),p(b,1),p(a,1)],k);}};
      const rect=(x0,x1,z0,z1,k,w)=>{line(x0,z0,x1,z0,k,w);line(x0,z1,x1,z1,k,w);line(x0,z0,x0,z1,k,w);line(x1,z0,x1,z1,k,w);};
      const W="#f4f1e6",K="#17181a",G="#2f8a4c",H=(a,b)=>[a,b];
      // 핸드볼 40 x 20m(경기장 긴 쪽): 6m, 9m 점선, 7m
      rect(-20,20,MID-10,MID+10,K);line(0,MID-10,0,MID+10,K);
      for(const s of sides)for(const [r,d] of [[6,0],[9,1]]){const x=s*20,a=s>0?pi/2:-pi/2,cut=r===9?Math.asin((10-1.5)/9):pi/2;for(const q of sides)arc(x,MID+q*1.5,r,s>0?pi:0,(s>0?pi:0)-q*s*cut,K,.05,d);line(x-s*r,MID-1.5,x-s*r,MID+1.5,K);if(!d)line(x-s*7,MID-.5,x-s*7,MID+.5,K);}
      for(const x of [-17,0,17]){
        // 배구 18 x 9m, 배드민턴 13.4 x 6.1m
        rect(x-4.5,x+4.5,MID-9,MID+9,G);line(x-4.5,MID,x+4.5,MID,G);for(const s of sides)line(x-4.5,MID+s*3,x+4.5,MID+s*3,G);
        if(x)for(const s of sides){const b=x+s*4.1;rect(b-3.05,b+3.05,MID-6.7,MID+6.7,G,.04);for(const q of sides){line(b+q*2.59,MID-6.7,b+q*2.59,MID+6.7,G,.04);line(b-3.05,MID+q*1.98,b+3.05,MID+q*1.98,G,.04);line(b-3.05,MID+q*5.94,b+3.05,MID+q*5.94,G,.04);line(b,MID+q*1.98,b,MID+q*6.7,G,.04);}}
        // 농구 28 x 15m
        rect(x-7.5,x+7.5,BASE,BASE+28,W);line(x-7.5,MID,x+7.5,MID,W);arc(x,MID,1.8,0,2*pi,W);
        for(const s of sides){const z=MID-s*14,r=z+s*1.575,f=z+s*5.8,d=s>0?0:pi;// s>0 북쪽 골대
          line(x-2.45,z,x-2.45,f,W);line(x+2.45,z,x+2.45,f,W);line(x-2.45,f,x+2.45,f,W);arc(x,f,1.8,d,d+pi,W);arc(x,r,1.25,d,d+pi,W);
          const a=Math.acos(6.6/6.75);line(x-6.6,z,x-6.6,r+s*6.75*Math.sin(a),W);line(x+6.6,z,x+6.6,r+s*6.75*Math.sin(a),W);arc(x,r,6.75,d+a,d+pi-a,W);
          for(const q of sides)for(const t of [1.75,2.6,2.95,3.8])line(x+q*2.45,z+s*t,x+q*2.62,z+s*t,W);
          put("hoop-mobile",x,0,r,{yaw:s>0?0:pi,c:0x1d3f8f});solid(x-.78,x+.78,r-s*2.0,r-s*4.45);
        }
      }
      yield;
      const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("color",new T.Float32BufferAttribute(C,3));g.computeVertexNormals();
      const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.32,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=!low;m.userData.noBake=true;scene.add(m);
      put("goal-handball",-23.6,0,MID,{yaw:pi/2});solid(-25,-23.4,MID-1.7,MID+1.7);
      put("ball-cart",-9.0,0,ZN+1.0,{yaw:.06});solid(-9.55,-8.45,ZN+.6,ZN+1.4);put("ball-cart",24.3,0,2.4,{yaw:1.5});solid(23.9,24.7,1.8,3);
      put("umpire-chair",25,0,MID,{yaw:-pi/2});solid(24.4,25.6,MID-.5,MID+.5);
      for(const [x,z] of [[-7.9,-10.9],[-6.8,-11.6],[8.2,-11.2],[22.9,4.1],[-18.2,2.6]])put("ball-basket",x,.12,z,{yaw:x*2,tilt:[z,x*.3]});
    }

    /* ── 관람석: 벽 널판과 문, 두 층 의자, 통로 ── */
    function* stands(){
      const wood=surf("wood-panel",{c:0x7d4d2e}),paint=surf("paint",{c:0xe9e7e1}),step=surf("conc",{c:0x9b968e}),aisle=surf("carpet",{c:0x5d2f2b}),soffit=surf("ceil-metal",{c:0x8d8274}),pane=A.out(flat(0xf2f5f3)),lampm=flat(0xffe3a4);
      const at=[-23.4,-16.7,-10,-3.35,3.35,10,16.7,23.4],cut=[-20.05,-13.35,-6.7,0,6.7,13.35,20.05];// 구역 가운데와 통로
      for(const s of sides){
        const z0=s<0?ZN:ZS,Z=d=>z0+s*d,yaw=s<0?0:pi;
        const gap=s>0?[[-X1,TX-1],[TX+1,X1]]:[[-X1,X1]];for(const [a,b] of gap)B(b-a,3.5,.24,wood,(a+b)/2,1.75,Z(.12));if(s>0)B(2,1.3,.24,wood,TX,2.85,Z(.12));
        for(const [a,b] of gap)B(b-a,.12,.27,paint,(a+b)/2,.06,Z(.12),off);
        for(const x of s<0?[-21.2,-11,11,21.2]:[-21.2,-11,-4.2,21.2])put("door-gym",x,0,Z(-.01),{yaw,c:0x8b9194});
        B(52,.16,.5,paint,0,3.56,Z(.12),off);B(52,.92,.14,paint,0,4.0,Z(.10));B(52,.05,.05,steel,0,4.62,Z(.10),off);for(let i=0;i<27;i++)B(.035,.16,.035,steel,-26+2*i,4.53,Z(.10),off);
        "EFGHI".split("").forEach((t,i)=>A.sign([t],-20+10*i,4.02,Z(.02),.52,.52,{ry:yaw,bg:"#1f4c9a",fg:"#ffd84a"}));
        // 아래층 여덟 줄, 위층 여섯 줄. 단 하나는 깊이 0.80
        const tier=function*(n,y0,up,d0,c0){for(let j=0;j<n;j++){const y=y0+up*j,d=d0+.8*j+.4;B(52,up+.02,.82,step,0,y-up/2,Z(d),{cast:false});
          for(const x of cut){B(1.1,.012,.80,aisle,x,y+.006,Z(d),off);if(j)B(1.1,up/2,.38,aisle,x,y-up*.75,Z(d-.6),off);}
          for(const x of at)for(let k=-1;k<=1;k++){const u=x+k*1.86;if(Math.abs(u)<25.2)put("seat-arena",u,y,Z(d+.10),{yaw,c:c0});}yield* A.rest();}};
        yield* tier(8,3.72,.36,.35,0xd7ab9c);
        B(52,2.35,.2,paint,0,7.45,Z(6.85));B(52,.05,.05,steel,0,8.86,Z(6.85),off);for(let i=0;i<27;i++)B(.035,.24,.035,steel,-26+2*i,8.74,Z(6.85),off);
        yield* tier(6,7.9,.42,7.0,0xaea65d);
        // 위층 뒤의 띠창과 낮은 평천장
        B(52,1.2,.2,paint,0,10.35,Z(12.0),off);B(52,.9,.2,paint,0,12.35,Z(12.0),off);B(52,1.1,.04,pane,0,11.45,Z(12.05),off);for(let i=0;i<=43;i++)B(.05,1.1,.10,paint,-25.9+1.204*i,11.45,Z(11.95),off);B(52,.05,.10,paint,0,11.45,Z(11.95),off);A.glaze(0,11.45,Z(11.9),50,1.05,6.25,{ry:yaw,sky:1});
        B(52,.12,5.6,soffit,0,12.1,Z(9.2),off);for(let i=0;i<8;i++){B(1.3,.05,1.3,lampm,-22.75+6.5*i,12.03,Z(9.2),off);B(1.42,.06,1.42,dark,-22.75+6.5*i,12.065,Z(9.2),off);}A.strip(0,11.99,Z(9.2),46.8,1.25,5.85,{c:0xffdf9c,i:.25,down:1});
        B(52,4,.2,paint,0,14,Z(6.4),off);yield;
        for(const q of sides)B(.2,9.8,12.2,paint,q*26.12,8.3,Z(6.1),off);
      }
    }

    /* ── 지붕과 두 끝벽 ── */
    function* roof(){
      const tan=surf("wood-slat",{c:0xc3a374,s:2}),paint=surf("paint",{c:0xeceae4}),pane=A.out(flat(0xf7f9f7)),disc=flat(0xfff3d6),brown=mat(0x5b3a26,.6),hole=mat(0x2b2723,.95),Y=13.05;
      for(let i=0;i<8;i++){const x=-22.75+6.5*i;
        for(let j=0;j<16;j++)put("truss-gym",x,Y-.22,ZN-6.0+3*j+1.5,{yaw:pi/2});
        B(2.0,.05,48,pane,x,Y+.02,MID,off);A.strip(x,Y-.02,MID,2.0,46,5.75,{c:0xf2f7ff,i:1,down:1});for(let j=0;j<20;j++)B(2.0,.10,.07,paint,x,Y-.02,ZN-5.6+2.4*j,off);
        for(const s of sides)B(.14,.22,48,paint,x+s*1.05,Y-.04,MID,off);
        if(i<7){B(4.3,.08,48,tan,x+3.25,Y+.05,MID,off);for(let j=0;j<9;j++)for(const s of sides){const z=ZN+1.5+4*j;cyl(.19,.19,.03,disc,x+3.25+s*1.05,Y-.01,z,{seg:12,cast:false});}for(const s of sides)A.strip(x+3.25+s*1.05,Y-.04,ZN+17.5,.12,35,8.75,{c:0xfff1d6,i:.9,down:1});}yield* A.rest();
      }
      B(52.6,.2,60,paint,0,Y+.3,MID,off);yield;
      for(const s of sides){// 끝벽: 위 격자 창 줄, 가운데 점수판, 본부석 개구부
        const x=s*26.12,ry=-s*pi/2,q=(z,y,w,h,m,d=.06,o=off)=>B(d,h,w,m,x-s*(.12+d/2-.03),y,z,o);
        if(s<0){
          B(.24,3.0,35.4,paint,x,1.5,MID);B(.24,8.0,11.6,paint,x,7.0,ZN+5.8);B(.24,8.0,11.6,paint,x,7.0,ZS-5.8);B(.24,5.4,12.2,paint,x,8.3,MID);
          q(MID,5.62,12.4,.12,steel,.10);q(MID,3.02,12.4,.10,steel,.10);B(1.6,2.5,12.2,hole,x-1.2,4.3,MID,off);for(let i=-3;i<=3;i++)q(MID+i*2.03,4.3,.09,2.5,steel,.08);B(.05,.05,12.2,steel,x+.1,4.0,MID,off);
          for(let i=0;i<5;i++)B(.5,.9,.52,hole,x-.5,3.5,MID-4.8+2.4*i,off);
        }else{
          B(.24,Y,35.4,paint,x,Y/2,MID);for(let r=0;r<2;r++)for(let i=0;i<5;i++){const z=MID-13+6.5*i,y=4.5+2.5*r;q(z,y,4.6,1.7,hole,.05);for(const k of sides)q(z+k*2.32,y,.06,1.8,steel,.09);q(z,y-.86,4.7,.08,steel,.12);q(z,y-.35,4.6,.04,steel,.09);}
        }
        B(.24,4.2,35.4,paint,x,11,MID,off);
        const n=13;for(let i=0;i<n;i++){const z=MID+(i-(n-1)/2)*2.5;q(z,9.6,2.4,1.02,pane,.05);for(const k of [-1.2,-.6,0,.6,1.2])q(z+k,9.6,.045,1.04,paint,.09);for(const k of [-.52,0,.52])q(z,9.6+k,2.4,.045,paint,.09);B(.16,.16,.24,dark,x-s*.36,10.55,z,off);}
        A.glaze(x-s*.2,9.6,MID,32,1,5,{ry,sky:1});
        if(s<0){
          B(.14,2.0,6.2,brown,x+.2,7.35,MID);A.sign([{t:"HOME      PERIOD      GUEST",s:.55,c:"#ffcf6a"},{t:"71      1      71",c:"#ff5b33",s:1.1}],x+.285,7.35,MID,5.6,1.6,{ry:pi/2,bg:"#17120f"});
          for(const k of sides)A.sign([{t:L("서울대학교","Seoul National University"),s:1},{t:L("종합체육관","Gymnasium"),s:1}],x+.15,7.35,MID+k*5.6,2.9,1.3,{ry:pi/2,bg:"#f3f1ea",fg:"#1b2f57"});
        }
      }
      for(const [x,z,y] of [[-13,-2,0],[13,-2,0],[-13,12.4,pi],[13,12.4,pi]]){put("speaker-hang",x,11.4,z,{yaw:y});put("horn",x+3.2,11.4,z,{yaw:y+.3});}
    }

    /* ── 관람석 밑: 복도와 탁구장(30 x 9.1 x 3.3m) ── */
    function* tennis(){
      const ivory=surf("paint",{c:0xe9e2d0}),x0=-6,x1=24.4,z0=ZS+.24,cx=(x0+x1)/2,w=x1-x0;
      A.quads([[x0,x1,ZS,WALL]],surf("terrazzo",{c:0xb9b4a8}),{floor:true});A.quads([[x0,x1,WALL,END]],surf("deco-oak",{c:0xdccaa6,tint:true}),{floor:true});
      B(w,.1,WALL-ZS,surf("ceil-tile",{c:0xe4e1d8}),cx,2.75,(ZS+WALL)/2,off);B(w,.1,END-WALL+.2,surf("ceil-metal",{c:0x6a6d70}),cx,3.35,(WALL+END)/2,off);
      B(w,3.4,.2,ivory,cx,1.7,END+.1);for(const x of [x0-.1,x1+.1])B(.2,3.4,END-ZS,ivory,x,1.7,(ZS+END)/2);
      // 파란 필름 유리문 세 벌. 가운데 벌은 열려 있다
      const doors=[TX-10,TX,TX+10],film=new T.MeshStandardMaterial({color:0x2d66bd,roughness:.18,transparent:true,opacity:.80,depthWrite:false,side:T.DoubleSide});let a=x0;
      for(const x of [...doors,null]){const b=x==null?x1:x-1;B(b-a,3.35,.16,ivory,(a+b)/2,1.67,WALL);c.partition(a,b,WALL-.1,WALL+.1);a=x+1;}
      for(const x of doors){
        B(2,1.05,.16,ivory,x,2.85,WALL,off);const open=x===TX;
        for(const s of sides){B(.06,2.3,.14,steel,x+s*.97,1.15,WALL);
          const g=c.group(x+s*.94,0,WALL,open?s*1.42:0),o={to:g};// 문짝은 문설주에서 돈다
          for(const [u,v,p,q] of [[.05,2.22,.025,1.13],[.05,2.22,.905,1.13],[.83,.10,.465,.07],[.83,.08,.465,2.2]])B(u,v,.045,steel,-s*p,q,0,o);panel(.83,2.03,film,-s*.465,1.14,0,o);B(.80,.05,.05,dark,-s*.465,1.02,.05,o);B(.80,.05,.05,dark,-s*.465,1.02,-.05,o);}
        B(2,.07,.14,steel,x,2.29,WALL,off);B(1.7,.21,.24,mat(0xe6e7e4,.5),x,2.56,WALL+.2);A.sign([exit],x,2.86,WALL+.095,.46,.20,{ry:0,bg:"#148a4a",fg:"#ffffff",glow:1});if(!open)solid(x-1,x+1,WALL-.1,WALL+.1);
      }
      yield;
      c.partition(-X1,TX-1,ZS-.02,z0);c.partition(TX+1,X1,ZS-.02,z0);solid(-X1,x0,ZS,END);solid(x1,X1,ZS,END);
      A.sign([L("탁구장","Table tennis room")],TX,2.42,ZS-.02,1.7,.30,{ry:pi,bg:"#1f3f8c",fg:"#ffffff"});
      B(2.12,.09,.32,surf("paint",{c:0xe9e8e3}),TX,2.24,ZS+.1,off);for(const s of sides)B(.07,2.24,.32,surf("paint",{c:0xe9e8e3}),TX+s*1.02,1.12,ZS+.1);
      for(let i=0;i<11;i++)for(const z of [28.3,31.7]){const x=x0+2+2.64*i;part("light-line",x,3.3,z,{size:[2.4,1,1],c:0xffffff,age:.05});if(!i)A.strip((x0+x1)/2,3.22,z,29,.06,2.64,{c:0xfffaf0,i:14,down:1});}
      for(let i=0;i<4;i++){part("light-line",x0+3+7.6*i,2.7,(ZS+WALL)/2,{size:[1.2,1,1],c:0xffffff,age:.05});if(!i)A.strip((x0+x1)/2,2.62,(ZS+WALL)/2,24,.06,4,{c:0xfffaf0,i:4,down:1});}
      for(let i=-4;i<=4;i++){const x=TX+i*3.55;if(x<x0+1.2||x>x1-1.2)continue;put("table-tennis",x,0,TZ,{c:0x1f3f8c});solid(x-.95,x+.95,TZ-1.42,TZ+1.42);if(i%2)put("fence-tt",x+1.78,0,TZ+2.7,{yaw:pi/2,c:0x1f3f8c});}
      for(const s of [-1,1])for(let i=0;i<4;i++){const x=s<0?x0+.55+.62*i:x1-.55-.62*i;B(.44,.05,.42,mat(0xd98c9a,.6),x,.45,END-.5);B(.44,.42,.04,mat(0xd98c9a,.6),x,.72,END-.28);for(const k of sides)B(.03,.44,.38,steel,x+k*.19,.22,END-.48);}
      solid(x0,x0+2.8,END-.75,END);solid(x1-2.8,x1,END-.75,END);
    }

    spot({id:"exit",x:-4.2,z:ZS-1.15,r:.62,n:L("체육관 나가기","Leave the gym"),pick:[-4.2,1.1,ZS-.05,2,2.2,.3],fn(){Rooms.close();return false;}});
    A.sign([L("나가는 곳","Exit")],-4.2,2.42,ZS-.02,1.2,.30,{ry:pi,bg:"#148a4a",fg:"#ffffff",glow:1});
    // Shot timer box on top of the backboard: the score and an LED strip.
    // The ball should be released in the green interval.
    function meter(x,y,z,w){
      B(w+.08,w*.134,.05,dark,x,y,z,off);
      B(w,.055*w,.015,flat(0xffba55),x,y,z+.033,off);
      B(.30*w,.055*w,.016,flat(0x60e9a7),x,y,z+.045,off);
      const cursor=B(w*.036,w*.12,.025,white,x,y,z+.065,off);
      cursor.userData.live=true;
      return u=>{cursor.position.x=x+u*w*.5;};
    }
    function scoreboard(x,y,z,w,label){
      const map=tex(512,128,()=>{});
      const g=map.image.getContext("2d");
      B(w+.06,w/4+.06,.09,dark,x,y,z-.05);
      panel(w,w/4,flat(0xffffff,map),x,y,z);
      return (a,b)=>{
        g.fillStyle="#0b0c0e";g.fillRect(0,0,512,128);
        g.textAlign="center";g.fillStyle="#e8ecef";g.font="bold 42px sans-serif";
        g.fillText(window.I18N?.lang==="en"?I18N.t(label):label,122,80,212);
        g.fillStyle="#ff6a3a";g.font="bold 64px monospace";g.fillText(a+" / "+b,364,86,249);
        map.needsUpdate=true;
      };
    }
    const shotScore=scoreboard(0,4.62,-7.52,1.76,hoops);
    const shotBar=meter(0,4.19,-7.52,1.62);
    const ball=c.partMesh("ball-basket");ball.position.set(0,.13,-3.37);scene.add(ball);ball.userData.live=true;
    const shadow=flat(0xffffff,tex(64,64,g=>{const f=g.createRadialGradient(32,32,0,32,32,32);f.addColorStop(0,"#0b1424ae");f.addColorStop(1,"#0b142400");g.fillStyle=f;g.fillRect(0,0,64,64);}));
    shadow.transparent=true;shadow.depthWrite=false;
    const dot=panel(.49,.49,shadow,0,.009,0,{rx:-pi/2});dot.userData.live=true;
    let attempts=0,made=0,aim=0,flight=null;
    shotScore(0,0);
    spot({id:"shot",x:0,z:courtZ,r:.78,n:L("초록 구간에서 슛","Shoot in the green zone"),fn(){
      if(flight)return false;
      // Sample the last displayed cursor, not wall time between slow frames.
      const hit=Math.abs(aim)<=.3;
      flight={t:0,hit,dx:hit?aim*.28:Math.sign(aim)*(.37+.48*Math.abs(aim))};
      return false;
    }});
    anim((t,dt)=>{
      if(!flight){aim=Math.sin(t*2.32);shotBar(aim);ball.position.set(0,.126,-3.37);}
      else{
        const f=flight,time=f.t+=dt,duration=1.05,u=time/duration;
        if(time<=duration){
          ball.position.set(f.dx*u,1.51+1.54*u+4.905*time*(duration-time),-3.42-3.78*u);
        }else{
          if(!f.scored){
            f.scored=true;attempts++;if(f.hit)made++;shotScore(made,attempts);
            Rooms.note(f.hit?L("골인!","Swish!"):L("다음엔 흰 표시를 초록 안에 맞춰 보세요.","Try to stop the white mark in the green zone."),1050);
          }
          const a=time-duration;
          const v=4.905*duration-1.54/duration;
          const land=(Math.sqrt(v*v+19.62*(3.05-.121))-v)/9.81;
          const b=a-land;
          const height=b<0?3.05-v*a-4.905*a*a:.121+Math.max(0,3.1*b-4.905*b*b);
          ball.position.set(f.dx*(1+.26*a),height,-7.2-.83*a);
          if(b>.65)flight=null;
        }
        ball.rotation.x=-time*7;
      }
      dot.position.set(ball.position.x,.009,ball.position.z);
      shadow.opacity=Math.max(.23,1-ball.position.y*.18);
    });
    // Rally trainer on the table in front of the open doors.
    const rallyScore=scoreboard(TX,1.62,TZ-1.68,1.42,L("연속 / 최고","Run / best"));
    const rallyBar=meter(TX,1.28,TZ-1.68,1.30);
    for(const s of sides)B(.035,1.62,.036,steel,TX+.72*s,.81,TZ-1.74,off);
    solid(TX-.80,TX+.80,TZ-1.86,TZ-1.5);
    const small=c.add(new T.Mesh(new T.SphereGeometry(.02,14,10),white),TX,1,TZ-1.2,off);
    small.userData.live=true;
    const bat=c.group(TX+.29,1.02,TZ+1.5);bat.userData.live=true;
    cyl(.078,.078,.013,red,0,0,0,{rx:pi/2,to:bat,cast:false,seg:20});cyl(.078,.078,.013,dark,0,0,-.0135,{rx:pi/2,to:bat,cast:false,seg:20});
    B(.028,.10,.024,mat(0xc89a62,.6),0,-.118,-.006,{to:bat,cast:false});
    let streak=0,best=0,phase=0,returned=false,missed=false;
    rallyScore(0,0);
    spot({id:"rally",x:TX,z:TZ+2.45,r:.72,n:L("초록 구간에서 받아치기","Return in the green zone"),pick:[TX,1,TZ-.2,1.8,1.6,3],fn(){
      if(returned||missed||phase>=1)return false;
      if(phase<.7){
        missed=true;
        streak=0;rallyScore(streak,best);
        Rooms.note(L("조금 빨랐어요. 공이 한 번 튄 뒤에 눌러 보세요.","Too early. Wait for one bounce on your side."),1250);
        return false;
      }
      returned=true;streak++;best=Math.max(streak,best);rallyScore(streak,best);
      return false;
    }});
    anim((t,dt)=>{
      phase+=dt*(.8+Math.min(streak,10)*.024);
      if(phase>=1&&!returned&&streak){streak=0;rallyScore(streak,best);}
      if(phase>=1.72){
        phase=0;returned=false;missed=false;
      }
      const u=phase<=1?phase:1-(phase-1)/.72;
      const bounce=Math.abs(u-.67);
      small.position.set(TX+.17*u,.790+1.9*bounce-2.22*bounce*bounce,TZ-1.33+2.67*u);
      small.visible=phase<1||returned;
      bat.rotation.x=returned?-.94*Math.sin(pi*Math.min(1,(phase-.7)*1.5)):0;
      rallyBar(missed?-1:phase<1?Math.max(-1,(phase-.85)*2):1);
    });
    c.host({key:"gym-71",role:"club",top:"#144582",x:-3.12,z:10.4,dir:.9,
      name:L("체육 동아리원과 대화","Talk to a sports club member"),
      lines:[L("자유투 선에서 흰 표시가 초록 안에 들어오면 슛을 눌러요.","On the line, shoot when the white mark reaches green."),
        L("뒤쪽 관람석 밑 문으로 나가면 탁구장이에요. 열린 문 앞 탁자에서 연속 기록을 세울 수 있어요.","The table tennis room is through the door under the south stand. Try a streak at the table by the open doors.")]});
    solid(-3.31,-2.93,10.21,10.6);
    yield;yield* A.done();
  }
});
})();
