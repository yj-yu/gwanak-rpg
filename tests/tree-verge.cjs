// node tests/tree-verge.cjs
// The physical sidewalk may end sooner than the one-metre walking mask.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const roads=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const kit=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const begin=roads.indexOf("\n}\n",roads.indexOf("function* clearWalkWidth("))+3;
const end=roads.indexOf("  for(let k=1;k<R.pts.length;k++)",begin);
const trees=roads.indexOf("const TREES_=[];",end),limit=roads.indexOf("const MAXT=",trees);
const pads=roads.indexOf("let bedCount=",limit);
const fitted=roads.indexOf("// A paved face spanning",pads);
const access=roads.indexOf("API.treeSpots=",fitted),after=roads.indexOf("// 길거리 소품",access);
const fixtures=kit.indexOf("function* grates()"),tail=kit.indexOf("\n\n",fixtures);
assert(begin>=3&&end>begin&&trees>end&&limit>trees&&pads>limit&&fitted>pads&&access>fitted&&after>access&&fixtures>0);
const run=Function("RUNS","API","CRB","SET",`
  const G={},window={},CURB=.15,LIFT=.05,UP=[0,1,0],MOBILE=false;
  const smoothEdge=p=>p,sidewalkStrip=()=>{},ras=()=>4,cwNear=()=>false,B=()=>false;
  const at=()=>({a:{camp:true}}),gH=(x,z)=>10;
  const R=API,PATH={near(){}},mark=()=>{},atan2=Math.atan2,abs=Math.abs,max=Math.max;
  function* clearWalkWidth(r){return r.pts.map(q=>q.actual);}
  return (function*(){
    ${roads.slice(begin,end)}
    }
    ${roads.slice(trees,limit)}
    ${roads.slice(pads,fitted)}
    ${roads.slice(access,after)}
    ${kit.slice(fixtures,tail)}
    yield* grates();
    return TREES_;
  })();`);
const pts=[3,.65,.8,.95,1.54,1.55,2.5,3].map((actual,k)=>({
  x:k*12,z:0,s:k*12,mit:1,ws:2.5,major:true,h:3,ux:0,uz:1,top:.15,actual
}));
const pit=[],grates=[],api={isSidewalk:()=>true,groundHeight:()=>10};
const group=run([{c:{},pts}],api,{i:[],v:x=>x,quad(a,b,c,d){pit.push((a+b+c+d)/4);}},{grate:x=>grates.push(x)});
let result;
do{result=group.next();}while(!result.done);
assert.deepEqual(api.treeSpots().map(p=>p[0]),[12,24,36,48,60,72]);
assert.deepEqual(result.value.map(t=>Math.round(t.y*100)),[1000,1000,1020,1020,1020,1020]);
assert.deepEqual(pit,[60,60,72,72]);
assert.deepEqual(grates,[60,72]);
console.log("PASS verges keep their trees at ground height without sidewalk covers");

// A one-metre road mask may report an adjacent step. The rigid grate
// must follow the physical bed, even if the nearest path is a cross street.
const method=kit.slice(kit.indexOf("  grate(x,z,a,o="),kit.indexOf("  stake(x,z,a,o="));
const lay=Function("R","PATH","mark","put",`
 const {atan2,abs,max,min}=Math;
 const H=(x,z)=>R.groundHeight(x,z)+(x>.35?0:.2);
 ${kit.slice(kit.indexOf("const clamp="),kit.indexOf("const low="))}
 const SET={${method}};
 ${kit.slice(fixtures,tail)}
 return [...grates()];`);
const marks=[],placed=[];
let queries=0,paths=0;
const gH=(x,z)=>5+.13*x-.07*z+(z>8&&x>.35?.35:0);
const road={
  treeSpots(mode){
    assert.equal(mode,"grate");
    return [[0,0,.8,.6,5.2,.6],[0,10,.8,.6,gH(0,10)+.2,.6],[0,20,.8,.6,4,.6],[0,30]];
  },
  groundHeight(x,z){queries++;return gH(x,z);},
  isSidewalk(x,z){return z!==20;}
};
const steps=lay(road,{near(){paths++;return {tx:1,tz:0};}},(x,z)=>marks.push(z),(...v)=>placed.push(v));
assert.equal(steps.length,1);
assert.deepEqual(marks,[0,10,30],"the base still reserves space on a fold");
assert.deepEqual(placed.map(a=>a[3]),[0,30],"rigid grate cannot bridge a fold");
const [id,x,y,z,o]=placed[0];
assert.equal(id,"grate-tree");assert(Math.abs(o.size[0]*.612-.6)<1e-8);assert(Math.abs(y-5.212)<1e-8);
assert(Math.abs(o.yaw-Math.atan2(-.6,.8))<1e-9);
const [rx,rz]=o.tilt;
assert(Math.abs(Math.tan(rz)/Math.cos(rx)-.13)<1e-8);
assert(Math.abs(Math.tan(rx)-.07)<1e-8);
assert.equal(paths,1,"only legacy pairs need the path index");
assert(queries<=16);
console.log("PASS slope, fold, clearance and legacy grate coordinates");
