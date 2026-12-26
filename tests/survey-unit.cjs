#!/usr/bin/env node
// survey.js 자리 셈 시험(브라우저 없음): node tests/survey-unit.cjs
const vm=require("vm"),fs=require("fs"),path=require("path");let bad=0;const ok=(n,c)=>{console.log((c?"통과 ":"실패 ")+n);if(!c)bad=1;};
const run=D=>{const g={location:{search:""},SurveyData:D};g.globalThis=g;g.window=g;vm.runInNewContext(fs.readFileSync(path.join(__dirname,"..","survey.js"),"utf8"),g);return g.Survey;};
const S=run({k:["fence","rail","wall","hedge","shrub","tree","stone","prop"],t:["mix","redbrick","grey"],cut:[[3,30,[-1000,3400,200,1000]],[32,40,[0,0,3000,0]]],walks:[[1,24,[0,0,300,0]],[2,24,[300,0,300,0]]],lamps:[-2066,-2724,57,10,-20,42]});
ok("띠 안의 울타리",S.cut("fence",-90,390)&&S.cut("rail",-90,390));ok("다른 종류는 그대로",!S.cut("tree",-90,390));ok("띠 밖",!S.cut("fence",-84,390));
ok("긴 줄의 가운데(칸을 여러 개 지남)",S.cut("tree",150,1.9)&&!S.cut("tree",150,2.1));ok("숫자로도 묻는다",S.cut(1|2,-90,390)&&!S.cut(128,-90,390));
const F=run({k:["fence"],t:["mix"],cut:[],walks:[],roads:[[7,42,20,-1,2],[8,0,-1,-1,0,0,2],[7,0,-1,-1,0,0,1,1,[100,0,200,0]]],tables:[[10,20,44,1,20]],humps:[[30,40,1,67],[50,60]]});
ok("바닥만 적은 길은 폭이 없다",F.road(7).half===4.2&&F.road(7).lanes===2&&F.road(8)===undefined);ok("길 전체 바닥",F.finish(8,999,999)?.join()==="2,0"&&F.finish(9,0,0)===undefined);
ok("토막 바닥과 쪽, 끊는 점",F.finish(7,20,.3)?.join()==="1,1"&&F.finish(7,31,0)===undefined&&F.finish(7,20,2)===undefined&&JSON.stringify(F.ends(7))==="[[10,0],[30,0]]"&&!F.ends(8).length);
ok("고원식과 턱",F.tables[0].red&&F.tables[0].w===4.4&&F.tables[0].ramp===2&&F.humps[0].striped&&F.humps[0].w===6.7&&!F.humps[1].striped);
const M=run({k:["fence"],t:["mix"],cut:[],walks:[],marks:[[5,1,2,3],[6,4,0,0,[0,0,200,0]],[8,0,0,0,0,2]],bays:[[5,2,21,55,0],[6,1,25,0,2,[0,0,200,0]]],lines:[[0,30,15,10,[0,0,100,0]]]});
ok("노면 선: 길 전체와 토막",M.marked(5)&&!M.marked(7)&&M.mark(5,99,99).join()==="1,2,3,0"&&M.mark(6,10,.3).join()==="4,0,0,0"&&M.mark(8,5,5).join()==="0,0,0,2"&&M.mark(6,30,0)===undefined&&M.mark(7,0,0)===undefined);
ok("평행 주차 칸과 낱줄",M.bays[0].right&&M.bays[0].w===2.1&&M.bays[0].len===5.5&&M.bays[0].on(9,9)&&!M.bays[1].right&&M.bays[1].on(10,0)&&!M.bays[1].on(30,0)&&M.lines[0].w===.3&&M.lines[0].dash===1.5&&M.lines[0].p[1][0]===10);
ok("포장 번호",S.pave(10,.5)===2&&S.pave(50,-1)===3&&S.pave(50,3)===0);ok("답사로 놓은 등",JSON.stringify(S.lamps)==="[[-206.6,-272.4,5.7],[1,-2,4.2]]");ok("자료가 없으면 꺼짐",run(undefined).off&&!run(undefined).cut("fence",0,0)&&run(undefined).lamps.length===0);
// 구운 자료의 이름 순서가 곧 번호다. 끝에만 덧붙여야 road-wear.js 의 무늬 번호와 맞는다
const NAMES="mix redbrick grey light granite asphalt concrete deck soil gravel block band sett dot".split(" "),baked=JSON.parse(/"t":(\[[^\]]*\])/.exec(fs.readFileSync(path.join(__dirname,"..","survey-data.js"),"utf8"))[1]),wear=fs.readFileSync(path.join(__dirname,"..","road-wear.js"),"utf8");
ok("포장 이름 순서",NAMES.every((n,i)=>baked[i]===n));ok("이름마다 무늬 번호가 적혀 있다",baked.length===NAMES.length&&wear.includes("14 밝은 블록")&&wear.includes("if(k>13.5)"));
process.exit(bad);
