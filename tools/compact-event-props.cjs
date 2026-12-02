// Optimize existing untextured event props, preserving topology, dimensions and materials.
"use strict";
const {optimize,verify}=require("./compact-street-props.cjs");
const fs=require("node:fs"),cp=require("node:child_process"),assert=require("node:assert/strict");
const IDS=["stall","canopy","parasol","banner_frame","tent"];
const libPath="models/cc0/library.json",lib=JSON.parse(fs.readFileSync(libPath,"utf8"));
const check=process.argv[2]==="--check",ref=process.argv[3];
if(check&&!ref)throw Error("original git ref required");
const pending=[];
for(const id of IDS){
 const path="models/cc0/lib/"+id+".glb",current=fs.readFileSync(path);
 if(check){const original=cp.execFileSync("git",["show",ref+":"+path]);console.log(id,verify(original,current));assert.equal(lib.items[id].bytes,current.length);}
 else {const result=optimize(current);if(result!==current){console.log(id,verify(current,result));pending.push([id,path,result]);}}
}
if(!check&&pending.length){for(const [id,path,result] of pending){fs.writeFileSync(path,result);lib.items[id].bytes=result.length;}fs.writeFileSync(libPath,JSON.stringify(lib,null,1)+"\n");}
