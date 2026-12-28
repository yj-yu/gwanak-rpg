// node tests/mountain-streams.cjs
// Send the actual five waterways through the terrain clipper. The water
// already has the same outline and winding as the middle gravel strip.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),z=require("node:zlib");
const T=require("../three.min.js");
const data=require("../terrain/gwanak-trails.json"),bounds=require("../campus.json").bounds;
const read=file=>fs.readFileSync(require.resolve("../"+file),"utf8");
const source=read("mountain-terrain.js");
const a=source.indexOf("const binSize ="),b=source.indexOf("  async function loadCover");
assert(a>0&&b>a);
const bytes=z.gunzipSync(fs.readFileSync(require.resolve("../terrain/gwanak-mountain-v3.bin.gz")));
const terrain=Function("buffer",source.slice(a,b)+"decode(buffer);return {heightAt,drapePolygon};")(
  bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
let clips=0,heights=0;
const api={},hook={
  drapePolygon(poly,emit){
    clips++;
    terrain.drapePolygon(poly,(p,get)=>emit(p,(x,z)=>{heights++;return get(x,z);}));
  }
};
Function("THREE","window","MountainTerrain",read("mountain-streams.js"))(T,api,hook);
const scene=new T.Scene(),g={D:{bounds},hAt:terrain.heightAt,scene};
api.MountainStreams.mount(g,data.streams);
const start=clips;
api.MountainStreams.mount(g,data.streams);
assert.equal(clips,start);assert.equal(scene.children.length,1);
let ground=0,water=0,stones=0,bed;
for(const mesh of scene.children[0].children){
  const {position:p,normal,color}=mesh.geometry.attributes;
  if(mesh.isInstancedMesh){stones+=mesh.count;continue;}
  assert(p.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
  if(color){
    assert.equal(color.count,p.count);ground+=p.count;bed=p;
  }else{
    let from=0;
    for(let i=0;i<p.count;i++){
      while(from<bed.count&&(p.getX(i)!==bed.getX(from)||p.getZ(i)!==bed.getZ(from)))from++;
      assert(from<bed.count&&Math.abs(p.getY(i)-bed.getY(from)-.035)<.0001,"water sits on the middle strip");
      from++;
    }
    water+=p.count;assert.deepEqual(mesh.geometry.groups.map(o=>o.count),[p.count,p.count]);
  }
}
assert(ground>water&&water>0&&stones>0);
console.log("stream clips",clips,"heights",heights,"gravel",ground,"water",water,"stones",stones);
assert.equal(clips%6,0,"one pair of triangles for each of three bands");
assert.equal(heights,ground,"each bottom vertex needs one terrain sample");
