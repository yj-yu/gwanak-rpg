/* Kyujanggak, 103. B1 visitor route after the institute's gallery plan
   (home/images/map01.png). The small central book installation and the
   illustrations are original. No manuscript scans or archival facsimiles. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||!window.PlayKit||Rooms.defs["gw-kyujanggak"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
// The plan is schematic. Preserve its proportions and the central projection
// room, leaving space between cases. The entrance hall is outside the loop.
// Match the 60/74 degree indoor lens. Leave room on the right for
// landscape touch controls, then recompute only if this view is open.
function lens(){
  const w=window.innerWidth||1280,h=window.innerHeight||720,a=w/h;
  const widePad=h<=470&&w>=520&&(w<=880||window.matchMedia?.("(pointer:coarse)").matches);
  return {half:a*Math.tan((a<.8?37:30)*pi/180),offset:widePad?.101:0};
}
function bookEye(){
  const {half,offset}=lens();
  const d=Math.min(3.55,Math.max(offset?1.482:1.192,(1.001+offset)/half));
  return [offset,1.22+.88*d,-2.2+.475*d];
}
function landscapeEye(){
  const {half}=lens(),d=Math.min(9.45,Math.max(4.64,3.98/half));
  return [0,2.12+.024*d,-6.43+d];
}
function reframe(){
  for(const id of ["book","art"]){
    if(document.querySelector('#rmCams button[data-cam="'+id+'"][aria-pressed="true"]'))Rooms.setCam(id);
  }
}
const bounds={x0:-26.5,x1:10.9,z0:-13.1,z1:10.3};
Rooms.register("gw-kyujanggak",{
  dong:"103",batch:true,first:true,icon:"📜",
  n:L("규장각 지하 1층 전시실","Kyujanggak B1 Gallery"),
  sub:L("안내대 앞에서 오른쪽으로 돌면 전시가 시작돼요","Turn right at the desk to start the exhibition"),
  bounds,h:4.7,spawn:{x:-24.42,z:-10.16,cam:-pi/2-.064,pitch:-.054},
  cams:[
    {id:"book",n:L("그림책","Folio"),viewSpot:()=>"folio",get pos(){return bookEye();},get look(){return [lens().offset,1.22,-2.2];}},
    {id:"art",n:L("산수 병풍","Landscape"),viewSpot:()=>"screen",get pos(){return landscapeEye();},look:[0,2.12,-6.43]},
    {id:"gallery",n:L("전시실 전경","Overview"),pos:[8.55,2.97,6.22],look:[-3.44,1.57,-1.7]},
    {id:"turn",n:L("책장 넘기기","Turn page"),use:"folio"},
    {id:"read",n:L("책상으로 걷기","Walk to the desk"),walk:"folio",yaw:0,pitch:.189,focus:{x:0,y:1.23,z:-2.2,within:3.16}},
    {id:"stamp",n:L("도장 찍는 곳","Stamp desk"),walk:"seal",yaw:0,pitch:.251,focus:{x:1.1,y:1.11,z:-2.2,within:2.8}},
    {id:"entrance",n:L("출구로 걷기","Walk to the exit"),walk:"exit",yaw:pi/2}
  ],
  onOpen(){window.addEventListener("resize",reframe);},
  onClose(){window.removeEventListener("resize",reframe);},
  build(c){
    const {TH:T,scene,mat,tex,box:B,cyl:C,panel:P,solid,spot}=c;
    const en=window.I18N?.lang==="en";
    const basic=(map,color=0xffffff)=>new T.MeshBasicMaterial({map,color,toneMapped:false});
    const beam=(w,h,d,m,x,y,z,ry=0)=>B(w,h,d,m,x,y,z,{cast:false,ry});
    const circle=(g,x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();};
    const sequence=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
    const random=sequence(103);
    const dark=mat(0x271d18,.6),bronze=mat(0xb48647,.34,{metalness:.32}),
      gold=mat(0xe3b460,.42),red=mat(0x8d3324),green=mat(0x296258),indigo=mat(0x283843),
      tea=mat(0xc89742),ivory=mat(0xf0dcb0),paper=mat(0xffeac1),ink=mat(0x171a1c);
    const grain=tex(512,128,(g,w,h)=>{
      g.fillStyle="#ac6c45";g.fillRect(0,0,w,h);
      for(let k=0;k<950;k++){
        const y=random()*h,x=random()*w-95;
        g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+40,y-4*random(),x+72,y+3*random(),x+164,y);
        g.strokeStyle=k%2?"#38130f2e":"#ffcf863d";g.lineWidth=.1+random();g.stroke();
      }
    });
    const timber=mat(0xeaceb2,.59,{map:grain}),walnut=mat(0x977463,.52,{map:grain});
    const no={cast:false},cloth=[tea,green,indigo,red];
    const ivoryStone=mat(0xddcdbb,.49),putty=mat(0x988d7e,.68),base=mat(0x544d47),
      oak=mat(0xffedc0,.51,{map:grain}),plaster=mat(0xe0d6cc),nickel=mat(0x999999,.32,{metalness:.5});
    // Stone tiles in the foyer and the circulation loop. Baked pools of
    // warm light and contact shadows avoid a light per case.
    const pools=[],edges=[];
    const granite=tex(256,256,(g,w,h)=>{
      g.fillStyle="#adabaa";g.fillRect(0,0,w,h);
      for(let i=0;i<18500;i++){
        g.fillStyle=i%4?"#2a282738":"#fffefe55";g.fillRect(w*random(),h*random(),random()*2.8,1+random()*1.7);
      }
      for(let j=0;j<2;j++){
        g.fillStyle="#3331378f";g.fillRect(j*128,0,1.3,h);g.fillRect(0,j*128,w,1.3);
        g.fillStyle="#fff9ed77";g.fillRect(j*128+1.5,0,1.2,h);g.fillRect(0,j*128+1.5,w,1.2);
      }
    },4,4);
    const terra=mat(0xffffff,.25,{map:granite});
    const guideLamp=mat(0xfff6de,.46,{emissive:0xffdeb0,emissiveIntensity:1.5});
    const glass=mat(0xa8d9ea,.22,{transparent:true,opacity:.095,depthWrite:false});
    const lamp=(x,z,y=4.665)=>{
      C(.145,.145,.045,nickel,x,y,z,{...no,seg:12});
      C(.118,.118,.012,guideLamp,x,y-.024,z,{...no,seg:12});pools.push([x,z]);
    };
    for(const x of [-24.82,-22.06,-18.02,-13.65,-9.65,-5.65,-1.65,2.35,6.89]){
      for(const z of [-10.27,-4.48,-1.22,2.04,7.31]){
        if(x<-20&&z>-7||x>-15&&x<4.1&&z>-6.7&&z<4.42)continue;
        lamp(x,z);
      }
    }
    function wall(x0,x1,z0,z1,m=plaster){
      const x=(x1+x0)*.5,z=(z1+z0)*.5,w=x1-x0,d=z1-z0;
      beam(w,4.7,d,m,x,2.35,z);beam(w+.021,.108,d+.021,base,x,.054,z);
      c.partition(x0,x1,z0,z1);edges.push([x0,x1,z0,z1]);
    }
    // Central block, with a separate opening for the book installation.
    wall(-14.85,-4.09,-6.75,4.41);
    wall(-4.09,4,-6.75,-6.53);wall(-4.09,4,4.19,4.41);
    wall(-26.5,-20.7,-6.97,10.3,terra);
    wall(-20.81,-20.58,-8.51,-6.97,terra);
    wall(-20.81,-20.58,-13.1,-11.81,terra);
    wall(-14.85,-14.66,-9.04,-6.75);
    // The short returns framing the first pair of wall cases.
    for(const z of [-5.54,3.27]){
      wall(-20.7,-19.18,z-.13,z+.13);wall(-16.61,-14.85,z-.13,z+.13);
    }
    const cap=(x,z,w,turn=0)=>{
      const group=c.group(x,0,z,turn);
      const rail=(l,h,d,m,u,y)=>B(l,h,d,m,u,y,0,{to:group,cast:false});
      rail(w+.4,1.68,.34,ivoryStone,0,3.86);
      rail(w+.37,.335,.65,oak,0,3.06);rail(w,.034,.62,oak,0,2.877);
      for(const s of sides){
        rail(.19,2.93,.55,oak,(w+.19)*.5*s,1.465);
        B(.22,.024,.115,guideLamp,w*.31*s,2.853,0,{to:group,cast:false});
      }
    };
    cap(-17.755,-6.80,5.43);cap(-14.82,-10.98,3.83,pi/2);cap(3.91,-1.17,5.62,pi/2);
    for(const [a,b] of [[-6.53,-4.01],[1.65,4.19]])wall(3.76,4.04,a,b);
    // Cabinetry and desk dimensions are estimates based on the published plan.

    // Build original, abstract display boards instead of copying collection images.
    const boards=["#704538","#28404a","#67503f","#3a524e"].map((col,k)=>basic(tex(384,256,(g,w,h)=>{
      const f=g.createRadialGradient(196,136,22,189,72,228);
      f.addColorStop(0,"#fffbee");f.addColorStop(.64,"#ece6d6");f.addColorStop(1,"#887e6b");
      g.fillStyle=f;g.fillRect(0,0,w,h);
      g.fillStyle=col;g.fillRect(16,35,352,29);
      g.fillStyle="#fff7e7";g.font="18px serif";g.fillText("0"+(k+1),27,55);
      g.font="11px serif";g.fillText("K Y U J A N G G A K",239,54);
      g.fillStyle=k%2?"#d7c5a2":"#b5a384";g.fillRect(22,72,123,147);
      g.strokeStyle=col;g.lineWidth=1.3;
      for(let i=0;i<28;i++){
        g.beginPath();for(let j=0;j<118;j+=2)g.lineTo(24+j,87+i*4.32+7*Math.sin(.107*j+i*.8)+random()*3.6);
        g.stroke();
      }
      g.fillStyle=col;
      for(let j=0;j<25;j++)g.fillRect(159,78+j*5.51,139+54*random(),1.37);
      g.fillStyle="#d7c3a0";g.fillRect(250,151,108,63);
      for(let i=0;i<130;i++)circle(g,256+random()*93,156+random()*52,1+3*random(),col+"86");
    })));
    function casework(x,z,a,w,k){
      const obj=c.group(x,0,z,a),o={to:obj,cast:false};
      const b=(W,H,D,m,X,Y,Z,rx=0)=>B(W,H,D,m,X,Y,Z,{...o,rx});
      b(w,4.67,.048,putty,0,2.34,.034);
      b(w,.73,.91,putty,0,.417,.46);b(w,.119,.848,base,0,.06,.434);
      b(w,.067,.97,walnut,0,.79,.485);b(w,.029,.866,ivory,0,.862,.477,.084);
      b(w,1.86,.86,putty,0,3.755,.43);b(w-.04,.062,.85,base,0,2.82,.428);
      b(w-.43,.04,.112,guideLamp,0,2.776,.58);
      for(const s of sides){
        b(.123,2.08,.926,ivoryStone,(w-.127)*.5*s,1.816,.469);
        b(.033,1.93,.055,nickel,(w-.293)*.5*s,1.805,.89);
        b(.01,.579,.018,base,w*.17*s,.421,.917);b(.013,1.82,.014,base,w*.17*s,3.76,.86);
      }
      b(w,.012,.015,base,0,3.27,.863);
      P(w-.28,1.91,boards[k%4],0,1.866,.069,o);
      P(w-.281,1.96,glass,0,1.811,.902,o);
      for(let j=-1;j<=1;j++){
        const u=w*.272*j;
        if((j+k)%2){
          b(.62,.079,.402,cloth[(k+j+4)%4],u,.935,.46,.091);
          b(.493,.014,.331,ivory,u,.989,.46,.091);
          b(.114,.014,.224,tea,u+.143,1.003,.459,.091);
        }else{
          b(.792,.072,.499,walnut,u,.943,.429,.092);
          for(const s of sides){
            B(.374,.062,.447,paper,u+.19*s,1.015,.429,{...o,rx:.106,rz:s*.094});
            for(let r=0;r<3;r++)B(.009,.011,.257,putty,u+(.12+.042*r)*s,1.044+.004*r,.432,{...o,rx:.106});
          }
        }
        b(.264,.08,.117,plaster,u,.882,.781,.34);
      }
      const dx=Math.sin(a),dz=Math.cos(a),cx=x+.481*dx,cz=z+.481*dz;
      const r=(w*Math.abs(dz)+.97*Math.abs(dx))*.5,t=(w*Math.abs(dx)+.97*Math.abs(dz))*.5;
      c.partition(cx-r,cx+r,cz-t,cz+t);edges.push([cx-r,cx+r,cz-t,cz+t]);
      pools.push([x+dx*1.49,z+dz*1.49]);
    }
    let n=0;
    for(const x of [-10.81,-4.72,1.95,7.76])casework(x,-13.1,0,4.82,n++);
    for(const x of [-17.57,-11.35,-5.05,1.32,7.68])casework(x,10.3,pi,5.11,n++);
    for(const z of [-6.96,-.31,6.09])casework(10.9,z,-pi/2,5.69,n++);
    for(const x of [-20.7,-14.85])casework(x,-1.13,x<-16?pi/2:-pi/2,5.38,n++);
    for(const x of [-11.02,-7])casework(x,-6.75,pi,3.88,n++);
    for(const x of [-2.13,1.94])casework(x,4.19,pi,3.87,n++);
    for(const z of [-2.98,.69])casework(-4.09,z,pi/2,3.49,n++);

    const info=(label,bg="#233835")=>basic(tex(512,128,(g,w,h)=>{
      g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle="#f7edda";g.font="bold 58px sans-serif";
      g.textAlign="center";g.fillText(label,w/2,84,453);
    }));
    // Double glass doors stand open along the two sides of the vestibule.
    for(const x of [-20.68,-26.46]){
      const front=x<-21?-1:1;
      for(const s of sides){
        const z=-10.16+1.61*s;
        beam(.19,2.86,.112,nickel,x,1.43,z);beam(.22,.196,1.62,nickel,x,2.89,z-.8*s);
        const xo=x-front*.642;
        beam(1.26,2.602,.049,glass,xo,1.374,z-s*.058);beam(.051,2.67,.073,nickel,x-front*1.256,1.351,z-s*.058);
        for(const h of [.095,2.679])beam(1.266,.088,.081,nickel,xo,h,z-s*.058);
        beam(.044,.75,.042,nickel,x-front*1.063,1.163,z-s*.155);
        solid(xo-.636,xo+.636,z-.13,z+.13);
      }
      beam(.21,1.82,3.31,terra,x,3.79,-10.16);
    }
    P(6.119,4.686,terra,-23.49,2.35,-13.06);
    P(6.066,4.686,terra,-26.486,2.35,-10.033,{ry:pi/2});
    P(2.22,.555,info(L("규장각 전시실","Kyujanggak Gallery"),"#40362c"),-20.802,3.359,-10.16,{ry:-pi/2});
    P(1.25,.307,info(L("전시실  →","Gallery  →")),-14.91,.968,-7.88,{ry:-pi/2});
    beam(2.81,.014,3.21,base,-22.111,.012,-10.16);
    // Keep the info desk at the near end of the return aisle.
    beam(.686,.932,2.32,walnut,-16.52,.472,-11.861);
    beam(.817,.066,2.46,timber,-16.52,.966,-11.861);
    beam(.028,.017,2.297,bronze,-16.872,.842,-11.861);
    beam(.132,.301,.187,ink,-16.29,1.12,-12.159);
    beam(.063,.388,.59,ink,-16.26,1.32,-12.159);
    beam(.051,.23,.746,base,-16.716,1.11,-11.277);
    P(.714,.179,info(L("안내","Information"),"#443023"),-16.744,1.11,-11.277,{ry:-pi/2});
    solid(-16.931,-16.11,-13.10,-10.62);
    solid(-15.87,-15.35,-11.51,-10.98);edges.push([-16.92,-16.14,-13,-10.62]);
    // Glass transom and doors back to the B1 foyer. The view through
    // the doors ends here. Return to campus with the ordinary exit action.
    const pattern=sequence(131);
    const daylight=basic(tex(128,256,(g,w,h)=>{
      const f=g.createLinearGradient(0,0,60,h);
      f.addColorStop(0,"#7693a1");f.addColorStop(.33,"#d4e0dd");f.addColorStop(.65,"#647e75");f.addColorStop(1,"#314348");
      g.fillStyle=f;g.fillRect(0,0,w,h);
      for(let j=0;j<19;j++){
        g.fillStyle=j%3?"#d4f2ff30":"#fffce932";g.fillRect(128*pattern(),0,pattern()*7,h);
      }
      g.fillStyle="#bfcecb96";g.fillRect(0,135,w,6);
    }));
    for(const s of sides){
      const z=-10.16+.774*s;
      P(1.504,2.656,daylight,-26.403,1.373,z,{ry:pi/2});
      beam(.088,2.744,.061,nickel,-26.362,1.382,-10.16+.043*s);
      beam(.05,.644,.05,nickel,-26.257,1.244,-10.16+.191*s);
      for(const y of [.13,2.483])beam(.062,.099,1.54,nickel,-26.35,y,z);
    }
    // Glazed screen on the foyer side. Ten folded leaves share one original
    // drawing in ochre and black. No external photos or scans are fetched.
    const scroll=basic(tex(768,256,(g,w,h)=>{
      const f=g.createLinearGradient(0,0,0,h);
      f.addColorStop(0,"#af874b");f.addColorStop(.3,"#ebc685");f.addColorStop(1,"#b1864d");
      g.fillStyle=f;g.fillRect(0,0,w,h);
      for(let k=0;k<6;k++){
        const line=x=>36+k*33+Math.sin(.043*x+k)*15+Math.cos(x*.012+k*.4)*21+Math.sin(.122*x)*4;
        g.fillStyle="#453a24"+["26","37","35","42","67","78"][k];g.beginPath();g.moveTo(0,h);
        for(let x=0;x<=w;x++)g.lineTo(x,line(x)+6*pattern());g.lineTo(w,h);g.fill();
        for(let j=0;j<117;j++){
          const x=w*pattern(),y=line(x)+13*pattern(),r=2.1+2*pattern();
          circle(g,x,y,r,"#36280d8a");g.fillStyle="#312714a6";g.fillRect(x-1,y,1.5,r+3);
        }
      }
      for(let k=0;k<32;k++){
        const x=pattern()*w,y=129+81*pattern();
        g.fillStyle="#e7cb90";g.fillRect(x-10,y,21,9);
        g.fillStyle="#453720";g.fillRect(x-13,y-3,28,4);g.fillRect(x-5,y-6,11,3);g.fillRect(x-2,y+3,4,6);
      }
    }));
    beam(4.43,3.04,.119,oak,-23.44,1.535,-12.941);
    for(let j=0;j<10;j++){
      const part=new T.PlaneGeometry(.431,2.07),uv=part.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setX(k,(j+uv.getX(k))/10);
      c.add(new T.Mesh(part,scroll),-23.44+.421*(j-4.5),1.718,-12.818,{ry:j%2?-.215:.215,cast:false});
    }
    for(const y of [.6,2.84])beam(4.274,.136,.168,ivory,-23.44,y,-12.787);
    P(4.36,2.93,glass,-23.44,1.54,-12.672);
    for(const x of [-25.63,-24.17,-22.71,-21.25])beam(.033,2.966,.048,bronze,x,1.543,-12.649);
    solid(-25.71,-21.17,-13.1,-12.62);
    // A small planter on the recessed side of the entrance, clear of the door.
    const plant=(x,z,h)=>{
      C(.23,.176,.55,plaster,x,.283,z,{seg:10});
      C(.219,.219,.03,base,x,.567,z,{seg:10});
      C(.035,.044,h,walnut,x,.57+h/2,z,{seg:7});
      for(let k=0;k<18;k++){
        const a=k*2.4,l=.179+.015*(k%5),y=.58+h*(.36+.69*k/18);
        const m=new T.Mesh(leaf,k%4?jade:lime);
        m.scale.set(.071,.174,.104);m.rotation.set(.984,a,0,"YXZ");
        c.add(m,x+l*Math.sin(a),y,z+l*Math.cos(a),no);
      }
      solid(x-.23,x+.23,z-.23,z+.23);
    };
    const leaf=new T.IcosahedronGeometry(1),jade=mat(0x345736),lime=mat(0x728649);
    plant(-21.357,-7.763,1.46);plant(-22.135,-7.698,.892);
    // Warm stone panels and thin shadow lines surround the information counter.
    for(let k=0;k<6;k++){
      beam(.025,4.61,.016,putty,-14.856,2.322,-6.829-.421*k);
      beam(.018,4.66,.026,putty,-16.045-.882*k,2.331,-13.072);
    }
    for(const h of [1.291,2.574,3.871]){
      beam(.03,.015,2.113,putty,-14.856,h,-7.882);
      beam(5.658,.019,.029,putty,-17.858,h,-13.074);
    }
    beam(5.722,.093,.065,base,-17.812,.058,-13.047);
    beam(1.428,.715,.414,timber,-17.719,.358,-12.781);
    for(const s of sides){
      beam(.684,.665,.018,oak,-17.72+s*.356,.362,-12.562);
      beam(.017,.137,.04,nickel,-17.72+s*.05,.438,-12.533);
    }
    bundle(-17.73,.728,-12.723,2,.07);
    beam(.494,.692,.056,timber,-17.72,1.574,-13.012);
    P(.416,.613,boards[2],-17.72,1.574,-12.973);
    P(.866,1.254,boards[3],-14.877,1.911,-7.824,{ry:-pi/2});
    beam(1.06,1.577,.054,oak,-13.834,1.631,-6.773);
    P(.968,1.47,boards[1],-13.834,1.631,-6.802,{ry:pi});
    // A narrow kickboard and slatted relief mark the long gallery wall.
    beam(18.78,.24,.194,walnut,-5.46,2.99,4.445);
    for(let i=0;i<37;i++)beam(.052,2.73,.064,oak,-14.16+i*.086,1.516,4.45);
    P(2.64,.66,info(L("그림책  →","Folio  →"),"#523728"),-8.2,1.67,4.432);
    for(let i=0;i<37;i++)beam(.052,2.73,.064,oak,.03+i*.086,1.516,4.45);

    const tiles=tex(c.low?1024:1536,c.low?640:960,(g,w,h)=>{
      g.scale(w/37.4,h/23.4);g.translate(26.5,13.1);
      g.fillStyle="#887464";g.fillRect(-26.5,-13.1,37.4,23.4);
      for(let i=-26.5;i<10.9;i+=.76)for(let j=-13.1;j<10.3;j+=.76){
        g.fillStyle="hsl("+(31+random()*4)+",39%,"+(68+random()*9)+"%)";
        g.fillRect(i,j,.738,.738);
        for(let k=0;k<12;k++){
          g.fillStyle=k%2?"#f3c59130":"#362a180b";g.fillRect(i+.64*random(),j+random()*.704,.092,.04);
        }
      }
      for(const [x,z] of pools){
        const f=g.createRadialGradient(x,z,.07,x,z,2.6);
        f.addColorStop(0,"#ffffefc4");f.addColorStop(.23,"#fffadf58");f.addColorStop(1,"#fff1bb00");
        g.fillStyle=f;g.fillRect(x-2.6,z-2.6,5.2,5.2);
      }
      for(const [x,b,z,d] of edges){
        g.fillStyle="#32170016";
        for(let k=1;k<7;k++)g.fillRect(x-k*.071,z-k*.071,b-x+k*.142,d-z+k*.142);
      }
    });
    c.shell({floor:mat(0xffffff,.38,{map:tiles}),wall:ivoryStone,ceil:plaster,
      amb:1.58,sky:0xfff7e8,ground:0xffebcc,lights:[]});
    P(5.74,6.05,terra,-23.63,.008,-10.052,{rx:-pi/2});
    // Put the carpet and painted beams only in the reading alcove.

    const floor=tex(c.low?640:1024,c.low?640:1024,(g,w,h)=>{
      g.scale(w/14,h/14);g.translate(7,7);
      g.fillStyle="#291710";g.fillRect(-7,-7,14,14);
      for(let k=-28;k<28;k++)for(let j=-4;j<=3;j++){
        const x=k*.25,z=j*2+(k%3)*.47;
        g.fillStyle="hsl("+(23+random()*7)+",39%,"+(37+random()*11)+"%)";g.fillRect(x,z,.245,1.99);
        for(let n=0;n<10;n++){g.fillStyle="#3a180f22";g.fillRect(x+.241*random(),z,.007,.65+random());}
      }
      const pool=(x,z,a,b,col)=>{
        g.save();g.translate(x,z);g.scale(a,b);
        const f=g.createRadialGradient(0,0,.15,0,0,1);f.addColorStop(0,col);f.addColorStop(1,"transparent");
        g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
      };
      g.fillStyle="#4d3230";g.fillRect(-1.12,-3.26,2.24,10.26);
      for(let j=0;j<17000;j++){
        g.fillStyle=j%2?"#ce9a6530":"#25110946";
        g.fillRect(random()*2.2-1.1,-3.24+10.24*random(),.021,.035);
      }
      for(const s of sides){
        for(const x of [.95,1.04]){g.fillStyle="#be935b";g.fillRect(x*s,-3.24,.018,10.24);}
        for(let k=0;k<34;k++){
          g.save();g.translate(.82*s,-3.1+k*.303);g.rotate(pi/4);
          g.lineWidth=.018;g.strokeStyle="#b49460";g.strokeRect(-.049,-.049,.098,.098);g.restore();
        }
        for(const z of [-2.53,2.53]){
          g.save();g.transform(-s,.26,0,1,7*s,z-1.18);
          const ray=g.createLinearGradient(0,0,5,0);
          ray.addColorStop(0,"#ffe8b091");ray.addColorStop(1,"#ffe8b000");g.fillStyle=ray;
          for(let i=0;i<6;i++)for(let j=0;j<6;j++)g.fillRect(.84*i,j*.397,.776,.348);
          g.restore();
        }
        for(const z of [-4.6,2.54]){
          pool(3.35*s,z,1.13,.96,"#130801ef");
          pool(2.26*s,z,1.96,2.4,"#ffc46555");
          pool(6.92*s,z,1.67,2.9,"#180a03fa");
        }
        pool(4.91*s,0,1.34,2.8,"#140703ef");
      }
      pool(0,-6.51,6.6,1.84,"#1c0e06e3");pool(0,-2.2,2.72,1.45,"#110802ef");
      pool(0,7.32,8.9,1.25,"#190801dc");
      for(const s of sides)for(const f of sides)pool(s*1.27,-2.2+f*.52,.28,.25,"#130602ff");
    });
    // Polychrome ceiling coffers. A single repeating rosette sits inside each beam square.
    const coffers=tex(256,256,(g,w,h)=>{
      g.translate(128,128);g.fillStyle="#173937";g.fillRect(-128,-128,w,h);
      for(const [r,col] of [[115,"#d9a64f"],[103,"#6eb4a5"],[89,"#993d2e"]]){
        g.strokeStyle=col;g.lineWidth=5;g.strokeRect(-r,-r,r*2,r*2);
      }
      for(let k=0;k<8;k++){
        g.rotate(pi/4);g.beginPath();g.ellipse(0,43,18,32,0,0,2*pi);
        g.fillStyle=k%2?"#59a699":"#d2ae68";g.fill();g.lineWidth=3;g.strokeStyle="#152f37";g.stroke();
        circle(g,0,59,7,"#893a2c");
      }
      circle(g,0,0,26,"#ffcb74");circle(g,0,0,19,"#a64b3a");circle(g,0,0,9,"#efe1c4");
    },7,9);
    P(7.86,10.56,mat(0xffffff,.54,{map:floor}),0,.012,-1.13,{rx:-pi/2});
    P(7.86,10.56,mat(0xffffff,.74,{map:coffers}),0,4.662,-1.13,{rx:pi/2});
    const bays=[-4.76,2.59];
    for(const z of bays){
      beam(7.84,.26,.385,red,0,4.441,z);
      beam(7.84,.11,.436,green,0,4.262,z);
      beam(7.84,.031,.442,gold,0,4.203,z);
    }
    const side=new T.DirectionalLight(0xfff0dc,1.01);side.position.set(-6,7,3);scene.add(side);
    const wash=new T.DirectionalLight(0xfff7e5,.89);wash.position.set(2,3,-4);scene.add(wash);
    const key=new T.PointLight(0xffdb9e,7.8,6,2);key.position.set(0,3.41,-1.48);scene.add(key);
    const hanji=tex(128,256,(g,w,h)=>{
      const f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,"#e59647");f.addColorStop(.48,"#fffcef");f.addColorStop(1,"#efa449");
      g.fillStyle=f;g.fillRect(0,0,w,h);for(let i=0;i<34;i++){g.fillStyle="#90522743";g.fillRect(0,i*7.6,w,1.4);}
      for(let i=0;i<6;i++){g.fillStyle="#b15c2348";g.fillRect(i*w/6,0,1,h);}
    });
    const lit=basic(hanji);
    for(const s of sides){
      const x=s*2.773;
      beam(.48,.38,10.49,green,x,4.44,-1.18);
      beam(.38,.07,10.49,red,x,4.23,-1.18);
      for(const z of bays){
        const stone=mat(0x71675a);
        C(.339,.399,.225,stone,x,.115,z);
        C(.262,.289,.152,bronze,x,.287,z);
        C(.188,.233,3.96,red,x,2.31,z,{seg:18});
        for(const h of [.42,3.72,4.05])C(.247,.241,.044,bronze,x,h,z);
        for(let i=0;i<4;i++)beam(.55+.3*i,.128,.55+.18*i,[green,red,green,walnut][i],x,4.09+i*.13,z);
        solid(x-.39,x+.39,z-.39,z+.39);
        const a=1.921*s;
        C(.014,.014,1.26,dark,a,3.98,z);
        C(.231,.231,.58,lit,a,3.17,z,{seg:12,cast:false});
        for(const f of sides){
          C(.219,.219,.06,dark,a,3.17+.303*f,z,{seg:12,cast:false});
          C(.144,.144,.07,bronze,a,3.17+.354*f,z,{seg:12,cast:false});
        }
        C(.013,.045,.186,red,a,2.691,z);
      }
    }
    function bundle(x,y,z,count,ry){
      const pivot=c.group(x,y,z,ry);
      for(let j=0;j<count;j++){
        const a=j*.077,off=(random()-.5)*.025;
        B(.47,.076,.327,cloth[(random()*4)|0],off,a+.038,0,{to:pivot,cast:false});
        B(.455,.053,.321,ivory,off,a+.037,.007,{to:pivot,cast:false});
        B(.074,.048,.009,paper,off+.139,a+.043,.176,{to:pivot,cast:false});
      }
    }
    // Original ink-and-mineral landscape. Draw the panorama as six consecutive
    // strips so a mountain or a pine can cross the physical folds.
    function landscape(g,style){
      const rng=sequence(103+style),autumn=style===1,winter=style===2;
      const sky=g.createLinearGradient(0,0,0,512);
      sky.addColorStop(0,winter?"#284760":autumn?"#853c33":"#10494e");
      sky.addColorStop(.61,winter?"#dfeafa":"#f2cf95");sky.addColorStop(1,"#fdf5d2");
      g.fillStyle=sky;g.fillRect(0,0,1024,512);
      circle(g,284,121,42,winter?"#fff9dc":"#ec5933");
      circle(g,755,97,32,"#fff9dc");
      for(let j=0;j<51;j++){
        const x=rng()*1090,y=45+rng()*168;
        g.fillStyle="#fff8d425";g.beginPath();g.ellipse(x,y,20+rng()*120,1+rng()*3,0,0,pi*2);g.fill();
      }
      const palette=winter?["#ccdced","#a0bbce","#7e9ab2","#557691","#355266","#203c4e"]:
        autumn?["#edd3a4","#d5a169","#cd7843","#974637","#6b3534","#3b3436"]:
        ["#bedaac","#82b09b","#438683","#276261","#153e42","#112d32"];
      for(let j=0;j<6;j++){
        g.beginPath();g.moveTo(0,510);
        for(let x=0;x<=1024;x+=2){
          const y=201+j*43-(65*Math.cos((x-512+j*17)/35)+28*Math.cos(x/16+j)+12*Math.sin(x/8))*(.84-j*.065)-rng()*5;
          g.lineTo(x,y);
        }
        g.lineTo(1024,510);g.closePath();
        g.fillStyle=palette[j];g.fill();g.strokeStyle="#fff1bdab";g.lineWidth=1.65;g.stroke();
        g.save();g.clip();
        for(let k=0;k<490;k++){
          const x=rng()*1024,y=120+rng()*360;
          g.beginPath();g.moveTo(x,y);g.lineTo(x+rng()*13-8,y+8+rng()*17);
          g.strokeStyle=k%2?"#092b342e":"#ffeebb25";g.lineWidth=.78+rng();g.stroke();
        }
        g.restore();
      }
      for(const s of sides){
        g.save();g.translate(s>0?0:1024,0);g.scale(s,1);
        g.beginPath();g.moveTo(33,512);g.bezierCurveTo(122,455,77,347,129,228);
        g.strokeStyle="#33251a";g.lineWidth=21;g.stroke();
        for(let j=0;j<10;j++){
          const x=j%2?38+rng()*34:136+rng()*94,y=173+j*22;
          g.beginPath();g.moveTo(128-j*3,y+54);g.lineTo(x,y);
          g.strokeStyle="#35291e";g.lineWidth=8;g.stroke();
          for(let i=0;i<16;i++){
            const r=8+rng()*19,X=x+(rng()-.5)*103,Y=y-rng()*20;
            circle(g,X,Y,r,winter?"#d5e6ed":"#bf9f54");circle(g,X,Y+3,r,autumn?"#923324":winter?"#213d48":"#102c2b");
          }
        }
        g.restore();
      }
      g.fillStyle=winter?"#8fbacc":"#467b76";g.fillRect(0,455,1024,57);
      for(let i=0;i<135;i++){
        const x=rng()*1024,y=458+rng()*54;
        g.strokeStyle="#fff1baaf";g.lineWidth=1.75;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8,y-6,x+18,y);g.stroke();
      }
    }
    B(7.76,4.64,.09,indigo,0,2.32,-6.491,no);
    B(7.75,.179,1.05,walnut,0,.095,-6.33);
    solid(-4.145,4.145,-7,-5.805);
    const art=tex(1024,512,g=>landscape(g,0));
    const face=basic(art);
    for(let k=0;k<6;k++){
      const angle=k%2?.19:-.19;
      const pivot=c.group((k-2.5)*1.22,2.22,-6.404,angle);
      const strip=new T.PlaneGeometry(1.166,3.674),uv=strip.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setX(j,(uv.getX(j)+k)/6);
      B(1.238,4.03,.068,walnut,0,0,0,{to:pivot,cast:false});
      B(1.194,3.963,.02,bronze,0,0,.041,{to:pivot,cast:false});
      c.add(new T.Mesh(strip,face),0,0,.056,{to:pivot,cast:false});
    }
    const sign=tex(768,192,(g,w,h)=>{
      g.fillStyle="#16262a";g.fillRect(0,0,w,h);g.strokeStyle="#deb271";g.lineWidth=5;g.strokeRect(12,12,w-24,h-24);
      g.fillStyle="#ffdfa2";g.font="bold 96px serif";g.textAlign="center";
      g.fillText((en?"Kyujanggak":L("규 장 각","Kyujanggak")),w/2,123,w-64);
      g.font="22px serif";g.fillText("K Y U J A N G G A K    /    1 0 3",w/2,166);
    });
    B(2.84,.738,.116,walnut,0,3.83,-4.32,no);P(2.764,.669,basic(sign),0,3.83,-4.251);
    for(const s of sides)beam(.043,.45,.043,bronze,s*1.1,4.37,-4.32);
    spot({id:"screen",pick:[0,2.24,-6.398,7.36,3.87,.328],x:0,z:-5.22,n:L("병풍 조명 바꾸기","Change screen lighting"),r:.84,fn(){
      const dim=face.color.r===1;
      face.color.setHex(dim?0xaedafa:0xffffff);
      key.intensity=dim?3.24:7.8;Rooms.setCam("art");
      return dim?L("푸른빛 아래 겹겹이 놓인 능선을 따라가 보세요.","Trace the layers of ridges in the cool light."):
        L("따뜻한 빛이 돌아오고 소나무의 금빛 윤곽이 드러납니다.","Warm light reveals the gold outlines of the pines.");
    }});

    // Low lacquered table, a slanted reading cradle and visitor bookplate.
    const z=-2.2;
    B(3.052,.097,1.312,timber,0,.968,z);
    B(2.923,.052,1.259,bronze,0,.901,z);
    B(2.901,.217,1.178,walnut,0,.766,z);
    B(2.902,.042,1.181,gold,0,.803,z);
    for(const s of sides){
      for(const f of sides){
        B(.156,.736,.146,walnut,1.273*s,.373,z+f*.52);
        B(.189,.068,.169,bronze,1.273*s,.078,z+f*.52);
        B(.23,.076,.205,timber,1.273*s,.64,z+f*.52);
      }
      B(.058,.233,1.256,walnut,s*1.5,.941,z);
      // The underside rises towards the back. Keep the supports behind the
      // reading surface so they cannot cover the corners of either page.
      B(.105,.25,.102,walnut,s*.599,1.14,z-.26);
      B(.119,.026,.124,bronze,s*.599,1.032,z-.26);
    }
    solid(-1.54,1.54,z-.67,z+.67);
    bundle(-1.116,1.018,z,3,.17);
    B(.219,.026,.203,red,1.127,1.032,z+.247);
    B(.177,.019,.161,dark,1.127,1.053,z+.247);
    B(.125,.11,.125,bronze,1.049,1.076,z-.057);
    C(.039,.063,.09,gold,1.049,1.172,z-.057);
    B(.146,.053,.091,bronze,1.049,1.228,z-.057);
    const cradle=c.group(0,1.227,z);
    cradle.rotation.x=-1.076;
    B(1.704,.89,.05,green,0,0,-.061,{to:cradle});
    B(1.64,.855,.039,tea,0,0,-.029,{to:cradle});
    for(const s of sides){
      B(.77,.796,.067,ivory,s*.39,0,.025,{to:cradle});
      for(let k=0;k<5;k++)B(.033,.016,.066,red,s*.785,k*.153-.306,.028,{to:cradle,cast:false});
    }
    const titles=[
      (en?"Painted hills":L("산수 그림책","Painted hills")),(en?"Autumn ridges":L("단풍이 드는 날","Autumn ridges")),(en?"Pines in snow":L("눈 내린 솔숲","Pines in snow"))
    ];
    const lines=[
      L("산등성이 사이로 금실처럼 이어지는 선을 찾았나요?","Can you find the thread of gold between the ridges?"),
      L("나뭇잎이 붉어지니 멀리 있던 능선이 가까워 보여요.","Red foliage brings the distant peaks closer."),
      L("눈을 이고 선 소나무가 보이나요? 오른쪽에 기념 도장이 있어요.","See the snow on the pines? There is a souvenir seal on the right.")
    ];
    let page=0,sealed=false;
    function paint(g,w,h){
      g.fillStyle="#e8c792";g.fillRect(0,0,w,h);
      const rng=sequence(1314+page);
      for(const a of [0,w/2]){
        const f=g.createLinearGradient(a,0,a+512,0);
        f.addColorStop(0,a?"#926239":"#f5dfa9");f.addColorStop(.16,"#fff1c9");f.addColorStop(.85,"#f6e4ba");
        f.addColorStop(1,a?"#f5dfa9":"#926239");g.fillStyle=f;g.fillRect(a,0,512,h);
        for(let i=0;i<2500;i++){g.fillStyle="#5f33101d";g.fillRect(a+512*rng(),h*rng(),rng()*3.2,1);}
        g.strokeStyle="#714a2f";g.lineWidth=2;g.strokeRect(a+30,25,452,462);
        g.lineWidth=1;g.strokeRect(a+38,33,436,446);
      }
      g.save();g.translate(54,49);g.scale(.394,.81);landscape(g,page);g.restore();
      g.textAlign="center";g.fillStyle="#36251a";g.font="bold 52px serif";g.fillText(titles[page],768,208,400);
      g.fillStyle="#704524";g.font="22px serif";g.fillText((en?"Kyujanggak Gallery":L("규장각 전시실","Kyujanggak Gallery")),768,271,398);
      g.fillText("0"+(page+1)+"  /  03",768,347);
      if(sealed){
        g.save();g.translate(904,400);g.rotate(-.13);g.fillStyle="#a7331b";g.fillRect(-48,-48,96,96);
        g.strokeStyle="#ffe5b5";g.lineWidth=3;g.strokeRect(-42,-42,84,84);
        g.fillStyle="#ffe5b5";g.font="bold 30px serif";g.fillText((en?"103":L("기념","103")),0,10,74);g.restore();
      }
    }
    const pages=tex(1024,512,paint);
    P(1.55,.787,basic(pages),0,0,.061,{to:cradle});
    const flip=c.group(0,0,.064,0,cradle);flip.userData.live=true;flip.visible=false;
    const sheet=mat(0xffedbc,.92,{side:T.DoubleSide});
    P(.771,.787,sheet,.386,0,0,{to:flip});
    const repaint=()=>{paint(pages.image.getContext("2d"),1024,512);pages.needsUpdate=true;};
    const motion=!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let progress=1;
    c.anim((t,dt)=>{
      if(!flip.visible)return;
      progress=Math.min(1,progress+dt*2.9);
      flip.rotation.y=-pi*progress*progress*(3-2*progress);
      if(progress>=1)flip.visible=false;
    });
    spot({id:"folio",pick:[0,1.23,-2.17,1.71,.516,.878],x:0,z:-.694,r:.86,n:L("그림책 넘기기","Turn the illustrated page"),fn(){
      page=(page+1)%titles.length;repaint();progress=0;flip.visible=motion;flip.rotation.y=0;
      Rooms.setCam("book");return lines[page];
    }});
    spot({id:"seal",pick:[1.116,1.14,-2.14,.436,.4,.578],x:1.1,z:-.694,r:.73,n:L("기념 도장 찍기","Stamp the gallery book"),fn(){
      Rooms.setCam("book");
      if(sealed)return L("오른쪽 아래에 기념 도장을 찍어 두었어요.","Your stamp is in the lower right corner.");
      sealed=true;repaint();return L("전시용 그림책에 기념 도장을 찍었어요.","You stamped the gallery’s illustrated book.");
    }});
    c.host({key:"kyujanggak",role:"grad",top:"#274543",x:-15.61,z:-11.25,dir:-pi/2,tx:-17.319,tz:-11.23,
      name:L("전시 안내원과 대화","Talk to the guide"),
      lines:[L("정조가 세운 왕실 도서관 규장각에서 시작된 이야기예요.","This story begins with Kyujanggak, the royal library founded by King Jeongjo."),
        L("가운데 그림책은 체험용이에요. 책장을 넘기면 같은 산의 계절이 바뀌어요.","The gallery book is for visitors. Turn the pages to see the same hills in different seasons.")]});
    P(1.26,.316,info(L("나가는 곳","EXIT")),-26.31,3.195,-10.16,{ry:pi/2});
    spot({id:"exit",x:-25.88,z:-10.16,r:.66,n:L("전시실 나가기","Leave the gallery"),fn(){Rooms.close();return false;}});
  }
});
})();
