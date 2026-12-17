/* Fictional common rooms for campus residences. The furniture, activities
   and mountain vista are original game spaces, not building surveys. */
(function(){
"use strict";
const pi=Math.PI;
const tr=s=>window.I18N?.lang==="en"?window.I18N.t(s):s;
function create(dong,label,kind){
  const {L}=window.PlayKit;
  let seed=13;
  for(const ch of String(dong||label||kind))seed=(Math.imul(31,seed)+ch.codePointAt(0))>>>0;
  const side=seed%2?1:-1;
  const names={
    brew:L("차 우리기","Brew tea"),sip:L("찻상","Tea table"),sky:L("창가 풍경","Window view"),
    book:L("방명록","Guestbook"),exit:L("나가기","Exit")
  };
  const walk=(id,yaw,pitch)=>({id,walk:id,n:names[id],yaw,pitch});
  return {dong,first:true,batch:true,icon:"🍵",n:label||L("{s}동","Building {s}",dong),
    sub:L("상상 속 생활관 라운지에서 차를 우려 보세요","Brew tea in this imagined dorm lounge"),
    bounds:{x0:-6,x1:6,z0:-5,z1:5},h:3.85,
    spawn:{x:-.94*side,z:3.82,cam:-.185*side,pitch:.035},
    cams:[walk("brew",-side*pi/2,.031),walk("sip",0,.39),walk("sky",0,-.03),
      walk("book",side*pi/2,.1),walk("exit",pi,-.13)],
    build(c){lounge(c,seed,side,names,L);}
  };
}

// The same buildings and ridgelines appear at all three hours. Only a change
// at the window repaints this single texture, never the animation loop.
function panorama(g,seed,phase){
  let state=seed;
  const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const night=phase===2;
  const [top,base,cloud,hills,tower,light,tree]=[
    ["#72bbdc","#ffeed1","#fffbee",["#acc6bc","#829f95","#557e74"],"#eccdae","#587378",["#506d49","#78904e","#acb965"]],
    ["#57568b","#ffb678","#fbb694",["#c07d79","#8d6170","#554964"],"#82525c","#ffda93",["#46394d","#783f47","#ae5b45"]],
    ["#080f2f","#4d6194","#34457b",["#32456d","#25375b","#182746"],"#233350","#ffdd99",["#0a2033","#14324b","#204761"]]
  ][phase];
  const gradient=g.createLinearGradient(0,0,0,318);
  gradient.addColorStop(0,top);gradient.addColorStop(.87,base);
  g.fillStyle=gradient;g.fillRect(0,0,1600,512);
  function disc(x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,pi*2);g.fillStyle=color;g.fill();
  }
  for(let j=0;j<300;j++){
    const x=random()*1600,y=random()*249,r=random();
    if(night)disc(x,y,.4+r,"#ffffeec7");
    else if(j<74){
      g.fillStyle=cloud+"40";g.beginPath();g.ellipse(x,y,120*r,2+r*6,0,0,pi*2);g.fill();
    }
  }
  const sx=phase===1?(seed%2?831:757):(seed%2?993:612),sy=[98,192,124][phase];
  const sun=g.createRadialGradient(sx,sy,24,sx,sy,205);
  sun.addColorStop(0,night?"#b5d5ff88":"#fff6c6eb");sun.addColorStop(1,"#ffddb000");
  disc(sx,sy,210,sun);disc(sx,sy,night?23:33,"#fffde9");
  for(let j=0;j<3;j++){
    const angle=seed%27+j*3;
    g.fillStyle=hills[j];g.beginPath();g.moveTo(0,512);
    for(let x=0;x<=1600;x+=2){
      const t=x*.008+angle;
      const y=221+47*j+30*Math.sin(t)+15*Math.sin(t*3)+7*Math.sin(t*9)+random()*8;
      g.lineTo(x,y);
    }
    g.lineTo(1600,512);g.fill();
  }
  for(let j=0;j<20;j++){
    const x=j*85-58,y=306+random()*72;
    g.fillStyle=tower;g.fillRect(x,y,83,206);
    g.fillStyle=hills[2];g.fillRect(x+71,y,12,206);g.fillRect(x+11,y-9,28,9);
    for(let i=0;i<36;i++){
      g.fillStyle=random()>.51?light:hills[1];
      g.fillRect(x+5+11*(i%6),y+7+15*Math.floor(i/6),7,9);
    }
  }
  for(let i=0;i<1100;i++){
    const x=random()*1600;
    disc(x,465+35*Math.sin(x*.02)+random()*78-Math.abs(x-800)*.12,5+random()*22,tree[i%3]);
  }
  for(let i=0;i<8;i++){
    g.fillStyle=night?"#ffdfae11":"#fffffb1a";
    g.beginPath();g.moveTo(i*211,0);g.lineTo(i*211+33,0);g.lineTo(i*211-172,512);g.lineTo(i*211-205,512);g.fill();
  }
}

function lounge(c,seed,side,names,L){
  const {TH:T,scene,mat:M,tex,panel:P,solid,spot,low}=c;
  let state=seed;
  const random=()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const off={cast:false};
  const B=(w,h,d,m,x,y,z,o)=>c.box(w,h,d,m,x,y,z,{...off,...o});
  const C=(r,b,h,m,x,y,z,o)=>c.cyl(r,b,h,m,x,y,z,{...off,...o});
  const basic=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
  const orb=new T.SphereGeometry(1,low?12:18,low?8:12);
  function oval(m,x,y,z,a,b,d,o){
    const ball=c.add(new T.Mesh(orb,m),x,y,z,{...off,...o});ball.scale.set(a,b,d);return ball;
  }
  const [fabric,trim,pillow,rug,wood]=[
    [0x37645b,0xc5ad78,0xe59757,"#985947","#a9623a"],
    [0xad4f32,0xe2bf84,0x335d68,"#296669","#955435"],
    [0x364871,0xebc988,0xd68960,"#8d4a38","#865237"]
  ][Math.floor(seed/2)%3];
  const cream=M(0xfde9cb),dark=M(0x392620),brass=M(0xd8a356,.38,{metalness:.29});
  const weave=tex(128,128,(g,w,h)=>{
    g.fillStyle="#f9f5ed";g.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=2){
      g.fillStyle=i%4?"#6242212b":"#4b3a1f17";
      g.fillRect(i,0,1,h);g.fillRect(0,i,w,1);
      for(let j=0;j<7;j++){
        g.fillStyle="#ffffffbf";g.fillRect(i,random()*h,1,1+random()*4);
      }
    }
  },3);
  const linen=M(fabric,.99,{map:weave}),edge=M(trim),accent=M(pillow),warm=basic(0xffe0a3),black=M(0x201f21);
  const oak=M(0xffffff,.64,{map:tex(256,256,(g,w,h)=>{
    g.fillStyle=wood;g.fillRect(0,0,w,h);
    for(let i=0;i<650;i++){
      const x=random()*w,y=random()*h;
      g.strokeStyle=i%2?"#ffda8c2c":"#260f051f";g.lineWidth=.3+random()*2;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+64,y+random()*8-4,x+130,y);g.stroke();
    }
  })});
  const floor=tex(low?768:1152,low?640:960,(g,w,h)=>{
    g.scale(w/12,h/10);g.translate(6,5);
    g.fillStyle="#583624";g.fillRect(-6,-5,12,10);
    for(let i=-20;i<20;i++)for(let j=-4;j<4;j++){
      const x=j*2.04+(i%3)*.68,y=i*.25;
      g.fillStyle=["#bf8f62","#bd8456","#ac7a54","#b68458"][Math.floor(random()*4)];
      g.fillRect(x,y,2.03,.244);g.fillStyle="#fff2cf22";g.fillRect(x,y,2.03,.016);
      for(let k=0;k<28;k++){
        g.fillStyle=k%2?"#ffbb7730":"#310f071b";g.fillRect(x+1.65*random(),y+random()*.24,random()*.38,.007);
      }
    }
    for(let i=-1;i<=1;i++){
      const shade=g.createLinearGradient(0,-4.8,0,.2);
      shade.addColorStop(0,"#ffd99b92");shade.addColorStop(1,"#ffd99b00");
      g.fillStyle=shade;g.fillRect(3.8*i-1.8,-4.87,3.6,5);
    }
    g.save();g.translate(0,-1);
    for(let j=0;j<32;j++){
      g.fillStyle=j===0?"#47231566":j===1||j===6?"#ecbd80":j===3||j===7?"#351c17":rug;
      g.beginPath();g.arc(0,0,2.21-j*.024,0,pi*2);g.fill();
    }
    for(let j=0;j<84;j++){
      g.rotate(pi/42);g.fillStyle="#ffcf915c";g.fillRect(-.014,1.75,.028,.23);
      g.fillStyle="#ffdbad77";g.fillRect(-.037,1.84,.074,.074);
    }
    g.restore();
    function shade(x,z,rx,rz){
      g.save();g.translate(x,z);g.scale(rx,rz);
      const gr=g.createRadialGradient(0,0,.32,0,0,1);
      gr.addColorStop(0,"#170c05cd");gr.addColorStop(.6,"#27130888");gr.addColorStop(1,"#341e0e00");
      g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();
    }
    shade(0,-1,1.27,1.27);shade(0,-1,.636,.636);
    for(const a of [-1,1]){
      shade(a*2.12,-1,.95,2.69);
      for(const b of [-1,1])for(const j of [-1,1])shade(a*2.14+b*.38,-1+j*1.37,.12,.14);
      shade(a*5.86,.1,1.64,4.52);
      shade(a*4.2,-3.8,1.12,1.04);shade(a*3.7,3.9,1.13,1.14);
      shade(a*6,0,.82,17);shade(0,a*5,19,.68);
    }
  });
  const plaster=M(0xffffff,.98,{map:tex(128,512,(g,w,h)=>{
    const shade=g.createLinearGradient(0,0,0,h);
    for(const [at,color] of [[0,"#875841"],[.1,"#ffe5ba"],[.6,"#e7c5a3"],[1,"#996547"]])shade.addColorStop(at,color);
    g.fillStyle=shade;g.fillRect(0,0,w,h);
  })});
  c.shell({wall:plaster,floor:M(0xffffff,.83,{map:floor}),ceil:cream,lights:[],amb:1.42,ground:0xd0b19d});
  const ambient=scene.children.find(o=>o.isHemisphereLight);
  const windowLight=new T.DirectionalLight(0xfff9eb,1.63);
  windowLight.position.set(2,5,-7);scene.add(windowLight);
  const lamp=(x,y,z,power,dist)=>{
    const light=new T.PointLight(0xffc578,power,dist,2);
    light.position.set(x,y,z);scene.add(light);return light;
  };
  const pendant=lamp(0,2.57,-1,8,6);
  lamp(4.82*side,2.12,.12,4.3,3.4);
  lamp(-4.97*side,1.55,-.24,3.7,3.5);
  let phase=(seed+2)%3;
  const vista=tex(1600,512,(g)=>panorama(g,seed,phase));
  function lighting(){
    ambient.intensity=[1.67,1.22,.87][phase];ambient.color.setHex([0xfff2e1,0xffdece,0xadcfff][phase]);
    windowLight.intensity=[1.73,1.22,.77][phase];windowLight.color.setHex([0xfff7d6,0xffba86,0x8fb4ff][phase]);
    pendant.intensity=[5,8,13][phase];
  }
  lighting();
  P(11.7,3.47,basic(0xffffff,vista),0,2.02,-4.957);
  for(let i=0;i<8;i++)B(.058,3.71,.12,dark,(i-3.5)*1.58,1.95,-4.86);
  for(const y of [.37,3.09,3.62])B(11.9,.061,.16,dark,0,y,-4.85);
  B(12,.4,.24,oak,0,.2,-4.86);B(12,.055,.38,edge,0,.414,-4.78);
  solid(-6,6,-5,-4.6);
  for(let i=0;i<2;i++){
    const z=-4.47+i*6.48;
    for(let j=-11;j<=11;j++){
      const x=j*.52,y=3.62-.013*x*x;
      B(.53,.21,.23,oak,x,y,z,{rz:-Math.atan(.026*x)});
      B(.53,.026,.17,warm,x,y-.108,z,{rz:-Math.atan(.026*x)});
    }
    for(const a of [-1,1])B(.29,3.42,.34,oak,a*5.8,1.71,z);
  }
  for(let i=-9;i<=9;i++)B(.063,.11,9.96,oak,i*.645,3.77,0);
  for(const a of [-1,1]){
    B(.13,.11,10,dark,5.94*a,.06,0);
    for(let j=0;j<12;j++){
      B(.13,3.33,.22,j%2?cream:edge,a*(5.73-.079*j),1.98,-4.63,{ry:a*(j%2 ? .26 : -.26)});
    }
  }
  for(let i=-1;i<=1;i++){
    const y=i?2.84:2.6,x=i*1.28,r=i ? .24 : .38;
    C(.014,.014,3.8-y,brass,x,(3.8+y)/2,-1);
    C(.072,.072,.21,dark,x,y+r*.82,-1);
    oval(warm,x,y,-1,r,r*.79,r);
    for(let j=-2;j<=2;j++){
      const width=r*(1.002-.046*j*j);
      C(width,width,.012,brass,x,y+r*j*.23,-1,{seg:36});
    }
  }
  const sky=[L("맑은 아침","Clear morning"),L("노을 진 관악산","Sunset over Gwanak"),L("달이 뜬 밤","Moonlit night")];
  spot({id:"sky",n:L("풍경 바꾸기","Change the view"),x:0,z:-3.1,r:1.06,pick:[0,1.9,-4.86,9.5,3,.24],fn(){
    phase=(phase+1)%3;
    panorama(vista.image.getContext("2d"),seed,phase);vista.needsUpdate=true;lighting();
    return tr(sky[phase]);
  }});

  // Rounded seats have a real bevel, even on phones. Each cushion size is
  // shared by both sofas so the room batcher keeps them in a single draw.
  function cushion(w,h,d,r){
    const geo=new T.BoxGeometry(w,h,d,6,6,6),pos=geo.attributes.position,n=geo.attributes.normal;
    const p=new T.Vector3(),v=new T.Vector3(),hi=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate();
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i);v.copy(p).clamp(lo,hi);p.sub(v).normalize();
      n.setXYZ(i,p.x,p.y,p.z);v.addScaledVector(p,r);pos.setXYZ(i,v.x,v.y,v.z);
    }
    return (m,x,y,z,o)=>c.add(new T.Mesh(geo,m),x,y,z,{...off,...o});
  }
  const seat=cushion(.93,.28,.93,.114),back=cushion(.36,.72,.94,.136);
  const arm=cushion(1.06,.52,.22,.105),puff=cushion(.23,.48,.49,.104);
  const leaves=[M(0x406347),M(0x64814e),M(0x294736)];
  function plant(x,z,size){
    C(.36,.26,.58,cream,x,.29,z);C(.37,.37,.065,edge,x,.54,z);C(.35,.35,.02,dark,x,.59,z);
    for(let j=0;j<4;j++){
      const stem=(.86+random()*.7)*size,xx=x+.2*random()-.1;
      C(.019,.024,stem,oak,xx,.59+stem/2,z);
      for(let k=0;k<9;k++){
        const t=2.4*k+j*1.7,a=.19+random()*.23;
        oval(leaves[k%3],xx+Math.sin(t)*a,.55+stem*(.41+.078*k),z+Math.cos(t)*a,
          .113,.037,.38,{ry:t,rx:-.64+random()*.97});
      }
    }
    solid(x-.34,x+.34,z-.34,z+.34);
  }
  for(const a of [-1,1]){
    const x=a*2.14;
    B(.94,.24,3.12,oak,x,.22,-1);B(1.04,.074,3.26,dark,x,.327,-1);
    for(const j of [-1,1]){
      for(const b of [-1,1])C(.043,.043,.19,dark,x+b*.38,.113,-1+j*1.37);
      arm(linen,x,.556,-1+j*1.53);
      puff(j<0?accent:edge,x-.081*a,.814,-1+j*1.14,{rz:-a*.28,rx:j*.27});
    }
    for(const j of [-1,0,1]){
      seat(linen,x-a*.065,.468,-1+j*.94);
      back(linen,x+a*.374,.762,-1+j*.94,{rz:-a*.14});
    }
    solid(x-.57,x+.57,-2.66,.66);
    plant(a*4.19,-3.82,1.24);plant(a*3.68,3.94,.87);
    for(let j=0;j<9;j++)B(.087,3.8,.07,oak,5.953*a,1.9,3.05+j*.22);
  }
  // Use a local coordinate frame on each side of the room. Its +Z always
  // faces into the room, so fixtures can swap walls without mirrored text.
  function niche(sign){
    const to=c.group(sign*5.94,0,0,-sign*pi/2);
    const box=(w,h,d,m,x,y,z,o)=>B(w,h,d,m,x,y,z,{to,...o});
    const cyl=(r,b,h,m,x,y,z,o)=>C(r,b,h,m,x,y,z,{to,...o});
    for(const a of [-1,1])box(.1,3.67,.76,oak,2.85*a,1.835,.33);
    box(5.8,.12,.84,oak,0,3.54,.34);box(5.5,.03,.04,warm,0,3.46,.68);
    box(5.71,.113,.94,oak,0,.89,.483);box(5.68,.057,.03,brass,0,.86,.954);
    box(5.6,.82,.74,dark,0,.41,.39);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*.699;
      box(.686,.74,.14,oak,x,.46,.79);box(.032,.32,.044,brass,x+(i%2?-.255:.255),.52,.893);
    }
    solid(sign*4.97,sign*6,-2.94,2.94);
    return {to,box,cyl};
  }
  const kitchen=niche(side),desk=niche(-side);
  const tea=[
    L("유자차","Citron tea"),L("오미자차","Omija tea"),L("녹차","Green tea")
  ];
  const infusions=[0xea982a,0xbd3f3d,0x83903d];
  let flavor=-1,brewed=false;
  const liquid=M(0xd49736,.23);
  const display=tex(512,128,()=>{});
  function refresh(){
    const g=display.image.getContext("2d");
    g.fillStyle="#183531";g.fillRect(0,0,512,128);
    g.fillStyle="#eed093";g.font="bold 28px serif";g.textAlign="center";
    g.fillText("G W A N A K    /    T E A",256,36);
    g.fillStyle="#fff6dd";g.font="bold 51px sans-serif";
    g.fillText(tr(brewed?tea[flavor]:names.brew),256,99,463);display.needsUpdate=true;
  }
  refresh();
  {
    const {box,cyl,to}=kitchen;
    for(let j=0;j<5;j++)for(let i=0;i<20;i++)
      box(.272,.194,.06,(j+i)%2?cream:edge,(i-9.5)*.28,1.053+j*.201,.05);
    for(const h of [1.97,2.55,3.14]){
      box(5.62,.066,.49,oak,0,h,.24);box(5.56,.024,.04,warm,0,h-.044,.45);
      for(let j=0;j<18;j++){
        if(h===1.97&&j>5&&j<12)continue;
        const x=(j-8.5)*.3,y=h+.033,t=.22+random()*.15;
        const m=[cream,accent,linen][Math.floor(j/3)%3];
        cyl(.105,.105,t,m,x,y+t/2,.244);cyl(.111,.111,.033,brass,x,y+t,.244);
        box(.08,.102,.01,edge,x,y+t/2,.349);
      }
    }
    box(1.76,.5,.12,dark,0,2.25,.386);
    P(1.68,.42,basic(0xffffff,display),0,2.25,.449,{to});
    const arc=new T.TorusGeometry(.13,.019,8,24,pi);
    const glazes=[0xd68a38,0x983634,0x356557].map(color=>M(color,.29));
    for(let j=-1;j<=1;j++){
      const x=.779*j,glaze=glazes[j+1];
      cyl(.195,.195,.064,dark,x,.98,.616);
      cyl(.174,.174,.014,brass,x,1.013,.616);
      oval(glaze,x,1.213,.616,.234,.216,.214,{to});
      cyl(.133,.133,.034,brass,x,1.415,.616);cyl(.046,.046,.063,dark,x,1.458,.616);
      cyl(.04,.082,.265,glaze,x-.223,1.279,.616,{rz:.8});
      cyl(.045,.045,.015,brass,x-.318,1.37,.616,{rz:.8});
      c.add(new T.Mesh(arc,dark),x+.158,1.217,.616,{to,rz:-pi/2,cast:false});
      const plaque=tex(256,64,(g,w,h)=>{
        g.fillStyle="#30251d";g.fillRect(0,0,w,h);
        g.fillStyle="#ffe5ae";g.font="bold 38px sans-serif";g.textAlign="center";
        g.fillText(tr(tea[j+1]),128,46,219);
      });
      P(.48,.12,basic(0xffffff,plaque),x,.894,.979,{to});
    }
    for(let i=0;i<6;i++){
      const x=1.37+(i%3)*.29,z=.319+Math.floor(i/3)*.27;
      cyl(.1,.066,.151,cream,x,1.019,z);cyl(.081,.081,.01,dark,x,1.091,z);
    }
    box(1.19,.026,.65,black,-1.84,.958,.49);
    box(1.101,.027,.56,dark,-1.84,.963,.49);
    cyl(.029,.029,.38,brass,-1.84,1.16,.157);
    box(.057,.057,.35,brass,-1.84,1.333,.31);
    cyl(.032,.032,.092,brass,-1.84,1.304,.47);
  }

  C(.78,.78,.118,oak,0,.527,-1,{seg:48});
  C(.767,.767,.022,brass,0,.469,-1,{seg:48});
  C(.36,.36,.44,dark,0,.231,-1,{seg:36});
  for(let i=0;i<28;i++)C(.024,.024,.43,oak,.36*Math.sin(i*pi/14),.235,-1+.36*Math.cos(i*pi/14));
  solid(-.784,.784,-1.784,-.216);
  C(.41,.41,.031,linen,0,.602,-.91,{seg:36});
  C(.213,.213,.034,cream,0,.634,-.765);
  C(.141,.076,.159,cream,0,.728,-.765);
  C(.127,.127,.002,M(0xb0906c),0,.809,-.765,{seg:24});
  const drink=C(.126,.126,.002,liquid,0,.811,-.765,{seg:24});
  const smoke=c.group(0,.813,-.765);
  smoke.userData.live=true;smoke.visible=drink.visible=false;
  const mist=new T.MeshBasicMaterial({color:0xfff7db,transparent:true,opacity:.19,depthWrite:false});
  for(let i=0;i<6;i++)oval(mist,0,.1,0,.021,.032,.022,{to:smoke});
  c.anim(t=>{
    if(!brewed)return;
    smoke.children.forEach((s,i)=>{
      const f=(t*.535+i/6)%1;
      s.position.set(.05*Math.sin(f*8+i),f*.408,.052*Math.cos(i));s.scale.setScalar(.043*Math.sin(pi*f));
    });
  });
  C(.161,.161,.017,edge,-.397,.6,-1.17);
  for(let j=0;j<3;j++)oval(accent,-.397+j*.054,.634+j*.032,-1.17,.082,.029,.084);
  C(.079,.128,.205,cream,.354,.688,-1.273);
  for(let j=-2;j<=2;j++){
    const h=.31+random()*.23;
    C(.006,.006,h,leaves[1],.354+j*.067,.76+h*.5,-1.273,{rz:-j*.26});
    oval(j%2?accent:edge,.354+j*.128,.76+h,-1.273,.063,.065,.069);
  }
  spot({id:"brew",x:side*3.66,z:0,r:.9,n:names.brew,pick:[5.43*side,1.45,0,1,1.97,5.63],fn(){
    flavor=(flavor+1)%3;brewed=drink.visible=smoke.visible=true;
    liquid.color.setHex(infusions[flavor]);refresh();
    return tr(L("찻상에 {s} 한 잔을 놓았어요. 다시 우리면 다른 차로 바뀌어요.","{s} is on the table. Brew again to choose a different tea.",tr(tea[flavor])));
  }});
  spot({id:"sip",x:0,z:1,r:.92,n:L("차 마시기","Drink tea"),pick:[0,.52,-1,1.57,1.02,1.57],fn(){
    if(!brewed)return tr(L("주전자에서 마실 차를 먼저 우려 보세요.","Brew a pot of tea at the tea counter first."));
    brewed=drink.visible=smoke.visible=false;refresh();
    return tr([L("유자 껍질 한 조각이 찻잔에 남았어요.","A curl of citron peel rests in the cup."),
      L("오미자의 새콤한 끝맛에 잠이 깨요.","The tart finish of omija wakes you up."),
      L("녹차의 고소한 향이 오래 남아요.","A toasted green tea fragrance lingers.")][flavor]);
  }});

  const pages=[
    L("첫차가 오기 전에 둘이서 해 뜨는 걸 봤다.","We watched the sun rise before the first bus."),
    L("시험이 끝났다. 옥상 구름은 솜사탕 색.","Exams are over. Candyfloss clouds above the roof."),
    L("창가에 나란히 놓인 두 잔. 오늘부터 룸메이트.","Two cups by the window. Roommates from today.")
  ];
  let page=seed%3;
  function guest(g){
    g.fillStyle="#ffefcb";g.fillRect(0,0,720,448);
    g.fillStyle="#684632";g.font="bold 25px serif";g.fillText("DEAR  GWANAK",38,49);
    g.fillText("0"+(page+1)+"   /   03",570,49);
    g.save();g.translate(36,74);g.scale(.405,.52);panorama(g,seed,page);g.restore();
    g.fillStyle="#362622";g.font="bold 31px sans-serif";g.textAlign="center";
    g.fillText(tr(pages[page]),360,405,658);g.textAlign="start";
  }
  const card=tex(720,448,guest);
  {
    const {box,cyl,to}=desk;
    const sizes=[linen,edge,cream,accent,dark];
    for(const a of [-1,1]){
      for(const x of [1.13,2.68])box(.07,2.53,.47,oak,x*a,2.19,.29);
      for(let j=0;j<5;j++){
        const y=.983+j*.503;
        box(1.51,.049,.46,oak,1.91*a,y,.29);
        let x=1.21;
        while(x<2.5){
          const w=.057+random()*.08,h=.24+random()*.18;
          const m=sizes[Math.floor(random()*sizes.length)];
          box(w,h,.26,m,(x+w/2)*a,y+h/2+.026,.351);
          box(w*.85,.018,.015,brass,(x+w/2)*a,y+h*.72,.488);x+=w+.015;
        }
      }
    }
    box(1.86,1.19,.088,dark,0,2.08,.11);
    P(1.78,1.108,basic(0xffffff,card),0,2.08,.159,{to});
    box(.706,.069,.42,linen,0,.983,.657);
    for(const a of [-1,1])box(.33,.028,.41,cream,a*.164,1.034,.657,{rz:a*.072});
    for(let j=0;j<7;j++)box(.24,.005,.008,dark,-.162,1.049,.55+j*.034,{rz:-.072});
    cyl(.16,.16,.037,brass,.78,.964,.592);
    cyl(.018,.018,.58,brass,.78,1.26,.59);
    cyl(.125,.235,.242,warm,.78,1.49,.59);
  }
  spot({id:"book",n:L("다음 장 읽기","Read the next page"),x:-side*3.97,z:0,r:.93,pick:[-side*5.5,1.63,0,.92,1.98,2.15],fn(){
    page=(page+1)%3;guest(card.image.getContext("2d"));card.needsUpdate=true;
    return tr(pages[page]);
  }});

  B(2.54,3.15,.18,dark,0,1.575,4.886);
  for(const a of [-1,1]){
    B(1.13,2.65,.13,oak,.583*a,1.33,4.762);
    B(.64,.88,.034,linen,.58*a,1.73,4.677);
    B(.04,.65,.076,brass,.144*a,1.258,4.654);
    for(let j=0;j<13;j++)B(.064,3.83,.14,oak,a*(1.44+j*.166),1.91,4.896);
  }
  const sign=tex(576,112,(g,w,h)=>{
    g.fillStyle="#15332e";g.fillRect(0,0,w,h);g.fillStyle="#ffefc7";
    g.font="bold 49px serif";g.textAlign="center";g.fillText((c.def.dong||"")+"   /   EXIT",w/2,75);
  });
  P(1.94,.38,basic(0xffffff,sign),0,2.895,4.767,{ry:pi});
  solid(-1.3,1.3,4.61,5);
  spot({id:"exit",n:names.exit,x:0,z:3.96,r:.49,pick:[0,1.56,4.76,2.55,3.15,.3],fn(){
    window.Rooms.close();return false;
  }});
  solid(2.78*side,3.29*side,2.34,2.86);
  c.host({key:"commons-"+c.def.dong,role:"student",top:side>0?"#3f6261":"#9d5546",
    x:3.03*side,z:2.6,dir:-side*1.35,tx:2.16*side,tz:2.58,
    name:L("사생과 대화","Talk to a resident"),lines:[
      L("차를 우린 다음 소파 사이 찻상에서 한 모금 마셔 봐요.","Brew tea, then take a sip at the table between the sofas."),
      L("창가에서 하루 중 가장 좋아하는 풍경을 골라 보세요.","Go to the window to choose your favorite time of day."),
      L("책장 사이에 걸린 엽서는 여기 살던 친구들이 남긴 거예요.","Former residents left the postcards between the bookshelves.")
    ]});
}
window.CommonsRoom={create};
})();
