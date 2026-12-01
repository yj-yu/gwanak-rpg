// Run: node tests/wild-reach-regression.js
// Exercise the actual reach helper using synthetic campus geometry, and verify all
// three player entry points route through it. Scripted story battles are unchanged.
function run(source){
  let count=0;const ok=(v,msg)=>{if(!v)throw Error(msg);count++;};
  const from=source.indexOf("function canEncounter("),to=source.indexOf("function labelDraw(",from);
  ok(from>=0&&to>from,"reach helper exists");
  const P={x:0,z:0};let wall=()=>false,height=()=>0,queries=0;
  const G={P,buildingAt(x,z){queries++;return wall(x,z);}};
  const can=new Function("G","gy",source.slice(from,to)+";return canEncounter;")(G,(x,z)=>height(x,z));
  const m={x:6,z:0,st:"idle"};
  ok(can(m,7),"near open creature");
  ok(!can({...m,x:8},7),"automatic range");
  ok(can({...m,x:11},12),"keyboard range");
  ok(can({...m,x:44},45),"click range");
  queries=0;ok(!can({...m,x:46},45)&&queries===0,"distant click exits before collision sampling");
  wall=x=>x>=2.4&&x<=3.6;ok(!can(m,7),"building between player and creature");
  wall=x=>x>=5.9;ok(!can(m,7),"creature endpoint inside building");
  wall=()=>false;height=x=>x>=5?5:0;ok(!can(m,7),"different ground level");
  height=x=>x*.5;ok(can(m,7),"walkable grade remains eligible");
  height=()=>0;P.inside=true;ok(!can(m,7),"indoors");P.inside=false;
  P.riding=true;ok(!can(m,7),"riding");P.riding=false;
  ok(!can({...m,st:"fight"},7)&&!can({...m,x:NaN},7),"invalid targets");
  ok(can({...m,x:0},7),"zero distance");
  queries=0;ok(can({...m,x:45},45)&&queries<=36,"bounded geometry queries");
  ok(source.includes("calm()&&canEncounter(m,ENG))battle(m)")&&source.includes("filter(m=>canEncounter(m,12))")&&source.includes("if(!canEncounter(m,PICK))continue"),"auto, keyboard and pointer use reach check");
  ok(source.includes("if(v.z>=1||v.z<=-1)continue"),"off-frustum clicks rejected");
  return count;
}
if(typeof module!=="undefined"&&require.main===module){
 const fs=require("node:fs"),path=require("node:path");
 console.log("PASS "+run(fs.readFileSync(path.join(__dirname,"..","wild.js"),"utf8"))+" checks");
}
