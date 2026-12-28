// node tests/court-lookup.cjs
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),THREE=require("../three.min.js");
const src=fs.readFileSync(require.resolve("../sports-pad.js"),"utf8");
const data=JSON.parse(fs.readFileSync(require.resolve("../campus.json"),"utf8"));
const [x0,z0,x1,z1]=data.bounds,n=data.hm.n,cw=(x1-x0)/(n-1),ch=(z1-z0)/(n-1);
let probes=0;
class Probe extends Map{
  get(k){probes++;return super.get(k);}
  has(k){probes++;return super.has(k);}
}
const w={};
new Function("window","location","THREE","Map",
  src.replace("  API.courts={","  API.check=patches; API.courts={"))(w,{search:"?server=off"},THREE,Probe);
const s=w.SportsPads;
s.apply(data);s.prepareCourts(data);
assert(s.check.length>=6);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0,n-1,n-1));
const a=s.courts;
const raw=(x,z)=>42+.015*x+.023*z;
let occupied=0,samples=0;
function scan(){
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    // The last court wins if two patch margins share a DEM tile.
    const p=s.check.findLast(q=>q.ownsCell(i,j));
    assert.equal(a.ownsCell(i,j),!!p);
    if(p)occupied++;
    for(const k of [.001,.5,.999]){
      const x=x0+(i+k)*cw,z=z0+(j+1-k)*ch;
      assert.equal(a.heightAt(x,z),p?.heightAt?.(x,z));
      samples++;
    }
  }
}
scan(); // Before the ground is attached there is no court surface.
a.mount(ground,raw,0);
probes=0;occupied=0;scan();
assert(occupied>350);
a.resample((x,z)=>raw(x,z)+2);
scan();
assert.equal(a.heightAt(x0-12,z0-2),undefined);
assert.equal(a.heightAt(x1+20,z1+7),undefined);
assert.equal(probes,0,"Hash lookups during terrain sampling");
console.log("PASS",samples,"court height samples and",occupied/2,"occupied tiles");
