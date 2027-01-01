// 단단한 것들(solids.js): 차, 나무, 부품 난간, 철망과 담을 가로질러 걸어 보고 뚫리는지, 길은 여전히 지나가지는지 본다.
// node tests/run.js tests/solidstest.js /tmp/out
const {chromium}=require("playwright");const URL=process.argv[2];
(async()=>{const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});const p=await b.newPage({viewport:{width:480,height:300}});const err=[];p.on("pageerror",e=>err.push(String(e)));
await p.addInitScript(()=>{let n=0;const raf=()=>{n++;requestAnimationFrame(raf);};requestAnimationFrame(raf);const C=WebGL2RenderingContext.prototype;for(const k of ["drawElements","drawElementsInstanced","drawArraysInstanced"]){const o=C[k];C[k]=function(...a){if(n%25)return;return o.apply(this,a);};}});
await p.goto(URL+"?server=off&gfx=low&diet=0",{waitUntil:"commit"});
await p.waitForFunction(()=>window.__g&&document.getElementById("loading")?.hidden&&window.Solids&&window.Trees?.active,null,{timeout:240000});await p.waitForTimeout(+process.env.WAIT||45000);
// 난간 부품은 가장 늦게 선다. 소프트웨어 그리기에서는 몇 분 걸린다
await p.waitForFunction(()=>(!window.IdleMods||IdleMods.done.length>=IdleMods.list.length)&&window.KitRail&&(KitRail.ready||KitRail.failed||KitRail.off),null,{timeout:+process.env.RAIL||900000,polling:3000}).catch(()=>console.log("난간이 아직 덜 섬"));
// 단장과 난간은 둘레만 서므로 몇 곳을 돌며 본다
const SPOTS=[[-219,-438],[150,200],[420,60],[60,620],[480,330],[120,1150],[-60,330],[620,0]];const all={};
for(const spot of SPOTS){await p.evaluate(([x,z])=>{const P=__g.P;P.riding=null;P.inside=null;P.x=x;P.z=z;P.obj.position.set(x,__g.standingHeight(x,z),z);},spot);await p.waitForTimeout(+process.env.STAY||18000);
const r=await p.evaluate(async spot=>{const near=(x,z)=>Math.hypot(x-spot[0],z-spot[1])<230;
  const G=__g,P=G.P,S=Solids,out={},H=(x,z)=>G.standingHeight(x,z);P.riding=null;P.inside=null;
  // 한 곳에서 다른 곳까지 0.2m 씩 걷는다. 반환: 지나온 자리
  const walk=(x0,z0,x1,z1,key)=>{P.x=x0;P.z=z0;P.mt=null;P.obj.position.set(x0,H(x0,z0),z0);P.inside=1;S.step();P.inside=null;S.step();const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L,T=[];
    for(let i=0;i<L/.2;i++){P.x+=ux*.2;P.z+=uz*.2;S.step();P.obj.position.set(P.x,H(P.x,P.z),P.z);T.push([P.x,P.z]);}return T;};
  const cross=(name,x,z,nx,nz,half,d=1.3)=>{const o=out[name]||(out[name]={n:0,through:0,at:[]});
    for(const s of [1,-1]){const a=[x+nx*d*s,z+nz*d*s];if(G.buildingAt(a[0],a[1],.3)||Math.abs(H(...a)-H(x,z))>.5)continue;o.n++;
      const T=walk(a[0],a[1],x-nx*d*s,z-nz*d*s);if(T.some(q=>{const u=(q[0]-x)*nx+(q[1]-z)*nz,v=(q[0]-x)*-nz+(q[1]-z)*nx;return Math.abs(u)<.1&&Math.abs(v)<half;})){o.through++;if(o.at.length<6)o.at.push([+x.toFixed(1),+z.toFixed(1)]);}}};
  let k=0;for(const c of CampusCars.parked())if(near(c.x,c.z)&&k++%4===0)cross("car",c.x,c.z,Math.cos(c.ry),-Math.sin(c.ry),1.2,2.2);
  k=0;for(const t of Trees.near(...spot,200))if(t.h>3&&k++%60===0)cross("tree",t.x,t.z,1,0,.1);
  const f=Kit.families.rail,by={};if(f)for(let i=0;i<f.n;i++){const id=f.parts[f.part[i]].id;if(!f.on[i]||!near(f.ball[i*4],f.ball[i*4+2])||!/^(panel|net|wbeam|pane|rope|stone|rubble|gabion)/.test(id))continue;if((by[id]=(by[id]||0)+1)%3!==1)continue;
    const a=i*12,W=f.rows,y=W[a+5],w=Math.sqrt(Math.max(0,1-W[a+4]**2-y*y-W[a+6]**2)),yaw=2*Math.atan2(y,w),x=f.ball[i*4],z=f.ball[i*4+2];if(/^(stone|rubble)/.test(id)&&H(x+Math.sin(yaw),z+Math.cos(yaw))>f.ball[i*4+1]||f.ball[i*4+1]-H(x,z)>2)continue;/* 머리 위 다리 난간은 밑으로 지나가는 것이 맞다 */cross("rail:"+id,x,z,Math.sin(yaw),Math.cos(yaw),.3);}
  k=0;for(const l of SolidLines){if(l[5]||!near(l[0],l[1]))continue;if(k++%8)continue;const L=Math.hypot(l[2]-l[0],l[3]-l[1]);if(L<.6)continue;cross(l[7]!=null?"wall":"line",(l[0]+l[2])/2,(l[1]+l[3])/2,-(l[3]-l[1])/L,(l[2]-l[0])/L,.3);}
  // 길: 걷는 길 그물의 변을 따라 걸어 끝까지 가는가
  const way={n:0,bad:0,at:[]};const E=[];G.NODES.forEach((a,i)=>{if(!near(a[0],a[1]))return;for(const e of G.ADJ[i]||[]){const j=Array.isArray(e)?e[0]:e.to??e;if(j>i)E.push([i,j]);}});
  for(let q=0;q<E.length;q+=Math.max(1,Math.floor(E.length/400))){const a=G.NODES[E[q][0]],c=G.NODES[E[q][1]],L=Math.hypot(a[0]-c[0],a[1]-c[1]);if(!(L>3&&L<60))continue;way.n++;const T=walk(a[0],a[1],c[0],c[1]),e=T[T.length-1];const got=((e[0]-a[0])*(c[0]-a[0])+(e[1]-a[1])*(c[1]-a[1]))/L;
    if(got<L*.8){way.bad++;const h=S.hit(e[0]+(c[0]-a[0])/L*.3,e[1]+(c[1]-a[1])/L*.3);if(way.at.length<60)way.at.push([e[0].toFixed(0)+","+e[1].toFixed(0),h?(h.f?h.f.parts[h.f.part[h.i]].id:h.c?"차 "+(h.c.source||"셔틀"):h.l?(h.l[7]!=null?"담":"선"):"나무"):"?"]);}}
  out.way=way;const t0=performance.now();for(let i=0;i<2000;i++){P.x+=.1*(i%2?1:-1);S.step();}out.ms=+((performance.now()-t0)/2000).toFixed(3);out.lines=SolidLines.length;out.stats=S.stats;return out;},spot);
 for(const k in r)if(r[k]?.n!==undefined){const o=all[k]||(all[k]={n:0,through:0,bad:0,at:[]});o.n+=r[k].n;o.through+=r[k].through||0;o.bad+=r[k].bad||0;o.at.push(...r[k].at);}else all[k]=r[k];}
const r=all;
const kinds={};for(const [,k] of r.way.at)kinds[k]=(kinds[k]||0)+1;for(const k in r)if(r[k]?.n!==undefined&&k!=="way")console.log((r[k].through/r[k].n>.1?"실패":"통과"),k,r[k].n,"번 가운데 뚫림",r[k].through,JSON.stringify(r[k].at));
console.log("길",r.way.n,"막힌 변",r.way.bad,JSON.stringify(kinds),JSON.stringify(r.way.at.slice(0,40)));console.log("한 걸음",r.ms,"ms 선",r.lines,JSON.stringify(r.stats),"오류",err.slice(0,3));await b.close();process.exit();})();
