/* 서울대학교박물관 70동 1층. 중정을 끼고 상설전시실 셋(전통미술실, 인류민속실, 고고역사실)이 돈다
   동선은 박물관의 공개 안내도, 바닥과 벽, 진열장은 2023~2025년 공개 사진(인류민속실 기획전, 1층 로비)을 보고 맞췄다
   (근거와 치수: project/memory/gwanak-indoor-show.md). 전통미술실과 고고역사실의 마감은 어림이다.
   그릇, 그림, 옷, 석기는 모두 지어낸 것이고 실제 유물을 옮긴 것이 아니다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-museum"])return;
const {L}=PlayKit;
const bounds={x0:-44.71,x1:12.35,z0:-34.56,z1:21.74};
const H=4.2,G=3.45;// 로비와 전시실 천장 높이
Rooms.register("gw-museum",{
  dong:"70",first:true,batch:true,icon:"🏺",kits:["in-show","in-show-old","indoor-desk","indoor-fix","indoor-door","indoor-floor","indoor-small"],sun:{dir:[.45,.75,.48],i:1},
  n:L("서울대학교 박물관 1층","SNU Museum 1F"),
  sub:L("중정 왼쪽은 미술과 민속, 오른쪽은 고고역사실입니다","Art and folk life to the left, archaeology to the right"),
  bounds,h:G,far:92,bright:.7,// h 는 전시실 천장: 구운 천장 지도가 전시실(3.45)에 맞고, 로비 천장(4.2)도 같은 지도를 읽는다
 
  spawn:{x:-20,z:18.166,cam:-.047,pitch:-.021},
  cams:[
    {id:"jar",n:L("백자","Porcelain"),pos:[.72,1.78,1.29],look:[0,1.62,-1.28],viewSpot:()=>"moon"},
    {id:"bench",n:L("청자","Celadon"),pos:[-2.65,1.61,.87],look:[-4.36,1.34,-.01],viewSpot:()=>"celadon"},
    {id:"studio",n:L("복원실","Studio"),pos:[3.6,1.68,5.284],look:[4.02,1.17,4.19],viewSpot:()=>"restore"},
    {id:"ceramics",n:L("달항아리","Moon jar"),walk:"moon",yaw:0,pitch:-.021,focus:{x:0,y:1.64,z:-1.28,within:3.7}},
    {id:"table",n:L("토기 맞추기","Clay puzzle"),walk:"restore",yaw:0,pitch:.298,focus:{x:4,y:1.19,z:4.15,within:2.8}},
    {id:"painting",n:L("전통미술실","Traditional art"),walk:"painting",yaw:Math.PI/2},
    {id:"folk",n:L("인류민속실","Folk life"),walk:"sash",yaw:0,pitch:.094},
    {id:"outside",n:L("출구로 걷기","Walk to exit"),walk:"exit",yaw:Math.PI}
  ],
  build(c){
    const {TH:T,scene,low,mat,tex,box,panel,cyl,solid,spot,group}=c;
    const pi=Math.PI,tau=2*pi,sides=[-1,1],en=window.I18N?.lang==="en",say=t=>en?I18N.t(t):t;
    let seed=701;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const plain=(color,map=null,extra={})=>new T.MeshBasicMaterial({color,map,toneMapped:false,...extra});
    const ink=mat(0x141e24,.64),bronze=mat(0xb38b54,.32,{metalness:.42}),stone=mat(0x524c42,.64),
      eggshell=mat(0xe4d3b1,.82),navy=mat(0x153238,.81),led=plain(0xffe7ad),off={cast:false};
    function halo(g,x,y,a,b,col,alpha=1){
      g.save();g.translate(x,y);g.scale(a,b);g.globalAlpha=alpha;
      const grad=g.createRadialGradient(0,0,.07,0,0,1);
      grad.addColorStop(0,col);grad.addColorStop(1,col+"00");
      g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
    }
    function grain(g,w,h,strength){
      const im=g.getImageData(0,0,w,h),p=im.data;
      for(let i=0;i<p.length;i+=4){
        const k=(rand()-.5)*strength;
        p[i]+=k;p[i+1]+=k;p[i+2]+=k;
      }
      g.putImageData(im,0,0);
    }
    const oak=c.surf("deco-oak",{c:0xa8764c,tint:1}),walnut=c.surf("wood-panel",{c:0x8a6248});
    let r=701845;
    const sample=()=>((r=Math.imul(1664525,r)+1013904223>>>0)/4294967296);
    // 재질이 같은 붙박이 면은 한 덩어리로 모아 한 번에 그린다
    const bag=new Map();
    function gather(m,g,x=0,z=0,ry=0){if(g.index)g=g.toNonIndexed();if(ry)g.rotateY(ry);g.translate(x,0,z);if(!bag.has(m))bag.set(m,[]);bag.get(m).push(g);}
    function pour(){
      for(const [m,list] of bag){
        const n=list.reduce((a,g)=>a+g.attributes.position.count,0),out=new T.BufferGeometry();
        for(const [k,w] of [["position",3],["normal",3],["uv",2]]){const a=new Float32Array(n*w);let i=0;for(const g of list){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length;}out.setAttribute(k,new T.BufferAttribute(a,w));}
        for(const g of list)g.dispose();out.computeBoundingSphere();c.add(new T.Mesh(out,m),0,0,0,off);
      }
    }
    // 색만 다른 작은 물건은 정점 색 한 덩어리로, 같은 그림을 쓰는 그릇은 그림마다 한 덩어리로 합친다. 움직이거나(live) 색이 바뀌는 재질(keep)은 뺀다
    function fuse(keep){
      const sets=new Map(),still=o=>{for(let p=o;p;p=p.parent)if(p.userData.live)return false;return true;};
      scene.updateMatrixWorld(true);
      scene.traverse(o=>{
        const m=o.material;if(!o.isMesh||o.isInstancedMesh||Array.isArray(m)||m.transparent||m.vertexColors||m.userData.surf||m.side!==T.FrontSide&&!m.map||keep.includes(m)||o.children.length||!o.visible||!still(o))return;
        const lit=m.isMeshStandardMaterial;if(!lit&&(!m.isMeshBasicMaterial||m.toneMapped))return;
        const k=m.map?m.uuid:lit?m.metalness>.2?"metal":"matte":"glow";if(!sets.has(k))sets.set(k,[]);sets.get(k).push(o);
      });
      for(const [k,list] of sets){
        if(list.length<2)continue;const plainSet=k==="metal"||k==="matte"||k==="glow",parts=list.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();return g.applyMatrix4(o.matrixWorld);});
        const n=parts.reduce((a,g)=>a+g.attributes.position.count,0),out=new T.BufferGeometry();
        for(const [name,w] of [["position",3],["normal",3],plainSet?null:["uv",2]].filter(Boolean)){const a=new Float32Array(n*w);let i=0;for(const g of parts){a.set(g.attributes[name].array,i);i+=g.attributes[name].array.length;}out.setAttribute(name,new T.BufferAttribute(a,w));}
        if(plainSet){const a=new Float32Array(n*3);let i=0;parts.forEach((g,j)=>{const q=list[j].material.color;for(let v=0;v<g.attributes.position.count;v++){a[i++]=q.r;a[i++]=q.g;a[i++]=q.b;}});out.setAttribute("color",new T.BufferAttribute(a,3));}
        const m=k==="glow"?new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}):plainSet?mat(0xffffff,k==="metal"?.36:.68,{vertexColors:true,metalness:k==="metal"?.4:0}):list[0].material;
        for(const g of parts)g.dispose();for(const o of list)o.removeFromParent();c.add(new T.Mesh(out,m),0,0,0,off);
      }
    }
    const b=(w,h,d,m,x,y,z,ry=0)=>gather(m,new T.BoxGeometry(w,h,d).translate(0,y,0),x,z,ry);
    const sheet=(w,h,m,x,y,z,ry=0)=>gather(m,new T.PlaneGeometry(w,h).rotateY(ry).translate(0,y,0),x,z);// 세운 판
    const disc=(rt,rb,h,m,x,y,z,seg=12)=>cyl(rt,rb,h,m,x,y,z,{seg,cast:false});
    const paper=mat(0xf3e7cf),caseMetal=mat(0x2b2a29,.5,{metalness:.3}),charcoal=mat(0x2c2a28,.6),joint=mat(0x857b67,.8),white=c.surf("paint",{c:0xefede7}),
      maroon=mat(0x70222a),foyerGlass=plain(0x9fc3c6,null,{transparent:true,opacity:.09,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
    // 마감: 로비는 광낸 화강석과 돌 무늬 큰 판, 전시실은 광나는 통바닥과 옅은 회색 평천장
    const paint=v=>c.surf("paint",{c:v}),granite=c.surf("granite",{c:0xb3aba0}),stoneWall=c.surf("stone",{c:0xb9ad94}),gloss=c.surf("epoxy",{c:0x8d857b}),
      ceilL=paint(0xe9e6df),ceilG=paint(0xbdbab4),NAVY=paint(0x27346f),WINE=paint(0x56232f),GOLD=paint(0xcf9a35),RUST=paint(0x7a2a22),MIST=paint(0x9b9a8e),MOSS=paint(0x59625a),SAND=paint(0xb7ab98);
    const W=bounds.x1-bounds.x0,D=bounds.z1-bounds.z0,CX=(bounds.x0+bounds.x1)/2,CZ=(bounds.z0+bounds.z1)/2;
    const ground=panel(W,D,granite,CX,0,CZ,{rx:-pi/2});ground.name="floor";c.floor(ground);gather(ceilL,new T.PlaneGeometry(W,D).rotateX(pi/2).translate(0,H,0),CX,CZ);
    const roomFloor=(x0,x1,z0,z1,m=gloss)=>gather(m,new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-pi/2).translate(0,.004,0),(x0+x1)/2,(z0+z1)/2);
    const v2=(x,y)=>new T.Vector2(x,y);
    // 구멍 난 벽: 폭 방향 u, 높이 y. 구멍은 문(아치, 은행잎, 네모)과 진열장 자리
    function hole(o){
      const p=new T.Path();
      if(o.kind==="arch"){const s=o.h-o.w/2;p.moveTo(o.u-o.w/2,0);p.lineTo(o.u-o.w/2,s);p.absarc(o.u,s,o.w/2,pi,0,true);p.lineTo(o.u+o.w/2,0);}
      else if(o.kind==="leaf"){const u=o.u,w=o.w/2,h=o.h;p.moveTo(u-w*.52,0);p.bezierCurveTo(u-w*.50,h*.42,u-w*.86,h*.52,u-w,h*.76);p.bezierCurveTo(u-w*.92,h*1.02,u-w*.34,h*1.06,u,h*.90);p.bezierCurveTo(u+w*.34,h*1.06,u+w*.92,h*1.02,u+w,h*.76);p.bezierCurveTo(u+w*.86,h*.52,u+w*.50,h*.42,u+w*.52,0);}
      else{const y=o.y||0;p.moveTo(o.u-o.w/2,y);p.lineTo(o.u-o.w/2,y+o.h);p.lineTo(o.u+o.w/2,y+o.h);p.lineTo(o.u+o.w/2,y);}
      p.closePath();return p;
    }
    // 앞면 가운데가 (x, z), 앞이 ry 쪽을 보는 벽 한 장. front 색과 back 색, 문 하나, 벽 속 진열장 여럿
    function wall(x,z,ry,w,o){
      const s=new T.Shape([v2(-w/2,0),v2(w/2,0),v2(w/2,o.top||G),v2(-w/2,o.top||G)]),deep=o.deep||.95,doors=(o.doors||[]),cs=o.cases||[];
      for(const q of [...doors,...cs])s.holes.push(hole(q));
      const add=(shape,d,m,back)=>gather(m,new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:low?14:28}).translate(0,0,back),x,z,ry);
      add(s,deep-.04,o.front,-(deep-.04));
      const t=new T.Shape([v2(-w/2,0),v2(w/2,0),v2(w/2,o.top||G),v2(-w/2,o.top||G)]);for(const q of doors)t.holes.push(hole(q));add(t,.04,o.back||o.front,-deep);
      const S=Math.sin(ry),K=Math.cos(ry),P=(u,v)=>[x+u*K+v*S,z-u*S+v*K];
      // 걸레받이는 문 자리를 비운다
      let edge=-w/2;const stops=[...doors].sort((a,q)=>a.u-q.u).map(q=>{const h=(q.kind==="leaf"?q.w*.52:q.w)/2;return [q.u-h,q.u+h];});stops.push([w/2,w/2]);
      for(const [a,q] of stops){if(a-edge>.1){const [px,pz]=P((a+edge)/2,.006);b(a-edge,.09,.012,charcoal,px,.045,pz,ry);const p0=P(edge,0),p1=P(a,-deep);c.partition(Math.min(p0[0],p1[0]),Math.max(p0[0],p1[0]),Math.min(p0[1],p1[1]),Math.max(p0[1],p1[1]));}edge=q;}
      for(const q of cs)if(q.set)showcase(P(q.u,0),ry,q,o);
      return P;
    }
    let count=0;
    // 놓을 물건을 진열장 좌표로. 뒤를 들어 올린 기울기는 rx
    const place=(x,z,a)=>(id,lx,y,lz,o={})=>{
      const s=Math.sin(a),k=Math.cos(a),h=(a+(o.yaw||0))/2,t=(o.rx||0)/2;
      return c.part(id,x+lx*k+lz*s,y,z-lx*s+lz*k,{age:.05,...o,q:[Math.cos(h)*Math.sin(t),Math.sin(h)*Math.cos(t),-Math.sin(h)*Math.sin(t),Math.cos(h)*Math.cos(t)]});
    };
    const GLAZE=[0xe9e5da,0x8ea392,0xb7ab95,0x3a2b22];
    // 전시 차림: 갈래마다 다른 물건을 흰 받침 높이를 바꿔 가며 늘어놓는다
    const SETS={
      ware:["jar-round","bottle","bowl","jar-shoulder","plate","bottle"],earth:["pot-point","stone-set","pot-foot","roof-end","bronze-set","pot-foot"],
      home:["table-tray","basket","hat-gat","chest-wood","basket","table-tray"],text:["book-open-b","book-pile","scroll-open","book-open-a","book-shut","book-case"]};
    const WIDE={"stone-set":.7,"scroll-open":1.3,"chest-wood":1.05,"table-tray":.5,"basket":.5,"book-open-b":.5,"book-open-a":.5,"bronze-set":.45};
    function fill(p,q,set){
      const list=SETS[set],n=Math.max(1,Math.round((q.w-.5)/.82)),y=(q.y||0)+.06;let k=count*2;
      for(let i=0;i<n;i++){
        const id=list[(k+i)%list.length],w=WIDE[id]||.44,u=(i-(n-1)/2)*(q.w-.6)/n,h=[.12,.30,.20,.42][(k+i*3)%4]*(id==="chest-wood"?.2:1),tilt=/^book-open/.test(id);
        p("plinth",u,y,-.48,{size:[Math.max(.42,w),h,.46],c:0xefeeea});
        if(tilt){p("slant",u,y+h,-.48,{size:[.56,1,1],c:0xe8e6df});p(id,u,y+h+.128,-.48,{rx:.415});}
        else p(id,u,y+h,-.48,{c:id==="table-tray"?0x7a3a22:id==="chest-wood"?0x6b3f26:id==="basket"?0xb08c56:id==="book-pile"||id==="book-shut"?0xc99a45:id==="book-case"?0x2c4468:GLAZE[(k+i)%4],yaw:(sample()-.5)*.4});
        p("card",u+Math.max(.42,w)/2+.06,y,-.16);
      }
      if(set==="ware"&&q.w>4)p("scroll-hang",q.w*.36,(q.y||0)+.75,-.875,{s:.95});
      if(set==="home"&&q.w>4)p("board-a",-q.w*.40,(q.y||0)+.55,-.875,{s:.9});
      if(set==="text")p("map-sheet",q.w*.30,(q.y||0)+.62,-.875,{s:.9});
      if(set==="earth")p("board-c",q.w*.36,(q.y||0)+.55,-.875,{s:.9});
    }
    function showcase([x,z],ry,q,o){
      const p=place(x,z,ry);p("case-in",0,q.y,0,{size:[q.w,q.h,1],c:q.c??o.tone??0x3a3f58});count++;
      if(q.set)fill(p,q,q.set);
      const s=Math.sin(ry),k=Math.cos(ry);c.lamp(x-.2*s,q.y+q.h-.02,z-.2*k,q.w-.2,.2,{ry,c:0xfff3e0,i:1.3,down:1});
    }
    // 천장: 둥근 우물을 뚫은 회색 평천장과 흩어진 매입등
    function ceiling(x0,x1,z0,z1,wells,tint,grid=3.2){
      const s=new T.Shape([v2(x0,z0),v2(x1,z0),v2(x1,z1),v2(x0,z1)]);
      for(const [x,z,rad] of wells){const p=new T.Path();p.absarc(x,z,rad,0,tau,true);s.holes.push(p);}
      gather(ceilG,new T.ShapeGeometry(s,low?20:36).rotateX(pi/2).translate(0,G,0));
      const inner=mat(tint,.8,{side:T.DoubleSide});
      for(const [x,z,rad] of wells){
        gather(inner,new T.CylinderGeometry(rad,rad,.5,low?24:40,1,true).translate(0,G+.25,0),x,z);gather(inner,new T.CircleGeometry(rad,low?24:40).rotateX(pi/2).translate(0,G+.499,0),x,z);
        gather(glowing,new T.CircleGeometry(rad*.78,low?24:36).rotateX(pi/2).translate(0,G+.485,0),x,z);c.lamp(x,G+.46,z,rad*1.4,rad*1.4,{c:0xffe9cc,i:1.2,down:1});
      }
      const nx=Math.round((x1-x0)/grid),nz=Math.round((z1-z0)/grid);
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
        const x=x0+(i+.5+(j%2?.18:-.18))*(x1-x0)/nx,z=z0+(j+.5)*(z1-z0)/nz;if(wells.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+.3))continue;
        c.part("downlight",x,G,z,{s:1.1,age:.04,c:0xfff3de});c.lamp(x,G-.01,z,.16,.16,{c:0xfff4e6,i:20});
      }
    }
    const glowing=plain(0xfff0da);
    // 단이 진 반원 아치 테
    function arches(x,z,ry,w,h,cols){
      cols.forEach((m,i)=>{
        const a=w/2+.24*i,q=a+.24,s=h-w/2,sh=new T.Shape();sh.moveTo(-q,0);sh.lineTo(-q,s);sh.absarc(0,s,q,pi,0,true);sh.lineTo(q,0);sh.lineTo(a,0);sh.lineTo(a,s);sh.absarc(0,s,a,0,pi,false);sh.lineTo(-a,0);sh.closePath();
        const g=new T.ExtrudeGeometry(sh,{depth:.36-.11*i,bevelEnabled:false,curveSegments:low?14:28});gather(m,g,x,z,ry);
      });
    }
    // 글자는 그림 한 장에 모은다
    const words=[];
    let labels=null;
    const word=(t,w,x,y,z,ry=0,style="dark")=>{words.push([t,w,x,y,z,ry,style]);};
    function printWords(){
      const n=words.length,rows=Math.ceil(n/2);
      labels=plain(0xffffff,tex(1024,rows*96,(g)=>{
        words.forEach(([t,,,,,,style],i)=>{const X=(i%2)*512,Y=(i>>1)*96;g.fillStyle={dark:"#26221f",light:"#efebe1",wood:"#5b3c29"}[style];g.fillRect(X,Y,512,96);g.fillStyle=style==="light"?"#2e2a26":"#f4ead6";g.textAlign="center";g.textBaseline="middle";g.font="bold 50px sans-serif";g.fillText(say(t),X+256,Y+50,470);});
      }));
      words.forEach(([,w,x,y,z,ry],i)=>{const geo=new T.PlaneGeometry(w,w*96/512),uv=geo.attributes.uv;for(let j=0;j<4;j++)uv.setXY(j,((i%2)+uv.getX(j))/2,1-((i>>1)+1-uv.getY(j))/rows);gather(labels,geo.rotateY(ry).translate(0,y,0),x,z);});
    }
    // 간단한 벽 덩어리
    const passage=(x0,x1,z0,z1,m=stoneWall,h=H)=>{
      const x=(x1+x0)*.5,z=(z1+z0)*.5,w=x1-x0,d=z1-z0;b(w,h,d,m,x,h/2,z);b(w+.02,.10,d+.02,charcoal,x,.05,z);c.partition(x0,x1,z0,z1);
    };
    // 돌판 이음(1.0 x 1.5m)
    const seams=(x0,x1,z,face)=>{for(let x=x0+1;x<x1-.2;x+=1)b(.010,H-.1,.004,joint,x,H/2,z+.002*face);for(const y of [1.5,3.0])b(x1-x0,.010,.004,joint,(x0+x1)/2,y,z+.002*face);};
    const seamsZ=(z0,z1,x,face)=>{for(let z=z0+1;z<z1-.2;z+=1)b(.004,H-.1,.010,joint,x+.002*face,H/2,z);for(const y of [1.5,3.0])b(.004,.010,z1-z0,joint,x+.002*face,y,(z0+z1)/2);};
    const lintel=(x,z,w)=>{
      b(.42,H-2.62,w,stoneWall,x,(H+2.62)/2,z);b(.50,.10,w+.12,walnut,x,2.62,z);for(const s of sides)b(.50,2.62,.10,walnut,x,1.31,z+s*(w/2+.01));
    };
    // 전시실로 가는 세 문: 전통미술실, 인류민속실, 고고역사실
    passage(-26.727,-26.422,13.292,21.74);passage(-26.727,-26.422,-6.172,9.676);passage(-26.727,-26.422,-34.56,-9.788);
    lintel(-26.58,11.484,3.616);lintel(-26.58,-7.98,3.616);
    passage(-7.52,-7.212,5.972,7.04);passage(-7.52,-7.212,-22.14,2.386);lintel(-7.37,4.179,3.586);
    passage(-7.52,12.35,-34.56,-22.14);passage(-7.52,12.35,6.998,7.23);passage(7.212,12.35,-22.14,6.998);passage(-26.422,-7.52,-34.56,-21.301);
    passage(-13.705,-13.52,15.82,21.74,white);
    seamsZ(-6.1,9.6,-26.422,1);seamsZ(13.4,21.6,-26.422,1);seamsZ(-21.2,-9.9,-26.422,1);seamsZ(-22,2.3,-7.52,-1);seams(-7.4,12.2,7.23,1);seams(-26.3,-7.6,-21.301,1);
    // The wheel-thrown profiles wrap a shared atlas. Lower and upper rims
    // curve inward to catch the key light, with a dark glazed core inside.
    function glaze(base,type){
      const w=type===0?1024:512,h=w/2;
      const map=tex(w,h,(g,w,h)=>{
        g.fillStyle=base;g.fillRect(0,0,w,h);
        for(let i=0;i<300;i++){
          const y=rand()*h;
          g.fillStyle=rand()>.5?"#3818110b":"#fffce511";g.fillRect(0,y,w,rand()*1.76);
        }
        g.save();g.scale(w/1024,h/512);
        if(type===0){
          // Cobalt blossoms borne on tapered, branching stems.
          for(let i=0;i<3;i++){
            const x=128+324*i;
            g.save();g.translate(x,357);g.scale(i===1?-1:1,1);
            g.lineCap="round";
            for(let j=0;j<6;j++){
              const a=j*.406-1.054,l=78+rand()*112;
              const u=Math.sin(a)*l,v=-Math.cos(a)*l;
              g.strokeStyle="#18426ecb";g.lineWidth=j===2?5:2;
              g.beginPath();g.moveTo(-19,0);g.quadraticCurveTo(-14,-65,u,v);g.stroke();
              for(let k=2;k<=5;k++){
                const t=k/6,p=1-t;
                const xx=-19*p*p-28*t*p+u*t*t,yy=-130*t*p+v*t*t;
                g.fillStyle=k%2?"#184681cc":"#3a7198b0";
                g.beginPath();g.ellipse(xx+(k%2?8:-8),yy,4,16,a+(k%2?.95:-.95),0,tau);g.fill();
              }
              for(let k=0;k<5;k++){
                const aa=k*tau/5;
                g.fillStyle=k%2?"#255c96c7":"#14407fb5";g.beginPath();
                g.ellipse(u+Math.sin(aa)*9,v+Math.cos(aa)*9,7,11,-aa,0,tau);g.fill();
              }
              g.fillStyle="#fff5cd";g.beginPath();g.arc(u,v,3.5,0,tau);g.fill();
            }
            g.restore();
          }
        }else if(type===1){
          for(let i=0;i<16;i++)for(let j=0;j<3;j++){
            const x=(i+j*.5)*64,y=154+j*83;
            g.lineWidth=3;g.strokeStyle="#1f594f";g.fillStyle="#e2dbbe";
            g.beginPath();g.arc(x,y,20,0,tau);g.stroke();
            for(let k=0;k<6;k++){
              const a=k*tau/6;g.beginPath();g.ellipse(x+Math.sin(a)*8,y+Math.cos(a)*8,3,7,-a,0,tau);g.fill();
            }
          }
        }else{
          for(let i=0;i<64;i++)for(let j=0;j<7;j++){
            const x=i*16,y=139+j*32,off=j%2?12:-12;
            g.lineWidth=5;g.strokeStyle="#3a221caa";
            g.beginPath();g.moveTo(x,y);g.lineTo(x+off,y+23);g.stroke();
            g.lineWidth=2;g.strokeStyle="#eab281aa";g.beginPath();g.moveTo(x+3,y);g.lineTo(x+off+3,y+23);g.stroke();
          }
        }
        g.fillStyle=["#25436fa3","#2a5d54a0","#492416c0"][type];
        for(const y of [95,103,380,386])g.fillRect(0,y,1024,3);
        const ao=g.createLinearGradient(0,0,0,512);
        ao.addColorStop(0,"#1b120bd9");ao.addColorStop(.115,"#291f1424");ao.addColorStop(.31,"#fffdf300");
        ao.addColorStop(.69,"#1f150900");ao.addColorStop(1,"#2819069b");g.fillStyle=ao;g.fillRect(0,0,1024,512);
        g.restore();grain(g,w,h,type===2?29:11);
      });
      return mat(0xffffff,[.19,.24,.84][type],{map,side:T.DoubleSide});
    }
    const cobalt=glaze("#faf3dc",0),jade=glaze("#77ae9c",1),clay=glaze("#ad6946",2);
    function lathe(profile,segments=low?30:48,angle=tau){
      return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),segments,0,angle);
    }
    const orb=lathe([[.31,0],[.314,.053],[.32,.072],[.37,.099],[.45,.134],[.53,.19],[.61,.263],
      [.691,.354],[.747,.45],[.788,.564],[.807,.68],[.811,.788],[.795,.899],[.77,1.009],
      [.727,1.108],[.661,1.21],[.581,1.289],[.482,1.354],[.376,1.416],[.283,1.46],
      [.263,1.493],[.265,1.551],[.276,1.571],[.271,1.583],[.241,1.583],[.237,1.568],
      [.234,1.499],[.248,1.442],[.308,1.402]],low?48:80);
    const neck=lathe([[.134,0],[.143,.033],[.122,.072],[.128,.143],[.168,.24],[.229,.372],
      [.253,.448],[.258,.516],[.241,.579],[.173,.632],[.111,.647],[.06,.677],[.06,.71],
      [.083,.718],[.083,.744],[.059,.744],[.051,.733],[.051,.685]]);
    const bowl=lathe([[.089,0],[.095,.029],[.086,.042],[.139,.064],[.191,.1],[.218,.154],[.231,.214],
      [.224,.218],[.209,.163],[.184,.114],[.151,.092],[.084,.064],[0,.058]]);
    const pot=lathe([[.115,0],[.156,.042],[.196,.123],[.227,.219],[.223,.272],[.198,.341],
      [.158,.388],[.16,.438],[.194,.462],[.192,.476],[.169,.479],[.145,.454],[.139,.38]]);
    function vessel(geo,m,x,y,z,scale=1,ry=0){
      const mesh=c.add(new T.Mesh(geo,m),x,y,z,{ry});
      mesh.scale.setScalar(scale);
      return mesh;
    }
    const shade=plain(0xffffff,tex(96,96,g=>halo(g,48,48,48,48,"#170c06")),{transparent:true,depthWrite:false});
    const shadow=(x,y,z,w,d=w)=>panel(w,d,shade,x,y+.002,z,{rx:-pi/2});
    // 가운데 달항아리: 흰 둥근 받침 위에서 천천히 돈다
    for(const [rad,y,height,m] of [[1.10,.03,.06,ink],[1.14,.42,.72,white],[.96,.797,.036,eggshell]]){
      cyl(rad,rad,height,m,0,y,-1.28,{seg:low?42:72,cast:false});
    }
    shadow(0,.816,-1.28,1.39);
    const rotator=vessel(orb,cobalt,0,.817,-1.28,1,-.84);
    rotator.scale.z=.974;rotator.userData.live=true;
    cyl(.254,.254,.028,ink,0,2.148,-1.28,off);
    solid(-.87,.87,-2.155,-.405);solid(-1.17,1.17,-1.773,-.787);solid(-.48,.48,-2.45,-.11);
    c.part("card-wall",0,.52,-.128,{s:1.35,age:.04});for(const [x,z] of [[-1.55,.25],[1.55,.25]])c.part("stanchion",x,0,z,{age:.05});b(3.1,.016,.016,maroon,0,.80,.25);
    let angle=rotator.rotation.y;
    c.anim((t,dt)=>{if(angle-rotator.rotation.y>1e-4)rotator.rotation.y+=(angle-rotator.rotation.y)*(1-Math.exp(-4.1*dt));});
    spot({id:"moon",pick:[0,1.51,-1.28,1.44,1.52,1.4],x:0,z:.917,r:1.074,n:L("달항아리 돌리기","Turn the moon jar"),fn(){
      angle+=pi*.52;return L("둥근 어깨를 따라 푸른 꽃가지가 이어져요. 다시 돌려 반대편을 보세요.",
        "Follow the blue blossoms around the shoulder. Turn it again to see the other side.");
    }});
    // 청자와 토기: 독립형 유리장 넷
    for(const s of sides){
      const x=4.36*s,m=s<0?jade:clay;
      for(const z of [-.01,-3.75]){
        const high=z< -1;c.part("case-free",x,0,z,{size:[1.62,2.0,1.10],c:0x33353a,age:.05});
        vessel(high?pot:neck,m,x-.29*s,.845,z,high?1.49:1.2,.81);vessel(bowl,m,x+.429*s,.845,z+.101,1.19);c.part("card",x+.05,.842,z+.38,{age:.04});c.part("card",x-s*.62,.842,z+.38,{age:.04});
        c.lamp(x,1.9,z,1.3,.8,{c:0xfff1dc,i:1,down:1});solid(x-.86,x+.86,z-.60,z+.60);
        spot({id:(s<0?"celadon":"clay")+(high?"2":""),x:x-s*1.518,z,r:1.24,pick:[x,1.4,z,1.7,1.2,1.2],
          n:s<0?L("청자 살펴보기","Inspect celadon"):L("토기 살펴보기","Inspect pottery"),
          d:s<0?L("비취색 표면에 꽃잎이 박혀 있어요. 옆 진열장의 둥근 병에도 같은 꽃이 보여요.",
            "Petals are set into a jade-green surface. The round pot in the next case has matching flowers."):
            L("갈색 그릇에 빗금이 층층이 새겨져 있어요. 옆 작업대에서 조각을 맞춰 보세요.",
            "Look at the rows of diagonal grooves. Try fitting fragments at the bench near the entrance.")});
      }
    }
    // 긴 의자와 전시 조명 단추
    c.part("bench-show",-4.1,0,4.19,{size:[2.8,1,1],c:0x1f2022,age:.06});solid(-5.55,-2.65,3.92,4.46);
    c.part("plinth",-2.037,0,4.191,{size:[.32,.95,.32],c:0x33353a,age:.05});cyl(.075,.080,.030,led,-2.037,.965,4.191,off);solid(-2.265,-1.807,4.021,4.354);
    // 단추를 누르면 가운데 받침 둘레의 빛 웅덩이와 그릇의 빛깔이 따뜻하게, 서늘하게 바뀐다(구운 빛 위에 얇게 더한다)
    const pool=plain(0xffdb96,tex(128,128,g=>halo(g,64,64,64,64,"#ffffff")),{transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.20});
    panel(6.4,6.4,pool,0,.007,-1.28,{rx:-pi/2});panel(2.2,2.2,pool,0,.7815,-1.28,{rx:-pi/2});
    let warm=true;const glow=()=>{pool.color.setHex(warm?0xffcf86:0x9cc6ff);for(const m of [cobalt,jade,clay])m.color.setHex(warm?0xfff1dc:0xdcecff);};glow();
    spot({id:"light",pick:[-2.037,.9,4.19,.45,.5,.4],x:-1.451,z:4.203,r:.73,n:L("전시 조명 전환","Switch exhibition lights"),fn(){
      warm=!warm;led.color.setHex(warm?0xffe7ad:0xc6e9ff);glow();
      return warm?L("따뜻한 빛에서 흙의 붉은색이 또렷해져요.","In warm light, the reds in the clay stand out."):
        L("서늘한 빛 아래서 청자의 푸른빛을 찾아보세요.","Notice the blues of the celadon in cooler light.");
    }});
    // 복원 체험대: 조각을 맞추면 같은 조각이 자리로 옮겨 간다
    const deskZ=4.19;
    c.part("table-meet",4,0,deskZ,{size:[3.0,.88,1.12],c:0xb98d5f,age:.06});box(2.703,.008,.92,c.surf("felt",{c:0x3a4a4a}),4,.886,deskZ,off);solid(2.455,5.546,3.6,4.78);
    word(L("토기 복원 체험","Fit the fragments"),1.2,4,.60,4.768,0,"wood");
    for(const x of [2.62,5.38])c.part("desk-lamp",x,.88,3.80,{yaw:x<4?.5:-.5,c:0x2a2c2e,age:.05});c.lamp(4,1.5,3.9,2.4,.12,{c:0xfff2d6,i:.9,down:1});
    const ring=cyl(.396,.4,.065,eggshell,4,.946,4.19,{seg:36});
    shadow(4,.911,4.19,1.11);shadow(4,.979,4.19,.58);
    const fragment=lathe([[.131,0],[.186,.051],[.234,.129],[.262,.219],[.258,.28],[.207,.39],
      [.182,.411],[.191,.448],[.212,.467],[.209,.484],[.184,.484],[.17,.437],[.155,.404],
      [.185,.376],[.236,.276],[.241,.214],[.214,.143],[.166,.068],[.111,.023]],low?12:20,pi/2-.012);
    const shards=[];
    for(let i=0;i<4;i++){
      const mesh=vessel(fragment,clay,4,.98,4.19,1,pi*(i-1)/2);
      if(i===0)continue;
      mesh.userData.live=true;
      const x=[4,3.111,4.838,5.063][i],z=[4,4.235,4.415,3.933][i];
      mesh.position.set(x,.912,z);mesh.rotation.y=i===2?-.375:1.53;
      shards.push(mesh);
    }
    const checklist=tex(256,384,(g,w,h)=>{
      g.fillStyle="#e9d7b2";g.fillRect(0,0,w,h);g.fillStyle="#14313b";
      g.font="bold 22px monospace";g.fillText("SNU   /   070",18,40);
      g.lineWidth=3;g.strokeStyle="#614d37";
      g.beginPath();g.arc(128,153,82,0,tau);g.moveTo(128,71);g.lineTo(128,235);g.moveTo(46,153);g.lineTo(210,153);g.stroke();
      for(let j=0;j<5;j++)g.fillRect(18,263+j*21,j===4?104:220,2);
    });
    panel(.176,.268,plain(0xffffff,checklist),2.81,.915,4.308,{rx:-pi/2});
    for(let i=0;i<3;i++){
      cyl(.011,.011,.173,oak,2.932+.031*i,.924,4.32,{rx:pi/2,cast:false});
      cyl(.005,.014,.057,eggshell,2.932+.031*i,.924,4.206,{rx:-pi/2,cast:false});
    }
    const bulbs=[];
    for(let i=0;i<3;i++){
      const m=plain(0x403c34);
      bulbs.push(m);box(.152,.023,.014,m,3.788+.212*i,.836,4.783,off);
    }
    let fitted=0;
    const steps=[
      L("첫 조각을 붙였어요. 옆 조각의 빗금을 맞춰 볼까요?","One fragment fitted. Align the grooves of the next piece."),
      L("입구가 둥글게 이어져요. 이제 마지막 조각만 남았어요.","The rim is taking shape. One last piece."),
      L("복제 토기를 완성했어요. 둘러보기에서 복원실을 눌러 가까이 볼 수 있어요.","Replica complete! Choose Studio in Views to look closely.")
    ];
    spot({id:"restore",pick:[4,1.027,4.192,3.044,.647,1.261],x:4,z:5.783,r:1.27,n:L("토기 조각 맞추기","Fit a pottery fragment"),fn(){
      if(fitted===3){Rooms.setCam("studio");return L("복원한 토기의 이음새를 찾아보세요.","Look for the joins in the reconstructed pot.");}
      const piece=shards[fitted];
      piece.position.set(ring.position.x,.98,ring.position.z);
      piece.rotation.y=fitted*pi/2;bulbs[fitted].color.setHex(0xffdb85);
      return steps[fitted++];
    }});
    // 들어오는 문: 유리 여덟 칸, 가운데 두 짝이 문
    const doorPane=plain(0xffffff,tex(192,384,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,45,h);
      sky.addColorStop(0,"#a7c3cb");sky.addColorStop(.42,"#e7eed5");
      sky.addColorStop(.68,"#6b8970");sky.addColorStop(.72,"#b4baa3");sky.addColorStop(1,"#7e927f");
      g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let j=0;j<380;j++){
        const x=w*sample(),y=233+27*Math.sin(x*.027)-70*sample();
        halo(g,x,y,9,8,j%3?"#335038":"#799356",.43);
      }
      for(let j=0;j<11;j++){
        g.fillStyle="#b9d7db49";g.fillRect(w*sample(),0,3+sample()*12,h);
      }
      g.fillStyle="#ecf4e987";g.fillRect(0,204,w,29);
    }));
    for(let i=0;i<8;i++){
      const x=-20+(i-3.5)*1.481;panel(1.47,3.6,doorPane,x,1.80,21.70,{ry:pi});
      if(i===3||i===4){c.part("leaf-glass",x,0,21.60,{yaw:pi,size:[1.40,2.40,1],age:.05});c.part("pull-long",x+(i===3?.56:-.56),.55,21.575,{yaw:pi,size:[1,1.4,1],age:.05});}
      else c.part("win-fix",x,.10,21.62,{yaw:pi,size:[1.48,2.36,1],c:0x2f3235,age:.05});
      c.part("win-fix",x,2.50,21.62,{yaw:pi,size:[1.48,1.18,1],c:0x2f3235,age:.05});
    }
    b(11.9,.10,.14,caseMetal,-20,.05,21.60);b(11.9,H-3.68,.3,stoneWall,-20,(H+3.68)/2,21.58);c.window(-20,1.85,21.55,11.6,3.6,{ry:pi,sky:.45});
    b(3.0,.012,1.5,c.surf("carpet",{c:0x3a3c3f}),-20,.008,20.6);
    for(const s of sides){b(.62,H,.62,walnut,-20+s*2.61,H/2,21.0);b(.70,.24,.70,stone,-20+s*2.61,.12,21.0);solid(-20+s*2.61-.35,-20+s*2.61+.35,20.62,21.74);}
    c.part("exit-sign",-20,2.62,21.55,{yaw:pi,age:.04});word(L("출구","Exit"),.9,-20,2.92,21.56,pi);
    spot({id:"exit",x:-20,z:20.165,r:1.242,n:L("박물관 나가기","Leave the museum"),fn(){Rooms.close();return false;}});
    for(const z of [9.25,13.44,17.74])for(let j=0;j<8;j++){const x=-24.16+j*4.61;c.part("downlight",x,H,z,{s:1.3,age:.04,c:0xfff3de});c.lamp(x,H-.01,z,.2,.2,{c:0xfff6ea,i:36});}
    for(const x of [-24.99,-9.09])for(const z of [5.35,-.6,-7.43,-13.6,-19.52]){c.part("downlight",x,H,z,{s:1.3,age:.04,c:0xfff3de});c.lamp(x,H-.01,z,.2,.2,{c:0xfff6ea,i:36});}
    // 안내대 뒤 작은 중정: 하늘이 열린 소나무 정원
    const cx=-17.219,cz=-6.253,cw=12.65,cd=14.09;
    const skylight=plain(0xffffff,tex(256,256,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,"#80aacc");sky.addColorStop(1,"#f3ede2");g.fillStyle=sky;g.fillRect(0,0,w,h);
      for(let i=0;i<23;i++)halo(g,sample()*w,sample()*h,44,19,"#fffffb",.49);
    }));
    panel(cw,cd,skylight,cx,H-.02,cz,{rx:pi/2});c.lamp(cx,H-.06,cz,cw-.6,cd-.6,{c:0xe9f3ff,i:.2});
    // Pine boughs above a planted court. The exterior continues each
    // trunk above the ceiling line. Keep the ground shadows in one tile.
    const trees=[[-20.71,-4.2],[-14.26,-7.56],[-18.26,-10.655]];
    let plot=703;
    const sprig=()=>((plot=Math.imul(plot,22695477)+1>>>0)/4294967296);
    const soil=tex(384,384,(g,w,h)=>{
      g.fillStyle="#717c44";g.fillRect(0,0,w,h);
      for(let i=0;i<270;i++)halo(g,sprig()*w,sprig()*h,14+sprig()*37,14+sprig()*32,
        ["#b9b574","#464d28","#707128","#abab5d"][i%4],.42);
      for(let i=0;i<12600;i++){
        g.fillStyle=["#ecdc9663","#4141294a","#3a512245"][i%3];g.fillRect(sprig()*w,sprig()*h,2.85,.9);
      }
      g.save();g.scale(w/cw,h/cd);g.translate(cw/2-cx,cd/2-cz);
      for(const [x,z] of trees){
        halo(g,x-.24,z+1.09,3.5,3.67,"#112a1a",.94);
        halo(g,x,z,.78,.59,"#141d0d",.95);
      }
      for(const s of sides){
        halo(g,cx+cw*s/2,cz,1.3,15,"#152414",.77);
        halo(g,cx,cz+cd*s/2,15,1.3,"#152414",.77);
      }
      g.restore();
    });
    panel(cw,cd,mat(0xffffff,.92,{map:soil}),cx,.013,cz,{rx:-pi/2});
    const needles=plain(0xffffff,tex(256,192,(g,w,h)=>{
      // Cut-out fans share one alpha-tested texture and one plane batch.
      for(let j=0;j<185;j++){
        const a=sprig()*tau,p=Math.sqrt(sprig());
        const x=127+Math.cos(a)*101*p,y=101+Math.sin(a)*45*p+22*Math.abs(x-127)/107;
        const tone=(y-60)*.43+25*sprig();
        g.strokeStyle=tone<24?"#638b49":tone<37?"#416739":tone<50?"#2f573d":"#1b392d";
        g.lineWidth=1.63;
        g.beginPath();
        for(let k=-5;k<=5;k++){
          const b=k*.27+(x-127)*.006,d=7+sprig()*16;
          g.moveTo(x,y);g.lineTo(x+Math.sin(b)*d,y-Math.cos(b)*d);
        }
        g.stroke();
      }
    }),{side:T.DoubleSide,alphaTest:.46});
    const bark=mat(0x634333),up=new T.Vector3(0,1,0);
    function branch(a,v,base){
      const axis=v.clone().sub(a),d=axis.length(),p=a.clone().lerp(v,.5);
      const o=disc(base*.5,base,d+.022,bark,p.x,p.y,p.z,7);
      o.quaternion.setFromUnitVectors(up,axis.normalize());
    }
    const edge=(x,z,w,turn)=>{
      const o=group(x,0,z,turn);
      for(const [h,d,y,m] of [[.332,.269,.166,stone],[.075,.12,2.60,caseMetal],[.20,.18,H-.10,caseMetal]]){
        box(w,h,d,m,0,y,0,{to:o,cast:false});
      }
      for(let i=0;i<=8;i++)box(.060,H,.12,caseMetal,(i/8-.5)*w,H/2,0,{to:o,cast:false});
      panel(w,H-.36,foyerGlass,0,H/2+.08,0,{to:o,cast:false});
    };
    for(const s of sides){
      edge(cx+s*cw/2,cz,cd,pi/2);edge(cx,cz+s*cd/2,cw,0);
    }
    // A transparent perimeter blocks walking and clicks. The camera stays
    // in the corridor when circling to either of the two side galleries.
    c.partition(cx-cw/2-.147,cx+cw/2+.147,cz-cd/2-.147,cz+cd/2+.147);
    const green=[mat(0x46643c),mat(0x658047),mat(0x98ac5c)],leaf=new T.IcosahedronGeometry(1);
    for(let i=0;i<57;i++){
      const a=sample()*tau,r=3.21+sample()*2.07,sc=.28+sample()*.671;
      const m=new T.Mesh(leaf,i%4===0?stone:green[i%3]);m.scale.set(sc,sc*(.39+sample()*.48),sc*.915);
      c.add(m,cx+Math.cos(a)*r,.176,cz+Math.sin(a)*r,off);
    }
    for(const [x,z] of trees){
      const bend=new T.Vector3(x+.18,1.79,z+.163),tip=new T.Vector3(x-.219,H-.02,z-.157);
      branch(new T.Vector3(x,.02,z),bend,.174);branch(bend,tip,.093);
      for(let i=0;i<13;i++){
        const a=i*2.399+x,sc=sample(),rise=sample();
        const t=(i+.49)/14,w=.81+sc*.42;
        const u=x+w*Math.cos(a),v=z+w*Math.sin(a),h=2.25+t*1.62+rise*.14;
        branch(bend.clone().lerp(tip,t*.866),new T.Vector3(u,h,v),.046);
        for(let j=0;j<3;j++){
          const b=a+j*tau/3,off=j?.486:0;
          panel(1.858-j*.128,1.291,needles,u+off*Math.sin(b),h+j*.064,v+off*Math.cos(b),
            {ry:b,rx:j===2?1.321:-.33});
        }
      }
    }
    // 안내대: 호두나무 앞판과 돌 상판, 낮은 끝
    b(6.07,1.06,.10,walnut,-18.006,.55,4.86);b(6.07,1.06,1.30,c.surf("wood-panel",{c:0x7a553e}),-18.006,.53,4.14);b(6.245,.045,1.50,c.surf("granite",{c:0x5f5b56}),-18.006,1.10,4.10);
    b(1.60,.74,1.30,walnut,-21.75,.37,4.14);b(1.72,.045,1.50,c.surf("granite",{c:0x5f5b56}),-21.70,.765,4.10);b(7.6,.09,1.34,charcoal,-18.55,.045,4.12);
    solid(-22.527,-14.569,3.29,4.905);word(L("안내","Information"),1.1,-19.46,.66,4.915,0,"wood");
    for(const x of [-20.1,-16.55])c.part("pc",x,1.12,3.95,{yaw:pi,age:.05});
    // 안내도: 벽의 트인 자리가 실제 문 자리다
    function drawPlan(g,w){
      g.save();g.scale(w/780,w/780);
      const page="#fbf8ef",ink="#1d3937",paper="#fffdf8",hall="#e9e6da",accent="#b53319";
      const px=x=>33.375+(x-bounds.x0)*12.5,pz=z=>122+(z-bounds.z0)*12.5;
      const area=(x0,x1,z0,z1,tint)=>{
        g.fillStyle=tint;g.fillRect(px(x0),pz(z0),(x1-x0)*12.5,(z1-z0)*12.5);
      };
      const label=(title,x,y,sz,color=ink,weight=700,align="center",cap=695)=>{
        g.font=weight+" "+sz+"px sans-serif";g.textAlign=align;g.textBaseline="middle";
        g.fillStyle=color;g.fillText(title,x,y,cap);
      };
      g.fillStyle=page;g.fillRect(0,0,780,960);
      label(L("서울대학교 박물관","SNU Museum"),33,66,45,ink,750,"left",507);
      label("70    /    1F",746,66,34,ink,600,"right",194);
      area(-44.71,12.35,-34.56,21.74,hall);
      area(-44.71,-26.73,-4.66,21.74,"#235364");
      area(-44.71,-26.73,-34.56,-4.99,"#873e36");
      area(-7.21,7.21,-22.14,7,"#87602f");
      area(-26.42,-7.52,-34.56,-21.3,"#cbcabe");
      area(-7.52,12.35,-34.56,-22.14,"#dcd9cc");
      area(7.21,12.35,-22.14,7,"#dcd9cc");
      area(cx-cw/2,cx+cw/2,cz-cd/2,cz+cd/2,"#b8cfaa");
      area(-13.52,12.35,7.23,21.74,"#e1d6bd");
      area(-22.527,-14.569,3.29,4.905,ink);
      for(const [x,z,num,name] of [
        [-35.72,8.6,"01",L("전통미술실","Traditional Art")],
        [-35.72,-19.78,"02",L("인류민속실","Folk Life")],
        [0,-7.57,"03",L("고고역사실","Archaeology")]]){
        label(num,px(x),pz(z)-33,45,paper);
        label(name,px(x),pz(z)+25,32,paper,700,"center",num==="03"?163:195);
      }
      for(const [x,z,t,cap] of [[-17.22,-6.25,L("중정","Garden"),135],[-16.97,-27.95,L("강당","Auditorium"),195],
        [-.54,14.42,L("휴게실","Lounge"),205]])label(t,px(x),pz(z),30,ink,600,"center",cap);
      // Notch the colored gallery walls exactly where players can pass.
      for(const [x,z,a] of [[-26.58,11.484,1],[-26.58,-7.98,1],[-7.37,4.179,-1]]){
        area(x-1.63,x+1.63,z-1.78,z+1.78,hall);
        g.strokeStyle=ink;g.lineWidth=6;g.lineJoin="round";
        g.beginPath();g.moveTo(px(x)+a*9,pz(z)-11);g.lineTo(px(x)-a*3,pz(z));g.lineTo(px(x)+a*9,pz(z)+11);g.stroke();
      }
      g.beginPath();g.arc(px(-19.46),pz(5.94),12,0,tau);g.fillStyle=accent;g.fill();
      g.strokeStyle=page;g.lineWidth=4;g.stroke();
      label(L("안내대","Info desk"),px(-18.55),pz(9.26),31,accent,700,"center",154);
      g.strokeStyle=ink;g.lineWidth=6;
      g.beginPath();g.moveTo(px(-20),858);g.lineTo(px(-20),799);g.moveTo(px(-20)-16,815);
      g.lineTo(px(-20),799);g.lineTo(px(-20)+16,815);g.stroke();
      label(L("출입구","Entrance"),px(-20),895,34);
      g.fillStyle=ink;g.fillRect(619,909,125,5);g.fillRect(619,899,5,15);g.fillRect(739,899,5,15);
      label("10 m",681.5,880,30);
      g.restore();
    }
    const printMap=plain(0xffffff,tex(312,384,drawPlan));
    let visitorMap;
    spot({id:"map",x:-19.46,z:5.94,r:1.68,n:L("1층 안내도","1F visitor map"),
      pick:[-18.21,1.03,4.023,8.653,2.176,1.779],fn(){
        if(!visitorMap){
          visitorMap=window.document.createElement("canvas");
          visitorMap.width=780;visitorMap.height=960;
          drawPlan(visitorMap.getContext("2d"),780);
        }
        const close=c.inspect(visitorMap,{n:L("안내도 닫기","Close map"),fn(){close?.();return false;}},()=>{});
        return false;
      }});
    c.part("panel-sign",-14.445,.62,4.50,{size:[1.0,1.42,1],c:0xe9e9e5,age:.05});b(.10,1.95,.06,caseMetal,-14.445,.975,4.44);panel(.90,1.108,printMap,-14.445,1.33,4.536);
    solid(-15,-13.886,4.362,4.555);
    word(L("전통미술실","Traditional Art"),1.9,-26.31,2.98,11.484,pi/2,"dark");word(L("인류민속실","Folk Life"),1.9,-26.31,2.98,-7.98,pi/2,"dark");word(L("고고역사실","Archaeology"),1.9,-7.64,2.98,4.179,-pi/2,"dark");
    word(L("강당","Auditorium"),1.1,-17.91,2.62,-21.28,0,"light");for(const x of [-19.3,-16.5])c.part("door-steel-2",x,0,-21.30,{c:0x6b4a36,age:.06});
    // 로비 벽의 큰 천 현수막(글과 무늬는 지어낸 것)
    const hang=plain(0xffffff,tex(768,544,(g,w,h)=>{
      g.fillStyle="#27346f";g.fillRect(0,0,w,h);for(let i=0;i<9;i++){g.fillStyle=["#2f4290","#3a56a6","#c99a45","#b5533a"][i%4];g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=8)g.lineTo(x,230+i*36+40*Math.sin(x*.008+i*.9)+12*Math.sin(x*.03+i));g.lineTo(w,h);g.fill();}
      g.fillStyle="#f3e7cf";g.beginPath();g.arc(600,120,52,0,tau);g.fill();g.font="bold 74px sans-serif";g.textAlign="left";g.fillText(say(L("흙과 빛, 사람","Clay, Light, People")),40,120,520);g.font="600 30px sans-serif";g.fillText(say(L("상설전시","Permanent exhibition")),44,172,480);
    }));
    panel(3.9,2.76,hang,-26.40,2.05,2.4,{ry:pi/2});for(const y of [.66,3.44])b(.03,.03,4.0,caseMetal,-26.39,y,2.4);

    // ── 전통미술실(마감은 어림): 회갈색 벽, 긴 벽 속 유리장, 책상형 진열장
    roomFloor(-44.71,-26.716,-4.71,21.74);
    ceiling(-44.71,-26.727,-4.66,21.74,[[-35.7,1.2,1.05],[-35.7,8.6,1.05],[-35.7,16.0,1.05]],0x8a5a2c);
    wall(-43.72,8.54,pi/2,26.4,{front:MIST,back:MIST,deep:.99,cases:[{u:-9.9,w:4.3,y:.60,h:2.1,c:0x3f4a48,set:"ware"},{u:.24,w:10.3,y:.42,h:2.78},{u:10.2,w:4.3,y:.60,h:2.1,c:0x3f4a48,set:"text"}] });
    wall(-35.72,-4.60,0,17.98,{front:SAND,back:NAVY,deep:.40});
    wall(-35.72,20.76,pi,17.98,{front:SAND,back:SAND,deep:.98,cases:[-5.6,0,5.6].map((u,i)=>({u,w:4.5,y:.60,h:2.0,c:0x5a4636,set:i===1?"text":"ware"}))});
    passage(-26.76,-26.70,-4.66,9.676,SAND,G);passage(-26.76,-26.70,13.292,21.74,SAND,G);
    // 여섯 폭에 이어지는 꽃 그림 병풍(지어낸 그림)
    const blossom=plain(0xffffff,tex(1024,384,(g,w,h)=>{
      g.fillStyle="#eac380";g.fillRect(0,0,w,h);
      const pr=(x,y,r,s,a,col)=>{
        g.beginPath();g.ellipse(x,y,r,s,a,0,tau);g.fillStyle=col;g.fill();
      };
      for(let i=0;i<15600;i++)pr(sample()*w,sample()*h,.91,.6,0,i%2?"#e8d59d77":"#5f382010");
      for(let k=0;k<3;k++){
        g.fillStyle=["#bd8e48","#857444","#435a4c"][k];g.beginPath();g.moveTo(0,h);
        for(let u=0;u<=w+3;u+=3)g.lineTo(u,h-94+36*k-26*Math.sin(.021*u+4*k)-28*Math.cos(.008*u-k)+sample()*7);
        g.lineTo(w,h);g.fill();
      }
      pr(742,119,57,57,0,"#b4482d");
      for(let k=0;k<26;k++){
        const x=22+k*39,y=355+sample()*58;
        g.strokeStyle=k%2?"#3c4834":"#56482c";g.lineWidth=4.4;
        g.beginPath();g.moveTo(x,y);
        const u=x+sample()*138-69,v=83+sample()*170;
        g.bezierCurveTo(x-53,276,u+13,292,u,v);g.stroke();
        for(let i=0;i<23;i++){
          const a=i*2.4;
          pr(u+Math.cos(a)*(13+sample()*25),v+Math.sin(a)*29,7+sample()*13,4+sample()*7,a,
            ["#d56137","#b83326","#f3e0ac","#c06149"][k%4]);
        }
        pr(u,v,8,7,0,"#ecad38");
        for(const j of [-1,1])pr((x+u)/2+31*j,266+k%6*11,34,9,-j*.54,k%2?"#415843":"#606433");
      }
      grain(g,w,h,17);
    }));
    // 병풍은 바닥에서 조금 띄운 긴 유리장 안에 선다
    c.part("case-in",-43.72,.42,8.30,{yaw:pi/2,size:[10.3,2.78,1],c:0xa79f8f,age:.05});c.lamp(-43.95,3.16,8.30,10,.2,{ry:pi/2,c:0xfff0dc,i:1.4,down:1});
    for(let j=0;j<6;j++){
      const z=4.27+1.613*j;b(.05,2.50,1.50,bronze,-44.36,1.80,z);b(.04,2.40,1.40,paper,-44.33,1.80,z);
      const geom=new T.PlaneGeometry(1.24,2.20),uv=geom.attributes.uv;for(let n=0;n<uv.count;n++)uv.setX(n,(5-j+uv.getX(n))/6);
      gather(blossom,geom.rotateY(pi/2).translate(0,1.80,0),-44.300,z);
    }
    
    spot({id:"painting",x:-40.818,z:8.32,r:1.311,pick:[-44.16,2.24,8.304,.357,3.25,9.66],
      n:L("꽃 병풍 살펴보기","Look at the flower screen"),
      fn(){
        // Step back optically while keeping the visitor beside the work.
        // The six panels share one illustration. Show the outer edges even
        // in portrait and keep the bottom visible over the album cases.
        const action={n:L("가까이 보기","See detail"),fn(){end?.();return false;}};
        let aspect=0,fov=0;
        const end=c.follow(action,(_,cam)=>{
          if(aspect===cam.aspect&&fov===cam.fov)return;
          aspect=cam.aspect;fov=cam.fov;
          const half=Math.tan(fov*pi/360)*aspect;
          const fit=(window.innerHeight||720)<=470&&aspect>1?.65:.877;
          const d=Math.min(16.485,Math.max(4.87,4.89/(half*fit)));
          cam.position.set(-44.30+d,Math.max(1.80,.80+.115*d),8.303);
          cam.lookAt(-44.30,1.80,8.303);
        });
        return L("여섯 폭을 가로지르는 산등성이를 따라가 보세요.",
          "Follow the mountain ridge across all six panels.");
      }});
    const slope=v=>.755+.305*(v+.43)/.84;
    const desk=(x,z,a,k)=>{
      const p=place(x,z,a);p("case-desk",0,0,0,{size:[1.9,1,1],c:0x3f3833,age:.07});p("book-open-"+"abcd"[k%4],-.44,slope(0)+.012,0,{rx:.347});p(k%2?"book-shut":"book-open-"+"bcda"[k%4],.42,slope(0)+.012,0,{rx:.347,c:0xc99a45});p("card",-.44,slope(-.27)+.006,.27);p("card",.42,slope(-.27)+.006,.27);
      const w=.97*Math.abs(Math.cos(a))+.47*Math.abs(Math.sin(a)),d=.97*Math.abs(Math.sin(a))+.47*Math.abs(Math.cos(a));solid(x-w,x+w,z-d,z+d);
    };
    let dk=0;for(const x of [-38.12,-32.42])for(const z of [1.58,8.29,15.35])for(const s of sides)desk(x+s*.47,z,s*pi/2,dk++);
    for(const [x,z,id,k,s] of [[-35.3,-1.2,"jar-round",0,1],[-30.2,4.9,"jar-shoulder",1,1.05],[-30.2,11.9,"bottle",2,1.3],[-35.3,18.0,"jar-shoulder",3,1.05]]){
      c.part("case-free",x,0,z,{size:[.72,1.9,.72],c:0xe6e3da,age:.05});c.part(id,x,.84,z,{c:GLAZE[k],s,age:.05});c.part("card",x+.18,.84,z+.24,{age:.04});solid(x-.38,x+.38,z-.38,z+.38);c.lamp(x,1.8,z,.5,.5,{c:0xfff3e0,i:.8,down:1});
    }
    c.part("bench-show",-41.4,0,16.9,{yaw:pi/2,size:[2.2,1,1],c:0x1f2022,age:.06});solid(-41.65,-41.15,15.7,18.1);

    // ── 인류민속실: 구역마다 짙은 색 벽, 광나는 바닥, 단이 진 반원 아치와 은행잎 모양 트임
    roomFloor(-44.71,-26.724,-34.56,-4.969);
    ceiling(-44.71,-26.727,-34.56,-4.99,[[-40.4,-9.2,1.0],[-31.0,-9.2,1.0],[-40.4,-17.3,1.0],[-31.0,-17.3,1.0],[-40.4,-25.0,1.0],[-31.0,-25.0,1.0],[-35.3,-31.0,1.0]],0x8f2f22);
    // 들어와서 처음 만나는 남색 구역
    wall(-43.72,-9.0,pi/2,8.0,{front:NAVY,back:NAVY,deep:.99,cases:[{u:0,w:4.5,y:.60,h:2.0,c:0x26337a,set:"home"}]});
    wall(-35.72,-13.05,0,17.98,{front:NAVY,back:WINE,doors:[{kind:"arch",u:.42,w:2.6,h:2.95}],cases:[{u:-5.6,w:4.2,y:.60,h:2.0,c:0x26337a,set:"home"},{u:5.55,w:1.5,y:.95,h:1.5,c:0x26337a,set:"text"}]});
    arches(-35.30,-13.05,0,2.6,2.95,[NAVY,paint(0x31408a)]);
    // 자주색 구역
    wall(-43.72,-17.3,pi/2,6.6,{front:WINE,back:WINE,deep:.99,cases:[{u:0,w:4.5,y:.60,h:2.0,c:0x5a2333,set:"ware"}]});
    wall(-35.72,-20.65,0,17.98,{front:WINE,back:GOLD,doors:[{kind:"leaf",u:.42,w:3.5,h:2.75}],cases:[{u:-5.5,w:4.5,y:.60,h:2.0,c:0x5a2333,set:"text"},{u:5.4,w:3.6,y:.60,h:2.0,c:0x5a2333,set:"home"}]});
    // 노란 구역: 유리장 속 겉옷
    wall(-43.72,-24.9,pi/2,6.6,{front:GOLD,back:GOLD,deep:.99,cases:[{u:0,w:4.5,y:.60,h:2.0,c:0xd9a026,set:"home"}]});
    wall(-35.72,-28.1,0,17.98,{front:GOLD,back:RUST,doors:[{u:.42,w:2.6,h:2.5}],cases:[{u:-5.6,w:1.5,y:.95,h:1.5,c:0xd9a026,set:"ware"},{u:5.4,w:1.5,y:.95,h:1.5,c:0xd9a026,set:"ware"}]});
    // 붉은 구역 끝: 흰 자갈밭 위 돌사람, 대나무 그림 판, 흰 문
    wall(-43.72,-31.8,pi/2,5.5,{front:RUST,back:RUST,deep:.99,cases:[{u:0,w:3.6,y:.60,h:2.0,c:0x7a1f1a,set:"text"}]});
    sheet(17.9,G,RUST,-35.72,G/2,-34.50);for(const [m,z0,z1] of [[NAVY,-13.05,-9.788],[WINE,-20.65,-14.0],[GOLD,-28.1,-21.6],[RUST,-34.56,-29.05]])passage(-26.79,-26.70,z0,z1,m,G);
    passage(-26.79,-26.70,-6.172,-4.99,NAVY,G);
    for(let i=0;i<6;i++){b(.98,2.70,.05,paper,-39.9+i*1.0,1.55,-34.42);c.part("scroll-hang",-39.9+i*1.0,.52,-34.39,{s:1.5,age:.05});}
    for(let i=0;i<6;i++)for(let j=0;j<2;j++)c.part("pebbles",-39.9+i,.02,-33.9+j,{yaw:(i*3+j)%4*pi/2,age:.05});b(6.2,.10,.08,c.surf("granite",{c:0xb3aba0}),-37.4,.05,-32.36);solid(-40.6,-34.3,-34.56,-32.3);
    for(const [x,s] of [[-38.6,1.02],[-36.2,.88]]){c.part("plinth",x,.03,-33.4,{size:[.62,.42,.56],c:0xefeeea,age:.05});c.part("stone-figure",x,.45,-33.4,{s,yaw:(x+37.4)*-.12,age:.18});}
    c.part("door-wood",-29.4,0,-34.50,{c:0xf1f0ec,age:.05});c.part("exit-sign",-29.4,2.4,-34.49,{age:.04});
    // 벽에 비춘 영상(지어낸 물결 그림)과 검은 긴 의자
    const film=plain(0xffffff,tex(384,216,(g,w,h)=>{const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,"#142a3a");s.addColorStop(1,"#1d5160");g.fillStyle=s;g.fillRect(0,0,w,h);for(let i=0;i<14;i++){g.strokeStyle=i%3?"#8fd0c280":"#ffe2a0a0";g.lineWidth=2+i%3;g.beginPath();for(let x=0;x<=w;x+=6)g.lineTo(x,40+i*12+14*Math.sin(x*.03+i*.7));g.stroke();}}));
    panel(3.0,1.69,film,-26.80,1.75,-17.3,{ry:-pi/2});c.part("projector",-30.4,G-.42,-17.3,{yaw:pi/2,size:[1,.42,1],age:.05});
    c.part("bench-show",-29.9,0,-17.3,{yaw:pi/2,size:[2.0,1,1],c:0x1f2022,age:.06});solid(-30.15,-29.65,-18.35,-16.25);c.part("bench-show",-30.6,0,-9.1,{size:[2.0,1,1],c:0x1f2022,age:.06});solid(-31.65,-29.55,-9.35,-8.85);
    // 겉옷 유리장
    function robeCase(x,z,colour,spare){
      c.part("plinth",x,0,z,{size:[2.40,.26,1.20],c:0x33353a,age:.05});c.part("robe",x,.26,z,{c:colour,s:1.02,age:.05});if(spare)c.part("hat-gat",x+.92,.26,z+.40,{age:.05});c.part("card",x-.9,.262,z+.48,{s:1.3,age:.04});
      for(const s of sides){c.part("glass-pane",x,.26,z+s*.585,{size:[2.34,2.10,1],age:.03});c.part("glass-pane",x+s*1.17,.26,z,{yaw:pi/2,size:[1.16,2.10,1],age:.03});}
      c.part("plinth",x,2.36,z,{size:[2.40,.14,1.20],c:0x33353a,age:.05});b(2.1,.01,.9,glowing,x,2.356,z);c.lamp(x,2.35,z,2.1,.9,{c:0xfff1dc,i:1.6,down:1});solid(x-1.25,x+1.25,z-.66,z+.66);
    }
    robeCase(-35.3,-24.0,0x35506f,true);robeCase(-40.4,-25.0,0xe9e6da,false);robeCase(-30.6,-25.0,0x6d2f3a,false);
    spot({id:"sash",x:-35.3,z:-21.9,r:1.45,pick:[-35.3,1.4,-24.0,2.4,2.3,1.2],
      n:L("한복 살펴보기","See the hanbok"),
      d:L("넓은 소매와 가슴에 맨 옷고름이 유리 너머로 보입니다.",
        "Look through the glass for the wide sleeves and the knot of the jacket ribbons.")});

    // ── 휴게실: 창가 소파
    sheet(25.9,H,stoneWall,-.58,H/2,21.735,pi);seams(-13.4,11.8,21.735,-1);
    b(.30,.62,13.69,stoneWall,12.15,.31,14.474);for(let j=0;j<6;j++){panel(2.18,3.0,doorPane,12.28,2.12,8.63+j*2.204,{ry:-pi/2});c.part("win-fix",12.05,.62,8.63+j*2.204,{yaw:-pi/2,size:[2.2,2.95,1],c:0x2f3235,age:.05});}
    b(.30,H-3.57,13.69,stoneWall,12.15,(H+3.57)/2,14.474);c.window(11.98,2.1,14.14,13.0,2.9,{ry:-pi/2,sky:.45});solid(11.719,12.35,7.531,21.339);
    for(const x of [-6.6,.4,7.4])for(const z of [11.2,17.9]){
      for(const s of sides){c.part("sofa-2",x,0,z+s*1.12,{yaw:s>0?pi:0,size:[1.7,1,1],c:0x5d6368,age:.08});solid(x-.9,x+.9,z+s*1.12-.42,z+s*1.12+.42);}
      c.part("table-low",x,0,z,{size:[1.1,.42,.55],c:0x7a5a40,age:.06});solid(x-.56,x+.56,z-.28,z+.28);
    }
    c.part("plant-fig",11.0,0,7.95,{c:0xefece4,s:1.05,age:.05});c.part("plant-palm",10.6,0,20.7,{c:0xefece4,s:.9,age:.05});solid(10.6,11.4,7.5,8.4);solid(9.9,11.3,20.0,21.4);word(L("휴게실","Lounge"),1.1,1,2.55,7.245,0,"light");c.part("water",-12.9,0,21.4,{yaw:pi,c:0xf1f1ee,age:.05});

    // ── 고고역사실(마감은 어림): 회녹색 벽, 가운데 산수 벽 앞의 달항아리, 뒤쪽은 석기와 토기
    roomFloor(-7.21,7.21,-22.14,6.998);
    ceiling(-7.212,7.212,-22.14,6.998,[[0,-1.28,1.25],[0,-14.6,1.05]],0x8a5a2c,3.0);
    // 산줄기와 소나무를 그린 벽 그림(지어낸 그림)
    const mural=tex(1024,448,(g,w,h)=>{
      const sky=g.createLinearGradient(0,0,0,h);
      sky.addColorStop(0,"#c59068");sky.addColorStop(.56,"#f9e9bd");sky.addColorStop(1,"#8ca5a1");
      g.fillStyle=sky;g.fillRect(0,0,w,h);
      halo(g,690,144,151,151,"#ffdf8f",.99);
      g.fillStyle="#ce4e2d";g.beginPath();g.arc(690,144,63,0,tau);g.fill();
      for(let j=0;j<5;j++){
        let v=0;
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<=w;x+=2){
          v=.89*v+(rand()-.5)*9;
          const y=179+j*51+28*Math.sin(.016*x+j*2)+12*Math.sin(.043*x-j)+24*Math.sin(.009*x+j)+v;
          g.lineTo(x,y);
        }
        const grad=g.createLinearGradient(0,100+j*55,0,260+j*45);
        grad.addColorStop(0,["#938471","#526968","#33545a","#223945","#132529"][j]);
        grad.addColorStop(1,j===4?"#13292c":"#bdc9b5");
        g.lineTo(w,h);g.fillStyle=grad;g.fill();
      }
      for(const s of sides)for(let i=0;i<14;i++){
        const x=512+s*(270+rand()*242),y=412+rand()*37,l=45+rand()*124;
        g.fillStyle="#132c2de3";g.fillRect(x,y-l,3,l);
        for(let j=0;j<12;j++){
          const t=l*(.18+j*.069);g.beginPath();g.ellipse(x+(rand()-.5)*26,y-t,l*(.31-t/l*.22),l*.055,.09*s,0,tau);g.fill();
        }
      }
      g.strokeStyle="#172120";
      for(let i=0;i<7;i++){
        const x=316+i*13,y=95+16*Math.sin(i*.58);g.lineWidth=1.6;
        g.beginPath();g.moveTo(x-6,y-3);g.quadraticCurveTo(x-1,y-2,x,y);g.quadraticCurveTo(x+3,y-5,x+7,y-4);g.stroke();
      }
      for(let x=128;x<1024;x+=128){g.fillStyle="#49372922";g.fillRect(x,0,1.5,h);g.fillStyle="#ffffff22";g.fillRect(x+2,0,1,h);}
      grain(g,w,h,18);
    });
    mural.wrapT=mural.wrapS=T.ClampToEdgeWrapping;mural.repeat.set(1,.66);mural.offset.set(0,.20);
    wall(0,-6.86,0,10.4,{front:MOSS,back:MOSS,deep:.34});panel(9.6,2.77,plain(0xffffff,mural),0,1.78,-6.845);for(const y of [.36,3.20])b(9.7,.05,.04,bronze,0,y,-6.84);
    sheet(14.4,G,MOSS,0,G/2,6.985,pi);sheet(14.42,G,MOSS,-7.205,G/2,-4.83,pi/2);sheet(1.1,G,MOSS,-7.205,G/2,6.48,pi/2);sheet(29.1,G,MOSS,7.205,G/2,-7.57,-pi/2);b(.02,G-2.62,3.6,MOSS,-7.20,(G+2.62)/2,4.18);
    for(const s of sides)wall(s*6.22,-14.6,-s*pi/2,14.0,{front:MOSS,back:MOSS,deep:.99,cases:[-4.6,0,4.6].map((u,i)=>({u,w:4.2,y:.60,h:2.0,c:0x4a524c,set:i===1?"ware":"earth"}))});
    wall(0,-21.15,0,14.4,{front:MOSS,back:MOSS,deep:.98,cases:[{u:-3.4,w:4.2,y:.60,h:2.0,c:0x4a524c,set:"earth"},{u:3.4,w:4.2,y:.60,h:2.0,c:0x4a524c,set:"earth"}]});
    c.part("case-free",0,0,-14.6,{size:[1.5,1.95,1.5],c:0x33353a,age:.05});c.part("pot-point",0,.84,-14.6,{s:1.5,age:.05});c.lamp(0,1.86,-14.6,1.2,1.2,{c:0xfff1dc,i:1.2,down:1});solid(-.8,.8,-15.4,-13.8);
    for(const [x,z] of [[-2.9,-10.6],[2.9,-10.6],[-2.9,-18.4],[2.9,-18.4]]){c.part("case-free",x,0,z,{size:[.8,1.85,.8],c:0x33353a,age:.05});c.part(z>-15?"bronze-set":"pot-foot",x,.84,z,{s:z>-15?1.5:1.2,age:.05});c.part("card",x,.84,z+.28,{age:.04});solid(x-.42,x+.42,z-.42,z+.42);c.lamp(x,1.76,z,.6,.6,{c:0xfff1dc,i:.8,down:1});}
    word(L("안내대로","To the lobby"),1.5,-7.19,2.98,4.179,pi/2,"dark");
    printWords();pour();fuse([led,...bulbs]);
    c.host({key:"museum-70",role:"grad",top:"#345b56",x:-2.23,z:1.42,dir:.48,
      name:L("전시 해설사와 대화","Talk to the gallery guide"),
      lines:[L("가운데 달항아리를 돌려 보면 앞뒤에 다른 꽃가지가 숨어 있어요.","Turn the central jar and look for different blossoms on the two sides."),
        L("이 방의 복제 토기는 직접 맞춰 봐도 돼요. 세 조각이면 완성이에요.","Try the replica at this workbench. Fit the three loose pieces to finish it.")]});
    solid(-2.4,-2.06,1.267,1.573);
  }
});
})();
