// node tests/fun-nearby.cjs
// Drive the game's actual hint and interaction chain, keeping the per-instance indices.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),T=require("../three.min.js");
const source=fs.readFileSync(require.resolve("../fun.js"),"utf8");
let copies=0,distances=0;
const math=Object.create(Math);
math.hypot=(...v)=>{distances++;return Math.hypot(...v);};
class Items extends Array{
  filter(...a){copies++;return super.filter(...a);}
  map(...a){copies++;return super.map(...a);}
}
function batch(...coords){
  const im=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),coords.length);
  return {im,list:new Items(...coords)};
}
const S={
  kickDown:batch([0,0,0],[.8,0,1],[-.8,0,2],[.25,0,3]),
  cup:batch([0,0],[.6,.8],[2.2,0],[.4,.3]),
  kick:[],vend:[],dirsign:Array.from({length:300},(_,i)=>[30+i,300-i])
};
const P={x:0,z:0,rep:0};
const G={P,GATE:[-50,-40],npcs:[],toast(){},standingHeight:(x,z)=>8+x+z};
const api={hint:()=>"outside",interact:()=>false};
const w={ASSETS:{spots:S},__g:G,RPGX:api};
new Function("window","THREE","console","Math",source)(w,T,{log(){}},math);
const f=w.FUN;
assert(f.ready);
f.picked.add(0);f.righted.add(0);
for(const i of [3,1,2]){
  assert.match(api.hint(),/넘어진/);assert.equal(api.interact(),true);
  assert(f.righted.has(i),"nearest non-completed scooter, earlier one on a tie");
  const m=new T.Matrix4();S.kickDown.im.getMatrixAt(i,m);
  assert(Math.abs(m.elements[12]-S.kickDown.list[i][0])<.0001);
}
assert.equal(P.rep,3);
for(const i of [3,1]){
  assert.match(api.hint(),/커피컵/);assert(api.interact());
  assert(f.picked.has(i));
  assert.equal(S.cup.im.instanceMatrix.array[16*i],0,"right mesh slot hidden");
}
assert.equal(api.hint(),"outside","exact radius remains outside");
assert.equal(api.interact(),false);
P.x=.001;
assert.match(api.hint(),/커피컵/,"use fresh position even in the same frame");
S.vend.push([2,0]);assert.match(api.hint(),/자판기/,"preserve priority");
G.npcs.push({vis:true,x:0,z:0});assert.equal(api.hint(),"outside");
G.npcs.length=0;P.inside=true;assert.equal(api.hint(),"outside");
P.inside=false;P.riding=true;assert.equal(api.hint(),"outside");P.riding=false;
P.z=-20;distances=0;
for(let i=0;i<40;i++)assert.equal(api.hint(),"outside");
assert.equal(copies,0,"no temporary pickup lists");
assert(distances<=40,"skip distance work for distant items");
console.log("PASS nearest visible pickups, tie order, busy and moving player, strict radius and no per-hint array copies");
