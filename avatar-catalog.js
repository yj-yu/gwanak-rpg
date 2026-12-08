/* 통합 3D 캐릭터 확장 카탈로그 (avatar-catalog.js) — 고품질 v2
   - Quaternius 62관절 스켈레탈 아바타(campus-avatar.js) 위에서 동작하는 경량 고품질 헤어·아우터·256px 원단 패턴·모자·안경·목도리·가방·손 소품·캠퍼스 프리셋.
   - 추가 GLB 다운로드 없이 공유 고해상도 지오메트리·캐시 캔버스 텍스처만 사용해 메모리와 그리기 호출을 최소화한다.
   - 장기적으로 KAIST·공용 대학 RPG에 그대로 복제해 통일할 수 있도록 학교 중립적 API(window.AvatarCatalog)로 구성. */
(function(){
 "use strict";
 const T=window.THREE;
 if(!T)return;

 /* ---------- 1. 확장 헤어스타일 20종 (GLB 10종 + 조각 20종 = 총 30종) ----------
    좌표계: skullFrame (머리 중심 y≈1.65, 눈 y≈1.666 z≈+0.125, 정수리 y≈1.78, 앞 +z) */
 const PROC_HAIRS=[
  ["p-twoblock","투블럭","Two-block"],
  ["p-comma","쉼표 머리","Comma hair"],
  ["p-dandy","댄디 컷","Dandy cut"],
  ["p-curtain","가르마 펌","Curtain perm"],
  ["p-slickback","포마드 올백","Slick back"],
  ["p-crew","크루 컷","Crew cut"],
  ["p-wolf","울프 컷","Wolf cut"],
  ["p-shaggy","샤기 레이어드","Shaggy layers"],
  ["p-afro","아프로 펌","Afro"],
  ["p-longwave","긴 웨이브","Long waves"],
  ["p-hime","히메 컷","Hime cut"],
  ["p-ccurl","C컬 단발","C-curl bob"],
  ["p-bobwave","히피 웨이브 단발","Wavy bob"],
  ["p-medium","중단발 레이어드","Layered medium"],
  ["p-braid","양갈래 땋기","Twin braids"],
  ["p-highpony","하이 포니테일","High ponytail"],
  ["p-lowpony","로우 포니테일","Low ponytail"],
  ["p-halfup","반묶음","Half-up"],
  ["p-twintail","트윈테일","Twin tails"],
  ["p-messybun","올림머리 번","Messy bun"]
 ];

 // 고해상도 공유 지오메트리 (한 번 생성 후 모든 캐릭터 공유)
 const HAIR_GEO={
  sph:new T.SphereGeometry(1,20,14),
  cap:new T.SphereGeometry(1,20,14,0,Math.PI*2,0,Math.PI*0.64),
  cyl:new T.CapsuleGeometry(1,1.6,6,14),
  box:new T.BoxGeometry(1,1,1),
  tor:new T.TorusGeometry(1,0.22,8,18)
 };
 const hairMatCache=new Map();
 function hairMat(hex){
  const k=(hex||"#1d1b1a").toLowerCase();
  if(!hairMatCache.has(k))hairMatCache.set(k,new T.MeshStandardMaterial({color:k,roughness:0.72,metalness:0.06}));
  return hairMatCache.get(k);
 }
 const bandMat=new T.MeshStandardMaterial({color:"#e0607e",roughness:0.55});

 function buildProcHair(id,hex){
  const g=new T.Group();g.name="avatar-proc-hair";
  const m=hairMat(hex);
  const add=(geo,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,mat=m)=>{
   const o=new T.Mesh(geo,mat);
   o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);
   o.castShadow=false;g.add(o);return o;
  };
  // 기본 두상 덮개: 자연스러운 이마 헤어라인(y=1.696, z=-0.008)에서 정수리·뒷통수·목덜미까지 밀착(이마 까짐·눈 가림 모두 방지)
  const cap=(y=1.696,r=0.144,sy=0.120,z=-0.008)=>{
   add(HAIR_GEO.cap,0,y,z,r,sy,r*1.04);
   add(HAIR_GEO.sph,0,1.668,-0.042,r*0.93,0.122,0.108);
   add(HAIR_GEO.sph,0,1.605,-0.060,r*0.80,0.075,0.080);
  };
  if(id==="p-twoblock"){
   cap(1.700,0.144,0.118,-0.008);
   add(HAIR_GEO.sph,0,1.778,0.006,0.130,0.062,0.128);
   add(HAIR_GEO.sph,-0.052,1.738,0.092,0.062,0.034,0.048,0.15,0.18,-0.12);
   add(HAIR_GEO.sph,0.052,1.738,0.092,0.062,0.034,0.048,0.15,-0.18,0.12);
   add(HAIR_GEO.sph,0,1.746,0.098,0.048,0.030,0.042,0.16,0,0);
  }else if(id==="p-comma"){
   cap(1.698,0.144,0.120,-0.008);
   add(HAIR_GEO.sph,-0.056,1.742,0.090,0.064,0.038,0.050,0.18,0.28,-0.32);
   add(HAIR_GEO.sph,0.058,1.734,0.094,0.062,0.040,0.048,0.18,-0.32,0.40);
   add(HAIR_GEO.cyl,0.038,1.718,0.112,0.020,0.022,0.020,0.18,0,0.65);
  }else if(id==="p-dandy"){
   cap(1.698,0.146,0.120,-0.008);
   add(HAIR_GEO.sph,0,1.738,0.092,0.118,0.038,0.052,0.14,0,0);
   add(HAIR_GEO.sph,-0.126,1.668,0.006,0.035,0.072,0.068);
   add(HAIR_GEO.sph,0.126,1.668,0.006,0.035,0.072,0.068);
  }else if(id==="p-curtain"){
   cap(1.698,0.146,0.120,-0.008);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.068,1.724,0.094,0.035,0.038,0.032,0.22,-s*0.25,s*0.35);
    add(HAIR_GEO.sph,s*0.124,1.658,0.002,0.038,0.076,0.070);
   }
  }else if(id==="p-slickback"){
   cap(1.700,0.143,0.116,-0.010);
   add(HAIR_GEO.sph,0,1.782,-0.008,0.126,0.058,0.132,-0.18,0,0);
   add(HAIR_GEO.cyl,0,1.766,0.052,0.086,0.042,0.064,-0.55,0,0);
  }else if(id==="p-crew"){
   add(HAIR_GEO.cap,0,1.696,-0.008,0.139,0.112,0.140);
   add(HAIR_GEO.sph,0,1.666,-0.042,0.130,0.114,0.104);
   add(HAIR_GEO.sph,0,1.606,-0.058,0.110,0.070,0.076);
  }else if(id==="p-wolf"){
   cap(1.698,0.146,0.120,-0.008);
   add(HAIR_GEO.sph,0,1.740,0.090,0.110,0.036,0.050);
   for(const s of [-1,1])add(HAIR_GEO.cyl,s*0.120,1.600,-0.038,0.038,0.072,0.044,0.14,0,s*0.14);
   add(HAIR_GEO.cyl,0,1.530,-0.102,0.098,0.084,0.044,0.16,0,0);
  }else if(id==="p-shaggy"){
   cap(1.698,0.146,0.120,-0.008);
   for(const [x,y,z,rz] of [[-0.068,1.736,0.094,-0.28],[0,1.746,0.100,0],[0.068,1.736,0.094,0.28]])add(HAIR_GEO.cyl,x,y,z,0.027,0.030,0.025,0.25,0,rz);
   for(const s of [-1,1]){add(HAIR_GEO.cyl,s*0.126,1.635,-0.004,0.035,0.070,0.042,0.08,0,s*0.16);add(HAIR_GEO.cyl,s*0.098,1.545,-0.084,0.040,0.065,0.038,0.18,0,s*0.12);}
   add(HAIR_GEO.cyl,0,1.545,-0.102,0.082,0.072,0.042,0.16,0,0);
  }else if(id==="p-afro"){
   add(HAIR_GEO.sph,0,1.738,-0.018,0.194,0.174,0.188);
   for(const [x,y,z] of [[-0.125,1.775,0.035],[0.125,1.775,0.035],[0,1.86,-0.015],[-0.135,1.685,-0.085],[0.135,1.685,-0.085],[0,1.715,-0.14]])add(HAIR_GEO.sph,x,y,z,0.072,0.072,0.072);
  }else if(id==="p-longwave"){
   cap(1.698,0.145,0.120,-0.008);
   add(HAIR_GEO.sph,0,1.738,0.090,0.108,0.034,0.048);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.128,1.555,0.002,0.040,0.108,0.046,0.05,0,s*0.07);
    add(HAIR_GEO.cyl,s*0.132,1.410,-0.022,0.044,0.095,0.046,-0.06,0,-s*0.08);
   }
   add(HAIR_GEO.cyl,0,1.450,-0.110,0.126,0.158,0.055,0.1,0,0);
   add(HAIR_GEO.sph,0,1.305,-0.122,0.132,0.075,0.060);
  }else if(id==="p-hime"){
   cap(1.698,0.145,0.120,-0.008);
   add(HAIR_GEO.box,0,1.734,0.098,0.182,0.040,0.042);
   for(const s of [-1,1])add(HAIR_GEO.box,s*0.128,1.600,0.028,0.040,0.150,0.054);
   add(HAIR_GEO.box,0,1.440,-0.106,0.235,0.315,0.060,0.05,0,0);
  }else if(id==="p-ccurl"){
   cap(1.698,0.145,0.120,-0.008);
   add(HAIR_GEO.sph,0,1.738,0.090,0.106,0.034,0.048);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.128,1.595,-0.002,0.040,0.080,0.048,0,0,s*0.1);
    add(HAIR_GEO.sph,s*0.118,1.510,0.008,0.044,0.042,0.050);
   }
   add(HAIR_GEO.sph,0,1.540,-0.102,0.130,0.102,0.064);
  }else if(id==="p-bobwave"){
   cap(1.698,0.146,0.120,-0.008);
   add(HAIR_GEO.sph,0,1.738,0.090,0.110,0.035,0.050);
   for(const s of [-1,1]){
    add(HAIR_GEO.sph,s*0.136,1.630,0.008,0.050,0.062,0.056);
    add(HAIR_GEO.sph,s*0.142,1.530,-0.006,0.056,0.056,0.060);
   }
   add(HAIR_GEO.sph,0,1.550,-0.105,0.138,0.102,0.068);
  }else if(id==="p-medium"){
   cap(1.698,0.145,0.120,-0.008);
   for(const s of [-1,1]){
    add(HAIR_GEO.cyl,s*0.128,1.565,0.002,0.040,0.092,0.046,0.05,0,s*0.08);
    add(HAIR_GEO.sph,s*0.060,1.738,0.092,0.060,0.034,0.048,0.14,-s*0.18,s*0.18);
   }
   add(HAIR_GEO.cyl,0,1.510,-0.105,0.126,0.115,0.054,0.08,0,0);
  }else if(id==="p-braid"){
   cap(1.698,0.144,0.118,-0.008);
   add(HAIR_GEO.sph,0,1.738,0.090,0.106,0.034,0.048);
   for(const s of [-1,1]){
    for(let k=0;k<4;k++)add(HAIR_GEO.sph,s*(0.128+k*0.005),1.580-k*0.062,0.020+k*0.006,0.035-k*0.003,0.038,0.035-k*0.003);
    add(HAIR_GEO.tor,s*0.142,1.370,0.042,0.019,0.019,0.019,Math.PI/2,0,0,bandMat);
   }
  }else if(id==="p-highpony"){
   cap(1.698,0.143,0.118,-0.008);
   add(HAIR_GEO.sph,0,1.740,0.088,0.102,0.030,0.044);
   add(HAIR_GEO.tor,0,1.788,-0.102,0.030,0.030,0.030,Math.PI/2.5,0,0,bandMat);
   add(HAIR_GEO.cyl,0,1.698,-0.168,0.048,0.108,0.048,0.42,0,0);
   add(HAIR_GEO.sph,0,1.558,-0.212,0.042,0.050,0.042);
  }else if(id==="p-lowpony"){
   cap(1.698,0.144,0.118,-0.008);
   add(HAIR_GEO.sph,0,1.738,0.090,0.104,0.032,0.046);
   add(HAIR_GEO.tor,0,1.592,-0.118,0.030,0.030,0.030,Math.PI/2.2,0,0,bandMat);
   add(HAIR_GEO.cyl,0,1.478,-0.144,0.048,0.104,0.044,0.18,0,0);
  }else if(id==="p-halfup"){
   cap(1.698,0.145,0.120,-0.008);
   add(HAIR_GEO.sph,0,1.740,0.088,0.104,0.032,0.046);
   add(HAIR_GEO.sph,0,1.778,-0.092,0.052,0.045,0.048);
   add(HAIR_GEO.tor,0,1.770,-0.088,0.032,0.032,0.032,Math.PI/3,0,0,bandMat);
   add(HAIR_GEO.cyl,0,1.480,-0.110,0.126,0.145,0.055,0.1,0,0);
   for(const s of [-1,1])add(HAIR_GEO.cyl,s*0.126,1.565,0.002,0.035,0.085,0.042,0,0,s*0.05);
  }else if(id==="p-twintail"){
   cap(1.698,0.144,0.118,-0.008);
   add(HAIR_GEO.sph,0,1.738,0.090,0.106,0.034,0.048);
   for(const s of [-1,1]){
    add(HAIR_GEO.tor,s*0.138,1.720,-0.038,0.025,0.025,0.025,0,Math.PI/2,0,bandMat);
    add(HAIR_GEO.cyl,s*0.178,1.590,-0.052,0.045,0.104,0.045,0.1,0,s*0.22);
   }
  }else if(id==="p-messybun"){
   cap(1.698,0.143,0.118,-0.008);
   add(HAIR_GEO.sph,0,1.740,0.088,0.102,0.030,0.044);
   add(HAIR_GEO.sph,0,1.842,-0.038,0.072,0.062,0.068);
   add(HAIR_GEO.tor,0,1.808,-0.034,0.042,0.042,0.042,Math.PI/2,0,0,bandMat);
   for(const s of [-1,1])add(HAIR_GEO.cyl,s*0.122,1.615,0.050,0.020,0.044,0.020,0.1,0,s*0.08);
  }
  return g;
 }

 /* ---------- 2. 아우터 / 레이어드 외투 14종 (상의 스키닝 껍질 공유) ---------- */
 const OUTERS=[
  ["none","안 입기","None",null,0],
  ["blackpad","블랙 롱패딩","Black puffer","#1e2128",0.026],
  ["whitepad","화이트 패딩","White puffer","#eceef2",0.026],
  ["pinkpad","핑크 숏패딩","Pink puffer","#e8a6bc",0.024],
  ["camelcoat","카멜 코트","Camel coat","#b98b5b",0.016],
  ["navycoat","네이비 코트","Navy coat","#1c2b4a",0.016],
  ["trench","베이지 트렌치","Trench coat","#cbb48e",0.016],
  ["fleece","크림 플리스","Cream fleece","#efe8d8",0.020],
  ["hoodzip","그레이 후드집업","Grey zip hoodie","#7a808a",0.017],
  ["cardigan","와인 가디건","Wine cardigan","#722637",0.013],
  ["denim","데님 재킷","Denim jacket","#3d5e8c",0.014],
  ["labcoat","실험실 가운","Lab coat","#f7f8fa",0.015],
  ["leather","레더 재킷","Leather jacket","#202226",0.015],
  ["parka","올리브 야상","Field parka","#4b5842",0.018]
 ];

 const shellGeoCache=new Map(),shellMatCache=new Map();
 const INNER_BONE=/hand|thumb|index|middle|ring|pinky|finger/i,NECK_BONE=/neck|head/i;
 const cmp=(a,i,c)=>c===0?a.getX(i):c===1?a.getY(i):c===2?a.getZ(i):a.getW(i);
 function getShellGeo(mesh,t){
  const g=mesh.geometry,k=g.uuid+"|"+t;
  if(shellGeoCache.has(k))return shellGeoCache.get(k);
  g.computeBoundingBox?.();const bb=g.boundingBox,H=Math.max(1e-3,bb.max.y-bb.min.y),u=t*H/0.62;
  const pos=g.attributes.position,nor=g.attributes.normal,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
  const np=new T.Float32BufferAttribute(new Float32Array(pos.count*3),3),bones=mesh.skeleton.bones;
  for(let i=0;i<pos.count;i++){
   let bi=0,bw=-1;for(let c=0;c<4;c++){const w=cmp(sw,i,c);if(w>bw){bw=w;bi=cmp(si,i,c);}}
   const bn=bones[bi]?.name||"",d=INNER_BONE.test(bn)?-u*0.6:NECK_BONE.test(bn)?u*0.4:u;
   np.setXYZ(i,pos.getX(i)+nor.getX(i)*d,pos.getY(i)+nor.getY(i)*d,pos.getZ(i)+nor.getZ(i)*d);
  }
  const out=g.clone();out.setAttribute("position",np);
  shellGeoCache.set(k,out);return out;
 }
 function getShellMat(hex,id){
  const k=id+"|"+hex;
  if(!shellMatCache.has(k)){
   const rough=id==="leather"?0.35:id==="blackpad"||id==="whitepad"||id==="pinkpad"?0.56:id==="fleece"?0.94:0.82;
   const metal=id==="leather"?0.22:0.03;
   shellMatCache.set(k,new T.MeshStandardMaterial({color:hex,roughness:rough,metalness:metal}));
  }
  return shellMatCache.get(k);
 }

 /* ---------- 3. 상의 원단 패턴 12종 (고해상도 256x256 캐시 CanvasTexture, 드로우콜 0 증가) ---------- */
 const PATTERNS=[
  ["solid","무지","Solid"],
  ["stripe","스트라이프","Stripes"],
  ["plaid","체크 셔츠","Plaid"],
  ["argyle","아가일 니트","Argyle"],
  ["houndstooth","하운드투스","Houndstooth"],
  ["dots","도트","Polka dots"],
  ["denim","데님 원단","Denim"],
  ["rugby","럭비 줄무늬","Rugby"],
  ["grad","그라데이션","Gradient"],
  ["camo","카모플라주","Camo"],
  ["block","컬러블록","Colorblock"],
  ["campus","캠퍼스 프린트","Campus 1946"]
 ];
 const patTexCache=new Map();
 function patternTexture(patId,baseHex){
  if(!patId||patId==="solid")return null;
  const key=patId+"|"+(baseHex||"#ffffff").toLowerCase();
  if(patTexCache.has(key))return patTexCache.get(key);
  const c=document.createElement("canvas");c.width=c.height=256;
  const x=c.getContext("2d"),col=new T.Color(baseHex||"#d8dde6");
  const light="#"+col.clone().lerp(new T.Color(0xffffff),0.58).getHexString();
  const dark="#"+col.clone().multiplyScalar(0.52).getHexString();
  const accent="#"+col.clone().offsetHSL(0.08,0.16,-0.14).getHexString();
  x.fillStyle=baseHex||"#d8dde6";x.fillRect(0,0,256,256);
  if(patId==="stripe"){
   x.fillStyle=light;for(let y=0;y<256;y+=24)x.fillRect(0,y,256,9);
  }else if(patId==="plaid"){
   x.fillStyle=dark;x.globalAlpha=0.52;for(let i=0;i<256;i+=64){x.fillRect(i,0,20,256);x.fillRect(0,i,256,20);}
   x.fillStyle=light;x.globalAlpha=0.68;for(let i=32;i<256;i+=64){x.fillRect(i,0,5,256);x.fillRect(0,i,256,5);}
   x.globalAlpha=1;
  }else if(patId==="argyle"){
   for(let r=0;r<4;r++)for(let q=0;q<4;q++){
    x.fillStyle=(r+q)%2?dark:light;x.beginPath();
    const cx=q*64+32,cy=r*64+32;x.moveTo(cx,cy-30);x.lineTo(cx+30,cy);x.lineTo(cx,cy+30);x.lineTo(cx-30,cy);x.closePath();x.fill();
   }
   x.strokeStyle=accent;x.lineWidth=2;
   for(let i=-256;i<512;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i+256,256);x.stroke();x.beginPath();x.moveTo(i+256,0);x.lineTo(i,256);x.stroke();}
  }else if(patId==="houndstooth"){
   x.fillStyle=dark;
   for(let r=0;r<8;r++)for(let q=0;q<8;q++){
    if((r+q)%2===0){x.fillRect(q*32,r*32,20,20);x.beginPath();x.moveTo(q*32+20,r*32);x.lineTo(q*32+32,r*32+12);x.lineTo(q*32+20,r*32+12);x.fill();x.beginPath();x.moveTo(q*32,r*32+20);x.lineTo(q*32+12,r*32+32);x.lineTo(q*32+12,r*32+20);x.fill();}
   }
  }else if(patId==="dots"){
   x.fillStyle=light;for(let r=0;r<6;r++)for(let q=0;q<6;q++){x.beginPath();x.arc(q*44+(r%2?22:0)+10,r*44+16,8,0,7);x.fill();}
  }else if(patId==="denim"){
   x.fillStyle=light;x.globalAlpha=0.2;for(let y=0;y<256;y+=4)for(let px=(y%8?0:3);px<256;px+=8)x.fillRect(px,y,4,2);
   x.fillStyle=dark;for(let y=2;y<256;y+=6)x.fillRect(0,y,256,1);x.globalAlpha=1;
  }else if(patId==="rugby"){
   x.fillStyle=dark;x.fillRect(0,0,256,64);x.fillRect(0,128,256,64);
   x.fillStyle=light;x.fillRect(0,60,256,10);x.fillRect(0,188,256,10);
  }else if(patId==="grad"){
   const gr=x.createLinearGradient(0,0,0,256);gr.addColorStop(0,light);gr.addColorStop(0.55,baseHex||"#3b5b8a");gr.addColorStop(1,dark);
   x.fillStyle=gr;x.fillRect(0,0,256,256);
  }else if(patId==="camo"){
   const blobs=[[36,44,52,36,dark],[152,36,68,40,accent],[96,132,72,44,dark],[210,164,56,48,light],[36,208,64,40,accent],[164,220,60,36,dark]];
   for(const [bx,by,rw,rh,cl] of blobs){x.fillStyle=cl;x.beginPath();x.ellipse(bx,by,rw,rh,0.4,0,7);x.fill();}
  }else if(patId==="block"){
   x.fillStyle=dark;x.fillRect(0,0,256,104);x.fillStyle=light;x.fillRect(0,104,256,26);
  }else if(patId==="campus"){
   x.fillStyle=light;x.fillRect(0,44,256,8);x.fillRect(0,204,256,8);
   x.font="900 44px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText("VERITAS",128,112);
   x.font="700 30px system-ui,sans-serif";x.fillText("1946",128,164);
  }
  const tex=new T.CanvasTexture(c);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2.2,2.2);tex.colorSpace=T.SRGBColorSpace;
  patTexCache.set(key,tex);return tex;
 }

 /* ---------- 4. 모자(14)·안경(6)·목/스카프(6)·가방(6)·손 소품(6) ---------- */
 const HATS=[
  ["none","없음","None"],["cap","야구 모자","Cap"],["beanie","비니","Beanie"],["bucket","버킷햇","Bucket hat"],
  ["beret","베레모","Beret"],["headphones","헤드폰","Headphones"],["catears","고양이 귀","Cat ears"],
  ["bunny","토끼 귀","Bunny ears"],["ribbon","큰 리본","Big ribbon"],["sprout","새싹","Sprout"],
  ["topsun","머리 위 선글라스","Head sunglasses"],["gradcap","학사모","Grad cap"],["crown","왕관","Crown"],["halo","천사 링","Halo"]
 ];
 const GLASSES=[
  ["none","없음","None"],["horn","뿔테 안경","Glasses"],["round","동그란 안경","Round glasses"],
  ["sun","선글라스","Sunglasses"],["aviator","보잉 선글라스","Aviators"],["mask","검정 마스크","Face mask"]
 ];
 const NECKS=[
  ["none","없음","None"],["scarf_red","레드 목도리","Red scarf"],["scarf_cream","크림 목도리","Cream scarf"],
  ["tie","넥타이","Necktie"],["bowtie","나비넥타이","Bowtie"],["lanyard","학생증 랜야드","ID lanyard"]
 ];
 const BAGS=[
  ["none","없음","None"],["backpack","백팩","Backpack"],["tote","에코백","Tote bag"],
  ["cross","크로스백","Crossbody"],["guitar","기타 케이스","Guitar case"],["wings","천사 날개","Angel wings"]
 ];
 const HANDS=[
  ["none","빈손","Empty"],["coffee","아이스 아메리카노","Iced coffee"],["tumbler","텀블러","Tumbler"],
  ["book","전공책","Textbook"],["laptop","노트북","Laptop"],["umbrella","우산","Umbrella"]
 ];

 /* 단과대별 서울대 과잠 원클릭 색 조합 */
 const VARSITY_COLLEGES=[
  ["서울대 기본","SNU Navy","#0f0f70"],["인문대","Humanities","#6d1f2a"],["사회대","Social Sci.","#1f2a44"],
  ["자연대","Natural Sci.","#2e5e4e"],["공대","Engineering","#24324a"],["경영대","Business","#3b4a6b"],
  ["농생대","Agriculture","#4a6b2e"],["미대","Fine Arts","#222222"],["음대","Music","#5a2e6b"],
  ["사범대","Education","#1e5a8b"],["수의대","Veterinary","#2e6b6b"],["의대","Medicine","#181920"]
 ];

 const propMatCache=new Map();
 const pMat=(hex,rough=0.72,op=1,metal=0.04,emissive=null)=>{
  const k=hex+"|"+rough+"|"+op+"|"+metal+"|"+(emissive||"");
  if(!propMatCache.has(k)){
   const o={color:hex,roughness:rough,metalness:metal,transparent:op<1,opacity:op};
   if(emissive){o.emissive=emissive;o.emissiveIntensity=0.45;}
   propMatCache.set(k,new T.MeshStandardMaterial(o));
  }
  return propMatCache.get(k);
 };
 const PG={
  box:new T.BoxGeometry(1,1,1),
  sph:new T.SphereGeometry(1,16,12),
  cyl:new T.CylinderGeometry(1,1,1,16),
  cone:new T.ConeGeometry(1,1,14),
  tor:new T.TorusGeometry(1,0.16,8,18)
 };

 function buildHat(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-hat";
  const add=(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  if(id==="cap"){
   add(PG.sph,pMat("#1f2e4d"),0,1.745,-0.02,0.168,0.112,0.172);
   add(PG.box,pMat("#16223a"),0,1.728,0.125,0.23,0.02,0.145,0.12,0,0);
  }else if(id==="beanie"){
   add(PG.sph,pMat("#8c2d3b",0.9),0,1.76,-0.02,0.168,0.132,0.17);
   add(PG.tor,pMat("#6f202d",0.9),0,1.725,-0.02,0.158,0.158,0.18,Math.PI/2,0,0);
   add(PG.sph,pMat("#f0ece4",0.92),0,1.895,-0.02,0.045,0.045,0.045);
  }else if(id==="bucket"){
   add(PG.cyl,pMat("#d8ccb4",0.85),0,1.78,-0.02,0.156,0.105,0.156);
   add(PG.cyl,pMat("#cbbca0",0.85),0,1.735,-0.02,0.23,0.018,0.23);
  }else if(id==="beret"){
   add(PG.sph,pMat("#2a2830",0.85),0.03,1.79,-0.025,0.185,0.072,0.185,0.08,0,-0.22);
   add(PG.cyl,pMat("#2a2830"),0.04,1.855,-0.025,0.01,0.035,0.01);
  }else if(id==="headphones"){
   add(PG.tor,pMat("#2b2f38",0.35,1,0.25),0,1.715,-0.01,0.168,0.168,0.12,0,0,0);
   for(const s of [-1,1])add(PG.cyl,pMat("#e9776b",0.35,1,0.2),s*0.168,1.655,-0.01,0.048,0.042,0.058,0,0,Math.PI/2);
  }else if(id==="catears"){
   for(const s of [-1,1]){
    add(PG.cone,pMat("#242428"),s*0.10,1.845,0.0,0.05,0.10,0.042,0,0,-s*0.28);
    add(PG.cone,pMat("#f2a6b6"),s*0.10,1.84,0.016,0.03,0.064,0.02,0,0,-s*0.28);
   }
  }else if(id==="bunny"){
   for(const s of [-1,1]){
    add(PG.sph,pMat("#f6f4f0"),s*0.068,1.92,-0.02,0.038,0.132,0.03,0,0,-s*0.14);
    add(PG.sph,pMat("#f5b0c0"),s*0.068,1.915,-0.002,0.022,0.095,0.018,0,0,-s*0.14);
   }
  }else if(id==="ribbon"){
   add(PG.sph,pMat("#e04a6d",0.6),0,1.84,0.04,0.035,0.032,0.032);
   for(const s of [-1,1])add(PG.sph,pMat("#e04a6d",0.6),s*0.075,1.845,0.035,0.065,0.042,0.026,0,0,-s*0.22);
  }else if(id==="sprout"){
   add(PG.cyl,pMat("#4a8f3d"),0,1.86,-0.01,0.01,0.095,0.01);
   add(PG.sph,pMat("#6cc24a"),-0.048,1.905,-0.01,0.048,0.018,0.028,0,0,0.45);
   add(PG.sph,pMat("#6cc24a"),0.048,1.905,-0.01,0.048,0.018,0.028,0,0,-0.45);
  }else if(id==="topsun"){
   for(const s of [-1,1])add(PG.box,pMat("#161922",0.25,0.92,0.2),s*0.062,1.815,0.065,0.078,0.044,0.022,-0.45,0,0);
   add(PG.box,pMat("#d4af37",0.3,1,0.6),0,1.818,0.068,0.042,0.012,0.014,-0.45,0,0);
  }else if(id==="gradcap"){
   add(PG.cyl,pMat("#1b1f2a"),0,1.765,-0.02,0.15,0.068,0.15);
   add(PG.box,pMat("#1b1f2a"),0,1.812,-0.02,0.295,0.018,0.295,0,Math.PI/4,0);
   add(PG.cyl,pMat("#d4af37",0.35,1,0.5),0.155,1.755,0.01,0.012,0.115,0.012);
  }else if(id==="crown"){
   add(PG.cyl,pMat("#e2b942",0.28,1,0.7),0,1.825,-0.02,0.11,0.048,0.11);
   for(let k=0;k<5;k++){const a=k*Math.PI*2/5;add(PG.cone,pMat("#f2cc55",0.25,1,0.7),Math.sin(a)*0.095,1.87,Math.cos(a)*0.095-0.02,0.032,0.058,0.032);}
  }else if(id==="halo"){
   add(PG.tor,pMat("#ffe27a",0.2,0.95,0.3,"#ffd54a"),0,1.98,-0.02,0.145,0.145,0.12,Math.PI/2,0,0);
  }
  return g;
 }

 function buildGlasses(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-glasses";
  const add=(geo,mat,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o;};
  if(id==="mask"){
   add(PG.box,pMat("#20232a",0.85),0,1.595,0.128,0.175,0.092,0.038);
   return g;
  }
  const frame=pMat(id==="round"||id==="aviator"?"#c8a24a":"#181a1f",0.3,1,0.5);
  const lens=id==="sun"||id==="aviator"?pMat(id==="aviator"?"#26342c":"#151922",0.15,0.88,0.3):pMat("#cfe8f8",0.12,0.32,0.1);
  if(id==="round"){
   for(const s of [-1,1]){
    add(PG.tor,frame,s*0.054,1.666,0.136,0.038,0.038,0.028);
    add(PG.sph,lens,s*0.054,1.666,0.135,0.034,0.034,0.008);
   }
   add(PG.box,frame,0,1.668,0.136,0.032,0.008,0.01);
  }else if(id==="aviator"){
   for(const s of [-1,1]){
    add(PG.sph,frame,s*0.056,1.662,0.135,0.046,0.042,0.01);
    add(PG.sph,lens,s*0.056,1.662,0.141,0.04,0.036,0.008);
   }
   add(PG.box,frame,0,1.682,0.138,0.088,0.008,0.01);
  }else{
   for(const s of [-1,1]){
    add(PG.box,frame,s*0.054,1.666,0.136,0.084,0.054,0.014);
    add(PG.box,lens,s*0.054,1.666,0.141,0.07,0.04,0.008);
   }
   add(PG.box,frame,0,1.672,0.138,0.032,0.012,0.012);
  }
  return g;
 }

 function buildNeck(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-neck";
  const add=(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  if(id==="scarf_red"||id==="scarf_cream"){
   const c=id==="scarf_red"?"#a62938":"#efe7d6";
   add(PG.tor,pMat(c,0.9),0,0.205,0.01,0.135,0.135,0.24,Math.PI/2,0,0);
   add(PG.box,pMat(c,0.9),0.065,0.06,0.135,0.072,0.24,0.036,0.08,0,-0.06);
  }else if(id==="tie"){
   add(PG.box,pMat("#1e2d52",0.65),0,0.04,0.135,0.05,0.28,0.02);
   add(PG.cone,pMat("#1e2d52",0.65),0,-0.125,0.135,0.035,0.065,0.018,Math.PI,0,0);
  }else if(id==="bowtie"){
   add(PG.sph,pMat("#9e2234",0.6),0,0.19,0.132,0.022,0.022,0.02);
   for(const s of [-1,1])add(PG.cone,pMat("#9e2234",0.6),s*0.042,0.19,0.132,0.03,0.062,0.018,0,0,s*Math.PI/2);
  }else if(id==="lanyard"){
   add(PG.tor,pMat("#0f0f70",0.7),0,0.11,0.08,0.095,0.16,0.03,0.45,0,0);
   add(PG.box,pMat("#f7f8fa",0.5),0,-0.04,0.145,0.068,0.095,0.01);
   add(PG.box,pMat("#0f0f70",0.5),0,-0.015,0.151,0.056,0.02,0.004);
  }
  return g;
 }

 function buildBag(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-bag";
  const add=(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  if(id==="backpack"){
   add(PG.box,pMat("#2c384d",0.82),0,0.02,-0.175,0.28,0.36,0.14);
   add(PG.box,pMat("#1f2838",0.82),0,-0.07,-0.25,0.22,0.15,0.04);
   add(PG.box,pMat("#d4af37",0.35,1,0.5),0,0.02,-0.252,0.06,0.02,0.01);
  }else if(id==="tote"){
   add(PG.box,pMat("#efe9dc",0.88),0.22,-0.14,0.02,0.08,0.26,0.26);
   add(PG.tor,pMat("#d8ceb8",0.88),0.20,0.03,0.02,0.08,0.11,0.04,0,Math.PI/2,0);
  }else if(id==="cross"){
   add(PG.box,pMat("#4a372a",0.7),0.19,-0.16,0.05,0.08,0.20,0.22);
   add(PG.box,pMat("#32251c",0.7),0,0.0,0.01,0.03,0.52,0.26,0,0,0.72);
  }else if(id==="guitar"){
   add(PG.cyl,pMat("#2a2420",0.72),0,-0.02,-0.19,0.15,0.44,0.08,0,0,-0.28);
   add(PG.box,pMat("#1e1a18",0.72),-0.09,0.34,-0.19,0.085,0.36,0.07,0,0,-0.28);
  }else if(id==="wings"){
   for(const s of [-1,1]){
    add(PG.sph,pMat("#f7f9fc",0.45,0.95,0.05,"#dbe8ff"),s*0.24,0.12,-0.20,0.22,0.36,0.045,0.15,-s*0.35,-s*0.42);
    add(PG.sph,pMat("#eef4fc",0.5,0.92),s*0.18,-0.08,-0.19,0.14,0.22,0.038,0.15,-s*0.3,-s*0.25);
   }
  }
  return g;
 }

 function buildHandProp(id){
  if(!id||id==="none")return null;
  const g=new T.Group();g.name="avatar-hand-prop";
  const add=(geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);g.add(o);return o;};
  if(id==="coffee"){
   add(PG.cyl,pMat("#e8f4fa",0.2,0.72),0,-0.08,0.04,0.042,0.135,0.042);
   add(PG.cyl,pMat("#5c3622",0.4),0,-0.095,0.04,0.037,0.085,0.037);
   add(PG.cyl,pMat("#2ec4b6",0.4),0.01,-0.0,0.04,0.005,0.10,0.005);
  }else if(id==="tumbler"){
   add(PG.cyl,pMat("#2e5e4e",0.3,1,0.35),0,-0.09,0.04,0.04,0.165,0.04);
   add(PG.cyl,pMat("#202226",0.4),0,-0.005,0.04,0.042,0.022,0.042);
  }else if(id==="book"){
   add(PG.box,pMat("#0f0f70",0.72),0.02,-0.08,0.05,0.045,0.22,0.16);
   add(PG.box,pMat("#f4f1e8",0.85),0.025,-0.08,0.05,0.036,0.205,0.145);
  }else if(id==="laptop"){
   add(PG.box,pMat("#c4c9d2",0.32,1,0.55),0.03,-0.06,0.04,0.028,0.22,0.30);
  }else if(id==="umbrella"){
   add(PG.cyl,pMat("#33363d",0.4,1,0.4),0,0.32,0.05,0.012,0.96,0.012);
   add(PG.cone,pMat("#e9776b",0.65),0,0.84,0.05,0.48,0.20,0.48);
  }
  return g;
 }

 /* ---------- 5. 확장 캠퍼스 프리셋 12종 ---------- */
 const EXTRA_PRESETS=[
  {id:"snu-varsity-m",body:"m",label:["서울대 과잠 (남)","SNU Varsity (M)"],head:"m-casualhoodie-head",top:"m-casualhoodie-top",legs:"m-casual2-legs",feet:"m-casual2-feet",hair:"p-comma",varsity:true,outer:"none",pat:"solid",hat:"none",glass:"none",neck:"lanyard",bag:"backpack",hand:"coffee",colors:{top:"#0f0f70",bottom:"#242830",hair:"#1d1b1a"}},
  {id:"snu-varsity-f",body:"f",label:["서울대 과잠 (여)","SNU Varsity (F)"],head:"f-casual-head",top:"f-casual-top",legs:"f-casual-legs",feet:"f-casual-feet",hair:"p-longwave",varsity:true,outer:"none",pat:"solid",hat:"none",glass:"none",neck:"lanyard",bag:"tote",hand:"coffee",colors:{top:"#0f0f70",bottom:"#242830",hair:"#2b211c"}},
  {id:"eng-plaid",body:"m",label:["공대 체크셔츠","Eng. Plaid"],head:"m-casual2-head",top:"m-casual2-top",legs:"m-casual2-legs",feet:"m-casual2-feet",hair:"p-twoblock",varsity:false,outer:"none",pat:"plaid",hat:"none",glass:"horn",neck:"none",bag:"backpack",hand:"laptop",colors:{top:"#3b5b8a",bottom:"#2f3e55",hair:"#1d1b1a"}},
  {id:"winter-pad-f",body:"f",label:["겨울 롱패딩","Winter Puffer"],head:"f-casual-head",top:"f-casual-top",legs:"f-suit-legs",feet:"f-suit-feet",hair:"p-ccurl",varsity:false,outer:"whitepad",pat:"solid",hat:"beanie",glass:"none",neck:"scarf_red",bag:"cross",hand:"tumbler",colors:{top:"#2b2f36",bottom:"#1f2430",hair:"#3a2618"}},
  {id:"grad-lab",body:"m",label:["실험실 대학원생","Lab Grad"],head:"m-suit-head",top:"m-suit-top",legs:"m-suit-legs",feet:"m-suit-feet",hair:"p-dandy",varsity:false,outer:"labcoat",pat:"solid",hat:"none",glass:"round",neck:"lanyard",bag:"backpack",hand:"coffee",colors:{top:"#4a5568",bottom:"#1f2430",hair:"#1d1b1a"}},
  {id:"lib-cardigan",body:"f",label:["도서관 가디건","Library Knit"],head:"f-suit-head",top:"f-casual-top",legs:"f-formal-legs",feet:"f-formal-feet",hair:"p-halfup",varsity:false,outer:"cardigan",pat:"argyle",hat:"beret",glass:"round",neck:"scarf_cream",bag:"tote",hand:"book",colors:{top:"#d8d2c4",bottom:"#3d3a33",hair:"#4a3b33"}},
  {id:"street-denim",body:"m",label:["스트릿 데님","Street Denim"],head:"m-casualhoodie-head",top:"m-casualhoodie-top",legs:"m-punk-legs",feet:"m-punk-feet",hair:"p-wolf",varsity:false,outer:"denim",pat:"stripe",hat:"cap",glass:"aviator",neck:"none",bag:"cross",hand:"none",colors:{top:"#f2f2f2",bottom:"#1f2430",hair:"#1d1b1a"}},
  {id:"art-studio",body:"f",label:["미대 감성","Arts Studio"],head:"f-casual-head",top:"f-casual-top",legs:"f-casual-legs",feet:"f-casual-feet",hair:"p-hime",varsity:false,outer:"trench",pat:"houndstooth",hat:"beret",glass:"none",neck:"scarf_cream",bag:"tote",hand:"none",colors:{top:"#2b2f36",bottom:"#5d5a52",hair:"#1d1b1a"}},
  {id:"campus-fleece",body:"m",label:["캠퍼스 플리스","Campus Fleece"],head:"m-casual2-head",top:"m-casual2-top",legs:"m-casual2-legs",feet:"m-casual2-feet",hair:"p-curtain",varsity:false,outer:"fleece",pat:"rugby",hat:"headphones",glass:"none",neck:"none",bag:"backpack",hand:"tumbler",colors:{top:"#2f7d5b",bottom:"#344b5e",hair:"#3a2618"}},
  {id:"spring-picnic",body:"f",label:["봄 피크닉","Spring Picnic"],head:"f-formal-head",top:"f-formal-top",legs:"f-formal-legs",feet:"f-formal-feet",hair:"p-braid",varsity:false,outer:"none",pat:"grad",hat:"ribbon",glass:"none",neck:"none",bag:"guitar",hand:"none",colors:{top:"#f2a6b6",bottom:"#f2f2f2",hair:"#6b4426"}},
  {id:"biker-leather",body:"m",label:["레더 라이더","Leather Rider"],head:"m-punk-head",top:"m-punk-top",legs:"m-punk-legs",feet:"m-punk-feet",hair:"p-slickback",varsity:false,outer:"leather",pat:"solid",hat:"none",glass:"sun",neck:"none",bag:"none",hand:"none",colors:{top:"#202226",bottom:"#1f2430",hair:"#1d1b1a"}},
  {id:"grad-ceremony",body:"f",label:["졸업식","Graduation"],head:"f-suit-head",top:"f-suit-top",legs:"f-suit-legs",feet:"f-suit-feet",hair:"p-messybun",varsity:false,outer:"navycoat",pat:"solid",hat:"gradcap",glass:"none",neck:"bowtie",bag:"none",hand:"book",colors:{top:"#1c2b4a",bottom:"#1f2430",hair:"#1d1b1a"}}
 ];

 window.AvatarCatalog={
  PROC_HAIRS,OUTERS,PATTERNS,HATS,GLASSES,NECKS,BAGS,HANDS,VARSITY_COLLEGES,EXTRA_PRESETS,
  isProcHair:id=>typeof id==="string"&&id.startsWith("p-")&&PROC_HAIRS.some(h=>h[0]===id),
  buildProcHair,getShellGeo,getShellMat,patternTexture,buildHat,buildGlasses,buildNeck,buildBag,buildHandProp
 };
})();
