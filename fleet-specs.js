// Dimensions in metres. Seat counts describe the particular configuration used on campus.
// Loaded by the classic game scripts and imported by both world-server runtimes.
(function () {
  "use strict";
  const specs = {};
  function model(id, name, length, width, height, seats, mass, kind = "car") {
    specs[id] = Object.freeze({id, name, length, width, height, seats, mass, kind});
  }
  model("avante", "현대 아반떼", 4.71, 1.825, 1.42, 5, 1.31);
  model("tucson", "현대 디 올 뉴 투싼", 4.64, 1.865, 1.665, 5, 1.64);
  model("grandeur", "현대 그랜저", 5.035, 1.88, 1.46, 5, 1.71);
  model("ray", "기아 레이", 3.595, 1.595, 1.70, 4, 1.05);
  model("sorento", "기아 쏘렌토", 4.815, 1.90, 1.695, 6, 1.84);
  model("modely", "테슬라 모델 Y", 4.79, 1.92, 1.625, 5, 1.95);
  model("cybertruck", "테슬라 사이버트럭", 5.68, 2.20, 1.79, 5, 3.10);
  model("roadster", "테슬라 로드스터 2세대 Rocket", 4.55, 1.99, 1.16, 2, 1.90);
  model("bongo", "기아 봉고 III 탑차", 5.13, 1.75, 2.54, 3, 1.77);
  model("sonata", "현대 쏘나타 택시", 4.91, 1.86, 1.445, 5, 1.57);
  model("cybercab", "테슬라 사이버캡", 4.40, 1.9, 1.4, 2, 1.60);
  model("ioniq5police", "현대 아이오닉 5 순찰차", 4.635, 1.89, 1.605, 5, 2.02);
  model("shuttle", "교내 셔틀버스", 10, 2.50, 3.10, 21, 10.2);
  model("sl63", "메르세데스-AMG SL 63", 4.705, 1.915, 1.36, 2, 1.97);
  model("pcx", "혼다 PCX 125", 1.935, .74, 1.125, 2, .134, "moto");
  // The world server loads this file without the translation layer.
  const L=(ko,en)=>globalThis.I18N?.L?globalThis.I18N.L(ko,en):ko;
  // 주차장에 서 있는 이름 없는 차(fleet-generic.js). 특정 차종이 아니라 국내 차급의 치수만 따른다.
  model("g_sedan", L("준중형 세단","Compact sedan"), 4.66, 1.825, 1.44, 5, 1.32);
  model("g_large", L("준대형 세단","Large sedan"), 4.98, 1.876, 1.47, 5, 1.66);
  model("g_suv", L("중형 SUV","Midsize SUV"), 4.66, 1.865, 1.70, 5, 1.68);
  model("g_hatch", L("소형 해치백","Small hatchback"), 4.04, 1.80, 1.50, 5, 1.19);
  model("g_kei", L("경차","City car"), 3.58, 1.595, 1.50, 4, .96);
  model("g_van", L("승합차","Minivan"), 5.14, 1.98, 1.87, 6, 2.09);
  model("g_truck", L("1톤 트럭","1-ton truck"), 5.13, 1.74, 1.97, 3, 1.75);
  const everyday=["avante","tucson","grandeur","ray","sorento","modely","cybertruck"];
  function hash(n){
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return (n^(n>>>16))>>>0;
  }
  function trafficModels(hour){
    const roll=hash(hour);
    return [...everyday,roll%256===0?"roadster":everyday[roll%everyday.length],"bongo","sonata","cybercab",...everyday,"pcx","pcx"];
  }
  // 국내 주차장의 대략 비율(천분율): 세단 42, SUV 32, 경차 10, 승합 7, 해치백 5, 1톤 트럭 4
  const lotShare=[["g_sedan",230],["g_large",190],["g_suv",320],["g_kei",100],["g_van",70],["g_hatch",50],["g_truck",40]];
  function parkedModel(x,z){
    const roll=hash(Math.imul(Math.round(Number(x.toFixed(1))*10),65537)^Math.round(Number(z.toFixed(1))*10));
    let share=roll%1000;
    for(const [id,n] of lotShare){share-=n;if(share<0)return id;}
    return "g_sedan";
  }
  // 색을 고르는 0~1 값. 모델과 겹치지 않게 다른 비트를 쓴다.
  const parkedPaint=(x,z)=>(hash(hash(Math.imul(Math.round(x*10),7919)+Math.round(z*10)))>>>8)/16777216;
  globalThis.FleetSpawn=Object.freeze({trafficModels,parkedModel,parkedPaint,rareSlot:everyday.length});
  globalThis.FleetSpecs = Object.freeze(specs);
})();
