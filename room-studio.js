/* Arts Research Center, 74. Video Studio 101 and Woosuk Gallery (Room 204, 2F).
   Sources: visualarts.snu.ac.kr/category/board-162-GR-l90aMER5-20240117131537 (Woosuk Gallery, about 280 m2) and its exhibition posts,
   www.snunews.com/news/articleView.html?idxno=33478 (2024 Arts Week), open studio photos of building 74 on the college site.
   Gallery, from the photos: glossy olive grey concrete, plain white walls, an island wall about 0.45 x 6.5 x 3.0 m, a dark exposed
   ceiling with rows of light grey channels carrying staggered 1.2 m LED battens, pipes, trays and cassettes.
   No photo of Studio 101 was found: it uses the finishes of building 74 with ordinary studio equipment (estimate).
   The paper bird, the pictures and the activity are original. Frames retain pose and light only for one visit. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-studio"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1],off={cast:false};
const tr=s=>window.I18N?.lang==="en"?I18N.t(s):s;
const studio=L("1층 영상제작스튜디오","1F Video Studio"),gallery=L("2층 우석갤러리","2F Woosuk Gallery");
const exit=L("출구","Exit"),title=L("관악산을 넘는 종이새","Paper Wings over Gwanak");
const capture=L("한 장 촬영","Capture frame"),pause=L("일시 정지","Pause"),play=L("재생","Play");
const lights=[L("햇살","Sunlight"),L("노을","Sunset"),L("달빛","Moonlight")];
const limit=8,K=.72,SZ=-4.3;// the diorama is built at full size and scaled by K around z = SZ
for(const upper of [false,true]){
  const id=upper?"gw-woosuk":"gw-studio",to=upper?"gw-studio":"gw-woosuk";
  const lift=upper?studio:gallery;
  const main=upper?L("상영대","Screening"):L("촬영대","Camera");
  const left=upper?L("재생 속도","Speed"):L("무대 조명","Stage light");
  const right=upper?L("한 장씩 보기","Step through"):L("편집대","Edit desk");
  const cam=(id,n,yaw=0,pitch=0)=>({id,walk:id,n,yaw,pitch});
  const X=upper?10:7,Z0=upper?-7:-6.2,Z1=upper?7:6.3,H=upper?4.3:4.5;
  Rooms.register(id,{
    n:upper?gallery:studio,icon:"🎞",dong:"74",floor:upper?2:1,first:true,batch:true,
    kits:["in-art-show","indoor-fix","indoor-door","indoor","indoor-small"],
    sub:upper?title:L("종이새를 여러 번 찍고 2층에서 이어 보세요","Capture several frames, then play them upstairs"),
    bounds:{x0:-X,x1:X,z0:Z0,z1:Z1},h:H,bright:upper?1.08:.8,
    spawn:{x:0,z:4.42,cam:0,pitch:-.03},liftSpawn:{x:3.68,z:4.4,cam:.43,pitch:-.02},
    cams:[cam("stage",main,0,-.03),cam("left",left,0,.14),cam("right",right,0,.14),
      cam("lift",lift,pi,-.08),cam("exit",exit,pi,-.08)],
    *build(c){
      const {TH:T,box:B,panel:P,tex,mat:M,spot,solid,visitData:data,part}=c,A=window.ArtRooms(c);
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const black=M(0x1b1d20,.6),white=c.surf("paint",{c:0xeeede9}),led=flat(0xfff3da),amber=flat(0xff9a4a),dim=M(0x3b3f43,.5);
      data.frames??=[];data.light??=0;data.speed??=1;
      const frames=data.frames;
      let seed=7474;
      const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
      const kit={...c,A,flat,black,white,H,X,Z0,Z1,put:(id,x,y,z,o={})=>part(id,x,y,z,{age:.06,...o})};
      A.lift(5.4,Z1,pi,lift,upper?"2F":"1F");solid(4.6,6.2,Z1-.3,Z1);
      kit.put("door-steel-2",0,0,Z1,{yaw:pi,c:upper?0xe9e8e4:0x8f9497});kit.put("exit-sign",0,2.42,Z1,{yaw:pi});solid(-1,1,Z1-.3,Z1);
      for(const x of [0,5.4])spot({id:x?"lift":"exit",n:x?lift:exit,x,z:5.23,r:x?.64:.42,pick:[x,1.15,Z1-.05,1.9,2.3,.28],fn(){
        if(x)IndoorAccess.goFloor(id,to);else Rooms.close();
        return false;
      }});
      if(upper)yield* galleryRoom(kit,rnd);else yield* studioRoom(kit);
      // The diorama keeps its full-size coordinates inside one scaled group
      const G=c.group(0,0,SZ+4.57*K);G.scale.setScalar(K);
      const set=birdStage({...c,add:(m,x,y,z,o)=>c.add(m,x,y,z,{to:G,...o}),box:(w,h,d,m,x,y,z,o)=>B(w,h,d,m,x,y,z,{to:G,...o}),panel:(w,h,m,x,y,z,o)=>P(w,h,m,x,y,z,{to:G,...o}),group:(x,y,z,ry,to)=>c.group(x,y,z,ry,to||G)},{upper,black,white,frame:A.steel,flat,rnd});
      solid(-2.32,2.32,-5.6,-3.38);yield;
      // Frame lamps update on capture, undo or playback advance only.
      B(2.27,.09,.03,black,0,.40,-3.402,off);
      const lamps=[];
      for(let j=0;j<limit;j++){
        const lamp=B(.20,.045,.02,dim,(j-3.5)*.272,.40,-3.385,off);
        lamp.userData.live=true;lamps.push(lamp);
      }
      const displays=[];
      for(const s of sides){
        const x=5*s;
        kit.put("table-print",x,0,-1.95,{size:[1.7,.74,.75]});solid(x-.9,x+.9,-2.35,-1.55);
        B(1.02,.60,.035,black,x,1.24,-2.08);B(.30,.02,.20,black,x,.75,-2.06);B(.06,.24,.03,black,x,.85,-2.10);
        const map=tex(640,368,()=>{});
        P(.98,.563,flat(0xffffff,map),x,1.24,-2.060);
        displays.push(map);
        if(upper)B(.34,.03,.22,black,x,.757,-1.74);else{B(.42,.018,.14,M(0x2a2c2f,.6),x-.06,.752,-1.76);B(.06,.02,.10,M(0x2a2c2f,.6),x+.28,.753,-1.76);kit.put("chair-mesh",x+.1*s,0,-.98,{yaw:pi+.4*s,c:0x2f3236});solid(x-.2,x+.45,-1.3,-.72);}
      }
      let running=true,index=0,phase=0,delay=0;
      const count=()=>frames.length+" / "+limit;
      const speeds=[1,2,4];
      function lampsOnly(){
        lamps.forEach((l,i)=>l.material=upper&&i===index&&frames.length?amber:i<frames.length?led:dim);
      }
      function show(){
        lampsOnly();
        for(const [j,map] of displays.entries()){
          const g=map.image.getContext("2d");
          g.fillStyle="#101214";g.fillRect(0,0,640,368);g.fillStyle="#1b1f23";g.fillRect(0,0,640,74);
          g.textAlign="center";g.font="bold 42px sans-serif";g.fillStyle="#d8dee2";g.fillText(tr(j?right:left),320,52,600);
          g.fillStyle="#ff9a4a";g.font="bold 84px sans-serif";
          const value=j?(upper&&!running&&frames.length?index+1+" / "+frames.length:count()):upper?speeds[data.speed]+" fps":tr(lights[data.light]);
          g.fillText(value,320,212,600);
          for(let i=0;i<limit;i++){
            g.fillStyle=upper&&!running&&i===index&&frames.length?"#ff9a4a":i<frames.length?"#dfe8ec":"#3a4046";
            g.fillRect(34+i*72,282,60,46);
          }
          map.needsUpdate=true;
        }
      }
      function pose(){
        const frame=upper&&frames[index];
        set(frame?frame.phase:phase,frame?frame.light:data.light);
      }
      show();pose();
      c.anim((t,dt)=>{
        if(!running)return;
        if(upper&&frames.length){
          if(frames.length===1)return;
          delay+=dt*speeds[data.speed];
          if(delay<1)return;
          delay-=1;index=(index+1)%frames.length;lampsOnly();
        }else phase=(phase+dt*1.31*(upper?speeds[data.speed]/2:1))%(2*pi);
        pose();
      });
      const stage=spot({id:"stage",x:0,z:.39,r:1.16,n:upper?pause:capture,pick:[0,2.06,-4.47,6.12,4.19,2.37],fn(s){
        if(upper){
          running=!running;s.n=running?pause:play;show();
          return (frames.length?tr(L("내 영상","My sequence")):tr(L("예시 영상","Demo")))+"  /  "+tr(running?play:pause);
        }
        if(frames.length===limit)return L("8장을 채웠어요. 2층에서 보거나 편집대에서 마지막 장을 지우세요.","Eight frames ready. Play upstairs or undo at the edit desk.");
        frames.push({phase,light:data.light});show();
        return count()+"   "+tr(frames.length===1?L("날개가 움직일 때 한 번 더 찍어 보세요","Capture another wing position"):
          L("2층 우석갤러리에서 상영 중","Now showing at Woosuk Gallery on 2F"));
      }});
      spot({id:"left",x:-5,z:.12,r:.88,n:upper?L("재생 속도 바꾸기","Change speed"):L("조명 바꾸기","Change light"),
        pick:[-5,.95,-2,1.8,1.6,.9],fn(){
          if(upper)data.speed=(data.speed+1)%speeds.length;
          else data.light=(data.light+1)%lights.length;
          show();pose();
          return upper?speeds[data.speed]+" fps":tr(lights[data.light]);
        }});
      spot({id:"right",x:5,z:.12,r:.88,n:upper?L("다음 장 보기","Next frame"):L("마지막 장 지우기","Undo last frame"),
        pick:[5,.95,-2,1.8,1.6,.9],fn(){
          if(!frames.length)return L("1층에서 종이새를 찍어 보세요.","Capture the paper bird on 1F.");
          if(!upper){frames.pop();show();return tr(L("한 장 지웠어요","Last frame removed"))+"  "+count();}
          running=false;stage.n=play;index=(index+1)%frames.length;delay=0;show();pose();
          return (index+1)+" / "+frames.length+"  "+tr(lights[frames[index].light]);
        }});
      c.host({key:id,x:-3.65,z:1.42,dir:.72,top:upper?"#88513a":"#42688b",role:upper?"prof":"student",
        name:upper?L("전시 해설 듣기","Ask the curator"):L("촬영법 듣기","Ask about filming"),
        lines:upper?[L("촬영한 순서대로 이 무대에서 다시 움직여요.","The installation repeats the poses in the order you captured them."),
          L("오른쪽에서 한 장씩 보고 가운데에서 다시 재생해요.","Step through frames on the right. Resume at the centre.")]:
          [L("종이새를 눌러 다가간 뒤 원하는 순간마다 한 장씩 찍어요.","Tap the bird to approach, then capture each pose you like."),
           L("왼쪽에서 빛을 바꾸면 다음 장부터 새 빛이 담겨요.","The light on the left changes only future frames.")]});
      solid(-3.87,-3.43,1.2,1.64);
      yield* A.done();
    }
  });
}

// A three-dimensional paper diorama. Each stored phase reconstructs the
// exact folds and wing angles without copying pixels from the WebGL buffer.
function birdStage(c,{upper,black,white,frame,flat,rnd}){
  const {TH:T,box:B,panel:P,mat:M}=c;
  const sky=flat(0xffffff),sun=flat(0xffffff),hills=[0,1,2].map(()=>flat(0xffffff));
  const tones=[[0xb3e0e8,0xff9250,0x7cabb4,0x467888,0x1e4953],
    [0xffcb88,0xff6651,0xcf7764,0x874658,0x482c47],
    [0x182949,0xffecbb,0x344772,0x23355b,0x10182f]];
  B(6.26,.74,2.42,upper?white:black,0,.37,-4.57);
  B(6.34,.05,2.45,upper?white:black,0,.752,-4.57);
  B(6.23,3.01,.12,black,0,2.25,-5.68);
  P(6.05,2.85,sky,0,2.247,-5.611);
  const disc=c.add(new T.Mesh(new T.CircleGeometry(.476,40),sun),1.65,2.98,-5.56,off);
  for(let i=0;i<3;i++){
    const path=new T.Shape();path.moveTo(-3,.794);
    for(let j=0;j<=86;j++){
      const x=j/86*6-3;
      path.lineTo(x,1.56-.267*i+.193*Math.sin(x*2.21+i*2.6)+.098*Math.sin(x*5.1)+rnd()*.116);
    }
    path.lineTo(3,.794);path.closePath();
    c.add(new T.Mesh(new T.ShapeGeometry(path),hills[i]),0,0,-5.43+i*.35,off);
  }
  for(const s of sides)B(.06,3.0,.20,frame,s*3.09,2.25,-5.60,off);
  // Origami crane. Long neck to the right, tail to the left. Separate
  // creased wings hinge on the spine rather than scaling a planar silhouette.
  const bird=c.group(0,2.14,-4.02,-.45);bird.userData.live=true;
  const paper=M(0xfff7d8,.8,{side:T.DoubleSide,emissive:0x483d28});
  const vermilion=M(0xeb5234,.61,{side:T.DoubleSide,emissive:0x661908});
  function fold(to,m,faces){
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(faces.flat(2),3));geo.computeVertexNormals();
    return c.add(new T.Mesh(geo,m),0,0,0,{to});
  }
  const head=[.58,.51,0],throat=[.56,.406,0],tail=[-.99,.29,0],top=[0,.2,0],belly=[0,-.19,0];
  const wings=[];
  for(const s of sides){
    const front=[.29,.03,.088*s],back=[-.36,0,.073*s],neck=[.18,-.114,.033*s];
    fold(bird,paper,[[front,top,back],[back,belly,front],[back,tail,belly],[tail,back,top],
      [front,neck,head],[front,head,top],[neck,throat,head],[belly,neck,front]]);
    const w=c.group(0,.026,.056*s,0,bird);wings.push(w);
    const tip=[-.23,0,1.04*s],ridge=[-.067,.112,.46*s],a=[.268,0,0],b=[-.34,0,0];
    const cut=[a,b,ridge].map(p=>p.map((v,i)=>tip[i]+.26*(v-tip[i])));
    fold(w,paper,[[a,ridge,cut[2]],[a,cut[2],cut[0]],[b,cut[1],cut[2]],[b,cut[2],ridge],[b,ridge,a]]);
    fold(w,vermilion,[[cut[0],cut[2],tip],[cut[1],tip,cut[2]]]);
  }
  fold(bird,vermilion,[[head,throat,[.78,.366,0]]]);
  const shade=flat(0xffffff,c.tex(96,96,g=>{
    const grad=g.createRadialGradient(48,48,0,48,48,48);
    grad.addColorStop(0,"#24182185");grad.addColorStop(1,"#24182100");g.fillStyle=grad;g.fillRect(0,0,96,96);
  }));
  shade.transparent=true;shade.depthWrite=false;
  const shadow=P(1.47,.78,shade,0,.784,-4.02,{rx:-pi/2});
  let last=-1;
  return (phase,light)=>{
    if(light!==last){
      last=light;const palette=tones[light];
      sky.color.setHex(palette[0]);sun.color.setHex(palette[1]);disc.position.y=light===1?2.13:2.985;
      hills.forEach((m,i)=>m.color.setHex(palette[i+2]));
    }
    const beat=Math.sin(phase*2);
    bird.position.x=shadow.position.x=.62*Math.sin(phase);
    bird.position.y=2.083+.159*Math.cos(phase*2);
    bird.rotation.z=.083*Math.cos(phase*2+.31);
    bird.rotation.y=-.63+.23*Math.cos(phase);
    wings[0].rotation.x=.22+.79*beat;wings[1].rotation.x=-wings[0].rotation.x;
  };
}

// Studio 101: green cove, black drapes, pipe grid with fresnels, softboxes and a camera (estimated layout).
function* studioRoom(c){
  const {TH:T,A,box:B,cyl:C,surf,solid,put,H,X,Z0,Z1,black,white,mat:M}=c,cz=(Z0+Z1)/2,D=Z1-Z0;
  A.quads([[-X,X,Z0,Z1]],surf("conc",{c:0x615d57}),{floor:true});
  const wall=surf("paint",{c:0xe7e6e1}),top=surf("paint",{c:0x55514a}),pipe=M(0x9ba0a3,.4,{metalness:.5}),tape=M(0xe8b23a,.7);
  B(2*X+.4,H,.2,wall,0,H/2,Z0-.1);B(2*X+.4,H,.2,wall,0,H/2,Z1+.1);for(const s of sides)B(.2,H,D,wall,s*(X+.1),H/2,cz);B(2*X+.4,.12,D+.4,top,0,H+.06,cz,off);
  // Chroma cove: floor, 0.9 m radius, wall up to 3.6 m
  const P=[],F=[],W=4.1,pts=[[-2.7,.006],[Z0+1.05,.006]];for(let i=1;i<=10;i++){const a=i/10*pi/2;pts.push([Z0+1.05-.9*Math.sin(a),.006+.9-.9*Math.cos(a)]);}pts.push([Z0+.15,3.6]);
  pts.forEach(([z,y],i)=>{P.push(-W,y,z,W,y,z);if(i)F.push(2*i-2,2*i-1,2*i+1,2*i-2,2*i+1,2*i);});
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setIndex(F);g.computeVertexNormals();const gm=surf("paint",{c:0x2fa24a});gm.side=T.DoubleSide;const cove=new T.Mesh(g,gm);cove.receiveShadow=!c.low;c.scene.add(cove);
  // Black drapes on tracks at both sides
  const V=[],I=[],n=c.low?60:120;for(const s of sides){const b=V.length/3;for(let i=0;i<=n;i++){const u=i/n,z=Z0+.3+u*5.6,x=s*(X-.24+.085*Math.sin(u*n*.86)+.03*Math.sin(u*31));V.push(x,.03,z,x,3.7,z);if(i){const q=b+2*i;I.push(q-2,q-1,q+1,q-2,q+1,q);}}B(.04,.05,5.8,pipe,s*(X-.24),3.74,Z0+3.1,off);solid(s*(X-.42),s*X,Z0,Z0+6.1);}
  const dg=new T.BufferGeometry();dg.setAttribute("position",new T.Float32BufferAttribute(V,3));dg.setIndex(I);dg.computeVertexNormals();const dm=surf("fabric",{c:0x1a1b1e});dm.side=T.DoubleSide;const drape=new T.Mesh(dg,dm);drape.castShadow=drape.receiveShadow=!c.low;c.scene.add(drape);yield;
  // Pipe grid, exposed services, LED lines
  const y=3.72,xs=[-6,-3.6,-1.2,1.2,3.6,6],zs=[-5.0,-3.6,-2.2,-.8,.6];
  for(const z of zs)C(.024,.024,12.6,pipe,0,y,z,{rz:pi/2,seg:10,cast:false});for(const x of xs){C(.024,.024,6.4,pipe,x,y+.05,-2.2,{rx:pi/2,seg:10,cast:false});for(const z of [-5,-.8])C(.006,.006,H-y,pipe,x,(H+y)/2,z,{seg:6,cast:false});}
  for(const [x,z] of [[-3.6,-2.2],[-1.2,-2.2],[1.2,-2.2],[3.6,-2.2],[-2.4,-.8],[0,-.8],[2.4,-.8],[-4.8,-3.6],[4.8,-3.6]]){put("light-fresnel",x,y-.02,z,{yaw:Math.atan2(-x*.8,SZ-z-.6)});c.lamp(x*.96,y-.42,z-.12,.2,.2,{c:0xffe9c8,i:5,down:1});}
  for(const x of [-3.4,3.4])for(let i=0;i<4;i++){const z=1.5+i*1.24;put("light-line",x,H-.55,z,{yaw:pi/2,size:[1.2,1,1],c:0xffffff});c.lamp(x,H-.62,z,.06,1.2,{c:0xffffff,i:4,down:1});for(const k of [-.45,.45])put("light-wire",x,H-.55,z+k,{size:[1,.55,1]});}
  put("cable-tray",-1.5,H-.35,3.0,{size:[10,1,1]});put("duct-round",1.0,H-.32,1.6,{size:[11,1.5,1.5],c:0xc3c8ca});put("ac-cassette",0,H-.6,3.9);B(.86,.26,.86,white,0,H-.44,3.9,off);yield;
  // Softboxes, camera, tape marks, cases, chairs
  for(const s of sides){put("light-softbox",s*2.95,0,-1.7,{yaw:s*2.55});c.window(s*(2.95+.45*Math.sin(2.55)),1.81,-1.7+.45*Math.cos(2.55),.86,.86,{ry:s*2.55,sky:2});solid(s*2.95-.36,s*2.95+.36,-2.05,-1.35);}
  put("camera-tripod",-1.35,0,-1.25,{yaw:pi+.42});solid(-1.75,-.95,-1.62,-.88);
  for(const [w,d,x,z] of [[5.2,.05,0,-2.95],[.05,2.3,-2.6,-4.1],[.05,2.3,2.6,-4.1],[.5,.05,0,.62],[.05,.3,0,.75]])B(w,.002,d,tape,x,.0075,z,off);
  for(const [x,y,z,r,k] of [[-5.9,0,2.2,pi/2,0x26282b],[-5.9,.62,2.2,pi/2+.04,0x26282b],[-5.9,0,3.2,pi/2,0x5b6b78],[6.0,0,1.6,-pi/2,0x26282b],[6.0,0,2.6,-pi/2,0x26282b]])put("case-road",x,y,z,{yaw:r,c:k});solid(-6.3,-5.5,1.75,3.65);solid(5.6,6.4,1.15,3.05);
  const cord=new T.TorusGeometry(.19,.011,6,26);for(let i=0;i<4;i++)c.add(new T.Mesh(cord,black),6.0,.635+i*.021,1.6,{rx:pi/2,cast:false});
  put("chair-fold",-6.2,0,4.6,{yaw:pi/2,c:0x232527});put("chair-fold",-6.2,0,5.2,{yaw:pi/2-.1,c:0x232527});solid(-6.5,-5.9,4.3,5.5);put("extinguisher",1.55,0,Z1-.22,{yaw:pi});
  A.sign([{t:"101",s:1.1},{t:L("영상제작스튜디오","Video Studio"),s:.8}],-1.75,1.75,Z1-.012,.62,.34,{ry:pi,bg:"#e9c21f",fg:"#2a211a"});
}

// Woosuk Gallery: about 20 x 14 m, island wall behind the stage, second wall by the entrance.
function* galleryRoom(c,rnd){
  const {A,box:B,cyl:C,surf,solid,put,H,X,Z0,Z1,black,mat:M}=c;
  const wall=surf("paint",{c:0xecebe7}),top=surf("paint",{c:0x5b554d}),grey=M(0xb7b8b4,.5),joint=M(0x4b473e,.9),track=M(0x9da0a0,.45);
  A.quads([[-X,X,Z0,Z1]],surf("conc",{c:0x5c574b,r:-.22,n:.4}),{floor:true});for(const x of [-6.6,-3.3,0,3.3,6.6])B(.007,.002,14,joint,x,.001,0,off);for(const z of [-3.5,0,3.5])B(20,.002,.007,joint,0,.001,z,off);
  B(2*X+.4,3.9,.2,wall,0,1.95,Z0-.1);B(2*X+.4,3.9,.2,wall,0,1.95,Z1+.1);for(const s of sides)B(.2,3.9,14,wall,s*(X+.1),1.95,0);
  B(2*X+.4,.12,14.4,top,0,H+.06,0,off);B(2*X+.4,.4,.2,top,0,H-.2,Z0-.1,off);B(2*X+.4,.4,.2,top,0,H-.2,Z1+.1,off);for(const s of sides){B(.2,.4,14,top,s*(X+.1),H-.2,0,off);for(const z of [-2.3,2.4])B(.4,.42,.4,top,s*(X-.2),H-.2,z,off);}
  B(20,.40,.32,top,0,H-.2,-2.3,off);B(20,.40,.32,top,0,H-.2,2.4,off);// beams
  // Island wall and the entrance wall with a black framed opening
  B(6.5,3,.45,wall,0,1.5,-5.36);solid(-3.25,3.25,-5.6,-5.12);
  const z=3.05;for(const [a,b] of [[-X,-7.35],[-6.15,-3.7]]){B(b-a,3,.20,wall,(a+b)/2,1.5,z);c.partition(a,b,z-.1,z+.1);}B(1.2,.68,.20,wall,-6.75,2.66,z);for(const s of sides)B(.05,2.32,.24,black,-6.75+s*.6,1.16,z);B(1.25,.05,.24,black,-6.75,2.32,z);put("exit-sign",-6.75,2.52,z-.1,{yaw:pi});yield;
  // Seven channel rows with staggered battens
  for(let r=0;r<7;r++){const z=-6+2*r;B(19.4,.06,.07,grey,0,3.56,z,off);for(let i=0;i<9;i++)C(.006,.006,H-3.59,grey,-9.4+2.35*i,(H+3.59)/2,z,{seg:6,cast:false});
    for(let i=0;i<5;i++){const x=-8+4*i+(r%2?1.15:-.65);if(Math.abs(x)>9.2)continue;put("light-line",x,3.53,z,{size:[1.2,1,1],c:0xffffff});}A.strip(0,3.46,z,18,.06,3,{c:0xfffaf2,i:1.3,down:1});
    if(r%3===1)for(let i=0;i<4;i++){put("track-spot",-6.4+4.3*i,3.53,z,{yaw:r===1?pi:0,c:0xb7b8b4});c.lamp(-6.4+4.3*i,3.37,z+(r===1?-.1:.1),.08,.08,{c:0xffefd6,i:9,down:1});}}
  for(const s of sides){B(.035,.03,12.6,track,s*8.3,3.42,0,off);for(let i=0;i<6;i++){C(.005,.005,H-3.43,grey,s*8.3,(H+3.43)/2,-5.6+2.24*i,{seg:6,cast:false});put("track-spot",s*8.3,3.405,-5.2+2.1*i,{yaw:s*pi/2,c:0xb7b8b4});c.lamp(s*8.4,3.24,-5.2+2.1*i,.08,.08,{c:0xffefd6,i:9,down:1});}}
  B(5.6,.03,.035,track,0,3.42,-2.6,off);for(let i=0;i<4;i++){put("track-spot",-2.1+1.4*i,3.405,-2.6,{yaw:pi,c:0xb7b8b4});c.lamp(-2.1+1.4*i,3.24,-2.7,.08,.08,{c:0xffefd6,i:9,down:1});}
  put("cable-tray",0,H-.28,-4.7,{size:[19.2,1,1]});put("cable-tray",3.6,H-.36,.6,{yaw:pi/2,size:[13.4,1,1]});for(const [z,d,k] of [[-3.7,.9,0xb9bab5],[-3.45,.55,0xb9bab5],[1.2,.7,0xb9bab5],[4.9,1.7,0xc3c8ca]])put("duct-round",0,H-.42,z,{size:[19.4,d,d],c:k});
  for(const [x,z] of [[-6,-1],[1.4,-.9],[6.6,-1],[-2.2,4.4],[7.4,4.6]]){put("ac-cassette",x,H-.42,z);B(.86,.30,.86,grey,x,H-.25,z,off);}yield;
  // Pictures on the side walls and the entrance wall: original geometric landscapes
  const pal=[["#e8dcc4","#c9543a","#27404a","#7fa39c"],["#dfe4e2","#30485e","#d9a441","#8a9a8c"],["#efe6da","#5a4a3c","#a8452f","#c9b391"],["#dbe3e8","#1f3345","#6e93a8","#e0a35a"]];
  const G2=window.ArtRooms(c);// pictures get their own sheet
  const art=(k)=>(g,u,v,w,h)=>{const q=pal[k%4],m=k*1.7;g.fillStyle=q[0];g.fillRect(u,v,w,h);g.fillStyle=q[2];g.beginPath();g.arc(u+w*(.3+.4*((k*.37)%1)),v+h*.30,w*.15,0,2*pi);g.fill();
    for(let j=0;j<5;j++){g.fillStyle=q[(j+k)%3+1];g.globalAlpha=.86;g.beginPath();g.moveTo(u,v+h);g.lineTo(u,v+h*(.52+.09*j+.05*Math.sin(m+j)));for(let i=1;i<=6;i++)g.lineTo(u+w*i/6,v+h*(.50+.09*j+.09*Math.sin(m+j*1.3+i*1.9)));g.lineTo(u+w,v+h);g.fill();}g.globalAlpha=1;};
  const frame=M(0x2b2a28,.5),hang=(k,x,y,z,w,h,ry)=>{const s=Math.round(Math.sin(ry)),q=Math.round(Math.cos(ry));B(s?.035:w+.05,h+.05,s?w+.05:.035,k%3?frame:wall,x+s*.018,y,z+q*.018);G2.sign([],x+s*.037,y,z+q*.037,w,h,{ry,draw:art(k)});A.sign([{t:"74 - "+(k+1)}],x+s*.012+q*(w/2+.18),y-h/2+.10,z+q*.012-s*(w/2+.18),.12,.07,{ry,bg:"#fbfbf8",fg:"#4a4a46",scale:1.4});};
  [[-X,1.55,-4.7,1.5,1.05,pi/2],[-X,1.55,-2.2,.85,1.15,pi/2],[-X,1.55,.4,1.9,1.2,pi/2],[X,1.55,-4.6,.9,1.2,-pi/2],[X,1.55,-2.4,1.7,1.1,-pi/2],[X,1.55,.6,1.0,1.0,-pi/2],[-5.0,1.55,z-.10,1.5,1.0,pi],[-8.7,1.55,z-.10,1.0,1.3,pi]].forEach((a,k)=>hang(k,...a));yield;yield* G2.done();
  A.sign([{t:gallery,s:.8,b:600,c:"#5b5b56"},{t:title,s:1.3},{t:L("종이새 한 마리를 여덟 번 접어 산을 넘긴다","One paper bird crosses the ridge in eight frames"),s:.62,b:500,c:"#5b5b56"}],3.05,1.62,Z1-.012,2.6,.72,{ry:pi,bg:"#ecebe7",fg:"#1f1f1c",scale:1.2});
  // Plinths with folded paper studies, a low plinth, a bench
  const pl=surf("paint",{c:0xf3f2ee}),paper=M(0xfaf6ea,.8);const stand=(x,z,w,h,d)=>{B(w,h-.012,d,pl,x,.012+(h-.012)/2,z);B(w-.03,.012,d-.03,black,x,.006,z,off);solid(x-w/2,x+w/2,z-d/2,z+d/2);};
  for(const [x,z,w,h] of [[-7.4,-3.6,.3,.9],[-7.4,-.9,.4,1],[7.4,-3.5,.4,1],[7.6,-1.1,.3,.9]]){stand(x,z,w,h,w);C(0,.10+.03*rnd(),.17,paper,x,h+.085,z,{seg:3,ry:rnd()*3});C(0,.06,.12,paper,x+.05,h+.06,z+.07,{seg:4,ry:rnd()*3});}
  stand(7.3,2.9,1.8,.75,.6);for(let i=0;i<5;i++)C(0,.07+.02*(i%3),.10+.03*i,paper,6.6+.34*i,.75+(.10+.03*i)/2,2.9+.06*(i%2),{seg:3+i%2,ry:i});
  stand(0,1.75,1.8,.42,.45);put("extinguisher",-1.55,0,Z1-.22,{yaw:pi});
}
})();
