import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const World = require('../js/world.js');

// Noms de rues
assert.equal(World.streetLabel({ name: 'Rue des Touyas', ref: 'D817' }), 'Rue des Touyas');
assert.equal(World.streetLabel({ name: '', ref: 'A64' }), 'A64');
assert.equal(World.streetLabel(null), '');
assert.equal(World.truncateLabel('Avenue du Président Kennedy', 12), 'Avenue du P…');

// Anti-collision des panneaux : le plus proche gagne, plafond respecté
const signs = World.selectStreetSigns([
  { x: 100, y: 100, labels: ['Rue A'], distance: 50, node: 1 },
  { x: 104, y: 102, labels: ['Rue B'], distance: 60, node: 2 },
  { x: 500, y: 100, labels: ['Rue C', 'Rue D'], distance: 80, node: 3 }
], { maxSigns: 6 });
assert.equal(signs.length, 2);
assert.equal(signs[0].labels[0], 'Rue A');

// Sens de circulation par pays
assert.equal(World.drivingSideForCountry('FR'), 'right');
assert.equal(World.drivingSideForCountry('GB'), 'left');
assert.equal(World.drivingSideForCountry('jp'), 'left');
assert.equal(World.drivingSideForCountry('AU'), 'left');
assert.equal(World.drivingSideForCountry(''), 'right');
assert.equal(World.trafficOffsetSign('FR'), 1);
assert.equal(World.trafficOffsetSign('IE'), -1);

// Sens uniques OSM
assert.equal(World.parseOneway({ oneway: 'yes' }), 1);
assert.equal(World.parseOneway({ oneway: '-1' }), -1);
assert.equal(World.parseOneway({ oneway: 'reverse' }), -1);
assert.equal(World.parseOneway({ oneway: 'no', highway: 'motorway' }), 0);
assert.equal(World.parseOneway({ junction: 'roundabout' }), 1);
assert.equal(World.parseOneway({ highway: 'motorway' }), 1);
assert.equal(World.parseOneway({ highway: 'residential' }), 0);
assert.deepEqual(World.allowedDirections({ a: 1, b: 2, oneway: 1 }), [[1, 2]]);
assert.deepEqual(World.allowedDirections({ a: 1, b: 2, oneway: -1 }), [[2, 1]]);
assert.deepEqual(World.allowedDirections({ a: 1, b: 2, oneway: 0 }), [[1, 2], [2, 1]]);

// Tuiles : ancrage, voisinage, anticipation dans la direction
assert.deepEqual(World.tileForPoint({ x: 0, y: 0 }), { tx: 0, ty: 0 });
assert.deepEqual(World.tileForPoint({ x: -1, y: 1500 }), { tx: -1, ty: 1 });
const wanted = World.desiredTiles({ x: 500, y: 500 }, 0, 40); // plein est, rapide
const keys = new Set(wanted.map(t => t.key));
assert.ok(keys.has('0,0'), 'tuile du joueur demandée');
assert.ok(keys.has('1,0'), 'tuile devant (est) demandée');
assert.ok(wanted[0].priority >= wanted[wanted.length - 1].priority, 'tri par priorité');

// Emprise géographique cohérente avec la projection du moteur
const origin = { lat: 43.33028, lon: -0.32726, cos: Math.cos(43.33028 * Math.PI / 180) };
const [south, west, north, east] = World.tileGeoBounds(origin, 0, 0);
assert.ok(south < origin.lat && origin.lat <= north + 1e-9);
assert.ok(west <= origin.lon && origin.lon < east);
assert.ok(Math.abs((north - south) - 1000 / 111320) < 1e-9);

// Tuiles intersectant une emprise + éviction lointaine uniquement
assert.deepEqual(World.tilesIntersecting({ minX: -10, minY: -10, maxX: 10, maxY: 10 }).sort(),
  ['-1,-1', '-1,0', '0,-1', '0,0']);
const evict = World.evictionCandidates(['0,0', '5,0', '-6,2'], { x: 500, y: 500 }, 3400);
assert.deepEqual(evict.map(t => t.key), ['-6,2', '5,0']);

console.log('OK world helpers: street labels, driving side, oneway, tiles');
