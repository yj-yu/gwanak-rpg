// Check the real arrival and camera hooks with a controlled clock.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const source = fs.readFileSync('tour.js','utf8');
const i=source.indexOf('const pendingStamps=')>=0?source.indexOf('const pendingStamps='):source.indexOf('function captureNext('), j=source.indexOf('const LIS=',i);
assert.ok(i>=0 && j>i);
const start = new Function('G','P','S','document','setTimeout','requestAnimationFrame','capture',`
 const RND=()=>G.renderer, window=capture?.window||{}, ppOpen=false;
 const LM=[], skip=()=>{}, save=skip, checkRoutes=skip, updateQuest=skip, showStamp=skip, dprog=skip;
 const isTodayLM=()=>false, tp=skip, emit=skip, snd=skip, lmById=()=>({rare:2,name:'자하연'});
 const seasonNow=()=>'spring', today=()=>1;
 const blitCanvas=capture?.blit||((src,w,h)=>({toDataURL:()=>src.image+'-'+w+'x'+h}));
 `+source.slice(i,j)+'\n return stampNow;');
function setup(pair=false,capture){
  let now=0, frames=[];
  const timers=[], listeners=new Set(), timer=(f,ms)=>timers.push({at:now+ms,f});
  const advance=ms=>{
    const end=now+ms;
    while(timers.sort((a,b)=>a.at-b.at)[0]?.at<=end) {
      const t=timers.shift(); now=t.at; t.f();
    }
    now=end;
  };
  const frame=()=>{const list=frames;frames=[];for(const f of list)f(now);};
  const document={hidden:false,addEventListener:(e,f)=>listeners.add(f), removeEventListener:(e,f)=>listeners.delete(f)};
  const S={labels:true,stamps:{}}, player={};
  const orig=function(scene,camera){this.domElement.image=scene.tag+'-'+camera.tag;return 17;};
  const renderer={domElement:{},render:orig,getRenderTarget(){return this.offscreen||null}};
  const G={scene:{tag:'campus'},camera:{tag:'player'},renderer,dayIdx:()=>0,t:560,badge:()=>{}};
  const stamp=start(G,()=>player,S,document,timer,f=>frames.push(f),capture);
  assert.equal(stamp('jaha'),true);
  assert.equal(stamp('jaha'),false);
  if(pair)assert.equal(stamp('ojak'),true);
  advance(900);
  const draw=()=>assert.equal(renderer.render(G.scene,G.camera),17);
  const restored=()=>{assert.equal(renderer.render,orig);assert.equal(listeners.size,0);};
  const hide=()=>{document.hidden=true;for(const f of listeners)f()};
  return {advance,frame,hide,S,G,renderer,player,draw,restored};
}
for(const delay of [80,3500]){
  const {advance,frame,S,G,renderer,draw,restored}=setup();
  renderer.render({tag:'mirror'},G.camera);
  renderer.render(G.scene,{tag:'other'});
  renderer.offscreen={};draw();renderer.offscreen=null;
  advance(delay);
  frame();draw();frame();advance(100);
  restored();
  assert.equal(S.stamps.jaha.img,'campus-player-240x150','capture the first real game frame after '+delay+'ms');
  console.log('PASS arrival after '+delay+'ms');
}
{
  const {S,advance,frame,restored}=setup();
  advance(2000);frame();frame();advance(2000);
  assert.equal(S.stamps.jaha.img,null);
  restored();
}
{
  const {S,hide,draw,advance,restored}=setup();
  hide();draw();advance(500);
  assert.equal(S.stamps.jaha.img,null);
  restored();
}
for(const resetBeforeFrame of [true,false]){
  const {S,advance,draw,restored}=setup();
  if(!resetBeforeFrame)draw();
  S.stamps={jaha:{img:'another visit'}};
  if(resetBeforeFrame)draw();
  advance(200);
  assert.equal(S.stamps.jaha.img,'another visit');
  restored();
}
console.log('PASS unrelated renders, backgrounding, abandoned capture, replaced stamp');

{
  const {S,advance,draw,restored}=setup(true);
  draw(); advance(120);
  assert.equal(S.stamps.jaha.img,'campus-player-240x150');
  assert.equal(S.stamps.ojak.img,S.stamps.jaha.img);
  restored();
  console.log('PASS two nearby stamps release the renderer');
}

for(const replace of [false,true]){
  let n=0,commit,accept;
  const capture={
    window:{FileReader:class {
      readAsDataURL(b){commit=()=>{this.result='data:image/jpeg;base64,'+b.id;this.onload();};}
    }},
    blit(src,w,h){
      const id=src.image+'-'+w+'x'+h;
      return {
        toDataURL(){assert.fail('synchronous photo on the main thread');},
        toBlob(done,type,q){
          assert.equal(type,'image/jpeg');assert.equal(q,.7);
          n++;accept=()=>done({id});
        }
      };
    }
  };
  const {draw,restored,S,advance}=setup(true,capture);
  draw();restored();advance(120);
  assert.equal(n,1,'one encode for stamps on the same frame');
  assert.equal(S.stamps.jaha.img,null);
  accept();
  if(replace)S.stamps.jaha={img:'another visit'};
  commit();
  const image='data:image/jpeg;base64,campus-player-240x150';
  assert.equal(S.stamps.jaha.img,replace?'another visit':image);
  assert.equal(S.stamps.ojak.img,image);
}
console.log('PASS shared async stamp image and a replaced visit during the file read');
// The local path retains its input on startup errors, a failed transfer, a
// decoding failure or a lost reply. Late replies must not replace a visit.
for(const fail of ["","constructor","transfer","error","decode","timeout"]){
  let w,local=0,ended=0,closed=0,released=0,handed=0;
  const bitmap={id:"",close(){closed++;}};
  const capture={
    window:{
      clearTimeout(){},
      URL:{createObjectURL:()=>"local",revokeObjectURL(url){assert.equal(url,"local");released++;}},
      OffscreenCanvas:class{
        constructor(x,y){assert.deepEqual([x,y],[240,150]);}
        getContext(){return {drawImage(c){bitmap.id=c.id;}};}
        transferToImageBitmap(){return bitmap;}
        convertToBlob(){}
      },
      Worker:class{
        constructor(){if(fail==="constructor")throw Error("blocked");w=this;}
        postMessage(v,group){
          assert.equal(v,bitmap);assert.equal(group[0],v);
          if(fail==="transfer")throw Error("transfer");
          handed++;
        }
        terminate(){ended++;}
      },
      FileReader:class{readAsDataURL(b){this.result=b.id;this.onload();}}
    },
    blit(src,width,height){
      return {id:src.image,width,height,toBlob(reply){local++;reply({id:this.id+"-fallback"});}};
    }
  };
  const {draw,restored,S,advance}=setup(true,capture);
  draw();restored();advance(150);
  assert.equal(handed,["constructor","transfer"].includes(fail)?0:1);
  S.stamps.jaha={img:"newer"};
  if(!fail)w.onmessage({data:bitmap.id+"-worker"});
  if(fail==="error")w.onerror({});
  if(fail==="decode")w.onmessage({data:null});
  advance(6500);
  w?.onmessage?.({data:"late"});
  assert.equal(ended,fail==="constructor"?0:1);
  assert.equal(released,1);
  assert.equal(closed,fail==="transfer"?1:0);
  assert.equal(local,fail?1:0);
  assert.equal(S.stamps.ojak.img,"campus-player-"+(fail?"fallback":"worker"));
  assert.equal(S.stamps.jaha.img,"newer");
}
console.log('PASS stamp worker and five fallback paths');
