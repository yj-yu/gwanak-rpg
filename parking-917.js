/* The parking portal beneath Global Residence 917, viewed from the east service
   road. The centre island and two front jambs are triangulated from Naver's
   adjacent August 2025 panoramas. Distances are metres in the campus frame. */
(() => {
  "use strict";
  const selected=new URLSearchParams(location.search).get("zs");
  if(selected&&selected!=="1"&&!selected.split(",").includes("917"))return;
  const front=586.65,back=578.7,centre=-420.85,road=593.9,half=3.65;
  const north=-432.8,south=-402.0;
  const clamp=t=>Math.max(0,Math.min(1,t));
  let streetY,along;
  const garage=window.Parking917={front,back,centre,road,half,north,south,mount,floor,halfWidth,walkThrough,shoulder};
  function halfWidth(x){return half+1.05*clamp((x-front)/(road-front));}
  function floor(x,z){
    const out=clamp((x-front)/(road-front));
    return streetY+along*(z-centre)*(.25+.75*out)-.055*(road-Math.max(back,Math.min(x,road)));
  }
  function shoulder(x,z){
    const side=Math.sign(z-centre),width=halfWidth(x),offset=Math.abs(z-centre)-width;
    const border=centre+side*width,outer=centre+side*(width+1.4);
    const y=floor(x,border),ground=garage.heightAt?.(x,outer)??y;
    return .11+y+(ground-y)*clamp(offset/1.4);
  }
  garage.surface=(x,z)=>{
    if(streetY==null||x<back||x>road)return;
    const offset=Math.abs(z-centre)-halfWidth(x);
    if(offset<=0)return floor(x,z);
    if(x>=front&&offset<=1.4)return shoulder(x,z);
  };
  function walkThrough(x,z,pad=0){
    const clearance=Math.abs(z-centre);
    if(x<back+.20+pad||clearance>half-.14-pad)return false;
    return x>front-.45+pad||x<front-3.75-pad||clearance>.39+pad;
  }
  function mount(data,ground,raw){
    const northMark=centre-4,southMark=centre+4;
    const calibrate=h=>{
      streetY=h(road,centre)+.067;
      along=Math.max(-.10,Math.min(.10,(h(road,southMark)-h(road,northMark))/8));
    };
    calibrate(raw);
    const ring=[[back,north],[front+1,north],[front+1,south],[back,south]];
    const profile=(x,z,y)=>{
      // Cut the actual hill underneath the colonnade and blend back to the
      // original grade behind its retaining walls. Leave the public road intact.
      const dist=Math.min(x-back+3.0,road+.1-x,z-north+.75,south+.75-z);
      if(dist<=0)return y;
      const weight=clamp(dist/1.35),inner=x<=front+.65||Math.abs(z-centre)<=halfWidth(x)+.45;
      if(!inner)return y;
      const target=floor(x,z)-.19;
      return y+(Math.min(y,target)-y)*weight;
    };
    const patch=PondTerrain.refine(data,ground,raw,ring,3,profile,"917-parking-ground",12);
    garage.heightAt=patch.heightAt;garage.ownsCell=patch.ownsCell;
    garage.resample=h=>{calibrate(h);patch.resample(h);};
  }
})();
