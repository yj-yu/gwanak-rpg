#!/usr/bin/env python3
"""Validate per-campus dry runs and summarize fresh metadata, not photo reviews."""
import json
import math
import sys
from pathlib import Path

def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))

def validate(campus, dry, region):
    origin = campus["origin"]
    if len(origin) != 2 or not all(math.isfinite(x) for x in origin):
        raise ValueError("Invalid campus origin")
    if not (-180 <= origin[0] <= 180 and -90 <= origin[1] <= 90):
        raise ValueError("Invalid longitude/latitude")
    if region == "yeongeon" and campus.get("campus") != region:
        raise ValueError("Wrong region: expected Yeongeon map")
    if region == "gwanak" and campus.get("campus") == "yeongeon":
        raise ValueError("Wrong region: expected Gwanak map")
    if not campus["b"] or not campus["r"]:
        raise ValueError("Missing buildings or roads")
    samples = dry["samples"]
    if not 0 < dry["queries"] == len(samples):
        raise ValueError("No road samples or inconsistent count")
    for lon, lat in samples:
        if not (math.isfinite(lon) and math.isfinite(lat)
                and abs(lon-origin[0]) < .2 and abs(lat-origin[1]) < .2):
            raise ValueError("Sample outside campus coordinate frame")
    return len(samples)

def summarize(data, region):
    queries, images = data["query_count"], data["unique_images"]
    if data.get("provider") != "Mapillary" or type(queries) is not int or type(images) is not int or queries <= 0 or images < 0:
        raise ValueError("Invalid fresh inventory")
    buildings = data["buildings"]
    covered = sum(bool(b["candidates"]) for b in buildings)
    ids = {c["id"] for b in buildings for c in b["candidates"]}
    if len(ids) > images:
        raise ValueError("Candidate IDs exceed returned image count")
    status = "metadata collected" if images else "API responded; no images returned (coverage unknown)"
    lines = [f"# {region}: {status}", f"Queries: {queries}; unique image IDs: {images}",
             f"Buildings with candidates: {covered}/{len(buildings)}",
             "Photo viewing / facade review: not performed by this workflow.",
             "| Building | Candidates | Review |", "|---|---:|---|"]
    for b in buildings:
        # Keep unnumbered neighborhood buildings distinguishable by center.
        label = str(b.get("building") or b.get("name") or b.get("center")).replace("|", "/").replace("\\n", " ")
        lines.append(f"| {label} | {len(b['candidates'])} | Unreviewed |")
    return "\n".join(lines)

def main():
    mode = sys.argv[1]
    if mode == "validate":
        print("Validated road samples:", validate(load(sys.argv[2]), load(sys.argv[3]), sys.argv[4]))
    elif mode == "report":
        print(summarize(load(sys.argv[2]), sys.argv[3]))
    else:
        raise SystemExit("Unknown report mode")

if __name__ == "__main__":
    main()
