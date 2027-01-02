/* Ground-level approaches checked against SNU campus-map 201/202 and the
   July–August 2026 Kakao panoramas 1212805428, 1212805438 and 1212805583. */
(() => {
  "use strict";
  const areas = [
    // 920: the service lane widens into an asphalt apron up to the recessed entrance.
    ["920", "asphalt", [[685.4,-191.0],[690.7,-198.4],[694.95,-204.0],[708.5,-194.9],
      [714.5,-192.9],[717.3,-192.6],[717.7,-189.3],[713.0,-181.6],[704.5,-183.4],[687.0,-187.5]]],
    // 921: the grass spine on the north side turns around the mouth of the footpath.
    ["921", "asphalt", [[704.8,-163.75],[709.3,-163.95],[711.3,-164.55],[713.8,-166.3],
      [715.5,-166.3],[715.7,-158.7],[713.25,-158.8],[710.6,-160.2],[708.9,-160.65],[704.95,-160.45]]],
    // 918 approach: an elongated planted island divides the two one-way access
    // lanes between their two crossing footways (OSM 440078004 / 432377457).
    ["918", "residence-lawn", [[617.80,125.7],[619.26,125.16],[619.79,125.42],
      [628.57,144.34],[628.28,144.92],[626.83,145.57],[626.26,145.27],[617.56,126.32]]],
    // The next garden north of the 918 island is visible from both ends in
    // panoramas 1212805384/5388. Leave the mapped cross aisle at 124.2 clear.
    ["903", "residence-lawn", [[608.2,105.6],[609.72,104.92],[610.1,105.12],
      [616.85,119.6],[616.65,120.03],[615.13,120.72],[614.74,120.5],[607.98,106.03]]],
    // The sidewalk at 916 widens around the driveway, then narrows beside the trees.
    ["916", "paving_stones", [[593.0,-386.6],[594.15,-367.4],[593.80,-367.3],[591.4,-367.6],
      [590.0,-368.3],[589.4,-369.3],[588.7,-384.7],[589.3,-386.15]]],
    // At 140-2 on the 220 approach, the footway crosses the garage throat.
    ["140-2", "concrete:lanes", [[360.9,-296.5],[368.0,-297.4],[369.55,-297.45],
      [369.82,-285.08],[367.8,-284.65],[359.8,-284.35]]],
    // The pale granite arrival area in front of the CALS stairway.
    ["200", "concrete:lanes", [[-182.2,453.5],[-176.0,452.3],[-167.4,494.2],[-173.15,495.25]]],
    // 940: the two rows of parked cars flank the asphalt aisle. Pavement continues
    // around its northern bend, leaving the wooded slope east of the parking bays.
    ["940", "asphalt", [[687.9,-477.4],[695.9,-485.4],[702.2,-486.5],[711.7,-477.4],
      [716.2,-473.9],[715.9,-469.8],[711.0,-465.4],[710.65,-452.8],
      [710.1,-422.1],[706.8,-417.9],[695.0,-417.8],[693.25,-419.1],[694.2,-455.2],[691.6,-465.7]]]
  ].map(([dong,surface,ring])=>{
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
    return {dong,surface,ring,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
  });
  // Only paving clears vegetation. Adjacent lawn islands retain their trees.
  function inArea(area,x,z) {
    if(x<area.x0||x>area.x1||z<area.z0||z>area.z1)return false;
    const ring=area.ring;let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const a=ring[i],b=ring[j];
      if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside;
  }
  const median=areas.find(a=>a.dong==="918");
  const medians=[median,areas.find(a=>a.dong==="903")];
  const contains=(x,z)=>areas.some(a=>inArea(a,x,z));
  const medianAt=(x,z)=>medians.some(a=>inArea(a,x,z));
  // 로드뷰에 노란 지그재그가 없는 정류장(칸이나 흰 상자로 따로 그린다)
  const surveyed=new Set(["504.4,131.5","597.2,-351.2","-136.9,68.8","-176.7,204.5","-186.7,187.4","-64,47.4","374.6,-225.2","334.9,-180.2","-174,-81.3"]);
  const surveyedStop=([x,z])=>surveyed.has(x+","+z)||x>480&&x<900&&z>-760&&z<200;// 기숙사 큰길과 낙성대로에도 없다(정차 칸은 road-east-fixtures.js)
  window.EastRoadDetails={aprons:areas.filter(a=>!medians.includes(a)),median,medians,contains,medianAt,surveyedStop};
})();
