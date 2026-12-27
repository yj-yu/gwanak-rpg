// node tests/yard-gates.cjs
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../kit-yard.js"),"utf8");
const a=src.indexOf("let swinging=0;"),b=src.indexOf("// 다시 켜지지 않게",a);
assert(a>0&&b>a);
const gates=[0,25,260].map(x=>({x,z:0,mx:x+2,mz:0,hold:0,want:0}));
const G={P:{x:2,z:0}},A={},bus={position:{x:15,z:0}},car={position:{x:27,z:0},visible:false};
let reads=0,frames=0;
G.buses=[{get mesh(){reads++;return bus;}},{}];A.traffic=[{o:car},{}];
const tick=new Function("G","A","GATES","requestAnimationFrame",
  "const ARM={}, {hypot,min,abs}=Math;"+src.slice(a,b)+"return (x,z,t)=>{swinging=0;lift({x,z},t);};"
)(G,A,gates,()=>++frames);
const wants=(...s)=>assert.deepEqual(gates.map(v=>v.want),s);
tick(2000,80,100);
assert.equal(reads,0,"skip traffic for distant gates");
tick(-170,0,1000);wants(1,0,0);
assert.equal(reads,0,"player is already at the only nearby gate");
G.P.inside=true;tick(10,0,4499);wants(1,1,0);
tick(10,0,4500);wants(0,1,0); // exactly 13 m from the bus and 3500 ms after leaving
bus.position.x=190;car.visible=true;
tick(10,0,8000);wants(0,1,0);
car.visible=false;tick(10,0,11500);wants(0,0,0);
G.P.inside=false;G.P.x=8.5;tick(0,0,12000);wants(0,0,0);
G.P.x=8.49;tick(0,0,12250);wants(1,0,0);
tick(200,0,17000);wants(1,0,0);
G.P.x=500;bus.position.x=-10.99;
tick(0,0,17500);wants(1,0,0);
G.buses=[];tick(0,0,21000);wants(0,0,0);
assert.equal(frames,6);
console.log("PASS distant and adjacent gates, hidden traffic, indoor player, trigger boundaries and hold duration");
