/* 그림칩에서 바로 압축하는 텍스처 (tex-pack.js) window.TexPack
   게임의 그림은 대부분 실행 중에 캔버스로 그리거나 사진을 풀어 만들어서 미리 압축해 둘 수 없다. 그래서 다 올라간 그림을 셰이더로 4x4 칸씩 다시 적어
   한 점 4바이트를 1바이트로 줄인다. 크기와 밉맵은 그대로다. 컴퓨터는 BC7(모드 6과 5), 휴대폰과 애플은 ASTC 4x4.
   - 결과는 PBO 로만 옮겨서 자바스크립트 메모리를 쓰지 않고, 울타리(fenceSync)가 끝난 뒤에 갈아 끼워 화면이 멈추지 않는다.
   - three 가 만든 WebGLTexture 를 그대로 다시 채우므로 재질과 다른 모듈은 바뀐 줄 모른다. 그러려면 자리가 texStorage 가 아니라 texImage2D 로 잡혀 있어야 한다(mem-diet.js 가 바꿔 둔다).
   - 처음 한 번 작은 그림을 압축했다가 풀어 보고, 기기가 다르게 읽으면 아예 쓰지 않는다.
   P.start(gl)  P.pack({tex,target,w,h,layers,levels,srgb})→Promise<바이트 또는 0>  P.step(칸 수)  P.unpack(tex)  P.read(tex,층)→Uint8Array(RGBA)
   쓰는 쪽은 mem-diet.js. 점검 tests/texpacktest.js */
(function(){
"use strict";
const P=window.TexPack={kind:null,packed:new WeakMap(),jobs:[],stats:{n:0,from:0,to:0,ms:0,err:null}};
let gl=null,prog=null,U=null,vao=null,fb=null,rt=null,lut=null,view=null,VU=null,dummy=null,samp=null;
const RH=256;
let rtWidth=0,rtHeight=0;
const VS=`#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`;
const HEAD=kind=>`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp usampler2D;
uniform sampler2D uT;uniform sampler2DArray uA;uniform usampler2D uL;uniform int uLod,uLayer,uSrgb,uArr,uFit;uniform ivec2 uSize,uOff;out uvec4 o;
vec4 px[16];float wt[16];uvec4 B;int at;// wt: 거의 투명한 점의 색은 보이지 않으므로 가볍게 친다
vec4 rd(ivec2 p){p=min(p,uSize-1);vec4 c;if(uFit==1){vec2 q=(vec2(p)+.5)/vec2(uSize);c=uArr==1?textureLod(uA,vec3(q,float(uLayer)),float(uLod)):textureLod(uT,q,float(uLod));}
  else c=uArr==1?texelFetch(uA,ivec3(p,uLayer),uLod):texelFetch(uT,p,uLod);
  if(uSrgb==1)c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c.rgb));return floor(clamp(c,0.,1.)*255.+.5);}
void put(uint v,int n){int w=at>>5,s=at&31;B[w]|=v<<s;if(s+n>32)B[w+1]|=v>>(32-s);at+=n;}
// 칸 안의 색이 가장 길게 늘어선 방향(공분산의 큰 고유벡터)
void axis(vec4 m,vec4 use,out vec4 d){mat4 C=mat4(0.);for(int i=0;i<16;i++){vec4 v=(px[i]-m)*use;C+=outerProduct(v,v)*wt[i];}
  d=vec4(C[0][0],C[1][1],C[2][2],C[3][3]);d=C[d.x>=max(d.y,max(d.z,d.w))?0:d.y>=max(d.z,d.w)?1:d.z>=d.w?2:3];for(int k=0;k<6;k++){d=C*d;float l=max(max(abs(d.x),abs(d.y)),max(abs(d.z),abs(d.w)));if(l<1e-6){d=vec4(0.);return;}d/=l;}float l=length(d);d=l>0.?d/l:d;}
void ends(vec4 use,out vec4 a,out vec4 b){vec4 m=vec4(0.);float W=0.;for(int i=0;i<16;i++){m+=px[i]*wt[i];W+=wt[i];}m/=W;vec4 d;axis(m,use,d);float lo=1e9,hi=-1e9;for(int i=0;i<16;i++){float t=dot((px[i]-m)*use,d);lo=min(lo,t);hi=max(hi,t);}a=clamp(m+d*lo,0.,255.);b=clamp(m+d*hi,0.,255.);}
// 고른 자리(w)에 맞게 양 끝을 최소제곱으로 다시 잡는다
void refit(float w[16],inout vec4 a,inout vec4 b){float aa=0.,ab=0.,bb=0.;vec4 x=vec4(0.),y=vec4(0.);for(int i=0;i<16;i++){float t=w[i],s=1.-t,q=wt[i];aa+=s*s*q;ab+=s*t*q;bb+=t*t*q;x+=px[i]*s*q;y+=px[i]*t*q;}
  float D=aa*bb-ab*ab;if(abs(D)<1e-4)return;a=clamp((x*bb-y*ab)/D,0.,255.);b=clamp((y*aa-x*ab)/D,0.,255.);}
`;
/* ───────── BC7: 모드 6(네 채널 한 줄, 16단계)과 모드 5(색 4단계, 투명도 따로 4단계) 가운데 나은 쪽 ───────── */
const BC7=HEAD()+`
const float W4[16]=float[16](0.,4.,9.,13.,17.,21.,26.,30.,34.,38.,43.,47.,51.,55.,60.,64.);const float W2[4]=float[4](0.,21.,43.,64.);
void q6(vec4 e,out uvec4 q,out uint p,out vec4 v){float best=1e9;for(int k=0;k<2;k++){vec4 c=clamp(floor((e-float(k))*.5+.5),0.,127.),r=c*2.+float(k),d=r-e;float s=dot(d,d);if(s<best){best=s;q=uvec4(c);p=uint(k);v=r;}}}
void main(){
  ivec2 b=(ivec2(gl_FragCoord.xy)+uOff)*4;float amin=255.,amax=0.;for(int i=0;i<16;i++){px[i]=rd(b+ivec2(i&3,i>>2));wt[i]=.02+.98*px[i].a/255.;amin=min(amin,px[i].a);amax=max(amax,px[i].a);}
  vec4 a,c;ends(vec4(1.),a,c);uvec4 qa,qb,Qa,Qb;uint pa,pb,Pa,Pb;int ix[16],IX[16];float w[16],best=1e9;
  for(int k=0;k<3;k++){vec4 va,vb;q6(a,qa,pa,va);q6(c,qb,pb,vb);vec4 d=vb-va;float dd=dot(d,d),e=0.;
    for(int i=0;i<16;i++){float t=dd>0.?clamp(dot(px[i]-va,d)/dd,0.,1.):0.;int j=int(t*15.+.5);float m=1e9;int bj=j;for(int n=max(0,j-1);n<=min(15,j+1);n++){vec4 r=floor((va*(64.-W4[n])+vb*W4[n]+32.)/64.)-px[i];float s=dot(r.rgb,r.rgb)*wt[i]+r.a*r.a;if(s<m){m=s;bj=n;}}ix[i]=bj;w[i]=W4[bj]/64.;e+=m;}
    if(e<best){best=e;Qa=qa;Qb=qb;Pa=pa;Pb=pb;IX=ix;}refit(w,a,c);}
  B=uvec4(0u);at=0;
  if(amax-amin>2.&&best>64.){// 투명도가 색과 따로 노는 칸(잎 가장자리)
    vec4 e0,e1;vec4 keep[16]=px;ends(vec4(1.,1.,1.,0.),e0,e1);uvec3 c0,c1,C0,C1;int cx[16],CX[16];float eb=1e9;
    for(int k=0;k<3;k++){c0=uvec3(clamp(floor(e0.rgb*127./255.+.5),0.,127.));c1=uvec3(clamp(floor(e1.rgb*127./255.+.5),0.,127.));vec3 va=vec3((c0<<1)|(c0>>6)),vb=vec3((c1<<1)|(c1>>6)),d=vb-va;float e=0.;
      for(int i=0;i<16;i++){float m=1e9;for(int n=0;n<4;n++){vec3 r=floor((va*(64.-W2[n])+vb*W2[n]+32.)/64.)-px[i].rgb;float s=dot(r,r)*wt[i];if(s<m){m=s;cx[i]=n;}}w[i]=W2[cx[i]]/64.;e+=m;}
      if(e<eb){eb=e;C0=c0;C1=c1;CX=cx;}refit(w,e0,e1);}
    int ax[16];float ea=0.;for(int i=0;i<16;i++){float m=1e9;for(int n=0;n<4;n++){float r=floor((amin*(64.-W2[n])+amax*W2[n]+32.)/64.)-px[i].a;if(r*r<m){m=r*r;ax[i]=n;}}ea+=m;}
    if(eb+ea<best){
      uint A0=uint(amin),A1=uint(amax);if(CX[0]>1){uvec3 t=C0;C0=C1;C1=t;for(int i=0;i<16;i++)CX[i]=3-CX[i];}if(ax[0]>1){uint t=A0;A0=A1;A1=t;for(int i=0;i<16;i++)ax[i]=3-ax[i];}
      put(32u,6);put(0u,2);put(C0.r,7);put(C1.r,7);put(C0.g,7);put(C1.g,7);put(C0.b,7);put(C1.b,7);put(A0,8);put(A1,8);
      for(int i=0;i<16;i++)put(uint(CX[i]),i==0?1:2);for(int i=0;i<16;i++)put(uint(ax[i]),i==0?1:2);o=B;return;}
  }
  if(IX[0]>7){uvec4 t=Qa;Qa=Qb;Qb=t;uint u=Pa;Pa=Pb;Pb=u;for(int i=0;i<16;i++)IX[i]=15-IX[i];}
  put(64u,7);put(Qa.r,7);put(Qb.r,7);put(Qa.g,7);put(Qb.g,7);put(Qa.b,7);put(Qb.b,7);put(Qa.a,7);put(Qb.a,7);put(Pa,1);put(Pb,1);for(int i=0;i<16;i++)put(uint(IX[i]),i==0?3:4);o=B;}`;
/* ───────── ASTC 4x4: 불투명은 RGB 양 끝과 16단계, 투명은 RGBA 양 끝과 8단계. 양 끝은 192단계(여섯 비트와 삼진수) ───────── */
const ASTC=HEAD()+`
uvec4 L(int i){return texelFetch(uL,ivec2(i,0),0);}
vec4 un(vec4 e){return vec4(L(int(e.x+.5)).y,L(int(e.y+.5)).y,L(int(e.z+.5)).y,L(int(e.w+.5)).y);}
void main(){
  ivec2 b=(ivec2(gl_FragCoord.xy)+uOff)*4;float amin=255.;for(int i=0;i<16;i++){px[i]=rd(b+ivec2(i&3,i>>2));wt[i]=.02+.98*px[i].a/255.;amin=min(amin,px[i].a);}
  bool op=amin>254.;float N=op?15.:7.;vec4 a,c;ends(op?vec4(1.,1.,1.,0.):vec4(1.),a,c);vec4 A=a,C=c;int ix[16],IX[16];float w[16],best=1e9;
  for(int k=0;k<3;k++){if(op){a.a=255.;c.a=255.;}vec4 va=un(a),vb=un(c);if(op){va.a=255.;vb.a=255.;}
    if(va.r+va.g+va.b>vb.r+vb.g+vb.b){vec4 t=va;va=vb;vb=t;t=a;a=c;c=t;}
    vec4 d=vb-va;float dd=dot(d,d),e=0.;for(int i=0;i<16;i++){float t=dd>0.?clamp(dot(px[i]-va,d)/dd,0.,1.):0.;int j=int(t*N+.5);float f=op?float((j<<2)|(j>>2)):float((j<<3)|j);if(f>32.)f+=1.;f/=64.;ix[i]=j;w[i]=f;vec4 r=mix(va,vb,f)-px[i];e+=dot(r.rgb,r.rgb)*wt[i]+r.a*r.a;}
    if(e<best){best=e;A=va;C=vb;IX=ix;}refit(w,a,c);}
  B=uvec4(0u);at=0;put(op?0x242u:0x53u,11);put(0u,2);put(op?8u:12u,4);
  int n=op?6:8;uint v[8];v[0]=L(int(A.r)).x;v[1]=L(int(C.r)).x;v[2]=L(int(A.g)).x;v[3]=L(int(C.g)).x;v[4]=L(int(A.b)).x;v[5]=L(int(C.b)).x;v[6]=L(int(A.a)).x;v[7]=L(int(C.a)).x;
  const int TB[5]=int[5](2,2,1,2,1);
  for(int s=0;s<n;s+=5){int k=0,m=1;for(int j=0;j<5;j++){if(s+j<n)k+=int(v[s+j]>>6)*m;m*=3;}uint T=L(k).z;for(int j=0;j<5&&s+j<n;j++){put(v[s+j]&63u,6);put(T&((1u<<TB[j])-1u),TB[j]);T>>=TB[j];}}
  int bits=op?4:3;at=127;for(int i=0;i<16;i++)for(int k=0;k<bits;k++){B[at>>5]|=uint((IX[i]>>k)&1)<<(at&31);at--;}
  o=B;}`;
const VIEW=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;uniform sampler2D uT;uniform sampler2DArray uA;uniform int uLayer,uSrgb,uArr,uLod;out vec4 o;
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=uArr==1?texelFetch(uA,ivec3(p,uLayer),uLod):texelFetch(uT,p,uLod);if(uSrgb==1)c.rgb=mix(c.rgb*12.92,1.055*pow(max(c.rgb,vec3(1e-6)),vec3(1./2.4))-.055,step(.0031308,c.rgb));o=c;}`;
function table(){// 삼진수 표와 192단계 값(ASTC 규격 C.2.12, C.2.13)
  const T=new Uint32Array(1024),un=new Uint32Array(192),tr=new Int32Array(243).fill(-1);
  for(let t=0;t<256;t++){let C,t0,t1,t2,t3,t4;if(((t>>2)&7)===7){C=((t>>5)<<2)|(t&3);t3=t4=2;}else{C=t&31;if(((t>>5)&3)===3){t4=2;t3=t>>7;}else{t4=t>>7;t3=(t>>5)&3;}}
    if((C&3)===3){t2=2;t1=C>>4;t0=(((C>>3)&1)<<1)|(((C>>2)&1)&~((C>>3)&1));}else if(((C>>2)&3)===3){t2=2;t1=2;t0=C&3;}else{t2=C>>4;t1=(C>>2)&3;t0=(((C>>1)&1)<<1)|((C&1)&~((C>>1)&1));}
    const k=t0+t1*3+t2*9+t3*27+t4*81;if(tr[k]<0)tr[k]=t;}
  for(let v=0;v<192;v++){const D=v>>6,m=v&63,A=m&1?511:0,hi=m>>1,f=m>>5,Bv=(hi<<4)|f;let q=D*5+Bv;q^=A;un[v]=(A&0x80)|(q>>2);}
  for(let i=0;i<256;i++){let b=0;for(let v=1;v<192;v++)if(Math.abs(un[v]-i)<Math.abs(un[b]-i))b=v;T[i*4]=b;T[i*4+1]=un[b];T[i*4+2]=i<243?tr[i]:0;}
  return T;}
function make(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);gl.deleteShader(h);}gl.linkProgram(p);return p;}
function uni(p){const o={};for(const k of ["uT","uA","uL","uLod","uLayer","uSrgb","uArr","uSize","uOff","uFit"])o[k]=gl.getUniformLocation(p,k);return o;}
// The WebGL context object survives a loss. Its programs, fences and pixel
// buffers do not. Resolve pending callers without deleting objects in the next context.
function forgetDevice(e){
  if(e.target!==gl?.canvas)return;
  prog=U=vao=fb=rt=lut=view=VU=samp=null;
  P.packed=new WeakMap();P.kind=null;
  Object.assign(P.stats,{n:0,from:0,to:0,err:null,test:undefined});
  for(const job of P.jobs.splice(0))job.done(0);
}
P.start=g=>{
  gl=g;P.kind=null;if(!(window.WebGL2RenderingContext&&g instanceof WebGL2RenderingContext))return false;
  g.canvas.addEventListener("webglcontextlost",forgetDevice);
  if(g.isContextLost())return false;
  const q=new URLSearchParams(location.search).get("texpack"),astc=q!=="bc7"&&g.getExtension("WEBGL_compressed_texture_astc"),bc=q!=="astc"&&g.getExtension("EXT_texture_compression_bptc");
  if(q==="0"||!astc&&!bc)return false;P.kind=bc?"bc7":"astc";P.fmt=bc?[0x8E8C,0x8E8D]:[0x93B0,0x93D0];
  prog=make(VS,bc?BC7:ASTC);view=null;U=null;return true;};
// 셰이더가 뒤에서 다 만들어졌는지
P.ready=()=>{if(!prog)return false;if(U)return true;const e=gl.getExtension("KHR_parallel_shader_compile");if(e&&!gl.getProgramParameter(prog,e.COMPLETION_STATUS_KHR))return false;
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){P.stats.err="link "+gl.getProgramInfoLog(prog);P.kind=null;prog=null;return false;}
  U=uni(prog);vao=gl.createVertexArray();
  unpackPlain();lut=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,lut);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32UI,256,1);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,256,1,gl.RGBA_INTEGER,gl.UNSIGNED_INT,table());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  samp=[gl.LINEAR,gl.LINEAR_MIPMAP_NEAREST].map(f=>{const s=gl.createSampler();gl.samplerParameteri(s,gl.TEXTURE_MIN_FILTER,f);gl.samplerParameteri(s,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.samplerParameteri(s,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.samplerParameteri(s,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return s;});
  return true;};
// 안 쓰는 쪽 자리에 종류가 다른 그림(정수, 그림자)이 남아 있으면 그리기가 통째로 취소되고 깨진 그림이 압축본으로 들어간다. 비워 둔다
function spare(u){gl.activeTexture(gl.TEXTURE0+(1-u));gl.bindTexture(u?gl.TEXTURE_2D:gl.TEXTURE_2D_ARRAY,null);gl.bindSampler(1-u,null);}
function unpackPlain(){gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,0);gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT,0);gl.pixelStorei(gl.UNPACK_SKIP_IMAGES,0);}
function plain(){for(const k of [gl.BLEND,gl.DEPTH_TEST,gl.CULL_FACE,gl.SCISSOR_TEST,gl.STENCIL_TEST,gl.POLYGON_OFFSET_FILL,gl.SAMPLE_ALPHA_TO_COVERAGE])gl.disable(k);gl.colorMask(true,true,true,true);gl.bindVertexArray(vao);}
const up4=v=>Math.max(4,Math.ceil(v/4)*4),sz=(v,l)=>Math.max(1,v>>l);
/* 압축 예약. 원래 크기가 4의 배수가 아니면 4의 배수로 한두 점 늘려 담는다(BC7 은 바닥 단계가 4의 배수여야 하는 기기가 있다) */
P.pack=j=>new Promise(done=>{
  const J=Object.assign({target:gl.TEXTURE_2D,layers:1,levels:1,srgb:false},j,{done,arr:j.target===gl.TEXTURE_2D_ARRAY});J.W=up4(J.w);J.H=up4(J.h);J.fit=J.W!==J.w||J.H!==J.h;J.lv=[];let off=0;
  for(let l=0;l<J.levels;l++){const w=sz(J.W,l),h=sz(J.H,l),bw=Math.ceil(w/4),bh=Math.ceil(h/4),size=bw*bh*16;J.lv.push({l,w,h,bw,bh,size,off,sw:sz(J.w,l),sh:sz(J.h,l)});off+=size*J.layers;}
  J.bytes=off;J.l=J.k=J.y=0;P.jobs.push(J);});
function begin(J){J.pbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,J.pbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,J.bytes,gl.STREAM_COPY);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
/* 칸 수만큼 진행한다. 했으면 true(그리기 상태가 바뀌었으니 부른 쪽이 되돌린다) */
P.step=(budget,cancelled)=>{
  if(!P.jobs.length||!U||gl.isContextLost())return false;
  let did=false,waiting=false;
  for(let i=0;i<P.jobs.length;i++){
    const J=P.jobs[i],stop=cancelled?.(J);
    // A driver query can wait for pending work. Validate the handle only
    // when drawing a slice or swapping it in. Release cancelled jobs now.
    if(!stop){
      if(J.fence){
        // Later fences in this command stream cannot finish first.
        if(waiting)continue;
        if(gl.getSyncParameter(J.fence,gl.SYNC_STATUS)!==gl.SIGNALED){waiting=true;continue;}
      }else if(budget<=0)break;
    }
    if(stop||!gl.isTexture(J.tex)){
      P.jobs.splice(i--,1);
      if(J.pbo)gl.deleteBuffer(J.pbo);
      if(J.fence)gl.deleteSync(J.fence);
      J.done(0);did=true;continue;
    }
    if(!J.fence){
      const l=J.l,k=J.k,y=J.y;
      budget=draw(J,budget);did=true;
      if(!J.fence&&budget>0&&l===J.l&&k===J.k&&y===J.y)break;
      continue;
    }
    const t0=performance.now();
    gl.deleteSync(J.fence);J.fence=null;swap(J);P.jobs.splice(i--,1);
    P.stats.ms+=performance.now()-t0;J.done(J.bytes);did=true;
  }
  return did;
};
// One RGBA32UI pixel per 4 x 4 block. Start small on phones.
function releaseRT(){
  gl.deleteFramebuffer(fb);gl.deleteTexture(rt);
  fb=rt=null;
}
function canvasRT(J){
  const w=J.W/4,h=Math.min(RH,J.H/4);
  if(rt&&rtWidth>=w&&rtHeight>=h)return;
  if(rt)releaseRT();
  else{rtWidth=window.__lean?128:1024;rtHeight=window.__lean?128:RH;}
  while(rtWidth<w)rtWidth*=2;
  if(rtHeight<h)rtHeight=RH;
  fb=gl.createFramebuffer();rt=gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,rt);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA32UI,rtWidth,rtHeight);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
}
// Each job keeps its rows in a separate pixel buffer.
let used=0;
function trim(){if(rt&&!gl.isContextLost())releaseRT();}
if(window.__lean)window.document?.addEventListener?.("visibilitychange",()=>{if(window.document.hidden)trim();});
setInterval(()=>{if(rt&&!P.jobs.length&&performance.now()-used>6000)trim();},3000);
function draw(J,budget){const t0=performance.now();used=t0;canvasRT(J);

  if(!J.pbo)begin(J);
  gl.useProgram(prog);plain();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,lut);gl.bindSampler(2,null);const u=J.arr?1:0;spare(u);gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(J.target,J.tex);gl.bindSampler(u,samp[J.levels>1?1:0]);
  gl.uniform1i(U.uT,0);gl.uniform1i(U.uA,1);gl.uniform1i(U.uL,2);gl.uniform1i(U.uSrgb,J.srgb?1:0);gl.uniform1i(U.uArr,J.arr?1:0);gl.uniform1i(U.uFit,J.fit?1:0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,rt,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,J.pbo);gl.pixelStorei(gl.PACK_ROW_LENGTH,0);gl.pixelStorei(gl.PACK_ALIGNMENT,4);gl.pixelStorei(gl.PACK_SKIP_ROWS,0);gl.pixelStorei(gl.PACK_SKIP_PIXELS,0);
  while(budget>0&&J.l<J.levels){
    const L=J.lv[J.l],n=Math.max(1,Math.min(RH,L.bh-J.y,Math.ceil(budget/L.bw)));
    gl.viewport(0,0,L.bw,n);gl.uniform1i(U.uLod,L.l);gl.uniform1i(U.uLayer,J.k);gl.uniform2i(U.uSize,L.w,L.h);gl.uniform2i(U.uOff,0,J.y);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.readPixels(0,0,L.bw,n,gl.RGBA_INTEGER,gl.UNSIGNED_INT,L.off+J.k*L.size+J.y*L.bw*16);
    budget-=n*L.bw+64;J.y+=n;if(J.y>=L.bh){J.y=0;if(++J.k>=J.layers){J.k=0;J.l++;}}
  }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindSampler(u,null);
  if(J.l>=J.levels){J.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}
  P.stats.ms+=performance.now()-t0;return budget;}
function swap(J){
  const f=P.fmt[J.srgb?1:0];gl.activeTexture(gl.TEXTURE0);gl.bindTexture(J.target,J.tex);unpackPlain();gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,J.pbo);
  for(const L of J.lv)if(J.arr)gl.compressedTexImage3D(J.target,L.l,f,L.w,L.h,J.layers,0,L.size*J.layers,L.off);else gl.compressedTexImage2D(J.target,L.l,f,L.w,L.h,0,L.size,L.off);
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.deleteBuffer(J.pbo);J.pbo=null;
  P.packed.set(J.tex,{target:J.target,w:J.w,h:J.h,W:J.W,H:J.H,layers:J.layers,levels:J.levels,srgb:J.srgb,bytes:J.bytes,from:J.lv.reduce((a,L)=>a+L.sw*L.sh*4*J.layers,0)});P.stats.n++;P.stats.from+=J.lv.reduce((a,L)=>a+L.sw*L.sh*4*J.layers,0);P.stats.to+=J.bytes;}
// 다시 그릴 그림: 압축하기 전 자리로 되돌린다(곧 three 가 새 그림을 올린다)
P.unpack=tex=>{const p=P.packed.get(tex);if(!p||!gl)return false;P.packed.delete(tex);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(p.target,tex);unpackPlain();const f=p.srgb?gl.SRGB8_ALPHA8:gl.RGBA8;
  for(let l=0;l<p.levels;l++)if(p.layers>1||p.target===gl.TEXTURE_2D_ARRAY)gl.texImage3D(p.target,l,f,sz(p.w,l),sz(p.h,l),p.layers,0,gl.RGBA,gl.UNSIGNED_BYTE,null);else gl.texImage2D(p.target,l,f,sz(p.w,l),sz(p.h,l),0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  P.stats.n--;P.stats.from-=p.from;P.stats.to-=p.bytes;return true;};
/* 그림칩에 있는 그림을 읽어 온다(그 자리에서 기다린다). 줄 순서는 텍스처 그대로 */
P.read=(tex,w,h,srgb,target,layer=0,lod=0)=>{
  if(!view){view=make(VS,VIEW);VU=uni(view);}if(!vao)vao=gl.createVertexArray();const f=gl.createFramebuffer(),t=gl.createTexture(),arr=target===gl.TEXTURE_2D_ARRAY,out=new Uint8Array(w*h*4);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h);gl.useProgram(view);plain();spare(arr?1:0);gl.activeTexture(gl.TEXTURE0+(arr?1:0));gl.bindTexture(target||gl.TEXTURE_2D,tex);
  gl.uniform1i(VU.uT,0);gl.uniform1i(VU.uA,1);gl.uniform1i(VU.uLayer,layer);gl.uniform1i(VU.uLod,lod);gl.uniform1i(VU.uArr,arr?1:0);gl.uniform1i(VU.uSrgb,srgb?1:0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,w,h);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.pixelStorei(gl.PACK_ALIGNMENT,4);gl.pixelStorei(gl.PACK_ROW_LENGTH,0);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(f);gl.deleteTexture(t);return out;};
/* 이 기기에서 제대로 되는지: 작은 그림을 압축했다가 읽어 본다. 결과 {ok,rms} */
P.selftest=async(tick)=>{
  const device=P.packed;
  const n=32,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,e=(x>>3)+(y>>3)&1;d[i]=e?40+x*5:200;d[i+1]=30+y*6;d[i+2]=e?90:20+x*3;d[i+3]=y<16?255:x*8;}
  const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);unpackPlain();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  while(gl.getError()&&!gl.isContextLost());const p=P.pack({tex:t,w:n,h:n});let ok=0;p.then(v=>{ok=v||-1;});for(let i=0;i<600&&!ok&&P.packed===device;i++)await tick();
  if(P.packed!==device||gl.isContextLost())return {ok:false,lost:true};
  const err=gl.getError(),r=ok>0?P.read(t,n,n,false):null;let s=0;if(r)for(let i=0;i<r.length;i++)s+=(r[i]-d[i])**2;gl.deleteTexture(t);P.packed.delete(t);P.stats.n=P.stats.from=P.stats.to=0;const rms=r?Math.sqrt(s/r.length):999;P.stats.test=Math.round(rms*100)/100;return {ok:!err&&rms<9,rms,err};};
})();
