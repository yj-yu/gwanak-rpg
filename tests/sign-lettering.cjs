// node tests/sign-lettering.cjs
// The distance, font weight and fallback face change the width of each sign.
// Require the same last fitting integer size, including hinted glyphs and ties.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const source=fs.readFileSync(require.resolve("../nature-kit.js"),"utf8");
const a=source.indexOf("K.text=function"),b=source.indexOf("/*",a);
assert(a>=0&&b>a);
const draw=new Function("K",source.slice(a,b)+"return K.text;")({});
const cases=["자운암 능선","연주대 방면","공대 1.2km","Gwanaksan Park Outdoor Botanical Garden","Trail stamp",""];
let max=0,calls=0,reference=0,rows=0;
for(const w of [18,43,68,105,211,244,320,594])for(const h of [9,14,18,35,56,90,168])for(const label of cases){
  for(const hint of [false,true]){
    const advance=Array.from(label).reduce((n,c)=>n+(c.charCodeAt(0)>127?1:c===" " ? .25 : .55),0);
    const width=px=>hint?Math.ceil(advance*(px-.25)/5)*5:advance*px;
    let goal=Math.floor(h*.62),reads=0;
    reference++;
    while(width(goal)>w*.92&&goal>8){goal--;reference++;}
    const ctx={
      size(){assert(this.font.startsWith("500 "));return parseInt(this.font.split(" ")[1]);},
      measureText(text){assert.equal(text,label);reads++;return {width:width(this.size())};},
      fillText(text,x,y){
        assert.equal(text,label);assert.equal(this.size(),goal);
        assert.equal(x,w*.04+3);assert.equal(y,h/2+7);assert.equal(this.fillStyle,"#bc9");
        rows++;
      }
    };
    draw(ctx,[{t:label,w:"500",c:"#bc9"}],3,7,w,h,{align:"left"});
    max=Math.max(max,reads);calls+=reads;
  }
}
assert.equal(rows,672);assert(max<=10);assert(calls<reference/2);
console.log("PASS",rows,"rows, measurements",reference,"to",calls,"max",max);
