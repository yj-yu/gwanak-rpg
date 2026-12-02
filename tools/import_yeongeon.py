#!/usr/bin/env python3
"""Import a separate, georeferenced Yeongeon campus world from OSM and Open-Meteo elevation."""
import argparse
import json
import math
import re
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

# Covers SNU colleges, the hospital campus, Hyehwa edge streets and Changgyeonggung-ro.
BOUNDS_GEO=(37.5765,126.9960,37.5845,127.0065)  # south, west, north, east
WORLD_ORIGIN=(126.951,37.462)  # exactly the same local projection as Gwanak campus.json
ENTRY_GEO=(127.00186876119,37.580476766497)  # SNU Medicine, 103 Daehak-ro
OFFICIAL={
 "1":("행정관","Administrative Building",3),
 "1-1":("연구관","Research Building",5),
 "2":("수위실","Gatehouse",1),
 "4":("의학도서관","Medical Library",5),
 "5":("학생관","Student Hall",4),
 "6":("교육관","Education Building",5),
 "7":("시약창고","Reagent Storehouse",1),
 "8":("융합관","Convergence Building",6),
 "9":("의과학관","Biomedical Science Building",7),
 "12":("간호대학 본관","College of Nursing Main Building",5),
 "13":("간호대학 제2연구동","Nursing Research Building II",5),
 "14":("연구지원동","Research Support Building",5),
 "16":("간연구소","Liver Research Institute",6),
 "17":("의약연구동","Pharmaceutical Research Building",6),
 "18":("함춘학생생활관","Hamchun Student Residence",6),
 "20":("치의학대학원 본관","Graduate School of Dentistry Main Building",6),
 "21":("치과생체재료연구동","Dental Biomaterials Research Building",5),
 "22":("치의학대학원 교육동","Dental Education Building",6),
 "23":("국제관","International Building",4),
 "25":("연건학생생활관(학부)","Yeongeon Undergraduate Residence",6),
 "26":("연건학생생활관(대학원)","Yeongeon Graduate Residence",6),
 "32":("암정복연구동","Cancer Research Building",6),
 "33":("테니스장관리동","Tennis Facility",1),
 "34":("함춘회관","Hamchun Hall",4),
 "35":("의생명동물자원연구동","Biomedical Animal Resource Building",4),
 "00":("장례식장","Funeral Hall",4),
 "A":("서울대학교병원 본관","SNU Hospital Main Building",15),
 "B":("어린이병원","Children's Hospital",9),
 "C":("어린이병원 별관","Children's Hospital Annex",6),
 "D":("시계탑 건물(구 본관)","Clock Tower Building (Old Hospital)",2),
 "E":("대한센터","Daehan Center",8),
 "F":("서울대학교치과병원","SNU Dental Hospital",9),
 "G":("의생명연구원","Biomedical Research Institute",10),
 "H":("간호기숙사","Nursing Residence",7),
 "I":("심뇌혈관센터(미관동)","Cardio-Cerebrovascular Center (Migwan Building)",8),
 "J":("간호대학 구 본관 강의동","Main Building Classroom, College of Nursing (Old Building)",4),
 "L":("서비스빌딩","Service Building",4),
 "M":("원남변전소","Wonnam Substation",1),
 "N":("치과병원 임상교육연구동","Dental Clinical Research Building",7),
 "R":("암병원","Cancer Hospital",10),
 "S":("의생명연구원 별관","Biomedical Research Annex",7),
 "T":("의학연구혁신센터","Medical Research Innovation Center",10),
}
ALIASES={
 "1":(r"행정관|administrative building|college of medicine.*administration",),
 "1-1":(r"연구관|research building",),
 "4":(r"의학도서관|medical library",),
 "5":(r"학생관|student hall",),
 "6":(r"교육관|education building",),
 "8":(r"융합관|convergence building",),
 "9":(r"의과학관|biomedical science",),
 "12":(r"간호대학 본관|college of nursing",),
 "13":(r"간호대학 제2연구동|nursing research",),
 "14":(r"연구지원동|research support",),
 "16":(r"간연구소|liver research",),
 "17":(r"의약연구동|pharmaceutical research",),
 "18":(r"함춘학생생활관|hamchun.*residence",),
 "20":(r"치의학대학원 본관|graduate school of dentistry",),
 "21":(r"치과생체재료|dental biomaterials",),
 "22":(r"치의학대학원 교육동|dental education",),
 "23":(r"국제관|international building",),
 "25":(r"연건학생생활관.*학부|undergraduate residence",),
 "26":(r"연건학생생활관.*대학원|graduate residence",),
 "32":(r"암정복연구동|암연구소|cancer research",),
 "34":(r"함춘회관|hamchun hall",),
 "35":(r"의생명동물자원|biomedical animal resource",),
 "00":(r"장례식장|funeral hall",),
 "A":(r"서울대학교병원.*본관|hospital main",),
 "B":(r"어린이병원(?! 별관)|children.?s hospital(?! annex)",),
 "C":(r"어린이병원 별관|children.?s hospital annex",),
 "D":(r"대한의원|구본관|구대한의원|의학박물관|clock tower building|daehan hospital|medical museum|former main building",),
 "E":(r"대한센터|daehan center|daehan outpatient",),
 "F":(r"서울대학교치과병원|dental hospital",),
 "G":(r"의생명연구원(?! 별관)|biomedical research institute",),
 "H":(r"간호기숙사|nursing residence",),
 "I":(r"심뇌혈관센터|뇌심혈관센터|cardio.?cerebrovascular|migwan",),
 "J":(r"간호대학 구 본관|구 간호동|구 간호대학 본관|main building classroom|former nursing",),
 "L":(r"서비스빌딩|service building",),
 "M":(r"원남변전소|substation",),
 "N":(r"치과병원 임상교육연구동|dental clinical research",),
 "R":(r"암병원|cancer hospital",),
 "S":(r"의생명연구원 별관|biomedical research annex",),
 "T":(r"의학연구혁신센터|medical research innovation",),
}
def request_json(url,data=None,headers=None,timeout=100):
    req=Request(url,data=data,headers={"User-Agent":"SNU-Online-Yeongeon-Map-Importer/1.0 (open campus project)",**(headers or {})})
    with urlopen(req,timeout=timeout) as response:return json.load(response)

class TemporaryProviderError(RuntimeError):
    """A provider explicitly signalled overload or a timeout."""


def request_osm_map(south, west, north, east):
    """Fetch a small bbox directly from the OSM API as an Overpass-independent fallback."""
    url = "https://api.openstreetmap.org/api/0.6/map?" + urlencode(
        {"bbox": f"{west},{south},{east},{north}"})
    req = Request(url, headers={
        "User-Agent": "SNU-Online-Yeongeon-Map-Importer/1.0 (open campus project)",
        "Accept": "application/xml",
    })
    last_error = None
    permanent_error = None
    for attempt in range(3):
        try:
            with urlopen(req, timeout=70) as response:
                root = ET.fromstring(response.read())
            nodes = {}
            elements = []
            for node in root.findall("node"):
                ident = int(node.attrib["id"])
                tags = {t.attrib["k"]: t.attrib["v"] for t in node.findall("tag")}
                row = {"type": "node", "id": ident, "lat": float(node.attrib["lat"]),
                       "lon": float(node.attrib["lon"]), "tags": tags}
                nodes[ident] = row
                if tags:
                    elements.append(row)
            for way in root.findall("way"):
                refs = [int(nd.attrib["ref"]) for nd in way.findall("nd")]
                geometry = [nodes[ref] for ref in refs if ref in nodes]
                if len(geometry) < 2:
                    continue
                tags = {t.attrib["k"]: t.attrib["v"] for t in way.findall("tag")}
                elements.append({
                    "type": "way", "id": int(way.attrib["id"]), "tags": tags,
                    "geometry": [{"lat": n["lat"], "lon": n["lon"]} for n in geometry],
                })
            if not elements:
                raise RuntimeError("OSM API map returned no tagged objects")
            print("OSM API map fallback:", len(elements), "tagged objects")
            return {"elements": elements}
        except HTTPError as exc:
            last_error = (TemporaryProviderError("OSM API HTTP " + str(exc.code))
                          if exc.code in (429, 502, 503, 504)
                          else RuntimeError("OSM API HTTP " + str(exc.code)))
        except (URLError, TimeoutError) as exc:
            reason = getattr(exc, "reason", exc)
            last_error = (TemporaryProviderError("OSM API timed out")
                          if isinstance(reason, TimeoutError)
                          else RuntimeError("OSM API network error"))
        except ET.ParseError:
            last_error = RuntimeError("OSM API returned invalid XML")
        if not isinstance(last_error, TemporaryProviderError):
            permanent_error = last_error
        if attempt < 2:
            time.sleep(2 ** (attempt + 1))
    raise permanent_error or last_error or RuntimeError("OSM API map unavailable")


def xy(lon,lat):
    return [round((lon-WORLD_ORIGIN[0])*111320*math.cos(math.radians(WORLD_ORIGIN[1])),2),
            round((WORLD_ORIGIN[1]-lat)*110574,2)]

def centroid(poly):
    a=0.0;cx=0.0;cz=0.0
    for p,q in zip(poly,poly[1:]+poly[:1]):
        cross=p[0]*q[1]-q[0]*p[1];a+=cross;cx+=(p[0]+q[0])*cross;cz+=(p[1]+q[1])*cross
    if abs(a)<1e-6:return [round(sum(p[0] for p in poly)/len(poly),2),round(sum(p[1] for p in poly)/len(poly),2)]
    return [round(cx/(3*a),2),round(cz/(3*a),2)]

def clip_segment(a,b,rect):
    x0,z0,x1,z1=rect;dx=b[0]-a[0];dz=b[1]-a[1];lo,hi=0.0,1.0
    for p,q in ((-dx,a[0]-x0),(dx,x1-a[0]),(-dz,a[1]-z0),(dz,z1-a[1])):
        if abs(p)<1e-12:
            if q<0:return None
            continue
        t=q/p
        if p<0:lo=max(lo,t)
        else:hi=min(hi,t)
        if lo>hi:return None
    return ([a[0]+dx*lo,a[1]+dz*lo],[a[0]+dx*hi,a[1]+dz*hi])

def clip_path(points,rect):
    paths=[];current=[]
    for a,b in zip(points,points[1:]):
        clipped=clip_segment(a,b,rect)
        if clipped is None:
            if len(current)>1:paths.append(current)
            current=[];continue
        p,q=clipped
        if not current or math.dist(current[-1],p)>.15:
            if len(current)>1:paths.append(current)
            current=[p]
        if math.dist(current[-1],q)>.05:current.append(q)
    if len(current)>1:paths.append(current)
    return paths

def clip_ring(points,rect):
    x0,z0,x1,z1=rect
    output=points
    for axis,bound,keep_greater in ((0,x0,True),(0,x1,False),(1,z0,True),(1,z1,False)):
        source=output;output=[]
        if not source:break
        prev=source[-1]
        inside_prev=prev[axis]>=bound if keep_greater else prev[axis]<=bound
        for cur in source:
            inside_cur=cur[axis]>=bound if keep_greater else cur[axis]<=bound
            if inside_cur!=inside_prev:
                delta=cur[axis]-prev[axis]
                if abs(delta)>1e-12:
                    t=(bound-prev[axis])/delta
                    output.append([prev[0]+(cur[0]-prev[0])*t,prev[1]+(cur[1]-prev[1])*t])
            if inside_cur:output.append(cur)
            prev=cur;inside_prev=inside_cur
    return output if len(output)>=3 else []

def official_id(tags):
    names=" ".join(str(tags.get(k,"")) for k in ("name","name:ko","name:en","official_name","ref"))
    low=names.lower()
    for ident,patterns in ALIASES.items():
        if any(re.search(pattern,low,re.I) for pattern in patterns):return ident
    ref=str(tags.get("ref","")).strip()
    return ref if ref in OFFICIAL else None

def kind(tags,ident):
    text=" ".join(str(tags.get(k,"")) for k in ("name","name:ko","name:en","building","amenity")).lower()
    if ident in {"4"} or "library" in text:return "library"
    if ident in {"18","25","26","H"} or "dorm" in text or "residential" in tags.get("building",""):return "dorm"
    if ident in {"1","2","D"} or "administrative" in text:return "admin"
    if ident in {"A","B","C","E","F","G","I","N","R","S","T"} or "hospital" in text or "clinic" in text:return "lab"
    if "restaurant" in text or "cafeteria" in text:return "food"
    if "university" in tags.get("building","") or "school" in tags.get("building",""):return "lecture"
    return "other"

def retain_campus_and_nearest_context(buildings, limit_per_sector=1, max_distance=140.0, campus_padding=55.0):
    """Keep every campus footprint plus a tiny nearest-building context around it.

    OSM names are incomplete on the hospital campus, so proximity to the mapped
    campus core is more reliable than requiring an official name/ref tag. The
    off-campus International Building (23) is retained but does not enlarge the
    campus core. Unmatched footprints outside that core are limited to one per
    cardinal direction.
    """
    official=[b for b in buildings if b.get("d")]
    if not official:
        return buildings
    core=[b for b in official if b.get("d")!="23"] or official
    x0=min(b["c"][0] for b in core)-campus_padding
    x1=max(b["c"][0] for b in core)+campus_padding
    z0=min(b["c"][1] for b in core)-campus_padding
    z1=max(b["c"][1] for b in core)+campus_padding
    cx=(x0+x1)/2;cz=(z0+z1)/2
    kept=[b for b in buildings if b.get("d") or
          (x0<=b["c"][0]<=x1 and z0<=b["c"][1]<=z1)]
    sectors={"north":[],"south":[],"east":[],"west":[]}
    for building in buildings:
        if building.get("d") or building in kept:
            continue
        x,z=building["c"]
        outside_x=max(x0-x,0.0,x-x1)
        outside_z=max(z0-z,0.0,z-z1)
        distance=math.hypot(outside_x,outside_z)
        if distance>max_distance:
            continue
        dx=x-cx;dz=z-cz
        if abs(dx)>=abs(dz):
            sector="east" if dx>=0 else "west"
        else:
            sector="north" if dz<0 else "south"
        sectors[sector].append((distance,building))
    for candidates in sectors.values():
        candidates.sort(key=lambda item:item[0])
        kept.extend(building for _,building in candidates[:limit_per_sector])
    return kept

def elevation_grid(bounds,n=17):
    x0,z0,x1,z1=bounds
    points=[]
    for j in range(n):
        for i in range(n):
            x=x0+(x1-x0)*i/(n-1);z=z0+(z1-z0)*j/(n-1)
            lon=WORLD_ORIGIN[0]+x/(111320*math.cos(math.radians(WORLD_ORIGIN[1])))
            lat=WORLD_ORIGIN[1]-z/110574
            points.append((lat,lon))
    values=[]
    for start in range(0,len(points),80):
        batch=points[start:start+80]
        params=urlencode({"latitude":",".join(f"{p[0]:.7f}" for p in batch),
                          "longitude":",".join(f"{p[1]:.7f}" for p in batch)})
        try:
            raw=request_json("https://api.open-meteo.com/v1/elevation?"+params,timeout=45)
            rows=raw if isinstance(raw,list) else [raw]
            got=[]
            for row in rows:
                e=row.get("elevation")
                got.extend(e if isinstance(e,list) else [e])
            if len(got)!=len(batch) or not all(isinstance(v,(int,float)) and math.isfinite(v) for v in got):
                raise RuntimeError("Elevation response shape mismatch")
            values.extend(float(v) for v in got)
        except Exception as exc:
            print("Elevation batch unavailable; using tagged/local fallback:",str(exc))
            values.extend([None]*len(batch))
        time.sleep(.15)
    known=[v for v in values if isinstance(v,(int,float))]
    fallback=sorted(known)[len(known)//2] if known else 34.0
    values=[fallback if v is None else v for v in values]
    return {"n":n,"v":[round(v,2) for v in values]}

def osm(output):
    south,west,north,east=BOUNDS_GEO
    bbox=",".join(map(str,(south,west,north,east)))
    southwest=xy(west,south);northeast=xy(east,north)
    rect=(southwest[0],northeast[1],northeast[0],southwest[1])
    query='[out:json][timeout:180];(way["building"]('+bbox+');way["highway"]('+bbox+');way["landuse"]('+bbox+');way["natural"]('+bbox+');way["leisure"]('+bbox+');way["water"]('+bbox+');node["natural"="tree"]('+bbox+');way["natural"="tree_row"]('+bbox+');node["amenity"]('+bbox+');node["public_transport"]('+bbox+'););out tags geom;'
    raw=None
    temporary_only=True
    # Prefer the standard OSM map API for this compact campus bbox. It does not
    # depend on Overpass interpreter capacity and returns the original way nodes.
    try:
        raw=request_osm_map(south,west,north,east)
    except TemporaryProviderError as exc:
        print("OSM map API temporarily unavailable:",str(exc))
    except Exception as exc:
        temporary_only=False
        print("OSM map API fallback failed:",str(exc))
    # Use Overpass only if the standard map endpoint is unavailable.
    if raw is None:
        for endpoint in ("https://maps.mail.ru/osm/tools/overpass/api/interpreter",
                         "https://ovp.dresel.systems/api-as/interpreter",
                         "https://overpass.private.coffee/api/interpreter",
                         "https://overpass-api.de/api/interpreter"):
            try:
                candidate=request_json(endpoint,urlencode({"data":query}).encode(),
                                       {"Content-Type":"application/x-www-form-urlencoded"},65)
                if candidate.get("elements") and not candidate.get("remark"):
                    raw=candidate
                    break
                temporary_only=False
                print("Overpass mirror returned an empty or invalid response")
            except HTTPError as exc:
                temporary = exc.code in (429,502,503,504)
                temporary_only = temporary_only and temporary
                print("Overpass mirror failed: HTTP",exc.code)
            except TimeoutError:
                print("Overpass mirror timed out")
            except URLError as exc:
                reason=getattr(exc,"reason",exc)
                temporary=isinstance(reason,TimeoutError)
                temporary_only=temporary_only and temporary
                print("Overpass mirror failed:", "timed out" if temporary else "network error")
            except Exception as exc:
                temporary_only=False
                print("Overpass mirror failed:",str(exc))
    if raw is None:
        if temporary_only:raise SystemExit(75)
        raise SystemExit("All OSM data sources failed or returned invalid data")
    buildings=[];roads=[];areas=[];trees=[];tree_rows=[];poi=[]
    for element in raw.get("elements",[]):
        tags=element.get("tags",{})
        if element.get("type")=="node":
            if "lon" not in element or "lat" not in element:continue
            point=xy(element["lon"],element["lat"])
            if tags.get("natural")=="tree":trees.append({"id":element["id"],"p":point,"t":tags})
            elif "amenity" in tags or "public_transport" in tags:poi.append({"id":element["id"],"p":point,"n":tags.get("name") or tags.get("name:ko"),"t":tags})
            continue
        geometry=element.get("geometry",[])
        points=[xy(p["lon"],p["lat"]) for p in geometry if "lon" in p and "lat" in p]
        if len(points)<2:continue
        item={"id":element["id"],"p":points,"t":tags}
        if "highway" in tags:
            for path in clip_path(points,rect):
                roads.append({"t":tags["highway"],"n":tags.get("name") or tags.get("name:ko"),"p":path,"tu":int(tags.get("tunnel")=="yes"),"w":tags.get("width")})
        if tags.get("natural")=="tree_row" and len(points)>1:
            for path in clip_path(points,rect):tree_rows.append({"id":element["id"],"p":path,"t":tags})
        closed=len(points)>=4 and math.dist(points[0],points[-1])<.05
        ring=clip_ring(points[:-1] if closed else points,rect) if closed else points
        if closed and "building" in tags and len(ring)>=3:
            ident=official_id(tags); official=OFFICIAL.get(ident)
            name=tags.get("name:ko") or tags.get("name") or (official[0] if official else "")
            english=tags.get("name:en") or (official[1] if official else "")
            level_value=tags.get("building:levels") or tags.get("levels")
            try:floors=max(1,min(40,int(round(float(level_value))))) if level_value else (official[2] if official else 3)
            except (TypeError,ValueError):floors=official[2] if official else 3
            try:height=max(2.8,min(180,float(str(tags.get("height","")).replace(" m","")))) if tags.get("height") else floors*3.8
            except (TypeError,ValueError):height=floors*3.8
            material=tags.get("building:material") or tags.get("material")
            buildings.append({"n":name,"d":ident,"al":[],"en":english,"fl":floors,"h":round(height,2),
                              "hs":"height" if tags.get("height") else "levels" if level_value else "default",
                              "p":ring,"c":centroid(ring),"k":kind(tags,ident),"in":True,
                              "mat":material,"col":None,"rcol":None,"osmId":element["id"],"tags":tags})
        area_keys={"landuse","natural","leisure","water"}
        if closed and area_keys.intersection(tags) and "building" not in tags and tags.get("natural") not in {"tree","tree_row","coastline"} and len(ring)>=3:
            areas.append({"t":tags.get("landuse") or tags.get("leisure") or tags.get("natural") or tags.get("water"),
                          "n":tags.get("name") or tags.get("name:ko"),"p":ring,"osmId":element["id"]})
    if not buildings or not roads:raise SystemExit("OSM import returned no buildings or roads")
    before_context=len(buildings)
    buildings=retain_campus_and_nearest_context(buildings,limit_per_sector=1,max_distance=140.0)
    print("Context buildings retained:",len(buildings)-sum(1 for b in buildings if b.get("d")),
          "(from",before_context-sum(1 for b in buildings if b.get("d")),"nearby OSM footprints)")
    # The historic Clock Tower Building (former Daehan Hospital) is a landmark anchor
    # when OSM has no name tag. Coordinates are from the mapped heritage-site location.
    anchor=xy(126.998976,37.578486)
    if not any(b["d"]=="D" for b in buildings):
        candidate=min(buildings,key=lambda b:math.dist(b["c"],anchor))
        if math.dist(candidate["c"],anchor)<75:
            candidate["d"]="D";candidate["n"]="구본관(대한의원)";candidate["en"]="Clock Tower Building (Old Hospital)";candidate["k"]="admin"
    bounds=[rect[0]-80,rect[1]-80,rect[2]+80,rect[3]+80]
    data={"origin":list(WORLD_ORIGIN),"bounds":bounds,"hm":elevation_grid(bounds),
          "b":buildings,"r":roads,"a":areas,"trees":trees,"treeRows":tree_rows,"poi":poi,
          "campus":"yeongeon","entry":xy(*ENTRY_GEO),"entryGeo":[ENTRY_GEO[1],ENTRY_GEO[0]],
          "attr":"© OpenStreetMap contributors, ODbL","source":"https://www.openstreetmap.org/copyright",
          "officialMap":"https://medicine.snu.ac.kr/fnt/contactMap.do"}
    path=Path(output);path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(",",":"))+"\n")
    print("Yeongeon import:",len(buildings),"buildings,",len(roads),"roads,",len(areas),"areas,",len(trees),"trees,",len(poi),"POIs")
    print("Officially matched buildings:",sum(1 for b in buildings if b["d"]),"of",len(buildings))
    print("Map bounds (Gwanak world coordinates):",bounds)

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",default="campus-yeongeon.json")
    args=parser.parse_args()
    osm(args.output)
