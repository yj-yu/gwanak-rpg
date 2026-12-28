#!/usr/bin/env node
// 눌러 담은 강좌 목록(courses-v2.json)이 제대로 풀리는지(브라우저 없음): node tests/courses-pack.cjs [옛 모양.json 과 견주기]
const fs=require("fs"),path=require("path"),vm=require("vm"),root=path.join(__dirname,".."),html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const src=/function\* courseRows\(P\)\{[\s\S]*?yield r;\}\}/.exec(html);if(!src){console.log("실패 index.html 에 courseRows 가 없음");process.exit(1);}
const g={};vm.runInNewContext(src[0]+";this.f=courseRows;",g);const P=JSON.parse(fs.readFileSync(path.join(root,"courses-v2.json"),"utf8")),R=[...g.f(P)];let bad=0;const ok=(n,c)=>{console.log((c?"통과 ":"실패 ")+n);if(!c)bad=1;};
ok("강좌 수 "+R.length,R.length>4000&&R.length===P.ni.length);ok("줄마다 열두 칸",R.every(r=>r.length===P.f.length&&r.every(v=>v!==undefined)));
ok("강좌번호 모양",R.every(r=>/^[\w.]+\(\d{3}\)$/.test(r[1])));ok("수업 시간",R.every(r=>r[11].length&&r[11].every(([d,s,e,b,h])=>d>=0&&d<6&&s>=0&&e>s&&e<=1440&&b&&h)));
ok("학년과 학점의 숫자 유지",R.every(r=>Number.isFinite(r[5])&&Number.isFinite(r[7])));
ok("학년과 학점도 값 목록으로 복원",P.k[5]&&P.k[7]&&!(5 in P.v)&&!(7 in P.v));
ok("한 자리 번호는 문자열로, 두 자리 이상이면 배열로 보관",Object.values(P.k).every(([values,ids])=>
  ids.length===P.ni.length&&(values.length<=10?typeof ids==="string"&&/^[0-9]+$/.test(ids):Array.isArray(ids))
  &&Array.from(ids).every(j=>Number.isInteger(+j)&&j>=0&&j<values.length)));
const sizes=R.map(row=>row[11].length);
ok("수업 횟수는 한 자리일 때만 묶기",sizes.every((n,i)=>n===Number(P.tn[i]))&&
  (Math.max(...sizes)<10?typeof P.tn==="string"&&P.tn.length===R.length:Array.isArray(P.tn)));
ok("큰 값 목록에서 자주 쓰는 번호부터",Object.values(P.k).every(([values,ids])=>{
  if(values.length<=10)return true;
  const counts=new Uint32Array(values.length);
  for(const i of ids)counts[i]++;
  return counts.every((n,i)=>!i||n<=counts[i-1]);
}));
ok("한 건물의 강의실은 모아서 저장",P.r.every((room,i)=>!i||P.r[i-1]<room));
ok("모든 시간의 강의실이 복원됨",P.tr.length===P.td.length&&P.tr.every(i=>Number.isInteger(i)&&i>=0&&i<P.r.length));
const legacy={...P,tn:sizes};
ok("이전 수업 횟수 배열도 같은 줄로 복원",JSON.stringify([...g.f(legacy)])===JSON.stringify(R));
if(process.argv[2])ok("옛 모양과 똑같음",JSON.stringify(R)===JSON.stringify(JSON.parse(fs.readFileSync(process.argv[2],"utf8")).c));process.exit(bad);
