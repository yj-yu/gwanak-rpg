#!/usr/bin/env python3
"""Create a development-only photo review queue from a verified Yeongeon inventory.

Usage (after extracting the current Mapillary Actions artifact):
  python tools/yeongeon_review_queue.py campus-yeongeon.json /tmp/dry-run.json /tmp/fresh.json /tmp/review-queue.json

No network, images, credentials, or runtime assets are read/written here.
A candidate is NOT a visual observation, and the queue is NOT a facade specification.
"""
import argparse
import hashlib
import json
from pathlib import Path

from mapillary_report import summarize, validate_inventory


def build_queue(campus_bytes, dry, inventory):
    campus = json.loads(campus_bytes)
    digest = hashlib.sha256(campus_bytes).hexdigest()
    validate_inventory(campus, dry, inventory, "yeongeon", digest)
    summarize(inventory, "yeongeon")  # candidate IDs, duplicate and sequence caps
    buildings = inventory["buildings"]
    # Match the inventory's filtered map rows; retain the actual map index.
    map_indices = [i for i, b in enumerate(campus["b"]) if b.get("c")]
    def is_priority(b):
        name = b.get("name") or ""
        return bool(b.get("building")) or any(term in name for term in
            ("의과대학", "간호대학", "치의학", "서울대병원", "서울대학교병원",
             "의학도서관", "대한의원", "홍화문"))
    order = sorted(range(len(buildings)), key=lambda i: (not is_priority(buildings[i]), i))
    by_image = {}
    missing = []
    covered = 0
    for i in order:
        b = buildings[i]
        target = {"map_index": map_indices[i], "building": b.get("building"),
                  "name": b.get("name"), "center": b["center"]}
        if not b["candidates"]:
            missing.append(target)
            continue
        covered += 1
        for rank, c in enumerate(b["candidates"], 1):
            ident = c["id"]
            if ident not in by_image:
                by_image[ident] = {
                    "image_id": ident,
                    "source_url": "https://www.mapillary.com/app/?pKey=" + ident,
                    "captured_at": c.get("captured_at"),
                    "camera_type": c.get("camera_type"),
                    "status": "unreviewed",
                    "targets": [],
                }
            by_image[ident]["targets"].append({
                **target, "candidate_rank": rank,
                "distance_m": c.get("distance_m"),
                "heading_error_deg": c.get("heading_error_deg"),
            })
    # One image may show several buildings. Open it once, then explicitly
    # assess visibility of each target before recording any observed features.
    # Put the best-ranked candidates of campus and named medical buildings first.
    def priority(row):
        official = [t["candidate_rank"] for t in row["targets"] if is_priority(t)]
        return (not bool(official), min(official or [t["candidate_rank"] for t in row["targets"]]),
                row["image_id"])
    return {
        "schema": 1, "region": "yeongeon", "campus_sha256": digest,
        "inventory_queries": inventory["query_count"],
        "inventory_unique_images": inventory["unique_images"],
        "buildings_with_candidates": covered,
        "buildings_total": len(buildings),
        "photo_review": "not_performed",
        "review_tasks": sorted(by_image.values(), key=priority),
        "buildings_without_candidates": missing,
        "review_rule": "Open source image and verify license, date and target visibility. Record only actually observed exterior features with image ID; mark uncertainty. Never store faces, plates or patient data. No images or runtime assets are generated.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("campus", "dry", "inventory", "output"):
        parser.add_argument(name, type=Path)
    args = parser.parse_args()
    queue = build_queue(args.campus.read_bytes(), json.loads(args.dry.read_bytes()),
                        json.loads(args.inventory.read_bytes()))
    args.output.write_text(json.dumps(queue, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Unreviewed unique photo tasks:", len(queue["review_tasks"]),
          "; buildings without candidates:", len(queue["buildings_without_candidates"]))


if __name__ == "__main__":
    main()
