#!/usr/bin/env node
// survey.js 자리 셈 시험(브라우저 없음): node tests/survey-unit.cjs
const vm=require("vm"),fs=require("fs"),path=require("path");let bad=0;const ok=(n,c)=>{console.log((c?"통과 ":"실패 ")+n);if(!c)bad=1;};
const run=D=>{const g={location:{search:""},SurveyData:D};g.globalThis=g;g.window=g;vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","survey.js"),"utf8"),g);return g.Survey;};
const S=run({k:["fence","rail","wall","hedge","shrub","tree","stone","prop"],t:["mix","redbrick","grey"],cut:[[3,30,[-1000,3400,200,1000]],[32,40,[0,0,3000,0]]],walks:[[1,24,[0,0,300,0]],[2,24,[300,0,300,0]]],lamps:[-2066,-2724,57,10,-20,42]});
ok("띠 안의 울타리",S.cut("fence",-90,390)&&S.cut("rail",-90,390));ok("다른 종류는 그대로",!S.cut("tree",-90,390));ok("띠 밖",!S.cut("fence",-84,390));
ok("긴 줄의 가운데(칸을 여러 개 지남)",S.cut("tree",150,1.9)&&!S.cut("tree",150,2.1));ok("숫자로도 묻는다",S.cut(1|2,-90,390)&&!S.cut(128,-90,390));
ok("포장 번호",S.pave(10,.5)===2&&S.pave(50,-1)===3&&S.pave(50,3)===0);ok("답사로 놓은 등",JSON.stringify(S.lamps)==="[[-206.6,-272.4,5.7],[1,-2,4.2]]");ok("자료가 없으면 꺼짐",run(undefined).off&&!run(undefined).cut("fence",0,0)&&run(undefined).lamps.length===0);
process.exit(bad);
