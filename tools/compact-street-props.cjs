// Existing CC0 street props: compact normal streams, no position/topology/material edits.
// Node 18+, no dependencies. Run from repository root: node tools/compact-street-props.cjs
// Regression: node tools/compact-street-props.cjs --check <original git ref>
"use strict";
function assert(c,m){if(!c)throw Error(m)}
function parse(b){
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 assert(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.length,"GLB header");
 const n=v.getUint32(12,true);assert(n%4===0&&v.getUint32(16,true)===0x4e4f534a,"JSON chunk");
 const j=JSON.parse(Array.from(b.subarray(20,20+n),x=>String.fromCharCode(x)).join(""));
 const at=20+n,k=v.getUint32(at,true);assert(k%4===0&&v.getUint32(at+4,true)===0x004e4942&&at+8+k===b.length,"BIN chunk");
 const bin=b.subarray(at+8);assert(j.buffers.length===1&&j.buffers[0].byteLength<=bin.length&&bin.length-j.buffers[0].byteLength<4,"buffer length");
 return {j,bin};
}
function serialize(j,bin){
 const s=JSON.stringify(j).replace(/[^\x00-\x7f]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"));
 const n=Math.ceil(s.length/4)*4,k=Math.ceil(bin.length/4)*4;
 const b=new Uint8Array(28+n+k),v=new DataView(b.buffer);
 [0x46546c67,2,b.length,n,0x4e4f534a].forEach((x,i)=>v.setUint32(4*i,x,true));
 b.fill(32,20,20+n);for(let i=0;i<s.length;i++)b[20+i]=s.charCodeAt(i);
 v.setUint32(20+n,k,true);v.setUint32(24+n,0x004e4942,true);b.set(bin,28+n);return b;
}
function view(p,i){const v=p.j.bufferViews[i];return p.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
function schema(p){
 const {j,bin}=p;assert(j.meshes.length===1&&j.meshes[0].primitives.length===1&&j.bufferViews.length===4&&j.accessors.length===4,"expected single mesh four streams");
 const q=j.meshes[0].primitives[0];assert(q.attributes.POSITION===0&&q.attributes.NORMAL===1&&q.attributes.COLOR_0===2&&q.indices===3&&(q.mode===undefined||q.mode===4),"unexpected attributes");
 const a=j.accessors;const n=a[0].count;
 assert(a[0].componentType===5126&&a[0].type==="VEC3"&&a[1].type==="VEC3"&&a[2].componentType===5121&&a[2].type==="VEC4"&&a[2].normalized===true&&a[3].componentType===5123&&a[3].type==="SCALAR"&&a[3].count%3===0&&a[1].count===n&&a[2].count===n,"stream schema");
 assert(j.materials.length===1&&!j.images&&!j.textures,"expected one untextured material");
 let prev=0;for(let i=0;i<4;i++){const v=j.bufferViews[i];assert(v.buffer===0&&(v.byteOffset||0)%4===0&&(v.byteOffset||0)>=prev&&(v.byteOffset||0)+v.byteLength<=j.buffers[0].byteLength&&a[i].bufferView===i&&!a[i].sparse&&!(a[i].byteOffset),"stream bounds");prev=(v.byteOffset||0)+v.byteLength;}
 assert(view(p,0).length===12*n&&view(p,2).length===4*n&&view(p,3).length===2*a[3].count,"stream sizes");
 const ix=view(p,3),iv=new DataView(ix.buffer,ix.byteOffset,ix.byteLength);for(let i=0;i<a[3].count;i++)assert(iv.getUint16(2*i,true)<n,"index out of range");
 return n;
}
function optimize(input){
 const p=parse(input),n=schema(p),j=p.j;
 if(j.accessors[1].componentType===5122&&j.accessors[1].normalized===true&&j.bufferViews[1].byteStride===8){assert(j.extensionsRequired?.includes("KHR_mesh_quantization")&&j.extensionsUsed?.includes("KHR_mesh_quantization")&&view(p,1).length===8*n,"invalid quantized stream");return input;}
 assert(j.accessors[1].componentType===5126&&!j.accessors[1].normalized&&!j.bufferViews[1].byteStride&&view(p,1).length===12*n,"expected float normals");
 assert(!j.accessors[1].min&&!j.accessors[1].max,"normal bounds unsupported");
 const old=view(p,1),src=new DataView(old.buffer,old.byteOffset,old.byteLength),norm=new Uint8Array(8*n),dst=new DataView(norm.buffer);
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){const f=src.getFloat32(12*i+4*k,true);assert(Number.isFinite(f)&&Math.abs(f)<=1.00001,"invalid normal");dst.setInt16(8*i+2*k,Math.round(Math.max(-1,Math.min(1,f))*32767),true);}
 const streams=[view(p,0),norm,view(p,2),view(p,3)];let size=0;
 for(let i=0;i<4;i++){size=Math.ceil(size/4)*4;j.bufferViews[i].byteOffset=size;j.bufferViews[i].byteLength=streams[i].length;size+=streams[i].length;}
 const bin=new Uint8Array(size);for(let i=0;i<4;i++)bin.set(streams[i],j.bufferViews[i].byteOffset);
 j.buffers[0].byteLength=size;j.bufferViews[1].byteStride=8;j.accessors[1].componentType=5122;j.accessors[1].normalized=true;
 for(const k of ["extensionsUsed","extensionsRequired"])j[k]=Array.from(new Set([...(j[k]||[]),"KHR_mesh_quantization"]));
 return serialize(j,bin);
}
function verify(before,after){
 const a=parse(before),b=parse(after),n=schema(a);assert(schema(b)===n,"vertex count changed");
 assert(b.j.extensionsRequired?.includes("KHR_mesh_quantization")&&b.j.extensionsUsed?.includes("KHR_mesh_quantization")&&b.j.accessors[1].componentType===5122&&b.j.accessors[1].normalized&&b.j.bufferViews[1].byteStride===8&&view(b,1).length===8*n,"quantized schema");
 for(const i of [0,2,3]){const x=view(a,i),y=view(b,i);assert(x.length===y.length&&x.every((v,k)=>v===y[k]),"position/color/index bytes changed");assert(JSON.stringify(a.j.accessors[i])===JSON.stringify(b.j.accessors[i]),"accessor changed");}
 for(const k of ["meshes","materials","nodes","scenes","scene"])assert(JSON.stringify(a.j[k])===JSON.stringify(b.j[k]),k+" changed");
 const x=view(a,1),y=view(b,1),u=new DataView(x.buffer,x.byteOffset,x.byteLength),v=new DataView(y.buffer,y.byteOffset,y.byteLength);let max=0;
 for(let i=0;i<n;i++)for(let k=0;k<3;k++){let f=u.getFloat32(12*i+4*k,true),g=v.getInt16(8*i+2*k,true)/32767;max=Math.max(max,Math.abs(f-g));}
 assert(max<=1/32767,"normal error");assert(after.length<before.length,"no byte savings");assert(optimize(after)===after,"not idempotent");
 return {before:before.length,after:after.length,vertices:n,triangles:a.j.accessors[3].count/3,maxNormalError:max};
}
const IDS=["bench_wood","bench_park","bike_rack","trash_bin"];
if(require.main===module){
 const fs=require("node:fs"),cp=require("node:child_process");
 const libPath="models/cc0/library.json",lib=JSON.parse(fs.readFileSync(libPath,"utf8"));
 const check=process.argv[2]==="--check",ref=process.argv[3];
 if(check&&!ref)throw Error("original git ref required");
 const pending=[];
 for(const id of IDS){
   const path="models/cc0/lib/"+id+".glb",current=fs.readFileSync(path);
   if(check){
     const original=cp.execFileSync("git",["show",ref+":"+path]);
     const report=verify(original,current);
     assert(lib.items[id].bytes===current.length,"manifest byte count");console.log(id,report);
   }else{
     const result=optimize(current);
     if(result===current)continue;
     console.log(id,verify(current,result));pending.push([id,path,result]);
   }
 }
 if(!check&&pending.length){for(const [id,path,result] of pending){fs.writeFileSync(path,result);lib.items[id].bytes=result.length;}fs.writeFileSync(libPath,JSON.stringify(lib,null,1)+"\n");}
}
module.exports={parse,optimize,verify};
