// node tests/dure-loop.cjs
// Capture the actual PCM sent to Web Audio. No browser, network or sound output.
"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const src=fs.readFileSync(path.join(__dirname,"..","room-dure.js"),"utf8");
const listeners=new Set(),document={
  addEventListener(name,fn){assert.equal(name,"visibilitychange");listeners.add(fn);},
  removeEventListener(name,fn){listeners.delete(fn);}
};
let count=0,live=0,output;
class AudioContext{
  constructor(){this.sampleRate=44100;this.currentTime=0;count++;}
  createBuffer(channels,n,rate){
    assert.equal(channels,1);assert.equal(rate,this.sampleRate);
    const samples=new Float32Array(n);
    return {getChannelData:()=>samples};
  }
  createGain(){return {gain:{},connect(){}};}
  createBufferSource(){
    return {connect(){},start(){assert.ok(this.loop);assert.equal(++live,1);output=this.buffer.getChannelData(0);},stop(){live--;}};
  }
  async close(){live=0;}
  async resume(){}
}
const win={AudioContext,__audio:{S:{master:.8,sfx:.8}}};
const code=src.slice(src.indexOf("const rhythms="),src.indexOf("for(const practice of"));
const {play,stop}=new Function("window","document","const pi=Math.PI;"+code+"\nreturn {play,stop};")(win,document);
const seen=new Set();
for(let beat=0;beat<3;beat++)for(let tune=0;tune<3;tune++){
  assert.equal(play({beat,tune}),true);
  assert.equal(output.length,Math.round(44100*.27*8));
  let peak=0;
  for(const y of output)peak=Math.max(peak,Math.abs(y));
  assert.ok(peak>.05&&peak<1);
  seen.add(require("node:crypto").createHash("sha256").update(output).digest("hex"));
}
assert.equal(seen.size,9);
assert.equal(count,1);
assert.equal(listeners.size,1);
document.hidden=true;for(const fn of listeners)fn();
assert.equal(live,0);assert.equal(listeners.size,0);
win.__audio.S.mute=true;
assert.equal(play({beat:0,tune:0}),false);assert.equal(count,1);
win.__audio.S.mute=false;document.hidden=false;
assert.ok(play({beat:0,tune:0}));stop();stop();
assert.equal(live,0);assert.equal(listeners.size,0);
console.log("PASS: nine distinct loops, gain range, mute, hide and close");
