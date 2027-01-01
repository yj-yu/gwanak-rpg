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

  // Reversed edges reference recent triangles, preserving winding.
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
    // Faces arrive in increasing order. Store each gap in base 128.
    const cells=binCols*binRows,previous=new Uint32Array(cells);
    bucketOffsets=new Uint32Array(cells+1);
    function visitFaces(write) {
      for (let k=0,face=0;k<indices.length;k+=3,face++) {
        const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
        const left=col(Math.min(positions[a],positions[b],positions[c]));
        const right=col(Math.max(positions[a],positions[b],positions[c]));
        const top=row(Math.min(positions[a+2],positions[b+2],positions[c+2]));
        const bottom=row(Math.max(positions[a+2],positions[b+2],positions[c+2]));
        for(let j=top;j<=bottom;j++)for(let cell=j*binCols+left;cell<=j*binCols+right;cell++){
          let d=face-previous[cell],p=bucketOffsets[cell+1];
          previous[cell]=face;
          while(d>127){
            if(write)bucketFaces[p]=(d&127)|128;
            p++;d>>>=7;
          }
          if(write)bucketFaces[p]=d;
          bucketOffsets[cell+1]=p+1;
        }
      }
    }
    visitFaces(false);
    // Counts become write cursors, then exclusive ends on the second pass.
    let total=0;
    for(let i=1;i<=cells;i++){
      const count=bucketOffsets[i];bucketOffsets[i]=total;total+=count;
    }
    bucketFaces=new Uint8Array(total);
    previous.fill(0);
    visitFaces(true);
  }

  function heightAt(x, z) {
    if (!contains(x,z)) return NaN;
    const cell=row(z)*binCols+col(x);
    for(let fi=bucketOffsets[cell],end=bucketOffsets[cell+1],face=0,shift=0;fi<end;fi++){
      const code=bucketFaces[fi];
      face+=(code&127)<<shift;
      if(code>127){shift+=7;continue;}
      shift=0;
      const k=face*3;
      const a=indices[k]*3, b=indices[k+1]*3, c=indices[k+2]*3;
      const ax=positions[a],az=positions[a+2];
      const abx=positions[b]-ax, abz=positions[b+2]-az;
      const acx=positions[c]-ax, acz=positions[c+2]-az;
      const det=abx*acz-abz*acx;
      if (Math.abs(det)<1e-9) continue;
      const dx=x-ax, dz=z-az;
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
    const distances=[];
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const cell=j*binCols+i;
      for(let fi=bucketOffsets[cell],end=bucketOffsets[cell+1],face=0,shift=0;fi<end;fi++){
        const code=bucketFaces[fi];
        face+=(code&127)<<shift;
        if(code>127){shift+=7;continue;}
        shift=0;
        const k=face*3;
        const a=indices[k]*3,b=indices[k+1]*3,c=indices[k+2]*3;
        const ax=positions[a],az=positions[a+2],bx=positions[b],bz=positions[b+2],cx=positions[c],cz=positions[c+2];
        if(Math.max(ax,bx,cx)<xmin||Math.min(ax,bx,cx)>xmax||Math.max(az,bz,cz)<zmin||Math.min(az,bz,cz)>zmax)continue;
        // Each triangle occupies a rectangle of bins. Only clip in the first shared bin.
        if((i>i0&&col(Math.min(ax,bx,cx))<i)||(j>j0&&row(Math.min(az,bz,cz))<j))continue;
        const dx=bx-ax,dz=bz-az,ex=cx-ax,ez=cz-az,det=dx*ez-dz*ex;
        if(Math.abs(det)<1e-9)continue;
        const winding=Math.sign(det);
        let poly=vertices;
        let x=ax,z=az;
        for(let edge=0;edge<3;edge++){
          const x1=edge===0?bx:edge===1?cx:ax,z1=edge===0?bz:edge===1?cz:az;
          const sx=(x1-x)*winding,sz=(z1-z)*winding;
          let inside=true,outside=true;
          for(let n=0;n<poly.length;n++){
            const p=poly[n],d=sx*(p[1]-z)-sz*(p[0]-x);
            distances[n]=d;inside&&=d>=0;outside&&=d<=0;
          }
          x=x1;z=z1;
          if(inside)continue;
          if(outside){poly=null;break;}
          const clipped=[];
          for(let q=0;q<poly.length;q++){
            const r=(q+1)%poly.length,d0=distances[q],d1=distances[r];
            if(d0>=0)clipped.push(poly[q]);
            if(d0*d1<0){const t=d0/(d0-d1);clipped.push(poly[q].map((v,h)=>v+(poly[r][h]-v)*t));}
          }
          if(clipped.length<3){poly=null;break;}
          poly=clipped;
        }
        if(!poly||poly.length<3)continue;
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
      // Retry a transient response once. Retain the fallback on failure.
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
    // The gzip signature may span chunks. Check it before copying the body.
    const body=response.body;
    if (window.DecompressionStream && body?.getReader && typeof TransformStream==="function") {
      const reader=body.getReader(),prefix=[];
      let magic=0,n=0;
      try {
        while (n<2) {
          const {value,done}=await reader.read();
          if (done) break;
          if (!value.length) continue;
          prefix.push(value);
          for (let i=0;i<value.length&&n<2;i++,n++) magic=(magic<<8)|value[i];
        }
      } finally { reader.releaseLock(); }
      const source=body.pipeThrough(new TransformStream({
        start(c){ for (const chunk of prefix) c.enqueue(chunk); }
      }));
      const data=magic===0x1f8b?source.pipeThrough(new DecompressionStream("gzip")):source;
      return new Response(data).arrayBuffer();
    }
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

  /* Shared mountain ecology (tools/build_mountain_ecology.py). Rock, sky
     and evergreens come from summer NDVI, elevation and March NDVI.
     ?ecology=0 uses means across the campus and horizon. */
  const ecoData=new T.DataTexture(new Uint8Array([20,184,70,255]),1,1,T.RGBAFormat);ecoData.needsUpdate=true;
  const grey=new T.DataTexture(new Uint8Array([54,54,54,255]),1,1,T.RGBAFormat);grey.needsUpdate=true;
  const ecology={ready:false,season:"",
    uniforms:{gwEco:{value:ecoData},gwEcoCrown:{value:grey},gwEcoDuff:{value:grey},gwEcoMap:{value:new T.Vector4(0,0,0,0)},
    // Strength, colour threshold, snow, leaf fall.
      gwEcoS:{value:new T.Vector4(0,1,0,0)},
      gwEcoA:{value:new T.Vector3()},gwEcoB:{value:new T.Vector3()},gwEcoC:{value:new T.Vector3()},gwEcoP:{value:new T.Vector3()}},
    // Linear seasonal reflectance from April Sentinel-2.
    palette:{
      spring:[[.120,.182,.050],[.190,.236,.074],[.34,.325,.27],[.036,.066,.034],.80,0,0],
      summer:[[.066,.118,.038],[.100,.150,.050],[.135,.165,.062],[.034,.062,.032],.78,0,0],
      autumn:[[.172,.114,.050],[.228,.162,.062],[.235,.082,.040],[.040,.068,.034],.70,0,.15],
      winter:[[.172,.139,.108],[.215,.178,.142],[.250,.214,.176],[.042,.068,.038],.80,.5,1]},
    setSeason(name){
      const c=this.palette[name]||this.palette.summer,u=this.uniforms;this.season=name;
      u.gwEcoA.value.fromArray(c[0]);u.gwEcoB.value.fromArray(c[1]);u.gwEcoC.value.fromArray(c[2]);u.gwEcoP.value.fromArray(c[3]);
      u.gwEcoS.value.y=c[4];u.gwEcoS.value.z=c[5];u.gwEcoS.value.w=c[6];
    },
    glsl:`
#ifndef GW_ECO
#define GW_ECO 1
uniform sampler2D gwEco,gwEcoCrown,gwEcoDuff;
uniform vec4 gwEcoMap,gwEcoS;
uniform vec3 gwEcoA,gwEcoB,gwEcoC,gwEcoP;
float ecH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ecN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(ecH(i),ecH(i+vec2(1,0)),f.x),mix(ecH(i+vec2(0,1)),ecH(i+vec2(1,1)),f.x),f.y);}
// 자료 바깥(3km 밖)은 평균값으로 부드럽게 넘어간다
vec3 ecAt(vec2 p){
  vec2 uv=vec2(p.x-gwEcoMap.x,gwEcoMap.y-p.y)*gwEcoMap.zw;
  vec2 e=min(uv,1.0-uv);
  float inside=smoothstep(0.0,0.03,min(e.x,e.y))*gwEcoS.x;
  return mix(vec3(0.08,0.72,0.27),texture2D(gwEco,clamp(uv,0.0,1.0)).rgb,inside);
}
// 경사면의 화소 폭(m)은 두 축의 기하평균.
#ifndef GW_ECO_VERTEX
float ecPx(vec2 p){return clamp(sqrt(max(length(dFdx(p))*length(dFdy(p)),1e-6)),0.02,80.0);}
#endif
// 61m 짜리 수관 사진 한 장과 돌려 늘린 137m 를 섞는다. 되돌리는 값은 평균 0 근처의 수관 높이
float ecCrown(vec2 p){
  float a=sqrt(texture2D(gwEcoCrown,p/61.0).g),b=sqrt(texture2D(gwEcoCrown,mat2(0.8,-0.6,0.6,0.8)*p/137.0+vec2(0.37,0.19)).g);
  return a*0.58+b*0.42-0.345;
}
vec2 ecSlope(vec2 p,float h,float px){
  float e=max(1.3,px);
  return vec2(ecCrown(p+vec2(e,0.0))-h,ecCrown(p+vec2(0.0,e))-h)/e;
}
float ecPine(vec2 p,vec3 eco,float px){
  float n=mix(0.5,ecN(p/9.5),1.0-smoothstep(3.0,9.0,px))*0.6+mix(0.5,ecN(p/34.0+3.1),1.0-smoothstep(11.0,32.0,px))*0.4;
  return smoothstep(-0.13,0.13,eco.b*0.92-n+0.06);
}
/* 숲 색: 수종(소나무, 참나무류, 산벚과 단풍), 남북 사면, 골짜기 그늘, 수관 덩어리 음영 */
vec3 ecWood(vec2 p,vec3 nrm,vec3 eco,float lum,float crown,float px,float dist){
  float pine=ecPine(p,eco,px);
  float broadN=mix(0.5,ecN(p/21.0+11.0),1.0-smoothstep(7.0,20.0,px))*0.55+ecN(p/83.0+5.0)*0.45;
  vec3 leaf=mix(gwEcoA,gwEcoB,smoothstep(0.28,0.72,broadN));
  float fine=1.0-smoothstep(3.0,8.0,px);
  float accent=mix((1.0-gwEcoS.y)*0.10,smoothstep(gwEcoS.y-0.05,gwEcoS.y+0.03,ecN(p/8.3+vec2(7.0,2.0))*0.8+0.2*ecN(p/57.0)),fine);
  leaf=mix(leaf,gwEcoC,accent*0.65);
  vec3 c=mix(leaf,gwEcoP,pine);
  // 위성 영상의 밝기에서 임도, 빈터, 바위 섞인 숲이 이어진다
  c*=mix(1.0,clamp(lum/mix(0.070,0.050,pine),0.70,1.55),0.55);
  float south=smoothstep(-0.38,0.38,nrm.z);
  c*=mix(vec3(0.80,0.90,0.95),vec3(1.08,1.03,0.92),south);
  c*=mix(0.40,1.12,smoothstep(0.44,0.90,eco.g));
  c*=clamp(1.0+crown*mix(2.3,4.2,smoothstep(2.0,9.0,px))*(1.0-0.45*smoothstep(12.0,40.0,px)),0.38,1.75);
#ifdef GW_FQ
#if GW_FQ == 0
  // 낮음은 요철 노멀이 없어 수관 음영을 색으로 조금 더 준다
  c*=clamp(1.0+crown*1.9,0.6,1.4);
#endif
#endif
  // 눈: 활엽수 사이 땅과 수관 윗면
  float snow=gwEcoS.z*mix(0.75,0.35,pine)*smoothstep(-0.10,0.12,crown+0.10*(1.0-south));
  return mix(c,vec3(0.74,0.78,0.84),snow);
}
// 바위 노출량. 10m 화소 경계를 잡음으로 깨고, 드러난 능선과 가파른 곳을 조금 더 연다.
float ecRock(vec2 p,vec3 nrm,vec3 eco,float asl,float px){
  float n=mix(0.5,ecN(p/6.5+1.3),1.0-smoothstep(2.0,6.5,px))*0.35+mix(0.5,ecN(p/19.0+8.1),1.0-smoothstep(6.0,18.0,px))*0.65;
  float open=smoothstep(0.80,0.96,eco.g)*0.14+smoothstep(0.80,0.55,nrm.y)*0.22+smoothstep(300.0,520.0,asl)*0.15;
  // 식생 지수가 온전히 높은 숲은 가팔라도 바위로 바꾸지 않는다
  return smoothstep(0.47,0.68,eco.r+((n-0.5)*0.62+open)*smoothstep(0.10,0.34,eco.r))*smoothstep(130.0,230.0,asl);
}
/* 가까운 숲 바닥: 낙엽 사진 두 크기, 드러난 흙, 이끼와 풀 */
vec3 ecFloor(vec2 p,vec3 eco){
  vec3 a=texture2D(gwEcoDuff,p*0.29).rgb,b=texture2D(gwEcoDuff,mat2(0.77,0.64,-0.64,0.77)*p*0.083+0.31).rgb;
  vec3 litter=mix(a,b,0.42);
  // 원본 사진은 붉은 솔잎 바닥이라 참나무 낙엽의 회갈색으로 옮긴다
  litter=mix(vec3(dot(litter,vec3(0.3,0.59,0.11))),litter,0.32)*1.25;
  float patches=ecN(p/5.3)*0.6+ecN(p/1.7+4.0)*0.4,wide=ecN(p/27.0+2.0);
  vec3 c=litter*mix(vec3(1.00,0.95,0.72),vec3(0.86,0.84,0.67),wide);
  float green=smoothstep(0.56,0.80,patches+(wide-0.5)*0.35)*(1.0-gwEcoS.w)*0.68;
  float lit=dot(litter,vec3(0.3,0.59,0.11));
  c=mix(c,lit*vec3(0.74,1.12,0.42),green);
  c*=mix(0.74,1.04,smoothstep(0.2,0.7,patches))*mix(0.75,1.0,smoothstep(0.44,0.80,eco.g));
  return mix(c,vec3(0.70,0.74,0.80),gwEcoS.z*smoothstep(0.42,0.80,patches));
}
#endif
`};
  function loadEcology(G) {
    const u=ecology.uniforms,lo=window.GFX?.tier==="low"||window.GFX?.tier==="ultralow"||matchMedia("(max-width: 760px)").matches;
    const max=Math.min(lo?2:8,G.renderer.capabilities.getMaxAnisotropy()),loader=new T.TextureLoader();
    function tile(url,target) {
      loader.load(url,texture=>{
        texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=max;texture.name=url;target.value=texture;
      });
    }
    tile("tex/canopy-256.jpg",u.gwEcoCrown);tile("terrain/trail-ground.jpg",u.gwEcoDuff);
    if (/^(0|off)$/.test(new URLSearchParams(location.search).get("ecology")||"")) return;
    loader.load(lo?"terrain/gwanak-ecology-small.webp":"terrain/gwanak-ecology.webp",texture=>{
      // 색이 아니라 자료라서 색 공간을 바꾸지 않는다
      texture.colorSpace=T.NoColorSpace;texture.anisotropy=max;u.gwEco.value=texture;ecology.ready=true;
      const start=performance.now(),timer=setInterval(()=>{
        u.gwEcoS.value.x=Math.min(1,(performance.now()-start)/900);
        if(u.gwEcoS.value.x>=1)clearInterval(timer);
      },40);
    },undefined,()=>console.warn("Missing mountain ecology map"));
  }

  // The same class grid supplies landCover(). Only the upload needs RGBA.
  function coverPixels({data,width,height}) {
    const out=new Uint8Array(width*height*4);
    for(let j=height-1,i=0;j>=0;j--)for(let x=0,k=j*width*4;x<width;x++,k+=4) {
      const cls=data[i++];
      out[k]=cls===10?255:0;
      out[k+1]=cls===60?255:0;
      out[k+2]=cls===50?255:0;
      out[k+3]=255;
    }
    return out;
  }
  function coverTexture(grid){
    const t=new T.DataTexture(null,grid.width,grid.height,T.RGBAFormat);
    if(window.__lean&&window.MemDiet?.pixelSource)
      window.MemDiet.pixelSource(t.image,()=>coverPixels(grid));
    else t.image.data=coverPixels(grid);
    return t;
  }
  function surfaceMaterial(G) {
    const material=new T.MeshLambertMaterial({color:0x65775a});
    if (!cover) return material;
    // Filter masks separately. Never interpolate class IDs.
    const coverage=coverTexture(cover);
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
    const granite=api.bedrock=detail("terrain/trail-bedrock.jpg");
    const classes = new T.Vector4(bounds[0],bounds[3],1/(bounds[2]-bounds[0]),1/(bounds[3]-bounds[1]));
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,{
        gwCover:{value:coverage},gwStoneGround:{value:granite},gwCoverMap:{value:classes}
      },ecology.uniforms);
      shader.vertexShader="varying vec3 gwTerrainP; varying vec3 gwTerrainN;\n"+shader.vertexShader
        .replace("#include <begin_vertex>","#include <begin_vertex>\ngwTerrainP=position;gwTerrainN=normal;");
      shader.fragmentShader=`
        varying vec3 gwTerrainP; varying vec3 gwTerrainN;
        uniform sampler2D gwCover,gwStoneGround;
        uniform vec4 gwCoverMap;
        float gwGH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
        float gwGN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gwGH(i),gwGH(i+vec2(1,0)),f.x),mix(gwGH(i+vec2(0,1)),gwGH(i+vec2(1,1)),f.x),f.y);}
        vec2 gwBumpS=vec2(0.0);
      `+ecology.glsl+shader.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        normal=normalize(normal-mat3(viewMatrix)*vec3(gwBumpS.x,0.0,gwBumpS.y));
      `).replace("#include <color_fragment>",`#include <color_fragment>
        vec2 groundUv=vec2(gwTerrainP.x-gwCoverMap.x,gwCoverMap.y-gwTerrainP.z)*gwCoverMap.zw;
        vec3 land=texture2D(gwCover,groundUv).rgb;
        float woodland=land.r, bare=land.g;
        vec3 gwNrm=normalize(gwTerrainN), n=abs(gwNrm);
        vec3 eco=ecAt(gwTerrainP.xz);
        float gwPix=ecPx(gwTerrainP.xz);
        vec2 gwSkew=gwTerrainP.xz+gwTerrainP.y*vec2(0.50,0.65);
        float gwCrownH=ecCrown(gwSkew);
        // Use Sentinel colour for subpixel rock on steep uplands.
        float greenness=(diffuseColor.g-max(diffuseColor.r,diffuseColor.b))/max(diffuseColor.g,0.01);
        float luminance=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
        float paleRock=smoothstep(0.09,0.34,luminance)*smoothstep(320.0,490.0,gwTerrainP.y);
        float ridgeOutcrop=smoothstep(0.36,0.72,gwGN(gwTerrainP.xz*0.018+vec2(2.4,6.1))*0.65+gwGN(gwTerrainP.xz*0.055+1.3)*0.35);
        float cliff=smoothstep(190.0,370.0,gwTerrainP.y)*(1.0-smoothstep(0.60,0.89,n.y))*(0.55+0.45*ridgeOutcrop);
        float granite=max(bare,max(paleRock,cliff)*(1.0-smoothstep(0.14,0.40,greenness))*(1.0-land.b));
        // The narrow Yeonjudae outcrop looks forested in 10 m cells.
        vec2 summitOffset=(gwTerrainP.xz-vec2(1170.5,1860.1))*vec2(1.12,0.92);
        float summitRock=1.0-smoothstep(16.0,26.0,length(summitOffset)+2.0*(0.2-luminance));
        granite=max(granite,summitRock);
        // 여름 식생 지수가 낮은 암릉. 도시 화소와 낮은 마을 뒷산은 뺀다.
        granite=max(granite,ecRock(gwTerrainP.xz,gwNrm,eco,gwTerrainP.y,gwPix)*(1.0-smoothstep(0.05,0.35,land.b)));
        float distanceXZ=distance(gwTerrainP.xz,cameraPosition.xz);
        float nearGround=1.0-smoothstep(70.0,210.0,distanceXZ);
        float forestMix=mix(0.34*(1.0-land.b),1.0,woodland)*nearGround*(1.0-granite);
        ${window.Forest?.mountainImageGrade||""}
        // 위성 영상은 숲의 밝기만 남기고, 수종과 계절은 생태 자료에서 다시 칠한다.
        float wooded=woodland*(1.0-granite)*(1.0-0.85*land.b);
        if(wooded>0.004)diffuseColor.rgb=mix(diffuseColor.rgb,ecWood(gwTerrainP.xz,gwNrm,eco,luminance,gwCrownH,gwPix,distanceXZ),wooded);
        #if GW_FQ > 0
          if(wooded>0.01&&gwPix<14.0)gwBumpS=ecSlope(gwSkew,gwCrownH,gwPix)*wooded*(1.0-nearGround)*(1.0-smoothstep(5.0,14.0,gwPix))*6.0;
        #endif
        if (forestMix>0.001) {
          diffuseColor.rgb=mix(diffuseColor.rgb,ecFloor(gwSkew,eco),forestMix*0.92);
        }
        // 화강암 절리와 요철. 원경은 한 번, 근경은 두 크기로 세 축을 읽는다.
        float rockVis=granite*(1.0-0.45*smoothstep(3000.0,7000.0,distanceXZ));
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
          // 원경의 돌 입자
          vec2 farUv=gwTerrainP.xz*0.024+vec2(gwTerrainP.y*0.019,-gwTerrainP.y*0.014)+rw*0.18;
          vec3 photoFar=texture2D(gwStoneGround,farUv).rgb*vec3(0.94,1.0,0.97);
          vec3 paleGran=mix(vec3(0.55,0.55,0.53),vec3(0.76,0.75,0.71),smoothstep(0.24,0.80,blockN));
          vec3 warmGran=mix(paleGran,vec3(0.65,0.60,0.52),smoothstep(0.52,0.86,gwGN(gwTerrainP.xz*0.022+4.3))*0.48);
          vec3 cragCol=mix(warmGran,photoFar*1.12,0.48)*mix(0.45,1.08,crack)*mix(1.0,streak,1.0-n.y);
          float ledgeMoss=smoothstep(0.68,0.92,n.y)*smoothstep(0.46,0.82,gwGN(gwTerrainP.xz*0.065+1.7))*(1.0-smoothstep(410.0,540.0,gwTerrainP.y));
          cragCol=mix(cragCol,vec3(0.25,0.31,0.21),ledgeMoss*0.42);
          float relief=clamp((dFdx(blockN*crack)+dFdy(blockN*crack))*3.2,-0.20,0.22);
          cragCol*=(1.0+relief)*mix(0.62,1.06,smoothstep(0.44,0.90,eco.g));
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
      if(!/#define GW_FQ/.test(shader.fragmentShader))shader.fragmentShader="#define GW_FQ 1\n"+shader.fragmentShader;
    };
    material.customProgramCacheKey=()=>"gwMtnEco"+(window.Forest?.quality?.()??1);
    return material;
  }

  function setMosaic(texture) {
    if(!api.mesh) return;
    material.map=texture; material.color.set(0xffffff); material.needsUpdate=true;
  }

  // Merge four visible coarse ranges.
  function mountTiles(ground,geometry,nearDistance) {
    const coarseIndex=new T.BufferAttribute(coarseIndices,1), chunks=[], detailedTiles=[];
    const surface=new T.LOD(), frustum=new T.Frustum(), projection=new T.Matrix4();
    const eye=new T.Vector3(), groundMatrix=new T.Matrix4(), vertex=new T.Vector3();
    // The visible range changes inside LOD.update, after static batches choose their draws.
    surface.userData.dynamic=true;
    surface.matrixAutoUpdate=false;
    // Tile transforms are identical to the ground.
    surface.updateMatrixWorld=function(){
      if(this.matrixWorldNeedsUpdate||!this.matrixWorld.equals(ground.matrixWorld)){
        T.Object3D.prototype.updateMatrixWorld.call(this,true);
      }
    };
    ground.add(surface);

    function rangeMesh(name,index,start,count,box,sphere) {
      const geo=new T.BufferGeometry();
      for(const key in geometry.attributes) geo.setAttribute(key,geometry.attributes[key]);
      geo.setIndex(index); geo.setDrawRange(start,count);
      geo.boundingBox=box; geo.boundingSphere=sphere||box.getBoundingSphere(new T.Sphere());
      const mesh=new T.Mesh(geo,material);
      mesh.name=name; mesh.renderOrder=-5; mesh.matrixAutoUpdate=false;
      mesh.frustumCulled=false; // Selected below, using the original per-tile spheres.
      mesh.receiveShadow=index===geometry.index;
      mesh.visible=mesh.receiveShadow;
      mesh.raycast=()=>{};
      mesh.onAfterRender=drawRest;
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
        const sphere=fine.geometry.boundingSphere;
        const coarse=rangeMesh("gwanak-distant-slope",coarseIndex,coarseStart,coarseCount,box,sphere);
        tiles.push({fine,coarse,world:sphere.clone(),distance:nearDistance+sphere.radius});
        detailedTiles.push(fine); chunkBox.union(box);
        fineStart+=fineCount; coarseStart+=coarseCount;
      }
      const batch=rangeMesh("gwanak-distant-slope-batch",coarseIndex,start,coarseStart-start,chunkBox);
      chunks.push({tiles,batch});
    }

    // Main view only. The first tile binds the shared buffers, material and shadow state.
    const rangeList=()=>({counts:new Int32Array(tileCount),offsets:new Int32Array(tileCount)});
    const fineList=rangeList(),farList=rangeList();
    const enabled=!/[?&]batch(md)?=0\b/.test(location.search);
    let multi;
    function select(group,mesh){
      if(!group.first){group.first=mesh;group.n=group.total=0;return;}
      mesh.visible=false;
      const {count,start}=mesh.geometry.drawRange;
      group.counts[group.n]=count;
      group.offsets[group.n++]=start*4;
      group.total+=count;
    }
    function drawRest(renderer,scene,camera){
      if(camera!==window.__g?.camera||!multi)return;
      const q=this.receiveShadow?fineList:farList;
      if(this!==q.first||!q.n)return;
      const gl=renderer.getContext();
      multi.multiDrawElementsWEBGL(gl.TRIANGLES,q.counts,0,gl.UNSIGNED_INT,q.offsets,0,q.n);
      renderer.info.render.calls++;
      renderer.info.render.triangles+=q.total/3;
    }
    surface.update=function(camera) {
      eye.setFromMatrixPosition(camera.matrixWorld);
      projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      // Fine and coarse tiles share world bounds.
      if(!groundMatrix.equals(ground.matrixWorld)) {
        groundMatrix.copy(ground.matrixWorld);
        const scale=groundMatrix.getMaxScaleOnAxis();
        for(const {tiles} of chunks) for(const tile of tiles) {
          const sphere=tile.fine.geometry.boundingSphere;
          tile.world.center.copy(sphere.center).applyMatrix4(groundMatrix);
          tile.world.radius=sphere.radius*scale;
        }
      }
      const zoom=camera.zoom,G=window.__g;
      const main=enabled&&camera===G?.camera&&!camera.isArrayCamera;
      if(main){
        fineList.first=farList.first=null;
        const ext=G.renderer.extensions;
        multi=!material.wireframe&&!G.scene.overrideMaterial&&ext?.has("WEBGL_multi_draw")&&ext.get("WEBGL_multi_draw");
      }
      for(const {tiles,batch} of chunks) {
        let allCoarse=true;
        for(const tile of tiles) {
          const worldSphere=tile.world;
          const visible=frustum.intersectsSphere(worldSphere);
          const limit=tile.distance*zoom;
          const near=visible && eye.distanceToSquared(worldSphere.center)<limit*limit;
          tile.fine.visible=near;
          tile.coarse.visible=visible && !near;
          if(!tile.coarse.visible) allCoarse=false;
        }
        batch.visible=allCoarse;
        if(allCoarse) for(const tile of tiles) tile.coarse.visible=false;
        if(main&&multi){
          if(allCoarse)select(farList,batch);
          else for(const {fine,coarse} of tiles){
            if(fine.visible)select(fineList,fine);
            else if(coarse.visible)select(farList,coarse);
          }
        }
      }
    };
    return detailedTiles;
  }

  // Keep Three's face order and round only after summation.
  function terrainNormals(p,ix) {
    const sum=new Float32Array(p.length);
    for(let i=0;i<ix.length;i+=3) {
      const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
      const ux=p[c]-p[b],uy=p[c+1]-p[b+1],uz=p[c+2]-p[b+2];
      const vx=p[a]-p[b],vy=p[a+1]-p[b+1],vz=p[a+2]-p[b+2];
      const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
      sum[a]+=x;sum[a+1]+=y;sum[a+2]+=z;
      sum[b]+=x;sum[b+1]+=y;sum[b+2]+=z;
      sum[c]+=x;sum[c+1]+=y;sum[c+2]+=z;
    }
    const normal=new T.Int16BufferAttribute(p.length,3,true),out=normal.array;
    for(let i=0;i<p.length;i+=3) {
      const x=sum[i],y=sum[i+1],z=sum[i+2],s=1/(Math.sqrt(x*x+y*y+z*z)||1);
      out[i]=Math.round(Math.fround(x*s)*32767);
      out[i+1]=Math.round(Math.fround(y*s)*32767);
      out[i+2]=Math.round(Math.fround(z*s)*32767);
    }
    return normal;
  }

  function mount(G) {
    if (!positions) return null;
    if (api.mesh) return api.mesh;
    base=G.BASE; campusHeight=G.campusHeight;
    // Saved destinations use the original elevation grid.
    if(originalCampusHeights) api.checkpointHeight=(x,z)=>campusHeight(x,z,originalCampusHeights);
    const [w,n,e,s]=G.D.bounds, imageRadius=8320;
    const geometry=new T.BufferGeometry(), uv=new T.Uint16BufferAttribute(positions.length/3*2,2,true);
    const du=65535/(e-w+2*imageRadius),dv=65535/(s-n+2*imageRadius);
    const pack=v=>Math.max(0,Math.min(65535,v+.5));
    for(let i=0;i<uv.count;i++) {
      uv.array[2*i]=pack((positions[3*i]-w+imageRadius)*du);
      uv.array[2*i+1]=pack((s+imageRadius-positions[3*i+2])*dv);
    }
    geometry.setAttribute("position",new T.BufferAttribute(positions,3));
    geometry.setAttribute("uv",uv);
    geometry.setIndex(new T.BufferAttribute(indices,1));
    geometry.attributes.position.cpuResident=geometry.index.cpuResident=true;
    geometry.setAttribute("normal",terrainNormals(positions,indices));
    ecology.uniforms.gwEcoMap.value.set(bounds[0],bounds[3],1/(bounds[2]-bounds[0]),1/(bounds[3]-bounds[1]));
    ecology.setSeason("spring");loadEcology(G);
    material=surfaceMaterial(G);
    // One picking surface. Height queries keep the fine arrays live.
    api.mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({visible:false}));
    api.mesh.position.y=-base;
    api.mesh.matrixAutoUpdate=false;api.mesh.updateMatrix();
    api.mesh.name="gwanak-mountain-ground";
    const nearDistance=matchMedia("(max-width: 760px)").matches?420:620;
    const detailedTiles=mountTiles(api.mesh,geometry,nearDistance);
    coarseIndices=tileSizes=null;
    api.mesh.raycast=(raycaster,hits)=>{
      const start=hits.length;
      for(const mesh of detailedTiles) {
        const first=hits.length;
        T.Mesh.prototype.raycast.call(mesh,raycaster,hits);
        // Preserve tile-local face indices.
        for(let i=first;i<hits.length;i++) hits[i].faceIndex-=mesh.geometry.drawRange.start/3;
      }
      for(let i=start;i<hits.length;i++) hits[i].object=api.mesh;
    };
    G.scene.add(api.mesh);
    // Forest normally supplies the shared mosaic.
    if (!window.Forest || window.Forest.off) new T.TextureLoader().load("terrain/gwanak-sentinel.jpg",texture=>{
      texture.colorSpace=T.SRGBColorSpace; setMosaic(texture);
    });
    return api.mesh;
  }

  const api=window.MountainTerrain={load,contains,heightAt,drapePolygon,landCover,applyCampus,mount,setMosaic,ecology,refresh(){if(material)material.needsUpdate=true;},
    mesh:null,get bounds(){return bounds;}};
})();
