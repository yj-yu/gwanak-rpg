// Exercise the visible door, pull and seat handoff using a campus traffic vehicle.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright");
(async()=>{
  const browser=await chromium.launch({args:["--use-angle="+(process.env.CHROME_ANGLE||"swiftshader"),"--enable-unsafe-swiftshader"]});
  try{
    const page=await browser.newPage({viewport:{width:1080,height:700}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(process.argv[2]+"?role=student&server=off&gfx=low&tut=0",{waitUntil:"commit"});
    await page.waitForFunction(()=>window.ASSETS?.traffic?.length&&window.__rpg?.started&&document.querySelector("#vh-btn")&&document.querySelector("#loading").hidden);
    if(process.argv[3]&&process.argv[3]!==".")await page.keyboard.press("h");
    const source=await page.evaluate(()=>{
      const g=__g;g.closeCard();g.setSpeed(0);g.camDist=19;
      for(const t of ASSETS.traffic){
        if(t.lane>3||!t.o.visible)continue;
        const {x,z}=t.o.position,yaw=t.o.rotation.y;
        g.P.x=x-Math.cos(yaw)*1.65;g.P.z=z+Math.sin(yaw)*1.65;g.P.mt=null;g.P.route=[];
        const c=Vehicles.nearby();if(c?.source==="traffic")return {x:c.x,z:c.z};
      }
    });
    assert.ok(source,"An accessible driver's door is required");
    await page.keyboard.press("e");
    const initial=await page.evaluate(()=>{
      const g=__g,scene=g.scene,body=scene.getObjectByName("vehicle-ejected-driver");
      const entrant=scene.getObjectByName("vehicle-entry-actor"),door=scene.getObjectByName("vehicle-opening-door");
      if(!body||!entrant||!door)return null;
      window.entryMotion={x:body.position.x,z:body.position.z,yaw:door.rotation.y};
      g.setSpeed(1);
      // Pause after the driver has crossed the sill. Slow renderers take the same game steps.
      return new Promise(resolve=>{
        function observe(){
          if(Math.hypot(body.position.x-entryMotion.x,body.position.z-entryMotion.z)>.72){
            g.setSpeed(0);
            resolve({visible:body.visible&&entrant.visible&&door.visible,swing:Math.abs(door.rotation.y-entryMotion.yaw),on:Vehicles.driving()});
          }else requestAnimationFrame(observe);
        }requestAnimationFrame(observe);
      });
    });
    assert.ok(initial?.visible&&initial.on&&initial.swing>.7,"The driver, the person pulling and the swinging door must be visible together");
    const dest=process.argv[3];
    if(dest&&dest!=="."){fs.mkdirSync(dest,{recursive:true});await page.waitForFunction(()=>!document.querySelector("#tour-stamp:not([hidden])"),null,{timeout:20000});await page.screenshot({path:path.join(dest,"driver-pull.png")});}
    await page.evaluate(()=>__g.setSpeed(1));
    await page.waitForFunction(()=>!__g.scene.getObjectByName("vehicle-ejected-driver"),null,{timeout:18000});
    await page.keyboard.press("e");
    await page.waitForFunction(()=>!Vehicles.riding());
    await page.keyboard.press("e");
    assert.ok(await page.evaluate(()=>Vehicles.driving()&&!__g.scene.getObjectByName("vehicle-ejected-driver")),"Returning to the now empty vehicle must not create a second driver");
    assert.deepEqual(errors,[]);
    console.log("Visible driver, door swing, pull, clearance and re-entry passed",initial);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
