/* 쉬는 물체는 셈하지 않기 (scene-rest.js) window.SceneRest
   three.js 는 프레임마다 씬의 모든 물체(5천 개 안팎)의 자리 행렬을 새로 만든다. 거의 다 가만히 있는데도 휴대폰에서 매 프레임 몇 ms 가 든다.
   - 자리, 방향, 크기가 지난번과 같으면 행렬을 다시 만들지 않는다(부모가 움직였으면 곱셈만 다시 한다)
   - 숨은 물체의 아래쪽은 열여섯 프레임에 한 번만 본다. 다시 보이는 프레임에는 바로 전부 맞춘다
   결과는 원래와 같다. three.min.js 바로 뒤에 읽는다. ?rest=0 끄기. 점검 tests/static-batchtest.cjs */
(function(){
"use strict";
const T=window.THREE;const API=window.SceneRest={off:!T||new URLSearchParams(location.search).get("rest")==="0",frame:0,skipped:0};
if(API.off)return;
const P=T.Object3D.prototype,add=P.add;
P.updateMatrix=function(){
  const p=this.position,q=this.quaternion,s=this.scale,c=this.__rest;
  if(c){
    if(c[0]===p.x&&c[1]===p.y&&c[2]===p.z&&c[3]===q._x&&c[4]===q._y&&c[5]===q._z&&c[6]===q._w&&c[7]===s.x&&c[8]===s.y&&c[9]===s.z){
      const m=this.matrix.elements;if(m[12]===p.x&&m[13]===p.y&&m[14]===p.z&&m[0]===c[10]&&m[5]===c[11])return;// 누가 matrix 를 직접 바꿨으면 원래처럼 덮어쓴다
    }
  }
  this.matrix.compose(p,q,s);this.matrixWorldNeedsUpdate=true;const m=this.matrix.elements;
  const k=c||(this.__rest=new Float64Array(12));k[0]=p.x;k[1]=p.y;k[2]=p.z;k[3]=q._x;k[4]=q._y;k[5]=q._z;k[6]=q._w;k[7]=s.x;k[8]=s.y;k[9]=s.z;k[10]=m[0];k[11]=m[5];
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
P.add=function(o){for(let i=0;i<arguments.length;i++){const a=arguments[i];if(a&&a.isObject3D)a.matrixWorldNeedsUpdate=true;}return add.apply(this,arguments);};
const S=T.Scene.prototype.updateMatrixWorld;T.Scene.prototype.updateMatrixWorld=function(f){API.frame=(API.frame+1)&1048575;return S.call(this,f);};
})();
