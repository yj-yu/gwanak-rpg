/* kit-nature.js — 바위, 관목, 생울타리, 풀, 고사리, 낙엽을 부품 상자(kit.js)로 심는다 (2026-12-26). window.KitNature
   부품: kit/nature.kit.gz(바위와 나무토막, Poly Haven 스캔), kit/green.kit.gz + green-atlas.webp(잎). 만드는 도구 tools/blender/kit/nature.py, green.py
   하는 일
   1) 다른 모듈이 심은 관목, 생울타리, 낮은 다면체 바위를 같은 자리의 부품으로 바꾼다. 옛 메시는 지우지 않고 층(layers)만 꺼 둔다.
      단장(campus-dressing.js)과 화단(flowerbeds.js)은 직접 부르고, 나머지는 장면을 훑어 찾는다(adopt).
   2) 숲 바닥(바위, 덤불, 쓰러진 나무, 고사리, 낙엽 무더기)과 잔디(풀포기, 토끼풀, 민들레)를 카메라 둘레 칸에만 심는다.
      자리는 칸 번호로 뽑은 해시라 다시 와도 같다. 길에서 25m 안은 촘촘히, 그 밖은 드물게.
   3) 건물 밑둥, 옹벽 발치, 경계석 이음새의 잡초, 옹벽의 담쟁이.
   계절(body.dataset.season)이 바뀌면 종류와 색을 바꾼다. 잎 그림은 회색이라 색은 자리마다 준다(tint).
   한 프레임에 LOW 1.6ms, 그 밖 2.6ms 까지만 일한다. Kit 을 못 쓰면(옛 기기, ?kit=0) 아무것도 바꾸지 않는다. ?kitnature=0 끄기.
   API: loaded(Promise<bool>), live, group(name) → {bush,hedge,rock,put,remove,show}, adopt(mesh), block(다각형), beds(...), stats(). 점검 tests/kit-naturetest.js */
(function(){
"use strict";
const T=window.THREE,QS=new URLSearchParams(location.search);
let settle;const API=window.KitNature={live:false,off:!T||!!window.__bare||QS.get("kitnature")==="0"||!window.Kit||Kit.off,loaded:new Promise(ok=>settle=ok),stats:()=>({off:true})};
if(API.off){settle(false);return;}
// 휴대폰이나 품질 낮음(LOW)은 성기게. 품질이 낮음이면 kit.js 가 보이는 거리를 0.6 배로 줄이므로 FK 로 되돌려, 여기 적은 거리가 실제로 보일 거리가 되게 한다
const SPAN={low:{big:86,small:40,bigStep:6.0,smallStep:1.35,ms:1.6,shrub:150},high:{big:165,small:60,bigStep:4.7,smallStep:1.05,ms:2.6,shrub:270}};
let LOW=false,FK=1,Q=SPAN.high;
function tune(){const t=window.Render?.tier,k=t?t==="low"||t==="ultralow":QS.get("gfx")==="low"||!!window.__isMobile,l=k||!!window.__isMobile,f=k?1/.6:1;if(l===LOW&&f===FK&&layers[0].R)return false;LOW=l;FK=f;Q=SPAN[l?"low":"high"];for(const L of layers){L.R=Q[L.name];L.step=Q[L.name+"Step"];}for(const n of ["green","nature"]){const m=Kit.families[n]?.mesh;if(m)m.castShadow=!k;}/* 낮음에서는 옛 관목처럼 그림자를 드리우지 않는다 */return true;}
let G,R,season=-1;const ST={adopted:0,chunks:0,seasons:0,ms:0,maxMs:0,stepMs:0,errors:0};
const SEA={spring:0,summer:1,autumn:2,fall:2,winter:3};
function seasonNow(){const s=document.body.dataset.season;if(s in SEA)return SEA[s];try{const m=new Date(2026,2,2+G.dayIdx()).getMonth()+1;return m>=3&&m<=5?0:m<=8&&m>5?1:m<=11&&m>8?2:3;}catch(e){return 0;}}

/* ───────── 난수, 잡음, 색 ───────── */
const h32=(a,b,c)=>{let h=(Math.imul(a,73856093)^Math.imul(b,19349663)^Math.imul(c,83492791))>>>0;h=Math.imul(h^(h>>>15),2246822507)>>>0;h=Math.imul(h^(h>>>13),3266489909)>>>0;return (h^(h>>>16))>>>0;};
const roll=s=>{s=Math.imul(s^(s>>>15),s|1);return s^(s+Math.imul(s^(s>>>7),s|61));};
const fraction=s=>((s^(s>>>14))>>>0)/4294967296;
const dice=(a,b,c)=>{let s=h32(a,b,c)||1;return ()=>fraction(s=roll(s));};
const at=(x,z,k)=>h32(Math.round(x*20),Math.round(z*20),k)/4294967296;
function vn(x,z,k){const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  const a=h32(i,j,k)/4294967296,b=h32(i+1,j,k)/4294967296,c=h32(i,j+1,k)/4294967296,d=h32(i+1,j+1,k)/4294967296;
  return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;}
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,srg=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055,HEX=new Map();
/* 잎 그림의 평균(선형 0.4, 꽃은 0.62)으로 나눠 '이 색으로 보일' 자리 색을 구한다. k 밝기, w 누르스름한 정도 */
function channel(v,m,k,grey){return Math.max(0,Math.min(255,Math.round(srg(Math.min(1,v*k*m/grey))*255)));}
function tint(hex,k=1,w=0,grey=.4){let q=HEX.get(hex);if(!q){const n=parseInt(hex.slice(1),16);HEX.set(hex,q=[n>>16&255,n>>8&255,n&255].map(v=>lin(v/255)));}
  return channel(q[0],1+w,k,grey)<<16|channel(q[1],1,k,grey)<<8|channel(q[2],1-w*1.6,k,grey);}
API.tint=tint;const pick=(a,t)=>a[Math.min(a.length-1,Math.floor(t*a.length))];

/* ───────── 관목과 생울타리: 종 → 계절별 [부품, 색들]. size 는 부품의 기준 폭, 높이, 깊이 ───────── */
const SIZE={boxwood:[.82,.70,.82],"boxwood-low":[.60,.40,.56],euonymus:[1.1,1.05,1.1],yew:[1.05,1.35,1.05],azalea:[1.15,.72,1.05],"azalea-bloom":[1.15,.72,1.05],"shrub-wild":[1.45,1.15,1.35],"burning-bush":[1.35,1.25,1.3],"shrub-bare":[1.2,.86,1.2],
  "hedge-box-a":[1,.55,.62],"hedge-box-b":[1,.55,.62],"hedge-leaf-a":[1,.95,.72],"hedge-leaf-b":[1,.95,.72],"hedge-bare":[1,.9,.66]};
const BLOOM=["#e283ad","#d2598f","#f0b4cc","#f3ebe4","#d8729f"],PINKS=["#e58fb0","#d9739f"];
const SP={
  boxwood:{id:"boxwood",c:[["#66803a","#6f8a40"],["#47662b","#4e6d30"],["#53672d"],["#66592f","#5d5c34"]]},
  euonymus:{id:"euonymus",c:[["#6e8c3c","#658337"],["#426430","#4a6d33"],["#486732"],["#465f33"]]},
  yew:{id:"yew",c:[["#4d6833"],["#37542c"],["#3b552e"],["#38502e"]]},
  azalea:{id:"azalea",c:[["#76963f"],["#527533","#4a6d30"],["#8a5631","#7b6a34","#9a4a2d"],["#6a5136","#5f4c33"]]},
  wild:{id:"shrub-wild",c:[["#83a349","#75963f"],["#557b35","#4b7030"],["#b07f38","#9c6b2f","#8b7a38","#a5522c"],["#75675a"]],bare:1},
  burning:{id:"burning-bush",c:[["#7c9c45"],["#4f7836"],["#b22d2c","#a3262f","#c04032"],["#75675a"]],bare:1},
  forsythia:{id:"shrub-wild",c:[["#ecc42a"],["#5a8440","#648c44"],["#94923e","#a0873a"],["#7d6c58"]],bare:1},
  privet:{id:"euonymus",c:[["#7f9f46"],["#527834"],["#7d7a37"],["#75675a"]],bare:1}};
// Both painters read the two fields immediately, before touching a group.
const leaf={id:"",c:0};
function swatch(id,c){leaf.id=id;leaf.c=c;return leaf;}
function look(sp,s,t,u){const S=SP[sp]||SP.wild,k=.86+.28*u,w=(t-.5)*.16;
  if(sp==="forsythia"&&!s)return swatch("azalea-bloom",tint(S.c[0][0],.92+.12*u,0,.62));// 개나리: 잎보다 꽃이 먼저라 온통 노랗다
  if(sp==="azalea"&&s===0&&t<.68)return swatch("azalea-bloom",tint(pick(BLOOM,(t/.68*7.3)%1),.94+.12*u,0,.62));
  if(S.bare&&s===3||sp==="azalea"&&s===3&&t<.42)return swatch("shrub-bare",tint("#74665a",k));
  return swatch(S.id,tint(pick(S.c[s],t),k,w));}
function hedgeLook(sp,s,t,u,h){const S=SP[sp]||SP.euonymus;if(S.bare&&s===3)return swatch("hedge-bare",tint("#74665a",.86+.28*u));
  const box=sp==="yew"||sp==="boxwood"&&!(h>.82);
  const id=box?(u<.5?"hedge-box-a":"hedge-box-b"):(u<.5?"hedge-leaf-a":"hedge-leaf-b");
  return swatch(id,tint(pick(S.c[s],.3),.93+.14*u,(t-.5)*.06));}

/* ───────── 바위: 크기(긴 쪽 m)에 맞는 스캔 ───────── */
const ROCKS=[["rock-broad",3.06],["rock-dome",2.5],["rock-long",2.52],["rock-block",1.81],["rock-moss-b",1.76],["rock-moss-a",1.68],["rock-moss-c",1.56],["rock-wedge",1.36],["rock-egg",1.21],["land-b",.87],["land-a",.82],["land-c",.78],["stream-a",.55],["stream-b",.49],["stream-c",.30],["stone-a",.22],["stone-b",.19]];
// Widths are not sorted. Keep the authoring order for the seeded pick.
const rocks=re=>ROCKS.filter(([id])=>re.test(id));
const RSET={any:rocks(/^(rock-(?!moss)|land|stone|stream-c)/),forest:rocks(/^(rock|land|stone|stream-c)/),stream:rocks(/^(stream|stone|rock-(egg|moss)|land-[ac])/)};
// Only the selected constant row escapes this synchronous search.
const candidates=new Array(ROCKS.length);
function rockFor(size,kind,t){
  const a=RSET[kind]||RSET.any;
  let n=0;
  for(let i=0;i<a.length;i++){
    const scale=size/a[i][1];
    if(scale>.6&&scale<1.5)candidates[n++]=a[i];
  }
  if(n)return candidates[Math.min(n-1,Math.floor(t*n))];
  // No match at either extreme or in a gap. Keep the last entry on a tie.
  let best=a[0],error=Math.abs(Math.log(size/best[1]));
  for(let i=1;i<a.length;i++){
    const e=Math.abs(Math.log(size/a[i][1]));
    if(!(error<e)){best=a[i];error=e;}
  }
  return best;
}

/* ───────── 묶음: 심은 것을 기억해 계절마다 다시 칠하고, 통째로 지우거나 숨긴다 ───────── */
// Reserve the batch slot when creating seasonal records. The first paint fills it in place.
const groups=new Set();
class Group{
  constructor(name){this.name=name;this.cut=name==="dressing"?0:(window.Survey?.mask||0)&(8|16|64);/* 실물에 없다고 적힌 자리의 생울타리, 관목, 바위는 심지 않는다. 구역 자료가 직접 적은 것은 그대로 */this.g=Kit.batch("green");this.n=Kit.batch("nature");this.items=[];this.on=true;this.paintFrom=-1;groups.add(this);}
  // 관목. x y z 는 밑동, o: w h d(m, 없으면 기준 크기) yaw t(0~1) far
  bush(sp,x,y,z,o={}){if(this.cut&16&&Survey.cut(16,x,z))return;const nid=SP[sp]?.id||"shrub-wild",N=SIZE[nid],t=o.t??at(x,z,1),u=at(z,x,2);let w=o.w||N[0]*(.85+.3*t)*(o.k||1),h=o.h||N[1]*(.85+.3*u)*(o.k||1),d=o.d||w*(.92+.16*u);
    // 부품보다 훨씬 크면 잎까지 커지지 않게 여럿으로 나눈다
    const m=Math.max(w,d)/N[0],n=m>2.6?5:m>1.7?3:1;if(n===1)return this.one(sp,x,y,z,w,h,d,o.yaw??u*6.283,t,u,o.far);
    const y0=o.yaw||0,c=Math.cos(y0),s=Math.sin(y0);for(let i=0;i<n;i++){const a=i/n*6.283+t*6,q=n===5&&i===4?0:.27,lx=Math.cos(a)*w*q,lz=Math.sin(a)*d*q,X=x+lx*c+lz*s,Z=z-lx*s+lz*c,k=n===5?.52:.62;this.one(sp,X,o.level?y:Math.min(y+.25,Math.max(y-.6,gy(X,Z)-.04)),Z,w*k,h*(.86+.14*at(X,Z,3)),d*k,a,(t+i*.137)%1,at(Z,X,4),o.far);}}
  // Only bushes and hedges need these measurements for seasonal repaints.
  // Store doubles in small blocks. span is bush depth or hedge length.
  // Bushes omit pitch. A level hedge passes zero.
  one(sp,x,y,z,w,h,span,yaw,t,u,far,pitch){
    let a=this.shapes;
    if(!a||this.shapeEnd===a.length){this.shapes=a=new Float64Array((a?32:4)*11);this.shapeEnd=0;}
    const j=this.shapeEnd;
    a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=w;a[j+4]=h;a[j+5]=span;
    a[j+6]=yaw;a[j+7]=t;a[j+8]=u;a[j+9]=far||0;a[j+10]=pitch||0;
    this.shapeEnd+=11;
    this.items.push({sp,b:pitch===undefined,row:a,at:j,k:null});
    this.paint(this.items.length-1);
  }
  // 생울타리 한 마디: 길이 len, 높이 h, 폭 w. 가운데 자리와 방향, pitch 는 비탈 기울기
  hedge(sp,x,y,z,yaw,len,h,w,o={}){if(this.cut&8&&Survey.cut(8,x,z))return;if(sp==="euonymus"&&h32(Math.floor(x/120),Math.floor(z/120),51)%5<2)sp="privet";/* 사철나무 울타리 다섯에 둘은 겨울에 잎 지는 쥐똥나무로(추정) */const t=o.t??at(x,z,1),u=at(z,x,2);const turn=u*97%1<.5;this.one(sp,x,y,z,w,h,len,yaw+(turn?Math.PI:0),t,u,o.far,(turn?-1:1)*(o.pitch||0));}
  put(fam,id,x,y,z,o){return (fam==="green"?this.g:this.n).put(id,x,y,z,o);}
  rock(x,y,z,size,o={}){if(this.cut&64&&Survey.cut(64,x,z))return;const t=at(x,z,5),[id,width]=rockFor(size,o.kind,t),s=size/width,f=o.flat||1;this.n.put(id,x,y,z,{yaw:o.yaw??t*6.283,s:[s,s*f,s],age:o.age??.25+.5*at(z,x,6),tilt:o.tilt,far:(o.far||Math.min(600,Math.max(70,size*230)))*FK});}
  paint(i){
    const p=this.items[i],a=p.row,j=p.at,t=a[j+7],u=a[j+8],h=a[j+4];
    const {id,c}=p.b?look(p.sp,season,t,u):hedgeLook(p.sp,season,t,u,h);
    const far=(a[j+9]||Q.shrub)*FK;
    if(p.k!=null&&Kit.families?.green?.tintIfSame?.(this.g.ids?.[p.k],id,c,far))return;
    const w=a[j+3],span=a[j+5],yaw=a[j+6],pitch=a[j+10],N=SIZE[id],o={c,age:.3,far};
    if(p.b){o.yaw=yaw;o.s=[w/N[0],h/N[1],span/N[2]];}
    else{o.s=[span*1.02/N[0],h/N[1],w/N[2]];if(pitch){const v=yaw/2,b=pitch/2;o.q=qm([0,Math.sin(v),0,Math.cos(v)],[0,0,Math.sin(b),Math.cos(b)]);}else o.yaw=yaw;}
    if(p.k==null)p.k=this.g.put(id,a[j],a[j+1],a[j+2],o);else this.g.set(p.k,a[j],a[j+1],a[j+2],o,id);}
  show(v){if(v===this.on)return;this.on=v;this.g.show(v);this.n.show(v);}
  remove(){this.g.remove();this.n.remove();this.items.length=0;this.shapes=null;groups.delete(this);}
}
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
API.group=name=>API.live?new Group(name):null;

/* ───────── 조각 일: 앞 것부터 조금씩 ───────── */
const fast=[],slow=[];let scheduled=false;// 둘레 칸이 먼저, 갈아 끼우기는 그 뒤
function add(it,front,tag){it.tag=tag;(front?fast:slow).push(it);if(!scheduled){scheduled=true;requestAnimationFrame(work);}}
const left=()=>fast.length+slow.length;
function run(ms){const t0=performance.now();let t=t0;while(left()&&t-t0<ms){const l=fast.length?fast:slow,j=l[0];let r;try{r=j.next();}catch(e){r={done:true};fail(e);}if(r.done)l.splice(l.indexOf(j),1);const n=performance.now();if(n-t>ST.stepMs){ST.stepMs=n-t;ST.slowest=j.tag;}t=n;}return t-t0;}
// Keep the slot while running. The ground job queues cells via tick().
function nextFrame(){if(left())requestAnimationFrame(work);else scheduled=false;}
function work(){if(document.hidden){setTimeout(nextFrame,400);return;}
  const d=run(Q.ms);ST.ms+=d;ST.maxMs=Math.max(ST.maxMs,d);nextFrame();}
API.flush=(ms=60000)=>{tick();const d=run(ms);return {ms:Math.round(d),left:left()};};// 점검용: 밀린 일을 한 번에
function fail(e){API.error=String(e&&e.stack||e);if(ST.errors++<4)console.warn("[KitNature]",e);}

/* ───────── 땅: 길, 보행로, 건물, 면 ───────── */
const HC=16,PH=new Map(),BH=new Map(),AH=new Map(),RH=new Map(),hk=(i,j)=>i*65536+j;
const gy=(x,z)=>(R.groundHeight||G.hAt)(x,z);
const into=(H,a,b,c,d,v)=>{
  // 한 선분만 담은 목록은 이웃 칸과 공유한다. 겹침이 적을 때만 필요한 길이로 복사한다.
  let one;
  for(let i=Math.floor(a/HC);i<=Math.floor(c/HC);i++)for(let j=Math.floor(b/HC);j<=Math.floor(d/HC);j++){
    const k=hk(i,j),l=H.get(k);
    if(!l)H.set(k,one||=[v]);
    else if(l.length<6){
      const q=new Array(l.length+1);
      for(let n=0;n<l.length;n++)q[n]=l[n];
      q[l.length]=v;H.set(k,q);
    }else l.push(v);
  }
};
const near=(H,x,z)=>H.get(hk(Math.floor(x/HC),Math.floor(z/HC)));
// 한 칸에 긴 길과 여러 벽이 걸릴 수 있다. 현재 필요한 거리 밖이면 투영하지 않는다.
const segd=(x,z,a,b,limit)=>{
  if(x+limit<a[0]&&x+limit<b[0]||x-limit>a[0]&&x-limit>b[0]||
     z+limit<a[1]&&z+limit<b[1]||z-limit>a[1]&&z-limit>b[1])return limit;
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1e-9)));
  return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
};
const pip=(x,z,P)=>{let o=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])o=!o;}return o;};
const box=P=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of P){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1]);}return [a,b,c,d];};
const area=(P,t)=>{
  if(!P||P.length<3)return;
  const q=box(P),v=[P,t];
  if((q[2]-q[0])*(q[3]-q[1])<HC*HC*512)into(AH,q[0],q[1],q[2],q[3],v);
  else{
    // 긴 물길의 빈 모서리는 색인하지 않는다. 각 줄을 지나는 모든 변의 양 끝을 포함해 안쪽 후보는 남긴다.
    const z=Math.floor(q[1]/HC),n=Math.floor(q[3]/HC)-z+1;
    const lo=new Float64Array(n).fill(Infinity),hi=new Float64Array(n).fill(-Infinity);
    for(let i=0,j=P.length-1;i<P.length;j=i++){
      const a=P[j],b=P[i],u=Math.floor(a[1]/HC)-z,w=Math.floor(b[1]/HC)-z;
      for(let k=Math.min(u,w);k<=Math.max(u,w);k++){
        lo[k]=Math.min(lo[k],a[0],b[0]);hi[k]=Math.max(hi[k],a[0],b[0]);
      }
    }
    for(let k=0;k<n;k++)into(AH,lo[k],(z+k)*HC,hi[k],(z+k)*HC,v);
  }
  return q;
};
const stale=(a,b,c,d,only)=>{for(const L of layers){if(only&&L.name!==only)continue;const m=L.cell;for(const C of L.C.values())if(C.g&&C.x+m/2>a&&C.x-m/2<c&&C.z+m/2>b&&C.z-m/2<d){C.old=1;L.old=1;}}};// 그 자리에 이미 심은 칸은 다시 짓는다
API.block=P=>{const q=area(P,0);if(q)stale(...q);};API.litter=P=>{const q=area(P,4);if(q)stale(...q);};// 포장(심지 않음), 나무 밑 낙엽 바닥
const FOOT=/^(footway|path|pedestrian|steps|cycleway|track)$/,LAWN=/^(grass|garden|village_green|park|meadow|flowerbed)$/,BAD=/^(water|pitch|swimming_pool|track|stadium|parking|parking_space|construction|square|playground|sand|bare_rock|rock)$/;
function* ground(){let n=0;const D=G.D;
  // 같은 선분을 걸친 칸들은 두 끝점과 폭을 담은 기록 하나를 공유한다.
  const path=(a,b,w)=>into(PH,Math.min(a[0],b[0])-w-2,Math.min(a[1],b[1])-w-2,Math.max(a[0],b[0])+w+2,Math.max(a[1],b[1])+w+2,{a,b,w});
  for(const [i,r] of D.r.entries()){if(r.tu||!r.p||!FOOT.test(r.t))continue;const p=r.displayPath||r.p,w=(window.CampusWalkways?.width(r,i)||2.2)/2;
    for(let k=1;k<p.length;k++){path(p[k-1],p[k],w);if(++n%120===0)yield;}}
  // 표본 사이 실제 턱 위에서만 자리를 고른다. 먼 칸은 높이와 식생 부품을 아직 만들지 않는다.
  const strips=R.takeKerbs?.("nature")||R.kerbs?.()||[];
  for(const [kind,a] of strips)for(let i=6;i<a.length;i+=6){
    if(++n%192===0)yield;
    const u=a[i-6],v=a[i-5],h=h32(Math.round(u*10),Math.round(v*10),43);
    const rate=(h&65535)/65536;
    if(rate>.08*2.8)continue;
    const dx=a[i]-u,dz=a[i+1]-v,len=Math.hypot(dx,dz);
    if(len<.45||rate>.08*len)continue;
    const t=.32+(h>>>16)*(.36/65536),top=a[i-2]+(a[i+4]-a[i-2])*t;
    if(top<.12)continue;
    const off=kind?.10:.135;
    const x=u+dx*t+off*(a[i-4]+(a[i+2]-a[i-4])*t),z=v+dz*t+off*(a[i-3]+(a[i+3]-a[i-3])*t);
    if(!inMap(x,z)||R.isRoad(x,z)||R.isCrosswalk(x,z))continue;
    into(RH,x,z,x,z,[x,z,.05+top,Math.atan2(-dz,dx),h]);
  }
  const point=q=>Array.isArray(q)?q:D.hiking.nodes[q];
  const widths={steps:1.6,path:1.4,track:2.7,service:4.6,footway:2.1,pedestrian:3.2,residential:5};
  for(const r of D.hiking?.ways||[]){
    const p=r.p;if(!p||p.length<2)continue;
    const w=(parseFloat(r.width)||widths[r.type]||1.4)/2;
    let a=point(p[0]);
    for(let k=1;k<p.length;k++){
      const b=point(p[k]);
      if(a&&b){path(a,b,w);if(++n%120===0)yield;}
      a=b;
    }
  }
  // 산속 물길(지도 밖)에는 심지 않고, 길과 만나는 곳에 디딤돌을 놓는다
  if(!FORD)FORD=new Group("fords");
  const fords=new Set();
  for(const st of D.hiking?.streams||[]){const p=st.p||[],w=Math.min(12,Math.max(1.1,st.width||(st.name==="도림천"/*i18n-skip*/?3.5:1.8)))*.55;for(let k=1;k<p.length;k++){const a=p[k-1],b=p[k];if(inMap(a[0],a[1]))continue;for(const s of near(PH,(a[0]+b[0])/2,(a[1]+b[1])/2)||[])if(s.w)ford(a,b,s.a,s.b,w,fords);into(SH,Math.min(a[0],b[0])-w,Math.min(a[1],b[1])-w,Math.max(a[0],b[0])+w,Math.max(a[1],b[1])+w,{a,b,w});if(++n%60===0)yield;}}
  for(const o of [G.campusTrees?.broad,G.campusTrees?.pine])if(o?.isInstancedMesh){o.updateWorldMatrix(true,false);yield* trunks(o);}
  for(const [i,b] of G.B.entries()){into(BH,b.bb[0]-4,b.bb[1]-4,b.bb[2]+4,b.bb[3]+4,[b,i]);if(++n%120===0)yield;}
  for(const a of D.a){if(BAD.test(a.t))area(a.p,0);else if(LAWN.test(a.t))area(a.p,2);if(++n%60===0)yield;}
  try{for(const s of window.Landmarks?._dbg?.LMS||[])for(const [i,c] of (s.cull||[]).entries())if(c?.P){const lawn=s.id==="chongjang"&&!i;area(c.P,lawn?2:0);if(lawn)LIFT.push([box(c.P),c.P,.07]);}/* 총장잔디는 땅보다 7cm 높게 덮은 잔디라 풀도 그만큼 올린다 */}catch(e){}
  for(const P of R.extraAprons||[])area(P,0);
  for(const P of window.__kitBlock||[])area(P,0);}
let FORD=null;const LIFT=[],lift=(x,z)=>{for(const [q,P,h] of LIFT)if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]&&pip(x,z,P))return h;return 0;},SH=new Map(),WET=new Map(),wk=(x,z)=>Math.floor(x)*131072+Math.floor(z);
// A trail only touches a small part of the map. One bit per covered metre,
// with separate 32 x 32 tiles for the parts we actually visit.
const wetTile=(x,z)=>hk(Math.floor(x/32),Math.floor(z/32));
let wetCount=0;
function markWet(x,z){
  const k=wetTile(x,z);
  let t=WET.get(k);
  if(!t){t=new Uint32Array(32);WET.set(k,t);}
  const row=Math.floor(x)&31,bit=1<<(Math.floor(z)&31);
  if(!(t[row]&bit)){t[row]|=bit;wetCount++;}
}
function isWet(x,z){
  const t=WET.get(wetTile(x,z));
  return !!(t&&(t[Math.floor(x)&31]&(1<<(Math.floor(z)&31))));
}
function ford(a,b,c,d,w,seen){const ux=b[0]-a[0],uz=b[1]-a[1],vx=d[0]-c[0],vz=d[1]-c[1],q=ux*vz-uz*vx;if(Math.abs(q)<1e-6)return;const t=((c[0]-a[0])*vz-(c[1]-a[1])*vx)/q,s=((c[0]-a[0])*uz-(c[1]-a[1])*ux)/q;if(t<0||t>1||s<0||s>1)return;
  const L=Math.hypot(vx,vz),tx=vx/L,tz=vz/L,x=a[0]+ux*t,z=a[1]+uz*t;
  // Shared stream vertices and overlapping path sources can repeat a row.
  // Keep both sides of a bend when the directions differ.
  const key=x+":"+z+":"+tx+":"+tz+":"+w;
  if(seen.has(key))return;
  seen.add(key);
  const m=Math.ceil(w/.62),y=Math.max(gy(x-tx*w,z-tz*w),gy(x+tx*w,z+tz*w),gy(x,z)+.04);for(let i=-m;i<=m;i++){const r=dice(Math.round(x*4),Math.round(z*4),i+70),X=x+tx*i*.62-tz*(r()-.5)*.16,Z=z+tz*i*.62+tx*(r()-.5)*.16;FORD.put("nature",r()<.5?"step-a":"step-b",X,Math.max(gy(X,Z),y-.10)+.02,Z,{yaw:Math.atan2(-tz,tx)+Math.PI/2+(r()-.5)*.5,s:.9+.3*r(),far:90*FK});}}
// 길 흙과 물 메시(trails.js, garden.js)가 덮은 1m 칸에는 심지 않는다
function* soak(o){const P=o.geometry.attributes.position,I=o.geometry.index,n=I?I.count:P.count,a=[0,0,0],b=[0,0,0];o.updateWorldMatrix(true,false);const e=o.matrixWorld.elements,at0=(i,q)=>{const x=P.getX(i),y=P.getY(i),z=P.getZ(i);q[0]=e[0]*x+e[4]*y+e[8]*z+e[12];q[1]=e[2]*x+e[6]*y+e[10]*z+e[14];};let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;const c=[0,0];
  for(let i=0;i+2<n;i+=3){at0(I?I.getX(i):i,a);at0(I?I.getX(i+1):i+1,b);at0(I?I.getX(i+2):i+2,c);const m=Math.min(12,Math.ceil(Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),Math.hypot(c[0]-b[0],c[1]-b[1]),Math.hypot(a[0]-c[0],a[1]-c[1]))/.7)||1);
    for(let u=0;u<=m;u++)for(let v=0;v<=m-u;v++){const w=m-u-v;markWet((a[0]*u+b[0]*v+c[0]*w)/m,(a[1]*u+b[1]*v+c[1]*w)/m);}
    x0=Math.min(x0,a[0],b[0],c[0]);x1=Math.max(x1,a[0],b[0],c[0]);
    z0=Math.min(z0,a[1],b[1],c[1]);z1=Math.max(z1,a[1],b[1],c[1]);
    if(i%360===0)yield;}
  stale(x0,z0,x1,z1);ST.wet=wetCount;}
// 나무 줄기 자리(1m 칸). 큰 바위와 쓰러진 나무가 나무에 박히지 않게 비켜 놓는다
const TRUNK=new Set(),TV=new WeakMap();
function* trunks(o){
  const M=o.instanceMatrix;
  // 바뀌지 않은 나무를 다시 훑을 때 압축을 풀거나 그림칩에서 행렬을 읽지 않는다.
  if(TV.get(o)===M.version)return;
  const a=window.MemDiet?.batchView?.(M)??M.array,e=o.matrixWorld.elements,ox=e[12],oz=e[14],first=!TV.has(o);
  TV.set(o,M.version);let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,n=TRUNK.size;
  for(let i=0;i<o.count;i++){const j=i*16;if(!a[j]&&!a[j+5]&&!a[j+2])continue;const x=a[j+12]+ox,z=a[j+14]+oz;TRUNK.add(wk(x,z));x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);if(i%1500===1499)yield;}
  if(first&&n&&TRUNK.size>n)stale(x0,z0,x1,z1,"big");}
const treed=(x,z,d)=>{for(let i=Math.floor(x-d);i<=Math.floor(x+d);i++)for(let j=Math.floor(z-d);j<=Math.floor(z+d);j++)if(TRUNK.has(i*131072+j)&&Math.hypot(i+.5-x,j+.5-z)<d+.3)return true;return false;};
const inMap=(x,z)=>{const b=G.D.bounds;return x>b[0]&&x<b[2]&&z>b[1]&&z<b[3];};
function areaAt(x,z){
  let g=0;
  const l=near(AH,x,z);
  if(l)for(const [P,t] of l)if((!t||t>g)&&pip(x,z,P)){if(!t)return -1;g=t;}
  return g;
}
// 0 심지 않는 곳, 1 숲, 2 잔디, 3 그 밖의 맨땅, 4 나무 밑 낙엽 바닥. pad 는 길과 보행로에서 뗄 거리
function zone(x,z,pad){
  let l;if(inMap(x,z)){if(R.blocked(x,z,pad>.6?1:0))return 0;}else{const c=window.MountainTerrain?.landCover?.(x,z);if(c!==10&&c!==20)return 0;}
  if(l=near(PH,x,z))for(const {a,b,w} of l)if(segd(x,z,a,b,w+pad)<w+pad)return 0;
  if(l=near(SH,x,z))for(const {a,b,w} of l)if(segd(x,z,a,b,w+pad*.5)<w+pad*.5)return 0;
  if(wetCount&&isWet(x,z))return 0;
  const g=areaAt(x,z);if(g<0)return 0;
  if(!inMap(x,z))return 1;const F=window.Forest?.densAt;if(!F)return g||3;if(F(x,z)>.45)return 1;if(g)return g;
  // 숲속 길과 개울 둘레는 forest.js 가 나무를 비워 둔 곳이라 숲 값이 낮다. 둘레가 숲이면 숲 바닥으로 본다
  return F(x+7,z)>.45||F(x-7,z)>.45||F(x,z+7)>.45||F(x,z-7)>.45?1:3;}
// 가장 가까운 건물 벽까지(최대 max)
function wall(x,z,max){let m=max;const l=near(BH,x,z);if(l)for(const [b] of l){if(b.collapsed||x<b.bb[0]-max||x>b.bb[2]+max||z<b.bb[1]-max||z>b.bb[3]+max)continue;if(pip(x,z,b.p))return 0;for(let i=0,j=b.p.length-1;i<b.p.length;j=i++)m=Math.min(m,segd(x,z,b.p[j],b.p[i],m));}return m;}
const slope=(x,z,k)=>{const a=(gy(x+.6,z)-gy(x-.6,z))/1.2,b=(gy(x,z+.6)-gy(x,z-.6))/1.2;return [-Math.atan(b)*k,Math.atan(a)*k];};
const steep=(x,z)=>Math.hypot(gy(x+1,z)-gy(x-1,z),gy(x,z+1)-gy(x,z-1))/2;

/* ───────── 숲 바닥과 잔디: 카메라 둘레 칸 ───────── */
const GREENS=[["#839d4a","#768f42"],["#5c7f38","#527433"],["#8e8a48","#a08a4c"],["#9c8d62","#8d8058"]];// 풀 색(계절)
const LEAFY=[["#7d5f41","#86694a","#6e5337"],["#66502f","#5f4c33"],["#a06a34","#8c5a34","#b0843c","#93452f"],["#7d6248","#86694c"]];// 낙엽 색
const FERN=[["#5f7d38","#68853f"],["#4a7033","#527838"],["#94803f","#80713a"],["#75603f"]];
const layers=[{name:"big",cell:32,step:0,R:0,fn:big,C:new Map(),x:1e9,z:1e9},{name:"small",cell:16,step:0,R:0,fn:small,C:new Map(),x:1e9,z:1e9}];
const leafC=(a,t,u,k=1)=>tint(pick(a[season],t),k*(.86+.28*u),(t-.5)*.14);
// 큰 것: 바위 무리, 덤불, 쓰러진 나무, 조릿대, 칡, 억새
function big(c,x,z,r,nearRoad){
  const zt=zone(x,z,1.1);if(!zt)return;const dense=nearRoad?1:.35,b=wall(x,z,4);
  if(zt!==1){// 잔디와 맨땅: 큰 나무 밑이 아니면 비워 둔다. 비탈진 맨땅에만 억새와 덤불
    if(zt===3&&b>=4&&r()<.10*dense&&steep(x,z)>.22){const t=r(),u=r();if(t<.5)c.put("green",season>1?"silvergrass-plume":"silvergrass",x,gy(x,z)-.04,z,{yaw:u*6.28,s:.7+.4*r(),c:leafC(GREENS,t*2,u),far:Q.big*FK*(.72+.28*r())});else c.bush("wild",x,gy(x,z)-.06,z,{w:.9+.7*u,h:.7+.5*r(),far:Q.big*(.72+.28*r())});}
    return;}
  if(b<3||G.buildingAt(x,z,1.5))return;const crag=vn(x/31,z/31,3)*.65+vn(x/11,z/11,4)*.35,wet=vn(x/23+9,z/23,5),st=steep(x,z),far=Q.big*(.72+.28*r()),q=r();
  if(q<dense*(.05+.42*Math.max(0,crag-.44)*2+.16*Math.min(1,st*1.4))){// 바위: 큰 것 하나에 작은 것 몇
    let size=.45+2.1*r()**2.4*(crag>.55?1.25:.8);if(treed(x,z,size*.5)){size=Math.min(size,.7);if(treed(x,z,.3))return;}const kind=wet>.5?"forest":"any",y=gy(x,z);c.rock(x,y-size*.10,z,size,{kind,tilt:slope(x,z,.55),far});
    const n=crag>.52?2+Math.floor(r()*3):r()<.4?1:0;for(let i=0;i<n;i++){const a=r()*6.283,d=size*(.5+.35*r())+.25+.6*r(),X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;if(zone(X,Z,.5)!==1)continue;const s=size*(.22+.36*r())+.10;if(s>.5&&treed(X,Z,s*.5))continue;c.rock(X,gy(X,Z)-s*.12,Z,s,{kind,tilt:slope(X,Z,.6),far:far*.8});}return;}
  const e=r();if(e<.30*dense*(.55+.9*vn(x/17,z/17,6))){const t=r(),pink=season===0&&t<.16,w=.75+.95*r();// 봄 산의 진달래
    if(pink)c.put("green","azalea-bloom",x,gy(x,z)-.05,z,{yaw:r()*6.28,s:[w*.9,w*1.15,w*.9],c:tint(pick(PINKS,r()),1,0,.62),far:far*FK});else c.bush(t>.9?"burning":t>.72&&season?"azalea":"wild",x,gy(x,z)-.07,z,{w,h:w*(.62+.3*r()),far,t:r()});return;}
  if(wet>.60&&vn(x/13,z/13,7)>.52&&r()<.62*dense){const n=LOW?2:3;for(let i=0;i<n;i++){const X=x+(r()-.5)*3.4,Z=z+(r()-.5)*3.4;if(zone(X,Z,.5)!==1)continue;c.put("green","sasa",X,gy(X,Z)-.04,Z,{yaw:r()*6.28,s:[1,.78+.4*r(),1],c:tint(["#7f9a48","#5d7f3a","#657f3e","#8a8a52"][season],.86+.28*r()),far:far*.8*FK});}return;}
  if(season<3&&nearRoad&&vn(x/19,z/19,8)>.70&&r()<.55){c.put("green","kudzu",x,gy(x,z)-.06,z,{yaw:r()*6.28,s:[.9+.3*r(),.8+.5*r(),.9+.3*r()],tilt:slope(x,z,.85),c:tint(["#86a44a","#5f8a3a","#a3903f"][season],.88+.24*r()),far:far*FK});return;}
  if(r()<.045*dense&&!treed(x,z,1.1)){const t=r(),id=t<.38?"log-long":t<.62?"log-thick":t<.82?"stump-a":"stump-b",a=r()*6.283,k=id==="log-long"?.7+.45*r():.75+.4*r();c.put("nature",id,x,gy(x,z)-.03,z,{yaw:a,s:k,tilt:id[0]==="l"?slope(x,z,1):undefined,far:far*FK});}
}
// 작은 것: 고사리, 낙엽 무더기, 잔가지, 돌, 풀포기, 토끼풀, 민들레. 길섶(rim)에는 낙엽과 풀이 더 몰린다
const lawnC=r=>{const t=r(),u=r();return tint(pick(GREENS[season],t),.82+.3*u,(t-.5)*.12);};
function small(c,x,z,r,nearRoad){
  const zt=zone(x,z,.28);if(!zt)return;const q=r(),yaw=r()*6.283;let far=Q.small*FK*(.5+.5*r()),id=null,fam="green",o={yaw};
  if(zt===1||zt===4){
    const bed=zt===4,rim=!bed&&nearRoad&&!zone(x,z,1.5),p=bed?.46:rim?.92:nearRoad?.70:.22;if(q>p)return;const m=q/p,fernly=!rim&&!bed&&vn(x/7,z/7,11)>.57&&vn(x/23+9,z/23,5)>.38&&!G.buildingAt(x,z,9),lit=rim||bed?.44:season===2?.56:season===1?.26:season?.50:.42;
    if(fernly&&m<.46&&(season<3||m<.14)){id="fern";o.s=.55+.7*r();o.c=leafC(FERN,r(),r());o.tilt=slope(x,z,.35);}
    else if(m<lit){id="leaf-pile";const k=rim?.45:.6;o.s=[k+.7*r(),.7+.7*r(),k+.7*r()];o.c=leafC(LEAFY,r(),r());o.tilt=slope(x,z,1);}
    else if(m<lit+.12){id="twigs";fam="nature";o.s=.6+.6*r();o.tilt=slope(x,z,1);far*=.62;}
    else if(m<lit+.22){if(R.nearAsphalt?.(x,z))return;const s=.12+.26*r()**2,[k,width]=rockFor(s,"forest",r());c.put("nature",k,x,gy(x,z)-s*.10,z,{yaw,s:s/width,far,age:.5});return;}
    else if(m<lit+.25){id="pebbles";fam="nature";o.s=.6+.6*r();o.tilt=slope(x,z,1);far*=.7;}
    else if(m<lit+.28){id=r()<.5?"branch-a":"branch-b";fam="nature";o.s=.6+.5*r();o.tilt=slope(x,z,1);far*=.8;}
    else if(m<lit+(rim?.44:.36)){id=rim&&r()<.5?(r()<.5?"turf-a":"turf-b"):"meadow";o.s=id==="meadow"?[.75,.45+.55*r(),.75]:.8+.5*r();o.c=lawnC(r);}
    else{id="weed";if(season===3||!rim&&r()<.45)return;o.s=.6+.6*r();o.c=leafC(GREENS,r(),r(),.9);}
  }else{
    const b=wall(x,z,2.6);if(b<.45)return;const edge=!zone(x+1.1,z,.28)||!zone(x-1.1,z,.28)||!zone(x,z+1.1,.28)||!zone(x,z-1.1,.28)||b<2.4,cl=vn(x/6.5,z/6.5,21);
    if(zt===3&&!nearRoad&&q>.12)return;
    if(cl>.66&&q<.40&&season<3){id="clover";o.s=.75+.5*r();o.c=tint(["#6d8c40","#55803a","#75803e"][season],.9+.2*r());o.tilt=slope(x,z,1);}
    else if(q<(edge?.36:.11)){id=r()<.5?"turf-a":"turf-b";const s=.7+.5*r();o.s=[s,s*(edge?1.15:.8),s];o.c=lawnC(r);o.tilt=slope(x,z,.8);}
    else if(q<(edge?.39:.11)+(season===0?.045:.016)&&season<3){id="dandelion";o.s=.8+.4*r();o.c=lawnC(r);o.tilt=slope(x,z,1);}
    else if(q<(edge?.39:.11)+.065&&zt===3){id=r()<.6?"weed":"meadow";if(season===3&&id==="weed")return;o.s=.6+.5*r();o.c=lawnC(r);}
    else if(season>1&&q>1-(edge?.09:.022)){id="leaf-pile";o.s=[.45+.6*r(),.6+.5*r(),.45+.6*r()];o.c=leafC(LEAFY,r(),r());o.tilt=slope(x,z,1);}
  }
  if(!id||G.buildingAt(x,z,.2)||R.nearAsphalt?.(x,z))return;o.far=far;c.put(fam,id,x,gy(x,z)+lift(x,z)-.012,z,o);
}
// 건물 밑둥: 벽선을 따라 드문드문. 벽 바깥이 흙이거나 잔디인 곳만
function* feet(c,x0,z0,x1,z1){const seen=new Set();
  for(let i=Math.floor(x0/HC);i<=Math.floor((x1-.01)/HC);i++)for(let j=Math.floor(z0/HC);j<=Math.floor((z1-.01)/HC);j++)for(const [b,bi] of BH.get(hk(i,j))||[]){if(seen.has(bi)||b.collapsed)continue;seen.add(bi);
    for(let e=0,f=b.p.length-1;e<b.p.length;f=e++){const A=b.p[f],B=b.p[e],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<1.6||Math.max(A[0],B[0])<x0||Math.min(A[0],B[0])>x1||Math.max(A[1],B[1])<z0||Math.min(A[1],B[1])>z1)continue;const ux=(B[0]-A[0])/L,uz=(B[1]-A[1])/L;let nx=uz,nz=-ux;if(pip((A[0]+B[0])/2+nx*.2,(A[1]+B[1])/2+nz*.2,b.p)){nx=-nx;nz=-nz;}
      for(let s=.7,k=0;s<L-.5;s+=.92,k++){const x=A[0]+ux*s+nx*.10,z=A[1]+uz*s+nz*.10;if(x<x0||x>=x1||z<z0||z>=z1)continue;const r=dice(bi,e*512+k,41);if(r()>.20)continue;if(!zone(x+nx*.45,z+nz*.45,.2)||areaAt(x,z)<0||doorNear(b,x,z))continue;
        // 차도 가장자리에서는 칸 중심이 풀 밑동과 어긋나므로 가까울 때만 실제 폭을 검사한다.
        if(R.blocked(x,z,1.5)&&(R.blocked(x,z,0)||R.roadAt?.(x,z)))continue;
        c.put("green","foot-weed",x,gy(x,z)-.02,z,{yaw:Math.atan2(nx,nz),s:[.7+.5*r(),.55+.55*r(),.8],c:leafC(GREENS,r(),r(),.95),far:Q.small*FK*(.6+.4*r())});
        if(season>1&&r()<.5){const X=x+nx*.14,Z=z+nz*.14;if(areaAt(X,Z)<0)continue;
          c.put("green","leaf-row",X,gy(X,Z)+.004,Z,{yaw:Math.atan2(nx,nz),s:.7+.4*r(),c:leafC(LEAFY,r(),r()),far:Q.small*FK*.8});}}
      yield;}}}
const doorNear=(b,x,z)=>{const d=b.door!=null&&G.NODES[b.door];return d&&Math.hypot(d[0]-x,d[1]-z)<4.5;};
// 경계석 이음새: 차도 가장자리 선을 따라. 턱과 보도(또는 흙)가 만나는 자리
function* curbs(c,x0,z0,x1,z1){
  let n=0;
  for(const [x,z,rise,yaw,h] of near(RH,x0,z0)||[]){
    if(++n%8===0)yield;
    if(G.buildingAt(x,z,.2))continue;
    const r=dice(h,0,43);
    c.put("green","crack-weed",x,gy(x,z)+rise-.006,z,{yaw,s:[.8+.7*r(),.7+.6*r(),1],c:leafC(GREENS,r(),r()),far:Q.small*FK*(.45+.3*r())});
  }
}
function* build(L,i,j,C){// 칸 하나: 자리를 다 정한 뒤 올린다
  const c=new Buffer(),s=L.step,x0=i*L.cell,z0=j*L.cell,x1=x0+L.cell,z1=z0+L.cell,cx=x0+L.cell/2,cz=z0+L.cell/2;const road=window.Forest?.roadAt;let nearRoad=true,n=0;
  // big and small consume r synchronously. Keep one stream per running
  // cell and reseed it at each point, including after a yield.
  let seed;const r=()=>fraction(seed=roll(seed));
  if(!inMap(cx,cz)){nearRoad=false;for(let a=-2;a<=2&&!nearRoad;a++)for(let b=-2;b<=2;b++)if(PH.get(hk(Math.floor(cx/HC)+a,Math.floor(cz/HC)+b))){nearRoad=true;break;}}
  for(let a=Math.ceil(x0/s);a*s<x1;a++)for(let b=Math.ceil(z0/s);b*s<z1;b++){
    seed=h32(a,b,L.cell)||1;
    const x=(a+(r()-.5)*.92)*s,z=(b+(r()-.5)*.92)*s;L.fn(c,x,z,r,road&&inMap(x,z)?road(x,z)<25:nearRoad);if(++n%(L.name==="big"?3:8)===0)yield;}
  if(L.name==="small"&&inMap(cx,cz)){yield* feet(c,x0,z0,x1,z1);yield* curbs(c,x0,z0,x1,z1);}
  if(L.C.get(hk(i,j))!==C)return;C.g=new Group(L.name);ST.chunks++;for(let k=0;k<c.l.length;k+=2){C.g[c.l[k]](...c.l[k+1]);if(++n%30===0)yield;}}
class Buffer{constructor(){this.l=[];}put(...a){this.l.push("put",a);}bush(...a){this.l.push("bush",a);}rock(...a){this.l.push("rock",a);}}
function stream(L,x,z){const m=L.cell;if(Math.hypot(x-L.x,z-L.z)<m*.3&&L.s===season&&!L.old)return;const again=L.s!==season;L.old=0;L.x=x;L.z=z;L.s=season;const out=L.R+m*1.1,want=[];
  for(const [k,C] of L.C){const d=Math.hypot(C.x-x,C.z-z);if(d>out){L.C.delete(k);if(C.g)add(drop(C.g),1,"drop");}else if(again||C.old){C.old=0;if(!C.pending)want.push([d,C]);}}
  for(let i=Math.floor((x-L.R)/m);i<=Math.floor((x+L.R)/m);i++)for(let j=Math.floor((z-L.R)/m);j<=Math.floor((z+L.R)/m);j++){const cx=(i+.5)*m,cz=(j+.5)*m,d=Math.hypot(cx-x,cz-z);if(d>L.R+m*.5||L.C.has(hk(i,j)))continue;const C={i,j,x:cx,z:cz,g:null};L.C.set(hk(i,j),C);want.push([d,C]);}
  want.sort((a,b)=>a[0]-b[0]);
  for(const [,C] of want){
    // An unstarted job already reads the newest tier and season. Once a
    // build has begun, a change must still be able to queue a replacement.
    C.pending=true;
    add((function*(){
      C.pending=false;
      if(L.C.get(hk(C.i,C.j))!==C)return;
      const old=C.g;yield* build(L,C.i,C.j,C);
      if(old&&old!==C.g){yield;old.remove();}
    })(),1,L.name);
  }
}
function* drop(g){g.remove();yield;}

/* ───────── 이미 있는 관목, 생울타리, 바위를 부품으로 ───────── */
const _m=new T.Matrix4(),_p=new T.Vector3(),_q=new T.Quaternion(),_s=new T.Vector3(),_e=new T.Euler(),_c=new T.Color(),taken=new Map();
const hideOld=o=>{o.layers.mask=0;o.userData.kitNature=1;};// 보임을 켜고 끄는 다른 코드와 다투지 않게 층을 비운다
const shown=o=>{for(;o;o=o.parent){if(!o.visible)return false;if(o===G.scene)return true;}return false;};
function* adoptShrubs(o){const g=o.geometry,w=g.userData.wood,hedge=/-hedge$/.test(w.kind),sp=w.kind.replace(/-hedge$/,"");if(!g.boundingBox)g.computeBoundingBox();const y0=g.boundingBox.min.y,E=new Group("adopt:"+(o.name||w.kind));o.updateWorldMatrix(true,false);
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,_m);_m.premultiply(o.matrixWorld);_m.decompose(_p,_q,_s);if(_s.x<.02||_s.y<.02)continue;_e.setFromQuaternion(_q,"YXZ");const y=_p.y+Math.max(-.6,Math.min(.6,y0))*_s.y+.02,ws=(w.width||1);
    if(hedge)E.hedge(sp,_p.x,y,_p.z,_e.y,1.1*_s.x/1.04,(w.height||1)*_s.y,ws*_s.z,{pitch:_e.z});
    else E.bush(sp,_p.x,y,_p.z,{w:ws*_s.x,h:(w.height||1)*_s.y,d:ws*_s.z,yaw:_e.y,level:1});if(i%40===39)yield;}
  taken.set(o,E);hideOld(o);ST.adopted+=E.items.length;}
// Kenney 바위, 덤불, 풀, 꽃(assets.js). 이름으로 고른다. 높이는 땅에서 다시 잰다
const KENNEY={rock_largeA:[1.15,"rock"],rock_smallA:[.42,"rock"],plant_bushDetailed:[.62,"wild"],plant_bushLarge:[.8,"azalea"],grass_large:[.5,"meadow"],flower_redA:[0,"clover"],flower_yellowA:[0,"dandelion"],flower_purpleA:[0,"violet"]/* 잔디 한가운데 원색 꽃 대신 토끼풀, 민들레, 제비꽃 */,stump_round:[0,"stump-a"],log:[0,"log-long"]};
function* adoptKenney(name,list){const [size,kind]=KENNEY[name],o=list[0],E=new Group("adopt:"+name);o.updateWorldMatrix(true,false);
  for(let i=0;i<o.count;i++){o.getMatrixAt(i,_m);_m.premultiply(o.matrixWorld);_m.decompose(_p,_q,_s);if(_s.x<.02||_s.y<.004)continue;const x=_p.x,z=_p.z;if(!zone(x,z,.4)&&inMap(x,z))continue;const y=gy(x,z),k=_s.x,t=at(x,z,1),u=at(z,x,2);
    if(kind==="rock")E.rock(x,y-size*k*.09,z,Math.min(2.4,size*k),{kind:"forest",tilt:slope(x,z,.5)});else if(kind==="wild"||kind==="azalea")E.bush(kind,x,y-.05,z,{w:size*k,h:size*k*.72});
    else if(/^(meadow|clover|dandelion|violet)$/.test(kind))for(let j=0;j<(kind==="clover"?1:3);j++){const X=x+(at(x,z,j+7)-.5)*.9,Z=z+(at(z,x,j+7)-.5)*.9;E.items.push({f:1,fam:kind,x:X,y:gy(X,Z)+lift(X,Z)-.015,z:Z,s:.75+.45*at(X,Z,9),t:at(X,Z,1),u:at(Z,X,2),k:null});paintPlant(E,E.items.length-1);}
    else E.put("nature",kind,x,y-.03,z,{yaw:t*6.28,s:kind==="log-long"?.55+.3*u:.7+.3*u,tilt:slope(x,z,1)});if(i%30===29)yield;}
  for(const m of list){taken.set(m,E);hideOld(m);}ST.adopted+=o.count;}
// 바위와 관목이 섞여 계속 다시 채워지는 메시(등산로, 구역 맞춤): 보이는 것만 거울처럼 따라간다
class Mirror{constructor(o,fn){this.o=o;this.fn=fn;this.v=-1;this.c=-1;this.map=new Map();hideOld(o);}
  stale(){return this.o.instanceMatrix.version!==this.v||this.o.count!==this.c||this.s!==season;}
  *sync(){const o=this.o,M=o.instanceMatrix;if(this.ended||!this.stale())return;this.v=M.version;this.c=o.count;const fresh=this.s!==season;this.s=season;const a=M.array,C=o.instanceColor?.array,tiles=new Map(),todo=[];o.updateWorldMatrix(true,false);
    for(let i=0;i<o.count;i++){const j=i*16;if(!a[j]&&!a[j+2]&&!a[j+5])continue;const k=hk(Math.floor(a[j+12]/64),Math.floor(a[j+14]/64));let t=tiles.get(k);if(!t)tiles.set(k,t={h:0,l:[]});t.h=(t.h+h32(Math.round(a[j+12]*8),Math.round(a[j+14]*8),C?Math.round(C[i*3]*15)*16+Math.round(C[i*3+1]*15):0))>>>0;t.l.push(i);}
    let count=0;
    for(const [k,t] of tiles){
      const old=this.map.get(k);if(old&&!fresh&&old.h===t.h&&old.n===t.l.length)continue;
      todo.push([k,t]);count+=t.l.length;
    }
    // The source can refill between work slices. Capture changed instances in one
    // block, then apply the saved parent transform in the existing 25-item slices.
    const stride=C?19:16,ArrayType=a instanceof Float32Array&&(!C||C instanceof Float32Array)?Float32Array:Float64Array;
    const data=count&&new ArrayType(count*stride),world=count&&o.matrixWorld.clone();
    let at=0;
    for(const [,t] of todo)for(const i of t.l){
      for(let j=i*16;j<i*16+16;j++)data[at++]=a[j];
      if(C){const j=i*3;data[at++]=C[j];data[at++]=C[j+1];data[at++]=C[j+2];}
    }
    yield;for(const [k,old] of this.map)if(!tiles.has(k)){old.E.remove();this.map.delete(k);yield;}
    at=0;
    for(const [k,t] of todo){
      // The source mesh can leave the scene while this job is queued or paused.
      if(this.ended)return;
      const E=this.pending=new Group("mirror");let n=0;
      try{
        while(n<t.l.length){
          _m.fromArray(data,at).premultiply(world).decompose(_p,_q,_s);_e.setFromQuaternion(_q,"YXZ");
          if(C)_c.fromArray(data,at+16);else _c.setRGB(1,1,1);
          this.fn(E,_p,_s,_e.y,_c);at+=stride;
          if(++n%25===0){yield;if(this.ended)return;}
        }
        this.map.get(k)?.E.remove();this.map.set(k,{h:t.h,n:t.l.length,E});this.pending=null;
      }finally{this.cancelTile();}
      E.show(this.vis!==false);yield;
    }
  }
  cancelTile(){this.pending?.remove();this.pending=null;}
  show(v){this.vis=v;for(const t of this.map.values())t.E.show(v);}
  end(){this.ended=true;this.cancelTile();for(const t of this.map.values())t.E.remove();this.map.clear();}
}
// 구역 맞춤(zone-match.js)의 관목은 종 이름 없이 계절 색만 있어, 그 색표에서 가장 가까운 종을 고른다
const ZM=[["forsythia","#f2d23a","#5d8a3e","#8a8a3c","#7a6a52"],["azalea","#d8458f","#4b7238","#9a4a35","#5a4a3c"],["boxwood","#4e7a3a","#3f6a31","#476e36","#3e6232"],["euonymus","#5f8f42","#4a7a37","#7a7a3a","#4f6a3c"]].map(q=>[q[0],q.slice(1).map(h=>new T.Color(h))]);
const zmKind=c=>{let b="azalea",m=1e9;for(const [k,l] of ZM){const q=l[season],d=(q.r-c.r)**2+(q.g-c.g)**2+(q.b-c.b)**2;if(d<m){m=d;b=k;}}return b;};
const MIRROR={
  "trails-rocks":(E,p,s,yaw,c)=>{if(c.g>c.r*1.12)E.bush("wild",p.x,gy(p.x,p.z)-.05,p.z,{w:1.2*s.x,h:.75*s.y,yaw,far:Q.shrub*.7});else E.rock(p.x,p.y+.10*s.y-s.x*.10,p.z,1.2*s.x,{kind:"forest",yaw,tilt:slope(p.x,p.z,.5)});},
  "zm-rock":(E,p,s,yaw)=>E.rock(p.x,p.y-s.y*.42,p.z,s.x,{kind:"stream",yaw}),
  "zm-shrub":(E,p,s,yaw,c)=>E.bush(zmKind(c),p.x,p.y-s.y*.46,p.z,{w:s.x,h:s.y*.96,d:s.z,yaw,level:1})};
const mirrors=new Map();
function streamStones(o){const E=new Group("mountain-streams");return (function*(){for(const [i,q] of (o.userData.stones||[]).entries()){const [x,y,z]=q.p,size=q.r*2.7;E.rock(x,y-size*.10,z,size,{kind:"stream",yaw:q.y,far:Math.max(60,size*200)});
    if(i%3===0)E.put("nature",size>.7?"cobbles":"pebbles",x+(at(x,z,8)-.5)*1.3,gy(x,z)+.03,z+(at(z,x,8)-.5)*1.3,{yaw:q.y*2,s:.8+.5*at(x,z,9),far:52*FK});if(i%19===7&&size<.7)E.put("nature","gravel-heap",x,gy(x,z)-.03,z,{yaw:q.y*3,s:[1.1+.5*at(x,z,10),.34,.8+.3*at(z,x,10)],age:.5,far:75*FK});/* 물이 밀어 놓은 납작한 자갈 둔덕 */if(i%40===39)yield;}taken.set(o,E);hideOld(o);})();}
// 식물원 화단: 꽃 색이 정해진 포기와 초록 포기
function* garden(o){const E=new Group("garden");o.updateWorldMatrix(true,false);for(let i=0;i<o.count;i++){o.getMatrixAt(i,_m);_m.decompose(_p,_q,_s);if(_s.x<.02)continue;o.getColorAt(i,_c);const x=_p.x,z=_p.z,y=_p.y+.02,t=at(x,z,1),u=at(z,x,2),w=1.25*_s.x,h=.8*_s.y;
    if(_c.g>=_c.r*.98&&_c.g>_c.b*1.05){if(t<.34)E.bush("azalea",x,y,z,{w,h,t:.9});else if(t<.5)E.bush("boxwood",x,y,z,{w:w*.75,h:h*.8});else if(t<.7){E.items.push({f:1,fam:"fern",x,y,z,s:.9+.5*u,t,u,k:null});paintPlant(E,E.items.length-1);}else for(let j=0;j<3;j++){const X=x+(at(x,z,j+3)-.5)*w*.8,Z=z+(at(z,x,j+3)-.5)*w*.8;E.items.push({f:1,fam:"liriope",x:X,y:gy(X,Z)-.01,z:Z,s:.8+.4*u,t,u,k:null});paintPlant(E,E.items.length-1);}}
    else{const hex="#"+_c.getHexString(),pink=_c.r>_c.g*1.6&&_c.b>_c.g*1.1;if(pink&&t<.6&&w>1)E.items.push({f:1,fam:"azalea-bloom",x,y,z,s:w/1.2,t,u,hex,k:null});else{const n=w>1.2?5:4;for(let j=0;j<n;j++){const a=j*2.4+t*6,d=w*.30*Math.sqrt(j/n+.05),X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;E.items.push({f:1,fam:t<.5?"flower-wide":"flower-mum",x:X,y:gy(X,Z)-.01,z:Z,s:.95+.5*at(X,Z,4),t,u:at(X,Z,5),hex,k:null});paintPlant(E,E.items.length-1);}continue;}paintPlant(E,E.items.length-1);}
    if(i%20===19)yield;}
  taken.set(o,E);hideOld(o);ST.adopted+=E.items.length;}
// 꽃, 고사리, 맥문동 한 포기: 겨울에는 꽃 대신 마른 포기나 낮은 회양목
function paintPlant(E,i){const p=E.items[i],s=season;let id=p.fam,c;const o={yaw:p.t*6.283+p.u*3,s:p.s,far:p.far?p.far*FK:undefined};
  if(p.fam==="fern")c=tint(pick(FERN[s],p.t),.88+.24*p.u);else if(p.fam==="liriope"){id=s===1&&p.u<.7?"liriope-bloom":"liriope";c=tint(["#58773a","#48692f","#4c6a32","#58683a"][s],.9+.2*p.u);}
  else if(p.fam==="azalea-bloom"){if(s)({id,c}=look("azalea",s,p.t,p.u));else c=tint(p.hex,.95,0,.62);}
  else if(p.fam==="wist"){
    // Keep a spring slot for reuse, but never submit dormant flowers.
    if(p.k!=null)E.g.hide(p.k,!!s);
    if(s)return;
    id="azalea-bloom";c=tint(p.hex,.86+.24*p.u,0,.62);o.q=[Math.cos(p.t*3.14),0,Math.sin(p.t*3.14),0];
  }
  else if(p.fam==="roof"){id=s===3?"shrub-bare":"kudzu";c=s===3?tint("#74665a",.9):tint(["#7f9f4c","#4f7a36","#a58f3c"][s],.9+.2*p.u);}
  else if(p.fam==="meadow"||p.fam==="clover"||p.fam==="dandelion"||p.fam==="violet"){const wild=p.fam==="dandelion"||p.fam==="violet";if(s===3&&p.fam!=="meadow")id=p.t<.5?"turf-a":"turf-b";else if(wild&&s)id="weed";
    if(p.fam==="violet"&&!s){id="flower-wide";o.s=p.s*.55;c=tint("#8467c0",.9+.2*p.u,0,.62);}else c=tint(p.fam==="clover"&&s<3?["#6d8c40","#55803a","#75803e"][s]:pick(GREENS[s],p.t),.9+.2*p.u);}
  else if(s===3){id="boxwood-low";o.s=p.s*.44;c=tint(SP.boxwood.c[3][0],.9+.2*p.u);}else c=tint(p.hex,.9+.2*p.u,0,.62);
  o.c=c;if(p.k==null)p.k=E.g.put(id,p.x,p.y,p.z,o);else E.g.set(p.k,p.x,p.y,p.z,o,id);}

/* 화단(flowerbeds.js): 포기 자리 목록 [x,y,z,크기,띠,화단 번호,종류] 과 계절 색 묶음. 돌려준 묶음은 계절마다 다시 부르면 바꿔 심는다 */
let bedsG=null;
API.beds=(plant,P,s)=>{if(!API.live)return false;const old=bedsG,E=bedsG=new Group("beds"),step=LOW?3:2,win=s==="winter";E.fixed=1;
  add((function*(){for(let i=0;i<plant.length;i++){if(bedsG!==E)return;const [x,y,z,sc,band,id]=plant[i],t=at(x,z,1),u=at(z,x,2);
      if(band<0){if(i%step)continue;if(t<.55)E.g.put("liriope",x,y+.01,z,{yaw:t*6,s:.62*sc,c:tint(win?"#58683a":"#4f7034",.9+.2*u),far:110*FK});else E.g.put("boxwood-low",x,y,z,{yaw:t*6,s:.5*sc,c:tint(SP.boxwood.c[season][0],.9+.2*u),far:140*FK});}
      else if(win||!P.fl.length){if(i%(step+1)===0)E.g.put("boxwood-low",x,y,z,{yaw:t*6,s:.58*sc,c:tint(SP.boxwood.c[3][0],.88+.24*u),far:140*FK});}
      else if(i%step===0){const f=P.fl[(band+id)%P.fl.length],hex=u<.72?f[0]:f[1+Math.floor((u-.72)/.28*(f.length-1))]||f[0];E.g.put((band+id)%2?"flower-mum":"flower-wide",x,y,z,{yaw:t*6.28,s:(.88+.3*t)*sc,c:tint(hex,.92+.16*t,0,.62),far:130*FK});}
      if(i%60===59)yield;}
    old?.remove();})(),0,"beds");return true;};

/* 구역 소품의 꽃(zone-assets.js): [종류,x,y,z,yaw,번호] 목록을 받아 철쭉, 개나리, 네모와 둥근 화단, 등나무 지붕을 잎과 꽃이 있는 부품으로 심고 done() 을 부른다(그때 옛 덩어리를 뺀다) */
const BEDHEX=["#cf4a38","#e7bf3d","#8d5fb0","#f0ece4","#e685a4","#e98350"],WIST=["#8f74c8","#a48bd6","#7f63bb"];
API.flora=(list,done)=>{if(!API.live)return false;const E=new Group("zone-flora"),push=p=>{E.items.push(p);paintPlant(E,E.items.length-1);};
  add((function*(){let n=0;for(const [k,x,y,z,yaw,v] of list){const c=Math.cos(yaw),q=Math.sin(yaw),to=(a,b)=>[x+a*c+b*q,z-a*q+b*c],r=dice(Math.round(x*8),Math.round(z*8),77);
      if(k==="azalea")for(let i=0,m=3+v%2;i<m;i++){const [X,Z]=to((r()-.5)*1.3,(r()-.5)),w=.85+.45*r();E.bush("azalea",X,gy(X,Z)-.05,Z,{w,h:w*.72,t:r()});}
      else if(k==="fors")for(let i=0;i<2;i++){const [X,Z]=to((i-.5)*.8,(r()-.5)*.5);E.bush("forsythia",X,gy(X,Z)-.05,Z,{w:1.35,h:1.1+.3*r(),t:r()});}
      else if(k==="bed"||k==="roundBed"){const m=LOW?10:18,rd=k==="roundBed";for(let i=0;i<m;i++){const a=i*2.4,d=.88*Math.sqrt((i+.5)/m),[X,Z]=rd?to(Math.cos(a)*d,Math.sin(a)*d):to(-1.25+2.5*(i+.5)/m,((i%3)-1)*.27+(r()-.5)*.1);
          push({f:1,fam:i%4===3?"liriope":i%2?"flower-mum":"flower-wide",x:X,y:y+.30,z:Z,s:(i%4===3?.5:.95)+.25*r(),t:r(),u:r(),hex:BEDHEX[(i*5+v)%BEDHEX.length],k:null});}}
      else if(k==="wist"){for(let i=0;i<3;i++){const [X,Z]=to((i-1)*1.35,(r()-.5)*.3);push({f:1,fam:"roof",x:X,y:y+2.72,z:Z,s:[.72,.30,.86],t:r(),u:r(),far:220,k:null});}
        for(let i=0,m=LOW?16:40;i<m;i++){const [X,Z]=to(-1.95+3.9*r(),-1.25+2.5*r()),h=.50+.38*r();push({f:1,fam:"wist",x:X,y:y+2.66,z:Z,s:[.15,h,.15],t:r(),u:r(),hex:WIST[i%3],far:120,k:null});}}
      if(++n%6===0)yield;}
    done?.();})(),0,"flora");return true;};

/* 옹벽(campus-dressing.js wall): 낮은 쪽 발치의 잡초와 담쟁이. r 점, N 법선, lo hi 두 옆 땅, top 윗선, w 반 두께 */
API.wallLine=(E,r,N,top,w,side,more=0)=>{if(!API.live||!E)return;const n=r.length;for(let i=1;i<n;i++){const a=r[i-1],b=r[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,nx=N[i][0],nz=N[i][1],s=side||(gy(mx+nx*.7,mz+nz*.7)<=gy(mx-nx*.7,mz-nz*.7)?1:-1),fx=mx+nx*s*w,fz=mz+nz*s*w,y=gy(mx+nx*s*(w+.3),mz+nz*s*(w+.3)),t=at(mx,mz,1),u=at(mz,mx,2),yaw=Math.atan2(nx*s,nz*s),H=(top[i]+top[i-1])/2-y;
    if(t<.42&&!side)E.items.push({wl:1,fam:"foot-weed",x:fx,y:y-.02,z:fz,yaw,s:[.9+.5*u,.7+.6*t,.9],t,u,k:null})&&paintWall(E,E.items.length-1);
    const cv=vn(mx/8,mz/8,31)*.72+vn(mx/2.7,mz/2.7,32)*.28+more;if(H<.7||cv<.50)continue;// 덮인 정도: 넓은 얼룩과 잔 얼룩
    const climb=Math.min(H+.12,H*((cv-.50)*5.2+.22)+.35*u),dy=LOW?.85:.64,cols=Math.max(1,Math.round(L/(LOW?1.1:.82)));
    for(let j=0;j<cols;j++){const f=(j+.5)/cols;for(let q=0;q*dy<climb;q++){const r=dice(Math.round((mx+j)*9),Math.round(mz*9),q+33),v=q*dy/climb;if(v>.45&&r()<(v-.35)*.75)continue;const k=1.02+.42*r(),x=a[0]+(b[0]-a[0])*f+(r()-.5)*.5*(b[0]-a[0])/cols,z=a[1]+(b[1]-a[1])*f+(r()-.5)*.5*(b[1]-a[1])/cols,o=w+.006+.011*((q*2+j)%3);
      E.items.push({wl:1,fam:"ivy",x:x+nx*s*o,y:Math.min(y+q*dy-.10+(r()-.5)*.24,y+Math.max(0,H-.92*k)),z:z+nz*s*o,yaw,roll:(r()-.5)*.62,s:[k,k*(.86+.2*r()),1],t:r(),u:r(),k:null});paintWall(E,E.items.length-1);}}}};
function paintWall(E,i){const p=E.items[i],s=season;let id=p.fam,c;if(id==="ivy"){if(s===3)id="ivy-bare";c=tint(pick([["#6f9140","#7d9c48"],["#47702f","#517935"],["#a8322c","#b9502f","#8f3a34"],["#6b5c50"]][s],p.t),.9+.2*p.u);}else c=tint(pick(GREENS[s],p.t),.95);
  const o={yaw:p.yaw,q:p.roll?qm([0,Math.sin(p.yaw/2),0,Math.cos(p.yaw/2)],[0,0,Math.sin(p.roll/2),Math.cos(p.roll/2)]):undefined,s:p.s,c,wall:id!=="foot-weed",far:(id==="foot-weed"?52:170)*FK};if(p.k==null)p.k=E.g.put(id,p.x,p.y,p.z,o);else E.g.set(p.k,p.x,p.y,p.z,o,id);}
// 담쟁이가 덮였다고 거리뷰에 적힌 건물: 41동 북쪽 면, 29동과 53동(어느 면인지 적혀 있지 않아 몇 면의 모서리 둘레만. 추정)
function* vines(){const E=new Group("vines");for(const [d,north] of [["41",1],["29",0],["53",0]]){const b=G.BYDONG?.get(d);if(!b||b.collapsed)continue;const P=b.p;let k=0;
  for(let i=0,j=P.length-1;i<P.length;j=i++){const A=P[j],B=P[i],L=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L<6)continue;let nx=(B[1]-A[1])/L,nz=-(B[0]-A[0])/L;if(pip((A[0]+B[0])/2+nx*.3,(A[1]+B[1])/2+nz*.3,P)){nx=-nx;nz=-nz;}if(north?nz>-.9:k++%3!==1)continue;
    const len=north?L:Math.min(L,9),n=Math.max(2,Math.round(len/1.5)),r=[],N=[],top=[];for(let q=0;q<=n;q++){const f=q/n*len/L,x=A[0]+(B[0]-A[0])*f,z=A[1]+(B[1]-A[1])*f;if(doorNear(b,x,z)){if(r.length>1)API.wallLine(E,r.splice(0),N.splice(0),top.splice(0),.01,1,north?.24:.14);r.length=N.length=top.length=0;continue;}r.push([x,z]);N.push([nx,nz]);top.push(gy(x+nx*.5,z+nz*.5)+(north?5.4:4.4*(1-.55*q/n)));}
    if(r.length>1)API.wallLine(E,r,N,top,.01,1,north?.24:.14);yield;}}}
/* 화단 가장자리 맥문동 줄: 다각형 안쪽 0.28m */
API.edging=(E,P,ok,runs)=>{if(!API.live||!E)return;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[j],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1.5)continue;const ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;let nx=-uz,nz=ux;
    const inside=pip((a[0]+b[0])/2+nx*.3,(a[1]+b[1])/2+nz*.3,P);
    if(!inside){nx=-nx;nz=-nz;}
    // Only uncut edges with the same origin, direction and planting side
    // can share a prefix. Resume at the first sample past the earlier edge.
    const key=runs&&a+":"+ux+","+uz+":"+inside;
    let s=runs?.get(key)??.2;
    for(;s<L-.1;s+=LOW?.62:.40){const x=a[0]+ux*s+nx*.28,z=a[1]+uz*s+nz*.28;if(!ok(x,z))continue;const t=at(x,z,1),u=at(z,x,2);E.items.push({f:1,fam:"liriope",x:x+(t-.5)*.08,y:gy(x,z)-.015,z:z+(u-.5)*.08,s:.78+.36*u,t,u,far:95,k:null});paintPlant(E,E.items.length-1);}
    runs?.set(key,s);
  }
};

/* 비탈진 관목 화단의 조경석: 납작한 자연석을 반쯤 묻어 줄지어 쌓은 듯 놓는다. 앞면이 비탈 아래를 본다 */
API.stones=(E,P,ok,seen)=>{if(!API.live||!E)return 0;const q=box(P);let n=0;for(let a=Math.ceil(q[0]/1.9);a*1.9<=q[2];a++)for(let b=Math.ceil(q[1]/1.9);b*1.9<=q[3];b++){const r=dice(a,b,61),x=(a+(r()-.5)*.7)*1.9,z=(b+(r()-.5)*.7)*1.9;if(r()>.46||!pip(x,z,P)||!ok(x,z))continue;
    const gx=(gy(x+.7,z)-gy(x-.7,z))/1.4,gz=(gy(x,z+.7)-gy(x,z-.7))/1.4,st=Math.hypot(gx,gz);if(st<.22)continue;const t=r(),s=.62+.62*r();
    // A grid cell always picks the same rock. Reserve only a viable site.
    if(seen){const cell=a*65536+b;if(seen.has(cell))continue;seen.add(cell);}
    E.put("nature",t<.36?"land-a":t<.7?"land-b":"land-c",x,gy(x,z)-.09*s,z,{yaw:Math.atan2(-gx,-gz)+(r()-.5)*.5,s:[s*1.1,s*(.8+.5*r()),s],tilt:slope(x,z,.35),age:.3+.5*r(),far:190*FK});n++;}
  return n;};

function repaint(E,i){const p=E.items[i];if(p.f)paintPlant(E,i);else if(p.wl)paintWall(E,i);else E.paint(i);}
API.adopt=o=>{if(!API.live||taken.has(o)||o.userData.kitNature)return;add(adoptShrubs(o));};

/* ───────── 장면 훑기와 되풀이 ───────── */
const SOAKED=new Set();
function* sweep(){const st=G.scene.children.slice(),veg={};let n=0;
  while(st.length){const o=st.pop();if(++n%300===0)yield;if(o.userData.kit||o===G.P?.obj)continue;for(const c of o.children)st.push(c);if(!o.isInstancedMesh||taken.has(o)||mirrors.has(o)||o.userData.kitNature)continue;const w=o.geometry?.userData.wood;if(w&&!w.shrub){o.updateWorldMatrix(true,false);yield* trunks(o);continue;}
    if(o.name==="garden-plants"){if(o.count)yield* garden(o);continue;}
    if(o.name==="garden-rocks"){const E=new Group("garden-rocks");for(const [i,q] of o.userData.rocks.entries()){E.rock(q.x,q.y-q.s*.12,q.z,q.s*1.12,{kind:"forest",flat:.85});if(i%50===49)yield;}taken.set(o,E);hideOld(o);continue;}
    if(o.name==="mountain-stream-stones"){yield* streamStones(o);continue;}
    if(o.name==="trails-rocks"&&o.parent?.name==="trails"&&!SOAKED.has(o.parent)){SOAKED.add(o.parent);for(const q of o.parent.children)if(/^trails-(soil|water)$/.test(q.name)&&q.geometry?.attributes.position)yield* soak(q);}
    if(MIRROR[o.name]){mirrors.set(o,new Mirror(o,MIRROR[o.name]));continue;}
    if(/^veg-/.test(o.name)&&KENNEY[o.name.slice(4)]){(veg[o.name.slice(4)]??=[]).push(o);continue;}
    if(w?.shrub&&w.kind!=="pinepad"&&!/^(beds-|dress-)/.test(o.name)&&o.count&&!o.userData.streetLod)yield* adoptShrubs(o);}
  for(const k in veg)yield* adoptKenney(k,veg[k]);}
function* paintGroup(E){
  try{
    while(E.paintFrom<E.items.length){
      if(!groups.has(E))return;
      repaint(E,E.paintFrom++);
      if(E.paintFrom%80===0)yield;
    }
  }finally{E.paintFrom=-1;}
}
function repaintAll(){
  for(const E of groups){
    if(E.fixed||E.name==="big"||E.name==="small"||E.name==="mirror"||!E.items.length)continue;
    // Each slice reads the current season and tier. Revisit the painted prefix
    // on a change and let the queued job cover the untouched tail just once.
    const idle=E.paintFrom<0;
    E.paintFrom=0;
    if(idle)add(paintGroup(E),0,"season");
  }
}
// 놀다가 그래픽 품질이 바뀌면 촘촘한 정도와 보이는 거리를 다시 맞춘다
addEventListener("gwanak:gfx",()=>{if(!API.live||!tune())return;for(const L of layers){L.old=1;for(const C of L.C.values())C.old=1;}repaintAll();});
let sweeping=false,nextSweep=0,sweeps=0,frame=0;
function tick(){if(document.hidden)return;try{
    const s=seasonNow(),v=window.FieldLink?.view?.eye,p=G.camera.position,x=v?v[0]:p.x,z=v?v[2]:p.z,now=performance.now();
    if(s!==season){const first=season<0;season=s;ST.seasons++;if(!first)repaintAll();}
    for(const L of layers)stream(L,x,z);
    if(++frame%2===0)for(const [o,M] of mirrors){if(!o.parent){M.end();mirrors.delete(o);continue;}const vis=shown(o);if(M.vis!==vis)M.show(vis);if(vis&&M.stale())add(M.sync(),0,"mirror");}
    if(frame%5===0)for(const [o,E] of taken){if(!o.parent&&!o.isScene){E.remove();taken.delete(o);continue;}if(o.layers.mask)o.layers.mask=0;/* 셰이더를 미리 만들던 render.js 가 되켠 것 */E.show(shown(o));}
    if(!sweeping&&now>nextSweep){sweeping=true;add((function*(){try{yield* sweep();}finally{sweeping=false;nextSweep=performance.now()+(++sweeps<10?4000:20000);}})(),0,"sweep");}
  }catch(e){fail(e);}}
API.stats=()=>{const k=Kit.stats?.()||{};
  let mirrored=0;for(const m of mirrors.values())for(const t of m.map.values())mirrored+=t.n;
  return Object.assign({mirrored,live:API.live,low:LOW,season,groups:groups.size,items:[...groups].reduce((a,g)=>a+g.g.n+g.n.n,0),jobs:left(),layers:layers.map(L=>[L.name,L.C.size]),mirrors:[...mirrors].map(([o,M])=>[o.name,o.count,M.map.size,M.vis]),trunks:TRUNK.size,green:k.families?.green,nature:k.families?.nature},ST);};
API.zone=zone;API.refresh=()=>{for(const L of layers)L.x=1e9;};
async function start(){const [a,b]=await Promise.all([Kit.load("green"),Kit.load("nature")]);if(!a||!b){API.off=true;R.takeKerbs?.("nature");settle(false);return;}
  tune();season=seasonNow();API.live=true;settle(true);add((function*(){yield* ground();setInterval(tick,300);tick();yield* vines();})(),0,"ground");}
(function wait(n){const g=window.__g,r=window.Roads;if(g&&g.scene&&g.B&&g.renderer&&r&&(r.ready||r.off)){G=g;R=r;if(r.off||!r.blocked||!r.groundHeight){API.off=true;settle(false);return;}start().catch(e=>{fail(e);API.off=true;R.takeKerbs?.("nature");settle(false);});}else if(n<900)setTimeout(()=>wait(n+1),300);else{API.off=true;settle(false);}})(0);
})();
