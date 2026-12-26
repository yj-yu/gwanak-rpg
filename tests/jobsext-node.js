// jobs-ext.js 데이터 검사 (Node만): node tests/jobsext-node.js
// 모든 신분의 직업 단계(기본 + 4단계), 조건, 시험 과제의 자리와 값 키, 새 신분 정의를 확인한다.
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.resolve(__dirname,"..");
const ctx={console,setTimeout:()=>0,navigator:{webdriver:true},location:{search:""},document:{addEventListener(){}},performance:{now:()=>0}};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,"jobs-ext.js"),"utf8"),ctx);const CVX=[];
const JX=ctx.JobsExt;let bad=0;const fail=m=>{bad++;console.log("FAIL",m);};
const roles=["student","grad","prof","staff","hiker","rider","guard","driver","cook","exchange","gosi","alum","visitor","resident","pungsu","cat","duck","president",...Object.keys(JX.ROLES)];
for(const k of JX.FUNKEYS)CVX.push(k);
const TG=new Set(["lib","su","admin","lab","office","lect","food","any","eng","kyu","dorm","gate","budle","yaksu","pagoda","camp","top","jaun","jaha","rotc"]);
const CV=new Set([...CVX,"study","paper","prop","met","gig","lect","desk","fix","guide","climb","walk","serve","board","pt","mil","lead","dawn","sweep","tea","calm","listen","counsel","club","kind","feed","check","shelve","seat","help","arch","stash","refuse","videos","subs","consent"]);
const animal=new Set(["cat","duck","squirrel"]);
for(const r of roles){const l=JX.LAD[r];if(!l){fail("단계 없음 "+r);continue;}if(!l.b)fail("기본 이름 "+r);if(l.s.length!==4)fail("4단계 아님 "+r);
  l.s.forEach((s,i)=>{const n=typeof s[0]==="string"?s[0]:s[0]&&s[0]._;if(!n)fail(`${r} ${i+1} 이름`);if(!Array.isArray(s[1])||!s[1].length)fail(`${r} ${i+1} 조건`);
    for(const c of s[1])if(!c.d||c.g==null||typeof c.v!=="function")fail(`${r} ${i+1} 조건 형식`);
    if(!Array.isArray(s[2])||s[2].length<1||s[2].length>3)fail(`${r} ${i+1} 시험 과제 수`);
    for(const st of s[2]){if(!st.d)fail(`${r} ${i+1} 과제 설명`);if(st.k==="cnt"){if(!CV.has(st.c))fail(`${r} ${i+1} 값 키 ${st.c}`);if(!(st.goal>0))fail(`${r} goal`);}
      else if(["go","do","fight"].includes(st.k)){if(!TG.has(st.at))fail(`${r} ${i+1} 자리 ${st.at}`);if(st.k==="do"&&animal.has(r))fail(`${r} 동물은 건물 과제 불가`);}else fail(`${r} 과제 종류 ${st.k}`);}});}
for(const [id,d] of Object.entries(JX.ROLES)){if(!/^[a-z]+$/.test(id))fail("id "+id);if(!d.name||!d.goals.length||!d.stats)fail("정의 "+id);if(!JX.JOB[id])fail("일과 없음 "+id);if(!JX.CATS.find(c=>c.id===id))fail("CAT 없음 "+id);}
for(const st of JX.PRS.steps){if(!st.d)fail("PRS 설명");if(st.k==="cnt"?!CV.has(st.c):!TG.has(st.at))fail("PRS 과제 "+st.d);if(st.k==="do"&&!st.txt)fail("PRS 글");}
for(const id of ["monk","pastor","rotc","butler","librarian","squirrel","creator"]){const c=JX.CATS.find(x=>x.id===id);if(!c||!c.lock||typeof c.test!=="function")fail("해금 경로 없음 "+id);}
if(!JX.CRS.bud.test("불교철학의 이해")||!JX.CRS.bud.test("명상과 수행")||!JX.CRS.faithC.test("성서와 기독교 사상의 이해")||!JX.CRS.mil.test("안보학(군사학)"))fail("수업 이름 매칭");
// 실제 강좌 목록에 해금 수업이 있어야 한다
{const cj=JSON.parse(fs.readFileSync(path.join(ROOT,"courses-v2.json"),"utf8"));const names=cj.n||(cj.c||[]).map(c=>c[0]);for(const k of ["bud","faithC","mil"])if(!names.some(n=>JX.CRS[k].test(n)))fail("courses.json에 수업 없음 "+k);}
for(const [id,o] of Object.entries(JX.FUN)){if(o.r.length!==3)fail("일과 셋 아님 "+id);if(!JX.PROPS[id]||JX.PROPS[id].length!==2)fail("소품 "+id);if(!o.abil||!o.sk||o.sk.length!==3)fail("능력 "+id);}
if(Object.keys(JX.FUN).length<13)fail("재밌는 직업 수");
if(!JX.buildSquirrel)fail("다람쥐 모델");
if(JX.LV.join()!=="0,10,25,40,60")fail("LV");
// 저장: 이상한 값은 걸러진다
JX.apply({v:1,rank:{hiker:9,monk:2},trial:{hiker:{st:7,i:0}}});if(JX.Z.rank.hiker!==4||JX.Z.rank.monk!==2||JX.Z.trial.hiker)fail("apply 정리");
JX.apply(undefined);if(Object.keys(JX.Z.rank).length)fail("옛 세이브는 빈 상태");
const all=fs.readFileSync(path.join(ROOT,"jobs-ext.js"),"utf8");if(/·/.test(all))fail("가운뎃점");
// 직업 제한 회귀 검사: 처음부터 열린 신분 6개 외에는 잠금 상태를 유지하고, .jgate 칸에 잠금 없는 버튼이 덧붙지 않는다
for(const c of JX.CATS)if(!c.lock||typeof c.test!=="function")fail("새 신분 해금 조건 없음 "+c.id);
if(!/!grid\.classList\.contains\("jgate"\)/.test(fs.readFileSync(path.join(ROOT,"rpg.js"),"utf8")))fail("rpg.js addRole이 .jgate에 잠금 없는 버튼을 붙임");
if(!/!grid\.classList\.contains\("jgate"\)/.test(fs.readFileSync(path.join(ROOT,"rpg-jobs.js"),"utf8")))fail("rpg-jobs.js가 .jgate에 잠금 없는 버튼을 붙임");
if(!/!grid\.classList\.contains\("jgate"\)/.test(fs.readFileSync(path.join(ROOT,"rpg-life.js"),"utf8")))fail("rpg-life.js가 .jgate에 잠금 없는 버튼을 붙임");
if(!/function issue\(id\)\{[^}]*!isOpen\(id\)/.test(fs.readFileSync(path.join(ROOT,"rpg-ids.js"),"utf8")))fail("rpg-ids.js issue 잠금 검사 없음");
if(!/data-lock="monk"/.test(all))fail("jobs-ext.js 정문 다시 그리기 조건에 data-lock 빠짐");
console.log(bad?`실패 ${bad}`:`OK: 신분 ${roles.length}개 단계 검사 통과`);process.exit(bad?1:0);
