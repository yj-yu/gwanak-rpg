"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
// Exercise the main renderer's real texture hook, pending count and
// background upload decision. The renderer has never seen the room.
module.exports=function campusUploads(T){
  const md=fs.readFileSync(require.resolve("../mem-diet.js"),"utf8");
  const part=(a,b)=>{
    const i=md.indexOf(a),j=md.indexOf(b,i+1);assert(i>=0&&j>i);
    return md.slice(i,j);
  };
  return Function("T",`
    const API={},ST={},window={},canvasPacks=new WeakMap(),srcOf=new WeakMap();
    class HTMLCanvasElement{}
    let clock=0,early=0;
    const now=()=>clock,fast=false,LEAN=false,TIGHT=false,calm=10,packOK=true;
    const foldQ=[],folding=0,packing=0,requests=[];
    const R={properties:{get(){return {};}},
      initTexture(t){requests.push(t);}};
    ${part("const recs=new Set()","// The finalizer")}
    ${part("const prefetch=","/* ───────── 정점 배열")}
    return {
      roomTexture:API.roomTexture,
      pending:API.left,
      tries(t){
        clock+=5000;early=0;requests.length=0;
        const rec=recOf.get(t);if(rec)look(rec);
        return requests.length;
      }
    };
  `)(T);
};
