/* Surveyed mountain surface. The rendering and foot-height queries share this TIN. */
(function () {
  "use strict";
  const T = window.THREE;
  const binSize = 32;
  let positions, indices, coarseIndices, tileSizes, campusDelta, campusSize, bounds, material;
  let binCols, binRows, bucketOffsets, bucketFaces, cover, campusHeight, loadPromise;
  let base = 40;
  let originalCampusHeights;
  const adjusted = new WeakSet();

  function contains(x, z) {
    return !!bounds && x >= bounds[0] && x <= bounds[2] && z >= bounds[1] && z <= bounds[3];
  }
  const col = x => Math.max(0, Math.min(binCols-1, Math.floor((x-bounds[0])/binSize)));
  const row = z => Math.max(0, Math.min(binRows-1, Math.floor((z-bounds[1])/binSize)));

  // Each tag either introduces three vertices, or reuses a reversed edge of
  // one of the preceding triangles. The slot retains the exact winding/order.
  function readFaces(bytes, cursor, length, vertexCount) {
    const out=new Uint32Array(length);
    const tags=cursor.offset;
    cursor.offset+=length/3;
    if (cursor.offset>bytes.length) throw Error("Truncated mountain face tags");
    let nextVertex=0;
    function literal() {
      let value=0, scale=1;
      for (;;) {
        if (cursor.offset>=bytes.length || scale>2**28) throw Error("Invalid mountain vertex code");
        const byte=bytes[cursor.offset++];
        value+=(byte&127)*scale;
        if (byte<128) break;
        scale*=128;
      }
      const vertex=nextVertex-((value&1)?-(value+1)/2:value/2);
      if (vertex<0 || vertex>=vertexCount) throw Error("Invalid mountain vertex index");
      nextVertex=Math.max(nextVertex,vertex+1);
      return vertex;
    }
    for (let i=0;i<length;i+=3) {
      const tag=bytes[tags+i/3];
      if (!tag) {
        out[i]=literal(); out[i+1]=literal(); out[i+2]=literal();
        continue;
      }
      const edge=i-1-Math.floor((tag-1)/3), slot=(tag-1)%3;
      if (tag>192 || edge<0) throw Error("Invalid mountain edge reference");
      out[i+slot]=out[edge%3===2?edge-2:edge+1];
      out[i+(slot+1)%3]=out[edge];
      out[i+(slot+2)%3]=literal();
    }
    return out;
  }

  function unpackTerrain(buffer) {
    let positions, indices, coarseIndices, tileSizes, campusDelta;
    const head=new DataView(buffer), format=head.getUint32(0);
    if (format!==0x47574d33 && format!==0x47574d32) throw Error("Invalid mountain terrain header");
    const count=head.getUint32(4,true), fine=head.getUint32(8,true), coarse=head.getUint32(12,true);
    const tiles=head.getUint32(16,true);
    const campusSize=head.getUint32(20,true);
    const posOffset=40+tiles*8, posEnd=posOffset+12*count, deltaBytes=2*campusSize*campusSize;
    if (!count || !tiles || fine%3 || coarse%3 || posEnd+deltaBytes+(fine+coarse)/3>buffer.byteLength)
      throw Error("Truncated mountain terrain");
    const bounds=Array.from(new Float32Array(buffer,24,4));
    tileSizes=new Uint32Array(buffer,40,2*tiles);
    if (format===0x47574d33) {
      const bytes=new Uint8Array(buffer);
      positions=new Float32Array(3*count);
      const unpacked=new Uint8Array(positions.buffer);
      for (let plane=0;plane<12;plane++) {
        const start=posOffset+plane*count;
        for (let i=0;i<count;i++) unpacked[plane+12*i]=bytes[start+i];
      }
      // Release the inflated wire buffer once both index streams are decoded.
      tileSizes=tileSizes.slice();
      campusDelta=new Int16Array(buffer,posEnd,campusSize*campusSize).slice();
      const cursor={offset:posEnd+deltaBytes};
      indices=readFaces(bytes,cursor,fine,count);
      coarseIndices=readFaces(bytes,cursor,coarse,count);
      if (cursor.offset!==buffer.byteLength) throw Error("Invalid mountain terrain length");
    } else {
      // Offline installations can still have just the previous terrain in the runtime cache.
      const lowOffset=posEnd+4*fine, deltaOffset=lowOffset+4*coarse;
      if (deltaOffset+deltaBytes!==buffer.byteLength) throw Error("Truncated mountain terrain");
      positions=new Float32Array(buffer,posOffset,3*count);
      indices=new Uint32Array(buffer,posEnd,fine);
      coarseIndices=new Uint32Array(buffer,lowOffset,coarse);
      for(const data of [indices,coarseIndices]) for(let i=1;i<data.length;i++) data[i]+=data[i-1];
      campusDelta=new Int16Array(buffer,deltaOffset);
    }
    return {positions,indices,coarseIndices,tileSizes,campusDelta,campusSize,bounds};
  }

  function decode(buffer) {
    ({positions,indices,coarseIndices,tileSizes,campusDelta,campusSize,bounds}=unpackTerrain(buffer));
    binCols = Math.ceil((bounds[2]-bounds[0])/binSize);
    binRows = Math.ceil((bounds[3]-bounds[1])/binSize);
    // Packed bin ranges keep small trail footprints from scanning hundreds of
    // unrelated faces. Fill in survey order to retain shared-edge tie breaking.
    const cells = binCols*binRows, cursor = new Uint32Array(cells);
    function visitFaces(write) {
      for (let k=0;k<indices.length;k+=3) {
        const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
        const left=col(Math.min(positions[a],positions[b],positions[c]));
        const right=col(Math.max(positions[a],positions[b],positions[c]));
        const top=row(Math.min(positions[a+2],positions[b+2],positions[c+2]));
        const bottom=row(Math.max(positions[a+2],positions[b+2],positions[c+2]));
        for(let j=top;j<=bottom;j++)for(let cell=j*binCols+left;cell<=j*binCols+right;cell++){
          if(write)bucketFaces[cursor[cell]++]=k;
          else cursor[cell]++;
        }
      }
    }
    visitFaces(false);
    bucketOffsets=new Uint32Array(cells+1);
    for(let cell=0;cell<cells;cell++)bucketOffsets[cell+1]=bucketOffsets[cell]+cursor[cell];
    bucketFaces=new Uint32Array(bucketOffsets[cells]);
    cursor.set(bucketOffsets.subarray(0,cells));visitFaces(true);
  }

  function heightAt(x, z) {
    if (!contains(x,z)) return NaN;
    const cell=row(z)*binCols+col(x);
    for(let i=bucketOffsets[cell];i<bucketOffsets[cell+1];i++){
      const k=bucketFaces[i];
      const a=indices[k]*3, b=indices[k+1]*3, c=indices[k+2]*3;
      const abx=positions[b]-positions[a], abz=positions[b+2]-positions[a+2];
      const acx=positions[c]-positions[a], acz=positions[c+2]-positions[a+2];
      const det=abx*acz-abz*acx;
      if (Math.abs(det)<1e-9) continue;
      const dx=x-positions[a], dz=z-positions[a+2];
      const u=(dx*acz-dz*acx)/det, v=(abx*dz-abz*dx)/det;
      if (u>=-1e-5 && v>=-1e-5 && u+v<=1.00001)
        return positions[a+1]+u*(positions[b+1]-positions[a+1])+v*(positions[c+1]-positions[a+1])-base;
    }
    // Inside the campus cutout, the matching surface is the original campus mesh.
    return campusHeight ? campusHeight(x,z) : NaN;
  }

  // Intersect a trail footprint with the surveyed ground faces. At the clipped
  // vertices the height and the trail attributes both interpolate linearly.
  function drapePolygon(vertices, emit) {
    let xmin=Infinity,xmax=-Infinity,zmin=Infinity,zmax=-Infinity;
    for(const p of vertices){
      xmin=Math.min(xmin,p[0]);xmax=Math.max(xmax,p[0]);zmin=Math.min(zmin,p[1]);zmax=Math.max(zmax,p[1]);
    }
    const i0=col(xmin),i1=col(xmax),j0=row(zmin),j1=row(zmax);
    const seen=i0===i1&&j0===j1?null:new Set();
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const cell=j*binCols+i;
      for(let fi=bucketOffsets[cell];fi<bucketOffsets[cell+1];fi++){
        const k=bucketFaces[fi];
        if(seen){if(seen.has(k))continue;seen.add(k);}
        const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
        const ax=positions[a],az=positions[a+2],bx=positions[b],bz=positions[b+2],cx=positions[c],cz=positions[c+2];
        if(Math.max(ax,bx,cx)<xmin||Math.min(ax,bx,cx)>xmax||Math.max(az,bz,cz)<zmin||Math.min(az,bz,cz)>zmax)continue;
        const dx=bx-ax,dz=bz-az,ex=cx-ax,ez=cz-az,det=dx*ez-dz*ex;
        if(Math.abs(det)<1e-9)continue;
        const winding=Math.sign(det);
        let poly=vertices;
        for(const [x,z,x1,z1] of [[ax,az,bx,bz],[bx,bz,cx,cz],[cx,cz,ax,az]]){
          const sx=(x1-x)*winding,sz=(z1-z)*winding;
          const distances=poly.map(p=>sx*(p[1]-z)-sz*(p[0]-x));
          if(distances.every(d=>d>=0))continue;
          if(distances.every(d=>d<=0)){poly=[];break;}
          const clipped=[];
          for(let q=0;q<poly.length;q++){
            const r=(q+1)%poly.length,d0=distances[q],d1=distances[r];
            if(d0>=0)clipped.push(poly[q]);
            if(d0*d1<0){const t=d0/(d0-d1);clipped.push(poly[q].map((v,h)=>v+(poly[r][h]-v)*t));}
          }
          if(clipped.length<3){poly=[];break;}
          poly=clipped;
        }
        if(poly.length<3)continue;
        const y=positions[a+1]-base,dy=positions[b+1]-positions[a+1],ey=positions[c+1]-positions[a+1];
        emit(poly,(x,z)=>y+dy*((x-ax)*ez-(z-az)*ex)/det+ey*(dx*(z-az)-dz*(x-ax))/det);
        if(poly===vertices)return;
      }
    }
  }

  async function loadCover() {
    const img = new Image();
    img.src = "terrain/gwanak-landcover.png";
    try {
      await img.decode();
    } catch (error) {
      // Recover a single transient response while the elevation grid loads.
      // Missing files and invalid image data keep the normal fallback.
      const timing=window.performance?.getEntriesByName?.(img.src,"resource")?.at(-1);
      if (![502,503,504].includes(timing?.responseStatus)) throw error;
      await new Promise(resolve=>setTimeout(resolve,180));
      let timer;
      try {
        img.src = "terrain/gwanak-landcover.png";
        await Promise.race([
          img.decode(),
          new Promise((_,reject)=>{
            timer=setTimeout(()=>{
              img.removeAttribute("src");
              reject(error);
            },1500);
          })
        ]);
      } finally {
        clearTimeout(timer);
      }
    }
    const isMob = Math.min(innerWidth||9999,innerHeight||9999)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
    const canvas = document.createElement("canvas");
    canvas.width=isMob?Math.max(1,img.naturalWidth>>1):img.naturalWidth;
    canvas.height=isMob?Math.max(1,img.naturalHeight>>1):img.naturalHeight;
    const ctx=canvas.getContext("2d", {willReadFrequently:true});
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const colors=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    const data=new Uint8Array(canvas.width*canvas.height);
    for(let i=0;i<data.length;i++) data[i]=colors[i*4];
    cover={width:canvas.width,height:canvas.height,data};
    canvas.width=canvas.height=1;
  }

  async function inflateTerrain(response) {
    if (!response.ok) throw Error("Mountain terrain HTTP "+response.status);
    const bytes=new Uint8Array(await response.arrayBuffer());
    // Some static servers add Content-Encoding: gzip and decode this automatically.
    if (bytes[0]!==0x1f || bytes[1]!==0x8b) return bytes.buffer;
    if (window.DecompressionStream) {
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Response(stream).arrayBuffer();
    }
    await new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="vendor/pako-inflate.min.js"; script.onload=resolve; script.onerror=reject;
      document.head.appendChild(script);
    });
    return window.pako.inflate(bytes).buffer;
  }

  function load() {
    if (!loadPromise) loadPromise = Promise.all([
      fetch("terrain/gwanak-mountain-v3.bin.gz").then(inflateTerrain).then(decode)
        .catch(()=>fetch("terrain/gwanak-mountain.bin.gz").then(inflateTerrain).then(decode)),
      loadCover().catch(error=>console.warn("Mountain WorldCover", error))
    ]);
    return loadPromise;
  }

  function landCover(x,z) {
    if (!cover || !contains(x,z)) return 0;
    const {width,height}=cover;
    const i=Math.min(width-1,Math.floor((x-bounds[0])/(bounds[2]-bounds[0])*width));
    const j=Math.min(height-1,Math.floor((z-bounds[1])/(bounds[3]-bounds[1])*height));
    return cover.data[j*width+i];
  }

  function applyCampus(data) {
    if (!campusDelta || adjusted.has(data)) return;
    if (data.hm.n !== campusSize) throw Error("Mountain and campus sampling grids differ");
    originalCampusHeights=data.hm.v;
    data.hm.v=originalCampusHeights.map((height,i)=>height+campusDelta[i]*.1);
    adjusted.add(data);
  }

  function surfaceMaterial(G) {
    const material=new T.MeshLambertMaterial({color:0x65775a});
    if (!cover) return material;
    // Separate masks can be filtered across adjacent 10 m cells. Interpolating raw
    // category numbers would invent land classes between forest and exposed rock.
    const {width,height}=cover;
    const classesRGB=new Uint8Array(width*height*4);
    for(let j=0;j<height;j++) for(let i=0;i<width;i++) {
      const cls=cover.data[j*width+i], k=((height-1-j)*width+i)*4;
      classesRGB[k]=cls===10?255:0;
      classesRGB[k+1]=cls===60?255:0;
      classesRGB[k+2]=cls===50?255:0;
      classesRGB[k+3]=255;
    }
    const coverage=new T.DataTexture(classesRGB,width,height,T.RGBAFormat);
    coverage.magFilter=T.LinearFilter;
    coverage.minFilter=T.LinearMipmapLinearFilter; coverage.generateMipmaps=true; coverage.needsUpdate=true;
    const loader=new T.TextureLoader();
    function detail(url) {
      const texture=loader.load(url);
      texture.wrapS=texture.wrapT=T.RepeatWrapping;
      texture.colorSpace=T.SRGBColorSpace;
      texture.anisotropy=Math.min(4,G.renderer.capabilities.getMaxAnisotropy());
      return texture;
    }
    const duff=detail("terrain/trail-ground.jpg"), granite=detail("terrain/trail-bedrock.jpg");
    const crowns=detail("tex/canopy-256.jpg");
    const classes = new T.Vector4(bounds[0],bounds[3],1/(bounds[2]-bounds[0]),1/(bounds[3]-bounds[1]));
    const tint={value:new T.Vector4(1,1,1,0)};
    api.tint=tint.value;
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{
        gwCover:{value:coverage},gwForestGround:{value:duff},gwStoneGround:{value:granite},gwCrownMap:{value:crowns},
        gwCoverMap:{value:classes},gwMountainTint:tint
      });
      shader.vertexShader="varying vec3 gwTerrainP; varying vec3 gwTerrainN;\n"+shader.vertexShader
        .replace("#include <begin_vertex>","#include <begin_vertex>\ngwTerrainP=position;gwTerrainN=normal;");
      shader.fragmentShader=`
        varying vec3 gwTerrainP; varying vec3 gwTerrainN;
        uniform sampler2D gwCover,gwForestGround,gwStoneGround,gwCrownMap;
        uniform vec4 gwCoverMap,gwMountainTint;
        float gwGH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float gwGN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gwGH(i),gwGH(i+vec2(1,0)),f.x),mix(gwGH(i+vec2(0,1)),gwGH(i+vec2(1,1)),f.x),f.y);}
      `+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
        vec2 groundUv=vec2(gwTerrainP.x-gwCoverMap.x,gwCoverMap.y-gwTerrainP.z)*gwCoverMap.zw;
        vec3 land=texture2D(gwCover,groundUv).rgb;
        float woodland=land.r, bare=land.g;
        vec3 n=abs(normalize(gwTerrainN));
        // The summit's exposed rock can occupy less than a 10 m WorldCover pixel.
        // Use Sentinel's actual rock/vegetation colour only on the steep uplands.
        float greenness=(diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/max(diffuseColor.g,0.01);
        float luminance=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
        float paleRock=smoothstep(0.09,0.34,luminance)*smoothstep(320.0,490.0,gwTerrainP.y);
        float ridgeOutcrop=smoothstep(0.36,0.72,gwGN(gwTerrainP.xz*0.018+vec2(2.4,6.1))*0.65+gwGN(gwTerrainP.xz*0.055+1.3)*0.35);
        float cliff=smoothstep(190.0,370.0,gwTerrainP.y)*(1.0-smoothstep(0.60,0.89,n.y))*(0.55+0.45*ridgeOutcrop);
        float granite=max(bare,max(paleRock,cliff)*(1.0-smoothstep(0.14,0.40,greenness))*(1.0-land.b));
        // The photographed Yeonjudae platform is exposed bedrock. At 10 m the
        // land-cover grid still labels part of this narrow N–S outcrop as trees.
        vec2 summitOffset=(gwTerrainP.xz-vec2(1170.5,1860.1))*vec2(1.12,0.92);
        float summitRock=1.0-smoothstep(16.0,26.0,length(summitOffset)+2.0*(0.2-luminance));
        granite=max(granite,summitRock);
        float distanceXZ=distance(gwTerrainP.xz,cameraPosition.xz);
        float nearGround=1.0-smoothstep(18.0,90.0,distanceXZ);
        float forestMix=mix(0.34*(1.0-land.b),1.0,woodland)*nearGround*(1.0-granite);
        ${window.Forest?.mountainImageGrade||""}
        diffuseColor.rgb*=mix(vec3(1.0),gwMountainTint.rgb,woodland*(1.0-granite));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.38,0.41,0.40),woodland*gwMountainTint.a);
        float canopy=woodland*(1.0-granite)*smoothstep(15.0,60.0,distanceXZ)*(1.0-smoothstep(1400.0,3800.0,distanceXZ));
        if(canopy>0.001) {
          vec2 ground=gwTerrainP.xz;
          // 52~75m 큰 얼룩 대신 14~24m 실제 수관 알갱이 + 소나무(암녹)/참나무(온녹) 군락 색차 + 화면공간 수관 요철
          float cFine=texture2D(gwCrownMap,ground/14.5).g;
          float cMid=texture2D(gwCrownMap,mat2(0.8,-0.6,0.6,0.8)*ground/25.0+vec2(0.37,0.19)).g;
          float cMix=mix(cFine,cMid,0.42);
          float stipple=0.82+0.36*smoothstep(0.04,0.34,cMix);
          float crownRel=clamp((dFdx(cMix)+dFdy(cMix))*3.2,-0.15,0.17);
          float stand=gwGN(ground*0.014+vec2(3.1,7.4))*0.65+gwGN(ground*0.035+1.2)*0.35;
          vec3 species=mix(vec3(0.84,0.93,0.89),vec3(1.07,1.04,0.88),smoothstep(0.28,0.78,stand));
          float ridgeLit=mix(0.88,1.06,smoothstep(0.55,0.92,n.y));
          diffuseColor.rgb*=mix(vec3(1.0),species*stipple*ridgeLit*(1.0+crownRel),canopy);
        }
        if (forestMix>0.001) {
          vec3 litter=texture2D(gwForestGround,gwTerrainP.xz*0.26).rgb;
          diffuseColor.rgb=mix(diffuseColor.rgb,litter*vec3(0.82,0.85,0.72),forestMix*0.82);
        }
        // 관악산 화강암 암릉: 도메인 워핑 불규칙 화강암 절리 + 실사 화강암 텍스처(원경 1탭 / 근경 2중 트라이플래너) + 화면공간 암반 요철
        float rockVis=granite*(1.0-smoothstep(1900.0,3800.0,distanceXZ));
        if (rockVis>0.001) {
          float rockNear=1.0-smoothstep(70.0,280.0,distanceXZ);
          vec2 rw=vec2(gwGN(gwTerrainP.xz*0.028+vec2(1.7,4.2)),gwGN(gwTerrainP.xz*0.028+vec2(8.3,2.9)))-0.5;
          vec2 q1=mat2(0.82,-0.57,0.57,0.82)*(gwTerrainP.xz*0.036+vec2(gwTerrainP.y*0.042,-gwTerrainP.y*0.028))+rw*1.35;
          vec2 q2=mat2(0.62,0.78,-0.78,0.62)*(gwTerrainP.xz*0.068+vec2(-gwTerrainP.y*0.035,gwTerrainP.y*0.052))-rw*1.1;
          float blockN=gwGN(q1)*0.55+gwGN(q2*1.7)*0.45;
          float jA=abs(gwGN(q1*1.45+blockN*0.85)*2.0-1.0);
          float jB=abs(gwGN(q2*1.35-blockN*0.75)*2.0-1.0);
          float crack=smoothstep(0.025,0.22,min(jA,jB));
          float streak=0.82+0.18*gwGN(vec2((gwTerrainP.x*0.7-gwTerrainP.z*0.7)*0.09+rw.x*0.6,gwTerrainP.y*0.022));
          // 원경도 실제 화강암 사진 텍스처를 1탭 샘플링해 진짜 돌 입자감 확보
          vec2 farUv=gwTerrainP.xz*0.024+vec2(gwTerrainP.y*0.019,-gwTerrainP.y*0.014)+rw*0.18;
          vec3 photoFar=texture2D(gwStoneGround,farUv).rgb;
          vec3 paleGran=mix(vec3(0.55,0.55,0.53),vec3(0.76,0.75,0.71),smoothstep(0.24,0.80,blockN));
          vec3 warmGran=mix(paleGran,vec3(0.65,0.60,0.52),smoothstep(0.52,0.86,gwGN(gwTerrainP.xz*0.022+4.3))*0.48);
          vec3 cragCol=mix(warmGran,photoFar*1.12,0.48)*mix(0.45,1.08,crack)*mix(1.0,streak,1.0-n.y);
          float ledgeMoss=smoothstep(0.68,0.92,n.y)*smoothstep(0.46,0.82,gwGN(gwTerrainP.xz*0.065+1.7))*(1.0-smoothstep(410.0,540.0,gwTerrainP.y));
          cragCol=mix(cragCol,vec3(0.25,0.31,0.21),ledgeMoss*0.42);
          float relief=clamp((dFdx(blockN*crack)+dFdy(blockN*crack))*3.2,-0.20,0.22);
          cragCol*=1.0+relief;
          vec3 rockCol=mix(diffuseColor.rgb*0.42+cragCol*0.72,cragCol,0.68);
          if (rockNear>0.001) {
            vec3 weights=pow(n,vec3(4.0)); weights/=max(dot(weights,vec3(1.0)),0.001);
            vec3 rFine=texture2D(gwStoneGround,gwTerrainP.zy*0.21).rgb*weights.x+
                       texture2D(gwStoneGround,gwTerrainP.xz*0.21).rgb*weights.y+
                       texture2D(gwStoneGround,gwTerrainP.xy*0.21).rgb*weights.z;
            vec3 rBroad=texture2D(gwStoneGround,gwTerrainP.zy*0.055+vec2(0.31,0.17)).rgb*weights.x+
                        texture2D(gwStoneGround,gwTerrainP.xz*0.055+vec2(0.31,0.17)).rgb*weights.y+
                        texture2D(gwStoneGround,gwTerrainP.xy*0.055+vec2(0.31,0.17)).rgb*weights.z;
            vec3 photoRock=mix(rFine,rBroad,0.40)*mix(0.52,1.12,crack)*mix(1.0,streak,1.0-n.y);
            float microL=dot(rFine,vec3(0.299,0.587,0.114));
            photoRock*=1.0+clamp((dFdx(microL)+dFdy(microL))*2.2,-0.16,0.18)+relief*0.50;
            photoRock=mix(photoRock,photoRock*vec3(0.76,0.84,0.68),ledgeMoss*0.45);
            rockCol=mix(rockCol,photoRock,rockNear);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,rockCol,rockVis*mix(0.74,0.94,rockNear));
        }
      `);
      window.Forest?.mountainAtmosphere?.(shader);
    };
    material.customProgramCacheKey=()=>"gwMtnSurf";
    return material;
  }

  function setMosaic(texture) {
    if(!api.mesh) return;
    material.map=texture; material.color.set(0xffffff); material.needsUpdate=true;
  }

  // Four consecutive coarse tile ranges share one immutable draw when every tile would
  // already pass the camera's LOD and frustum tests. At a silhouette or a LOD boundary
  // the original tile ranges are drawn separately. Nothing extra reaches the GPU.
  function mountTiles(ground,geometry,nearDistance) {
    const coarseIndex=new T.BufferAttribute(coarseIndices,1), chunks=[], detailedTiles=[];
    const surface=new T.LOD(), frustum=new T.Frustum(), projection=new T.Matrix4();
    const eye=new T.Vector3(), worldSphere=new T.Sphere(), vertex=new T.Vector3();
    surface.matrixAutoUpdate=false;
    // Every range has the identity local transform. Propagate only when their ground moves.
    surface.updateMatrixWorld=function(){
      if(this.matrixWorldNeedsUpdate||!this.matrixWorld.equals(ground.matrixWorld)){
        T.Object3D.prototype.updateMatrixWorld.call(this,true);
      }
    };
    ground.add(surface);

    function rangeMesh(name,index,start,count,box) {
      const geo=new T.BufferGeometry();
      for(const key in geometry.attributes) geo.setAttribute(key,geometry.attributes[key]);
      geo.setIndex(index); geo.setDrawRange(start,count);
      geo.boundingBox=box; geo.boundingSphere=box.getBoundingSphere(new T.Sphere());
      const mesh=new T.Mesh(geo,material);
      mesh.name=name; mesh.renderOrder=-5; mesh.matrixAutoUpdate=false;
      mesh.frustumCulled=false; // Selected below, using the original per-tile spheres.
      mesh.receiveShadow=index===geometry.index;
      mesh.visible=mesh.receiveShadow;
      mesh.raycast=()=>{};
      surface.add(mesh);
      return mesh;
    }
    const tilesPerBatch=4,tileCount=tileSizes.length/2;
    let fineStart=0,coarseStart=0;
    for(let first=0;first<tileCount;first+=tilesPerBatch) {
      const tiles=[], chunkBox=new T.Box3(), start=coarseStart;
      for(let tile=first;tile<Math.min(first+tilesPerBatch,tileCount);tile++) {
        const fineCount=tileSizes[tile*2],coarseCount=tileSizes[tile*2+1],box=new T.Box3();
        for(let k=fineStart;k<fineStart+fineCount;k++) box.expandByPoint(vertex.fromArray(positions,indices[k]*3));
        const fine=rangeMesh("gwanak-walkable-slope",geometry.index,fineStart,fineCount,box);
        const coarse=rangeMesh("gwanak-distant-slope",coarseIndex,coarseStart,coarseCount,box);
        const sphere=fine.geometry.boundingSphere;
        tiles.push({fine,coarse,sphere,distance:nearDistance+sphere.radius});
        detailedTiles.push(fine); chunkBox.union(box);
        fineStart+=fineCount; coarseStart+=coarseCount;
      }
      const batch=rangeMesh("gwanak-distant-slope-batch",coarseIndex,start,coarseStart-start,chunkBox);
      chunks.push({tiles,batch});
    }

    // WebGLRenderer updates LODs while building each camera's render list, including
    // reflections/XR. All render ranges stay immutable for nested render passes.
    surface.update=function(camera) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      const scale=ground.matrixWorld.getMaxScaleOnAxis(),zoom=camera.zoom;
      for(const {tiles,batch} of chunks) {
        let allCoarse=true;
        for(const tile of tiles) {
          worldSphere.center.copy(tile.sphere.center).applyMatrix4(ground.matrixWorld);
          worldSphere.radius=tile.sphere.radius*scale;
          const visible=frustum.intersectsSphere(worldSphere);
          const limit=tile.distance*zoom;
          const near=visible && eye.distanceToSquared(worldSphere.center)<limit*limit;
          tile.fine.visible=near;
          tile.coarse.visible=visible && !near;
          if(!tile.coarse.visible) allCoarse=false;
        }
        batch.visible=allCoarse;
        if(allCoarse) for(const tile of tiles) tile.coarse.visible=false;
      }
    };
    return detailedTiles;
  }

  function mount(G) {
    if (!positions) return null;
    if (api.mesh) return api.mesh;
    base=G.BASE; campusHeight=G.campusHeight;
    // Saved ridge destinations are selected from the original campus elevation grid.
    if(originalCampusHeights) api.checkpointHeight=(x,z)=>campusHeight(x,z,originalCampusHeights);
    const [w,n,e,s]=G.D.bounds, imageRadius=8320;
    const geometry=new T.BufferGeometry(), uv=new Float32Array(positions.length/3*2);
    for(let i=0;i<uv.length/2;i++) {
      uv[2*i]=(positions[3*i]-w+imageRadius)/(e-w+2*imageRadius);
      uv[2*i+1]=(s+imageRadius-positions[3*i+2])/(s-n+2*imageRadius);
    }
    geometry.setAttribute("position",new T.BufferAttribute(positions,3));
    geometry.setAttribute("uv",new T.BufferAttribute(uv,2));
    geometry.setIndex(new T.BufferAttribute(indices,1));
    geometry.computeVertexNormals();
    material=surfaceMaterial(G);
    // This single physics target retains the full surface when camera LOD changes.
    // Frustum culling and draw calls belong to its independently bounded children.
    api.mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({visible:false}));
    api.mesh.position.y=-base;
    api.mesh.matrixAutoUpdate=false;api.mesh.updateMatrix();
    api.mesh.name="gwanak-mountain-ground";
    const nearDistance=matchMedia("(max-width: 760px)").matches?420:620;
    const detailedTiles=mountTiles(api.mesh,geometry,nearDistance);
    api.mesh.raycast=(raycaster,hits)=>{
      const start=hits.length;
      for(const mesh of detailedTiles) {
        const first=hits.length;
        T.Mesh.prototype.raycast.call(mesh,raycaster,hits);
        // Public hits historically used face indices local to each detailed tile.
        for(let i=first;i<hits.length;i++) hits[i].faceIndex-=mesh.geometry.drawRange.start/3;
      }
      for(let i=start;i<hits.length;i++) hits[i].object=api.mesh;
    };
    G.scene.add(api.mesh);
    // In normal play forest.js shares one regional mosaic across the two meshes.
    if (!window.Forest || window.Forest.off) new T.TextureLoader().load("terrain/gwanak-sentinel.jpg",texture=>{
      texture.colorSpace=T.SRGBColorSpace; setMosaic(texture);
    });
    return api.mesh;
  }

  const api=window.MountainTerrain={load,contains,heightAt,drapePolygon,landCover,applyCampus,mount,setMosaic,
    mesh:null,get bounds(){return bounds;}};
})();
