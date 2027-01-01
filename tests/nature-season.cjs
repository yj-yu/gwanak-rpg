// node tests/nature-season.cjs
// Exercise the actual generators and seasonal repaint queue without booting the world.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const end=src.indexOf("(function wait(n)");assert(end>0);
const batches=[],Kit={batch(){
  const first=[],now=[];
  const b={first,now,sets:0,
    put(...row){first.push(row);return now.push(row)-1;},
    set(i,x,y,z,o,id){assert(i>=0&&i<now.length);now[i]=[id,x,y,z,o];b.sets++;},
    hide(i){assert(i>=0&&i<now.length);},show(){},remove(){now.length=0;}
  };
  batches.push(b);return b;
}};
const w={THREE:T,Kit};
Function("window","Kit","location","addEventListener","requestAnimationFrame",src.slice(0,end)+`
  API.live=true;R={groundHeight:()=>1};season=0;
  API.test={groups,drain(){while(left()){const q=fast.length?fast:slow;for(const _ of q.shift()){}}},turn(n){season=n;repaintAll();}};
})();`)(w,Kit,{search:""},()=>{},()=>1);
const a=w.KitNature,{groups,turn,drain}=a.test;
const g=a.group("dressing");
let ready=0;
a.flora(["azalea","fors","bed","roundBed","wist"].map((k,i)=>[k,2*i,1,2,.28,i]),()=>ready++);
g.bush("wild",2,1,3,{w:4,h:2,d:4});
g.hedge("privet",3,1,0,.2,5,1,.6,{pitch:.17});
a.wallLine(g,[[1,2],[7,3]],[[0,1],[0,1]],[4,3],.24,1,1);
a.edging(g,[[0,0],[3,0],[3,5],[0,5]],()=>true);
drain();assert.equal(ready,1);
const items=Array.from(groups,e=>e.items).flat(),count=items.length;
assert(count>100&&items.some(p=>p.wl)&&items.some(p=>p.fam==="wist"));
assert.equal(batches.reduce((n,b)=>n+b.first.length,0),count);
for(const s of [1,2,3,0]){
  turn(s);drain();
  assert.equal(batches.reduce((n,b)=>n+b.sets,0),count-(s?items.filter(p=>p.fam==="wist").length:0));
  for(const b of batches){
    assert.equal(b.first.length,b.now.length);
    if(s===0)assert.deepEqual(b.now,b.first);
    b.sets=0;
  }
  if(s===3)assert(batches.some(b=>b.now.some(v=>v[0]==="ivy-bare")));
}
// A batch index belongs in the initial record to keep its shape stable.
// Observe the shape at insertion, before paint() stores the first index (including 0).
const old=g.items.push;
let checked=0;
g.items.push=function(p){
  assert(Object.hasOwn(p,"k")&&p.k==null,"seasonal record grew after insertion");
  checked++;return old.call(this,p);
};
g.bush("boxwood",0,1,0);
g.hedge("euonymus",4,1,0,.4,3,2,1);
a.wallLine(g,[[1,2],[7,3]],[[0,1],[0,1]],[4,3],.24,1,1);
a.edging(g,[[0,0],[3,0],[3,5],[0,5]],()=>true);
assert(checked>10);
// Cross multiple storage blocks, including a level hedge between bushes.
// No float32 rounding of the original positions or changes on a full season cycle.
const edge=a.group("dressing"),blocks=new Set();
for(let i=0;i<103;i++){
  const x=i*.317-.013,y=30+Math.sin(i),z=.205-i/3;
  if(i%3===1)edge.hedge("privet",x,y,z,.347,2.88,.8,.59,{pitch:i%2?.19:0,far:122});
  else edge.bush("wild",x,y,z,{w:.3,h:.4,d:.33,yaw:.831,far:i%2?133:undefined});
  const p=edge.items[i];
  assert.equal(p.k,i);
  assert.equal(p.b,i%3!==1);
  assert(p.row instanceof Float64Array);
  blocks.add(p.row);
  assert.deepEqual(edge.g.first[i].slice(1,4),[x,y,z]);
}
assert(blocks.size<10 && blocks.size>1);
for(const s of [1,2,3,0]){turn(s);drain();}
assert.deepEqual(edge.g.now,edge.g.first);
edge.remove();
assert.equal(edge.items.length,0);
assert.equal(edge.shapes,null);
for(const e of groups)e.remove();assert.equal(groups.size,0);
console.log("PASS",count,"seasonal placements, four repaints, stable batch slots",checked);
