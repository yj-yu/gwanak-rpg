/* 80동 구 동물병원. 병원 공식 응급의료센터 위치 안내와 사진 01, 02, 05~07을 참고.
   현관 폭은 외벽과 같다. 안쪽 방의 치수와 가구 간격은 추정, 이동장 속 고양이는 게임 소품이다. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-vmth"])return;
const {L}=PlayKit,pi=Math.PI,Q=pi/2;
const lobby=L("동물병원 1층","Veterinary Hospital 1F"),emergency=L("응급의료센터","Emergency Center");
const waiting=L("대기실","Waiting room"),desk=L("접수대","Reception"),carrier=L("이동장","Pet carrier"),exit=L("출구","Exit");
// Local +Z faces the courtyard. Left from the double doors is the old hospital.
const H=8.56,ceil=2.88,wall=-3.5,back=-4.95,door=4.5,side=-11.9,pane=2.65;
Rooms.register("gw-vmth",{
  dong:"80",floor:1,n:lobby,icon:"🐾",first:true,batch:true,h:H,bake:{env:[-5.5,1.48,-1.7]},far:32,bg:0xd2e0df,
  sub:L("왼쪽 유리문 안 대기실에서 작은 손님을 찾아보세요.","Go left through the glass doors and find the little visitor."),
  bounds:{x0:side,x1:3.5,z0:back,z1:door},spawn:{x:.72,z:2.87,cam:.85,pitch:.035},
  cams:[
    {id:"hall",n:lobby,pos:[1.96,1.61,3.44],look:[-3.35,1.78,-.58]},
    {id:"wait",n:waiting,pos:[-4.13,1.58,-2.64],look:[-9.27,1.22,.23]},
    {id:"bell",n:desk,walk:"bell",yaw:Q,pitch:.21},
    {id:"cat",n:carrier,walk:"cat",yaw:0,pitch:.59},
    {id:"exit",n:exit,walk:"exit",yaw:pi,pitch:.03}
  ],build
});

function* build(c){
  const {TH:T,box:B,panel:P,cyl:C,mat:M,tex,solid,partition,spot}=c;
  const oak=c.surf("wood-panel",{c:0xc8945d,tint:1}),tile=c.surf("porcelain",{c:0xe7dfcd,s:.68}),
    ceiling=c.surf("ceil-tile",{c:0xfff6e9}),paint=c.surf("paint",{c:0xefe9dd}),brick=c.surf("brick",{c:0x904e37}),
    silver=M(0x959fa0,.33,{metalness:.48}),enamel=M(0xf1eee6,.42),frame=M(0x313c43,.43),
    trim=M(0x753b25,.42),glass=M(0x678b92,.17,{metalness:.24}),milk=M(0xd2dedb,.28),
    navy=c.surf("fabric",{c:0x334368,tint:1}),jade=M(0x367e77,.6),ink=M(0x111d28,.43),
    glow=M(0xfff9ee,.32,{emissive:0xfff1d7,emissiveIntensity:1.65});
  const art=map=>new T.MeshBasicMaterial({map,toneMapped:false});
  const sign=(word,w,h,x,y,z,ry,bg,fg="#fcfbec")=>{
    const map=tex(512,Math.round(512*h/w),(g,a,b)=>{
      g.fillStyle=bg;g.fillRect(0,0,a,b);
      g.font="700 "+b*.61+'px "Malgun Gothic",sans-serif';g.textAlign="center";g.textBaseline="middle";
      g.fillStyle=fg;g.fillText(word,a*.5,b*.53,a*.88);
    });
    P(w,h,art(map),x,y,z,{ry});
  };
  function deck(x0,x1,z0,z1,h){
    const w=x1-x0,d=z1-z0,x=x0+w/2,z=z0+d/2;
    c.floor(P(w,d,tile,x,0,z,{rx:-Q})).name="floor";
    P(w,d,ceiling,x,h,z,{rx:Q});
  }
  deck(wall,3.5,back,door,H);
  deck(side,wall,back,pane,ceil);
  partition(side,wall,pane,door);
  // Entrance, clerestory and the glazed link. Model the mullions once in the room batch.
  const sky=art(tex(512,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,"#83b2d7");grad.addColorStop(.68,"#e2ebef");grad.addColorStop(1,"#afc6b8");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    g.fillStyle="#7b9486";g.beginPath();g.moveTo(0,h);
    for(let i=0;i<=w;i+=3)g.lineTo(i,176+9*Math.sin(i*.03)+7*Math.cos(i*.061)+3*Math.cos(i*.71));
    g.lineTo(w,h);g.fill();g.fillStyle="#b2b7af";g.fillRect(0,222,w,34);
    for(let j=0;j<2;j++){
      const x=j?w-134:0;
      g.fillStyle="#a77d66";g.fillRect(x,85,134,148);
      for(let i=0;i<4;i++)for(let k=0;k<4;k++){
        g.fillStyle="#718996";g.fillRect(x+9+i*31,95+k*36,20,22);
        g.fillStyle="#cecdcb";g.fillRect(x+8+i*31,117+k*36,22,2);
      }
    }
  }));
  P(7,H,sky,0,H/2,door,{ry:pi});
  c.window(0,4.26,door-.05,6.88,8.32,{ry:pi,sky:.75});
  for(const y of [2.46,4.42,6.4])B(7,.066,.115,frame,0,y,door-.05);
  for(let i=0;i<=6;i++){
    const lo=i>1&&i<5?2.46:0;
    B(.062,H-lo,.115,frame,i*7/6-3.5,(lo+H)/2,door-.05);
  }
  for(const x of [-1.65,-.94,0,.94,1.65])B(.062,2.46,.09,enamel,x,1.23,door-.11);
  for(const y of [.07,.95,1.06,2.38])B(3.3,.044,.05,milk,0,y,door-.12);
  B(3.6,.21,.24,silver,0,2.47,door-.11);
  B(2.68,.013,1.3,frame,0,.008,door-.71);
  sign(exit,1.05,.27,0,2.49,door-.24,pi,"#126d57");
  spot({id:"exit",x:0,z:door-.64,r:.51,n:L("밖으로 나가기","Go outside"),pick:[0,1.24,door,2.04,2.5,.38],
    fn(){Rooms.close();return false;}});
  // Atrium. The back and right sides suggest the enclosed connection, with no false through doors.
  B(.1,H-ceil,door-back,brick,wall-.05,(H+ceil)/2,(door+back)*.5);
  B(7,H,.12,paint,0,H/2,back-.06);
  B(.12,H,door-back,glass,3.56,H/2,(door+back)*.5);
  for(let i=0;i<8;i++)B(.1,H,.055,silver,3.46,H/2,back+(door-back)*i/7);
  for(let i=0;i<4;i++)B(.12,.065,door-back,silver,3.46,.08+i*2.12,(back+door)*.5);
  c.window(3.4,4.1,-.1,8.9,7.7,{ry:-Q,sky:.37});
  B(6.98,2.85,.13,oak,0,1.425,back+.055);
  for(const y of [3.6,6.52])for(const x of [-2.1,0,2.1]){
    B(1.82,1.76,.19,silver,x,y+.62,back+.08);
    B(1.72,1.65,.035,glass,x,y+.62,back+.186);
    B(.055,1.66,.03,frame,x,y+.62,back+.22);
  }
  sign(lobby,3.1,.43,0,1.8,back+.133,0,"#f5ead7","#284559");
  B(7,.11,.11,trim,0,2.74,back+.15);
  yield;
  // Open sliding entrance. Leave the entire 2.20 m between the two leaves clear.
  const lo=-1.85,hi=.35,mid=(lo+hi)/2;
  const etched=art(tex(128,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,"#afc9cc"],[.23,"#e6eae5"],[.57,"#cadbd8"],[1,"#9bb4b7"]])grad.addColorStop(p,col);
    g.fillStyle=grad;g.fillRect(0,0,w,h);g.fillStyle="#839d9e";
    for(const y of [111,115,140,144])g.fillRect(0,y,w,2);
    g.fillStyle="#f4f5e8";g.fillRect(56,122,16,10);g.fillRect(61,119,6,16);
  }));
  for(const [a,b] of [[back,lo],[hi,pane]]){
    partition(wall-.08,wall+.08,a,b);
    const w=(b-a)/2;
    for(let i=0;i<2;i++){
      const z=a+(i+.5)*w;
      B(.12,2.35,w,milk,wall,1.175,z);
      for(const s of [-1,1])P(w-.025,2.25,etched,wall+s*.062,1.18,z,{ry:s*Q});
    }
    for(let i=0;i<3;i++)B(.16,2.42,.054,silver,wall,1.21,a+i*w);
    for(const y of [.05,2.32])B(.16,.068,b-a,silver,wall,y,(a+b)/2);
  }
  B(.16,.53,pane-back,enamel,wall,2.615,(pane+back)/2);
  B(.23,.49,4.55,trim,wall,2.6,mid);
  sign(emergency,4.52,.45,wall+.12,2.6,mid,Q,"#8e2332");
  B(.16,ceil,door-pane,brick,wall-.08,ceil/2,(door+pane)/2);
  // Waiting area with timber walls, glazed partition and recessed lights.
  const span=wall-side,cx=(wall+side)/2;
  B(span,ceil,.1,oak,cx,ceil/2,back-.05);
  B(.12,ceil,pane-back,oak,side-.06,ceil/2,(back+pane)/2);
  for(let i=0;i<7;i++){
    P(span/7,2.36,etched,wall-(i+.5)*span/7,1.18,pane,{ry:pi});
    B(.033,2.39,.096,silver,wall-(i+1)*span/7,1.195,pane-.03);
  }
  for(const y of [.048,2.38])B(span,.075,.13,silver,cx,y,pane-.05);
  B(span,.48,.11,oak,cx,2.64,pane-.05);
  for(const [y,h] of [[.06,.12],[1.89,.035],[2.74,.16]]){
    B(span,h,.048,trim,cx,y,back+.022);
    B(.048,h,pane-back,trim,side+.022,y,(back+pane)/2);
  }
  for(const z of [-2.62,1.22])B(5.1,.12,.12,trim,-7.35,ceil-.05,z);
  for(const x of [-9.84,-4.86])B(.12,.12,3.76,trim,x,ceil-.05,mid+.05);
  function strip(x,z,w,d,h=ceil){
    B(w+.052,.04,d+.052,enamel,x,h-.02,z);
    B(w,.022,d,glow,x,h-.05,z,{cast:false});
    c.lamp(x,h-.064,z,w,d,{c:0xfff8e9,i:1.3});
  }
  for(const x of [-10.64,-8.38,-6.38,-4.26])for(const z of [-3.76,-1.79,.33,1.96])strip(x,z,1.04,.27);
  for(const x of [-2,2])for(const z of [-3.4,.25,3])strip(x,z,1.46,.44,H);
  for(const x of [-7.35,-10.64]){
    B(.79,.055,.79,enamel,x,ceil-.03,mid);
    B(.65,.03,.65,frame,x,ceil-.07,mid);
    for(let i=-4;i<=4;i++)B(.65,.032,.031,silver,x,ceil-.087,mid+i*.067);
  }
  yield;
  // Only the front counter has a lime mosaic. The small service bell changes
  // inside this visit only. It never contacts anyone or modifies the save.
  const deskX=-10.67,deskZ=-.86;
  B(1.21,.86,4.51,oak,deskX-.54,.43,deskZ);
  B(1.29,.082,4.64,enamel,deskX-.55,.901,deskZ);
  B(.13,1.95,4.33,oak,side+.1,1.08,deskZ);
  B(.88,.34,4.69,oak,deskX-.4,2.43,deskZ);
  B(.08,.25,4.54,ink,deskX+.05,2.44,deskZ);
  sign(desk,2.05,.24,deskX+.1,2.44,deskZ,Q,"#122638");
  P(4.31,.59,art(tex(128,32,(g,w,h)=>{
    for(let i=0;i<w;i+=2)for(let j=0;j<h;j+=2){
      g.fillStyle=["#afc741","#bbcf51","#c6dc6b","#aabd40"][(i*79+j*217+(i*j*17))>>3&3];
      g.fillRect(i,j,2,2);
    }
  })),deskX+.068,.52,deskZ,{ry:Q});
  for(const z of [deskZ-2.22,deskZ+2.22])B(.145,2.28,.14,silver,deskX,1.14,z);
  for(const z of [-2.16,-.2]){
    B(.28,.026,.4,ink,deskX-.46,.96,z);B(.065,.3,.067,frame,deskX-.46,1.09,z);
    B(.074,.37,.61,ink,deskX-.46,1.32,z);
    B(.04,.1,.27,frame,deskX-.414,1.32,z);
  }
  solid(side,deskX+.12,deskZ-2.34,deskZ+2.34);
  B(.49,.74,1.43,oak,deskX-.49,.37,-3.94);
  solid(side,deskX-.19,back,-3.17);
  // A simple paw mark on the queue screen.
  B(.17,.94,1.54,ink,side+.21,1.62,-3.96);
  B(.04,.83,1.42,jade,side+.31,1.62,-3.96);
  function paw(x,y,z,s,m){
    C(.16*s,.16*s,.02,m,x,y-.06*s,z,{rz:Q});
    for(let i=0;i<4;i++)C(.061*s,.061*s,.02,m,x,y+((i===1||i===2) ? .17 : .06)*s,z+(i-1.5)*s*.13,{rz:Q});
  }
  paw(side+.35,1.62,-3.96,1.1,milk);
  const bx=deskX-.06,bz=.64;
  C(.104,.118,.047,frame,bx,.965,bz);
  C(.051,.089,.055,silver,bx,1.014,bz);
  const plunger=C(.024,.018,.055,trim,bx,1.069,bz);plunger.userData.live=true;
  spot({id:"bell",x:-9.85,z:bz,r:.84,n:L("접수 벨 누르기","Ring the bell"),pick:[bx,1.02,bz,.41,.25,.4],
    fn(){
      const down=plunger.position.y>1.05;
      plunger.position.y=down?1.047:1.069;
      return down?L("딩! 대기실에서 누가 작은 소리로 대답했다.","Ding! A tiny voice answers from the waiting room."):
        L("야옹. 이번엔 벨보다 먼저 울렸다.","Meow. That was faster than the bell.");
    }});
  yield;
  // Low, round-ended island bench. Straight cushions meet the curved ends
  // below the top surface to avoid coplanar faces.
  const seatX=-7.27,seatZ=-.65;
  B(2,.18,1.05,frame,seatX,.13,seatZ);
  B(2,.28,1.24,navy,seatX,.29,seatZ);
  B(2,.29,.23,navy,seatX,.566,seatZ);
  for(const s of [-1,1]){
    C(.53,.52,.18,frame,seatX+s,.13,seatZ);
    C(.614,.614,.276,navy,seatX+s,.29,seatZ,{seg:24});
    C(.115,.115,.282,navy,seatX+s,.566,seatZ);
  }
  for(const s of [-.34,.34])B(.013,.275,1.243,ink,seatX+s,.29,seatZ);
  solid(seatX-1.62,seatX+1.62,seatZ-.62,seatZ+.62);
  // Back seats and a small pet carrier. Only the head moves on interaction.
  const catX=-7.1,catZ=back+.38;
  for(let i=-2;i<=2;i++){
    const x=catX+i*.704;
    B(.69,.11,.59,jade,x,.389,catZ);
    B(.69,.48,.083,jade,x,.68,back+.12);
    for(const z of [back+.18,back+.6])B(.039,.34,.043,silver,x-.275,.17,z);
  }
  B(3.58,.068,.061,silver,catX,.329,back+.668);
  solid(catX-1.79,catX+1.79,back,back+.71);
  const cz=catZ+.066;
  B(.59,.124,.45,jade,catX,.504,cz);
  B(.56,.06,.436,enamel,catX,.914,cz);
  B(.46,.347,.047,ink,catX,.727,cz-.17);
  for(const s of [-1,1]){
    B(.077,.345,.431,enamel,catX+s*.243,.725,cz);
    B(.022,.073,.04,frame,catX+s*.084,.965,cz);
    for(let i=-2;i<=2;i++)B(.028,.10,.022,frame,catX+s*.277,.803,cz+i*.06);
  }
  B(.19,.029,.04,frame,catX,1,cz);
  for(const s of [-1,1])for(const i of [1,2])B(.011,.309,.019,silver,catX+s*(.127+i*.035),.722,cz+.212);
  // A pair of striped paws at the lip.
  const coat=M(0xc57537,.81),pink=M(0xc56e60,.7);
  const ball=new T.SphereGeometry(1,12,8);
  function oval(x,y,z,w,h,d,m,to){
    const o=c.add(new T.Mesh(ball,m),x,y,z,{to});
    o.scale.set(w,h,d);
  }
  for(const s of [-1,1])oval(catX+s*.066,.576,cz+.205,.043,.035,.058,enamel);
  const kitten=c.group(catX,.702,cz+.141);kitten.name="visitor";kitten.userData.live=true;
  oval(0,0,0,.12,.099,.098,coat,kitten);
  oval(0,-.03,.073,.081,.049,.029,enamel,kitten);
  oval(0,-.012,.104,.016,.009,.008,pink,kitten);
  for(const s of [-1,1]){
    oval(.05*s,.013,.088,.015,.019,.009,ink,kitten);
    oval(.05*s-.004,.019,.097,.004,.005,.003,enamel,kitten);
    C(.002,.051,.107,coat,.077*s,.088,-.01,{to:kitten,rz:-.19*s,seg:5});
    C(.002,.032,.063,pink,.078*s,.088,.018,{to:kitten,rz:-.19*s,seg:5});
  }
  for(let i=-1;i<=1;i++)oval(i*.028,.073,.052,.008,.023,.019,trim,kitten);
  spot({id:"cat",x:catX,z:-2.86,r:.84,n:L("고양이와 눈 맞추기","Say hello to the cat"),pick:[catX,.71,cz,.63,.57,.54],
    fn(){
      const peek=kitten.rotation.z===0;
      kitten.rotation.z=peek ? .32 : 0;
      kitten.rotation.x=peek?-.29:0;
      kitten.position.z=cz+(peek ? .254 : .141);
      return peek?L("호두가 고개를 갸웃한다.","Walnut tilts a tiny head."):
        L("호두가 이동장에 쏙 들어갔다.","Walnut ducks back into the carrier.");
    }});
}
})();
