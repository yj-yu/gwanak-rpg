/* North parking ramp in the courtyard between 220 and 221. The existing
   service road ends at the opening in both April 2021 road panoramas. */
(() => {
  "use strict";
  if(new URLSearchParams(location.search).get("zarts")==="0")return;
  const dx=47.8,dz=-87,len=Math.hypot(dx,dz),tx=dx/len,tz=dz/len;
  const face=[288.6,-308.7],half=3.30,back=-6.6,lip=42;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const point=(s,u)=>[face[0]+tx*s-tz*u,face[1]+tz*s+tx*u];
  const field=(x,z)=>[(x-face[0])*tx+(z-face[1])*tz,(z-face[1])*tx-(x-face[0])*tz];
  let start,gradient,grade;
  const floor=s=>start+gradient*clamp(s,back,lip);
  function mount(data,ground,raw){
    function calibrate(read){
      grade=read;
      const approach=read(...point(lip,0)),entry=read(...face);
      start=Math.min(approach-3.45,entry-3.55);
      gradient=(approach-start)/lip;
    }
    calibrate(raw);
    const outline=[point(back-2,-5.8),point(lip+2,-5.8),point(lip+2,5.8),point(back-2,5.8)];
    const profile=(x,z,y)=>{
      const [s,u]=field(x,z),outside=Math.abs(u)-(half+1.22);
      if(s<back-1.6||s>lip+1||outside>1.35)return y;
      const weight=clamp(Math.min((s-back+1.6)/1.35,1-outside/1.35,(lip+1-s)),0,1);
      return y+(floor(s)-y)*weight;
    };
    // The tennis-court slopes extend into several of these coarse DEM cells.
    // Carry that finished grade through at the patch edges and replace those
    // triangles once, otherwise a second hillside crosses the sunken asphalt.
    const withCourts=read=>(x,z)=>window.SportsPads?.courts?.heightAt(x,z)??read(x,z);
    const patch=PondTerrain.refine(data,ground,withCourts(raw),outline,1.5,profile,"research-parking-ramp-ground",9);
    const tennis=ground.getObjectByName("courts-t1-terrain")?.geometry;
    if(tennis){
      const pos=tennis.attributes.position,index=tennis.index.array,keep=[];
      const [x0,z0,x1,z1]=data.bounds,cw=(x1-x0)/(data.hm.n-1),ch=(z1-z0)/(data.hm.n-1);
      for(let i=0;i<index.length;i+=3){
        const a=index[i],b=index[i+1],c=index[i+2],x=(pos.getX(a)+pos.getX(b)+pos.getX(c))/3,
          z=(pos.getZ(a)+pos.getZ(b)+pos.getZ(c))/3;
        if(!patch.ownsCell(Math.floor((x-x0)/cw),Math.floor((z-z0)/ch)))keep.push(a,b,c);
      }
      tennis.setIndex(keep);
    }
    api.heightAt=patch.heightAt;api.ownsCell=patch.ownsCell;
    api.resample=read=>{calibrate(read);patch.resample(withCourts(read));};
  }
  function blocked(x,z,pad=0){
    const [s,u]=field(x,z),w=Math.abs(u);
    if(s<back-.52-pad||s>lip+pad||w>half+.39+pad)return false;
    return s<back+.20+pad||w>=half-.08-pad&&s<lip-1;
  }
  // Expose the entrance-only walking surface. Along the surveyed road its
  // rendered asphalt already uses the refined terrain's interpolation.
  function insideFloor(x,z){
    const [s,u]=field(x,z);if(start!=null&&s>=back&&s<=.16&&Math.abs(u)<=half)return floor(s)+.055;
  }
  const api=window.ResearchParking={point,field,half,back,lip,mount,blocked,insideFloor,
    floor:s=>floor(s)+.055,wallTop:(s,side)=>Math.max(floor(s)+.22,(grade?.(...point(s,side*(half+2.3)))??floor(s))+.53)};
})();
