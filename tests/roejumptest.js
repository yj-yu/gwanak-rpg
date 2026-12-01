// 관악산 노루 점핑(roe-jump.js, legends/p30, critters.js 노루) Node 검증: node tests/roejumptest.js
// 코스가 실제 등산로 위, 지형 안인지, 장애물 배치가 공정한지(잘 뛰면 완주, 안 뛰면 못 감), 전설 단계 장소가 있는지, 노루 코드와 꾸미기, 랭킹 등록.
"use strict";
const fs=require("fs"),vm=require("vm"),path=require("path");const root=path.join(__dirname,"..");const rd=f=>fs.readFileSync(path.join(root,f),"utf8");
let fail=0;const ok=(n,c,i)=>{console.log((c?"PASS ":"FAIL ")+n+(c?"":" "+JSON.stringify(i||"").slice(0,300)));if(!c)fail++;};
const ctx={console,Math};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(rd("roe-jump.js"),ctx,{filename:"roe-jump.js"});
const RJ=ctx.RoeJump;ok("RoeJump 순수 API",!!RJ&&RJ.LEN>120&&RJ.LEN<400,RJ&&RJ.LEN);
const D=JSON.parse(rd("campus.json"));const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n,HV=D.hm.v;const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const hAt=(x,z)=>{const u=cl((x-X0)/(X1-X0),0,1)*(GN-1),v=cl((z-Z0)/(Z1-Z0),0,1)*(GN-1);const c=Math.min(GN-2,Math.floor(u)),r=Math.min(GN-2,Math.floor(v)),fu=u-c,fv=v-r;return HV[r*GN+c]*(1-fu)*(1-fv)+HV[r*GN+c+1]*fu*(1-fv)+HV[(r+1)*GN+c]*(1-fu)*fv+HV[(r+1)*GN+c+1]*fu*fv-40;};
const segD=(x,z,a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,t=cl(((x-a[0])*(b[0]-a[0])+(z-a[1])*(b[1]-a[1]))/L/L,0,1);return Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[1]-(b[1]-a[1])*t);};
const ways=(D.r||[]).filter(r=>r.p&&/footway|path|steps|track/.test(r.t));
const trailD=(x,z)=>{let m=1e9;for(const r of ways)for(let i=1;i<r.p.length;i++)m=Math.min(m,segD(x,z,r.p[i-1],r.p[i]));return m;};
let worst=0,inB=true,hs=[];for(let s=0;s<=RJ.LEN;s+=2){const p=RJ.at(s);worst=Math.max(worst,trailD(p.x,p.z));if(!(p.x>X0+15&&p.x<X1-15&&p.z>Z0+15&&p.z<Z1-15))inB=false;hs.push(hAt(p.x,p.z));}
ok("코스가 실제 등산로(OSM) 위 3m 안",worst<3,worst);ok("코스가 지도 안",inB);
{const roads=(D.r||[]).filter(r=>r.p&&!/footway|path|steps|track|cycle/.test(r.t));let m=1e9;for(let s=0;s<=RJ.LEN;s+=2){const p=RJ.at(s);for(const r of roads)for(let i=1;i<r.p.length;i++)m=Math.min(m,segD(p.x,p.z,r.p[i-1],r.p[i]));}
  for(const q of [RJ.MEET])for(const r of roads)for(let i=1;i<r.p.length;i++)m=Math.min(m,segD(q[0],q[1],r.p[i-1],r.p[i]));ok("코스와 만남 자리가 찻길에서 15m 넘게 떨어진 숲길",m>15,m);}
ok("지형 높이가 정상 범위(완만한 오르막)",Math.min(...hs)>100&&Math.max(...hs)<400&&hs[hs.length-1]>hs[0],[hs[0],hs[hs.length-1]]);
let steep=0;for(let i=1;i<hs.length;i++)steep=Math.max(steep,Math.abs(hs[i]-hs[i-1])/2);ok("코스에 절벽 없음(경사 0.6 이하)",steep<0.6,steep);
ok("만남 자리는 출발점 25m 안, 등산로에서 조금 떨어진 숲 가장자리",Math.hypot(RJ.MEET[0]-RJ.START[0],RJ.MEET[1]-RJ.START[1])<25&&trailD(...RJ.MEET)>4&&trailD(...RJ.MEET)<20,trailD(...RJ.MEET));
ok("계곡길 입구가 등산로 위",trailD(...RJ.TRAILHEAD)<8,trailD(...RJ.TRAILHEAD));
// 장애물 배치
const hz=[...RJ.LOGS.map(s=>[s-1,s+1]),...RJ.STREAMS.map(w=>[w.a,w.b])].sort((a,b)=>a[0]-b[0]);let overlap=false;for(let i=1;i<hz.length;i++)if(hz[i][0]<hz[i-1][1]+4)overlap=true;
ok("장애물끼리 4m 넘게 떨어짐",!overlap,hz);
ok("징검돌은 개울 안, 체크포인트는 장애물 밖",RJ.STREAMS.every(w=>w.stones.every(q=>q>w.a&&q<w.b))&&RJ.CPS.every(c=>!hz.some(h=>c>h[0]-2&&c<h[1]+2)));
ok("물 틈은 1.5m 이하",RJ.STREAMS.every(w=>{const e=[w.a,...w.stones.flatMap(q=>[q-RJ.STONE_R,q+RJ.STONE_R]),w.b];for(let i=0;i<e.length;i+=2)if(e[i+1]-e[i]>1.5)return false;return true;}));
ok("점프 높이 곡선",RJ.jumpH(RJ.JT/2)>0.95&&RJ.jumpH(0)===0&&RJ.jumpH(RJ.JT+0.01)===0);
// 공정성: 걷거나 달리는 어느 속도(5~14m/s)로도 멈춰 서서 고른 자리에서 뛰면 끝까지 갈 수 있는가(도달 가능성 탐색, 0.05m 칸)
const logIn=(a,b)=>RJ.LOGS.some(g=>g>a&&g<=b);
function feasible(v){const Lj=v*RJ.JT*0.985,step=0.05,N=Math.ceil(RJ.LEN/step),end=Math.floor((RJ.LEN-2)/step);const reach=new Uint8Array(N+400);reach[0]=1;
  for(let i=0;i<=N;i++){if(!reach[i])continue;if(i>=end)return true;const s=i*step;
    const sn=(i+1)*step;if(!RJ.water(sn)&&!logIn(s,sn))reach[i+1]=1; // 걷기
    const land=s+Lj;let ok=!RJ.water(land);for(const g of RJ.LOGS)if(g>s&&g<=land&&RJ.jumpH((g-s)/v)<RJ.LOG_H)ok=false;
    if(ok)reach[Math.round(land/step)]=1;}
  return false;}
const bad=[];for(let v=5;v<=14;v+=0.5)if(!feasible(v))bad.push(v);ok("어느 속도로도 공정하게 완주 가능(5~14m/s)",!bad.length,bad);
{const v=8,Lj=v*RJ.JT*0.97;const bot=(s,h)=>{if(h>0)return false;let soon=false;for(let x=0.2;x<Lj*0.85;x+=0.2)if(RJ.water(s+x)||logIn(s,s+x)){soon=true;break;}return soon&&!RJ.water(s+Lj)&&!RJ.water(s+Lj+0.3)||RJ.water(s+v*0.02)||logIn(s,s+v*0.02);};
  const r=RJ.sim(bot,{v});ok("멈추지 않고 뛰기만 하는 봇도 완주(8m/s)",r.done,r);}
{const r=RJ.sim(()=>false,{v:7});ok("안 뛰면 못 간다",!r.done,r);}
{const r=RJ.sim((s,h)=>h===0,{v:7,st:0});ok("체력 0이어도(낮은 점프) 끝까지 가 볼 수는 있다(실패 기록)",r.time>0,r);}
// 전설 팩
const pk=JSON.parse(rd("legends/p30-roe-jumping.json"));const lg=pk.legends.find(l=>l.id==="roe_jump");
ok("전설 roe_jump 7단계, 실화 각색, 출처",lg&&lg.steps.length===7&&lg.cat==="실화"&&/서울신문 2019년 5월 20일/.test(lg.src)&&/경향신문 1981년 1월 29일/.test(lg.src));
ok("단계 장소: 법대 17, 15동이 지도에 있음",["17","15"].every(d=>D.b.some(b=>String(b.d)===d)));
ok("깃발 단계(roe_trust, roe_course)와 코스 좌표 일치",lg.steps[5].when.flag==="roe_trust"&&lg.steps[6].when.flag==="roe_course"&&JSON.stringify(lg.steps[5].at.c)===JSON.stringify(RJ.MEET)&&JSON.stringify(lg.steps[6].at.c)===JSON.stringify(RJ.FINISH)&&/ST_TRUST=5,ST_COURSE=6/.test(rd("roe-jump.js")));
const Q=[1,2,3].map(i=>lg.steps[i]);
ok("면접 질문 셋: 세 표현은 선택지로만, 질문마다 셋 이상, 떨어지는 사람 없음",Q.every(q=>q.choices.length>=3)&&["Kwanak mountain 노루 jumping","teacher of 법대","you need no energy"].every((t,i)=>Q[i].choices.some(c=>c.label===t))&&Q.every(q=>q.choices.slice(1).every(c=>/떨어지는 사람은 없/.test(c.txt))));
ok("칭호는 플레이어가 그 답을 골라서만",Q[0].choices[1].fx.title==="Kwanak mountain 노루 jumping"&&!lg.reward.title);
const allTxt=JSON.stringify(pk)+rd("roe-jump.js");
ok("특정 인물(선배, 동문, 한 지원자) 묘사 없음",!/선배|지원자가|동문|senior|alum|one applicant|an applicant/i.test(allTxt));
const flags=[4,5,6].map(i=>lg.steps[i].choices.map(c=>c.flag));const src=rd("roe-jump.js");
ok("시 짓기: 시구 선택지 셋씩(rp1, rp2, rp3), 코드에 시구가 다 있음",flags.every((f,i)=>f.length===3&&f.every(x=>new RegExp("^rp"+(i+1)+"[abc]$").test(x)&&new RegExp(x+":L\\(").test(src))));
ok("시구 후보에 세 표현",["Kwanak mountain 노루 jumping","you need no energy","teacher of 법대"].every(t=>flags.flat().length&&[4,5,6].some(i=>lg.steps[i].choices.some(c=>c.label.includes(t)))));
ok("영어 시구(en.label) 짝",[5,6].every(i=>lg.steps[i].choices.every(c=>c.en&&c.en.label)));
ok("영어(en) 필드",!!(lg.en&&lg.en.lore&&lg.steps.every(s=>s.en&&s.en.txt)&&pk.eggs.every(e=>e.en)));
ok("팩 목록에 등록",JSON.parse(rd("legends/index.json")).packs.includes("p30-roe-jumping.json"));
// 다른 파일 연결
const cr=rd("critters.js");ok("노루 생물 코드(털색, 흰 노루, 안내 노루, 이벤트)",/COAT=\{summer/.test(cr)&&/roeWhite/.test(cr)&&/guideOn/.test(cr)&&/gwanak:roe/.test(cr));
const co=rd("cosmetics.js");ok("꾸미기: 노루 귀 머리띠, 노루 발자국(퀘스트 보상)",/\["roeband","hat"[^\]]*quest:"roe_jump"/.test(co)&&/\["trhoof","trail"[^\]]*quest:"roe_jump"/.test(co)&&/kind==="hoof"/.test(co));
ok("랭킹 종류 deer_jump(클라이언트, 서버)",/"mg\.deer_jump":\{g:"mg",b:"low"/.test(rd("scores.js"))&&/deer_jump: TT\(/.test(rd("server/rank.js")));
ok("노루 요정",/id:"f_roe"[^\n]*fairy:1[^\n]*lg:"roe_jump"/.test(rd("wild.js"))&&/ f_roe\(g\)\{/.test(rd("wild.js")));
const html=rd("index.html");
ok("index.html에서 roe-jump.js를 읽음",/<script src="roe-jump\.js"><\/script>/.test(html)||
   [...html.matchAll(/<script src="idle-mods\.js" data-idle="([^"]+)"/g)].some(m=>m[1].split(/\s+/).includes("roe-jump.js")));
ok("가운뎃점 없음",!["roe-jump.js","legends/p30-roe-jumping.json"].some(f=>rd(f).includes("·")));
console.log(fail?`\n${fail} FAIL`:"\nALL OK");process.exit(fail?1:0);
