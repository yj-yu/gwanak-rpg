// Real GLB and donor NPC integration, no browser, renderer or network required.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const THREE=require('../three.min.js');
globalThis.window={THREE};
globalThis.document={};
globalThis.ProgressEvent??=class {};
require('../gltf-loader.js');
const nativeFetch=globalThis.fetch;
globalThis.fetch=async input=>{
 const url=new URL(input instanceof URL?input.href:String(input));
 if(url.protocol!=='file:')throw Error('unexpected network request '+url);
 return new Response(await fs.readFile(url));
};
class FileLoader extends THREE.GLTFLoader{
 async loadAsync(url){
  const b=await fs.readFile(new URL(url));
  return this.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 }
}
const {createCampusNpc}=await import('../koop/adapter.js');
const scene=new THREE.Scene(),host=new THREE.Group(),fallback=new THREE.Group();
host.add(fallback);scene.add(host);
const home={},office={};
const n={id:21,arch:'grad',x:0,z:0,vis:true,loc:null,home,office,path:[[20,0]],sched:[{h0:0,h1:8,b:home},{h0:8,h1:24,b:office}],obj:host,bubT:0};
const G={scene,P:{x:0,z:0},speed:1,hourOf:()=>10,dayIdx:()=>1,walkable:()=>true,buildingAt:()=>null};
const api=await createCampusNpc(G,{THREE,Loader:FileLoader});
assert.equal(api.status,'ready');
const p=api.profileFor(n);
assert.equal(p,api.profileFor(n),'stable citizen profile');
assert(p.heightM>=1.4&&p.heightM<=2.1);
assert(p.colors.skin&&p.colors.hair&&p.top&&p.legs);
const dressed=new Map([[host,{kind:'npc',obj:n,host,inst:{wrapper:fallback}}]]);
for(let i=0;i<60;i++){api.beginFrame([n],1/60);assert(api.walk(n,1/60));host.position.set(n.x,0,n.z);}
assert(n.x>.8&&n.x<2.1,'actual KoreaWorld walking pace '+n.x);
assert.equal(n.path.length,1);
let t=0;
while(api.count!==1&&t<300){
 api.render(1/60,dressed,false);
 await new Promise(r=>setTimeout(r,50));t++;
}
api.render(1/60,dressed,false);
assert.equal(api.count,1,'original KoreaWorld near-avatar built');
assert.equal(fallback.visible,false,'fallback replaced only after donor model exists');
const avatar=scene.children.find(x=>x.name==='npc-avatar'&&x.visible);
assert(avatar,'rendered donor avatar');
let skin=0;avatar.traverse(o=>{if(o.isSkinnedMesh)skin++;});
assert(skin>=4,'actual modular GLB skins');
assert(Math.abs(avatar.position.x-n.x)<1e-6,'donor world position follows campus NPC');
for(let i=0;i<60;i++)api.render(1/60,dressed,false);
n.vis=false;host.visible=false;api.render(1/60,dressed,false);
assert.equal(fallback.visible,true,'restore old model outside donor selection');
assert.equal(api.count,0,'hidden NPC released');
api.dispose();
assert(!scene.children.some(x=>x.name==='npc-avatar'),'donor models disposed');
globalThis.fetch=nativeFetch;
console.log('PASS KoreaWorld NPC: real GLB assembly, stable profile, physical pace, fallback handoff, cleanup');
