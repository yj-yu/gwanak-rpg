"""Build the road survey used by the game from the OSM API map extract.
Pass --osm /path/to/map.osm to work offline. Coordinates follow build_campus.py.
"""
import argparse
from collections import defaultdict
import json
import math
from pathlib import Path
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'https://api.openstreetmap.org/api/0.6/map?bbox=126.938,37.445,126.962,37.473'
KX = 111320 * math.cos(math.radians(37.462))
CAR = {'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'living_street', 'unclassified', 'service'}
KEYS = ('lanes', 'oneway', 'footway', 'service', 'bridge', 'surface', 'sidewalk', 'sidewalk:left', 'sidewalk:right', 'width', 'maxspeed', 'area', 'step_count')
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--osm', type=Path)
args = parser.parse_args()
with args.osm.open('rb') if args.osm else urllib.request.urlopen(SOURCE, timeout=60) as stream:
    osm = ET.parse(stream).getroot()
campus = json.loads((ROOT / 'campus.json').read_text())
nodes = {n.get('id'): n for n in osm.findall('node')}


def tags(elem):
    return {t.get('k'): t.get('v') for t in elem.findall('tag')}


def coord(ref):
    n = nodes[ref]
    return (round((float(n.get('lon')) - 126.951) * KX, 1),
            round(-(float(n.get('lat')) - 37.462) * 110574, 1))


by_coords = {(road['t'], tuple(map(tuple, road['p']))): i for i, road in enumerate(campus['r'])}
roads, cars, walks = {}, defaultdict(list), defaultdict(list)
for way in osm.findall('way'):
    t = tags(way)
    highway = t.get('highway')
    if not highway:
        continue
    refs = [v.get('ref') for v in way.findall('nd')]
    i = by_coords.get((highway, tuple(coord(ref) for ref in refs)))
    if i is None:
        continue
    attrs = {k: t[k] for k in KEYS if k in t}
    if attrs:
        roads[i] = {'id': int(way.get('id')), **attrs}
    if campus['r'][i].get('tu'):
        continue
    if highway.removesuffix('_link') in CAR:
        for ref in refs:
            cars[ref].append(i)
    if t.get('footway') == 'crossing' or t.get('cycleway') == 'crossing':
        for k, ref in enumerate(refs):
            walks[ref].append((refs[max(k-1, 0)], refs[min(k+1, len(refs)-1)], t))

crossings, calming = [], []
x0, z0, x1, z1 = campus['bounds']
for ref, node in nodes.items():
    t = tags(node)
    xy = coord(ref)
    if not (x0 <= xy[0] <= x1 and z0 <= xy[1] <= z1):
        continue
    car = cars.get(ref, [])
    rec = {'node': int(ref), 'p': xy, 'roads': car}
    if t.get('traffic_calming') in ('bump', 'hump', 'table') and car:
        calming.append({**rec, 'type': t['traffic_calming']})
    walk = walks.get(ref, [])
    if t.get('highway') != 'crossing' and not (car and walk):
        continue
    if walk:
        before, after, foot = walk[0]
        t = {**foot, **t}
        x, z = coord(before)
        bx, bz = coord(after)
        length = math.hypot(bx-x, bz-z)
        if length:
            rec['dir'] = [round((bx-x)/length, 4), round((bz-z)/length, 4)]
    if t.get('crossing') == 'unmarked' or t.get('crossing:markings') == 'no':
        rec['markings'] = 'none'
    elif t.get('crossing:markings') or t.get('crossing') in ('marked', 'zebra', 'traffic_signals'):
        rec['markings'] = 'marked'
    else:
        rec['markings'] = 'unspecified'
    if t.get('tactile_paving') in ('yes', 'no'):
        rec['tactile'] = t['tactile_paving'] == 'yes'
    if t.get('crossing') == 'traffic_signals' or t.get('crossing:signals') == 'yes':
        rec['signal'] = True
    crossings.append(rec)

if len(roads) < 300 or len(crossings) < 70:
    raise ValueError('Incomplete map extract or road geometry mismatch')
# The same sidewalk and surface tags occur on many OSM ways. Keep one copy of
# each combination and encode consecutive campus indices and OSM IDs as deltas.
tag_sets = []
way_rows = []
last_index = last_id = 0
for index, way in sorted(roads.items()):
    attrs = {key: value for key, value in way.items() if key != 'id'}
    if attrs not in tag_sets:
        tag_sets.append(attrs)
    osm_id = way['id']
    way_rows.extend([index - last_index, osm_id - last_id, tag_sets.index(attrs)])
    last_index, last_id = index, osm_id


# Use the precision already assigned by coord() and the direction calculation.
# Flat records avoid an extra array per tagged way at startup. A direction
# is a unit vector, so (0, 0) unambiguously means it was absent.
crossing_rows = []
last_node = 0
for c in crossings:
    x, z = c['p']
    u, v = c.get('dir', (0, 0))
    flags = {key: c[key] for key in ('tactile', 'signal') if key in c}
    crossing_rows.extend([c['node'] - last_node, round(x*10), round(z*10), c['roads'],
                          c['markings'], round(u*10000), round(v*10000), flags or 0])
    last_node = c['node']


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


script = f"""// © OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright
// Generated by tools/build_roads.py. Road geometry is in campus.json.
(() => {{
  const ways = {{}};
  const tags = {compact(tag_sets)};
  const rows = {compact(way_rows)};
  for (let i = 0, index = 0, osmId = 0; i < rows.length; i += 3) {{
    index += rows[i];
    osmId += rows[i+1];
    ways[index] = {{ id: osmId, ...tags[rows[i+2]] }};
  }}
  const points = {compact(crossing_rows)}, crossings = [];
  for (let i = 0, node = 0; i < points.length;) {{
    node += points[i++];
    const rec = {{node, p:[points[i++]/10, points[i++]/10], roads:points[i++]}};
    const mark = points[i++], u = points[i++], v = points[i++], flags = points[i++];
    if (u || v) rec.dir = [u/10000, v/10000];
    rec.markings = mark;
    if (flags) Object.assign(rec, flags);
    crossings.push(rec);
  }}
  window.CampusRoadSurvey = {{
    source: {compact(SOURCE)},
    ways,
    crossings,
    calming: {compact(calming)}
  }};
}})();
"""
(ROOT / 'road-survey.js').write_text(script)
print(f'{len(roads)} tagged ways, {len(crossings)} crossings and {len(calming)} traffic calming locations')
