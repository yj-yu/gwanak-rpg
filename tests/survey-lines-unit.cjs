/* 답사한 담, 울타리, 생울타리가 적은 대로 끊김 없이 서는지 본다(브라우저 없음): node tests/survey-lines-unit.cjs   (1분 안팎)
   실제 campus.json, 산 표고, roads.js 를 그대로 돌린 땅과 길(tests/_campus.cjs) 위에 단장 엔진(campus-dressing.js)이 19개 구역을 짓게 하고
   1) 적은 길이의 95% 를 못 세운 줄이 없는지, 2) 끝점이 같은 이웃 담의 이음매가 벌어지지 않는지, 3) 차도나 건물 안에 선 것이 없는지, 4) 적은 자리에서 3m 넘게 밀리지 않았는지 본다.
   못 세운 줄이 나오면: 길을 가로지르면 dressing/src 에서 길 앞뒤로 나눠 적고, 실제로 차도 위에 서 있는 것이면 "stay":1 을 준다 */
"use strict";
const fs=require("fs"),path=require("path"),ROOT=path.resolve(__dirname,".."),ONLY=process.argv[2];let bad=0;const ok=(c,m)=>{console.log((c?"통과 ":"실패 ")+m);if(!c)bad++;};
(async()=>{const t0=Date.now(),w=await require("./_campus.cjs")(),R=w.Roads,G=w.__g,rec=[];console.log(`땅과 길 ${((Date.now()-t0)/1000).toFixed(0)}초, 차도 사슬 ${R.stats.chains}`);
  w.KitRail={wall:(t,h,r,N,lo,top,W,old,o)=>{rec.push({k:"wall",t,r,top,ends:o.ends});return true;},fence:(t,h,r,old,o)=>{rec.push({k:"fence",t,r});return true;},stack:(t,h,r)=>{rec.push({k:"wall",t,r});return true;},steps(){}};
  w._timers.length=0;w._errs.length=0;w._run("campus-dressing.js");const C=w.CampusDressing,sleep=t=>new Promise(k=>setTimeout(k,t));for(let i=0;i<400&&!C.ready;i++)await sleep(25);
  const cam=G.camera.position;for(let k=0;k<6000;k++){const z=C.zones.find(q=>q.state==="wait"||q.state==="load");if(!z)break;cam.set((z.bb[0]+z.bb[2])/2,20,(z.bb[1]+z.bb[3])/2);for(const f of w._timers)f();await sleep(2);}
  const s=C.stats,er=w._errs.filter(e=>!/three\.min\.js/.test(e));ok(C.zones.length>=19&&C.zones.every(z=>z.state==="ready")&&!s.error&&!er.length,`구역 ${C.zones.length}곳을 모두 지음 ${s.error||er[0]||""}`.slice(0,400));
  for(const [k,n] of [["wall","담"],["fence","울타리"],["hedge","생울타리"]]){const L=C.short.filter(q=>q.kind===k);ok(s[k+"Want"]>1000&&s[k+"Got"]>s[k+"Want"]*.98&&!L.length,`${n} 적은 ${Math.round(s[k+"Want"])}m, 세운 ${Math.round(s[k+"Got"])}m, 95% 밑 ${L.length}줄`);
    for(const q of L)console.log(`   ${q.zone} ${k}s[${q.i}] ${q.p} 에서 시작하는 ${q.want}m 줄을 ${q.got}m 만 세움, 까닭 ${JSON.stringify(q.why)}`);}
  // 적은 줄과 세운 줄 견주기
  const line={wall:[],fence:[]};for(const f of fs.readdirSync(path.join(ROOT,"dressing/src")).filter(f=>/^z\d+\.json$/.test(f))){const J=JSON.parse(fs.readFileSync(path.join(ROOT,"dressing/src",f)));for(const k of ["wall","fence"])(J[k+"s"]||[]).forEach((q,i)=>line[k].push({n:`${f.slice(0,3)} ${k}s[${i}]`,P:q.p,h:q.h,stay:q.stay}));}
  const seg=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1e-9)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);},far=(p,P)=>{let m=1e9;for(let i=1;i<P.length;i++)m=Math.min(m,seg(p,P[i-1],P[i]));return m;};
  let road=0,bld=0,off=[],n=0;for(const q of rec){let best=[1e9];for(const l of line[q.k]){const d=Math.max(far(q.r[0],l.P),far(q.r[q.r.length>>1],l.P));if(d<best[0])best=[d,l];}const l=best[1];
    const on=q.r.filter(p=>[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]].every(d=>R.isRoad(p[0]+d[0],p[1]+d[1]))).length;if(!l?.stay&&on<q.r.length*.6)road+=on;// 거의 다 차도 위면 중앙분리대
    for(const p of q.r){n++;if(G.buildingAt(p[0],p[1],0))bld++;const d=Math.min(...line[q.k].map(l=>far(p,l.P)));if(d>3.3)off.push(`${p.map(v=>v.toFixed(1))} ${d.toFixed(1)}m`);}}
  ok(n>3000&&road<=2,`차도 한가운데 선 점 ${road} / ${n}`);ok(bld<=2,`건물 안에 선 점 ${bld}`);ok(!off.length,`적은 자리에서 3.3m 넘게 밀린 점 ${off.length} ${off.slice(0,3).join(", ")}`);
  // 이음매: 끝점이 같은 두 담은 끝이 맞닿고, 높이 차가 0.9m 안이면 윗선도 만난다
  const J=new Map(),key=p=>p.map(v=>Math.round(v*10)).join();for(const l of line.wall)for(const p of [l.P[0],l.P[l.P.length-1]]){const k=key(p);(J.get(k)||J.set(k,[]).get(k)).push([l,p]);}
  // 세운 토막의 끝마다 적은 줄의 가장 가까운 끝점을 찾아 준다. 이음매에 끝이 하나도 없으면 한 토막으로 이어진 것이다
  const at=new Map();for(const q of rec)if(q.k==="wall")for(const i of [0,q.r.length-1]){const p=q.r[i];let b=[3.3,null];for(const [k,l] of J){const o=l[0][1],d=Math.hypot(o[0]-p[0],o[1]-p[1]);if(d<b[0])b=[d,k];}if(b[1])(at.get(b[1])||at.set(b[1],[]).get(b[1])).push({p,y:q.top?.[i]});}
  let joint=0;const gaps=[];for(const [k,l] of J){if(l.length!==2||l[0][0]===l[1][0])continue;joint++;const e=at.get(k)||[],n=`${l.map(q=>q[0].n).join(" / ")} ${l[0][1]}`;if(!e.length)continue;
    if(e.length<2){gaps.push(n+" 한쪽 끝만 있음");continue;}const d=Math.hypot(e[0].p[0]-e[1].p[0],e[0].p[1]-e[1].p[1]),y=Math.abs(e[0].y-e[1].y);if(d>.03)gaps.push(`${n} 벌어짐 ${d.toFixed(2)}m`);else if(Math.abs(l[0][0].h-l[1][0].h)<=.9&&y>.03)gaps.push(`${n} 윗선 ${y.toFixed(2)}m`);}
  ok(joint>40&&!gaps.length,`이웃 담 이음매 ${joint}곳, 벌어진 곳 ${gaps.length} ${[...new Set(gaps)].slice(0,6).join(" | ")}`);
  console.log(`${bad?`실패 ${bad}건`:"모두 통과"} (${((Date.now()-t0)/1000).toFixed(0)}초)`);process.exit(bad?1:0);})().catch(e=>{console.log("실패 "+(e&&e.stack||e));process.exit(1);});
