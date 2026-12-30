// node tests/road-survey-data.cjs
// Exercise the offline OSM builder and the generated browser script together.
"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const assert=require("node:assert/strict"),{execFileSync}=require("node:child_process");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"gw-survey-"));
try{
  fs.mkdirSync(path.join(dir,"tools"));
  fs.copyFileSync(path.join(__dirname,"../tools/build_roads.py"),path.join(dir,"tools/build_roads.py"));
  const kx=111320*Math.cos(37.462*Math.PI/180);
  const id=i=>i%2?i:13000000000+i,pt=i=>[(10*i-1013)/10,i===0?10.8:9.8];
  const xml=["<osm>"],r=[];
  // Meet the builder's completeness thresholds with synthetic streets.
  for(let i=0;i<302;i++){
    const [x,z]=pt(i);
    xml.push(`<node id="${id(i)}" lon="${126.951+x/kx}" lat="${37.462-z/110574}">`);
    if(i<70||i===301)xml.push('<tag k="highway" v="crossing"/>');
    if(i===0)xml.push('<tag k="tactile_paving" v="no"/><tag k="crossing" v="traffic_signals"/>');
    if(i===1)xml.push('<tag k="crossing" v="unmarked"/><tag k="traffic_calming" v="hump"/>');
    xml.push("</node>");
  }
  for(let i=0;i<=300;i++){
    const walk=i===300,a=walk?0:i,t=walk?"footway":"service";
    r.push({t,p:[pt(a),pt(a+1)]});
    xml.push(`<way id="${id(i)}"><nd ref="${id(a)}"/><nd ref="${id(a+1)}"/><tag k="highway" v="${t}"/>`,
      walk?'<tag k="footway" v="crossing"/>':'<tag k="surface" v="asphalt"/>',"</way>");
  }
  fs.writeFileSync(path.join(dir,"campus.json"),JSON.stringify({bounds:[-210,-20,210,20],r}));
  fs.writeFileSync(path.join(dir,"test.osm"),xml.join("")+"</osm>");
  execFileSync("python3",["tools/build_roads.py","--osm","test.osm"],{cwd:dir});
  const win={};
  Function("window",fs.readFileSync(path.join(dir,"road-survey.js"),"utf8"))(win);
  const {ways,crossings,calming}=win.CampusRoadSurvey;
  assert.deepEqual(ways[0],{id:id(0),surface:"asphalt"});
  assert.deepEqual(ways[299],{id:id(299),surface:"asphalt"});
  assert.deepEqual(ways[300],{id:id(300),footway:"crossing"});
  assert.equal(crossings.length,71);
  assert.deepEqual(crossings[0],{node:id(0),p:[-101.3,10.8],roads:[0],
    dir:[.7071,-.7071],markings:"marked",tactile:false,signal:true});
  assert.deepEqual(crossings[1],{node:id(1),p:[-100.3,9.8],roads:[0,1],
    dir:[.7071,-.7071],markings:"none"});
  assert.deepEqual(crossings.at(-1),{node:id(301),p:[199.7,9.8],roads:[],markings:"unspecified"});
  assert.deepEqual(calming,[{node:id(1),p:[-100.3,9.8],roads:[0,1],type:"hump"}]);
  console.log("ok survey builder: signed steps, large ids, optional flags, directions and road lists");
}finally{
  fs.rmSync(dir,{recursive:true,force:true});
}
