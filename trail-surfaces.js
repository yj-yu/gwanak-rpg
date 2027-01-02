/* Map pedestrian surfaces at their surveyed widths on the ground the player stands on. */
(function () {
  "use strict";
  const roads = window.Roads;
  if (!roads || roads.off) return;
  function start() {
    const owners=[window.Trails,window.Garden].filter(Boolean);
    if([...owners,window.B75].some(owner=>owner&&!owner.ready&&!owner.off&&!owner.error)){
      setTimeout(start,250);return;
    }
    const work=build(owners);
    function advance(deadline) {
      let result;
      do {result=work.next();} while(!result.done&&performance.now()<deadline);
      return result.done;
    }
    if(window.BuildQueue?.slices)BuildQueue.slices("TRAIL-SURFACES",advance);
    else advance(Infinity);
  }
  function* build(owners) {
    // Both campus landscapers cut their paths at existing OSM vertices. Skip
    // their exact segments, keeping the continuation at either end of a course.
    function segmentKey(a,b) {
      const from=a.join(","),to=b.join(",");
      return from<to?from+";"+to:to+";"+from;
    }
    const owned=new Set();
    for(const owner of owners)for(const line of owner.paths||[])
      for(let i=1;i<line.length;i++)owned.add(segmentKey(line[i-1],line[i]));
    const g = window.__g, T = window.THREE, walks = window.CampusWalkways;
    if (!g || !walks) return;
    // 답사로 폭을 잰 길의 보도와 겹치는 토막은 두 번 깔지 않는다
    for(const [i,ks] of window.Survey?.skips||[]){const p=g.D.r[i]?.p;if(p)for(const k of ks)if(p[k+1])owned.add(segmentKey(p[k],p[k+1]));}
    const [xmin, zmin, xmax, zmax] = g.D.bounds;
    const chunks = new Map();
    const texture=window.NatureKit.trailSoilTexture(g.renderer);
    const material = new T.MeshLambertMaterial({
      map: texture, transparent: true, depthWrite: false, polygonOffset: true,
      polygonOffsetFactor: -2, polygonOffsetUnits: -2, alphaTest: 0.015
    });
    // A ragged transition within the outer few cm avoids two perfectly straight kerbs of soil.
    material.onBeforeCompile = shader => {
      shader.vertexShader = "attribute float verge; varying float vVerge;\n" + shader.vertexShader
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvVerge=verge;");
      shader.fragmentShader = "varying float vVerge;\n" + shader.fragmentShader
        .replace("#include <alphatest_fragment>", `
#ifdef USE_MAP
        float grain = dot(sampledDiffuseColor.rgb,vec3(.299,.587,.114));
        diffuseColor.a *= 1.0-smoothstep(.76,.99,abs(vVerge)+.04-clamp(grain,.04,.45)*.18);
#endif
        #include <alphatest_fragment>`);
    };

    function section(x,z,nx,nz,half,travel) {
      return [-1,0,1].map(sign => {
        const ripple=1+.035*Math.sin(x*2.7+z*1.4+sign);
        const px=x+sign*half*nx*ripple,pz=z+sign*half*nz*ripple;
        return [px,roads.groundHeight(px,pz)+.035,pz,sign*half/3.2,travel/3.2];
      });
    }
    function appendRow(batch,row) {
      const index=batch.pos.length/3;
      for(const [x,y,z,u,v] of row){
        batch.pos.push(x,y,z);batch.uv.push(u,v);
      }
      return index;
    }
    const outside=(ax,az,x,z)=>Math.max(ax,x)<xmin||Math.min(ax,x)>xmax||
      Math.max(az,z)<zmin||Math.min(az,z)>zmax;
    function strip(prev,next) {
      const [x,,z]=next[1],[ax,,az]=prev[1];
      if(outside(ax,az,x,z))return;
      // Draw nine neighbouring survey tiles with one soil material. Keep the
      // original 175 m seams so fitting and averaging vertex normals stay local.
      const tileX=Math.floor(x/175),tileZ=Math.floor(z/175);
      const key=Math.floor(tileX/3)+","+Math.floor(tileZ/3);
      let batch=chunks.get(key);
      if(!batch){batch={pos:[],uv:[],indices:[]};chunks.set(key,batch);}
      const a=batch.last===prev&&batch.tileX===tileX&&batch.tileZ===tileZ?batch.lastIndex:appendRow(batch,prev);
      const b=appendRow(batch,next);batch.last=next;batch.lastIndex=b;
      batch.tileX=tileX;batch.tileZ=tileZ;
      batch.indices.push(a,a+1,b,a+1,b+1,b,a+1,a+2,b+1,a+2,b+2,b+1);
    }
    // Keep the OSM joins and centre stripe. Within a straight mapped segment,
    // discard an intermediate section only when all three sampled tracks remain
    // within 2.5 cm in plan and 8 mm in height. The DEM fitter still clips folds.
    function follows(rows,from,to) {
      for(let i=from+1;i<to;i++){
        const t=(i-from)/(to-from);
        for(let side=0;side<3;side++){
          const a=rows[from][side],b=rows[to][side],p=rows[i][side];
          const dx=p[0]-(a[0]+t*(b[0]-a[0])),dz=p[2]-(a[2]+t*(b[2]-a[2]));
          if(dx*dx+dz*dz>.025*.025||Math.abs(p[1]-(a[1]+t*(b[1]-a[1])))>.008)return false;
        }
      }
      return true;
    }
    function pathFrame(points) {
      const pts=points.filter((p,j,a)=>!j||Math.hypot(p[0]-a[j-1][0],p[1]-a[j-1][1])>.05);
      if(pts.length<2)return null;
      const normals=pts.slice(1).map(([x,z],j)=>{
        const dx=x-pts[j][0],dz=z-pts[j][1],len=Math.hypot(dx,dz);
        return [-dz/len,dx/len];
      });
      const joins=pts.map((_,j)=>{
        const a=normals[Math.max(0,j-1)],b=normals[Math.min(j,normals.length-1)];
        const denom=Math.max(.6,1+a[0]*b[0]+a[1]*b[1]);
        return [(a[0]+b[0])/denom,(a[1]+b[1])/denom];
      });
      return {pts,joins};
    }
    // An unmeasured crossing approach spans the painted zebra. Its width across
    // the walking direction is the road-aligned stripe width projected onto it.
    const marked=new Map(roads.crossings().filter(c=>c.markings==="marked").map(c=>[c.id,c]));
    const crossingWidths=new Map();
    for(const site of window.CampusRoadSurvey?.crossings||[]){
      const c=marked.get(site.node);if(!c)continue;
      const dx=c.banks[1][0]-c.banks[0][0],dz=c.banks[1][1]-c.banks[0][1];
      const width=c.width*Math.abs(dx*c.dir[1]-dz*c.dir[0])/Math.hypot(dx,dz);
      crossingWidths.set(site.p.join(","),width);
    }
    const paved=[],plazas=[...(window.EastRoadDetails?.aprons||[])],bridges=[];
    // The 906 campus-map photograph (F_BUILD_0000198) shows a grass island between
    // the entrance walk and the long wing. The OSM polygon contains the entire court.
    const lawn906=[[612.9,-42.35],[621.65,-46.15],[623.3,-45.75],[623.6,-40.25],
      [622.3,-39.55],[614.3,-36.65],[613.45,-36.9]];
    if(window.KYUJANGGAK?.forecourt)plazas.push({ring:KYUJANGGAK.forecourt,surface:"forecourt-stone"});
    // Three mapped sides of the student centre court. The 2011 interior panorama,
    // 2025 approach and aerial show paving around separate planted beds.
    const studentCourt=g.D.r[525]?.p;
    if(studentCourt?.length===4&&studentCourt[0][0]===-89.4){
      const [a,b,,d]=studentCourt;
      const point=(u,v)=>[a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v];
      const bed=(lo,hi)=>[[lo,.28],[hi,.28],[hi,.70],[lo,.70]].map(([u,v])=>point(u,v));
      plazas.push({ring:studentCourt,holes:[bed(.08,.42),bed(.55,.90)],surface:"forecourt-stone"});
    }
    // The paved 25–26 passage meets the cross passage (way 539). Fit its
    // edges to the two surveyed facades, including the offset at the north end.
    plazas.push({ring:[[-66.2,327.8],[-68.1,341.6],[-75.7,360.1],[-80.4,358.3],
      [-75.5,348.8],[-67.5,328.2]],surface:"asphalt"});
    let residenceCourt=false;
    for(const [i,road] of g.D.r.entries()){
      if((i&15)===0)yield;
      const tags=window.CampusRoadSurvey?.ways[i]||{};
      if(!road.tu&&tags.bridge&&tags.bridge!=="no"&&/^(footway|path|pedestrian)$/.test(road.t)){
        bridges.push({road,tags,index:i});continue;
      }
      if(!road.tu&&road.t==="pedestrian"&&tags.area==="yes"&&!tags.bridge){
        if(tags.id===482456391){
          // Continue to both real wall faces: the surveyed outer margin stops short
          // of the colonnade. The western part keeps the campus square's brick bond.
          const [west,corner,left,,right,north,outer1,outer2]=road.p;
          const seam=[609.75,-22.41];
          plazas.push({ring:[west,corner,left,seam,north,outer1,outer2],surface:"paving_stones"});
          plazas.push({ring:[left,[615.7,-52.7],[630,-55],[635.1,-55.9],[639.4,-30.8],right,seam],
            holes:[lawn906],surface:"residence-stone"});
          plazas.push({ring:lawn906,surface:"residence-lawn"});
          residenceCourt=true;
        }else plazas.push({ring:road.p,surface:"paving_stones"});
        continue;
      }
      const surface=walks.pavedSurface(road,i);
      if(!surface&&!walks.isDirtTrail(road,i))continue;
      // The law library film (2019, 09:55) looks from the service lane across a
      // stone forecourt. Its right edge meets the existing atrium steps. The
      // angled left verge narrows to the mapped path towards building 15.
      let points=road.p;
      if(tags.id===456487341){
        const [a,b]=points,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        const station=(s,w)=>[a[0]+(s*dx-w*dz)/length,a[1]+(s*dz+w*dx)/length];
        const half=walks.width(road,i)/2;
        const outline=[[-3.86,-7.60],[-4.38,3],[-5.63,8.40],[-1.80,8.35],
          [5.86,8.81],[5.97,1.22],[7.47,1.32],[7.56,.18],[25.51,1.47],
          [25.43,2.61],[26.92,2.71],[30,half],[30,-half],[24,-2.8],
          [19,-4.3],[11,-6.5],[5.5,-7.60]];
        plazas.push({ring:outline.map(([s,w])=>station(s,w)),surface:"forecourt-stone"});
        points=[station(30,0),b];
      }else if(tags.id===456487339){
        // The brick walk stops at the western edge of that stone court.
        points=[points[0],[39.41,5.35]];
      }
      const frame=pathFrame(points);
      if(!frame)continue;
      const {pts,joins}=frame;
      if(surface){
        let width=walks.width(road,i);
        if(tags.footway==="crossing"&&!tags.width)
          for(const p of pts)width=Math.max(width,crossingWidths.get(p.join(","))||0);
        // Grey stone paths at 38, the law library, the shuttle plaza and 153.
        // Keep mapped red-brick walks elsewhere, including the athletics frontage.
        const stonePath=[359,465,588,720,826].includes(i);
        paved.push({pts,joins,surface:stonePath?"forecourt-stone":surface,width});
        continue;
      }
      const half=walks.width(road,i)*.5;
      let travel=(i%11)*.73,previous=section(...pts[0],...joins[0],half,travel);
      for(let j=1;j<pts.length;j++){
        const [x,z]=pts[j-1],dx=pts[j][0]-x,dz=pts[j][1]-z,len=Math.hypot(dx,dz);
        if(owned.has(segmentKey(pts[j-1],pts[j]))){
          travel+=len;previous=section(...pts[j],...joins[j],half,travel);continue;
        }
        const n=Math.ceil(len/1.6),from=joins[j-1],to=joins[j],rows=[previous];
        // A whole segment that strip would reject only needs its final join.
        // Keep the same interpolation and travel distance for paths returning to campus.
        const first=n>1&&outside(x,z,pts[j][0],pts[j][1])?n:1;
        for(let k=first;k<=n;k++){
          const t=k/n,px=x+t*dx,pz=z+t*dz;
          rows.push(section(px,pz,from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1]),half,travel+len*t));
        }
        // 흙길은 찻길 가장자리에서 끝난다(지도에서는 길 가운데까지 이어져 아스팔트 위에 흙 띠가 얹혔다).
        const on=rows.map(([,c])=>!!roads.isRoad?.(c[0],c[2]));
        if(first===1)for(let k=rows.length-1;k>0;k--){
          if(on[k]===on[k-1])continue;
          let lo=(k-1)/n,hi=k/n;
          for(let q=0;q<5;q++){const t=(lo+hi)/2;if(!!roads.isRoad(x+t*dx,z+t*dz)===on[k-1])lo=t;else hi=t;}
          const t=on[k]?lo:hi;
          rows.splice(k,0,section(x+t*dx,z+t*dz,from[0]+t*(to[0]-from[0]),from[1]+t*(to[1]-from[1]),half,travel+len*t));
          on.splice(k,0,false);
        }
        const last=rows.length-1;
        for(let k=0;k<last;){
          let end=k+1;
          if(on[k]||on[end]){k=end;continue;}
          while(end<last&&end-k<4&&!on[end+1]&&follows(rows,k,end+1))end++;
          strip(rows[k],rows[end]);k=end;
        }
        previous=rows[last];
        travel+=len;
      }
    }
    const group=new T.Group();group.name="campus-unpaved-trails";
    for(const [key,batch] of chunks){
      // Each strip has one owner. The fitter can extend these arrays at DEM cuts.
      chunks.delete(key);
      const geo=yield* roads.fitTrailGeometrySteps(function*(out){
        out.p=batch.pos;out.u=batch.uv;out.i=batch.indices;
        // section always emits left, centre and right, in that order.
        const count=out.p.length/3;
        for(let k=0;k<count;k++){
          if((k&1023)===0)yield;
          out.c.push(k%3-1,0,0);
        }
      },true);
      // The surface fitter interpolates the signed edge coordinate across DEM cuts.
      // Reuse its red component for the feather and drop the temporary colour attribute.
      const colors=geo.getAttribute("color");
      const edge=new Int16Array(colors.count);
      for(let i=0;i<edge.length;i++)edge[i]=Math.round(colors.getX(i)*32767);
      geo.setAttribute("verge",new T.BufferAttribute(edge,1,true));geo.deleteAttribute("color");
      yield;
      geo.computeVertexNormals();
      const normals=geo.attributes.normal.array,packed=new Int8Array(normals.length);
      for(let i=0;i<packed.length;i++){
        if((i&4095)===0)yield;
        packed[i]=Math.round(normals[i]*127);
      }
      geo.setAttribute("normal",new T.BufferAttribute(packed,3,true));
      const mesh=new T.Mesh(geo,material);mesh.receiveShadow=true;
      if(!group.children.length)window.Render?.prepareDetail?.(mesh,{keepVisible:true});
      group.add(mesh);yield;
    }
    g.scene.add(group);
    yield;

    const surfaceMaterial=(map,tint)=>new T.MeshLambertMaterial({color:tint,map,vertexColors:true,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    const wood=roads.plankMaterial;
    const concrete=surfaceMaterial(window.TEXTURES.pavingGranite(g.renderer).tile,0xdad7d0);
    const earth=new T.MeshLambertMaterial({map:texture,color:0xeee3d5,vertexColors:true});
    const sidewalks=window.CampusFootbridges.build(g,roads,walks,bridges,owned,segmentKey,{wood,concrete,earth});
    // Existing road bridges own their raised kerb and sidewalk. Continue the survey
    // at terrain level beneath them so the banks meet the sidewalk at each end.
    for(const {points,width} of sidewalks){
      const frame=pathFrame(points);if(frame)paved.push({...frame,surface:"paving_stones",width});
    }
    let lawn=null;
    if(residenceCourt){
      const map=new T.TextureLoader().load("tex/grass.jpg");map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=Math.min(8,g.renderer.capabilities.getMaxAnisotropy());
      lawn=surfaceMaterial(map,0xffffff);
      const dry={value:0};
      lawn.onBeforeCompile=shader=>{
        shader.uniforms.dryGrass=dry;
        shader.fragmentShader="uniform float dryGrass;\n"+shader.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
          float blades=dot(diffuseColor.rgb,vec3(.21,.72,.07));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.29,.15)*(.65+3.5*blades),dryGrass);`);
      };
      lawn.onBeforeRender=()=>{
        const season=document.body.dataset.season||"spring";
        dry.value=season==="winter"?.92:season==="autumn"?.53:
          season==="spring"?Math.max(0,.87-.022*Math.max(0,g.dayIdx()-30)):0;
      };
    }
    const materials={wood,"forecourt-stone":concrete,"concrete:lanes":concrete,"residence-stone":concrete,"residence-lawn":lawn};
    const surfaces=["forecourt-stone","paving_stones","asphalt","wood","concrete:lanes"];
    if(residenceCourt)surfaces.push("residence-stone","residence-lawn");
    for(const surface of surfaces){
      yield* roads.addWalkwayMeshSteps(surface,function*(batch){
        const ends=new Map(),tile=2;
        function vertex(x,z,u,v,lift){
          const height=roads.groundHeight;
          const nx=height(x-.5,z)-height(x+.5,z),nz=height(x,z-.5)-height(x,z+.5);
          const n=Math.hypot(nx,1,nz);
          return batch.v(x,height(x,z)+lift,z,nx/n,1/n,nz/n,u/tile,v/tile,1,1,1);
        }
        for(const plaza of plazas){
          if(plaza.surface!==surface)continue;
          const pts=plaza.ring.slice(),holes=plaza.holes||[];
          if(pts.length>1&&pts[0][0]===pts.at(-1)[0]&&pts[0][1]===pts.at(-1)[1])pts.pop();
          if(pts.length<3)continue;
          // Rotate the common bond along the long edge of each court; the concave
          // corners follow the surveyed OSM perimeter.
          let dx=1,dz=0,length=0;
          for(let j=0;j<pts.length;j++){
            const a=pts[j],b=pts[(j+1)%pts.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);
            if(d>length){length=d;dx=(b[0]-a[0])/d;dz=(b[1]-a[1])/d;}
          }
          const ids=pts.concat(...holes).map(([x,z])=>vertex(x,z,x*dx+z*dz,-x*dz+z*dx,.010));
          const shape=ring=>ring.map(([x,z])=>new T.Vector2(x,z));
          for(const [a,b,c] of T.ShapeUtils.triangulateShape(shape(pts),holes.map(shape)))
            batch.tri(ids[a],ids[b],ids[c],[0,1,0]);
        }
        for(const way of paved){
          if(way.surface!==surface)continue;
          const {pts,joins,width}=way,half=width/2;
          let travel=0,lastRow=null;
          const offsets=surface==="concrete:lanes"?[-half,-.24*half,.24*half,half]:[-half,half];
          yield;
          for(let j=1;j<pts.length;j++){
            const a=pts[j-1],b=pts[j],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
            const outside=Math.max(a[0],b[0])+width<xmin||Math.min(a[0],b[0])-width>xmax||
              Math.max(a[1],b[1])+width<zmin||Math.min(a[1],b[1])-width>zmax;
            if(!outside&&!owned.has(segmentKey(a,b))){
              const sections=Math.ceil(len/5);
              let previous=lastRow;
              for(let k=previous?1:0;k<=sections;k++){
                const t=k/sections,x=a[0]+t*dx,z=a[1]+t*dz;
                const nx=joins[j-1][0]+t*(joins[j][0]-joins[j-1][0]);
                const nz=joins[j-1][1]+t*(joins[j][1]-joins[j-1][1]);
                const row=offsets.map(w=>surface==="wood"?vertex(x+w*nx,z+w*nz,w,2*(travel+t*len),.012):
                  vertex(x+w*nx,z+w*nz,travel+t*len,w,.012));
                if(previous)for(let l=0;l<row.length;l+=2)batch.quad(previous[l],previous[l+1],row[l+1],row[l],[0,1,0]);
                previous=row;
              }
              lastRow=previous;
              for(const [k,p] of [[j-1,a],[j,b]]){
                const key=p.join(",");
                const join=ends.get(key)||{x:p[0],z:p[1],half,degree:0,terminal:false};
                join.degree++;join.half=Math.min(join.half,half);
                join.terminal ||= k===0||k===pts.length-1;
                ends.set(key,join);
              }
            }else lastRow=null;
            travel+=len;
          }
        }
        // Separate OSM ways can meet at an angle. Fill the wedge between their end cuts.
        for(const {x,z,half,degree,terminal} of ends.values()){
          if(!terminal||degree<2)continue;
          const center=vertex(x,z,0,0,.009),rim=[];
          for(let j=0;j<12;j++){
            const a=-j*Math.PI/6,dx=Math.cos(a)*half,dz=Math.sin(a)*half;
            rim.push(vertex(x+dx,z+dz,dx,dz,.009));
          }
          for(let j=0;j<rim.length;j++)batch.tri(center,rim[j],rim[(j+1)%rim.length],[0,1,0]);
        }
      },materials[surface]);
    }
    walks.surfacesReady=true;
    dispatchEvent(new Event("gwanak:pavedwalkways"));
  }
  const whenRoadsReady=()=>roads.whenReady(start);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",whenRoadsReady,{once:true});
  else whenRoadsReady();
})();
