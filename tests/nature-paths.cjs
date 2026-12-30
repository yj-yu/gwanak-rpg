// node tests/nature-paths.cjs
// Path records and stepping stones. No renderer, buildings or vegetation.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const src=fs.readFileSync(require.resolve("../kit-nature.js"),"utf8");
const slice=(from,to)=>{
  const a=src.indexOf(from),b=src.indexOf(to,a+1);
  assert(a>0&&b>a);return src.slice(a,b);
};
const run=Function("D","window",`
  const G={D,B:[]},R={blocked:()=>false},Group=class{},layers=[],API={},crossings=[];
  const ford=(a,b,c,d,w)=>crossings.push([a,b,c,d,w]);
  ${slice("const HC=","function ford(")}
  ${slice("const inMap=","function wall(")}
  let pauses=0;
  for(const step of ground())pauses++;
  return {PH,SH,zone,pauses,crossings};
`);
const visible=[[1,4],[9,4]],hidden=[[5,9],[8,9]],stream=[[103,98],[103,108]];
const nodes=[[101,102],[106,102],[109,102]];
let copies=0;
const trace=[0,1,nodes[2],44,0];
Object.defineProperty(trace,"map",{value(fn){copies++;return Array.prototype.map.call(this,fn);}});
const D={bounds:[0,0,40,40],a:[],r:[
  {t:"footway",p:hidden,displayPath:visible},
  {t:"path",p:[[7,3],[9,3]],tu:true}
],hiking:{nodes,ways:[{type:"track",p:trace}],streams:[{width:2,p:stream}]}};
const host={CampusWalkways:{width:()=>3},MountainTerrain:{landCover:()=>10}};
const {PH,SH,zone,crossings}=run(D,host);
assert.equal(copies,0,"made an extra array for every hiking path");
const records=h=>[...new Set([...h.values()].flat())];
const paths=records(PH),streams=records(SH);
assert.deepEqual(paths,[{a:visible[0],b:visible[1],w:1.5},{a:nodes[0],b:nodes[1],w:1.35},{a:nodes[1],b:nodes[2],w:1.35}]);
assert.deepEqual(streams,[{a:stream[0],b:stream[1],w:1.1}]);
assert.deepEqual(crossings,[[...stream,nodes[0],nodes[1],1.1],[...stream,nodes[1],nodes[2],1.1]]);
assert.equal(zone(7,5.49,0),0);assert.equal(zone(7,5.51,0),3);
assert.equal(zone(7,9,0),3);
assert.equal(zone(105,103.4,.1),0);assert.equal(zone(105,103.5,.1),1);
assert.equal(zone(104.25,106,.4),0);assert.equal(zone(104.35,106,.4),1);
const long=Array.from({length:241},(_,i)=>[104+i,210]);
const batch=run({...D,r:[],hiking:{ways:[{p:long,width:"3 m"}]}},host);
assert.equal(batch.pauses,2);
assert(records(batch.PH).every(s=>s.w===1.5));
// A hiking trail and a campus path can meet the same stream vertex twice.
// Check actual stone transforms. Different approaches and widths must survive.
const place=Function("D",`
  const G={D,B:[],hAt:(x,z)=>x*.25+z*.3},window={},R={},API={},FK=1,layers=[],rows=[];
  class Group{put(...row){rows.push(row)}}
  ${slice("const h32=","function vn(")}
  ${slice("const HC=","function* soak(")}
  ${slice("const inMap=","function wall(")}
  for(const step of ground()){}
  return rows;
`);
const trail=[[98,101],[100,100],[102,102]],bend=[[100,98],[100,100],[99,102]];
const scene=(r,streams)=>place({bounds:D.bounds,r,a:[],hiking:{ways:[{p:trail}],streams}});
const first={p:bend.slice(0,2),width:2},wide={...first,width:4};
const once=scene([],[first]),twice=scene([{t:"path",p:trail}],[{...first,p:bend}]);
assert.equal(once.length,10,"both approaches cross the first reach");
assert.deepEqual(twice,once,"duplicate path or stream vertex");
assert.deepEqual(scene([],[first,wide]),once.concat(scene([],[wide])));
assert.deepEqual(scene([],[first]),once,"fresh build");
console.log("PASS path, stream, display override, broken link, stepping stones and build slices");
