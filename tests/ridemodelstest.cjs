#!/usr/bin/env node
/* 탈것 모양 점검(게임 없이, 약 20초): 크기, 삼각형 수, 그리기 호출, 땅에 닿는지, 움직임. node tests/ridemodelstest.cjs */
const {execFileSync}=require("child_process"),path=require("path");let bad=0;const ok=(n,v,x)=>{console.log(v?"  통과":"실패",n,x||"");if(!v)bad++;};
const o=execFileSync("node",[path.join(__dirname,"../tools/rideview.cjs"),"/tmp/ridemodelstest.png","rover,quadruped,drone,pcx,sl63,roadster",'{"rider":1}'],{encoding:"utf8"});ok("오류 없음",!/오류|ERROR/i.test(o));
const max={rover:[60000,17,1.75,2.7,2.95],quadruped:[40000,13,1.75,2.4,2.95],drone:[45000,19,4.8,2,4.8],pcx:[16000,4,.85,1.3,1.95],sl63:[24000,9,2.4,1.5,4.9],roadster:[24000,16,2.2,1.3,5.4]};
for(const l of o.trim().split("\n")){const m=/^(\w+) .*?(\{"calls.*)$/.exec(l);if(!m)continue;const r=JSON.parse(m[2]),[t,c,w,h,d]=max[m[1]];ok(m[1]+" 예산과 크기(그림자 두 번 그리기 포함)",r.tris<=t&&r.calls<=c&&r.size[0]<=w&&r.size[1]<=h&&r.size[2]<=d&&Math.abs(r.min)<.03,m[2]);}
process.exit(bad?1:0);
