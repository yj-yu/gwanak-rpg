// node tests/tree-verge.cjs
// The physical sidewalk may end sooner than the one-metre walking mask.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const roads=fs.readFileSync(require.resolve("../roads.js"),"utf8");
const kit=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const begin=roads.indexOf("\n}\n",roads.indexOf("function* clearWalkWidth("))+3;
const end=roads.indexOf("  for(let k=1;k<R.pts.length;k++)",begin);
const trees=roads.indexOf("const TREES_=[];",end),limit=roads.indexOf("const MAXT=",trees);
const pads=roads.indexOf("for(const t of TREES_){",limit);
const fitted=roads.indexOf("// A paved face spanning",pads);
const access=roads.indexOf("API.treeSpots=",fitted),after=roads.indexOf("// 길거리 소품",access);
const fixtures=kit.indexOf("function* grates()"),tail=kit.indexOf("\n",fixtures);
assert(begin>=3&&end>begin&&trees>end&&limit>trees&&pads>limit&&fitted>pads&&access>fitted&&after>access&&fixtures>0);
const run=Function("RUNS","API","CRB","SET",`
  const G={},window={},CURB=.15,LIFT=.05,UP=[0,1,0],MOBILE=false;
  const smoothEdge=p=>p,sidewalkStrip=()=>{},ras=()=>4,cwNear=()=>false,B=()=>false;
  const at=()=>({a:{camp:true}}),gH=(x,z)=>10;
  const R=API,PATH={near(){}},mark=()=>{};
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
const pit=[],grates=[],api={isSidewalk:()=>true};
const group=run([{c:{},pts}],api,{v:x=>x,quad(a,b,c,d){pit.push((a+b+c+d)/4);}},{grate:x=>grates.push(x)});
let result;
do{result=group.next();}while(!result.done);
assert.deepEqual(api.treeSpots().map(p=>p[0]),[12,24,36,48,60,72]);
assert.deepEqual(result.value.map(t=>Math.round(t.y*100)),[1000,1000,1020,1020,1020,1020]);
assert.deepEqual(pit,[60,60,72,72]);
assert.deepEqual(grates,[60,72]);
console.log("PASS verges keep their trees at ground height without sidewalk covers");
