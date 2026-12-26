/* road-wear.js: 차도, 보도, 노면 표시, 연석의 낡은 자국 (2026-12-24)
   roads.js 가 만드는 재질 셋에 셰이더 조각만 이어 붙인다. 메시, 텍스처, 그리기 호출은 늘지 않는다.
   - 아스팔트: 바퀴 자국(밝게 닳은 두 줄, 가운데 기름때), 사각 보수 자국과 봉합 줄, 긴 굴착 복구 띠,
     봉합한 가로 균열과 세로 이음, 거북등 균열, 기름 얼룩, 길 가장자리 흙먼지
   - 보도블록: 연석 쪽과 바깥쪽 때, 블록 묶음별 색 바램, 새로 깐 구간, 깨지거나 빠진 블록
   - 노면 표시: 군데군데 닳은 페인트. 연석과 측구: 돌마다 다른 밝기, 화강석 알갱이, 아래쪽 때
   길 방향은 roads.js 가 넣는 정점 속성 gwLane 으로 안다.
     차도 (중심선에서 옆으로 m, 반폭 m[일방통행이면 음수], 길 따라 m) / 보도 (연석에서 m, 폭 m, 길 따라 m)
     속성이 없는 곳(주차장, 교차로)은 (0,0,0) 이라 세계 좌표 무늬만 나온다.
   무늬의 양과 자리는 추정(절차 생성)이다. 항공사진에서 확인한 것은 차로별 밝기 차, 덧씌운 포장의 이음, 누런빛 도는 회색뿐.
   끄기: ?roadwear=0 */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const qs=new URLSearchParams(location.search);
const on=qs.get("roadwear")!=="0";
const LOW=qs.get("gfx")==="low"||(window.__isMobile??(!!window.__isMobile||/Android|iPhone|iPad/i.test(navigator.userAgent)));

const NOISE=`
float rwH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rwN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);
  return mix(mix(rwH(i),rwH(i+vec2(1.,0.)),f.x),mix(rwH(i+vec2(0.,1.)),rwH(i+vec2(1.,1.)),f.x),f.y);}
// 폭 w 인 줄. px 보다 가늘어지면 그만큼 옅어진다
float rwLine(float d,float w,float px){return (1.-smoothstep(w*.5,w*.5+max(px*.7,.006),d))*min(1.,w/max(px*.9,.0001));}
`;

const ASPHALT=`
{
  vec2 wp=vRoadXZ;float hw=abs(vGwLane.y);bool lane=hw>.8;
  vec2 q=lane?vec2(vGwLane.z,vGwLane.x):wp;
  float px=max(length(dFdx(wp)),length(dFdy(wp)));
  vec2 fw=vec2(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y)))); // 길 방향과 가로 방향 화소 크기
  float n1=rwN(wp*.085+3.1),n2=rwN(wp*.62+11.);
  vec3 k=vec3(1.05,1.03,.985)*1.62; // 항공사진과 로드뷰(2026-07, 08)의 볕에 바랜 밝은 회색. 갓 깐 검은 포장은 드물다
  k*=1.+.20*(n1-.5)+.10*(n2-.5);
  float seam=0.;
  if(lane){
    // 차로 가운데에서 ±0.85m 가 바퀴 자리
    bool one=vGwLane.y<0.;
    float room=one?2.*hw:hw,per=room/max(1.,floor(room/3.2+.35));
    float u=mod(one?vGwLane.x+hw:abs(vGwLane.x),per)-per*.5;
    float a=(abs(u)-min(.85,per*.31))/.30,m=u/.42;
    float amp=smoothstep(1.8,3.4,room)*(.55+.9*rwN(vec2(q.x*.045,floor(vGwLane.x/per)+7.)));
    k*=1.+amp*(.13*exp(-a*a)-.15*exp(-m*m));
    // 가장자리로 쓸려 간 흙먼지
    float e=hw-abs(vGwLane.x)+(n2-.5)*.7;
    float dust=1.-smoothstep(.05,1.05,e);
    k*=mix(vec3(1.),vec3(1.24,1.12,.88),dust*.62);
    k*=1.-.22*(1.-smoothstep(-.10,.28,e));
    // 길게 파고 다시 덮은 띠
    float tc=floor(q.x/96.),tr=rwH(vec2(tc,hw*7.+2.));
    if(tr<.24){
      float half0=16.+26.*rwH(vec2(tc,5.)),dl=abs(q.y-(rwH(vec2(tc,9.))-.5)*hw)-(.38+.3*rwH(vec2(tc,13.)));
      float d=max(abs(q.x-(tc+.5)*96.)-half0,dl);
      k*=mix(1.,.80,1.-smoothstep(0.,.03+fw.y,d));
      seam=max(seam,rwLine(abs(d),.028,fw.y)*.55);
    }
  }
  // 사각 보수 자국
  vec2 cellSize=lane?vec2(17.,max(2.*hw,1.)):vec2(13.,11.);
  vec2 c=floor(q/cellSize+(lane?vec2(0.,.5):vec2(0.)));
  float r0=rwH(c+vec2(hw*3.,1.7));
  if(r0<.20){
    vec2 mid=(c+(lane?vec2(.5,0.):vec2(.5)))*cellSize;
    mid+=vec2(rwH(c+4.1)-.5,rwH(c+8.3)-.5)*cellSize*vec2(.5,.62);
    vec2 ext=vec2(.55+2.1*rwH(c+15.7),.40+.75*rwH(c+21.9));
    vec2 dd=abs(q-mid)-ext;float d=max(dd.x,dd.y);
    float dp=dd.x>dd.y?fw.x:fw.y;
    k*=mix(1.,r0<.15?.72+.18*rwH(c+2.2):1.12,1.-smoothstep(0.,.02+dp,d));
    seam=max(seam,rwLine(abs(d),.028,dp)*.6);
  }
  // 봉합한 가로 균열
  float cc=floor(q.x/9.),cr=rwH(vec2(cc,31.+hw));
  if(cr<.13){
    float wob=(rwN(vec2(q.y*1.1,cc*3.7))-.5)*.8+(rwN(vec2(q.y*5.3,cc))-.5)*.14;
    float d=abs(q.x-(cc+.3+.4*rwH(vec2(cc,17.)))*9.-wob);
    float reach=smoothstep(.25,.45,rwN(vec2(q.y*.45,cc*1.9+5.)));
    seam=max(seam,rwLine(d,.03,fw.x)*reach*.8);
  }
#ifndef RW_LOW
  // 차로 이음을 따라가는 세로 균열
  float jn=smoothstep(.66,.76,rwN(vec2(q.x*.022,hw+3.)));
  if(lane&&jn>0.){
    float d=abs(q.y-hw*.04-(rwN(vec2(q.x*.33,2.))-.5)*.5-(rwN(vec2(q.x*2.7,8.))-.5)*.07);
    seam=max(seam,rwLine(d,.026,fw.y)*jn*.7);
  }
  // 거북등 균열: 바퀴 자리에만 드문드문, 손바닥만 한 조각. 가까이에서만 계산한다
  float worn=smoothstep(.83,.92,rwN(wp*.13+29.))*(1.-smoothstep(.012,.045,px));
  if(worn>.01){
    vec2 g=wp*5.4+(vec2(rwN(wp*2.3),rwN(wp*2.3+9.))-.5)*1.1,gi=floor(g),gf=g-gi;
    float f1=9.,f2=9.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 o=vec2(float(x),float(y)),h=o+vec2(rwH(gi+o),rwH(gi+o+37.7))-gf;
      float d=dot(h,h);
      if(d<f1){f2=f1;f1=d;}else if(d<f2)f2=d;
    }
    seam=max(seam,(1.-smoothstep(.015,.05+px*5.,sqrt(f2)-sqrt(f1)))*worn*.45);
  }
#endif
  // 기름 얼룩. 주차장처럼 차가 서는 곳에 더 잦다
  vec2 os=lane?vec2(6.,max(hw,1.)):vec2(2.7,3.1),oc=floor(q/os);
  float orr=rwH(oc+vec2(3.3,hw));
  if(orr<(lane?.20:.34)){
    vec2 od=q-(oc+.5+(vec2(rwH(oc+6.1),rwH(oc+7.7))-.5)*.5)*os;
    float rad=.14+.34*rwH(oc+9.4),d=length(od*vec2(.72,1.))+(rwN(wp*4.3)-.5)*.22;
    k*=1.-.34*(1.-smoothstep(rad*.35,rad+px,d));
  }
  k*=1.-.58*seam;
  diffuseColor.rgb*=k;
}`;

// 로드뷰 답사로 적은 포장(survey.js 의 번호): 2 붉은 벽돌 3 회색 블록 4 밝은 블록 5 화강석 판 7 콘크리트 8 나무 판 9 흙 10 자갈 11 블록 찻길 12 검은 띠 줄무늬 13 잔돌 14 밝은 블록에 흩어진 짙은 네모. 0 과 1 은 원래 벽돌
// 무늬는 길 방향을 따르고(보도는 gwLane, 보행로는 uv), 멀어서 줄눈이 한 점보다 작아지면 평균 색으로 간다
const KINDS=`
float gwRelief=1.;
float gwSlab(vec2 q,vec2 s,float g,float px,out vec2 id){
  vec2 c=q/s;c.x+=.5*mod(floor(c.y),2.);id=floor(c);vec2 d=(.5-abs(fract(c)-.5))*s;
  float fade=smoothstep(.18,.5,px/min(s.x,s.y));
  return mix(smoothstep(g-px*.5,g+px*.5,min(d.x,d.y)),1.-2.*g*(1./s.x+1./s.y),fade);
}
vec3 gwKind(float k,vec3 base,vec2 wp,vec2 q,float px,float n1,float n2){
  float lum=dot(base,vec3(.3,.59,.11));vec2 id;
  if(k<2.5)return lum*mix(vec3(1.62,.80,.60),vec3(1.40,.76,.62),n1);
  if(k<3.5)return lum*mix(vec3(1.02,1.03,1.02),vec3(1.10,1.08,1.02),n1);
  gwRelief=0.;
  if(k<4.5){float m=gwSlab(q,vec2(.40,.20),.0028,px,id);return vec3(.40,.395,.375)*(.90+.20*rwH(id))*(.94+.12*rwN(wp*34.))*mix(.42,1.,m);}
  if(k<5.5){float m=gwSlab(q,vec2(.60,.30),.0030,px,id);float s=mix(rwN(wp*150.),.5,smoothstep(.002,.012,px));return vec3(.43,.425,.41)*(.90+.18*rwH(id))*(.74+.52*s)*mix(.40,1.,m);}
  if(k<7.5){float j=abs(fract(q.x/3.)-.5)*3.;float m=1.-(1.-smoothstep(.004,.004+px,1.5-j))*(1.-smoothstep(.05,.4,px));return vec3(.36,.35,.325)*(.86+.24*n1)*(.92+.16*rwN(wp*9.))*mix(.5,1.,m);}
  if(k<8.5){float r=q.x/.146,i=floor(r),e=(.5-abs(fract(r)-.5))*.146;float m=mix(smoothstep(.003-px*.5,.003+px*.5,e),.94,smoothstep(.03,.09,px));
    float g=rwN(vec2(q.y*2.2+i*7.3,q.x*58.));return mix(vec3(.23,.135,.075),vec3(.30,.21,.135),rwH(vec2(i,3.)))*(.72+.5*g)*mix(.18,1.,m);}
  if(k>13.5){// 0.2m 네모를 가로질러 엇갈려 깔고, 세 장에 한 줄씩 그 줄에서는 네 장마다 짙은 네모. 줄마다 어긋나 흩어져 보인다. 화소가 덮은 넓이만큼 물들여 멀리서도 자글거리지 않는다
    vec2 fw=vec2(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y))))+1e-4;float m=gwSlab(q.yx,vec2(.20),.0026,px,id);
    float l=floor(q.y/.6),ph=mod(2.*l+floor(l*.5),4.),y=q.y-l*.6,a=.2-.1*mod(ph,2.),wide=smoothstep(.25,.6,fw.y),far=smoothstep(.05,.16,px);
    vec2 e=q.x-ph*.2+vec2(-.5,.5)*fw.x,I=floor(e/.8)*.2+min(mod(e,.8),.2);
    float dark=mix((I.y-I.x)/fw.x,.25,wide)*mix(clamp((min(y+fw.y*.5,a+.2)-max(y-fw.y*.5,a))/fw.y,0.,1.),.333,wide);
    return mix(vec3(.350,.350,.343)*mix(.88+.22*rwH(id),1.,far),vec3(.078,.079,.082)*mix(.70+.95*rwH(id+9.),1.17,far),dark)*(.94+.12*mix(rwN(wp*38.),.5,smoothstep(.01,.05,px)))*mix(.44,1.,m);}
  if(k>10.5){
    float far=smoothstep(.12,.40,px);
    if(k<11.5){float m=gwSlab(q.yx,vec2(.40,.20),.0030,px,id);float r=rwH(id+3.);// 어쩌다 섞인 짙은 장과 밝은 장
      return vec3(.345,.328,.302)*mix((.90+.20*rwH(id))*(r<.05?.58:r>.955?1.34:1.),1.,far)*(.93+.14*n2)*mix(.45,1.,m);}
    if(k<12.5){float f=abs(fract(q.x/2.)-.5)*2.,dark=smoothstep(.49-px*.5,.49+px*.5,f);dark=mix(dark,.51,smoothstep(.8,2.4,px));float m=gwSlab(q.yx,vec2(.40,.20),.0030,px,id);
      return mix(vec3(.40,.385,.355)*mix(.90+.20*rwH(id),1.,far)*mix(.45,1.,m),vec3(.062,.062,.066)*(.84+.32*n2),dark);}
    float m=gwSlab(q.yx,vec2(.23,.15),.0085,px,id);
    return mix(vec3(.265,.250,.225),vec3(.420,.400,.365),mix(rwH(id),.5,far))*(.86+.28*mix(rwN(wp*23.),.5,smoothstep(.02,.09,px)))*mix(.34,1.,m);
  }
  if(k<9.5)return vec3(.215,.158,.105)*(.74+.42*n2)*(.86+.28*rwN(wp*21.));
  return mix(vec3(.30,.285,.255),vec3(.40,.385,.355),n2)*mix(.45+1.1*rwN(wp*44.),1.,smoothstep(.01,.05,px));
}`;
const PAVING=`
{
  vec2 wp=vRoadXZ;float w=vGwLane.y;
  float px=max(length(dFdx(wp)),length(dFdy(wp)));
  float n1=rwN(wp*.16+5.),n2=rwN(wp*1.3+2.);
  vec3 k=vec3(1.+.18*(n2-.5));
  if(vGwPave>1.5)diffuseColor.rgb=gwKind(floor(vGwPave+.5),diffuseColor.rgb,wp,w>.4?vGwLane.zx:vMapUv*2.,px,n1,n2);
  else{
    // 2m 스캔이 되풀이되는 색 무늬를 바래게 해 흩뜨린다
    float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
    diffuseColor.rgb=mix(diffuseColor.rgb,lum*vec3(1.05,1.,.92),.18+.42*n1);
  }
  if(gwRelief>.5){
    // 블록 여남은 장 묶음마다 조금씩 다른 밝기
    vec2 b=floor((wp+vec2(wp.y,-wp.x)*.35)/vec2(.47,.31));
    k*=1.+.13*(rwH(b)-.5)*(1.-smoothstep(.05,.25,px));
    float broken=rwH(b+51.);
    if(broken<.006)k*=vec3(.74,.72,.69);
  }
  if(w>.4){
    // 파고 다시 깐 구간은 때가 덜 탔다
    float c=floor(vGwLane.z/23.),fresh=rwH(vec2(c,w*5.));
    float d=abs(vGwLane.z-(c+.5)*23.)-(2.+5.*rwH(vec2(c,3.)));
    float clean=fresh<.33?1.-smoothstep(0.,.05+px,d):0.;
    float inner=1.-smoothstep(0.,.42,vGwLane.x+(n2-.5)*.3);
    float outer=1.-smoothstep(0.,.55,w-vGwLane.x+(n2-.5)*.45);
    k*=mix(vec3(1.),vec3(.70,.68,.62),inner*.7*(1.-clean*.6));
    k*=mix(vec3(1.),vec3(.52,.55,.40),outer*.85*(1.-clean*.5));
    k*=mix(1.,.88+.24*n1,1.-clean)*(1.+.10*clean);
  }
  diffuseColor.rgb*=k;
}`;

// 연석과 노면 표시는 한 재질이다. v<-3.9 격자 덮개 측구, v<-1.9 측구, -1.9~0 연석, 0보다 크면 세계 좌표 xz/2 (페인트와 흙)
const PAINT=`
{
  float gx=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*2.;
  if(vMapUv.y>0.){
    if(vColor.r>.9){
      vec2 wp=vMapUv*2.;
      float w=.50*rwN(wp*1.9)+.34*rwN(wp*7.7+3.)+.30*(rwN(wp*.055+13.)-.5)+.30*(.10-grain);
      float worn=smoothstep(.57,.73,w);
      float split=1.-smoothstep(.012,.03+gx*2.,abs(rwN(wp*3.4+21.)-.5));
      worn=max(worn*.80,split*.16*(1.-smoothstep(.02,.12,gx)));
      vec3 bed=texture2D(map,vMapUv).rgb*vec3(2.9,2.85,2.75);
      diffuseColor.rgb=mix(diffuseColor.rgb*mix(vec3(.84,.82,.77),vec3(1.),rwN(wp*.4)),bed,worn);
    }
  }else if(vMapUv.y<-3.9){
    // 격자 덮개 측구: 1m 판마다 이음, 가로살, 받침살 둘, 테두리. 화면에서 살이 한 칸보다 가늘어지면 평균 색으로 바꾼다
    float px=gx*.5,u=vMapUv.x,t=(vMapUv.y+4.3)/.3,f=abs(fract(u/.036)-.5)*2.,aa=min(1.,px/.018);
    float bar=mix(smoothstep(.50-aa,.62+aa,f),.46,smoothstep(.35,1.,px/.036));
    float rod=smoothstep(.80,.88,abs(fract(t*3.)-.5)*2.),rim=max(step(t,.07),step(.93,t));
    float plate=rwH(vec2(floor(u),31.)),joint=1.-smoothstep(.006,.012+px,abs(fract(u)-.5)*-1.+.5);
    float rust=smoothstep(.52,.78,rwN(vMapUv*vec2(1.1,3.))+.25*plate);
    vec3 steel=mix(vec3(.30,.30,.295),vec3(.20,.135,.085),rust*.65)*(.82+.36*plate);
    vec3 pit=mix(vec3(.018),vec3(.085,.062,.040),smoothstep(.55,.75,rwN(vMapUv*vec2(2.3,5.)+7.)));
    diffuseColor.rgb=mix(pit,steel,max(max(bar,rod*(1.-smoothstep(.02,.08,px))),rim)*(1.-joint*.85));
  }else{
    float stone=floor(vMapUv.x+.5);
    float speck=texture2D(map,vMapUv*vec2(2.7,2.7)).g;
    float tone=.90+.20*rwH(vec2(stone,4.))+.16*(rwN(vMapUv*vec2(1.3,2.)+9.)-.5);
    tone*=mix(.80,1.16,smoothstep(.05,.19,speck));
    vec3 dirt=vec3(.62,.57,.47);
    if(vMapUv.y<-1.9){
      float d=smoothstep(-2.2,-2.,vMapUv.y)*.55+.55*(rwN(vMapUv*vec2(.9,3.))-.35);
      diffuseColor.rgb*=tone*mix(vec3(1.),dirt,clamp(d,0.,.85));
    }else{
      float low=smoothstep(-1.03,-1.16,vMapUv.y+(rwN(vMapUv*vec2(2.1,1.))-.5)*.08);
      float back=smoothstep(-.93,-.83,vMapUv.y)*.5;
      diffuseColor.rgb*=tone*mix(vec3(1.),dirt,clamp(low*.8+back,0.,.9));
      // 바퀴에 긁힌 검은 자국
      diffuseColor.rgb*=1.-.35*low*step(.80,rwH(vec2(floor(vMapUv.x*.6),7.)));
    }
  }
}`;

function hook(material,name,body,anchor,lane,kinds){
  if(!on||!material||material.userData.gwRoadWear)return material;
  material.userData.gwRoadWear=name;
  const prev=material.onBeforeCompile,prevKey=material.customProgramCacheKey,stock=T.Material.prototype.customProgramCacheKey;
  material.onBeforeCompile=function(shader,renderer){
    prev?.call(this,shader,renderer);
    if(lane)shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\nattribute vec3 gwLane;\nvarying vec3 vGwLane;\n"+(kinds?"varying float vGwPave;\n":""))
      .replace("#include <begin_vertex>","#include <begin_vertex>\n"+(kinds?"vGwPave=floor(gwLane.y/64.+.001);vGwLane=vec3(gwLane.x,gwLane.y-64.*vGwPave,gwLane.z);":"vGwLane=gwLane;"));
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>","#include <common>\n"+(LOW?"#define RW_LOW\n":"")+(lane?"varying vec3 vGwLane;\n":"")+(kinds?"varying float vGwPave;\n":"")+NOISE+(kinds?KINDS:""))
      .replace(anchor,anchor+"\n"+body);
    if(kinds)shader.fragmentShader=shader.fragmentShader.replace("#include <normal_fragment_maps>",T.ShaderChunk.normal_fragment_maps.replace("mapN.xy *= normalScale;","mapN.xy *= normalScale*gwRelief;"));
  };
  material.customProgramCacheKey=function(){
    return (prevKey===stock?String(prev):prevKey.call(this))+"|roadwear-"+name+(LOW?"-low":"");
  };
  material.needsUpdate=true;
  return material;
}
window.RoadWear={on,LOW,
  asphalt:m=>hook(m,"asphalt",ASPHALT,"#include <map_fragment>",true),
  paving:m=>hook(m,"paving",PAVING,"#include <map_fragment>",true,true),
  paint:m=>hook(m,"paint",PAINT,"#include <color_fragment>",false)};
})();
