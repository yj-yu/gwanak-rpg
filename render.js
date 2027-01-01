/* render.js — 화면 전체의 빛과 공기 (렌더 품질 스레드, 2026-11-29)
   index.html 본체는 그대로 두고, 매 프레임 index 의 lighting() 다음(= renderer.render 직전)에 값을 덮어쓴다.
   - 하늘: 해 고도별 색 표(아침, 한낮, 노을, 푸른 시간, 밤), 해 둘레 빛무리, 절차 구름(비 오면 흐림), 별, 실제 달 위치, 위상(달빛이 그림자를 만든다)
   - 대기: 안개 셰이더 조각(ShaderChunk fog_*)을 바꿔 높이 안개 + 대기 원근(멀수록 푸르게, 해 쪽은 따뜻하게). 하늘 지평선과 같은 색이라 관악산이 하늘로 녹아든다
   - 빛: 해, 하늘광 색과 세기, 노출(밤에 눈이 적응하듯), 밤에는 달빛, 가로등 아래 빛 웅덩이
   - 그림자: 카메라가 보는 쪽으로 범위를 옮기고 확대 정도에 맞춰 크기 조절, 텍셀 단위로 붙여 흔들림 방지, 품질별 해상도
   - 톤 곡선: 모든 단계가 gwTone 하나(ShaderChunk 의 CustomToneMapping 과 합성 셰이더가 같은 함수를 쓴다)
   - 후처리(높음만): HDR 렌더타깃(MSAA) → SSAO → 블룸 → gwTone → 노을과 밤만 살짝 색 가르기 → 디더
   - 나무: 바람 흔들림 + 나무마다 기울기, 수관 폭 다양화(정점 셰이더, 그림자도 같이), 근거리 풀(높음)
   - 날씨: "gwanak:weather" 비 → 하늘 흐림, 안개 짙게, 겨울이면 비 대신 눈, 폭우에 번개(흔들림 줄이기 설정이면 끔)
   - 품질: 기본은 데스크톱 보통 고정, 휴대폰과 태블릿은 자동. 선택한 품질은 localStorage gwanak.gfx.v1에 저장. ?gfx=low|mid|high|auto로 시작 모드 지정, ?gfx=0 이 모듈 끔
   API: window.GFX {mode, tier, set(mode), stats(), sunAt, moonAt, fogUniforms, wind}
   다른 스레드 주의: 물(자하연) 반사는 랜드마크 스레드 몫. GFX.sky() 로 현재 하늘, 안개 색을 줄 수 있다. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);const QG=(QS.get("gfx")||"").toLowerCase();
const MOBILE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"")||(/Macintosh/.test(navigator.userAgent||"")&&navigator.maxTouchPoints>1)||(()=>{try{return matchMedia("(pointer:coarse)").matches&&Math.min(screen.width,screen.height)<820;}catch(e){return false;}})();
const LS="gwanak.gfx.v1";
const API=window.GFX={off:QG==="0"||QG==="off",ready:false,mode:"mid",tier:null,stats:()=>({off:true})};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

/* ───────── 해, 달 위치 (서울 37.46N 126.95E, 게임 날짜 0 = 2026-03-02, 한국 표준시) ───────── */
function sunAt(d,h){const doy=61+d,dec=23.44*Math.sin(2*Math.PI*(284+doy)/365)*Math.PI/180,B=2*Math.PI*(doy-81)/364,eot=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);
  const st=h+(4*(126.95-135)+eot)/60,H=(st-12)*15*Math.PI/180,lat=37.46*Math.PI/180;
  const el=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H));
  const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))+Math.PI;
  return {el,az,x:Math.sin(az)*Math.cos(el),y:Math.sin(el),z:-Math.cos(az)*Math.cos(el)};}
// 달: 저정밀 천체력(황경 주항 하나). 위상은 셰이더가 해, 달 방향으로 직접 계산하므로 따로 필요 없다
function moonAt(d,h){const R=Math.PI/180,n=2461101.5+d+(h-9)/24-2451545.0;
  const L=218.316+13.176396*n,M=134.963+13.064993*n,F=93.272+13.22935*n;
  const lam=(L+6.289*Math.sin(M*R))*R,bet=5.128*Math.sin(F*R)*R,eps=23.439*R;
  const dec=Math.asin(Math.sin(bet)*Math.cos(eps)+Math.cos(bet)*Math.sin(eps)*Math.sin(lam));
  const ra=Math.atan2(Math.sin(lam)*Math.cos(eps)-Math.tan(bet)*Math.sin(eps),Math.cos(lam));
  const H=(280.46061837+360.98564736629*n+126.95)*R-ra,lat=37.46*R;
  const el=Math.asin(Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H));
  const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(lat)-Math.tan(dec)*Math.cos(lat))+Math.PI;
  return {el,x:Math.sin(az)*Math.cos(el),y:Math.sin(el),z:-Math.cos(az)*Math.cos(el)};}
API.sunAt=sunAt;API.moonAt=moonAt;
if(API.off)return;

/* ───────── 1) 안개 셰이더 조각: 높이 안개 + 대기 원근 (모든 내장 재질에 적용, 재질이 컴파일되기 전에 붙어야 한다) ─────────
   uniform 값은 일반 객체({x,y,z})로 두어 재질마다 복제되지 않고 하나를 공유한다(three 의 cloneUniforms 는 Vector 만 복제). */
// 한 장의 반복 가능한 구름 지도. R은 밀도, GB는 수평 기울기, A는 큰 구름 덩어리.
// 투영 좌표와 바람은 하늘과 그림자에서 공유한다. 별도 장면 렌더링은 필요 없다.
function makeCloudField(){
  const size=256,mask=size-1,count=size*size;
  const f=new Float32Array(count),data=new Uint8ClampedArray(4*count);
  let seed=0x47574e;
  for(let grid=8,weight=.48;grid<=size;grid*=2,weight*=.54){
    const pixels=size/grid,noise=new Float32Array(grid*grid);
    for(let i=0;i<noise.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      noise[i]=seed/4294967296-.5;
    }
    for(let y=0;y<size;y++){
      const j=y/pixels|0,a=j*grid,b=(j+1)%grid*grid;
      const v=y/pixels-j,t=v*v*(3-2*v);
      for(let x=0;x<size;x++){
        const i=x/pixels|0,k=(i+1)%grid,u=x/pixels-i,w=u*u*(3-2*u);
        const z=y*size+x;
        f[z]+=weight*lerp(lerp(noise[a+i],noise[a+k],w),lerp(noise[b+i],noise[b+k],w),t);
        if(grid===16)data[z*4+3]=(f[z]+.5)*255;
      }
    }
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const z=y*size+x;
    data[z*4]=(f[z]+.5)*255;
    data[z*4+1]=128+1100*(f[y*size+((x+2)&mask)]-f[y*size+((x-2)&mask)]);
    data[z*4+2]=128+1100*(f[((y+2)&mask)*size+x]-f[((y-2)&mask)*size+x]);
  }
  const map=new T.DataTexture(new Uint8Array(data.buffer),size,size,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  // r160 clones every texture in ShaderLib when acquiring a program. This
  // immutable field is owned by the renderer for the lifetime of the page.
  map.clone=()=>map;
  return map;
}
const cloudField=makeCloudField();
const CLOUD_PROJECTION=`uniform sampler2D gwCloudMap;
vec2 gwCloudUV(vec3 p,vec3 ray){
  return (p.xz+ray.xz*(max(1200.0-p.y,100.0)/(max(ray.y,0.0)+0.11)))/6400.0;
}`;

/* 톤 곡선 하나(2026-12-24 빛과 색 정리). 전에는 낮음, 보통이 three 의 AgX, 높음이 합성 셰이더의 AgX + 대비, 채도, 비네팅이라 단계마다 달랐고,
   AgX 기본 곡선이 흰 벽(선형 1.0)을 화면값 190쯤에 묶어 맑은 낮이 뿌옜다. 이제 모든 단계가 gwTone 하나를 쓴다.
   중간(0.1~0.53)은 직선이라 회색 0.18 이 그대로 118, 선형 0.82 는 224, 1.0 은 235, 2.0 은 253 으로 눕는다. 발끝은 얕아(1.18 제곱) 그늘이 남는다.
   앞뒤 행렬은 밝은 색이 한 채널만 잘리지 않고 흰색으로 빠지게 하는 채널 섞기(AgX 의 안쪽, 바깥쪽 행렬). JS 판 toneJS 는 화면 색 안개에 쓴다. */
const GW_TONE=`vec3 gwTone(vec3 c){
  const mat3 I=mat3(vec3(0.84247906,0.04232824,0.04237565),vec3(0.0784336,0.87846864,0.0784336),vec3(0.07922375,0.07916613,0.87914297));
  const mat3 O=mat3(vec3(1.196879,-0.05289685,-0.05297163),vec3(-0.09802088,1.15190313,-0.09804345),vec3(-0.09902974,-0.09896118,1.15107367));
  c=I*max(c,vec3(0.0));
  vec3 toe=0.22*pow(c/0.22+1e-6,vec3(1.18)),sho=1.0-0.468*exp(-2.13675*(c-0.532));
  c=mix(mix(toe,c,smoothstep(0.0,0.22,c)),sho,step(0.532,c));
  return clamp(O*c,0.0,1.0);}
`;
function toneJS(c,ex,out){
  const r=Math.max(0,c.r)*ex,g=Math.max(0,c.g)*ex,b=Math.max(0,c.b)*ex;
  const f=x=>{if(x>=.532)return 1-.468*Math.exp(-2.13675*(x-.532));const t=.22*Math.pow(x/.22+1e-6,1.18);return lerp(t,x,sstep(0,.22,x));};
  const x=f(.84247906*r+.0784336*g+.07922375*b),y=f(.04232824*r+.87846864*g+.07916613*b),z=f(.04237565*r+.0784336*g+.87914297*b);
  return out.setRGB(clamp(1.196879*x-.09802088*y-.09902974*z,0,1),clamp(-.05289685*x+1.15190313*y-.09896118*z,0,1),clamp(-.05297163*x-.09804345*y+1.15107367*z,0,1));
}
const CA={x:0,y:0,z:0,w:0.3},FA={x:0,y:0.00028,z:1/170,w:0},FB={x:0,y:1,z:0,w:0},FH={x:0.7,y:0.8,z:0.9},FS={x:1,y:0.8,z:0.6};
API.fogUniforms={gwFogA:FA,gwFogB:FB,gwHaze:FH,gwSunHaze:FS,gwCloudA:CA};
{const C=T.ShaderChunk;
  C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }",GW_TONE+"vec3 CustomToneMapping( vec3 color ) { return gwTone( color * toneMappingExposure ); }");
  // 간접광 한 줄기: 표준 재질만 환경맵 확산광을 덧받아 램버트 벽보다 그늘이 두 배 밝던 것을 없앤다. 야외(안개 있는 장면)의 확산 간접광은 반구광만, 환경맵은 반사만.
  C.lights_fragment_maps=C.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );","#ifndef USE_FOG\n\t\tiblIrradiance += getIBLIrradiance( geometryNormal );\n\t\t#endif");
  // 그림자 범위 끝에서 그림자가 칼로 자른 듯 끊기지 않게 마지막 6%에서 풀어 준다
  C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(/return shadow;(\s*\})/,"vec2 gwSE = abs( shadowCoord.xy - 0.5 );\n\t\treturn mix( shadow, 1.0, smoothstep( 0.44, 0.5, max( gwSE.x, gwSE.y ) ) );$1");
  C.fog_pars_vertex="#ifdef USE_FOG\n\tvarying float vFogDepth;\n\tvarying vec3 vFogW;\n#endif";
  C.fog_vertex="#ifdef USE_FOG\n\tvFogDepth = - mvPosition.z;\n\tvFogW = vec3( dot( viewMatrix[0].xyz, mvPosition.xyz ), dot( viewMatrix[1].xyz, mvPosition.xyz ), dot( viewMatrix[2].xyz, mvPosition.xyz ) );\n#endif";
  C.fog_pars_fragment=`#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogW;
  uniform vec4 gwFogA,gwFogB,gwCloudA;
  uniform vec3 gwHaze,gwSunHaze;
  ${CLOUD_PROJECTION}
  float gwCloudShadow(vec3 wp){
    if(gwCloudA.x<0.01)return 1.0;
    float n=texture2D(gwCloudMap,gwCloudUV(wp,gwFogB.xyz)+gwCloudA.yz).r;
    return 1.0-gwCloudA.x*smoothstep(-0.03,0.15,n+gwCloudA.w-1.0);
  }
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear,fogFar;
  #endif
#endif`;
  C.fog_fragment=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	vec3 gwFC = fogColor;
	if ( gwFogA.x > 0.5 ) {
		float gwD = length( vFogW );
		vec3 gwDir = vFogW / max( gwD, 0.001 );
		float gwB = gwFogA.z;
		float gwDy = vFogW.y * gwB;
		float gwHf = gwFogA.w * ( abs( gwDy ) > 0.0001 ? ( 1.0 - exp( - gwDy ) ) / gwDy : 1.0 );
		float gwEf = 1.0 - exp( - gwFogA.y * gwD * gwHf );
		float gwS = max( dot( gwDir, gwFogB.xyz ), 0.0 );
		float gwMie = gwFogB.w * ( pow( gwS, 2.5 ) * 0.32 + pow( gwS, 10.0 ) * 0.68 );
		gwFC = mix( gwHaze, gwSunHaze, clamp( gwMie, 0.0, 1.0 ) );
		float gwVal = ( 1.0 - smoothstep( -4.0, 52.0, cameraPosition.y + vFogW.y ) ) * smoothstep( 85.0, 420.0, gwD ) * ( 0.015 + 0.12 * gwFogB.w );
		fogFactor = clamp( max( fogFactor, gwEf ) + gwVal * ( 1.0 - fogFactor ), 0.0, 1.0 );
		// 화면 값에서 섞을 때(보통, 낮음)는 빛으로 섞는 높음보다 먼 산이 덜 옅어진다. 같은 인상이 되게 비율을 휜다.
		if ( gwFogA.x > 1.5 ) fogFactor = pow( fogFactor, 0.65 );
	}
	float gwLum = dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, vec3( gwLum ), fogFactor * 0.22 );
	gl_FragColor.rgb = mix( gl_FragColor.rgb, gwFC, fogFactor );
#endif`;
  C.lights_fragment_begin=C.lights_fragment_begin.replace("getDirectionalLightInfo( directionalLight, directLight );","getDirectionalLightInfo( directionalLight, directLight );\n\t\t#ifdef USE_FOG\n\t\tdirectLight.color *= gwCloudShadow( cameraPosition + vFogW );\n\t\t#endif");
  const add=u=>{u.gwCloudMap={value:cloudField};u.gwCloudA={value:CA};u.gwFogA={value:FA};u.gwFogB={value:FB};u.gwHaze={value:FH};u.gwSunHaze={value:FS};};
  add(T.UniformsLib.fog);for(const k in T.ShaderLib){const u=T.ShaderLib[k].uniforms;if(u&&u.fogColor)add(u);}}

/* ───────── 2) 품질 단계 ───────── */
const DPR=window.devicePixelRatio||1;
const TIERS={
  ultralow:{pr:Math.min(DPR,0.75),shadow:512,soft:false,shadowR:55,shadowEvery:4,post:false,grass:0,oct:1,snow:250,treeRecv:false,cloudSh:0,ao:false,near:95,env:32},
  low: {pr:Math.min(DPR,1),   shadow:MOBILE?512:1024,soft:false,shadowR:MOBILE?72:80, shadowEvery:MOBILE?3:2,post:false,grass:0,  oct:2,snow:700, treeRecv:false,cloudSh:0,  ao:true,near:MOBILE?135:160,env:64},
  mid: {pr:Math.min(DPR,1.25),shadow:2048,soft:true, shadowR:110,shadowEvery:2,post:false,grass:MOBILE?0:1,oct:3,snow:1500,treeRecv:true,cloudSh:0.5,ao:true, near:220,env:128},
  high:{pr:Math.min(DPR,1.5), shadow:2048,soft:true, shadowR:140,shadowEvery:1,post:true, grass:1,  oct:4,snow:2600,treeRecv:true,cloudSh:0.55,ao:true,near:300,env:128}};
const ORDER=["ultralow","low","mid","high"];
let saved={};try{saved=JSON.parse(localStorage.getItem(LS)||"{}")||{};}catch(e){}
const isQualityMode=mode=>mode==="auto"||ORDER.includes(mode);
const bootQualitySource=isQualityMode(QG)?"url":isQualityMode(saved.mode)?"user":"default";
if(bootQualitySource==="url")API.mode=QG;
else if(bootQualitySource==="user")API.mode=saved.mode;
// 휴대폰과 태블릿은 저장한 선택이 없으면 자동(낮음에서 시작, FPS를 보고 오르내림). 고정 보통은 휴대폰에서 2048 부드러운 그림자, 해상도 1.25배라 끊겼다(2026-12-19)
else if(MOBILE)API.mode="auto";

let G=null,R=null,PREV=null,SUN=null,HEMI=null,SKY=null,SKYU=null;
let tier=null,P=TIERS.mid;
const ST={fps:0,frames:0,auto:[],postMs:0,errors:0};

/* ───────── 3) 하늘 셰이더 (index 의 skyDome 재질 교체; uniform 이름 top/hor/sunDir/sunCol 은 tour.js 사진 모드가 쓰므로 유지) ───────── */
const SKY_VS="varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position=vec4(p.xy,p.w-0.0001,p.w);}";
const SKY_FS=`${CLOUD_PROJECTION}
uniform vec3 uEye;
uniform vec3 top,hor,sunDir,sunCol,uSunHaze,uMoonDir,uCloudLit,uCloudDark,uMoonCol;
uniform vec4 uCloud;uniform float uScat,uNight,uTime,uOct,uSunSize;
varying vec3 vD;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec3 d=normalize(vD);float h=max(d.y,0.0);
  float s=clamp(dot(d,sunDir),0.0,1.0);
  vec3 hz=mix(hor,uSunHaze,uScat*pow(s,4.5));
  vec3 c=mix(hz,top,pow(h,0.42));
  // 낮 지평선 띠: 두꺼운 공기층 산란(실사 하늘 그라데이션)
  c=mix(c,hz*1.05,pow(1.0-h,11.0)*(1.0-uNight)*0.4);
  c+=uSunHaze*uScat*(pow(s,3.0)*0.22+pow(s,14.0)*0.18)*(1.0-h*0.85);
  // 별: 3차원 칸마다 하나, 크기와 색온도(따뜻한 별/푸른 별) 다양화, 지평선 근처와 구름 뒤는 가림
  if(uNight>0.01){vec3 q=d*165.0;vec3 cell=floor(q);float r=h31(cell);
    if(r>0.985){vec3 sp=cell+0.5+(vec3(h31(cell+7.1),h31(cell+3.3),h31(cell+1.7))-0.5)*0.62;float dd=length(q-sp);
      float tw=0.7+0.3*sin(uTime*(1.8+r*2.8)+r*60.0);float mag=pow((r-0.985)/0.015,2.2);
      vec3 scol=mix(vec3(1.0,0.88,0.76),vec3(0.76,0.86,1.0),h31(cell+11.3));
      c+=scol*(1.0-smoothstep(0.0,0.10+0.07*mag,dd))*uNight*tw*(0.16+1.3*mag)*smoothstep(0.06,0.45,d.y);}}
  // 달: 해 방향으로 위상이 저절로 생긴다
  float md=dot(d,uMoonDir);float mR=0.0105;
  if(md>0.999&&uMoonDir.y>-0.05){vec3 up=abs(uMoonDir.y)<0.99?vec3(0,1,0):vec3(1,0,0);vec3 rt=normalize(cross(up,uMoonDir));vec3 u2=cross(uMoonDir,rt);
    vec3 o=d-uMoonDir;vec2 l=vec2(dot(o,rt),dot(o,u2))/mR;float rr=dot(l,l);
    if(rr<1.0){vec3 n=normalize(l.x*rt+l.y*u2-sqrt(1.0-rr)*uMoonDir);float lit=smoothstep(-0.05,0.12,dot(n,sunDir));
      float mare=0.82+0.18*vn(l*3.0+4.0);c=mix(c,c*0.6+uMoonCol*(0.04+lit*mare*1.6),(1.0-smoothstep(0.86,1.0,rr)));}
    c+=uMoonCol*0.12*pow(max(md,0.0),1800.0)*uNight;}
  c+=uMoonCol*0.06*pow(max(md,0.0),55.0)*uNight;
  // High, wind-stretched ice clouds behind the lower broken layer.
  vec2 uv=gwCloudUV(uEye,d)+uCloud.yz;
  float dusk=uScat*(1.0-smoothstep(0.0,0.3,sunDir.y));
  float horizon=1.0-smoothstep(0.01,0.36,h);
  float forwardSun=pow(s,5.0);
  c=mix(c,mix(vec3(0.68,0.21,0.18),vec3(1.6,0.39,0.065),forwardSun),
        dusk*horizon*(0.20+0.40*forwardSun));
  if(uOct>2.5&&h>0.01&&uNight<0.65){
    vec2 high=uv*vec2(0.71,1.25)-uCloud.yz*0.54;
    float sweep=texture2D(gwCloudMap,high+vec2(0.28,0.53)).a;
    float veil=texture2D(gwCloudMap,vec2(high.x+high.y*0.38,high.y*3.3+sweep*0.27)).r;
    float wisps=smoothstep(0.52,0.86,veil)*smoothstep(0.46,0.76,sweep);
    vec3 silk=mix(uCloudLit*1.05,vec3(1.9,0.63,0.33),dusk);
    c=mix(c,silk,wisps*0.34*smoothstep(0.05,0.30,h)*(1.0-uNight));
  }
  // Fair-weather cumulus: a shared, slowly evolving silhouette. The second density
  // tap is taken toward the sun, so tops and sunward edges stay white while the
  // thick core and the far side fall into blue-grey shade.
  float den=0.0;
  if(h>0.0){
    vec4 field=texture2D(gwCloudMap,uv);
    float n=field.r,fine=0.0,edge=0.055;
    if(uOct>1.5){
      vec2 detail=uv*4.7+vec2(0.7,0.36)-uCloud.yz*1.15+field.a*0.14;
      fine=texture2D(gwCloudMap,detail).r-0.5;
      n+=fine*0.30;
      if(uOct>2.5)n+=(texture2D(gwCloudMap,detail*3.1).r-0.5)*0.13;
      edge=0.0;
    }
    float depth=n+uCloud.x-1.0;
    den=smoothstep(-0.015-edge,0.095+edge,depth)*smoothstep(0.0,0.10,h);
    float toward=depth;
    if(uOct>1.5)toward=texture2D(gwCloudMap,uv+sunDir.xz/max(sunDir.y,0.3)*0.022).r+fine*0.22+uCloud.x-1.0;
    if(den>0.001){
      float light=clamp(exp(-(max(depth,0.0)*4.2+max(toward,0.0)*5.0))*1.08,0.0,1.0);
      vec3 lit=mix(uCloudLit*1.18,vec3(1.65,0.54,0.26),dusk*(0.45+0.55*light));
      vec3 shade=mix(uCloudDark,top*0.65+vec3(0.095,0.045,0.065),dusk*0.8);
      vec3 cc=mix(shade,lit,light*(1.6-uCloud.w));
      float rim=1.0-smoothstep(0.0,0.12,depth);
      cc+=sunCol*rim*(0.10+0.9*forwardSun+2.3*pow(s,36.0))*(1.0-uNight);
      cc=mix(cc,hz,0.45*horizon);
      c=mix(c,cc,den*0.96);
    }
  }
  // The bright core is dimmed by cloud cover, even in the reflection probe.
  float disc=smoothstep(1.0-uSunSize,1.0-uSunSize*0.6,s);
  c+=sunCol*((14.0*disc+pow(s,1400.0)*2.2)*(1.0-den*0.985)+pow(s,90.0)*0.31);
  if(d.y<0.0)c=mix(c,hz*0.84,smoothstep(0.0,0.24,-d.y));
  gl_FragColor=vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const SU={gwCloudMap:{value:cloudField},uEye:{value:new T.Vector3()},uSunHaze:{value:new T.Color()},uMoonDir:{value:new T.Vector3(0,-1,0)},uCloudLit:{value:new T.Color()},uCloudDark:{value:new T.Color()},uMoonCol:{value:new T.Color("#dfe6ff")},
  uCloud:{value:new T.Vector4(0.3,0,0,0.6)},uScat:{value:0.5},uNight:{value:0},uTime:{value:0},uOct:{value:3},uSunSize:{value:0.00008}};

/* ───────── 4) 시간대 색 표 (해 고도 °). 색은 sRGB 16진수 → 선형으로 보간 ───────── */
// [고도, 천정, 지평선(해 반대), 지평선(해 쪽), 햇빛색, 햇빛세기, 하늘광 위, 하늘광 아래, 하늘광 세기, 노출, 해쪽 산란]
// 노출은 gwTone 기준: 맑은 낮 햇빛 받은 흰 벽(반사율 0.8)이 화면값 225~236, 같은 벽의 그늘쪽이 150 안팎, 그늘진 아스팔트가 55~60.
// 밤 노출은 낮추고(창, 가로등이 하얗게 타지 않게) 그만큼 하늘광을 올려 길과 건물 윤곽의 밝기는 지킨다.
const KEYS=[
  [-18,"#0c1427","#1c2b4d","#202f51","#a8beff",0.0,"#586fa6","#252936",1.72,1.08,0.0],
  [-9, "#12224c","#2c3d70","#483f69","#a8beff",0.0,"#667bb5","#2b2e3a",1.68,1.12,0.25],
  [-3.5,"#243a77","#656da3","#f88e68","#ff8248",0.16,"#8090c4","#433b34",1.55,1.2,0.88],
  [0.5,"#305294","#b598a8","#ff9452","#ff8e47",0.88,"#a6b6e0","#64503c",1.46,1.28,1.0],
  [5,  "#4270b8","#cbbec0","#ffb87a","#ffbc78",1.8,"#c0d0ee","#70634c",1.42,1.3,0.9],
  [14, "#3f79c4","#bacce2","#f4dec2","#ffe2c0",2.45,"#c6d8f8","#7d7a62",1.44,1.3,0.5],
  [32, "#3a72c0","#b4cce6","#dfe8f0","#fff4e6",2.95,"#c4d8fb","#85866c",1.46,1.3,0.22],
  [70, "#326ab8","#b0cae4","#e0e8f0","#fff9f0",3.7,"#c4d8fb","#87886e",1.46,1.3,0.18]];
const KC=KEYS.map(k=>k.map(v=>typeof v==="string"?new T.Color(v):v));
// 색보정(높음 후처리): [고도, 그림자 색조, 밝은 곳 색조, 채도, 대비, 블룸]
// 밤 블룸은 가로등 머리만 살짝(창 불빛은 night-lights.js 로 문턱 아래, 2026-11-29 야간 조명 줄이기)
// 낮은 거의 손대지 않는다(낮음, 보통과 같은 인상). 노을과 밤만 그림자를 푸르게, 밝은 곳을 따뜻하게 살짝 가른다.
const GRADE=[[-18,"#d2dcff","#fff0dc",0.94,1.0,0.26],[-4,"#d4d8ff","#ffe6cc",1.02,1.0,0.28],[1,"#dcdaff","#ffe4c4",1.06,1.0,0.26],[6,"#e8eafa","#fff0da",1.05,1.0,0.16],[20,"#f8faff","#fffdf8",1.03,1.0,0.09],[70,"#fafcff","#fffefb",1.03,1.0,0.09]];
const GC=GRADE.map(k=>k.map(v=>typeof v==="string"?new T.Color(v):v));
const tc=[new T.Color(),new T.Color(),new T.Color(),new T.Color(),new T.Color(),new T.Color()];
function sample(tab,deg,i,out){let a=tab[0],b=tab[tab.length-1];if(deg<=a[0])a=b=tab[0];else if(deg>=b[0])a=b;else for(let j=1;j<tab.length;j++){if(deg<=tab[j][0]){a=tab[j-1];b=tab[j];break;}}
  const t=a===b?0:(deg-a[0])/(b[0]-a[0]);if(out)return out.copy(a[i]).lerp(b[i],t);return lerp(a[i],b[i],t);}

/* ───────── 5) 날씨 상태 ───────── */
const WX={rain:false,heavy:false,snap:false,k:0,snowK:0,flash:0,nextFlash:6};
addEventListener("gwanak:weather",e=>{const d=e.detail||{};WX.rain=!!d.rain;WX.heavy=!!d.heavy;});
function season(){const s=document.body&&document.body.dataset.season;if(s)return s;try{if(window.ASSETS&&ASSETS.season&&ASSETS.season.cur)return ASSETS.season.cur;}catch(e){}return "spring";}
const calm=()=>!!(window.__uiPrefs&&__uiPrefs.calm);

/* ───────── 6) 후처리 (높음: SSAO + Karis 항-플리커 + 3단 Dual-Kawase 블룸 + HDR-안전 CAS + gwTone) ───────── */
const PP={rt:null,b1:null,b2:null,b3:null,b4:null,w:0,h:0,ok:null};
const FSQ=(()=>{const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));g.setAttribute("uv",new T.BufferAttribute(new Float32Array([0,0,2,0,0,2]),2));return g;})();
const QV="varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}";
const mkPass=(fs,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:QV,fragmentShader:fs,depthTest:false,depthWrite:false,toneMapped:false});
// Karis 가중 다운샘플로 반짝임(firefly)을 억제하면서 1/4 해상도로 밝은 영역 추출
const M_BRIGHT=mkPass(`uniform sampler2D tSrc;uniform vec2 uTx;uniform float uThr,uExp;varying vec2 vUv;
  vec3 br(vec3 c){c*=uExp;float l=dot(c,vec3(0.2126,0.7152,0.0722));float rq=clamp(l-uThr+0.35,0.0,0.7);rq=rq*rq/(2.8+0.0001);return min(c*(max(rq,l-uThr)/max(l,0.0001)),vec3(12.0));}
  float kw(vec3 c){return 1.0/(1.0+dot(c,vec3(0.2126,0.7152,0.0722)));}
  void main(){vec3 a=br(texture2D(tSrc,vUv+uTx*vec2(-1,-1)).rgb),b=br(texture2D(tSrc,vUv+uTx*vec2(1,-1)).rgb),c=br(texture2D(tSrc,vUv+uTx*vec2(-1,1)).rgb),d=br(texture2D(tSrc,vUv+uTx*vec2(1,1)).rgb);
  float wa=kw(a),wb=kw(b),wc=kw(c),wd=kw(d);gl_FragColor=vec4((a*wa+b*wb+c*wc+d*wd)/max(wa+wb+wc+wd,0.0001),1.0);}`,{tSrc:{value:null},uTx:{value:new T.Vector2()},uThr:{value:1},uExp:{value:1}});
// Dual-Kawase 다운샘플 (5탭) + 텐트 업샘플 (8탭): 가우시안보다 적은 샘플로 더 넓고 부드러운 빛 번짐
const M_KDOWN=mkPass(`uniform sampler2D tSrc;uniform vec2 uTx;varying vec2 vUv;
  void main(){vec3 c=texture2D(tSrc,vUv).rgb*4.0;
  c+=texture2D(tSrc,vUv+uTx*vec2(-1.0,-1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(1.0,-1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(-1.0,1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(1.0,1.0)).rgb;
  gl_FragColor=vec4(c*0.125,1.0);}`,{tSrc:{value:null},uTx:{value:new T.Vector2()}});
const M_KUP=mkPass(`uniform sampler2D tSrc,tAdd;uniform vec2 uTx;uniform float uMix;varying vec2 vUv;
  void main(){vec3 c=(texture2D(tSrc,vUv+vec2(-uTx.x*2.0,0.0)).rgb+texture2D(tSrc,vUv+vec2(uTx.x*2.0,0.0)).rgb+texture2D(tSrc,vUv+vec2(0.0,-uTx.y*2.0)).rgb+texture2D(tSrc,vUv+vec2(0.0,uTx.y*2.0)).rgb)*0.0833333;
  c+=(texture2D(tSrc,vUv+vec2(-uTx.x,-uTx.y)).rgb+texture2D(tSrc,vUv+vec2(uTx.x,-uTx.y)).rgb+texture2D(tSrc,vUv+vec2(-uTx.x,uTx.y)).rgb+texture2D(tSrc,vUv+vec2(uTx.x,uTx.y)).rgb)*0.1666667;
  gl_FragColor=vec4(mix(c,c+texture2D(tAdd,vUv).rgb,uMix),1.0);}`,{tSrc:{value:null},tAdd:{value:null},uTx:{value:new T.Vector2()},uMix:{value:0.55}});
const M_COMP=mkPass(`uniform sampler2D tScene,tB1,tB2,tAO;uniform vec2 uTx,uSunUV;uniform float uAO,uExp,uBloom,uVig,uSat,uCon,uFlash,uShaft;uniform vec3 uShTint,uHiTint;
  varying vec2 vUv;
  // 톤 곡선은 낮음, 보통과 같은 gwTone 하나
  ${GW_TONE}  vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1.0/2.4))-0.055,step(vec3(0.0031308),c));}
  void main(){
    vec3 c=texture2D(tScene,vUv).rgb;
    // HDR-안전 5탭 대비 적응형 샤프닝(CAS, 밝은 외벽에서도 링잉 없이 윤곽 또렷하게)
    vec3 n=texture2D(tScene,vUv+vec2(0.0,uTx.y)).rgb,s_=texture2D(tScene,vUv-vec2(0.0,uTx.y)).rgb;
    vec3 e=texture2D(tScene,vUv+vec2(uTx.x,0.0)).rgb,w=texture2D(tScene,vUv-vec2(uTx.x,0.0)).rgb;
    vec3 mn=min(c,min(min(n,s_),min(e,w))),mx=max(c,max(max(n,s_),max(e,w)));
    vec3 avg=(n+s_+e+w)*0.25;float lm=dot(mn,vec3(0.2126,0.7152,0.0722)),lx=dot(mx,vec3(0.2126,0.7152,0.0722));
    float lmn=lm/(1.0+lm),lmx=lx/(1.0+lx);float amp=clamp(min(lmn,1.0-lmx)/max(lmx,0.001),0.0,1.0);
    c=clamp(c+(c-avg)*(0.22*sqrt(amp)),mn,mx);
    // 주변광 가림(SSAO): 그늘에는 그대로, 햇빛 받은 밝은 면에는 40%만(직사광은 가려지지 않는다)
    if(uAO>0.0){float ao=mix(1.0,texture2D(tAO,vUv).r,uAO);c*=mix(ao,1.0,0.6*smoothstep(0.30,1.1,dot(c,vec3(0.2126,0.7152,0.0722))*uExp));}
    vec3 b=texture2D(tB1,vUv).rgb*0.58+texture2D(tB2,vUv).rgb*0.42;c+=b*uBloom;
    if(uShaft>0.005){vec2 sd=(uSunUV-vUv)*0.115;vec3 sh=vec3(0.0);float sw=1.0;vec2 su=vUv;
      for(int i=0;i<6;i++){su+=sd;sh+=texture2D(tB1,clamp(su,0.002,0.998)).rgb*sw;sw*=0.78;}
      float rD=length((vUv-uSunUV)*vec2(1.77,1.0));c+=sh*uShaft*0.11*smoothstep(1.35,0.05,rD);}
    c*=1.0+uFlash;
    c=gwTone(c*uExp);float l=dot(c,vec3(0.2126,0.7152,0.0722));c=mix(vec3(l),c,uSat);c*=mix(uShTint,uHiTint,smoothstep(0.04,0.55,l));
    c=srgb(clamp(c,0.0,1.0));c=clamp((c-0.5)*uCon+0.5,0.0,1.0);vec2 q=vUv-0.5;c*=1.0-uVig*dot(q,q)*2.0;
    c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-0.5)/255.0;gl_FragColor=vec4(c,1.0);}`,
  {tScene:{value:null},tB1:{value:null},tB2:{value:null},tAO:{value:null},uAO:{value:0},uTx:{value:new T.Vector2(1/1280,1/720)},uSunUV:{value:new T.Vector2(0.5,0.5)},uExp:{value:1},uBloom:{value:0.2},uVig:{value:0.08},uSat:{value:1},uCon:{value:1},uFlash:{value:0},uShaft:{value:0},uShTint:{value:new T.Color(1,1,1)},uHiTint:{value:new T.Color(1,1,1)}});
/* SSAO(높음만): 장면 렌더타깃의 깊이를 그대로 읽어 반 해상도에서 12점을 재고, 깊이를 보는 4x4 상자로 한 번 흐린다. 장면을 다시 그리지 않으므로 그리기 호출은 +2.
   벽과 땅이 만나는 곳, 창틀, 계단, 나무 밑동에 접지 그늘이 생긴다. 90m 부터 옅어져 180m 에서 사라진다. 보통, 낮음은 aoBuild 의 접지 띠가 대신한다. ?ssao=0 끄기 */
const SSAO=QS.get("ssao")!=="0";
const M_AO=mkPass(`uniform sampler2D tDepth;uniform vec2 uTx,uProj,uNF;varying vec2 vUv;
  float vz(vec2 uv){return uNF.x*uNF.y/(uNF.y-texture2D(tDepth,uv).x*(uNF.y-uNF.x));}
  vec3 vp(vec2 uv){float z=vz(uv);return vec3((uv*2.0-1.0)*uProj*z,-z);}
  void main(){
    vec3 p=vp(vUv);float z=-p.z;
    if(z>180.0){gl_FragColor=vec4(1.0,1.0,1.0,1.0);return;}
    vec3 l=p-vp(vUv-vec2(uTx.x,0.0)),r=vp(vUv+vec2(uTx.x,0.0))-p,d=p-vp(vUv-vec2(0.0,uTx.y)),u=vp(vUv+vec2(0.0,uTx.y))-p;
    vec3 dx=abs(l.z)<abs(r.z)?l:r,dy=abs(d.z)<abs(u.z)?d:u;
    vec3 n=normalize(cross(dx,dy));
    float R=1.6,R2=R*R;vec2 rs=min(vec2(R/z)/(2.0*uProj),vec2(0.14));
    vec2 px=mod(floor(gl_FragCoord.xy),4.0);float rot=(px.x*4.0+px.y+mod(px.x+px.y,2.0)*0.5)*0.3926991;
    float occ=0.0;
    for(int i=0;i<12;i++){
      float a=(float(i)+0.5)/12.0,t=float(i)*2.3999632+rot;
      vec3 v=vp(vUv+vec2(cos(t),sin(t))*rs*(0.06+0.94*a*a))-p;
      float vv=dot(v,v),f=max(1.0-vv/R2,0.0);
      occ+=f*f*max((dot(v,n)-0.012-0.0022*z)/(sqrt(vv)+0.02),0.0);
    }
    // 잎이 겹친 수관은 어디나 가려진 것으로 잡혀 나무 밑이 검게 죽으므로 0.5 아래로는 내리지 않는다
    float ao=clamp(1.0-occ*0.24,0.5,1.0);
    ao=mix(ao,1.0,smoothstep(90.0,180.0,z));
    gl_FragColor=vec4(vec3(ao),1.0);
  }`,{tDepth:{value:null},uTx:{value:new T.Vector2()},uProj:{value:new T.Vector2(1,1)},uNF:{value:new T.Vector2(.5,4000)}});
const M_AOB=mkPass(`uniform sampler2D tSrc,tDepth;uniform vec2 uTx,uNF;varying vec2 vUv;
  float vz(vec2 uv){return uNF.x*uNF.y/(uNF.y-texture2D(tDepth,uv).x*(uNF.y-uNF.x));}
  void main(){float z=vz(vUv),s=0.0,w=0.0;
    if(z>180.0){gl_FragColor=vec4(1.0);return;}
    for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 uv=vUv+(vec2(float(x),float(y))-1.5)*uTx;
      float k=max(1.0-abs(vz(uv)-z)/(0.12+0.02*z),0.001);s+=texture2D(tSrc,uv).r*k;w+=k;}
    gl_FragColor=vec4(vec3(s/w),1.0);}`,{tSrc:{value:null},tDepth:{value:null},uTx:{value:new T.Vector2()},uNF:{value:new T.Vector2(.5,4000)}});
const QS_=new T.Scene(),QM=new T.Mesh(FSQ,M_KDOWN),QC=new T.OrthographicCamera(-1,1,1,-1,0,1);QM.frustumCulled=false;QS_.add(QM);
function postSupported(){if(PP.ok!==null)return PP.ok;const c=R.capabilities;PP.ok=!!(c.isWebGL2&&(R.extensions.has("EXT_color_buffer_float")||R.extensions.has("EXT_color_buffer_half_float")));return PP.ok;}
const _rtSz=new T.Vector2();
function ensureRT(){const v=R.getDrawingBufferSize(_rtSz);const w=Math.max(2,v.x|0),h=Math.max(2,v.y|0);if(PP.rt&&PP.w===w&&PP.h===h)return;
  for(const k of ["rt","b1","b2","b3","b4","ao","aob"])if(PP[k])PP[k].dispose();
  const o={type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false};
  PP.rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:w*h>1440000?2:4});
  if(SSAO){PP.rt.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);
    const ow=Math.max(2,w>>1),oh=Math.max(2,h>>1),q={depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
    PP.ao=new T.WebGLRenderTarget(ow,oh,q);PP.aob=new T.WebGLRenderTarget(ow,oh,q);}
  const w4=Math.max(2,w>>2),h4=Math.max(2,h>>2),w8=Math.max(2,w>>3),h8=Math.max(2,h>>3),w16=Math.max(2,w>>4),h16=Math.max(2,h>>4);
  PP.b1=new T.WebGLRenderTarget(w4,h4,o);PP.b2=new T.WebGLRenderTarget(w8,h8,o);PP.b3=new T.WebGLRenderTarget(w16,h16,o);PP.b4=new T.WebGLRenderTarget(w8,h8,o);PP.w=w;PP.h=h;}
function pass(mat,target){QM.material=mat;R.setRenderTarget(target);PREV(QS_,QC);}
// 처음 보이는 물체는 준비되는 대로 나눠 들인다(draw-gate.js)
function gated(draw,scene,cam,target){const D=window.DrawGate;if(!D||D.off)return draw.call(R,scene,cam);D.begin(R,scene,cam);try{return draw.call(R,scene,cam);}finally{D.end(target);}}
function renderPost(scene,cam,prepareNearby){ensureRT();const ac=R.autoClear;
  R.setRenderTarget(PP.rt);prepareNearby();gated(PREV,scene,cam,PP.rt);
  const ao=!!PP.ao&&!(G.P&&G.P.inside);
  if(ao){const A=M_AO.uniforms,B=M_AOB.uniforms,e=cam.projectionMatrix.elements;
    A.tDepth.value=B.tDepth.value=PP.rt.depthTexture;A.uTx.value.set(1/PP.w,1/PP.h);A.uProj.value.set(1/e[0],1/e[5]);A.uNF.value.set(cam.near,cam.far);B.uNF.value.copy(A.uNF.value);
    pass(M_AO,PP.ao);B.tSrc.value=PP.ao.texture;B.uTx.value.set(1/PP.ao.width,1/PP.ao.height);pass(M_AOB,PP.aob);
    M_COMP.uniforms.tAO.value=PP.aob.texture;}
  M_COMP.uniforms.uAO.value=ao?1:0;
  const U=M_BRIGHT.uniforms;U.tSrc.value=PP.rt.texture;U.uTx.value.set(1/PP.w,1/PP.h);U.uExp.value=M_COMP.uniforms.uExp.value;U.uThr.value=lerp(1.75,1.05,API._sky?.night??0);pass(M_BRIGHT,PP.b1);
  const D=M_KDOWN.uniforms;D.tSrc.value=PP.b1.texture;D.uTx.value.set(1/PP.b1.width,1/PP.b1.height);pass(M_KDOWN,PP.b2);
  D.tSrc.value=PP.b2.texture;D.uTx.value.set(1/PP.b2.width,1/PP.b2.height);pass(M_KDOWN,PP.b3);
  const K=M_KUP.uniforms;K.tSrc.value=PP.b3.texture;K.tAdd.value=PP.b2.texture;K.uTx.value.set(1/PP.b3.width,1/PP.b3.height);K.uMix.value=0.55;pass(M_KUP,PP.b4);
  const C=M_COMP.uniforms;C.tScene.value=PP.rt.texture;C.tB1.value=PP.b1.texture;C.tB2.value=PP.b4.texture;C.uTx.value.set(1/PP.w,1/PP.h);pass(M_COMP,null);R.autoClear=ac;}

/* ───────── 7) 나무 바람, 모양 다양화 (onBeforeCompile 로 덧씌움, assets/details/index 의 나무 코드는 그대로) ───────── */
const WIND={gwTime:{value:0},gwWind:{value:new T.Vector4(0.8,0.6,0.35,0)}};API.wind=WIND;
const TREE_INJ=`#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 gwIP = instanceMatrix[3].xyz; float gwH1 = fract( sin( dot( gwIP.xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); float gwH2 = fract( gwH1 * 17.13 + 0.31 );
  float gwY = max( transformed.y, 0.0 );
  float gwCrown = smoothstep( 1.5, 4.5, gwY );
  transformed.xz *= 1.0 + ( gwH2 - 0.5 ) * 0.45 * gwCrown;
  transformed.y *= 0.9 + gwH1 * 0.22;
  if ( gwCrown > 0.01 ) {
    vec3 gwB = sin( transformed.xyz * 2.5 + vec3( gwH1 * 6.28, gwH2 * 6.28, gwH1 * 11.3 ) );
    vec3 gwRad = transformed - vec3( 0.0, 4.0, 0.0 );
    float gwRl = max( length( gwRad ), 0.001 );
    transformed += ( gwRad / gwRl ) * ( gwB.x * 0.36 + gwB.y * 0.34 + gwB.z * 0.30 ) * 0.26 * gwCrown;
  }
  vec2 gwLean = vec2( gwH2 - 0.5, gwH1 - 0.5 ) * 0.07;
  mat3 gwM = mat3( instanceMatrix ); float gwS2 = max( dot( gwM[0], gwM[0] ), 0.0001 );
  vec3 gwWW = vec3( gwWind.x, 0.0, gwWind.y );
  vec3 gwWL = vec3( dot( gwM[0], gwWW ), dot( gwM[1], gwWW ), dot( gwM[2], gwWW ) ) / gwS2;
  float gwPh = gwTime * 1.3 + gwIP.x * 0.045 + gwIP.z * 0.037;
  float gwSw = ( 0.55 + 0.45 * sin( gwPh * 0.37 ) ) * ( sin( gwPh ) * 0.7 + sin( gwPh * 2.7 + gwH1 * 6.0 ) * 0.3 ) + gwWind.w;
  float gwK = gwY * gwY * 0.0045 * gwWind.z;
  transformed.xz += gwLean * gwY + gwWL.xz * gwSw * gwK + vec2( sin( gwPh * 3.1 + gwY ), cos( gwPh * 2.9 + gwY ) ) * gwK * 0.18 * gwCrown; }
#endif`;
function patchTreeMat(m){if(!m||m.userData.gwTree)return;m.userData.gwTree=1;const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);sh.uniforms.gwTime=WIND.gwTime;sh.uniforms.gwWind=WIND.gwWind;
    sh.vertexShader="uniform float gwTime;\nuniform vec4 gwWind;\n"+sh.vertexShader.replace("#include <begin_vertex>",TREE_INJ);};
  const pk=m.customProgramCacheKey;m.customProgramCacheKey=function(){return (pk?pk.call(this):"")+"|woodland-wind";};m.needsUpdate=true;}
const TREE_DEPTH=new WeakMap();
function treeDepth(mat){let depth=TREE_DEPTH.get(mat);if(!depth){
  depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest,side:mat.side});
  patchTreeMat(depth);TREE_DEPTH.set(mat,depth);}return depth;}
const TREES={meshes:[],geo:""};
function findTrees(){const trees=G.campusTrees;return trees?[trees.pine,trees.broad]:[];}
function treeTick(){const t=findTrees();const key=t.map(m=>m.geometry.uuid+m.material.uuid).join();if(key===TREES.geo)return;TREES.geo=key;TREES.meshes=t;
  for(const m of t){patchTreeMat(m.material);m.customDepthMaterial=treeDepth(m.material);m.receiveShadow=P.treeRecv;}}

/* ───────── 8) 근거리 풀 (높음): 잔디, 공원 면 위, 카메라 주변 칸마다 결정적으로 배치 ───────── */
const GR={mesh:null,mask:null,cell:"",n:0,cap:0,last:0,season:""};
function grassMask(){const D=G.D,bd=D.bounds||[-1150,-1110,975,1830];const RM=1024,k=RM/(bd[2]-bd[0]),H=Math.round((bd[3]-bd[1])*k);
  const c=document.createElement("canvas");c.width=RM;c.height=H;const g=c.getContext("2d",{willReadFrequently:true});const X=x=>(x-bd[0])*k,Z=z=>(z-bd[1])*k;
  const poly=p=>{g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fill();};
  g.fillStyle="#808080";for(const a of D.a)if(/^(wood|forest|scrub|shrubbery)$/.test(a.t))poly(a.p);
  g.fillStyle="#b8b8b8";for(const a of D.a)if(a.t==="meadow")poly(a.p);
  g.fillStyle="#fff";for(const a of D.a)if(/^(grass|garden|village_green)$/.test(a.t))poly(a.p);
  g.fillStyle="#000";for(const a of D.a)if(/^(parking|parking_space|pitch|water|swimming_pool|construction|sand|track)$/.test(a.t))poly(a.p);
  for(const b of D.b)poly(b.p);
  const RW={trunk:12,trunk_link:8,primary:11,primary_link:7,secondary:10,secondary_link:7,tertiary:9,residential:7,living_street:6,unclassified:6,service:5,pedestrian:5,footway:2.6,path:2.2,track:3,cycleway:2.4,steps:3,construction:4};
  g.strokeStyle="#000";g.lineCap="round";for(const [i,r] of D.r.entries()){if(r.tu)continue;g.lineWidth=((window.CampusWalkways?.width(r,i)||RW[r.t]||3)+1.2)*k;g.beginPath();(r.displayPath||r.p).forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.stroke();}
  // 풀의 밀도는 빨간 채널만 쓴다. 전체 RGBA 사본을 남기지 않는다.
  const data=new Uint8Array(RM*H);
  try{for(let y=0;y<H;y+=256){
    const p=g.getImageData(0,y,RM,Math.min(256,H-y)).data;
    for(let i=0,j=y*RM;i<p.length;i+=4)data[j++]=p[i];
  }}finally{c.width=c.height=0;}
  return (x,z)=>{const i=Math.floor(Z(z)),j=Math.floor(X(x));if(i<0||j<0||i>=H||j>=RM)return 0;return data[i*RM+j]/255;};}
function grassGeo(){const pos=[],col=[],nrm=[];const base=new T.Color("#667048"),tip=new T.Color("#a0ad74");let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  for(let i=0;i<9;i++){const a=r()*Math.PI*2,rad=r()*0.32,h=0.16+r()*0.21,w=0.012+r()*0.013,lean=(r()-0.5)*0.20;const cx=Math.cos(a)*rad,cz=Math.sin(a)*rad,ra=r()*Math.PI;const dx=Math.cos(ra)*w,dz=Math.sin(ra)*w;
    pos.push(cx-dx,0,cz-dz, cx+dx,0,cz+dz, cx+Math.cos(a)*lean,h,cz+Math.sin(a)*lean);for(let j=0;j<3;j++){nrm.push(0,1,0);}const b=base,t=tip;col.push(b.r,b.g,b.b,b.r,b.g,b.b,t.r,t.g,t.b);}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("normal",new T.Float32BufferAttribute(nrm,3));g.setAttribute("color",new T.Float32BufferAttribute(col,3));return g;}
const GRASS_INJ=`#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 gwIP = instanceMatrix[3].xyz; float gwPh = gwTime * 2.1 + gwIP.x * 0.21 + gwIP.z * 0.17;
  float gwK = transformed.y * transformed.y * ( 0.9 + 0.6 * gwWind.z );
  transformed.x += ( sin( gwPh ) * 0.6 + sin( gwPh * 2.3 ) * 0.3 + gwWind.x * 0.8 ) * gwK * 0.5;
  transformed.z += ( cos( gwPh * 1.1 ) * 0.5 + gwWind.y * 0.8 ) * gwK * 0.5; }
#endif`;
function grassInit(){if(GR.mesh||!G.D)return;try{GR.mask=grassMask();}catch(e){console.warn("[render] grass mask",e);GR.mask=()=>0;}
  GR.cap=MOBILE?2400:7200;const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=sh=>{sh.uniforms.gwTime=WIND.gwTime;sh.uniforms.gwWind=WIND.gwWind;sh.vertexShader="uniform float gwTime;\nuniform vec4 gwWind;\n"+sh.vertexShader.replace("#include <begin_vertex>",GRASS_INJ);};
  m.customProgramCacheKey=()=>"gwGrass";
  GR.mesh=new T.InstancedMesh(grassGeo(),m,GR.cap);GR.mesh.count=0;GR.mesh.receiveShadow=true;GR.mesh.castShadow=false;GR.mesh.frustumCulled=false;GR.mesh.userData.gwGrass=1;
  GR.mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(GR.cap*3),3);G.scene.add(GR.mesh);}
const SEA_GRASS={spring:["#e6f2cf",0.12],summer:["#d6ecc0",0.1],autumn:["#efe0b0",0.16],winter:["#d8cfae",0.12]};
const _go3=new T.Object3D(),_gcol=new T.Color(),_gtint=new T.Color();
function grassTick(force){if(!P.grass){if(GR.mesh)GR.mesh.visible=false;return;}grassInit();if(!GR.mesh)return;GR.mesh.visible=true;
  // 도로 마스크(roads.js): 차도, 인도, 횡단보도, 주차장과 둘레 0.5m 에는 풀을 두지 않는다. 높이는 실제 땅 메시(groundHeight)
  const RD=window.Roads,rdy=!!(RD&&RD.ready&&!RD.error&&RD.blocked),blk=rdy?RD.blocked:null,gy=rdy&&RD.groundHeight?RD.groundHeight:null;
  const p=G.P,cs=6,cx=Math.floor(p.x/cs),cz=Math.floor(p.z/cs),sea=season();const key=cx+","+cz+","+sea+","+rdy;if(key===GR.cell&&!force)return;GR.cell=key;
  const RAD=MOBILE?24:38,RAD2=RAD*RAD,rc=Math.ceil(RAD/cs),PER=MOBILE?10:18;const o3=_go3,col=_gcol,tint=_gtint.set(SEA_GRASS[sea]?SEA_GRASS[sea][0]:"#ffffff");let n=0;
  for(let gx=cx-rc;gx<=cx+rc&&n<GR.cap;gx++)for(let gz=cz-rc;gz<=cz+rc&&n<GR.cap;gz++){let s=((gx*73856093)^(gz*19349663))>>>0;const r=()=>{s=(s*1103515245+12345)>>>0;return (s>>>8)/16777216;};
    for(let i=0;i<PER&&n<GR.cap;i++){const x=(gx+r())*cs,z=(gz+r())*cs,a=r(),hs=r(),cr=r();const dx=x-p.x,dz=z-p.z,d2=dx*dx+dz*dz;if(d2>RAD2)continue;const m=GR.mask(x,z);if(m<0.3||a>m)continue;if(blk&&blk(x,z,0.5))continue;
      const d=Math.sqrt(d2);const fade=sstep(RAD,RAD*0.62,d);const sc=(0.75+hs*0.65)*fade;if(sc<0.08)continue;
      // Mown lawn blades are only a few centimetres tall; meadow and woodland margins grow higher.
      const mown=m>.9,bladeHeight=mown ? .22 : m>.60 ? .85 : .65;
      if(m<.60&&G.D.landCover&&G.D.landCover(x,z)!==10)continue;
      o3.position.set(x,(gy?gy(x,z):G.hAt(x,z))-.012,z);o3.rotation.set(0,a*6.28,0);
      o3.scale.set(sc*(mown ? .6 : 1),sc*bladeHeight,sc*(mown ? .6 : 1));o3.updateMatrix();GR.mesh.setMatrixAt(n,o3.matrix);
      col.setHSL(0.24+cr*0.05,0.52,0.74+cr*0.24).multiply(tint);GR.mesh.setColorAt(n,col);n++;}}
  GR.mesh.count=n;GR.n=n;GR.mesh.instanceMatrix.needsUpdate=true;if(GR.mesh.instanceColor)GR.mesh.instanceColor.needsUpdate=true;}

/* ───────── 9) 눈(겨울 비), 가로등 빛 웅덩이 ───────── */
let SNOW=null;
function dotTex(){const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");const r=g.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(0.5,"rgba(255,255,255,0.7)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,32,32);const t=new T.CanvasTexture(c);return t;}
function snowInit(n){
  if(!SNOW){
    const m=new T.PointsMaterial({color:0xffffff,size:0.22,map:dotTex(),transparent:true,depthWrite:false,opacity:0});
    const pts=new T.Points(new T.BufferGeometry(),m);pts.frustumCulled=false;pts.visible=false;
    G.scene.add(pts);SNOW={pts,ph:new Float32Array(0),n:0};
  }
  const {pts,ph}=SNOW;
  if(n>ph.length){
    const pos=new Float32Array(n*3),phases=new Float32Array(n);
    if(ph.length){pos.set(pts.geometry.attributes.position.array);phases.set(ph);}
    for(let i=ph.length;i<n;i++){pos[i*3]=(Math.random()-.5)*80;pos[i*3+1]=Math.random()*34-4;pos[i*3+2]=(Math.random()-.5)*80;phases[i]=Math.random()*6.28;}
    pts.geometry.dispose();pts.geometry=new T.BufferGeometry();
    pts.geometry.setAttribute("position",new T.BufferAttribute(pos,3));SNOW.ph=phases;
  }
  pts.geometry.setDrawRange(0,n);SNOW.n=n;
}
function snowStep(dt,k,camPos){if(!SNOW)return;const vis=k>0.03;SNOW.pts.visible=vis;if(!vis)return;SNOW.pts.material.opacity=Math.min(1,k*1.2);
  const a=SNOW.pts.geometry.attributes.position,arr=a.array,ph=SNOW.ph,t=WIND.gwTime.value,wx=WIND.gwWind.value.x,wz=WIND.gwWind.value.y;
  for(let i=0,j=0;j<SNOW.n;i+=3,j++){arr[i+1]-=dt*(1.1+0.5*Math.sin(ph[j]));arr[i]+=dt*(Math.sin(t*0.9+ph[j])*0.6+wx*0.8);arr[i+2]+=dt*(Math.cos(t*0.7+ph[j])*0.5+wz*0.8);
    if(arr[i+1]<-4){arr[i+1]=28+Math.random()*3;arr[i]=(Math.random()-.5)*80;arr[i+2]=(Math.random()-.5)*80;}
    if(arr[i]>40)arr[i]-=80;else if(arr[i]<-40)arr[i]+=80;if(arr[i+2]>40)arr[i+2]-=80;else if(arr[i+2]<-40)arr[i+2]+=80;}
  a.needsUpdate=true;SNOW.pts.position.set(camPos.x,G.hAt(camPos.x,camPos.z),camPos.z);}
const POOL={mesh:null,halo:null,done:false,lastCheck:0};
function poolInit(){if(POOL.done)return;const A=window.ASSETS;const glow=A&&A.lampGlowMesh&&A.lampGlowMesh.count>0?A.lampGlowMesh:null;
  if(!glow)return;
  POOL.done=true;
  if(A&&A.lampGlow)A.lampGlow.color.setHex(0xfff4da);
  const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,"rgba(255,238,204,0.72)");r.addColorStop(0.35,"rgba(255,212,148,0.24)");r.addColorStop(0.7,"rgba(255,190,115,0.05)");r.addColorStop(1,"rgba(255,180,100,0)");g.fillStyle=r;g.fillRect(0,0,64,64);
  const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xffca82,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
  mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace("#include <fog_fragment>","#ifdef USE_FOG\n gl_FragColor.a *= 1.0 - smoothstep( 65.0, 185.0, vFogDepth );\n#endif");};
  mat.customProgramCacheKey=()=>"gwPoolFade";
  const n=glow.count,im=new T.InstancedMesh(geo,mat,n),M=new T.Matrix4(),v=new T.Vector3(),o3=new T.Object3D();
  const hPos=new Float32Array(n*3);
  const RS=window.Roads&&Roads.surfaceH;for(let i=0;i<n;i++){glow.getMatrixAt(i,M);v.setFromMatrixPosition(M);
    hPos[i*3]=v.x;hPos[i*3+1]=v.y-0.06;hPos[i*3+2]=v.z;
    const y=RS?Roads.surfaceH(v.x,v.z):G.hAt(v.x,v.z);const sx=G.hAt(v.x+1,v.z)-G.hAt(v.x-1,v.z),sz=G.hAt(v.x,v.z+1)-G.hAt(v.x,v.z-1);
    o3.position.set(v.x,y+0.05,v.z);o3.rotation.set(Math.atan2(sz,2),0,-Math.atan2(sx,2));o3.scale.set(8.0,1,8.0);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);}
  im.renderOrder=2;im.frustumCulled=false;im.visible=false;G.scene.add(im);POOL.mesh=im;
  // 가로등 머리 부드러운 대기 글로우 헤일로(Points 1회 호출, 가우시안 감쇠)
  const hg=new T.BufferGeometry();hg.setAttribute("position",new T.BufferAttribute(hPos,3));
  const hm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{uLit:{value:0},uScale:{value:innerHeight*0.9}},
    vertexShader:`uniform float uScale;varying float vDist;void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vDist=-mv.z;gl_Position=projectionMatrix*mv;gl_PointSize=clamp(uScale*1.55/max(2.0,vDist),3.0,34.0)*smoothstep(420.0,180.0,vDist);}`,
    fragmentShader:`uniform float uLit;varying float vDist;void main(){vec2 p=gl_PointCoord-0.5;float d2=dot(p,p);if(d2>0.25)discard;float edge=smoothstep(0.25,0.04,d2);float core=exp(-d2*34.0)*0.85;float halo=exp(-d2*11.0)*0.30;vec3 col=mix(vec3(1.0,0.78,0.48),vec3(1.0,0.96,0.88),clamp(core*1.4,0.0,1.0));float fade=smoothstep(420.0,160.0,vDist);gl_FragColor=vec4(col,(core+halo)*edge*uLit*fade*0.62);}`});
  const hp=new T.Points(hg,hm);hp.frustumCulled=false;hp.renderOrder=4;hp.visible=false;G.scene.add(hp);POOL.halo=hp;}

/* 입자(tour.js 계절 꽃잎, 눈, 이 모듈의 눈): 카메라 바로 앞 점은 줄이고 화면 크기 상한 → 하늘에 큰 동그라미가 뜨지 않게 */
const PT_INJ="#include <logdepthbuf_vertex>\n\tgl_PointSize *= smoothstep( 3.0, 14.0, - mvPosition.z ); gl_PointSize = min( gl_PointSize, 7.0 );";
function patchPoints(m){if(!m||m.userData.gwPts)return;m.userData.gwPts=1;const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);sh.vertexShader=sh.vertexShader.replace("#include <logdepthbuf_vertex>",PT_INJ);};
  const pk=m.customProgramCacheKey;m.customProgramCacheKey=function(){return (pk?pk.call(this):"")+"|gwPts";};m.needsUpdate=true;}
function pointsTick(){for(const o of G.scene.children)if(o.isPoints&&!o.frustumCulled&&o.material&&o.material.isPointsMaterial&&o.material.sizeAttenuation&&o.material.blending===T.NormalBlending){patchPoints(o.material);
  // 계절 입자(tour.js): 실제 꽃잎, 낙엽은 몇 cm 이고 드물다. 40cm 점 수백 개가 먼지 얼룩처럼 보이던 것을 크기 1/4, 수 1/8 로
  const cfg=o.userData.cfg;if(cfg&&!cfg.night&&!o.userData.gwRare){o.userData.gwRare=1;o.material.size=cfg.size*.25;o.geometry.setDrawRange(0,Math.ceil(cfg.n/8));}
  // 조명을 받지 않는 점이라 밤에 하얗게 떠 보인다. 하늘 밝기에 맞춰 어둡게
  if(cfg&&!cfg.night||SNOW&&o===SNOW.pts){const base=o.userData.gwCol||(o.userData.gwCol=o.material.color.clone());o.material.color.copy(base).multiplyScalar(.14+.86*(API._sky?.day??1));}}}

/* High quality bakes nearby campus silhouettes and the surveyed mountain skyline
   into the existing sky cube. The main scene and its materials are never rendered
   for reflection. The proxy is one draw per cube face and is reused between bakes. */
const ENV={pm:null,rt:null,scene:null,cube:null,cam:null,size:0,key:"",t:0,n:0,local:null,anchor:null,ridge:null,job:null};
addEventListener("gwanak:galleryview",()=>{if(window.FieldLink?.view){ENV.t=-Infinity;ENV.anchor=null;ENV.key="";ENV.job=null;}});
// The engineering and south facade atlases encode panes with low roughness and
// intermediate metalness. Preserve the front-surface dielectric reflection of
// the outer sheet even when the tinted backing is almost black.
const paneCoating={value:0};
function prepareProbeGlazing(m){
  const compile=m.onBeforeCompile,cache=m.customProgramCacheKey;
  m.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);shader.uniforms.gwPaneCoating=paneCoating;
    shader.fragmentShader="uniform float gwPaneCoating;\n"+shader.fragmentShader.replace("#include <lights_physical_fragment>",`#include <lights_physical_fragment>
    if(gwPaneCoating>.5){
      float paneCoverage=(1.-smoothstep(.18,.32,roughnessFactor))*smoothstep(.22,.39,metalnessFactor)*(1.-smoothstep(.65,.86,metalnessFactor));
      float paneReflection=.075*paneCoverage;
      material.specularColor=mix(material.specularColor,vec3(1.),paneReflection);
      material.roughness=mix(material.roughness,max(.06,material.roughness*.68),min(1.,paneReflection*12.));
      material.diffuseColor*=1.-paneReflection;
    }`);
  };
  m.customProgramCacheKey=function(){return cache.call(this)+"|campus-pane-v2";};
}
const probeColors={brick:0xa78577,concrete:0xbcb9a9,glass:0x72939c,dorm:0xae927b,stone:0xc3bbaa,dark:0x747b7c};
function reflectionProxy(x,y,z,ridge){
  const vertices=[],colors=[],normals=[],indices=[];
  function panel(points,color,n){
    const i=vertices.length/3;
    for(const p of points){vertices.push(...p);colors.push(color.r,color.g,color.b);normals.push(...n);}
    const [a,b,c]=points,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const front=(uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]>=0;
    if(front){indices.push(i,i+1,i+2);if(points.length===4)indices.push(i,i+2,i+3);}
    else{indices.push(i,i+2,i+1);if(points.length===4)indices.push(i,i+3,i+2);}
  }
  // Profile angles from the campus height grid and a decimation of the existing
  // Copernicus mesh. Keep two ranges so the nearer foothills occlude the far ridge.
  const bins=144,tau=2*Math.PI,far=new Float32Array(bins).fill(-.12),near=new Float32Array(bins).fill(-.28);
  for(let i=0;i<bins;i++){
    const a=i*tau/bins,s=Math.sin(a),c=Math.cos(a);
    for(let d=42;d<2600;d=d*1.19+5){
      const wx=x+s*d,wz=z+c*d,b=G.D.bounds;if(wx<b[0]||wz<b[1]||wx>b[2]||wz>b[3])break;
      const line=d<500?near:far;line[i]=Math.max(line[i],(G.hAt(wx,wz)-y)/d);
    }
  }
  if(ridge){
    const p=ridge.geometry.getAttribute("position").array;
    for(let i=0;i<p.length;i+=24){
      const dx=p[i]-x,dz=p[i+2]-z,d=Math.hypot(dx,dz);if(d<45)continue;
      const j=(Math.round(Math.atan2(dx,dz)*bins/tau)+bins)%bins,profile=d<500?near:far;
      profile[j]=Math.max(profile[j],(p[i+1]-y)/d);
    }
  }
  const ridgeColor=new T.Color();
  for(const [profile,radius,baseColor] of [[far,690,0x758787],[near,465,0x637558]]){
    const point=(j,slope)=>[radius*Math.sin(j*tau/bins),radius*slope,radius*Math.cos(j*tau/bins)];
    const slope=j=>(profile[(j+bins-1)%bins]+profile[j%bins]*2+profile[(j+1)%bins])/4;
    for(let i=0;i<bins;i++){
      const a=slope(i),b=slope(i+1),face=(i+.5)*tau/bins;
      ridgeColor.setHex(baseColor).multiplyScalar(.92+Math.min(.23,Math.max(-.12,(b-a)*4)));
      panel([point(i,-.65),point(i+1,-.65),point(i+1,b),point(i,a)],ridgeColor,[-Math.sin(face)*.56,.83,-Math.cos(face)*.56]);
    }
  }
  const wallColor=new T.Color(),trimColor=new T.Color(),roofColor=new T.Color();
  let count=0;
  for(const b of G.B){
    if(b.collapsed||!b.bb)continue;
    const dx=Math.max(b.bb[0]-x,x-b.bb[2],0),dz=Math.max(b.bb[1]-z,z-b.bb[3],0),distance=Math.hypot(dx,dz);
    // Skip the receiver and very close neighbours. A shared environmental probe
    // has no per-wall parallax and a courtyard wall must not reflect itself.
    if(distance<16||distance>240)continue;
    const poly=b.p,base=b.ground-y,top=b.top-y;if(top<=base+.8)continue;
    const sid=poly.reduce((a,p,i)=>a+p[0]*poly[(i+1)%poly.length][1]-poly[(i+1)%poly.length][0]*p[1],0)>0?1:-1;
    const c=G.D.b[b.i]?.col;
    wallColor.setHex(probeColors[b.style]||0x9da3a1);
    if(typeof c==="string"&&/^#[a-f0-9]{6}$/i.test(c))wallColor.lerp(trimColor.set(c),.60);
    roofColor.copy(wallColor).multiplyScalar(.78);trimColor.copy(wallColor).multiplyScalar(.36);
    const roof=poly.map(p=>[p[0]-x,top,p[1]-z]);
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length,px=roof[i][0],pz=roof[i][2],qx=roof[j][0],qz=roof[j][2],length=Math.hypot(qx-px,qz-pz);
      if(length<.3)continue;
      const nx=sid*(qz-pz)/length,nz=-sid*(qx-px)/length;
      if((px+qx)*nx+(pz+qz)*nz>=0)continue;
      const n=[nx,0,nz];
      panel([[px,base,pz],[qx,base,qz],roof[j],roof[i]],wallColor,n);
      if(distance<130&&length>7){
        const fh=b.h/Math.max(1,b.fl),floors=Math.min(15,b.fl);
        for(let f=0;f<floors&&fh>2;f++){
          const hi=top-(f+.19)*fh,lo=hi-fh*.43;
          const a=[px*.95+qx*.05+nx*.08,pz*.95+qz*.05+nz*.08],d=[qx*.95+px*.05+nx*.08,qz*.95+pz*.05+nz*.08];
          panel([[a[0],lo,a[1]],[d[0],lo,d[1]],[d[0],hi,d[1]],[a[0],hi,a[1]]],trimColor,n);
        }
      }
    }
    // A low roof on a downhill street can be seen from the capture point.
    if(top<0){const ix=T.ShapeUtils.triangulateShape(poly.map(p=>new T.Vector2(p[0],p[1])),[]);for(const tri of ix)panel(tri.map(j=>roof[j]),roofColor,[0,1,0]);}
    count++;
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));geo.setAttribute("normal",new T.Float32BufferAttribute(normals,3));geo.setIndex(indices);geo.computeBoundingSphere();
  if(ENV.local){ENV.local.geometry.dispose();ENV.local.geometry=geo;}else{
    ENV.local=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,fog:false,toneMapped:false}));
    ENV.local.name="campus-reflection-silhouettes";ENV.scene.add(ENV.local);
    ENV.ambient=new T.AmbientLight(0xffffff);ENV.sun=new T.DirectionalLight(0xffffff);
    ENV.scene.add(ENV.ambient,ENV.sun);
  }
  ENV.anchor=[x,z];ENV.ridge=ridge;ENV.local.userData.buildings=count;
}
let BOOT_AT=0;
function envFinish(size){
  const old=ENV.rt;
  // r160 can rebake into the current PMREM atlas. Keep its identity for world
  // materials as sunlight changes and replace it only when the dimensions change.
  ENV.rt=ENV.pm.fromCubemap(ENV.cube.texture,old?.height===size*4?old:null);
  G.scene.environment=ENV.rt.texture;RENDER.envMap=ENV.rt.texture;if(old&&old!==ENV.rt)old.dispose();ENV.n++;
  try{dispatchEvent(new CustomEvent("gwanak:env",{detail:{envMap:ENV.rt.texture}}));}catch(e){}
}
function envTick(now,deg,k){
  if(!R||!SKY)return;
  if(ENV.job&&!window.FieldLink?.view){
    if(!ENV.cube||!ENV.cam||!ENV.pm||!ENV.scene){ENV.job=null;return;}
    try{
      if(ENV.job.f<6){
        const h=R.getRenderTarget(),u=R.getActiveCubeFace(),d=R.getActiveMipmapLevel(),xr=R.xr.enabled;
        R.xr.enabled=false;
        for(let c=0;c<2&&ENV.job.f<6;c++,ENV.job.f++){R.setRenderTarget(ENV.cube,ENV.job.f,0);PREV(ENV.scene,ENV.cam.children[ENV.job.f]);}
        if(ENV.job.f===6)ENV.cube.texture.needsPMREMUpdate=true;
        R.setRenderTarget(h,u,d);R.xr.enabled=xr;return;
      }
      const sz=ENV.job.size;ENV.job=null;envFinish(sz);return;
    }catch(e){ENV.job=null;if(ST.errors++<3)console.warn("[render] env",e);ENV.t=now+60000;return;}
  }
  if(now-ENV.t<8000)return;
  if(!ENV.recover&&!ENV.n&&BOOT_AT&&now-BOOT_AT<550)return;
  const high=tier==="high",eye=window.FieldLink?.view?.eye,x=eye?.[0]??G.P.x,z=eye?.[2]??G.P.z;
  let ridge=ENV.ridge;
  if(high&&!ridge&&(!ENV.ridgeCheck||now-ENV.ridgeCheck>3000)){ENV.ridgeCheck=now;ridge=G.scene.getObjectByName("forest-ridge");}
  const moved=high&&(!ENV.anchor||Math.hypot(x-ENV.anchor[0],z-ENV.anchor[1])>75||ridge!==ENV.ridge);
  const size=probeSize();
  const key=Math.round(deg/2)+"|"+Math.round(k*5)+"|"+size+"|"+high;if(key===ENV.key&&!moved)return;ENV.key=key;ENV.t=now;
  try{if(!ENV.pm)ENV.pm=new T.PMREMGenerator(R);
    if(!ENV.scene){ENV.scene=new T.Scene();ENV.sky=new T.Mesh(new T.SphereGeometry(100,32,16),SKY);ENV.sky.renderOrder=10000;ENV.scene.add(ENV.sky);
      ENV.gnd=new T.Mesh(new T.CircleGeometry(95,24),new T.MeshBasicMaterial({color:0x555348,side:T.DoubleSide,fog:false,toneMapped:false}));ENV.gnd.rotation.x=-Math.PI/2;ENV.scene.add(ENV.gnd);}
    const daylight=API._sky?.day??1;
    ENV.sky.scale.setScalar(high?9:1);ENV.gnd.scale.setScalar(high?8:1);
    ENV.gnd.position.y=high?-7:-3;
    ENV.gnd.material.color.set("#6a675a").multiplyScalar(.06+1.3*daylight*(1-.55*k));
    if(moved)reflectionProxy(x,(window.Roads?.groundHeight?.(x,z)??G.hAt(x,z))+7,z,ridge);
    if(ENV.local){
      ENV.local.visible=high;
      ENV.ambient.color.copy(HEMI.color);ENV.ambient.intensity=.06+daylight*HEMI.intensity*.8;
      ENV.sun.color.copy(SUN.color);ENV.sun.position.copy(SKYU.sunDir.value);ENV.sun.intensity=daylight*SUN.intensity*.9;
    }
    if(!ENV.cube||ENV.size!==size){if(ENV.cube)ENV.cube.dispose();ENV.size=size;
      ENV.cube=new T.WebGLCubeRenderTarget(size,{type:postSupported()?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:false});ENV.cam=new T.CubeCamera(1,1000,ENV.cube);
      RENDER.envCube=ENV.cube.texture;
      for(const material of REF.mats){material.envMap=RENDER.envCube;material.needsUpdate=true;}
    }
    // A restored context has no previous cube to sample. Recreate it on
    // the first frame and leave ordinary updates amortized over four frames.
    if(!ENV.recover&&!window.FieldLink?.view){
      if(!ENV.cam.parent)ENV.cam.updateMatrixWorld();
      if(ENV.cam.coordinateSystem!==R.coordinateSystem){ENV.cam.coordinateSystem=R.coordinateSystem;ENV.cam.updateCoordinateSystem();}
      ENV.job={f:0,size};return;
    }
    ENV.recover=false;ENV.cam.update(R,ENV.scene);
    envFinish(size);}catch(e){ENV.job=null;if(ST.errors++<3)console.warn("[render] env",e);ENV.t=now+60000;}}
const RENDER=window.Render={envMap:null,envCube:null,prepareProbeGlazing,get tier(){return API.tier},target:()=>P&&P.post&&PP.ok?PP.rt:null,sky:()=>API.sky&&API.sky()};

/* ───────── 2차(2026-11-29): 반사 연결, 젖은 길, 접지 AO, 먼 나무 임포스터 ───────── */
// 반사: 다른 모듈 재질은 직접 고치지 않고 표식으로 찾아 환경맵만 연결한다(Lambert 는 큐브 텍스처만 받으므로 envCube)
const REF={mats:new Set(),road:[],carClone:new Map(),water:new Set(),wet:0,n:0,sig:"",fullT:0};
function refTick(){const cube=RENDER.envCube;if(!cube)return;for(const m of REF.mats)if(m.envMap!==cube){m.envMap=cube;m.needsUpdate=true;}
  const A=window.ASSETS,now=performance.now();
  const sig=G.scene.children.length+"|"+(window.IdleMods?.done?.length||0)+"|"+(window.BuildQueue?.pending||0)+"|"+(A?.traffic?.length||0);
  if(REF.n&&sig===REF.sig&&now-REF.fullT<45000)return;
  REF.sig=sig;REF.fullT=now;
  const link=(m,refl)=>{if(m.envMap!==cube){const first=!m.envMap||!m.envMap.isCubeTexture&&!m.envMap.isRenderTargetTexture;m.envMap=cube;m.combine=T.MixOperation;if(refl!=null)m.reflectivity=refl;if(first||true)m.needsUpdate=true;}REF.mats.add(m);};
  G.scene.traverse(o=>{const ms=o.material;if(!ms)return;for(const m of Array.isArray(ms)?ms:[ms]){if(!m)continue;
    // 건물 유리, 창(buildings.js 의 고정 하늘 그림 → 실제 시간대 하늘)
    if(m.envMap&&m.envMap.isCanvasTexture&&m.envMap.mapping===T.EquirectangularReflectionMapping){link(m,null);continue;}
    // 자하연, 공대폭포 연못(landmarks.js 물 셰이더): 반사 방향의 하늘 그라데이션
    if(m.isShaderMaterial&&m.uniforms&&m.uniforms.uDeep&&m.uniforms.uSky&&!m.userData.gwWater)patchWater(m);
  }});
  for(const m of REF.road)link(m,0);
  // 차량(assets.js traffic): 공유 재질은 복제본에만 반사를 준다(벤치, 가로등은 그대로)
  if(A&&A.traffic)for(const t of A.traffic){const o=t&&t.o;if(!o||!o.traverse)continue;o.traverse(c=>{if(!c.isMesh||!c.material||Array.isArray(c.material))return;const m=c.material;
    if(m.isMeshStandardMaterial||m.userData.gwCar)return;if(!m.isMeshLambertMaterial&&!m.isMeshPhongMaterial)return;let cl=REF.carClone.get(m);if(!cl){cl=m.clone();cl.userData.gwCar=1;REF.carClone.set(m,cl);}link(cl,0.2);c.material=cl;});}
  REF.n=REF.mats.size;}
function patchWater(m){m.userData.gwWater=1;REF.water.add(m);const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);sh.uniforms.gwTop=SKYU.top;sh.uniforms.gwHor=SKYU.hor;sh.uniforms.gwSunHazeW=SU.uSunHaze;sh.uniforms.gwScatW=SU.uScat;sh.uniforms.gwSunDirW=SKYU.sunDir;
    const a="vec3 col=mix(uDeep*(0.35+0.65*uSunI),uSky,fr);";if(sh.fragmentShader.indexOf(a)<0)return;
    sh.fragmentShader="uniform vec3 gwTop,gwHor,gwSunHazeW,gwSunDirW;uniform float gwScatW;\n"+sh.fragmentShader.replace(a,"vec3 gwR=reflect(-v,n);float gwRy=max(gwR.y,0.0);vec3 gwHz=mix(gwHor,gwSunHazeW,gwScatW*pow(max(dot(gwR,gwSunDirW),0.0),6.0));vec3 gwSkyR=mix(gwHz,gwTop,pow(gwRy,0.48));vec3 col=mix(uDeep*(0.35+0.65*uSunI),gwSkyR,fr);");};
  const pk=m.customProgramCacheKey;m.customProgramCacheKey=function(){return (pk?pk.call(this):"")+"|gwWater";};m.needsUpdate=true;}
function wetStep(rdt,k){if(window.Roads&&Roads.setWet)return;/* 도로 2차(roads.js)가 젖은 노면을 맡음 */REF.wet+=(k>0.05?Math.min(1,k*1.3)-REF.wet:-REF.wet)*Math.min(1,rdt*(k>0.05?0.25:0.012));const w=REF.wet;
  for(const m of REF.road){m.reflectivity=m.userData.gwRoad*w;m.color.copy(m.userData.gwBase).multiplyScalar(1-0.32*w);}}

// 한 장으로 그리는 건물 접지 그늘. 바깥으로 뻗는 띠를 다듬은 지면 위에 얹는다.
const AO={mesh:null,pending:false};
function* aoBands(B,ground){
  const strips=[],bands=[],W=2.5;
  let slots=0,calls=0,top=0,v=0;
  // The ground can bend sharply along a cut slope or a retaining wall.
  // Keep both triangles under the same height limit at their centroids.
  function face(a,b,c){
    const i=a*3,j=b*3,k=c*3;
    if((pos[j+2]-pos[i+2])*(pos[k]-pos[i])<=(pos[j]-pos[i])*(pos[k+2]-pos[i+2]))return;
    const x=(pos[i]+pos[j]+pos[k])/3,z=(pos[i+2]+pos[j+2]+pos[k+2])/3;
    const gap=(pos[i+1]+pos[j+1]+pos[k+1])/3-ground(x,z);
    if(gap>.11){const s=gap-.08;pos[i+1]-=s;pos[j+1]-=s;pos[k+1]-=s;}
    idx[top++]=a;idx[top++]=b;idx[top++]=c;
  }
  for(const b of B){
    let p=b.p;
    if(!p||p.length<3||p.length>201)continue;
    const l=p.length-1;
    if(p[0][0]===p[l][0]&&p[0][1]===p[l][1])p=p.slice(0,l);
    const n=p.length;
    if(n<3)continue;
    let ar=0;
    for(let i=0;i<n;i++){
      const a=p[i],c=p[(i+1)%n];ar+=a[0]*c[1]-c[0]*a[1];
    }
    if(!ar)continue;
    // Clockwise in x/z keeps the band outside and both triangles facing up.
    if(ar>0)p=p.slice().reverse();
    const normals=p.map(([x,z],i)=>{
      const [u,v]=p[(i+1)%n],d=Math.hypot(u-x,v-z)||1;
      return [(z-v)/d,(u-x)/d];
    });
    const path=p.map(([x,z],i)=>{
      const a=normals[(i+n-1)%n],c=normals[i];
      const k=W/Math.max(.8,1+a[0]*c[0]+a[1]*c[1]);
      return [x,z,x+(a[0]+c[0])*k,z+(a[1]+c[1])*k];
    });
    for(let i=0;i<n;i++){
      const a=path[i],c=path[(i+1)%n];
      const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(c[0]-a[0],c[1]-a[1]),Math.hypot(c[2]-a[2],c[3]-a[3]))/6));
      a.push(steps);slots+=steps;
    }
    strips.push({b,path});
    if((calls+=n)>=80){calls=0;yield;}
  }
  const Index=slots*2>=65535?Uint32Array:Uint16Array;
  const pos=new Float32Array(slots*6),col=new Uint8Array(slots*8),idx=new Index(slots*6);
  for(const {b,path} of strips){
    const start=v,first=top,n=path.length;
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
    for(let i=0;i<n;i++){
      const a=path[i],c=path[(i+1)%n],dx=c[0]-a[0],dz=c[1]-a[1];
      x0=Math.min(x0,a[0],a[2]);x1=Math.max(x1,a[0],a[2]);
      z0=Math.min(z0,a[1],a[3]);z1=Math.max(z1,a[1],a[3]);
      const du=c[2]-a[2],dv=c[3]-a[3],steps=a[4];
      let last=0;
      for(let j=0;j<steps;j++){
        const f=j/steps,x=a[0]+f*dx,z=a[1]+f*dz,u=a[2]+f*du,w=a[3]+f*dv;
        const y=ground(x,z)+.045,h=ground(u,w)+.045;
        // Merge straight runs only where both sides follow the same grade.
        let k=v*3;
        const span=j-last;
        if(j>=2&&span<=3&&Math.abs(pos[k-5]-(y+(pos[k-11]-y)/span))<.04&&
            Math.abs(pos[k-2]-(h+(pos[k-8]-h)/span))<.04){
          v-=2;k-=6;
        }else last=j-1;
        pos[k]=x;pos[k+1]=y;pos[k+2]=z;pos[k+3]=u;pos[k+4]=h;pos[k+5]=w;
        col[v*4+3]=91;v+=2;
        if(++calls===80){calls=0;yield;}
      }
    }
    const end=v;
    for(let a=start;a<end;a+=2){
      const c=a+2<end?a+2:start;
      face(a,a+1,c+1);face(a,c+1,c);
      if(++calls===80){calls=0;yield;}
    }
    bands.push({building:b,x0,x1,z0,z1,first,last:top});
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(pos.subarray(0,3*v),3));
  g.setAttribute("color",new T.BufferAttribute(col.subarray(0,4*v),4,true));
  g.setIndex(new T.BufferAttribute(new Index(top),1).setUsage(T.DynamicDrawUsage));
  g.setDrawRange(0,0);
  return {g,bands,all:idx.subarray(0,top)};
}
// Reuse the same buffers when a building disappears or the view moves.
// A margin beyond the 420 m fade leaves room for motion between ticks.
function aoSelect(data,view){
  const {g,bands,all}=data;
  if(data.x===undefined||Math.abs(view.x-data.x)>32||Math.abs(view.z-data.z)>32){data.x=view.x;data.z=view.z;}
  const x=data.x,z=data.z;
  let changed=false;
  for(const b of bands){
    const dx=Math.max(0,b.x0-x,x-b.x1),dz=Math.max(0,b.z0-z,z-b.z1);
    const show=!b.building.collapsed&&dx*dx+dz*dz<620*620;
    if(b.show!==show){b.show=show;changed=true;}
  }
  if(!changed)return;
  const index=g.index;
  let n=0;
  for(const b of bands)if(b.show){
    index.array.set(all.subarray(b.first,b.last),n);n+=b.last-b.first;
  }
  g.setDrawRange(0,n);
  if(n){
    index.clearUpdateRanges();index.addUpdateRange(0,n);index.needsUpdate=true;
  }
}
function aoTick(){
  const on=P.ao&&G.B;
  if(!on){if(AO.mesh)AO.mesh.visible=false;return;}
  if(!AO.mesh){
    const roads=window.Roads;
    if(AO.pending||!G.B.length||roads&&!roads.off&&!roads.ready&&!roads.error)return;
    const work=aoBands(G.B,roads?.groundHeight||G.hAt);
    AO.pending=true;
    const schedule=()=>window.requestIdleCallback?window.requestIdleCallback(step,{timeout:240}):setTimeout(step,16);
    function step(deadline){
      if(!P.ao||document.hidden||window.__gwCtxLost){AO.pending=false;return;}
      // Busy phones can run every idle callback at its deadline, with no
      // time remaining. Progress within 1 ms, capped even on a coarse clock.
      const expired=deadline?.didTimeout;
      const limit=performance.now()+(expired?1:3);
      let result,remaining=expired?6:48;
      do{
        result=work.next();
        if(result.done)break;
      }while(--remaining>0&&performance.now()<limit&&(!deadline||expired||deadline.timeRemaining()>1));
      if(!result.done){schedule();return;}
      AO.data=result.value;AO.pending=false;
      // A slope-dependent depth offset can pull the strip through a door.
      const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-1});
      m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace("#include <fog_fragment>","#ifdef USE_FOG\n gl_FragColor.a *= 1.0 - smoothstep( 160.0, 420.0, vFogDepth );\n#endif");};m.customProgramCacheKey=()=>"gwAO";
      AO.mesh=new T.Mesh(AO.data.g,m);AO.mesh.renderOrder=1;
      AO.mesh.frustumCulled=false;AO.mesh.userData.gwAO=1;
      aoTick();
      G.scene.add(AO.mesh);
    }
    schedule();return;
  }
  aoSelect(AO.data,G.camera.position);
  AO.mesh.material.opacity=P.post&&SSAO&&PP.ok!==false ? .6 : 1;
  AO.mesh.visible=!G.P?.inside;
}

// 먼 나무 임포스터: 원래 나무 InstancedMesh 둘은 숨기고(계절 색, 도로가 숨긴 나무는 원본에서 계속 읽음),
// 가까운 나무만 원래 모양으로(복사본), 먼 나무는 카메라를 향하는 사진 한 장(삼각형 2개)으로 그린다
const IMP={on:false,list:[],cx:1e9,cz:1e9,R:0,uNear:{value:new T.Vector4(0,0,0,0)},tried:0};
// 두 나무 모양을 아틀라스 한 장(왼쪽 반, 오른쪽 반)에 굽는다 → 먼 나무 전부를 그리기 호출 하나로
function bakeAtlas(trees){const S=128,H=256,rt=new T.WebGLRenderTarget(S*trees.length,H,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});rt.texture.colorSpace=T.SRGBColorSpace;
  const cc=R.getClearColor(new T.Color()),ca=R.getClearAlpha();R.setRenderTarget(rt);R.setClearColor(0x2c3a24,0);R.clear();const out=[];
  trees.forEach((tree,i)=>{const geo=tree.geometry;geo.computeBoundingBox();const bb=geo.boundingBox;const w=Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z),h=bb.max.y-bb.min.y;
    const sc=new T.Scene(),mat=tree.material,dl=new T.DirectionalLight(0xffffff,1.2);dl.position.set(0.4,1,1);sc.add(new T.Mesh(geo,mat),new T.AmbientLight(0xffffff,2.2),dl);
    const cam=new T.OrthographicCamera(-w/2,w/2,h,0,-100,100);cam.position.set(0,0,10);cam.lookAt(0,0,0);
    rt.viewport.set(i*S,0,S,H);rt.scissor.set(i*S,0,S,H);rt.scissorTest=true;R.setRenderTarget(rt);PREV(sc,cam);out.push({w,h,u:i/trees.length});});
  rt.scissorTest=false;rt.viewport.set(0,0,S*trees.length,H);R.setRenderTarget(null);R.setClearColor(cc,ca);return {tex:rt.texture,rt,cells:out,du:1/trees.length};}
// The root keeps its world elevation when viewed over a hill. Only the width
// faces the current camera, so reflections and gallery views need no CPU update.
const IMPOSTOR_PROJECT=`vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, transformed.y, 0.0, 1.0);
mvPosition.x += transformed.x * length(instanceMatrix[0].xyz);
gl_Position = projectionMatrix * mvPosition;`;
function impInit(){if(IMP.on||window.Trees&&!Trees.off)return;/* 나무는 trees.js 가 그린다. 못 쓰는 기기나 ?trees=0 일 때만 여기 */IMP.tried++;const t=findTrees();if(t.length<2)return;for(const o of t)if(!o.material.map?.image)return;
  if(window.Roads&&!Roads.ready&&!Roads.off&&IMP.tried<40)return;
  const at=bakeAtlas(t);IMP.atlas=at;const fm=new T.MeshLambertMaterial({map:at.tex,alphaTest:0.45,side:T.DoubleSide});
  fm.onBeforeCompile=sh=>{sh.uniforms.gwNear=IMP.uNear;sh.uniforms.gwDU={value:at.du};
    sh.vertexShader="uniform vec4 gwNear;\nuniform float gwDU;\nattribute vec4 gwC;\nvarying vec3 vGwC;\nvarying float vGwH;\n"+sh.vertexShader.replace("#include <uv_vertex>","#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.x = vMapUv.x * gwDU + gwC.w;\n#endif").replace("#include <begin_vertex>","#include <begin_vertex>\nvGwC = gwC.rgb;\n#ifdef USE_INSTANCING\nvGwH = fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);\nif ( distance( instanceMatrix[3].xz, gwNear.xz ) < gwNear.w ) transformed *= 0.0;\n#else\nvGwH = 0.5;\n#endif").replace("#include <project_vertex>",IMPOSTOR_PROJECT);
    sh.fragmentShader="varying vec3 vGwC;\nvarying float vGwH;\n"+sh.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n{float gwTop=smoothstep(0.22,0.88,vMapUv.y);vec3 gwTint=mix(vec3(0.90,0.96,0.99),vec3(1.10,1.06,0.88),gwTop*(0.55+0.45*vGwH));diffuseColor.rgb *= vGwC * gwTint * mix(0.62, 1.10, gwTop);}");};fm.customProgramCacheKey=()=>"gwImp2";
  let N=0;for(const o of t)N+=o.count;const card=new T.PlaneGeometry(1,1).translate(0,.5,0);
  for(let i=0;i<4;i++)card.attributes.normal.setXYZ(i,0,1,0);
  const far=new T.InstancedMesh(card,fm,N);far.geometry.setAttribute("gwC",new T.InstancedBufferAttribute(new Float32Array(N*4).fill(1),4));
  far.frustumCulled=false;far.castShadow=false;far.receiveShadow=false;far.userData.gwImp=1;G.scene.add(far);IMP.far=far;
  let off=0;t.forEach((o,i)=>{const near=new T.InstancedMesh(o.geometry,o.material,Math.min(o.count,window.Forest&&Forest.nearCap?Forest.nearCap(MOBILE):(MOBILE?900:2600)));near.count=0;near.instanceColor=new T.InstancedBufferAttribute(new Float32Array(near.instanceMatrix.count*3),3);
    near.instanceMatrix.setUsage(T.DynamicDrawUsage);near.instanceColor.setUsage(T.DynamicDrawUsage);
    near.castShadow=true;near.receiveShadow=P.treeRecv;near.customDepthMaterial=treeDepth(o.material);near.frustumCulled=false;near.userData.gwImp=1;
    o.visible=false;G.scene.add(near);const c=at.cells[i];IMP.list.push({o,far,near,off,cell:c,size:new T.Matrix4().makeScale(c.w,c.h,c.w),mv:-1,cv:-1});off+=o.count;});
  IMP.on=true;IMP.R=0;}
// 먼 판 복사: 원본 행렬 × (나무 폭, 높이) 크기, 색 + 아틀라스 칸
const _m4=new T.Matrix4();
function impCopyFar(L){const src=L.o.instanceMatrix.array,dst=L.far.instanceMatrix.array,cs=L.o.instanceColor?L.o.instanceColor.array:null,ga=L.far.geometry.attributes.gwC,gc=ga.array;
  for(let i=0;i<L.o.count;i++){const k=L.off+i;_m4.fromArray(src,i*16).multiply(L.size);_m4.toArray(dst,k*16);gc[k*4]=cs?cs[i*3]:1;gc[k*4+1]=cs?cs[i*3+1]:1;gc[k*4+2]=cs?cs[i*3+2]:1;gc[k*4+3]=L.cell.u;}
  L.far.instanceMatrix.needsUpdate=true;ga.needsUpdate=true;}
function impTick(force){if(!IMP.on)return;
  if(IMP.recover){
    const atlas=bakeAtlas(findTrees());
    IMP.far.material.map=atlas.tex;IMP.atlas.rt.dispose();IMP.atlas=atlas;IMP.recover=false;
  }
  const c=G.camera.position,p=G.P;const cx=(c.x+p.x)/2,cz=(c.z+p.z)/2;const R_=P.near;
  let dirty=force||R_!==IMP.R||Math.hypot(cx-IMP.cx,cz-IMP.cz)>14||!!(window.Forest&&Forest.dirty&&Forest.dirty());
  for(const L of IMP.list){if(L.o.instanceMatrix.version!==L.mv||(L.o.instanceColor&&L.o.instanceColor.version!==L.cv)){dirty=true;impCopyFar(L);L.mv=L.o.instanceMatrix.version;if(L.o.instanceColor)L.cv=L.o.instanceColor.version;}
    L.o.visible=false;}
  if(!dirty)return;IMP.cx=cx;IMP.cz=cz;IMP.R=R_;
  // 가까운 나무가 복사본 용량을 넘으면 반경을 줄여 구멍이 나지 않게(먼 판과 같은 반경을 쓴다)
  let Rr=R_;for(let pass=0;pass<3;pass++){let worst=0;const R2=Rr*Rr;for(const L of IMP.list){const src=L.o.instanceMatrix.array;let c=0;for(let i=0;i<L.o.count;i++){const j=i*16,dx=src[j+12]-cx,dz=src[j+14]-cz;if(dx*dx+dz*dz<R2)c++;}worst=Math.max(worst,c/L.near.instanceMatrix.count);}
    if(worst<=1)break;Rr*=Math.sqrt(1/worst)*0.95;}
  IMP.Rr=Rr;IMP.uNear.value.set(cx,0,cz,Rr);const R2=Rr*Rr;
  for(const L of IMP.list){const src=L.o.instanceMatrix.array,cs=L.o.instanceColor?L.o.instanceColor.array:null,dm=L.near.instanceMatrix.array,dc=L.near.instanceColor.array,cap=L.near.instanceMatrix.count;let n=0;
    for(let i=0;i<L.o.count&&n<cap;i++){const j=i*16;const dx=src[j+12]-cx,dz=src[j+14]-cz;if(dx*dx+dz*dz>=R2)continue;if(src[j]===0&&src[j+5]===0&&src[j+10]===0)continue;
      const d=n*16;for(let k=0;k<16;k++)dm[d+k]=src[j+k];const d3=n*3;if(cs){const c3=i*3;dc[d3]=cs[c3];dc[d3+1]=cs[c3+1];dc[d3+2]=cs[c3+2];}else{dc[d3]=dc[d3+1]=dc[d3+2]=1;}n++;}
    if(window.Forest&&Forest.fillNear)n=Forest.fillNear(L.o.geometry,dm,dc,n,cap,cx,cz,IMP.list.indexOf(L));// 숲 근경 고리(forest.js)
    L.near.count=n;L.near.instanceMatrix.needsUpdate=true;L.near.instanceColor.needsUpdate=true;L.near.receiveShadow=P.treeRecv;}}

/* 노면 밝기(사용자 2026-11-29 "도로랑 맵이 좀 더 밝으면, 날씨 화창할 때 잘 드러나게"): roads.js 아스팔트(텍스처 평균 sRGB 72, 반사율 ~4.5%로 거의 검정)와
   보도블록 재질 색에 배율을 곱한다. 늘 1.5배(실제 낡은 아스팔트 반사율 ~7%), 맑은 낮(해 고도 8~25도 위, 비 없음)에는 2.2배(~10%, 마른 아스팔트)까지. 2026-12-24 노출을 바로잡으면서 3배에서 낮춤.
   roads.js 의 젖은 노면(Roads.wet)은 그대로 곱해 비 오면 어둡게. 재질 색만 바꾸므로 그리기 호출, 텍스처 추가 없음 */
const roadSurfaceColors=new Map();
RENDER.prepareRoadMaterial=function(material,asphalt){
  if(roadSurfaceColors.has(material))return;
  const base=material.color.clone();
  roadSurfaceColors.set(material,{base,asphalt});
  patchWear(material,asphalt);
  // Lane paint borrows the asphalt map for its grain. Only the two surfaces
  // registered by Roads receive wet reflections.
  if(material.isMeshLambertMaterial&&!material.userData.gwRoad){
    material.userData.gwRoad=asphalt ? .38 : .2;
    material.userData.gwBase=base;
    REF.road.push(material);
    if(RENDER.envCube){
      material.envMap=RENDER.envCube;material.combine=T.MixOperation;material.reflectivity=0;
      REF.mats.add(material);
    }
  }
};
function roadLift(deg,k){
  const roads=window.Roads;
  if(!roads?.ready)return;
  const clear=sstep(8,25,deg)*(1-clamp(k*1.5,0,1)),wet=roads.wet();
  for(const [material,{base,asphalt}] of roadSurfaceColors){
    const light=asphalt?1.85+0.35*clear:1.05+0.05*clear;
    material.color.copy(base).multiplyScalar(light*(1-(asphalt ? .38 : .3)*wet));
  }
}

// 노면 낡음: 세계 좌표 잡음으로 10~40m 얼룩(±9%), 0.3m 알갱이(±4%). 텍스처 반복이 줄무늬로 보이던 것을 깬다. 계산만(텍스처 추가 없음)
function patchWear(m,asph){m.userData.gwWear=1;const prev=m.onBeforeCompile;
  m.onBeforeCompile=function(sh,r){if(prev&&prev!==T.Material.prototype.onBeforeCompile)prev.call(this,sh,r);
    sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nvarying vec2 vGwWr;").replace("#include <begin_vertex>","#include <begin_vertex>\nvGwWr=(modelMatrix*vec4(transformed,1.0)).xz;");
    sh.fragmentShader=sh.fragmentShader.replace("#include <common>","#include <common>\nvarying vec2 vGwWr;\nfloat gwWH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat gwWN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(gwWH(i),gwWH(i+vec2(1,0)),f.x),mix(gwWH(i+vec2(0,1)),gwWH(i+vec2(1,1)),f.x),f.y);}")
      .replace("#include <map_fragment>","#include <map_fragment>\n{float gwA=gwWN(vGwWr/13.0)*0.6+gwWN(vGwWr/41.0+3.7)*0.4;float gwG=gwWN(vGwWr*3.3);diffuseColor.rgb*=(1.0+"+(asph?"0.18":"0.1")+"*(gwA-0.5))*(1.0+0.08*(gwG-0.5));"+(asph?"diffuseColor.rgb*=mix(vec3(1.0),vec3(1.04,1.02,0.97),smoothstep(0.55,0.8,gwA));":"\n#ifdef USE_MAP\n{float gwJl=dot(sampledDiffuseColor.rgb,vec3(0.3,0.59,0.11));diffuseColor.rgb*=mix(0.62,1.04,smoothstep(0.07,0.15,gwJl));}\n#endif\n")+"\n#ifdef USE_MAP\n{float gwL=dot(sampledDiffuseColor.rgb,vec3(0.299,0.587,0.114));float gwB=clamp((dFdx(gwL)+dFdy(gwL))*"+(asph?"1.6":"2.1")+",-0.16,0.16);diffuseColor.rgb*=1.0+gwB;}\n#endif\n}");};
  const pk=m.customProgramCacheKey,pkp=T.Material.prototype.customProgramCacheKey;m.customProgramCacheKey=function(){return (pk&&pk!==pkp?pk.call(this):"")+"|gwWear2"+(asph?1:0);};m.needsUpdate=true;}

/* ───────── 10) 품질 적용 ───────── */
// Both the shadow filter and PMREM atlas height are compiled into world materials.
// Keep them at the device's starting tier while auto adjusts resolution, LOD and cadence.
function pipelineTier(){return API.mode==="auto"?TIERS[MOBILE?"low":"mid"]:P;}
function probeSize(){return pipelineTier().env;}
let appliedMode=null;
function setTier(t,why){if(!TIERS[t]||(t===tier&&appliedMode===API.mode))return;
  const old=tier?TIERS[tier]:null,wasHigh=tier==="high";tier=t;P=TIERS[t];API.tier=t;appliedMode=API.mode;ST.why=why||"";SUBI=0;API.sub=0;resetResolution();
  if(!old||wasHigh!==(t==="high")||ENV.size!==probeSize())ENV.t=-Infinity;
  paneCoating.value=t==="high"?1:0;
  R.setPixelRatio(P.pr);const sun=SUN;
  const type=pipelineTier().soft?T.PCFSoftShadowMap:T.PCFShadowMap;
  if(R.shadowMap.type!==type){
    R.shadowMap.type=type;
    const touched=new Set();
    G.scene.traverse(o=>{if(o.material)for(const m of [].concat(o.material)){
      if(m&&!touched.has(m)){touched.add(m);m.needsUpdate=true;}
    }});
  }
  if(sun.shadow.mapSize.x!==P.shadow){sun.shadow.mapSize.set(P.shadow,P.shadow);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  R.shadowMap.autoUpdate=P.shadowEvery===1;R.shadowMap.needsUpdate=true;
  SU.uOct.value=P.oct;snowInit(P.snow);for(const m of TREES.meshes)m.receiveShadow=P.treeRecv;
  if(!P.post&&PP.rt){for(const k of ["rt","b1","b2","b3","b4","ao","aob"])if(PP[k]){PP[k].dispose();PP[k]=null;}PP.w=0;}
  if(old){grassTick(true);try{impTick(true);aoTick();}catch(e){}}
  dvScale();try{dispatchEvent(new CustomEvent("gwanak:gfx",{detail:{tier:t,mode:API.mode}}));}catch(e){}}
/* ───────── 휴대폰: 낮음 아래 '더 가볍게' 두 칸 + 적응형 FPS 조절(2026-11-30 사용자: "모바일 최적화 해줄래?") ─────────
   tier 이름은 low 그대로 두고(다른 모듈의 tier==="low" 검사가 그대로 맞게) 해상도 배율, 그림자 크기와 갱신 간격, 가까운 나무 반경, 먼 물체 숨김 거리만 줄인다.
   셰이더를 다시 컴파일하는 값(그림자 켜고 끄기, 그림자 종류)은 건드리지 않아 단계를 바꿔도 끊기지 않는다.
   조절: 1초마다 FPS를 재서 5초 내리 28 미만이면 한 칸 내리고, 8초 내리 50 넘으면 한 칸 올린다. 올리고 20초 안에 다시 내려가면
   그 칸으로는 60초(다음엔 두 배, 최대 10분) 올라가지 않는다(오르내림 반복 방지). 휴대폰, 자동 품질일 때만. ?gov=0 끄기 */
const SUB=[null,{pr:Math.min(DPR,0.85),shadow:512,shadowR:64,shadowEvery:3,near:120},{pr:Math.min(DPR,0.7),shadow:512,shadowR:52,shadowEvery:6,near:90}];
const DVK=[MOBILE?0.9:1,0.8,0.7];
let SUBI=0;
function dvScale(){try{if(window.DistVis&&"scale" in DistVis)DistVis.scale=tier==="ultralow"?0.65:(MOBILE&&tier==="low"?DVK[SUBI]:1);}catch(e){}}
function applySub(k){if(tier!=="low")k=0;if(k===SUBI)return;SUBI=k;API.sub=k;const base=TIERS[tier];P=k?Object.assign({},base,SUB[k]):base;resetResolution();
  R.setPixelRatio(P.pr);if(SUN.shadow.mapSize.x!==P.shadow){SUN.shadow.mapSize.set(P.shadow,P.shadow);if(SUN.shadow.map){SUN.shadow.map.dispose();SUN.shadow.map=null;}}
  R.shadowMap.autoUpdate=P.shadowEvery===1;R.shadowMap.needsUpdate=true;try{impTick(true);}catch(e){}dvScale();
  try{dispatchEvent(new CustomEvent("gwanak:gfx",{detail:{tier,mode:API.mode,sub:k}}));}catch(e){}}
const LEVELS=[["low",2],["low",1],["low",0],["mid",0]];
const GOV={on:MOBILE&&QS.get("gov")!=="0"&&(!navigator.webdriver||QS.get("gov")==="1"),i:2,samples:[],acc:0,n:0,last:0,upAt:-1e9,block:0,blockDur:60000,log:[]};
function setLevel(i,why){i=clamp(i,0,LEVELS.length-1);const [t,k]=LEVELS[i];GOV.i=i;GOV.samples.length=0;GOV.last=performance.now();GOV.log.push([Math.round(GOV.last/1000),i,why]);if(GOV.log.length>12)GOV.log.shift();
  setTier(t,why);applySub(k);}
function govStep(rdt,now){if(API.mode!=="auto"||document.hidden){GOV.samples.length=0;GOV.acc=0;GOV.n=0;return;}
  GOV.acc+=rdt;GOV.n++;if(GOV.acc<1)return;const fps=GOV.n/GOV.acc;GOV.acc=0;GOV.n=0;ST.fps=Math.round(fps*10)/10;GOV.samples.push(fps);if(GOV.samples.length>10)GOV.samples.shift();
  if(now-GOV.last<3000)return;const tail=k=>GOV.samples.length>=k&&GOV.samples.slice(-k);
  const lo=tail(5),hi=tail(8);
  if(lo&&lo.every(f=>f<28)&&GOV.i>0){if(now-GOV.upAt<20000){GOV.block=now+GOV.blockDur;GOV.blockDur=Math.min(600000,GOV.blockDur*2);}setLevel(GOV.i-1,"gov-down "+fps.toFixed(0));}
  else if(hi&&hi.every(f=>f>50)&&GOV.i<LEVELS.length-1&&now>GOV.block){GOV.upAt=now;setLevel(GOV.i+1,"gov-up "+fps.toFixed(0));}}
API.gov={get on(){return GOV.on;},get level(){return GOV.i;},levels:LEVELS,stats:()=>({on:GOV.on,i:GOV.i,level:LEVELS[GOV.i],sub:SUBI,fps:ST.fps,samples:GOV.samples.map(f=>Math.round(f)),blockedFor:Math.max(0,Math.round((GOV.block-performance.now())/1000)),log:GOV.log.slice()}),
  // 테스트용: 측정값을 넣어 조절이 어떻게 움직이는지 본다
  feed(list){for(const f of list){GOV.samples.push(f);if(GOV.samples.length>10)GOV.samples.shift();GOV.last=-1e9;const now=performance.now();const lo=GOV.samples.length>=5&&GOV.samples.slice(-5),hi=GOV.samples.length>=8&&GOV.samples.slice(-8);
    if(lo&&lo.every(x=>x<28)&&GOV.i>0){if(now-GOV.upAt<20000){GOV.block=now+GOV.blockDur;GOV.blockDur=Math.min(600000,GOV.blockDur*2);}setLevel(GOV.i-1,"feed-down");}
    else if(hi&&hi.every(x=>x>50)&&GOV.i<LEVELS.length-1&&now>GOV.block){GOV.upAt=now;setLevel(GOV.i+1,"feed-up");}}return API.gov.stats();},
  set:setLevel};
// Changing between the canvas and the HDR post target changes Three's tone mapping
// and output color space defines on every world shader. Prepare just the programs
// used by recent draws under the new target. A 1×1 probe has the same shader key
// as the full HDR buffer and doesn't allocate a second full-size framebuffer.
// 고른 박자(perf.js Pace): 60을 못 지키면 박자를 늦추기 전에 품질부터 한 단계 내린다. 그래도 안 되면 30으로 고르게 돌리고 내렸던 품질은 되돌린다. 사용자가 고른 품질은 건드리지 않는다
let qualityChosen=bootQualitySource!=="default";
if(window.Pace){
  Pace.lower=()=>{const now=performance.now();
    if(GOV.on){if(!API.ready||API.mode!=="auto"||GOV.i<=1)return false;GOV.block=now+GOV.blockDur;GOV.blockDur=Math.min(600000,GOV.blockDur*2);setLevel(GOV.i-1,"pace");return true;}
    const i=ORDER.indexOf(tier);if(MOBILE||!R||i<=1||qualityChosen&&API.mode!=="auto"||tierChange)return false;
    API.mode="auto";AUTO.lock=true;AUTO.t0=now-6e4;AUTO.win=AUTO.n=AUTO.slowT=0;requestAutoTier(ORDER[i-1],"pace");return true;};
  Pace.slowed=()=>{if(API.ready&&GOV.on&&API.mode==="auto"&&GOV.i<2)setLevel(2,"pace30");};
}
let tierChange=null,autoPostFailed=false;
const tierBatch=new T.Group();
let tierDraw=null;
tierBatch.traverse=visit=>visit(tierDraw);
function cancelTierChange(){
  const job=tierChange;if(!job)return;
  tierChange=null;
  if(R.renderBufferDirect===job.capture)R.renderBufferDirect=job.draw;
  job.probe.dispose();
}
// Keep the chosen tier and its shader set. At a 60 Hz refresh limit a
// healthy frame takes 16.67 ms, so recovery must be possible at that cadence.
const DRS={on:QS.get("drs")!=="0"&&(!navigator.webdriver||QS.get("drs")==="1"),
  scale:1,ema:16.7,bad:0,good:0,last:0,up:-Infinity,retry:0};
function resetResolution(){
  DRS.scale=1;DRS.ema=16.7;DRS.bad=DRS.good=DRS.retry=0;
  DRS.last=performance.now();DRS.up=-Infinity;
}
function drsStep(rdt,now){
  if(!DRS.on||!P||tier==="ultralow")return;
  if(document.hidden||!(rdt>0)||rdt>=0.25||document.getElementById("loading")?.hidden===false){
    DRS.ema=16.7;DRS.bad=DRS.good=0;return;
  }
  // Limit the influence of one long upload without ignoring persistent slow frames.
  const ms=Math.min(rdt*1000,65);
  DRS.ema+=(ms-DRS.ema)*Math.min(.25,rdt*4);
  const goal=Math.max(16.7,window.Pace?.interval||0),slow=DRS.ema>goal*1.38,fast=DRS.ema<goal*1.115;// 고른 박자(perf.js Pace)가 30이면 30을 기준으로
  DRS.bad=slow?DRS.bad+rdt:Math.max(0,DRS.bad-rdt*2);
  DRS.good=fast?DRS.good+rdt:Math.max(0,DRS.good-rdt*3);
  if(now-DRS.last<1200||tierChange)return;
  let next=DRS.scale;
  if(DRS.bad>=1.6&&next>0.72){
    next=Math.max(0.72,Math.round((next-0.08)*100)/100);
    if(now-DRS.up<6000)DRS.retry=now+20000;
  }else if(DRS.good>=3.2&&next<1&&now>=DRS.retry){
    next=Math.min(1,Math.round((next+0.08)*100)/100);DRS.up=now;
  }
  if(next===DRS.scale)return;
  DRS.scale=next;DRS.bad=DRS.good=0;DRS.last=now;
  const pr=Math.max(Math.min(P.pr,0.6),P.pr*next);
  if(Math.abs(R.getPixelRatio()-pr)>0.001)R.setPixelRatio(pr);
}
function requestAutoTier(t,why){
  if(tierChange?.tier===t)return;
  cancelTierChange();
  if(P.post===TIERS[t].post||!postSupported()){setTier(t,why);return;}
  if(t==="high"&&autoPostFailed)return;
  const job={tier:t,why,start:performance.now(),probe:new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}),
    seen:new Set(),queue:new Map(),ready:new Set(),waiting:new Set(),passes:t==="high"?[M_BRIGHT,M_KDOWN,M_KUP,...(SSAO?[M_AO,M_AOB]:[]),M_COMP]:[],
    grass:t==="high",probeMeshes:t==="high"?[]:null,draw:R.renderBufferDirect};
  // The same material can draw an ordinary mesh, instanced geometry and RGBA
  // vertices in one frame. Read the actual program for each draw before the
  // next one overwrites properties.currentProgram. Remove this hook on exit.
  job.capture=function(camera,scene,geometry,material,object,group){
    const result=job.draw.call(this,camera,scene,geometry,material,object,group);
    if(tierChange===job&&scene===G.scene&&camera===G.camera&&R.getRenderTarget()===(P.post?PP.rt:null)&&!material.clippingPlanes?.length){
      const p=R.properties.get(material).currentProgram;
      if(p&&!job.seen.has(p)){job.seen.add(p);job.queue.set(p,{object,material});}
    }
    return result;
  };
  tierChange=job;R.renderBufferDirect=job.capture;
}
function advanceTierChange(job){
  if(R.getContext().isContextLost())return;
  if(performance.now()-job.start>20000)throw Error("shader warmup timed out");
  // Without parallel compilation Three reports ready immediately. Reflect at
  // most one program per frame even on those drivers.
  for(const p of job.waiting){
    if(p.program&&!p.isReady())return;
    if(p.program){p.getUniforms();p.getAttributes();}
    job.waiting.delete(p);job.ready.add(p);
    return;
  }
  const pass=job.passes.pop();
  let scene=pass?QS_:G.scene,camera=pass?QC:G.camera;
  let target=pass===M_COMP?null:(TIERS[job.tier].post?job.probe:null);
  let object=QM,material=pass;
  if(!pass){
    if(job.grass){
      job.grass=false;grassInit();
      if(!GR.mesh)return;
      object=GR.mesh;material=object.material;object.visible=false;
    }else if(job.probeMeshes&&ENV.scene&&ENV.cube){
      if(!job.probeMeshes.length){
        if(!ENV.local){
          const eye=window.FieldLink?.view?.eye,x=eye?.[0]??G.P.x,z=eye?.[2]??G.P.z;
          reflectionProxy(x,(window.Roads?.groundHeight?.(x,z)??G.hAt(x,z))+7,z,G.scene.getObjectByName("forest-ridge"));
          ENV.local.visible=false;
        }
        job.probeMeshes.push(ENV.sky,ENV.gnd,ENV.local);
      }
      object=job.probeMeshes.pop();material=object.material;
      scene=ENV.scene;camera=ENV.cam.children[0];target=ENV.cube;
      if(!job.probeMeshes.length)job.probeMeshes=null;
    }else{
      const next=job.queue.entries().next();
      if(next.done){cancelTierChange();setTier(job.tier,job.why);return;}
      const [program,draw]=next.value;
      job.queue.delete(program);
      if(!program.program||!R.properties.get(draw.material).currentProgram)return;
      object=draw.object;material=draw.material;
    }
  }
  const previous=R.getRenderTarget();
  tierDraw=Object.create(object);tierDraw.material=material;
  try{
    R.setRenderTarget(target);R.compile(tierBatch,camera,scene);
    // Two-sided transparent materials generate separate front/back programs.
    for(const p of R.properties.get(material).programs.values())if(!job.ready.has(p))job.waiting.add(p);
  }finally{R.setRenderTarget(previous);tierDraw=null;}
}
function prepareTierChange(){
  const job=tierChange;
  try{advanceTierChange(job);}catch(error){
    cancelTierChange();
    if(job.tier==="high")autoPostFailed=true;
    else setTier(job.tier,job.why);
    if(ST.errors++<3)console.warn("[render] tier warmup",error);
  }
}
API.set=function(mode){if(!isQualityMode(mode))return;qualityChosen=true;API.mode=mode;try{localStorage.setItem(LS,JSON.stringify({mode}));}catch(e){}
  if(!R)return;cancelTierChange();autoPostFailed=false;if(mode==="auto"){AUTO.t0=performance.now();AUTO.win=AUTO.n=AUTO.slowT=0;AUTO.lastUp=null;AUTO.lock=false;AUTO.samples=[];if(GOV.on){GOV.block=0;GOV.blockDur=60000;setLevel(2,"auto");}else setTier(MOBILE?"low":"mid","auto");}else{applySub(0);setTier(mode,"user");}};
// 자동: 처음 4초씩 재서 느리면 내리고 넉넉하면 올린다. 30초 뒤에는 아주 느릴 때만 내린다
const AUTO={t0:0,win:0,n:0,lock:false,samples:[],slowT:0,lastUp:null};
function autoStep(rdt,now){if(API.mode!=="auto"||document.hidden)return;
  if(document.getElementById("loading")?.hidden===false){AUTO.t0=now;AUTO.win=AUTO.n=0;return;}
  AUTO.win+=rdt;AUTO.n++;if(AUTO.win<4)return;const fps=AUTO.n/AUTO.win;AUTO.win=0;AUTO.n=0;ST.fps=Math.round(fps*10)/10;
  const age=(now-AUTO.t0)/1000,i=ORDER.indexOf(tier),maxI=ORDER.indexOf(MOBILE?"mid":"high");AUTO.samples.push([Math.round(age),tier,ST.fps]);if(AUTO.samples.length>12)AUTO.samples.shift();
  if(tierChange?.tier==="high"&&fps<45)cancelTierChange();
  if(age<32&&!AUTO.lock){if(fps<26&&i>0){if(AUTO.lastUp===tier)AUTO.lock=true;requestAutoTier(ORDER[i-1],"auto-down "+fps.toFixed(0));}
    else if(fps>52&&i<maxI){AUTO.lastUp=ORDER[i+1];requestAutoTier(ORDER[i+1],"auto-up "+fps.toFixed(0));}}
  else if(fps<17&&i>0){AUTO.slowT+=4;if(AUTO.slowT>=12){AUTO.slowT=0;requestAutoTier(ORDER[i-1],"auto-slow "+fps.toFixed(0));}}else AUTO.slowT=0;}

/* ───────── 11) 매 프레임: index 의 lighting() 다음, 렌더 직전 ───────── */
const V1=new T.Vector3(),V2=new T.Vector3(),V3=new T.Vector3(),V4=new T.Vector3(),UP=new T.Vector3(0,1,0);
const C_RAIN=new T.Color("#8d969e"),C_RAIN_N=new T.Color("#1e2329"),cA=new T.Color(),cB=new T.Color();
/* 눈의 적응: 나무가 우거진 그늘에 들어가면 노출을 최대 2배(한 스톱)까지 올린다(카메라 자동 노출). 화면을 되읽지 않고 카메라 둘레 9m 의 나무 수로 정한다.
   숲과 가로수는 IMP 의 가까운 나무에서, 건물 모듈이 따로 심은 나무(WoodlandTrees 재질)는 adaptScan 이 모은 자리에서 센다.
   카메라가 3m 넘게 움직였을 때만 다시 세고, 25m 넘게 건너뛰면 바로 맞춘다. */
const ADAPT={v:1,to:1,x:1e9,z:1e9,n:-1,pts:[],sig:""};
const _am=new T.Matrix4(),_ap=new T.Vector3(),_as=new T.Vector3(),_aq=new T.Quaternion();
function adaptScan(){
  if(window.Trees?.active)return;
  const sig=G.scene.children.length+"|"+(window.IdleMods?.done?.length||0)+"|"+(window.BuildQueue?.pending||0);
  if(sig===ADAPT.sig)return;ADAPT.sig=sig;
  const skip=new Set(findTrees());for(const L of IMP.list){skip.add(L.near);skip.add(L.far);}
  const pts=[],wood=new Set(["broad","pine","willow"].map(k=>window.WoodlandTrees?.material(k)));
  G.scene.traverse(o=>{
    if(!o.isInstancedMesh||skip.has(o)||o.userData.gwHero||!(wood.has(o.material)||o.geometry.userData.wood||/^woodland-/.test(o.material?.name||"")))return;
    const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();o.updateWorldMatrix(true,false);
    for(let i=0;i<o.count;i++){
      o.getMatrixAt(i,_am);_am.premultiply(o.matrixWorld).decompose(_ap,_aq,_as);
      if((g.boundingBox.max.y-g.boundingBox.min.y)*_as.y>3.5)pts.push(_ap.x,_ap.z);
    }
  });
  ADAPT.pts=pts;ADAPT.n=-1;
}
function adaptStep(dt,c,day){
  const own=window.Trees?.active;let n=own?Trees.stamp:0;for(const L of IMP.list)n+=L.near.count;
  const moved=Math.hypot(c.x-ADAPT.x,c.z-ADAPT.z),first=moved>25;
  if(moved>3||n!==ADAPT.n){
    let w=0;
    if(c.y-G.hAt(c.x,c.z)<5)for(const L of IMP.list){const a=L.near.instanceMatrix.array;
      for(let i=0,e=L.near.count*16;i<e;i+=16){const d=Math.hypot(a[i+12]-c.x,a[i+14]-c.z);if(d<9)w+=1-d/9;}}
    if(own&&c.y-G.hAt(c.x,c.z)<5)w=Trees.shade(c.x,c.z);
    else if(c.y-G.hAt(c.x,c.z)<5)for(let i=0,a=ADAPT.pts;i<a.length;i+=2){const d=Math.hypot(a[i]-c.x,a[i+1]-c.z);if(d<9)w+=1-d/9;}
    ADAPT.to=1+sstep(.5,2.2,w);ADAPT.x=c.x;ADAPT.z=c.z;ADAPT.n=n;
  }
  const to=1+(ADAPT.to-1)*day;ADAPT.v=first?to:ADAPT.v+(to-ADAPT.v)*Math.min(1,dt*1.4);
  return ADAPT.v;
}
let lastT=performance.now(),frameN=0,cloudOff=[0,0],dayCover=-1,dayKey=-1;
function update(cam){const now=performance.now(),rdt=Math.min(0.1,(now-lastT)/1000);lastT=now;frameN++;
  const d=G.dayIdx(),h=G.hourOf();const S=sunAt(d,h),deg=S.el*180/Math.PI,Mo=moonAt(d,h),mdeg=Mo.el*180/Math.PI;
  // 날씨
  const tgt=WX.rain?(WX.heavy?1:0.65):0;WX.k+=(tgt-WX.k)*(WX.snap?1:Math.min(1,rdt*0.9));const k=WX.k;const winter=season()==="winter";WX.snowK+=((winter?k:0)-WX.snowK)*(WX.snap?1:Math.min(1,rdt*0.9));WX.snap=false;
  // 건물 모듈마다 따로 더하던 그늘 채움빛(반구광의 1.4배)은 반구광 하나로 모았다. 벽끼리 주고받는 빛만큼만 남긴다(?fill= 로 되돌려 볼 수 있다)
  if(window.BUILDINGS&&!QS.has("fill"))BUILDINGS.fillK=0.15;
  // 바람
  const gust=Math.sin(now/1000*0.23)*0.5+Math.sin(now/1000*0.61+1)*0.3;WIND.gwTime.value=now/1000;const ws=0.35+0.25*gust+k*0.9;WIND.gwWind.value.set(0.8,0.6,Math.max(0.1,ws),k*0.15);
  // 색 표
  const zen=sample(KC,deg,1,tc[0]),hzA=sample(KC,deg,2,tc[1]),hzS=sample(KC,deg,3,tc[2]),sunC=sample(KC,deg,4,tc[3]),hSky=sample(KC,deg,6,tc[4]),hGnd=sample(KC,deg,7,tc[5]);
  let sunI=sample(KC,deg,5),hemiI=sample(KC,deg,8),expo=sample(KC,deg,9),scat=sample(KC,deg,10);
  const day=clamp((deg+4)/14,0,1),night=1-clamp((deg+10)/8,0,1);
  // 밤 서울 하늘: 지평선이 도시 불빛으로 살짝 주황
  if(night>0){cA.set("#282838");hzA.lerp(cA,night*0.35);hzS.lerp(cA,night*0.35);}
  // 비: 회색으로
  if(k>0.01){const g=cA.copy(C_RAIN_N).lerp(C_RAIN,day);zen.lerp(g,k*0.85);hzA.lerp(g,k*0.85);hzS.lerp(g,k*0.9);sunI*=1-0.85*k;hemiI*=1-0.12*k;scat*=1-k;hSky.lerp(g,k*0.5);}
  // 하늘 셰이더
  const U=SKYU;U.top.value.copy(zen);U.hor.value.copy(hzA);U.sunDir.value.set(S.x,S.y,S.z);
  U.sunCol.value.copy(sunC).multiplyScalar(sstep(-2,1,deg)*(1-k*0.95)*1.2);SU.uSunHaze.value.copy(hzS);SU.uScat.value=scat;SU.uTime.value=now/1000;
  SU.uNight.value=night*(1-k)*(1-0.6*Math.max(0,Mo.y));SU.uMoonDir.value.set(Mo.x,Mo.y,Mo.z);SU.uMoonCol.value.set("#dfe6ff").multiplyScalar(0.9*(1-k)*(0.25+0.75*night));if(window.MoonEcl){const ec=MoonEcl.at(d,h);if(ec>0){const c=SU.uMoonCol.value.multiplyScalar(1-0.75*ec),r=0.9*(1-k)*(0.25+0.75*night),w=ec*ec;c.setRGB(c.r+(0.38*r-c.r)*w,c.g+(0.1*r-c.g)*w,c.b+(0.05*r-c.b)*w);}} // 월식(moon-eclipse.js): 가려질수록 어둡고 다 가리면 붉게
  if(d!==dayKey){dayKey=d;const r=Math.sin(d*12.9898)*43758.5453;dayCover=0.33+0.10*(r-Math.floor(r));/* 하늘의 15~40%, 보통 30% 안팎 */}
  SU.uEye.value.copy(cam.position);
  cloudOff[0]+=rdt*0.00084*(1+k*2);cloudOff[1]+=rdt*0.00054*(1+k*2);
  const cov=lerp(dayCover,0.97,k);SU.uCloud.value.set(cov,cloudOff[0],cloudOff[1],0.6+0.6*k);
  cB.copy(sunC).multiplyScalar(0.62*day+0.04).add(cA.copy(hSky).multiplyScalar(0.42));if(night>0)cB.lerp(cA.set("#2b3346"),night);SU.uCloudLit.value.copy(cB).lerp(cA.copy(C_RAIN).multiplyScalar(0.4+0.6*day),k*0.7);
  SU.uCloudDark.value.copy(SU.uCloudLit.value).multiplyScalar(0.44).lerp(zen,0.22);
  // 안개, 대기 원근
  const fog=G.scene.fog;fog.color.copy(hzA);G.scene.background&&G.scene.background.copy&&G.scene.background.copy(hzA);
  fog.near=lerp(2600,90,k);fog.far=lerp(4200,650,k);
  FA.x=P.post&&postSupported()?1:2;FA.y=0.00032+k*0.0011;FA.z=1/lerp(170,260,k);FA.w=Math.exp(-Math.max(0,cam.position.y)*FA.z);FB.x=S.x;FB.y=S.y;FB.z=S.z;FB.w=scat;
  // In r160 the fog chunk runs AFTER colorspace_fragment. HDR buffers
  // need linear radiance, but a direct canvas needs display-space haze.
  // 화면에 바로 그릴 때는 안개도 하늘과 같은 노출, 같은 톤 곡선을 거쳐야 먼 산이 지평선 색으로 이어진다.
  const linear=P.post&&postSupported(),ex=expo*(1+0.38*k*day)*adaptStep(rdt,cam.position,day);
  const skyFog=linear?hzA:toneJS(hzA,ex,cA).convertLinearToSRGB();
  const sunFog=linear?hzS:toneJS(hzS,ex,cB).convertLinearToSRGB();
  FH.x=skyFog.r;FH.y=skyFog.g;FH.z=skyFog.b;FS.x=sunFog.r;FS.y=sunFog.g;FS.z=sunFog.b;
  // 해, 달빛
  const sun=SUN,hemi=HEMI;const camP=cam.position;
  let L=V1.set(S.x,Math.max(S.y,0.05),S.z).normalize();
  const moonUp=mdeg>-1,moonK=moonUp?sstep(-1,8,mdeg):0;
  if(deg<-3.5&&moonUp){L=V1.set(Mo.x,Math.max(Mo.y,0.08),Mo.z).normalize();sun.color.set("#a9bdf5");sun.intensity=0.55*moonK*sstep(-3.5,-9,deg)*(1-k*0.8);}
  else{sun.color.copy(sunC);sun.intensity=sunI;}
  hemi.color.copy(hSky);hemi.groundColor.copy(hGnd);hemi.intensity=hemiI*(1+0.15*night*moonK);
  // 땅 되튐빛: 햇빛 받은 바닥(반사율 ~0.2)이 그늘진 외벽, 처마 밑을 밝힌다 — 해 반대쪽 흰 콘크리트가 검게 뜨던 것(매시간 2회차)
  if(sunI>0.05&&S.y>0){cB.copy(sunC).multiplyScalar(sunI*S.y*0.16/Math.max(0.3,hemiI));cB.r*=0.95;cB.b*=0.85;hemi.groundColor.add(cB);}
  // 그림자: 카메라가 보는 쪽 앞으로, 확대 정도에 맞춰 범위
  const p=G.P,cd=G.camDist||60;V2.set(p.x-camP.x,0,p.z-camP.z);if(V2.lengthSq()<1e-4)V2.set(0,0,1);V2.normalize();
  const Rr=clamp(Math.max(P.shadowR,cd*1.9),40,P.shadowR*1.8);const ctr=V3.set(p.x+V2.x*Rr*0.35,G.hAt(p.x,p.z),p.z+V2.z*Rr*0.35);
  // 빛 좌표계로 텍셀 단위에 붙이기
  const fw=L,rt=V2.crossVectors(UP,fw);if(rt.lengthSq()<1e-6)rt.set(1,0,0);rt.normalize();const up=V4.crossVectors(fw,rt);const tx=2*Rr/P.shadow;
  const a=Math.round(ctr.dot(rt)/tx)*tx,b=Math.round(ctr.dot(up)/tx)*tx,c=ctr.dot(fw);ctr.copy(rt).multiplyScalar(a).addScaledVector(up,b).addScaledVector(fw,c);
  sun.target.position.copy(ctr);sun.position.copy(ctr).addScaledVector(fw,400);sun.target.updateMatrixWorld();
  const sc=sun.shadow.camera;if(sc.right!==Rr||sc.far!==900){sc.left=-Rr;sc.right=Rr;sc.top=Rr;sc.bottom=-Rr;sc.near=10;sc.far=900;sc.updateProjectionMatrix();}
  sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.025*Rr/100+0.01;
  if(P.shadowEvery>1&&frameN%P.shadowEvery===0)R.shadowMap.needsUpdate=true;
  // 번개 (폭우, 흔들림 줄이기면 끔)
  WX.flash=Math.max(0,WX.flash-rdt*5);if(WX.heavy&&k>0.8&&!winter&&!calm()){WX.nextFlash-=rdt;if(WX.nextFlash<=0){WX.flash=1;WX.nextFlash=7+Math.random()*14;}}
  const fl=WX.flash>0?(WX.flash>0.6||WX.flash<0.3?WX.flash:0.2):0;if(fl>0){hemi.intensity+=fl*1.6;U.top.value.lerp(cA.set("#c8d4ff"),fl*0.5);U.hor.value.lerp(cA,fl*0.4);}
  // 눈: 겨울에 비가 오면 빗줄기 대신 눈송이
  if(WX.snowK>0.03&&G.RAIN){G.RAIN.visible=false;}snowStep(rdt,WX.snowK,camP);
  // 가로등 빛 웅덩이 + 부드러운 헤일로
  poolInit();{const lit=clamp(1-day*1.4,0,1);
    if(POOL.mesh){POOL.mesh.visible=lit>0.02;POOL.mesh.material.opacity=0.14*lit;}
    if(POOL.halo){POOL.halo.visible=lit>0.02;POOL.halo.material.uniforms.uLit.value=lit;POOL.halo.material.uniforms.uScale.value=innerHeight*0.9;}}
  // 노출, 색보정
  R.toneMappingExposure=ex;
  const C=M_COMP.uniforms;C.uExp.value=ex;sample(GC,deg,1,C.uShTint.value);sample(GC,deg,2,C.uHiTint.value);C.uSat.value=sample(GC,deg,3)*(1-0.22*k);C.uCon.value=sample(GC,deg,4);
  C.uBloom.value=sample(GC,deg,5)+0.15*k*night;C.uFlash.value=fl*0.8;C.uVig.value=0.08;
  {V4.copy(camP).addScaledVector(S,1000).project(cam);const inF=V4.z<1&&!(G.P&&G.P.inside);
    C.uSunUV.value.set(V4.x*0.5+0.5,V4.y*0.5+0.5);
    C.uShaft.value=inF?sstep(0.5,5,deg)*(1-0.52*sstep(16,38,deg))*(1-k)*sstep(1.45,0.3,Math.hypot(V4.x,V4.y))*0.82:0;}
  if(k>0.01){C.uShTint.value.lerp(cA.set("#e4ecf4"),k*0.6);C.uHiTint.value.lerp(cA.set("#eef2f6"),k*0.6);}
  CA.x=P.cloudSh*0.70*sstep(3,16,deg)*(1-k);CA.y=cloudOff[0];CA.z=cloudOff[1];CA.w=cov;
  wetStep(rdt,k);roadLift(deg,k);
  API._sky={deg,mdeg,k,day,night};envTick(now,deg,k);}

// Link new detail while the existing ground and building shells can still draw.
// Builders register the real mesh once. No world search or synthetic preview mesh.
function detailShaderWarmup(g,r){
  const jobs=[],reflections=new Set();
  let prepared=new WeakSet();
  let parallel=r.extensions.has("KHR_parallel_shader_compile");
  function release(job){
    if(job.held)job.mesh.layers.enable(0);
    for(const m of job.materials)m.removeEventListener("dispose",job.onDispose);
    job.onReady?.();
  }
  function clear(){
    for(const job of jobs)release(job);
    jobs.length=0;reflections.clear();prepared=new WeakSet();
  }
  r.domElement.addEventListener("webglcontextlost",clear);
  r.domElement.addEventListener("webglcontextrestored",()=>{parallel=r.extensions.has("KHR_parallel_shader_compile");});
  RENDER.prepareDetail=(mesh,{keepVisible=false,onReady}={})=>{
    const material=mesh.material;
    const materials=Array.isArray(material)?material:[material];
    if((!parallel&&keepVisible)||r.xr.isPresenting||r.getContext().isContextLost()||
       !materials.length||materials.some(m=>!m||m.clippingPlanes?.length)||mesh.children.length||mesh.layers.mask!==1)return false;
    const job={mesh,material,materials,held:!keepVisible,programs:null,onReady};
    // Layers leave the builder's hierarchy, visibility/LOD and geometry available
    // to placement tools while excluding this optional mesh from camera and shadow draws.
    if(job.held)mesh.layers.disable(0);
    job.onDispose=()=>{
      const i=jobs.indexOf(job);
      if(i>=0)jobs.splice(i,1);
      release(job);
    };
    for(const m of materials)m.addEventListener("dispose",job.onDispose);
    jobs.push(job);
    return true;
  };
  function reflect(program){
    if(!prepared.has(program)){
      program.getUniforms();
      prepared.add(program);
    }
  }
  function remember(program){
    if(program&&!prepared.has(program))reflections.add(program);
  }
  function reflectNext(){
    if(!reflections.size)return false;
    const program=reflections.values().next().value;
    reflections.delete(program);
    if(!program.program||prepared.has(program))return false;
    if(!program.isReady()){reflections.add(program);return false;}
    reflect(program);
    return true;
  }
  function prepareDetail(){
    if(!jobs.length)return false;
    const job=jobs.shift(),{mesh,material}=job;
    // Without KHR there is no nonblocking completion check. Space the first
    // normal draws of optional layers out and leave required surfaces alone.
    if(!parallel){release(job);return true;}
    const target=r.getRenderTarget(),shadow=r.shadowMap.type,environment=g.scene.environment;
    try{
      if(mesh.material!==material){release(job);return false;}
      if(!job.programs||job.materials.some((m,i)=>m.version!==job.versions[i])||target!==job.target||shadow!==job.shadow||environment!==job.environment){
        r.compile(mesh,g.camera,g.scene);
        // Three r160 links both faces of transparent double-sided materials.
        // Its currentProgram only refers to the last face.
        const programs=new Set();
        for(const m of job.materials){
          const props=r.properties.get(m);
          if(m.transparent&&m.side===T.DoubleSide&&!m.forceSinglePass){
            for(const program of props.programs.values())programs.add(program);
          }else programs.add(props.currentProgram);
        }
        job.programs=Array.from(programs);
        job.versions=job.materials.map(m=>m.version);job.target=target;job.shadow=shadow;job.environment=environment;
      }else{
        const program=job.programs[0];
        if(program.isReady()){
          // Reflect at most one completed program per frame, including diagnostics.
          reflect(program);
          job.programs.shift();
          if(!job.programs.length){release(job);return true;}
        }else{jobs.push(job);return false;}
      }
      jobs.push(job);return true;
    }catch(error){
      release(job);
      console.warn("[render] detail shader warmup",error);
    }
  }
  return {prepareDetail,remember,reflectNext,clear};
}

// Ask Three to link the actual nearby materials before a turn exposes them.
// compile() submits links without reflecting uniforms. This path is useful only
// with KHR_parallel_shader_compile; unsupported contexts use Three's usual draw.
function nearbyShaderWarmup(g,r,remember){
  if(!r.extensions.has("KHR_parallel_shader_compile"))return ()=>{};
  const batch=new T.Group(), radius=230, targets=[], queued=new Set(), center=new T.Vector3();
  let compileMesh;
  let seen=new WeakMap(), nextScan=0, lastX=Infinity,lastZ=Infinity;
  let previousTarget,previousShadow,previousEnvHeight;
  // A facade may own many label and detail children. Compile only the selected
  // meshes, using their real geometry/instancing flags and the world's lights.
  batch.traverse=visit=>visit(compileMesh);
  function reset(){seen=new WeakMap();targets.length=0;queued.clear();nextScan=0;}
  r.domElement.addEventListener("webglcontextrestored",reset);
  function queue(mesh,facade,includeLambert=false){
    if(!mesh?.isMesh||!mesh.layers.test(g.camera.layers)||targets.length>=4)return;
    const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
    const fillFacade=facade&&(mesh===window.SKHall?.mesh||mesh===window.Woosuk?.mesh);
    if(!includeLambert&&!fillFacade&&!materials.some(m=>m?.isMeshStandardMaterial))return;
    // Three r160 sets local clipping planes during the draw, not in compile().
    if(materials.some(m=>!m||m.clippingPlanes?.length||m.transparent&&m.side===T.DoubleSide&&!m.forceSinglePass))return;
    if(facade)window.GfxPlus?.prepareFacade?.(materials,mesh);
    if(materials.every(m=>seen.get(m)===m.version||queued.has(m)))return;
    for(const m of materials)queued.add(m);
    targets.push({mesh,materials,source:mesh.material});
  }
  function submitNext(){
    while(targets.length){
      const {mesh,materials,source}=targets[0];
      const material=materials.find(m=>m&&seen.get(m)!==m.version);
      if(!material||mesh.material!==source||!mesh.layers.test(g.camera.layers)||
         material.clippingPlanes?.length||material.transparent&&material.side===T.DoubleSide&&!material.forceSinglePass){
        targets.shift();
        continue;
      }
      // Three compiles every slot on an array material synchronously. Preserve
      // the real mesh flags while submitting just this slot, without changing a live draw.
      compileMesh=mesh;
      if(Array.isArray(source)){compileMesh=Object.create(mesh);compileMesh.material=material;}
      try{
        r.compile(batch,g.camera,g.scene);
        seen.set(material,material.version);
        remember(r.properties.get(material).currentProgram);
      }finally{compileMesh=null;}
      return true;
    }
    return false;
  }
  const queueLandmark=mesh=>queue(mesh,false);
  return function prepare(){
    const target=r.getRenderTarget(),envHeight=g.scene.environment?.image?.height;
    if(target!==previousTarget||r.shadowMap.type!==previousShadow||envHeight!==previousEnvHeight){
      previousTarget=target;previousShadow=r.shadowMap.type;previousEnvHeight=envHeight;reset();
    }
    const x=g.P.x,z=g.P.z,now=performance.now();
    const moved=Math.hypot(x-lastX,z-lastZ)>=60;
    if(!moved&&submitNext())return true;
    if(!moved&&now<nextScan)return false;
    nextScan=now+120;lastX=x;lastZ=z;
    targets.length=0;queued.clear();
    const nearby=[];
    for(const b of g.B){
      if(!b.mesh||b.collapsed||!b.c)continue;
      const dx=x-b.c[0],dz=z-b.c[1],d2=dx*dx+dz*dz;
      if(d2<radius*radius)nearby.push({b,d2});
    }
    nearby.sort((a,b)=>a.d2-b.d2);
    // The gate, ponds and Kyujanggak use separate meshes outside the facade
    // list. Their first visible draw otherwise links several PBR programs at once.
    if(g.GATE&&Math.hypot(x-g.GATE[0],z-g.GATE[1])<radius){
      queue(window.Sports?.stadiumPrograms,false,true);
      for(const root of [window.GatePlaza?.root,window.Garden?.root,window.KYUJANGGAK?.group]){
        if(targets.length>=4)break;
        root?.traverseVisible(queueLandmark);
      }
      // These two facade meshes cover the mapped/emissive Lambert and Phong
      // programs also used by the museum and law library in the gate sightline.
      for(const mesh of [window.SKHall?.mesh,window.Woosuk?.mesh]){
        if(mesh?.visible)queue(mesh,true);
      }
      // Both engineering towers share the silver facade and glass programs. They
      // enter the gate sightline well outside the normal 230 m facade radius.
      const tower=g.BYDONG?.get("301")?.mesh;
      if(tower?.userData.engTowers==="301")queue(tower,false);
    }
    // Campus parking batches are attached directly to Roads and share PBR paint.
    for(const mesh of window.Roads?.root?.children||[]){
      if(!mesh.isInstancedMesh||!mesh.material?.isMeshStandardMaterial||!mesh.count)continue;
      if(!mesh.boundingSphere)mesh.computeBoundingSphere();
      const sphere=mesh.boundingSphere;center.copy(sphere.center).applyMatrix4(mesh.matrixWorld);
      if(Math.hypot(center.x-x,center.z-z)<=radius+sphere.radius)queue(mesh,false);
    }
    for(const {b} of nearby){
      queue(b.mesh,true);
      // 303 registers its glass and solar panels as siblings of the main facade.
      if(b.dong==="303")for(const mesh of window.B303?.meshes?.group.children||[])queue(mesh,false);
      if(targets.length>=4)break;
    }
    return submitNext();
  };
}

/* ───────── 12) 붙이기 ───────── */
function install(g){G=g;R=g.renderer;
  g.scene.traverse(o=>{if(o.isDirectionalLight&&!SUN)SUN=o;if(o.isHemisphereLight&&!HEMI)HEMI=o;});if(!SUN||!HEMI||!g.skyDome){console.warn("[render] 조명을 못 찾음");return;}
  // 하늘 재질 교체 (기존 uniform 객체 유지)
  SKYU=g.skyDome.material.uniforms;Object.assign(SKYU,SU);const old=g.skyDome.material;
  // Fill only the background, after depth-writing surfaces and before glass.
  // The dome projects to the far plane and never touches the depth buffer.
  g.skyDome.renderOrder=10000;
  SKY=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:SKYU,vertexShader:SKY_VS,fragmentShader:SKY_FS});g.skyDome.material=SKY;old.dispose();
  // 안개를 지수로 바꾸지 않고 선형 Fog 를 '비, 먼 끝' 용으로 남긴다
  if(!g.scene.fog)g.scene.fog=new T.Fog(0xcccccc,2600,4200);
  R.shadowMap.enabled=true;R.toneMapping=T.CustomToneMapping;
  R.domElement.addEventListener("webglcontextrestored",()=>{
    cancelTierChange();autoPostFailed=false;AUTO.lock=false;AUTO.t0=performance.now();AUTO.win=AUTO.n=0;
    ENV.recover=true;ENV.t=-Infinity;ENV.key="";
    // The atlas is rendered, not uploaded. Its pixels were lost with the context.
    if(IMP.on)IMP.recover=true;
  });
  const details=detailShaderWarmup(g,R);
  const warmNearby=nearbyShaderWarmup(g,R,details.remember);
  // Rotate priority between producers. A slow link may still be polled while
  // other work progresses, but only one producer submits or reflects per frame.
  const shaderWork=[details.prepareDetail,details.reflectNext,warmNearby,()=>window.GfxPlus?.prepareNextMaterial?.()];
  let nextShaderWork=0;
  function prepareNearby(){
    for(let i=0;i<shaderWork.length;i++){
      const index=nextShaderWork;nextShaderWork=(index+1)%shaderWork.length;
      try{if(shaderWork[index]())break;}catch(error){
        shaderWork[index]=()=>false;
        console.warn("[render] shader warmup",error);
      }
    }
  }
  PREV=R.render.bind(R);const inner=R.render;
  R.render=function(scene,cam){
    if(window.__gwCtxLost)return;
    if(scene!==G.scene||cam!==G.camera||R.getRenderTarget()!==null)return inner.call(R,scene,cam);
    if(R.xr?.isPresenting){details.clear();return inner.call(R,scene,cam);}
    if(tierChange)prepareTierChange();
    let t0=0;try{update(cam);}catch(e){if(ST.errors++<3)console.warn("[render] update",e);}
    {const nw=performance.now(),rdt=Math.min(0.25,(nw-(R.__gwLast||nw))/1000);if(GOV.on)govStep(rdt,nw);else autoStep(rdt,nw);drsStep(rdt,nw);}R.__gwLast=performance.now();
    if(P.post&&postSupported()){try{t0=performance.now();renderPost(scene,cam,prepareNearby);ST.postMs=lerp(ST.postMs,performance.now()-t0,0.05);return;}catch(e){if(ST.errors++<3)console.warn("[render] post",e);PP.ok=false;R.setRenderTarget(null);}}
    prepareNearby();return gated(inner,scene,cam,null);};
  AUTO.t0=performance.now();BOOT_AT=AUTO.t0;
  const lowDev=!!(navigator.deviceMemory&&navigator.deviceMemory<=4);
  // 거듭 튕긴 뒤에는 이번만 가볍게 연다(black-box.js). 고른 설정은 그대로 두고, 설정에서 품질을 고르면 바로 풀린다
  const wanted=API.mode;API.lighten=n=>{const to=n?["low","ultralow"][n-1]:wanted,cur=n&&isQualityMode(API.mode)&&API.mode!=="auto"&&ORDER.indexOf(API.mode)<ORDER.indexOf(to)?API.mode:to;API.mode=cur;cancelTierChange();if(cur==="auto")setTier(MOBILE||lowDev?"low":"mid","auto");else setTier(cur,"safe");};
  const start=API.mode==="auto"?(MOBILE||lowDev?"low":"mid"):API.mode;const safe=Math.max(window.BlackBox?.safe||0,window.__lean?1:0);/* 가벼운 기기는 자동 품질이 중간으로 올라가 메모리를 두 배로 쓰지 않게 */if(safe)API.lighten(safe);else setTier(start,bootQualitySource);
  let tickP=0,staticFrozen=0,smWas=false;
  function freezeStatic(){
    const sm=!!(G.SM&&G.SM.on);
    if(sm){if(!smWas){smWas=true;for(const b of G.B)if(b.mesh)b.mesh.matrixAutoUpdate=true;}return;}
    if(smWas){smWas=false;staticFrozen=0;}
    const bqPend=window.BuildQueue?BuildQueue.pending:0;
    const scLen=G.scene.children.length;
    if(bqPend>0||staticFrozen===scLen)return;
    staticFrozen=scLen;
    for(const b of G.B){
      const m=b.mesh;
      if(!m||b.collapsed||(!m.matrixAutoUpdate&&m._fy===m.position.y))continue;
      // A builder can arrive after the queue first empties. It reuses the
      // mesh but replaces its ground-relative shell with world coordinates.
      if(m._fy===undefined&&m.geometry?.userData?.campusShell){
        const shell=m.geometry;
        shell.addEventListener("dispose",function release(){
          shell.removeEventListener("dispose",release);
          // GPU 정리만으로도 dispose가 올 수 있다. 아직 임시 건물이면 다음 고정 때 다시 지켜본다.
          m._fy=undefined;
          m.matrixAutoUpdate=true;
          staticFrozen=0;
        });
      }
      m._fy=m.position.y;m.updateMatrix();m.updateMatrixWorld(false);m.matrixAutoUpdate=false;
    }
    for(const nm of ["gwanak-mountain-streams","gwanaksan-summit-landmarks","clubFairTents","gigBoard","siegePoles","siegeFlags"]){
      const g0=G.scene.getObjectByName(nm);if(!g0||g0._gwFrz)continue;g0._gwFrz=true;g0.updateMatrixWorld(true);
      g0.traverse(o=>{if(!o.isSkinnedMesh)o.matrixAutoUpdate=false;});
    }
  }
  setInterval(()=>{if(document.hidden||window.__gwCtxLost)return;try{const nw=performance.now(),age=nw-BOOT_AT,ph=(tickP++)&3;
    if(ph===0){if(age>700){impInit();impTick(false);}}
    else if(ph===1){treeTick();pointsTick();if(age>250&&P.ao)aoTick();}
    else if(ph===2){if(age>1150&&P.grass)grassTick(false);if(age>2500)adaptScan();}
    else{freezeStatic();const refGap=tier==="ultralow"||(MOBILE&&tier==="low")?45000:12000;if(age>1700&&(!REF.n||nw-(REF._t||0)>refGap)){REF._t=nw;refTick();}}
  }catch(e){if(ST.errors++<5)console.warn("[render] tick",e);}},250);treeTick();
  API.releaseTargets=()=>{
    cancelTierChange();
    for(const key of ["rt","b1","b2","b3","b4","ao","aob"]){PP[key]?.dispose();PP[key]=null;}
    PP.w=PP.h=0;PP.ok=null;
    if(g.scene.environment===RENDER.envMap)g.scene.environment=null;
    RENDER.envMap=RENDER.envCube=null;
    ENV.rt?.dispose();ENV.cube?.dispose();ENV.pm?.dispose();
    ENV.rt=ENV.cube=ENV.cam=ENV.pm=ENV.job=null;ENV.t=-Infinity;ENV.key="";
  };
  API.stepDown=(why)=>{const i=ORDER.indexOf(tier);if(i>0)setTier(ORDER[i-1],why||"recover");};
  API.stats=()=>({mode:API.mode,tier,sub:SUBI,gov:GOV.on?GOV.i:null,drs:DRS.scale,dv:window.DistVis&&DistVis.scale,pr:R.getPixelRatio(),fps:ST.fps,shadow:P.shadow,post:!!(P.post&&PP.ok),postMs:Math.round(ST.postMs*10)/10,grass:GR.n,trees:TREES.meshes.length,lampPools:POOL.mesh?POOL.mesh.count:0,env:ENV.n,refl:REF.n,wet:+REF.wet.toFixed(2),adapt:+ADAPT.v.toFixed(2),plantedTrees:ADAPT.pts.length/2,ao:!!(AO.mesh&&AO.mesh.visible),nearTrees:IMP.list.map(L=>L.near.count),impostor:IMP.on,auto:AUTO.samples.slice(-5),why:ST.why,errors:ST.errors,sky:API._sky&&{deg:+API._sky.deg.toFixed(1),moon:+API._sky.mdeg.toFixed(1),rain:+API._sky.k.toFixed(2)}});
  API.sky=()=>({top:SKYU.top.value.clone(),horizon:SKYU.hor.value.clone(),sunHaze:SU.uSunHaze.value.clone(),sunDir:SKYU.sunDir.value.clone(),fog:FA});
  API.settle=()=>{WX.snap=true;};// 테스트, 촬영용: 날씨 전환을 다음 프레임에 끝낸다
  API.TIERS=TIERS;API.ready=true;}
(function wait(n){const g=window.__g;if(g&&g.renderer&&g.scene&&g.camera&&g.skyDome&&g.P&&g.hourOf){try{install(g);}catch(e){console.warn("[render] install",e);API.ready=true;API.error=String(e);}}else if(n<1200)setTimeout(()=>wait(n+1),50);})(0);
})();
