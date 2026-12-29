// node tests/road-decals.cjs
// Mobile roads only upload a 512 x 256 map. Check all eight marking cells,
// including the text origin and font scale after applying the mobile guard.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const read=n=>fs.readFileSync(require.resolve("../"+n+".js"),"utf8");
const road=read("roads");
function part(s,a,b){
  const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
  assert.ok(i>=0&&j>i,a);
  return s.slice(i,j);
}
function run(phone,full){
  const T={...require("../three.min.js")},window={THREE:T},boards=[],cells=[],text=[];
  let px,py,box,clipped,segments=0;
  const document={createElement(name){
    assert.equal(name,"canvas");
    const c={tagName:"CANVAS"},stack=[];
    let x=0,y=0,s=1,t=1;
    const ctx=new Proxy({
      createRadialGradient(){return {addColorStop(){}};},
      rect(u,v,w,h){if(cells.length===7)box=[u,v,u+w,v+h];},
      clip(){
        if(cells.length===7)clipped=box;
      },
      moveTo(u,v){px=u;py=v;},
      lineTo(u,v){
        if(cells.length===7){
          // Off-tile wear used to cross the speed limit in the row above.
          if(Math.abs(v)>128||Math.abs(u)>128){
            const [l,b,r,t]=clipped||[];
            assert.ok(l>=-128&&b>=-128&&r<=128&&t<=128,"wear outside its tile");
          }
          assert.ok(Math.hypot(u-px,v-py)<39,"jump from a branch tip to the main crack");
          segments++;
        }
        px=u;py=v;
      },
      save(){stack.push([x,y,s,t]);},restore(){[x,y,s,t]=stack.pop();},
      scale(a,b){s*=a;t*=b;},
      translate(a,b){x+=s*a;y+=t*b;cells.push([x/c.width,y/c.height,s/c.width,t/c.height]);},
      fillText(str,a,b){text.push([str,this.font,(x+a*s)/c.width,(y+b*t)/c.height]);},
    },{get:(obj,k)=>obj[k]??(()=>{})});
    c.getContext=()=>ctx;boards.push(c);return c;
  }};
  Function("window","document","MOBILE","QS",
    part(read("perf"),"function guardMobileTextures()","/* 휴대폰:")+"guardMobileTextures();"
  )(window,document,phone,new URLSearchParams(full?"mobtex=full":""));
  const {tex,uv}=Function("document","T","roadAnisotropy",
    part(road,"const AT=document.createElement","for(const dc of decals)")+
    part(road,"const atTex=","const mDec=")+
    "return {tex:atTex,uv:Array.from({length:8},(_,i)=>cellUV(i))};"
  )(document,T,4);
  const size=phone&&!full?512:1024;
  assert.equal(tex.image.width,size);
  assert.equal(tex.image.height,size/2);
  assert.equal(tex.anisotropy,4);
  assert.equal(tex.colorSpace,T.SRGBColorSpace);
  assert.deepEqual(boards.map(c=>[c.width,c.height]),[[size,size/2]]);
  assert.equal(tex.image,boards[0]);
  assert.equal(cells.length,8);
  assert.ok(segments>18,"keep the crack and branches");
  for(let i=0;i<8;i++){
    const [u0,u1,v0,v1]=uv[i];
    assert.deepEqual(cells[i],[(u0+u1)/2,1-(v0+v1)/2,1/1024,1/512]);
  }
  assert.deepEqual(text.map(a=>a[0]),["천천히","30","버스"]);
  return {cells,text,uv};
}
const pc=run(false,false);
assert.deepEqual(run(true,false),pc);
assert.deepEqual(run(true,true),pc);
console.log("PASS road decals:",pc.cells.length,"cells,",pc.text.length,"labels");
