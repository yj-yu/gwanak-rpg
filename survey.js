/* survey.js: 로드뷰 답사 자료 읽기 (2026-12-26). window.Survey
   survey-data.js(tools/dressing_build.py 가 dressing/src 의 cut 과 walks 를 모아 구움)를 칸으로 나눠 둔다.
   규칙이나 옛 모듈이 세운 울타리, 난간, 담, 생울타리, 관목, 나무, 바위, 길가 물건 가운데 실물에 없는 자리를 알려 준다.
   Survey.cut(종류,x,z) 빼야 하는 자리인가. 종류: fence rail wall hedge shrub tree stone prop (답사 자료가 직접 놓은 것은 부르는 쪽에서 묻지 않는다)
   Survey.drain(x,z) 턱 앞 격자 덮개 측구의 폭 m(없으면 0), Survey.open(x,z) 분리대가 끊긴 자리인가
   Survey.finish(길 번호,x,z) 찻길 바닥 [종류 1 red 2 block 3 band 4 sett, 쪽 0 온 폭 1 왼쪽 2 오른쪽] (없으면 undefined), Survey.tables 고원식 횡단보도, Survey.humps 과속방지턱
   Survey.mark(길 번호,x,z) 가운데 선과 양쪽 가장자리 선의 종류, Survey.bays 길가 평행 주차 칸, Survey.lines 따로 긋는 선(이름은 dressing_build.py 의 MKC, MKS, LC 순서)
   Survey.pave(x,z) 보도 포장 종류 번호(0 이면 원래대로, 1 mix 2 redbrick 3 grey 4 light 5 granite 6 asphalt 7 concrete 8 deck 9 soil 10 gravel 11 block 12 band 13 sett 14 dot), Survey.walks 포장 줄, Survey.lamps 답사로 놓은 등(streetscape.js 가 밤 불빛을 켠다). ?survey=0 끄기. 점검 tests/survey-unit.cjs */
(function(root){
"use strict";
const D=root.SurveyData,off=!D||/[?&]survey=0/.test(root.location?.search||""),C=16;
const API=root.Survey={off,mask:0,kinds:D?.k||[],paves:D?.t||[],walks:[],lamps:[],cut:()=>false,pave:()=>0,drain:()=>0,open:()=>false,lot:()=>false,skips:[],road:()=>undefined,finish:()=>undefined,ends:()=>[],tables:[],humps:[],marked:()=>false,mark:()=>undefined,bays:[],lines:[],bare:()=>false,apply(){},hidden:()=>false};
if(off)return;
const line=f=>{const o=[];let x=0,z=0;for(let i=0;i<f.length;i+=2){x+=f[i];z+=f[i+1];o.push([x/10,z/10]);}return o;};
const key=(i,j)=>i*8192+j,BIT=Object.fromEntries(D.k.map((k,i)=>[k,1<<i]));
function grid(list){
  let n=0;
  for(const row of list)n+=Math.max(0,Math.ceil(row[2].length/2)-1);
  const H=new Map(),S=new Float64Array(n*7),refs=[];
  let p=0;
  // Prepend in reverse order so ties still prefer the first surveyed segment.
  for(let i=list.length-1;i>=0;i--){
    const [v,w,f]=list[i],r=w/20,start=p;
    let sx=f[0],sz=f[1];
    // Decode each start in the final buffer. Keep the last endpoint for the reverse pass.
    for(let k=2;k<f.length;k+=2){
      S[p+1]=sx/10;S[p+2]=sz/10;
      sx+=f[k];sz+=f[k+1];p+=7;
    }
    let bx=sx/10,bz=sz/10;
    for(let j=p-7;j>=start;j-=7){
      const ax=S[j+1],az=S[j+2],dx=bx-ax,dz=bz-az;
      S[j]=v;S[j+3]=dx;S[j+4]=dz;S[j+5]=r*r;S[j+6]=dx*dx+dz*dz||1e-9;
      const x1=Math.floor((Math.max(ax,bx)+r)/C),z1=Math.floor((Math.max(az,bz)+r)/C);
      for(let x=Math.floor((Math.min(ax,bx)-r)/C);x<=x1;x++)for(let z=Math.floor((Math.min(az,bz)-r)/C);z<=z1;z++){
        const q=key(x,z),l=H.get(q);
        refs.push(j,l||0);H.set(q,refs.length);
      }
      bx=ax;bz=az;
    }
  }
  const Index=Math.max(S.length,refs.length)>65535?Uint32Array:Uint16Array;
  return {size:H.size,H,S,refs:new Index(refs)};
}
function hit(g,x,z,mask=0,exclude=0){
  const l=g.H.get(key(Math.floor(x/C),Math.floor(z/C)));if(!l)return 0;
  const S=g.S;let best=0,bd=1;
  // Each nonzero offset ends a pair [segment offset, next pair end].
  for(let i=l;i;i=g.refs[i-1]){
    const p=g.refs[i-2],v=S[p];if(mask&&(!(v&mask)||(v&exclude)))continue;
    const dx=x-S[p+1],dz=z-S[p+2],u=S[p+3],w=S[p+4];
    const t=Math.max(0,Math.min(1,(dx*u+dz*w)/S[p+6])),d=((dx-u*t)**2+(dz-w*t)**2)/S[p+5];
    if(d<bd){bd=d;best=v;}
  }
  return best;
}
const CUT=grid(D.cut),WALK=grid(D.walks.map(([t,w,f])=>[t+1,w,f]));for(const c of D.cut)API.mask|=c[0];
const ROAD=new Map((D.roads||[]).filter(q=>q[1]).map(([r,half,left,right,lanes,parking])=>[r,{half:half/10,left:left<0?undefined:left/10,right:right<0?undefined:right/10,lanes:lanes||0,parking:(parking||0)/10}]));
API.road=r=>ROAD.get(r);// 길 번호(campus.json 의 r 순서)의 잰 폭
// 찻길 바닥: 길 전체이거나 가운데 선 토막(9번째 값). 토막은 그 선 위의 점에서만 맞다
const FIN=new Map();for(const q of D.roads||[])if(q[6]){if(!FIN.has(q[0]))FIN.set(q[0],[]);FIN.get(q[0]).push({v:[q[6],q[7]||0],p:q[8]&&line(q[8]),g:q[8]&&grid([[1,8,q[8]]])});}
API.finish=(r,x,z)=>FIN.get(r)?.find(f=>!f.g||hit(f.g,x,z))?.v;
// 노면 선: 길 번호와 자리마다 [가운데, 왼쪽 가장자리, 오른쪽 가장자리, 차로 수](0 원래대로), 길가 평행 주차 칸, 따로 긋는 선. roads.js 가 그린다
const span=f=>f&&grid([[1,8,f]]),within=(g,x,z)=>!g||hit(g,x,z)>0,MARK=new Map();
for(const [r,c,l,q,f,n] of D.marks||[]){if(!MARK.has(r))MARK.set(r,[]);MARK.get(r).push({v:[c,l,q,n||0],g:span(f)});}
API.marked=r=>MARK.has(r);API.mark=(r,x,z)=>MARK.get(r)?.find(m=>within(m.g,x,z))?.v;
const BARE=(D.bare||[]).map(([r,side,f])=>({r,right:side===2,g:span(f)}));API.bare=(r,right,x,z)=>BARE.some(b=>b.r===r&&b.right===right&&within(b.g,x,z));// 그 쪽 보도가 그 구간만 없는가
API.bays=(D.bays||[]).map(([r,side,w,len,c,f])=>{const g=span(f);return {r,right:side===2,w:w/10,len:len/10,c,on:(x,z)=>within(g,x,z)};});API.lines=(D.lines||[]).map(([c,w,dash,gap,f])=>({c,w:w/100,dash:dash/10,gap:gap/10,p:line(f)}));
API.ends=r=>(FIN.get(r)||[]).flatMap(f=>f.p?[f.p[0],f.p[f.p.length-1]]:[]);// 바닥이 바뀌는 자리(그 점에서 길을 끊어 그린다)
API.tables=(D.tables||[]).map(([x,z,w,red,ramp])=>({p:[x/10,z/10],w:w/10,red:!!red,ramp:(ramp||0)/10}));API.humps=(D.humps||[]).map(([x,z,striped,w])=>({p:[x/10,z/10],striped:!!striped,w:(w||0)/10}));
// 중심선이 실제 포장과 어긋난 길: 그리는 선만 옮긴다(갈림길 점은 그대로라 길찾기는 원래 선을 쓴다). index.html 이 지도를 읽은 바로 뒤 한 번 부른다
const HIDE=new Set(D.hide||[]);API.hidden=r=>HIDE.has(r);// 답사로 폭을 잰 길의 보도와 같은 것을 따로 그린 보행로(지도에 둘로 적힌 것): 그리지 않는다
const GAP=grid(D.gaps||[]);API.open=(x,z)=>GAP.size>0&&hit(GAP,x,z)>0;// 분리대가 끊긴 자리
const DRAIN=grid(D.drains||[]);API.drain=(x,z)=>DRAIN.size?hit(DRAIN,x,z)/10:0;// 턱 앞 격자 덮개 측구의 폭(m), 없으면 0
// 답사한 아스팔트 마당: 길과 한 면이라 턱을 두지 않는다
const LOT=(D.lots||[]).map(f=>{const p=line(f);return {p,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))};});
API.lot=(x,z)=>LOT.some(({p,x0,x1,z0,z1})=>{if(x<x0||x>x1||z<z0||z>z1)return false;let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;});
API.skips=D.skip||[];// 일부만 보도와 겹치는 보행로: [길 번호, 그리지 않을 토막 번호들]
API.apply=map=>{for(const [r,w] of D.ways||[])if(map.r[r])map.r[r].width=w;// 잰 보행로와 계단 폭
  for(const i of D.gone||[])if(map.b[i])map.b[i].p=[];// 지도에는 있지만 실물에 없는 건물: 외곽선을 비워 세우지 않는다(번호는 그대로)
  for(const [r,f] of D.paths||[]){const q=map.r[r];if(q)q[/^(footway|path|pedestrian|steps|cycleway|track)$/.test(q.t)?"p":"displayPath"]=line(f);}};// 보행로는 걷는 길까지 옮긴다(양 끝은 원래 점)
API.cut=(k,x,z,not=0)=>{const b=typeof k==="number"?k:BIT[k]||0;return (API.mask&b)!==0&&hit(CUT,x,z,b,not)!==0;};// not: 이 종류까지 같이 빼는 줄(담 자리)은 세지 않는다
for(let i=0,L=D.lamps||[];i<L.length;i+=3)API.lamps.push([L[i]/10,L[i+1]/10,L[i+2]/10]);// 답사로 놓은 등의 머리 [x,z,높이]
API.pave=(x,z)=>WALK.size?hit(WALK,x,z):0;API.walks=D.walks.map(([t,w,f])=>({t,w:w/10,p:line(f)}));
})(typeof window==="undefined"?globalThis:window);
