// Resolve the same door and lift destinations as indoor-access.js, without WebGL or network.
"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
async function indoorScripts(){
  const read=f=>fs.readFileSync(path.join(root,f),"utf8");
  const first=read("index.html").match(/<script>([\s\S]*?)<\/script>/)[1];
  function preview(search,pathname="/gwanak-rpg/"){
    const effects=[],hash="#visit";
    const location={search,pathname,hash,replace(url){effects.push(url);}};
    vm.runInNewContext(first,{URLSearchParams,location,window:{stop(){effects.push("stop");}}});
    return effects;
  }
  for(const q of ["?interior=80&lang=en","?interior=100&lang=en","?server=off&interior=70&floor=0","?interior=62-1&floor=8"])
    assert.deepEqual(preview(q),["stop","interior.html"+q+"#visit"]);
  for(const q of ["","?interior=not-listed","?interior=100&rooms=0","?interior=70&mode=gps","?mode=field&interior=100"])
    assert.deepEqual(preview(q),[]);
  assert.deepEqual(preview("?interior=100","/gwanak-rpg/interior.html"),[]);
  const requested=new Set(),Rooms={defs:{},register(id,d){this.defs[id]=d;},prepare:async d=>d};
  const ctx=vm.createContext({
    location:{search:""},innerWidth:1100,innerHeight:700,URLSearchParams,Rooms,addEventListener(){},
    PlayKit:{L:(ko,en,...args)=>en.replace(/\{[s#]\}/g,()=>args.shift()),hour:()=>12,rain:()=>false},
    document:{createElement(){return {};},head:{appendChild(s){
      const file=s.src;
      assert.match(file,/^[a-z0-9-]+\.js$/);
      requested.add(file);
      vm.runInContext(read(file),ctx,{filename:file});
      s.onload();
    }}}
  });
  ctx.window=ctx;
  vm.runInContext(read("indoor-access.js"),ctx,{filename:"indoor-access.js"});
  const api=ctx.IndoorAccess;
  assert.equal(requested.size,0,"no room built on initial entry");
  assert.equal(api.route({dong:"80",name:"동물병원"}),"vmth");
  assert.equal(api.route({dong:"80",wingOf:"80"}),null);
  assert.notEqual(api.route({dong:"80-1",name:"동물병원 신관"}),"vmth");
  let doors=0,otherFloors=0;
  for(const [i,raw] of JSON.parse(read("campus.json")).b.entries()){
    if(raw.p.length<3)continue;
    const b={i,dong:raw.d,k:/학생회관/.test(raw.n)?"food":raw.k,name:raw.n,en:raw.en,
      inCampus:raw.in,wingOf:raw.wingOf,shelterType:raw.shelterType};
    if(!api.route(b))continue;
    const floors=[];let offered=false;
    api.offer(b,(text,click,main,id)=>{
      assert(text&&!text.includes("undefined"),"room label "+id);
      if(main)offered=true;
      else floors.push(id.match(/^indoor-(-?\d+)f$/)[1]);
    });
    assert(offered,"no door for "+b.dong);
    for(const f of [undefined,...floors]){
      const room=await api.prepare(b,f);
      assert.equal(typeof room.build,"function","missing builder for "+b.dong+" at "+f);
      if(f==null)doors++;else otherFloors++;
    }
  }
  assert(doors&&otherFloors);
  return {requested,doors,otherFloors};
}
module.exports=indoorScripts;
if(require.main===module)indoorScripts().then(({requested,doors,otherFloors})=>console.log("Indoor routes",doors,otherFloors,requested.size)).catch(e=>{console.error(e);process.exitCode=1;});
