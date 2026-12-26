/* 브라우저 없는 방 시험에서 rooms-look.js 대신 쓰는 대역. 부품과 표면 결은 그리지 않고 부르는 자리만 받아 준다.
   window.RoomLook=require("./room-tools.cjs")(window); */
"use strict";
module.exports=window=>{
  const T=window.THREE,none={set(){},hide(){}};
  return {
    tools(c,r){
      const mats=new Map();r.parts=[];
      c.part=(id,x,y,z,o={})=>{for(const v of [x,y,z])if(!Number.isFinite(v))throw Error("부품 자리 "+id);r.parts.push({id,x,y,z,o});return none;};
      c.partMesh=()=>new T.Mesh(new T.BoxGeometry(.2,.2,.2),new T.MeshStandardMaterial());
      c.surf=(name,o={})=>{const k=name+JSON.stringify(o);if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial());return mats.get(k);};
      c.window=c.lamp=(...a)=>{for(const v of a.slice(0,5))if(!Number.isFinite(v))throw Error("창이나 등의 자리");};
    },
    finish(){},release(){},frame(){},needs:()=>false
  };
};
