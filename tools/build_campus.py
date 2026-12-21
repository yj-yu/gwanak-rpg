import json,math,re,glob,collections
import xml.etree.ElementTree as ET
from PIL import Image
import numpy as np
LON0,LAT0=126.951,37.462
KX=111320*math.cos(math.radians(LAT0));KY=110574
def P(lon,lat):return [round((lon-LON0)*KX,1),round(-(lat-LAT0)*KY,1)]
W,S,E,N=126.938,37.4455,126.962,37.472
nodes={};ways={};rels={}
for fn in sorted(glob.glob('osm2/t*.osm'))+['osm2/campus.osm']:
  r=ET.parse(fn).getroot()
  for n in r.iter('node'):
    nodes[n.get('id')]=(float(n.get('lon')),float(n.get('lat')),{t.get('k'):t.get('v') for t in n.findall('tag')})
  for w in r.iter('way'):
    ways[w.get('id')]=([nd.get('ref') for nd in w.findall('nd')],{t.get('k'):t.get('v') for t in w.findall('tag')})
  for rl in r.iter('relation'):
    rels[rl.get('id')]=([(m.get('type'),m.get('ref'),m.get('role')) for m in rl.findall('member')],{t.get('k'):t.get('v') for t in rl.findall('tag')})
print(len(nodes),len(ways),len(rels))
def coords(ids):return [nodes[i][:2] for i in ids if i in nodes]
def rings(rel):
  segs=[ways[ref][0] for t,ref,role in rel[0] if t=='way' and role in('outer','') and ref in ways]
  out=[]
  segs=[s[:] for s in segs]
  while segs:
    cur=segs.pop(0)
    changed=True
    while cur[0]!=cur[-1] and changed:
      changed=False
      for i,s in enumerate(segs):
        if s[0]==cur[-1]:cur+=s[1:];segs.pop(i);changed=True;break
        if s[-1]==cur[-1]:cur+=s[::-1][1:];segs.pop(i);changed=True;break
        if s[-1]==cur[0]:cur=s+cur[1:];segs.pop(i);changed=True;break
        if s[0]==cur[0]:cur=s[::-1]+cur[1:];segs.pop(i);changed=True;break
    if len(cur)>3:out.append(cur)
  return out
# heightmap
tiles={}
for f in glob.glob('tiles/*.png'):
  x,y=map(int,re.findall(r'(\d+)-(\d+)',f)[0]);a=np.asarray(Image.open(f).convert('RGB')).astype(float)
  tiles[(x,y)]=a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
def elev(lon,lat):
  n=2**15;fx=(lon+180)/360*n;fy=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
  tx,ty=int(fx),int(fy);px=(fx-tx)*256;py=(fy-ty)*256
  t=tiles[(tx,ty)];i,j=min(254,int(py)),min(254,int(px));u,v=px-int(px),py-int(py)
  return t[i,j]*(1-u)*(1-v)+t[i,j+1]*u*(1-v)+t[i+1,j]*(1-u)*v+t[i+1,j+1]*u*v
x0,z0=P(W,N);x1,z1=P(E,S)
GX=160;GZ=round(GX*(z1-z0)/(x1-x0))
# the game expects a square GN grid; use GN=max and sample uniformly in each axis
G=180
hm=[]
for r in range(G+1):
  lat=N+(S-N)*r/G
  for c in range(G+1):
    lon=W+(E-W)*c/G;hm.append(round(elev(lon,lat),1))
# campus
crel=rels.get('11917142')
cb=[[P(*c) for c in coords(r)] for r in rings(crel)] if crel else None
def pip(x,z,poly):
  ins=False;j=len(poly)-1
  for i in range(len(poly)):
    xi,zi=poly[i];xj,zj=poly[j]
    if (zi>z)!=(zj>z) and x<(xj-xi)*(z-zi)/(zj-zi+1e-12)+xi:ins=not ins
    j=i
  return ins
def incampus(x,z):return any(pip(x,z,r) for r in cb) if cb else True
# SNU campus map building index (public map.snu.ac.kr search results)
SM=json.load(open('snu/mapsearch_all.json'))
def kind(n):
  if re.search(r'식당|Pascucci|카페|교수회관|복지관',n):return 'food'
  if re.search(r'도서관|학술정보관|규장각',n):return 'library'
  if re.fullmatch(r'9\d\d[A-D]?',n) or '생활관' in n or '관악사' in n or '기숙사' in n:return 'dorm'
  if re.search(r'미술|음악|예술|미대|음대',n):return 'art'
  if re.search(r'학생회관|두레|문화|체육|스포츠|체육관',n):return 'club'
  if re.search(r'행정관|본부|입학',n):return 'admin'
  if re.search(r'연구소|연구원|실험|기기원|센터|공장|수조|풍동|변전|폐기물|파워|발전',n):return 'lab'
  if re.search(r'호암|게스트|아파트|어린이집|병원',n):return 'other'
  return 'lecture'
def cleanname(snu,osm,dn):
  n=snu or ''
  n=re.sub(r'^관악 \S+동\[(.*)\]$',r'\1',n)
  n=n.split(':')[0]
  n=re.sub(r'\([^)]*\d+동[^)]*\)','',n)
  n=re.sub(r'\*?\d+(-\d+)?\s?동(점)?','',n)
  n=re.sub(r'^\((공대|법대|관악사)\)','',n)
  n=re.sub(r'^(공대|자연대|인문대)\s','',n)
  n=re.sub(r'\s+',' ',n).strip(' *')
  if not n or re.search(r'층|옆|출입구|공사|라인|벽면|로비|앞$',n):n=''
  if not n or re.fullmatch(r'[\d\s-]*',n):n=osm or ''
  n=re.sub(r'\([^)]*\d+동[^)]*\)','',n)
  n=re.sub(r'\d+(-\d+)?동','',n).strip()
  if not n and dn:n=dn+'동'
  return n
bs=[]
def addb(ringids,tags,way_id=None,relation_id=None):
  cs=coords(ringids)
  if len(cs)<3:return
  pts=[P(*c) for c in cs]
  if pts[0]==pts[-1]:pts=pts[:-1]
  cx=sum(q[0] for q in pts)/len(pts);cz=sum(q[1] for q in pts)/len(pts)
  if not(x0<cx<x1 and z0<cz<z1):return
  n=tags.get('name') or ''
  lv=None
  try:lv=float(tags.get('building:levels'))
  except:pass
  h=None
  try:h=float(re.sub('[^0-9.]','',tags.get('height','')) or 'x')
  except:pass
  bs.append({'n':n,'en':tags.get('name:en'),'lv':lv,'hgt':h,'p':pts,'c':[round(cx,1),round(cz,1)],'osm':tags,'way_id':way_id,'relation_id':relation_id,'in':incampus(cx,cz)})
for wid,(ids,tags) in ways.items():
  if 'building' in tags and tags['building']!='no' and ids[0]==ids[-1]:addb(ids,tags,wid)
for rid,rel in rels.items():
  t=rel[1]
  if 'building' in t and t.get('type')=='multipolygon':
    rr=rings(rel)
    if rr:addb(rr[0],t,relation_id=rid)
print('buildings',len(bs))
# match SNU map points (by containment, else nearest centroid within 30 m)
used=set()
for dn,x in SM.items():
  X,Z=P(float(x['lon_val']),float(x['lat_val']))
  best=None
  for b in bs:
    if pip(X,Z,b['p']):best=b;break
  if not best:
    cand=sorted(bs,key=lambda b:math.hypot(b['c'][0]-X,b['c'][1]-Z))
    if cand and math.hypot(cand[0]['c'][0]-X,cand[0]['c'][1]-Z)<30:best=cand[0]
  if best is not None:
    if 'dn' in best and best['dn']!=dn:
      # one OSM footprint can hold several SNU numbers (connected wings); the main one is the shortest, non-connector number
      rank=lambda d:(re.fullmatch(r'25\d',d) is not None,len(d),d)
      if rank(dn)<rank(best['dn']):
        best.setdefault('alias',[]).append(best['dn'])
      else:
        best.setdefault('alias',[]).append(dn);continue
    best['dn']=dn;best['snu']=x['name'];best['snuen']=x.get('ename');best['mfl']=x.get('up',0)
print('matched',sum(1 for b in bs if 'dn' in b),'of',len(SM))
# OSM footprint IDs and SNU numbers agree in project/data/osm/buildings.geojson.
# The map search can omit a building or return a POI in the adjacent hospital.
surveyed_ways={'389628347':'30','377154957':'30-2','167665986':'109','439707885':'111'}
for b in bs:
  if b['way_id'] in surveyed_ways:
    b['dn']=surveyed_ways[b['way_id']]
  elif b['relation_id']=='9741477' and pip(154.1,-679.4,b['p']):
    b['dn']='80-1'
if any(b.get('dn')=='80-1' for b in bs):
  for b in bs:
    if b.get('dn')=='80' and '80-1' in b.get('alias',[]):
      b['alias']=[a for a in b['alias'] if a!='80-1'] or None
# The campus amenity feed also returns directions to a facility inside
# the building (for example the student clinic in 63). Only replace those
# location strings. Keep newer building names supplied without directions.
# https://econ.snu.ac.kr/webdata/uploaded/files/CampusMap_2016.3_EN.pdf
# https://summer.snu.ac.kr/_skin/eng/images/site/Gwanak_Campusmap_eng.pdf
# https://science.snu.ac.kr/en/research/institute/facility
# https://sees.snu.ac.kr/  https://imbg.snu.ac.kr/en/  https://sepri.snu.ac.kr/
# https://childfamily.snu.ac.kr/en/kidshome/
# https://lei.snu.ac.kr/mobile/kr/lei/introduction/history.jsp
# https://eng.snu.ac.kr/sites/default/files/welcome_compass.pdf
facility_buildings={
  '7':'College of Humanities',
  '23':'College of Natural Sciences',
  '27':'College of Natural Sciences',
  '45':'Center for Astronomy and Space Science',
  '46':'SNU Astronomical Observatory',
  '47':'Atmospheric Observatory',
  '48':'Seismological Observatory',
  '48-1':'Seoul Radio Astronomical Observatory',
  '60':'Administration Building',
  '62-1':'Kwanjeong Library',
  '63':'Student Center',
  '65':'Faculty Club',
  '67':'Dure Cultural Center',
  '70':'University Museum',
  '71':'Gymnasium',
  '71-2':'POSCO Sports Center',
  '72':'Law Library',
  '76':'Seodanggol Cafeteria',
  '97':'Institute of Environmental Protection and Safety',
  '98':'Institute of Environmental Protection and Safety',
  '103':'Kyujanggak Archives',
  '104-1':'Semiconductor Education Building',
  '105':'Institute of Molecular Biology and Genetics',
  '125':'Hoam Faculty House',
  '125-1':'Hoam Convention Center',
  '127':'Hoam Guest House',
  '130':'SNU Electric Power Research Institute',
  '137':'Language Education Institute',
  '137-1':'Language Education Institute, New Building',
  '138':'Institute of Computer Technology',
  '141':'College of Pharmacy',
  '151':'Museum of Art',
  '152':'CJ International Center',
  '310':'Engineer House',
  '311':'Institute of Chemical Processes',
  '331':'Vehicle Maintenance Garage',
  '901':'Graduate Residence Hall',
  '940':'Main Research Center',
  '941':'Baekhak Daycare Center',
  '941-1':'Neutinamu Daycare Center',
  '943':'SK Telecom R&D Center',
  '946':'BK International House',
}
out_b=[]
for b in bs:
  name=cleanname(b.get('snu'),b['n'],b.get('dn'))
  en=b.get('snuen') or b['en']
  if re.search(r'\b(?:bldg?|bulding)\b',en or '',re.I):
    en=facility_buildings.get(b.get('dn'),en)
  # Corrections to a facade label must preserve existing gameplay destinations.
  k=kind(name) if name else ('other' if not b['in'] else 'lecture')
  # 지도 검색의 주차장 POI 대신 건물명을 사용한다 (SNU Gwanak Campus Map).
  # https://summer.snu.ac.kr/_skin/eng/images/site/Gwanak_Campusmap_eng.pdf
  if b.get('dn')=='16-1':
    name='사회대 신양학술정보관'
    en='Shinyang Social Sciences Hall'
  if b.get('dn')=='102':
    # 서울대 캠퍼스맵 102동과 서울시 빅데이터캠퍼스 입지 안내.
    name='정보화본부'
    en='Office of Information Systems and Technology'
  if b.get('dn') in {'931','932','933','934','935'}:
    name='관악사 (가족생활관)'
    en='Family Housing'
  osmk=b['osm'].get('building')
  area=abs(sum(b['p'][i][0]*b['p'][i-1][1]-b['p'][i-1][0]*b['p'][i][1] for i in range(len(b['p']))))/2
  dflt={'dorm':6,'food':3,'club':3,'other':3}.get(k,4)
  if area<250:dflt=2
  if osmk in('house','detached','shed','garage','kiosk','toilets','roof'):dflt=1
  if osmk=='apartments':dflt=12
  if b['hgt']:h=b['hgt'];hs='height';fl=b['lv'] or round(h/3.7)
  elif b['lv']:fl=b['lv'];h=fl*3.8+1.2;hs='levels'
  elif b.get('mfl'):fl=max(b['mfl'],dflt);h=fl*3.8+1.2;hs='snumap' if b['mfl']>=dflt else 'snumap+default'
  else:fl=dflt;h=fl*3.7+1;hs='default'
  if b.get('dn')=='16-1':
    # 현행 층수와 2010년 개관 당시를 따른 외관 높이를 따로 보관한다.
    # https://socialwelfare.snu.ac.kr/notice/?bmode=view&idx=169606882
    fl=5;hs='snu2026gown'
  out_b.append({'n':name,'d':b.get('dn'),'al':b.get('alias'),'en':en,'fl':int(fl),'h':round(h,1),'hs':hs,'p':b['p'],'c':b['c'],'k':k,'in':b['in'],
   'mat':b['osm'].get('building:material'),'col':b['osm'].get('building:colour'),'rcol':b['osm'].get('roof:colour')})
  # https://culture.snu.ac.kr/spaces/ (venue and number)
  # https://www.snu.ac.kr/snunow/snu_story?bbsidx=122079&md=v (two floors)
  # 11 m is the existing canopy estimate, not a surveyed height.
  if name=='버들골 풍산마당':
    out_b[-1].update({'d':'100','en':'Pungsan Madang','fl':2,'h':11,'hs':'snu2015stage','k':'art'})
  if b['way_id']=='1138174384' and b['osm'].get('amenity')=='toilets':
    out_b[-1].update({'fl':1,'h':4.5,'hs':'streetview','osmWay':int(b['way_id']),'amenity':'toilets'})
  if b['osm'].get('shelter_type')=='gazebo' and b['osm'].get('amenity')=='shelter':
    out_b[-1].update({'fl':1,'h':3.1,'hs':'streetview','osmWay':int(b['way_id']),'shelterType':'gazebo'})
  # Preserve surveyed elevated structures, including the school connectors over pedestrian paths.
  if b['osm'].get('layer')=='1' and (b['way_id']=='436516329' or b['osm'].get('bridge')=='yes'):
    out_b[-1].update({'osmWay':int(b['way_id']),'layer':1})
# The as-built plan for 56-1 retained a narrow link at the north end of 56.
# The older OSM stair and footway occupied the construction site. Keep both
# ends connected, with a landing on the west walk in front of the B1 doors.
physics_walks={
  '248013966': ([[-0.8, 525.9], [5.5, 511.9], [14.2, 489.9], [30.2, 449.2], [36.6, 432.8], [38.2, 428.9]],
                [[-0.8, 525.9], [5.5, 511.9], [14.2, 489.9], [30.2, 449.2], [36.2, 433.7], [30.9, 431.2]]),
  '248013971': ([[36.6, 432.8], [55.6, 440.8], [54.4, 443.7]],
                [[36.2, 433.7], [54.9, 442.3], [54.4, 443.7]]),
  '248013972': ([[66.7, 440.3], [38.2, 428.9]],
                [[66.7, 440.3], [63.5, 446.3], [54.9, 442.3]]),
  '251713862': ([[38.2, 428.9], [47.7, 406]],
                [[30.9, 431.2], [35.3, 421.8], [39.7, 412.3], [47.7, 406]]),
}
rs=[];ar=[];po=[]
AREA_KEYS=('leisure','natural','landuse','amenity')
for wid,(ids,tags) in ways.items():
  if 'highway' in tags:
    cs=coords(ids)
    if len(cs)<2:continue
    points=[P(*c) for c in cs]
    if wid in physics_walks and points==physics_walks[wid][0]:
      points=physics_walks[wid][1]
    road={'t':tags['highway'],'n':tags.get('name'),'p':points,'tu':1 if tags.get('tunnel') in('yes','building_passage') else 0}
    if wid=='456540230' and points[3:5]==[[410.0,206.7],[419.1,191.3]]:
      # The service lane passes below both teaching wings, as seen from the two roadview portals.
      road['displayPath']=points[:2]+[[389.1,257.3],[397.1,245.8],[403.8,233.8],[415.6,212.6],[425.4,194.9],[426.5,192.4],[425.5,190.2]]+points[5:]
    if wid=='481915891' and points[4:5]==[[154.3,1531.7]]:
      # Round the eastern turning corner on the 302 piloti service loop.
      road['displayPath']=points[:4]+[[149.9,1530.7],[151.8,1530.9],[153.1,1530.3],[153.9,1529.1],[154.0,1527.2]]+points[5:]
    rs.append(road)
  elif ids[0]==ids[-1] and 'building' not in tags and any(k in tags for k in AREA_KEYS):
    t=tags.get('leisure') or tags.get('natural') or tags.get('landuse') or tags.get('amenity')
    points=[P(*c) for c in coords(ids)[:-1]]
    if wid=='424912282' and points[:2]==[[5.0,1342.6],[37.1,1341.7]]:
      # The 2024 Haedong centre replaced the eastern part of this parking parcel.
      points=[[3.0,1265.5],[26.0,1265.5],[26.0,1298.5],[30.9,1314.6],[34.8,1328.0],
              [41.0,1328.0],[48.5,1340.2],[38.0,1344.2],[32.0,1337.6],[3.0,1337.6]]
    # Alumni News (no. 562): the former Gwanak Pool is a paved rest area.
    name=tags.get('name')
    if wid=='481940214' and t=='swimming_pool':
      t,name='square','옛 관악풀장 쉼터'
    ar.append({'t':t,'n':name,'p':points})
for rid,rel in rels.items():
  t=rel[1]
  if t.get('type')=='multipolygon' and 'building' not in t and any(k in t for k in AREA_KEYS):
    for r in rings(rel):ar.append({'t':t.get('leisure') or t.get('natural') or t.get('landuse') or t.get('amenity'),'n':t.get('name'),'p':[P(*c) for c in coords(r)[:-1]]})
for nid,(lon,lat,tags) in nodes.items():
  if not tags:continue
  t=tags.get('amenity') or tags.get('highway') or tags.get('shop') or tags.get('tourism') or tags.get('public_transport')
  if not t:continue
  if not(W<lon<E and S<lat<N):continue
  po.append({'t':t,'n':tags.get('name'),'c':P(lon,lat)})
# The photographed northern forecourt links the mapped footway to 57's main entrance.
rs.append({'t':'footway','n':None,'p':[[184.4, -444.3], [185.8, -430.3], [184.2, -420.3], [183.9, -415.9]],'tu':0})
# The September 2025 street view between 27 and 28 shows a paved sloping path.
# Tie its two ends to the existing south service road and the east-side footway.
rs.append({'t':'pedestrian','n':None,'p':[[-89.1,504.2],[-92.7,495.3],[-91.0,486.8],[-86.4,474.9],[-80.2,461.1],[-75.3,455.0]],'tu':0})
# The LG research building's service forecourt branches east from the research park lane.
# Naver's July 2022 drive passes between the canopies and ends under the glass wing.
rs.append({'t':'service','n':None,'p':[[800.4,-405.8],[809.5,-405.3],[817.6,-409.4],[824.4,-416.2],[833.4,-417.8],[844.3,-420.4],[854.1,-423.4]],'tu':0})
# Paved parking access between the south wall of 142 and the north end of 29.
rs.append({'t':'service','n':None,'p':[[212.2,621],[215.1,620.5],[222.5,620],[231.4,620.9],[236.0,621.3]],'tu':0})
# 2025-09 canteen walk: the service lane ends where the yellow pavers and wide stairs branch.
for road in rs:
  if road['p'][-2:]==[[-35.0,516.4],[-9.4,514.8]] and road['t']=='service':
    road['p']=road['p'][:-1]
  if road['p']==[[-43.3,523.7],[-42.5,514.5]] and road['t']=='steps':
    road.update(p=[[-37.8,527.2],[-35.0,516.4]],width=6.8)
rs.append({'t':'pedestrian','n':None,'p':[[-35,516.4],[-22.1,515.6],[-9.4,514.8]],'tu':0,'width':6.6})
# The last standalone garage access node at 300 ends inside the timber portal on the September 2025 panorama.
for road in rs:
  if road['p']==[[119.4,1209.9],[121.7,1210.2],[136.8,1213.8]]:
    road['p']=[[119.4,1209.9],[123.7,1215.65],[128.5,1217.62],[133.7,1219.75],[138.3,1221.63]]
# The 2025 panorama drives around the east/south edges of the practice field to the instrument yard.
rs.append({'t':'service','n':None,'p':[[313.4,649.2],[311.3,655.3],[308.1,667.7],[305.0,680.4],[301.3,686.7],[301.2,693.3],[297.0,693.4],[285.7,697.0],[274.2,698.8]],'tu':0})
# The hotel map previously covered the parked cars in front of the west entrance.
for house in out_b:
  if house['n']=='게스트하우스' and abs(house['c'][0]-807.5)<6:
    house.update(p=[[797.2, -638.0], [807.7, -608.5], [824.0, -615.3], [811.9, -644.3]],c=[810.2, -626.5])
# Social Sciences service drive. The mouth is photographed beside the 83 sign,
# then two separate September 2025 panoramas follow the parking lane between 16 and 83.
# Share the actual junction with the existing drive and crossing footway.
for road in rs:
  for index,(a,b) in enumerate(zip(road['p'], road['p'][1:])):
    if a==[55.6,-246] and b==[40.8,-256.8]:
      road['p'].insert(index+1,[49.3, -250.6])
      break
rs.append({'t': 'service', 'n': None, 'p': [[49.3, -250.6], [47.5, -248.0], [48, -245.6], [48.7, -238.1], [47.1, -225.3], [41.2, -205.3], [32.0, -176.2]], 'tu': 0, 'width': 6.2})
out={'origin':[LON0,LAT0],'bounds':[x0,z0,x1,z1],'hm':{'n':G+1,'v':hm},'b':out_b,'r':rs,'a':ar,'poi':po,'campus':cb,
 'attr':'Map data © OpenStreetMap contributors (ODbL 1.0). Building numbers and floors: 서울대학교 캠퍼스맵(map.snu.ac.kr). Elevation: Mapzen Terrain Tiles on AWS (SRTM/NASA and others).'}
# OSM에 아직 없는 신축 건물(tools/extra_buildings.json, 예: 303동 해동첨단공학관) 덧붙이기
import os,sys;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from add_extra_buildings import merge, write_campus
merge(out, only={'303','73'})  # Preserve original saved indices before the veterinary wing.
# The veterinary hospital multipolygon has two distinct outer rings. Keep the second
# after the existing additional buildings to preserve saved game building indices.
vet_way='386891111'
if any(typ=='way' and ref==vet_way and role=='outer' for typ,ref,role in rels.get('9741477',([],{}))[0]) and vet_way in ways:
  ring=[P(*p) for p in coords(ways[vet_way][0])]
  if ring[0]==ring[-1]:ring.pop()
  if not any(b['p']==ring for b in out_b):
    center=[round(sum(p[i] for p in ring)/len(ring),1) for i in (0,1)]
    out_b.append({'n':'수의대부속동물병원 중앙 건물','d':None,'al':None,'en':'Veterinary Medical Teaching Hospital, central wing',
      'fl':3,'h':12.6,'hs':'photo-estimate','p':ring,'c':center,'k':'other','wingOf':'80','in':incampus(*center),
      'mat':'brick','col':None,'rcol':None,'osmWay':int(vet_way),'osmRelation':9741477})
print('extra buildings',merge(out))
write_campus(out, 'campus_new.json')
print(len(out_b),len(rs),len(ar),len(po),x0,z0,x1,z1,min(hm),max(hm))
print(collections.Counter(b['hs'] for b in out_b))
