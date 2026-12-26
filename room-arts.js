/* 예술과 체육 실내의 공통 도구 (room-arts.js) window.ArtRooms(c)
   수영장, 체육관, 연습실, 물레실, 스튜디오, 갤러리, 49동 방이 함께 쓴다. indoor-access.js 가 그 방들을 열 때만 받는다.
   글자판과 창밖 숲은 한 장, 한 번 그리기로 모은다. 방의 build 끝에서 A.done() 을 부른다.
     A.sign([줄...],x,y,z,w,h,{ry,rx,bg,fg,glow,align,scale})   글자판. 줄은 글자나 {t,s,c,b}(글, 크기 비, 색, 굵기)
     A.woods([x0,x1,y0,y1,z0,z1],n,크기,{seed,c})                창밖 나무 덤불(잎 뭉치 카드)
     A.sky(x,y,z,w,h,ry,ridge)                                  창밖 하늘 판. ridge 는 산 능선 높이(m, 판 아래 끝에서)
     A.quads([[x0,x1,z0,z1,y]...],재질)                          바닥 조각들을 한 메시로
     A.day(fn)                                                  시간과 비에 맞춰 1초에 한 번 fn({night,dusk,wet,out})
     A.mood=0x......                                            창밖 빛을 시간 대신 정한 색으로(A.mood=null 이면 시간대로)
     A.lift(x,z,ry,이름,층) A.door(x,z,ry,이름,{w,c})             승강기와 유리 쌍문 */
(function(){
"use strict";
if(window.ArtRooms)return;
const {L}=PlayKit,pi=Math.PI,off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const rnd=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
window.ArtRooms=c=>{
  const {TH:T,box:B,mat:M}=c,signs=[],leaves=[],skies=[],outs=[];
  const steel=M(0xb9bec1,.34,{metalness:.82}),dark=M(0x202326,.5);
  function quad(P,N,x,y,z,w,h,ry=0,rx=0){// 앞이 +z 인 판의 네 귀
    const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx);
    for(const [u,v] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,-.5],[.5,.5],[-.5,.5]]){const a=u*w,b=v*h*cx,d=v*h*sx;P.push(x+a*cy+d*sy,y+b,z-a*sy+d*cy);N?.push(sy*cx,-sx,cy*cx);}
  }
  const geo=(o)=>{const g=new T.BufferGeometry();for(const [k,[a,n]] of Object.entries(o))if(a.length)g.setAttribute(k,new T.Float32BufferAttribute(a,n));return g;};
  const A={tr,steel,dark,
    sign(rows,x,y,z,w,h,o={}){signs.push({rows:[rows].flat(),x,y,z,w,h,o});},
    woods(box,n,size,o={}){leaves.push({box,n,size,o});},
    sky(x,y,z,w,h,ry=0,ridge=0){skies.push([x,y,z,w,h,ry,ridge]);},
    quads(list,m,o={}){const P=[],N=[];for(const [x0,x1,z0,z1,y=0] of list){P.push(x0,y,z1,x1,y,z1,x1,y,z0,x0,y,z1,x1,y,z0,x0,y,z0);for(let i=0;i<6;i++)N.push(0,1,0);}
      const g=new T.Mesh(geo({position:[P,3],normal:[N,3]}),m);g.receiveShadow=!c.low;c.scene.add(g);if(o.floor)c.floor(g);else g.userData.live=true;return g;},
    day(fn){let next=-1;const f=t=>{if(t<next)return;next=t+.5;const h=PlayKit.hour(),night=h<6||h>=19,wet=!!PlayKit.rain(),dusk=!night&&(h<8||h>=17);fn({h,night,dusk,wet,out:night?0x1c2a46:wet?0x9fb0b8:dusk?0xffc18c:0xffffff});};f(0);c.anim(f);},
    lift(x,z,ry,name,floor){
      const g=c.group(x,0,z,ry),o={to:g};// 앞이 +z 인 쪽으로 문이 열린다
      B(2.3,2.75,.14,M(0xd9dad6,.8),0,1.375,0,o);for(const s of [-1,1]){B(.09,2.3,.09,steel,s*.66,1.15,.09,o);B(.605,2.14,.03,steel,s*.306,1.07,.082,o);B(.012,2.14,.012,dark,s*.612,1.07,.10,{...o,...off});}
      B(1.41,.12,.09,steel,0,2.24,.09,o);B(.006,2.14,.034,dark,0,1.07,.084,{...o,...off});B(1.32,.012,.14,steel,0,.006,.12,{...o,...off});B(.11,.24,.02,steel,.92,1.12,.08,{...o,...off});
      const p=(a,b)=>[x+a*Math.cos(ry)+b*Math.sin(ry),z-a*Math.sin(ry)+b*Math.cos(ry)];let q=p(0,.136);A.sign([{t:floor,c:"#ff9a4a"}],q[0],2.24,q[1],.42,.09,{ry,bg:"#111417",glow:1});
      q=p(.92,.092);A.sign([{t:"▲",c:"#f5c96a"}],q[0],1.17,q[1],.045,.045,{ry,bg:"#8f9598"});q=p(.92,.075);A.sign([name],q[0],1.62,q[1],.40,.17,{ry,bg:"#26405a",fg:"#ffffff"});
    },
    door(x,z,ry,name,o={}){// 스테인리스 틀 유리 쌍문과 이름판
      const w=o.w||1.8,h=2.15,g=c.group(x,0,z,ry),t={to:g},fr=o.frame||steel;
      for(const s of [-1,1]){B(.07,h+.07,.12,fr,s*(w/2+.035),h/2+.035,0,t);for(const [a,b,e,f] of [[.055,h,.0275,h/2],[.055,h,w/2-.0275,h/2],[w/2-.11,.10,w/4,.05],[w/2-.11,.09,w/4,h-.045]])B(a,b,.045,fr,s*e,f,.0,t);
        c.panel(w/2-.11,h-.19,A.glass,s*w/4,h/2+.005,0,{to:g});B(.03,.62,.035,steel,s*.10,1.05,.06,{...t,...off});}
      B(w+.14,.07,.12,fr,0,h+.035,0,t);const s=Math.sin(ry),k=Math.cos(ry);if(name)A.sign([name],x+.07*s,h+.24,z+.07*k,.86,.20,{ry,bg:o.bg||"#1f7a4d",fg:"#ffffff",glow:1});
    },
    glass:new T.MeshStandardMaterial({color:0xbfd6d6,roughness:.06,metalness:0,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide}),
    done(){
      if(signs.length){// 글자판을 가로 1024 한 장에 줄지어 담는다
        const S=1024;let X=0,Y=0,row=0,rate=300;const fit=r=>{X=Y=row=0;for(const s of signs){s.a=Math.ceil(s.w*r*(s.o.scale||1));s.b=Math.ceil(s.h*r*(s.o.scale||1));if(s.a>S)return 1e9;if(X+s.a+4>S){X=0;Y+=row+4;row=0;}s.u=X;s.v=Y;X+=s.a+4;row=Math.max(row,s.b);}return Y+row;};
        signs.sort((a,b)=>b.h*(b.o.scale||1)-a.h*(a.o.scale||1));while(fit(rate)>S)rate*=.93;const H=fit(rate)>S/2?S:S/2;
        const map=c.tex(S,H,g=>{for(const s of signs){const {o,u,v,a,b}=s;g.save();g.beginPath();g.rect(u,v,a,b);g.clip();g.fillStyle=o.bg||"#f4f4f0";g.fillRect(u,v,a,b);
          if(o.draw)o.draw(g,u,v,a,b);const R=s.rows.map(r=>typeof r==="object"?r:{t:r}),sum=R.reduce((k,r)=>k+(r.s||1),0);let y=v+b*.10;
          for(const r of R){const e=b*.80*(r.s||1)/sum,left=o.align==="left";g.fillStyle=r.c||o.fg||"#23282c";g.font=`${r.b||700} ${Math.floor(e*.74)}px sans-serif`;g.textBaseline="middle";g.textAlign=left?"left":"center";if(r.t)g.fillText(tr(String(r.t)),u+a*(left?.07:.5),y+e*.52,a*.88);y+=e;}g.restore();}});
        map.anisotropy=c.low?2:8;for(const glow of [0,1]){const P=[],N=[],U=[];for(const s of signs)if(!!s.o.glow===!!glow){quad(P,N,s.x,s.y,s.z,s.w,s.h,s.o.ry,s.o.rx);const x0=(s.u+.5)/S,x1=(s.u+s.a-.5)/S,y0=1-(s.v+s.b-.5)/H,y1=1-(s.v+.5)/H;U.push(x0,y0,x1,y0,x1,y1,x0,y0,x1,y1,x0,y1);}
          if(!P.length)continue;const m=glow?new T.MeshBasicMaterial({map,toneMapped:false}):new T.MeshStandardMaterial({map,roughness:.62});const q=new T.Mesh(geo({position:[P,3],normal:[N,3],uv:[U,2]}),m);q.receiveShadow=!glow&&!c.low;c.scene.add(q);}
      }
      if(leaves.length){// 잎 뭉치: 아래와 안쪽은 어둡게
        const P=[],C=[],U=[],K=[[0,0],[1,0],[2,0],[3,0],[0,1],[2,1],[3,1],[3,2]];
        for(const {box:[x0,x1,y0,y1,z0,z1],n,size,o} of leaves){const r=rnd(o.seed||71),cc=new T.Color(o.c??0xffffff),m=c.low?Math.ceil(n*.6):n;
          for(let i=0;i<m;i++){const v=Math.sqrt(r()),z=z0+(z1-z0)*r(),s=size*(.7+.7*r())*(c.low?1.25:1),y=y0+(y1-y0)*v*(.78+.22*Math.sin(i*1.7)),k=(.30+.62*v)*(.80+.35*r()),[a,b]=K[r()*K.length|0],P0=P.length;
            quad(P,null,x0+(x1-x0)*r(),y,z,s,s,(o.ry||0)+(r()-.5)*1.1,(r()-.5)*.5);const fl=r()<.5,u0=(a+(fl?.98:.02))/4,u1=(a+(fl?.02:.98))/4,w1=1-(b+.02)/4,w0=1-(b+.98)/4;U.push(u0,w0,u1,w0,u1,w1,u0,w0,u1,w1,u0,w1);
            for(let q=P0;q<P.length;q+=3){const t=k*(.78+.34*(P[q+1]-y+s/2)/s);C.push(t*cc.r,t*cc.g,t*cc.b);}}}
        const map=new T.TextureLoader().load("tex/woodland-broad-atlas-small.webp");map.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.42,side:T.DoubleSide});outs.push(m);const q=new T.Mesh(geo({position:[P,3],uv:[U,2],color:[C,3]}),m);q.userData.live=true;c.scene.add(q);
      }
      if(skies.length){const P=[],C=[];for(const [x,y,z,w,h,ry,ridge] of skies){const n=P.length;quad(P,null,x,y,z,w,h,ry);for(let q=n;q<P.length;q+=3){const t=(P[q+1]-y)/h+.5;C.push(.86-.52*t,.92-.36*t,.97-.12*t);}
          if(ridge)for(let k=0;k<3;k++){const m=48,d=.4+k*.4,Y=u=>ridge*(1-.27*k)*(.62+.24*Math.sin(u*5.1+k*2)+.13*Math.sin(u*13+k)+.05*Math.sin(u*41+k*5)),at=u=>[x+(u-.5)*w*Math.cos(ry)+d*Math.sin(ry),z-(u-.5)*w*Math.sin(ry)+d*Math.cos(ry)],b=y-h/2,c0=[[.55,.64,.70],[.40,.50,.50],[.25,.34,.27]][k];
            for(let i=0;i<m;i++){const a=at(i/m),e=at((i+1)/m),ya=b+Y(i/m),ye=b+Y((i+1)/m);P.push(a[0],b,a[1],e[0],b,e[1],e[0],ye,e[1],a[0],b,a[1],e[0],ye,e[1],a[0],ya,a[1]);for(let q=0;q<6;q++){const l=q===2||q>3?1:1.25;C.push(c0[0]*l,c0[1]*l,c0[2]*l);}}}}
        const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false});outs.push(m);const q=new T.Mesh(geo({position:[P,3],color:[C,3]}),m);q.userData.live=true;c.scene.add(q);}
      if(outs.length){const tint=new T.Color();A.day(d=>{tint.setHex(A.mood??d.out);outs.forEach(m=>m.color.copy(m.userData.base??=m.color.clone()).multiply(tint));});}
      return A;
    },
    out(m){outs.push(m);return m;}};
  return A;
};
})();
