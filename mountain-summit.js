/* OSM building footprints 337498781 and 1230228951. Reference dimensions and
   sightlines are documented in terrain/trail-sources/summit.md. */
(function () {
  "use strict";
  const T=window.THREE, up=new T.Vector3(0,1,0);
  const stoneFile="terrain/trail-bedrock.jpg";
  const v=(x,y,z)=>new T.Vector3(x,y,z);

  // Non-indexed solids share one face normal per triangle. Round the cross
  // product and unit vector exactly as Three does via its Float32 buffer.
  function packNormals(geometry,pos){
    const n=new Int8Array(pos.length),a=v(),b=v(),c=v(),f=Math.fround;
    const byte=x=>Math.round(Math.max(-1,Math.min(1,f(x)))*127);
    for(let i=0;i<pos.length;i+=9){
      a.fromArray(pos,i);b.fromArray(pos,i+3);c.fromArray(pos,i+6);
      c.sub(b).cross(a.sub(b));
      c.set(f(c.x),f(c.y),f(c.z)).normalize();
      const x=byte(c.x),y=byte(c.y),z=byte(c.z);
      for(let j=i;j<i+9;j+=3){n[j]=x;n[j+1]=y;n[j+2]=z;}
    }
    geometry.setAttribute("normal",new T.BufferAttribute(n,3,true));
  }

  // Bake the fixed architectural details into a few meshes per landmark.
  function batch() {
    // Queue one operation per panel or solid. This gives us the exact buffer
    // sizes before emitting any vertices. All coordinates here are local.
    const jobs=[],solids=new Set(),tubes=new Map(),rgb=new T.Color(),p=new T.Vector3();
    const compact=window.MemDiet?.packGeometry;
    let size=0,cube,pos,colors,uv,i=0;
    function paint(tint){
      rgb.set(tint);
      if(compact){
        const half=T.DataUtils.toHalfFloat,f=Math.fround;
        rgb.setRGB(half(f(rgb.r)),half(f(rgb.g)),half(f(rgb.b)));
      }
    }
    function vertex(point){
      pos[i*3]=point.x;pos[i*3+1]=point.y;pos[i*3+2]=point.z;
      colors[i*3]=rgb.r;colors[i*3+1]=rgb.g;colors[i*3+2]=rgb.b;
      uv[i*2]=(point.x*.83+point.z*.54)/2.8;uv[i*2+1]=(point.y+.17*point.z)/2.8;
      i++;
    }
    function tri(a,b,c,tint){
      size+=3;jobs.push(()=>{paint(tint);vertex(a);vertex(b);vertex(c);});
    }
    function quad(a,b,c,d,tint){tri(a,b,c,tint);tri(a,c,d,tint);}
    function shape(geom,center,rotation,tint,sx=1,sy=1,sz=1){
      const {index,attributes:{position}}=geom,n=(index||position).count;
      solids.add(geom);size+=n;
      jobs.push(()=>{
        paint(tint);
        for(let j=0;j<n;j++){
          p.fromBufferAttribute(position,index?index.getX(j):j);
          // Match the Float32 positions of a freshly made primitive, before
          // applying the rotation. Keep vertex order and flat normals intact.
          p.set(Math.fround(p.x*sx),Math.fround(p.y*sy),Math.fround(p.z*sz));
          vertex(p.applyQuaternion(rotation).add(center));
        }
      });
    }
    function box(x,y,z,w,h,d,color) {
      cube??=new T.BoxGeometry();
      shape(cube,v(x,y,z),new T.Quaternion(),color,w,h,d);
    }
    function tube(a,b,r,color,sides=8,r2=r){
      const axis=b.clone().sub(a);
      if(axis.lengthSq()<.000001)return;
      const key=r+":"+r2+":"+sides;
      if(!tubes.has(key))tubes.set(key,new T.CylinderGeometry(r2,r,1,sides));
      const length=axis.length();
      shape(tubes.get(key),a.clone().lerp(b,.5),
        new T.Quaternion().setFromUnitVectors(up,axis.normalize()),color,1,length);
    }
    function bake(group,name,map){
      if(!size)return;
      const tint=compact?new T.Float16BufferAttribute(size*3,3):new T.BufferAttribute(new Float32Array(size*3),3);
      pos=new Float32Array(size*3);colors=tint.array;uv=new Float32Array(size*2);
      for(const write of jobs)write();
      for(const shape of solids)shape.dispose();
      jobs.length=0;solids.clear();tubes.clear();
      const geo=new T.BufferGeometry();
      geo.setAttribute("position",new T.BufferAttribute(pos,3));
      geo.setAttribute("color",tint);
      geo.setAttribute("uv",new T.BufferAttribute(uv,2));
      if(compact)packNormals(geo,pos);else geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:map||null}));
      mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
    }
    return {tri,quad,box,tube,shape,bake};
  }

  function panelSeams(b,radius,centerY,cutY){
    // The dual of a subdivided icosahedron gives a mixture of pentagons and
    // hexagons, as on the radar cover. A latitude/longitude grid would be visible.
    const shell=new T.IcosahedronGeometry(1,2), positions=shell.attributes.position, edges=new Map();
    const key=p=>[p.x,p.y,p.z].map(k=>Math.round(k*1000)).join("/");
    for(let i=0;i<positions.count;i+=3){
      const points=[i,i+1,i+2].map(n=>new T.Vector3().fromBufferAttribute(positions,n));
      const middle=points[0].clone().add(points[1]).add(points[2]).normalize();
      for(let j=0;j<3;j++){
        const id=[key(points[j]),key(points[(j+1)%3])].sort().join("|"),other=edges.get(id);
        if(!other){edges.set(id,middle);continue;}
        const a=other.clone(),c=middle.clone(), mid=a.clone().lerp(c,.5).normalize();
        for(const [first,last] of [[a,mid],[mid,c]]){
          const pair=[first,last].map(p=>p.clone().multiplyScalar(radius+.026).add(v(0,centerY,0)));
          const low=pair[0].y<pair[1].y?0:1,high=1-low;
          if(pair[high].y<cutY)continue;
          if(pair[low].y<cutY)pair[low].lerp(pair[high],(cutY-pair[low].y)/(pair[high].y-pair[low].y));
          b.tube(pair[0],pair[1],.017,0xa0a49e,4);
        }
      }
    }
    shell.dispose();
  }
  // Surface-following rock on the photographed cliff faces. Taper the exposed
  // slabs into the same DEM the player walks on at the sides and the toe.
  function exposedFace(rock,group,g,fromAngle,span,width,reach){
    const cs=Math.cos(group.rotation.y),sn=Math.sin(group.rotation.y);
    const lip=(angle,ring)=>{
      const dx=Math.cos(angle),dz=Math.sin(angle);
      const r=width+Math.sin(angle*3.2)+ring*reach/10;
      const x=.45+dx*r,z=.42+dz*r;
      const gx=group.position.x+x*cs+z*sn,gz=group.position.z-x*sn+z*cs;
      const base=g.hAt(gx,gz)-group.position.y;
      const joint=.5+.5*Math.cos(angle*29+Math.sin(angle*3.1)*.8+ring*.09);
      const edge=Math.max(0,Math.min(1,(angle-fromAngle)*7,(fromAngle+span-angle)*7));
      const lift=(.72+joint*.62)*(1-ring/10)*edge;
      return v(x,base+lift-(ring===10||edge<.01?.16:0),z);
    };
    const count=Math.ceil(span/.08), shades=[0xe8e4d9,0xe7e1d6,0xe5dfd7,0xd8d7d0,0xeee7da,0xe8e3d9];
    for(let i=0;i<count;i++)for(let j=0;j<10;j++){
      const t=fromAngle+i*span/count,u=t+span/count;
      const shade=shades[(i*3+Math.floor(j/5))%shades.length];
      rock.quad(lip(t,j),lip(u,j),lip(u,j+1),lip(t,j+1),shade);
    }
  }
  function radar(g,scene,map) {
    const group=new T.Group(),b=batch(), x=1145.71,z=1975.76;
    group.name="gwanak-weather-radar";group.position.set(x,g.hAt(x,z),z);
    // Sink the foot of the tower into the sloping outcrop under the circular survey footprint.
    b.tube(v(0,-6,0),v(0,8.9,0),4.74,0xc0c8c3,40);
    for(const h of [.5,4.2,8.0])b.tube(v(0,h,0),v(0,h+.17,0),4.83,0x868d88,40);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8, ca=Math.cos(a),sa=Math.sin(a);
      b.tube(v(ca*4.71,-.65,sa*4.71),v(ca*4.71,8.15,sa*4.71),.15,0x9ea59c,6);
    }
    for(let i=0;i<14;i++){
      const angle=i/14*Math.PI*2, ca=Math.cos(angle),sa=Math.sin(angle);
      for(const h of [2.5,6]){
        const pane=(along,y)=>v(ca*4.77-sa*along,y,sa*4.77+ca*along);
        b.quad(pane(-.54,h),pane(.54,h),pane(.54,h+.78),pane(-.54,h+.78),0x384448);
      }
    }
    b.tube(v(0,8.65,0),v(0,9.10,0),6.24,0x8f9b96,56);
    for(let i=0;i<40;i++){
      const ring=(j,h)=>v(6.05*Math.cos(j*Math.PI/20),h,6.05*Math.sin(j*Math.PI/20));
      b.tube(ring(i,9.1),ring(i,10),.041,0xa6aba8,6);
      for(const h of [9.56,10])b.tube(ring(i,h),ring(i+1,h),.043,0xb6bcb8,6);
    }
    const domeRadius=5.65,domeCenter=12.78,cut=9.18;
    b.shape(new T.SphereGeometry(domeRadius,64,36,0,Math.PI*2,0,Math.acos((cut-domeCenter)/domeRadius)),
      v(0,domeCenter,0),new T.Quaternion(),0xeeefe8);
    panelSeams(b,domeRadius,domeCenter,cut);
    b.tube(v(0,18.33,0),v(0,18.91,0),.032,0x606561,6);
    b.bake(group,"radome-and-observation-deck");
    const rock=batch();exposedFace(rock,group,g,-.35,3.65,4.25,17.5);
    rock.bake(group,"radar-granite-outcrop",map);scene.add(group);
  }

  function roof(b){
    const halfWidth=3.18,halfDepth=2.79;
    const profile=t=>3.24+1.54*(1-t)**1.75;
    const top=(side,t,z)=>v(side*halfWidth*t,profile(t)+.11*t*t*(z/halfDepth)**2,z);
    for(const side of [-1,1]){
      for(let j=0;j<7;j++){
        const t=j/7,u=(j+1)/7;
        b.quad(top(side,t,-halfDepth),top(side,t,halfDepth),top(side,u,halfDepth),top(side,u,-halfDepth),0x464c4e);
      }
      for(let z=-halfDepth+.035;z<=halfDepth;z+=.21){
        for(let j=0;j<6;j++){
          const a=top(side,j/6,z),c=top(side,(j+1)/6,z);
          a.y+=.045;c.y+=.045;b.tube(a,c,.079,0x555b5c,7);
        }
        const a=top(side,.78,z),c=top(side,1,z);a.y-=.14;c.y-=.14;
        b.tube(a,c,.08,0x976d4c,7);
      }
      for(const z of [-halfDepth,halfDepth]){
        for(let j=0;j<7;j++)b.tube(top(side,j/7,z),top(side,(j+1)/7,z),.095,0x42494a,7);
      }
    }
    b.box(0,4.86,0,.22,.19,5.70,0x4d5252);
    for(const z of [-2.9,2.9])b.tube(v(0,4.76,z),v(0,5.06,z),.125,0x4a4f50,7,.07);
  }

  function terrace(b,rock,group,g) {
    // The apron under the one-bay building has stacked stone facing. The fluted
    // bedrock below it tapers down into the DEM and stays clear of the north approach.
    const corners=[v(-3.25,0,-3.55),v(2.65,0,-3.78),v(5.05,0,-2.6),v(4.95,0,3.20),
      v(3.45,0,4.12),v(-2.70,0,3.89),v(-3.55,0,2.65),v(-3.25,0,-3.55)];
    const middle=v(.6,0,0),tones=[0xf5eee0,0xe2ddcf,0xeee8dd,0xe9e3d8,0xd8d6cd];
    for(let side=0;side<corners.length-1;side++){
      const a=corners[side],c=corners[side+1];
      b.tri(middle,a,c,0xb6ae9e);
      const count=Math.ceil(a.distanceTo(c)/.81);
      for(let row=0;row<5;row++)for(let j=0;j<count;j++){
        const bias=row%2?.42:0,t=Math.max(0,(j-bias)/count),u=j===count-1?1:(j+1-bias)/count;
        const lower=-.31*(row+1), upper=-.31*row-.016;
        const at=(q,h)=>a.clone().lerp(c,q).multiplyScalar(1-.019*h).add(v(0,h,0));
        rock.quad(at(t+.002,lower),at(u-.002,lower),at(u-.002,upper),at(t+.002,upper),tones[(j+row*3+side)%5]);
      }
      const slices=Math.ceil(a.distanceTo(c)/.72);
      for(let j=0;j<slices;j++){
        const t=j/slices,u=(j+1)/slices;
        const point=(q,d,h)=>a.clone().lerp(c,q).multiplyScalar(d).add(v(.08*h,h,0));
        const d=1.06+(j%4)*.035, h=-9-(j%3)*1.5,low=-20-(j%4)*1.2;
        const lipA=point(t,1.04,-1.52),lipC=point(u,1.04,-1.52);
        const shoulderA=point(t,d,h),shoulderC=point(u,d+.09,h+.4);
        const footA=point(t,1.76,low),footC=point(u,1.79,low-.5);
        rock.quad(lipA,lipC,shoulderC,shoulderA,tones[(j+side)%5]);
        rock.quad(shoulderA,shoulderC,footC,footA,tones[(j+side+2)%5]);
      }
    }
    exposedFace(rock,group,g,-.36,2.72,5.6,13.7);
    // Two upright joint blocks immediately west of the south gable interrupt the
    // roof silhouette in the 2015 and 2023 views from the overlook.
    const flake=(cx,cz,width,depth,top,lean)=>{
      const outline=[[-.91,-.52],[-.32,-.99],[.58,-.69],[1,.12],[.44,.92],[-.66,.85]];
      const layers=[[-10,1.42,-.20],[-2.4,1.15,.03],[.95,1.0,.13],[top-.85,.49,.46]];
      const ring=([h,s,tilt])=>outline.map(([a,b])=>v(cx+a*width*s+tilt*lean,h+.1*b,cz+b*depth*s));
      const bands=layers.map(ring),tip=v(cx+.81*lean,top,cz-.22);
      const shades=[0xf4eee0,0xe2dbca,0xf3e9d5,0xe7e2d2,0xf0e7d8,0xd8d3c5];
      for(let j=0;j<outline.length;j++){
        const k=(j+1)%outline.length;
        for(let n=0;n<bands.length-1;n++)
          rock.quad(bands[n][j],bands[n][k],bands[n+1][k],bands[n+1][j],shades[j]);
        rock.tri(bands[3][j],bands[3][k],tip,shades[j]);
      }
    };
    flake(-4.50,.88,.64,1.05,5.16,-.65);
    flake(-3.95,2.12,.44,.80,4.36,-.43);
    // Rail and votive lanterns enclose the southeast edge seen from the overlook.
    const burgundy=0x73392c,lantern=new T.SphereGeometry(.165,9,7);
    for(let edge=2;edge<5;edge++){
      const a=corners[edge],c=corners[edge+1],n=Math.ceil(a.distanceTo(c)/1.35);
      for(let j=0;j<=n;j++){
        const base=a.clone().lerp(c,j/n),top=base.clone();top.y=1.12;b.tube(base,top,.055,burgundy,7);
      }
      for(const h of [.49,1.05,1.72]){
        const aa=a.clone(),cc=c.clone();aa.y=h;cc.y=h;b.tube(aa,cc,h>1.2?.013:.045,h>1.2?0x5c514b:burgundy,6);
      }
      for(let j=0;j<n*3;j++){
        const p=a.clone().lerp(c,(j+.55)/(n*3));p.y=1.53;
        b.shape(lantern,p,new T.Quaternion(),j%6===0?0xc9544b:0xae3937);
        b.box(p.x,p.y-.195,p.z,.056,.12,.046,0xd2ae7e);
      }
    }
    for(const c of [corners[2],corners[3],corners[4],corners[5]])b.tube(c,c.clone().add(v(0,1.77,0)),.035,burgundy,6);
  }

  function hermitage(g,scene,map){
    const group=new T.Group(),b=batch(),rock=batch(),x=1207.40,z=1899.65;
    group.name="yeonjudae-eungjinjeon";
    const ground=g.hAt(x,z), entry=g.hAt(1207.1,1890.3);
    group.position.set(x,Math.max(ground+.28,Math.min(ground+3.5,entry-.16)),z);
    group.rotation.y=-Math.atan2(1.59,6.31);
    terrace(b,rock,group,g);
    const red=0x934b3c,jade=0x47766b;
    b.box(0,.16,0,3.85,.27,3.73,0xb4afa0);
    b.box(0,1.64,0,3.46,2.72,3.28,0xb55c4b);
    // One bay, with the decorated door opening onto the terrace east of the hall.
    for(const x of [-1.73,1.73])for(const z of [-1.64,1.64]){
      b.tube(v(x,.29,z),v(x,3.0,z),.145,red,12,.13);
      b.box(x,3.06,z,.48,.16,.40,jade);b.box(x,3.18,z,.63,.13,.53,0x96594b);
    }
    for(const x of [-1.76,1.76]){
      b.box(x,2.74,0,.15,.22,3.48,jade);b.box(x,2.94,0,.22,.13,3.75,0xa77f54);
      b.box(x,3.09,0,.31,.15,3.89,jade);
    }
    for(const z of [-1.68,1.68]){
      b.box(0,2.81,z,3.58,.22,.14,jade);
      b.tri(v(-2.74,3.29,z),v(0,4.65,z),v(2.74,3.29,z),0x895044);
      for(let k=-7;k<=7;k++){
        const x=k*.28,h=(1-Math.abs(x)/2.75)*1.13;
        b.box(x,3.29+h/2,z+.018*Math.sign(z),.047,h,.052,0xb16a53);
      }
    }
    for(const z of [-.64,.64]){
      b.box(1.737,1.53,z,.065,2.26,1.18,0x738879);
      for(let j=0;j<7;j++)b.box(1.78,1.62,z-.47+j*.157,.060,1.90,.047,jade);
      for(let j=0;j<10;j++)b.box(1.78,.77+j*.19,z,.061,.044,1.08,jade);
      b.box(1.8,.56,z,.073,.39,1.13,red);
    }
    roof(b);b.bake(group,"tile-roof-hall-and-terrace");rock.bake(group,"yeonjudae-jointed-granite",map);
    // Use native character proportions on the plaque and preserve the source's Hanja.
    const canvas=document.createElement("canvas");canvas.width=384;canvas.height=112;
    const ctx=canvas.getContext("2d");ctx.fillStyle="#30312a";ctx.fillRect(0,0,384,112);
    ctx.lineWidth=7;ctx.strokeStyle="#a08750";ctx.strokeRect(7,7,370,98);
    ctx.font='bold 66px "Noto Serif CJK KR","AppleMyungjo",serif';ctx.textAlign="center";
    ctx.fillStyle="#e1cea1";ctx.textBaseline="middle";ctx.fillText("應眞殿",192,57);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const plaque=new T.Mesh(new T.PlaneGeometry(1.20,1.20*112/384),new T.MeshLambertMaterial({map:texture}));
    plaque.position.set(1.91,2.85,0);plaque.rotation.y=Math.PI/2;group.add(plaque);scene.add(group);
  }

  window.MountainSummit={mount(g){
    if(!g?.scene||g.scene.getObjectByName("gwanaksan-summit-landmarks"))return;
    const root=new T.Group();root.name="gwanaksan-summit-landmarks";
    // On mobile the graphics pass uses the same anisotropy as the rock floor.
    // Keep the independent sampler for compatibility mode and desktop.
    let granite=window.__isMobile&&window.GfxModern?.enabled&&window.MountainTerrain?.bedrock;
    if(!granite){
      granite=new T.TextureLoader().load(stoneFile);
      granite.wrapS=granite.wrapT=T.RepeatWrapping;granite.colorSpace=T.SRGBColorSpace;
    }
    radar(g,root,granite);hermitage(g,root,granite);g.scene.add(root);
  }};
})();
