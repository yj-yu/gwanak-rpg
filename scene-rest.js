/* SceneRest. Cache unchanged matrices and rotate updates for hidden or
   batched branches. Keep original child arrays outside the main render.
   Load after Three. ?rest=0 disables it. See tests/scene-lists.cjs. */
(function(){
"use strict";
const T=window.THREE;const API=window.SceneRest={off:!T||new URLSearchParams(location.search).get("rest")==="0",frame:0,skipped:0};
if(API.off)return;
const P=T.Object3D.prototype,add=P.add;
// The identity snapshot is read only. Detach on the first local change.
const identity=[0,0,0,0,0,0,1,1,1,1,1,1];
P.updateMatrix=function(){
  const p=this.position,q=this.quaternion,s=this.scale,c=this.__rest;
  if(c){
    if(c[0]===p.x&&c[1]===p.y&&c[2]===p.z&&c[3]===q._x&&c[4]===q._y&&c[5]===q._z&&c[6]===q._w&&c[7]===s.x&&c[8]===s.y&&c[9]===s.z){
      const m=this.matrix.elements;if(m[12]===p.x&&m[13]===p.y&&m[14]===p.z&&m[0]===c[10]&&m[5]===c[11])return;// 누가 matrix 를 직접 바꿨으면 원래처럼 덮어쓴다
    }
  }
  this.matrix.compose(p,q,s);this.matrixWorldNeedsUpdate=true;const m=this.matrix.elements;
  if(!c||c===identity){
    this.__rest=p.x===0&&p.y===0&&p.z===0&&q._x===0&&q._y===0&&q._z===0&&q._w===1&&s.x===1&&s.y===1&&s.z===1?
      identity:[p.x,p.y,p.z,q._x,q._y,q._z,q._w,s.x,s.y,s.z,m[0],m[5]];
    return;
  }
  c[0]=p.x;c[1]=p.y;c[2]=p.z;c[3]=q._x;c[4]=q._y;c[5]=q._z;c[6]=q._w;c[7]=s.x;c[8]=s.y;c[9]=s.z;c[10]=m[0];c[11]=m[5];
};
P.updateMatrixWorld=function(force){
  if(!force&&this.visible===false&&this.parent!==null&&!this.isCamera&&!this.isLight&&((API.frame+this.id)&15)!==0){this.__stale=true;return;}
  if(this.__stale===true){this.__stale=false;force=true;}
  if(this.matrixAutoUpdate)this.updateMatrix();
  if(this.matrixWorldNeedsUpdate||force){
    if(this.parent===null)this.matrixWorld.copy(this.matrix);else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix);
    this.matrixWorldNeedsUpdate=false;force=true;
  }
  const c=this.children;for(let i=0,l=c.length;i<l;i++){const o=c[i];if(o.matrixWorldAutoUpdate===true||force===true)o.updateMatrixWorld(force);}
};
// A detail can arrive under an entirely batched branch without changing
// scene.children. Wake that branch before the next render.
P.add=function(o){
  if(API.left&&this.parent&&arguments.length===1){
    let root=this;while(root.parent&&!root.parent.isScene)root=root.parent;
    if(root.__sleepAt!==undefined&&root.__sleepAt===root.parent?.__at)root.parent.__n=-1;
  }
  for(let i=0;i<arguments.length;i++){const a=arguments[i];if(a&&a.isObject3D)a.matrixWorldNeedsUpdate=true;}return add.apply(this,arguments);};
/* 짧은 목록 */
const B=T.WebGLRenderer;
function idle(o){// 아래까지 모두 묶음이 대신 그리는 고정 메시인가(static-batch.js 의 가림 표시)
  if(o.isLight||o.isCamera||o.isSkinnedMesh)return false;if((o.isMesh||o.isLine||o.isPoints||o.isSprite)&&o.layers.__veiled!==true)return false;
  const c=o.children;if(c.length>6||!c.length&&!o.isMesh)return false;for(let i=0;i<c.length;i++)if(c[i].visible===false||!idle(c[i]))return false;return true;}
// Partition visible, hidden and batched branches.
function shorten(s){
  // Overwrite existing slots before trimming. Drop removed objects even when a list empties.
  const f=s.children,a=s.__short||[],b=s.__left||[],h=s.__hid||[];
  let keep=0,left=0,hide=0;
  for(let i=0;i<f.length;i++){
    const o=f[i];
    if(o.isLight||o.isCamera)a[keep++]=o;
    else if(o.visible===false)h[hide++]=o;
    else if(idle(o)){o.__sleepAt=API.frame;b[left++]=o;}
    else a[keep++]=o;
  }
  a.length=keep;b.length=left;h.length=hide;
  s.__short=a;s.__left=b;s.__hid=h;s.__at=API.frame;s.__n=f.length;s.__last=f[f.length-1];
  API.left=left;API.kept=keep;API.hidden=hide;
}
// r160 installs one dispose function per GPU cache. Objects can be off the
// scene (reflections, wardrobe, batched originals) when the device is lost.
// Index by function, never by a strong reference to the object or owner.
function watchDevice(r){
  let bags;
  const events=T.EventDispatcher.prototype,listen=events.addEventListener;
  const cutout=m=>m.alphaTest>0&&(m.map||m.alphaMap);
  events.addEventListener=function(type,f){
    if(type==="dispose"&&(this.isBufferGeometry||this.isInstancedMesh||this.isRenderTarget||
      this.isMaterial&&cutout(this))&&!this.hasEventListener(type,f)){
      let bag=bags.get(f);
      if(!bag)bags.set(f,bag=[]);
      if(bag.length>=(bag.limit||256)){
        let n=0;
        const seen=new Set();
        for(const w of bag){
          const o=w.deref();
          if(o&&!seen.has(o)&&o.hasEventListener(type,f)){seen.add(o);bag[n++]=w;}
        }
        bag.length=n;bag.limit=Math.max(256,n*2);
      }
      bag.push(new WeakRef(this));
    }
    return listen.call(this,type,f);
  };
  const detach=API.detach=f=>{
    const bag=bags.get(f);
    if(!bag)return;
    for(const w of bag)w.deref()?.removeEventListener("dispose",f);
    bags.delete(f);
  };
  // Learn these two function identities on real uploads. The first target
  // with one listener and a framebuffer belongs unambiguously to this device.
  const set=r.setRenderTarget,shadow=P.onBeforeShadow;
  let target,depth;
  function sole(o){
    let found;
    for(const f of o?._listeners?.dispose||[])if(bags.has(f)){
      if(found)return;
      found=f;
    }
    return found;
  }
  function bind(t){
    const result=set.apply(this,arguments);
    if(t&&r.properties.get(t).__webglFramebuffer&&(target=sole(t))&&r.setRenderTarget===bind)r.setRenderTarget=set;
    return result;
  }
  // Three has installed a depth-clone listener on this alpha-cutout
  // material immediately before onBeforeShadow. Leave ambiguous cases alone.
  function caster(owner,o,camera,light,g,d,group){
    if(owner===r&&!o.customDepthMaterial&&!o.customDistanceMaterial&&(d?.isMeshDepthMaterial||d?.isMeshDistanceMaterial)){
      const m=group?o.material[group.materialIndex]:o.material;
      if(m&&cutout(m)&&(depth=sole(m))&&P.onBeforeShadow===caster)P.onBeforeShadow=shadow;
    }
    return shadow.apply(this,arguments);
  }
  function learn(){
    bags=new WeakMap();
    if(r.setRenderTarget===set)r.setRenderTarget=bind;
    if(P.onBeforeShadow===shadow)P.onBeforeShadow=caster;
  }
  learn();
  r.domElement.addEventListener("webglcontextlost",()=>{
    detach(target);detach(depth);target=depth=null;
  });
  r.domElement.addEventListener("webglcontextrestored",learn);
}
class Renderer extends B{constructor(p){super(p);
  if(this.domElement?.id==="c"&&typeof WeakRef==="function")watchDevice(this);
  const inner=this.render;this.render=function(s,c){
  // A scheduled pass can run after the device stops but before the loss event.
  if(this.getContext().isContextLost()||window.__gwCtxLost&&this.domElement.id==="c")return;
  if(API.main!==c||c.layers.__view!==true||!s.isScene||s.__full)return inner.call(this,s,c);
  const f=s.children;
  // Check moved roots now and a rotating eighth of their descendants.
  for(let i=0,b=s.__left||[],k=API.frame&7;i<b.length;i++){const o=b[i],r=o.__rest,p=o.position,q=o.quaternion;if((i&7)===k||o.matrixWorldNeedsUpdate||r&&o.matrixAutoUpdate&&(r[0]!==p.x||r[1]!==p.y||r[2]!==p.z||
      r[3]!==q._x||r[4]!==q._y||r[5]!==q._z||r[6]!==q._w||r[7]!==o.scale.x||r[8]!==o.scale.y||r[9]!==o.scale.z))o.updateMatrixWorld();}
  API.before?.(this,s,c);
  let old=s.__n!==f.length||s.__last!==f[f.length-1]||((API.frame-s.__at)&1048575)>=12;
  if(!old)for(let i=0,h=s.__hid;i<h.length;i++)if(h[i].visible!==false){old=true;break;}if(old)shorten(s);
  for(let i=API.frame&15,h=s.__hid;i<h.length;i+=16)h[i].updateMatrixWorld();
  s.__full=f;s.children=s.__short;try{return inner.call(this,s,c);}finally{s.children=f;s.__full=null;}};}}
T.WebGLRenderer=Renderer;
// Apply edits to the full list during render.
const cut=P.remove,addAll=P.add;
P.add=function(){if(!this.__full)return addAll.apply(this,arguments);const s=this.children;this.children=this.__full;this.__n=-1;try{return addAll.apply(this,arguments);}finally{this.children=s;}};
P.remove=function(){if(!this.__full)return cut.apply(this,arguments);const s=this.children;this.children=this.__full;this.__n=-1;try{return cut.apply(this,arguments);}finally{this.children=s;}};
API.touch=s=>{if(s)s.__n=-1;};// 묶음이 풀렸을 때처럼 바로 다시 나눠야 할 때
const S=T.Scene.prototype.updateMatrixWorld;T.Scene.prototype.updateMatrixWorld=function(f){API.frame=(API.frame+1)&1048575;return S.call(this,f);};
})();
