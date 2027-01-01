/* glass-fx.js: 건물 창유리 공통 셰이더 (2026-12-24, 실사화) window.GlassFX
   건물 모듈마다 창을 파란 그라데이션으로 그려 만화처럼 보이던 것을, 외벽 재질에 한 겹 덧붙여 실제 유리처럼 바꾼다.
   모듈 파일은 고치지 않는다. 그리기 호출과 텍스처는 늘지 않는다(셰이더 계산과 정점 속성 glz 하나).

   어느 픽셀이 유리인가
     외벽 아틀라스는 모듈이 달라도 창 자리의 거칠기 맵을 낮게(0.1~0.37) 칠해 둔다. 거칠기가 낮고 색이 푸르거나 청록인 픽셀만 유리로 본다.
     창틀은 무채색이나 따뜻한 색이라 빠진다(금속 반사만 끈다). 아틀라스에 그려 둔 밝은 블라인드는 지우지 않고 색기를 빼서 유리 뒤 블라인드로 쓴다
     (지우면 창살까지 뭉개져 점선이 되고, 그대로 두면 220동처럼 분홍빛이 돈다). 301, 302동의 금속도 높은 띠(스팬드럴)는 방 없이 매끈한 판으로 둔다.
   유리 한 장의 자리(glz 속성)
     벽이나 창 사각형마다 [왼쪽에서, 위에서, 판 폭, 판 높이](1/200 m). GlassFX.measure 가 지오메트리를 읽어 채운다.
     큰 면은 3.6m 칸으로 나누되 폭을 음수로 적는다: 실제 창살 자리가 아니므로 판마다 달리 그리지 않는다(어긋난 회색 판이 생긴다). 속성이 없는 메시도 같다.
   비치는 것(2026-12-26, 카카오 로드뷰 2026-08 대조)
     하늘 돔과 같은 색 객체와 구름 지도(gwCloudMap)를 반사 방향으로 직접 읽어 구름 모양이 또렷하다. 지평선 아래는 40m 앞 가로수 줄, 95m 앞 건물, 땅을 계산으로 그린다(추정 배치).
     정면 반사율은 커튼월 0.30, 벽에 난 창 0.13, 1층 로비 0.12, 비스듬하면 0.6 이상. 커튼월인지는 둘레 2.5m 거칠기 평균으로 가른다(낮음은 창 크기로만).
     판마다 1도 안팎 기울기와 배부름, 커튼월 몇 장은 살짝 열린 창, 해 글린트, 방 깊이(천장 형광등, 뒷벽, 옆벽, 바닥), 창턱 짐, 블라인드, 기숙사 커튼, 먼지.
     색은 청록에서 하늘빛, 청록이나 녹색 유리로 칠한 동(72, 10-1, 39, 43동 등)은 그 색을 더 남긴다.
   낮은 품질(휴대폰, ?gfx=low): 방 깊이, 짐, 앞 건물, 구름 잔결을 뺀다. 더 읽는 텍스처는 구름 지도 한 번뿐이다.
   밤: 켜짐, 색, 밝기는 night-lights.js 가 정한 값을 그대로 쓰고 방 안 명암만 조금 얹는다(평균 1).
   붙는 때: NightLights.patch 를 감싸 재질이 처음 컴파일되기 전에 붙인다. 이미 그려진 재질은 새 프로그램을 뒤에서 준비한 뒤 하나씩 바꾼다.
   ?glass=0 이면 끔(전후 비교). 블라인드 비율, 방 크기, 짐은 추정이고 동마다 조사한 값이 아니다. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const QS=new URLSearchParams(location.search);
const API=window.GlassFX={off:QS.get("glass")==="0",patched:0,measured:0,errors:0};
API.stats=()=>({off:API.off,low:LOW,patched:API.patched,measured:API.measured,waiting:Q.length+jobs.size});
const LOW=!!window.__isMobile||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"")||!!window.__isMobile&&innerWidth<innerHeight||
  /^(low|ultralow)$/.test(QS.get("gfx")||"")||!!(navigator.deviceMemory&&navigator.deviceMemory<=4);
const Q=[],jobs=new Set();
API.low=LOW;
if(API.off){API.measure=function*(){};return;}

/* 공유 uniform. glU: 낮 세기, 방 깊이 켜기, 땅 높이(m, 플레이어 자리), 방 밝기. 나머지는 render.js 하늘 셰이더와 같은 색 객체. */
const col=(r,g,b)=>({value:new T.Color(r,g,b)});
const U={glU:{value:new T.Vector4(1,LOW?0:1,0,1)},glTop:col(.04,.15,.49),glHor:col(.46,.60,.79),glSunH:col(.74,.82,.90),glCl:col(1.9,1.9,1.9),glCd:col(.70,.75,.83)};
API.uniforms=U;

const COMMON=`
uniform vec4 glU;uniform vec4 glM;uniform float glSp;uniform vec3 glTop;uniform vec3 glHor;uniform vec3 glSunH;uniform vec3 glCl;uniform vec3 glCd;
varying vec4 vGlz;varying vec3 vGlP;
float glG=0.0,glB=0.0,glNs=1.0;vec3 glE=vec3(0.0),glF0=vec3(0.04),glR=vec3(0.0);
vec4 glH(vec2 p){vec4 q=fract(p.xyxy*vec4(0.1031,0.1030,0.0973,0.1099));q+=dot(q,q.wzxy+33.33);return fract((q.xxyz+q.yzzw)*q.zywx);}
// 판 가운데 좌표는 보간 오차가 1cm 안팎 있어 정수 해시 대신 이어진 잡음을 쓴다(판 하나 안에서 값이 튀지 않는다)
vec4 glN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.0-2.0*f);
  return smoothstep(0.2,0.8,mix(mix(glH(i),glH(i+vec2(1.0,0.0)),f.x),mix(glH(i+vec2(0.0,1.0)),glH(i+vec2(1.0,1.0)),f.x),f.y));}
`;
/* 유리에 비친 바깥(glR): 하늘 그라데이션, 하늘 돔과 같은 자리의 구름, 맞은편 나무와 건물 윤곽, 땅. 환경맵은 흐려서 구름이 뭉개지므로 쓰지 않는다. */
const OUTSIDE=`
    float lr=max(length(R.xz),0.05),el=R.y/lr,up=max(R.y,0.0),along=dot(R.xz,tg)/lr;
    vec3 hz=glHor;
    #ifdef USE_FOG
      float sd=max(dot(R,gwFogB.xyz),0.0);sd*=sd;hz=mix(hz,glSunH,clamp(gwFogB.w*sd*sd,0.0,1.0));
    #endif
    glR=mix(hz,glTop,sqrt(up));
    #ifdef USE_FOG
    {
      vec2 cu=gwCloudUV(P,R)+gwCloudA.yz;
      #ifdef GLASS_LOW
        float dp=textureLod(gwCloudMap,cu,0.0).r+gwCloudA.w-0.97,den=smoothstep(-0.06,0.13,dp);
      #else
        vec4 cf=textureLod(gwCloudMap,cu,0.0);
        float dp=cf.r+(textureLod(gwCloudMap,cu*4.7+vec2(0.7,0.36)-gwCloudA.yz*1.15+cf.a*0.14,0.0).r-0.5)*0.30+gwCloudA.w-0.98,den=smoothstep(-0.015,0.095,dp);
      #endif
      den*=smoothstep(0.0,0.10,up);
      vec3 cc=mix(glCd,glCl*1.12,clamp(exp(-max(dp,0.0)*6.5)*1.08,0.0,1.0));
      glR=mix(glR,mix(cc,hz,0.40*(1.0-smoothstep(0.01,0.36,up))),den*0.96);
    }
    #endif
    {
      float sun=glU.x+0.02;
      #ifndef GLASS_LOW
        // 95m 앞 건물: 나무 위로 몇 채만 흐리게
        float a2=(s+along*95.0)/21.0,yb=P.y+el*95.0-glU.z;vec4 bh=glH(vec2(floor(a2),3.0+floor(dot(P.xz,gN.xz)/80.0)));
        float ft=fract(a2),bt=8.0+13.0*bh.x;
        float bd=step(0.45,bh.y)*(1.0-smoothstep(bt-0.7,bt+0.7,yb))*smoothstep(0.02,0.06,ft)*(1.0-smoothstep(0.80+0.14*bh.z,0.84+0.14*bh.z,ft));
        glR=mix(glR,mix(mix(vec3(0.42,0.40,0.37),vec3(0.36,0.22,0.16),step(0.6,bh.w))*sun*(1.0-0.30*smoothstep(0.40,0.50,abs(fract(yb/3.7)-0.5)+0.18)),hz,0.30),bd*0.85);
      #endif
      // 40m 앞 가로수 줄
      float a1=s+along*40.0,yh=P.y+el*40.0-glU.z;
      float tt=7.4+2.1*sin(a1*0.19+1.0)+1.3*sin(a1*0.47)+0.8*sin(a1*1.13+2.0*sin(a1*0.31)),lf=0.5,ed=0.9;
      #ifndef GLASS_LOW
        lf=glN(vec2(a1,yh)*1.15).x;tt+=(lf-0.5)*0.9;ed=0.35;
      #endif
      float tr=1.0-smoothstep(tt-ed,tt+ed,yh);
      vec3 tc=mix(vec3(0.022,0.040,0.018),vec3(0.105,0.165,0.055),clamp(yh/tt,0.0,1.0)*(0.55+0.45*lf));
      // 위에서 내려다볼 때는 땅이 비친다
      glR=mix(glR,mix(tc,vec3(0.17,0.18,0.16),smoothstep(1.0,-9.0,yh))*sun,tr);
    }
`;
const MAIN=`
{
  float glFoot=max(length(dFdx(vGlP)),length(dFdy(vGlP)));
  vec3 gN=inverseTransformDirection(normal,viewMatrix);
  float gm=1.0-smoothstep(0.3,0.6,abs(gN.y)),sp=0.0,curt=1.0;
  vec3 c=diffuseColor.rgb;
  float mx=max(c.r,max(c.g,c.b))+1e-4,lum=dot(c,vec3(0.213,0.715,0.072));
  #ifndef GLASS_CUBE
    gm*=1.0-smoothstep(glM.x,glM.y,roughnessFactor);
    sp=glSp*smoothstep(0.55,0.65,metalnessFactor);
    // 301, 302동 아틀라스의 짙은 창살 선. 창살 부품이 오기 전에도 창이 나뉘어 보이게 남기고, 부품이 오면 옆으로 삐져나와도 티 나지 않게 부품과 같은 색으로 칠한다
    float bar=gm*glSp*(1.0-smoothstep(0.07,0.12,lum));gm-=bar;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.10,0.145,0.155),bar);metalnessFactor*=1.0-bar;roughnessFactor=mix(roughnessFactor,0.5,bar);
    #if defined(USE_ROUGHNESSMAP)&&!defined(GLASS_LOW)
    {// 둘레 2.5m 가 거의 다 유리면 커튼월, 벽이 섞이면 벽에 난 창
      vec2 tx=vec2(textureSize(roughnessMap,0));float tpm=length(dFdy(vRoughnessMapUv*tx))/max(length(dFdy(vGlP)),1e-5);
      curt=max(glSp,1.0-smoothstep(0.40,0.62,textureLod(roughnessMap,vRoughnessMapUv,clamp(log2(max(tpm*2.5,1.0)),0.0,7.0)).g*roughness));}
    #else
      curt=max(glSp,0.55);
    #endif
  #endif
  if(gm>0.01){
    glG=gm*smoothstep(0.18,0.30,(max(c.b,c.g)-c.r)/mx);
    #ifndef GLASS_CUBE
      // 아틀라스에 그려 둔 블라인드: 유리 뒤에 있는 것처럼 색기를 빼고 약하게 반사시킨다
      glB=(gm-glG)*smoothstep(0.34,0.46,lum);
      metalnessFactor*=1.0-gm;
      roughnessFactor=mix(roughnessFactor,max(roughnessFactor,0.36),gm);
      diffuseColor.rgb=mix(diffuseColor.rgb,lum*0.74*vec3(1.0,0.99,0.95),glB);
    #endif
  }
  if(glG+glB>0.01){
    vec3 P=vGlP+cameraPosition,V=normalize(vGlP);
    vec2 tg=normalize(vec2(-gN.z,gN.x)+1e-6);
    float s=dot(P.xz,tg);
    // has: 잰 면, real: 판 경계가 실제 판유리나 창 칸과 맞는 면(넓은 면을 3.6m로 나눈 칸은 짐작이라 판마다 달리 그리지 않는다)
    vec4 q=vGlz*0.005;float has=step(2.0,abs(vGlz.z)),real=step(2.0,vGlz.z);q.z=abs(q.z);
    if(has<0.5)q=vec4(1.8,(1.0-fract(P.y/3.6))*3.6,3.6,3.6);
    float pw=q.z,ch=q.w,px=q.x-floor(max(q.x-0.004,0.0)/pw)*pw,yt=q.y-floor(max(q.y-0.004,0.0)/ch)*ch;
    float sc=s-px+0.5*pw,yc=P.y+yt-0.5*ch;
    float near=1.0-smoothstep(0.10,0.50,glFoot);
    vec4 h=vec4(0.5);if(real*near>0.0)h=mix(h,glN(vec2(sc,yc)/0.55),near);
    float room=floor(sc/6.3),fl=floor(yc/3.7);
    vec4 r=mix(vec4(0.5),glH(vec2(room,fl)+11.0),near);
    float day=glU.x;
    curt*=mix(1.0,smoothstep(2.0,2.9,ch),real);
    // 1층 로비 유리는 반사가 약하고 어두운 안이 보인다
    float gy=P.y-glU.z,lob=curt*smoothstep(-2.5,-1.0,gy)*(1.0-smoothstep(3.0,4.4,gy));

    // 녹색 쪽이거나 붉은 기가 아주 적은 청록만 제 색을 남긴다. 흔한 청회색 그라데이션은 무채색에 가깝게
    float teal=max(smoothstep(-0.07,0.08,(c.g-c.b)/mx),smoothstep(0.62,0.80,(mx-c.r)/mx)*smoothstep(-0.36,-0.20,(c.g-c.b)/mx))*glM.z;
    vec3 tint=mix(vec3(0.91,1.01,1.02),clamp(c/max(lum,1e-3),0.35,1.6),mix(0.16,0.50,teal)+0.24*(1.0-teal)*smoothstep(0.76,0.90,(mx-c.r)/mx));// 38, 126, 943동처럼 짙은 청색으로 칠한 유리는 푸른 기를 조금 더

    // 판유리마다 조금씩 다른 기울기와 배부름. 커튼월 몇 장은 살짝 열린 창
    float vent=real*curt*step(0.93,h.w);
    vec2 tl=(h.xy-0.5)*mix(0.014,0.030,curt)+real*vec2(px/pw-0.5,0.5-yt/ch)*0.016*(h.z-0.3)+vec2(0.0,0.045*vent);
    #ifndef GLASS_LOW
      tl+=0.0016*near*sin(vec2(yt*2.7+h.z*40.0,s*3.3+h.w*40.0));
    #endif
    vec3 n2=normalize(gN+vec3(tg.x*tl.x,tl.y,tg.y*tl.x));
    normal=normalize(mix(normal,(viewMatrix*vec4(n2,0.0)).xyz,glG));
    vec3 d=vec3(dot(V.xz,tg),V.y,max(0.06,-dot(V,gN)));
    vec3 R=reflect(V,n2);
    float gz=1.0-min(1.0,d.z),fr=gz*gz;fr*=fr*gz;
`+OUTSIDE+`
    glR*=mix(1.15,1.40,curt)*(1.0-0.22*vent);

    // 유리 안쪽
    float pane=1.0-smoothstep(2.9,3.3,ch),head=mix(0.55,0.0,pane);
    vec3 inC=vec3(0.92,1.02,1.02)*mix(0.036,0.022,curt)*(1.25-0.5*clamp(yt/ch,0.0,1.0));
    #ifndef GLASS_LOW
    float deep=glU.y*near*has*(1.0-sp);
    if(deep>0.01){
      float cT=max(0.08,yt+mix(-0.55,0.35,pane)),fT=max(0.10,max(2.75,ch+0.1)-cT);
      float xr=clamp(s-room*6.3,0.02,6.28),D=4.5+4.0*r.x;
      float tx=(d.x>0.0?6.3-xr:xr)/max(abs(d.x),1e-3),ty=(d.y>0.0?cT:fT)/max(abs(d.y),1e-3),tz=D/d.z;
      float tt=min(tx,min(ty,tz)),z=tt*d.z,hx=xr+tt*d.x,hy=tt*d.y-cT;
      float lit=step(0.42,r.y),lamp=0.0;vec3 wc=mix(vec3(0.56,0.53,0.47),vec3(0.47,0.51,0.52),r.z),k;
      float blur=1.0-smoothstep(0.02,0.16,glFoot*(1.0+z*0.12));
      if(ty<=tx&&ty<=tz&&d.y>0.0){k=vec3(0.60);
        lamp=mix(0.09,(1.0-smoothstep(0.10,0.16,abs(fract(hx/2.1)-0.5)*2.1))*step(fract(z/1.8),0.70),blur);}
      else if(ty<=tx&&ty<=tz)k=mix(vec3(0.20,0.17,0.14),vec3(0.24,0.25,0.25),r.w);
      else if(tz<=tx){k=wc;
        k*=1.0-0.55*blur*step(abs(hx-1.0-4.2*r.w),0.45)*step(hy,-0.75);
        k*=1.0-0.45*blur*step(0.55,r.x)*step(3.2,hx+2.0*r.z)*step(fract(hy*2.4),0.72)*step(hy,-0.9);}
      else k=wc*0.82;
      float il=0.60*exp(-z/2.3)+0.05+0.26*lit;
      vec3 deepC=(k*il*0.15+vec3(0.95,1.0,0.98)*lamp*(0.03+0.40*lit)*(1.0-0.5*curt))*glU.w;
      glNs=mix(1.0,clamp(0.70+k.g*0.45+lamp*0.9,0.70,1.45),deep*0.8);
      // 창턱과 창가 짐: 유리 0.3m 뒤에 놓인 책, 상자, 화분의 윗선
      float xo=s+d.x/d.z*0.3,yo=ch-yt+d.y/d.z*0.3;
      vec4 it=glH(vec2(floor(xo/0.31),fl+floor(sc/6.3)*0.0+5.0));
      float ih=(0.07+0.30*it.x)*step(0.45,it.y)*step(0.38,r.z)*mix(2.4,1.0,step(ch,2.6));
      float cl=(1.0-smoothstep(ih-glFoot,ih+glFoot,yo))*step(0.01,ih)*(1.0-smoothstep(0.03,0.12,glFoot))*pane;
      deepC=mix(deepC,mix(vec3(0.05),0.5*it.zwx+0.12,0.35)*0.10*(0.5+it.w),cl);
      inC=mix(inC,deepC,deep);
    }
    #endif

    // 블라인드와 커튼: 방마다 버릇이 있고 짝마다 조금 다르다. 커튼월은 드물게, 1층 로비는 없음
    float show=near*real*(1.0-sp)*(1.0-lob);
    float bp=smoothstep(0.50,0.53,0.62*r.z+0.38*h.z+glM.w-0.30*curt);
    float lv=clamp(mix(r.w,h.w,0.45),0.0,1.0);lv=0.10+0.95*lv*lv;
    float e=max(glFoot,0.008),yB=head+(ch-head)*lv;
    float bm=bp*(1.0-smoothstep(yB-e,yB+e,yt))*smoothstep(head-e,head+e+0.001,yt+0.001);
    vec3 bc=mix(vec3(0.74,0.72,0.66),vec3(0.66,0.68,0.68),step(0.55,r.x))*(0.88+0.18*h.y);
    float slat=r.y<0.4?sin(yt*125.0)*(1.0-smoothstep(0.006,0.018,glFoot)):sin(px*66.0)*(1.0-smoothstep(0.012,0.036,glFoot));
    bc*=1.0+0.10*slat-0.25*smoothstep(yB-0.05,yB,yt);
    if(glM.w>0.05&&r.x>0.45){// 기숙사, 아파트 커튼: 한쪽으로 걷은 천
      float cv=abs(px/pw-step(0.5,h.x)),cu=0.18+0.75*lv;
      bm=bp*(1.0-smoothstep(cu-e,cu+e,cv));
      bc=mix(vec3(0.58,0.53,0.46),mix(vec3(0.40,0.46,0.52),vec3(0.60,0.50,0.48),r.y),step(0.5,r.w))*(0.86+0.18*sin(px*42.0+3.0*sin(px*9.0)));
    }
    bm*=show;
    float dust=0.010+0.012*glN(P.xz*0.35+vec2(P.y*0.5,s*0.2)).x+0.02*real*pane*(1.0-smoothstep(0.0,0.22,ch-yt));
    // 판 가장자리 고무 줄: 창살 옆 짙은 선
    float gk=real*(1.0-smoothstep(0.015,0.04+glFoot,min(min(px,pw-px),min(yt,ch-yt))))*(1.0-smoothstep(0.008,0.03,glFoot));

    // 정면 반사율: 코팅 유리 커튼월 0.30, 벽에 난 창 0.13, 로비 0.12. 비스듬할수록 빨리 오른다
    float rl=mix(mix(0.13,0.30,curt),0.12,lob);
    rl=mix(rl,0.75,gz*gz*gz*0.70*mix(0.75,1.0,curt))*(1.0-0.7*gk);
    glF0=rl*mix(mix(vec3(0.95,1.0,1.02),vec3(0.92,1.03,0.98),curt),tint,0.35+0.35*teal);
    vec3 dc=mix(vec3(0.012)+vec3(0.020,0.040,0.042)*(1.0-curt)+sp*0.10*lum,bc*0.62,bm)*tint+c*teal*(0.10-0.05*bm)+vec3(0.50,0.48,0.43)*dust;
    diffuseColor.rgb=mix(diffuseColor.rgb,dc*(1.0-0.7*gk),glG);
    glE=inC*tint*(1.0-bm)*(1.0-sp)*(1.0-rl)*(1.0-fr)*(1.0-gk)*glG*day;
    glNs=mix(1.0,glNs*(1.0-0.22*bm),glG*(1.0-day));
    #ifndef GLASS_CUBE
      roughnessFactor=mix(mix(roughnessFactor,0.30,glB),0.085+0.9*dust,glG);
    #else
      glE+=glR*(glF0+(1.0-glF0)*fr)*glG;
      #ifdef GLASS_PHONG
        specularStrength*=1.0-0.6*glG;
      #endif
    #endif
  }
}
`;
const eq=(a,b)=>a===b;
function inject(sh,o){
  Object.assign(sh.uniforms,U,{glM:o.glM,glSp:o.glSp});
  sh.vertexShader=sh.vertexShader.replace("#include <common>","#include <common>\nattribute vec4 glz;varying vec4 vGlz;varying vec3 vGlP;")
    .replace("#include <begin_vertex>","#include <begin_vertex>\n{vec4 glw=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\nglw=instanceMatrix*glw;\n#endif\nvGlz=glz;vGlP=(modelMatrix*glw).xyz-cameraPosition;}");
  const defs=(LOW?"#define GLASS_LOW\n":"")+(o.cube?"#define GLASS_CUBE\n":"")+(o.phong?"#define GLASS_PHONG\n":"");
  // 발광 조각을 여기서 펼치면 gfx-plus.js 의 옛 창 반사(하늘색을 더하던 것)는 자리를 못 찾아 붙지 않는다. 먼저 붙었으면 끈다.
  // eng-towers.js 가 유리 색을 회색으로 빼고 하늘빛을 더하던 줄은 유리 자리에서만 끈다.
  let fs=sh.fragmentShader.replace("if(gpWall>0.01){","if(false){").replace("glass*.68*uDay","glass*.68*uDay*(1.0-glG)").replace("uSky*gm*uDay","uSky*gm*uDay*(1.0-glG)")
    .replace("#include <common>","#include <common>\n"+defs+COMMON)
    .replace("#include <emissivemap_fragment>",T.ShaderChunk.emissivemap_fragment+MAIN)
    .replace("#include <aomap_fragment>","totalEmissiveRadiance=totalEmissiveRadiance*glNs+glE;\n#include <aomap_fragment>");
  if(!o.cube)fs=fs.replace("#include <lights_physical_fragment>","#include <lights_physical_fragment>\nmaterial.specularColor=mix(mix(material.specularColor,vec3(0.10),glB),glF0,glG);")
    .replace("#include <lights_fragment_maps>","#include <lights_fragment_maps>\n#if defined(RE_IndirectSpecular)\nradiance=mix(radiance,glR,min(1.0,glG+glB));\n#endif");
  sh.fragmentShader=fs;
}
const seen=new WeakSet(),mats=new WeakSet();
function install(m,o){
  const cube=!m.isMeshStandardMaterial,proto=T.Material.prototype;
  const opt={cube,phong:!!m.isMeshPhongMaterial,glM:{value:new T.Vector4(o.lo??.375,o.hi??.44,o.keep??1,o.kind==="dorm"?.14:0)},glSp:{value:m.userData.engTowers?1:0}};// 층 사이 금속 띠는 301, 302동 아틀라스만 금속도로 구분해 두었다
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.onBeforeCompile=function(sh,r){if(prev&&!eq(prev,proto.onBeforeCompile))prev.call(this,sh,r);inject(sh,opt);};
  m.onBeforeCompile.gwWraps=prev;
  m.customProgramCacheKey=function(){return (key&&!eq(key,proto.customProgramCacheKey)?key.call(this):eq(prev,proto.onBeforeCompile)?"":String(prev))+"|glass2"+(LOW?"L":"")+(cube?"c":"");};
}
// 불투명한 MeshStandard, MeshPhong 유리 재질만. 렘버트 외벽은 유리 자리를 알 수 없어 그대로 둔다.
function usable(m){return !!m&&m.isMaterial&&!m.transparent&&!seen.has(m)&&(m.isMeshStandardMaterial||m.isMeshPhongMaterial);}
function patch(m,o){if(!usable(m))return m;seen.add(m);install(m,o||{});mats.add(m);m.needsUpdate=true;API.patched++;return m;}
API.patch=patch;
// 건물 모듈은 재질을 만든 바로 다음 NightLights.patch 를 부른다. 그때 같이 붙이면 컴파일은 한 번뿐이다.
const NL=window.NightLights;
if(NL&&NL.patch){const night=NL.patch;NL.patch=function(m,o){const out=night.call(this,m,o);try{patch(m,{kind:o&&o.kind});}catch(e){API.errors++;console.warn("[glass-fx]",e);}return out;};}

/* 유리 자리 재기. 삼각형 둘이 두 점을 나눠 쓰면 사각형 하나로 보고 네 꼭짓점에 [x, 위에서 y, 폭, 높이]를 적는다. */
const filled=new WeakMap();
// Measurement only writes to glz. Let the source arrays stay packed.
const measureView=a=>window.MemDiet?.batchView?.(a)??a.array;
API.measure=function*(geo){
  const pos=geo.attributes.position,nor=geo.attributes.normal;
  if(!pos||!nor||pos.isInterleavedBufferAttribute||nor.isInterleavedBufferAttribute)return;
  let glz=filled.get(pos);
  if(!glz){glz=new T.BufferAttribute(new Int16Array(pos.count*4),4);filled.set(pos,glz);}
  const p=measureView(pos),n=measureView(nor),out=glz.array,ns=n instanceof Int8Array?1/127:n instanceof Int16Array?1/32767:1;
  const ix=geo.index?measureView(geo.index):null,count=ix?ix.length:pos.count,v=[0,0,0,0];
  const at=i=>ix?ix[i]:i;
  let work=0;
  for(let i=0;i+2<count;){
    v[0]=at(i);v[1]=at(i+1);v[2]=at(i+2);let m=3;i+=3;
    if(i+2<count){
      let extra=-1,shared=0;
      for(let j=0;j<3;j++){const w=at(i+j);let hit=false;
        for(let k=0;k<3;k++)if(w===v[k]||!ix&&p[w*3]===p[v[k]*3]&&p[w*3+1]===p[v[k]*3+1]&&p[w*3+2]===p[v[k]*3+2]){hit=true;break;}
        if(hit)shared++;else extra=w;}
      if(shared===2&&extra>=0){v[3]=extra;m=4;}
    }
    if(++work%6000===0)yield;
    let nx=n[v[0]*3]*ns,nz=n[v[0]*3+2]*ns;const L=Math.hypot(nx,nz);
    if(L<.8){if(m===4)i+=3;continue;}
    nx/=L;nz/=L;
    let s0=1e9,s1=-1e9,y0=1e9,y1=-1e9;
    for(let k=0;k<m;k++){const a=v[k]*3,s=-nz*p[a]+nx*p[a+2],y=p[a+1];if(s<s0)s0=s;if(s>s1)s1=s;if(y<y0)y0=y;if(y>y1)y1=y;}
    const wide=s1-s0,tall=y1-y0,w=Math.min(32000,Math.round(wide/(wide>5?Math.round(wide/3.6):1)*200)),h=Math.min(32000,Math.round(tall/(tall>5?Math.round(tall/3.7):1)*200));
    const guess=wide>5||tall>5?-1:1;// 나눈 칸은 실제 창살 자리가 아니다: 폭을 음수로 적어 알린다
    const put=a=>{const b=a*3,o=a*4;out[o]=Math.min(32000,Math.round((-nz*p[b]+nx*p[b+2]-s0)*200));out[o+1]=Math.min(32000,Math.round((y1-p[b+1])*200));out[o+2]=guess*w;out[o+3]=h;};
    for(let k=0;k<m;k++)put(v[k]);
    if(m===4){if(!ix)for(let j=0;j<3;j++)put(i+j);i+=3;}
  }
  if(geo.attributes.glz!==glz)geo.setAttribute("glz",glz);else glz.needsUpdate=true;
  glz.needsUpdate=true;API.measured++;
};

/* 가까운 건물 메시를 찾아 쉬는 틈에 잰다. 가까이용으로 바뀐 지오메트리는 새로 잰다. */
const done=new WeakSet(),tracked=new Set(),box=new T.Vector3();
let G=null,R=null,scanAt=0,parallel=false,linked=false;
function findMeshes(){
  tracked.clear();
  G.scene.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.material)return;
    if(Array.isArray(o.material)?o.material.some(m=>mats.has(m)):mats.has(o.material))tracked.add(o);});
}
function distance(o){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();box.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld);
  return box.distanceTo(G.camera.position)-g.boundingSphere.radius;}
function measureNear(){
  const range=LOW?70:170;
  for(const o of tracked){const g=o.geometry;
    if(done.has(g)||jobs.has(g)||jobs.size>3||!o.visible||distance(o)>range)continue;
    jobs.add(g);const it=API.measure(g);
    const step=deadline=>{try{do{if(it.next().done){jobs.delete(g);done.add(g);return true;}}while(performance.now()<deadline);}
      catch(e){jobs.delete(g);done.add(g);API.errors++;console.warn("[glass-fx]",e);return true;}return false;};
    if(window.BuildQueue?.slices)BuildQueue.slices("glass "+(o.name||o.id),step,()=>Math.max(1,distance(o)));
    else{const run=()=>{if(!step(performance.now()+3))setTimeout(run,30);};run();}
  }
}

/* NightLights 를 쓰지 않는 유리 재질(200, 300, 67, 70, 72, 58, 223동 등). 아직 그리지 않았으면 바로, 그렸으면 프로그램을 미리 만들어 바꾼다. */
const looked=new WeakSet();
function glassLike(m){
  if(m.isMeshPhongMaterial)return m.shininess>=60&&!!m.map&&!!m.emissiveMap;
  // 중앙도서관(clib), 미술관 U자 유리는 자기 셰이더에 조사한 유리가 이미 있다
  if(!m.isMeshStandardMaterial||/clib/.test(m.customProgramCacheKey()))return false;
  return !!m.map&&(!!m.roughnessMap||!!m.emissiveMap&&m.roughness<.3);
}
function findMaterials(){
  for(const b of G.B||[]){const root=b.mesh;if(!root)continue;
    root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m||looked.has(m)||!usable(m))continue;looked.add(m);
      if(!glassLike(m))continue;
      if(!R.properties.get(m).currentProgram)patch(m,{lo:.30,hi:.38});else Q.push({m,mesh:o});}});}
}
let pending=null,nextAt=0;
function advance(){
  const now=performance.now();
  if(pending){
    if(!pending.program.isReady())return;
    const {m,preview}=pending;pending=null;
    patch(m,{lo:.30,hi:.38});// 같은 셰이더가 캐시에 있으므로 다시 링크하지 않는다
    setTimeout(()=>preview.dispose(),8000);nextAt=now+500;return;
  }
  if(!Q.length||now<nextAt||window.BuildQueue?.pending)return;
  const {m,mesh}=Q.shift();nextAt=now+(parallel?500:3000);
  if(!usable(m))return;
  if(!parallel){patch(m,{lo:.30,hi:.38});return;}
  const preview=Object.create(m);preview._listeners=undefined;preview.userData={...m.userData};
  install(preview,{lo:.30,hi:.38});
  const stand=Object.create(mesh),group=new T.Group();stand.material=preview;group.traverse=f=>f(stand);
  R.compile(group,G.camera,G.scene);
  const program=R.properties.get(preview).currentProgram;
  if(program)pending={m,preview,program};else patch(m,{lo:.30,hi:.38});
}
function tick(){
  if(!G){const g=window.__g;if(!g||!g.scene||!g.renderer||!g.camera)return;G=g;R=g.renderer;parallel=R.extensions.has("KHR_parallel_shader_compile");}
  const sky=window.GFX&&GFX._sky,tier=(window.GFX&&GFX.tier)||"mid";
  const day=sky?sky.day*(1-.35*(sky.k||0)):1;
  U.glU.value.x=day;U.glU.value.y=LOW||tier==="low"||tier==="ultralow"?0:1;
  if(!linked){const u=G.skyDome&&G.skyDome.material.uniforms;
    if(u&&u.uCloudLit){for(const [a,b] of [["glTop","top"],["glHor","hor"],["glSunH","uSunHaze"],["glCl","uCloudLit"],["glCd","uCloudDark"]])U[a].value=u[b].value;linked=true;}}
  // 비치는 나무 줄이 설 땅: 거리뷰 확인용 카메라가 있으면 그 자리, 아니면 플레이어 자리
  const at=G.P&&G.hAt?G.hAt(G.P.x,G.P.z):NaN;if(Number.isFinite(at))U.glU.value.z=at;
  try{
    const now=performance.now();
    if(now>scanAt){scanAt=now+(now<90000?2500:5000);findMaterials();findMeshes();}
    measureNear();advance();
  }catch(e){if(API.errors++<3)console.warn("[glass-fx]",e);}
}
API.tick=tick;
setInterval(tick,300);
})();
