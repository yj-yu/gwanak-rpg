const assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const s=fs.readFileSync(require("node:path").join(__dirname,"..","vehicles.js"),"utf8");
const take=(a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j);};
const window={GwanakMode:{isMulti:()=>false}};
const api=vm.runInNewContext(`(function(){const rides=()=>window.__net?.rides;const toast=()=>{},L=k=>k;
${take("function quadAvailable()","const ownKey=")}
${take("function quadStance(","let ghostMaterial;")}
return {quadAvailable,checkQuad,quadGait};})()`,{window});
assert.equal(api.quadAvailable(),true);
window.GwanakMode.isMulti=()=>true;
assert.equal(api.checkQuad("quadruped"),false);assert.equal(api.checkQuad("rover"),true);
window.__net={rides:{enabled:()=>true},supportsQuadruped:()=>false};assert.equal(api.quadAvailable(),false);
window.__net.supportsQuadruped=()=>true;assert.equal(api.quadAvailable(),true);
const legs=[0,Math.PI,Math.PI,0].map(offset=>({hip:{rotation:{x:0}},knee:{rotation:{x:0}},offset}));
const mesh={userData:{quad:{legs,phase:0,x:null,z:null}}};
api.quadGait(mesh,0,0);api.quadGait(mesh,.3,0);
assert.ok(legs[0].hip.rotation.x>0);assert.ok(legs[1].hip.rotation.x<0);assert.equal(legs[0].hip.rotation.x,legs[3].hip.rotation.x);
api.quadGait(mesh,.3,0);assert.ok(legs.every(l=>l.hip.rotation.x===0&&l.knee.rotation.x===0));
api.quadGait(mesh,500,0);assert.equal(mesh.userData.quad.phase,0);
console.log("PASS: capability gate, diagonal gait, idle and teleport reset");

// Reserve Roadster's existing 8 and D-03's assigned 9; Q-02 uses 10.
const roadster=s.match(/roadster:\{price:[^\n]+code:(\d+)\}/);
const quadruped=s.match(/const quadruped=\{[^\n]+code:(\d+),/);
assert.equal(roadster?.[1],"8");assert.equal(quadruped?.[1],"10");
const byCode=vm.runInNewContext(take("const BY_CODE=",";")+"; BY_CODE");
assert.equal(byCode[8],"roadster");assert.equal(byCode[10],"quadruped");assert.equal(byCode[9],"drone");
assert.equal(new Set([byCode[7],byCode[8],byCode[9],byCode[10]]).size,4,"distinct ride identities");
assert.ok(s.includes("const flightFloorAlt=roadster&&D.alt>0?flightFloor("));
assert.ok(s.includes("building.top-ground+.12"));
console.log("PASS: distinct R-01/Roadster/D-03/Q-02 ride codes and Roadster flight floor preserved");
