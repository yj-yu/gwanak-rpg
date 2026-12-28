/* Local terrain meshes replace whole DEM cells so the visible bed, ground
   picking and road grading agree on each shore. */
(() => {
  "use strict";
  const clamp=t=>Math.max(0,Math.min(1,t));
  const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
  function shoreDistance(x,z,ring){
    let inside=false,min=Infinity;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      // Read the shared survey points directly on every resample. A closed
      // ring can repeat its first point, leaving a zero-length segment.
      const p=ring[j],q=ring[i],a=p[0],b=p[1],dx=q[0]-a,dz=q[1]-b;
      const u=x-a,v=z-b,s=(u*dx+v*dz)/(dx*dx+dz*dz||1);
      const t=s<0?0:s>1?1:s,ex=u-t*dx,ez=v-t*dz;
      const d=ex*ex+ez*ez;
      if(d<min)min=d;
      if((b>z)!==(q[1]>z)&&x<a+v*dx/dz)inside=!inside;
    }
    return (inside?1:-1)*Math.sqrt(min);
  }

  // Fill the final typed arrays directly, without a full size plane in
  // ordinary JS arrays. Preserve PlaneGeometry metadata used by road grading.
  function grid(bounds,left,top,sx,sz,cols,rows){
    const [x0,z0,x1,z1]=bounds,w=cols*sx,h=rows*sz,stride=cols+1,count=stride*(rows+1);
    const geo=new THREE.PlaneGeometry(w,h);
    geo.parameters.widthSegments=cols;geo.parameters.heightSegments=rows;
    const p=new Float32Array(count*3),uv=new Float32Array(count*2);
    const Index=count>=65536?Uint32Array:Uint16Array;
    const indices=new Index(cols*rows*6);
    const dx=w/cols,dz=h/rows,tx=left+w/2,tz=top+h/2;
    for(let j=0,k=0;j<=rows;j++){
      // Round once in the local plane, then again after translation,
      // exactly as in the original Three geometry.
      const z=Math.fround(Math.fround(j*dz-h/2)+tz);
      for(let i=0;i<=cols;i++,k++){
        const x=Math.fround(Math.fround(i*dx-w/2)+tx);
        p[k*3]=x;p[k*3+2]=z;
        uv[k*2]=(x-x0)/(x1-x0);uv[k*2+1]=1-(z-z0)/(z1-z0);
        if(i===cols||j===rows)continue;
        const a=(j*cols+i)*6;
        indices[a]=k;indices[a+1]=k+stride;indices[a+2]=k+1;
        indices[a+3]=k+stride;indices[a+4]=k+stride+1;indices[a+5]=k+1;
      }
    }
    geo.setIndex(new THREE.BufferAttribute(indices,1));
    geo.setAttribute("position",new THREE.BufferAttribute(p,3));
    geo.setAttribute("uv",new THREE.BufferAttribute(uv,2));
    geo.setAttribute("normal",new THREE.BufferAttribute(new Float32Array(p.length),3));
    return geo;
  }

  function refine(data,ground,rawHeight,outline,margin,profile,name,subdivisions){
    const patch={};
    const [x0,z0,x1,z1]=data.bounds,n=data.hm.n,cw=(x1-x0)/(n-1),ch=(z1-z0)/(n-1);
    const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
    const i0=Math.floor((Math.min(...xs)-margin-x0)/cw),i1=Math.ceil((Math.max(...xs)+margin-x0)/cw);
    const j0=Math.floor((Math.min(...zs)-margin-z0)/ch),j1=Math.ceil((Math.max(...zs)+margin-z0)/ch);
    const low=window.__isMobile||new URLSearchParams(location.search).get("gfx")==="low";
    const sub=subdivisions??(low?18:24),left=x0+i0*cw,top=z0+j0*ch,cols=(i1-i0)*sub,rows=(j1-j0)*sub,sx=cw/sub,sz=ch/sub;
    const geo=grid(data.bounds,left,top,sx,sz,cols,rows);
    const pos=geo.attributes.position,index=ground.geometry.index;
    for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)index.array.fill(0,(j*(n-1)+i)*6,(j*(n-1)+i+1)*6);
    index.needsUpdate=true;
    patch.ownsCell=(i,j)=>i>=i0&&i<i1&&j>=j0&&j<j1;
    patch.resample=raw=>{
      for(let k=0;k<pos.count;k++){
        const x=pos.getX(k),z=pos.getZ(k);
        pos.setY(k,profile(x,z,raw(x,z)));
      }
      pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
    };
    patch.resample(rawHeight);
    patch.heightAt=(x,z)=>{
      if(x<left||z<top||x>=left+cols*sx||z>=top+rows*sz)return;
      const u=(x-left)/sx,v=(z-top)/sz,i=Math.floor(u),j=Math.floor(v),a=i+j*(cols+1),b=a+cols+1;
      // The grid stores XYZ floats. Borrow the same view for all three
      // heights so a walk over a packed patch does not retire its backup.
      const p=window.MemDiet?.batchView?.(pos)??pos.array;
      const f=u-i,g=v-j,A=3*a+1,B=3*b+1;
      return f+g<=1?p[A]*(1-f-g)+p[A+3]*f+p[B]*g:
        p[B+3]*(f+g-1)+p[B]*(1-f)+p[A+3]*(1-g);
    };
    const mesh=new THREE.Mesh(geo,ground.material);mesh.receiveShadow=true;mesh.name=name;ground.add(mesh);
    const saved=ground.raycast,cast=mesh.raycast.bind(mesh);
    mesh.raycast=()=>{};
    ground.raycast=function(ray,hits){
      saved.call(this,ray,hits);
      const start=hits.length;cast(ray,hits);
      for(let i=start;i<hits.length;i++)hits[i].object=this;
    };
    return patch;
  }

  window.PondTerrain={shoreDistance,refine,grid};
  if(new URLSearchParams(location.search).get("lm")==="0")return;
  const former=window.FormerPoolSite={mount(data,ground,rawHeight){
    const ring=data.a.find(a=>a.t==="square"&&a.n==="옛 관악풀장 쉼터")?.p;
    if(!ring)return;
    // Keep a gentle fall along the long axis for drainage. The coarse DEM
    // otherwise slopes by several metres across the old pool floor.
    const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const a=midpoint(ring[0],ring[3]),b=midpoint(ring[1],ring[2]);
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    const base=rawHeight((a[0]+b[0])/2,(a[1]+b[1])/2);
    const slope=Math.max(-.018,Math.min(.018,(rawHeight(...b)-rawHeight(...a))/len));
    const floor=(x,z)=>base+slope*((x-a[0])*dx/len+(z-a[1])*dz/len-len/2);
    function profile(x,z,y){const d=shoreDistance(x,z,ring);return y+(floor(x,z)-y)*ease(1+d/6);}
    Object.assign(former,refine(data,ground,rawHeight,ring,7,profile,"former-pool-ground"));
  }};
  const pond=window.Jahayeon={mount};
  function mount(data,ground,rawHeight){
    const outline=data.a.find(a=>a.t==="water"&&a.n==="자하연")?.p;
    if(!outline?.length)return;
    const xs=outline.map(p=>p[0]),zs=outline.map(p=>p[1]);
    const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
    const level=rawHeight(mean(xs),mean(zs))-.03;
    pond.waterY=level;
    function profile(x,z,base){
      const d=shoreDistance(x,z,outline);
      if(d<=-1.4)return base;
      // The stone lip supports the deck. Beyond the lip use the surveyed
      // bank height; inside taper to the approximate two-metre central bed.
      const depth=.22+1.6*ease(d/4);
      const t=ease((d+1.4)/1.4);
      return base+(level-depth-base)*t;
    }
    Object.assign(pond,refine(data,ground,rawHeight,outline,2,profile,"jahayeon-ground"));
    const west=Math.min(...xs),east=Math.max(...xs),north=Math.min(...zs),south=Math.max(...zs);
    // Only the narrow strip outside the pond needs the sloping grass mesh.
    // Index its triangles once, including the corner fans. No scene raycasts.
    let bank=null;
    const stride=Math.ceil(east-west)+12;
    pond.setBank=positions=>{
      bank=new Map();
      for(let i=0;i<positions.length;i+=9){
        const [x,y,z,u,h,v,s,k,t]=positions.subarray(i,i+9);
        const ax=u-x,az=v-z,bx=s-x,bz=t-z,det=ax*bz-az*bx;
        if(Math.abs(det)<1e-8)continue;
        const face={x,y,z,ax,az,bx,bz,inv:1/det,ay:h-y,by:k-y};
        for(let iz=Math.floor(Math.min(z,v,t));iz<=Math.max(z,v,t);iz++){
          for(let ix=Math.floor(Math.min(x,u,s));ix<=Math.max(x,u,s);ix++){
            const cell=iz*stride+ix;
            if(!bank.has(cell))bank.set(cell,[]);
            bank.get(cell).push(face);
          }
        }
      }
    };
    function bankHeight(x,z){
      const faces=bank.get(Math.floor(z)*stride+Math.floor(x));
      if(!faces)return;
      for(const f of faces){
        const dx=x-f.x,dz=z-f.z,a=(dx*f.bz-dz*f.bx)*f.inv,b=(dz*f.ax-dx*f.az)*f.inv;
        if(a>=-1e-6&&b>=-1e-6&&a+b<=1.000001)return f.y+a*f.ay+b*f.by;
      }
    }
    const decks=[];
    pond.addDeck=(x,z,ux,uz,length,width,height)=>decks.push({x,z,ux,uz,length,width,height});
    pond.walkHeight=(x,z)=>{
      if(x<west-2||x>east+2||z<north-2||z>south+2)return;
      for(const deck of decks){
        const dx=x-deck.x,dz=z-deck.z;
        if(Math.abs(dx*deck.ux+dz*deck.uz)<=deck.length/2&&Math.abs(dx*deck.uz-dz*deck.ux)<=deck.width/2)return deck.height;
      }
      const d=shoreDistance(x,z,outline);
      if(bank&&d<=.25){
        const top=d>=-.25?level+.25:bankHeight(x,z);
        if(top!=null&&top>pond.heightAt(x,z))return top;
      }
      if(d<0)return;
      // Pond interactions (fishing and the duck role) take place at the surface.
      return level-.04;
    };
  }
})();
