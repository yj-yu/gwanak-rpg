// Compare the game and field maps to the independently numbered OSM survey.
const assert = require('node:assert/strict');
const campus = require('../campus.json');
const field = require('../field-map.json');
const fs = require('node:fs');
const path = require('node:path');
const survey = JSON.parse(fs.readFileSync(path.join(__dirname, '../project/data/osm/buildings.geojson')));

for (const number of ['30', '30-2', '80', '80-1', '109', '111']) {
  const matches = campus.b.filter(b => b.d === number || b.al?.includes(number));
  assert.equal(matches.length, 1, 'unique game destination ' + number);
  const [b] = matches;
  assert.equal(b.d, number, 'separate entrance ' + number);
  const [marker] = field.b.filter(b => b.d === number);
  assert.deepEqual(marker?.c, b.c.map(Math.round), 'field map location ' + number);

  const feature = survey.features.find(f => f.properties.snu_no === number);
  const geom = feature.geometry;
  const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  const [lon, lat] = campus.origin;
  const project = ([x, y]) => [Math.round((x - lon) * field.k[0] * 10) / 10,
                                Math.round((lat - y) * field.k[1] * 10) / 10];
  const matchesOutline = polygons.some(([outer]) => {
    const vertices = new Set(outer.map(p => project(p).join(',')));
    return vertices.size === b.p.length && b.p.every(p => vertices.has(p.join(',')));
  });
  assert.ok(matchesOutline, 'survey footprint ' + number);
}
assert.equal(field.spots.find(s => s.id === 'jahaf').dong, '109');
console.log('Game entrances and field markers agree with the six surveyed footprints.');
