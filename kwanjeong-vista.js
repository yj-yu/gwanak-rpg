/* 창밖 풍경 (2026-12-26). window.RoomView(c,light,이름)
   이 게임의 캠퍼스를 그 창 바로 밖에서 미리 찍어 둔 낮과 밤 그림(tex/view/<이름>-day.webp, -night.webp)에 하늘, 해, 달, 별, 구름을 셰이더로 보탠다.
   그림의 하늘은 비어 있다(투명). 만드는 법은 tools/room-view/README.md
   방을 여는 동안 캠퍼스 지도를 읽거나 건물을 다시 짓지 않는다. 그리기 호출 둘, 삼각형 2천 안팎, 매 프레임 하는 일은 값 몇 개 옮기기뿐이다.
   그림은 끝없이 먼 배경이 아니라 찍은 자리를 가운데에 둔 돔(먼 곳 R, 아래는 땅 높이)에 입혀 창가를 걸으면 어긋나 보인다.
   light={day,dusk,rain,hour} 는 방이 고친다. 방의 +X 가 남서(방위 226.8도), +Z 가 북서(316.8도)인 도서관 방들에 쓴다.
   window.KwanjeongVista(c,light,height) 는 8A(35.25)와 옥상정원(18)이 부르던 옛 이름이다 */
(function(){
"use strict";
const SRC=document.currentScript?.src||location.href,ver=/\?v=[a-z0-9]+/i.exec(SRC)?.[0]||"";
const X_AXIS=226.8,rad=Math.PI/180;
// u: 그림이 담은 방위 [시작, 폭], el: 담은 고도 [아래, 위], R: 먼 곳까지의 거리, part: [방위 시작, 끝, 찍은 자리(방 좌표), 그 자리에서 땅까지]
const VIEWS={
  "8a":{u:[40,360],el:[-42,18],R:190,part:[[54,226.8,[0,1.6,-16.4],36.8],[226.8,400,[0,1.6,16.4],36.8],[40,54,[-85,1.6,0],36.8]]},
  // 옥상정원은 같은 자리 열일곱 미터 위에서 찍은 8a 그림을 쓴다. lift 만큼 지평선 아래를 끌어올려 낮은 자리에서 본 것처럼 가까운 건물이 난간 위로 올라온다
  roof:{pic:"8a",lift:4.5,u:[40,360],el:[-42,18],R:300,part:[[40,400,[14,2.6,30],19]]},
  "3a":{u:[-40,174],el:[-42,64],R:58,part:[[-40,134,[-20,1.56,0],1.75]]}
};
const HEAD=`
uniform vec3 weather,sun;uniform float clock;
#define day weather.x
#define dusk weather.y
#define rain weather.z
vec3 haze(){vec3 h=mix(vec3(.085,.125,.215),vec3(.80,.885,.955),day);return mix(mix(h,vec3(.98,.70,.50),dusk),mix(vec3(.11,.14,.185),vec3(.71,.75,.775),day),rain);}
`;
const SKY=`
uniform sampler2D tile;varying vec3 p;
float grain(vec2 s){return texture2D(tile,s/256.).r;}
float fbm(vec2 q){return grain(q)*.46+grain(q*2.13+7.1)*.26+grain(q*4.7+3.7)*.15+grain(q*10.1)*.08+grain(q*22.)*.05;}
void main(){
  vec3 d=normalize(p);float y=max(d.y,0.),r=length(d-sun);
  vec3 top=mix(vec3(.012,.022,.062),vec3(.135,.405,.735),day);
  top=mix(top,vec3(.235,.255,.47),dusk);top=mix(top,mix(vec3(.05,.066,.10),vec3(.40,.47,.56),day),rain);
  vec3 c=mix(top,haze(),exp(-y*4.1));
  vec2 q=d.xz/(.16+y)*vec2(1.5,2.6)+vec2(clock*.012,clock*.004);
  float n=fbm(q),veil=smoothstep(.50-rain*.2,.76,n)*smoothstep(.02,.20,y),core=smoothstep(.56,.86,fbm(q+sun.xz*.22));
  vec3 lit=mix(mix(vec3(.10,.125,.19),vec3(1.,.995,.98),day),vec3(1.,.70,.55),dusk),shade=mix(mix(vec3(.05,.065,.11),vec3(.70,.75,.82),day),vec3(.50,.40,.50),dusk);
  vec3 cloud=mix(lit,shade,core*.7);cloud=mix(cloud,mix(vec3(.10,.12,.15),vec3(.66,.69,.72),day),rain);
  c=mix(c,cloud,veil*(.82-.12*rain));
  float dark=(1.-day)*(1.-dusk)*(1.-rain),star=texture2D(tile,d.xz/(.6+y)*3.1).b;
  c+=star*dark*(1.-veil)*smoothstep(.05,.3,y)*.85;
  float shine=(1.-rain)*(1.-.88*veil)*max(day*.5,dusk);
  c+=shine*vec3(1.,.62,.32)*(.75*exp(-r*12.)+.24*exp(-r*3.2));
  c=mix(c,vec3(1.,.985,.90),(1.-smoothstep(.010,.018,r))*shine*step(0.,sun.y+.02));
  vec3 M=normalize(vec3(.32,.62,-.72));float m=length(d-M);// 밤에만 뜨는 달
  c+=dark*(1.-.8*veil)*(vec3(.93,.94,.90)*(1.-smoothstep(.011,.0135,m))+vec3(.16,.19,.27)*exp(-m*9.));
  c=mix(c,haze()*.96,1.-smoothstep(-.03,.0,d.y));
  gl_FragColor=vec4(c,1.);
}`;
const LAND=`
uniform sampler2D dayPic,nightPic;uniform vec4 box;uniform float on,lift;varying vec3 p;
void main(){
  vec3 d=normalize(p);float az=degrees(atan(d.z,d.x))+${X_AXIS.toFixed(1)},el=degrees(asin(d.y));el-=lift*exp(-max(el,0.)*.3);
  vec2 uv=vec2(mod(az-box.x,360.)/box.y,clamp((box.w-el)/(box.w-box.z),.001,.999));
  vec4 D=texture2D(dayPic,uv);if(D.a*on<.012)discard;
  vec3 N=texture2D(nightPic,uv).rgb*1.5,W=vec3(.30,.59,.11),L=D.rgb;
  vec3 warm=L*vec3(1.06,.74,.58)*.88+vec3(.045,.022,.040);
  vec3 c=mix(N,mix(L,warm,dusk),day);
  c+=max(N-.30,0.)*dusk*1.15;// 해 질 무렵 하나씩 켜지는 불
  float far=smoothstep(-11.,2.,el);
  c=mix(c,mix(vec3(dot(c,W)),c,.55)*vec3(.88,.91,.94),rain);
  c=mix(c,haze(),rain*(.08+.60*far)+dusk*.10*far);
  gl_FragColor=vec4(c,D.a*on);
}`;
async function picture(T,file,low,active){
  const r=await fetch(new URL("tex/view/"+file+".webp",SRC).href+ver);if(!r.ok)throw Error(file);
  if(!active())return;
  const b=await r.blob(),opt={premultiplyAlpha:"none",colorSpaceConversion:"none"};
  const hint=low&&await window.RoomLook?.resizeHint?.(b,2048,"high");
  if(!active())return;
  let im=await createImageBitmap(b,hint?{...opt,...hint}:opt);
  if(low&&!hint&&im.width>2048&&active()){const w=2048,h=Math.round(im.height*2048/im.width);im.close?.();im=await createImageBitmap(b,{...opt,resizeWidth:w,resizeHeight:h,resizeQuality:"high"});}
  const t=new T.Texture(im);t.userData.roomOnly=true;
  t.flipY=false;t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;t.needsUpdate=true;
  t.addEventListener("dispose",function close(){t.removeEventListener("dispose",close);im.close?.();});
  return t;
}
window.RoomView=function(c,light,name){
  const V=VIEWS[name];if(!V)return;const {TH:T,scene,low}=c;
  let seed=6291;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const n=256,g=new Uint8Array(n*n*4);for(let i=0;i<g.length;i+=4){g[i]=rnd()*256;g[i+1]=g[i];g[i+2]=rnd()>.9935?80+rnd()*175:0;g[i+3]=255;}
  const tile=new T.DataTexture(g,n,n);tile.userData.roomOnly=true;
  tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter;tile.generateMipmaps=true;tile.needsUpdate=true;
  const blank=new T.DataTexture(new Uint8Array(4),1,1);blank.needsUpdate=true;
  const common={weather:{value:new T.Vector3()},sun:{value:new T.Vector3(0,1,0)},clock:{value:0}};
  const add=(geo,vert,frag,uniforms,order,extra)=>{const m=new T.ShaderMaterial({uniforms:{...common,...uniforms},vertexShader:vert,fragmentShader:HEAD+frag,side:T.DoubleSide,toneMapped:false,...extra}),o=new T.Mesh(geo,m);o.renderOrder=order;o.frustumCulled=false;o.userData.live=true;scene.add(o);return m;};
  // 하늘은 늘 가장 먼 깊이에 그려 방과 땅 뒤에만 남는다. 땅은 비치는 것 가운데 맨 먼저 그려 창유리가 그 위에 얹힌다
  const sky=add(new T.SphereGeometry(1,32,16),"varying vec3 p;void main(){p=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=q.xyww;}",SKY,{tile:{value:tile}},990,{depthWrite:false});sky.tile=tile;
  const pos=[],rel=[],ix=[],rows=[-88,-72,-58,-46,-36,-28,-21,-15,-10,-6,-3,0,3,6,10,14,18,26,36,48,60].filter(e=>e<V.el[1]-1).concat(V.el[1]);
  for(const [a,b,eye,drop] of V.part){
    const cols=Math.max(2,Math.ceil((b-a)/6)),o=pos.length/3,w=cols+1;
    for(const e of rows)for(let i=0;i<=cols;i++){const t=(a+(b-a)*i/cols-X_AXIS)*rad,s=Math.sin(e*rad),k=Math.cos(e*rad),r=s<0?Math.min(V.R,drop/-s):V.R,x=[Math.cos(t)*k*r,s*r,Math.sin(t)*k*r];rel.push(...x);pos.push(eye[0]+x[0],eye[1]+x[1],eye[2]+x[2]);}
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols;i++){const q=o+j*w+i;ix.push(q,q+1,q+w,q+w,q+1,q+w+1);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));geo.setAttribute("rel",new T.Float32BufferAttribute(rel,3));geo.setIndex(ix);
  const U={dayPic:{value:blank},nightPic:{value:blank},on:{value:0},lift:{value:V.lift||0},box:{value:new T.Vector4(V.u[0],V.u[1],V.el[0],V.el[1])}};
  const land=add(geo,"attribute vec3 rel;varying vec3 p;void main(){p=rel;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",LAND,U,-10,{transparent:true,depthWrite:false});land.blank=blank;
  let gone=false,ready=false;
  // 두 장을 다 받기 전에 나가거나 한 장만 실패해도 먼저 받은 그림을 놓는다.
  const waiting=[];
  function stop(){gone=true;for(const t of waiting)t.dispose();waiting.length=0;}
  land.addEventListener("dispose",stop);
  async function load(which){
    const t=await picture(T,(V.pic||name)+which,low,()=>!gone);
    if(gone){t?.dispose();return;}
    waiting.push(t);return t;
  }
  Promise.all([load("-day"),load("-night")]).then(([a,b])=>{
    if(gone)return;
    waiting.length=0;
    U.dayPic.value=land.dayPic=a;U.nightPic.value=land.nightPic=b;ready=true;
  }).catch(e=>{stop();console.warn("[rooms] 창밖",e);});
  const phi=37.46*rad,dec=6*rad;
  function update(t,dt){
    common.weather.value.set(light.day,light.dusk,light.rain);common.clock.value=t||0;
    // 서울의 해: 정오를 조금 넘겨 가장 높고, 저녁에는 서쪽(+X 와 +Z 사이)으로 진다
    const H=(light.hour-12.35)*15*rad,s=Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H),k=Math.sqrt(Math.max(0,1-s*s));
    const a=Math.PI+Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))-X_AXIS*rad;common.sun.value.set(k*Math.cos(a),s,k*Math.sin(a));
    if(ready&&U.on.value<1)U.on.value=Math.min(1,U.on.value+(dt||.03)*2.4);
  }
  update(0,0);c.anim(update);
  // 밖에서 보는 유리: 풍경과 하늘이 비친다. tone 은 유리 안쪽 색, k 는 비치는 정도(비스듬할수록 더 비친다)
  const panes=[];
  const mirror=(tone,k)=>{
    const m=new T.ShaderMaterial({uniforms:{...common,...U,tone:{value:new T.Color(tone).convertLinearToSRGB()},k:{value:k}},toneMapped:false,vertexShader:`varying vec3 w,n;void main(){
#ifdef USE_INSTANCING
mat4 M=modelMatrix*instanceMatrix;
#else
mat4 M=modelMatrix;
#endif
vec4 q=M*vec4(position,1.);w=q.xyz;n=normalize(mat3(M)*(normal/vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz))));gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:HEAD+`uniform sampler2D dayPic,nightPic;uniform vec4 box;uniform float on,k,lift;uniform vec3 tone;varying vec3 w,n;
void main(){vec3 v=normalize(w-cameraPosition),N=normalize(n);if(dot(v,N)>0.)N=-N;vec3 d=reflect(v,N);d.xz+=.012*sin(w.zy*2.1+w.xz*.7);d=normalize(d);
  float el=degrees(asin(d.y)),az=degrees(atan(d.z,d.x))+${X_AXIS.toFixed(1)};el-=lift*exp(-max(el,0.)*.3);vec2 uv=vec2(mod(az-box.x,360.)/box.y,clamp((box.w-el)/(box.w-box.z),.001,.999));
  vec3 top=mix(mix(vec3(.02,.03,.08),vec3(.24,.48,.76),day),vec3(.30,.30,.50),dusk);vec3 s=mix(mix(top,haze(),exp(-max(d.y,0.)*3.6)),haze(),rain*.6);
  vec4 D=texture2D(dayPic,uv);vec3 c=mix(s,mix(texture2D(nightPic,uv).rgb,D.rgb,day),D.a*on);
  float f=k*(.42+.58*pow(1.-abs(dot(v,N)),2.4));gl_FragColor=vec4(mix(tone*(.30+.70*day)+vec3(.30,.22,.12)*(1.-day)*.5,c,clamp(f,0.,1.)),1.);}`});
    panes.push(m);return m;
  };
  return {update,mirror};
};
window.KwanjeongVista=(c,light,height=35.25)=>window.RoomView(c,light,height===18?"roof":"8a");
})();
