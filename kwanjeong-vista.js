/* Kwanjeong 8A. On campus, read the existing terrain, buildings, roads and trees
   once on entry. The standalone preview has a separate simplified horizon.
   Four draws share one small noise tile. All resources belong to this visit. */
(function(){
"use strict";
window.KwanjeongVista=function(c,light,height=35.25){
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
  // These axes are the same as in central-library.js. +X is the long edge
  // towards the southwest. +Z looks across the old library. Use the campus
  // already in memory, never start a second map download for an interior.
  const g=window.__g,D=g?.D,hm=D?.hm;
  const site=hm&&D.bounds&&Array.isArray(g.B)&&g.B.find(b=>b.dong==="62-1");
  const {sin,cos,abs,hypot}=Math;
  const axisX=.728753064,axisZ=.684776586,ox=131.879276,oz=321.363956;
  const local=(x,z)=>[-(x-ox)*axisX+(z-oz)*axisZ,-(x-ox)*axisZ-(z-oz)*axisX];
  // Gate 5 is level 100.50 in the section, 8A is 135.75. When a player
  // jumps directly to the room before the exterior finishes, use the
  // same uphill jamb for the entrance grade.
  const grade=window.Roads?.groundHeight||g?.hAt;
  const jamb=[50.317987,381.948622];
  const landing=site?(window.CentralLib?.gate5?.threshold??
    Math.max(grade(...jamb),g.hAt(...jamb))+.06):0;
  const roof=height===18,floor=landing+height;
  // Standalone room previews do not load geography. Preserve the broad
  // direction of the ridge and the footprint of the opposite library wing.
  function previewHeight(x,z){
    const k=Math.max(0,-z);
    const ridge=Math.min(1,k/220);
    return -34-Math.min(15,z*.119)+ridge*(21+.016*k+13*sin(x*.015)+10*cos(z*.036))+3*sin(x*.017);
  }
  const original=site?hm.n-1:96,n=low?original/2:original;
  const hill=new T.PlaneGeometry(1,1,n,n),pos=hill.attributes.position;
  for(let i=0;i<pos.count;i++){
    const u=(i%(n+1))/n,v=Math.floor(i/(n+1))/n;
    if(site){
      const x=D.bounds[0]+u*(D.bounds[2]-D.bounds[0]),z=D.bounds[1]+v*(D.bounds[3]-D.bounds[1]);
      const p=local(x,z);
      const y=abs(p[0])<260&&abs(p[1])<260?grade(x,z):hm.v[Math.round(v*original)*hm.n+Math.round(u*original)]-40;
      pos.setXYZ(i,p[0],y-floor,p[1]);
    }else{
      const x=(u-.5)*2150,z=(.5-v)*2150;
      pos.setXYZ(i,x,previewHeight(x,z),z);
    }
  }
  hill.computeVertexNormals();
  add(hill,`
    varying vec3 p,n;
    void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
  `,`
    varying vec3 n;
    void main(){
      vec3 norm=normalize(n);if(norm.y<0.)norm=-norm;
      vec2 q=(p.xy+vec2(.19,.38)*p.z)*.064;
      float foliage=grain(q*8.)*.54+grain(q*22.)*.46;
      float rock=smoothstep(75.,230.,p.y+foliage*61.)*smoothstep(.38,.92,1.-abs(norm.y));
      float diffuse=clamp(dot(norm,vec3(.79,.41,.37)),0.,1.);
      vec3 green=mix(vec3(.056,.167,.13),vec3(.304,.424,.175),foliage);
      vec3 land=mix(green,vec3(.61,.554,.484),rock);
      land*=.6+diffuse*.64+foliage*.31;
      land*=mix(vec3(.164,.232,.383),vec3(1.),day);
      land=mix(land,vec3(.164,.106,.155)+vec3(.44,.203,.098)*diffuse*.53,dusk*.8);
      float distanceHaze=smoothstep(110.,1880.,length(p.xz));
      float fog=.08+.65*distanceHaze;
      fog+=.16*max(0.,1.-smoothstep(1.,105.,p.y))*distanceHaze;
      fog=mix(fog,.82+.16*distanceHaze,rain*.81);
      land=mix(land,haze(),fog);
      land+=vec3(.23,.105,.044)*exp(-length(normalize(p-cameraPosition)-sun)*5.)*dusk*(1.-rain);
      gl_FragColor=vec4(land,1.);
    }
  `,50);
  // Place surrounding roofs in metres on their game footprints. One draw
  // groups walls, parapets, roof planes, the approach roads and parking bays.
  const verts=[],indices=[],details=[];
  function quad(a,b,d,e,type,factor,u,v){
    const k=verts.length/3;
    verts.push(...a,...b,...d,...e);
    details.push(0,0,type,factor,u,0,type,factor,u,v,type,factor,0,v,type,factor);
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  function building(points,top,floors,type){
    // The elevation immediately opposite 8A belongs to Pharmacy 3 (20).
    // Follow zone-natsci.js's five floors above the exposed base, dark
    // glazing and 1.55 m fins. Share the surrounding district's draw.
    const pharmacy=type===6;
    if(pharmacy){
      top-=.86;floors=5;
    }
    const contour=points.map(([x,z])=>new T.Vector2(x,z));
    const tris=T.ShapeUtils.triangulateShape(contour,[]);
    const base=verts.length/3;
    for(const p of contour){
      verts.push(p.x,top,p.y);details.push(p.x,p.y,3,.82);
    }
    for(const tri of tris)for(const j of tri)indices.push(base+j);
    const bottom=top-(pharmacy?4.1:3.78)*floors;
    for(let j=0;j<points.length;j++){
      const [x,z]=points[j],[a,b]=points[(j+1)%points.length];
      const w=hypot(x-a,z-b);
      if(w<.01)continue;
      const bright=.69+.18*(z-b)/w+.08*(x-a)/w;
      const edge=y=>[[x,y,z],[a,y,b]];
      const band=(y0,y1,style,bias,n,bays=Math.max(1,Math.round(w/2.24)))=>{
        const [p,q]=edge(y0),[t,r]=edge(y1);
        quad(p,q,r,t,style,bias,bays,n);
      };
      band(bottom-17,bottom,3,.52,1);
      if(pharmacy){
        const bays=Math.max(1,Math.round(w/1.55));
        band(bottom,bottom+4.1,7,.81,1,bays);
        band(bottom+4.1,top,6,.93,4,bays);
        if(x<a&&abs(z-b)<1&&w>12){
          // Extruded edges reflect the light even on an oblique approach.
          for(let k=0;k<=bays;k++){
            if(w>60&&k/bays>.53&&k/bays<.61)continue;
            const u=x+(a-x)*k/bays,v=z+(b-z)*k/bays;
            const wide=k%5===0,half=wide?.32:.135,d=wide?.67:.51;
            const Y=bottom+4.1;
            quad([u-half,Y,v+d],[u+half,Y,v+d],[u+half,top,v+d],[u-half,top,v+d],8,.94,1,1);
            for(const s of [-half,half])quad([u+s,Y,v],[u+s,Y,v+d],[u+s,top,v+d],[u+s,top,v],8,s<0?.65:.74,1,1);
          }
        }
      }else band(bottom,top,type,bright,floors);
      band(top,top+(pharmacy?.45:roof&&type===1?1.04:.51),3,bright+.19,1);
    }
    if(pharmacy){
      const xs=points.map(p=>p[0]),mid=(Math.min(...xs)+Math.max(...xs))*.5,len=Math.max(...xs)-Math.min(...xs);
      for(const t of [-.25,.2]){
        const x=mid+t*len,w=.1*len,y=top+.73;
        quad([x-w,top,-52.7],[x+w,top,-52.7],[x+w,y,-52.7],[x-w,y,-52.7],7,.73,10,1);
        quad([x-w,y,-52.7],[x+w,y,-52.7],[x+w,y,-63.4],[x-w,y,-63.4],7,.84,10,1);
        for(const a of [x-w,x+w])quad([a,top,-52.7],[a,top,-63.4],[a,y,-63.4],[a,y,-52.7],8,.52,1,1);
      }
    }
  }
  if(roof){
    // The planted terrace covers only the front of the main roof. Both
    // service rooms and the space between them need the rest of that slab.
    // The collision outline has a cut for the tunnel below, the roof does not.
    const main=site&&g.B.find(b=>b.dong==="62");
    const outer=main&&(main._clibP||main.p);
    const points=outer?.length>=3?outer.map(q=>local(...q)):
      [[59.15,72.54],[59.21,51.74],[66,51.81],[66.17,18.63],[60.86,18.58],
       [60.91,1.89],[-27.48,.89],[-27.57,27.7],[-37.33,27.58],[-37.42,52.2],
       [-29.56,52.31],[-29.67,71.56],[25.74,72.17]];
    building(points,-.04,6,1);
  }
  if(site){
    for(const b of g.B){
      if(b===site||(roof&&b.dong==="62")||b.collapsed||!Number.isFinite(b.top)||b.p.length<3)continue;
      const [x,z]=local(...b.c);
      if(hypot(x,z)>(low?310:435))continue;
      const p=b._clibP||b.p,kind=b.dong==="20"?6:b.dong==="62"?1:2;
      const top=kind===6?Math.min(...p.map(q=>grade(...q)))+6*4.10+.86:b.top;
      building(p.map(q=>local(...q)),top-floor,Math.max(1,b.fl||1),kind);
    }
    // Narrow pedestrian paths and the wider service roads share their
    // centre curves with the outdoor map. This distant view is visual only.
    const widths={living_street:5,service:4.4,residential:7.4,tertiary:7.4,unclassified:6,pedestrian:4,footway:2.1,steps:2.6};
    for(const r of D.r){
      const w=widths[r.t];
      if(!w||r.tu)continue;
      for(let i=1;i<r.p.length;i++){
        const [x,z]=r.p[i-1],[a,b]=r.p[i],dx=a-x,dz=b-z,len=hypot(dx,dz);
        if(len<.1||hypot(x-ox,z-oz)>275)continue;
        const count=Math.ceil(len/9),left=-dz/len*w/2,right=dx/len*w/2;
        const edge=(j,s)=>{
          const e=x+dx*j/count+left*s,f=z+dz*j/count+right*s;
          const [u,v]=local(e,f);
          return [u,grade(e,f)-floor+.32,v];
        };
        for(let j=0;j<count;j++)quad(edge(j,-1),edge(j+1,-1),edge(j+1,1),edge(j,1),4,w>=4.4?.51:.89,len/count,w);
      }
    }
  }else{
    if(!roof)building([[-37,52],[-37,27],[-27,27],[-27,2],[61,2],[61,52]],-16.5,6,1);
    // Simplified OSM outlines and grades for the map-free room preview.
    building([[58.4,-47.3],[58.5,-67.9],[-36.4,-68.7],[-36.4,-48],[32.1,-47.4]],1.45,5,6);
    building([[160,-96],[151,-115],[68,-77],[77,-58]],-6.8,4,2);
    building([[-9,-88],[37,-87],[69,-98],[65,-111],[43,-99],[-7,-100]],5.2,6,2);
    building([[-144,-82],[-49,-68],[-56,-49],[-114,-70]],-10.5,4,1);
  }
  // The terrace in roads.js sits behind the pedestrian approach.
  const parking=[[101.1,382.8],[163.8,323.9],[174.8,335.5],[112.1,394.4]];
  const parkingPoint=(t,u)=>{
    const x=parking[0][0]+62.7*t+11*u,z=parking[0][1]-58.9*t+11.6*u;
    const [a,b]=local(x,z);
    return [a,site?grade(x,z)-floor+.35:-27+t*3,b];
  };
  for(let k=0;k<34;k++){
    const a=k/34,b=(k+1)/34;
    quad(parkingPoint(a,0),parkingPoint(b,0),parkingPoint(b,1),parkingPoint(a,1),5,.43,1,1);
  }
  for(const s of [-1,1]){
    quad([-46.75,-.7,14.36*s],[46.75,-.7,14.36*s],[46.75,-.7,15.3*s],[-46.75,-.7,15.3*s],3,.74,12,1);
  }  const district=new T.BufferGeometry();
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
      if(info.z>7.5){
        colour=mix(vec3(.486,.427,.372),vec3(.749,.68,.565),info.x);
        colour*=info.w*(.91+.13*v);
      }else if(info.z>5.5){
        vec2 b=fract(info.xy);
        float lamp=grain(floor(info.xy)+vec2(.5,.5));
        vec3 panel=vec3(.139,.186,.212);
        vec3 skyGlass=mix(vec3(.231,.341,.389),vec3(.485,.586,.638),.58*lamp+.42*b.y);
        bool amber=info.z<6.5&&p.x>-.11&&p.x<5.4;
        colour=mix(panel,skyGlass,step(.22,b.y));
        if(amber)colour=mix(colour,vec3(.882,.622,.324),.65);
        if(b.x<.037||abs(b.x-.5)<.012||b.y<.022||abs(b.y-.74)<.012)colour=vec3(.169,.203,.223);
        if(b.y>.96)colour=vec3(.625,.647,.612);
        colour*=info.w*(.94+.08*v);
        lit=smoothstep(.72,.944,lamp)*step(.245,b.y)*step(.055,b.x)*.72;
      }else if(info.z>3.5){
        colour=vec3(.52,.55,.57)*info.w*(.91+v*.14);
        if(info.z>4.5&&info.x<.042&&(info.y<.315||info.y>.685))colour=vec3(.91);
      }else if(info.z>2.5){
        colour=vec3(.641,.654,.614)*info.w*(.86+v*.23);
      }else{
        vec2 a=info.xy;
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
      float mist=smoothstep(52.,395.,length(p.xz));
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
  // Read only the existing vegetation transforms. Camera turns never rebuild
  // the district. A preview without the campus gets sparse procedural trees.
  const woods=[];
  if(site&&g.campusTrees){
    for(const [key,m] of Object.entries(g.campusTrees)){
      if(!m?.isInstancedMesh)continue;
      const a=m.instanceMatrix.array;
      for(let i=0;i<m.count;i++){
        const k=i*16,x=a[k+12],z=a[k+14];
        if(!Number.isFinite(x+z)||hypot(x-ox,z-oz)>(low?210:310))continue;
        const [u,v]=local(x,z);
        if(abs(u)<48&&abs(v)<19||roof&&u>-38&&u<67&&v>0&&v<73)continue;
        const h=Math.abs(a[k+5])*(key==="pine"?9.2:8.1);
        if(h>.6&&h<28)woods.push([u,a[k+13]-floor+h*.73,v,h*.316]);
      }
    }
  }else if(!site){
    for(let i=0;i<410;i++){
      const x=(random()-.5)*435,z=(i%2?1:-1)*(72+135*random());
      woods.push([x,previewHeight(x,z)+6,z,2.15+random()*1.83]);
    }
  }
  for(const [x,y,z,r] of woods){
    const lightness=.76+.36*random();
    for(let j=0;j<4;j++){
      const a=x+(j===1?-1:j===2?1:0)*r*.68,b=z+random()*.56;
      const base=j===3;
      const k=clusters.length/3;
      for(let l=0;l<4;l++){
        clusters.push(a,y-(j===0?0:base?1.22:.52)*r,b);
        tufts.push(l===1||l===2?1:-1,l>1?1:-1,r*(j===0?1:base?1.24:.84),lightness*(j===0?1:base?.5:.81));
      }
      tris.push(k,k+1,k+2,k,k+2,k+3);
    }
  }
  if(!clusters.length){leaves.dispose();return;}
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
      float mist=smoothstep(52.,395.,length(p.xz));
      colour=mix(colour,haze(),mist*(.236+.46*rain));
      gl_FragColor=vec4(colour,1.);
    }
  `,41);
  trees.material.uniforms={...uniforms,crown:{value:leaves}};
  trees.material.map=leaves;

};
})();
