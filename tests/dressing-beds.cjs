// node tests/dressing-beds.cjs
// A cropped planting area must leave the next bed and all later car rolls unchanged.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../campus-dressing.js"),"utf8");
const a=src.indexOf("\n",src.indexOf("  yield* hedges((J.hedges")),b=src.indexOf("  const tint=c=>c==null",a);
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

// Run the study plot with several species sharing a boundary. Their bushes
// and the random choices after the last row must survive deduplication.
const nature=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const makeKit=Function("LOW",`
  const API={live:true},gy=(x,z)=>x*.3+z*.1,slope=()=>[0,0],FK=1;
  ${nature.slice(nature.indexOf("const h32="),nature.indexOf("function vn("))}
  ${nature.match(/^const pip=.*$/m)[0]}
  ${nature.match(/^const box=.*$/m)[0]}
  function paintPlant(){}
  ${nature.slice(nature.indexOf("API.edging="),nature.indexOf("function repaint("))}
  return API;`);
const strip=[0,0,180,0,0,150,-100,0];
const otherSide=[0,0,180,0,0,-60,-180,0];
const shrubs=[[3,17,17,outer],[2,31,21,outer],[1,26,19,outer],[0,13,11,strip],[1,20,15,otherSide],later];
for(const low of [true,false]){
  function build(kit,rows=shrubs){
    const bushes=[],rocks=[],g={items:[],put:(_,id,x,y,z)=>rocks.push([id,x,y,z])};
    const tail=play(low,{shrubs:rows},kit&&g,{KN:makeKit(low),plantBush:(pool,...p)=>bushes.push(p)});
    return {bushes,tail,rocks,edge:g.items.map(p=>[p.x,p.z])};
  }
  const one=build(true),bare=build(false);
  assert.deepEqual(one.bushes,bare.bushes);assert.deepEqual(one.tail,bare.tail);
  for(const kind of ["edge","rocks"]){
    const unique=rows=>new Set(rows.map(r=>JSON.stringify(r)));
    const want=unique(shrubs.flatMap(s=>build(true,[s])[kind]));
    assert(want.size>10);
    assert.equal(one[kind].length,want.size,"duplicate "+kind);
    assert.deepEqual(unique(one[kind]),want);
    const reverse=build(true,shrubs.slice().reverse());
    assert.equal(reverse[kind].length,want.size,"short edge first");
    assert.deepEqual(unique(reverse[kind]),want);
  }
  assert.deepEqual(build(true),one,"rebuild starts with a fresh zone");
}
console.log("PASS divider shrubs, edging, stones and following random sequence");
