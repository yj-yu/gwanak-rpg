// node tests/survey-grid.cjs
// Keep the original order at crossings and the strict edge of each strip.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const src=fs.readFileSync(require.resolve("../survey.js"),"utf8");
const boot=Function("window",src.replace("const CUT=grid(","root.grid=grid;const CUT=grid(")+";return window;");
const lane=[-480,-160,640,0,320,0],wide=[-480,-155,960,0];
const w=boot({SurveyData:{k:["fence","rail"],walks:[[2,20,lane],[1,20,lane],[4,40,wide]],
  cut:[[3,20,lane],[1,20,wide]],drains:[[6,20,lane],[7,20,lane]],gaps:[[1,20,lane]]}});
const a=w.Survey;
for(const x of [-48,-32,-16,0,16,32,48]){
  assert.equal(a.pave(x,-16),3,"first line wins a tie");
  assert.equal(a.pave(x,-15.5),5,"closest relative to strip width");
  assert.equal(a.drain(x,-16),.6);assert.equal(a.open(x,-17),false);
  assert(a.cut("rail",x,-16));assert(!a.cut("rail",x,-16,1));
  assert(a.cut("fence",x,-16,2),"skip the first matching line only");
}
assert.equal(a.pave(0,-17),5);
assert.equal(a.pave(0,-17.5),0);
assert.equal(a.pave(20,-13.5),0);
assert.equal(a.pave(20,-13.5000001),5);
const g=w.grid([[1,20,lane]]);
assert(g.S instanceof Float64Array&&g.refs instanceof Uint16Array,"pack small survey grids without per-cell arrays");
assert.equal(g.S.length,14);
assert.equal(g.H.size,g.size);
for(const end of g.H.values())assert(Number.isInteger(end)&&end>0&&end<=g.refs.length);
const many=Array.from({length:10000},(_,i)=>[i?7:8,20,[20,20,1,1]]);
const large=w.grid(many);
assert(large.refs instanceof Uint32Array&&large.S.length>65535);
assert.equal(boot({SurveyData:{k:[],walks:[],cut:[],drains:many}}).Survey.drain(2,2),.8);
const long=[0,0,160*17000,0];
const span=w.grid([[1,10,long]]);
assert(span.refs instanceof Uint32Array&&span.refs.length>65535);
assert(boot({SurveyData:{k:[],walks:[],cut:[],gaps:[[1,10,long]]}}).Survey.open(16*17000,0));
console.log("Survey grid OK",large.S.length,span.refs.length);
