/* 실내 공용 부품 묶음(kit/indoor*.kit.gz, tools/blender/kit/indoor.py) 점검. 실내 배치 호출도 브라우저 없이 확인
   node tests/kit-indoortest.js */
"use strict";
const fs=require('fs'),path=require('path'),zlib=require('zlib'),ROOT=path.resolve(__dirname,'..'),K=f=>path.join(ROOT,'kit',f);
let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++;};
const read=f=>{const b=zlib.gunzipSync(fs.readFileSync(K(f+'.kit.gz'))),n=b.readUInt32LE(4);return JSON.parse(b.subarray(8,8+n).toString('utf8'));};
const FAM=['indoor','indoor-desk','indoor-store','indoor-fix','indoor-door','indoor-small','indoor-floor'],seen=new Map(),twice=[],shape=[],heavy=[];let total=0,kb=0;
for(const f of FAM){
  if(!fs.existsSync(K(f+'.kit.gz'))){ok(false,f+' 묶음 파일 없음');continue;}
  const J=read(f),size=fs.statSync(K(f+'.kit.gz')).size/1024;total+=J.parts.length;kb+=size;
  ok(size<=300&&J.family===f,`${f}: 부품 ${J.parts.length}, ${size.toFixed(0)}KB`);if(J.atlas)ok(fs.existsSync(K(J.atlas))&&fs.statSync(K(J.atlas)).size<120*1024,`${f} 그림판 ${J.atlas}`);
  for(const p of J.parts){
    if(seen.has(p.id))twice.push(`${p.id}(${seen.get(p.id)}, ${f})`);seen.set(p.id,f);const t=p.lods.map(l=>(l[1]+(l[4]||0))/3);
    if(t.length!==3||!(t[0]>=t[1]&&t[1]>=t[2]&&t[2]>0)||!p.box.every(Number.isFinite)||p.box.some((v,i)=>i<3&&v>p.box[i+3]))shape.push(p.id+' '+t);
    if(t[0]>3600||t[1]>1200||t[2]>420)heavy.push(p.id+' '+t);
  }
}
ok(!twice.length,'이름이 겹치는 부품 '+twice);ok(!shape.length,'단계 셋과 상자가 올바름 '+shape);ok(!heavy.length,'삼각형 한도(가까이 3600, 보통 1200, 멀리 420) '+heavy);
// Run real room builders. A floor can select its own packs and a part id
// may be computed from the location. Text matches cannot check either.
{
  const window={THREE:require("../three.min.js"),KwanjeongVista(){}};
  const Rooms=window.Rooms={defs:{},register(id,d){this.defs[id]=d;}};
  const kit=window.PlayKit={
    L:(_,en,...args)=>en.replace(/\{[s#]\}/g,()=>args.shift()),hour:()=>12,rain:()=>false,season:()=>"autumn",
    ready(){},T:(fn,alt)=>{try{return fn();}catch{return alt;}}
  };
  // Match tests/indoor-routing.cjs for canvas and room helpers.
  const g=new Proxy({getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
  const document={currentScript:{src:"https://game.local/rooms.js"},createElement:()=>({getContext:()=>g})};
  const shell=fs.readFileSync(path.join(ROOT,"rooms.js"),"utf8");
  const start=shell.indexOf("function batchStatic("),end=shell.indexOf("function prepareActor(",start);
  if(start<0||end<=start)throw Error("missing room builder");
  const build=Function("window","document","LOW",`
    const ro=null,buildAvatar=()=>({grp:new window.THREE.Group()});
    ${shell.slice(start,end)}
    return build;
  `)(window,document,()=>low);
  const look=window.RoomLook=require("./room-tools.cjs")(window),tools=look.tools;
  const packs=new Map(),miss=new Set();
  let room,low,used=0;
  look.tools=(c,...args)=>{
    tools(c,...args);
    for(const key of ["part","partMesh"]){
      const fn=c[key];
      c[key]=(id,...a)=>{
        used++;
        if(!(Rooms.defs[room].kits||[]).some(name=>packs.get(name).has(id)))miss.add(room+" "+id);
        return fn(id,...a);
      };
    }
  };
  for(const f of ["building-geometry.js","room-arts.js",...fs.readdirSync(ROOT).filter(n=>/^room-.*\.js$/.test(n)&&n!=="room-arts.js")]){
    Function("window","document","Rooms","PlayKit",fs.readFileSync(path.join(ROOT,f),"utf8"))(window,document,Rooms,kit);
  }
  Rooms.register("example-commons",window.CommonsRoom.create("919","Residence","commons"));
  Rooms.register("example-lecture",window.LectureRoom.create("302","Campus","lecture"));
  Rooms.register("example-atrium",window.AtriumRoom.create("138","Campus","science"));
  const old=window.THREE.TextureLoader.prototype.load;
  window.THREE.TextureLoader.prototype.load=()=>{};
  let checked=0;
  try{
    for(const [id,def] of Object.entries(Rooms.defs)){
      for(const name of def.kits||[])if(!packs.has(name))packs.set(name,new Set(read(name).parts.map(p=>p.id)));
      room=id;low=true;build(def);low=false;build(def);checked++;
    }
  }finally{window.THREE.TextureLoader.prototype.load=old;}
  ok(checked>=55&&used>0&&!miss.size,`방 ${checked}곳, 양쪽 품질에서 부품 호출 ${used}회, 빠진 것 `+[...miss].slice(0,20));
}
const doc=fs.existsSync(path.join(ROOT,'docs/kit-indoor.md'))?fs.readFileSync(path.join(ROOT,'docs/kit-indoor.md'),'utf8'):'';ok([...seen.keys()].every(id=>doc.includes('| `'+id+'` |')),'목록 문서 docs/kit-indoor.md 에 모두 적힘 '+[...seen.keys()].filter(id=>!doc.includes('| `'+id+'` |')).slice(0,8));
console.log(`모두 ${total}종, ${kb.toFixed(0)}KB`);process.exit(bad?1:0);
