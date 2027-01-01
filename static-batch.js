/* StaticBatch. 고정 메시를 재질별로 모아 주 카메라와 그림자에만 쓴다.
   다른 시점과 광선 검사는 원본을 쓰고, 움직이거나 교체된 물체는 즉시 돌려준다.
   project/memory/gwanak-perf.md, tests/static-batchtest.cjs */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.StaticBatch={off:!T||QS.get("batch")==="0",groups:[],stats:()=>({off:true}),scan(){},release(){}};
if(API.off)return;
const COPY=0x8F37;// 정점 배열(VAO) 상태를 건드리지 않고 올리는 자리(COPY_WRITE_BUFFER)
const BYTES=1.2e6,SLICE=3,MINITEMS=2,MAXV=window.__isMobile?1.5e6:5e6;// 한 번에 올리는 바이트, 한 번에 쓰는 ms, 묶음이 되는 최소 개수
class Veiled extends T.Layers{get __veiled(){return true;}test(l){return l.__view?false:super.test(l);}}
// Hide from the view pass only. Three tests shadows next.
class OnlyView extends T.Layers{test(l){if(!l.__view)return false;if(this.hide){this.hide=false;return false;}return true;}}
const base=T.Mesh.prototype,proto=T.Material.prototype,meshes=new Set(),groups=new Map();
let G=null,R=null,gl=null,MD=null,root=null,serial=0,jobs=[],busy=false,frame=0;
const AR=a=>window.MemDiet?MemDiet.peek(a):a.array;// 놓아 준 배열(mem-diet.js)을 되살리지 않고 종류와 길이만
const batchView=a=>window.MemDiet?.batchView?.(a)??a.array;
const sortedNames=g=>Object.keys(g.attributes).sort();
/* Position uses a local 16-bit grid plus a part ID. Error stays below 2 mm at 260 m. Pack sqrt(color) to 10 bits. */
const FINE=130,small=g=>{if(!g.boundingSphere)g.computeBoundingSphere();return g.boundingSphere.radius<FINE;};
/* Batch different sources with byte normals, half colors and 16-bit unit UVs. */
const kindOf=(k,a,g)=>{const v=AR(a),K=v.constructor.name,z=a.itemSize,f=K==="Float32Array"&&!a.normalized;if(k==="position"&&z===3&&f&&small(g))return "p";
  if(k==="normal"&&z===3&&(f||K==="Int8Array"&&a.normalized))return "n";if(k==="color"&&z===3&&(f||a.isFloat16BufferAttribute))return "c";if(/^uv\d?$/.test(k)&&z===2&&(f||K==="Uint16Array"&&a.normalized))return "t";
  return `${z}${K[0]}${v.BYTES_PER_ELEMENT}${a.normalized?"n":""}${a.isFloat16BufferAttribute?"h":""}`;};
const half=T.DataUtils.toHalfFloat;
const DECAL=/^campus-unpaved-trails/;// 바닥에 붙는 반투명 그림 가운데 서로 겹치지 않아 차례가 상관없는 것
const okMat=(m,decal)=>m&&(m.visible===false||!m.transparent||decal)&&!m.wireframe&&!m.isShaderMaterial&&!m.isPointsMaterial&&(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshBasicMaterial)&&!m.morphTargets&&!(m.transmission>0)&&!m.clippingPlanes&&!m.userData.noBatch&&m.stencilWrite!==true&&m.depthTest&&(m.depthWrite||decal)&&m.colorWrite;
function eligible(o){
  if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||o.userData.kit||o.userData.noBatch||o.layers.mask!==1||o.layers.constructor!==T.Layers)return false;
  if(o.onAfterRender!==base.onAfterRender||o.onBeforeShadow!==base.onBeforeShadow||o.customDepthMaterial||o.morphTargetInfluences?.length)return false;
  const g=o.geometry;if(!g||!(g.attributes.position?.count>0)||g.isInstancedBufferGeometry)return false;
  for(const k in g.morphAttributes)if(Object.prototype.hasOwnProperty.call(g.morphAttributes,k))return false;
  const M=o.material,decal=DECAL.test(o.name||o.parent?.name||"");
  if(Array.isArray(M)){
    if(!g.groups.length)return false;
    let visible=false;
    for(const q of g.groups){
      const m=M[q.materialIndex];
      if(!okMat(m,decal))return false;
      if(m.visible!==false)visible=true;
    }
    if(!visible)return false;
  }else if(!okMat(M,decal)||M.visible===false)return false;
  for(const k in g.attributes){
    const a=g.attributes[k];
    if(a.isInterleavedBufferAttribute||a.isGLBufferAttribute||a.itemSize>4||a.isInstancedBufferAttribute||a.usage===T.DynamicDrawUsage)return false;
    const v=AR(a);
    if(!v||v.length<a.count*a.itemSize)return false;
  }
  return !g.index||!!AR(g.index);
}
// Run a shared render hook once per batch.
// A scan also numbers singletons. Only a live mesh or batch owns its hook.
const hooks=new WeakMap();
let nextHook=1;
function hookId(f){
  if(f===base.onBeforeRender||typeof f!=="function")return 0;
  let id=hooks.get(f);
  if(!id)hooks.set(f,id=nextHook++);
  return id;
}
const upright=e=>{const a=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],b=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],c=e[8]*e[8]+e[9]*e[9]+e[10]*e[10],m=Math.max(a,b,c)||1;return Math.abs(a-b)<m*1e-3&&Math.abs(b-c)<m*1e-3;};
// Detached ancestors hide their entire branch.
const inScene=o=>{while(o.parent)o=o.parent;return o===G.scene;};
const shown=o=>{let q=o;for(let p=o;p;p=p.parent){if(p.visible===false)return false;q=p;}return q===G.scene;};
// Near windows only hide the end of this range. Copy the whole range once.
const capacity=q=>q.__flatCount??q.count;

/* ───────── 묶음 ───────── */
const HEAD=`uniform highp sampler2D sbTex;
#ifdef SB_P
attribute vec4 sbPos;vec3 sbPosition;
#define SB_I sbPos.w
#else
attribute float sbItem;
#define SB_I sbItem
#endif
#ifdef SB_C
attribute vec4 sbCol;vec3 sbColor;
#endif
mat4 sbModel;mat4 sbView;mat3 sbNormal;
void sbLoad(){int i=int(SB_I+.5)*8;
  vec4 a=texelFetch(sbTex,ivec2(i&255,i>>8),0),b=texelFetch(sbTex,ivec2((i+1)&255,(i+1)>>8),0),c=texelFetch(sbTex,ivec2((i+2)&255,(i+2)>>8),0);
  vec3 p=texelFetch(sbTex,ivec2((i+3)&255,(i+3)>>8),0).xyz,q=texelFetch(sbTex,ivec2((i+4)&255,(i+4)>>8),0).xyz,r=texelFetch(sbTex,ivec2((i+5)&255,(i+5)>>8),0).xyz;
  sbModel=mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);sbView=viewMatrix*sbModel;sbNormal=mat3(viewMatrix)*mat3(p,q,r);
  vec4 s=texelFetch(sbTex,ivec2((i+6)&255,(i+6)>>8),0);
#ifdef SB_P
  sbPosition=sbPos.xyz*s.xyz+texelFetch(sbTex,ivec2((i+7)&255,(i+7)>>8),0).xyz;
#endif
#ifdef SB_C
  sbColor=sbCol.rgb*sbCol.rgb*s.w;
#endif
  }
#define modelMatrix sbModel
#define modelViewMatrix sbView
#define normalMatrix sbNormal
#ifdef SB_P
#define position sbPosition
#endif
#ifdef SB_C
#define color sbColor
#endif
`;
const intoVertex=(v,f)=>(f&1?"#define SB_P\n":"")+(f&2?"#define SB_C\n":"")+HEAD+v.replace(/void\s+main\s*\(\s*(?:void)?\s*\)\s*\{/,"$&\n sbLoad();");
function variant(mat,tex,form){
  const v=Object.create(mat),id=1e8+serial++;
  const hook=function(sh,r){mat.onBeforeCompile.call(mat,sh,r);sh.uniforms.sbTex=tex;sh.vertexShader=intoVertex(sh.vertexShader,form);};
  Object.defineProperties(v,{id:{value:id},uuid:{value:"sb-"+id},onBeforeCompile:{get:()=>hook,set(f){mat.onBeforeCompile=f;}},customProgramCacheKey:{get:()=>()=>mat.customProgramCacheKey()+"|sb2"+form,set(f){mat.customProgramCacheKey=f;}},
    needsUpdate:{set(b){if(b)mat.needsUpdate=true;}},_listeners:{value:undefined,writable:true}});
  return v;
}
function depthFor(tex,form){
  const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});let map=null;
  Object.defineProperty(d,"map",{get:()=>d.alphaTest>0?map:null,set(m){map=m;}});// 잘라 내지 않는 재질은 그림자에서 그림을 읽지 않는다
  d.onBeforeCompile=sh=>{sh.uniforms.sbTex=tex;sh.vertexShader=intoVertex(sh.vertexShader,form);};d.customProgramCacheKey=()=>"sbdepth2"+form;return d;
}
const _s=new T.Sphere(),_v=new T.Vector3(),_m=new T.Matrix4(),_n=new T.Matrix3(),_P=new Float64Array(24);
// Shadow and view passes can mutate the same camera. Compare matrix values.
let projection,view,planeVersion=0;
function planes(cam){
  if(projection?.equals(cam.projectionMatrix)&&view.equals(cam.matrixWorldInverse))return;
  ++planeVersion;
  (projection??=new T.Matrix4()).copy(cam.projectionMatrix);
  (view??=new T.Matrix4()).copy(cam.matrixWorldInverse);
  const M=_m.multiplyMatrices(projection,view).elements;let np=0;
  for(let i=0;i<6;i++){
    const a=i>>1,s=i&1?-1:1;
    const A=M[3]+s*M[a],B=M[7]+s*M[4+a],C=M[11]+s*M[8+a],D=M[15]+s*M[12+a],l=Math.hypot(A,B,C)||1;
    _P[np++]=A/l;_P[np++]=B/l;_P[np++]=C/l;_P[np++]=D/l;
  }
}
// A static record owns one immutable sphere, shared by all of its parts.
// Only reuse the geometric test. Visibility and draw ranges can change.
function inView(s){
  if(s.tested===planeVersion)return s.inside;
  s.tested=planeVersion;
  for(let j=0;j<24;j+=4)
    if(_P[j]*s.x+_P[j+1]*s.y+_P[j+2]*s.z+_P[j+3]<-s.r)return s.inside=false;
  return s.inside=true;
}
const byDistance=(a,b)=>a.d-b.d;
class BatchMesh extends T.Mesh{
  constructor(g){super(g.geo,g.mat);this.g=g;this.name="static-batch";this.frustumCulled=false;this.matrixAutoUpdate=false;this.castShadow=g.items.some(i=>i.r.o.castShadow);this.receiveShadow=g.receive;this.renderOrder=g.order0-(g.src.transparent?.25:0);this.customDepthMaterial=g.depth;this.layers=new OnlyView();this.userData.__pfDone=1;}
  raycast(){}
  onBeforeRender(r,s,cam,geo,mat,grp){this.g.hook?.call(this,r,s,cam,geo,mat,grp);this.g.pick(cam,this.g.main,false);}
  onAfterRender(){this.g.draw(this.g.main);}
  onBeforeShadow(r,o,cam,scam){this.g.pick(scam,this.g.shade,true);}
  onAfterShadow(){this.g.draw(this.g.shade);}
}
let MAPB=new Int32Array(0);// 번호 다시 매기는 표. 물체마다 새로 만들면 묶는 동안 수십 MB 가 버려진다
// bufferSubData takes a snapshot before returning. Reuse one block for
// converted attributes and indices until this batch of work is finished.
const packColor=(x,k)=>Math.round(Math.sqrt(Math.max(0,Math.min(1,x*k)))*1023);
let transfer=null;
function uploadView(K,n){
  if(!transfer)transfer=new ArrayBuffer(60000*4);
  return new K(transfer,0,n);
}
class Group{
  constructor(key,mat,names,receive,order){this.order0=order||0;this.key=key;this.src=mat;this.names=names;this.receive=receive;this.items=[];this.ready=false;this.main={s:new Int32Array(64),c:new Int32Array(64),n:0,tri:0};this.shade={s:new Int32Array(64),c:new Int32Array(64),n:0,tri:0};}
  /* Keep reading the original geometry across yields. */
  *build(){
    // Check the source about to be read. A removed preview must not
    // cancel the work for its neighbours or keep the old mesh alive.
    const valid=(it,index,version)=>{
      const r=it.r,o=r.o,g=o.geometry;
      if(!r.dead&&g===r.g&&(!index||g.index===index&&index.version===version)&&inScene(o)&&this.names.every(k=>g.attributes[k]))return true;
      // An interrupted upload can skip the normal end of this item. It
      // never took over from the source, so clean() can prune it straight away.
      it.ix=it.use=null;it.map=undefined;r.expired=true;
      if(r.dead)return false;
      r.dead=true;
      if(seen.get(o)===r)seen.delete(o);
      return false;
    };
    const prune=()=>{
      let n=0;
      for(const it of this.items)if(valid(it))this.items[n++]=it;
      this.items.length=n;
      if(!n)throw Object.assign(new Error("바뀜"),{changed:true});
    };
    let nv=0,ni=0;
    for(const it of this.items){// 이 재질이 쓰는 정점만 골라 번호를 다시 매긴다
      if(!valid(it))continue;
      const g=it.r.g,ix=g.index?batchView(g.index):null,n0=g.attributes.position.count,end=Math.min(it.start+it.count,ix?ix.length:n0);it.count=Math.max(0,end-it.start);
      // Shared terrain arrays need only the vertices used by this slice.
      const whole=it.r.parts.length===1&&n0*3<it.count;
      if(ix&&!whole)yield* remap(it,ix,n0,valid);
      else if(ix){it.use=null;it.ix=ix;it.nv=n0;it.ix0=it.start;it.map=0;}
      else{it.use=null;it.from=it.start;it.nv=it.count;it.ix=null;it.map=it.start;}
      if(performance.now()>API._until)yield;
    }
    prune();
    for(const it of this.items){it.vb=nv;it.ib=ni;nv+=it.nv;ni+=it.count;}
    this.nv=nv;this.ni=ni;if(nv>MAXV)throw new Error("정점이 너무 많음 "+nv);const f=this.items[0].r.g.attributes,geo=this.geo=new T.BufferGeometry(),bufs=this.bufs=[];
    const make=(k,size,type,bytes,norm)=>{const b=gl.createBuffer();gl.bindBuffer(COPY,b);gl.bufferData(COPY,nv*size*bytes,gl.STATIC_DRAW);const a=new T.GLBufferAttribute(b,type,size,bytes,nv);a.normalized=norm;a.array={constructor:Object};geo.setAttribute(k,a);bufs.push(b);return b;};
    const GLT={Float32Array:5126,Int8Array:5120,Uint8Array:5121,Uint8ClampedArray:5121,Int16Array:5122,Uint16Array:5123,Int32Array:5124,Uint32Array:5125},out={};
    for(const k of this.names){const a=f[k],q=kindOf(k,a,this.items[0].r.g);
      if(q==="n")out[k]={b:make(k,4,5120,1,true),stride:4,q};
      else if(q==="c")out[k]={b:make("sbCol",4,0x8368,1,true),stride:4,q};
      else if(q==="p"){out[k]={b:make("sbPos",4,5123,2,false),stride:8,q};geo.setAttribute("position",geo.attributes.sbPos);}
      else if(q==="t"){
        let u=true;
        const checked=new WeakMap();
        uv:for(const it of this.items){
          if(performance.now()>API._until)yield;
          if(!valid(it))continue;
          const attr=it.r.g.attributes[k],version=attr.version;
          if(version!==undefined&&checked.get(attr)===version||AR(attr).constructor===Uint16Array)continue;
          const v=batchView(attr);
          for(let i=0;i<v.length;i++){
            const x=v[i];if(!(x>=0&&x<=1)){u=false;break uv;}
            if((i&8191)===8191&&performance.now()>API._until){
              yield;
              if(!valid(it))continue uv;
              if(attr.version!==version||it.r.g.attributes[k]!==attr){u=false;break uv;}
            }
          }
          checked.set(attr,version);
        }
        out[k]=u?{b:make(k,2,5123,2,true),stride:4,q:"tu"}:{b:make(k,2,5126,4,false),stride:8,q:"tf"};}
      else{const half=a.isFloat16BufferAttribute,v=AR(a);out[k]={b:make(k,a.itemSize,half?5131:GLT[v.constructor.name],v.BYTES_PER_ELEMENT,a.normalized),stride:a.itemSize*v.BYTES_PER_ELEMENT,q};}}
    if(out.position.q!=="p"){
      // The shader reads one unnormalized object ID per vertex, starting at zero.
      const stride=this.items.length<=256?1:2;
      out.sbItem={b:make("sbItem",1,stride===1?5121:5123,stride,false),stride};
    }
    // Array offsets count vertices. Element offsets count bytes.
    const indexed=this.items.some(it=>it.ix),wide=this.wide=nv>65535,ISZ=this.isz=indexed?(wide?4:2):1;
    let ib=null;
    if(indexed){
      const IT=this.itype=wide?5125:5123;
      ib=gl.createBuffer();
      const was=gl.getParameter(gl.VERTEX_ARRAY_BINDING),tmpA=gl.createVertexArray();
      gl.bindVertexArray(tmpA);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bindVertexArray(was);gl.deleteVertexArray(tmpA);
      gl.bindBuffer(COPY,ib);gl.bufferData(COPY,ni*ISZ,gl.STATIC_DRAW);bufs.push(ib);
      const ia=new T.GLBufferAttribute(ib,IT,1,ISZ,ni);ia.array={constructor:Object};geo.index=ia;
    }
    geo.setDrawRange(0,0);geo.boundingSphere=new T.Sphere(new T.Vector3(),1e6);geo.boundingBox=new T.Box3();this.bufs=bufs;this.out=out;this.ib=ib;yield;
    let sent=0;const push=(b,at,data)=>{gl.bindBuffer(COPY,b);gl.bufferSubData(COPY,at,data);sent+=data.byteLength;};
    // Fixed readback rows survive pruning: XYZ minima then three scales.
    const ranges=this.ranges=out.position.q==="p"?new Float64Array(6*this.items.length):null;
    upload:for(let n=0;n<this.items.length;n++){
      const it=this.items[n],g=it.r.g,from=it.from||0,use=it.use,N=it.nv;
      if(!valid(it))continue;
      for(const k of this.names){
        const a=g.attributes[k],z=a.itemSize,src=batchView(a),o=out[k];let sq=null;
        // Check the frame budget during the range pass as well as the upload.
        if(o.q==="p"){
          const q=it.range=6*n;
          for(let c=0;c<3;c++){ranges[q+c]=Infinity;ranges[q+c+3]=-Infinity;}
          for(let v=0;v<N;v++){
            const s=(use?use[v]:from+v)*3;
            for(let c=0;c<3;c++){const x=src[s+c],i=q+c;if(x<ranges[i])ranges[i]=x;if(x>ranges[i+3])ranges[i+3]=x;}
            if((v&4095)===4095&&performance.now()>API._until){yield;if(!valid(it))continue upload;}
          }
          for(let c=0;c<3;c++){
            const i=q+c,lo=ranges[i],hi=ranges[i+3];
            if(lo<=hi)ranges[i+3]=Math.max((hi-lo)/65535,1e-9);
            else{ranges[i]=0;ranges[i+3]=1e-9;}
          }
        }
        else if(o.q==="c"){
          // Positive half floats sort as unsigned bits. Both bounds are exact.
          const f=src instanceof Float32Array,cap=f?1e4:half(1e4);let m=f?1:half(1);
          sq=f?null:new Map();
          for(let v=0;v<N;v++){
            const s=(use?use[v]:from+v)*3;
            for(let c=0;c<3;c++){const x=src[s+c];if(x>m&&x<cap)m=x;}
            if((v&4095)===4095&&performance.now()>API._until){yield;if(!valid(it))continue upload;}
          }
          it.cs=f?m:T.DataUtils.fromHalfFloat(m);
        }
        for(let v0=0;v0<N;v0+=5000){// 큰 메시는 조각내어
          const v1=Math.min(N,v0+5000),m=v1-v0;let d;
          if(o.q==="n"){d=uploadView(Int8Array,m*4);const byte=src instanceof Int8Array;for(let v=0;v<m;v++){const s=(use?use[v0+v]:from+v0+v)*3;for(let c=0;c<3;c++)d[v*4+c]=byte?src[s+c]:Math.round(Math.max(-1,Math.min(1,src[s+c]))*127);d[v*4+3]=0;}}
          else if(o.q==="c"){
            d=uploadView(Uint32Array,m);const k=1/it.cs;
            for(let v=0;v<m;v++){
              const s=(use?use[v0+v]:from+v0+v)*3;let w=0;
              for(let c=0;c<3;c++){
                const x=src[s+c];let bits;
                if(sq){
                  bits=sq.get(x);
                  if(bits===undefined){bits=packColor(T.DataUtils.fromHalfFloat(x),k);sq.set(x,bits);}
                }else bits=packColor(x,k);
                w|=bits<<(c*10);
              }
              d[v]=w;
            }
          }
          else if(o.q==="p"){
            d=uploadView(Uint16Array,m*4);
            const q=it.range,bx=ranges[q],by=ranges[q+1],bz=ranges[q+2],ax=ranges[q+3],ay=ranges[q+4],az=ranges[q+5];
            for(let v=0;v<m;v++){const s=(use?use[v0+v]:from+v0+v)*3;d[v*4]=Math.round((src[s]-bx)/ax);d[v*4+1]=Math.round((src[s+1]-by)/ay);d[v*4+2]=Math.round((src[s+2]-bz)/az);d[v*4+3]=n;}}
          else if(o.q==="tu"&&src instanceof Float32Array||o.q==="tf"&&src instanceof Uint16Array){const up=o.q==="tu",w=up?65535:1/65535;d=uploadView(up?Uint16Array:Float32Array,m*2);for(let v=0;v<m;v++){const s=(use?use[v0+v]:from+v0+v)*2;for(let c=0;c<2;c++)d[v*2+c]=up?Math.round(src[s+c]*w):src[s+c]*w;}}
          else if(!use)d=src.subarray((from+v0)*z,(from+v1)*z);
          else{d=uploadView(src.constructor,m*z);for(let v=0;v<m;v++){const s=use[v0+v]*z;for(let c=0;c<z;c++)d[v*z+c]=src[s+c];}}
          push(o.b,(it.vb+v0)*o.stride,d);
          if(performance.now()>API._until||sent>BYTES){sent=0;yield;if(!valid(it))continue upload;}
        }
      }
      if(out.sbItem)for(let v0=0;v0<N;v0+=60000){
        const stride=out.sbItem.stride,m=Math.min(60000,N-v0);
        const d=uploadView(stride===1?Uint8Array:Uint16Array,m);
        d.fill(n);
        push(out.sbItem.b,(it.vb+v0)*stride,d);
        if(performance.now()>API._until||sent>BYTES){sent=0;yield;if(!valid(it))continue upload;}
      }
      if(indexed)for(let i0=0;i0<it.count;i0+=60000){const m=Math.min(60000,it.count-i0),d=uploadView(wide?Uint32Array:Uint16Array,m),s=it.ix,q=it.ix0||0;for(let i=0;i<m;i++)d[i]=it.vb+(s?s[q+i0+i]:i0+i);push(ib,(it.ib+i0)*ISZ,d);if(performance.now()>API._until||sent>BYTES){sent=0;yield;if(!valid(it))continue upload;}}
      // Match adopt(): a lone slice cannot restore a larger position array.
      // Other materials may complete a split mesh, so keep their mappings.
      if(use&&it.r.parts.length===1&&N<g.attributes.position.count)it.map=undefined;
      it.use=it.ix=null;
    }
    const W=256,H=Math.ceil(this.items.length*8/W),D=this.data=new Float32Array(W*H*4);this.tex=new T.DataTexture(D,W,H,T.RGBAFormat,T.FloatType);
    this.items.forEach((it,n)=>this.place(it,n));this.tex.needsUpdate=true;
    const u={value:this.tex};const form=(out.position.q==="p"?1:0)|(out.color?.q==="c"?2:0);this.mat=variant(this.src,u,form);this.depth=depthFor(u,form&1);this.mesh=new BatchMesh(this);
    yield;
    // Swap only after parallel compilation finishes.
    const before=R.getRenderTarget(),target=window.Render?.target?.()||null,tmp=new T.Group();tmp.add(this.mesh);this.mesh.layers=new T.Layers();
    try{R.setRenderTarget(target);R.compile(tmp,G.camera,G.scene);
      let sun=null;G.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow&&o.shadow.map)sun=o;});
      if(sun&&this.mesh.castShadow){const d=this.depth,m=this.src;d.side=m.shadowSide??[1,0,2][m.side];d.alphaTest=m.alphaTest;d.map=m.map;R.setRenderTarget(sun.shadow.map);this.mesh.material=d;const fog=G.scene.fog;G.scene.fog=null;try{R.compile(tmp,G.camera,G.scene);}finally{G.scene.fog=fog;}this.mesh.material=this.mat;}
    }catch(e){}finally{this.mesh.material=this.mat;R.setRenderTarget(before);}
    const prog=()=>R.properties.get(this.mat).currentProgram;for(let i=0;i<400&&prog()&&prog().isReady&&!prog().isReady();i++)yield "wait";
    this.mesh.layers=new OnlyView();this.mesh.layers.hide=false;
    // Spread uploads ahead of first use.
    for(const k in this.src){const t=this.src[k],d=t&&t.isTexture&&t.version&&!t.isRenderTargetTexture&&t.source?.data;if(!d||d.complete===false||R.properties.get(t).__version===t.version)continue;yield;try{R.initTexture(t);}catch(e){}yield;}
    // Pruning never changes shader row numbers.
    prune();
  }
  place(it,n){
    const e=it.r.m.elements,D=this.data,a=n*32;D[a]=e[0];D[a+1]=e[4];D[a+2]=e[8];D[a+3]=e[12];D[a+4]=e[1];D[a+5]=e[5];D[a+6]=e[9];D[a+7]=e[13];D[a+8]=e[2];D[a+9]=e[6];D[a+10]=e[10];D[a+11]=e[14];
    if(upright(e)){for(let c=0;c<3;c++)for(let r=0;r<3;r++)D[a+12+c*4+r]=e[c*4+r];}
    else{_n.getNormalMatrix(it.r.m);const q=_n.elements;for(let c=0;c<3;c++)for(let r=0;r<3;r++)D[a+12+c*4+r]=q[c*3+r];}
    const q=it.range,R=this.ranges;
    for(let c=0;c<3;c++){D[a+24+c]=q==null?1:R[q+c+3];D[a+28+c]=q==null?0:R[q+c];}D[a+27]=it.cs||1;
  }
  /* 보이는 물체만 골라 그리기 목록을 만든다 */
  pick(cam,L,shadow){
    planes(cam);
    let n=0,tri=0;const I=this.order||this.items;
    for(let i=0;i<I.length;i++){const it=I[i],r=it.r;if(!r.on||!r.vis||shadow&&!r.o.castShadow||!inView(r.ball))continue;
      const c=it.live();if(!c)continue;if(n>=L.s.length){const a=new Int32Array(n*2),b=new Int32Array(n*2);a.set(L.s);b.set(L.c);L.s=a;L.c=b;}
      L.s[n]=it.ib*this.isz;L.c[n++]=c;tri+=c/3;}
    L.n=n;L.tri=tri;
  }
  draw(L){
    if(!L.n)return;
    const i=R.info.render;
    if(MD){
      if(this.itype)MD.multiDrawElementsWEBGL(gl.TRIANGLES,L.c,0,this.itype,L.s,0,L.n);
      else MD.multiDrawArraysWEBGL(gl.TRIANGLES,L.s,0,L.c,0,L.n);
      i.calls++;
    }else{
      if(this.itype)for(let k=0;k<L.n;k++)gl.drawElements(gl.TRIANGLES,L.c[k],this.itype,L.s[k]);
      else for(let k=0;k<L.n;k++)gl.drawArrays(gl.TRIANGLES,L.s[k],L.c[k]);
      i.calls+=L.n;
    }
    i.triangles+=L.tri;
  }
  sort(x,z){
    const I=this.items;
    if(I.length<3){this.order=null;return;}
    const o=this.order??=[];
    o.length=I.length;
    // Start from upload order so equal distances keep the same tie break.
    for(let i=0;i<I.length;i++){
      const it=o[i]=I[i],s=it.r.ball;
      it.d=Math.hypot(s.x-x,s.z-z)-s.r;
    }
    o.sort(byDistance);
  }
  drop(){root.remove(this.mesh);this.geo?.dispose();for(const b of this.bufs||[])gl.deleteBuffer(b);this.tex?.dispose();this.depth?.dispose();
    // A variant has its own renderer listeners, but can inherit a custom
    // disposer that also destroys the source material's shared textures.
    if(this.mat)T.Material.prototype.dispose.call(this.mat);
    groups.delete(this.key);API.groups=[...groups.values()];}
}
class Item{
  constructor(r,start,count,gi){this.r=r;this.start=start;this.count=count;this.gi=gi;}
  // 지금 그려야 할 인덱스 수. 가까운 창이 평면 칸을 뒤에서 덜어 낸 만큼 줄어든다
  live(){const g=this.r.o.geometry;let c=this.count;if(this.gi>=0){const q=g.groups[this.gi];if(!q)return 0;c=Math.min(c,q.count);}else if(g.drawRange.count!==Infinity)c=Math.min(c,g.drawRange.start+g.drawRange.count-this.start);return Math.max(0,c);}
}
/* ───────── 물체 살피기 ───────── */
function record(o){
  const g=o.geometry,m=last.get(o).m;last.delete(o);
  if(!g.boundingSphere)g.computeBoundingSphere();_s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
  return {o,g,mat:o.material,iv:g.index?.version||0,pv:g.attributes.position.version,m,dark:(Array.isArray(o.material)?o.material:[]).filter(m=>m&&m.visible===false),order:o.renderOrder,ball:{x:_s.center.x,y:_s.center.y,z:_s.center.z,r:_s.radius+.05,tested:-1,inside:false},on:false,vis:true,parts:[],own:o.layers};
}
// A tilted pane at +a and -a has the same diagonal entries. Compare
// the full affine transform and upload the same snapshot even if building yields.
const still=(r,e=r.o.matrixWorld.elements,m=r.m.elements)=>
  e[12]===m[12]&&e[13]===m[13]&&e[14]===m[14]&&e[0]===m[0]&&e[5]===m[5]&&e[10]===m[10]&&
  e[1]===m[1]&&e[2]===m[2]&&e[4]===m[4]&&e[6]===m[6]&&e[8]===m[8]&&e[9]===m[9];
const matches=r=>r.o.geometry===r.g&&r.o.material===r.mat&&(r.g.index?.version||0)===r.iv&&r.g.attributes.position?.version===r.pv&&r.o.renderOrder===r.order&&!r.dark.some(m=>m.visible!==false);
function veil(r,on){
  if(r.on===on)return;r.on=on;const o=r.o;
  if(on){const l=new Veiled();l.mask=o.layers.mask;r.own=o.layers;r.veil=o.layers=l;
    trash.push(r);window.SceneRest?.touch?.(G.scene);}
  else if(o.layers===r.veil){o.layers=r.own;window.SceneRest?.touch?.(G.scene);}
}
const trash=[];// 원래 정점 버퍼는 묶음이 자리 잡은 뒤 조금씩 그림칩에서 내린다. 다시 그리게 되면 three 가 올린다
function sweep(){
  const t0=performance.now();
  for(let i=0;i<40&&trash.length&&performance.now()-t0<1.5;i++){
    const r=trash.shift();
    if(!r.on||r.freed||r.dead||!matches(r))continue;
    if((uses.get(r.g)||1)>1){sharedDue=true;continue;}
    // Keep every shared attribute until all its owners are in the batch.
    let shared=(owners.get(r.g.index)||0)>1;
    for(const k in r.g.attributes)if((owners.get(r.g.attributes[k])||0)>1)shared=true;
    if(shared){sharedDue=true;continue;}
    r.freed=1;adopt(r);gone.add(r.g);r.g.dispose();
  }
}
// 묶음이 정점을 모두 갖고 있으니 원래 배열은 놓는다. 다시 읽으면 묶음의 버퍼에서 되살린다(mem-diet.js)
function adopt(r){
  const D=window.MemDiet,g=r.g,P=r.parts,n0=g.attributes.position.count,x=g.index,xn=x?x.count:n0;if(!D||D.off||!P.every(it=>it.g.ready&&it.map!==undefined)||P.reduce((a,it)=>a+it.count,0)<xn)return;
  // Never drop shared terrain buffers with missing vertices.
  // A single short slice cannot be complete. One contiguous range from
  // vertex zero covering the entire buffer needs no temporary bitmap.
  if(P.length===1&&P[0].nv<n0)return;
  if(P.length!==1||P[0].map!==0||P[0].nv!==n0){
    const seen=new Uint8Array(n0);let c=0;
    for(const it of P){
      const q=it.map;
      for(let v=0;v<it.nv;v++){
        const i=typeof q==="number"?q+v:q[v];
        if(!seen[i]){seen[i]=1;c++;}
      }
    }
    if(c!==n0)return;
  }
  const m={};for(const k of P[0].g.names){const a=g.attributes[k],z=a.itemSize,K=AR(a).constructor;
    m[k]=()=>{const o=new K(n0*z);for(const it of P){const d=fetch(it,k,z,K),q=it.map;if(typeof q==="number"){o.set(d,q*z);continue;}for(let v=0;v<q.length;v++)for(let c=0;c<z;c++)o[q[v]*z+c]=d[v*z+c];}return o;};}
  if(x&&(uses.get(g)||1)<2){const {constructor:K,length:n}=AR(x);m.index=()=>{const o=new K(n);for(const it of P){const d=D.readBuf(it.g.ib,it.ib*it.g.isz,it.count,it.g.wide?Uint32Array:Uint16Array),q=it.map,num=typeof q==="number";for(let i=0;i<d.length;i++){const v=d[i]-it.vb;o[it.start+i]=num?q+v:q[v];}}return o;};}
  D.adopt(g,m);}
// 묶음에 담은 형식에서 원래 형식으로
function fetch(it,k,z,K){const o=it.g.out[k],D=window.MemDiet,n=it.nv,at=it.vb*o.stride,F=K===Float32Array;
  if(o.q==="n"){const s=D.readBuf(o.b,at,n*4,Int8Array),d=new K(n*3);for(let i=0;i<n;i++)for(let c=0;c<3;c++)d[i*3+c]=F?s[i*4+c]/127:s[i*4+c];return d;}
  if(o.q==="c"){const s=D.readBuf(o.b,at,n,Uint32Array),d=new K(n*3),H=F?x=>x:T.DataUtils.toHalfFloat;for(let i=0;i<n;i++)for(let c=0;c<3;c++){const x=(s[i]>>>(c*10)&1023)/1023;d[i*3+c]=H(x*x*it.cs);}return d;}
  if(o.q==="p"){const s=D.readBuf(o.b,at,n*4,Uint16Array),d=new K(n*3),q=it.range,R=it.g.ranges;
    for(let i=0;i<n;i++)for(let c=0;c<3;c++)d[i*3+c]=s[i*4+c]*R[q+c+3]+R[q+c];return d;}
  if(o.q==="tu"&&F||o.q==="tf"&&!F){const s=D.readBuf(o.b,at,n*2,F?Uint16Array:Float32Array),d=new K(n*2);for(let i=0;i<d.length;i++)d[i]=F?s[i]/65535:Math.round(s[i]*65535);return d;}
  return D.readBuf(o.b,at,n*z,K);}
// 옮긴 차례: 이어진 토막이면 시작 번호만, 아니면 번호표
// This scratch table is overwritten on each item. Keep only a run offset
// or a private copy of the used entries for later readback.
let inverse=new Uint32Array(0);
function* remap(it,ix,n0,valid){
  // The scheduler runs one build at a time. Both scratch tables remain
  // private to this item until it finishes or the build is abandoned.
  const index=it.r.g.index,version=index.version;
  // Some roads already enumerate the whole index in first-use order.
  // Only borrow a complete source, never pin a tiny view of a large buffer.
  if(index.usage===T.StaticDrawUsage&&!it.start&&it.count===ix.length&&it.count>n0&&
     ix.byteLength===ix.buffer.byteLength&&ix.BYTES_PER_ELEMENT===(n0>65535?4:2)){
    let n=0,i=0;
    for(;i<it.count;i++){
      const v=ix[i];
      if(v>n)break;
      if(v===n)n++;
      if((i&8191)===8191&&i+1<it.count&&performance.now()>API._until){
        yield;
        if(!valid(it,index,version))return;
      }
    }
    if(i===it.count&&n===n0){
      it.use=null;it.map=it.from=0;it.nv=n;it.ix=ix;return;
    }
    if(performance.now()>API._until){yield;if(!valid(it,index,version))return;}
  }
  if(MAPB.length<n0)MAPB=new Int32Array(Math.max(n0,65536));
  // A forward slot belongs to this item only if the current inverse
  // table points back to that vertex. Avoid clearing the whole shared terrain map.
  const map=MAPB,K=n0>65535?Uint32Array:Uint16Array;
  const out=it.ix=new K(it.count),start=it.start;
  const slots=Math.min(n0,it.count);
  if(inverse.length<slots)inverse=new Uint32Array(Math.max(slots,8192));
  let n=0,first=0,direct=true;
  for(let i=0;i<it.count;i++){
    const v=ix[start+i];let k=map[v];
    if(k>=n||inverse[k]!==v){
      k=map[v]=n++;inverse[k]=v;
      if(!k)first=v;else if(v!==first+k)direct=false;
    }
    out[i]=k;
    if((i&8191)===8191&&i+1<it.count&&performance.now()>API._until){
      yield;
      if(!valid(it,index,version)){it.ix=null;return;}
    }
  }
  it.nv=n;
  if(direct){it.use=null;it.map=it.from=first;return;}
  it.map=it.use=new K(inverse.subarray(0,n));
}
const uses=new WeakMap(),owners=new WeakMap();// 모양을 쓰는 메시 수, 속성을 쓰는 모양 수
API.release=o=>{const r=seen.get(o);if(r&&r.parts){veil(r,false);r.dead=true;}};
let ex=0,ez=0,sx=1e9,sz=1e9,round=0;
function tick(){
  if(!root||API.off)return;frame++;const c=G.camera.matrixWorld.elements;ex=c[12];ez=c[14];
  // 움직임, 바뀜, 켜짐을 본다. 가까운 것은 매 프레임, 먼 것은 여덟 프레임에 한 번
  round=(round+1)&7;let i=0;
  for(const r of meshes){i++;const b=r.ball,near=Math.abs(b.x-ex)<b.r+70&&Math.abs(b.z-ez)<b.r+70;if(!near&&(i&7)!==round)continue;
    if(r.dead)continue;const o=r.o;r.vis=shown(o);
    if(r.on){if(!r.vis)continue;if(!still(r)){veil(r,false);r.moved=(r.moved||0)+1;if(r.moved>1)r.dead=true;}else if(o.layers!==r.veil||!matches(r))veil(r,false);}
    else if(r.can&&still(r)&&o.layers===r.own&&matches(r))veil(r,true);}
  if((frame&3)===0)sweep();
  {const c=G.camera;c.updateMatrixWorld();planes(c);for(const g of API.groups){const l=g.mesh?.layers;if(!g.ready||l?.hide===undefined)continue;let any=false;for(const it of g.items){const q=it.r;if(q.on&&q.vis&&inView(q.ball)){any=true;break;}}l.hide=!any;}}
  if(Math.hypot(ex-sx,ez-sz)>6){sx=ex;sz=ez;for(const g of API.groups)if(g.ready)g.sort(ex,ez);}
}
/* ───────── 묶을 것 찾기 ───────── */
let seen=new WeakMap(),last=new WeakMap(),counted=new WeakSet(),scanning=false;
// 사람, 버스, 지나가는 차, 주인공: 잠깐 서 있어도 묶지 않는다
function movers(){const s=new Set(),put=o=>{if(o?.isObject3D)s.add(o);};try{put(G.P?.obj);for(const n of G.npcs||[])put(n.obj);for(const b of G.buses||[])put(b.mesh);for(const t of window.ASSETS?.traffic||[])put(t.o||t.mesh);for(const v of window.Vehicles?.list||[])put(v.obj||v.mesh);}catch(e){}return s;}
// Only objects that have contributed to a batch need immediate updates
// when a building or an entire parent is detached, moved or reattached.
let members=new WeakSet();
function remember(o){for(;o&&o!==G.scene&&!members.has(o);o=o.parent)members.add(o);}
function relink(o,up){
  const r=seen.get(o);if(r?.parts)r.vis=up;
  for(const q of o.children)if(members.has(q))relink(q,up&&q.visible!==false);
}
const send=T.Object3D.prototype.dispatchEvent;
T.Object3D.prototype.dispatchEvent=function(e){
  if((e.type==="removed"||e.type==="added")&&members.has(this)){
    remember(this.parent);relink(this,shown(this));
  }
  return send.call(this,e);
};
function* scan(){
  const skip=movers();
  const found=new Map(),stack=[G.scene];let n=0;
  while(stack.length){
    const o=stack.pop();if(o.isMesh&&o.geometry&&!counted.has(o)){counted.add(o);if(!uses.has(o.geometry)){const g=o.geometry,q=a=>a&&owners.set(a,(owners.get(a)||0)+1);for(const k in g.attributes)q(g.attributes[k]);q(g.index);}uses.set(o.geometry,(uses.get(o.geometry)||0)+1);}if(o===root||skip.has(o)||o.userData.dynamic||o.visible===false&&o!==G.scene&&!o.isMesh)continue;
    if(o.isMesh&&!seen.has(o)&&eligible(o)){
      const g=o.geometry,p=last.get(o),iv=g.index?.version||0,pv=g.attributes.position.version;
      if(!p)last.set(o,{o,m:o.matrixWorld.clone(),id:g.id,iv,pv});
      else if(p.id!==g.id||p.iv!==iv||p.pv!==pv||!still(p)){
        p.m.copy(o.matrixWorld);p.id=g.id;p.iv=iv;p.pv=pv;
      }else if(o.matrixWorld.determinant()>0){
        const M=Array.isArray(o.material)?o.material:null,names=sortedNames(g),sig=names.map(k=>k+":"+kindOf(k,g.attributes[k],g)).join(",");
        const L=M?g.groups.map((q,i)=>[M[q.materialIndex],q.start,capacity(q),i]):[[o.material,g.drawRange.start||0,
          g.drawRange.count===Infinity?(g.index?g.index.count:g.attributes.position.count):capacity(g.drawRange),-1]];
        for(const [mat,s,c,gi] of L){if(mat.visible===false)continue;const key=mat.uuid+"|"+(o.receiveShadow?1:0)+"|"+o.renderOrder+"|"+hookId(o.onBeforeRender)+"|"+sig;let f=found.get(key);if(!f)found.set(key,f={mat,names,receive:o.receiveShadow,order:o.renderOrder,hook:o.onBeforeRender===base.onBeforeRender?null:o.onBeforeRender,list:[]});f.list.push([o,s,c,gi,o.material]);}
      }
    }
    for(const c of o.children)stack.push(c);if((++n&63)===0&&performance.now()>API._until)yield;
  }
  // Filtering small groups can invalidate other groups. Require every part.
  for(let again=true;again;){
    yield;
    again=false;const bad=new Set();
    for(const [k,f] of found){
      if(f.list.length<MINITEMS){for(const l of f.list)bad.add(l[0]);found.delete(k);again=true;continue;}
      // 직전 프레임까지 모은 후보가 그대로인지 확인한 뒤 아래 record까지 쉬지 않는다.
      for(const l of f.list){
        const o=l[0],p=last.get(o),g=o.geometry;
        if(g?.id!==p.id||(g.index?.version||0)!==p.iv||g.attributes.position?.version!==p.pv||o.material!==l[4]||!still(p))bad.add(o);
      }
    }
    if(bad.size)for(const [k,f] of found){const m=f.list.length;f.list=f.list.filter(l=>!bad.has(l[0]));if(f.list.length!==m){again=true;if(!f.list.length)found.delete(k);}}
  }
  let saved=0;for(const f of found.values())saved+=f.list.length-1;if(saved<(API.groups.length?12:4))return;
  const made=[];
  const lots=[];// 가까운 것끼리 6만 5천 점 아래로 나눈다: 인덱스가 반으로 줄고, 한 덩이가 통째로 화면 밖이면 그리지 않는다
  for(const [k,f] of found){const est=l=>Math.min(l[2],l[0].geometry.attributes.position.count);let n=0;for(const l of f.list)n+=est(l);if(n<=(window.__lean?65535:4e5)){lots.push([k,f,f.list]);continue;}
    const at=l=>{const e=l[0].matrixWorld.elements,b=l[0].geometry.boundingSphere?.center||_v.set(0,0,0);return Math.floor((e[0]*b.x+e[8]*b.z+e[12])/220)*1e4+Math.floor((e[2]*b.x+e[10]*b.z+e[14])/220);},P=f.list.map(l=>[at(l),l]).sort((a,b)=>a[0]-b[0]);
    let L=[],m=0;for(const [,l] of P){const e=est(l);if(L.length&&m+e>65535){lots.push([k,f,L]);L=[];m=0;}L.push(l);m+=e;}if(L.length)lots.push([k,f,L]);}
  for(const [k,f,part] of lots){let q=0;while(groups.has(k+"#"+q))q++;const g=new Group(k+"#"+q,f.mat,f.names,f.receive,f.order);g.hook=f.hook;
    for(const [o,s,c,gi] of part){let r=seen.get(o);if(!r){r=record(o);seen.set(o,r);}const it=new Item(r,s,c,gi);r.parts.push(it);it.g=g;g.items.push(it);}
    groups.set(g.key,g);made.push(g);}
  for(const g of made){try{yield* g.build();root.add(g.mesh);g.ready=true;}catch(e){if(!e.changed){console.warn("[static-batch]",e);API.fail=String(e.stack);}g.failed=true;API.failed=(API.failed||0)+1;g.drop();/* 다른 묶음에 걸치지 않은 것은 다음 살피기 때 다시 묶는다 */for(const it of g.items){const r=it.r;if(r.parts.length===1&&(e.changed||!r.o.__sbTry)){if(!e.changed)r.o.__sbTry=1;seen.delete(r.o);}}}yield;}
  for(const g of made)for(const it of g.items){const r=it.r;if(r.can!==undefined)continue;r.can=!r.dead&&r.parts.every(p=>p.g.ready)&&still(r)&&matches(r);if(r.can){meshes.add(r);remember(r.o);r.vis=shown(r.o);}else r.dead=true;}
  API.groups=[...groups.values()];sx=1e9;
}
function pump(){
  if(!jobs.length||busy||gl.isContextLost())return;busy=true;{const t=performance.now(),gap=t-(API._at||t);API._at=t;const l=document.getElementById("loading");API._boot=!!l&&!l.hidden;API._until=t+(API.slice||(API._boot?26:Math.max(SLICE,Math.min(14,gap*.1))));}/* 느린 기기일수록 묶기 전 두 벌을 오래 들고 있게 되므로 프레임 길이의 1할까지 쓴다 */
  try{for(;;){const j=jobs[0],s=j.next();if(s.done){jobs.shift();scanning=false;if(!jobs.length)break;}if(s.value==="wait"||performance.now()>API._until||s.value===undefined&&!API._boot)break;}}catch(e){console.warn("[static-batch]",e);jobs.shift();scanning=false;}
  if(!jobs.length){
    transfer=null;
    if(MAPB.length>65536)MAPB=new Int32Array(0);
    if(inverse.length>8192)inverse=new Uint32Array(0);
  }
  gl.bindBuffer(COPY,null);busy=false;
}
/* Release after 30 s off scene. Rebuild below 40% occupancy. */
function clean(){
  const t=performance.now();for(const r of meshes){if(inScene(r.o)){r.out=0;if(r.dead&&r.parts.every(p=>!groups.has(p.g.key)||p.g.gone))meshes.delete(r);continue;}if(!r.out)r.out=t;else if(t-r.out>30000){veil(r,false);r.expired=r.dead=true;meshes.delete(r);if(seen.get(r.o)===r)seen.delete(r.o);}}
  let n=0;for(const g of API.groups.slice()){if(!g.ready||!g.nv)continue;let live=0,dirty=false;
    for(const it of g.items)if(!it.r.dead)live+=it.nv;else if(it.r.expired)dirty=true;
    if(live>g.nv*.4||live&&g.nv<3000){
      if(dirty){
        // Keep the uploaded offsets. Only surviving geometry needs a
        // readback before we eventually delete the shared buffers.
        for(const {r} of g.items)if(r.expired&&r.freed&&window.MemDiet?.unadopt)
          (g.retired??=[]).push(new WeakRef(r.g));
        const keep=it=>!it.r.expired;
        g.items=g.items.filter(keep);
        if(g.order)g.order=g.order.filter(keep);
      }
      continue;
    }
    if(g.retired)for(const ref of g.retired){const geo=ref.deref();if(geo)window.MemDiet?.unadopt?.(geo);}
    if(live){for(const it of g.items){const r=it.r;if(r.dead)continue;veil(r,false);r.dead=true;meshes.delete(r);seen.delete(r.o);}}
    for(const it of g.items)window.MemDiet?.unadopt?.(it.r.g);g.gone=true;g.drop();API.cleaned=(API.cleaned||0)+1;if(++n>=3)break;}}
/* 여럿이 나눠 쓰는 모양과 속성: 쓰는 쪽이 모두 묶음으로 넘어갔으면 원래 버퍼를 내린다. 하나라도 스스로 그리면 두어야 한다(위 sweep) */
// Only a new admission can make another shared buffer eligible. Stay
// pending while its upload or the single-owner queue is still running.
let gone=new WeakSet(),sharedDue=false;
function sweepShared(){
  sharedDue=false;
  const on=new Map(),at=new Map(),full=[],shared=new Set();
  for(const r of meshes)if(r.on&&!r.dead&&matches(r))on.set(r.g,(on.get(r.g)||0)+1);
  for(const [g,count] of on){
    if(count<(uses.get(g)||1))continue;
    if(!gone.has(g))full.push(g);
    shared.clear();
    if((owners.get(g.index)||0)>1)shared.add(g.index);
    for(const k in g.attributes){
      const a=g.attributes[k];
      if((owners.get(a)||0)>1)shared.add(a);
    }
    for(const a of shared)at.set(a,(at.get(a)||0)+1);
  }
  const held=a=>(owners.get(a)||1)>1&&(at.get(a)||0)<owners.get(a);
  let n=0;
  shapes:for(const g of full){
    if(held(g.index))continue;
    for(const k in g.attributes)if(held(g.attributes[k]))continue shapes;
    gone.add(g);g.dispose();n++;
  }
  API.shed=(API.shed||0)+n;}
setInterval(()=>{if(root&&!API.off&&!jobs.length&&!trash.length&&(window.DrawGate?.still?.()??true)){if(API.groups.length)clean();if(sharedDue)sweepShared();}},4000);
API.scan=()=>{if(root&&!API.off&&!scanning){scanning=true;jobs.push(scan());}};
/* During settle no main draw runs. Advance transforms here. */
let pass=0;API.finish=()=>{if(!root||API.off)return true;if(jobs.length)return false;if(pass<3){pass++;G.scene.updateMatrixWorld();API.scan();return false;}G.camera.updateMatrixWorld();frame=1;for(let i=0;i<8;i++)tick();const t=performance.now();while(trash.length&&performance.now()-t<25)sweep();return !trash.length;};
Object.defineProperty(API,"pending",{get:()=>jobs.length});
API.left=()=>{let out=0,dead=0;for(const r of meshes){if(!inScene(r.o))out++;if(r.dead)dead++;}let nv=0,live=0;for(const g of API.groups){nv+=g.nv||0;for(const it of g.items)if(!it.r.dead&&inScene(it.r.o))live+=it.nv||0;}return {sbOut:out,sbDead:dead,sbLive:Math.round(live/(nv||1)*100)};};// 점검용: 씬에서 빠졌는데 쥐고 있는 것, 묶음 가운데 아직 쓰는 비율(%)
API.stats=()=>{let veiled=0;for(const r of meshes)if(r.on)veiled++;return {md:!!MD,groups:API.groups.filter(g=>g.ready).length,meshes:meshes.size,veiled,items:API.groups.reduce((a,g)=>a+g.items.length,0),vertices:API.groups.reduce((a,g)=>a+(g.nv||0),0),main:API.groups.reduce((a,g)=>a+g.main.n,0),shadow:API.groups.reduce((a,g)=>a+g.shade.n,0),busy:jobs.length};};
// Identify the current geometry and instance callbacks with an empty mesh.
// Do not dispatch disposal to application code or other renderers.

let releaseGeometry,releaseInstances,probe,identify=true;
function identifyReleases(){
  identify=false;
  const g=new T.BufferGeometry(),m=new T.MeshBasicMaterial({visible:false});
  const o=probe=new T.InstancedMesh(g,m,0);
  o.boundingSphere=new T.Sphere();o.frustumCulled=false;o.layers.enableAll();o.userData.noBatch=true;
  root.add(o);
  queueMicrotask(()=>{
    if(probe!==o)return;
    releaseGeometry=g._listeners?.dispose?.[0];
    releaseInstances=o._listeners?.dispose?.[0];
    root.remove(o);probe=null;
    o.dispose();g.dispose();m.dispose();
  });
}
function start(){
  G=window.__g;R=G?.renderer;if(!R||!G.scene||!G.camera)return false;if(!R.capabilities.isWebGL2){API.off=true;return true;}
  const connect=()=>{gl=R.getContext();MD=QS.get("batchmd")==="0"?null:gl.getExtension("WEBGL_multi_draw");};
  connect();G.camera.layers.__view=true;if(window.SceneRest&&!SceneRest.off){SceneRest.main=G.camera;SceneRest.before=(r,s)=>{if(s===G.scene)try{tick();}catch(e){if(!API.err){API.err=e;console.warn("[static-batch]",e);}}};}
  root=new T.Group();root.name="static-batches";root.matrixAutoUpdate=false;root.traverse=root.traverseVisible=()=>{};G.scene.add(root);
  const before=G.scene.onBeforeRender;G.scene.onBeforeRender=function(r,s,c,t){before.call(this,r,s,c,t);if(identify&&r===R&&!API.off)identifyReleases();if(c===G.camera&&!window.SceneRest?.before)try{tick();}catch(e){if(!API.err){API.err=e;console.warn("[static-batch]",e);}}};
  const quiet=()=>(document.getElementById("loading")?.hidden??true)&&!(window.BuildQueue?.nearPending(300)>0);let calm=0;
  setInterval(()=>{if(API.off||document.hidden)return;calm=quiet()?calm+1:0;if(calm>=2&&calm%4===2)API.scan();},1500);
  (function loop(){pump();requestAnimationFrame(loop);})();
  R.domElement.addEventListener("webglcontextlost",()=>{
    // Even unfinished batches use the retired device. Restore original visibility now.
    API.off=true;gone=new WeakSet();sharedDue=false;pass=0;jobs.length=0;scanning=false;calm=0;trash.length=0;
    for(const r of meshes)veil(r,false);
    root.clear();groups.clear();meshes.clear();API.groups=[];
    const detach=window.SceneRest?.detach;
    if(detach){detach(releaseGeometry);detach(releaseInstances);}
    else G.scene.traverse(o=>{
      const g=o.geometry;
      if(releaseGeometry&&g?.isBufferGeometry)g.removeEventListener("dispose",releaseGeometry);
      if(releaseInstances&&o.isInstancedMesh)o.removeEventListener("dispose",releaseInstances);
    });
    probe=releaseGeometry=releaseInstances=null;
    seen=new WeakMap();last=new WeakMap();members=new WeakSet();MD=null;
  });
  R.domElement.addEventListener("webglcontextrestored",()=>{
    connect();identify=true;API._at=0;API.off=false;
  });
  return true;
}
(function go(n){if(start()||n>900)return;setTimeout(()=>go(n+1),250);})(0);
})();
