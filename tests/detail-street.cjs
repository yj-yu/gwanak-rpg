// node tests/detail-street.cjs
// Inspect the actual vertices, before the delayed furniture swap or cleanup.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const detail=read("details.js"),assets=read("assets.js");
const a=assets.indexOf("const T=THREE;"),b=assets.indexOf("/* ───────── 사람",a);
const cut=detail.indexOf("/* 8)");
assert(a>=0&&b>a&&cut>0);
const lib=new Function("THREE",assets.slice(a,b)+
  "return {part,merge,box,cyl,BOX,CYL,CYL6,ICO,CONE,SPH,MAT,rnd,pick,setSeed:v=>{seed=v}}")(T);
const start=new Function("window","THREE","document","setTimeout","console",detail.slice(0,cut)+"\n}\n})();");
const quiet=new Proxy({},{get:()=>()=>{}});
function scene(options={}){
  const {late=false,fallback=false}=options;
  const group=new T.Scene(),queue=[];
  const G={scene:group,hAt:()=>33,standingHeight:(x,z)=>6+x*.0625+z*.04375,
    buildingAt:()=>false,STOPS:[],NAMED:[],LIBS:[],DORMS:[],LECTS:[],FOODS:[]};
  const R={ready:!late,off:fallback,isRoad:()=>false,isCrosswalk:()=>false,isSidewalk:()=>false,
    tennisBridge:{walkHeight:(x,z)=>x===22&&z===7.5?2:undefined}};
  const A={ready:true,_lib:lib,spots:{},propDoor:(_,b)=>b,_route:{len:100,at:x=>({x,z:0,dx:1,dz:0})}};
  options.custom?.(A,G,R);
  const w={ASSETS:A,__g:G,Roads:R};
  start(w,T,{createElement:()=>({getContext:()=>quiet})},f=>queue.push(f),{warn:(k,e)=>{throw e;}});
  if(late&&!fallback){
    assert.equal(group.children.length,0,"no props before paving is ready");
    assert.equal(queue.length,1);R.ready=true;queue.shift()();
  }
  assert.equal(queue.length,0);
  return {A,G,R};
}
function check(o){
  const {A,G,R}=scene(o);
  function find(x,z){
    const g=G.scene.children.find(g=>g.isGroup&&Math.hypot(g.position.x-x,g.position.z-z)<1e-6);
    assert(g,"interaction point matches visible sign");g.updateMatrixWorld(true);return g;
  }
  assert.equal(A.spots.dirsign.length,6);assert.equal(A.spots.banner.length,5);
  for(const [x,z] of A.spots.dirsign){
    const g=find(x,z);
    const foot=new T.Box3().setFromObject(g.children[0]).min.y;
    assert(Math.abs(foot-(R.tennisBridge.walkHeight(x,z)??G.standingHeight(x,z)))<.001,"direction post touches the path beside the bridge or the finished pavement");
  }
  for(const [x,z,label] of A.spots.banner){
    assert(label);
    const g=find(x,z),p=g.children[0].geometry.attributes.position;
    for(const side of [-1,1]){
      let low=Infinity,high=-Infinity;
      const pt=new T.Vector3(2.4*side,0,0).applyMatrix4(g.matrixWorld);
      for(let i=0;i<p.count;i++)if(side*p.getX(i)>0){const h=p.getY(i)+g.position.y;low=Math.min(low,h);high=Math.max(high,h);}
      assert(Math.abs(low-G.standingHeight(pt.x,pt.z))<.001,"both banner posts follow the slope");
      assert(Math.abs(high-(g.position.y+3.2))<.001,"level top");
    }
  }
}
check({});check({late:true});check({late:true,fallback:true});
console.log("PASS signs, both banner feet, interaction points and delayed pavement");
