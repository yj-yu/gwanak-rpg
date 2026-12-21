// node tests/run.js tests/mountain-cover-recovery.js
// Only the status of the WorldCover response is varied. Use the real
// elevation model and land classes and simulate no external traffic.
"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const base=new URL(process.argv[2]);
(async()=>{
 const browser=await chromium.launch();
 try {
   const page=await browser.newPage({viewport:{width:1024,height:800}});
   const url=new URL("terrain-preview.html?server=off",base);
   await page.route(url.href,r=>r.fulfill({contentType:"text/html",body:"<!doctype html><title>Terrain</title>"}));
   const cover=new URL("terrain/gwanak-landcover.png",base);
   let codes,requests;
   const errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   await page.route(cover.href,async route=>{
     const status=codes[requests++]??200;
     if(status===200)return route.fallback();
     if(status===-2)return;  // Keep the second request pending until the budget expires.
     if(status===-1)return route.fulfill({status:200,contentType:"image/png",body:"broken"});
     return route.fulfill({status,body:"Unavailable"});
   });
   async function exercise(...steps){
     requests=0;codes=steps;
     await page.goto(url.href);
     await page.addScriptTag({url:new URL("mountain-terrain.js",base).href});
     const s=await page.evaluate(async()=>{
       const m=MountainTerrain;
       const one=m.load(),two=m.load();
       let watchdog;
       try{
         await Promise.race([Promise.all([one,two]),new Promise((_,fail)=>{
           watchdog=setTimeout(()=>fail(Error("the cover must not block the map")),12000);
         })]);
       }finally{clearTimeout(watchdog);}
       const [x,z,xx,zz]=m.bounds;
       const classes=[];
       for(let i=1;i<16;i++)for(let j=1;j<16;j++)classes.push(m.landCover(x+(xx-x)*i/16,z+(zz-z)*j/16));
       const resources=performance.getEntriesByType("resource").filter(t=>t.name.endsWith("gwanak-landcover.png"));
       return {classes,shared:one===two,elevation:m.heightAt(x+15,z+25),status:resources.map(t=>t.responseStatus)};
     });
     assert.ok(s.shared&&Number.isFinite(s.elevation));
     console.log("WorldCover",steps,requests,s.status,s.classes.filter(Boolean).length);
     return {requests,...s};
   }
   const healthy=await exercise(200);
   assert.equal(healthy.requests,1);assert.ok(healthy.classes.some(Boolean));
   for(const code of [503,502,504]){
     const retry=await exercise(code,200);
     assert.equal(retry.requests,2,"a temporary "+code+" must not leave the cover blank");
     assert.deepEqual(retry.classes,healthy.classes);
   }
   for(const [steps,limit] of [[[503,503],2],[[404],1],[[500],1],[[-1],1],[[502,-2],2]]){
     const r=await exercise(...steps);
     assert.equal(r.requests,limit);
     assert.ok(r.classes.every(x=>x===0));
     assert.equal(r.elevation,healthy.elevation);
   }
   assert.deepEqual(errors,[]);
   console.log("PASS transient HTTP recovery, persistent errors, missing and broken cover, unchanged elevations");
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
