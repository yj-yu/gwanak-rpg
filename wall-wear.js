/* wall-wear.js: 외벽 풍화와 재질 결 window.WallWear (2026-12-24, 실사화 3차)
   아틀라스 한 장을 되풀이하는 벽이 멀리서는 균일하고(플라스틱), 가까이서는 뭉개지던 것을 세계 좌표 셰이더로 덮는다.
   - 색: 넓은 얼룩, 두겁 밑과 창턱 밑 빗물 줄, 땅에 닿는 줄의 흙 튐과 그늘진 면의 이끼, 새하얀 칠벽의 반사율 낮추기
   - 결: 벽돌 한 장씩 색 차와 줄눈(아틀라스 줄눈과 같은 자리), 콘크리트 거푸집 이음과 폼타이 구멍, 돌, 미장, 금속 판의 요철과 거칠기
   - 유령 창 막기: gfx-plus.js 가 어두운 면을 유리로 넘겨짚어 3.2 x 3.6m 칸의 실내를 그리던 것을, 거칠기로 가려낸 진짜 유리에만 남긴다
   재질 종류는 아틀라스 칸 번호 표(cells)로 정점 셰이더에서 정한다(칸 경계 번짐 없음). 창은 거칠기 맵(유리 0.16 안팎)으로 빼므로 풍화가 묻지 않는다.
   그리기 호출 0, 텍스처 추가 읽기: 낮음 1번(창턱 밑), 보통과 높음 2번. 처마 높이와 땅 높이는 3m 격자 지도 한 장(정점 셰이더에서만 읽음).
   수준은 잘 관리되는 대학 건물. ?wear=0 끔(유령 창 막기는 남는다). WebGL2 가 아니면 풍화는 쉰다.
   API: WallWear.patch(material,{cells:[열,행],size:[m,m],inset:[u,v],cls:[...]} 또는 {kind,glass,mask}), WallWear.sharp(), WallWear.part(종류), WallWear.at(x,z), WallWear.K, stats */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
// 재질 종류. BR*: [종류, 벽돌 길이, 단 높이](m). 7, 8 은 단을 맞출 수 없는 벽돌(색 차만)
const K={NONE:0,BRICK:1,CONC:2,STONE:3,METAL:4,PAINT:5,GREYBRICK:6,BRICKTONE:7,AUTO:9};
const API=window.WallWear={off:QS.get("wear")==="0",K,stats:{patched:0,scanned:0,texels:0},patch,sharp};
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
const tier=()=>(window.GFX&&GFX.tier)||(MOBILE?"low":"mid");
const low=()=>/low/.test(tier());
// 외벽 아틀라스 배율. 1024px 아틀라스는 벽 1m 에 35px 라 5m 앞에서 두 배로 늘어나 뭉갰다.
// 데스크톱 보통과 높음에서는 같은 그림을 두 배 촘촘한 캔버스에 그린다(좌표계는 그대로라 창살 굵기가 같다)
function sharp(){return MOBILE||low()||T.__mobGuarded?1:2;}

/* ── 땅과 두겁 높이 지도: R 땅, G 지붕 꼭대기(세계 높이 - 110). 건물 둘레만 채운다 ── */
const EMPTY=-1000,BASE=110,CELL=3;
const U={wwMap:{value:null},wwBox:{value:new T.Vector4(0,0,1/CELL,0)},wwAmt:{value:API.off?0:1}};
const map={w:0,h:0,x:0,z:0,data:null,spare:null,cells:[],tex:null,plan:null,busy:false};
const pip=(x,z,p)=>{let s=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])s=!s;}return s;};
function near(x,z,p,d){
  for(let i=0,j=p.length-1;i<p.length;j=i++){
    const a=p[j],b=p[i];
    if((x+d<a[0]&&x+d<b[0])||(x-d>a[0]&&x-d>b[0])||
      (z+d<a[1]&&z+d<b[1])||(z-d>a[1]&&z-d>b[1]))continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1;
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));
    const ex=a[0]+dx*t-x,ez=a[1]+dz*t-z;
    if(ex*ex+ez*ez<d*d)return true;
  }
  return false;
}
// Most changes come from a building receiving its measured roof height.
// Retain the cell spans in footprint order and the few competing roofs.
// Coordinates can change in place, so object identity or a sum of heights
// is not sufficient to validate the cached footprints.
function shape(b){
  const out=new Float64Array(4+b.p.length*2);
  out.set(b.bb);
  let j=4;
  for(const p of b.p){out[j++]=p[0];out[j++]=p[1];}
  return out;
}
function matches(B,plan){
  if(!plan||B.length!==plan.roofs.length)return false;
  for(let i=0;i<B.length;i++){
    const b=B[i],a=plan.shapes[i];
    if(b.p.length*2+4!==a.length)return false;
    for(let j=0;j<4;j++)if(a[j]!==b.bb[j])return false;
    let k=4;
    for(const p of b.p)if(a[k++]!==p[0]||a[k++]!==p[1])return false;
  }
  return true;
}
function lastRow(rows,y){
  while(rows[y+1]||rows[y+2])y+=rows[y+1]?1:2;
  return y;
}
// Keep the complete CPU image for first use and context restoration. A live
// texture with the previous version needs only the rows where roofs changed.
function uploadRows(rows){
  const r=window.__g?.renderer,t=map.tex;
  if(!r?.capabilities?.isWebGL2)return false;
  const p=r.properties.get(t);
  if(!p.__webglTexture||p.__version!==t.version)return false;
  const gl=r.getContext();
  if(gl.isContextLost())return false;
  let y=rows.indexOf(1);
  if(y<0)return true;
  r.state.activeTexture(gl.TEXTURE0);r.state.bindTexture(gl.TEXTURE_2D,p.__webglTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  while(y>=0){
    const first=y;
    y=lastRow(rows,y);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,first,map.w,y-first+1,gl.RG,gl.HALF_FLOAT,map.data,first*map.w*2);
    y=rows.indexOf(1,y+1);
  }
  return true;
}
function publish(data,plan,rows){
  if(!map.tex){
    const tex=map.tex=new T.DataTexture(data,map.w,map.h,T.RGFormat,T.HalfFloatType);
    tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;
    U.wwBox.value.set(map.x,map.z,1/CELL,1);U.wwMap.value=tex;
  }else map.tex.image.data=data;
  map.spare=map.data;map.quiet=0;map.data=data;map.plan=plan;map.rows=rows;map.busy=false;
  if(!rows||!uploadRows(rows))map.tex.needsUpdate=true;
}
function refresh(B,plan){
  if(B.every((b,i)=>b.top===plan.roofs[i])){
    // After 10 unchanged checks, the next spare must start from the full image.
    if(window.__lean&&map.spare&&++map.quiet>=10)map.spare=map.rows=null;
    return;
  }
  map.busy=true;
  const roofs=B.map(b=>b.top),data=map.spare||new Uint16Array(map.data.length);
  // The spare is one update behind. After a footprint rebuild it needs the
  // full image again, otherwise only the previous roof strips can differ.
  const rows=map.rows||new Uint8Array(map.h);
  if(map.rows){
    for(let y=rows.indexOf(1);y>=0;y=rows.indexOf(1,y+1)){
      const start=y*map.w*2;
      y=lastRow(rows,y);
      data.set(map.data.subarray(start,(y+1)*map.w*2),start);
    }
    rows.fill(0);
  }else data.set(map.data);
  function write(q,value){
    const i=q*2+1;
    if(data[i]===value)return;
    data[i]=value;
    rows[Math.floor(q/map.w)]=1;
  }
  const shared=plan.overlap.entries();
  let b=0,k=0;
  function step(){
    const end=performance.now()+2;
    let count=0;
    for(;b<roofs.length;b++){
      const stop=plan.ends[b];
      if(roofs[b]===plan.roofs[b]){k=stop;continue;}
      const value=T.DataUtils.toHalfFloat(roofs[b]-BASE);
      for(;k<stop;k++){
        if((++count&255)===0&&(count>=4096||performance.now()>=end)){setTimeout(step,16);return;}
        const q=map.cells[k>>12][k&4095];
        if(!plan.overlap.has(q))write(q,value);
      }
    }
    // Only the first footprint and later *interior* hits can own a cell.
    for(const [q,ids] of shared){
      let winner=roofs[ids[0]];
      for(let j=1;j<ids.length;j++)if(roofs[ids[j]]>Math.fround(winner))winner=roofs[ids[j]];
      write(q,T.DataUtils.toHalfFloat(winner-BASE));
      if((++count&255)===0&&(count>=4096||performance.now()>=end)){setTimeout(step,16);return;}
    }
    plan.roofs=roofs;
    publish(data,plan,rows);
  }
  step();
}
function raster(G){
  if(map.busy)return;
  const live=G.B.filter(b=>b.p&&b.p.length>2&&b.bb&&isFinite(b.top)&&b.top>EMPTY);
  if(matches(live,map.plan))return refresh(live,map.plan);
  map.plan=null;
  map.busy=true;
  if(!map.data){
    const bd=(G.D&&G.D.bounds)||[-1150,-1110,975,1830];
    map.x=bd[0];map.z=bd[1];map.w=Math.ceil((bd[2]-bd[0])/CELL);map.h=Math.ceil((bd[3]-bd[1])/CELL);
    map.empty=T.DataUtils.toHalfFloat(EMPTY);
  }
  // A cell holds one 32-bit building index during construction, then the
  // finished pair of 16-bit heights. The displayed map stays immutable
  // until every cell is complete, including during a device restoration.
  const data=map.spare||new Uint16Array(map.w*map.h*2);
  const owner=new Uint32Array(data.buffer),empty=(map.empty*65537)>>>0;
  owner.fill(empty);
  const heights=live.map(b=>b.top);
  const plan={roofs:heights,shapes:live.map(shape),ends:new Uint32Array(live.length),overlap:new Map()};
  let used=0,pixel=0;
  const gh=(window.Roads&&Roads.groundHeight&&!Roads.off)?Roads.groundHeight:G.hAt;
  // 넓은 건물에서도 프레임을 돌려준다. 마지막 칸 다음부터 이어야
  // 겹친 건물의 높이와 경계 바깥의 첫 표본 순서가 그대로 남는다.
  const reach=CELL*1.5;
  let i=0,n=0,row=0,col=0,x0,x1,z1;
  function bounds(b){
    col=x0=Math.max(0,Math.floor((b.bb[0]-reach-map.x)/CELL));
    x1=Math.min(map.w-1,Math.ceil((b.bb[2]+reach-map.x)/CELL));
    row=Math.max(0,Math.floor((b.bb[1]-reach-map.z)/CELL));
    z1=Math.min(map.h-1,Math.ceil((b.bb[3]+reach-map.z)/CELL));
  }
  if(live.length)bounds(live[0]);
  (function step(){
    const until=performance.now()+3;
    let cells=0;
    try{
      while(i<live.length){
        const b=live[i];
        for(;row<=z1;row++,col=x0)for(;col<=x1;col++){
          if(cells&&cells%24===0&&(cells>=4080||performance.now()>=until)){
            setTimeout(step,16);return;
          }
          cells++;
          const x=map.x+(col+.5)*CELL,z=map.z+(row+.5)*CELL,q=row*map.w+col,inside=pip(x,z,b.p);
          if(!inside&&!near(x,z,b.p,reach))continue;
          const prev=owner[q];
          if(prev===empty){
            const page=map.cells[used>>12]??=new Uint32Array(4096);
            page[used++&4095]=q;
            owner[q]=i+1;
          }else if(inside){
            let ids=plan.overlap.get(q);
            if(!ids)plan.overlap.set(q,ids=[prev-1]);
            ids.push(i);
            if(heights[i]>Math.fround(heights[prev-1]))owner[q]=i+1;
          }
          n++;
        }
        plan.ends[i]=used;
        if(++i<live.length)bounds(live[i]);
      }
      // Reuse both the ground sample and the GPU allocation. Only walk
      // cells touched by a footprint, never the whole campus grid.
      let nextCheck=cells;
      for(;pixel<used;pixel++){
        if(cells>=nextCheck){
          if(cells>=4080||cells&&performance.now()>=until){setTimeout(step,16);return;}
          nextCheck=cells+24;
        }
        const q=map.cells[pixel>>12][pixel&4095],id=owner[q],k=q*2;
        const cached=map.data?map.data[k]:map.empty;
        if(cached!==map.empty)data[k]=cached;
        else{
          const x=map.x+(q%map.w+.5)*CELL,z=map.z+(Math.floor(q/map.w)+.5)*CELL;
          data[k]=T.DataUtils.toHalfFloat(Math.fround(gh(x,z))-BASE);
        }
        data[k+1]=T.DataUtils.toHalfFloat(heights[id-1]-BASE);
        cells++;
      }
    }catch(e){API.error=String(e);map.busy=false;return;}
    publish(data,plan);
    API.stats.texels=n;
  })();
}

/* ── 셰이더 ── */
const VERT_HEAD=`
varying vec4 vWwP;varying vec4 vWwN;varying vec4 vWwT;
#ifdef WW_ON
uniform highp sampler2D wwMap;uniform vec4 wwBox;
#ifdef WW_CELLS
uniform vec3 wwCls[WW_CELLS];uniform vec4 wwGrid;uniform vec2 wwInset;
#endif
vec2 wwRead(ivec2 at){ivec2 s=textureSize(wwMap,0);return texelFetch(wwMap,clamp(at,ivec2(0),s-1),0).rg;}
#endif
`;
const VERT_BODY=`
{
  vec4 wwQ=vec4(transformed,1.0);vec3 wwO=objectNormal;
  #ifdef USE_INSTANCING
  wwQ=instanceMatrix*wwQ;wwO=mat3(instanceMatrix)*wwO;
  #endif
  wwQ=modelMatrix*wwQ;wwO=normalize(mat3(modelMatrix)*wwO);
  vWwP=vec4(wwQ.xyz,-900.0);vWwN=vec4(wwO,-900.0);vWwT=vec4(0.0,0.0,WW_KIND,0.075);
  #ifdef WW_ON
  if(wwBox.w>0.5){
    // 땅은 벽 바로 바깥 네 칸을 섞고, 두겁은 벽 안쪽 칸에서 읽는다
    vec2 g=(wwQ.xz+wwO.xz*0.6-wwBox.xy)*wwBox.z-0.5,f=fract(g);ivec2 c=ivec2(floor(g));
    vec4 h=vec4(wwRead(c).r,wwRead(c+ivec2(1,0)).r,wwRead(c+ivec2(0,1)).r,wwRead(c+ivec2(1,1)).r);
    vec4 w=vec4((1.0-f.x)*(1.0-f.y),f.x*(1.0-f.y),(1.0-f.x)*f.y,f.x*f.y)*step(vec4(-900.0),h);
    float sum=dot(w,vec4(1.0));
    if(sum>0.01)vWwP.w=dot(w,max(h,vec4(-900.0)))/sum+${BASE}.0;
    float t=wwRead(ivec2(floor((wwQ.xz-wwO.xz*1.2-wwBox.xy)*wwBox.z))).g;
    if(t>-900.0)vWwN.w=t+${BASE}.0;
  }
  #ifdef WW_CELLS
  // 벽 사각형 하나는 한 칸 안에 있으므로 네 꼭짓점의 칸 번호가 같다
  vec2 q=vec2(uv.x,1.0-uv.y)*wwGrid.xy;vec2 id=clamp(floor(q),vec2(0.0),wwGrid.xy-1.0);
  vec3 k=wwCls[int(id.y*wwGrid.x+id.x+0.5)];
  vec2 f2=(vec2(q.x-id.x,id.y+1.0-q.y)-wwInset)/(1.0-2.0*wwInset);
  vWwT=vec4(f2*wwGrid.zw,k.x+k.y,k.z);
  #endif
  #endif
}
`;
const FRAG_HEAD=`
varying vec4 vWwP;varying vec4 vWwN;varying vec4 vWwT;
float wwGl=0.0;
#ifdef WW_ON
uniform float wwAmt;
#ifdef WW_CELLS
uniform vec4 wwGrid;
#endif
float wwHt=0.0;
float wwH(vec2 p){vec3 q=fract(vec3(p.xyx)*0.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float wwN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(wwH(i),wwH(i+vec2(1,0)),f.x),mix(wwH(i+vec2(0,1)),wwH(i+vec2(1,1)),f.x),f.y);}
#endif
`;
const FRAG_BODY=`
float wwOpq=1.0;
WW_MASK
#ifdef WW_ON
{
  vec3 wn=normalize(vWwN.xyz),wp=vWwP.xyz;
  vec3 ddx=dFdx(wp),ddy=dFdy(wp);float px=max(length(ddx),length(ddy));
  float under=0.0;
  #if defined(WW_CELLS)&&defined(USE_ROUGHNESSMAP)
  // 바로 위가 유리면 창턱 밑이다. 칸 위 끝을 넘지 않게 묶는다
  float room=(fract(vRoughnessMapUv.y*wwGrid.y)-0.98)/-wwGrid.y;
  float up=1.0/(wwGrid.w*wwGrid.y);
  under=1.0-smoothstep(0.34,0.58,texture2D(roughnessMap,vRoughnessMapUv+vec2(0.0,min(0.42*up,max(room,0.0))),1.0).g);
  #ifndef WW_LOW
  under=under*0.65+0.35*(1.0-smoothstep(0.34,0.58,texture2D(roughnessMap,vRoughnessMapUv+vec2(0.0,min(1.05*up,max(room,0.0))),1.5).g));
  #endif
  #endif
  float cls=floor(vWwT.z);
  float side=1.0-smoothstep(0.35,0.6,abs(wn.y));
  float k=wwAmt*wwOpq*side;
  if(cls>0.5&&k>0.01){
    vec3 c=diffuseColor.rgb;
    float hi=max(c.r,max(c.g,c.b)),chroma=(hi-min(c.r,min(c.g,c.b)))/max(hi,0.001),lum=dot(c,vec3(0.2126,0.7152,0.0722));
    if(cls>8.5)cls=chroma>0.38&&c.r>c.b&&lum<0.5?7.0:5.0;
    float brick=cls==6.0?1.0:(cls==1.0||cls==7.0)?smoothstep(0.16,0.28,chroma):0.0;
    float metal=cls==4.0?1.0:0.0;
    float dirtK=mix(cls==2.0?0.95:cls==3.0?0.62:cls==4.0?0.34:0.85,0.5,brick);
    // 면마다 다른 씨앗, 벽을 따라 가는 좌표(m)
    float u=dot(wp.xz,vec2(-wn.z,wn.x))+dot(floor(wn.xz*3.0+0.5),vec2(17.3,41.7)),y=wp.y;
    float h=y-vWwP.w,dt=vWwN.w-y;
    float based=step(-3.0,h)*step(h,40.0),capped=step(-0.6,dt)*step(dt,90.0);
    // 넓은 얼룩: 몇 미터 폭의 밝기와 온기 차
    float n1=wwN(vec2(u*0.13,y*0.19)),n2=wwN(vec2(u*0.63+9.0,y*0.87));
    // 밝은 칠일수록 얼룩이 잘 보인다
    float broad=((n1-0.5)*0.17+(n2-0.5)*0.09)*(1.0-0.55*metal)*(1.0+0.45*smoothstep(0.45,0.8,lum));
    #ifndef WW_LOW
    float n3=wwN(vec2(u*3.7+4.0,y*4.3));
    broad+=(n3-0.5)*0.06*(1.0-0.6*metal)*(1.0-smoothstep(0.09,0.25,px));
    #endif
    c*=1.0+broad*k;
    c*=mix(vec3(1.0),mix(vec3(1.025,1.0,0.955),vec3(0.98,1.0,1.02),n1),0.7*k);
    // 새 칠도 반사율이 0.8 을 넘지 않는다. 아틀라스 흰색(#ecebe6)을 바랜 칠로
    c*=1.0-0.17*k*(1.0-metal)*smoothstep(0.42,0.80,lum);
    // 빗물 줄: 가는 세로 줄이 두겁과 창턱에서 시작해 옅어진다
    float s1=wwN(vec2(u*2.3+n1*1.5,y*0.10)),s2=wwN(vec2(u*9.0+3.0,y*0.21+7.0));
    float streak=smoothstep(0.38,0.80,s1*0.55+s2*0.45);
    float cap=capped*exp(-max(dt,0.0)*mix(1.15,0.36,s1));
    float dirt=cap*(0.10+0.62*streak)+under*(0.05+0.42*streak);
    #ifdef WW_CELLS
    // 층마다 있는 줄눈과 돌림띠에서도 흘러내린다. 지붕 높이가 부분마다 다른 동도 여기서 결이 생긴다
    if(fract(vWwT.z)<0.6){
      float drop=max(wwGrid.w-vWwT.y,0.0);
      dirt+=exp(-drop*mix(1.9,0.45,s1))*smoothstep(-0.10,0.30,drop)*(0.02+0.40*streak)*(0.20+0.95*n1)*(1.0-0.72*brick);
      // 칠한 벽의 층 이어치기 줄. 물이 여기서 내려온다
      if(cls==5.0)c*=1.0-0.20*k*(1.0-smoothstep(0.010+px*0.4,0.020+px,drop))*(1.0-smoothstep(0.03,0.14,px));
    }
    #endif
    // 땅에서 튄 흙은 들쭉날쭉한 높이로
    float nb=wwN(vec2(u*1.6,y*1.1+3.0));
    float splash=based*(1.0-smoothstep(0.05,0.42+0.80*nb,h));
    float moss=based*(1.0-smoothstep(0.02,0.10+0.55*nb,h))*smoothstep(0.42,0.72,n2*0.5+nb*0.5)*smoothstep(-0.35,0.75,-wn.z)*(1.0-metal);
    c=mix(c,c*vec3(0.56,0.53,0.49),clamp(dirt*dirtK,0.0,0.7)*k);
    c=mix(c,c*vec3(0.66,0.58,0.48),splash*0.72*k*(1.0-0.4*metal));
    c=mix(c,vec3(0.085,0.105,0.052),moss*0.36*k);
    // 접지와 두겁 바로 밑 그늘
    c*=1.0-k*based*0.32*(1.0-smoothstep(-0.05,0.34,h));
    c*=1.0-k*capped*0.15*exp(-max(dt-0.4,0.0)*1.7);
    #ifndef WW_LOW
    vec2 fine=mod(vec2(u,y),64.0);
    #endif
    // 벽돌: 한 장마다 굽기가 다르고 줄눈은 6mm 들어간다. 아틀라스의 단과 같은 자리
    if(brick>0.01){
      vec2 size=vec2(max(fract(vWwT.z),0.05),max(vWwT.w,0.02));
      vec2 b=(vWwT.xy+0.006)/size;b.x+=0.5*mod(floor(b.y),2.0);
      vec2 e=fract(b);
      if(cls<6.5){
        float turn=sign(dFdx(vWwT.x)*dFdx(u)+dFdy(vWwT.x)*dFdy(u));
        vec2 mid=vec2(u,y)+vec2(turn,1.0)*(0.5-e)*size;
        float tone=wwN(mid*vec2(4.7,13.9)+2.0)-0.5+(wwN(vec2(mid.x*0.4,mid.y*13.9))-0.5)*0.5;
        float close=1.0-smoothstep(0.020,0.075,px);
        c*=1.0+tone*0.34*brick*k*close;
        c*=mix(vec3(1.0),vec3(1.03,0.985,0.95),tone*brick*k*close);
        #ifndef WW_LOW
        vec2 edge=min(e,1.0-e)*size;float jw=0.0045+px*0.5;
        float joint=1.0-smoothstep(jw,jw+0.004+px*0.5,min(edge.x,edge.y));
        float crisp=(1.0-smoothstep(0.006,0.024,px))*brick*k;
        c*=1.0-0.17*joint*crisp;wwHt-=0.0055*joint*crisp;
        #endif
      }
      // 군데군데 백화
      c=mix(c,c*0.72+vec3(0.13,0.125,0.115),brick*k*0.30*smoothstep(0.70,0.92,n1*0.45+n2*0.55));
    }
    #ifndef WW_LOW
    float close1=1.0-smoothstep(0.008,0.030,px),close2=1.0-smoothstep(0.0025,0.009,px);
    #ifdef WW_CELLS
    if(cls==2.0){
      // 거푸집 판 1.8 x 0.95m: 판마다 색이 조금 다르고 이음에 얇은 그늘, 폼타이 구멍
      vec2 f=vWwT.xy/vec2(1.8,0.95),id=floor(f+0.001);vec2 q=(fract(f)-0.5)*vec2(1.8,0.95);
      c*=1.0+(wwH(id+floor(vec2(u,y)*0.11))-0.5)*0.07*k*(1.0-smoothstep(0.1,0.4,px));
      vec2 edge=vec2(0.9,0.475)-abs(q);float line=1.0-smoothstep(0.004+px*0.4,0.010+px,min(edge.x,edge.y));
      c*=1.0-0.22*line*k*(1.0-smoothstep(0.02,0.08,px));wwHt-=0.003*line*close1;
      vec2 tie=abs(q)-vec2(0.55,0.0);float hole=1.0-smoothstep(0.013,0.013+0.004+px,length(tie));
      c*=1.0-0.45*hole*k*(1.0-smoothstep(0.008,0.02,px));wwHt-=0.006*hole*close1;
    }
    #endif
    if(px<0.032){
      float g1=wwN(fine*41.0),g2=wwN(fine*vec2(163.0,157.0));
      float grain=metal>0.5?0.18:cls==3.0?0.9:cls==2.0?1.15:brick>0.5?1.0:0.8;
      c*=1.0+((g1-0.5)*0.11*close1+(g2-0.5)*0.13*close2)*grain*k;
      wwHt+=(g1*0.0014*close1+g2*0.0006*close2)*grain*k;
    }
    // 금속 판의 우그러짐, 미장과 돌의 느린 물결
    wwHt+=(metal>0.5?0.0060:0.0022)*n3*k*(1.0-smoothstep(0.05,0.14,px))*(1.0-brick);
    #ifdef STANDARD
    roughnessFactor=clamp(roughnessFactor+k*((n3-0.5)*0.12+0.18*clamp(dirt+splash,0.0,1.0)*(0.4+metal)),0.05,1.0);
    #endif
    #endif
    diffuseColor.rgb=c;
  }
}
#endif
`;
// 높이 하나(wwHt, m)의 화면 미분으로 법선을 기울인다. 접선 속성이 없어도 된다
const FRAG_NORMAL=`
#if defined(WW_ON)&&!defined(WW_LOW)
{
  vec3 wsx=dFdx(-vViewPosition),wsy=dFdy(-vViewPosition),wr1=cross(wsy,normal),wr2=cross(normal,wsx);
  float wd=dot(wsx,wr1)*faceDirection;
  vec3 wg=sign(wd)*(dFdx(wwHt)*wr1+dFdy(wwHt)*wr2);
  float wl=length(wg),wm=abs(wd)*0.55;
  if(wm>1e-12){if(wl>wm)wg*=wm/wl;normal=normalize(abs(wd)*normal-wg);}
}
#endif
`;
// 유리는 거칠기 0.16, 금속기 0.43 안팎. 금속 외장(금속기 0.6 이상)은 거칠기가 낮아도 벽이다
const MASK_ROUGH=`
#ifdef STANDARD
{float wm=smoothstep(0.58,0.66,metalnessFactor);wwOpq=max(smoothstep(0.36,0.54,roughnessFactor),wm);wwGl=1.0-wwOpq;}
#endif
`;
const MASK_DARK=`{float l=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));wwGl=smoothstep(0.17,0.07,l)*(1.0-smoothstep(0.02,0.08,diffuseColor.r-diffuseColor.b));wwOpq=1.0-wwGl;}
`;
const proto=T.Material.prototype,done=new Set();
let webgl2=null;
// 난간, 창대, 기둥처럼 층 높이와 무관한 부품 칸
API.part=kind=>[kind,.9,.075];
// 지도 값 확인용: 벽 바로 바깥 땅(셰이더와 같은 식)과 그 칸의 두겁 높이
API.at=(x,z)=>{if(!map.data)return null;const g=T.DataUtils.fromHalfFloat,u=(x-map.x)/CELL-.5,v=(z-map.z)/CELL-.5,c=Math.floor(u),r=Math.floor(v);let s=0,t=0;
  for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){const h=g(map.data[((r+j)*map.w+c+i)*2]);if(!(h>-900))continue;const w=(i?u-c:1-u+c)*(j?v-r:1-v+r);s+=w*h;t+=w;}
  const q=(Math.floor((z-map.z)/CELL)*map.w+Math.floor((x-map.x)/CELL))*2+1,top=g(map.data[q]);
  return {ground:t>.01?s/t+BASE:null,top:top>-900?top+BASE:null};};
function patch(m,o){
  if(!m||!m.isMaterial||m.userData.ww||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial))return m;
  o=o||{};m.userData.ww=o.name||1;
  const own={};let cells=0;
  if(o.cells){
    cells=o.cells[0]*o.cells[1];
    const list=[];for(let i=0;i<cells;i++){const c=o.cls[i]??0;list.push(Array.isArray(c)?new T.Vector3(c[0],c[1],c[2]):new T.Vector3(c,(o.brick||[.23,.075])[0],(o.brick||[.23,.075])[1]));}
    own.wwCls={value:list};own.wwGrid={value:new T.Vector4(o.cells[0],o.cells[1],o.size[0],o.size[1])};own.wwInset={value:new T.Vector2(...(o.inset||[0,0]))};
  }
  const std=!!m.isMeshStandardMaterial;
  const mask=o.mask||(o.glass===0?"wwGl=0.0;":std?MASK_ROUGH:o.glass==="dark"?MASK_DARK:"wwGl=0.0;");
  const prev=m.onBeforeCompile,pk=m.customProgramCacheKey;
  m.onBeforeCompile=function(sh,r){
    if(prev&&prev!==proto.onBeforeCompile)prev.call(this,sh,r);
    webgl2=!!(r&&r.capabilities&&r.capabilities.isWebGL2);
    Object.assign(sh.uniforms,U,own);
    const defs=(webgl2&&!API.off?"#define WW_ON\n":"")+(low()?"#define WW_LOW\n":"")+(cells?"#define WW_CELLS "+cells+"\n":"")+"#define WW_KIND "+(o.kind||0).toFixed(1)+"\n";
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\n"+defs+VERT_HEAD).replace("#include <begin_vertex>","#include <begin_vertex>\n"+VERT_BODY);
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\n"+defs+FRAG_HEAD)
      .replace("#include <normal_fragment_begin>",()=>FRAG_BODY.replace("WW_MASK",mask)+"#include <normal_fragment_begin>")
      .replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n"+FRAG_NORMAL);
    // 유리가 아닌 화소는 발광 단계 동안만 흰색으로 보이게 해, 어두운 벽을 유리로 넘겨짚지 못하게 한다
    const back=/#include <lights_(physical|lambert|phong)_fragment>/;
    if(back.test(sh.fragmentShader)&&sh.fragmentShader.includes("#include <emissivemap_fragment>"))
      sh.fragmentShader=sh.fragmentShader.replace("#include <emissivemap_fragment>","vec3 wwKeep=diffuseColor.rgb;diffuseColor.rgb=mix(vec3(1.0),wwKeep,wwGl);\n#include <emissivemap_fragment>")
        .replace(back,s=>"diffuseColor.rgb=wwKeep;\n"+s);
  };
  m.onBeforeCompile.gwWraps=prev;
  m.customProgramCacheKey=function(){
    return (pk&&pk!==proto.customProgramCacheKey?pk.call(this):(prev&&prev!==proto.onBeforeCompile?String(prev):""))
      +"|ww1"+(API.off?"x":low()?"l":"h")+cells+"k"+(o.kind||0)+(o.mask?"m"+o.mask.length:std?"r":o.glass||0);};
  m.needsUpdate=true;done.add(m);m.addEventListener("dispose",()=>done.delete(m));
  API.stats.patched++;return m;
}

/* ── 따로 지은 건물(b.mesh 를 갈아 끼운 모듈)의 외벽 재질도 찾아 붙인다. 이미 그린 재질은 다시 컴파일해야 하므로 하나씩, 낮음에서는 건너뛴다 ── */
const BY={"60":[{kind:K.CONC},{},{glass:0},{kind:K.STONE}]};// 행정관: 콘크리트 루버, 위층 유리, 브론즈 커튼월, 화강석
const skip=m=>!m||m.userData.ww||m.userData.wwNo||m.transparent||m.visible===false||m.alphaTest>0||m.isMeshBasicMaterial||m.userData.sharedProp||m.userData.bldPatched||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial);
let cursor=0;
function scan(G){
  const compiled=m=>!!G.renderer.properties.get(m).currentProgram;
  let heavy=0;
  for(let n=0;n<G.B.length;n++){
    const b=G.B[cursor=(cursor+1)%G.B.length];
    if(!b.custom||!b.mesh)continue;
    let stop=false;
    b.mesh.traverse(o=>{
      if(stop||!o.isMesh||o.isInstancedMesh||!o.material)return;
      const list=Array.isArray(o.material)?o.material:[o.material];
      for(let i=0;i<list.length;i++){
        const m=list[i];if(skip(m))continue;
        const hot=compiled(m);
        if(hot&&low()){m.userData.wwNo=1;continue;}
        if(hot&&heavy++){stop=true;return;}
        const given=o===b.mesh&&BY[b.dong]&&BY[b.dong][i];
        patch(m,given||{kind:K.AUTO,glass:"dark"});API.stats.scanned++;
      }
    });
    if(stop||heavy)return;
  }
}
let lastLow=null;
(function start(n){
  const G=window.__g;
  if(!(G&&G.B&&G.scene&&G.renderer&&G.hAt)){if(n<1200)setTimeout(()=>start(n+1),150);return;}
  let turn=0;
  setInterval(()=>{
    turn++;
    try{
      scan(G);
      if(!API.off&&turn%8===0&&(!window.Roads||Roads.ready||Roads.off||turn>200))raster(G);
      const l=low();if(lastLow!==null&&l!==lastLow)for(const m of done)m.needsUpdate=true;lastLow=l;
    }catch(e){if(!API.error)console.warn("[WallWear]",e);API.error=String(e);}
  },400);
  API.ready=true;
})(0);
})();
