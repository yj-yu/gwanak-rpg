/* 151 MoA. SNU event 178235 places galleries on 2F and 3F.
   Trusses and channel glass follow moa.js. Dimensions, circulation,
   views and artworks are original interpretations, not a measured plan. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-moa"])return;
const {L}=PlayKit,pi=Math.PI;
const sculpture=L("2층 조각 전시실","2F Sculpture"),light=L("3층 빛 전시실","3F Light");
// The core uses the same axes and metres as artMuseum, with the front
// at x=11.75 and the east end at z=-8.35. Gallery axes stay parallel.
// Plan and section: arquitecturaviva.com/works/museo-de-la-universidad-nacional-de-seul-10
// Lobby glass, wood, concrete and the lecture room: samoo.com/en/project/11301
// Heights and risers are estimates within the 17.5 m envelope, not a survey.
const lobby=L("1층 중앙홀","1F Atrium");
const Y=[0,0,5.32,11.1],X=20.6;
const first={a:-2.68,step:.25125,half:16,mid:.74,h:Y[2]};
const second={a:-4.25,step:9.6/34,half:17,mid:.96,h:Y[3]-Y[2]};
function rise(s,v,smooth){
  const a=(v-s.a)/s.step,b=(v-s.a-s.mid)/s.step-s.half;
  const t=Math.max(0,Math.min(s.half,a))+Math.max(0,Math.min(s.half,b));
  return (smooth?t:Math.ceil(t))*s.h/(s.half*2);
}
function hall(c,f,hills,colour){
  const {TH:T,scene,box,panel,mat,tex,low,spot,solid,partition}=c;
  const y0=Y[f],off={cast:false};
  const ox=f===1?0:X;
  const at=(w,h,d,m,x,y,z,o=off)=>box(w,h,d,m,x+ox,y-y0,z,o);
  const flat=(color,map)=>new T.MeshBasicMaterial({color,map:map||null,toneMapped:false});
  const frost=mat(0xd1dad5,.33),steel=mat(0x71848b,.31,{metalness:.52});
  const white=mat(0xeceae2),rim=mat(0x87908c,.48),shade=mat(0x303738);
  const led=flat(0xf6ffff),gold=flat(0xffebbe);
  const pane=flat(0x96ccd4);
  Object.assign(pane,{transparent:true,opacity:.116,depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  function rand(seed){
    return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  }
  const plank=tex(768,768,(g,w,h)=>{
    const r=rand(151);
    g.fillStyle="#473021";g.fillRect(0,0,w,h);
    for(let row=0;row<40;row++)for(let x=-r()*420;x<w;){
      const y=row*19.2,len=156+r()*310;
      g.fillStyle="hsl("+(27+r()*6)+" 32% "+(35+r()*14)+"%)";
      g.fillRect(x+.9,y+.72,len-.9,18.48);
      for(let j=0;j<43;j++){
        g.fillStyle=j%3?"#5728181c":"#ffeccd2e";
        g.fillRect(x+r()*len*.58,y+r()*18,r()*.42*len,1.25*r());
      }
      g.fillStyle="#ffd98640";g.fillRect(x+1,y+1,len-1,1);
      x+=len;
    }
  },1,1);
  const wood=mat(0xeee5d2,.4,{map:plank});
  const dim=mat(0xa18f7a,.7,{map:plank});
  const wallLamp=flat(0xffffff,tex(128,256,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h);
    for(const [t,color] of [[0,"#c0cacc"],[.12,"#fafbf9"],[.46,"#d8ecf3"],[.86,"#afc6ce"],[1,"#83999b"]])a.addColorStop(t,color);
    g.fillStyle=a;g.fillRect(0,0,w,h);
    for(let i=0;i<w;i+=3){
      g.fillStyle="#79879122";g.fillRect(i,0,1,h);
      g.fillStyle="#ffffff45";g.fillRect(i+1,0,1,h);
    }
    g.fillStyle="#8191915e";g.fillRect(0,0,4,h);
    g.fillStyle="#fff7";g.fillRect(4,0,3,h);
  },12,1));
  function tint(){
    const h=PlayKit.hour(),n=h<6||h>=19;
    wallLamp.color.setHex(n?0x819eb9:PlayKit.rain()?0xaebdc7:h<8||h>=17?0xffdab1:0xffffff);
  }
  tint();
  let next=1;
  c.anim(t=>{if(t>next){tint();next=t+1;}});
  // Keep the UV origin at the building corner, even around the stair opening.
  function timber(x,u,z,v,y,walk=false,m=wood){
    const geo=new T.PlaneGeometry(u-x,v-z),uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(x+(u-x)*uv.getX(i))/5.1,(-v+(v-z)*uv.getY(i))/5.1);
    const part=c.add(new T.Mesh(geo,m),(x+u)/2+ox,y-y0,(z+v)/2,{cast:false,rx:-pi/2});
    if(walk)c.floor(part);
    at(u-x,.26,v-z,white,(x+u)/2,y-.132,(z+v)/2);
  }
  const contact=flat(0x111921,tex(8,128,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    for(const [t,col] of [[0,"#0008"],[.17,"#0003"],[.65,"#0000000b"],[1,"#0000"]])grad.addColorStop(t,col);
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  }));
  contact.transparent=true;contact.depthWrite=false;
  function ao(x,z,w,d,y=0,turn=0){
    const o=panel(w,d,contact,x+ox,y-y0+.004,z,{rx:-pi/2});
    o.rotation.z=turn;
  }
  function print(x,y,z,width,height,label,ry=0,ink="#f3f4ec",paper="#213339"){
    const map=tex(512,128,(g,w,h)=>{
      g.fillStyle=paper;g.fillRect(0,0,w,h);
      g.textAlign="center";g.textBaseline="middle";g.font="bold 60px sans-serif";g.fillStyle=ink;
      g.fillText(window.I18N?.lang==="en"?I18N.t(label):label,w/2,h*.539,w-43);
    });
    panel(width,height,flat(0xffffff,map),ox+x,y-y0,z,{ry});
  }
  // Wall wash, shelf shadows and edge falloff are baked once on opening.
  // The same small textures can be reused for every bay without extra lights.
  const wash=flat(0xffffff,tex(384,384,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h);
    for(const [a,k] of [[0,"#efeee4"],[.02,"#efefe5"],[.28,"#d1d3d2"],[.79,"#a9b2b4"],[1,"#939595"]])grad.addColorStop(a,k);
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    const spot=g.createRadialGradient(w/2,h*.38,0,w/2,h*.48,w*.657);
    spot.addColorStop(0,"#fffefb94");spot.addColorStop(1,"#fcf5e600");
    g.fillStyle=spot;g.fillRect(0,0,w,h);
    g.fillStyle="#454c501f";g.fillRect(0,0,1,h);
  }));
  function faces(x,z,y,width,height,n,ry,m=wash){
    for(let j=0;j<n;j++){
      const u=width*((j+.5)/n-.5);
      panel(width/n+.001,height,m,x+u*Math.cos(ry)+ox,y+height/2-y0,z-u*Math.sin(ry),{ry});
    }
  }
  const link=(key,x,z,n,to,via)=>{
    spot({id:key,x:x+ox,z,n,r:.56,fn(){IndoorAccess.goFloor(c.def.id,to,via);return false;}});
  };
  // A vertical glass ribbon on a straight run. Side bolts sit below the
  // finished floor. The cap and edge light run continuously past every step.
  function guard(x,z,u,v,y,h=y,glass=true){
    const wide=u!==x,len=wide?u-x:v-z,dy=h-y,d=Math.hypot(len,dy);
    const edge=(a,b,m,t)=>{
      const r=wide?{rz:Math.atan2(dy,len)}:{rx:-Math.atan2(dy,len)};
      at(wide?d:b,a,wide?b:d,m,(x+u)/2,(y+h)/2+t,(z+v)/2,{...r,cast:false});
    };
    edge(.29,.071,rim,-.16);
    edge(.045,.085,led,-.332);
    if(!glass)return;
    const g=at(wide?len:.014,1.39,wide?.014:len,pane,(x+u)/2,(y+h)/2+.388,(z+v)/2);
    if(dy){
      // Shear the pane so both ends stay plumb at the landings.
      g.updateMatrix();
      g.matrix.elements[wide?1:9]=dy;
      g.matrixAutoUpdate=false;
    }
    edge(.046,.055,steel,1.09);
    const n=Math.ceil(len/1.45);
    for(let i=0;i<=n;i++){
      const t=i/n,ax=x+(u-x)*t,az=z+(v-z)*t,ay=y+dy*t;
      at(.017,1.31,.017,frost,ax,ay+.389,az);
      if(!low)for(const k of [-.07,-.21])at(.045,.045,.045,steel,ax,ay+k,az);
    }
  }
  function stairs(s,wide,base,cross,w){
    const t=s.h/s.half/2,b=s.step*s.half;
    const pos=(a,y,z=cross-w/2)=>wide?[a,z,a+b,z,y,y+s.h/2]:[z,a,z,a+b,y,y+s.h/2];
    const put=(a,l,y,h,m)=>at(wide?l:w,h,wide?w:l,m,wide?a:cross,y,wide?cross:a);
    for(let j=0;j<2;j++){
      const a=s.a+j*(b+s.mid),y=base+j*s.h/2;
      for(let i=0;i<s.half;i++){
        const p=a+s.step*(i+.5),q=y+t*(i+1);
        put(p,s.step,q-.188,.376,frost);
        put(p-s.step*.5+.028,.058,q-.011,.026,steel);
      }
      guard(...pos(a,y),wide);
      guard(...pos(a,y,cross+w/2),!wide);
      if(!j){
        const p=a+b,h=y+s.h/2;
        put(p+s.mid/2,s.mid,h-.145,.29,frost);
        for(const k of [-1,1]){
          const z=cross+k*w/2;
          guard(...(wide?[p,z,p+s.mid,z]:[z,p,z,p+s.mid]),h,h,wide?k<0:k>0);
        }
      }
      // Smooth invisible picking surface, one draw per run instead of
      // keeping every tread out of the static batch.
      if(f===(wide?2:1)){
        const m=flat(0xffffff);
        m.colorWrite=false;m.depthWrite=false;
        const angle=Math.atan2(t,s.step),d=Math.hypot(b,s.h*.5);
        const pick=panel(w,d,m,(wide?a+b/2:cross)+ox,y+s.h*.25-y0,wide?cross:a+b/2);
        pick.rotation.order="YXZ";
        pick.rotation.set(-pi/2-angle,wide?pi/2:0,0);
        c.floor(pick);
        if(!j)c.floor(panel(wide?s.mid:w,wide?w:s.mid,m,(wide?a+b+s.mid/2:cross)+ox,s.h/2,wide?cross:a+b+s.mid/2,{rx:-pi/2}));
      }
    }
  }
  // The stair nearest the wall has a handrail. On the open side use glass.
  stairs(first,false,0,-5.56,2.62);
  stairs(second,true,Y[2],7.21,2.22);
  for(const y of [0,Y[2],Y[3]]){
    const a=y===Y[3]?-4.25:-6.87;
    guard(y===0?-4.25:a,-2.68,6.31,-2.68,y);
    guard(6.31,-2.68,6.31,-1.68,y);
    if(f!==1&&y===Y[2])guard(-6.87,6.1,-4.25,6.1,y);
    if(y===Y[3])guard(-4.25,8.35,6.31,8.35,y);
    if(y===Y[3])guard(a,-2.68,a,8.35,y);
  }
  for(const y of [Y[2],Y[3]]){
    const walk=f!==1&&y===y0;
    timber(-6.87,6.31,-8.35,-2.68,y,walk);
    if(y===Y[3])timber(-6.87,-4.25,-2.68,6.1,y,walk);
    timber(-6.87,-4.25,6.1,8.35,y,walk);
    timber(6.31,11.75,-8.35,8.35,y,walk);
  }
  // The lit translucent screen extends past the lower landing, never a
  // painted floor on the stairwell. Small skylights break up the top void.
  function screen(x,u,y,h){
    panel(u-x,h,wallLamp,ox+(u+x)/2,y+h/2-y0,8.347,{ry:pi});
    const n=Math.ceil((u-x)/2.21);
    for(let i=0;i<=n;i++)at(.046,h,.065,frost,x+(u-x)*i/n,y+h/2,8.302);
  }
  screen(-6.87,6.31,-4.8,Y[2]+4.8);
  screen(f===1?-6.87:-4.25,6.31,Y[2],Y[3]-Y[2]);
  for(const y of [-3.85,0,Y[2],Y[3]]){
    if(f!==1&&y===Y[3])continue;
    at(13.18,.084,.11,steel,-.28,y,8.247);
  }
  at(13.18,.27,16.7,rim,-.28,-4.91,0);
  at(13.18,.18,5.66,frost,-.28,-4.23,-5.52);
  guard(-6.87,-2.68,6.31,-2.68,-4.14);
  at(13.18,5.2,.17,white,-.28,-2.43,-8.377);
  // Reflected light on the east and west cores.
  for(const [x,ry] of [[-6.85,pi/2],[6.341,-pi/2]]){
    for(let j=1;j<3;j++)faces(x,2.21,Y[j],7.73,Y[j+1]-Y[j],3,ry);
  }
  faces(-6.85,3.32,-4.817,9.94,4.817,4,pi/2);
  faces(6.341,3.32,-4.817,9.94,4.817,4,-pi/2);
  for(const [x,z,w,d] of [[-.28,-5.52,13.18,5.66],[8.92,0,5.18,16.7],[-5.56,1.71,2.62,8.78]]){
    at(w,.12,d,white,x,16.68,z);
  }
  at(2.62,.12,2.25,white,-5.56,16.68,7.225);
  at(10.56,.075,10.98,wallLamp,1.03,16.71,2.83);
  for(let i=0;i<9;i++){
    at(10.56,.218,.079,frost,1.03,16.53,-2.68+i*1.37);
    at(.076,.21,10.98,frost,-4.25+i*1.32,16.47,2.83);
  }
  for(let j=1;j<=3;j++){
    const y=[0,Y[2]-.31,Y[3]-.31,16.57][j];
    at(13.34,.05,.051,led,-.24,y,-8.09);
    for(let i=0;i<8;i++)for(const z of [-7.15,-3.55]){
      at(.144,.039,.144,steel,-5.62+i*1.86,y-.01,z);
      at(.118,.046,.118,led,-5.62+i*1.86,y-.019,z);
    }
  }
  function lift(x,y,z,title){
    at(2,2.83,.12,rim,x,y+1.415,z);
    for(const s of [-1,1]){
      at(.78,2.42,.1,steel,x+.397*s,y+1.21,z-.08);
      at(.019,2.46,.03,led,x+.82*s,y+1.23,z-.13);
    }
    at(.105,.22,.05,shade,x+.905,y+1.22,z-.092);
    at(.046,.055,.012,gold,x+.905,y+1.26,z-.119);
    print(x,y+2.629,z-.071,1.51,.34,title,pi);
  }
  function reception(){
    // Wood underfoot at the entrance, with a metal counter and glazed
    // archive wall to the visitor's right. Only the window tints at night.
    timber(-6.87,11.75,-8.35,-2.68,0,true);
    timber(6.31,11.75,-2.68,8.35,0,true);
    at(13.44,.15,13.76,white,-.19,-4.97,1.51);
    at(.15,21.45,16.7,white,-6.95,5.94,0);
    at(.1,21.45,9.98,white,6.445,5.94,3.36);
    at(13.26,5.94,.14,white,-.28,13.892,8.415);
    faces(-.28,8.336,11.05,13.15,5.59,4,pi);
    for(let i=1;i<=3;i++)faces(-6.837,-5.513,Y[i],5.66,i===3?5.52:Y[i+1]-Y[i],2,pi/2);
    faces(9.02,-1.677,0,5.44,5.03,2,pi);
    faces(11.726,-5.01,0,6.71,5.01,2,-pi/2);
    faces(6.33,1.86,-4.74,6.82,3.98,3,-pi/2);
    faces(-.28,-8.325,Y[2],13.14,5.66,6,0);
    faces(-.28,-8.325,Y[3],13.14,5.59,6,0);
    at(18.62,21.45,.11,white,2.44,5.94,-8.40);

    at(5.44,16.54,7.76,frost,9.088,8.27,2.27);
    at(5.44,11.1,2.25,frost,9.088,5.55,7.225);
    at(5.44,16.54,.17,white,9.088,8.27,-1.58);
    at(.17,16.54,16.7,frost,11.82,8.27,0);
    lift(7.79,0,-1.687,sculpture);
    lift(10.15,0,-1.687,light);
    link("lift",7.79,-2.56,sculpture,"gw-moa");
    link("express",10.15,-2.56,light,"gw-moalight");
    partition(6.31,11.75,-1.84,8.35);
    // The two side cores take up part of the footprint. A return wall
    // closes the service side without cutting across the public path.
    partition(-11.75,-6.87,-8.35,8.35);
    solid(-4.26,6.33,-2.71,8.35);
    solid(-6.87,-4.25,8.22,8.35);
    at(.028,1.07,2.21,pane,-4.25,Y[2]+.54,7.22);
    at(.09,.05,2.27,steel,-4.25,Y[2]+1.1,7.22);
    at(2.67,.068,.14,steel,-5.58,Y[2]+1.1,8.23);
    print(-5.55,Y[2]+1.63,8.19,1.166,.28,sculpture,pi);
    link("steps",-5.57,6.51,sculpture,"gw-moa","stairs");
    const graphite=mat(0x273237),cream=mat(0xb8b6ac,.39);
    for(let i=0;i<6;i++){
      const x=-2.03+1.24*i;
      at(1.23,4.97,.198,cream,x,2.49,-8.217);
      faces(x,-8.099,0,1.24,4.964,1,0);
      for(let j=0;j<5;j++){
        at(1.22,.025,.48,steel,x,.78+j*.772,-7.942);
        if(i>2||i<1)for(let k=0;k<3;k++)at(.68,.045,.255,k===1?dim:frost,x-.08+k*.065,.82+j*.772+k*.046,-7.98);
      }
      at(1.22,4.9,.018,pane,x,2.48,-7.687);
      at(.012,4.9,.021,steel,x-.613,2.48,-7.68);
    }
    const desk=1.17;
    at(7.78,.154,1.02,shade,desk,.077,-6.18);
    at(7.98,.825,1.086,rim,desk,.516,-6.18);
    at(8.06,.085,1.15,cream,desk,.943,-6.18);
    at(7.91,.216,.046,frost,desk,1.072,-5.67);
    at(8.02,.054,.325,cream,desk,1.182,-5.71);
    at(7.92,.015,.021,led,desk,1.152,-5.63);
    for(const x of [-.78,3.43]){
      at(.192,.026,.18,graphite,x,1.01,-6.056);
      at(.043,.285,.047,graphite,x,1.155,-6.09);
      at(.56,.339,.041,graphite,x,1.354,-6.119,{rx:-.18,cast:false});
    }
    for(let i=0;i<8;i++)at(.32,.015,.23,i%2?frost:shade,1.16+.008*i,1.218+.015*i,-5.721);
    const hint=L("안내","Information");
    print(3.43,.659,-5.628,1.13,.274,hint,0,"#28383b","#cad1c8");
    solid(-2.92,5.23,-8.35,-5.55);
    ao(desk,-5.352,8.04,.556);
    ao(1.03,-3.016,10.52,.67,0,pi);
    ao(-6.49,-5.55,5.58,.76,0,pi/2);
    ao(11.36,-5.1,6.13,.77,0,-pi/2);
    ao(2.48,-8.07,18.48,.56);
    ao(9.011,-2.108,5.33,.566,0,pi);
    const ink=tex(512,768,(g,w,h)=>{
      const a=g.createLinearGradient(0,h,w,0);
      a.addColorStop(0,"#112f60");a.addColorStop(.45,"#0048bf");a.addColorStop(1,"#197dd4");
      g.fillStyle=a;g.fillRect(0,0,w,h);
      g.font="bold 131px sans-serif";g.fillStyle="white";g.fillText("MoA",42,164);
      g.font="bold 25px sans-serif";g.fillText("SNU MUSEUM OF ART",48,219);
      for(let i=0;i<31;i++){
        g.beginPath();g.moveTo(-3,342+i*18);
        g.bezierCurveTo(199,459+i*7,215,148+i*24,520,383+i*9);
        g.lineWidth=3.6;g.strokeStyle=i===15?"#ffde77":"#c8efffa3";g.stroke();
      }
      g.font="bold 51px sans-serif";g.fillText("1F",43,731);
    });
    panel(2.36,3.54,flat(0xffffff,ink),-6.799,2.329,-4.875,{ry:pi/2});
    at(.11,3.54,2.36,shade,-6.86,2.329,-4.875);
    // A 3.32 m opening and a 2.12 m pair of sliding doors on the
    // same axis as the exterior. Glazing suggests the stone forecourt.
    panel(3.34,3.14,wallLamp,11.702,1.57,-4.78,{ry:-pi/2});
    for(const z of [-6.44,-5.84,-4.78,-3.72,-3.12])at(.102,3.153,.056,steel,11.63,1.577,z);
    for(const y of [.055,2.62,3.123])at(.118,.074,3.36,steel,11.62,y,-4.78);
    for(const z of [-4.89,-4.67])at(.045,.71,.036,shade,11.54,1.179,z);
    print(11.597,2.87,-4.78,1.44,.35,L("나가는 곳","Exit"),-pi/2);
    spot({id:"exit",x:10.53,z:-4.78,r:.694,n:L("미술관 나가기","Leave MoA"),fn(){Rooms.close();return false;}});
  }
  // Follow the long section rather than cloning one level. Ten tiers climb
  // with the cantilever, with two half risers per row in the centre aisle.
  function theatre(){
    const front=15.18,start=11.75,end=30.5;
    timber(start,front,-12.1,12.1,y0,true,white);
    at(2.02,.42,9.96,dim,12.76,y0+.21,0);
    at(.22,4.8,9.93,white,11.86,y0+2.4,0);
    at(.05,.055,9.68,led,12,y0+4.72,0);
    at(.044,.04,9.94,led,13.778,y0+.36,0);
    solid(ox+start,ox+13.8,-4.99,4.99);
    const slides=[0xffffff,0xffbc91,0xaedbff];
    const slide=tex(1024,512,(g,w,h)=>{
      g.fillStyle="#0b293e";g.fillRect(0,0,w,h);
      const r=rand(135);
      for(let j=0;j<6;j++){
        g.fillStyle=["#3f6579","#527c85","#77a198","#97b7ad","#c1b488","#e5c888"][j];
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<=w;x+=2)g.lineTo(x,152+j*59+Math.sin(x*.008+j)*34+Math.sin(x*.019+j*1.3)*17+Math.sin(x*.112+j)*2+r()*7);
        g.lineTo(w,h);g.fill();
      }
      g.fillStyle="#fff5dd";g.font="bold 54px sans-serif";g.fillText("MoA",55,93);
      g.beginPath();g.arc(811,134,62,0,pi*2);g.fill();
      g.strokeStyle="#152b38";g.lineWidth=10;
      g.beginPath();g.moveTo(260,248);g.lineTo(764,248);g.lineTo(764,404);g.lineTo(260,306);g.closePath();g.fill();g.stroke();
      g.fillStyle="#152b38";g.fillRect(446,348,140,102);
      g.lineWidth=7;
      for(let i=0;i<10;i++){
        g.beginPath();g.moveTo(260+i*50,255);g.lineTo(310+i*50,301);g.lineTo(260+i*50,301);g.closePath();g.stroke();
      }
    });
    const art=flat(slides[c.visitData.slide||0],slide);
    panel(8.5,4.01,art,ox+12.003,2.594,0,{ry:pi/2});
    const side=tex(128,256,(g,w,h)=>{
      g.fillStyle="#b68e67";g.fillRect(0,0,w,h);
      const r=rand(99);
      for(let i=0;i<140;i++){
        g.fillStyle=i%3?"#d095631d":"#5029002b";
        g.fillRect(r()*w,0,1.1,h);
      }
      g.fillStyle="#4829138c";g.fillRect(0,0,1,h);
    },6,1);
    const timberWall=mat(0xf7e4cd,.74,{map:side});
    for(const s of [-1,1]){
      solid(ox+front,ox+end,1.17*s,12.1*s);
      faces(22.84,10.15*s,y0,15.34,5.32,4,s>0?pi:0,timberWall);
      for(let i=0;i<5;i++){
        at(2.78,.107,.11,led,16.67+i*2.94,y0+4.96,6.63*s);
        at(.19,5.12,.18,white,16.21+i*2.98,y0+2.56,9.952*s);
        at(.17,5.72,.19,white,17.48+i*2.98,y0+2.6,9.928*s,{rz:.51*s,cast:false});
      }
    }
    const leather=mat(0x624333,.42),edge=mat(0xb08a63);
    for(let i=0;i<10;i++){
      const x=front+(i+.5)*1.16,y=y0+(i+1)*.284;
      for(const s of [-1,1]){
        at(1.16,y-y0+.24,10.90,edge,x,(y0+y-.24)/2,6.62*s);
        at(.025,.021,8.46,edge,x-.565,y-.025,5.42*s);
        for(let j=0;j<12;j++){
          const z=s*(1.68+.656*j);
          at(.48,.401,.535,edge,x,y+.201,z);
          at(.528,.078,.538,leather,x-.03,y+.44,z);
          at(.091,.435,.543,j%4===0?edge:leather,x+.236,y+.63,z,{rz:-.11,cast:false});
        }
      }
      for(const k of [-1,1]){
        const tx=x+k*.29,ty=y+(k-1)*.071;
        at(.58,ty-y0+.21,2.34,edge,tx,(ty+y0-.21)/2,0);
        at(.054,.006,2.34,leather,tx-.241,ty+.002,0);
        for(const s of [-1,1])at(.033,.038,.188,gold,tx-.289,ty-.063,s*.974);
      }
    }
    const top=26.78;
    timber(top,end,-12.1,12.1,y0+2.84,true,dim);
    // A smooth picking ramp follows the same flight as the camera.
    const m=flat(0);m.colorWrite=false;m.depthWrite=false;
    const pick=c.floor(panel(2.34,Math.hypot(11.6,2.84),m,ox+20.98,1.42,0));
    pick.rotation.order="YXZ";pick.rotation.set(-pi/2-Math.atan2(2.84,11.6),pi/2,0);
    for(let i=0;i<10;i++){
      const x=13.53+i*1.727;
      at(.103,.138,19.78,white,x,y0+5.306,0);
      for(const z of [-6.47,-2.67,1.14,4.9,8.36]){
        at(.17,.085,.159,steel,x,y0+5.202,z);
        at(.103,.022,.105,gold,x,y0+5.153,z);
      }
    }
    for(const s of [-1,1]){
      at(17.9,.095,.174,frost,21.04,y0+5.07,4.216*s);
      at(17.67,.041,.091,gold,21.12,y0+5.003,4.216*s);
    }
    const back=mat(0x896344);
    at(.35,2.49,21.4,back,30.312,y0+4.08,0);
    solid(ox+30.1,ox+end,-12.1,12.1);
    spot({id:"auditorium",x:ox+26.34,z:0,r:.8,n:L("스크린 색 바꾸기","Tint the projection"),fn(){
      c.visitData.slide=((c.visitData.slide||0)+1)%slides.length;
      art.color.setHex(slides[c.visitData.slide]);
      return [L("한낮의 미술관","MoA at noon"),L("해 질 녘 미술관","MoA at dusk"),L("새벽의 미술관","MoA at dawn")][c.visitData.slide];
    }});
  }
  // A playful original exhibit. The coloured fragments are at different
  // depths, but align as the campus gate from the brass ring at eye height.
  function suspended(){
    timber(11.75,30.5,-12.1,12.1,y0,true);
    for(let j=0;j<8;j++){
      const x=12.753+j*2.385;
      at(.11,.098,20.42,steel,x,y0+5.389,0);
      for(const s of [-1,1]){
        at(.104,.079,3.93,shade,x,y0+5.18,6.07*s);
        for(let k=0;k<3;k++)at(.074,.021,.59,led,x,y0+5.13,(4.9+1.16*k)*s);
      }
    }
    for(const s of [-1,1]){
      at(.16,.42,.69,steel,22.18,y0+.21,7.45*s);
      at(.16,.42,.69,steel,24.83,y0+.21,7.45*s);
      at(3.66,.115,.73,dim,23.505,y0+.47,7.45*s);
      solid(ox+21.675,ox+25.335,7.08*s,7.82*s);
    }
    const ref=13.67;
    const band=flat(0xffffff);band.color=colour.color;
    const shape=[
      [-2.1,.56,-2.1,3.82,.25],[-1.56,.56,-1.56,3.82,.196],
      [-2.21,3.82,-.91,3.82,.22],[-2.2,3.23,-1.37,3.23,.129],
      [-2.22,2.87,-1.36,2.87,.116],[-1.36,.55,.54,2.56,.528],
      [.54,2.56,2.44,.55,.528]
    ];
    const wire=mat(0x5b6a6d);
    const r=rand(1135);
    for(const [u,y,v,h,width] of shape){
      const length=Math.hypot(v-u,h-y),n=Math.ceil(length/.139);
      for(let i=0;i<n;i++){
        const t=(i+.5)/n,k=.394+.81*r(),z=k*(u+(v-u)*t);
        const cy=1.56+k*(y+(h-y)*t-1.56),x=ref+11.72*k;
        const depth=.089*k;
        at(depth,width*k,length/n*k*.944,band,x,y0+cy,z,{rx:-Math.atan2(h-y,v-u),cast:false});
        if(!low)at(.008,5.24-cy,.008,wire,x,y0+2.62+cy/2,z);
      }
    }
    at(10.54,.154,6.51,shade,23.17,y0+.077,0);
    at(10.48,.033,6.42,steel,23.17,y0+.166,0);
    at(10.54,.075,6.5,shade,23.17,y0+5.24,0);
    for(let j=0;j<7;j++)at(10.44,.034,.014,led,23.17,y0+.187,2.92-j*.976);
    for(const s of [-1,1]){
      at(.024,.033,6.52,band,23.17+s*5.262,y0+.12,0);
      at(10.54,.033,.026,band,23.17,y0+.12,s*3.256);
    }
    solid(ox+17.89,ox+28.45,-3.27,3.27);
    c.add(new T.Mesh(new T.RingGeometry(.44,.513,low?32:64),gold),ox+ref,.009,0,{rx:-pi/2,cast:false});
    at(.184,.011,.091,gold,ref+.53,y0+.005,0);
    for(const s of [-1,1])at(.113,.014,.053,gold,ref+.598,y0+.007,s*.041,{ry:s*.68,cast:false});
    spot({id:"align",x:ox+ref,z:0,r:.48,n:L("정문 맞춰 보기","Line up the gate"),fn(){
      Rooms.setCam("focus");return false;
    }});
  }
  if(f>1){
    const east=11.75,upper=f===3,back=12.1;
    const cool=mat(upper?0x303543:0xeeeae1);
    const wall=upper?mat(0x434349):white;
    timber(-29.5,-6.87,-back,back,y0,true,upper?dim:wood);
    timber(-6.87,east,-back,-8.35,y0,true);
    timber(-6.87,east,8.35,back,y0,true);
    const blocks=(x,u,z,v)=>partition(ox+x,ox+u,z,v);
    const trim=(x,u,z,v)=>solid(ox+x,ox+u,z,v);
    at(4.88,21.48,16.7,white,-9.31,5.99,0);
    blocks(-11.75,-6.87,-8.35,8.35);
    at(5.43,21.48,7.73,white,9.095,5.99,2.215);
    blocks(6.31,11.75,-1.84,6.11);
    // Two cores, with a public corridor along both sides of the opening.
    // A stair transfer should arrive at its actual landing.
    if(upper){
      trim(-4.25,6.31,-2.68,8.35);
      at(.11,5.14,2.25,wall,-4.25,y0-2.56,7.22);
      link("down",7.04,7.21,sculpture,"gw-moa","stairs");
      print(7.43,y0+1.87,6.126,1.16,.28,sculpture);
    }else{
      trim(-6.87,6.31,-2.68,6.1);
      blocks(-4.25,8.84,8.334,8.363);
      blocks(8.74,8.84,6.1,8.35);
      at(2.54,5.8,.088,white,7.57,y0+2.89,8.35);
      at(.09,5.72,2.35,white,8.79,y0+2.86,7.229);
      print(8.709,Y[3]+1.633,7.21,1.113,.264,light,-pi/2);
      at(.072,5.6,2.55,frost,8.79,Y[3]+2.8,7.21);
      faces(8.731,7.21,Y[3],2.24,5.54,1,-pi/2);
      print(-5.53,y0+1.63,6.153,1.094,.265,lobby);
      link("down",-5.55,8.292,lobby,"gw-moalobby","stairs");
      link("steps",7.02,7.21,light,"gw-moalight","stairs");
      // The outer face of the screen is visible from the rear corridor.
      panel(10.54,Y[3]-Y[2],wallLamp,ox+1.03,(Y[3]-Y[2])/2,8.378);
      guard(-4.25,8.35,8.74,8.35,Y[2]);
    }
    for(let j=1;j<=3;j++)if(j!==f){
      at(18.76,5.67,.12,white,2.46,Y[j]+2.837,-8.418);
      at(.138,5.88,5.71,white,11.788,Y[j]+2.788,-5.5);
      at(5.52,5.6,.133,white,9.06,Y[j]+2.77,8.38);
      faces(-.28,-8.347,Y[j],13.17,j===3?5.52:Y[j+1]-Y[j],5,0);
    }
    if(!upper){
      at(13.22,5.86,.16,white,-.28,Y[3]+2.89,8.43);
      faces(-.28,8.335,Y[3],13.18,5.55,4,pi);
    }else{
      at(2.627,5.8,.15,white,-5.559,Y[2]+2.89,8.41);
      faces(-5.56,8.321,Y[2],2.61,Y[3]-Y[2],1,pi);
    }
    // For the current gallery the two end walls and roof are the full span.
    const top=upper?16.665:Y[3]-.33,H=top-y0;
    // Keep the skylight and the whole last flight open up to the roof.
    const right=upper?6.31:8.91;
    at(22.63,.143,24.2,cool,-18.185,top+.04,0);
    at(30.5-right,.143,24.2,cool,(30.5+right)/2,top+.04,0);
    for(const s of [-1,1])at(right+6.87,.143,3.75,cool,(right-6.87)/2,top+.04,10.225*s);
    at(.17,H,24.2,wall,30.57,y0+H/2,0);
    at(.17,H,24.2,wall,-29.575,y0+H/2,0);
    for(const s of [-1,1]){
      at(60,H,.175,wall,.5,y0+H/2,s*(back+.076));
      for(let k=0;k<3;k++){
        const x=k*20-19.5;
        panel(20,H,hills,ox+x,H/2,s*12.05,{ry:s>0?pi:0});
      }
      for(let i=0;i<15;i++){
        const x=-27.5+i*4;
        at(.162,Math.hypot(H-.43,4),.157,frost,x,y0+H/2,s*11.919,{rz:(i%2?1:-1)*Math.atan2(4,H-.43),cast:false});
        at(.13,H,.143,frost,x+2,y0+H/2,s*11.934);
      }
      for(const y of [.192,H-.202])at(60,.386,.326,frost,.5,y0+y,s*11.862);
      trim(-29.5,30.5,11.67*s,12.1*s);
      at(4.84,.127,.18,steel,-9.31,y0+.066,8.407*s);
      faces(-9.31,8.381*s,y0,4.876,H,2,s>0?0:pi);
    }
    lift(8.81,y0,-1.716,lobby);
    link("lobby",8.81,-2.6,lobby,"gw-moalobby");
    faces(11.846,2.25,y0,7.65,H,3,pi/2);
    faces(9.094,6.107,y0,5.39,H,2,0);
    faces(9.097,-1.669,y0,5.39,H,2,pi);
    faces(-6.832,-5.51,y0,5.62,H,2,pi/2);
    for(let k=0;k<3;k++){
      const x=k*20-19.5;
      for(const z of [-9.24,9.24]){
        at(19.93,.098,.094,steel,x,top-.14,z);
        at(19.72,.048,.082,led,x,top-.21,z);
      }
    }
    for(let i=0;i<11;i++){
      const x=-29.24+i*1.72;
      at(.067,.22,21.1,upper?shade:frost,x,top-.141,0);
      for(const s of [-1,1])at(.038,.048,6.51,led,x,top-.262,4.117*s);
    }
    // Place names at both approaches to orient visitors stepping off the stairs.
    for(const d of [-1,1]){
      print(-9.34,y0+1.66,8.405*d,2.66,.55,upper?light:sculpture,d>0?0:pi);
    }
    ao(-11.986,0,16.69,.458,y0,-pi/2);
    ao(12.16,2.23,7.816,.791,y0,pi/2);
    if(upper)suspended();else theatre();
  }
  if(f===1){
    reception();
    scene.add(new T.HemisphereLight(0xf3fbff,0xe4eaf0,1.47));
    const sun=new T.DirectionalLight(0xfff4e4,1.4);
    sun.position.set(8,6,3);scene.add(sun);
    const fill=new T.DirectionalLight(0xd6eeff,1.39);
    fill.position.set(-4,4,-6);scene.add(fill);
    c.host({key:"gw-moalobby",role:"grad",top:"#2e446b",x:5.75,z:-6.21,dir:.56,
      name:L("미술관 안내","Museum information"),
      lines:[L("파란 포스터 앞에서 왼쪽으로 꺾으면 2층 계단이에요.","Turn left at the blue poster for the stairs to 2F."),
        L("2층에서 바꾼 조각의 색으로 3층의 빛도 물들어요.","The colour you choose for the sculpture on 2F also lights up 3F.")]});
    solid(5.556,5.945,-6.397,-6.02);
  }
}
Rooms.register("gw-moalobby",{
  dong:"151",first:true,batch:true,icon:"🎨",n:L("미술관 1층  중앙홀","MoA 1F  Atrium"),
  sub:L("유리 난간을 따라 계단을 올라 보세요","Follow the glass railing up the stairs"),
  bounds:{x0:-11.75,x1:11.75,z0:-8.35,z1:8.35},h:Y[2],
  spawn:{x:8.17,z:-4.78,cam:1.928,pitch:-.106},
  liftSpawn:{x:8.51,z:-3.98,cam:1.35,pitch:-.09},
  stairsFrom:{"gw-moa":{x:-5.55,z:7.05,cam:0,pitch:.46}},
  level(x,z,smooth){return x<-4.25?rise(first,z,smooth):0;},
  cams:[
    {id:"climb",n:L("계단 오르기","Climb stairs"),walk:"steps",yaw:pi,pitch:.035},
    {id:"second",n:sculpture,use:"lift"},
    {id:"third",n:light,use:"express"},
    {id:"doors",n:L("출구 찾기","Find exit"),walk:"exit",yaw:-pi/2,pitch:-.24}
  ],
  build(c){hall(c,1);}
});
for(const upper of [false,true]){
  const id=upper?"gw-moalight":"gw-moa",other=upper?"gw-moa":"gw-moalight";
  Rooms.register(id,{
    dong:"151",first:true,batch:true,icon:"🎨",
    n:upper?L("미술관 3층  빛의 숲","MoA 3F  Forest of Light"):L("미술관 2층  매듭","MoA 2F  Knot"),
    sub:upper?L("빛의 숲 사이로 걸어 보세요","Walk between the hanging lights"):
      L("매듭의 색을 바꿔 3층으로 가져가세요","Pick a colour for the knot and take it upstairs"),
    bounds:{x0:X-29.5,x1:X+30.5,z0:-12.1,z1:12.1},h:5.32,far:91,
    level:upper?null:(x,z,smooth)=>{
      x-=X;
      if(x>=15.18&&Math.abs(z)<1.18){
        const t=Math.min(20,(x-15.18)/.58);
        return (smooth?t:Math.ceil(t))*.142;
      }
      if(z>=6.1&&z<8.35&&x<8.8)return rise(second,x,smooth);
      return 0;
    },
    liftSpawn:{x:5.768,z:-6.13,cam:2.138,pitch:-.084},
    liftFrom:{"gw-moalobby":{x:X+8.82,z:-4.224,cam:1.17,pitch:-.076}},
    stairsFrom:upper?{"gw-moa":{x:X+8.37,z:8.593,cam:-1.213,pitch:.034}}:{
      "gw-moalobby":{x:X-5.55,z:6.68,cam:-1.619,pitch:-.31},
      "gw-moalight":{x:X+7.52,z:7.21,cam:1.57,pitch:.461}
    },
    spawn:{x:0,z:5.5,cam:0,pitch:-.035},
    cams:[
      {id:"side",n:upper?L("숲길","Path"):L("옆모습","Side"),pos:upper?[2,1.65,3]:[3.7,1.75,1.8],look:[0,1.9,-1.35]},
      {id:"colour",n:L("물들이기","Tint"),use:"palette"},
      {id:"motion",n:upper?L("파동","Wave"):L("회전","Turn"),use:upper?"wave":"sculpture"},
      {id:"lift",n:upper?L("2층 직행","2F lift"):L("3층 직행","3F lift"),use:"lift"},
      upper?{id:"ring",n:L("바닥의 원","Ring"),walk:"align",yaw:-pi/2,pitch:-.057}:
        {id:"tiers",n:L("계단 강의실","Hall"),walk:"auditorium",yaw:pi/2,pitch:.128},
      upper?{id:"down",n:L("2층 계단","↓ 2F"),walk:"down",yaw:pi/2,pitch:.33}:
        {id:"climb",n:L("3층 계단","↑ 3F"),walk:"steps",yaw:-pi/2,pitch:-.021},
      {id:"home",n:L("1층 직행","1F lift"),use:"lobby"},
      upper?{id:"focus",n:L("숨은 정문","Gate"),pos:[X+13.67,1.56,0],look:[X+25.39,2.23,0]}:
        {id:"down",n:L("1층 계단","↓ 1F"),walk:"down",yaw:0,pitch:-.025}
    ],
    build(c){
      const {TH:T,scene,mat,tex,box,cyl,panel,solid,spot,low,visitData:data}=c;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const steel=mat(0x263036,.35,{metalness:.34}),ash=mat(0xb97e50,.6),white=mat(0xe4e1d7);
      const led=flat(0xffefce),off={cast:false},sides=[-1,1];
      const colors=[0xff542d,0x14cbbd,0x9664ff];
      const names=[L("노을빛","Sunset"),L("청록빛","Teal"),L("보랏빛","Violet")];
      data.hue??=0;
      const accent=upper?flat(colors[data.hue]):mat(colors[data.hue],.26,{metalness:.18});
      scene.add(new T.HemisphereLight(upper?0xbddaff:0xfffaf1,0xd2c2af,upper?.92:1.42));
      const sun=new T.DirectionalLight(0xfff5d9,2);
      sun.position.set(-4,7,-5);scene.add(sun);
      if(!low){
        sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
        Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-9,top:9,near:.1,far:24});
        sun.shadow.normalBias=.018;sun.shadow.bias=-.0003;
      }
      const fill=new T.DirectionalLight(0xffede1,upper?.54:1.35);
      fill.position.set(4,4,6);scene.add(fill);
      // A translucent channel-glass screen with ridgelines behind it.
      const hills=flat(0xffffff,tex(low?768:1536,384,(g,w,h)=>{
        g.scale(w/1536,1);
        const sky=g.createLinearGradient(0,0,0,h);
        sky.addColorStop(0,"#8ac4e6");sky.addColorStop(.6,"#fff5dd");sky.addColorStop(1,"#80938b");
        g.fillStyle=sky;g.fillRect(0,0,1536,h);
        for(let j=0;j<5;j++){
          g.fillStyle=["#99b4c4","#7fa4a8","#658887","#4c716d","#305452"][j];
          g.beginPath();g.moveTo(0,h);
          for(let x=0;x<=1536;x+=2){
            const y=138+j*48+46*Math.sin(.006*x+j*1.3)+21*Math.sin(.021*x+j)+6*Math.sin(.054*x)+j*Math.cos(.71*x);
            g.lineTo(x,y);
          }
          g.lineTo(1536,h);g.fill();
        }
        for(let x=0;x<1536;x+=24){
          g.fillStyle="#e2fcff45";g.fillRect(x,0,21,h);
          g.fillStyle="#ffffff91";g.fillRect(x,0,2,h);
          g.fillStyle="#28454c60";g.fillRect(x+22,0,2,h);
        }
      }));
      hall(c,upper?3:2,hills,accent);
      const glow=flat(0xffffff,tex(128,128,g=>{
        const grad=g.createRadialGradient(64,64,0,64,64,64);
        grad.addColorStop(0,upper?"#ffffffa8":"#121622b0");grad.addColorStop(1,upper?"#ffffff00":"#12162200");
        g.fillStyle=grad;g.fillRect(0,0,128,128);
      }));
      glow.transparent=true;glow.depthWrite=false;
      if(upper)glow.blending=T.AdditiveBlending;
      let last="";
      function daylight(){
        const h=PlayKit.hour(),wet=PlayKit.rain(),night=h<6||h>=19,dusk=h<8||h>=17;
        const key=[wet,night,dusk].join();
        if(key===last)return;
        last=key;
        hills.color.setHex(night?0x213250:wet?0x97adb8:dusk?0xffb07a:0xffffff);
        sun.color.setHex(wet||night?0xafccff:dusk?0xffac70:0xfff5d9);
        sun.intensity=(night?.18:wet?.76:dusk?1.5:2.35)*(upper?.35:1);
        sun.position.x=h<12?-4:4;
      }
      daylight();
      let next=1;
      c.anim(t=>{if(t>next){daylight();next=t+1;}});
      // Existing exhibit fittings stay within the first gallery.
      for(const s of sides)box(.19,4.95,16,upper?mat(0x282b36):white,8.59*s,2.475,-.2,off);
      for(const s of sides)solid(8.475*s,8.8*s,-8.25,7.9);
      for(let i=-6;i<=6;i++){
        box(16,.14,.08,steel,0,4.91,i,off);
        if(i%2===0)for(const s of sides)box(5.8,.04,.061,led,4*s,4.816,i,off);
      }
      // Two recessed doors. Signs face the walker even at phone height.
      function sign(x,y,z,label,back){
        const map=tex(512,128,(g,w,h)=>{
          g.fillStyle="#17232d";g.fillRect(0,0,w,h);
          g.textAlign="center";g.font="bold 53px sans-serif";g.fillStyle="#fffce5";
          g.fillText(window.I18N?.lang==="en"?I18N.t(label):label,256,82,466);
        });
        panel(2.32,.58,flat(0xffffff,map),x,y,z,{ry:back?pi:-pi/2});
      }
      for(const back of [true,false]){
        const x=back?0:8.34,z=back?11.48:-6.12;
        const w=back?2.64:.42,d=back?.42:2.64;
        box(w,3.34,d,steel,x,1.67,z,off);
        for(const s of sides){
          box(back?1.08:.06,2.48,back?.06:1.08,mat(0x869298,.34,{metalness:.34}),
            back?s*.55:x-.23,1.25,back?z-.23:z+s*.55,off);
          box(back?.028:.06,2.48,back?.06:.028,led,back?s*1.115:x-.24,1.25,back?z-.24:z+s*1.115,off);
        }
        sign(back?0:x-.231,2.90,back?z-.231:z,back?L("나가는 곳","Exit"):upper?sculpture:light,back);
        solid(x-w/2-.08,x+w/2+.08,z-d/2-.08,z+d/2+.08);
      }
      spot({id:"exit",x:0,z:10.85,r:.52,n:L("미술관 나가기","Leave MoA"),fn(){Rooms.close();return false;}});
      spot({id:"lift",x:7.55,z:-6.12,r:.72,n:upper?sculpture:light,fn(){IndoorAccess.goFloor(id,other);return false;}});
      // A colour applied here also lights the other gallery until the visit ends.
      box(.78,.99,.6,steel,2.75,.495,3.5);
      for(let i=0;i<3;i++)cyl(.088,.088,.048,flat(colors[i]),2.52+i*.23,1.017,3.5,off);
      box(.73,.06,.02,accent,2.75,.84,3.81,off);
      solid(2.36,3.14,3.2,3.8);
      function colour(){
        const hex=colors[data.hue];accent.color.setHex(hex);
        if(upper)glow.color.setHex(hex);
      }
      colour();
      spot({id:"palette",x:2.75,z:3.88,n:L("작품 색 바꾸기","Change artwork colour"),fn(){
        data.hue=(data.hue+1)%3;colour();return names[data.hue];
      }});
      for(const s of sides){
        for(const d of sides)box(.13,.42,.7,steel,s*5.45+d,.21,4.25);
        for(let i=-2;i<=2;i++)box(2.8,.105,.146,ash,s*5.45,.47,4.25+i*.16);
        solid(s*5.45-1.4,s*5.45+1.4,3.85,4.65);
      }
      if(!upper){
        // A continuous enamel tube, balanced on a low turntable.
        panel(5,5,glow,0,.006,-1,{rx:-pi/2});
        cyl(1.68,1.68,.16,steel,0,.08,-1,{seg:48});
        cyl(1.6,1.6,.12,white,0,.22,-1,{seg:48});
        cyl(.13,.19,1.4,steel,0,.94,-1);
        const knot=c.add(new T.Mesh(new T.TorusKnotGeometry(1.02,.195,low?112:220,low?10:18,2,3),accent),0,1.99,-1);
        knot.userData.live=true;
        solid(-1.48,1.48,-2.48,.48);solid(-.82,.82,-2.68,.68);solid(-1.68,1.68,-1.82,-.18);
        let target=0;
        c.anim((t,dt)=>{knot.rotation.y+=(target-knot.rotation.y)*(1-Math.exp(-3*dt));});
        spot({id:"sculpture",x:0,z:.82,n:L("매듭 돌리기","Turn the knot"),fn(){
          target+=pi/3;return L("끊어지지 않는 한 줄이에요. 옆으로 걸으며 끝을 찾아보세요.","One continuous line. Walk around it and try to find an end.");
        }});
        // Reliefs made from overlapping wooden fins on opposite walls.
        for(const s of sides){
          box(.17,3.4,7,steel,s*7.79,2.36,-1,off);
          for(let i=0;i<48;i++){
            const h=1.6+1.19*Math.sin(.17*i+s);
            box(.27,h,.098,i%5===0?accent:ash,s*7.59,2.36+.29*Math.sin(.35*i),-4.19+.136*i,{ry:.26,cast:false});
          }
          solid(s*7.4,s*8,-4.5,2.5);
        }
        spot({id:"lighting",x:-7.2,z:-1,n:L("벽면 조명 전환","Switch wall lighting"),fn(){
          fill.intensity=fill.intensity>1?.45:1.35;
          return L("나무 사이로 보이는 색을 따라가 보세요.","Follow the colour between the wooden fins.");
        }});
      }else{
        // One animated instanced mesh. The centre aisle and two cross aisles
        // remain clear. Floor halos are cheap even with shadows disabled.
        const rows=[-4.35,-1.35,1.65],count=low?16:32;
        // Frosted tube, dim cap and bright tip in one small shared texture.
        accent.map=tex(32,128,(g,w,h)=>{
          const shade=g.createLinearGradient(0,0,0,h);
          for(const [stop,col] of [[0,"#434343"],[.23,"#777"],[.78,"#ddd"],[.95,"#fff"],[1,"#aaa"]])
            shade.addColorStop(stop,col);
          g.fillStyle=shade;g.fillRect(0,0,w,h);
          for(let i=0;i<4;i++){
            g.fillStyle="#ffffff4d";g.fillRect(1+i*8,0,1,h);
          }
        });
        const rods=c.add(new T.InstancedMesh(new T.CylinderGeometry(.033,.033,1,8),accent,6*count),0,0,0,off);
        rods.userData.live=true;rods.frustumCulled=false;
        rods.instanceMatrix.setUsage(T.DynamicDrawUsage);
        const tmp=new T.Object3D();
        for(const s of sides)for(const z of rows){
          box(4.9,.14,.85,steel,s*3.8,.07,z,off);
          box(4.9,.15,.85,steel,s*3.8,4.85,z,off);
          panel(7.6,3.3,glow,s*3.8,.007,z,{rx:-pi/2});
          solid(s*3.8-2.45,s*3.8+2.45,z-.425,z+.425);
        }
        let phase=0,running=true;
        function ripple(){
          let i=0;
          for(const s of sides)for(const z of rows)for(let j=0;j<count;j++){
            const f=j/(count-1),a=f*9+phase+s*z;
            const h=2.74+1.08*Math.sin(a)+.33*Math.cos(a*2+z);
            tmp.position.set(s*(1.48+4.64*f),4.79-h/2,z+.28*Math.sin(f*11));
            tmp.scale.y=h;tmp.updateMatrix();rods.setMatrixAt(i++,tmp.matrix);
          }
          rods.instanceMatrix.needsUpdate=true;
        }
        ripple();
        c.anim((t,dt)=>{if(running){phase+=dt*1.55;ripple();}});
        spot({id:"wave",x:1.25,z:1.65,n:L("파동 멈추기 또는 재생","Pause or resume the wave"),fn(){
          running=!running;return running?L("빛이 다시 흘러요.","The lights are moving again."):L("멈춘 파도 사이를 걸어 보세요.","Walk between the frozen waves.");
        }});
        for(const s of sides)for(let i=0;i<48;i++)
          box(.07,.04,.19,i%6?led:accent,s*7.91,2.29+1.22*Math.sin(i*.22+s),-5.94+i*.25,off);
      }
      c.host({key:id,role:"grad",top:"#355870",x:-2.65,z:3.44,dir:.65,
        name:L("전시 안내원과 대화","Talk to the gallery guide"),
        lines:[upper?L("오른쪽 첫 줄에서 빛을 멈추고 옆길로 들어가 보세요.","Pause the first row on your right and take a side path."):
          L("오른쪽 버튼으로 매듭을 물들여 보세요. 3층에서도 고른 색이 이어져요.","Use the buttons on your right to tint the knot. Your colour follows you upstairs."),
          L("창가 오른쪽에 다른 전시실로 가는 엘리베이터가 있어요.","The lift is on the right by the window.")]});
      solid(-2.83,-2.47,3.25,3.63);
    }
  });
}
})();
