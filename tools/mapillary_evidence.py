#!/usr/bin/env python3
"""Mapillary evidence inventory for campus scenery; never edits game geometry."""
import argparse
import json
import math
import os
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError

FIELDS = "id,computed_geometry,geometry,computed_compass_angle,compass_angle,camera_type,captured_at,creator,sequence"
TYPES = {"primary","secondary","tertiary","unclassified","residential","service","living_street","pedestrian","footway","path","cycleway"}

def xy(lon, lat, origin):
    return ((lon-origin[0])*111320*math.cos(math.radians(origin[1])), -(lat-origin[1])*110574)

def gps(x, z, origin):
    return (origin[0]+x/(111320*math.cos(math.radians(origin[1]))), origin[1]-z/110574)

def distance_segment(x, z, a, b):
    dx, dz = b[0]-a[0], b[1]-a[1]
    f = max(0, min(1, ((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz or 1)))
    return math.hypot(x-a[0]-f*dx,z-a[1]-f*dz)

def sample_roads(campus, centers, spacing=35, radius=100):
    points = {}
    for road in campus["r"]:
        if road.get("tu") or road.get("t") not in TYPES: continue
        path = road.get("displayPath") or road["p"]
        for a,b in zip(path,path[1:]):
            n=max(1,math.ceil(math.dist(a,b)/spacing))
            for i in range(n+1):
                x,z=(a[j]+(b[j]-a[j])*i/n for j in range(2))
                if min(math.hypot(x-c[0],z-c[1]) for c in centers)>radius: continue
                key=(round(x/spacing),round(z/spacing))
                points.setdefault(key,(round(x,2),round(z,2)))
    return sorted(points.values(), key=lambda p:min(math.dist(p,c) for c in centers))

class CollectionError(RuntimeError):
    def __init__(self, status, http_status=None):
        super().__init__(status)
        self.status = status
        self.http_status = http_status

def query(token, lon, lat, mode="nearby"):
    if mode == "bbox":
        dy = 50 / 110574
        dx = 50 / (111320 * math.cos(math.radians(lat)))
        bounds = (lon-dx, lat-dy, lon+dx, lat+dy)
        params = dict(bbox=",".join(f"{v:.7f}" for v in bounds), limit=100, fields=FIELDS)
    else:
        params = dict(lat=lat, lng=lon, radius=50, limit=100, fields=FIELDS)
    req = Request("https://graph.mapillary.com/images?" + urlencode(params))
    req.add_unredirected_header("Authorization", "OAuth " + token)
    try:
        with urlopen(req, timeout=25) as f:
            result = json.load(f)
    except HTTPError as exc:
        status = ("auth_or_permission_error" if exc.code in (401, 403)
                  else "rate_limited" if exc.code == 429 else "api_http_error")
        raise CollectionError(status, exc.code) from None
    except (URLError, TimeoutError):
        raise CollectionError("network_error") from None
    except (ValueError, UnicodeError):
        raise CollectionError("invalid_response") from None
    if not isinstance(result, dict) or "error" in result or not isinstance(result.get("data"), list):
        raise CollectionError("invalid_response")
    if any(not isinstance(row, dict) or not str(row.get("id", "")).isdigit() for row in result["data"]):
        raise CollectionError("invalid_response")
    return result["data"]

def rank(row, building, origin):
    coords=(row.get("computed_geometry") or row.get("geometry") or {}).get("coordinates")
    if not coords or len(coords)!=2: return None
    x,z=xy(*coords,origin)
    ring=building.get("p",[])
    if len(ring)<2: return None
    distance=min(distance_segment(x,z,a,b) for a,b in zip(ring,ring[1:]+ring[:1]))
    if distance>80: return None
    heading=row.get("computed_compass_angle")
    if heading is None: heading=row.get("compass_angle")
    dx,dz=building["c"][0]-x,building["c"][1]-z
    bearing=math.degrees(math.atan2(dx,-dz))%360
    error=abs((bearing-heading+180)%360-180) if isinstance(heading,(int,float)) else None
    pano=row.get("camera_type") in {"spherical","equirectangular"}
    if not pano and error is not None and error>100: return None
    ident=str(row.get("id",""))
    if not ident.isdigit(): return None
    creator=row.get("creator") or {}
    return dict(id=ident,url="https://www.mapillary.com/app/?pKey="+ident,creator=creator.get("username"),
                license="CC BY-SA (verify image terms)",captured_at=row.get("captured_at"),camera_type=row.get("camera_type"),
                sequence=row.get("sequence"),distance_m=round(distance,1),heading_error_deg=round(error,1) if error is not None else None,
                score=round(distance+(0 if pano else error*.45 if error is not None else 30),1),
                position=[round(x,1),round(z,1)])

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--campus",default="campus.json")
    parser.add_argument("--buildings",nargs="+",default=["60","63","103","138","301"])
    parser.add_argument("--all-buildings",action="store_true",help="include every building with a center, not only selected d IDs")
    parser.add_argument("--max-queries",type=int,default=40)
    parser.add_argument("--output",default="mapillary-evidence.json")
    parser.add_argument("--dry-run",action="store_true")
    parser.add_argument("--query-mode", choices=("nearby", "bbox"), default="nearby")
    args=parser.parse_args()
    if not 1<=args.max_queries<=250: parser.error("max-queries must be 1..250")
    campus=json.loads(Path(args.campus).read_text())
    buildings=[b for b in campus["b"] if b.get("c") and (args.all_buildings or str(b.get("d")) in args.buildings)]
    if not buildings: parser.error("no matching building numbers")
    samples=sample_roads(campus,[b["c"] for b in buildings])[:args.max_queries]
    if args.dry_run:
        print(json.dumps(dict(buildings=[b.get("d") for b in buildings],queries=len(samples),samples=[gps(*p,campus["origin"]) for p in samples]),ensure_ascii=False,indent=2));return
    token=os.environ.get("MAPILLARY_TOKEN","").strip()
    status = "pending"
    http_status = None
    rows = {}
    completed = 0
    if not samples:
        status = "no_samples"
    elif not token:
        status = "missing_token"
    elif any(ch.isspace() or ord(ch)<32 or ord(ch)>126 for ch in token):
        status = "invalid_token_format"
    else:
        try:
            for p in samples:
                for row in query(token, *gps(*p,campus["origin"]), mode=args.query_mode):
                    rows[str(row["id"])] = row
                completed += 1
            status = "candidates_collected" if rows else "no_images"
        except CollectionError as exc:
            status, http_status = exc.status, exc.http_status
    # A partial collection is useful for diagnosis but is never a success.
    result=[]
    for b in buildings:
        ranked=sorted((v for row in rows.values() if (v:=rank(row,b,campus["origin"]))),key=lambda v:(v["score"], -(v["captured_at"] if isinstance(v["captured_at"], (int,float)) else 0), v["id"]))
        selected=[];counts={}
        for v in ranked:
            key=v["sequence"] or v["id"]
            if isinstance(key, dict): key=key.get("id") or v["id"]
            if counts.get(key,0)>=3: continue
            selected.append(v);counts[key]=counts.get(key,0)+1
            if len(selected)>=12: break
        result.append(dict(building=b.get("d"),name=b.get("n"),center=b["c"],candidates=selected,review="unreviewed"))
    output=dict(schema=1,provider="Mapillary",query_count=completed,planned_queries=len(samples),unique_images=len(rows),buildings=result,
        status=status,http_status=http_status,query_mode=args.query_mode,
        note="Candidates are geometric estimates, not verified visibility. Review photos and licenses before changing scenery.")
    Path(args.output).write_text(json.dumps(output,ensure_ascii=False,indent=2)+"\n")
    print("Mapillary status:",status,"HTTP:",http_status,"queries:",completed,"/",len(samples),"unique images:",len(rows))
    return 0 if status in ("candidates_collected","no_images") else 1

if __name__=="__main__": raise SystemExit(main())
