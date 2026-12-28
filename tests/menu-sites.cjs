// node tests/menu-sites.cjs
// Resolve the dining entrances with the game graph. Check the full chalkboard
// footprint against the service lanes, then stream the upper deck after day 0.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),T=require("../three.min.js");
const D=require("../campus.json"),src=fs.readFileSync(require.resolve("../critters.js"),"utf8");
const html=fs.readFileSync(require.resolve("../index.html"),"utf8");
function part(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i+1);
  assert(i>=0&&j>i,a);
  return s.slice(i,j);
}
const G={dayIdx:()=>0,hAt:()=>12,standingHeight:()=>13};
const host={B75:{}},scene=new T.Scene();
const B=G.FOODS=D.b.filter(b=>b.in&&!b.wingOf&&b.n&&(b.k==="food"||/학생회관/.test(b.n))&&!/Pascucci/.test(b.n)).map(b=>({...b,dong:b.d}));
const htmlPart=(a,b)=>part(html,a,b);
G.NODES=Function("B","D","hAt","window",htmlPart("const GRID=40","\n")+htmlPart("const CAR=t=>","\n")+
  htmlPart("const NODES=[],","// Searches run")+htmlPart("for(const b of B){\n  const entrance=","\n\n")+"return NODES")(B,D,G.hAt,host);
// The original 63 board is inside the student centre. Keep that exclusion.
G.buildingAt=(x,z)=>Math.hypot(x+28.45,z-312.2)<.6;
const PR={menuBoard:()=>new T.Group()};
const {boards,menuRefresh}=Function("window","PR","scene","G",
  src.slice(src.indexOf("const free=(x,z"),src.indexOf("\n",src.indexOf("const doorsOf=list")))+part(src,"PR.place=","PR.fair=")+
  part(src,"const MENU=[","\nmenuRefresh();")+"return {boards,menuRefresh}")(host,PR,scene,G);
const open=B.filter(b=>b.dong!=="63");
assert.equal(boards.length,open.length);
function dist(x,z,r){
  let v=Infinity;
  for(let j=1;j<r.p.length;j++){
    const [a,b]=r.p[j-1],dx=r.p[j][0]-a,dz=r.p[j][1]-b;
    const q=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
    v=Math.min(v,Math.hypot(x-a-q*dx,z-b-q*dz));
  }
  return v;
}
const roads=D.r.filter(r=>r.t==="service"||r.t==="residential");
const stair=D.r.find(r=>r.t==="steps"&&r.p[0][0]===114.1&&r.p[0][1]===87.2);
assert(stair);
const blocked=[];
menuRefresh();
for(const [i,b] of boards.entries()){
  const {x,z,rot}=b,[a,c]=G.NODES[open[i].door];
  assert.equal(b.k,i);
  assert(Math.hypot(a-x,c-z)<8);
  for(const dx of [-.31,0,.31])for(const dz of [-.25,0,.25]){
    const X=x+dx*Math.cos(rot)+dz*Math.sin(rot),Z=z-dx*Math.sin(rot)+dz*Math.cos(rot);
    if(roads.some(r=>dist(X,Z,r)<(r.t==="service"?2.5:3.7)))blocked.push(open[i].dong);
    if(open[i].dong==="109")assert(dist(X,Z,stair)>1.6,"menu board on the Jahayeon steps");
  }
}
assert.deepEqual([...new Set(blocked)],[]);
const terrace=require("./cafeteria-entry.cjs")();
const fourth=boards[open.findIndex(b=>b.dong==="76")];
assert(fourth);
for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
  const dx=j*.105,dz=k*.086,c=Math.cos(fourth.rot),s=Math.sin(fourth.rot);
  const x=fourth.x+dx*c+dz*s,z=fourth.z-dx*s+dz*c;
  assert.equal(terrace.height(x,z),null,"board on the entrance stairs");
  const [a,b]=terrace.at(-8.2,.62);
  assert(Math.hypot(x-a,z-b)>1,"leave space at the foot of the stairs");
}
const board=boards[open.findIndex(b=>b.dong==="75-1")],obj=board.obj;
assert(Math.abs(obj.position.y-13)<.02);
host.B75.walkingSurface=(x,z)=>x===board.x&&z===board.z?15.5:null;
G.standingHeight=(x,z)=>host.B75.walkingSurface(x,z)??13;
menuRefresh();
assert.equal(board.obj,obj);
for(let day=0;day<3;day++){
  G.dayIdx=()=>day;
  menuRefresh();
  assert.equal(scene.children.length,boards.length);
  for(const b of boards){
    assert(Math.abs(b.obj.position.y-G.standingHeight(b.x,b.z))<.02);
    assert.equal(b.obj.position.x,b.x);
    assert.equal(b.obj.position.z,b.z);
  }
}
console.log("OK menu boards: clear service lanes, deck after load and daily changes");
