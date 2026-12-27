/* The atlas covers distant walls. Approaching a building replaces its flat bays with
   recessed glazing and shared sash profiles; its footprint and entrances stay live. */
(function () {
  'use strict';
  const T=window.THREE,W=3.6,H=3.8;
  const BAY_FIELDS=15;
  const forward=[0,1,2,0,2,3],reverse=[0,2,1,0,3,2];
  const glassColors=[
    ["#b4c7d0","#7c98a4","#475b66"],["#aecfcb","#739e98","#426e68"],
    ["#72858a","#48585f","#293c42"],["#d5ddd9","#a2b0b1","#6b8084"],
  ];
  // glass-fx.js 가 반사, 방, 블라인드를 셰이더로 그릴 때는 색조만 칠한다. 밝기는 코팅 반사율로, 색은 틴트로 읽힌다.
  const plainGlass=["#6c9093","#6f9a92","#3d5059","#94aab4"];
  function paintGlass(ctx,x,y,w,h,variant){
    if(window.GlassFX&&!GlassFX.off){ctx.fillStyle=plainGlass[variant%4];ctx.fillRect(x,y,w,h);return;}
    const colors=glassColors[variant%4],shine=ctx.createLinearGradient(x,y,x+w*.18,y+h);
    shine.addColorStop(0,colors[0]);shine.addColorStop(.54,colors[1]);shine.addColorStop(1,colors[2]);
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
    ctx.fillStyle=shine;ctx.fillRect(x,y,w,h);
    ctx.fillStyle="rgba(236,244,239,.07)";ctx.beginPath();
    ctx.moveTo(x+w*.19,y);ctx.lineTo(x+w*.33,y);ctx.lineTo(x+w*.58,y+h);ctx.lineTo(x+w*.46,y+h);ctx.fill();
    if(variant>=4){ctx.fillStyle="rgba(208,209,197,.72)";ctx.fillRect(x,y,w,h*.30);}
    ctx.restore();
  }
  function create(tileUV, nightCells=false) {
    const layouts=new Map(),templates=new Map(),buildings=new Map();
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
    const stats={objects:0,openings:0,bays:0,builtDetails:0,residentDetails:0,visibleBatches:0,buildings:{}};
    function define(tile,spec) {
      if(!(spec.right>spec.left&&spec.top>spec.bottom))return;
      if(!layouts.has(tile))layouts.set(tile,[]);
      spec.depth=Math.round(spec.depth*100)/100;
      layouts.get(tile).push(spec);
    }
    // Sweep horizontal bands between sills and lintels. The remaining strips are
    // disjoint even in the studio bay with two narrow sidelights and a clerestory.
    function template(tile) {
      if(templates.has(tile))return templates.get(tile);
      const holes=layouts.get(tile);
      if(!holes?.length)return null;
      const rows=[...new Set([0,H,...holes.flatMap(o=>[o.bottom,o.top])])].sort((a,b)=>a-b);
      const surfaces=[];
      function rect(l,r,b,t,depth,glass) {if(r-l>.002&&t-b>.002)surfaces.push([l,r,b,t,depth,glass]);}
      for(let i=1;i<rows.length;i++){
        const b=rows[i-1],t=rows[i],y=(t+b)*.5;let left=0;
        const active=holes.filter(o=>o.bottom<y&&o.top>y).sort((a,c)=>a.left-c.left);
        for(const o of active){rect(left,o.left,b,t,0);left=Math.max(left,o.right);}
        rect(left,W,b,t,0);
      }
      for(const o of holes){
        rect(o.left,o.right,o.bottom,o.top,-o.depth,o.glassTile);
        // 고르게 나뉜 창살이면 판유리 수를 적는다(glass-fx.js 가 판마다 반사와 블라인드를 달리 그림)
        const v=o.verticals||[],n=v.length+1;
        if(surfaces.length)surfaces[surfaces.length-1][6]=v.every((x,i)=>typeof x==='number'&&Math.abs(x-(i+1)/n)<.03)?n:1;
      }
      const result={holes,surfaces,geometry:[]};templates.set(tile,result);return result;
    }
    function profile(layout,mirror) {
      const slot=mirror?1:0;if(layout.geometry[slot])return layout.geometry[slot];
      const pos=[],normals=[],colors=[],indices=[];
      for(const opening of layout.holes){
        window.FacadeOpening.write((kind,corners,normal)=>{
          if(kind==='glass')return;
          const tint=new T.Color(kind==='guard'?opening.guardColor:kind==='reveal'?opening.revealColor:kind==='sill'?(opening.sillColor||opening.frameColor):opening.frameColor);
          const start=pos.length/3;
          for(const [x,y,z] of corners){
            pos.push(mirror?W-x:x,y,z);normals.push((mirror?-127:127)*normal[0],127*normal[1],127*normal[2]);
            colors.push(tint.r,tint.g,tint.b);
          }
          const winding=mirror?reverse:forward;for(const i of winding)indices.push(start+i);
        },opening);
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geometry.setAttribute('normal',new T.Int8BufferAttribute(normals,3,true));
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      geometry.setIndex(indices);geometry.computeBoundingSphere();layout.geometry[slot]=geometry;return geometry;
    }
    function begin(b,acc) {
      buildings.set(b,{b,acc,recipe:[],starts:[],types:new Map(),openings:0,near:false});
    }
    function record(b,acc,tile,a,c,n,bottom,top,shade=1,ga=0,gc=0,cx=0,cy=0) {
      const holes=layouts.get(tile),entry=buildings.get(b);
      if(!holes||!entry||acc!==entry.acc||!window.FacadeOpening||top-bottom<1.05)return;
      const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
      if(length<1.1)return;
      const mirror=dx*n[1]-dz*n[0]<0,key=tile*2+Number(mirror);
      let type=entry.types.get(key);
      if(!type){type={tile,mirror,count:0};entry.types.set(key,type);}
      const blind=Math.abs(Math.floor(a[0]*7+bottom*13+a[1]*3))%9===0?4:0;
      entry.starts.push(acc.indices.length);
      entry.recipe.push(a[0],a[1],c[0],c[1],n[0],n[1],bottom,top,shade,ga,gc,cx,cy,key,blind);
      type.count++;entry.openings+=holes.length;
    }

    // Move the original six indices of each flat bay to the end of its material
    // range. Dropping that tail never alters vertices used by damage or picking.
    function bind(mesh,members,scene,wallParent) {
      const entries=members.map(b=>buildings.get(b)).filter(r=>r?.starts.length);
      for(const b of members){
        const r=buildings.get(b);
        if(r)delete r.acc;
        if(!r?.starts.length)buildings.delete(b);
      }
      if(!entries.length)return;
      const geo=mesh.geometry,index=geo.index,indices=index.array,range=geo.groups[0];
      const end=range?range.start+range.count:indices.length;
      // A single building keeps its flat bays in an unchanged tail. A batch
      // made up close must still copy that tail for the next distant view.
      if(entries.length===1)(range||geo.drawRange).__flatCount=range?range.count:end;
      let read=range?range.start:0,write=read;
      for(const r of entries){
        r.bayCount=r.starts.length;
        r.flat=new indices.constructor(r.bayCount*6);
        let out=0;
        for(const start of r.starts){
          r.flat.set(indices.subarray(start,start+6),out);out+=6;
          indices.copyWithin(write,read,start);write+=start-read;read=start+6;
        }
        r.starts=null;r.recipe=new Float32Array(r.recipe);
      }
      indices.copyWithin(write,read,end);const fixedEnd=write+end-read;
      let first=true;
      function refresh(){
        let drawEnd=fixedEnd;
        const rewrite=first||entries.length>1;
        for(const r of entries)if(!r.near){
          if(rewrite)indices.set(r.flat,drawEnd);
          drawEnd+=r.bayCount*6;
        }
        if(range)range.count=drawEnd-range.start;
        else geo.setDrawRange(0,drawEnd);
        if(rewrite&&drawEnd>fixedEnd){index.addUpdateRange(fixedEnd,drawEnd-fixedEnd);index.needsUpdate=true;}
        first=false;
      }
      refresh();
      if(entries.length===1)entries[0].flat=null;
      for(const r of entries){
        r.refresh=refresh;r.scene=scene;r.wallParent=wallParent||scene;
        r.wallMat=Array.isArray(mesh.material)?mesh.material[range.materialIndex]:mesh.material;
        if(wallParent===r.b.mesh){
          // Game picking uses intersectObjects(..., false) and expects the owner.
          const original=wallParent.raycast;
          wallParent.raycast=function(ray,hits){
            original.call(this,ray,hits);
            if(!r.near)return;
            const start=hits.length;
            T.Mesh.prototype.raycast.call(r.wall,ray,hits);
            for(let i=start;i<hits.length;i++)hits[i].object=this;
          };
        }
        const key=r.b.dong||r.b.name;
        stats.buildings[key]=(stats.buildings[key]||0)+r.openings;
        stats.objects++;stats.openings+=r.openings;stats.bays+=r.bayCount;
      }
    }
    function prepare(r) {
      let quads=0;
      const frames=new T.Group();frames.name='facade-profiles-'+(r.b.dong||r.b.name);
      frames.userData.__pfDone=1;
      for(const type of r.types.values()){
        type.layout=template(type.tile);
        quads+=type.layout.surfaces.length*type.count;
        type.mesh=new T.InstancedMesh(profile(type.layout,type.mirror),material,type.count);
        type.mesh.receiveShadow=true;frames.add(type.mesh);type.written=0;
      }
      const geo=new T.BufferGeometry(),verts=quads*4;
      const pos=new T.Float32BufferAttribute(verts*3,3),norm=new T.BufferAttribute(new Int8Array(verts*3),3,true);
      const color=new T.Float16BufferAttribute(verts*3,3),uv=new T.BufferAttribute(new Uint16Array(verts*2),2,true);
      const uv1=nightCells?new T.Float32BufferAttribute(verts*2,2):null;
      geo.setAttribute('position',pos);geo.setAttribute('normal',norm);geo.setAttribute('color',color);geo.setAttribute('uv',uv);
      if(uv1)geo.setAttribute('uv1',uv1);
      // 유리 자리 [왼쪽, 위, 판 폭, 판 높이](1/200 m). glass-fx.js 가 방 깊이와 블라인드를 그릴 때 읽는다.
      const glz=window.GlassFX&&!GlassFX.off?new T.BufferAttribute(new Int16Array(verts*4),4):null;
      if(glz)geo.setAttribute('glz',glz);
      const idx=verts>65535?new Uint32Array(quads*6):new Uint16Array(quads*6);
      geo.setIndex(new T.BufferAttribute(idx,1));
      r.frames=frames;r.wall=new T.Mesh(geo,r.wallMat);r.wall.castShadow=true;r.wall.receiveShadow=true;
      r.wall.name='facade-glazing-'+(r.b.dong||r.b.name);r.wall.userData.__pfDone=1;
      // These secondary walls are evicted and recreated on return. The main
      // static batch outlives them and would retain every obsolete wall.
      r.wall.userData.noBatch=true;
      r.work={pos,norm,color,uv,uv1,glz,idx,vertex:0,next:0,matrix:new T.Matrix4()};
    }
    function buildCell(entry,i) {
      const work=entry.work;
      const [ax,az,bx,bz,nx,nz,bottom,top,shade,ga,gc,cx,cy,key,blind]=
        entry.recipe.subarray(i*BAY_FIELDS,(i+1)*BAY_FIELDS);
      const type=entry.types.get(key),sx=(bx-ax)/W,sz=(bz-az)/W,h=(top-bottom)/H;
      const width=Math.hypot(sx,sz),x=type.mirror?bx:ax,z=type.mirror?bz:az;
      work.matrix.set(nz*width,0,nx,x,0,h,0,bottom,-nx*width,0,nz,z,0,0,0,1);
      type.mesh.setMatrixAt(type.written++,work.matrix);
      for(const [l,r,lo,hi,d,glass,panes=1] of type.layout.surfaces){
        const texture=glass==null?type.tile:glass+blind;
        const uv0=tileUV(texture,glass==null?l/W:0,glass==null?lo/H:0);
        const uv1=tileUV(texture,glass==null?r/W:1,glass==null?hi/H:1);
        const v=work.vertex,paneW=(r-l)*width*200,paneH=(hi-lo)*h*200;
        for(let i=0;i<4;i++){
          const right=i===1||i===2,up=i>=2,u=right?r:l,y=bottom+(up?hi:lo)*h;
          const U=right?uv1[0]:uv0[0],V=up?uv1[1]:uv0[1],j=v+i;
          work.pos.setXYZ(j,ax+sx*u+nx*d,y,az+sz*u+nz*d);
          work.norm.setXYZ(j,nx,0,nz);
          const k=nightCells?Math.max(.8,Math.min(1,.8+.2*(y-(right?gc:ga))/3)):shade;
          work.color.setXYZ(j,k,k,k);work.uv.setXY(j,U,V);
          if(work.uv1)work.uv1.setXY(j,cx+U,cy+V);
          // 셰이더의 가로축은 (-nz, nx). 칸이 놓인 방향이 반대면 왼쪽부터 다시 센다.
          if(work.glz)work.glz.setXYZW(j,right===(nx*(bz-az)>=nz*(bx-ax))?paneW:0,up?0:paneH,paneW/panes,paneH);
        }
        const tri=type.mirror?reverse:forward;
        for(let i=0;i<6;i++)work.idx[v/4*6+i]=v+tri[i];
        work.vertex+=4;
      }
    }
    function distance(r,g) {
      if(r.b.collapsed||!r.b.mesh.visible)return Infinity;
      const [x0,z0,x1,z1]=r.b.bb,{x,z}=g.camera.position;
      return Math.hypot(Math.max(x0-x,x-x1,0),Math.max(z0-z,z-z1,0));
    }
    function show(r,near){
      if(near===r.near)return;
      r.near=near;
      if(near){r.wallParent.add(r.wall);r.scene.add(r.frames);}
      else{r.wall.removeFromParent();r.frames.removeFromParent();}
      r.refresh();
    }
    function release(r){
      if(r.near)show(r,false);
      r.wall.geometry.dispose();
      for(const t of r.types.values()){t.mesh.dispose();t.mesh=null;}
      if(r.complete)stats.residentDetails--;
      r.complete=false;r.work=null;r.wall=null;r.frames=null;
    }
    function update(g,mobile) {
      const limit=mobile?65:110;let batches=0;
      for(const r of buildings.values()){
        if(!r.refresh)continue;
        const d=distance(r,g);
        if(r.wall&&d>limit*2){release(r);continue;}
        if(r.complete){
          show(r,d<limit+(r.near?8:0));
          if(r.near)batches+=r.types.size;
        }else if(!r.queued&&d<limit){
          r.queued=true;
          const step=deadline=>{
            if(distance(r,g)>=limit){r.queued=false;return true;}
            if(!r.work)prepare(r);
            const w=r.work;
            do{buildCell(r,w.next++);}while(w.next<r.bayCount&&performance.now()<deadline);
            if(w.next<r.bayCount)return false;
            r.wall.geometry.computeBoundingSphere();
            for(const t of r.types.values())t.mesh.computeBoundingSphere();
            r.work=null;r.queued=false;r.complete=true;stats.builtDetails++;stats.residentDetails++;
            show(r,true);return true;
          };
          scheduleSlices('facade '+(r.b.dong||r.b.name),step,()=>Math.min(distance(r,g),2000));
        }
      }
      stats.visibleBatches=batches;
    }
    return {define,begin,record,bind,update,stats};
  }
  function scheduleSlices(name,step,distance){
    if(window.BuildQueue?.slices){window.BuildQueue.slices(name,step,distance);return;}
    const run=()=>{if(!step(performance.now()+3))requestAnimationFrame(run);};
    requestAnimationFrame(run);
  }
  // A building keeps its existing shell until the real replacement program is ready.
  // These district builders share one static vertex layout for each facade material.
  const warmedSurfaces=new WeakSet();
  function* prepareSurface(geometry,material){
    if(warmedSurfaces.has(material))return;
    warmedSurfaces.add(material);
    const mesh=new T.Mesh(geometry,material);
    mesh.receiveShadow=mesh.castShadow=true;
    yield mesh;
  }
  function buildZone(name,work,api,immediateFallback=false,distance){
    let elapsed=0,waiting=false;
    function step(deadline){
      if(waiting)return false;
      const start=performance.now();
      try{
        do{
          const part=work.next();
          if(part.done){api.stats.ms=Math.round(elapsed+performance.now()-start);return true;}
          if(part.value&&deadline!==Infinity){
            waiting=window.Render?.prepareDetail?.(part.value,{keepVisible:true,onReady(){waiting=false;}});
            if(waiting)break;
          }
        }while(performance.now()<deadline);
      }catch(error){console.warn(name,error);api.error=String(error.stack||error);api.ready=true;return true;}
      elapsed+=performance.now()-start;return false;
    }
    if(immediateFallback&&!window.BuildQueue?.slices)step(Infinity);
    else scheduleSlices(name,step,window.BuildQueue?.off?undefined:distance);
  }
  window.FacadeInstances={create,paintGlass,buildZone,prepareSurface};
})();
