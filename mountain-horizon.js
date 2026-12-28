/* mountain-horizon.js: 산 능선의 나무 요철과 먼 동네 (2026-12-24)
   ① 숲 덩어리: 능선과 가까운 산비탈에 나무 몇 그루를 한 장에 담은 판을 세운다. 땅 셰이더의 수관 무늬만으로는 매끈하던
      능선 윤곽이 들쭉날쭉해진다. 색은 mountain-terrain.js 의 ecology 로 땅과 똑같이 계산한다. 카메라 60m 안에서는 사라진다.
   ② 먼 동네: OSM 윤곽이 없는 시가지(ESA WorldCover 시가지 화소)에 상자 건물을 놓는다. 신림동, 낙성대 쪽의 다세대주택과
      아파트 단지 느낌을 내는 실루엣이다. 위치, 높이, 방향, 색은 모두 추정이고 실제 건물 자료가 아니다.
   그리기 호출은 둘을 합쳐 2번이다. forest.js 가 첫 화면 뒤에 부른다. ?horizon=0 이면 만들지 않는다. */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.MountainHorizon={off:/^(0|off)$/.test(QS.get("horizon")||""),ready:false,stats:{}};
const LIMIT={ultralow:[5000,1500],low:[9000,2200],mid:[11000,5000],high:[22000,9000]};
const tierLimit=()=>LIMIT[window.GFX?.tier]||LIMIT.mid;
const hash=(a,b,c)=>{let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;return ((h^(h>>>16))>>>0)/4294967296;};
function noise(x,z,s){const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);
  return (hash(i,j,s)*(1-a)+hash(i+1,j,s)*a)*(1-b)+(hash(i,j+1,s)*(1-a)+hash(i+1,j+1,s)*a)*b;}

/* 숲 덩어리 텍스처: 128×64 네 칸(활엽 셋, 소나무 하나). R 밝기, A 윤곽 */
function* clumpTexture(){
  const W=512,H=64,data=new Uint8Array(W*H*4);
  for(let k=0;k<4;k++){
    const pine=k===3,crowns=[];
    for(let i=0;i<(pine?9:8);i++){
      const x=.11+.78*(i+.5)/(pine?9:8)+(hash(i,k,1)-.5)*.07,edge=1-Math.pow(Math.abs(x-.5)*2,3)*.45;
      const top=(pine?.60:.62)*edge+hash(i,k,2)*.32*edge;
      if(pine)for(let j=0;j<3;j++)crowns.push([x+(hash(i,j,k+5)-.5)*.05,top-.08-j*.17,.060+j*.022+hash(i,j,9)*.030,.135]);
      else crowns.push([x,top-.20,.085+hash(i,k,3)*.045,.22],[x+(hash(i,k,6)-.5)*.09,top-.36,.10,.20]);
    }
    // 한 줄에 있는 모든 나무가 같은 세로 좌표를 쓰고 열도 64번 되풀이된다.
    const width=crowns.length,dx=new Float64Array(128*width),cap=new Float64Array(dx.length),dy=new Float64Array(width);
    for(let x=0,i=0;x<128;x++)for(let k=0;k<width;k++,i++){
      const c=crowns[k],d=(x/127-c[0])/c[2];
      dx[i]=d;cap[i]=1-d*d;
    }
    function row(y){
      for(let j=0;j<width;j++)dy[j]=(y/63-crowns[j][1])/crowns[j][3];
      for(let x=0;x<128;x++){
        const u=x/127,v=y/63,n=noise(x/5.2,y/5.2,k+20)*.6+noise(x/2.1,y/2.1,k+30)*.4;
        let a=-1,lum=.42;
        for(let j=0,i=x*width;j<width;j++,i++){
          const d=cap[i]-dy[j]*dy[j]+(n-.5)*1.15;
          if(d>a){a=d;lum=.62+dy[j]*.27-dx[i]*.10+(n-.5)*.62;}
        }
        const base=.30*(1-Math.pow(Math.abs(u-.5)*2,5))+(n-.5)*.14-v;
        if(base*4>a){a=base*4;lum=.40+v*.7+(n-.5)*.5;}
        const p=(y*W+k*128+x)*4,l=Math.max(20,Math.min(255,lum*255));
        data[p]=data[p+1]=data[p+2]=l;data[p+3]=Math.max(0,Math.min(255,128+a*420));
      }
    }
    for(let y=0;y<H;y++){row(y);yield;}
  }
  const tex=new T.DataTexture(data,W,H);
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
/* 창 무늬 한 장: 두 칸 × 두 층. R 유리, G 창틀과 난간의 밝기 */
function* windowTexture(){
  const N=64,data=new Uint8Array(N*N*4);
  for(let y=0;y<N;y++){
    for(let x=0;x<N;x++){
      const bay=x>>5,u=(x&31)/32,v=(y&31)/32,wide=bay?.36:.24;
      const glass=Math.abs(u-.5)<wide&&v>.32&&v<.80&&Math.abs(u-.5)>.018;
      const sill=v>.93||v<.03,p=(y*N+x)*4;
      data[p]=glass?255:0;data[p+1]=sill?170:128;data[p+2]=0;data[p+3]=255;
    }
    if(y%8===7)yield;
  }
  const tex=new T.DataTexture(data,N,N);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}
const night={value:0};
function atmosphere(sh){window.Forest?.mountainAtmosphere?.(sh);}

// 멀수록 화소보다 작아지는 요철은 조금 키워 윤곽을 지킨다(gwSize.y).
function clumpMaterial(map){
  const mat=new T.MeshLambertMaterial({color:0xffffff}),tex={value:map},eco=MountainTerrain.ecology;
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,eco.uniforms,{gwClump:tex});
    atmosphere(sh);
    sh.vertexShader="#define GW_ECO_VERTEX 1\nattribute vec4 iP;attribute vec4 iN;varying vec3 vClump;varying vec3 vLeaf;varying vec2 vPhoto;\n"+eco.glsl+sh.vertexShader
      .replace("#include <beginnormal_vertex>",`
        vec3 gwN=normalize(iN.xyz),gwTo=cameraPosition-iP.xyz;
        float gwFlat=max(length(gwTo.xz),0.01);
        vec3 gwSide=vec3(gwTo.z,0.0,-gwTo.x)/gwFlat;
        vec3 objectNormal=normalize(gwN+gwSide*position.x*1.1+vec3(0.0,0.15,0.0));`)
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        float gwSeed=fract(iN.w*7.31),gwKind=floor(iN.w*4.0);
        float gwGrow=smoothstep(55.0,105.0,gwFlat+(gwSeed-0.5)*30.0);
        vec2 gwSize=iP.w*mix(vec2(1.0),vec2(1.12,1.0),gwSeed)*vec2(23.0,11.5);
        gwSize.y*=1.0+0.25*smoothstep(1200.0,3200.0,gwFlat);
        transformed=iP.xyz+gwSide*position.x*gwSize.x*gwGrow+vec3(0.0,(position.y*gwSize.y-2.6)*gwGrow,0.0);
        vec3 gwE=ecAt(iP.xz);
        vLeaf=ecWood(iP.xz,gwN,gwE,0.064,0.0,14.0,gwFlat);
        vClump=vec3((gwKind+mix(uv.x,1.0-uv.x,step(0.5,gwSeed))*0.984+0.008)*0.25,uv.y*0.97+0.015,uv.y);
        vPhoto=vec2(iP.x+iP.z+position.x*gwSize.x,position.y*gwSize.y+iP.y)/31.0;`);
    sh.fragmentShader="uniform sampler2D gwClump,gwEcoCrown;varying vec3 vClump;varying vec3 vLeaf;varying vec2 vPhoto;\n"+sh.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        vec4 gwC=texture2D(gwClump,vClump.xy);
        if(gwC.a<0.5)discard;
        float gwLeafy=sqrt(texture2D(gwEcoCrown,vPhoto).g)-0.345;
        diffuseColor.rgb=vLeaf*(0.10+1.50*gwC.r)*mix(0.58,1.14,smoothstep(0.08,0.72,vClump.z))*clamp(1.0+gwLeafy*2.6,0.45,1.6);`)
      .replace("#include <normal_fragment_begin>",T.ShaderChunk.normal_fragment_begin.replace(/float faceDirection[^\n]*\n/,"float faceDirection=1.0;\n"));
  };
  mat.side=T.DoubleSide;
  mat.customProgramCacheKey=()=>"gwClump"+(window.Forest?.quality?.()??1);
  return mat;
}
// 벽(gwW): 흰 타일, 베이지 석재, 회색 콘크리트, 붉은 벽돌, 30m 넘으면 밝은 도장. 옥상(gwT): 녹색 방수 도장이 많고 회색이 섞인다.
function cityMaterial(map){
  const mat=new T.MeshLambertMaterial({color:0xffffff}),tex={value:map};
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{gwWin:tex,gwNight:night});
    atmosphere(sh);
    sh.vertexShader="attribute vec4 iP;attribute vec4 iS;varying vec3 vWall;varying vec4 vFace;\n"+sh.vertexShader
      .replace("#include <beginnormal_vertex>",`
        float gwC=cos(iP.w),gwS=sin(iP.w);
        vec3 objectNormal=vec3(normal.x*gwC+normal.z*gwS,normal.y,normal.z*gwC-normal.x*gwS);`)
      .replace("#include <begin_vertex>",`#include <begin_vertex>
        vec3 gwL=position*iS.xyz;
        transformed=iP.xyz+vec3(gwL.x*gwC+gwL.z*gwS,gwL.y,gwL.z*gwC-gwL.x*gwS);
        float gwQ=fract(iS.w*13.7),gwRoof=step(0.5,normal.y);
        vec3 gwW=gwQ<0.34?vec3(0.62,0.60,0.55):gwQ<0.58?vec3(0.50,0.44,0.35):gwQ<0.80?vec3(0.36,0.36,0.35):vec3(0.30,0.15,0.10);
        gwW=mix(gwW,vec3(0.66,0.65,0.61),step(30.0,iS.y));
        float gwR=fract(iS.w*29.3);
        vec3 gwT=gwR<0.42?vec3(0.13,0.25,0.17):gwR<0.86?vec3(0.33,0.33,0.32):vec3(0.24,0.17,0.13);
        vWall=mix(gwW,gwT,gwRoof)*(0.86+0.28*fract(iS.w*61.1));
        float gwRun=abs(normal.x)>0.5?iS.z:iS.x;
        vFace=vec4(uv.x*floor(gwRun/3.3+0.5)*0.5,gwL.y/6.0,1.0-gwRoof,iS.w);`);
    sh.fragmentShader="uniform sampler2D gwWin;uniform float gwNight;varying vec3 vWall;varying vec4 vFace;\n"+sh.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        vec2 gwT=texture2D(gwWin,vFace.xy).rg;
        float gwGlass=gwT.r*vFace.z;
        diffuseColor.rgb=mix(vWall*mix(1.0,gwT.g*2.0,vFace.z),vec3(0.055,0.075,0.095),gwGlass*0.88);
        diffuseColor.rgb*=mix(1.0,mix(0.62,1.0,smoothstep(0.0,1.1,vFace.y)),vFace.z);`)
      .replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        vec2 gwCell=floor(vFace.xy*2.0)+vFace.w*917.0;
        float gwOn=step(0.58,fract(sin(dot(gwCell,vec2(12.9898,78.233)))*43758.5453));
        totalEmissiveRadiance+=vec3(1.0,0.72,0.42)*gwGlass*gwOn*gwNight*0.9;`);
  };
  mat.customProgramCacheKey=()=>"gwFarTown"+(window.Forest?.quality?.()??1);
  return mat;
}
API._materials=()=>({clump:clumpMaterial(),town:cityMaterial()});

/* 숲을 놓을 때만 20m 격자 표고를 읽는다. 능선 판정은 위아래 네 줄까지 참조한다. */
// Keep just the sites usable at the highest setting. The root is the
// worst site, with the later map position losing a tie. Reuse its slot.
function shortlist(limit){
  const cost=new Float64Array(limit),age=new Uint32Array(limit),heap=new Uint32Array(limit);
  let count=0,serial=0;
  const worse=(a,b)=>cost[a]>cost[b]||cost[a]===cost[b]&&age[a]>age[b];
  function sink(slot){
    let i=0;
    for(let j=1;j<count;j=i*2+1){
      if(j+1<count&&worse(heap[j+1],heap[j]))j++;
      if(!worse(heap[j],slot))break;
      heap[i]=heap[j];i=j;
    }
    heap[i]=slot;
  }
  function offer(score){
    if(count===limit){
      const slot=heap[0];
      if(score>=cost[slot])return -1;
      cost[slot]=score;age[slot]=serial++;sink(slot);return slot;
    }
    const slot=count++;let i=slot;
    cost[slot]=score;age[slot]=serial++;
    while(i){
      const parent=(i-1)>>1;
      if(!worse(slot,heap[parent]))break;
      heap[i]=heap[parent];i=parent;
    }
    heap[i]=slot;return slot;
  }
  function* order(){
    const indices=heap.subarray(0,count);
    while(count>1){
      const slot=heap[0];
      count--;sink(heap[count]);heap[count]=slot;
      if((count&255)===0)yield;
    }
    return indices;
  }
  return {offer,order,accepts:score=>count<limit||score<cost[heap[0]]};
}
function* place(G){
  const MT=MountainTerrain,F=window.Forest,[X0,Z0,X1,Z1]=MT.bounds,C=20,W=Math.floor((X1-X0)/C),H=Math.floor((Z1-Z0)/C);
  const y=new Float32Array(W*9).fill(NaN);
  const [bx0,bz0,bx1,bz1]=G.D.bounds,ring=G.D.campus[0];
  let cx0=1e9,cz0=1e9,cx1=-1e9,cz1=-1e9;for(const [x,z] of ring){cx0=Math.min(cx0,x);cx1=Math.max(cx1,x);cz0=Math.min(cz0,z);cz1=Math.max(cz1,z);}
  const inMap=(x,z)=>x>bx0&&x<bx1&&z>bz0&&z<bz1;
  function at(i,j){
    i=Math.max(0,Math.min(W-1,i));j=Math.max(0,Math.min(H-1,j));
    const k=(j%9)*W+i;
    if(Number.isNaN(y[k])){
      const x=X0+(i+.5)*C,z=Z0+(j+.5)*C,h=inMap(x,z)?G.hAt(x,z):MT.heightAt(x,z);
      y[k]=Number.isFinite(h)?h:0;
    }
    return y[k];
  }
  const cover=(x,z,d,c)=>MT.landCover(x,z)===c&&MT.landCover(x+d,z)===c&&MT.landCover(x-d,z)===c&&MT.landCover(x,z+d)===c&&MT.landCover(x,z-d)===c;
  const ground=(x,z)=>inMap(x,z)?G.hAt(x,z):MT.heightAt(x,z);
  const canopy=shortlist(LIMIT.high[0]),blocks=shortlist(LIMIT.high[1]);
  // Keep tree coordinates at full precision until the last ground sample.
  const trunk=new Float64Array(LIMIT.high[0]*6),home=new Float32Array(LIMIT.high[1]*8);
  function plant(rank,x,z,nx,nz,seed){
    const k=canopy.offer(-rank)*6;if(k<0)return;
    trunk[k]=x;trunk[k+2]=z;trunk[k+3]=nx;trunk[k+4]=nz;trunk[k+5]=seed;
  }
  const dry=window.Roads?.blocked;
  for(let j=1;j<H-1;j++){
    // 이제 j-5를 참조하지 않으므로 그 자리에 j+4의 높이를 담는다.
    if(j>=5){const start=((j+4)%9)*W;y.fill(NaN,start,start+W);}
    for(let i=1;i<W-1;i++){
      if((i&63)===0)yield;
      const x=X0+(i+.12+.76*hash(i,j,1))*C,z=Z0+(j+.12+.76*hash(i,j,2))*C,k=MT.landCover(x,z);
      if(k!==10&&k!==50)continue;
      const away=Math.hypot(Math.max(cx0-x,0,x-cx1),Math.max(cz0-z,0,z-cz1)),inside=inMap(x,z);
      if(k===10){
        if(!cover(x,z,9,10))continue;
        if(inside&&F?.masks?.ok&&(F.campAt(x,z)>.05||F.densAt(x,z)<.6||F.edgeAt(x,z)<11||F.roadAt(x,z)<9))continue;
        const h=at(i,j),ridge=h-(at(i-4,j)+at(i+4,j)+at(i,j-4)+at(i,j+4))/4;
        const nx=(at(i-1,j)-at(i+1,j))/(2*C),nz=(at(i,j-1)-at(i,j+1))/(2*C),rank=ridge/5+Math.max(0,1-away/900)*4+hash(i,j,3)*.7;
        plant(rank,x,z,nx,nz,hash(i,j,4));
        // 캠퍼스에서 바로 보이는 비탈은 칸마다 하나 더
        if(away<350){const a=x+(hash(i,j,12)<.5?-10:10),b=z+(hash(i,j,13)-.5)*18;if(cover(a,b,7,10)&&(!inside||!F?.masks?.ok||F.densAt(a,b)>.6&&F.edgeAt(a,b)>11&&F.roadAt(a,b)>9&&F.campAt(a,b)<.05))plant(rank-.6,a,b,nx,nz,hash(i,j,14));}
      }else{
        if(!away||!cover(x,z,8,50))continue;
        // 지도에 있는 건물, 길, 캠퍼스 둘레는 비운다
        if(inside&&F?.masks?.ok){
          if(F.roadAt(x,z)<8||G.buildingAt(x,z,10)||dry?.(x,z,6))continue;
          let near=false;for(const [dx,dz] of [[0,0],[55,0],[-55,0],[0,55],[0,-55]])if(F.campAt(x+dx,z+dz)>.02){near=true;break;}
          if(near)continue;
        }
        const estate=away>650&&noise(x/430+3,z/430+9,41)>.67&&cover(x,z,45,50);
        if(estate ? i%3||j%3 : away>1700&&(i+j)%2)continue;
        const score=away+hash(i,j,10)*700-(estate?500:0);
        // 순위 밖의 건물은 지반 다섯 곳을 재지 않는다. 지반 확인 뒤에만 순위를 바꾼다.
        if(!blocks.accepts(score))continue;
        const low=Math.min(ground(x,z),ground(x+7,z+7),ground(x-7,z+7),ground(x+7,z-7),ground(x-7,z-7));
        if(!Number.isFinite(low))continue;
        const j0=blocks.offer(score)*8;
        const block=hash(Math.floor(x/270),Math.floor(z/270),42),yaw=(block-.5)*1.3;
        let w,d,fl;
        if(estate){w=36+14*hash(i,j,5);d=12.5;fl=13+Math.floor(12*hash(Math.floor(x/200),Math.floor(z/200),6));}
        else{
          const big=hash(i,j,7);w=10.5+6*hash(i,j,5);d=9.5+5*hash(i,j,6);fl=3+Math.floor(2.6*hash(i,j,8));
          if(big>.93){w+=9;d+=5;fl+=3+Math.floor(5*hash(i,j,9));}
        }
        home[j0]=x;home[j0+1]=low-.6;home[j0+2]=z;home[j0+3]=yaw;
        home[j0+4]=w;home[j0+5]=fl*3+1.6;home[j0+6]=d;home[j0+7]=hash(i,j,11);
      }
    }
    yield;
  }
  const trees=yield* canopy.order(),town=yield* blocks.order();
  let kept=0;
  for(let i=0;i<trees.length;i++){
    const k=trees[i]*6,h=ground(trunk[k],trunk[k+2]);
    if(Number.isFinite(h)){trunk[k+1]=h;trees[kept++]=trees[i];}
    if((i&127)===127)yield;
  }
  return {trees:trees.subarray(0,kept),trunk,town,home};
}
function instanced(base,attributes,material,name){
  const geo=new T.InstancedBufferGeometry();
  for(const key in base.attributes)geo.setAttribute(key,base.attributes[key]);
  geo.setIndex(base.index);
  for(const key in attributes)geo.setAttribute(key,new T.InstancedBufferAttribute(attributes[key],4));
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,100,400),9000);
  const mesh=new T.Mesh(geo,material);
  mesh.name=name;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.castShadow=mesh.receiveShadow=false;
  mesh.raycast=()=>{};mesh.userData.__pfDone=1;
  return mesh;
}
// 자리 잡기가 끝나도 그림과 배열을 만드는 마지막 작업까지 같은 시간 예산으로 나눈다.
function* build(G,{trees,trunk,town,home}){
  const quad=new T.PlaneGeometry(1,1);quad.translate(0,.5,0);
  const p=new Float32Array(trees.length*4),n=new Float32Array(trees.length*4);
  for(let i=0;i<trees.length;i++){
    const k=trees[i]*6,j=i*4;
    p[j]=trunk[k];p[j+1]=trunk[k+1];p[j+2]=trunk[k+2];p[j+3]=.78+.5*((trunk[k+5]*17)%1);
    n[j]=trunk[k+3];n[j+1]=1;n[j+2]=trunk[k+4];n[j+3]=trunk[k+5];
    if((i&255)===255)yield;
  }
  yield;
  const box=new T.BoxGeometry(1,1,1);box.translate(0,.5,0);
  // 밑면은 보이지 않는다
  box.setIndex([...box.index.array].filter((_,i)=>i<18||i>=24));
  const q=new Float32Array(town.length*4),s=new Float32Array(town.length*4);
  for(let i=0;i<town.length;i++){
    const k=town[i]*8,j=i*4;
    q[j]=home[k];q[j+1]=home[k+1];q[j+2]=home[k+2];q[j+3]=home[k+3];
    s[j]=home[k+4];s[j+1]=home[k+5];s[j+2]=home[k+6];s[j+3]=home[k+7];
    if((i&255)===255)yield;
  }
  yield;
  const leaves=yield* clumpTexture(),windows=yield* windowTexture();
  const forest=API.forest=instanced(quad,{iP:p,iN:n},clumpMaterial(leaves),"mountain-tree-line");
  const city=API.town=instanced(box,{iP:q,iS:s},cityMaterial(windows),"far-town");
  city.onBeforeRender=()=>{night.value=Math.max(0,Math.min(1,1-(window.GFX?._sky?.day??1)*1.6));};
  // 설정을 다시 볼 때도 배치용 원본 배열은 붙들지 않는다.
  mount(G,forest,city,trees.length,town.length);
}
function mount(G,forest,city,treeSites,townSites){
  let last="";
  function limit(){
    const tier=window.GFX?.tier||"mid";if(tier===last)return;last=tier;
    const [a,b]=tierLimit();forest.geometry.instanceCount=Math.min(a,treeSites);city.geometry.instanceCount=Math.min(b,townSites);
    forest.material.needsUpdate=city.material.needsUpdate=true;
    Object.assign(API.stats,{tier,trees:forest.geometry.instanceCount,town:city.geometry.instanceCount});
  }
  limit();setInterval(limit,1500);
  G.scene.add(forest,city);
  Object.assign(API.stats,{treeSites,townSites});API.ready=true;
}
if(API.off||!window.MountainTerrain)return;
(function wait(n){
  const G=window.__g;
  if(!G?.scene||!MountainTerrain.mesh||!window.Forest?.masks?.ok||(window.Roads&&!Roads.ready&&!Roads.off&&!Roads.error)){if(n<600)setTimeout(()=>wait(n+1),200);return;}
  function* prepare(){
    const sites=yield* place(G);
    yield;
    yield* build(G,sites);
  }
  const job=prepare();let ms=0;
  const idle=window.requestIdleCallback||(f=>setTimeout(f,16));
  (function step(deadline){
    const start=performance.now(),budget=Math.min(4,Math.max(1,deadline?.timeRemaining?.()??4));
    try{
      for(;;){
        const r=job.next();
        if(r.done){ms+=performance.now()-start;API.stats.ms=Math.round(ms);return;}
        if(performance.now()-start>=budget)break;
      }
    }catch(error){console.warn("[horizon]",error);API.error=String(error);return;}
    ms+=performance.now()-start;idle(step,{timeout:300});
  })();
})(0);
})();
