// Run: node tests/joystick-focus-reset.cjs
// Executes the actual joystick handlers with a minimal event/DOM harness.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const index=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const a=index.indexOf('const joy='),b=index.indexOf('$("runBtn").onclick',a);
assert.ok(a>=0&&b>a,'joystick source boundary');
const source=index.slice(a,b);
const listeners=()=>{const events=new Map();return {addEventListener(n,fn){if(!events.has(n))events.set(n,[]);events.get(n).push(fn)},emit(n,e={}){for(const f of events.get(n)||[])f(e)}}};
const el=()=>{const c=new Set();return {...listeners(),style:{},classList:{add:n=>c.add(n),remove:n=>c.delete(n),contains:n=>c.has(n)},getBoundingClientRect:()=>({left:30,top:650,width:100,height:100})}};
const J=el(),K=el(),win=listeners(),doc={...listeners(),body:el(),hidden:false},P={mt:[1,2]};
let id=0;const timers=new Map();
const joy=new Function('$','addEventListener','document','P','innerWidth','innerHeight','performance','clamp','clearTimeout','setTimeout',source+';return joy;')(n=>n==='joy'?J:K,win.addEventListener,doc,P,390,844,{now:()=>0},(x,a,b)=>Math.max(a,Math.min(b,x)),i=>timers.delete(i),fn=>{timers.set(++id,fn);return id});
const ev=(i,x,y)=>({pointerId:i,clientX:x,clientY:y,preventDefault(){}});
const neutral=()=>!joy.on&&joy.id===null&&joy.x===0&&joy.y===0&&!J.classList.contains('joy-active')&&J.style.transform===''&&K.style.transform==='';
let checks=0;const check=(ok,label)=>{assert.ok(ok,label);checks++;};
function start(){J.emit('pointerdown',ev(1,80,700));win.emit('pointermove',ev(1,120,700));}
start();check(joy.on&&joy.x>0&&P.mt===null,'drag');win.emit('pointerup',ev(2,120,700));check(joy.on,'other pointer ignored');
win.emit('pointerup',ev(1,120,700));check(neutral(),'up neutral');
start();win.emit('pointercancel',ev(1,120,700));check(neutral(),'cancel neutral');
start();win.emit('blur');check(neutral(),'blur neutral');check(!doc.body.classList.contains('mob-moving')&&timers.size===0,'blur clears moving class and timer');
start();doc.hidden=true;doc.emit('visibilitychange');check(neutral(),'hidden neutral');check(!doc.body.classList.contains('mob-moving')&&timers.size===0,'hidden clears moving class and timer');
doc.hidden=false;doc.emit('visibilitychange');start();check(joy.on&&joy.x>0,'fresh drag');
win.emit('pointerup',ev(1,120,700));check(neutral(),'fresh release');
console.log('PASS: '+checks+' joystick focus/reset checks');
