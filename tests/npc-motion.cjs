// node tests/npc-motion.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const html = fs.readFileSync(path.join(__dirname,"../index.html"),"utf8");
const section = (start,end)=>{
  const i=html.indexOf(start), j=html.indexOf(end,i);
  assert(i>=0&&j>i,start);
  return html.slice(i,j);
};

// Exercise the same path traversal, arrival bookkeeping and frame helpers as
// the running campus. A fixed itinerary isolates movement from timetable changes.
const tests = new Function("assert", `
const window={}, P={x:0,z:0}, npcs=[], buses=[{}], CATS=[];
let tmin=0,lastMin=0,chatCD=Infinity,samples=0,busTravel=0;
const onMinute=()=>{}, activeRumor=()=>null, hourOf=()=>12, prepareNpcOrigin=()=>{};
function busStep(b,dt,physical){busTravel+=physical;}
function standingHeight(x,z){samples++;return .2*x;}
function walker(x=0,z=0){
  const n={x,z,vis:true,path:[[1000,z]],obj:{visible:true,rotation:{y:0},
    position:{set(x,y,z){Object.assign(this,{x,y,z});}}}};
  npcs[0]=n;
  return n;
}
function close(actual,want,msg){assert(Math.abs(actual-want)<1e-7,msg+" "+actual+" vs "+want);}
` + section("const TSCALE=", "\n") + "\n" +
section("function walkNpc(", "function clearBubble(") +
section("function poseNpc(", "function frame(now)") + `
for(const speed of [.25,1,8,60])for(const fps of [10,30,60,120]){
  const n=walker(), dt=1/(fps*TSCALE);
  busTravel=0;
  for(let i=0;i<fps;i++)simStep(dt*speed,false,dt);
  close(n.x,3.2,"near trip");
  close(busTravel,.1,"shuttle travel preserved");
}
const paused=walker(1);
simStep(0,false,0);
simStep(7,true,0);
close(paused.x,1,"server correction leaves physical walker alone");
simStep(2,true);
close(paused.x,181,"time skip advances the itinerary");
const far=walker(800);
simStep(.5,false,.01);
close(far.x,845,"distant trip uses schedule time");
const approach=walker(261);
approach.path=[[0,0]];
simStep(.6,false,.01);
close(approach.x,260,"do not jump across the near boundary");
simStep(.6,false,.01);
close(approach.x,259.68,"real-time travel resumes at boundary");
const path=walker();
path.path=[[0,0],[.05,0],[.05,.1],[.05,.1],[.5,.1]];
path.dest={door:0,occ:0};
simStep(.01,false,.01);
close(path.x,.22,"residual budget across duplicate nodes");
close(path.z,.1,"follows corners");
simStep(.01,false,.01);
assert.equal(path.path.length,0);
simStep(.01,false,.01);
simStep(.01,false,.01);
assert.equal(path.loc.occ,1);
assert.equal(path.obj.visible,false);
const contact=walker();
contact.contactActive=true;
contact.obj.position.set(3,7,4);
contact.obj.rotation.y=1.8;
simStep(3,true);
poseNpc(contact,.05);
assert.equal(contact.x,0);
assert.equal(contact.obj.position.y,7);
assert.equal(contact.obj.rotation.y,1.8);
const n=walker();
poseNpc(n,.01);
assert.equal(n._hy,0);
n.x=1;n.path=[];
poseNpc(n,1/60);
assert(n._hy>0&&n._hy<.2,"smooth terrain change");
const cache=samples;
for(let i=0;i<60;i++)poseNpc(n,1/60);
assert.equal(n.obj.position.y,.2,"settle on arrival");
assert.equal(samples,cache,"no extra floor probes while stopped");
n.x=50;
poseNpc(n,1/60);
assert.equal(n.obj.position.y,10,"snap after teleport");
n.obj.rotation.y=Math.PI-.1;n.path=[[49.9,-1]];
poseNpc(n,.02);
assert(n.obj.rotation.y>Math.PI-.1&&n.obj.rotation.y<Math.PI+.1,"shortest arc across +/-pi");
const frozen=n.obj.rotation.y;
poseNpc(n,0);
assert.equal(n.obj.rotation.y,frozen);
for(let i=0;i<90;i++)poseNpc(n,1/60);
close(Math.sin(n.obj.rotation.y),Math.sin(Math.atan2(-.1,-1)),"heading converges");
n.path=[];
n.obj.rotation.y=.7;
poseNpc(n,.1);
assert.equal(n.obj.rotation.y,.7,"idle greeting retains control");
`);
tests(assert);
const frame=section("function frame(now)","  // 카메라");
assert(frame.includes("simStep(dt,false,rdt/TSCALE)"));
assert(frame.includes("poseNpc(n,motionSeconds)"));
assert(frame.indexOf("poseNpc(n,")<frame.indexOf("window.CampusAvatar?.step"));
assert(frame.indexOf("window.CampusAvatar?.step")<frame.indexOf("window.FleetTransit?.frame"));
console.log("NPC movement passed at 0.25x to 60x, 10 to 120 Hz, including clock corrections, skips, contact and terrain.");
