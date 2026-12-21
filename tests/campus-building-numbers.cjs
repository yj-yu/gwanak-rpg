// Compare the game and field maps to the independently numbered OSM survey.
const assert = require('node:assert/strict');
const campus = require('../campus.json');
const field = require('../field-map.json');
const fs = require('node:fs');
const path = require('node:path');
const survey = JSON.parse(fs.readFileSync(path.join(__dirname, '../project/data/osm/buildings.geojson')));

// A facility's floor or directions do not identify the entire building.
for (const b of campus.b) {
  assert.doesNotMatch(b.en || '', /(?:next to the entrance|\bbulding\b|\bBLD\s*[.,]#)/i, b.d);
}
for (const [id, expected] of Object.entries({
  '45': 'Center for Astronomy and Space Science',
  '46': 'SNU Astronomical Observatory',
  '48-1': 'Seoul Radio Astronomical Observatory',
  '63': 'Student Center',
  '105': 'Institute of Molecular Biology and Genetics',
  '943': 'SK Telecom R&D Center',
  '946': 'BK International House',
})) assert.equal(campus.b.find(b => b.d === id)?.en, expected, id);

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
// The pocket map keeps whole metres. Preserve the building IDs and the
// same polylines at the road endpoints even where the line is simplified.
const wholeMetres=p=>p.map(n=>Math.round(n)+0); // JSON stores -0 as 0.
assert.equal(field.b.length,campus.b.length);
for(const [i,b] of campus.b.entries()){
  assert.equal(field.b[i].d||null,b.d||null);
  assert.deepEqual(field.b[i].c,wholeMetres(b.c));
}
assert.equal(field.r.length,campus.r.length);
for(const [i,r] of campus.r.entries()){
  for(const j of [0,-1])assert.deepEqual(field.r[i].p.at(j),wholeMetres(r.p.at(j)));
}
assert.equal(field.spots.find(s=>s.id==="pungsan").dong,"100");
assert.equal(field.spots.find(s => s.id === 'jahaf').dong, '109');
console.log('Game entrances and field markers agree with the six surveyed footprints.');
