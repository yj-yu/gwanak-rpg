/* Ground photographs for these openings are indexed by building in
   project/docs/building-survey.md. Coordinates below
   are metres within one 3.6 × 3.8 m bay, before fitting it to the actual wall.
   The native facade builder cuts the wall and fits a recessed glazed sash. */
(()=>{
"use strict";
const profiles={
  // The parking-side windows at 102 form low paired green strips in silver panels.
  // 카카오 로드뷰 2026-08(1213022611): 판은 은색이 아니라 짙은 회색이고 창틀만 밝다.
  it:{tile:56,panel:["#5c6164","#4a4f53",1.2,.76],windows:[[.07,1.59,3.52,2.57,2,.64]],frame:"#c2cac4",glass:1},
  // Small punched slots on the long, warm masonry return at 97.
  safety:{tile:57,brick:[[185,157,131],"#b4a497",.09],windows:[[.77,1.05,1.21,2.19,0,0],[1.76,1.05,2.20,2.19,0,0]],frame:"#706b64",glass:2},
  // At 98, the projecting graphite office facade has tall, narrow, light-coloured sashes.
  testing:{tile:58,panel:["#737571","#4f5655",.46,.76],windows:[[.48,.49,1.45,3.28,0,.64],[1.80,.49,2.77,3.28,0,.64]],frame:"#d8d5cb",glass:2},
  // 104 has warm orange brick below a band of pale aluminium hopper lights.
  semiconductor:{tile:59,brick:[[165,98,72],"#a18b79",.14],windows:[[.035,1.28,3.565,2.56,3,.72]],frame:"#d7d5be",glass:3},
  // 105동(카카오 로드뷰 2026-08, 1213023547): 가로로 긴 은색 금속판, 폭 2.3m 짙은 창과 위쪽 고정창. 층 높이 5.2m 에 맞춘 비례다.
  biology:{tile:60,metal:1,panel:["#d2d8dd","#8f999f",1.8,.76],windows:[[.60,.17,2.93,2.28,1,.70]],frame:"#3f454a",glass:2},
  power:{tile:61,panel:["#dbd5bd","#b8b49e",1.20,.76],windows:[[.03,1.16,3.57,2.66,2,.70]],frame:"#826d53",glass:2},
  materials:{tile:62,panel:["#e0e1d9","#c3c6be",1.2,.62],windows:[[.11,1.54,3.49,2.43,1,0]],frame:"#9fa69e",glass:1},
  // 132동(카카오 로드뷰 2026-08, 1213023559): 옅은 분홍빛 화강석과 끊김 없는 띠창. 창 아래 3할은 여닫는 짙은 창.
  media:{tile:63,panel:["#d9cec7","#b4a8a0",1.2,.475],windows:[[0,.95,3.6,2.76,1,.30]],frame:"#4d433e",glass:1},
  automation:{tile:64,panel:["#e3e2d9","#bfc3bc",1.2,.76],windows:[[.03,1.08,3.57,2.81,2,.70]],frame:"#657c80",glass:1},
  energy:{tile:65,brick:[[166,104,83],"#ab9588",.13],windows:[[.31,.87,3.27,2.89,1,.73]],frame:"#c9c3b4",glass:0},
  language:{tile:66,brick:[[143,112,98],"#ac9788",.11],windows:[[.40,.85,3.17,2.80,1,.67]],frame:"#a8a89c",glass:0},
  westRooms:{tile:67,brick:[[139,79,64],"#a28b7d",.13],windows:[[.38,.87,3.21,2.76,1,.76]],frame:"#c8bcb0",glass:0},
  eastRooms:{tile:68,panel:["#e0ded6","#b4b8b9",1.20,.95],windows:[[.01,.87,3.59,2.77,1,.80]],frame:"#85939c",glass:0},
  environment:{tile:69,panel:["#e1e2d9","#b4b9ad",1.2,.95],windows:[[.075,.78,3.525,2.92,2,.71]],frame:"#8d9f9c",glass:1},
  hoam:{tile:70,brick:[[157,94,70],"#a38d79",.14],windows:[[.37,.91,3.22,2.64,2,.78]],frame:"#725e50",glass:2},
  isrcWing:{tile:71,panel:["#d6cbbf","#b3a79d",1.2,.76],windows:[[.04,1.1,3.56,2.67,2,.72]],frame:"#9f9990",glass:1}
};
const buildings={
  "82":["environment","MTL"],"97":["safety","BEI"],"98":["testing","BEI"],
  "102":["it","STN"],"104":["semiconductor","RED"],"104-1":["isrcWing","CRM"],
  "105":["biology","STN"],"125":["hoam","RED"],"126":["eastRooms","MTL"],
  "127":["westRooms","RED"],"130":["power","BGP"],"131":["materials","MTL"],
  "132":["media","BGP"],"133":["automation","MTL"],"135":["energy","RED"],"137":["language","BRN"]
};
const glassColors=[["#c6d4d7","#899da0","#586c72"],["#b6d4c6","#779d91","#37585a"],["#aeb4ab","#717c75","#484e50"],["#c9d9da","#94afb3","#56717d"]];
function* paint({at,panel,brick,win}){
  for(const profile of Object.values(profiles)){
    yield;
    at(profile.tile);
    if(profile.brick)brick(...profile.brick);else panel(...profile.panel);
    for(const [x0,y0,x1,y1,mull,tr] of profile.windows)
      win(x0,y0,x1,y1,{mull,tr,fw:.057,depth:profile.brick ? .25 : .19,glassTone:profile.glass,
        frame:profile.frame,glass:glassColors[profile.glass],sill:profile.frame});
  }
}
function wallTile(id,tile,tiles){
  const entry=buildings[id];
  return entry&&tile===tiles[entry[1]]?profiles[entry[0]].tile:tile;
}
window.CampusFacades60={paint,wallTile,tiles:Object.values(profiles).map(p=>[p.tile,!!p.brick,!!p.metal])};
})();
