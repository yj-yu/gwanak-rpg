/* trees.js — 캠퍼스 나무를 한데 모아 그린다. window.Trees (2026-12-26)
   나무 자리는 여전히 각 모듈의 InstancedMesh(숲, 가로수, 구역 단장, 정원, 등산로, 건물 앞)가 정한다. 이 파일은 그 행렬을 읽어 자리표에 옮겨 적고,
   원래 메시는 그리지 않게(layers 0) 둔 채 모든 나무를 재질 하나, 그리기 두 번(가지와 잎, 먼 그림판)과 그림자 한 번으로 그린다.
   행렬이 바뀌면(넘어짐, 치우기, 계절마다 다시 채우기) 바뀐 나무만 고쳐 적는다. 충돌과 놀이 규칙은 건드리지 않는다.
   - 모양: trees/trees.bin.gz 의 뼈대 32그루를 tree-grow.js(일꾼)가 세 단계로 키운다. 잔가지 그림 trees/sprays.webp, 껍질 trees/barks.webp. 만드는 도구 tools/trees/
   - 단계: 가까이(접힌 카드, 가는 가지) → 보통(모든 잔가지) → 멀리(셋에 하나, 1.6배). 보통에서 멀리로 갈 때 사라질 잔가지는 줄고 남을 것은 커져 튀지 않는다.
     그 밖은 같은 나무를 여덟 쪽(보통, 높음은 비스듬히 위에서도)에서 구운 그림판. 경계는 점묘로 섞는다
   - 빛: 잔가지마다 하늘이 열린 정도와 쪽(bent normal)을 미리 재어 수관 안 그늘을 낸다. 잎은 앞에서 받고 뒤에서 온 해는 비쳐 보인다. 건물과 다른 나무의 그림자만 그림자 지도에서 읽는다
   - 가로수: 로드뷰로 본 나무와 찻길에서 3m 안의 나무는 밑가지를 쳐 올려 2~3m 아래를 비운다(put 의 CLEAR, 셰이더 tLift). 메시는 그대로다
   - 계절: 종마다 철별 잎 그림과 색(SEASON). 봄 벚꽃과 목련과 칠엽수 꽃대, 여름 배롱나무 꽃, 가을 단풍, 겨울 맨가지. 겨울에는 가지를 더 가늘게까지 키운 모양으로 바꾼다
   Trees.near(x,z,r) 둘레 나무 [{x,y,z,h,d,sp,up(밑가지를 올린 높이 m)}], Trees.set(이름, [{sp,x,y,z,h,w,yaw}]) 직접 심기, Trees.stats(). ?trees=0 이면 옛 모양. 점검 tests/treegrowtest.js, tests/treestest.js, 보기 tests/treeview.html, 메모 project/memory/gwanak-trees.md */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
const API=window.Trees={off:!T||QS.get("trees")==="0",active:false,version:1};
const idle={near:()=>[],set(){},stats:()=>({off:true}),start:()=>false};
if(API.off){Object.assign(API,idle);return;}
const SRC=document.currentScript?.src||location.href,V=(/[?&]v=([^&#]+)/.exec(SRC)||[])[1],ver=V?"?v="+V:"",ART="2",url=(f,own)=>new URL(f,SRC).href+(own?"?a="+ART:ver);// ART: trees/ 그림이나 뼈대를 바꾸면 올린다. 배포마다 바뀌는 v 를 붙이지 않아 다시 받지 않는다
// 휴대폰은 품질이 낮음과 보통을 오르내려도 가벼운 그림과 모양을 계속 쓴다(바꿀 때마다 다시 받고 키우면 끊긴다)
const UA=navigator.userAgent||"",PHONE=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(UA)||/Macintosh/.test(UA)&&navigator.maxTouchPoints>1;
const lowNow=()=>{if(PHONE)return true;const t=window.Render?.tier||window.GFX?.tier;return t?t==="low"||t==="ultralow":QS.get("gfx")==="low";};
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,frac=v=>v-Math.floor(v);
const TABLE_SHIFT=window.MemDiet?.tableShift||10,TW=1<<TABLE_SHIFT,F=12;

/* ───────── 종과 철 ───────── */
const SP=["zelkova","cherry","maple","ginkgo","oak","magnolia","willow","plane","pine","fir","metasequoia","redmaple","buckeye","crape","juniper"],NS=SP.length,ID=Object.fromEntries(SP.map((s,i)=>[s,i]));
const SAME={redmaple:"maple"};// 뼈대를 같이 쓰는 종
const EVER=new Set(["pine","fir","juniper"]),TRIM=new Set(["crape","juniper"]);// TRIM: 사람이 키를 맞춰 다듬는 작은 나무. 숲 안에 있어도 숲 모양으로 키우지 않는다
// 잎 그림 번호는 tools/trees/sprays.py 의 CELLS 순서
const LEAF={zelkova:[0,1],cherry:[2,3],maple:[8,9],ginkgo:[6,7],oak:[10,11],magnolia:[12,12],willow:[15,15],plane:[14,24],pine:[16,17],fir:[18,18],metasequoia:[19,20],redmaple:[8,9],buckeye:[25,25],crape:[27,27],juniper:[29,29]};
const TWIG={zelkova:21,cherry:22,maple:21,ginkgo:23,oak:22,magnolia:23,willow:21,plane:22,pine:16,fir:18,metasequoia:21,redmaple:21,buckeye:23,crape:21,juniper:29},LAYERS=30;
// 껍질: 겹, 가는 결 색과 굵은 결 색(선형). tools/trees/barks.py 가 찍은 값을 종에 맞게 밝기만 고쳤다
const BARK={zelkova:[0,.215,.185,.145,.300,.165,.085],cherry:[1,.150,.122,.098,.190,.112,.066],maple:[6,.150,.136,.112,.165,.128,.088],ginkgo:[2,.150,.132,.106,.166,.130,.080],oak:[3,.135,.120,.100,.165,.112,.074],magnolia:[6,.235,.225,.200,.250,.226,.185],
  willow:[3,.155,.138,.112,.180,.130,.088],plane:[7,.430,.415,.350,.235,.215,.140],pine:[4,.135,.112,.084,.215,.088,.040],fir:[3,.118,.100,.082,.140,.098,.066],metasequoia:[5,.130,.096,.068,.190,.078,.040],redmaple:[6,.150,.136,.112,.165,.128,.088],buckeye:[6,.245,.222,.185,.200,.160,.118],crape:[7,.350,.270,.195,.250,.160,.100],juniper:[5,.150,.100,.066,.205,.105,.055]};
// 철마다 [잎 색들], 한 나무 안에서 섞이는 둘째 색, 섞는 몫, 잎이 남은 몫, [다른 그림], 꽃 [색, 볕 드는 겉가지 가운데 꽃 핀 몫, 그림 겹]
const SEASON={
  spring:{zelkova:[[[.162,.258,.078],[.146,.242,.074]],[.200,.272,.095],.4,1],cherry:[[[.520,.425,.455],[.545,.465,.485],[.495,.385,.425]],[.560,.505,.520],.4,1,[4,5]],maple:[[[.176,.258,.080],[.156,.246,.076]],[.225,.222,.088],.3,1],ginkgo:[[[.176,.278,.082]],[.210,.288,.100],.35,1],
    oak:[[[.170,.250,.088],[.152,.240,.082]],[.210,.260,.105],.4,1],magnolia:[[[.56,.54,.48],[.56,.54,.48],[.56,.54,.50],[.38,.185,.280]],[.58,.52,.49],.3,1,[13,13]],willow:[[[.210,.290,.085]],[.240,.300,.100],.3,1],plane:[[[.168,.262,.085]],[.200,.266,.100],.3,1],
    pine:[[[.082,.122,.050],[.072,.112,.048]],[.110,.130,.052],.3,1],fir:[[[.058,.098,.050]],[.110,.155,.066],.3,1],metasequoia:[[[.170,.250,.075]],[.190,.255,.090],.3,1],redmaple:[[[.200,.042,.034]],[.26,.075,.045],.3,1],
    buckeye:[[[.160,.262,.072],[.148,.246,.068]],[.200,.282,.090],.35,1,,[.66,.63,.52,.90,26]],crape:[[[.205,.205,.074],[.180,.215,.070]],[.260,.130,.060],.45,.90],juniper:[[[.096,.134,.038],[.085,.123,.036]],[.130,.150,.044],.4,1]},
  summer:{zelkova:[[[.104,.160,.044],[.092,.148,.041],[.116,.170,.050]],[.140,.182,.058],.35,1],cherry:[[[.090,.144,.044],[.098,.150,.048]],[.135,.165,.056],.35,1],maple:[[[.108,.170,.048],[.098,.158,.044]],[.145,.182,.060],.35,1],ginkgo:[[[.118,.178,.052]],[.142,.190,.060],.35,1],
    oak:[[[.100,.150,.048],[.090,.140,.045],[.112,.160,.052]],[.135,.172,.066],.35,1],magnolia:[[[.092,.148,.048]],[.125,.170,.064],.35,1],willow:[[[.130,.182,.066]],[.155,.198,.080],.3,1],plane:[[[.110,.162,.054]],[.140,.180,.070],.35,1],
    pine:[[[.074,.114,.048],[.065,.104,.046]],[.098,.122,.050],.3,1],fir:[[[.050,.088,.048]],[.062,.100,.053],.3,1],metasequoia:[[[.120,.172,.052]],[.142,.182,.064],.3,1],redmaple:[[[.120,.030,.028]],[.150,.052,.036],.3,1],
    buckeye:[[[.092,.150,.044],[.084,.140,.042]],[.128,.176,.056],.35,1],crape:[[[.106,.160,.052],[.098,.150,.048]],[.140,.172,.060],.35,1,,[.640,.105,.270,.80,28]],juniper:[[[.081,.116,.034],[.072,.107,.031]],[.107,.129,.038],.4,1]},
  autumn:{zelkova:[[[.285,.135,.050],[.235,.098,.044],[.330,.195,.062],[.205,.148,.052]],[.205,.165,.054],.35,.92],cherry:[[[.325,.112,.046],[.280,.082,.040],[.350,.178,.060]],[.225,.158,.054],.35,.80],maple:[[[.350,.052,.032],[.300,.038,.028],[.375,.098,.040]],[.290,.140,.048],.30,1],ginkgo:[[[.520,.360,.050],[.480,.310,.044]],[.390,.340,.062],.3,.96],
    oak:[[[.26,.145,.050],[.225,.110,.040],[.30,.185,.060]],[.190,.160,.050],.35,.93],magnolia:[[[.32,.225,.062]],[.22,.17,.05],.4,.72],willow:[[[.33,.290,.070]],[.22,.22,.06],.4,.90],plane:[[[.31,.205,.068]],[.20,.17,.05],.4,.86],
    pine:[[[.052,.082,.032],[.046,.074,.031]],[.120,.095,.034],.2,1],fir:[[[.034,.066,.034]],[.044,.076,.038],.3,1],metasequoia:[[[.35,.125,.044],[.30,.095,.034]],[.28,.16,.05],.3,1],redmaple:[[[.300,.034,.026]],[.340,.060,.034],.3,1],
    buckeye:[[[.36,.215,.056],[.33,.150,.046],[.30,.225,.064]],[.21,.180,.054],.4,.86],crape:[[[.37,.085,.036],[.38,.165,.046],[.33,.060,.034]],[.30,.185,.052],.4,.78],juniper:[[[.065,.090,.029],[.058,.082,.028]],[.090,.094,.031],.35,1]},
  winter:{zelkova:[[[.20,.125,.070]],[.17,.11,.06],.4,.012],cherry:[[[.2,.12,.07]],[.17,.11,.06],.4,0],maple:[[[.21,.105,.060]],[.17,.10,.06],.4,.025],ginkgo:[[[.2,.12,.07]],[.17,.11,.06],.4,0],oak:[[[.215,.128,.070],[.185,.108,.060]],[.17,.10,.06],.4,.22],magnolia:[[[.2,.12,.07]],[.17,.11,.06],.4,0],
    willow:[[[.24,.190,.080]],[.2,.16,.07],.4,.05],plane:[[[.23,.145,.080]],[.19,.12,.07],.4,.035],pine:[[[.046,.072,.034],[.041,.066,.033]],[.075,.078,.034],.25,1],fir:[[[.032,.060,.034]],[.040,.066,.036],.3,1],metasequoia:[[[.2,.09,.04]],[.17,.09,.05],.4,.02],redmaple:[[[.21,.09,.05]],[.17,.10,.06],.4,.025],
    buckeye:[[[.2,.12,.07]],[.17,.11,.06],.4,0],crape:[[[.2,.12,.07]],[.17,.11,.06],.4,0],juniper:[[[.058,.072,.028],[.053,.066,.027]],[.086,.074,.031],.4,1]}};
const GLOSS={zelkova:.5,cherry:.7,maple:.5,ginkgo:.35,oak:.75,magnolia:1.2,willow:.6,plane:.5,pine:.45,fir:.55,metasequoia:.3,redmaple:.5,buckeye:.6,crape:.7,juniper:.35},THRU={pine:.22,fir:.16,juniper:.14},FULL={zelkova:1.16,cherry:1.06,ginkgo:1.12,maple:1.05,willow:1.05};// 바늘잎은 빛이 거의 지나지 않는다. FULL: 수관이 성긴 종은 잔가지를 조금 크게
const season=()=>{const s=document.body?.dataset.season;if(s)return s==="fall"?"autumn":s;try{if(window.ASSETS?.season?.cur)return ASSETS.season.cur;}catch(e){}return "spring";};

/* ───────── 공용 값 ───────── */
const v4=n=>Array.from({length:n},()=>new T.Vector4());
const U={uTi:{value:null},uPt:{value:v4(32)},uSp:{value:v4(NS)},uSq:{value:v4(NS)},uSc:{value:v4(NS)},uBl:{value:v4(NS)},uBk:{value:v4(NS*2)},uLod:{value:new T.Vector4(14,20,55,100)},uSpray:{value:null},uBark:{value:null},
  uSunW:{value:new T.Vector3(.4,.8,.4)},uWx:{value:new T.Vector4(0,0,0,0)},gwTime:{value:0},gwWind:{value:new T.Vector4(.8,.6,.35,0)}};// uWx: 젖음, 눈, 단색(점검용), 이음
API.uniforms=U;

/* ───────── 셰이더 ───────── */
const ROW=`uniform highp sampler2D uTi;uniform vec4 uPt[32];uniform vec4 uSp[${NS}];uniform vec4 uSq[${NS}];uniform vec4 uSc[${NS}];uniform vec4 uBl[${NS}];uniform vec4 uLod;uniform vec3 uSunW;uniform vec4 uWx;
vec3 tTurn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 tRgb(float f){int k=int(f+.5);vec3 c=vec3(float((k>>16)&255),float((k>>8)&255),float(k&255))/255.;return c*c;}
vec3 tPetal(int s,float seed){return mix(uBl[s].rgb,vec3(.62,.585,.59),step(.86,fract(seed*13.7)))*(.86+.28*fract(seed*5.3));}// 꽃잎 색: 나무마다 조금씩 다르고 일곱에 하나는 흰 꽃
float tReach(vec3 at,float up,float k){return distance(cameraPosition,at+vec3(0.,up*.5,0.))/k;}
// 길가 나무의 밑가지 치기(put 의 CLEAR): 맨 아래 잎의 높이 b 를 c 로 올린다. 그 아래 줄기는 늘고, 위로 LIFT_UP 배까지의 수관은 그만큼 눌리며 줄기 쪽으로 당겨진다. 그 위는 그대로
#define LIFT_UP 3.2
#define LIFT_IN .62
float tClear(int bits,float sy){return float((bits>>18)&63)*.1/sy;}
`;
const FADE=`float tNoise(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`;
// 덮음을 화소 크기의 알갱이로 바꾸는 문턱(hashed alpha testing, Wyman 과 McGuire 2017). 알갱이가 화면이 아니라 잎 그림에 붙어 있어 걸을 때 자글거리지 않고,
// 잎이 한 화소보다 작아져도 카드가 큰 잎 한 장으로 뭉치지 않는다. 여러 번 뜨지 않는(MSAA 없는) 화면의 먼 그림판이 쓴다
const HASH=`float tHash(vec2 uv,float seed){
  vec2 w=max(abs(dFdx(uv)),abs(dFdy(uv)));float s=-log2(max(max(w.x,w.y),1e-5)),k=floor(s),f=s-k,g=exp2(k);vec2 o=floor(seed*vec2(937.,431.));
  float x=mix(tNoise(floor(uv*g)+o),tNoise(floor(uv*g*2.)+o),f),a=min(f,1.-f)+1e-3,b=1.-a;
  return clamp(x<b?(x<a?x*x/(2.*a*b):(x-.5*a)/b):1.-(1.-x)*(1.-x)/(2.*a*b),.05,1.);
}
`;
const VERT=ROW+`uniform highp usampler2D uTo;uniform int uTb;uniform float gwTime;uniform vec4 gwWind;
attribute vec4 aP;attribute vec4 aA;attribute vec4 aN;attribute vec2 aU;
varying vec3 vTu;varying vec4 vTc;varying vec4 vTn;varying vec3 vTm;flat varying vec4 vTk;flat varying vec4 vTj;
vec3 tPos,tNor,tShift;
vec3 tLift(vec3 p,float b,float c){float t=b+LIFT_UP*(c-b),k=clamp((p.y-b)/(t-b),0.,1.),r=length(p.xz),s=r>.4?(.4+(r-.4)*mix(LIFT_IN,1.,smoothstep(0.,1.,k)))/r:1.;return vec3(p.x*s,p.y>=t||p.y<0.?p.y:p.y<b?p.y*c/b:mix(c,t,k),p.z*s);}
void treeLoad(){
#ifdef TREE_MD
  int first=int(texelFetch(uTo,ivec2((uTb+gl_DrawID)&${TW-1},(uTb+gl_DrawID)>>${TABLE_SHIFT}),0).r)+gl_InstanceID;
#else
  int first=uTb+gl_InstanceID;
#endif
  int id=int(texelFetch(uTo,ivec2(first&${TW-1},first>>${TABLE_SHIFT}),0).r)*3;
  vec4 a=texelFetch(uTi,ivec2(id&${TW-1},id>>${TABLE_SHIFT}),0),b=texelFetch(uTi,ivec2((id+1)&${TW-1},(id+1)>>${TABLE_SHIFT}),0),c=texelFetch(uTi,ivec2((id+2)&${TW-1},(id+2)>>${TABLE_SHIFT}),0);
  int bits=int(round(a.w)),part=bits&63,sp=(bits>>6)&15;float seed=float((bits>>10)&255)/256.;vec4 pt=uPt[part],S=uSp[sp],Q=uSq[sp];
  vec3 k=vec3(c.x,b.w,c.x);vec4 q=vec4(b.xyz,sqrt(max(0.,1.-dot(b.xyz,b.xyz))));
  int w=int(aP.w+.5);bool leaf=(w&1)==1;float order=float((w>>3)&255)/255.;vec3 p=aP.xyz/1500.;float clear=tClear(bits,b.w);bool cut=clear>pt.z;
#if defined(T_SHADE)
  float d=0.,t=1.;
#elif defined(T_BAKE)
#ifdef T_LOW
  float d=0.,t=1.;// 저품질은 그림판으로 바뀌기 직전의 성긴 단계를 그대로 굽는다
#else
  float d=0.,t=0.;
#endif
#else
  float d=tReach(a.xyz,pt.x*b.w,c.w),t=clamp((d-uLod.y)/(uLod.z-uLod.y),0.,1.);
#endif
  vTk=vec4(0.);vTj=vec4(0.);vec2 lUv=vec2(.5);
  if(leaf){
    float rank=aA.w/32767.,keep=rank<.3335?1.:clamp((1.12-.80*t-rank)/.10,0.,1.),size=keep*mix(1.,1.62,t)*clamp(pow(b.w,-.45),.85,2.8)*Q.w;
    vec3 at=aA.xyz/1500.;if(cut&&fract(order*3.77+seed*7.)>mix(.42,1.,(at.y-pt.z)/(LIFT_UP*(clear-pt.z))))size=0.;// 눌려서 빽빽해진 만큼 솎는다
    vec3 to=cut?tLift(at,pt.z,clear):at;p=to+(p-at)*size;
    bool on=order<S.w;float layer=on?((w&2)==2?S.y:S.x):S.z;
    if(!on&&fract(order*7.13+seed)>.72)p=to;// 맨 잔가지는 조금 성글게
    // 색은 카드마다가 아니라 가지 무리(약 2m)마다 달라진다. 카드마다 다르면 카드 하나가 큰 잎 하나로 읽힌다
    vec3 w3=at*vec3(1.5,1.9,1.5)+seed*vec3(40.,23.,31.);float gr=.5+.5*sin(w3.x+1.7*sin(w3.y*.8+w3.z))*sin(w3.z+1.3*sin(w3.x*.7+w3.y));
    float two=smoothstep(.45,.80,gr+.16*(fract(order*17.31+seed*3.7)-.5))*uSc[sp].w;vec3 col=mix(tRgb(c.y),uSc[sp].rgb,two);
    col*=(.90+.14*gr+.10*fract(order*31.7+seed))*mix(vec3(1.02,1.,.96),vec3(.98,1.,1.03),fract(order*11.3+seed*5.));
    vTj=vec4(uBk_a(sp),on?1.:0.);
    // 볕이 드는 겉가지 끝에 핀 꽃(배롱나무, 칠엽수). vTj 는 꽃잎 색, w 2 가 꽃 달린 칸이라는 표시
    float bl=fract(uBl[sp].w)*(sp==${ID.buckeye}&&w<2048?0.:1.);if(on&&bl>0.&&fract(order*5.77+seed*3.1)<bl*smoothstep(.28,.72,aN.w)){layer=floor(uBl[sp].w);vTj=vec4(tPetal(sp,seed),2.);
#ifdef T_BAKE
      vTj.rgb=col;
#endif
    }
    vTu=vec3(aU/8192.,layer);vTc=vec4(col,aN.w);vTk=vec4(1.,Q.y,Q.z,order);
#ifdef T_LOW
    // 성긴 단계의 카드는 1.6배로 커진다. 그림은 키우지 않고 이어 붙여 잎이 제 크기로 남게 한다(고품질은 그 거리에서 잎이 한 화소보다 작다)
    lUv=vTu.xy;vTu.xy=(vTu.xy-vec2(.5,0.))*mix(1.,sp>=${ID.pine}&&sp<=${ID.metasequoia}||sp==${ID.willow}||sp==${ID.juniper}||vTj.w>1.5||layer==4.||layer==5.||layer==13.?1.:1.62,t)+vec2(.5,0.);// 바늘잎, 버들, 꽃송이는 카드가 곧 한 덩이라 같이 키운다
#endif
  }else{
    float rc=float((w>>3)&255)/34.;
    vTu=vec3(aU.x/8192.,aU.y/1024.,Q.x);vTc=vec4(uBk_a(sp),aN.w);vTk=vec4(0.,smoothstep(2.6,5.2,rc),p.y/pt.x,sp==8?1.:0.);vTj=vec4(uBk_b(sp),p.y);if(cut)p=tLift(p,pt.z,clear);
  }
  vec3 P=tTurn(q,p*k),n=tTurn(q,normalize(aN.xyz));
  // 바람: 온 나무가 천천히 기울고, 가지가 흔들리고, 잎 끝이 떤다
  float y=max(p.y*k.y,0.),ph=gwTime*1.25+a.x*.045+a.z*.037,out1=length(p.xz)*k.x,st=gwWind.z;
  float sway=((.55+.45*sin(ph*.37))*(sin(ph)*.7+sin(ph*2.7+seed*6.)*.3)+gwWind.w)*st;
  P.xz+=gwWind.xy*sway*y*y*.0030;
  P+=vec3(sin(ph*1.9+p.x*1.3+seed*9.),.7*sin(ph*2.3+p.z*1.1+seed*4.),cos(ph*1.7+p.y*1.2))*min(out1*.012+y*.0016,.05)*st;
  if(leaf)P+=vec3(sin(gwTime*4.6+order*40.+a.x),cos(gwTime*4.1+order*60.),sin(gwTime*5.2+order*23.))*.022*st*(aU.y/8192.);
  tPos=P+a.xyz;tNor=n;vTn=vec4(n,d);vTm=vec3(c.z,lUv);
  // 제 수관이 드리운 그늘은 위의 하늘 열림이 맡는다. 그림자 지도는 해 쪽으로 수관을 벗어난 자리에서 읽어 건물과 다른 나무의 그늘만 받는다
  tShift=vec3(0.);
  if(leaf){float lo=cut?max(pt.w,clear):pt.w;vec3 R=vec3(pt.y*k.x*.90,max(1.,(pt.x-lo)*.55*k.y),pt.y*k.x*.90)*1.06,o=(P-tTurn(q,vec3(0.,(pt.x+lo)*.5*k.y,0.)))/R,l=uSunW/R;float A=dot(l,l),B=dot(o,l),D=B*B-A*(dot(o,o)-1.);tShift=uSunW*(D>0.?clamp((sqrt(D)-B)/A,0.,22.)+.25:.25);}
}`;
// gwPass: 뒤에서 온 해가 비칠 때 잎은 노란빛을 띠고 꽃잎은 제 빛 그대로
const LIT=`
float gwA=1.,gwSky=1.,gwGloss=0.,gwLeaf=0.,gwMean=1.;vec3 gwCol=vec3(1.);vec3 gwOpen=vec3(0.,1.,0.),gwThru=vec3(0.);
vec3 gwPass(vec3 c){return c*mix(vec3(1.25,1.22,.55),vec3(1.04,1.,1.),smoothstep(.6,.88,c.b/max(c.g,1e-4)));}
// 잎: 앞면은 해를 받고, 해가 뒤에 있으면 빛이 비쳐 나온다. 수관이 스스로 가리는 그늘은 열린 쪽(gwOpen)과 열린 정도(gwSky)로
void treeLight(const in IncidentLight light,const in vec3 at,const in vec3 n,const in vec3 eye,const in vec3 coat,const in LambertMaterial m,inout ReflectedLight r){
  vec3 L=light.direction;float c=dot(n,L);
#ifdef T_LOW
  float under=mix(.20,1.,gwSky*gwSky);
#else
  float under=mix(.55,1.,gwSky);
#endif
  if(gwLeaf<.5){r.directDiffuse+=saturate(c)*under*light.color*BRDF_Lambert(m.diffuseColor);return;}
  float o=dot(gwOpen,L),vis=exp(-1.15*(1.-o))*mix(.50,1.,smoothstep(.05,.75,gwSky)),e=dot(eye,L);// 수관을 지나온 길이만큼 옅어진다
  // 가까이는 잎 한 장씩, 멀면 온갖 쪽을 보는 잎의 평균: 해를 등지면 비친 빛, 해를 마주 보면 지나온 빛
  float front=mix(max(c,0.)*1.15+.26*saturate(o*.55+.45),.56*(.66+.34*e)+.16*saturate(o),gwMean),back=mix(max(-c,0.)*1.15+.10,.62*(.50-.50*e),gwMean);
  r.directDiffuse+=light.color*vis*(front*BRDF_Lambert(m.diffuseColor)+back*gwThru*RECIPROCAL_PI);
#ifndef T_LOW
  vec3 h=normalize(L+eye);r.directDiffuse+=light.color*vis*gwGloss*(1.-gwMean)*(.040*pow(saturate(dot(n,h)),24.)*step(0.,c));
#endif
}
`;
const AMBIENT=`#include <aomap_fragment>
{float s=gwSky;reflectedLight.indirectDiffuse*=mix(.46,1.05,s*(.7+.3*s));
#ifndef T_LOW
if(gwLeaf>.5)reflectedLight.indirectDiffuse*=1.+(1.-gwMean)*.42*dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.));
#endif
#if NUM_DIR_LIGHTS > 0
if(gwLeaf>.5)reflectedLight.indirectDiffuse+=directionalLights[0].color*diffuseColor.rgb*(mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3333))),.45)*.46+.012)*(1.-.5*s)*smoothstep(-.2,.3,dot(directionalLights[0].direction,mat3(viewMatrix)*vec3(0.,1.,0.)));
#endif
}`;
const SNOW=`{float s=uWx.y*smoothstep(.15,.75,gwUp+(gwN1-.5)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.90),s*gwSnow);}`;
const FRAG=`
uniform highp sampler2DArray uSpray;uniform highp sampler2DArray uBark;uniform vec4 uLod;uniform vec4 uWx;
varying vec3 vTu;varying vec4 vTc;varying vec4 vTn;varying vec3 vTm;flat varying vec4 vTk;flat varying vec4 vTj;
`+FADE+LIT+`
vec3 gwNm=vec3(0.);
void treeSurface(){
  gwLeaf=vTk.x;gwSky=vTc.a;vec3 V=normalize(vViewPosition);float D=length(vViewPosition);
#ifndef T_BAKE
  float far=smoothstep(uLod.w*.86,uLod.w,vTn.w);if(far>0.&&tNoise(gl_FragCoord.xy)<far)discard;
  if(vTm.x>0.&&tNoise(gl_FragCoord.yx+17.)<smoothstep(vTm.x*.84,vTm.x,D))discard;
#endif
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  if(gwLeaf>.5){
    vec4 t=texture(uSpray,vTu);vec3 cn=normalize(cross(dx,dy));// 카드 면, 보는 쪽
    if(dot(cn,V)<0.)cn=-cn;
    float a=t.a;
#ifdef T_LOW
    a*=smoothstep(0.,.08,min(min(vTm.y,1.-vTm.y),1.-vTm.z));// 이어 붙인 그림이 카드 가장자리에서 곧게 잘리지 않게
#endif
#if !defined(T_BAKE)||defined(T_LOW)
    float side=dot(cn,V),show=smoothstep(.11,.42,side);// 옆에서 본 카드의 줄과 눈앞을 가리는 잎은 지운다
#ifdef T_COVER
    float when=mix(.24,.42,fract(vTk.w*13.7));show=mix(smoothstep(when-.03,when+.03,side),show,smoothstep(7.,15.,D));// 가까이는 카드마다 남기거나 지운다. 옅게 비치면 잎이 점무늬로 보인다
#endif
    a*=show*smoothstep(.45,1.3,D);
#endif
#if defined(T_BAKE)
#ifdef T_LOW
    if(a<.5)discard;
#else
    // 세 배로 찍은 아홉 화소가 가까운 나무의 MSAA 표본처럼 겹쳐 쌓이게 한다(앞 카드가 뒤 카드를 가리는 정도가 같아야 밝기가 이어진다)
        vec2 q=mod(floor(gl_FragCoord.xy),3.);a=a*1.45+(tNoise(floor(gl_FragCoord.xy/3.)+vTk.w*vec2(937.,431.))-.5)*1.05*smoothstep(0.,.22,a);if(a<(q.x+q.y*3.+.5)/9.)discard;
#endif
#elif defined(T_COVER)
    // 가까이는 잎 가장자리를 또렷이, 화소보다 잘아지면 덮은 만큼만 비치게(카드마다 다른 점묘로 겹쳐 쌓인다)
    vec2 fw=fwidth(vTu.xy);gwMean=smoothstep(.0075,.0270,max(fw.x,fw.y));float hard=clamp((a-.5)/max(fwidth(a),1e-4)+.5,0.,1.);
    a=mix(hard,clamp(a*1.45+(tNoise(gl_FragCoord.xy+vTk.w*vec2(937.,431.))-.5)*1.05*smoothstep(0.,.22,a),0.,1.),gwMean);if(a<.05)discard;gwA=a;
#else
    if(a<.5)discard;// 작은 밉은 tree-grow.js 가 덮은 만큼의 얼룩으로 구워 두었다
#endif
#ifndef T_COVER
    gwMean=smoothstep(.0075,.0270,max(fwidth(vTu.x),fwidth(vTu.y)));
#endif
    float leafy=smoothstep(.22,.29,t.r),v=max(t.r-.30,.12)*2.59;
    float fl=step(1.5,vTj.w);vec3 bk=mix(vTj.rgb,vTc.rgb*.8,fl);// 꽃 칸(sprays.py 의 -bloom)은 잎을 어둡게, 꽃잎을 밝게 적어 둔 것이라 밝기로 가른다
    vec3 leaf=vTc.rgb*v*(1.+.62*fl),twig=mix(bk*t.r*4.,mix(bk,vTc.rgb,.62)*(.30+t.r*1.9),min(vTj.w,1.));
#ifdef T_LOW
    fl*=smoothstep(.62-.13*gwMean,.72-.13*gwMean,t.r);// 작은 밉에서는 꽃잎과 잎의 밝기가 섞인다
#else
    fl*=smoothstep(.62,.72,t.r);
#endif
    leaf=mix(leaf,vTj.rgb*v*.64,fl);// 잎 달린 햇가지는 푸르스름하고 잎보다 조금 어둡다(까맣게 두면 큰 잎의 잎맥처럼 보인다)
    gwCol=mix(twig,leaf,leafy);gwThru=gwPass(leaf)*vTk.z*leafy;gwGloss=vTk.y*leafy*(1.-fl);
#ifndef T_LOW
    // 잎 하나하나의 기울기: 그림 자리의 화면 미분으로 카드의 오른쪽과 위쪽을 찾는다
    vec2 ux=dFdx(vTu.xy),uy=dFdy(vTu.xy);float det=ux.x*uy.y-uy.x*ux.y;vec3 tx=(dx*uy.y-dy*ux.y),ty=(dy*ux.x-dx*uy.x);tx=normalize(tx*sign(det));ty=normalize(ty*sign(det));
    vec2 b=t.gb*2.-1.;vec3 ln=normalize(tx*b.x+ty*b.y+cn*sqrt(max(.04,1.-dot(b,b))));
    ln=normalize(ln+normalize(vNormal)*.35*(step(0.,dot(ln,normalize(vNormal)))*2.-1.));gwNm=normalize(mix(ln,normalize(vNormal)+V*.35,gwMean));
#else
    gwNm=normalize(normalize(vNormal)+V*.35);
#endif
  }else{
    vec4 t=texture(uBark,vTu);float k=vTk.y,lum=mix(1.,t.r*2.,.35+.65*k),hue=t.a*k;
    vec3 c=mix(vTc.rgb,vTj.rgb,hue)*lum;
    if(vTk.w>.5){float u=smoothstep(.22,.52,vTk.z+(t.a-.5)*.16);c=mix(c,vec3(.300,.128,.062)*mix(1.,lum,.7),u*.85);}// 적송은 위로 갈수록 붉다
    c*=mix(vec3(1.),vec3(.72,.82,.62),(1.-smoothstep(.1,1.1,vTj.w))*.55);// 밑동은 젖고 이끼가 낀다
    gwCol=c*(1.-uWx.x*.42);
    vec3 n=normalize(vNormal);
#ifndef T_LOW
    vec2 ux=dFdx(vTu.xy),uy=dFdy(vTu.xy);vec3 a1=cross(dy,n),a0=cross(n,dx),bt=a1*ux.x+a0*uy.x,bb=a1*ux.y+a0*uy.y;float m=max(dot(bt,bt),dot(bb,bb));
    if(m>0.)n=normalize(n+(bt*(t.g*2.-1.)+bb*(t.b*2.-1.))*inversesqrt(m)*k*1.1);
#endif
    gwNm=n;
  }
}`;
// 구울 때: 밝기(가지 0.22 아래, 잎 0.42 위에 잎 밝기 x 하늘 열림), 앞에서 본 열린 쪽, 덮음
const BAKE=`{vec3 n=normalize(vNormal);float l;if(gwLeaf>.5&&vTj.w>.5){float v=dot(gwCol,vec3(.3333))/max(1e-4,dot(vTc.rgb,vec3(.3333)));l=.42+.58*clamp(v*.775*(.42+.58*gwSky),0.,1.);}
else l=.22*clamp(dot(gwCol,vec3(.3333))/max(1e-4,dot(gwLeaf>.5?vTj.rgb:vTc.rgb,vec3(.3333)))*.55*(.5+.5*gwSky),.08,1.);
gl_FragColor=vec4(l,n.x*.5+.5,n.y*.5+.5,1.);}`;
// 그림판이 담는 높이: 꼭대기 잔가지는 적어 둔 키보다 조금 위로 나온다(성긴 단계의 커진 카드는 더)
const farUp=low=>low?1.10:1.05;
const FARV=ROW+`uniform vec4 uCell;varying vec4 vFu;varying vec4 vFv;varying vec4 vFw;varying vec3 vFr;varying vec3 vFt;varying vec3 vFc;flat varying vec4 vFs;flat varying vec4 vFl;flat varying vec3 vFb;varying vec2 vFd;vec3 tPos,tNor;
void farLoad(){
  int id=gl_InstanceID*3;vec4 a=texelFetch(uTi,ivec2(id&${TW-1},id>>${TABLE_SHIFT}),0),b=texelFetch(uTi,ivec2((id+1)&${TW-1},(id+1)>>${TABLE_SHIFT}),0),c=texelFetch(uTi,ivec2((id+2)&${TW-1},(id+2)>>${TABLE_SHIFT}),0);
  tPos=vec3(0.);tNor=vec3(0.,1.,0.);vFu=vFv=vFw=vec4(0.);vFr=vFt=vFc=vec3(0.);vFs=vFl=vec4(0.);vFb=vec3(0.);vFd=vec2(0.);
  if(b.w<=0.){gl_Position=vec4(2.);return;}
  int bits=int(round(a.w)),part=bits&63,sp=(bits>>6)&15;float seed=float((bits>>10)&255)/256.;vec4 pt=uPt[part];float d=tReach(a.xyz,pt.x*b.w,c.w);
  if(d<uLod.w*.86){gl_Position=vec4(2.);return;}
  vec4 q=vec4(b.xyz,sqrt(max(0.,1.-dot(b.xyz,b.xyz)))),qi=vec4(-q.xyz,q.w);vec3 mid=a.xyz+tTurn(q,vec3(0.,pt.x*b.w*.5,0.)),l=tTurn(qi,normalize(cameraPosition-mid));
  float az=atan(l.x,l.z)/6.2831853*8.,el=clamp(asin(clamp(l.y,-1.,1.)),0.,1.05),k=floor(az),f=az-k,ca=cos(az*.78539816),sa=sin(az*.78539816),ce=cos(el),se=sin(el);
  vec3 right=vec3(ca,0.,-sa),up=vec3(-sa*se,ce,-ca*se),to=vec3(sa*ce,se,ca*ce);
  float W=pt.y*1.02,H=pt.x*.5*FAR_UP,top=H*ce+W*se*uCell.z;if(uCell.z<.5)top=H*max(ce,.5);
  vec2 e=position.xy*2.;vec3 sc=vec3(c.x,b.w,c.x),p=vec3(0.,H,0.)+right*e.x*W+up*e.y*top;
  tPos=tTurn(q,p*sc)+a.xyz;
  float u=e.x*.5+.5,y0=.5+.5*e.y*top/(H*max(ce,.5)),y1=.5+.5*e.y*top/((H+W)*.70711),w=uCell.z*smoothstep(.30,.72,el);
  vFu=vec4(u,y0,y1,w);vFv=vec4(mod(k,8.),mod(k+1.,8.),float(part),smoothstep(.25,.75,f));float clear=tClear(bits,b.w);vFw=clear>pt.z?vec4(pt.z*.5/H,clear*.5/H,.4/W,d):vec4(0.,0.,0.,d);
  vFr=tTurn(q,right);vFt=tTurn(q,up);vFc=tRgb(c.y)*mix(vec3(1.),uSc[sp].rgb/max(vec3(.01),tRgb(c.y)),.32*uSc[sp].w);
  vFs=vec4(sp>=8&&sp<=9?.0:1.,seed,uSq[sp].z,uSp[sp].w);vFb=uBk_a(sp);vFd=vec2(c.z,0.);vFl=vec4(tPetal(sp,seed),fract(uBl[sp].w)*(sp==${ID.buckeye}?.12:.85));
}`;
const FARF=`#define LIFT_UP 3.2
#define LIFT_IN .62
uniform highp sampler2D uFar;uniform vec4 uCell;uniform vec4 uLod;uniform vec4 uWx;
varying vec4 vFu;varying vec4 vFv;varying vec4 vFw;varying vec3 vFr;varying vec3 vFt;varying vec3 vFc;flat varying vec4 vFs;flat varying vec4 vFl;flat varying vec3 vFb;varying vec2 vFd;
`+FADE+HASH+LIT+`
vec4 farCell(float col,float row,vec2 uv,vec2 gx,vec2 gy){vec2 o=vec2(col,row);vec4 t=textureGrad(uFar,(o+clamp(uv,.006,.994))*uCell.xy,gx,gy);return t*step(0.,uv.y)*step(uv.y,1.)*step(abs(uv.x-.5),.5);}
// 밑가지를 올린 나무(tLift 를 거꾸로): 그림판에서 읽을 자리를 옮긴다
vec2 farLift(vec2 u,vec3 l){float b=l.x,c=l.y,t=b+LIFT_UP*(c-b),k=clamp((u.y-c)/(t-c),0.,1.),s=abs(u.x*2.-1.);s=s>l.z?l.z+(s-l.z)/mix(LIFT_IN,1.,smoothstep(0.,1.,k)):s;return vec2(.5+.5*sign(u.x-.5)*s,u.y>=t||u.y<0.?u.y:u.y<c?u.y*b/c:mix(b,t,k));}
vec3 gwNm=vec3(0.);
void treeSurface(){
  float far=smoothstep(uLod.w*.86,uLod.w,vFw.w);if(tNoise(gl_FragCoord.xy)>=far)discard;
  if(vFd.x>0.&&tNoise(gl_FragCoord.yx+17.)<smoothstep(vFd.x*.84,vFd.x,length(vViewPosition)))discard;
  vec2 u0=vFu.xy,u1=vFu.xz,g0=dFdx(u0)*uCell.xy,g1=dFdy(u0)*uCell.xy;float part=vFv.z*(uCell.z>.5?2.:1.),w=vFu.w;
  vec2 ul=vFw.y>0.?farLift(u0,vFw.xyz):u0;vec4 t=w<.99?mix(farCell(vFv.x,part,ul,g0,g1),farCell(vFv.y,part,ul,g0,g1),vFv.w):vec4(0.);
  if(w>.01)t=mix(t,mix(farCell(vFv.x,part+1.,u1,g0,g1),farCell(vFv.y,part+1.,u1,g0,g1),vFv.w),w);
  // 작은 밉에서 옅어진 덮음을 되돌린다
  float px=max(length(g0/uCell.xy*uFarPx),length(g1/uCell.xy*uFarPx)),a=t.a*(1.+.30*clamp(log2(max(px,1.)),0.,4.));
#ifdef T_COVER
  a=clamp(t.a*mix(1.55,1.12,smoothstep(.26,.36,t.r))+(tNoise(gl_FragCoord.xy+vFs.y*vec2(937.,431.))-.5)*.30*smoothstep(0.,.2,t.a)*(1.-smoothstep(.75,1.,t.a)),0.,1.);if(a<.05)discard;gwA=a;
#else
  float grain=tHash(u0*.5,vFs.y);if(a<mix(.30+.64*grain,.26+.40*grain,smoothstep(.26,.36,t.r)))discard;// 덮은 만큼만 알갱이로 남긴다(한 값으로 자르면 겨울 수관이 까만 덩어리, 여름 수관이 매끈한 덩어리가 된다)
#endif
  float leafy=smoothstep(.26,.36,t.r);gwLeaf=step(.5,leafy);
  // 구울 때 밝기에 하늘 열림을 곱해 두었다. 잎 밝기는 고르다고 보고 열림을 되찾는다
  float x=max(t.r-.42,0.)*4.4;gwSky=mix(.60,clamp((x-.42)/.58,0.,1.),leafy);
  vec3 leaf=vFc*mix(1.02,1.16,smoothstep(.6,.88,vFc.b/max(vFc.g,1e-4)))*mix(1.,x*1.2,.30);
  if(vFl.w>0.){vec2 g=u0*vec2(31.,27.),i=floor(g),f=fract(g)-.5;float h=fract(sin(dot(i,vec2(12.9898,78.233))+vFs.y*37.)*43758.547);// 먼 꽃: 볕 드는 겉에 꽃송이만 한 점으로
    leaf=mix(leaf,vFl.rgb*mix(.62,.95,x),step(h,vFl.w*smoothstep(.16,.60,gwSky))*smoothstep(.62,.36,length(f)));}
  gwCol=mix(vFb*min(t.r,.22)*5.6*(1.-uWx.x*.35),leaf,leafy);gwThru=gwPass(leaf)*vFs.z*leafy;
  vec2 b=t.gb*2.-1.;vec3 to=normalize(cross(vFr,vFt)),n=normalize(vFr*b.x+vFt*b.y+to*sqrt(max(.02,1.-dot(b,b))));
#ifdef T_LOW
  // 성긴 카드 하나가 그림판에서 밝거나 어두운 한 조각이 되지 않게 수관의 둥근 면 쪽으로 고르게
  n=normalize(n+.9*normalize(vFr*(u0.x*2.-1.)+vFt*(u0.y*1.6-.6)+to*.7));gwSky=mix(.62,gwSky,.72);
#endif
  gwOpen=normalize(mat3(viewMatrix)*n);gwNm=gwOpen;
}`;
const barkFn="uniform vec4 uBk["+NS*2+"];\nvec3 uBk_a(int s){return uBk[s*2].rgb;}vec3 uBk_b(int s){return uBk[s*2+1].rgb;}\n";
let MD=null,patched=false;
function prepareGL(r){
  if(patched)return;patched=true;const gl=r.getContext();if(QS.get("treemd")!=="0")MD=gl.getExtension("WEBGL_multi_draw");if(!MD)return;
  const put=gl.shaderSource;gl.shaderSource=function(s,t){return put.call(gl,s,t.indexOf("#define TREE_MD")<0?t:t.replace("#version 300 es\n","#version 300 es\n#extension GL_ANGLE_multi_draw : require\n"));};
}
// 종류: near 가지와 잎, shade 그림자, bake 굽기, far 먼 그림판
function material(kind,low,cover){
  const m=kind==="shade"?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}):new T.MeshLambertMaterial({side:T.DoubleSide});
  const far=kind==="far";m.name="trees-"+kind;m.userData.gwTree=1;m.userData.gpKind="kit";m.defines=Object.assign(m.defines||{},{FAR_UP:farUp(low).toFixed(3)},low?{T_LOW:1}:{},cover?{T_COVER:1}:{},kind==="shade"?{T_SHADE:1}:{},kind==="bake"?{T_BAKE:1}:{},!far&&MD&&kind!=="bake"?{TREE_MD:1}:{});
  if(cover)m.alphaToCoverage=true;const pass=kind==="shade"?shade:kind==="bake"?bakePass:main;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U);if(far)Object.assign(s.uniforms,{uFar:FAR.u,uCell:FAR.cell,uFarPx:FAR.px});else s.uniforms.uTo=pass.u;if(kind==="bake")s.uniforms.uTi=BAKE_ROWS;
    let vs=s.vertexShader.replace("#include <common>","#include <common>\n"+barkFn+(far?FARV:VERT)),fs=s.fragmentShader;
    vs=vs.replace("#include <uv_vertex>",(far?"farLoad();":"treeLoad();")+"\n#include <uv_vertex>").replace("#include <beginnormal_vertex>","vec3 objectNormal=tNor;").replace("#include <begin_vertex>","vec3 transformed=tPos;");
    if(far)vs=vs.replace("#include <project_vertex>","#include <project_vertex>\nif(vFw.w==0.)gl_Position=vec4(2.,2.,2.,1.);");
    else vs=vs.replace("#include <shadowmap_vertex>","#if defined(USE_SHADOWMAP)\nworldPosition.xyz+=tShift;\n#endif\n#include <shadowmap_vertex>");
    if(kind==="shade"){
      fs=fs.replace("#include <common>","#include <common>\nuniform highp sampler2DArray uSpray;varying vec3 vTu;varying vec4 vTc;varying vec4 vTn;varying vec3 vTm;flat varying vec4 vTk;flat varying vec4 vTj;").replace("#include <map_fragment>","if(vTk.x>.5&&texture(uSpray,vTu).a<.5)discard;");
      s.vertexShader=vs;s.fragmentShader=fs;return;
    }
    fs=fs.replace("#include <lights_lambert_pars_fragment>","#include <lights_lambert_pars_fragment>\n#undef RE_Direct\n"+(far?"uniform vec2 uFarPx;\n"+FARF:FRAG)+"\n#define RE_Direct treeLight")
      .replace("#include <map_fragment>","treeSurface();diffuseColor.rgb=gwCol;")
      .replace("#include <normal_fragment_begin>",`vec3 normal=gwNm;vec3 nonPerturbedNormal=normal;${far?"":"gwOpen=normalize(vNormal);"}float gwUp=dot(gwLeaf>.5?gwOpen:normal,mat3(viewMatrix)*vec3(0.,1.,0.)),gwN1=tNoise(floor(gl_FragCoord.xy*.5)),gwSnow=gwLeaf>.5?.75:.95;${SNOW}`)
      .replace("#include <aomap_fragment>",AMBIENT).replace("#include <opaque_fragment>",kind==="bake"?BAKE:"gl_FragColor=vec4(outgoingLight,gwA);");
    if(kind==="bake")fs=fs.replace("#include <tonemapping_fragment>","").replace("#include <colorspace_fragment>","").replace("#include <fog_fragment>","").replace("#include <premultiplied_alpha_fragment>","").replace("#include <dithering_fragment>","");
    s.vertexShader=vs;s.fragmentShader=fs;
  };
  const key="trees2|"+kind+(low?"L":"")+(cover?"C":"")+(MD?"M":"");m.customProgramCacheKey=()=>key;return m;
}

/* ───────── 자리표: 나무 하나에 48바이트. 자리(x,y,z)와 번호 | 회전과 세로 배율 | 가로 배율, 잎 색, 사라지는 거리, 크기 몫 ───────── */
const ROWS={cap:0,n:0,a:null,x:null,y:null,z:null,r:null,k:null,part:null,on:null,h:null,g:null,lines:null,dirty:false,free:[]};
function grow(n){
  if(n<=ROWS.cap)return;let cap=Math.max(4096,ROWS.cap);while(cap<n)cap*=2;const H=Math.ceil(cap*3/TW);cap=Math.floor(TW*H/3);
  const g=(A,Ty,k)=>{const b=new Ty(k);if(A)b.set(A);return b;},R=ROWS;R.a=g(R.a,Float32Array,TW*H*4);for(const k of ["x","y","z","r","k","h"])R[k]=g(R[k],Float32Array,cap);R.part=g(R.part,Uint8Array,cap);R.on=g(R.on,Uint8Array,cap);R.g=g(R.g,Uint32Array,cap);R.cap=cap;
  U.uTi.value?.dispose();const t=U.uTi.value=new T.DataTexture(R.a,TW,H,T.RGBAFormat,T.FloatType);t.needsUpdate=true;R.lines=new Uint8Array(H);R.dirty=false;
}
function block(n){// 이어진 자리 n 개
  const R=ROWS;for(let i=0;i<R.free.length;i++){const f=R.free[i];if(f[1]>=n){const at=f[0];f[0]+=n;f[1]-=n;if(!f[1])R.free.splice(i,1);return at;}}
  const at=R.n;R.n+=n;grow(R.n);return at;
}
function release(at,n){
  if(!n)return;
  for(let i=at;i<at+n;i++)hide(i);
  // Join adjacent free ranges without renumbering a live tree. The far
  // pass draws R.n instances, so a free suffix need not be submitted.
  const R=ROWS;
  for(let i=0;i<R.free.length;i++){
    const f=R.free[i];
    if(f[0]+f[1]===at)at=f[0];
    else if(f[0]!==at+n)continue;
    n+=f[1];R.free.splice(i--,1);
  }
  if(at+n===R.n)R.n=at;else R.free.push([at,n]);
}
function mark(i){const l=ROWS.lines;l[i*3>>TABLE_SHIFT]=l[i*3+2>>TABLE_SHIFT]=1;ROWS.dirty=true;}
// 가까운 나무 목록은 둘레에서 바뀐 것이 있을 때만 다시 고른다
function touch(x,z){const dx=x-main.nx,dz=z-main.nz,m=Math.max(main.nf,shade.nf)*1.4+20;if(dx*dx+dz*dz<m*m)stamp++;}
function hide(i){const R=ROWS;if(!R.on[i]&&R.a[i*F+7]===0)return;R.on[i]=0;R.a[i*F+7]=0;mark(i);touch(R.x[i],R.z[i]);}
function flush(r){// 바뀐 줄만 올린다
  const R=ROWS,t=U.uTi.value;if(!R.dirty||!t)return;R.dirty=false;const L=R.lines,p=r.properties.get(t);if(!p.__webglTexture||t.version!==p.__version){t.needsUpdate=true;L.fill(0);return;}
  const gl=r.getContext();r.state.activeTexture(gl.TEXTURE0);r.state.bindTexture(gl.TEXTURE_2D,p.__webglTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  for(let y=0;y<L.length;y++){if(!L[y])continue;let e=y;while(e<L.length&&L[e])L[e++]=0;gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,TW,e-y,gl.RGBA,gl.FLOAT,R.a,y*TW*4);y=e;}
}
let stamp=1,PARTS=[],BY=[],sea="",seaT=null;
// 카메라 둘레만 담고 움직일 때마다 차례가 바뀌는 모음(구역 단장, 숲길 고리): 나무를 자리로 알아보고 새로 온 나무만 적고 떠난 나무만 지운다
const keyed=()=>({map:new Map(),free:[],gen:0}),keyOf=(x,z)=>Math.round(x*16)*4194304+Math.round(z*16);
function take(s,id){if(!s.free.length){const at=block(256);for(let i=255;i>=0;i--)s.free.push(at+i);}const row=s.free.pop();s.map.set(id,row);ROWS.g[row]=s.gen;return row;}
function sweep(s){for(const [id,row] of s.map)if(ROWS.g[row]!==s.gen){hide(row);s.map.delete(id);s.free.push(row);}}
const hash=(x,z)=>{let n=Math.imul(Math.round(x*7),73856093)^Math.imul(Math.round(z*7),19349663);n=Math.imul(n^n>>>15,2246822507);n=Math.imul(n^n>>>13,3266489909);return (n^n>>>16)>>>0;};
const pack=c=>{const q=v=>Math.round(Math.sqrt(clamp(v))*255);return q(c[0])<<16|q(c[1])<<8|q(c[2]);};
const _c=[0,0,0];
function paint(sp,s){// 종과 씨앗으로 잎 색
  const list=seaT[SP[sp]][0],p=list[Math.floor(frac(s*7.31)*list.length)],l=.84+.32*frac(s*13.7),w=(frac(s*29.3)-.5)*.16;_c[0]=p[0]*l*(1+w);_c[1]=p[1]*l;_c[2]=p[2]*l*(1-w);return pack(_c);
}
// 밑가지 치기: 로드뷰로 본 가로수와 찻길에서 3m 안의 나무는 차와 사람이 지나가게 아래쪽 가지를 쳐 둔다. 종마다 땅에서 맨 아래 잎까지 m(키의 0.36배를 넘지 않는다).
// 자리표의 번호 칸 위쪽 6비트에 0.1m 단위로 적고 셰이더(tLift)가 같은 메시를 끌어올린다. 바늘잎나무와 다듬는 나무는 그대로
const CLEAR={zelkova:2.8,ginkgo:3.2,plane:3.3,oak:2.7,metasequoia:2.7,buckeye:2.5,willow:2.3,cherry:2.2,maple:2.1,redmaple:2.1,magnolia:2};
const curbOffsets=new Float64Array(32);
for(let k=0;k<16;k++){
  const a=k*.3927,r=k&1?2.9:1.4;
  curbOffsets[k*2]=Math.cos(a)*r;curbOffsets[k*2+1]=Math.sin(a)*r;
}
function curb(x,z){
  const W=window.Roads;if(!W?.isRoad)return false;
  for(let i=0;i<curbOffsets.length;i+=2)if(W.isRoad(x+curbOffsets[i],z+curbOffsets[i+1]))return true;
  return false;
}
function clearOf(x,z,h,sp,P,up){const c=CLEAR[SP[sp]];if(!c||up===0||up===undefined&&!window.CampusDressing?.seen?.(x,z)&&!curb(x,z))return 0;const v=Math.min(up||c,h*.36);return v*P.h/h>P.low+.05?Math.min(63,Math.round(v*10)):0;}
function lift(){const R=ROWS;for(let i=0;i<R.n;i++)if(R.on[i]){const a=i*F,b=R.a[a+3];if(b<262144){const c=clearOf(R.x[i],R.z[i],R.h[i],b>>6&15,PARTS[R.part[i]]);if(c){R.a[a+3]=b+c*262144;mark(i);}}}stamp++;}
// t: {x,y,z,h,w,sp,form,yaw 또는 q,edge, up 맨 아래 잎의 높이 m(0 은 그대로, 없으면 자리를 보고 정한다)}
function put(i,t){
  const R=ROWS,s=hash(t.x,t.z)/4294967296,sp=t.sp,list=BY[sp][t.form?1:0],P=PARTS[list[Math.floor(frac(s*3.77)*list.length)]],a=i*F,A=R.a;
  const sy=Math.max(.05,t.h/P.h),want=t.w?t.w*.5/P.w:sy,sx=clamp(want,sy*.84,sy*1.18)*(.95+.10*frac(s*5.3)),yaw=(t.yaw??0)+s*6.2832,q=t.q;
  A[a]=t.x;A[a+1]=t.y;A[a+2]=t.z;A[a+3]=P.i|sp<<6|Math.floor(frac(s*11.1)*255)<<10|clearOf(t.x,t.z,t.h,sp,P,t.up)<<18;
  if(q){A[a+4]=q[0];A[a+5]=q[1];A[a+6]=q[2];}else{const l=(frac(s*17.9)-.5)*.055,m=(frac(s*23.3)-.5)*.055,sn=Math.sin(yaw/2),cs=Math.cos(yaw/2);A[a+4]=l*cs*.5;A[a+5]=sn;A[a+6]=m*cs*.5;if(cs<0){A[a+4]*=-1;A[a+5]*=-1;A[a+6]*=-1;}}
  A[a+7]=sy;A[a+8]=sx;A[a+9]=paint(sp,s);A[a+10]=t.edge||0;const k=A[a+11]=clamp((t.h/11)**.7,.42,1.35);
  R.x[i]=t.x;R.y[i]=t.y+t.h*.5;R.z[i]=t.z;R.r[i]=Math.hypot(t.h*.5,P.wide*sx)*1.02;R.k[i]=k;R.h[i]=t.h;R.part[i]=P.i;R.on[i]=1;mark(i);touch(t.x,t.z);
}
function repaint(){const R=ROWS;for(let i=0;i<R.n;i++)if(R.on[i]){const a=i*F,sp=(R.a[a+3]>>6)&15;R.a[a+9]=paint(sp,hash(R.a[a],R.a[a+2])/4294967296);}if(R.n){R.lines.fill(1,0,Math.ceil(R.n*3/TW));R.dirty=true;}}

/* ───────── 보이는 나무 고르기 ───────── */
/* 자리표에서 쓰는 줄만 바로 올린다. three 를 거치면 표 전체를 올리는 데다, 그림 크기를 512로 묶은 휴대폰에서는 올릴 때마다 경고문을 찍어 프레임마다 몇 ms 를 쓴다 */
function putTable(r,t,used,diff){
  const p=r.properties.get(t),w=p.__webglTexture;if(!w||t.version!==p.__version){t.needsUpdate=true;return;}
  if(!diff)return;
  const gl=r.getContext(),A=t.image.data,H=Math.min(t.image.height,Math.ceil(used/TW));r.state.activeTexture(gl.TEXTURE0);r.state.bindTexture(gl.TEXTURE_2D,w);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,Math.min(TW,used),H,gl.RED_INTEGER,gl.UNSIGNED_INT,A,0);}
const table=()=>{const t=new T.DataTexture(new Uint32Array(TW*4),TW,4,T.RedIntegerFormat,T.UnsignedIntType);t.needsUpdate=true;return t;};
const mkPass=()=>({u:{value:table()},size:TW*4,draws:0,tris:0,inst:0,stamp:-1,pos:new T.Vector3(1e9,0,0),dir:new T.Vector3(),zoom:0,s:new Int32Array(256),c:new Int32Array(256),n:new Int32Array(256),b:new Int32Array(256),near:null,nn:0,nx:1e9,nz:1e9,nf:0,ns:-1});
const main=mkPass(),shade=mkPass(),bakePass=mkPass();
// 품질별: 접힌 카드까지, 모든 잔가지까지, 셋에 하나가 되는 곳, 그림판으로 바뀌는 곳(m, 키 11m 나무 기준), 그림자 거리, 삼각형 상한
const TIER={high:{lod:[15,20,58,108],shade:165,most:170,cap:9e5},mid:{lod:[0,14,44,82],shade:135,most:120,cap:5.5e5},low:{lod:[0,7,24,46],shade:80,most:56,cap:1.9e5},ultralow:{lod:[0,5,17,32],shade:55,most:30,cap:1e5},phone:{lod:[0,10,33,62],shade:95,most:70,cap:2.8e5}};// most: 그림자를 드리우는 나무 수(가까운 것부터)
const tierNow=()=>{const t=window.Render?.tier||window.GFX?.tier;return PHONE&&(t==="mid"||t==="high")?"phone":TIER[t]?t:lowNow()?"low":"mid";};
let Qk=1;// 삼각형이 상한을 넘으면 거리를 조금씩 줄인다
const _m=new T.Matrix4(),_v=new T.Vector3(),_d=new T.Vector3(),_p=new Float64Array(24),cnt=new Uint32Array(192),pos=new Uint32Array(192);let ids=new Uint32Array(2048),sl=new Uint16Array(2048),ds=new Float32Array(2048);
// Sorting is synchronous. Each pass keeps just the ordered tree numbers.
const treeD2=[],treeId=[];
function around(o,x,z,far){// 둘레 후보. 4m 움직일 때마다 다시
  if(o.ns===stamp&&Math.hypot(x-o.nx,z-o.nz)<4&&o.nf===far)return;o.ns=stamp;o.nx=x;o.nz=z;o.nf=far;const R=ROWS,l=o.near??=[],m=far+5;
  let n=0;
  for(let i=0;i<R.n;i++){
    if(!R.on[i])continue;
    const dx=R.x[i]-x,dz=R.z[i]-z,w=m*R.k[i]+5,d=dx*dx+dz*dz;
    if(d<w*w){treeId[n]=i;treeD2[n]=d;l[n]=n;n++;}
  }
  l.length=n;l.sort((a,b)=>treeD2[a]-treeD2[b]);
  for(let i=0;i<n;i++)l[i]=treeId[l[i]];
}
function list(r,cam,o,shadow,eyeCam){
  flush(r);const e=cam.matrixWorld.elements,px=e[12],py=e[13],pz=e[14],E=shadow?eyeCam.matrixWorld.elements:e,ex=E[12],ey=E[13],ez=E[14],pe=cam.projectionMatrix.elements,zoom=pe[5],keep=shadow?1.5:.3,t=TIER[tierNow()];_d.set(e[8],e[9],e[10]);
  if(o.stamp===stamp&&o.zoom===zoom&&o.sx===pe[0]&&o.q===Qk&&o.pos.distanceToSquared(_v.set(px,py,pz))<keep*keep&&o.dir.dot(_d)>.99985&&(!shadow||Math.hypot(ex-o.nx,ez-o.nz)<4))return;
  o.stamp=stamp;o.zoom=zoom;o.sx=pe[0];o.q=Qk;o.pos.set(px,py,pz);o.dir.copy(_d);
  // 망원으로 당기면 그만큼 자세히
  const zoomed=shadow?1:clamp((cam.isPerspectiveCamera?zoom:1.732)/1.732,.7,3)*(API.quality||1),L=U.uLod.value,far0=t.lod[3]*zoomed*Qk;
  around(o,ex,ez,shadow?t.shade:far0);
  _m.copy(cam.projectionMatrix);const me=_m.elements,sh=cam.isPerspectiveCamera?.955:.97;for(const j of [0,4,8,12,1,5,9,13])me[j]*=sh;_m.multiply(cam.matrixWorldInverse);const M=_m.elements;let np=0;
  for(const [s,a] of [[1,0],[-1,0],[1,1],[-1,1],[1,2],[-1,2]]){const A=M[3]+s*M[a],B=M[7]+s*M[4+a],C=M[11]+s*M[8+a],D=M[15]+s*M[12+a],l=Math.hypot(A,B,C)||1;_p[np++]=A/l;_p[np++]=B/l;_p[np++]=C/l;_p[np++]=D/l;}
  const R=ROWS,N=o.near;if(N.length>ids.length){ids=new Uint32Array(N.length*2);sl=new Uint16Array(N.length*2);ds=new Float32Array(N.length*2);}let n=0;
  for(let h=0;h<N.length;h++){
    if(shadow&&n>=t.most)break;const i=N[h];if(!R.on[i])continue;const x=R.x[i],y=R.y[i],z=R.z[i],rad=R.r[i]+(shadow?1.5:.6);let out=false;for(let j=0;j<24;j+=4)if(_p[j]*x+_p[j+1]*y+_p[j+2]*z+_p[j+3]<-rad){out=true;break;}if(out)continue;
    ids[n]=i;ds[n++]=Math.hypot(x-ex,y-ey,z-ez)/R.k[i];
  }
  // 거리마다 단계를 정하고 삼각형을 센다. 상한을 넘으면 거리를 줄여 다시 정한다(빽빽한 숲에서 한 번에 상한 안으로)
  const close=!shadow&&LV.includes(0);let est=0;
  for(let turn=0;turn<4;turn++){
    const k=zoomed*Qk,l0=t.lod[0]*k,l2=t.lod[2]*k,l3=t.lod[3]*k+1;cnt.fill(0);est=0;
    for(let h=0;h<n;h++){const d=ds[h],l=shadow?2:d>l3?3:close&&d<l0?0:d<l2?1:2,s=l===3?65535:R.part[ids[h]]*3+l;sl[h]=s;if(l<3){cnt[s]++;est+=PARTS[(s/3)|0].lods[l][1]/3;}}
    if(shadow||est<=t.cap*1.04||Qk<=.45)break;Qk=Math.max(.45,Qk*Math.max(.6,Math.sqrt(t.cap/est)*.97));
  }
  if(!shadow){L.set(t.lod[0]*zoomed*Qk,t.lod[1]*zoomed*Qk,t.lod[2]*zoomed*Qk,t.lod[3]*zoomed*Qk);o.q=Qk;if(est<t.cap*.80&&Qk<1)Qk=Math.min(1,Qk*1.02);}
  const head=Math.min(n,PARTS.length*3),tot=head+n;if(tot>o.size){let s=o.size;while(s<tot)s*=2;o.size=s;o.u.value.dispose();o.u.value=new T.DataTexture(new Uint32Array(s),TW,s/TW,T.RedIntegerFormat,T.UnsignedIntType);}
  // Rebuilding a view can produce the same offsets and tree IDs.
  const A=o.u.value.image.data;let at=head,d=0,tris=0,diff=0;
  // 가까운 단계부터 그려 가려진 잎을 덜 칠한다
  for(let l=0;l<3;l++)for(let q=0;q<PARTS.length;q++){const s=q*3+l;if(!cnt[s])continue;const g=PARTS[q].lods[l];pos[s]=at;diff|=A[d]^at;A[d]=at;o.s[d]=g[0]*4;o.c[d]=g[1];o.n[d]=cnt[s];o.b[d]=at;d++;at+=cnt[s];tris+=g[1]/3*cnt[s];}
  for(let i=0;i<n;i++)if(sl[i]<65535){const j=pos[sl[i]]++;diff|=A[j]^ids[i];A[j]=ids[i];}
  o.draws=d;o.tris=tris;o.inst=at-head;if(o.inst)putTable(r,o.u.value,at,diff);
}
function draw(r,mat,o){
  if(!o.draws)return;const p=r.properties.get(mat).currentProgram;if(!p)return;const u=p.getUniforms().map.uTb;if(!u)return;const gl=r.getContext(),ri=r.info.render;
  if(MD&&mat.defines.TREE_MD){gl.uniform1i(u.addr,0);MD.multiDrawElementsInstancedWEBGL(gl.TRIANGLES,o.c,0,gl.UNSIGNED_INT,o.s,0,o.n,0,o.draws);ri.calls++;}
  else for(let i=0;i<o.draws;i++){gl.uniform1i(u.addr,o.b[i]);gl.drawElementsInstanced(gl.TRIANGLES,o.c[i],gl.UNSIGNED_INT,o.s[i],o.n[i]);ri.calls++;}
  ri.triangles+=o.tris;
}
class TreeMesh extends T.Mesh{
  constructor(g,m,d){super(g,m);this.name="trees";this.frustumCulled=false;this.matrixAutoUpdate=false;this.castShadow=true;this.receiveShadow=true;this.customDepthMaterial=d;Object.assign(this.userData,{kit:1,gwImp:1,__pfDone:1,bedsDone:1,lm:1});}
  raycast(){}
  onBeforeRender(r,s,cam){list(r,cam,main,false);}
  onAfterRender(r,s,cam,g,mat){draw(r,mat,main);}
  onBeforeShadow(r,o,cam,scam){list(r,scam,shade,true,cam);}
  onAfterShadow(r,o,cam,scam,g,mat){draw(r,mat,shade);}
}
class FarMesh extends T.Mesh{
  constructor(m){const g=new T.PlaneGeometry(1,1);super(g,m);this.name="trees-far";this.frustumCulled=false;this.matrixAutoUpdate=false;this.receiveShadow=false;Object.assign(this.userData,{kit:1,gwImp:1,__pfDone:1,bedsDone:1,lm:1});g.setDrawRange(0,0);}
  raycast(){}
  onBeforeRender(r){flush(r);}
  onAfterRender(r,s,cam,g,mat){if(!FAR.ready||!ROWS.n)return;const gl=r.getContext();gl.drawElementsInstanced(gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0,ROWS.n);r.info.render.calls++;r.info.render.triangles+=ROWS.n*2;}
}

/* ───────── 먼 그림판: 그루마다 여덟 쪽(위에서 비스듬히 본 줄 하나 더) ───────── */
const FAR={u:{value:null},cell:{value:new T.Vector4(1/8,1,0,0)},px:{value:new T.Vector2(1,1)},ready:false,job:null},BAKE_ROWS={value:null};
function* bakeSteps(r){
  const low=lowNow(),two=!low,cw=low?72:112,n=PARTS.length,ch=Math.min(low?96:144,Math.floor(r.capabilities.maxTextureSize/(n*(two?2:1)))),W=cw*8,H=ch*n*(two?2:1);// 종이 늘어도 그림판 한 장이 기기의 텍스처 한계를 넘지 않게
  const big=new T.WebGLRenderTarget(W,H,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,depthBuffer:false});big.texture.anisotropy=low?1:4;
  const Z=3,cellRT=new T.WebGLRenderTarget(cw*8*Z,ch*Z,{generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});// 세 배로 찍어 줄인다
  const rows=new Float32Array(TW*4);PARTS.forEach((p,i)=>{const a=i*F;rows[a+3]=p.i|p.sp<<6;rows[a+7]=1;rows[a+8]=1;rows[a+9]=0xffffff;rows[a+11]=1;});const bt=BAKE_ROWS.value=new T.DataTexture(rows,TW,1,T.RGBAFormat,T.FloatType);bt.needsUpdate=true;
  const mat=material("bake",low,false),sc=new T.Scene(),me=new T.Mesh(geo,mat),cam=new T.OrthographicCamera(-1,1,1,-1,.1,120);me.frustumCulled=false;sc.add(me,new T.AmbientLight(0xffffff,1),new T.DirectionalLight(0xffffff,1));let who=0;
  me.onAfterRender=(R,s,c,g,m)=>{const p=PARTS[who],l=p.lods[low?2:1],A=bakePass.u.value.image.data;const pr=R.properties.get(m).currentProgram,u=pr.getUniforms().map.uTb,gl=R.getContext();gl.uniform1i(u.addr,who);gl.drawElementsInstanced(gl.TRIANGLES,l[1],gl.UNSIGNED_INT,l[0]*4,1);};
  {const A=bakePass.u.value.image.data;for(let i=0;i<n;i++)A[i]=i;bakePass.u.value.needsUpdate=true;}
  const cc=new T.Color(),copy=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:cellRT.texture}},vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:`uniform sampler2D t;varying vec2 v;void main(){ivec2 o=ivec2(floor(v*vec2(${cw*8}.,${ch}.)))*${Z};vec4 c=vec4(0.);for(int y=0;y<${Z};y++)for(int x=0;x<${Z};x++){vec4 q=texelFetch(t,o+ivec2(x,y),0);c+=vec4(q.rgb*q.a,q.a);}gl_FragColor=c.a>0.?vec4(c.rgb/c.a,c.a/${Z*Z}.):vec4(.62,.5,.5,0.);}`,blending:T.NoBlending})),cs=new T.Scene(),cc2=new T.OrthographicCamera(-1,1,1,-1,0,1);copy.frustumCulled=false;cs.add(copy);
  try{
    for(let row=0;row<n*(two?2:1);row++){
      who=two?row>>1:row;const p=PARTS[who],el=two&&row&1?Math.PI/4:0,Wd=p.wide*1.02,Hh=p.h*.5*farUp(low),top=el?(Hh+Wd)*Math.SQRT1_2:Hh;
      const old=r.getRenderTarget(),alpha=r.getClearAlpha(),auto=r.autoClear,sh=r.shadowMap.autoUpdate,sn=r.shadowMap.needsUpdate;r.getClearColor(cc);r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;
      try{
        r.setRenderTarget(cellRT);r.setClearColor(0,0);cellRT.scissorTest=false;cellRT.viewport.set(0,0,cw*8*Z,ch*Z);r.setRenderTarget(cellRT);r.clear(true,true,false);r.autoClear=false;
        cam.left=-Wd;cam.right=Wd;cam.top=top;cam.bottom=-top;cam.updateProjectionMatrix();
        for(let k=0;k<8;k++){const a=k*Math.PI/4;cam.position.set(Math.sin(a)*Math.cos(el)*50,Hh+Math.sin(el)*50,Math.cos(a)*Math.cos(el)*50);cam.lookAt(0,Hh,0);cam.updateMatrixWorld();cellRT.viewport.set(k*cw*Z,0,cw*Z,ch*Z);r.setRenderTarget(cellRT);render(r,sc,cam);}
        big.viewport.set(0,row*ch,W,ch);big.texture.generateMipmaps=row===n*(two?2:1)-1;r.setRenderTarget(big);render(r,cs,cc2);
      }finally{
        r.setRenderTarget(old);r.setClearColor(cc,alpha);r.autoClear=auto;r.shadowMap.autoUpdate=sh;r.shadowMap.needsUpdate=sn;
      }
      yield;
    }
    FAR.rt?.dispose();FAR.rt=big;FAR.u.value=big.texture;FAR.cell.value.set(1/8,1/(n*(two?2:1)),two?1:0,0);FAR.px.value.set(W,H);FAR.ready=true;
  }finally{
    if(FAR.rt!==big)big.dispose();
    cellRT.dispose();mat.dispose();copy.geometry.dispose();copy.material.dispose();
    bt.dispose();BAKE_ROWS.value=null;
  }
}
const render=(r,s,c)=>r.render(s,c);

/* ───────── 일꾼과 받기 ───────── */
let worker=null,calls=0;const waiting=new Map();
function run(job,...a){
  if(worker===null&&typeof Worker==="function"&&typeof OffscreenCanvas==="function"&&QS.get("treework")!=="0"){
    try{worker=new Worker(url("tree-grow.js"));worker.onmessage=e=>{const [id,v,err]=e.data,w=waiting.get(id);waiting.delete(id);err?w[1](Error(err)):w[0](v);};worker.onerror=()=>{for(const w of waiting.values())w[1](Error("tree worker"));waiting.clear();worker=false;};}catch(e){worker=false;}
  }
  if(worker)return new Promise((ok,no)=>{waiting.set(++calls,[ok,no]);worker.postMessage([calls,job,...a]);});
  worker=false;return (window.TreeGrow?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src=url("tree-grow.js");s.onload=ok;s.onerror=no;document.head.appendChild(s);})).then(()=>TreeGrow.jobs[job](...a));
}
function arrayTexture(art,wrap,aniso){
  const {size:S,n,levels:L}=art,t=new T.DataArrayTexture(L[0],S,S,n);t.userData.frozenLayers=true;t.format=T.RGBAFormat;t.wrapS=t.wrapT=wrap;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;t.needsUpdate=true;
  // 덮는 넓이를 지킨 작은 밉으로 바꿔 끼운다
  if(L.length>1)t.onUpdate=()=>{const gl=R3.getContext();for(let k=1;k<L.length;k++){const s=S>>k;gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,k,0,0,0,s,s,n,gl.RGBA,gl.UNSIGNED_BYTE,L[k]);}if(window.MemDiet&&!MemDiet.off){L.length=0;t.onUpdate=null;}};/* 한 번 올리면 다시 쓰지 않는다 */
  return t;
}
let R3=null,scene=null,camera=null,geo=null,mesh=null,farMesh=null,LV=[1,2],low=true,busy=false,bareNow=false,mats=null,wantBake=false;
const bareOf=s=>s==="winter";
function speciesTables(){
  SP.forEach((k,i)=>{const [cols,two,share,left,art,bl]=seaT[k],b=BARK[k],l=art||LEAF[k];U.uBl.value[i].set(...(bl?[bl[0],bl[1],bl[2],bl[4]+bl[3]]:[0,0,0,0]));U.uSp.value[i].set(l[0],l[1],TWIG[k],EVER.has(k)?1.01:left>=1?1.01:left);
    U.uSq.value[i].set(b[0],GLOSS[k]*(art?.3:1),THRU[k]??(art?.42:1),FULL[k]||1);U.uSc.value[i].set(two[0],two[1],two[2],share);U.uBk.value[i*2].set(b[1],b[2],b[3],0);U.uBk.value[i*2+1].set(b[4],b[5],b[6],0);});
}
function geometry(B){
  const g=new T.BufferGeometry(),P=new T.BufferAttribute(B.P,4),N=new T.BufferAttribute(B.N,4,true);g.setAttribute("position",P);g.setAttribute("aP",P);g.setAttribute("aA",new T.BufferAttribute(B.A,4));g.setAttribute("aN",N);g.setAttribute("aU",new T.BufferAttribute(B.U,2));g.setIndex(new T.BufferAttribute(B.I,1));
  g.setDrawRange(0,0);g.boundingSphere=new T.Sphere(new T.Vector3(),1e6);g.boundingBox=new T.Box3(new T.Vector3(-1e6,-1e6,-1e6),new T.Vector3(1e6,1e6,1e6));return g;
}
function fit(B){B.parts.forEach((p,i)=>{const P=PARTS[i];P.lods=LV.length>2?p:[p[0],p[0],p[1]];[P.wide,P.top,P.low]=B.ext[i];U.uPt.value[i].set(P.h,P.wide,P.low,P.lo);});}
// 여러 번 뜨는(MSAA) 화면이면 덮은 만큼 비치는 잎을 쓴다
const covers=()=>!low&&(!!R3.getContext().getContextAttributes()?.antialias);
function dress(){// 품질이 바뀌면 재질을 다시
  const cover=covers(),old=mats;
  mats={near:material("near",low,cover),shade:material("shade",low),far:material("far",low,cover)};
  if(mesh){mesh.receiveShadow=!low;mesh.material=mats.near;mesh.customDepthMaterial=mats.shade;farMesh.material=mats.far;}if(old)for(const m of Object.values(old))m.dispose();
}
async function load(){
  if(busy)return;busy=true;
  try{
    low=lowNow();LV=low?[1,2]:[0,1,2];const heads=await run("open",url("trees/trees.bin.gz",1));
    PARTS=heads.map((p,i)=>({...p,i,sp:ID[p.sp]}));BY=SP.map((k,i)=>{const own=PARTS.filter(p=>p.sp===(ID[SAME[k]]??i)),wild=own.filter(p=>p.f).map(p=>p.i),tame=own.filter(p=>!p.f).map(p=>p.i);return [tame,wild.length?wild:tame];});
    sea=season();seaT=SEASON[sea]||SEASON.summer;speciesTables();bareNow=bareOf(sea);
    const k=low?"-s":"",[sp,bk,B]=await Promise.all([run("sprays",url("trees/sprays"+k+".webp",1),LAYERS,covers()?null:Array.from({length:LAYERS},(_,k)=>k===LEAF.willow[0]||k>=LEAF.pine[0]&&k<=LEAF.metasequoia[1]||k===LEAF.juniper[0]||k===13?0:k===4||k===5?1.4:1)),run("barks",url("trees/barks"+k+".webp",1),8),run("build",LV,PARTS.map(p=>bareNow&&!EVER.has(p.sp===undefined?"":SP[p.sp])))]);
    U.uSpray.value?.dispose();U.uBark.value?.dispose();U.uSpray.value=arrayTexture(sp,low?T.RepeatWrapping:T.ClampToEdgeWrapping,low?1:4);U.uBark.value=arrayTexture(bk,T.RepeatWrapping,low?2:6);
    geo?.dispose();geo=geometry(B);fit(B);grow(1);dress();
    if(!mesh){mesh=new TreeMesh(geo,mats.near,mats.shade);mesh.receiveShadow=!low;farMesh=new FarMesh(mats.far);scene.add(mesh,farMesh);}else mesh.geometry=geo;
    mesh.visible=farMesh.visible=true;API.active=true;API.ready=true;stamp++;wantBake=true;if(srcs.size||own.size&&ROWS.n)repaint();else{for(const k of [...own.keys()])plant(k);scan();}
  }catch(e){console.warn("Trees",e);API.error=String(e&&e.stack||e);if(!API.ready)quit();}
  busy=false;
}
function quit(){API.off=true;API.active=false;if(mesh)mesh.visible=farMesh.visible=false;for(const q of srcs.values())q.o.layers.mask=q.mask;srcs.clear();claims.clear();overlaps.clear();Object.assign(API,idle);}
async function setSeason(s){
  sea=s;seaT=SEASON[s]||SEASON.summer;speciesTables();repaint();
  if(bareOf(s)!==bareNow&&!busy){busy=true;try{bareNow=bareOf(s);const B=await run("build",LV,PARTS.map(p=>bareNow&&!EVER.has(SP[p.sp])));const old=geo;geo=geometry(B);fit(B);mesh.geometry=geo;old.dispose();stamp++;}catch(e){console.warn("Trees",e);}busy=false;}
  wantBake=true;
}

/* ───────── 다른 모듈이 심은 나무를 넘겨받기 ───────── */
const CUT=!!((window.Survey?.mask||0)&32);// 로드뷰 답사에서 실물에 없다고 적은 자리의 나무는 넘겨받지 않는다
const srcs=new Map(),known=new Map(),POOL={"dress-broad":[8.1,7.3,"broad"],"dress-broad-far":[8.1,7.3,"broad"],"dress-pine":[9.2,6.13,"pine"],"dress-pine-far":[9.2,6.13,"pine"]};
const ZONE={"zm-trunk":"trunk","zm-crown":"broad","zm-pineCrown":"pine","zm-skirt":"willow"};// 구역 소품(zone-match.js): 줄기와 수관이 따로이고 구역이 바뀔 때마다 통째로 다시 채운다
const NAMES={zel:"zelkova",zelkova:"zelkova",acer:"maple",maple:"maple",cherry:"cherry",ginkgo:"ginkgo",gink:"ginkgo",pine:"pine",willow:"willow",plane:"plane",oak:"oak",magnolia:"magnolia",fir:"fir",metasequoia:"metasequoia",meta:"metasequoia",redmaple:"redmaple",buckeye:"buckeye",crape:"crape",juniper:"juniper"};
function describe(o){
  if(o.userData.kit||o.userData.gwHero||o===mesh||o===farMesh)return null;const d=POOL[o.name];if(d)return {h:d[0],w:d[1],kind:d[2],pool:true};
  if(o.name==="roads-tree")return o.instanceColor?{h:5.8,w:4.2,kind:"broad",street:true}:{drop:true};
  if(ZONE[o.name])return {zone:ZONE[o.name],h:1,w:1};
  if(o.userData.gwImp)return null;const w=o.geometry?.userData.wood;if(!w||w.shrub||w.near||/pad$/.test(w.kind))return null;
  let tall=0;if(w.crownOnly){const a=o.instanceMatrix.array;for(let i=0;i<o.count;i++)tall=Math.max(tall,a[i*16+5]*w.height);if(tall<2.3)return null;}
  return {h:w.height,w:w.width,kind:o.userData.sp||o.userData.woodKind||w.kind,crown:w.crownOnly};
}
const top=()=>window.__g?.scene||scene;
function* scanSteps(){// 장면을 조금씩 훑어 새로 온 나무 메시를 찾는다
  const st=[top()];let n=0,k=0;
  while(st.length){
    const o=st.pop();if(++k%700===0)yield;for(const c of o.children)st.push(c);if(!o.isInstancedMesh||srcs.has(o))continue;const d=describe(o);if(!d)continue;
    srcs.set(o,{o,d,mask:o.layers.mask,mv:-1,cv:-1,n:-1,vis:null,at:-1,cap:0,old:null});o.layers.mask=0;n++;
  }
  return n;
}
let looking=null;
function scan(){if(!API.active)return 0;looking=null;const g=scanSteps();let r;do r=g.next();while(!r.done);return r.value;}
// 보이는가: 숨긴 묶음 안에 있거나 장면에서 떨어져 나갔으면 아니다
// 숨긴 묶음(false)은 다시 켤 수 있다. 장면을 떠난 묶음(null)은 등록에서 뺀다.
const shown=o=>{
  const s=top();let visible=true;
  for(;o;o=o.parent){if(!o.visible)visible=false;if(o===s)return visible;}
  return null;
};
const near2=(list,v)=>{let h=v,o=null;for(const [w,k] of list){if(h<w)return k;h-=w;}return list[list.length-1][1];};
const MIX={park:[[.40,"zelkova"],[.20,"cherry"],[.17,"maple"],[.10,"ginkgo"],[.09,"oak"],[.04,"magnolia"]],wood:[[.66,"oak"],[.12,"cherry"],[.11,"maple"],[.11,"zelkova"]],street:[[.44,"zelkova"],[.32,"cherry"],[.18,"ginkgo"],[.06,"oak"]],door:[[.50,"zelkova"],[.22,"cherry"],[.28,"maple"]],gate:[[.82,"zelkova"],[.18,"ginkgo"]],
  pinepark:[[.86,"pine"],[.10,"fir"],[.04,"metasequoia"]],pinewood:[[.95,"pine"],[.05,"fir"]]};
// 구역 단장(campus-dressing.js)은 종을 폭과 색으로만 남긴다. 그 색을 만드는 식(TR, treeColor: 회색 바탕에 철마다 정한 색을 섞는다)을 거꾸로 풀어 종을 찾고,
// 풀리지 않으면 폭과 키의 비율로 고른다. 엔진이 종을 알려 주면(CampusDressing.species) 그것을 쓴다. 한번 알아낸 종은 철이 바뀌어도 기억한다
const DYE={spring:{zelkova:[.25,"#9fd36a"],cherry:[.82,"#ffd1e0","#ffc2d6","#fbe3ec","#f7b6cc"],maple:[.35,"#b2d873"],ginkgo:[.4,"#c2de70"],oak:[.3,"#aacb66"],magnolia:[.85,"#faf3ea","#f6e3e6"],metasequoia:[.35,"#b9d67a"]},
  summer:{maple:[.15,"#8fbf5a"],ginkgo:[.25,"#b6d86a"],oak:[.15,"#86a456"],metasequoia:[.2,"#a6cf6a"]},
  autumn:{zelkova:[.75,"#c9702c","#a8551e","#d98c2b"],cherry:[.75,"#c9471f","#b8542a","#d4783a"],maple:[.85,"#b5321c","#c9471f","#a02a1c"],ginkgo:[.9,"#f0b32f","#e8bd3c"],oak:[.72,"#a8703a","#96602f","#b98442"],magnolia:[.6,"#b98a3c","#a87a3a"],metasequoia:[.8,"#b5622c","#a3552a"]},winter:{metasequoia:[.7,"#94705a"]}};
for(const t of Object.values(DYE))for(const l of Object.values(t))for(let i=1;i<l.length;i++)l[i]=new T.Color(l[i]).toArray();
function dyed(s,c,pine){
  let best=.006,k=null;for(const [n,l] of Object.entries(DYE[s]||{})){
    if((n==="metasequoia")!==pine)continue;const p=l[0];
    for(let i=1;i<l.length;i++){const d=l[i],m=(c[0]-c[2])/(d[0]-d[2]);if(!(m>p*.78&&m<p*1.02))continue;const r=(c[0]-d[0]*m)/(1-m),g=(c[1]-d[1]*m)/(1-m),e=Math.abs(g-r-.03)+Math.max(0,.795-r,r-.975);if(e<best){best=e;k=n;}}
  }
  return k;
}
function dressKind(pine,ratio,c,s,x,z){
  const own=window.CampusDressing?.species?.(x,z);if(own)return own;const key=keyOf(x,z),k0=known.get(key);if(k0)return k0;
  let k=dyed(s,c,pine);if(k){known.set(key,k);return k;}
  if(pine)return c[2]>c[0]*1.05?"fir":ratio>.56?"pine":ratio<.44?"metasequoia":"fir"; // 전나무만 푸른 물을 들인다
  return ratio<.60?"ginkgo":ratio>.965?"cherry":ratio>.84?(frac(x*.37+z*.21)<.3?"cherry":"zelkova"):ratio>.745?"maple":"oak";
}
const _q=new T.Quaternion(),_s=new T.Vector3(),_w=new T.Matrix4();
function kindOf(q,x,z,ratio,i,h){
  const d=q.d,n=q.o.name||"",a=q.o.instanceColor?.array,c=a?[a[i*3],a[i*3+1],a[i*3+2]]:[1,1,1];
  if(d.street){const key=keyOf(x,z);if(c[0]>1.5)known.set(key,"cherry");const k=known.get(key);if(k)return k;}
  else if(sea==="spring"&&c[0]>c[1]*1.12&&c[2]>c[1]*1.02)return "cherry";
  if(d.kind!=="broad"&&d.kind!=="pine"&&NAMES[d.kind])return NAMES[d.kind];
  if(d.kind==="broad"&&ratio<.62&&!d.street)return "ginkgo";
  // 둘레 나무끼리 같은 종이 되게 40m 칸으로 고르고, 열에 셋은 저마다
  const own=hash(x,z)/4294967296,cell=hash(Math.floor(x/38)*38+7,Math.floor(z/38)*38+3)/4294967296,u=frac(own*7.7)<.28?frac(own*3.1):frac(cell*5.3),wild=wood(x,z);
  if(d.kind==="pine")return near2(wild?MIX.pinewood:MIX.pinepark,wild?own:u);
  return near2(/gate-fence/.test(n)?MIX.gate:d.street?MIX.street:wild?MIX.wood:q.o===window.__g?.campusTrees?.broad||/garden/.test(n)?MIX.park:MIX.door,wild?frac(own*3.1):u);
}
const wood=(x,z)=>(window.Forest?.densAt?.(x,z)||0)>.5;
function unclaim(q){
  if(!q.claims)return false;
  if(q.missed){overlaps.delete(q);q.missed.length=0;}
  let freed=false;
  for(const c of q.claims)if(claims.get(c[0])===c){claims.delete(c[0]);freed=true;}
  q.claims.length=0;return freed;
}
function* update(q){
  if(q.retired)return;
  const o=q.o,a=o.instanceMatrix.array,cap=o.instanceMatrix.count,vis=q.vis;
  const tint=q.d.street&&q.cv!==o.instanceColor?.version?o.instanceColor?.array:null;
  q.mv=o.instanceMatrix.version;q.cv=o.instanceColor?.version;q.n=o.count;
  if(q.d.drop)return;if(q.cap!==cap){if(q.at>=0)release(q.at,q.cap);q.at=block(cap);q.cap=cap;q.old=q.d.crown?null:new Float32Array(cap*16);q.up=new Uint8Array(cap);}
  o.updateWorldMatrix(true,false);const W=o.matrixWorld,e=_w.elements,d=q.d,G=window.__g,plain=W.equals(I4),count=d.crown&&!o.count&&bareOf(sea)?cap:o.count;let k=0;// 겨울에 수관만 치우던 모듈: 맨가지로 세운다
  const freed=d.crown&&unclaim(q);
  if(d.crown){q.claims??=[];q.trunks??=(o.parent?.children||[]).filter(t=>t.isInstancedMesh&&t!==o&&t.geometry.type==="CylinderGeometry"&&!/lamp|pole|post|jet|delin/.test(t.name));}
  for(let i=0;i<cap;i++){
    const j=i*16,row=q.at+i;if(!vis||i>=count||(a[j]===0&&a[j+5]===0)||CUT&&Survey.cut("tree",a[j+12],a[j+14])){if(q.up[i]){hide(row);q.up[i]=0;}continue;}
    if(q.up[i]&&q.sea===sea&&!d.crown){let same=true;for(let m=0;m<16;m++)if(q.old[j+m]!==a[j+m]){same=false;break;}
      // Roads can mark the north walk's cherry trees after placing the row.
      if(same&&!(tint&&tint[i*3]>1.5&&((ROWS.a[row*F+3]>>6)&15)!==ID.cherry))continue;}
    if(d.crown)_w.fromArray(a,j);
    else for(let m=0;m<16;m++){q.old[j+m]=a[j+m];e[m]=a[j+m];}
    if(!plain)_w.premultiply(W);
    const sx=Math.hypot(e[0],e[1],e[2]),sy=Math.hypot(e[4],e[5],e[6]),sz=Math.hypot(e[8],e[9],e[10]),x=e[12],z=e[14];let y=e[13],h=sy*d.h,w=(sx+sz)*.5*d.w;
    if(d.crown){
      if(!claim(q,row,x,z)){if(q.up[i]){hide(row);q.up[i]=0;}continue;}
      const top=y+h*.5,g=(window.Roads?.surfaceH||G?.hAt||(()=>y-h*.5))(x,z);if(top-g>1.2&&g<top){y=g-.05;h=top-g;}else y-=h*.5;}
    else if(d.street){const v=hash(x,z)/4294967296;h*=1.12+.22*v;w*=1.12;}
    const up=e[5]/sy,sp=ID[kindOf(q,x,z,w/h,i,h)]??0,wild=!d.crown&&!d.street&&!TRIM.has(SP[sp])&&wood(x,z);
    const t={x,y,z,h:wild?Math.max(5,h*1.12):h,w:wild?0:w,sp,form:wild?1:0,yaw:Math.atan2(e[8]/sz,e[0]/sx)};
    if(up<.985){_w.decompose(_v,_q,_s);const f=_q.w<0?-1:1;t.q=[_q.x*f,_q.y*f,_q.z*f];}// 넘어진 나무는 넘어진 대로
    put(row,t);q.up[i]=1;
    if(++k%240===0){yield;if(q.retired)return;}// 기다리는 동안 자리를 다른 나무가 가져갔을 수 있다
  }
  q.sea=sea;
  if(freed)retryCrowns();
}
const I4=new T.Matrix4();
// 수관만 InstancedMesh 이고 줄기는 따로 원기둥인 나무: 줄기 하나에 나무 하나만 세우고(수관 덩어리를 여럿 겹친 나무가 있다) 원기둥은 치운다
const stumps=new Set(),claims=new Map(),overlaps=new Set();
// 다른 묶음에 밀린 좌표만 기억한다. 사라진 물체나 이전 소유자를 참조하지 않는다.
function deferCrown(q,x,z){
  overlaps.add(q);(q.missed??=[]).push(x,z);
}
function covered(x,z,q){
  for(let i=-1;i<2;i++)for(let k=-1;k<2;k++){
    const c=claims.get((Math.round(x)+i)*65536+Math.round(z)+k);
    if(!c||Math.hypot(c[1]-x,c[2]-z)>=.7)continue;
    if(!q||c[4]===q)return true;
    if(q.d.kind!=="willow"){deferCrown(q,x,z);return true;}
    deferCrown(c[4],c[1],c[2]);hide(c[3]);claims.delete(c[0]);
  }
  return false;
}
// 자리가 실제로 비었을 때만 원래 작업 대기열로 돌린다.
function retryCrowns(){
  for(const q of overlaps)if(q.vis&&!q.wait){
    const a=q.missed;
    for(let i=0;i<a.length;i+=2)if(!covered(a[i],a[i+1])){
      q.wait=true;queue.push(q);break;
    }
  }
}
function claim(q,row,x,z){
  for(const o of q.trunks){const a=o.instanceMatrix.array;for(let i=0;i<o.count;i++){const j=i*16;if(Math.hypot(a[j+12]-x,a[j+14]-z)>.4||a[j+5]&&(a[j+5]<1.2||Math.hypot(a[j],a[j+2])>1))continue;if(a[j+5]){a.fill(0,j,j+12);o.instanceMatrix.needsUpdate=true;stumps.add(o.name);}}}
  if(covered(x,z,q))return false;
  const c=[Math.round(x)*65536+Math.round(z),x,z,row,q];claims.set(c[0],c);q.claims.push(c);return true;
}
const pools={...keyed(),due:false},zones={...keyed(),due:false};
function* zoneSteps(){// 줄기 하나가 나무 하나. 종은 같은 자리 수관의 폭과 줄기 색으로(겨울에는 수관이 없어 한 번 본 것을 기억한다)
  const s=zones,by={};s.due=false;s.gen++;for(const q of srcs.values())if(q.d.zone){const o=q.o;q.mv=o.instanceMatrix.version;q.n=o.count;q.vis=shown(o);by[q.d.zone]=q;}
  const crown=new Map();for(const k of ["broad","pine","willow"]){const q=by[k];if(!q?.vis)continue;const a=q.o.instanceMatrix.array;for(let i=0;i<q.n;i++){const j=i*16;if(a[j+5]){const id=keyOf(a[j+12],a[j+14]);if(k==="willow"||!crown.has(id))crown.set(id,[k,a[j+13]+a[j+5]*.5,Math.hypot(a[j],a[j+2])]);}}}
  yield;const q=by.trunk;if(q?.vis&&!q.retired){
    const o=q.o,a=o.instanceMatrix.array,C=o.instanceColor?.array;let k=0;
    for(let i=0;i<q.n;i++){
      const j=i*16,th=a[j+5];if(!th)continue;const x=a[j+12],y=a[j+13],z=a[j+14],id=keyOf(x,z);if(CUT&&Survey.cut("tree",x,z))continue;let row=s.map.get(id);if(row!==undefined&&Math.abs(ROWS.a[row*F+1]-y)<.02){ROWS.g[row]=s.gen;continue;}
      if(row===undefined)row=take(s,id);else ROWS.g[row]=s.gen;const c=crown.get(id),g=C?C[i*3]:0,b=C?C[i*3+2]:0;let sp=known.get(id);
      const slim=Math.abs(Math.hypot(a[j],a[j+2])-.22)<.004,h=slim&&c?c[1]-y:th/(slim?.64:c?.[0]==="pine"?.5:c?.[0]==="willow"?.42:.48);
      if(!sp){sp=!c?"zelkova":c[0]!=="broad"?c[0]:g>.25&&b>.2?"plane":g<.08?"cherry":c[2]/h<.46?"ginkgo":c[2]/h<.62?"maple":"zelkova";if(c)known.set(id,sp);}
      put(row,{x,y,z,h,sp:ID[sp],form:0});if(++k%200===0){yield;if(q.retired||o.instanceMatrix.version!==q.mv){s.due=true;return;}}
    }
  }
  sweep(s);
}
function* poolSteps(){
  const s=pools;s.due=false;s.gen++;let k=0;
  for(const q of [...srcs.values()]){
    if(q.retired||!q.d.pool)continue;const o=q.o,I=o.instanceMatrix,a=I.array,n=o.count,v=I.version,C=o.instanceColor?.array;q.mv=v;q.n=n;q.vis=shown(o);if(!q.vis)continue;
    for(let i=0;i<n;i++){
      const j=i*16;if(a[j]===0&&a[j+5]===0)continue;const x=a[j+12],z=a[j+14],id=keyOf(x,z);let row=s.map.get(id);
      if(row!==undefined&&Math.abs(ROWS.a[row*F+1]-a[j+13])<.02)ROWS.g[row]=s.gen;
      else{
        if(row===undefined)row=take(s,id);else ROWS.g[row]=s.gen;const sx=Math.hypot(a[j],a[j+1],a[j+2]),sy=Math.hypot(a[j+4],a[j+5],a[j+6]),h=sy*q.d.h,w=sx*q.d.w,sp=dressKind(q.d.kind==="pine",w/h,C?[C[i*3],C[i*3+1],C[i*3+2]]:[1,1,1],sea,x,z),wild=!TRIM.has(sp)&&wood(x,z);
        put(row,{x,y:a[j+13],z,h:wild?Math.max(5,h*1.12):h,w:wild?0:w,sp:ID[sp]??0,form:wild?1:0,yaw:Math.atan2(a[j+8],a[j])});k+=3;
      }
      if(++k>700){k=0;yield;if(q.retired||o.instanceMatrix!==I||I.version!==v||o.count!==n){s.due=true;return;}}// 그새 다시 채웠으면 처음부터
    }
  }
  sweep(s);
}
let work=null;const queue=[];
function check(){
  let freed=false;
  for(const q of srcs.values()){
    const o=q.o,pool=q.d.pool?pools:q.d.zone?zones:null,vis=shown(o);
    if(vis===null){
      q.retired=true;if(unclaim(q))freed=true;
      if(pool)pool.due=true;else if(q.at>=0)release(q.at,q.cap);
      if(!o.layers.mask)o.layers.mask=q.mask;
      srcs.delete(o);continue;
    }
    if(o.layers.mask){q.mask=o.layers.mask;o.layers.mask=0;}
    if(pool){if(vis!==q.vis||q.mv!==o.instanceMatrix.version||q.n!==o.count)pool.due=true;continue;}
    if(!q.wait&&(vis!==q.vis||q.mv!==o.instanceMatrix.version||q.n!==o.count||q.d.street&&q.cv!==o.instanceColor?.version||q.cap!==o.instanceMatrix.count&&!q.d.drop)){q.vis=vis;q.wait=true;queue.push(q);}
  }
  if(freed)retryCrowns();
}
function step(ms){const end=performance.now()+ms;while(performance.now()<end){if(!work){const q=queue.shift();if(q){q.wait=false;work=update(q);}else if(zones.due)work=zoneSteps();else if(pools.due)work=poolSteps();else if(looking)work=looking,looking=null;else return;}if(work.next().done)work=null;}}
/* 숲길 둘레 나무(forest.js 가 카메라 둘레 고리에 채우는 것). 한 번에 한 종류씩, 고리에 새로 들어온 나무만 적고 벗어난 나무만 지운다 */
const ring={m:null,c:null,n:0,sets:[["broad",8.1,960,1],["pine",9.2,540,0]].map(([k,H,cap,idx])=>({...keyed(),k,H,cap,idx,x:1e9,z:1e9,key:"",due:false}))};
function forestRing(c){
  const Fo=window.Forest,G=window.__g;if(!Fo?.fillNear||Fo.off||!G?.campusTrees)return;const key=sea+tierNow();if(Fo.dirty?.())for(const s of ring.sets)s.due=true;
  const s=ring.sets.find(s=>s.due||s.key!==key||Math.hypot(c.x-s.x,c.z-s.z)>=12);if(!s)return;if(!ring.m){ring.m=new Float32Array(960*16);ring.c=new Float32Array(960*3);}
  const m=ring.m,n=Fo.fillNear(G.campusTrees[s.k].geometry,m,ring.c,0,s.cap,c.x,c.z,s.idx),fresh=s.key!==key,edge=({low:55,ultralow:55,high:130}[tierNow()]||90)-12,mix=s.k==="pine"?MIX.pinewood:MIX.wood;
  s.x=c.x;s.z=c.z;s.key=key;s.due=false;s.gen++;
  for(let r=0;r<n;r++){
    const j=r*16,x=m[j+12],z=m[j+14],id=keyOf(x,z);let row=s.map.get(id);if(row!==undefined&&!fresh&&Math.abs(ROWS.a[row*F+1]-m[j+13])<.04){ROWS.g[row]=s.gen;continue;}
    if(row===undefined)row=take(s,id);else ROWS.g[row]=s.gen;const u=hash(x,z)/4294967296;
    put(row,{x,y:m[j+13],z,h:Math.max(6,Math.hypot(m[j+4],m[j+5],m[j+6])*s.H*1.12),sp:ID[near2(mix,frac(u*3.1))],form:1,edge});
  }
  sweep(s);ring.n=ring.sets.reduce((t,q)=>t+q.map.size,0);
}

/* ───────── 돌리기 ───────── */
const wall=()=>{const l=document.getElementById("loading");return !!l&&!l.hidden;};
let lastScan=0,sig="",sun=null,dead=false,last=0,curbs=false;
function tick(){
  if(dead||!API.active||document.hidden)return;const now=performance.now(),G=window.__g,c=window.FieldLink?.view?.eye?{x:FieldLink.view.eye[0],z:FieldLink.view.eye[2]}:camera.position;
  try{
    const s=season();if(s!==sea&&!busy)setSeason(s);if(lowNow()!==low&&!busy)load();
    const g=(G?.scene.children.length||0)+"|"+(window.IdleMods?.done?.length||0)+"|"+(window.BuildQueue?.pending||0);if(G&&(g!==sig&&now-lastScan>1200||now-lastScan>9000)){sig=g;lastScan=now;looking=scanSteps();}
    if(!curbs&&window.Roads?.ready){curbs=true;lift();}// 길이 나중에 놓였으면 그 전에 세운 길가 나무도
    check();if(G)forestRing(c);
    U.uWx.value.x=clamp(window.Roads?.wet?.()||0);U.uWx.value.y=clamp(window.GfxPlus?.snow?+GfxPlus.snow()||0:0);
    if(!sun?.parent)sun=scene.children.find(o=>o.isDirectionalLight&&o.castShadow)||scene.children.find(o=>o.isDirectionalLight)||null;
  }catch(e){if((API.errors=(API.errors||0)+1)<4)console.warn("Trees",e);}
}
// Detach Three's old disposal listeners while the device is still lost.
function releaseTreeGPU(){
  FAR.job?.return();FAR.job=null;wantBake=FAR.ready=false;
  FAR.rt?.dispose();FAR.rt=FAR.u.value=null;
  for(const u of [main.u,shade.u,bakePass.u,U.uTi,U.uSpray,U.uBark])u.value?.dispose();
  geo?.dispose();farMesh?.geometry.dispose();
  if(mats)for(const mat of Object.values(mats))mat.dispose();
}
function frame(){
  if(dead)return;requestAnimationFrame(frame);if(!API.active||window.__gwCtxLost)return;
  if(sun)U.uSunW.value.copy(sun.position).sub(sun.target.position).normalize();
  const now=performance.now(),dt=now-last;last=now;if(queue.length||work||pools.due||zones.due||looking)step(wall()?16:clamp(dt*.05,2.2,40));// 프레임이 느린 기기에서도 따라잡게
  if(wantBake&&!busy&&!FAR.job){wantBake=false;FAR.job=bakeSteps(R3);}
  if(FAR.job&&!R3.getContext().isContextLost()){const n=wall()||navigator.webdriver?10:1;try{for(let i=0;i<n&&FAR.job;i++)if(FAR.job.next().done){FAR.job=null;stamp++;}}catch(e){FAR.job=null;API.errors=(API.errors||0)+1;console.warn("Trees bake",e);}}
}
API.start=o=>{
  const G=window.__g;scene=o?.scene||G?.scene;R3=o?.renderer||G?.renderer;camera=o?.camera||G?.camera;if(!scene||!R3||!camera)return false;
  if(!R3.capabilities.isWebGL2){quit();return true;}prepareGL(R3);if(window.GFX?.wind){U.gwTime=GFX.wind.gwTime;U.gwWind=GFX.wind.gwWind;}
  // 로딩 화면은 둘레 나무가 다 설 때까지 기다린다
  const from=performance.now();if(!window.BuildQueue?.off)window.BuildQueue?.slices?.("trees",()=>API.off||performance.now()-from>4e4||API.ready&&srcs.size>0&&!queue.length&&!work&&!pools.due&&!zones.due,()=>0);
  load();setInterval(tick,250);requestAnimationFrame(frame);addEventListener("gwanak:gfx",()=>{if(API.active&&lowNow()===low){dress();stamp++;}});
  R3.domElement.addEventListener("webglcontextlost",releaseTreeGPU);
  R3.domElement.addEventListener("webglcontextrestored",restoreTrees);return true;
};
// 멈추고 옛 나무를 되돌린다(고친 trees.js 를 다시 읽어 볼 때도 쓴다: Trees.stop() 뒤에 스크립트를 새로 붙인다)
function restoreTrees(){
  if(MD)MD=R3.getContext().getExtension("WEBGL_multi_draw");
  wantBake=true;API.refresh();
}
API.stop=()=>{
  dead=true;quit();
  R3?.domElement.removeEventListener("webglcontextlost",releaseTreeGPU);
  R3?.domElement.removeEventListener("webglcontextrestored",restoreTrees);
  releaseTreeGPU();
  mesh?.removeFromParent();farMesh?.removeFromParent();
};
// 직접 심기: 같은 이름으로 다시 부르면 갈아 끼운다. 아직 못 읽었으면 읽은 뒤에 심는다
const own=new Map();
function plant(name){const o=own.get(name);if(o.n)release(o.at,o.n);o.n=0;if(!o.list?.length){own.delete(name);return;}o.n=o.list.length;o.at=block(o.n);o.list.forEach((t,i)=>put(o.at+i,{...t,sp:ID[t.sp]??0}));}
API.set=(name,list)=>{const o=own.get(name)||{at:0,n:0};o.list=CUT&&list?list.filter(t=>!Survey.cut("tree",t.x,t.z)):list;own.set(name,o);if(API.active)plant(name);};
API.near=(x,z,r)=>{const R=ROWS,o=[];for(let i=0;i<R.n;i++)if(R.on[i]){const d=Math.hypot(R.x[i]-x,R.z[i]-z);if(d<r)o.push({x:R.x[i],y:R.y[i]-R.h[i]*.5,z:R.z[i],h:R.h[i],d,sp:SP[(R.a[i*F+3]>>6)&15],up:(R.a[i*F+3]>>18&63)/10});}return o;};
API.shade=(x,z)=>{const R=ROWS;let w=0;for(let i=0;i<R.n;i++)if(R.on[i]&&R.h[i]>3.5){const dx=R.x[i]-x,dz=R.z[i]-z,d=dx*dx+dz*dz;if(d<81)w+=1-Math.sqrt(d)/9;}return w;};
Object.defineProperty(API,"stamp",{get:()=>stamp});
API.busy=()=>busy||!!work||queue.length>0||pools.due||zones.due||!!looking||!!FAR.job||wantBake;API.count=()=>{let n=0;for(let i=0;i<ROWS.n;i++)n+=ROWS.on[i];return n;};
API.stats=()=>({active:API.active,low,season:sea,md:!!MD,trees:API.count(),sources:srcs.size,ring:ring.n,parts:PARTS.length,q:+Qk.toFixed(2),main:[main.draws,main.inst,Math.round(main.tris)],shadow:[shade.draws,shade.inst,Math.round(shade.tris)],far:FAR.ready?ROWS.n:0,bake:FAR.px.value.toArray(),stumps:[...stumps],errors:API.errors||0,error:API.error});
API.rows=ROWS;API.scan=scan;API.parts=()=>PARTS;API.species=SP;API.refresh=()=>{stamp++;main.stamp=shade.stamp=-1;};API.setSeason=setSeason;API.force=l=>{TIER.high.lod=TIER.mid.lod=TIER.low.lod=l;stamp++;main.stamp=-1;};
if(QS.get("treeview")!=="1")(function go(n){if(window.__g?.renderer&&API.start()||n>1200)return;setTimeout(()=>go(n+1),100);})(0);
})();
