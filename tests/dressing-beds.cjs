// node tests/dressing-beds.cjs
// A cropped planting area must leave the next bed and all later car rolls unchanged.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("  for(const [si,g10,h10,f"),b=src.indexOf("  const tint=c=>c==null",a);
assert(a>0&&b>a);
const math=src.slice(src.indexOf("const rng=s=>"),src.indexOf("const gy="));
const play=Function("LOW","J","KG","env",math+`
  const {KN,plantBush}=env,P={shrub:0},PLANT_OK={},clear=(x,z)=>x+z>3,gy=()=>1;
  const cnt=()=>{},share=()=>{},rnd=rng(519);
  function* plant(){
    ${src.slice(a,b)}
  }
  for(const step of plant()){}
  return Array.from({length:50},rnd);
`);
const outer=[0,0,180,0,0,150,-180,0],clip=[20,30,100,0,0,70,-100,0];
const later=[0,14,0,[200,0,80,0,0,80,-80,0]];
function run(low,bed,kit){
  const row=[3,15,0,outer],bushes=[],next=[],edging=[],stones=[];
  if(bed!==undefined)row.push(bed);
  function item(list){
    return (kg,p,ok)=>{if(p[0][0]!==0)return 0;
      for(const x of [1,2.1,2.7,4,6,13])if(ok(x,5))list.push(x);
      return list.length;
    };
  }
  const tail=play(low,{shrubs:[row,later]},kit,{
    KN:{edging:item(edging),stones:item(stones)},
    plantBush:(pool,si,...v)=>(si===3?bushes:next).push(v)
  });
  return {bushes,next,edging,stones,tail};
}
for(const low of [true,false])for(const kit of [true,false]){
  const old=run(low,undefined,kit),empty=run(low,[],kit),cut=run(low,clip,kit);
  assert(old.bushes.length>40&&old.next.length>5);
  assert.equal(empty.bushes.length+empty.edging.length+empty.stones.length,0,"planted on a closed divider");
  assert(cut.bushes.length>3&&cut.bushes.length<old.bushes.length);
  for(const [x,y,z,yaw,w,h,d,,t] of cut.bushes){
    const space=Math.min(x-2,12-x,z-3,10-z);
    assert(w>=.44&&Math.max(w,d)*1.1<=space&&h<=w,"crown escaped the curb");
    assert(old.bushes.some(p=>p[0]===x&&p[2]===z&&p[3]===yaw&&p[8]===t));
  }
  if(kit){
    assert.deepEqual(cut.edging,[2.7,4,6]);
    assert.deepEqual(cut.stones,[4,6]);
  }
  for(const r of [empty,cut]){
    assert.deepEqual(r.next,old.next);
    assert.deepEqual(r.tail,old.tail);
  }
}
console.log("PASS divider shrubs, edging, stones and following random sequence");
