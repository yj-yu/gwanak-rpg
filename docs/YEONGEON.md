# Yeongeon campus region

Yeongeon is a separate, lazy-loaded world region. It does not expand the Gwanak terrain texture, road graph, NPC simulation or initial download.

## Reference method

The region follows the UW RPG production pattern:
- OpenStreetMap footprints and roads are imported as source geometry.
- Open-Meteo elevation samples provide a coarse terrain height field.
- Large/recognizable buildings receive their own procedural 3D façade treatment; ordinary buildings use shared materials and geometry generation.
- The world is loaded only when the player interacts with the Yeongeon shuttle kiosk at the Gwanak main-gate stop.
- The return kiosk unloads the region meshes and building records to release GPU memory.

## Sources

- SNU Medicine official campus map: https://medicine.snu.ac.kr/fnt/contactMap.do
- SNU Medicine official building list and map labels: https://medicine.snu.ac.kr/en/bbm/bbs/selectBoardArticleView.do?lang=en&nttId=629
- SNU Yeongeon campus and access information: https://snu.ac.kr/about/multicampus/yongon
- SNU Hospital campus guide: https://www.snuh.org/content/E003002001.do
- SNU Hospital building map: https://www.snuh.org/e-map.pdf
- VisitKorea description of the former Daehan Hospital: https://english.visitkorea.or.kr/svc/whereToGo/locIntrdn/rgnContentsView.do?vcontsId=81366
- Former Daehan Hospital / Seoul Daehan Hospital heritage description: https://encykorea.aks.ac.kr/Article/E0005688
- OpenStreetMap data and ODbL attribution: https://www.openstreetmap.org/copyright
- Open-Meteo elevation API: https://open-meteo.com/en/docs/elevation-api
- Mapillary developer API: https://www.mapillary.com/developer/api-documentation/
- Mapillary CC BY-SA guidance: https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data

## Data build

Run locally:
```sh
python -m py_compile tools/import_yeongeon.py tools/mapillary_evidence.py
python tools/import_yeongeon.py --output campus-yeongeon.json
python tools/mapillary_evidence.py --campus campus-yeongeon.json --all-buildings --query-mode bbox --dry-run --max-queries 80
python tools/mapillary_evidence.py --campus campus-yeongeon.json --all-buildings --query-mode bbox --max-queries 80 --output /tmp/yeongeon-mapillary.json
```

GitHub Actions workflow: `.github/workflows/yeongeon.yml`. It supports manual dispatch and a weekly refresh. It imports the OSM/elevation data, runs schema checks, builds the Daehan clock tower with `tools/blender/yeongeon_landmarks.py`, and publishes the generated map and GLB. The workflow publishes generated data only after schema checks. Mapillary is collected separately by `.github/workflows/mapillary.yml`, in a region matrix, using only the repository Actions secret `MAPILLARY_TOKEN`. Metadata is an Actions artifact, not a game asset or committed generated map. See [MAPILLARY.md](MAPILLARY.md) for statuses and manual dispatch. Tokens are never written to the generated JSON or printed in logs.

## Building detail

The official SNU Medicine map identifies campus buildings 1, 1-1, 2, 4–9, 12–18, 20–23, 25–26, 32–35 and the hospital buildings A–T. The importer matches names/refs where OSM tags support them; untagged buildings remain identifiable by their OSM way IDs and are not assigned invented official names.

The runtime generates:
- Footprint-based extruded building shells with roof surfaces.
- Floor-by-floor window bays, glazing, mullions, frames, concrete/stone bands and vertical piers.
- Entrance canopies and rooftop mechanical units for named institutional buildings.
- A Blender-built, lazy-loaded GLB clock tower for the former Daehan Hospital (D), based on the historic two-storey brick building and Neo-Baroque clock tower; a procedural fallback remains if the GLB is unavailable.
- OSM street and footway surfaces, green areas, mapped trees and an elevation-sampled terrain mesh.

## Accuracy and performance notes

OSM building footprints and tags are source data, not a guarantee of survey accuracy. Height/floor defaults are estimates when OSM does not provide values. The official map is used for names and site context; detailed dimensions, materials and untagged building identities must be checked against Mapillary imagery or additional official plans before claiming survey-grade accuracy.

Only the region's terrain, buildings, streets and mapped tree instances are constructed on first entry. The Daehan clock-tower GLB is marked `lazy` in `models/manifest.json` and is not downloaded during Gwanak startup. The existing Gwanak map, save format, vehicle simulation and NPC population remain unchanged. On return to Gwanak, Yeongeon meshes and temporary building records are disposed.
