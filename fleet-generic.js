// 주차장과 길가에 서 있는 이름 없는 차 일곱 가지. 실제 차종을 본뜨지 않고 한국 차급의 치수와 비율만 맞췄다.
// 단위 m, 바닥 y=0, 앞 +Z. 차체는 옆 윤곽, 평면 폭, 단면을 함수로 두고 표면을 표본해 만든다.
// 램프, 그릴, 번호판, 이음선은 같은 표면에 투영하므로 뜨거나 묻히지 않는다. lod=true 는 같은 함수의 성긴 표본이다.
(function(){
"use strict";
const T=window.THREE;
// 재질 번호(aCoat): 0 무광 플라스틱, 1 도장, 2 유리, 3 앞 램프, 4 뒤 램프, 5 금속, 6 고무, 7 유광 검정, 8 램프 렌즈, 9 번호판
const TRIM=0,PAINT=1,GLASS=2,HEAD=3,TAIL=4,METAL=5,RUBBER=6,GLOSS=7,LENS=8,PLATE=9;
const C={trim:0x1b1d1f,clad:0x2a2c2e,glass:0x10161a,frit:0x07090a,head:0xe9f4fb,tail:0xa01119,metal:0xb4babe,dark:0x4a4f53,
  rubber:0x141516,gloss:0x0a0b0c,lens:0x59646b,plate:0xe9ebe6,seam:0x070808,amber:0xb8691c,red:0x5d090e,under:0x0b0c0d};
// 곡선은 [z, 값] 표. 뒤에서 앞으로.
const M={
  // 준중형 세단
  g_sedan:{r:.325,axle:[-1.33,1.36],
    w:[[-2.33,.655],[-2.29,.735],[-2.20,.805],[-2.0,.868],[-1.6,.905],[-1.0,.912],[1.2,.912],[1.65,.895],[1.98,.845],[2.18,.765],[2.28,.68],[2.33,.585]],
    s:[[-2.33,.80],[-2.29,.90],[-2.22,.950],[-1.9,.972],[-1.2,.955],[0,.925],[1.05,.895],[1.55,.845],[1.95,.775],[2.18,.71],[2.28,.655],[2.33,.59]],
    c:[[-2.33,.01],[-2.2,.03],[-1.8,.055],[1.0,.085],[1.6,.075],[2.1,.05],[2.33,.015]],
    roof:[[-1.92,1.02],[-1.45,1.225],[-1.0,1.375],[-.55,1.428],[-.1,1.435],[.22,1.405],[.55,1.29],[.98,1.075],[1.17,.975]],
    rear:-1.0,front:.22,lean:.46,doors:[-1.02,-.04,.93],glassEnd:[-1.52,.74],base:.19,face:"wide"},
  // 준대형 세단
  g_large:{r:.345,axle:[-1.42,1.47],
    w:[[-2.49,.70],[-2.45,.78],[-2.34,.85],[-2.1,.905],[-1.6,.935],[1.3,.938],[1.8,.915],[2.14,.865],[2.34,.79],[2.44,.71],[2.49,.62]],
    s:[[-2.49,.83],[-2.45,.93],[-2.36,.985],[-2.0,1.0],[-1.2,.98],[0,.95],[1.1,.92],[1.7,.87],[2.1,.80],[2.34,.735],[2.44,.68],[2.49,.61]],
    c:[[-2.49,.01],[-2.3,.03],[-1.9,.05],[1.1,.085],[1.8,.075],[2.3,.045],[2.49,.015]],
    roof:[[-2.08,1.045],[-1.55,1.255],[-1.05,1.40],[-.55,1.455],[-.05,1.465],[.30,1.43],[.65,1.305],[1.08,1.085],[1.27,1.0]],
    rear:-1.05,front:.30,lean:.45,doors:[-1.08,-.04,1.0],glassEnd:[-1.68,.66],base:.19,face:"tall",chrome:true},
  // 중형 SUV
  g_suv:{r:.365,axle:[-1.31,1.37],
    w:[[-2.33,.72],[-2.29,.80],[-2.18,.865],[-1.9,.912],[-1.3,.932],[1.3,.932],[1.75,.915],[2.05,.868],[2.21,.80],[2.29,.725],[2.33,.64]],
    s:[[-2.33,.90],[-2.29,1.01],[-2.22,1.07],[-1.7,1.085],[0,1.06],[1.05,1.03],[1.6,.985],[2.0,.925],[2.21,.865],[2.29,.80],[2.33,.72]],
    c:[[-2.33,.005],[-2.2,.015],[1.0,.085],[1.6,.075],[2.1,.05],[2.33,.015]],
    roof:[[-2.24,1.085],[-2.12,1.33],[-2.0,1.52],[-1.86,1.605],[-1.2,1.655],[-.3,1.672],[.12,1.645],[.45,1.53],[.85,1.285],[1.17,1.11]],
    rear:-1.90,front:.12,lean:.33,doors:[-1.04,-.03,.93],glassEnd:[-1.93,1.9],quarter:-1.17,base:.235,face:"suv",clad:true,rails:true,hatch:true},
  // 소형 해치백
  g_hatch:{r:.312,axle:[-1.25,1.27],
    w:[[-2.02,.665],[-1.98,.745],[-1.87,.82],[-1.6,.875],[-1.1,.90],[1.15,.90],[1.5,.88],[1.75,.825],[1.91,.75],[1.98,.68],[2.02,.60]],
    s:[[-2.02,.84],[-1.98,.93],[-1.90,.985],[-1.5,.99],[0,.945],[.98,.91],[1.4,.865],[1.75,.795],[1.92,.725],[1.98,.67],[2.02,.60]],
    c:[[-2.02,.005],[-1.9,.015],[.95,.08],[1.4,.07],[1.8,.045],[2.02,.015]],
    roof:[[-1.93,1.0],[-1.76,1.21],[-1.58,1.375],[-1.38,1.445],[-.8,1.487],[-.2,1.495],[.16,1.465],[.5,1.345],[.85,1.13],[1.08,.985]],
    rear:-1.42,front:.16,lean:.40,doors:[-1.0,-.05,.86],glassEnd:[-1.63,1.05],base:.185,face:"wide",hatch:true},
  // 경차
  g_kei:{r:.278,axle:[-1.14,1.24],
    w:[[-1.79,.62],[-1.76,.69],[-1.68,.745],[-1.45,.782],[-1.0,.796],[1.15,.796],[1.4,.782],[1.6,.735],[1.71,.67],[1.76,.61],[1.79,.545]],
    s:[[-1.79,.84],[-1.76,.92],[-1.70,.965],[-1.4,.975],[0,.935],[.9,.905],[1.25,.87],[1.52,.81],[1.70,.735],[1.76,.68],[1.79,.62]],
    c:[[-1.79,.005],[-1.7,.012],[.9,.075],[1.3,.065],[1.6,.045],[1.79,.015]],
    roof:[[-1.72,.98],[-1.64,1.20],[-1.55,1.385],[-1.42,1.455],[-.8,1.495],[-.05,1.50],[.32,1.47],[.62,1.35],[.95,1.11],[1.13,.96]],
    rear:-1.46,front:.32,lean:.30,doors:[-.93,.03,.90],glassEnd:[-1.42,1.5],base:.18,face:"round",hatch:true},
  // 승합(미니밴)
  g_van:{r:.35,axle:[-1.50,1.58],
    w:[[-2.57,.80],[-2.53,.88],[-2.42,.94],[-2.1,.975],[-1.5,.99],[1.5,.99],[1.95,.965],[2.27,.91],[2.44,.84],[2.53,.765],[2.57,.68]],
    s:[[-2.57,.95],[-2.53,1.06],[-2.48,1.12],[-1.8,1.13],[0,1.105],[1.25,1.07],[1.8,1.02],[2.2,.95],[2.44,.88],[2.53,.82],[2.57,.74]],
    c:[[-2.57,.005],[-2.4,.012],[1.2,.085],[1.8,.07],[2.3,.045],[2.57,.015]],
    roof:[[-2.50,1.13],[-2.45,1.40],[-2.39,1.65],[-2.28,1.79],[-1.6,1.85],[-.4,1.865],[.30,1.835],[.70,1.68],[1.10,1.38],[1.42,1.15]],
    rear:-2.33,front:.32,lean:.24,doors:[-1.02,.10,1.10],glassEnd:[-2.36,9],quarter:-1.16,base:.20,face:"tall",hatch:true,slide:true},
  // 1톤 카고 트럭: 캡 뒤로 적재함
  g_truck:{r:.33,axle:[-1.36,1.62],
    w:[[.72,.80],[.76,.825],[.95,.835],[2.1,.835],[2.35,.815],[2.48,.775],[2.54,.735],[2.565,.68]],
    s:[[.72,1.09],[.78,1.10],[1.6,1.09],[2.15,1.075],[2.40,1.04],[2.50,.99],[2.545,.92],[2.565,.80]],
    c:[[.72,.004],[1.9,.02],[2.35,.03],[2.565,.01]],
    roof:[[.725,1.10],[.75,1.55],[.78,1.86],[.86,1.935],[1.3,1.965],[1.62,1.95],[1.80,1.86],[2.0,1.60],[2.18,1.33],[2.33,1.11]],
    rear:.80,front:1.68,lean:.17,doors:[1.02,1.02,2.12],glassEnd:[1.04,60],base:.36,face:"truck",truck:true}
};
const ids=Object.keys(M),clamp=v=>v<0?0:v>1?1:v,lerp=(a,b,t)=>a+(b-a)*t;
// 단조 3차 보간(Fritsch-Carlson): 표의 점을 지나고 넘침이 없다
function curve(tab){
  const n=tab.length,d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((tab[i+1][1]-tab[i][1])/(tab[i+1][0]-tab[i][0]));
  for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return z=>{
    if(z<=tab[0][0])return tab[0][1];if(z>=tab[n-1][0])return tab[n-1][1];
    let i=1;while(tab[i][0]<z)i++;i--;
    const h=tab[i+1][0]-tab[i][0],t=(z-tab[i][0])/h,a=t*t,b=a*t;
    return (2*b-3*a+1)*tab[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*tab[i+1][1]+(b-a)*h*m[i+1];
  };
}
// 옆 단면: 바닥에서 어깨까지 폭 비율(실차의 아랫단 말림, 볼록한 문짝, 어깨선)
const flank=curve([[0,.905],[.09,.957],[.26,.966],[.42,.970],[.62,.992],[.755,1],[.80,.984],[.92,.968],[1,.925]]);

function build(id,root,spec,finish,tools,lod){
  const p=M[id],L=spec.length/2,paint=finish??0xffffff,R=p.r,Ra=R+(p.clad?.055:.042);
  const W=curve(p.w),S=curve(p.s),CR=curve(p.c),RF=curve(p.roof);
  const z0=p.w[0][0],z1=p.w.at(-1)[0],zA=p.roof[0][0],zB=p.roof.at(-1)[0];
  const {shape,part}=tools;
  const kinds=new Map();
  const mk=()=>{const s=shape();kinds.set(s,[]);return s;};
  const body=mk(),inside=mk(),screen=mk();
  function tri(s,k,c,a,b,d){tools.tri(s,c,a,b,d);kinds.get(s).push(k,k,k);}
  function quad(s,k,c,a,b,d,e){tri(s,k,c,a,b,d);tri(s,k,c,a,d,e);}
  // side=-1 은 거울상이라 감는 방향을 뒤집어 앞면이 바깥을 보게 한다
  const sq=(side,s,k,c,a,b,d,e)=>side>0?quad(s,k,c,a,b,d,e):quad(s,k,c,e,d,b,a);
  const st=(side,s,k,c,a,b,d)=>side>0?tri(s,k,c,a,b,d):tri(s,k,c,d,b,a);
  function box(s,k,c,x,y,z,w,h,d){
    const P=(i,j,l)=>[x+i*w/2,y+j*h/2,z+l*d/2];
    quad(s,k,c,P(1,-1,-1),P(1,1,-1),P(1,1,1),P(1,-1,1));quad(s,k,c,P(-1,-1,1),P(-1,1,1),P(-1,1,-1),P(-1,-1,-1));
    quad(s,k,c,P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1));quad(s,k,c,P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1));
    quad(s,k,c,P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1));quad(s,k,c,P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1));
  }
  /* ── 표면 함수 ── */
  // 앞뒤 끝의 범퍼 밑은 살짝 들린다
  const floor=z=>p.base+.055*clamp((Math.abs(z)-L+.35)/.35);
  const HX=(z,y)=>{const b=p.base,t=S(z);return W(z)*flank(clamp((y-b)/(t-b)));};
  function low(z){
    let y=floor(z);
    for(const a of p.axle){const d=Math.abs(z-a);if(d<Ra)y=Math.max(y,R+Math.sqrt(Ra*Ra-d*d));}
    return y;
  }
  const top=(z,f)=>S(z)+CR(z)*(1-Math.abs(f)**2.6);            // f: 어깨 폭에 대한 비율
  const xs=z=>W(z)*.925;                                        // 어깨 끝(보닛, 트렁크, 벨트라인)
  const gx=(z,y)=>{const t=Math.max(0,y-S(z));return xs(z)*.985-p.lean*t*(.72+.55*t/(p.roof[3][1]-1+.45));};
  const edge=z=>Math.max(S(z)+.002,RF(z)-(.062+.03*clamp((z-p.front)/(zB-p.front))+.02*clamp((p.rear-z)/(p.rear-zA))));
  /* ── 옆면: 문짝과 펜더 ── */
  const [d0,d1,d2]=p.doors,two=p.truck;
  const doorDefs=[];
  for(const side of [1,-1]){
    const list=two?[[d0,d2]]:[[d1,d2],[d0,d1]];
    list.forEach(([a,b],k)=>doorDefs.push({side,a,b,k,idx:k*2+(side<0?1:0),s:mk(),pivot:[side*W(b)*.96,S(b)-.14,b]}));
  }
  const doorAt=(side,z)=>doorDefs.find(d=>d.side===side&&z>d.a&&z<d.b);
  const cuts=new Set([z0,z1,zA,zB,d0,d1,d2,p.front,p.rear]);
  const seq=(a,b,n)=>{for(let i=0;i<=n;i++)cuts.add(lerp(a,b,i/n));};
  if(lod){for(const v of [p.w[2][0],p.w.at(-3)[0],p.roof[Math.floor(p.roof.length/2)][0]])cuts.add(v);for(const a of p.axle)for(const k of [-1,-.55,.55,1])cuts.add(a+Ra*k);}
  else{
    for(const a of p.axle)for(let i=0;i<=12;i++)cuts.add(a-Ra*Math.cos(i*Math.PI/12));
    // 곡선의 표본점은 이미 가까운 선이 있으면 건너뛴다
    const soft=[...p.w,...p.roof].map(q=>q[0]);for(let i=1;i<4;i++)soft.push(lerp(p.front,zB,i/4),lerp(zA,p.rear,i/4));
    for(const z of soft)if(![...cuts].some(c=>Math.abs(c-z)<(Math.abs(z)>L-.2||z<zA+.4&&p.hatch?.018:.062)))cuts.add(z);
  }
  // 바퀴 둥근 테의 양 끝에서 밑단이 곧장 내려오게 바로 옆에 선을 하나 더 둔다
  for(const a of p.axle)for(const m of [-1,1])cuts.add(a+m*(Ra+.0045));
  const zz=[...cuts].filter(z=>z>=z0&&z<=z1).sort((a,b)=>a-b).filter((z,i,A)=>!i||z-A[i-1]>.004);
  const rows=lod?[0,.62,1]:[0,.09,.34,.60,.755,.80,.92,1];
  const ys=z=>{const b=p.base,t=S(z),l=low(z);return rows.map((f,i)=>i===0?l:Math.max(l+.004*i,lerp(b,t,f)));};
  const pt=(side,z,y,o=0)=>[side*(HX(z,y)+o),y,z];
  // 옆 유리: 위는 지붕선 아래, 뒤는 C 필러 선
  const beltY=z=>S(z)+.018;
  function glassTop(z){
    let y=edge(z)-(p.truck?.07:.048);
    const [ge,sl]=p.glassEnd;y=Math.min(y,beltY(z)+Math.max(0,z-ge)*sl);
    if(p.truck)y=Math.min(y,beltY(z)+Math.max(0,d2+.06-z)*9);
    return Math.max(beltY(z),y);
  }
  const pillars=p.truck?[]:[[d1,.045]];if(p.quarter)pillars.push([p.quarter,.05]);
  for(const [z,h] of pillars)if(!lod){cuts.add(z-h);cuts.add(z+h);}
  const zg=[...new Set([...zz,...(lod?[]:pillars.flatMap(([z,h])=>[z-h,z+h])),p.glassEnd[0]])].filter(z=>z>=z0&&z<=z1).sort((a,b)=>a-b).filter((z,i,A)=>!i||z-A[i-1]>.004);
  for(const side of [1,-1]){
    for(let j=1;j<zz.length;j++){
      const a=zz[j-1],b=zz[j],m=(a+b)/2,d=doorAt(side,m),s=d?d.s:body,A=ys(a),B=ys(b);
      for(let k=0;k<rows.length-1;k++){
        const clad=!lod&&k===0&&(p.clad||p.truck||A[0]<.3&&B[0]<.3);
        sq(side,s,clad?TRIM:PAINT,clad?C.clad:paint,pt(side,a,A[k]),pt(side,a,A[k+1]),pt(side,b,B[k+1]),pt(side,b,B[k]));
      }
    }
    // 온실: 벨트 몰딩, 유리, 창틀 윗부분
    for(let j=1;j<zg.length;j++){
      const a=zg[j-1],b=zg[j],m=(a+b)/2;if(m<zA||m>zB)continue;
      const d=doorAt(side,m),s=d?d.s:body;
      const G=(z,y,o=0)=>[side*(gx(z,y)+o),y,z];
      const ya=[S(a),beltY(a),glassTop(a),edge(a)],yb=[S(b),beltY(b),glassTop(b),edge(b)];
      for(let i=0;i<4;i++){ya[i]=Math.min(ya[i],edge(a));yb[i]=Math.min(yb[i],edge(b));}
      const shoulder=(z)=>[side*xs(z),S(z),z];
      sq(side,s,p.chrome?METAL:TRIM,p.chrome?C.metal:C.trim,shoulder(a),G(a,ya[1],.004),G(b,yb[1],.004),shoulder(b));
      const post=pillars.some(([z,h])=>Math.abs(m-z)<h);
      if(ya[2]>ya[1]+.002||yb[2]>yb[1]+.002)
        sq(side,s,post?GLOSS:GLASS,post?C.gloss:C.glass,G(a,ya[1]),G(a,ya[2]),G(b,yb[2]),G(b,yb[1]));
      if(!lod&&(ya[2]>ya[1]+.01&&yb[2]>yb[1]+.01)){
        const t=v=>Math.min(v+.016,1e9);
        sq(side,s,p.chrome?METAL:TRIM,p.chrome?C.metal:C.trim,G(a,ya[2],.002),G(a,t(ya[2]),.002),G(b,t(yb[2]),.002),G(b,yb[2],.002));
        sq(side,s,PAINT,paint,G(a,t(ya[2])),G(a,ya[3]),G(b,yb[3]),G(b,t(yb[2])));
      }else sq(side,s,PAINT,paint,G(a,ya[2]),G(a,ya[3]),G(b,yb[3]),G(b,yb[2]));
    }
  }
  /* ── 윗면: 보닛, 트렁크, 지붕, 앞뒤 유리 ── */
  const fr=lod?[-1,0,1]:[-1,-.93,-.72,-.38,0,.38,.72,.93,1];
  const deck=(z,f)=>[f*xs(z),top(z,f),z];
  for(let j=1;j<zz.length;j++){
    const a=zz[j-1],b=zz[j],m=(a+b)/2;
    if(m>zA&&m<zB)continue;
    if(p.truck&&m<zA)continue;
    for(let i=1;i<fr.length;i++)quad(body,PAINT,paint,deck(a,fr[i-1]),deck(b,fr[i-1]),deck(b,fr[i]),deck(a,fr[i]));
  }
  const bow=z=>z>p.front?.15*clamp((z-p.front)/(zB-p.front))**1.2:z<p.rear?-(p.hatch||p.truck?.03:.10)*clamp((p.rear-z)/(p.rear-zA)):0;
  const cap=(z,f)=>{const e=edge(z),y=RF(z),x=gx(z,e),q=1-Math.abs(f)**2.3;return [f*x,e+(y-e)*q,z+bow(z)*(1-f*f)];};
  const capZ=zz.filter(z=>z>=zA-1e-6&&z<=zB+1e-6);
  for(let j=1;j<capZ.length;j++){
    const a=capZ[j-1],b=capZ[j],m=(a+b)/2,wind=m>p.front?1:m<p.rear?-1:0;
    const t=wind>0?(m-p.front)/(zB-p.front):wind<0?(p.rear-m)/(p.rear-zA):0;
    for(let i=1;i<fr.length;i++){
      const u=Math.max(Math.abs(fr[i]),Math.abs(fr[i-1])),glazed=wind&&(lod||u<.94)&&(wind>0||!p.truck||t<.75);
      const frit=glazed&&!lod&&(t<.12||t>.88||u>.90);
      const s=wind>0&&glazed?screen:body;
      quad(s,glazed?(frit?GLOSS:GLASS):PAINT,glazed?(frit?C.frit:C.glass):paint,cap(a,fr[i-1]),cap(b,fr[i-1]),cap(b,fr[i]),cap(a,fr[i]));
    }
  }
  // 카울(앞 유리 밑)과 뒤 유리 밑의 벌어진 틈을 메운다
  for(const [z,dir] of [[zB,1],[zA,-1]])for(let i=1;i<fr.length;i++){
    const u=[fr[i-1],fr[i]],g=u.map(f=>cap(z,f)),h=u.map(f=>{const w=p.hatch&&dir<0?.034:.10,q=z+dir*w*(1-f*f)+dir*.012+(w<.05?0:bow(z)*(1-f*f)*.3);return deck(Math.max(z0,Math.min(z1,q)),f);});
    const own=dir<0&&(p.truck||p.hatch),c=own?paint:C.trim,k=own?PAINT:TRIM;
    h.forEach(v=>v[1]+=.004);
    dir>0?quad(body,k,c,g[0],h[0],h[1],g[1]):quad(body,k,c,h[0],g[0],g[1],h[1]);
  }
  // 앞뒤 끝 면. 트럭 캡의 뒤는 통짜 벽
  for(const [z,dir] of [[z1,1],[z0,-1]]){
    const Y=ys(z),F=lod?[-1,0,1]:[-1,-.6,0,.6,1];
    const P=(k,f)=>[f*HX(z,Y[k]),k===rows.length-1?top(z,f):Y[k],z];
    for(let k=0;k<rows.length-1;k++)for(let i=1;i<F.length;i++){
      const c=k===0?C.clad:paint,q=[P(k,F[i-1]),P(k,F[i]),P(k+1,F[i]),P(k+1,F[i-1])];
      dir>0?quad(body,k===0?TRIM:PAINT,c,...q):quad(body,k===0?TRIM:PAINT,c,q[1],q[0],q[3],q[2]);
    }
  }
  // 바닥판과 휠 하우스 안쪽
  {const h=p.base+.02,x=W((z0+z1)/2)*.88,v=[[-x,p.truck?z0:z0+.42],[x,p.truck?z0:z0+.42],[x,z1-.42],[x*.6,z1-.06],[-x*.6,z1-.06],[-x,z1-.42]].map(q=>[q[0],h,q[1]]);
    for(let i=1;i<5;i++)tri(body,TRIM,C.under,v[0],v[i],v[i+1]);
    if(!p.truck)quad(body,TRIM,C.under,[-x*.6,h,z0+.06],[x*.6,h,z0+.06],v[1],v[0]);}
  for(const side of [1,-1])for(const a of p.axle){
    if(p.truck&&a<0)continue;
    const n=lod?3:10,xo=HX(a,S(a)-.2)-.004,xi=xo-.30,at=t=>[a-Ra*Math.cos(t),R+Ra*Math.sin(t)];
    // 축 높이 아래의 앞뒤 벽과 안쪽 판. 없으면 바퀴 옆 틈으로 건너편 차체가 비친다
    for(const m of [-1,1]){
      const z=a+m*Ra,x=HX(z,p.base)-.004;
      sq(side,body,TRIM,C.under,[side*x,p.base,z],[side*x,R,z],[side*xi,R,z],[side*xi,p.base,z]);
      tri(body,TRIM,C.under,[side*xi,R,z],[side*xi,p.base,z],[side*xi,p.base,a]);
    }
    for(let i=0;i<n;i++){
      const [za,ya]=at(i*Math.PI/n),[zb,yb]=at((i+1)*Math.PI/n);
      const xa=HX(za,Math.max(p.base,ya))-.004,xb=HX(zb,Math.max(p.base,yb))-.004;
      sq(side,body,TRIM,C.under,[side*xa,ya,za],[side*xb,yb,zb],[side*xi,yb,zb],[side*xi,ya,za]);
      tri(body,TRIM,C.under,[side*xi,ya,za],[side*xi,yb,zb],[side*xi,p.base,a]);
      if(p.clad&&!lod){ // SUV 무광 휠 아치
        const o=t=>{const r=Ra+.055,z=a-r*Math.cos(t),y=R+r*Math.sin(t);return pt(side,z,Math.max(p.base,y),.006);};
        const q=(z,y)=>pt(side,z,Math.max(p.base,y),.008);
        sq(side,body,TRIM,C.clad,q(za,ya),o(i*Math.PI/n),o((i+1)*Math.PI/n),q(zb,yb));
      }
    }
  }
  /* ── 이음선, 손잡이, 거울 ── */
  if(!lod)for(const d of doorDefs){
    const {side,s}=d;
    const seam=(z,w=.007)=>{
      const Y=ys(z),q=y=>pt(side,z,y,.0016),r=y=>pt(side,z+w,y,.0016);
      for(let k=0;k<Y.length-1;k++)sq(side,s,TRIM,C.seam,q(Y[k]),q(Y[k+1]),r(Y[k+1]),r(Y[k]));
      const g0=S(z),g1=Math.max(g0,p.truck?glassTop(z):edge(z)-.03);
      if(g1>g0+.03&&z<zB&&z>zA)sq(side,s,TRIM,C.seam,[side*(gx(z,g0)+.003),g0,z],[side*(gx(z,g1)+.003),g1,z],[side*(gx(z+w,g1)+.003),g1,z+w],[side*(gx(z+w,g0)+.003),g0,z+w]);
    };
    seam(d.b-.007);if(d.k===1||two)seam(d.a);
    // 문 아래 이음선
    const lo=[];for(let i=0;i<=6;i++)lo.push(lerp(d.a+.01,d.b-.01,i/6));
    for(let i=0;i<6;i++){const y=z=>Math.max(low(z)+.012,p.base+.085);sq(side,s,TRIM,C.seam,pt(side,lo[i],y(lo[i]),.0016),pt(side,lo[i],y(lo[i])+.007,.0016),pt(side,lo[i+1],y(lo[i+1])+.007,.0016),pt(side,lo[i+1],y(lo[i+1]),.0016));}
    // 손잡이: 움푹한 그늘과 앞으로 나온 막대
    const hz=p.slide&&d.k===1?d.b-.16:d.a+.15,hy=S(hz)-(p.truck?.16:.135),N=(z,y,o)=>pt(side,z,y,o);
    sq(side,s,TRIM,C.seam,N(hz-.085,hy-.022,.0018),N(hz-.085,hy+.024,.0018),N(hz+.085,hy+.024,.0018),N(hz+.085,hy-.022,.0018));
    const hc=p.truck?C.clad:paint,hk=p.truck?TRIM:PAINT,o=.034;
    sq(side,s,hk,hc,N(hz-.10,hy-.011,o),N(hz-.10,hy+.013,o),N(hz+.10,hy+.013,o),N(hz+.10,hy-.011,o));
    sq(side,s,hk,hc,N(hz-.10,hy+.013,o),N(hz-.10,hy+.013,.004),N(hz+.10,hy+.013,.004),N(hz+.10,hy+.013,o));
    sq(side,s,TRIM,C.seam,N(hz-.10,hy-.011,.004),N(hz-.10,hy-.011,o),N(hz+.10,hy-.011,o),N(hz+.10,hy-.011,.004));
  }
  for(const d of doorDefs)if(d.k===0&&(!lod||p.truck)){
    const {side,s}=d,mz=d2-(p.truck?-.02:.10),my=S(mz)+(p.truck?.26:.085),mx=xs(mz)+(p.truck?.16:.115);
    const rw=p.truck?.085:.108,rh=p.truck?.15:.066,rl=p.truck?.045:.085;
    if(!lod)box(s,TRIM,C.trim,side*(xs(mz)+.02),my-(p.truck?0:.045),mz,.14,.026,.055);
    const rings=lod?[[-rl,1],[rl,.55]]:[[-rl,.94],[-rl*.55,1.04],[rl*.35,.95],[rl,.52]],n=lod?4:8;
    const P=([dz,k],i)=>{const t=(i+.5)*2*Math.PI/n,c=Math.cos(t),q=Math.sin(t),e=.62;return [side*(mx+Math.sign(c)*Math.abs(c)**e*rw*k),my+Math.sign(q)*Math.abs(q)**e*rh*k,mz+dz];};
    for(let r=1;r<rings.length;r++)for(let i=0;i<n;i++)sq(side,s,PAINT,p.truck?0x24272a:paint,P(rings[r-1],i),P(rings[r-1],i+1),P(rings[r],i+1),P(rings[r],i));
    for(let i=1;i<n-1;i++){st(side,s,GLASS,0x39434a,P(rings[0],0),P(rings[0],i+1),P(rings[0],i));st(side,s,PAINT,p.truck?0x24272a:paint,P(rings.at(-1),0),P(rings.at(-1),i),P(rings.at(-1),i+1));}
  }
  /* ── 앞뒤 얼굴: 정면도 좌표(x, y)를 차체 끝 곡면에 투영 ── */
  function faceZ(x,y,dir){
    x=Math.abs(x);let a=dir>0?z1-.75:z0+.75,b=dir>0?z1:z0;
    const ok=z=>x<=HX(z,Math.min(y,S(z)))+1e-5&&y<=top(z,Math.min(1,x/xs(z)));
    if(ok(b))return b;
    for(let i=0;i<18;i++){const m=(a+b)/2;ok(m)?a=m:b=m;}
    return a;
  }
  const F=(dir,x,y,o)=>{const z=faceZ(x,y,dir);return [x*(1+o*.55),y,z+dir*o];};
  // 네 모서리(왼아래, 오른아래, 오른위, 왼위)를 나눠 곡면에 붙인다
  function patch(dir,k,c,q,o=.004,nu=4,nv=1){
    if(lod){nu=Math.min(nu,2);nv=1;}
    const P=(u,v)=>{const a=lerp(q[0][0],q[1][0],u),b=lerp(q[3][0],q[2][0],u),e=lerp(q[0][1],q[1][1],u),f=lerp(q[3][1],q[2][1],u);return F(dir,lerp(a,b,v),lerp(e,f,v),o);};
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
      const v=[P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv)];
      const n=(v[1][0]-v[0][0])*(v[3][1]-v[0][1])-(v[3][0]-v[0][0])*(v[1][1]-v[0][1]);
      n*dir>0?quad(body,k,c,...v):quad(body,k,c,v[1],v[0],v[3],v[2]);
    }
  }
  const pair=(dir,k,c,q,o,nu,nv)=>{for(const m of [1,-1])patch(dir,k,c,q.map(([x,y])=>[m*x,y]),o,nu,nv);};
  const rect=(a,b,y0,y1)=>[[a,y0],[b,y0],[b,y1],[a,y1]];
  const plate=(dir,y,wide=.26)=>{
    const z=faceZ(.16,y,dir)+dir*.012;
    box(body,TRIM,C.trim,0,y,z,wide*2+.03,.132,.02);
    box(body,PLATE,C.plate,0,y,z+dir*.008,wide*2,.108,.014);
    if(!lod)for(const x of [-.19,.19])box(body,METAL,C.dark,x,y+.034,z+dir*.0165,.012,.012,.003);
  };
  const ws=W(z1),wt=W(z0);
  const slats=(q,n,c,o)=>{if(!lod)for(let i=1;i<n;i++){const t=i/n,l=[lerp(q[0][0],q[3][0],t),lerp(q[0][1],q[3][1],t)],r=[lerp(q[1][0],q[2][0],t),lerp(q[1][1],q[2][1],t)];patch(1,TRIM,c,[[l[0],l[1]-.005],[r[0],r[1]-.005],[r[0],r[1]+.005],[l[0],l[1]+.005]],o,6);}};
  if(p.face==="truck"){
    patch(1,TRIM,C.clad,rect(-.80,.80,.42,.66),.012,6);
    patch(1,TRIM,C.trim,rect(-.42,.42,.70,.78),.006,4);slats(rect(-.42,.42,.70,.78),3,C.dark,.010);
    pair(1,LENS,C.lens,[[.50,.71],[.785,.71],[.80,.90],[.54,.88]],.012,10);
    pair(1,HEAD,C.head,rect(.565,.665,.745,.85),.016,2);pair(1,LENS,C.amber,rect(.705,.770,.745,.85),.018,4);
    plate(1,.56);
  }else{
    const h=S(z1),by=p.base+.06,suv=p.face==="suv",tall=p.face==="tall",round=p.face==="round";
    const nose=S(z1-.05),lampX=W(z1-.20)*.93;
    // 아래 흡기구
    const lowIn=[[-ws*.80,by+.03],[ws*.80,by+.03],[ws*.72,by+.125],[-ws*.72,by+.125]];
    patch(1,TRIM,C.trim,lowIn,.004,6);slats(lowIn,3,C.dark,.008);
    if(suv)patch(1,METAL,C.dark,rect(-ws*.66,ws*.66,by-.035,by+.005),.010,6);
    // 그릴
    const gw=ws*(tall?.74:suv?.80:round?.52:.90),g0=tall?by+.19:suv?nose-.235:nose-.125,g1=nose-(round?.055:.028);
    const grille=[[-gw*(tall?.86:.92),g0],[gw*(tall?.86:.92),g0],[gw,g1],[-gw,g1]];
    patch(1,TRIM,C.trim,grille,.005,8);slats(grille,tall||suv?6:3,tall?C.metal:C.dark,.010);
    if(tall||suv)patch(1,METAL,C.metal,[[-gw,g1-.004],[gw,g1-.004],[gw,g1+.012],[-gw,g1+.012]],.012,8);
    // 전조등: 어두운 하우징, 렌즈 알, 주간등 띠
    const lx0=round?ws*.62:ws*.80,ly=S(z1-.20);
    const lamp=suv?[[ws*.84,nose-.20],[lampX,ly-.20],[lampX*1.01,ly-.05],[ws*.84,nose-.055]]:round?[[lx0,nose-.15],[lampX,ly-.165],[lampX*1.01,ly-.015],[lx0*1.05,nose-.0]]:
      [[lx0,nose-.115],[lampX,ly-.115],[lampX*1.02,ly-.022],[lx0,nose-.030]];
    pair(1,GLOSS,C.gloss,lamp,.006,8,2);
    const L2=(u,v)=>[lerp(lerp(lamp[0][0],lamp[1][0],u),lerp(lamp[3][0],lamp[2][0],u),v),lerp(lerp(lamp[0][1],lamp[1][1],u),lerp(lamp[3][1],lamp[2][1],u),v)];
    const cell=(k,c,u0,u1,v0,v1,o,n)=>pair(1,k,c,[L2(u0,v0),L2(u1,v0),L2(u1,v1),L2(u0,v1)],o,n);
    if(!lod){cell(LENS,C.lens,.10,.40,.18,.66,.012,3);cell(LENS,C.lens,.48,.78,.18,.66,.012,3);cell(LENS,0xb9c6ce,.18,.32,.28,.58,.015,2);cell(LENS,0xb9c6ce,.56,.70,.28,.58,.015,2);}
    cell(HEAD,C.head,.05,.93,.80,.94,.017,lod?1:8);
    if(!lod){pair(1,TRIM,C.trim,[[ws*.98,by+.05],[W(z1-.12)*.93,by+.06],[W(z1-.10)*.93,by+.17],[ws*1.02,by+.13]],.006,4);}
    plate(1,tall?by+.10:suv?by+.17:by+.155);
  }
  // 뒤
  if(p.truck)cargo();
  else{
    const by=p.base+.06,y0=S(z0),deckY=S(z0+.06),bx=W(z0+.16)*.95;
    patch(-1,TRIM,C.clad,[[-wt*.93,by-.04],[wt*.93,by-.04],[wt*.88,by+.10],[-wt*.88,by+.10]],.008,12);
    pair(-1,LENS,C.red,rect(wt*.72,wt*.92,by+.135,by+.160),.007,4);
    // 후미등: 해치백, SUV, 승합은 세로로 높게
    const lift=p.hatch?.0:.0,t1=deckY-.012+lift,t0=t1-(p.hatch?.21:.125),in0=p.hatch?wt*.80:wt*.56;
    pair(-1,LENS,C.red,[[in0,t0+.02],[bx,t0],[bx*1.0,t1],[in0,t1-.004]],.006,8,2);
    pair(-1,TAIL,C.tail,[[in0+.03,t1-.045],[bx*.985,t1-.045],[bx*.985,t1-.018],[in0+.03,t1-.020]],.014,lod?1:8);
    if(!lod){pair(-1,TAIL,C.tail,p.hatch?[[bx*.93,t0+.03],[bx*.985,t0+.03],[bx*.985,t1-.05],[bx*.93,t1-.05]]:[[in0+.03,t0+.028],[bx*.95,t0+.018],[bx*.95,t0+.034],[in0+.03,t0+.044]],.014,3);
      pair(-1,LENS,0xb9bfc2,rect(in0+.04,in0+.12,t0+.04,t0+.075),.016,2);}
    if(p.face!=="round"&&!p.hatch)patch(-1,GLOSS,C.gloss,rect(-in0,in0,t1-.052,t1-.018),.005,6);
    const py=p.hatch?t0-.03:by+.29;
    if(!lod)patch(-1,TRIM,C.trim,rect(-.33,.33,py-.075,py+.085),.002,4);
    plate(-1,py);
    if(p.hatch&&!lod){ // 뒤 와이퍼, 스포일러 밑 보조 제동등
      const q=(f,z,o)=>{const v=cap(z,f);v[2]-=o;return v;},zr=zA+(p.rear-zA)*.18;
      quad(body,TRIM,C.trim,q(-.02,zr,.016),q(-.42,zr+.03,.016),q(-.42,zr+.045,.016),q(-.02,zr+.02,.016));
      const zs=p.rear-(p.rear-zA)*.12;quad(body,LENS,C.red,q(.12,zs,.012),q(-.12,zs,.012),q(-.12,zs+.02,.012),q(.12,zs+.02,.012));
    }
  }
  /* ── 보닛과 트렁크 이음선, 와이퍼, 지붕 ── */
  if(!lod){
    const D=(z,f,o=.0022)=>{const v=deck(z,f);v[1]+=o;return v;};
    const strip=(z0,f0,z1_,f1,w,n)=>{for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,za=lerp(z0,z1_,a),zb=lerp(z0,z1_,b),fa=lerp(f0,f1,a),fb=lerp(f0,f1,b),v=[D(za,fa),D(zb,fb),D(zb,fb+w),D(za,fa+w)];
      quad(body,TRIM,C.seam,...v);}};
    const across=(z,w,f)=>{for(let i=0;i<8;i++){const a=lerp(-f,f,i/8),b=lerp(-f,f,(i+1)/8);quad(body,TRIM,C.seam,D(z,a),D(z+w,a),D(z+w,b),D(z,b));}};
    if(!p.truck){
      for(const m of [1,-1])strip(zB+.06,m*.90,z1-.115,m*.80,m*.008,8);across(z1-.115,.007,.80);
      if(!p.hatch){for(const m of [1,-1])strip(zA-.04,m*.86,z0+.075,m*.84,m*.008,5);across(z0+.075,.006,.84);}
    }
    // 와이퍼 두 개는 앞 유리 밑자락에 눕는다
    const K=(f,t)=>{const z=lerp(zB,p.front,t),v=cap(z,f);v[1]+=.012;v[2]+=.012;return v;};
    for(const [a,b] of [[.62,.05],[-.02,-.62]])quad(screen,TRIM,C.trim,K(a,.035),K(b,.09),K(b,.115),K(a,.06));
    if(p.rails)for(const m of [1,-1]){
      const a=p.rear+.12,b=p.front-.12,n=6,P=(z,h,o)=>{const e=edge(z);return [m*(gx(z,e)-.075+o),RF(z)-.022+h,z];};
      for(let i=0;i<n;i++){const u=lerp(a,b,i/n),v=lerp(a,b,(i+1)/n),hu=i===0?.0:.045,hv=i===n-1?0:.045;
        sq(m,body,METAL,C.metal,P(u,hu-.02,.014),P(u,hu,.014),P(v,hv,.014),P(v,hv-.02,.014));quad(body,METAL,C.metal,P(u,hu,-.014),P(v,hv,-.014),P(v,hv,.014),P(u,hu,.014));
        sq(-m,body,METAL,C.metal,P(u,hu-.02,-.014),P(u,hu,-.014),P(v,hv,-.014),P(v,hv-.02,-.014));}
    }
    // 지붕 뒤 안테나
    if(!p.truck){const z=p.rear+.12,v=cap(z,0),q=(x,y,d)=>[x,v[1]+y,z+d];
      tri(body,GLOSS,C.gloss,q(-.026,0,-.05),q(0,.055,-.055),q(-.004,0,.09));tri(body,GLOSS,C.gloss,q(0,.055,-.055),q(.026,0,-.05),q(.004,0,.09));tri(body,GLOSS,C.gloss,q(.026,0,-.05),q(0,.055,-.055),q(-.026,0,-.05));}
  }
  /* ── 1톤 적재함 ── */
  function cargo(){
    const b0=-2.555,b1=.62,y=.86,h=.36,w=.86,steel=0xffffff;
    box(body,TRIM,0x202426,-.36,.60,-1.0,.09,.16,3.1);box(body,TRIM,0x202426,.36,.60,-1.0,.09,.16,3.1);
    box(body,METAL,0x7b8286,0,y-.05,(b0+b1)/2,w*2,.07,b1-b0);
    for(const m of [1,-1]){
      box(body,PAINT,steel,m*(w-.018),y+h/2,(b0+b1)/2,.036,h,b1-b0-.02);
      if(!lod){
        for(let i=0;i<=5;i++)box(body,PAINT,steel,m*(w+.006),y+h/2,lerp(b0+.06,b1-.06,i/5),.022,h,.045);
        box(body,PAINT,steel,m*(w+.004),y+h-.018,(b0+b1)/2,.03,.04,b1-b0-.02);
        for(let i=0;i<3;i++)box(body,METAL,C.metal,m*(w+.02),y+.03,lerp(b0+.5,b1-.5,i/2),.02,.09,.05);
        box(body,TRIM,C.trim,m*.80,.62,-.10,.03,.05,1.5);for(const z of [-.7,.5])box(body,TRIM,C.trim,m*.80,.70,z,.03,.18,.04);
        box(body,TRIM,0x101112,m*.66,.40,-1.77,.26,.34,.012);
      }
    }
    box(body,PAINT,steel,0,y+h/2,b0+.018,w*2-.02,h,.036);
    // 앞판 보호대(헤드보드)
    for(const m of [1,-1])box(body,TRIM,0x2a2e30,m*.80,y+.50,b1-.03,.05,1.0,.05);
    box(body,TRIM,0x2a2e30,0,y+.98,b1-.03,1.65,.05,.05);box(body,TRIM,0x2a2e30,0,y+.62,b1-.03,1.65,.04,.04);
    if(!lod)for(let i=0;i<5;i++)box(body,TRIM,0x2a2e30,-.55+i*.275,y+.49,b1-.03,.025,.98,.025);
    box(body,TRIM,C.trim,0,.60,b0+.03,1.55,.10,.05);
    for(const m of [1,-1]){box(body,LENS,C.red,m*.66,.72,b0-.004,.26,.09,.03);box(body,TAIL,C.tail,m*.70,.72,b0-.022,.10,.06,.008);}
    box(body,TRIM,C.trim,0,.72,b0,.55,.13,.02);box(body,PLATE,C.plate,0,.72,b0-.014,.40,.108,.012);
  }
  /* ── 바퀴 ── */
  const track=W(0)-(p.truck?.10:.115);
  root.userData.wheelContact={front:p.axle[1],rear:p.axle[0],track:2*track};
  function wheel(side,z,x,thick){
    const start=body.c.length,n=lod?7:20,ro=side*(x+thick/2),ri=side*(x-thick/2),rim=R*(p.truck?.60:.70);
    const ring=(xx,r,t)=>[xx,R+r*Math.sin(t*2*Math.PI/n),z+r*Math.cos(t*2*Math.PI/n)];
    const band=(k,c,xa,ra,xb,rb)=>{for(let i=0;i<n;i++)sq(side,body,k,c,ring(xb,rb,i),ring(xa,ra,i),ring(xa,ra,i+1),ring(xb,rb,i+1));};
    if(!lod||p.truck)band(RUBBER,C.rubber,ri,R*.985,ro-side*.018,R);
    if(!lod)band(RUBBER,0x191a1b,ro-side*.018,R,ro,R*.945);
    band(RUBBER,0x1c1d1e,lod?ro-side*.018:ro,lod?R:R*.945,ro-side*.004,rim+.012);
    const face=ro-side*.012,back=ro-side*(p.truck?.05:.075);
    if(!lod){band(METAL,C.metal,ro-side*.004,rim+.012,face,rim-.012);band(METAL,0x5b6166,face,rim-.012,back,rim-.022);}
    // 브레이크 원판이 비치는 어두운 안쪽
    for(let i=0;i<n;i++)st(side,body,TRIM,lod?0x4c5155:0x17191a,[lod?face:back,R,z],ring(lod?face:back,rim,i+1),ring(lod?face:back,rim,i));
    if(!lod){
      const P=(xx,r,a)=>[xx,R+r*Math.sin(a),z+r*Math.cos(a)];
      if(p.truck){ // 강철 휠: 접시와 구멍
        band(METAL,0x8d9498,face-side*.03,rim*.93,face-side*.012,rim*.50);
        for(let i=0;i<n;i++)st(side,body,METAL,0x7e858a,[face-side*.004,R,z],ring(face-side*.012,rim*.5,i+1),ring(face-side*.012,rim*.5,i));
      }else{
        const N={wide:5,tall:10,suv:5,round:7}[p.face],split=N===5,half=split?.16:N===7?.13:.085;
        const disc=back+side*.012;for(let i=0;i<12;i++){const a=i*Math.PI/6;sq(side,body,METAL,0x5c6164,P(disc,rim*.70,a),P(disc,rim*.34,a),P(disc,rim*.34,a+Math.PI/6),P(disc,rim*.70,a+Math.PI/6));}
        for(let i=0;i<N;i++){
          const a=i*2*Math.PI/N+.3;
          for(const o of split?[-.20,.20]:[0]){
            const w0=split?.12:half*1.6,w1=split?.055:half*.62,f0=face-side*.020,f1=face-side*.004;
            const q=[P(f0,rim*.24,a+o*.7-w0*1.4),P(f1,rim*.975,a+o-w1),P(f1,rim*.975,a+o+w1),P(f0,rim*.24,a+o*.7+w0*1.4)];
            sq(side,body,METAL,C.metal,q[3],q[2],q[1],q[0]);
            const deep=v=>[v[0]-side*.026,v[1],v[2]];
            quad(body,METAL,0x6d7478,q[0],q[1],deep(q[1]),deep(q[0]));quad(body,METAL,0x6d7478,q[3],q[2],deep(q[2]),deep(q[3]));
          }
        }
        for(let i=0;i<10;i++){const a=i*Math.PI/5,b=a+Math.PI/5;st(side,body,METAL,C.metal,[face-side*.012,R,z],P(face-side*.019,rim*.27,b),P(face-side*.019,rim*.27,a));}
      }
    }
    body.w.push({i:start,end:body.c.length,r:R,x:side*x,z});
  }
  for(const side of [1,-1])for(const [i,a] of p.axle.entries()){
    wheel(side,a,p.truck&&i===0?.70:track,p.truck&&i===0?.24:p.clad||p.face==="tall"?.225:.20);
  }
  // 안쪽: 문을 열거나 앞 유리로 들여다볼 때만 보인다. 주차 중인 묶음에는 넣지 않는다
  const seats=[],front=lerp(d1,d2,.40),back=lerp(d0,d1,.34),sy=p.base+(p.truck?.62:.30);
  for(let i=0;i<spec.seats;i++){
    const f=i<2||p.truck,third=spec.seats===6&&i>3,x=p.truck?[.44,-.44,0][i]:i===4?0:(i%2?-1:1)*W(0)*.44;
    seats.push([x,sy,p.truck?1.25:f?front:third?back-.95:back]);
  }
  if(!lod){
    quad(inside,TRIM,0x24272a,[-W(0)*.84,p.base+.05,p.truck?.8:-1.5],[-W(0)*.84,p.base+.05,d2],[W(0)*.84,p.base+.05,d2],[W(0)*.84,p.base+.05,p.truck?.8:-1.5]);
    box(inside,TRIM,0x202326,0,S(d2)-.10,d2-.02,W(0)*1.6,.20,.36);
    for(const [x,y,z] of seats){box(inside,TRIM,0x33363a,x,y,z,.44,.11,.44);box(inside,TRIM,0x383b40,x,y+.32,z-.20,.44,.56,.10);box(inside,TRIM,0x303338,x,y+.67,z-.21,.25,.14,.08);}
    const [x,y,z]=seats[0];for(let i=0;i<10;i++){const a=i*Math.PI/5,b=a+Math.PI/5,q=(t,r)=>[x+r*Math.cos(t),y+.40+r*Math.sin(t)*.92,z+.42-r*Math.sin(t)*.36];quad(inside,TRIM,0x15171a,q(a,.185),q(b,.185),q(b,.155),q(a,.155));}
  }
  const finishPart=(name,s,pivot)=>{
    if(!s.c.length)return;
    const m=part(root,name,s,pivot);m.geometry.setAttribute("aCoat",new T.BufferAttribute(Uint8Array.from(kinds.get(s)),1));return m;
  };
  for(const d of doorDefs){const m=finishPart("door-"+d.idx,d.s,d.pivot);m.userData.side=d.side;m.userData.mode=p.slide&&d.k===1?"slide":"swing";}
  finishPart("windscreen",screen);
  const cabin=finishPart("cabin",inside);if(cabin)cabin.userData.interior=true;
  finishPart("body",body);
  return seats;
}
// 색: 국내 등록 차 비율을 어림해 흰색, 검정, 회색, 은색이 대부분, 유채색은 열에 하나꼴
const colours=[[.33,0xe9eae8],[.20,0x0f1113],[.17,0x53585c],[.11,0x8b9093],[.09,0xb4b8ba],[.035,0x1c2f4e],[.02,0x35506e],[.018,0x6d1418],[.012,0x5a4a3c],[.015,0x3f4a40]];
const truckColours=[[.62,0xe4e6e4],[.30,0x31558e],[.08,0x8b9093]];
function colour(id,u){
  const list=id==="g_truck"?truckColours:colours;let t=u*list.reduce((s,c)=>s+c[0],0);
  for(const [w,c] of list){t-=w;if(t<=0)return c;}
  return list[0][1];
}
window.FleetGeneric={ids,has:id=>Object.hasOwn(M,id),build,colour};
})();
