// center-grounds.js 를 브라우저 없이 높음과 낮음 두 단계로 짓는다: 오류와 NaN 정점이 없는지, 삼각형 수가 예산 안인지 본다
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const D=JSON.parse(read('campus.json')),[X0,Z0,X1,Z1]=D.bounds,n=D.hm.n,v=D.hm.v;
const hAt=(x,z)=>{const u=(x-X0)/(X1-X0)*(n-1),w=(z-Z0)/(Z1-Z0)*(n-1),i=Math.floor(u),j=Math.floor(w),a=u-i,b=w-j,g=(i,j)=>v[j*n+i];
  return g(i,j)*(1-a)*(1-b)+g(i+1,j)*a*(1-b)+g(i,j+1)*(1-a)*b+g(i+1,j+1)*a*b-46;};// 게임의 고른 도로 높이(CommonsPad 의 ROAD)와 비슷해지는 바닥값
for(const gfx of ['high','low']){
console.log('== '+gfx);
const grad={fillRect(){},fillStyle:''};
const ctx={console,URLSearchParams,setTimeout,performance,location:{search:'?gfx='+gfx},document:{createElement:()=>({getContext:()=>grad,width:0,height:0})}};
ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);vm.runInContext(read('three.min.js'),ctx);
const T=ctx.THREE,scene=new T.Scene(),built=[];
function Batch(){this.p=[];this.i=[];}
Batch.prototype.v=function(x,y,z){assert.ok([...arguments].every(Number.isFinite),'NaN '+[...arguments]);this.p.push([x,y,z]);return this.p.length-1;};
Batch.prototype.quad=function(...q){this.i.push(...q.slice(0,4));};
ctx.__g={scene,hAt};
const add=(name,fill)=>{const b=new Batch();fill(b);assert.ok(b.p.length,name);built.push([name,b.p.length]);};
ctx.Roads={ready:true,groundHeight:hAt,surfaceH:(x,z)=>hAt(x,z)+.05,addRoadDetailMesh:add};
// landmarks.js 앞머리의 CommonsPad 와 central-library.js 의 보행로 자리만 떼어 쓴다
const lm=read('landmarks.js'),cut=lm.indexOf('if(!/[?&]center=0/'),end=lm.indexOf('\n}\n',cut)+3;vm.runInContext(lm.slice(cut,end),ctx);
const cl=read('central-library.js'),c0=cl.indexOf('const TERRACE={'),c1=cl.indexOf('\n  }});',c0)+7;
vm.runInContext('const API={};'+cl.slice(c0,c1).replace('API.terrace=TERRACE;','window.CentralLib={ready:true,terrace:TERRACE};'),ctx);
for(const pad of ctx.RoadSmoothPads){
  const c=pad.poly.reduce((s,q)=>[s[0]+q[0]/pad.poly.length,s[1]+q[1]/pad.poly.length],[0,0]);
  const y=pad.levelFn(c[0],c[1],pad.level);assert.ok(Number.isFinite(y)&&Math.abs(y-hAt(...c))<9,pad.name);console.log(pad.name,'raw',hAt(...c).toFixed(1),'level',y.toFixed(1));
}
vm.runInContext(read('center-grounds.js'),ctx);
assert.ok(ctx.CenterGrounds.ready);assert.equal(ctx.CenterGrounds.error,undefined);
let tris=0;scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry,p=g.attributes.position;for(const x of p.array)assert.ok(Number.isFinite(x),o.name);
  const t=(g.index?g.index.count:p.count)/3*(o.isInstancedMesh?o.count:1);tris+=t;const s=g.boundingSphere;console.log(o.name,Math.round(t),s&&s.center.toArray().map(q=>+q.toFixed(1)));});
const deck=ctx.CommonsPad;console.log('회랑 지붕',[9,30,50,70,86].map(s=>[deck.deck(s).toFixed(1),hAt(...deck.at(s,4)).toFixed(1)]),'어린 나무',JSON.stringify(ctx.CenterGrounds.young()));
for(const [a,b] of deck.stairs){const m=(a+b)/2,first=deck.step(...deck.at(m,deck.foot+.05)),last=deck.step(...deck.at(m,deck.top-.05));
  assert.ok(first>deck.road(m)&&Math.abs(last-(deck.deck(m)-.1))<.01&&last-first>3,'계단 높이');assert.equal(deck.step(...deck.at(a-1,deck.foot+2)),undefined);}
assert.ok(tris<40000,'tris '+tris);console.log('PASS',built,Math.round(tris),ctx.CenterGrounds.stats);
}
