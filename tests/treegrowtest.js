#!/usr/bin/env node
/* 나무 키우기(tree-grow.js, trees/trees.bin.gz) 점검. 브라우저 없이 2초: node tests/treegrowtest.js
   그루마다 세 단계의 삼각형 수, 키와 폭, 빈 값과 넘친 번호, 멀리 단계의 잔가지가 보통 단계의 부분인지 본다. */
const fs=require("fs"),path=require("path");global.self=global;global.window=undefined;
global.fetch=async f=>{const b=fs.readFileSync(f);return {ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};};
require("../tree-grow.js");
(async()=>{
  const J=self.TreeGrow.jobs,heads=await J.open(path.join(__dirname,"../trees/trees.bin.gz")),bad=[],say=(c,m)=>{if(!c)bad.push(m);};
  say(heads.length>=20&&heads.length<=32,"뼈대 수 "+heads.length);// 셰이더의 uPt 는 32칸
  for(const bare of [false,true]){
    const evergreen=h=>/pine|fir|juniper/.test(h.sp),t0=Date.now(),B=J.build([0,1,2],heads.map(h=>bare&&!evergreen(h))),n=B.P.length/4;let far=0,mid=0,near=0;
    for(let i=0;i<B.I.length;i++)if(B.I[i]>=n){bad.push("넘친 번호");break;}
    heads.forEach((h,i)=>{
      const t=B.parts[i].map(p=>p[1]/3);near+=t[0];mid+=t[1];far+=t[2];say(t[0]<16000&&t[1]<9000&&t[2]<3300&&t[2]<t[1]&&t[1]<t[0],`${h.n} 삼각형 ${t.map(Math.round)}`);
      const [w,top,low]=B.ext[i];say(low>.2&&low<top*.65&&low>h.lo*.55&&low<h.lo+.6,`${h.n} 맨 아래 잎 ${low.toFixed(2)} (수관 밑 ${h.lo})`);say(top>(h.sp==="juniper"?2.5:4)&&top<21&&w>1&&w<9&&Math.abs(top-h.h)<1.6,`${h.n} 키 ${top.toFixed(1)} 폭 ${w.toFixed(1)}`);
      // 멀리 단계 잔가지의 기준점과 차례는 보통 단계에도 있어야 한다(이어지는 단계)
      const key=k=>{const v=B.I[k]*4;return (B.P[v+3]&1)?B.A[v]+","+B.A[v+1]+","+B.A[v+2]+","+B.A[v+3]:null;},set=new Set(),[a,c]=B.parts[i][1];for(let k=a;k<a+c;k+=6){const q=key(k);if(q)set.add(q);}
      const [d,e]=B.parts[i][2];let miss=0,all=0;for(let k=d;k<d+e;k+=6){const q=key(k);if(q){all++;if(!set.has(q))miss++;}}say(all>(h.sp==="juniper"?30:40)&&miss<all*.02,`${h.n} 멀리 단계 ${miss}/${all} 어긋남`);
    });
    console.log(`${bare?"겨울":"잎"}: 정점 ${n}, 삼각형 합 ${[near,mid,far].map(v=>Math.round(v))}, ${Math.round((B.P.byteLength+B.A.byteLength+B.N.byteLength+B.U.byteLength+B.I.byteLength)/1048576*10)/10}MB, ${Date.now()-t0}ms`);
  }
  if(bad.length){console.log("실패:\n"+bad.slice(0,20).join("\n"));process.exit(1);}console.log("통과");
})();
