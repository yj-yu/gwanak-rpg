/* 실내 공용 부품 묶음(kit/indoor*.kit.gz, tools/blender/kit/indoor.py) 점검. 브라우저 없이 1초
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
// 방이 쓰는 부품이 그 방이 받는 묶음 안에 있는지: kits:[...] 와 c.part("...") 을 글자로 훑는다
const all={},has=(k,id)=>{if(!(k in all))all[k]=fs.existsSync(K(k+'.kit.gz'))?new Set(read(k).parts.map(p=>p.id)):null;return !all[k]||all[k].has(id);},miss=[];let used=0;
for(const f of fs.readdirSync(ROOT).filter(f=>/^room-.*\.js$/.test(f))){const s=fs.readFileSync(path.join(ROOT,f),'utf8'),kits=[...s.matchAll(/kits:\s*\[([^\]]*)\]/g)].flatMap(m=>[...m[1].matchAll(/["']([\w-]+)["']/g)].map(q=>q[1]));if(!kits.length)continue;
  for(const m of s.matchAll(/c\.part(?:Mesh)?\(\s*["']([\w-]+)["']/g)){used++;if(!kits.some(k=>has(k,m[1])))miss.push(f+' '+m[1]);}}
ok(!miss.length,`방에서 부르는 부품 ${used}곳, 묶음에 없는 것 `+[...new Set(miss)].slice(0,12));
const doc=fs.existsSync(path.join(ROOT,'docs/kit-indoor.md'))?fs.readFileSync(path.join(ROOT,'docs/kit-indoor.md'),'utf8'):'';ok([...seen.keys()].every(id=>doc.includes('| `'+id+'` |')),'목록 문서 docs/kit-indoor.md 에 모두 적힘 '+[...seen.keys()].filter(id=>!doc.includes('| `'+id+'` |')).slice(0,8));
console.log(`모두 ${total}종, ${kb.toFixed(0)}KB`);process.exit(bad?1:0);
