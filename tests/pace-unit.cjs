#!/usr/bin/env node
/* 프레임 박자(perf.js PACE) 흉내 시험: 화면 주사율과 프레임 비용을 넣어 보고 마지막 5초가 고른 간격으로 도는지 본다. node tests/pace-unit.cjs (1초) */
const fs=require("fs"),path=require("path"),src=fs.readFileSync(path.join(__dirname,"..","perf.js"),"utf8"),a=src.indexOf("const PACE=window.Pace="),b=src.indexOf("/* ───────── 타이머 나눠 돌리기"),code=src.slice(a,b);
let seed=7,fail=0;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
function sim(name,hz,cost,mobile,want,{secs=60,q="",most=1.2}={}){
  let T=0,pend=null,gpu=0;const vs=1000/hz,gl={SYNC_GPU_COMMANDS_COMPLETE:1,SYNC_STATUS:2,SIGNALED:3,isContextLost:()=>false,flush(){},deleteSync(){},fenceSync:()=>({end:T+gpu}),getSyncParameter:f=>T>=f.end?3:4},win={requestAnimationFrame:f=>{pend=f;},cancelAnimationFrame(){},__g:{renderer:{getContext:()=>gl}}};
  const PACE=new Function("window","navigator","QS","MOBILE","now","document",code+";return PACE;")(win,{webdriver:false},new URLSearchParams(q),mobile,()=>T,{hidden:false});
  const ts=[];const loop=t=>{win.requestAnimationFrame(loop);const c=cost(T/1000);ts.push(t);T+=c.js;gpu=c.gpu;};win.requestAnimationFrame(loop);
  for(let v=0,free=0;T<secs*1000;v++){const at=v*vs;if(at<T||free>at)continue;T=at;const p=pend;if(!p)break;pend=null;const n=ts.length;p(at);if(ts.length>n)free=at+gpu;}
  const end=ts[ts.length-1],d=ts.slice(1).map((t,i)=>[t-ts[i],t]).filter(x=>x[1]>end-5000).map(x=>x[0]),m=d.reduce((p,c)=>p+c,0)/d.length,sd=Math.sqrt(d.reduce((p,c)=>p+(c-m)**2,0)/d.length),ok=want.some(w=>Math.abs(m-w)<w*.06)&&sd<most;if(!ok)fail++;
  console.log((ok?"통과 ":"실패 ")+name+": 간격 "+m.toFixed(1)+"ms, 흔들림 "+sd.toFixed(2)+", 박자 "+PACE.div+" "+JSON.stringify(PACE.log.slice(-4)));}
const c=(js,gpu,j=0)=>()=>({js:js+rnd()*j,gpu:gpu+rnd()*j});
sim("60Hz 가벼움",60,c(5,8),true,[16.7]);sim("120Hz 휴대폰 가벼움은 60까지만",120,c(4,6),true,[16.7]);sim("120Hz 휴대폰 14~20ms",120,c(8,14,6),true,[25,33.3]);sim("90Hz 휴대폰 가벼움",90,c(4,6),true,[11.1]);sim("90Hz 휴대폰 13ms",90,c(6,13,2),true,[22.2]);
sim("60Hz 그림칩 14~24ms",60,c(6,14,10),true,[33.3]);sim("60Hz 자바스크립트 20ms",60,c(18,8,4),true,[33.3]);sim("144Hz 컴퓨터 5ms",144,c(3,4),false,[6.94]);sim("144Hz 컴퓨터 9~12ms",144,c(4,9,3),false,[13.9]);sim("아주 느려도 30 아래로 막지 않음",60,c(20,40),true,[50]);
sim("앞 20초만 느리면 60으로 돌아옴",60,t=>t<20?{js:8,gpu:15+rnd()*10}:{js:5,gpu:7},true,[16.7],{secs:120});sim("pace=30 고정",60,c(4,5),false,[33.3],{q:"pace=30"});sim("절전으로 30Hz",30,c(4,5),true,[33.3]);
process.exit(fail?1:0);
