/* Seal the short gaps between solid exterior walls and the rendered terrain.
   Several buildings have projecting roofs, open passages or an inset first floor:
   the collision outline alone cannot identify a wall. ?plinth=0 disables the repair. */
(function(){
"use strict";
const T=window.THREE;
if(!T)return;
const API=window.PlinthFix={ready:false,off:new URLSearchParams(location.search).get("plinth")==="0",stats:{}};
if(API.off)return;

function* build(G){
  const grade=window.Roads?.groundHeight||G.hAt;
  const buildings=G.B.filter(b=>!b.collapsed&&!b.layer&&!b.shelterType&&b.p?.length>=3&&b.dong!=="301"&&b.dong!=="302");
  const outlines=new Map(),grid=new Map(),cell=16,tolerance=.25;
  for(const b of buildings){
    yield;
    const edges=[];
    const area=b.p.reduce((s,a,i)=>{const c=b.p[(i+1)%b.p.length];return s+a[0]*c[1]-a[1]*c[0];},0);
    const sign=area>=0?1:-1;
    for(let i=0;i<b.p.length;i++){
      const a=b.p[i],c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
      if(len<.12)continue;
      const tx=dx/len,tz=dz/len;
      const edge={x:a[0],z:a[1],tx,tz,nx:sign*tz,nz:-sign*tx,len,runs:[],stamp:0};
      // A roof returning towards the ground is still a roof. Only consider
      // faces that reach the plinth datum or the ground on this side.
      edge.maxFoot=Math.max(b.ground,grade(...a),grade(...c),grade((a[0]+c[0])/2,(a[1]+c[1])/2))+0.55;
      edges.push(edge);
      for(let x=Math.floor((Math.min(a[0],c[0])-tolerance)/cell);x<=Math.floor((Math.max(a[0],c[0])+tolerance)/cell);x++){
        let column=grid.get(x);
        if(!column){column=new Map();grid.set(x,column);}
        for(let z=Math.floor((Math.min(a[1],c[1])-tolerance)/cell);z<=Math.floor((Math.max(a[1],c[1])+tolerance)/cell);z++){
          let bucket=column.get(z);
          if(!bucket){bucket={edges:[],maxFoot:-Infinity};column.set(z,bucket);}
          bucket.edges.push(edge);
          bucket.maxFoot=Math.max(bucket.maxFoot,Number.isNaN(edge.maxFoot)?Infinity:edge.maxFoot);
        }
      }
    }
    outlines.set(b,edges);
  }
  let stamp=0,triangles=0,meshes=0;
  function inspect(edges,a,c,minY,alignmentTolerance){
    for(const e of edges){
      if(e.stamp===stamp)continue;e.stamp=stamp;
      if(minY>e.maxFoot)continue;
      const oa=(a.x-e.x)*e.nx+(a.z-e.z)*e.nz,oc=(c.x-e.x)*e.nx+(c.z-e.z)*e.nz;
      if(Math.abs(oa)>tolerance||Math.abs(oc)>tolerance||Math.abs(oa-oc)>alignmentTolerance)continue;
      const sa=(a.x-e.x)*e.tx+(a.z-e.z)*e.tz,sc=(c.x-e.x)*e.tx+(c.z-e.z)*e.tz;
      const lo=Math.max(0,Math.min(sa,sc)),hi=Math.min(e.len,Math.max(sa,sc));
      if(hi-lo<.10)continue;
      const slope=(c.y-a.y)/(sc-sa),pitch=(oc-oa)/(sc-sa);
      e.runs.push({lo,hi,y:a.y-sa*slope,slope,offset:oa-sa*pitch,pitch});
    }
  }
  function register(a,c,other,owned){
    const dx=c.x-a.x,dz=c.z-a.z,span=dx*dx+dz*dz;
    if(span<.0144)return;
    const fraction=((other.x-a.x)*dx+(other.z-a.z)*dz)/span;
    if(other.y<=a.y+(c.y-a.y)*fraction+.025)return;
    const minY=Math.min(a.y,c.y),length=Math.sqrt(span),alignmentTolerance=.025*length;
    stamp++;
    if(owned){inspect(owned,a,c,minY,alignmentTolerance);return;}
    // Only wall feet in cells crossed by the projected side can match it.
    const steps=Math.max(1,Math.ceil(length/(cell*.5)));
    for(let i=0;i<=steps;i++){
      const col=Math.floor((a.x+dx*i/steps)/cell),row=Math.floor((a.z+dz*i/steps)/cell);
      const bucket=grid.get(col)?.get(row);
      if(bucket&&minY<=bucket.maxFoot)inspect(bucket.edges,a,c,minY,alignmentTolerance);
    }
  }
  const av=new T.Vector3(),bv=new T.Vector3(),cv=new T.Vector3();
  function* collect(mesh,owned,geometry=mesh?.geometry){
    if(!mesh||mesh.isInstancedMesh||!geometry?.attributes.position)return;
    const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    if(mats.every(m=>!m||m.visible===false))return;
    meshes++;
    const view=window.MemDiet?.batchView,pos=geometry.attributes.position,index=geometry.index;
    const indices=index&&(view?view(index):index.array);
    const end=Math.min(index?index.count:pos.count,geometry.drawRange.start+geometry.drawRange.count);
    mesh.updateWorldMatrix(true,false);
    const mx=mesh.matrixWorld;
    const world=mx.elements.some((v,i)=>v!==(i%5===0?1:0));
    const maxY=owned?Math.max(...owned.map(e=>e.maxFoot)):Infinity;
    // Most exterior meshes store untransformed world coordinates. Read height
    // before decoding the complete triangle so upper storeys never enter the
    // wall-foot search. Other attribute formats retain Three's conversions.
    const raw=pos.itemSize===3&&!pos.normalized&&!pos.isInterleavedBufferAttribute&&!pos.isFloat16BufferAttribute?
      (view?view(pos):pos.array):null;
    const xyz=raw instanceof Float32Array?raw:null;
    function scan(start,limit){
      for(let k=start;k+2<limit;k+=3){
        const ia=indices?indices[k]:k,ib=indices?indices[k+1]:k+1,ic=indices?indices[k+2]:k+2;
        if(xyz&&!world){
          const a=ia*3,b=ib*3,c=ic*3,ay=xyz[a+1],by=xyz[b+1],cy=xyz[c+1],low=Math.min(ay,by,cy);
          if(low>maxY||Math.max(ay,by,cy)-low<.12)continue;
          av.set(xyz[a],ay,xyz[a+2]);bv.set(xyz[b],by,xyz[b+2]);cv.set(xyz[c],cy,xyz[c+2]);
        }else{
          if(xyz){av.fromArray(xyz,ia*3);bv.fromArray(xyz,ib*3);cv.fromArray(xyz,ic*3);}
          else{av.fromBufferAttribute(pos,ia);bv.fromBufferAttribute(pos,ib);cv.fromBufferAttribute(pos,ic);}
          if(world){av.applyMatrix4(mx);bv.applyMatrix4(mx);cv.applyMatrix4(mx);}
          const low=Math.min(av.y,bv.y,cv.y);
          if(low>maxY||Math.max(av.y,bv.y,cv.y)-low<.12)continue;
        }
        const dx=bv.x-av.x,dz=bv.z-av.z,ex=cv.x-av.x,ez=cv.z-av.z;
        // Vertical wall triangles project to a line; slabs and sloping roofs do not.
        if(Math.abs(dx*ez-dz*ex)>.008*Math.max(1,Math.abs(dx),Math.abs(dz),Math.abs(ex),Math.abs(ez)))continue;
        triangles++;
        register(av,bv,cv,owned);register(bv,cv,av,owned);register(cv,av,bv,owned);
      }
    }
    for(let start=geometry.drawRange.start;start+2<end;start+=3072){
      yield;
      scan(start,Math.min(start+3072,end));
    }
  }
  for(const b of buildings)yield* collect(b.mesh,outlines.get(b),b.bldGeo?.near||b.mesh?.geometry);
  for(const mesh of window.ZoneEng?.meshes||[])yield* collect(mesh,null);
  for(const group of Object.values(window.ZoneArts?.meshes||{}))yield* collect(group.m,null);
  const kyu=buildings.find(b=>b.dong==="103");
  const templeMeshes=[];
  if(kyu)window.KYUJANGGAK?.group?.traverse(m=>{if(m.isMesh)templeMeshes.push(m);});
  for(const mesh of templeMeshes)yield* collect(mesh,outlines.get(kyu));

  const vertices=[],normals=[],members=[],list=[];
  let worst=0,segments=0;
  for(const [b,edges] of outlines){
    yield;
    const first=vertices.length;let maxGap=0;
    for(const e of edges){
      if(!e.runs.length)continue;
      const limits=new Set();
      for(const run of e.runs){limits.add(run.lo);limits.add(run.hi);}
      const breaks=Array.from(limits).sort((a,c)=>a-c);
      for(let i=1;i<breaks.length;i++){
        const start=breaks[i-1],end=breaks[i],mid=(start+end)/2;
        if(end-start<.012)continue;
        let foot=null,low=Infinity;
        for(const run of e.runs){
          if(mid<run.lo||mid>run.hi)continue;
          const y=run.y+mid*run.slope;
          if(y<low){foot=run;low=y;}
        }
        if(!foot)continue;
        const anchor=s=>{
          const off=foot.offset+s*foot.pitch+.008,x=e.x+s*e.tx+off*e.nx,z=e.z+s*e.tz+off*e.nz;
          // Touch the rendered terrain at the wall itself. A sidewalk can sit higher a few decimetres away.
          const y=foot.y+s*foot.slope,g=grade(x+.015*e.nx,z+.015*e.nz);
          // A raised storey over a passage also has vertical edges. Follow
          // high walls only where they meet the slope, leaving their open span clear.
          const grounded=y<=Math.max(b.ground+.55,g+.75);
          return {x,z,top:y+.015,base:Math.min(y,g)-.09,gap:y-g,grounded};
        };
        const cuts=Math.max(1,Math.ceil((end-start)/1.5));
        let p=anchor(start);
        for(let j=1;j<=cuts;j++){
          const q=anchor(start+(end-start)*j/cuts);
          if(p.grounded&&q.grounded&&Math.max(p.gap,q.gap)>.10){
            vertices.push(p.x,p.base,p.z,q.x,q.base,q.z,q.x,q.top,q.z,p.x,p.base,p.z,q.x,q.top,q.z,p.x,p.top,p.z);
            for(let k=0;k<6;k++)normals.push(e.nx,0,e.nz);
            segments++;maxGap=Math.max(maxGap,p.gap,q.gap);
          }
          p=q;
        }
      }
    }
    if(vertices.length>first){
      members.push({b,first,end:vertices.length,hidden:false});
      list.push((b.dong||b.name||b.i)+":"+maxGap.toFixed(1));worst=Math.max(worst,maxGap);
    }
  }
  if(API.mesh){G.scene.remove(API.mesh);API.mesh.geometry.dispose();API.mesh=null;}
  if(vertices.length){
    const geometry=new T.BufferGeometry(),position=new T.Float32BufferAttribute(vertices,3);
    geometry.setAttribute("position",position);geometry.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
    geometry.computeBoundingSphere();
    const mat=API.mat||(API.mat=new T.MeshLambertMaterial({color:"#b7b2a8",side:T.DoubleSide}));
    const mesh=new T.Mesh(geometry,mat);
    mesh.name="plinth-fix";mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
    const original=position.array.slice();
    mesh.onBeforeRender=()=>{
      for(const m of members){
        const hidden=!!m.b.collapsed||!m.b.mesh.visible;if(hidden===m.hidden)continue;
        if(hidden)position.array.fill(0,m.first,m.end);
        else position.array.set(original.subarray(m.first,m.end),m.first);
        m.hidden=hidden;position.needsUpdate=true;
      }
    };
    // The terrain and the solid walls are already visible underneath this thin skirt.
    window.Render?.prepareDetail?.(mesh);
    G.scene.add(mesh);API.mesh=mesh;
  }
  // 다 지으면 벽 찾기에 쓴 자료(5MB)를 비운다. 아래 onBeforeRender 가 이 함수의 변수를 함께 붙든다
  grid.clear();outlines.clear();
  API.stats={buildings:members.length,segments,worstM:+worst.toFixed(2),meshes,verts:triangles*3,list};
  API.ready=true;
}
let generation=0;
function prepare(g,immediate){
  const current=++generation,steps=build(g);let elapsed=0;
  function advance(deadline){
    if(current!==generation)return true;
    const start=performance.now();
    try{
      let result;
      do{result=steps.next();}while(!result.done&&performance.now()<deadline);
      elapsed+=performance.now()-start;
      if(result.done)API.stats.ms=Math.round(elapsed);
      return result.done;
    }catch(err){console.warn("[plinth-fix]",err);API.ready=true;API.error=String(err);return true;}
  }
  if(immediate||!window.BuildQueue?.slices)advance(Infinity);
  else BuildQueue.slices("building-plinths",advance);
}
API.rebuild=()=>{const g=window.__g;if(g?.scene)prepare(g,true);};
const started=performance.now();
(function wait(){
  const g=window.__g;
  if(!g?.B||!g.scene){setTimeout(wait,300);return;}
  const loading=[window.Roads,window.BUILDINGS,window.BldPlus,window.ZoneArts,window.ZoneEng,window.ZoneHumSoc,window.ZoneNatsci,window.ZoneSouth,window.KYUJANGGAK].some(api=>api&&!api.off&&!api.ready);
  if(loading&&performance.now()-started<60000){setTimeout(wait,300);return;}
  prepare(g,false);
})();
})();
