import {SITES,blocked,move,nearest} from "./layout.mjs";
const $=id=>document.getElementById(id), en=new URLSearchParams(location.search).get("lang")==="en", L=(ko,eng)=>en?eng:ko;
document.documentElement.lang=en?"en":"ko";
$("title").textContent=L("연건캠퍼스 산책","Yeongeon campus walk");
$("disclaimer").textContent=L("가상 배치, 외관 추정, 독립 싱글플레이 시제품. 관악 저장과 서버에 연결하지 않습니다.","Schematic layout, estimated appearances, standalone single-player prototype. No Gwanak save or server connection.");
$("return").textContent=L("관악으로 돌아가기","Return to Gwanak");
$("return").href="../../index.html"+(en?"?lang=en":"");
let renderer,scene,camera,raf=0,disposed=false;
const keys=new Set(), visits=new Set(), p={x:6,z:105}, listeners=new AbortController();
const visitKey="gwanak.yeongeon.pilot.visits.v1";
try{const v=JSON.parse(sessionStorage.getItem(visitKey)||"[]");if(Array.isArray(v))for(const id of v)if(SITES.some(s=>s.id===id&&id!=="shuttle"))visits.add(id)}catch(_){}
function recordVisit(id){visits.add(id);try{sessionStorage.setItem(visitKey,JSON.stringify([...visits]))}catch(_){}}
function showCount(){$("count").textContent=L("산책 도장 ","Walk stamps ")+visits.size+"/9"}
function failure(){dispose();$("status").textContent=L("시제품 로딩 또는 렌더링에 실패했습니다. 관악으로 돌아갈 수 있습니다.","Preview unavailable. You can return to Gwanak.");$("progress").hidden=true;$("return").hidden=false;$("action").disabled=true}
const notes={
med:L("가상 의학교육 투어 시작!","Fictional medical education tour!"),
library:L("연구 자료 찾기 도장을 받았습니다.","Research library stamp collected."),
nursing:L("가상 협동 실습 도장을 받았습니다.","Fictional teamwork practice stamp collected."),
dent:L("가상 치의학 연구 도장을 받았습니다.","Fictional dental research stamp collected."),
hospital:L("병원 외부 산책만 가능합니다. 실제 환자 정보는 사용하지 않습니다.","Exterior walk only. No real patient information."),
park:L("공원 산책 도장을 받았습니다.","Park walk stamp collected."),
metro:L("혜화역 방문 도장을 받았습니다.","Hyehwa visit stamp collected."),
theater:L("가상 공연의 리허설을 구경했습니다.","Watched a fictional rehearsal."),
cafe:L("공연 전 가상 커피 한 잔!","A fictional coffee before the show!")
};
function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(raf);listeners.abort();keys.clear();const geo=new Set(),mat=new Set(),tex=new Set();if(scene)scene.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){mat.add(m);if(m.map)tex.add(m.map)}});for(const t of tex)t.dispose();for(const m of mat)m.dispose();for(const g of geo)g.dispose();if(renderer){renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}scene=null;renderer=null;camera=null}
function start(){
const T=window.THREE;if(!T)throw Error("Three.js unavailable");
$("progress").value=1;
renderer=new T.WebGLRenderer({antialias:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));document.body.append(renderer.domElement);
scene=new T.Scene();scene.background=new T.Color(0xd9e6e7);scene.fog=new T.Fog(0xd9e6e7,90,240);
camera=new T.PerspectiveCamera(47,1,.1,350);scene.add(new T.HemisphereLight(0xffffff,0x747e69,2));const sun=new T.DirectionalLight(0xffecd5,2);sun.position.set(-50,90,30);scene.add(sun);
const unit=new T.BoxGeometry(1,1,1), mats=new Map();
function box(x,y,z,w,h,d,color){if(!mats.has(color))mats.set(color,new T.MeshLambertMaterial({color}));const m=new T.Mesh(unit,mats.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);scene.add(m);return m}
box(0,-.3,0,180,.6,226,0xb8b9a8);box(20,.02,0,19,.08,224,0x62696b);box(-35,.03,-22,100,.08,12,0xa7aaa0);
box(-35,.03,34,100,.08,10,0xa7aaa0);box(7,.04,0,5,.09,222,0xcfcac0);box(33,.04,0,5,.09,222,0xcfcac0);
for(const s of SITES){
if(s.h){box(s.x,s.h/2,s.z,s.w,s.h,s.d,s.color);box(s.x,s.h+.25,s.z,s.w+.4,.5,s.d+.4,0x8f9189);
for(let f=3;f<s.h-1;f+=3.4)for(let x=-s.w/2+3;x<s.w/2-1;x+=4)box(s.x+x,f,s.z+s.d/2+.03,2.3,1.5,.08,0x557b83)
}else{box(s.x,.05,s.z,s.w,.1,s.d,s.color);if(s.id==="park")for(let i=0;i<9;i++){let x=s.x+(i%3-1)*14,z=s.z+(Math.floor(i/3)-1)*14;box(x,1.1,z,.55,2.2,.55,0x806246);box(x,3,z,4.5,3.5,4.5,0x426e48)}}
}
for(let z=-96;z<=96;z+=24){box(8,2.7,z,.15,5.4,.15,0x555f60);box(9,5.25,z,2,.16,.55,0x566263)}
const avatar=box(p.x,1,p.z,.85,2,.85,0x295c80);
$("progress").value=2;const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/Math.max(innerHeight,1);camera.updateProjectionMatrix()};resize();
const on=(obj,event,fn)=>obj.addEventListener(event,fn,{signal:listeners.signal});
on(window,"resize",resize);on(window,"blur",()=>keys.clear());on(window,"pagehide",e=>{keys.clear();cancelAnimationFrame(raf);raf=0;if(!e.persisted)dispose()});
on(window,"pageshow",e=>{if(e.persisted&&!disposed&&!raf){last=performance.now();raf=requestAnimationFrame(frame)}});
on(renderer.domElement,"webglcontextlost",e=>{e.preventDefault();failure()});
const keyOf=k=>({arrowup:"w",arrowdown:"s",arrowleft:"a",arrowright:"d"}[k.toLowerCase()]||k.toLowerCase());
on(window,"keydown",e=>{if(e.target instanceof HTMLButtonElement&&e.key==="Enter")return;const k=keyOf(e.key);if("wasd".includes(k)&&k.length===1){e.preventDefault();keys.add(k)}else if(k==="e"&&!e.repeat)interact()});
on(window,"keyup",e=>keys.delete(keyOf(e.key)));
for(const b of document.querySelectorAll("[data-dir]")){const k=b.dataset.dir;on(b,"pointerdown",e=>{b.setPointerCapture(e.pointerId);keys.add(k)});for(const ev of ["pointerup","pointercancel","lostpointercapture"])on(b,ev,()=>keys.delete(k))}
function interact(){const s=nearest(SITES,p);if(!s)return;if(s.id==="shuttle"){location.assign($("return").href);return}recordVisit(s.id);$("notice").textContent=notes[s.id]||"";showCount()}
on($("action"),"click",interact);let last=performance.now(),previous=null;
function frame(now){if(disposed)return;const dt=Math.min(.05,(now-last)/1000);last=now;let dx=Number(keys.has("d"))-Number(keys.has("a")),dz=Number(keys.has("s"))-Number(keys.has("w")),n=Math.hypot(dx,dz);if(n)Object.assign(p,move(SITES,p,dx/n*dt*9,dz/n*dt*9));avatar.position.set(p.x,1,p.z);camera.position.set(p.x+18,28,p.z+29);camera.lookAt(p.x,0,p.z-5);const s=nearest(SITES,p);if(s!==previous){previous=s;$("location").textContent=s?(en?s.en:s.ko):L("대학로 산책","Daehak-ro walk");$("action").disabled=!s;$("action").textContent=s?.id==="shuttle"?L("E 관악행","E to Gwanak"):L("E 둘러보기","E Explore")}
renderer.render(scene,camera);raf=requestAnimationFrame(frame)}
$("status").textContent=L("WASD / 방향키 또는 화면 버튼으로 이동","Move with WASD, arrows or touch controls");$("progress").value=3;$("progress").hidden=true;showCount();$("return").hidden=true;previous=undefined;raf=requestAnimationFrame(frame);
}
try{start()}catch(e){failure();console.error("Yeongeon preview unavailable")}
