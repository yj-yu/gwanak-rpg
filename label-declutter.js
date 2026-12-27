/* 이름표 겹침 정리 (label-declutter.js) — window.LabelDeclutter
   사용자 2026-12-07 "UI를 현대적으로 잘 닦아": 정류장 이름, 등산로 글씨판, NPC 말풍선이 한 자리에 포개져 읽을 수 없었다.
   - makeLabel로 만든 글씨판(userData.informationLabel)을 화면 좌표로 옮겨, 겹치면 우선순위가 낮은 쪽을 흐리게 감춘다.
     우선순위: 말풍선(사람이 지금 하는 말) > 가까운 글씨판 > 먼 글씨판.
   - visible과 레이어는 건드리지 않는다(다른 모듈과 Labels 끄기가 쓴다). material.opacity만 0과 1 사이로 부드럽게 바꾼다.
   - 가볍게: 글씨판 목록은 2초마다, 겹침 계산은 0.15초마다 한 번. ?declutter=0 끄기. */
(function(){
"use strict";
if(window.LabelDeclutter||/[?&]declutter=0/.test(location.search))return;
const API=window.LabelDeclutter={on:true,list:[],hidden:0};
let G=null,list=[],lastScan=0,lastLay=0,lastSceneN=-1,fading=false;
let v=null,scale=null;
const boxes=[],kept=[];
const byDistance=(a,b)=>a.p-b.p;
function scan(){list=[];G.scene.traverse(o=>{if(o.isSprite&&o.userData&&o.userData.informationLabel&&o.material&&o.material.transparent)list.push(o);});API.list=list;fading=true;}
function shown(o){if(!o.material.visible)return false;for(let p=o;p;p=p.parent)if(!p.visible)return false;return o.layers.test(G.camera.layers);}
function layout(){const cam=G.camera,H=innerHeight,W=innerWidth,f=H/(2*Math.tan((cam.fov||50)*Math.PI/360));let n=0;
  for(const o of list){const d=o.userData;if(!o.parent||!shown(o)){if(d.rfWant!==1){d.rfWant=1;fading=true;}continue;}
    o.getWorldPosition(v);const dist=v.distanceTo(cam.position);v.project(cam);
    if(v.z>1||v.z<-1||v.x<-1.2||v.x>1.2||v.y<-1.2||v.y>1.2){if(d.rfWant!==1){d.rfWant=1;fading=true;}continue;}
    // getWorldPosition already updated this sprite and its parents.
    const m=o.matrixWorld;
    scale.setFromMatrixScale(m);
    if(m.determinant()<0)scale.x=-scale.x;
    const h=scale.y/dist*f,w=scale.x/dist*f;
    if(h<6){if(d.rfWant!==1){d.rfWant=1;fading=true;}continue;}
    const x=(v.x+1)/2*W,y=(1-v.y)/2*H,bubble=!!(o.parent&&o.parent!==G.scene&&o.position.y>2);
    const b=boxes[n]||(boxes[n]={});n++;
    b.o=o;b.x0=x-w/2;b.x1=x+w/2;b.y0=y-h/2;b.y1=y+h/2;b.p=dist-(bubble?60:0);}
  boxes.length=n;boxes.sort(byDistance);let hid=0;
  for(const b of boxes){
    let w=1;
    for(const k of kept)if(b.x0<k.x1-4&&b.x1>k.x0+4&&b.y0<k.y1-2&&b.y1>k.y0+2){w=0;break;}
    const d=b.o.userData;b.o=null;
    if(d.rfWant!==w){d.rfWant=w;fading=true;}
    if(w)kept.push(b);else hid++;}
  kept.length=0;
  API.hidden=hid;}
function fade(dt){if(!fading&&API.on)return;const k=Math.min(1,dt*10);let any=false;for(const o of list){const d=o.userData,want=API.on?(d.rfWant??1):1,m=o.material;
  if(d.rfA==null)d.rfA=1;if(Math.abs(d.rfA-want)<.01){if(d.rfA!==want){d.rfA=want;m.opacity=want;}continue;}d.rfA+=(want-d.rfA)*k;m.opacity=d.rfA;any=true;}fading=any;}
let prev=performance.now();
function loop(){const t=performance.now(),dt=Math.min(.1,(t-prev)/1000);prev=t;
  if(!document.hidden&&G&&G.scene&&G.camera){try{const sn=G.scene.children.length;if((sn!==lastSceneN&&t-lastScan>1000)||t-lastScan>6000){lastScan=t;lastSceneN=sn;scan();}if(t-lastLay>150){lastLay=t;layout();}fade(dt);}catch(e){if(!API._e){API._e=1;console.warn("[LabelDeclutter]",e);}}}
  requestAnimationFrame(loop);}
(function boot(){G=window.__g;if(!G||!G.scene||!G.camera||!window.THREE)return setTimeout(boot,700);v=new THREE.Vector3();scale=new THREE.Vector3();requestAnimationFrame(loop);})();
})();
