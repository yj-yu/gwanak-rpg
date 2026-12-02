#!/usr/bin/env python3
"""Mapillary evidence inventory for campus scenery; never edits game geometry."""
import argparse
import hashlib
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

def select_coverage_samples(points, centers, budget, radius=50):
    """Prefer road samples near as many distinct building centers as possible.
    Input order breaks ties, preserving the existing nearest-building ordering.
    This is a geometric planning proxy, not measured photographic coverage.
    """
    if len(points) <= budget:
        return points[:]
    remaining = [(p, {i for i, c in enumerate(centers) if math.dist(p, c) <= radius})
                 for p in points]
    uncovered = set(range(len(centers)))
    selected = []
    while remaining and len(selected) < budget:
        # Once every reachable center is covered, fill the budget in original order.
        best = max(range(len(remaining)),
                   key=lambda i: len(remaining[i][1] & uncovered))
        point, covered = remaining.pop(best)
        selected.append(point)
        uncovered.difference_update(covered)
    return selected

def query(token, lon, lat):
    params=urlencode(dict(lat=lat,lng=lon,radius=50,limit=100,fields=FIELDS))
    req=Request("https://graph.mapillary.com/images?"+params,headers={"Authorization":"OAuth "+token})
    try:
        with urlopen(req,timeout=25) as f: result=json.load(f)
    except HTTPError as exc:
        raise RuntimeError("Mapillary HTTP "+str(exc.code)) from None
    except (URLError, TimeoutError):
        raise RuntimeError("Mapillary network error") from None
    except (ValueError, UnicodeError):
        raise RuntimeError("Mapillary response is not valid JSON") from None
    # A successful HTTP status alone does not establish that image metadata was returned.
    if not isinstance(result, dict) or "error" in result or not isinstance(result.get("data"), list):
        raise RuntimeError("Mapillary response missing valid data list") from None
    for row in result["data"]:
        ident = str(row.get("id", "")) if isinstance(row, dict) else ""
        if not ident.isascii() or not ident.isdigit() or not int(ident):
            raise RuntimeError("Mapillary response contains invalid image ID") from None
    return result["data"]

def sequence_id(value):
    """Normalize Graph API string/object sequence references; unknown stays unknown."""
    if isinstance(value, dict):
        value = value.get("id")
    return value.strip() if isinstance(value, str) and value.strip() else None

def captured_ms(value):
    # Mapillary timestamps are Unix milliseconds. Unknown dates must not
    # outrank known dates when geometric scores are comparable.
    if type(value) in (int, float) and math.isfinite(value) and value > 0:
        return int(value)
    return None

def select_candidates(candidates):
    # Preserve geometry as the primary criterion; prefer recent imagery
    # within a 5-point geometry-score band, with deterministic tie breaks.
    ordered = sorted(candidates, key=lambda v: (
        math.floor(v["score"] / 5), -(captured_ms(v.get("captured_at")) or 0),
        v["score"], v["id"]))
    selected, counts, seen = [], {}, set()
    for v in ordered:
        if v["id"] in seen:
            continue
        key = ("sequence", sequence_id(v.get("sequence"))) if sequence_id(v.get("sequence")) else ("image", v["id"])
        if counts.get(key, 0) >= 3:
            continue
        selected.append(v)
        seen.add(v["id"])
        counts[key] = counts.get(key, 0) + 1
        if len(selected) >= 12:
            break
    return selected

def finite_number(value):
    return type(value) in (int, float) and math.isfinite(value)


def image_coordinates(row):
    # Optional computed metadata may be missing or invalid; fall back to the
    # original GeoJSON point rather than ranking a malformed position.
    for key in ("computed_geometry", "geometry"):
        geom = row.get(key)
        if not isinstance(geom, dict) or geom.get("type", "Point") != "Point":
            continue
        coords = geom.get("coordinates")
        if (isinstance(coords, (list, tuple)) and len(coords) == 2
                and all(finite_number(v) for v in coords)
                and -180 <= coords[0] <= 180 and -90 <= coords[1] <= 90):
            return coords
    return None


def rank(row, building, origin):
    coords=image_coordinates(row)
    if coords is None: return None
    x,z=xy(*coords,origin)
    ring=building.get("p",[])
    if len(ring)<2: return None
    distance=min(distance_segment(x,z,a,b) for a,b in zip(ring,ring[1:]+ring[:1]))
    if distance>80: return None
    heading=row.get("computed_compass_angle")
    if not finite_number(heading): heading=row.get("compass_angle")
    dx,dz=building["c"][0]-x,building["c"][1]-z
    bearing=math.degrees(math.atan2(dx,-dz))%360
    error=abs((bearing-heading+180)%360-180) if finite_number(heading) else None
    camera_type=row.get("camera_type")
    if not isinstance(camera_type, str): camera_type=None
    pano=camera_type in {"spherical","equirectangular"}
    if not pano and error is not None and error>100: return None
    ident=str(row.get("id",""))
    if not ident.isdigit(): return None
    creator=row.get("creator")
    username=creator.get("username") if isinstance(creator, dict) else None
    if not isinstance(username, str): username=None
    return dict(id=ident,url="https://www.mapillary.com/app/?pKey="+ident,creator=username,
                license="CC BY-SA (verify image terms)",captured_at=captured_ms(row.get("captured_at")),camera_type=camera_type,
                sequence=sequence_id(row.get("sequence")),distance_m=round(distance,1),heading_error_deg=round(error,1) if error is not None else None,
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
    args=parser.parse_args()
    if not 1<=args.max_queries<=250: parser.error("max-queries must be 1..250")
    campus_bytes=Path(args.campus).read_bytes()
    campus_sha256=hashlib.sha256(campus_bytes).hexdigest()
    campus=json.loads(campus_bytes)
    buildings=[b for b in campus["b"] if b.get("c") and (args.all_buildings or str(b.get("d")) in args.buildings)]
    if not buildings: parser.error("no matching building numbers")
    centers=[b["c"] for b in buildings]
    road_samples=sample_roads(campus,centers)
    samples=(select_coverage_samples(road_samples,centers,args.max_queries)
             if args.all_buildings else road_samples[:args.max_queries])
    sample_gps=[gps(*p,campus["origin"]) for p in samples]
    if args.dry_run:
        print(json.dumps(dict(buildings=[b.get("d") for b in buildings],queries=len(samples),samples=sample_gps,campus_sha256=campus_sha256),ensure_ascii=False,indent=2));return
    token=os.environ.get("MAPILLARY_TOKEN","").strip()
    if not token: parser.error("set MAPILLARY_TOKEN in environment (never commit it)")
    if any(ch.isspace() or ord(ch)<32 or ord(ch)>126 for ch in token):
        parser.error("MAPILLARY_TOKEN contains invalid internal whitespace or characters; check GitHub Secret")
    rows={}
    for p in sample_gps:
        for row in query(token,*p):
            if row.get("id"): rows[str(row["id"])]=row
    result=[]
    for b in buildings:
        selected=select_candidates(v for row in rows.values() if (v:=rank(row,b,campus["origin"])))
        result.append(dict(building=b.get("d"),name=b.get("n"),center=b["c"],candidates=selected,review="unreviewed"))
    output=dict(schema=1,provider="Mapillary",query_count=len(samples),unique_images=len(rows),buildings=result,
        campus_sha256=campus_sha256,samples=sample_gps,
        note="Candidates are geometric estimates, not verified visibility. Review photos and licenses before changing scenery.")
    Path(args.output).write_text(json.dumps(output,ensure_ascii=False,indent=2)+"\n")
    print("Wrote evidence for",len(result),"buildings;",len(rows),"unique images.")

if __name__=="__main__": main()
