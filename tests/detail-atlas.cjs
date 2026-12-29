// node tests/detail-atlas.cjs
// Count all source and upload canvases and inspect text positions at both
// extremes of the UV grid with the game's actual mobile texture guard.
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
const read=k=>fs.readFileSync(require.resolve("../"+k+".js"),"utf8");
const src=read("real-details"),perf=read("perf");
function part(code,start,end){
  const a=code.indexOf(start),b=code.indexOf(end,a+start.length);
  assert.ok(a>=0&&b>a,start);
  return code.slice(a,b);
}
function inspect(phone,full){
  const all=[],labels=[],T={...require("../three.min.js")},window={THREE:T};
  const document={createElement(name){
    assert.equal(name,"canvas");
    const c={tagName:"CANVAS"},state=[];
    let X=0,Y=0,s=1,t=1;
    const g={canvas:c,beginPath(){},rect(){},clip(){},fillRect(){},clearRect(){},drawImage(){},
      save(){state.push([X,Y,s,t]);},restore(){[X,Y,s,t]=state.pop();},
      scale(x,y){s*=x;t*=y;},translate(x,y){X+=s*x;Y+=t*y;},
      measureText(text){return {width:text.length*12};},
      fillText(text,x,y){labels.push([text,(X+x*s)/c.width,(Y+y*t)/c.height,s/c.width,t/c.height]);}
    };
    c.getContext=()=>g;all.push(c);return c;
  }};
  Function("window",read("sign-lettering"))(window);
  Function("window","document","MOBILE","QS",part(perf,"function guardMobileTextures()","/* 휴대폰:")+
    "guardMobileTextures();")(window,document,phone,new URLSearchParams(full?"mobtex=full":""));
  const boards=Function("T","document","SignLettering","assert",
    part(src,"const FONT=","// 색:")+"const C={blue:'#013'};"+
    part(src,"/* ───── 글씨 아틀라스","function face(")+
    part(src,"// 3-3)","const WN=[];")+`
    for(let i=0;i<32;i++)assert.equal(textCell("s"+i,"Gate "+i,{aspect:2}),i);
    assert.equal(textCell("s1","again"),1);
    for(let i=0;i<384;i++)assert.equal(numSlot(String(i)),i);
    assert.equal(numSlot("330"),330);
    return [srgb(new T.CanvasTexture(SC)),srgb(new T.CanvasTexture(NC))];`
  )(T,document,window.SignLettering,assert);
  const size=phone&&!full?512:1024;
  for(const tex of boards){
    assert.equal(tex.image.width,size);assert.equal(tex.image.height,size);
    assert.equal(tex.colorSpace,T.SRGBColorSpace);
    assert.equal(tex.anisotropy,4);
  }
  assert.equal(labels.length,416);
  assert.deepEqual(labels[31].slice(0,3),["Gate 31",7/8,15/16]);
  assert.equal(labels.at(-1)[0],"383");
  assert.ok(Math.abs(labels.at(-1)[1]-23/24)<1e-12);
  const bytes=all.reduce((n,c)=>n+c.width*c.height*4,0);
  console.log({phone,full,canvases:all.length,bytes});
  assert.equal(bytes,2*size*size*4,"no full-size source in addition to the mobile texture");
  assert.equal(all.length,2);
  return labels;
}
const full=inspect(false,false);
assert.deepEqual(inspect(true,true),full);
assert.deepEqual(inspect(true,false),full);
console.log("PASS real-detail signs and wall numbers");
