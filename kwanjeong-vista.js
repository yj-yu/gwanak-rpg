/* Kwanjeong, upper windows facing Gwanaksan. Compressed scenic geometry,
   not a map. Four opaque draws share one small noise tile. The room owns
   all resources. Keep the sky at far depth so walls reject its fragments. */
(function(){
"use strict";
window.KwanjeongVista=function(c,light){
  const {TH:T,scene,low}=c;
  let seed=6291;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const N=256,grain=new Uint8Array(N*N*4);
  for(let i=0;i<grain.length;i+=4){
    grain[i]=random()*256;grain[i+1]=random()*256;
    grain[i+2]=random()>.993?random()*255:0;grain[i+3]=255;
  }
  const noise=new T.DataTexture(grain,N,N);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter;
  noise.generateMipmaps=true;noise.needsUpdate=true;
  const uniforms={tile:{value:noise},weather:{value:new T.Vector3()},sun:{value:new T.Vector3()},clock:{value:0}};
  function update(t){
    const {day,dusk,rain,hour}=light;
    uniforms.weather.value.set(day,dusk,rain);
    // Keep the amber rim above the main ridge while the interior fades.
    const x=.18+.12*Math.sin((hour-12)*Math.PI/12);
    uniforms.sun.value.set(x,.124+.46*Math.max(0,Math.cos((hour-12)*Math.PI/12))**2,-1).normalize();
    uniforms.clock.value=t;
  }
  update(0);c.anim(update);
  // A small display-referred exterior plate. Colours are authored in sRGB,
  // independent of exposure changes made to the physically lit interior.
  const common=`
    uniform sampler2D tile;
    uniform vec3 weather,sun;
    uniform float clock;
    varying vec3 p;
    #define day weather.x
    #define dusk weather.y
    #define rain weather.z
    float grain(vec2 st){return texture2D(tile,st/256.).r;}
    vec3 haze(){
      vec3 h=mix(vec3(.13,.208,.34),vec3(.84,.911,.97),day);
      return mix(mix(h,vec3(1.,.695,.445),dusk),mix(vec3(.15,.20,.263),vec3(.73,.77,.794),day),rain);
    }
  `;
  function add(geometry,vertexShader,fragmentShader,order){
    const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:common+fragmentShader,
      side:T.DoubleSide,toneMapped:false});
    m.map=noise; // disposed with the other maps on leaving the room
    const mesh=new T.Mesh(geometry,m);mesh.renderOrder=order;mesh.userData.live=true;
    scene.add(mesh);return mesh;
  }
  const sky=add(new T.SphereGeometry(1,24,12),`
    varying vec3 p;
    void main(){
      p=position;
      vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=q.xyww;
    }`,`
    void main(){
      vec3 d=normalize(p);
      float y=max(d.y,0.);
      float r=length(d-sun);
      vec3 top=mix(vec3(.024,.041,.113),vec3(.116,.42,.735),day);
      top=mix(top,vec3(.225,.228,.428),dusk);
      top=mix(top,mix(vec3(.068,.091,.146),vec3(.32,.409,.529),day),rain);
      vec3 sky=mix(top,haze(),exp(-y*3.65));
      vec2 q=d.xz/(.13+y)*vec2(1.4,3.1)+vec2(clock*.016,1.);
      float clouds=grain(q)*.47+grain(q*2.7)*.26+grain(q*6.4)*.16+grain(q*17.)*.08+grain(q*34.)*.03;
      float veil=smoothstep(.46-rain*.15,.72,clouds)*smoothstep(.035,.19,y);
      vec3 tint=mix(vec3(.139,.185,.287),vec3(1.),day);
      tint=mix(tint,vec3(1.,.68,.545),dusk);
      sky=mix(sky,tint,veil*(.75-.35*rain));
      float star=texture2D(tile,d.xy*vec2(3.,3.8)).b;
      sky+=star*(1.-day)*(1.-dusk)*(1.-veil)*(1.-rain)*smoothstep(.025,.21,y);
      float shine=(1.-rain)*(1.-.94*veil)*max(day*.55,dusk);
      sky+=shine*vec3(1.,.57,.25)*(.83*exp(-r*13.)+.23*exp(-r*3.3));
      sky=mix(sky,vec3(1.,1.,.89),(1.-smoothstep(.013,.026,r))*shine);
      // A wooded return beyond the ends of the campus, visible when the
      // observer looks along the plane of the glass.
      vec2 side=vec2(d.z,d.x)*vec2(11.,3.);
      float edge=.016+.038*grain(side)+.021*grain(side*4.)+.011*grain(side*13.);
      vec3 ridge=mix(vec3(.012,.032,.058),vec3(.193,.335,.176),day);
      ridge*=.55+.64*grain(d.zy*93.);
      ridge=mix(ridge,haze(),clamp(1.-(edge-d.y)*4.,.0,.69));
      sky=mix(sky,ridge,1.-smoothstep(edge-.005,edge,d.y));
      gl_FragColor=vec4(sky,1.);
    }`,990);
  sky.frustumCulled=false;
  // Four interlocking spurs with granite crests, forest folds and a sunlit saddle.
  // Concentrate vertices near the centre and leave peripheral ridges in mist.
  const nx=low?146:232,nz=low?68:108;
  const hill=new T.PlaneGeometry(1,1,nx,nz),pos=hill.attributes.position;
  const {sin,cos,exp,abs}=Math;
  const bell=u=>exp(-u*u);
  function altitude(x,z){
    const s=-z;
    const far=3.96+.54*sin(x*.51)+.29*cos(x*1.47)+.2*sin(x*3.24);
    const peak=3.9+2.15*bell((x+5.9)/3.2)+.45*sin(1.22*x)+.16*sin(x*4.5)-1.52*bell((x-7)/4);
    const side=2.1+.8*sin(.4*x)+.34*sin(1.9*x)+1.58*bell((x-12)/5.5);
    const apron=.53+.59*sin(x*.66)+.64*sin(.29*x)+1.26*bell((x+13)/7);
    const h=Math.max(-4.38+3.7*bell((abs(x)-37)/9), far-.28*(s-39+sin(x*.36))**2,peak-.178*(s-32+.9*sin(x*.6))**2,
       side-.243*(s-26-1.16*cos(x*.43))**2,apron-.35*(s-20+.46*sin(x*.9))**2);
    return h+.12*sin(7*x+s)*cos(4.1*s)+.08*sin(x*11+5.8*s);
  }
  for(let i=0;i<pos.count;i++){
    const u=2*(i%(nx+1))/nx-1;
    const x=53*u*(.381+.619*u*u),z=-7.405-Math.floor(i/(nx+1))/nz*35;
    pos.setXYZ(i,x,altitude(x,z)+.16*(random()-.5),z);
  }
  hill.computeVertexNormals();
  add(hill,`
    varying vec3 p,n;
    void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
  `,`
    varying vec3 n;
    void main(){
      vec3 norm=normalize(n);
      vec2 q=p.xy+vec2(.19,.38)*p.z;
      float foliage=grain(q*8.)*.54+grain(q*22.)*.46;
      float rock=smoothstep(3.24,5.82,p.y+foliage*.8)*smoothstep(.38,.92,1.-abs(norm.y));
      float diffuse=clamp(dot(norm,vec3(.79,.41,.37)),0.,1.);
      vec3 green=mix(vec3(.056,.167,.13),vec3(.304,.424,.175),foliage);
      vec3 land=mix(green,vec3(.61,.554,.484),rock);
      land*=.6+diffuse*.64+foliage*.31;
      land*=mix(vec3(.164,.232,.383),vec3(1.),day);
      land=mix(land,vec3(.164,.106,.155)+vec3(.44,.203,.098)*diffuse*.53,dusk*.8);
      float distanceHaze=smoothstep(14.,44.,-p.z+abs(p.x)*.19);
      float fog=.08+.65*distanceHaze;
      fog+=.16*max(0.,1.-smoothstep(.5,4.,p.y))*distanceHaze;
      fog=mix(fog,.82+.16*distanceHaze,rain*.81);
      land=mix(land,haze(),fog);
      land+=vec3(.23,.105,.044)*exp(-length(normalize(p-cameraPosition)-sun)*5.)*dusk*(1.-rain);
      gl_FragColor=vec4(land,1.);
    }
  `,50);
  // Hand-scaled campus district. Coordinates are compressed more toward
  // the back. Parapets, penthouses and trees retain their own silhouettes.
  const verts=[],indices=[],details=[],districtBounds=[];
  function quad(a,b,d,e,type,factor,u,v){
    const k=verts.length/3;
    verts.push(...a,...b,...d,...e);
    details.push(0,0,type,factor,u,0,type,factor,u,v,type,factor,0,v,type,factor);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function wing(x,z,angle,width,depth,height,style){
    districtBounds.push([x,z,width*.5,depth*.5]);
    const dx=cos(angle),dz=sin(angle);
    const P=(a,b,h)=>[x+a*dx-b*dz,h,z+a*dz+b*dx];
    function block(a,b,y,w,d,h,type){
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      const points=t=>corners.map(([i,j])=>P(a+i*w*.5,b+j*d*.5,t));
      const base=points(y),top=points(y+h);
      quad(top[0],top[1],top[2],top[3],3,.84,w,d);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        quad(base[i],base[j],top[j],top[i],type,[.56,.93,.77,.52][i],i%2?d:w,h);
      }
    }
    block(0,0,-4.8,width,depth,height+4.8,style);
    for(const s of [-1,1]){
      block(0,s*(depth-.042)/2,height,width,.042,.091,3);
      block(s*(width-.042)/2,0,height,.042,depth,.091,3);
    }
    block(-width*.29,.025,height,width*.196,depth*.51,.293,3);
    for(let i=-1;i<2;i++)block(width*.203+.235*i,0,height,.18,.26,.107,3);
  }
  wing(-6.65,-17.7,.14,5.2,1.92,1.18,1);
  wing(-11.74,-13.7,-.35,4.8,1.68,-.09,2);
  wing(-2.57,-15.38,-.19,3.91,1.2,.14,2);
  wing(4.32,-17.69,-.16,4.82,1.27,.8,1);
  wing(7.73,-14.3,.28,3.92,1.67,.24,2);
  wing(.55,-11.51,.08,4.1,1.28,-1.31,1);
  for(const side of [-1,1])for(let j=0;j<5;j++)
    wing(side*(14.1+5.4*j),-16,.44*side,4.25,1.41,.26+random(),j%2+1);
  // Flashing and opaque returns on the outside of the window. They cover
  // the compressed district at the very bottom and grazing lateral angles.
  quad([-12,-.79,-7.40],[12,-.79,-7.40],[12,-.79,-8.82],[-12,-.79,-8.82],3,.68,23,1.42);
  quad([-12,-.79,-8.82],[12,-.79,-8.82],[12,-.68,-8.82],[-12,-.68,-8.82],3,.52,23,.11);
  for(const sx of [-1,1]){
    const x=11.7*sx;
    quad([x,-.79,-7.4],[x,4.77,-7.4],[x,4.77,-8.9],[x,-.79,-8.9],3,.81,5,1.5);
  }
  const district=new T.BufferGeometry();
  district.setAttribute("position",new T.Float32BufferAttribute(verts,3));
  district.setAttribute("detail",new T.Float32BufferAttribute(details,4));
  district.setIndex(indices);
  add(district,`
    attribute vec4 detail;
    varying vec3 p;
    varying vec4 info;
    void main(){
      p=position;info=detail;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,`
    varying vec4 info;
    void main(){
      vec3 colour;
      float lit=0.;
      vec2 q=p.xy+p.z*vec2(.54,.62);
      float v=grain((p.xz+.41*q)*36.);
      if(info.z>2.5){
        colour=vec3(.641,.654,.614)*info.w*(.86+v*.23);
      }else{
        vec2 a=info.xy*vec2(4.86,2.91);
        vec2 b=fract(a);
        float w=grain(floor(a)+.5);
        colour=info.z<1.5?vec3(.81,.779,.702):vec3(.62,.427,.301);
        if(b.y>.77)colour=vec3(.917,.88,.784);
        if(b.x>.092&&b.y>.246&&b.y<.756){
          colour=mix(vec3(.125,.217,.313),vec3(.461,.597,.659),w);
          lit=smoothstep(.59,.92,w)*(.69+.21*b.y);
        }
        colour*=info.w*(.96+.08*v);
      }
      colour*=mix(vec3(.125,.17,.27),vec3(1.),day);
      colour=mix(colour,colour*vec3(1.,.62,.37)+vec3(.087,.046,.067),dusk);
      colour+=vec3(1.,.739,.386)*lit*max(1.-day,dusk);
      float mist=smoothstep(7.,24.,-p.z);
      gl_FragColor=vec4(mix(colour,haze(),mist*(.226+.446*rain)),1.);
    }
  `,33);
  // Seed one broadleaf crown at opening time. Each stand consists of
  // several depth-separated tufts; the staggered billboards face the eye
  // horizontally, so the canopy has a natural profile even at the sill.
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext("2d");
  const paint=Array.from({length:64},(_,i)=>{
    const b=i/24;
    return "rgb("+Math.floor(72*b)+","+Math.floor(109*b)+","+Math.floor(48*b)+")";
  });
  ctx.fillStyle="#203518";ctx.beginPath();ctx.ellipse(128,142,72,67,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<168;i++){
    const a=random()*Math.PI*2,d=Math.sqrt(random());
    const cx=128+87*Math.cos(a)*d,cy=132+78*Math.sin(a)*d,r=13+random()*19;
    const s=.84+random()*.36;
    for(let j=0;j<69;j++){
      const theta=random()*Math.PI*2,h=r*Math.sqrt(random()),dx=cos(theta)*h,dy=sin(theta)*h;
      const b=s*(1.24-(cy+dy)/281)*(.72+.68*random())*(.94-dy/(r*2));
      ctx.fillStyle=paint[Math.min(63,Math.floor(b*24))];
      const w=1.5+4*random();ctx.fillRect(cx+dx,cy+dy,w,w*.77);
    }
  }
  const leaves=new T.CanvasTexture(canvas);leaves.anisotropy=1;
  const clusters=[],tufts=[],tris=[];
  const count=low?305:439;
  for(let i=0;i<count+90;i++){
    const border=i>=count;
    const x=border?(i-count)*.42-19:(random()-.5)*(i<count*.76?29:82);
    const z=border?-9.62-random()*.45:-9.79-random()*11;
    if(districtBounds.some(([a,b,w,d])=>abs(x-a)<w+.1&&abs(z-b)<d+.13))continue;
    const y=border?-1.69+random()*.49:Math.max(-1.33+.46*sin(x*1.26)+.31*cos(z*2),altitude(x,z)-.65)+random()*.62;
    const r=.49+.47*random(),lightness=(border?.73:.77)+.34*random();
    for(let j=0;j<4;j++){
      const a=x+(j===1?-1:j===2?1:0)*r*.68,b=z+random()*.36;
      const base=j===3;
      const k=clusters.length/3;
      for(let l=0;l<4;l++){
        clusters.push(a,y-(j===0?0:base?1.1:.48),b);
        tufts.push(l===1||l===2?1:-1,l>1?1:-1,r*(j===0?1:base?1.24:.84),lightness*(j===0?1:base?.5:.81));
      }
      tris.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  const grove=new T.BufferGeometry();
  grove.setAttribute("position",new T.Float32BufferAttribute(clusters,3));
  grove.setAttribute("tuft",new T.Float32BufferAttribute(tufts,4));
  grove.setIndex(tris);
  const trees=add(grove,`
    attribute vec4 tuft;
    varying vec4 info;
    varying vec3 p;
    void main(){
      info=tuft;
      vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
      vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
      p=position+(right*tuft.x+up*tuft.y)*tuft.z;
      p.z=min(p.z,-8.9);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,`
    uniform sampler2D crown;
    varying vec4 info;
    void main(){
      vec4 leaf=texture2D(crown,info.xy*.5+.5);
      if(leaf.a<.36)discard;
      vec3 colour=leaf.rgb*info.w+vec3(.01,.035,.037);
      colour*=mix(vec3(.087,.151,.254),vec3(1.),day);
      colour=mix(colour,colour*vec3(.93,.57,.39)+vec3(.056,.027,.047),dusk);
      float mist=smoothstep(7.,24.,-p.z);
      colour=mix(colour,haze(),mist*(.236+.46*rain));
      gl_FragColor=vec4(colour,1.);
    }
  `,41);
  trees.material.uniforms={...uniforms,crown:{value:leaves}};
  trees.material.map=leaves;

};
})();
