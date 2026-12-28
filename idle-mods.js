/* 쉬는 틈에 읽는 모듈 (idle-mods.js): 첫 화면에 필요 없는 큰 놀이 모듈을 게임이 뜬 뒤 requestIdleCallback 때 차례로 읽는다(부하 줄이기, tools/loadsize.js).
   목록은 index.html의 <script src="idle-mods.js" data-idle="a.js b.js"> 에 적힌 순서 그대로(앞 모듈을 빌려 쓰는 것은 뒤에).
   넣어도 되는 모듈: PlayKit.ready나 boot() 되풀이로 window.__g를 기다리는 것, 다른 모듈이 T(()=>X.f()) 처럼 없을 때를 견디며 부르는 것,
   RPG.init 고리에 기대지 않는 것. 저장은 RPGSave.register(나중에 등록해도 받아 둔 값을 넣어 줌)나 자기 localStorage.
   배포 때 붙는 ?v=<해시>를 이 파일 주소에서 읽어 같은 값으로 요청한다(서비스 워커 cache 경로, sw.js가 미리 받기에도 넣음).
   외부 API: window.IdleMods = {list, done[], ready(fn)} */
(function(){
"use strict";
var me=document.currentScript;
var list=((me&&me.getAttribute("data-idle"))||"").split(/\s+/).filter(Boolean);
var V=(function(){try{var m=me&&/[?&]v=([^&#]+)/.exec(me.src);return m?"?v="+m[1]:"";}catch(e){return "";}})();
var done=[],waiters=[],started=false,finished=false,seen=0;
/* 로딩 화면이 떠 있을 때 미리 읽을 앞쪽 모듈(건물을 통째로 짓는 것). 걷는 중에 지으면 한 채에 0.1초씩 멈춘다. index.html settle 이 boot(마지막 파일) 을 부르고 booted() 를 기다린다 */
var bootTo=0;
function boot(last){bootTo=list.indexOf(last)+1;start();}
function booted(){return seen>=bootTo;}
function idle(fn,t){if(window.requestIdleCallback)requestIdleCallback(fn,{timeout:t||3000});else setTimeout(fn,200);}
function finish(){finished=true;var w=waiters;waiters=[];w.forEach(function(f){try{f();}catch(e){console.warn("IdleMods ready",e);}});}
// Pace script evaluation even when every response is already in the service worker cache.
// Desktop can fetch a few upcoming scripts while the current module is evaluated.
var MOB=Math.min(window.innerWidth||9999,window.innerHeight||9999)<760||/Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent||"");
function next(){
  var idx=0,hints=[],bqWait=0,firstUntil=performance.now()+30000;
  function preload(i){
    if(i>=list.length)return;
    var link=document.createElement("link");link.rel="preload";link.as="script";link.href=list[i]+V;
    hints[i]=link;document.head.appendChild(link);
  }
  function schedule(){
    if(idx>=list.length){finish();return;}
    if(idx<bootTo){setTimeout(step,0);return;}
    if(window.__lean){setTimeout(function(){if(window.BuildQueue&&BuildQueue.nearPending(300)>0&&bqWait++<900)schedule();else step();},1600);return;}// 가벼운 기기: 들어가자마자 수십 개를 몰아 읽으면 그 순간 메모리가 튀어 탭이 닫힌다. 천천히 하나씩
    if(MOB||document.hidden){setTimeout(step,140);return;}
    // Leave a paint opportunity and prefer browser idle slack between cached scripts.
    var fired=false;
    var go=function(){if(fired)return;fired=true;clearTimeout(timer);step();};
    var frame=requestAnimationFrame(function(){if(window.requestIdleCallback)requestIdleCallback(go,{timeout:180});else setTimeout(go,0);});
    var timer=setTimeout(function(){cancelAnimationFrame(frame);go();},300);
  }
  function step(){
    if(idx>=list.length){finish();return;}
    // 휴대폰은 첫 모듈만 최대 30초 미룬다. 프레임이 길어 타이머가 밀려도 남은 시간만 기다린다.
    if(MOB&&!bootTo&&idx===0&&window.BuildQueue?.pending>6){
      var left=firstUntil-performance.now();
      if(left>0){setTimeout(step,Math.min(left,600));return;}
    }
    var i=idx++,f=list[i],s=document.createElement("script");s.src=f+V;s.async=false;
    if(!MOB)preload(i+3);
    function loaded(ok){
      if(hints[i]){hints[i].remove();hints[i]=null;}
      seen++;if(ok)done.push(f);else console.warn("IdleMods load fail",f);
      schedule();
    }
    s.onload=function(){loaded(true);};s.onerror=function(){loaded(false);};
    document.head.appendChild(s);
  }
  if(!MOB){preload(1);preload(2);}
  step();
}
function start(){if(started)return;started=true;if(bootTo)next();else idle(next,4000);}
/* 게임이 뜨면 데스크톱은 1.5초, 휴대폰은 3.2초 뒤부터. 혹시 안 떠도 40초 뒤에는 읽는다 */
(function wait(n){if(window.__g){setTimeout(start,MOB?3200:1500);return;}if(n>80){start();return;}setTimeout(function(){wait(n+1);},500);})(0);
window.IdleMods={list:list.slice(),done:done,boot:boot,booted:booted,ready:function(fn){if(finished)fn();else waiters.push(fn);},start:start};
})();
