/* 사람 캐릭터 (campus-avatar.js)
   플레이어, NPC, 등산객, 함께하기 상대, 실내 손님이 모두 KO-OP(yj-yu/koreaworld-rpg) 아바타를 쓴다.
   몸, 동작, 꾸미기 창은 koop/ 안의 KO-OP 모듈 그대로이고(출처와 라이선스는 koop/SOURCE.md), 캠퍼스에 붙이는 일은 koop/campus.js가 한다.
   이 파일은 그 모듈을 불러오고 window.CampusAvatar를 다른 모듈에 내준다. 꾸미기 창은 V 키. */
(function(){
"use strict";
const T=window.THREE;if(!T)return;
const SRC=document.currentScript&&document.currentScript.src||location.href;
const low=()=>!!(window.RoomPreview?.low||["low","ultralow"].includes(window.GFX?.tier)||/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent));
let core=null,status="loading",error="";
const ready=[];
function loadGltf(){
 if(T.GLTFLoader)return Promise.resolve();
 return new Promise((ok,fail)=>{const s=document.createElement("script");s.src=new URL("gltf-loader.js",SRC).href;s.onload=ok;s.onerror=()=>fail(Error("gltf-loader"));document.head.appendChild(s);});
}
function start(G,preview){
 loadGltf().then(()=>import(new URL("./koop/campus.js",SRC).href)).then(m=>m.createCampusAvatars(G,{THREE:T,low,preview})).then(c=>{
  core=c;return c.mgr.ensureReady();
 }).then(ok=>{
  status=ok?"ready":"failed";if(core&&!preview)window.KoopCampusNPC={beginFrame:core.beginFrame,walk:core.walk};
  for(const f of ready.splice(0))try{f();}catch(_){}
 }).catch(e=>{status="failed";error=String(e?.message||e);console.warn("[CampusAvatar]",error);});
}
const whenReady=f=>{if(core&&status==="ready")f();else ready.push(f);};
const busyUi=()=>!!document.querySelector("dialog[open]")||!!window.GameMenu?.isOpen;

window.CampusAvatar={
 get status(){return status;},get error(){return error;},
 get attached(){return !!(core&&status==="ready");},
 get profile(){return core?.mgr.profile||null;},
 get clip(){return core?.mgr.clip||null;},
 get isOpen(){return !!core?.mgr.wardrobeOpen;},
 get wardrobeOpen(){return !!core?.mgr.wardrobeOpen;},
 get dressed(){return core?core.dressed:[];},
 get presets(){return core?.mgr.presets||[];},get parts(){return core?.mgr.parts||[];},
 // 함께하기: KO-OP 꾸미기 토큰 하나(16자)를 av1에 싣는다. 서버는 [a-z0-9]{2,16}만 받는다
 netLook(){const t=core?.mgr.onlineToken?.();return t?{av1:t}:null;},
 decode(t){return core?.mgr.untok(t)||null;},
 step(dt){core?.step?.(dt);},
 frameCamera(cam){core?.frameCamera?.(cam);},
 roomActor(visitor){return core?core.roomActor(visitor):Promise.resolve(null);},
 apply(raw){return core?core.mgr.apply(raw,true):Promise.resolve(false);},
 open(){if(busyUi())try{window.GameMenu?.close?.();}catch(_){}whenReady(()=>{if(!core.mgr.wardrobeOpen)core.mgr.toggleWardrobe(true);});},
 close(){if(core?.mgr.wardrobeOpen)core.mgr.toggleWardrobe(false);},
 toggle(){if(core?.mgr.wardrobeOpen)this.close();else this.open();},
 wave(){core?.mgr.wave();}
};
addEventListener("keydown",e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key.toLowerCase()!=="v")return;
 if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||"")||document.activeElement?.isContentEditable)return;
 if(window.Vehicles?.wantsV?.(e)||!window.__g||document.getElementById("loading")?.hidden===false)return;
 e.preventDefault();window.CampusAvatar.toggle();
});
if(window.RoomPreview){start({},true);return;}
const wait=setInterval(()=>{const G=window.__g;if(G&&G.P&&G.P.obj&&G.scene&&G.camera){clearInterval(wait);start(G,false);}},150);
})();
