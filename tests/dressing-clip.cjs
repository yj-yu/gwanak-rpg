// node tests/dressing-clip.cjs
// Roof slabs and painted ground share rectangular clipping. Keep finished
// polygons independent even when the next tile reuses all intermediate rows.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("const GC="),b=src.indexOf("const RS=",a);
assert(a>=0&&b>a);
const scratch=new Set(),context=vm.createContext({scratch});
vm.runInContext(`
  ${src.slice(a,b)}
  const push=Array.prototype.push;
  Array.prototype.push=function(...v){
    if(Array.isArray(v[0]))scratch.add(this);
    return push.apply(this,v);
  };
`,context);
const cut=context.clip;
function reference(points,x,z,w,h){
  for(const [axis,line,dir] of [[0,x,1],[0,x+w,-1],[1,z,1],[1,z+h,-1]]){
    const next=[];
    let prev=points.at(-1);
    const inside=p=>(p[axis]-line)*dir>=0;
    for(const p of points){
      if(inside(prev)!==inside(p)){
        const u=(line-prev[axis])/(p[axis]-prev[axis]);
        next.push(prev.map((c,i)=>c+(p[i]-c)*u));
      }
      if(inside(p))next.push(p);
      prev=p;
    }
    points=next;
    if(next.length<3)break;
  }
  return points;
}
const cases=[
  [[0,0],[11,0],[11,4],[9,4],[9,1],[4,1],[4,3],[4,3],[0,3],[0,0]],
  [[-2,1],[0,0],[5,-1],[8,.2],[9,4],[4,2.25],[3,6],[.5,3.25]],
  [[0,0],[3,0],[2,.25],[2,.25],[1,1],[0,1]]
];
const finished=[],expected=[];
for(const P of cases)for(const p of [P,P.slice().reverse()]){
  const copy=structuredClone(p);
  for(let x=-3;x<=12;x+=.5)for(let z=-2;z<=6;z+=.5){
    const w=z<0?2.4:.5,h=x<3?1.6:2;
    const c=cut(p,x,z,x+w,z+h);
    scratch.delete(c);
    finished.push(c);
    expected.push(reference(p,x,z,w,h));
  }
  assert.deepEqual(p,copy);
}
assert.deepEqual(structuredClone(finished),expected);
console.log("clips",finished.length,"temporary point lists",scratch.size);
assert(scratch.size<=2,"created intermediate polygons for each square");
