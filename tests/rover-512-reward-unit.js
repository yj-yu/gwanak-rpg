// Run: node tests/rover-512-reward-unit.js
// Exercise the real garage reward and serialization functions without a DOM or WebGL.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const source=fs.readFileSync(path.join(__dirname,"..","vehicles.js"),"utf8");
const take=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i);return source.slice(i,j);};
const api=new Function(`
const window={__5f:{S:{n:{demo:0}}}};
const G={P:{pay:12345},dayIdx:()=>7},D={on:false},shop={rover:{price:180000},ray:{price:2000000}},CAT=shop;
const COURSES=[],ORDER=["rover","ray"],legacy={kei:"ray"};
const modelId=id=>legacy[id]||id;
const S={v:2,own:{},sel:null,upDay:-1,rec:{},rewDay:{},rewAt:0,tickets:0,tried:[],roverReward:false};
let busy=false,PARK=null,active=true,saves=0;
const started=()=>active,day=()=>7,isRent=id=>!!S.own[id]?.rent,condition=o=>Number.isFinite(o?.hp)?o.hp:100;
const syncBtns=()=>{},saveSoon=()=>{saves++;},clearWanted=()=>{},stopSkids=()=>{},dismount=()=>{D.on=false;},dropPark=()=>{};
`+take("function resale(","/* ───────── 구매")+take("function roverRewardStatus(","function buy(")+take("function collect()","function regSave()")+`
return {S,D,G,window,collect,applyExt,claimRoverReward,roverRewardStatus,resale,get saves(){return saves},setActive:x=>active=x};
`)();
const {S,D,G,window:w,collect,applyExt,claimRoverReward:claim,roverRewardStatus:status,resale}=api;
assert.equal(status(),"locked");assert.equal(claim(),false);
w.__5f.S.n.demo=4;assert.equal(claim(),false);
for(const bad of [Infinity,NaN,"5",5.1,-1]){w.__5f.S.n.demo=bad;assert.equal(claim(),false);}
w.__5f.S.n.demo=5;api.setActive(false);assert.equal(claim(),false);api.setActive(true);
applyExt({v:1,own:{kei:{at:1,km:23,paid:470000},rover:{at:2,km:12.5,paid:0,rent:100}},sel:"kei"});
assert.equal(status(),"rented");assert.equal(claim(),false);
delete S.own.rover;S.own.rover={paid:180000,km:25,hp:60};
assert.equal(status(),"owned");assert.equal(claim(),false);assert.equal(S.own.rover.hp,60);
delete S.own.rover;D.on=true;assert.equal(claim(),true);assert.equal(S.sel,"ray");D.on=false;
assert.equal(S.own.ray.km,23);assert.equal(S.own.rover.hp,100);assert.equal(G.P.pay,12345);assert.equal(api.saves,1);
assert.equal(resale("rover"),0);assert.equal(claim(),false);
const saved=collect();applyExt(saved);assert.equal(status(),"claimed");assert.equal(S.own.rover.hp,100);
delete S.own.rover;applyExt(collect());assert.equal(claim(),false);
applyExt({v:1,own:{kei:{km:4,paid:400000}},sel:"kei"});assert.equal(status(),"ready");assert.equal(claim(),true);assert.equal(S.sel,"rover");
// A later paid replacement must retain its ordinary resale value.
S.own.rover={at:7,km:0,paid:180000,hp:80};
assert.equal(resale("rover"),126000);
applyExt({v:2,own:{rover:{at:2,km:3,paid:180000,hp:40}},sel:"rover",roverReward:"true"});
assert.equal(status(),"owned");assert.equal(S.own.rover.hp,40);assert.equal(collect().roverReward,false);
console.log("PASS: demo gate, rental/ownership, active selection, funds, legacy and v2 round trip, one-time claim and resale");

// Same-tab net.js applyBlob restores the localStorage key without reloading modules.
const labSource=fs.readFileSync(path.join(__dirname,"..","snupi.js"),"utf8");
const start=labSource.indexOf("const S0="),end=labSource.indexOf("const E=",start);
assert(start>=0&&end>start);
const lab=new Function("const KEY='gwanak-snupi-v1';let raw=null;const localStorage={getItem:()=>raw,setItem:(k,v)=>{raw=v}};"+labSource.slice(start,end)+"return {read:()=>{refreshProgress();return S},save,setRaw:v=>{raw=v}};")();
assert.equal(lab.read().n.demo,undefined);
lab.setRaw(JSON.stringify({v:1,n:{demo:5},day:{},found:{}}));
assert.equal(lab.read().n.demo,5);
lab.read().n.demo=6;lab.save();assert.equal(lab.read().n.demo,6);
lab.setRaw(null);assert.equal(lab.read().n.demo,undefined);
lab.setRaw('bad JSON');assert.equal(lab.read().n.demo,undefined);
lab.setRaw(JSON.stringify({v:1,n:null}));assert.deepEqual(lab.read().n,{});
console.log("PASS: same-tab lab progress restore and removal");
