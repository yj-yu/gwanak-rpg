#!/usr/bin/env python3
"""Development-only OSM geometry and Mapillary candidate inventory for Yeongeon."""
import argparse
import json
import math
import os
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError
from datetime import datetime, timezone
from mapillary_evidence import TYPES, FIELDS, xy, gps, sample_roads, rank

# Pilot search extent, not a survey of the campus boundary.
BBOX = (126.994, 37.575, 127.008, 37.585)
ORIGIN = [127.001, 37.58]
LIMIT = 200
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

def get_json(req, provider):
    try:
        with build_opener(NoRedirect()).open(req, timeout=90) as response:
            result = json.load(response)
    except HTTPError as exc:
        raise RuntimeError(f"{provider} HTTP {exc.code}") from None
    except (URLError, OSError, ValueError):
        raise RuntimeError(f"{provider} request failed") from None
    if not isinstance(result, dict):
        raise RuntimeError(f"{provider} invalid response")
    return result

def osm_request():
    w,s,e,n = BBOX
    extent = f"{s},{w},{n},{e}"
    query = f'[out:json][timeout:60];(way["building"]({extent});way["highway"]({extent}););out geom;'
    return Request("https://overpass-api.de/api/interpreter",
                   data=urlencode({"data": query}).encode(),
                   headers={"User-Agent": "SNU-Online-Yeongeon-pilot/1.0 (github.com/yj-yu/gwanak-rpg)"})

def geometry(raw):
    roads, buildings = [], []
    if raw.get("remark") or not isinstance(raw.get("elements"), list):
        raise RuntimeError("OSM response incomplete")
    for el in raw["elements"]:
        if el.get("type") != "way":
            continue
        tags = el.get("tags", {})
        points = [[round(v, 2) for v in xy(p["lon"], p["lat"], ORIGIN)]
                  for p in el.get("geometry", [])]
        if tags.get("highway") in TYPES and len(points) >= 2:
            roads.append(dict(id=el["id"], t=tags["highway"], p=points,
                              tu=tags.get("tunnel") not in (None, "no")))
        if tags.get("building") not in (None, "no") and len(points) >= 4 and points[0] == points[-1]:
            ring = points[:-1]
            center = [round(sum(p[i] for p in ring)/len(ring), 2) for i in range(2)]
            buildings.append(dict(d=f'osm-way-{el["id"]}', n=tags.get("name") or tags.get("name:ko") or "",
                                  c=center, p=ring, osm_id=el["id"]))
    return dict(schema=1, region="yeongeon", source="OpenStreetMap contributors",
                license="ODbL", source_url="https://www.openstreetmap.org/copyright",
                bbox=BBOX, origin=ORIGIN, r=roads, b=buildings)

def bbox_params(lon, lat, radius=50):
    dx=radius/(111320*math.cos(math.radians(lat)))
    dy=radius/110574
    return dict(bbox=",".join(f"{v:.7f}" for v in (lon-dx,lat-dy,lon+dx,lat+dy)),
                limit=LIMIT, fields=FIELDS)

def mapillary_request(token, lon, lat):
    return Request("https://graph.mapillary.com/images?"+urlencode(bbox_params(lon,lat)),
                   headers={"Authorization":"OAuth "+token})

def token_from_env():
    token=os.environ.get("MAPILLARY_TOKEN","").strip()
    if not token or any(ch.isspace() or not 32 < ord(ch) <= 126 for ch in token):
        raise RuntimeError("MAPILLARY_TOKEN missing or invalid; check Actions Secret")
    return token

def sequence_key(candidate):
    s=candidate.get("sequence")
    if isinstance(s,dict):
        s=s.get("id")
    return str(s or candidate["id"])

def select_candidates(rows, building, origin):
    vals=[]
    for row in rows:
        v=rank(row, building, origin)
        if v is not None:
            v["sequence"]=sequence_key(v)
            vals.append(v)
    vals.sort(key=lambda v:(v["score"], -(v["captured_at"] if isinstance(v["captured_at"],(int,float)) else 0),v["id"]))
    selected, counts=[],{}
    for v in vals:
        key=v["sequence"]
        if counts.get(key,0)>=3:
            continue
        selected.append(v)
        counts[key]=counts.get(key,0)+1
        if len(selected)==12:
            break
    return selected

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--osm", type=Path, required=True, help="local OSM Overpass JSON input or output")
    p.add_argument("--fetch-osm", action="store_true")
    p.add_argument("--geometry", type=Path, required=True)
    p.add_argument("--evidence", type=Path)
    p.add_argument("--max-queries", type=int, default=30)
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("--geometry-only", action="store_true", help="Export public OSM geometry without named-building or token requirements")
    args=p.parse_args()
    if not 1<=args.max_queries<=60: p.error("max-queries must be 1..60")
    if args.fetch_osm:
        raw=get_json(osm_request(),"OSM")
        args.osm.write_text(json.dumps(raw,ensure_ascii=False))
    else:
        raw=json.loads(args.osm.read_text())
    campus=geometry(raw)
    if not campus["r"] or not campus["b"]: p.error("no OSM roads or buildings")
    args.geometry.write_text(json.dumps(campus,ensure_ascii=False)+"\n")
    if args.geometry_only:
        print(f"OSM ways: {len(campus['b'])} buildings, {len(campus['r'])} roads; no Mapillary request")
        return
    # Sample near named OSM buildings only; do not infer an official building number from a name.
    named=[b for b in campus["b"] if b["n"] and any(k in b["n"].lower() for k in
           ("서울대","서울대학교","의과","의학","간호","치의","대학병원","snu","medical","dentistry","nursing"))]
    if not named:
        p.error("no matching named OSM building ways; inspect raw data and mapping")
    samples=sample_roads(campus,[b["c"] for b in named])[:args.max_queries]
    if not samples: p.error("no eligible road samples")
    print(f"OSM ways: {len(campus['b'])} buildings, {len(campus['r'])} roads; {len(samples)} query samples")
    if args.dry_run: return
    if not args.evidence: p.error("--evidence required unless --dry-run")
    token=token_from_env()
    rows={}; capped=0
    for sample in samples:
        result=get_json(mapillary_request(token,*gps(*sample,ORIGIN)),"Mapillary")
        data=result.get("data")
        if not isinstance(data,list): raise RuntimeError("Mapillary response missing data")
        if len(data)>=LIMIT: capped+=1
        for row in data:
            if isinstance(row,dict) and str(row.get("id","")).isdigit():
                rows[str(row["id"])]=row
    out=dict(schema=1,region="yeongeon",provider="Mapillary",generated_at=datetime.now(timezone.utc).isoformat(),
             query_count=len(samples),capped_query_count=capped,unique_images=len(rows),
             image_review="not_performed",buildings=[dict(osm_id=b["osm_id"],name=b["n"],
                 candidates=select_candidates(rows.values(),b,ORIGIN),review="unreviewed") for b in named])
    args.evidence.write_text(json.dumps(out,ensure_ascii=False,indent=2)+"\n")
    print(f"Mapillary: {len(rows)} unique metadata candidates; image review not performed")
if __name__=="__main__":
    try: main()
    except RuntimeError as exc: raise SystemExit(str(exc)) from None
