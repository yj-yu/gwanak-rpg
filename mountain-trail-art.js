/* Near-field trail surfaces follow the surveyed terrain triangles outside the campus.
   Surface credits and trail measurements: terrain/README.md and terrain/trail-sources/README.md. */
(function () {
  "use strict";
  const T = window.THREE, TILE = 64;
  const key = (i,j) => i+","+j;
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
  const mix = (a,b,t) => a+(b-a)*t;
  const noise = (a,b,seed) => {
    let n = Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(seed,83492791);
    n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296;
  };
  const pos = (x,y,z) => [x,y,z];
  let state;
  const api=window.MountainTrailArt={mount,update,follow:(x,z)=>update(x,z,true),start};

  function material(g,source,tint,feather=false,smallStructure=false) {
    const map=typeof source==="string"?new T.TextureLoader().load(source):source;
    if(typeof source==="string"){map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(6,g.renderer.capabilities.getMaxAnisotropy());}
    const mat=new T.MeshLambertMaterial({map:map||null,color:tint,vertexColors:true,
      transparent:feather,depthWrite:!feather,alphaTest:feather?.01:0,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
    // The mountain changes from forest floor to its satellite canopy at 18–90 m.
    // An opaque ground-level footpath drawn on that distant canopy looks like
    // a dark wall on the hillside. The near surface fades into the same imagery.
    if(feather)mat.forceSinglePass=true; // One draped surface with feathered edges.
    if(feather||smallStructure)mat.onBeforeCompile=shader=>{
      shader.vertexShader="varying float trailViewDistance;\n"+shader.vertexShader.replace(
        "#include <project_vertex>","#include <project_vertex>\ntrailViewDistance=length(mvPosition.xyz);");
      const fade=feather ? "diffuseColor.a*=1.0-smoothstep(38.0,94.0,trailViewDistance);" :
        // Keep solid treads depth-writing while their subpixel edges recede.
        "float coverage=1.0-smoothstep(90.0,155.0,trailViewDistance);"+
        "if(coverage<1.0 && fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)))>=coverage)discard;";
      shader.fragmentShader="varying float trailViewDistance;\n"+shader.fragmentShader.replace(
        "#include <alphatest_fragment>",fade+"\n#include <alphatest_fragment>");
    };
    if(feather||smallStructure)mat.customProgramCacheKey=()=>feather?"trail-verge-fade":"trail-tread-fade";
    return mat;
  }
  function meshBatch(batches,type) {
    let b=batches.get(type);
    if(!b){b={pos:[],uv:[],col:[],idx:[]};batches.set(type,b);}
    return b;
  }
  function quad(b,p,q,r,s,uv,colour=1,opacity=null) {
    const off=b.pos.length/3;
    for(const [i,v] of [p,q,r,s].entries()){
      b.pos.push(...v);b.uv.push(...uv[i]);const c=Math.round(colour*255);b.col.push(c,c,c,opacity?Math.round(opacity[i]*255):255);
    }
    b.idx.push(off,off+1,off+2,off+2,off+1,off+3);
  }
  function bake(type,b,into) {
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(b.pos,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));
    geo.setAttribute("color",new T.Uint8BufferAttribute(b.col,4,true));geo.setIndex(b.idx);
    geo.computeVertexNormals();geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,state.mat[type]);mesh.name="hiking-"+type;mesh.receiveShadow=true;into.add(mesh);
  }
  const square=[[0,0],[1,0],[0,1],[1,1]];
  // Six sides suffice on a handrail only a few centimetres across. The post
  // and two horizontal rails in the Jaunam ridge field photo are separate tubes.
  function tube(batch,a,b,radius) {
    const axis=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
    const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.8?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const v=new T.Vector3().crossVectors(axis,u);
    let last;
    for(let i=0;i<=6;i++){
      const angle=i*Math.PI/3;
      const radial=u.clone().multiplyScalar(radius*Math.cos(angle)).addScaledVector(v,radius*Math.sin(angle));
      const pair=[a,b].map(p=>[p[0]+radial.x,p[1]+radial.y,p[2]+radial.z]);
      if(last)quad(batch,last[0],last[1],pair[0],pair[1],square);last=pair;
    }
  }
  function start() {
    const g=window.__g;
    if(state||!g?.D.hiking||!window.MountainTerrain?.mesh)return;
    const build=()=>mount(g,g.D.hiking,true);
    if(window.Roads&&!Roads.off)Roads.whenReady(build);else build();
  }
  function mount(g,data,progressive=false) {
    if(state)return api;
    const root=new T.Group();root.name="gwanak-mountain-trails";g.scene.add(root);
    const nodes=data.nodes,bounds=g.D.bounds;
    const inCampus=(x,z)=>x>=bounds[0]&&x<=bounds[2]&&z>=bounds[1]&&z<=bounds[3];
    const ground=g.hAt,roadMaterials=window.Roads?.surfaceMaterials;
    const soilMap=window.NatureKit?.trailSoilTexture?.(g.renderer)||"terrain/trail-ground.jpg";
    // Share only the texture. Solid steps still write depth and use their own fade.
    const soil=material(g,soilMap,0xeee5d8,true);
    const rock=window.MountainTerrain?.bedrock;
    const sameFilter=rock&&rock.anisotropy===Math.min(6,g.renderer.capabilities.getMaxAnisotropy());
    const granite=material(g,sameFilter?rock:"terrain/trail-bedrock.jpg",0xfff7e9,true);
    const mat={
      soil,granite,
      stone:material(g,granite.map,0xe1d5c1,false,true),
      gravel:material(g,soil.map,0xcac3b5,true),
      asphalt:roadMaterials?.asphalt||material(g,"tex/asphalt.jpg",0xc3c3bf),
      paving:roadMaterials?.paving||material(g,"tex/paver.jpg",0xd0c7b6),
      plank:material(g,"terrain/trail-planks.jpg",0xffe2bc,false,true),
      steel:material(g,null,0x797a72,false,true),rail:material(g,null,0x79695a)
    };
    mat["ridge-rock"]=material(g,mat.stone.map,0xf2ecdc,false,true);
    const summit=data.places.find(p=>p.id===442878166);
    state={g,nodes,root,ground,mat,inCampus,// The mapped peak node is on the face below Seoul's surveyed 630 m contour.
      summit:summit?[nodes[summit.node][0]+.8,nodes[summit.node][1]-4.2]:null,
      cells:new Map(),cache:new Map(),segments:new Map(),trees:null,cx:NaN,cz:NaN,
      work:[],queued:false,stats:{ways:0,spans:0,visibleTiles:0,trees:0},lastTier:null};
    const steps=indexTrails(data);
    const advance=deadline=>{
      do{if(steps.next().done)return true;}while(performance.now()<deadline);
      return false;
    };
    if(progressive&&window.BuildQueue?.slices)BuildQueue.slices("mountain-trail-index",advance);
    else advance(Infinity);
    return api;
  }
  function* indexTrails(data){
    const {nodes,inCampus,g}=state;
    for(const way of data.ways){
      yield;
      if(!/^(path|footway|steps|pedestrian|track|service|cycleway|residential|via_ferrata)$/.test(way.type))continue;
      const pts=[];
      for(const index of way.p){
        const p=nodes[index],last=pts[pts.length-1];
        if(!last||Math.hypot(p[0]-last[0],p[1]-last[1])>.08)pts.push(p);
      }
      if(pts.length<2)continue;
      yield* indexWay(way,pts);state.stats.ways++;
    }
    if(state.summit){yield;makeSummit();}
    for(const place of data.places){
      const node=nodes[place.node];
      if(place.type==="bench"&&String(place.id).startsWith("ktc-")&&!inCampus(...node)){yield;makeBench(node);}
    }
    api.stats=state.stats;
    api.follow(g.P.x,g.P.z);
  }
  function joinNormals(ax,az,bx,bz){
    const d=Math.max(.55,1+ax*bx+az*bz);
    return [(ax+bx)/d,(az+bz)/d];
  }
  function* indexWay(way,pts) {
    const campusWidth=Number.isInteger(way.campusRoad) &&
      window.CampusWalkways?.width(state.g.D.r[way.campusRoad],way.campusRoad);
    const width=clamp(parseFloat(way.width)||campusWidth||({steps:1.55,path:1.35,track:2.7,service:4.6,
      footway:2.1,pedestrian:3.2,residential:5,cycleway:2.4}[way.type]||1.3),.55,12);
    // There is no mountain mesh or tree/bench lookup inside a complete
    // campus tile. Include the path margin and one tile for either edge.
    const margin=width/2+3,guard=TILE+margin;
    if(way.id!==337498790&&pts.every(([x,z])=>
      state.inCampus(x-guard,z-guard)&&state.inCampus(x+guard,z+guard)))return;
    // Keep just the previous normal. The two endpoints use their own edge twice.
    const dist=new Array(pts.length),joins=new Array(pts.length);
    dist[0]=0;
    let px,pz;
    for(let i=1;i<pts.length;i++){
      const dx=pts[i][0]-pts[i-1][0],dz=pts[i][1]-pts[i-1][1],len=Math.hypot(dx,dz);
      const nx=-dz/len,nz=dx/len;
      if(i===1){px=nx;pz=nz;}
      joins[i-1]=joinNormals(px,pz,nx,nz);
      px=nx;pz=nz;dist[i]=dist[i-1]+len;
    }
    joins[pts.length-1]=joinNormals(px,pz,px,pz);
    const bridge=way.bridge && way.bridge!=="no";
    const overall=dist[dist.length-1],g=state.ground;
    const deck=bridge && overall<=55 ? [g(...pts[0]),g(...pts[pts.length-1])] : null;
    const hasRail=(way.handrail&&way.handrail!=="no")||way["handrail:left"]==="yes"||way["handrail:right"]==="yes";
    const taggedCount=parseInt(way.step_count,10),steps=way.type==="steps";
    let textureStation=0,lastY=g(...pts[0]);
    for(let j=0;j<pts.length-1;j++){
      if(j%32===0)yield;
      const a=pts[j],b=pts[j+1],len=dist[j+1]-dist[j];
      const nextY=g(...b),rise=Math.abs(nextY-lastY),surfaceLength=Math.hypot(rise,len);
      lastY=nextY;
      const spacing=steps ? (taggedCount>0?clamp(overall/taggedCount,.18,2.5):clamp(.17*len/Math.max(rise,.01),.27,.76)) : 1.8;
      const n=Math.ceil(len/spacing);
      // KTC recorded the material at an OSM node. Keep the observation on
      // the two adjoining mapped spans, or on the whole surveyed short bridge.
      const sample=state.nodes[way.surveySurfaceNode];
      const surveyed=!!sample&&(!!deck||sample===a||sample===b);
      const minX=Math.floor((Math.min(a[0],b[0])-margin)/TILE),maxX=Math.floor((Math.max(a[0],b[0])+margin)/TILE);
      const minZ=Math.floor((Math.min(a[1],b[1])-margin)/TILE),maxZ=Math.floor((Math.max(a[1],b[1])+margin)/TILE);
      // Mixed routes still need the travelled distance for the next visible UV.
      if(state.inCampus(minX*TILE,minZ*TILE)&&state.inCampus((maxX+1)*TILE,(maxZ+1)*TILE)){
        textureStation+=surfaceLength;continue;
      }
      const seg={a,b,dx:b[0]-a[0],dz:b[1]-a[1],len,width,way};
      for(let iz=minZ;iz<=maxZ;iz++)
        for(let ix=minX;ix<=maxX;ix++){
          const k=key(ix,iz),list=state.segments.get(k);
          if(list)list.push(seg);else state.segments.set(k,[seg]);
        }
      if(state.inCampus(...a)&&state.inCampus(...b)){textureStation+=surfaceLength;continue;}
      // Store one range per uninterrupted stretch of a segment in a tile.
      // Only nearby tiles will need the normals, UVs and individual treads.
      let x0=a[0],z0=a[1],run,lastCell;
      for(let i=1;i<=n;i++){
        if(i%64===0)yield;
        const t=i/n,x1=mix(a[0],b[0],t),z1=mix(a[1],b[1],t);
        const x=(x0+x1)/2,z=(z0+z1)/2;
        x0=x1;z0=z1;
        // Campus roads and the three original Trails courses supply their own surfaces.
        if(state.inCampus(x,z)){lastCell=null;continue;}
        const ix=Math.floor(x/TILE),iz=Math.floor(z/TILE);
        if(lastCell&&lastCell.ix===ix&&lastCell.iz===iz)run.end=i;
        else{
          const k=key(ix,iz);
          let cell=state.cells.get(k);
          if(!cell){cell={ix,iz,runs:[]};state.cells.set(k,cell);}
          run={seg,startNormal:joins[j],endNormal:joins[j+1],d:dist[j],textureStation,surfaceLength,
            n,first:i-1,end:i,steps,deck,overall,surveyed};
          cell.runs.push(run);
          if(hasRail)(cell.rails??=[]).push(run);
          lastCell=cell;
        }
        state.stats.spans++;
      }
      textureStation+=surfaceLength;
    }
    if(way.id===337498790)indexRadarApproach(pts);
  }
  function edge(row,w) {return [row.x+row.nx*w,row.z+row.nz*w];}
  function surface(s) {
    const w=s.way,r=w.surface||"";
    if(w.bridge==="boardwalk"||r==="wood"||r==="woodchips"&&w.bridge==="yes")return "plank";
    if(s.surveyed&&w.surveySurface==="wood")return "plank";
    if(/metal|steel|metal_grid/.test(r))return "steel";
    if(s.steps)return "stone";
    if(/asphalt/.test(r)||!r&&/^(service|residential|cycleway)$/.test(w.type))return "asphalt";
    if(/^(paving_stones|concrete|paved|cobblestone)(:|$)/.test(r))return "paving";
    if(/rock|stone/.test(r))return "granite";
    if(/gravel|sand/.test(r))return "gravel";
    const p=state.summit;
    if(!r && (p&&Math.hypot(s.from.x-p[0],s.from.z-p[1])<21 ||
      window.MountainTerrain?.landCover(s.from.x,s.from.z)===60 && /능선/.test(w.name||"")))return "granite";
    return "soil";
  }
  function strip(s,batch,type) {
    const natural=type==="soil"||type==="granite"||type==="gravel";
    const sides=natural?[-1,-.69,.69,1]:[-1,1]; // The opaque centre needs no extra strip.
    const span=type==="granite"?5:(natural?2.5:2);
    function sample(row,f) {
      const ripple=natural?1+.07*Math.sin(row.x*.81+row.z*.64+f*3):1;
      const off=s.width*f*.5*ripple,[x,z]=edge(row,off);
      return [x,z,row.textureStation/span,off/span,natural&&Math.abs(f)===1?0:1];
    }
    const left=sides.map(f=>sample(s.from,f)),right=sides.map(f=>sample(s.to,f));
    const write=(poly,height)=>groundFace(batch,poly,height);
    for(let i=0;i<sides.length-1;i++){
      MountainTerrain.drapePolygon([left[i],left[i+1],right[i]],write);
      MountainTerrain.drapePolygon([right[i],left[i+1],right[i+1]],write);
    }
  }
  function groundFace(batch,poly,height,lift=.035){
    const start=batch.pos.length/3;
    for(const [x,z,u,v,alpha] of poly){
      batch.pos.push(x,height(x,z)+lift,z);batch.uv.push(u,v);batch.col.push(255,255,255,Math.round(255*alpha));
    }
    for(let j=1;j+1<poly.length;j++)batch.idx.push(start,start+j,start+j+1);
  }
  function tread(s,batch,type,previous) {
    const half=s.width/2,ground=state.ground;
    // On a steep traverse the uphill stones sit deeper in the slope. Fit separate
    // level stones across the tread rather than propping the whole flight high above its downhill rim.
    let stones=1;
    if(s.steps&&type==="stone"){
      const crossfall=row=>Math.abs(ground(...edge(row,-half))-ground(...edge(row,half)));
      const drop=Math.max(crossfall(s.from),crossfall(s.to));
      stones=Math.min(Math.max(1,Math.floor(s.width/.22)),Math.max(1,Math.ceil(drop/.24)));
    }
    const blocks=[];
    for(let i=0;i<stones;i++)blocks.push(treadBlock(s,batch,type,-half+s.width*i/stones,-half+s.width*(i+1)/stones));
    const joined=previous&&previous.span.to===s.from&&previous.blocks.length===stones&&s.steps&&!s.deck&&previous.span.steps&&!previous.span.deck;
    finishTread(previous,joined?blocks:null);
    for(let i=0;i<stones;i++){
      const block=blocks[i];
      // Adjacent stones share vertical faces below the lower top. Only the
      // taller block's exposed riser can be seen. Keep each open outside edge.
      if(!s.deck||s.from.d<=.01)sideFace(block,1,0,joined?previous.blocks[i]:null);
      sideFace(block,0,2,blocks[i-1]);
      sideFace(block,3,1,blocks[i+1]);
    }
    return {span:s,blocks};
  }
  function finishTread(previous,next){
    if(!previous||(previous.span.deck&&previous.span.to.d<previous.span.overall-.01))return;
    previous.blocks.forEach((block,i)=>sideFace(block,2,3,next?.[i]));
  }
  function sideFace(block,a,b,neighbour){
    const {top,low,batch,shade}=block;
    const cutoff=neighbour?.top[0][1];
    if(cutoff!=null&&cutoff>=top[a][1])return;
    const foot=i=>cutoff==null?low[i]:[top[i][0],Math.max(low[i][1],cutoff),top[i][2]];
    const ba=foot(a),bb=foot(b),run=Math.hypot(top[a][0]-top[b][0],top[a][2]-top[b][2]);
    const uv=[[0,top[a][1]/2.4],[run/2.4,top[b][1]/2.4],[0,ba[1]/2.4],[run/2.4,bb[1]/2.4]];
    quad(batch,top[a],top[b],ba,bb,uv,shade*.95);
  }
  function treadBlock(s,batch,type,left,right) {
    const {from,to,width}=s,ground=state.ground;
    const corners=[edge(from,left),edge(from,right),edge(to,left),edge(to,right)];
    const feet=corners.map(([x,z])=>ground(x,z));
    const level=row=>{
      const y=ground(row.x,row.z);
      if(!s.deck)return y;
      return Math.max(y,mix(s.deck[0],s.deck[1],row.d/s.overall));
    };
    // A stone tread has a level top and a retaining face on the downhill side.
    // Include interior summits of the TIN, not only the four corners of a step.
    let high=Math.max(...feet)+.055;
    if(s.deck)high=Math.max(high,level(from)+.055,level(to)+.055);
    if(s.steps){
      MountainTerrain.drapePolygon([corners[0],corners[1],corners[3],corners[2]],(poly,height)=>{
        for(const [x,z] of poly)high=Math.max(high,height(x,z)+.055);
      });
    }
    const y0=s.steps?high:Math.max(feet[0],feet[1],level(from))+.075;
    const y1=s.steps?high:Math.max(feet[2],feet[3],level(to))+.075;
    const top=corners.map(([x,z],i)=>pos(x,i<2?y0:y1,z));
    // Open the space below a mapped bridge instead of extending each panel to the stream bed.
    const low=top.map(([x,y,z],i)=>pos(x,s.deck?y-.18:Math.min(feet[i]-.025,y-.07),z));
    const d=from.d,span=to.d-d,phase=noise(s.way.id,Math.floor(d*11),13);
    const uv=type==="plank" ? [[0,d],[width/2.4,d],[0,d+span],[width/2.4,d+span]] :
      corners.map(([x,z])=>[x*1.18,z*1.18]);
    const shade=s.steps?.88+.12*phase:1;
    quad(batch,...top,uv,shade);
    return {top,low,batch,shade};
  }
  function handrail(s,batch){
    const side=s.way.handrail;
    const offsets=[];
    if(side==="yes"||side==="both"||side==="left"||s.way["handrail:left"]==="yes")offsets.push(-1);
    if(side==="both"||side==="right"||s.way["handrail:right"]==="yes")offsets.push(1);
    for(const sign of offsets){
      const endpoints=[s.from,s.to].map(row=>{
        const [x,z]=edge(row,sign*(s.width*.5+.06));return pos(x,state.ground(x,z),z);
      });
      for(const h of [.52,1.02])tube(batch,...endpoints.map(([x,y,z])=>pos(x,y+h,z)),h>.6?.026:.018);
      const k=Math.ceil(s.from.d/1.65)*1.65;
      for(let d=k;d<s.to.d-.0001;d+=1.65){
        const t=(d-s.from.d)/(s.to.d-s.from.d),a=endpoints[0],b=endpoints[1];
        const x=mix(a[0],b[0],t),z=mix(a[2],b[2],t),y=state.ground(x,z);
        tube(batch,pos(x,y-.05,z),pos(x,y+1.06,z),.037);
      }
    }
  }
  // The radar photograph looks north between weathered granite shoulders. Sample
  // their placement from the mapped tread, keeping the earth centre open on bends.
  function indexRadarApproach(points){
    // Game z (positive south), side (+east), gap from centre, half width, half length, relief (m).
    const blocks=[
      [2155.0,-1,.80,.92,1.3,.46],[2153.6,1,.75,1.12,1.5,.87],
      [2153.0,-1,.82,.85,1.15,.36],[2151.5,1,.73,.95,1.45,.76],
      [2149.0,-1,.73,.9,1.2,.38],[2147.3,1,.79,.95,1.55,.88],
      [2145.5,-1,.88,1.45,1.55,.76],[2146.3,1,.66,1.15,1.28,.82],[2143.7,-1,1.34,.9,1.05,.98],
      [2142.9,1,.87,1.18,1.48,.58],[2140.0,-1,.82,1.35,1.82,.56],
      [2137.4,1,.78,1.39,1.46,.83],[2134.8,-1,.92,1.15,1.42,.71],
      [2132.0,1,1.14,.82,1.24,.55],[2129.7,-1,1.05,1.22,1.4,.76],
      [2150.3,-1,-.08,.42,.43,.074],[2148.3,1,.05,.46,.58,.11],
      [2145.0,-1,.08,.37,.47,.07],[2141.4,1,-.11,.49,.65,.10],[2136.4,-1,.05,.42,.52,.09],
      // The near bank drops out of view before the next exposed crest. Broad,
      // low shelves interlock on its flanks, leaving pockets of soil and scrub.
      [2127,-1,1.4,2.5,3.8,.85],[2125,1,2.7,2.1,3.4,.55],
      [2122,-1,3.3,3.4,4.2,1.1],[2119,1,2.8,2.8,3.8,.95],
      [2116,-1,1.8,2.8,3.6,.78],[2111,1,2.6,2.4,3.3,.72],
      [2109,-1,2.3,3.7,4.3,1.32],[2105,-1,7.2,3.6,4.6,.84],
      [2104,1,1.9,2.8,3.7,.83],[2100,-1,1.7,2.6,3.2,1.07],
      [2098,1,3.7,3.1,4.2,.99],[2094,-1,3.2,3.5,4.5,1.1],
      [2090,1,4.3,3.1,4.4,1.2],[2088,-1,1.9,3.3,4.0,1.05],
      [2084,1,3.0,2.7,3.5,.77],[2081,-1,3.4,2.9,4.5,.8],
      [2077,1,2.5,3.4,4.8,1.28],[2075,-1,5.0,3.4,4.7,1.04],
      [2072,-1,1.9,2.1,3.0,.67],[2069,1,2.1,3.3,4.6,.77],
      [2065,-1,2.6,2.6,3.2,.78],[2062,1,2.0,1.7,2.5,.45]
    ];
    for(const [z,side,gap,width,length,rise] of blocks){
      const i=points.findIndex((b,i)=>i>0&&points[i-1][1]>=z&&b[1]<z&&Math.abs(b[0]-1166)<22);
      if(i<0)continue;
      const a=points[i-1],b=points[i],t=(z-a[1])/(b[1]-a[1]);
      const dx=b[0]-a[0],dz=b[1]-a[1],run=Math.hypot(dx,dz),nx=-dz/run,nz=dx/run;
      const centre=mix(a[0],b[0],t);
      let cx=centre+side*(gap+width)*nx,cz=z+side*(gap+width)*nz;
      const crest=z<2129;
      if(crest){
        const segments=state.segments.get(key(Math.floor(cx/TILE),Math.floor(cz/TILE)))||[];
        // A second segment on the inside of a sharp bend can be closer than the
        // station used to place the slab. Leave the full tread clear there too.
        const blocked=()=>segments.some(s=>dist2ToSegment(cx,cz,s)<(Math.max(width,length)+s.width/2+.18)**2);
        for(let shift=0;shift<5&&blocked();shift++){cx+=side*nx;cz+=side*nz;}
        if(blocked())continue;
      }
      // Blocks on the downslope edge expose a taller face as the hillside drops away.
      const drop=rise>.15?clamp(state.ground(centre,z)-state.ground(cx,cz)-.23,0,1.06):0;
      const cell=state.cells.get(key(Math.floor(cx/TILE),Math.floor(cz/TILE)));
      if(cell)(cell.outcrops??=[]).push({cx,cz,nx,nz,width,length,crest,rise:rise+drop});
    }
    // Sparse wind-pruned pines root in the clefts between the exposed slabs.
    // Keep every root outside both the mapped tread and the rock crowns.
    const pockets=[[1155,2068],[1164,2072],[1168,2077],[1154,2080],[1164,2086],
      [1171,2089],[1160,2095],[1174,2097],[1162,2103],[1172,2108],[1164,2113],
      [1177,2118],[1167,2123],[1177,2127]];
    state.crestPines=[];
    const rocks=Array.from(state.cells.values()).flatMap(cell=>cell.outcrops||[]);
    for(const [cx,cz] of pockets){
      for(let i=0;i<12;i++){
        const a=i*2.4,px=cx+Math.cos(a)*.95*Math.sqrt(i),pz=cz+Math.sin(a)*.95*Math.sqrt(i);
        const segments=state.segments.get(key(Math.floor(px/TILE),Math.floor(pz/TILE)))||[];
        if(segments.some(s=>dist2ToSegment(px,pz,s)<(s.width/2+1.1)**2))continue;
        if(rocks.some(r=>{
          const dx=px-r.cx,dz=pz-r.cz;
          return ((dx*r.nx+dz*r.nz)/r.width)**2+((dz*r.nx-dx*r.nz)/r.length)**2<1.05;
        }))continue;
        state.crestPines.push([px,pz]);break;
      }
    }
  }
  function graniteShoulder(block,batch,apron){
    const {cx,cz,nx,nz,width,length,rise}=block,base=state.ground(cx,cz);
    const radii=[.38,.73,.96,1,.88],levels=[1,.87,.61,.23,0],count=11;
    const rings=radii.map(()=>[]),phase=noise(cx|0,cz|0,31)*Math.PI*2;
    for(let j=0;j<count;j++){
      const a=j*Math.PI*2/count+.18,cs=Math.cos(a),sn=Math.sin(a);
      const jitter=.86+.14*noise(cx|0,cz|0,j),dx=Math.sign(cs)*Math.pow(Math.abs(cs),.72)*width*jitter;
      const dz=Math.sign(sn)*Math.pow(Math.abs(sn),.74)*length*jitter;
      for(let r=0;r<rings.length;r++){
        const f=radii[r],relief=levels[r],lean=(1-f)*.28;
        const x=cx+(dx*nx-dz*nz)*f+width*lean*Math.cos(phase);
        const z=cz+(dx*nz+dz*nx)*f+length*lean*Math.sin(phase),ground=state.ground(x,z);
        const crown=rise*relief*(1+.22*Math.cos(a-phase)+.13*Math.sin(3*a+phase));
        rings[r].push([x,r===rings.length-1?ground-.14:mix(ground,base,rise>.15?.31*relief:0)+crown,z]);
      }
    }
    if(rise>.15){
      const rim=rings[2],point=(p,scale,alpha)=>{
        const x=cx+(p[0]-cx)*scale,z=cz+(p[2]-cz)*scale;
        return [x,z,x/2.5,z/2.5,alpha];
      };
      for(let j=0;j<count;j++){
        const k=(j+1)%count,outer=i=>point(rim[i],1.7+.26*noise(cx|0,cz|0,i),0);
        const band=[point(rim[j],.78,1),point(rim[k],.78,1),outer(k),outer(j)];
        MountainTerrain.drapePolygon(band,(poly,height)=>groundFace(apron,poly,height,.047));
      }
    }
    const centre=[cx,base+rise,cz],uvTop=([x,,z])=>[x/1.28,z/1.28];
    for(let j=0;j<count;j++){
      const k=(j+1)%count,pa=rings[0][j],pb=rings[0][k];
      const off=batch.pos.length/3;
      for(const p of [centre,pa,pb]){batch.pos.push(...p);batch.uv.push(...uvTop(p));batch.col.push(255,247,224,255);}
      batch.idx.push(off,off+2,off+1);
      for(let r=0;r<rings.length-1;r++){
        const p=[rings[r][j],rings[r][k],rings[r+1][j],rings[r+1][k]];
        // Project the upper fracture onto the plan and the steep face onto its vertical plane.
        const dx=p[1][0]-p[0][0],dz=p[1][2]-p[0][2],run=Math.hypot(dx,dz)||1;
        const uv=r===0?p.map(uvTop):p.map(([x,y,z])=>[(x*dx+z*dz)/(run*1.28),y/1.28]);
        quad(batch,...p,uv,.89+.09*noise(cx|0,cz|0,j));
      }
    }
  }
  function section(run,i) {
    const {seg:{a,b,len},startNormal:p,endNormal:q}=run,t=i/run.n;
    return {x:mix(a[0],b[0],t),z:mix(a[1],b[1],t),nx:mix(p[0],q[0],t),nz:mix(p[1],q[1],t),
      d:run.d+len*t,textureStation:run.textureStation+run.surfaceLength*t};
  }
  function* cellSpans(runs) {
    for(const run of runs){
      const {seg:{width,way},steps,deck,overall,surveyed}=run;
      // Shared row identity joins successive steps, but never across a gap or bend.
      let from=section(run,run.first);
      for(let i=run.first+1;i<=run.end;i++){
        const to=section(run,i);
        yield {from,to,width,way,steps,deck,overall,surveyed};
        from=to;
      }
    }
  }
  function* buildCell(cell,group,fittings) {
    const batches=new Map();
    let previous=null;
    for(const s of cellSpans(fittings?cell.rails:cell.runs)){
      if(fittings)handrail(s,meshBatch(batches,"rail"));
      else{
        const type=surface(s);
        if(s.steps||type==="plank"||s.deck||type==="steel")previous=tread(s,meshBatch(batches,type),type,previous);
        else{finishTread(previous);previous=null;strip(s,meshBatch(batches,type),type);}
      }
      yield;
    }
    finishTread(previous);
    if(!fittings)for(const rock of cell.outcrops||[]){
      graniteShoulder(rock,meshBatch(batches,"ridge-rock"),meshBatch(batches,"granite"));
      yield;
    }
    for(const [type,batch] of batches){bake(type,batch,group);yield;}
  }
  // Vertices around the photographed outline and fracture lines share an
  // orthographic UV projection. The inscription retains the source aspect ratio.
  function makeSummit(){
    const {ground,mat}=state,[x,z]=state.summit;
    const facePoints=[[96,394],[110,354],[166,247],[216,159],[261,88],[282,58],[308,45],
      [352,39],[397,40],[441,46],[470,58],[494,81],[517,108],[545,163],[570,226],
      [589,287],[616,359],[643,428],[651,458],[639,478],[617,487],[560,484],
      [504,478],[435,464],[374,452],[310,440],[301,425],[203,418],[121,405]];
    const front=[],sides=[],uv=[],sideUv=[],scale=.0053;
    const world=(u,v,depth)=>[(u-369)*scale,(459-v)*scale,depth];
    const addFront=(a,b,c)=>{
      for(const p of [a,b,c]){front.push(...world(...p));uv.push(p[0]/804,1-p[1]/540);}
    };
    const addSide=(a,b,c)=>{
      for(const p of [a,b,c]){sides.push(...p);sideUv.push((p[0]+p[2])*.75,p[1]*.8);}
    };
    const center=[378,262,.27],backCenter=[-.06,1.05,-1.03];
    for(let i=0;i<facePoints.length;i++){
      const j=(i+1)%facePoints.length;
      const verts=[i,j].map(k=>{
        const [u,v]=facePoints[k],deep=-.28+v*.00065+.12*Math.sin(k*.71);
        const a=world(u,v,deep),b=[a[0]*.80,a[1]*.93-.02,-.73+.11*Math.sin(k)];
        return {a,b,px:[u,v,deep]};
      });
      const [v,w]=verts;addFront(center,w.px,v.px);
      addSide(v.a,w.a,v.b);addSide(v.b,w.a,w.b);addSide(backCenter,v.b,w.b);
      if(i>=18||i===0){
        const down=p=>[p[0],Math.min(p[1]-.04,-.65),p[2]-.035];
        addSide(v.a,w.a,down(v.a));addSide(w.a,down(w.a),down(v.a));
      }
    }
    const group=new T.Group();group.name="yeonjudae-summit-marker";
    group.position.set(x,ground(x,z)-.17,z);group.rotation.y=-.25;
    const photo=new T.TextureLoader().load("terrain/yeonjudae-marker.jpg");
    photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=4;
    const face=new T.MeshLambertMaterial({map:photo,side:T.DoubleSide});
    const rear=new T.MeshLambertMaterial({map:mat.stone.map,color:0xb7aa94,side:T.DoubleSide});
    for(const [p,u,m] of [[front,uv,face],[sides,sideUv,rear]]){
      const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
      geo.setAttribute("uv",new T.Float32BufferAttribute(u,2));geo.computeVertexNormals();
      const mesh=new T.Mesh(geo,m);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    }
    state.root.add(group);

  }
  function makeBench(node){
    const [x,z]=node,segments=state.segments.get(key(Math.floor(x/TILE),Math.floor(z/TILE)))||[];
    if(!segments.length)return;
    const s=segments.reduce((a,b)=>dist2ToSegment(x,z,a)<dist2ToSegment(x,z,b)?a:b);
    const t=clamp(((x-s.a[0])*s.dx+(z-s.a[1])*s.dz)/(s.len*s.len),0,1);
    const ax=s.a[0]+s.dx*t,az=s.a[1]+s.dz*t,nx=-s.dz/s.len,nz=s.dx/s.len;
    const side=(x-ax)*nx+(z-az)*nz>=0?1:-1;
    // GPS marks a hiker's observed bench. Keep the seat off the stair tread.
    const offset=Math.max(s.width/2+.55,Math.hypot(ax-x,az-z));
    const cx=ax+nx*offset*side,cz=az+nz*offset*side;
    const group=new T.Group();group.name="gwanak-trail-bench";
    group.position.set(cx,state.ground(cx,cz),cz);group.rotation.y=-Math.atan2(s.dz,s.dx)+(side>0?0:Math.PI);
    const wood=new T.MeshLambertMaterial({map:state.mat.plank.map,color:0xd7bc99});
    const dark=new T.MeshLambertMaterial({color:0x51483c});
    function beam(w,h,d,x,y,z,mat){
      const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);mesh.receiveShadow=true;group.add(mesh);
    }
    for(let i=0;i<4;i++)beam(1.65,.052,.094,0,.45,(i-1.5)*.105,wood);
    for(const x of [-.58,.58])for(const z of [-.135,.135])beam(.07,.82,.07,x,.02,z,dark);
    state.root.add(group);
  }
  function dist2ToSegment(x,z,s) {
    const t=clamp(((x-s.a[0])*s.dx+(z-s.a[1])*s.dz)/(s.len*s.len),0,1);
    return (x-s.a[0]-t*s.dx)**2+(z-s.a[1]-t*s.dz)**2;
  }
  // Each tree pass rewrites its entire visible prefix, even before the next draw.
  function uploadTrees(a,count){
    a.clearUpdateRanges();
    a.addUpdateRange(0,count*a.itemSize);
    a.needsUpdate=true;
  }
  function updateTrees(x,z,tier){
    const {g,ground}=state,templates=g.campusTrees,land=window.MountainTerrain?.landCover;
    if(!land||!templates?.broad.userData.woodlandReady||window.Forest?.off)return;
    const radius=tier==="low"?50:tier==="high"?96:76,cell=tier==="low"?6.5:6.1;
    const [x0,z0,x1,z1]=g.D.bounds;
    const inner=x>x0+radius&&x<x1-radius&&z>z0+radius&&z<z1-radius;
    // Campus trees use their own renderer. A crest pine can still be in range.
    if(inner&&!state.crestPines?.some(([px,pz])=>(x-px)**2+(z-pz)**2<=radius*radius)){
      if(state.trees)for(const m of state.trees){m.count=0;m.visible=false;}
      state.stats.trees=0;
      return;
    }
    if(!state.trees){
      state.trees=[templates.pine,templates.broad].map(template=>{
        const mesh=new T.InstancedMesh(template.geometry,template.material,420);
        mesh.name="hiking-woodland";mesh.count=0;mesh.frustumCulled=false;
        mesh.receiveShadow=true;state.root.add(mesh);return mesh;
      });
    }
    const trees=state.trees,count=[0,0];
    const {o,color,red,gold,snow}=state.treeScratch??={
      o:new T.Object3D(),color:new T.Color(),red:new T.Color(0xb76732),
      gold:new T.Color(0xe5ab51),snow:new T.Color(0xb1a69b)
    };
    const season=document.body.dataset.season;
    if(!inner){
      // Adjacent trees often share a 64 m tile. Check both axes after jitter.
      let lastI,lastJ,segments,rocks;
      for(let j=Math.floor((z-radius)/cell);j<=Math.floor((z+radius)/cell);j++){
        candidate:for(let i=Math.floor((x-radius)/cell);i<=Math.floor((x+radius)/cell);i++){
          const px=(i+.12+.76*noise(i,j,1))*cell,pz=(j+.12+.76*noise(i,j,2))*cell;
          if((x-px)**2+(z-pz)**2>radius*radius||state.inCampus(px,pz)||land(px,pz)!==10)continue;
          // Existing in-campus forest owns both sides of its walking routes.
          // Outside it, open a real-width gap for *all* mapped paths at junctions.
          const ix=Math.floor(px/TILE),iz=Math.floor(pz/TILE);
          if(ix!==lastI||iz!==lastJ){
            const k=key(ix,iz);
            segments=state.segments.get(k);rocks=state.cells.get(k)?.outcrops;
            lastI=ix;lastJ=iz;
          }
          if(segments)for(const s of segments){
            if(dist2ToSegment(px,pz,s)<(s.width/2+1.65)**2)continue candidate;
          }
          if(state.summit&&Math.hypot(px-state.summit[0],pz-state.summit[1])<23)continue;
          // Eungjinjeon sits on an exposed cliff. The weather radar and the
          // surveyed lookout just east of it occupy small clearings.
          if(Math.hypot(px-1207.4,pz-1899.65)<7 || Math.hypot(px-1211,pz-1904)<16 ||
             Math.hypot(px-1145.71,pz-1975.76)<8 || Math.hypot(px-1187.1,pz-1973.4)<8)continue;
          let crest=false,scrub=false;
          if(rocks)for(const r of rocks){
            const d=Math.hypot(px-r.cx,pz-r.cz);
            if(d<Math.max(r.width,r.length)+1.2)continue candidate;
            if(d<8){crest=true;if(r.crest)scrub=true;}
          }
          const variant=crest||noise(i,j,3)<.31?0:1;if(count[variant]>=420)continue;
          const scale=scrub?.21+.18*noise(i,j,4):crest?.43+.32*noise(i,j,4):.57+.6*noise(i,j,4);
          o.position.set(px,ground(px,pz)-.14,pz);o.rotation.set(0,noise(i,j,5)*Math.PI*2,0);
          o.scale.set(scale,scale*(.92+.30*noise(i,j,6)),scale);o.updateMatrix();
          trees[variant].setMatrixAt(count[variant],o.matrix);
          const tint=.73+.25*noise(i,j,7);color.setRGB(tint*.93,tint,tint*.91);
          if(variant===1&&season==="autumn")color.lerp(noise(i,j,8)<.5?red:gold,.68);
          if(season==="winter")color.lerp(snow,.40);
          trees[variant].setColorAt(count[variant]++,color);
        }
      }
    }
    for(const [px,pz] of state.crestPines||[]){
      if(count[0]>=420||(x-px)**2+(z-pz)**2>radius*radius)continue;
      const k=noise(Math.floor(px),Math.floor(pz),18);
      o.position.set(px,ground(px,pz)-.12,pz);o.rotation.set(0,k*Math.PI*2,0);
      o.scale.set(.30+k*.24,.22+k*.16,.32+k*.24);o.updateMatrix();
      trees[0].setMatrixAt(count[0],o.matrix);
      color.setRGB(.66+k*.12,.75+k*.12,.59+k*.12);trees[0].setColorAt(count[0]++,color);
    }
    for(let i=0;i<trees.length;i++){
      const m=trees[i];
      m.count=count[i];m.visible=m.count>0;
      if(!m.count)continue;
      uploadTrees(m.instanceMatrix,m.count);
      uploadTrees(m.instanceColor,m.count);
    }
    state.stats.trees=count[0]+count[1];
  }
  function buildNearby(deadline){
    const work=state.work;
    while(work.length){
      const job=work[work.length-1],entry=job.entry,part=job.fittings?"rail":"surface";
      if(!entry[part])entry[part]=buildCell(entry.cell,job.fittings?entry.details:entry.group,job.fittings);
      if(entry[part].next().done){entry[part]=null;entry[part+"Ready"]=true;work.pop();}
      if(performance.now()>=deadline)break;
    }
    return work.length===0;
  }
  function update(x,z,progressive=false){
    if(!api.stats||!Number.isFinite(x+z))return;
    const tier=window.GFX?.tier||"mid",cx=Math.floor(x/8),cz=Math.floor(z/8);
    const season=document.body.dataset.season,treeReady=!!state.g.campusTrees?.broad.userData.woodlandReady;
    if(cx!==state.cx||cz!==state.cz||tier!==state.lastTier||season!==state.season||treeReady!==state.treeReady){
      Object.assign(state,{cx,cz,lastTier:tier,season,treeReady});
      const radius=tier==="low"?120:tier==="high"?240:180;
      const {cells,cache}=state,work=[];
      const distance=cell=>Math.hypot(Math.max(0,Math.abs(x-(cell.ix+.5)*TILE)-TILE/2),
        Math.max(0,Math.abs(z-(cell.iz+.5)*TILE)-TILE/2));
      for(const [k,entry] of cache){
        const d=distance(entry.cell);
        entry.group.visible=d<=radius;
        if(d>radius+TILE*2){
          entry.group.removeFromParent();entry.group.traverse(m=>m.geometry?.dispose());cache.delete(k);
        }
      }
      let visible=0;
      for(let j=Math.floor((z-radius)/TILE);j<=Math.floor((z+radius)/TILE);j++){
        for(let i=Math.floor((x-radius)/TILE);i<=Math.floor((x+radius)/TILE);i++){
          const k=key(i,j),cell=cells.get(k);
          if(!cell)continue;
          const d=distance(cell);if(d>radius)continue;
          let entry=cache.get(k);
          if(!entry){
            const group=new T.Group(),details=new T.Group();
            group.name="trail-tile";details.name="trail-fittings";
            group.add(details);state.root.add(group);entry={cell,group,details};cache.set(k,entry);
          }
          entry.group.visible=true;entry.details.visible=d<(tier==="low"?55:110);visible++;
          if(!entry.surfaceReady)work.push({entry,fittings:false,priority:d});
          if(cell.rails&&entry.details.visible&&!entry.railReady)work.push({entry,fittings:true,priority:d+TILE});
        }
      }
      // Pop nearest first. An abandoned tile's partially built buffers are
      // collected along with its iterator when the tile leaves the cache.
      state.work=work.sort((a,b)=>b.priority-a.priority);
      state.stats.visibleTiles=visible;
      updateTrees(x,z,tier);
    }
    if(!state.work.length)return;
    if(!progressive||!window.BuildQueue?.slices){buildNearby(Infinity);return;}
    if(!state.queued){
      state.queued=true;
      BuildQueue.slices("mountain-trail-tiles",deadline=>{
        const done=buildNearby(deadline);if(done)state.queued=false;
        return done;
      },()=>state.work.at(-1)?.priority??0);
    }
  }
  start();
})();
