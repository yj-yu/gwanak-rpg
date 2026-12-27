// node tests/label-layout.cjs
// Exercise the information-label layer on actual Three sprites, including a moving parent.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const T=require("../three.min.js"),src=fs.readFileSync(require.resolve("../label-declutter.js"),"utf8");
const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,390/780,.1,2200);
camera.position.set(0,3,12);camera.updateMatrixWorld();
let time=0,next,updates=0;
const world={__g:{scene,camera},THREE:T,document:{hidden:false},location:{search:""},
  performance:{now:()=>time},innerWidth:390,innerHeight:780,console,requestAnimationFrame:f=>{next=f;}};
world.window=world;
function label(parent=scene,x=0,y=3,z=0){
  const s=new T.Sprite(new T.SpriteMaterial({transparent:true}));
  s.position.set(x,y,z);s.scale.set(2,.5,1);s.userData.informationLabel=true;parent.add(s);
  const update=s.updateWorldMatrix;
  s.updateWorldMatrix=function(...args){updates++;return update.apply(this,args);};
  return s;
}
const a=label(),b=label(),far=label(scene,0,3,-20),outside=label(scene,100),hidden=label();
hidden.layers.set(4);
const person=new T.Group();scene.add(person);person.scale.setScalar(1.1);
const bubble=label(person,0,3,-.5);
vm.runInNewContext(src,world);
const api=world.LabelDeclutter;
function step(ms=160){updates=0;time+=ms;next();assert.equal(api._e,undefined);}
const opacity=()=>[a,b,far,bubble,outside,hidden].map(o=>o.material.opacity);
step(1200);assert.deepEqual(opacity(),[0,0,0,1,1,1]);
assert.equal(api.hidden,3);
const repeated=updates;
person.position.x=2.45;step();
assert.deepEqual(opacity(),[1,0,0,1,1,1]); // first registration wins a tie
assert.equal(api.hidden,2);
person.visible=false;a.visible=false;step();
assert.deepEqual(opacity(),[1,1,0,1,1,1]);
a.visible=true;person.visible=true;person.position.x=0;step();
api.on=false;step();assert(opacity().every(v=>v===1));
api.on=true;step(1200);assert.deepEqual(opacity(),[0,0,0,1,1,1]);
person.remove(bubble);scene.remove(far);step(1200);
assert(!api.list.includes(bubble)&&!api.list.includes(far));
assert.equal(api.hidden,1);
assert.equal(repeated,5,"update each visible label only once per layout");
console.log("PASS projected labels, priority, scale, layers, motion, fade and removal");
