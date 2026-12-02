// Run: node tests/gfx-facade-prepare-regression.cjs
// Real Three.js materials and actual shader hooks; simulated GPU link readiness.
const fs=require('node:fs'),path=require('node:path'),T=require('../three.min.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const source=read('gfx-plus.js'),night=read('night-lights.js');
let checks=0;
function check(v,label){if(!v)throw Error(label);checks++;}
function cut(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<=i)throw Error('missing source boundary: '+a);return s.slice(i,j);}
const window={THREE:T};
new Function('window','location','setInterval','URLSearchParams',night)(window,{search:''},()=>0,URLSearchParams);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),props=new WeakMap();
let ready=false,time=100000;
const calls=[],disposed=[];
const R={properties:{get(m){if(!props.has(m))props.set(m,{});return props.get(m);}},
  shadowMap:{type:1},getRenderTarget:()=>null,getContext:()=>({isContextLost:()=>false}),
  compile(batch){batch.traverse(mesh=>{
    const m=mesh.material,p=R.properties.get(m);
    const sh={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    m.onBeforeCompile(sh,R);calls.push({mesh,m,sh,key:m.customProgramCacheKey()});
    p.currentProgram={isReady:()=>ready,getUniforms:()=>({})};
    if(!p.listener){p.listener=true;m.addEventListener('dispose',()=>{disposed.push(m);props.delete(m);});}
  });}};
const G={scene,camera},API={on:true},ST={patched:0,errors:0};
const code=cut(source,'const U=','// 재질 종류:')+
 cut(source,'function canPatch','/* ───────── 땅 높이 지도');
const h=new Function('T','G','R','API','ST','performance','FX','season','tierNow','SNOW',code+
 ';parallel=true;return {enqueue,advanceEffects,seen};')(T,G,R,API,ST,{now:()=>time},()=>({ao:true}),()=> 'winter',()=> 'mid',{v:0,manual:0});
function fixture(){
 const m=new T.MeshStandardMaterial(),mesh=new T.Mesh(new T.BoxGeometry(),m);
 window.NightLights.patch(m,{cells:[4,4],seed:2});
 scene.add(mesh);R.properties.get(m).currentProgram={};
 return {m,mesh,hook:m.onBeforeCompile,key:m.customProgramCacheKey(),version:m.version};
}
function start(f){ready=false;time+=1000;h.enqueue(f.m,3,f.mesh);check(h.advanceEffects()===true,'queued compile');return calls.at(-1);}
const a=fixture(),preview=start(a);
check(preview.m!==a.m&&preview.mesh!==a.mesh,'compile-only views');
check(a.mesh.material===a.m&&a.mesh.parent===scene,'live scene untouched');
check(a.m.onBeforeCompile===a.hook&&a.m.version===a.version&&!a.m.userData.gpKind,'live material unchanged before link');
check(preview.sh.fragmentShader.includes('float nlFoot')&&preview.sh.fragmentShader.includes('float gpWall'),'both shader injections retained');
check(preview.sh.uniforms.nlCells===a.m.userData.nlU.nlCells,'same night uniform identity');
check(preview.key!==a.key,'combined program distinct cache key');
check(h.advanceEffects()===undefined&&a.m.onBeforeCompile===a.hook,'unready program cannot replace live hook');
ready=true;check(h.advanceEffects()===true,'ready program published');
check(a.m.userData.gpKind===3&&a.m.version===a.version+1,'live shader updated once');
check(calls.at(-1).m===a.m&&calls.at(-1).key===preview.key,'published material uses prepared key');
check(disposed.includes(preview.m)&&!disposed.includes(a.m),'only staging material released');
check(calls.at(-1).sh.uniforms.nlCells===a.m.userData.nlU.nlCells,'night uniforms survive publish');
const b=fixture(),stale=start(b);
b.mesh.geometry=new T.BoxGeometry(2,2,2);h.advanceEffects();
check(!b.m.userData.gpKind&&b.m.onBeforeCompile===b.hook,'geometry replacement invalidates preview');
check(!disposed.includes(stale.m),'unfinished cancelled program not disposed early');
const count=calls.length;time+=1000;h.advanceEffects();
check(calls.length===count,'retiring program blocks further staging');
ready=true;h.advanceEffects();
check(disposed.includes(stale.m),'cancelled preview released after ready');
check(calls.length===count+1&&calls.at(-1).mesh.geometry===b.mesh.geometry,'retry uses replacement geometry');
h.advanceEffects();check(b.m.userData.gpKind===3,'retry publishes current geometry shader');
const c=fixture(),orphan=start(c);
c.mesh.material=new T.MeshStandardMaterial();h.advanceEffects();
check(!c.m.userData.gpKind&&!h.seen.has(c.m),'removed material not patched');
ready=true;h.advanceEffects();
check(disposed.includes(orphan.m)&&c.mesh.material!==c.m,'orphan staging released without replacing new material');
console.log('PASS: '+checks+' facade shader staging checks');
