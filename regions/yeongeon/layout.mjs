// Synthetic layout: no claimed geographic coordinates, footprints or observed facade evidence.
export const SITES=[
  {
    "id": "med",
    "ko": "의과대학",
    "en": "College of Medicine",
    "x": -52,
    "z": -48,
    "w": 35,
    "d": 24,
    "h": 14,
    "color": 13875360
  },
  {
    "id": "library",
    "ko": "의학도서관 (4동)",
    "en": "Medical Library (Bldg 4)",
    "x": -9,
    "z": -56,
    "w": 24,
    "d": 21,
    "h": 11,
    "color": 13152925
  },
  {
    "id": "nursing",
    "ko": "간호대학 (12동)",
    "en": "College of Nursing (Bldg 12)",
    "x": -57,
    "z": 5,
    "w": 32,
    "d": 26,
    "h": 13,
    "color": 15130064
  },
  {
    "id": "dent",
    "ko": "치의학대학원 (20동)",
    "en": "School of Dentistry (Bldg 20)",
    "x": -9,
    "z": 8,
    "w": 25,
    "d": 26,
    "h": 16,
    "color": 14010039
  },
  {
    "id": "hospital",
    "ko": "서울대학교병원 외부",
    "en": "SNU Hospital exterior",
    "x": -43,
    "z": 57,
    "w": 68,
    "d": 31,
    "h": 24,
    "color": 15328991
  },
  {
    "id": "theater",
    "ko": "대학로 소극장 (가상)",
    "en": "Daehak-ro theater (fictional)",
    "x": 57,
    "z": 49,
    "w": 28,
    "d": 20,
    "h": 10,
    "color": 11828072
  },
  {
    "id": "cafe",
    "ko": "대학로 카페 (가상)",
    "en": "Daehak-ro cafe (fictional)",
    "x": 57,
    "z": 78,
    "w": 27,
    "d": 16,
    "h": 8,
    "color": 11766375
  },
  {
    "id": "park",
    "ko": "마로니에공원",
    "en": "Marronnier Park",
    "x": 54,
    "z": 5,
    "w": 44,
    "d": 44,
    "h": 0,
    "color": 8559465
  },
  {
    "id": "metro",
    "ko": "혜화역",
    "en": "Hyehwa Station",
    "x": 36,
    "z": -56,
    "w": 12,
    "d": 12,
    "h": 2,
    "color": 7507612
  },
  {
    "id": "shuttle",
    "ko": "관악행 셔틀 (가상 정류장)",
    "en": "Gwanak shuttle (fictional stop)",
    "x": 6,
    "z": 100,
    "w": 10,
    "d": 6,
    "h": 0,
    "color": 13935179
  }
];
export function blocked(sites,x,z,r=0.7){return Math.abs(x)>88-r||Math.abs(z)>112-r||sites.some(b=>b.h>0&&Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r)}
export function move(sites,p,dx,dz){let x=p.x,z=p.z;if(!blocked(sites,x+dx,z))x+=dx;if(!blocked(sites,x,z+dz))z+=dz;return {x,z}}
export function nearest(sites,p){let best=null,d=Infinity;for(const s of sites){const dist=Math.hypot(Math.max(0,Math.abs(p.x-s.x)-s.w/2),Math.max(0,Math.abs(p.z-s.z)-s.d/2));if(dist<d){d=dist;best=s}}return d<=7?best:null}
