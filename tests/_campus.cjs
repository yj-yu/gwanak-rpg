/* 브라우저 없이 실제 캠퍼스 땅과 길을 세운다: const w=await require("./_campus.cjs")()
   campus.json, 답사 자료, 산 표고, 체육시설, 건물 외곽선, roads.js 를 그대로 돌려 window.Roads 의 차도, 보도, 땅 높이가 게임과 같다.
   그리지는 않는다(캔버스와 그림은 빈 껍데기). 약 10초 */
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm"),zlib=require("zlib");
module.exports=async function(o={}){
  const ROOT=o.root||path.resolve(__dirname,".."),rd=f=>fs.readFileSync(path.join(ROOT,f.split("?")[0]),"utf8");
  // 무엇을 물어도 받아 주는 빈 껍데기(캔버스 붓, 그림 요소)
  const dummy=()=>{const f=function(){};return new Proxy(f,{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==="then"?undefined:k==="length"?0:k===Symbol.iterator?function*(){}:k in t&&typeof t[k]!=="function"?t[k]:t["_"+String(k)]??(t["_"+String(k)]=k==="getImageData"||k==="createImageData"?(a,b,W,H)=>({data:new Uint8ClampedArray((W||a||1)*(H||b||1)*4),width:W||a,height:H||b}):k==="measureText"?()=>({width:10}):dummy()),set:(t,k,v)=>{t["_"+String(k)]=v;return true;},apply:()=>dummy(),construct:()=>dummy()});};
  const el=()=>({style:{},dataset:{},classList:{add(){},remove(){},toggle(){},contains:()=>false},width:1,height:1,children:[],appendChild(){},append(){},remove(){},setAttribute(){},getAttribute:()=>null,addEventListener(){},removeEventListener(){},querySelector:()=>null,querySelectorAll:()=>[],getContext:()=>dummy(),toDataURL:()=>""});
  const errs=[],w={location:{search:"?"+(o.query||(o.low?"gfx=low":"gfx=high")),href:"http://x/",pathname:"/"},navigator:{userAgent:"node",webdriver:true,deviceMemory:8},
    document:Object.assign(el(),{hidden:false,readyState:"complete",body:Object.assign(el(),{dataset:{season:o.season||"spring"}}),head:Object.assign(el(),{appendChild(s){setTimeout(()=>s.onload&&s.onload(),0);}}),documentElement:el(),currentScript:null,createElement:el,createElementNS:el,getElementById:()=>null}),
    performance,URLSearchParams,URL,Blob,Response,DecompressionStream,TextDecoder,TextEncoder,setTimeout,clearTimeout,setInterval:f=>{timers.push(f);return timers.length;},clearInterval(){},requestAnimationFrame:f=>setTimeout(f,0),requestIdleCallback:f=>setTimeout(()=>f({timeRemaining:()=>50,didTimeout:false}),0),addEventListener(){},removeEventListener(){},innerWidth:1280,innerHeight:800,devicePixelRatio:1,matchMedia:()=>({matches:false,addEventListener(){}}),
    localStorage:{getItem:()=>null,setItem(){},removeItem(){}},Image:class{set src(v){setTimeout(()=>this.onload&&this.onload(),0);}decode(){return Promise.resolve();}},Path2D:class{lineTo(){}moveTo(){}closePath(){}},
    console:{log(){},info(){},debug(){},warn:(...a)=>errs.push(a.map(q=>q&&q.stack||q).join(" ")),error:(...a)=>errs.push(a.map(q=>q&&q.stack||q).join(" "))},
    fetch:async u=>{const f=path.join(ROOT,String(u).split("?")[0]);if(!fs.existsSync(f))return {ok:false,status:404,json:async()=>{throw Error("404 "+u);},arrayBuffer:async()=>{throw Error("404 "+u);}};const b=fs.readFileSync(f);return {ok:true,status:200,json:async()=>JSON.parse(b),text:async()=>b.toString("utf8"),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length),blob:async()=>b};}};
  const timers=w._timers=[];w.window=w.self=w.globalThis=w;vm.createContext(w);w._errs=errs;
  const run=f=>vm.runInContext(f==="roads.js"&&o.roadsSource||rd(f),w,{filename:f});w._run=run;
  run("three.min.js");const T=w.THREE;T.TextureLoader.prototype.load=function(u,ok){const t=new T.Texture();if(ok)setTimeout(()=>ok(t),0);return t;};
  w.pako={inflate:b=>{const u=zlib.gunzipSync(Buffer.from(b));return new Uint8Array(u.buffer.slice(u.byteOffset,u.byteOffset+u.length));}};
  for(const f of o.before||["building-geometry.js","sports-pad.js","mountain-terrain.js","pond-terrain.js","parking-917.js","parking-220.js","engineering-falls.js","road-survey.js","survey-data.js","survey.js"])try{run(f);}catch(e){errs.push(f+" "+(e&&e.stack||e));}
  // Opt in to the game's fetch hook and ground mounts for multiple surface levels.
  const D=o.mountSports?await (await w.fetch("campus.json")).json():JSON.parse(rd("campus.json"));
  if(o.mountSports)w.__isMobile=!!o.low;
  try{await w.MountainTerrain?.load();w.MountainTerrain?.applyCampus(D);}catch(e){errs.push("terrain "+(e&&e.stack||e));}
  for(const k of ["prepareStadium","prepareCourts","preparePracticeGround"])try{w.SportsPads?.[k]?.(D);}catch(e){errs.push(k+" "+(e&&e.stack||e));}
  w.Survey?.apply?.(D);
  // 본문(index.html)의 땅 높이, 보행로 폭, 건물 찾기 코드를 글자 그대로 옮겨 쓴다
  const H=rd("index.html"),cut=(a,b)=>{const i=H.indexOf(a),j=H.indexOf(b,i+1);if(i<0||j<0)throw Error("index.html 에서 못 찾음: "+(i<0?a:b));return H.slice(i,j);};
  w.D=D;w.scene=new T.Scene();
  vm.runInContext(`(()=>{const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
${cut("const [X0,Z0,X1,Z1]=D.bounds,GN=D.hm.n","function walkable(")}
${cut("const RW={trunk:12","\n")}
${cut("const walkwayWidths={path","\n")}
${cut("const surveyWays=window.CampusRoadSurvey","const modelTrails=")}
${o.mountSports?"const groundTex=null;"+cut("const gg=new THREE.PlaneGeometry(X1-X0,Z1-Z0,GN-1,GN-1);","const mountainGround="):`
const gg=new THREE.PlaneGeometry(X1-X0,Z1-Z0,GN-1,GN-1);gg.rotateX(-Math.PI/2);gg.translate((X0+X1)/2,0,(Z0+Z1)/2);
{const p=gg.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,campusHeight(p.getX(i),p.getZ(i)));}
const ground=new THREE.Mesh(gg,new THREE.MeshLambertMaterial());scene.add(ground);ground.updateMatrixWorld();try{practice?.mount?.(ground,(x,z)=>campusHeight(x,z,HV,true),BASE);}catch(e){console.warn("practice "+(e&&e.stack||e));}
`}
const B=[];D.b.forEach((b,i)=>{if(b.p.length<3)return;let minG=1e9,maxG=-1e9;for(const p of b.p){const h=hAt(p[0],p[1]);minG=Math.min(minG,h);maxG=Math.max(maxG,h);}
  let f=null;try{f=BuildingGeometry.shellProfile?.(b,minG,maxG,hAt,campusHeight);}catch(e){}const open=b.shelterType==="gazebo"||b.shelterType==="workshop"||b.layer>0,X=b.p.map(q=>q[0]),Z=b.p.map(q=>q[1]);
  const q={i,name:b.n,dong:b.d,al:b.al||[],p:b.p,c:b.c,h:b.h,H:b.h+maxG-minG,ground:minG,top:maxG+b.h,inCampus:b.in,door:null,collapsed:false,bb:[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)]};
  if(f?.postAt)q.postAt=f.postAt;if(f?.walkThrough)q.walkThrough=f.walkThrough;if(open)q.walkThrough=()=>true;B.push(q);});
const BYDONG=new Map();for(const b of B)if(b.dong){if(!BYDONG.has(b.dong))BYDONG.set(b.dong,b);for(const a of b.al)if(!BYDONG.has(a))BYDONG.set(a,b);}
${cut("function pip(x,z,pts){","\n")}
${cut("const GRID=40,bgrid=","\nlet TREES=null;")}
window.__g={scene,${o.mountSports?"ground,":""}D,B,BYDONG,BASE,hAt,buildingAt,NODES:[],ADJ:[],RAIN:{},campusTrees:{broad:{},pine:{}},camera:{position:new THREE.Vector3(0,30,0)},P:{obj:null},dayIdx:()=>28,t:28*1440+780,renderer:{capabilities:{isWebGL2:true,getMaxAnisotropy:()=>1},getPixelRatio:()=>1}};})()`,w,{filename:"index.html(땅, 건물)"});
  const mt=new Map(),plane=(a,b)=>new T.PlaneGeometry(a,b,4,4);
  w.WoodlandTrees={geometry:()=>{const g=plane(5,8);g.setAttribute("color",new T.Float32BufferAttribute(new Float32Array(100),4));return g;},material:k=>{if(!mt.has(k)){const m=new T.MeshLambertMaterial();m.name="woodland-"+k;mt.set(k,m);}return mt.get(k);}};
  run("roads.js");for(let i=0;i<6000&&!w.Roads.ready;i++)await new Promise(k=>setTimeout(k,10));if(w.Roads.error)throw Error("roads.js "+w.Roads.error);
  return Object.assign(w,{_D:D,_rd:rd,_T:T});
};
