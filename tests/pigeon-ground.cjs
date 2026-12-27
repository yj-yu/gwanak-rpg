// node tests/pigeon-ground.cjs
// Use the actual bird models and animation loop. Two courtyards are farther
// apart than the culling distance and sit above and below the original hill.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const read=f=>fs.readFileSync(require.resolve("../"+f),"utf8");
const detail=read("details.js"),assets=read("assets.js");
const a=assets.indexOf("const T=THREE;"),b=assets.indexOf("/* ───────── 사람",a);
assert(a>=0&&b>a);
const lib=new Function("THREE",assets.slice(a,b)+
  "return {part,merge,box,cyl,ICO,CONE,MAT,rnd,pick,setSeed:v=>{seed=v}}")(T);
const i=detail.indexOf("let kickRows"),j=detail.indexOf("/* 9)"),k=detail.indexOf("/* 11)"),end=detail.indexOf("let last=",k);
assert(i>0&&j>i&&k>j&&end>k);
const source=detail.slice(0,i)+detail.slice(j,k)+"const queue=[];"+detail.slice(end);
const ground=(x,z)=>8+x*.02-z*.03;
let reads=0,steps=0,cb=null,alerts=0;
const G={scene:new T.Scene(),camera:{position:new T.Vector3()},speed:1,P:{x:-70,z:-70},hourOf:()=>12,
  FOODS:[-260,260].map(x=>({x,z:0,nx:0,nz:1})),buildingAt:()=>false,
  hAt(){reads++;return 8;},standingHeight(x,z){reads++;return ground(x,z);}};
const A={ready:true,_lib:lib,propDoor:(_,d)=>d,onPigeon:()=>alerts++};
const doc={hidden:false,createElement:()=>({}),body:{appendChild(){}}};
new Function("window","THREE","document","console","performance","requestAnimationFrame",source)(
  {__g:G,ASSETS:A},T,doc,{warn:(k,e)=>{throw e;},log(){}},{now:()=>0},f=>cb=f);
const [mesh,ducks]=G.scene.children,birds=A.spots.birds;
assert.equal(birds.length,12);
let writes=0;
const write=mesh.setMatrixAt;
mesh.setMatrixAt=function(i,m){writes++;return write.call(this,i,m);};
function tick(){const fn=cb;cb=null;fn(++steps*50);assert.equal(typeof cb,"function");}
function check(rows){
  assert.equal(mesh.visible,!!rows.length);
  if(!rows.length)return;
  const m=new T.Matrix4();
  for(const [i,b] of rows.entries()){
    mesh.getMatrixAt(i,m);
    const e=m.elements;
    assert(Math.abs(e[12]-b.x)<.001&&Math.abs(e[14]-b.z)<.001,"only nearby pigeons in the active draw range");
    assert(Math.abs(e[13]-ground(b.x,b.z))<.001,"perched pigeon touches the finished surface");
  }
  assert.equal(mesh.count,rows.length);
}
function look(x){G.camera.position.x=x;tick();check(birds.filter(b=>Math.abs(b.x-x)<160));}
assert(!mesh.visible&&mesh.count===0,"hide until the first visible positions are ready");
look(-260);mesh.computeBoundingSphere();
assert.equal(reads,6);
reads=writes=0;
for(let i=0;i<30;i++)tick();
assert.equal(reads,0,"no height work for resting flocks");
assert.equal(writes,30*6,"no hidden transforms");
const ranges=mesh.instanceMatrix.updateRanges;
assert.deepEqual(ranges,[{start:0,count:6*16}],"publish just the visible transforms even if drawing was skipped");
const span=ranges[0];
mesh.instanceMatrix.clearUpdateRanges();
tick();
assert.equal(ranges[0],span,"reuse the upload span after rendering");
writes=0;look(0);assert.equal(writes,0);
look(260);
assert.equal(reads,6);
const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().makeOrthographic(240,280,25,0,-40,40));
assert(!mesh.frustumCulled||frustum.intersectsObject(mesh));
G.P.x=birds[6].x;G.P.z=birds[6].z;
tick();
assert(alerts>0&&birds[6].fly>0,"approach causes flight");
G.P.x=0;
for(let i=0;i<100;i++)tick();
check(birds.slice(6));
assert(birds.every(b=>b.fly<=0&&b.y===0),"landing refreshes ground height");
reads=0;tick();assert.equal(reads,0);
doc.hidden=true;writes=0;tick();assert.equal(writes,0);
assert(!ducks.visible||!ducks.count);
console.log("PASS pigeon ground, visible draw range, stationary reuse, flight, landing and hidden page");
