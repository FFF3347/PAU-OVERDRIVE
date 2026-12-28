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

// Zone en kilomètres : même taille à Pau, à l'équateur et près des pôles
for (const lat of [0, 43.33, 70, -33.86]) {
  const size = World.boundsSizeKm(World.boundsAroundKm(lat, 10, 3, 3));
  assert.ok(Math.abs(size.widthKm - 3) < .05, 'largeur 3 km à lat ' + lat);
  assert.ok(Math.abs(size.heightKm - 3) < .05, 'hauteur 3 km à lat ' + lat);
}

// Antiméridien : emprise déroulée, découpage Overpass normalisé
const fiji = World.boundsAroundKm(-17.77, 179.99, 6, 6);
assert.ok(World.crossesAntimeridian(fiji));
const boxes = World.splitBoundsForOverpass(fiji);
assert.equal(boxes.length, 2);
for (const b of boxes) assert.ok(b[1] >= -180 && b[3] <= 180 && b[1] < b[3]);
assert.equal(World.splitBoundsForOverpass(World.boundsAroundKm(43.33, -.327, 3)).length, 1);
assert.ok(Math.abs(World.lonDelta(-179.99, 179.99) - .02) < 1e-9);
assert.equal(World.normalizeLon(190), -170);

// Résultats Nominatim, récents et favoris
const london = World.parsePlaceResult({ lat: '51.5034', lon: '-0.1276', display_name: '10 Downing Street, London, SW1A 2AA, United Kingdom', type: 'house', address: { postcode: 'SW1A 2AA', city: 'London', country: 'United Kingdom', country_code: 'gb' } });
assert.equal(london.countryCode, 'GB');
assert.equal(london.detail, 'SW1A 2AA · London · United Kingdom');
assert.equal(World.parsePlaceResult({ lat: 'x', lon: '0' }), null);
let recents = World.upsertRecentPlace([], london);
recents = World.upsertRecentPlace(recents, { ...london, label: 'autre libellé' });
assert.equal(recents.length, 1, 'pas de doublon récent');
let favorites = World.toggleFavoritePlace([], london);
assert.equal(favorites.length, 1);
favorites = World.toggleFavoritePlace(favorites, london);
assert.equal(favorites.length, 0);

// Fuseau approximatif par longitude (convention Etc/GMT inversée)
assert.equal(World.approxTimezoneForLon(-0.327), 'Etc/GMT');
assert.equal(World.approxTimezoneForLon(139.7), 'Etc/GMT-9'); // Tokyo
assert.equal(World.approxTimezoneForLon(-74), 'Etc/GMT+5');   // New York

// Cache tuiles : clé stable, élagage TTL + plafonds
assert.equal(World.tileCacheKey([43.3, -0.33, 43.31, -0.32]), 'tile3:43.30000,-0.33000,43.31000,-0.32000');
const now = 100 * 24 * 3600 * 1000;
const prune = World.pruneTileEntries([
  { key: 'fresh', cachedAt: now - 1000, bytes: 100 },
  { key: 'expired', cachedAt: now - 15 * 24 * 3600 * 1000, bytes: 100 },
  { key: 'old', cachedAt: now - 5000, bytes: 100 }
], { now, maxEntries: 2 });
assert.deepEqual(prune.sort(), ['expired', 'old'].filter(k => prune.includes(k)).sort());
assert.ok(prune.includes('expired'));
const pruneBytes = World.pruneTileEntries([
  { key: 'a', cachedAt: now, bytes: 30 }, { key: 'b', cachedAt: now - 1, bytes: 30 }
], { now, maxBytes: 40 });
assert.deepEqual(pruneBytes, ['b']);


// Bâtiments réalistes : hash stable, style depuis tags, soleil, toiture, LOD
assert.equal(World.stableHash('10,20;30,40'), World.stableHash('10,20;30,40'));
assert.notEqual(World.stableHash('a'), World.stableHash('b'));
assert.ok(World.hash01('x') >= 0 && World.hash01('x') < 1);
const house = World.buildingStyle({ building: 'house', 'building:levels': '2', 'roof:shape': 'gabled', 'roof:material': 'tiles', 'building:colour': '#e8dcc0' }, 'key1');
assert.equal(house.roofShape, 'gabled');
assert.equal(house.roofMaterial, 'tiles');
assert.equal(house.facadeColor, '#e8dcc0');
assert.equal(house.levels, 2);
assert.equal(house.groundUse, 'house');
assert.deepEqual(World.buildingStyle({ building: 'house' }, 'same'), World.buildingStyle({ building: 'house' }, 'same'));
const shop = World.buildingStyle({ building: 'retail', shop: 'bakery' }, 'key2');
assert.equal(shop.groundUse, 'shop');
assert.equal(shop.roofShape, 'flat');
const tower = World.buildingStyle({ building: 'office', 'building:levels': '18', 'building:material': 'glass' }, 'key3');
assert.equal(tower.facadeMaterial, 'glass');
assert.equal(World.parseCssColor('red'), '#a8442f');
assert.equal(World.parseCssColor('#abc'), '#aabbcc');
assert.equal(World.parseCssColor('not-a-color'), null);
assert.equal(World.shadeHex('#808080', .5), '#404040');
const noon = World.sunVector(12, 43), midnight = World.sunVector(0, 43), morning = World.sunVector(8, 43);
assert.ok(noon.isDay && noon.z > morning.z && morning.z > 0);
assert.ok(!midnight.isDay);
assert.ok(World.faceShade(0, 1, noon) > World.faceShade(0, -1, noon)); // façade sud plus claire à midi (nord)
const rect = [{ x: 0, y: 0 }, { x: 16, y: 0 }, { x: 16, y: 10 }, { x: 0, y: 10 }];
const gable = World.roofPlan(rect, 'gabled');
assert.equal(gable.kind, 'gabled');
assert.ok(Math.abs(gable.ridge[0].y - 5) < .01 && gable.ridge[1].x > gable.ridge[0].x);
const hip = World.roofPlan(rect, 'hipped');
assert.ok(hip.ridge[1].x - hip.ridge[0].x < gable.ridge[1].x - gable.ridge[0].x);
assert.equal(World.roofPlan(rect, 'flat').kind, 'flat');
assert.equal(World.roofPlan([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 3 }, { x: 0, y: 3 }], 'gabled').kind, 'gabled'); // petit abri : pente quand même
// Toit en pente par défaut en France, même sans type ni roof:shape
// (cas dominant à Pau : building=yes issu du cadastre).
const pauCtx = { countryCode: 'FR', latitude: 43.33, longitude: -.327, area: 110, aspect: 1.5, height: 7 };
const unknownFr = World.buildingStyle({ building: 'yes' }, 'pau1', pauCtx);
assert.ok(unknownFr.roofShape === 'gabled' || unknownFr.roofShape === 'hipped');
assert.equal(unknownFr.roofMaterial, 'tiles'); // Sud-Ouest : tuiles terre cuite
assert.equal(unknownFr.provenance.roofShape, 'generated');
const squareFr = World.buildingStyle({ building: 'yes' }, 'pau2', { ...pauCtx, aspect: 1.05 });
assert.ok(squareFr.roofShape === 'gabled' || squareFr.roofShape === 'hipped');
const explicitFlat = World.buildingStyle({ building: 'house', 'roof:shape': 'flat' }, 'pau3', pauCtx);
assert.equal(explicitFlat.roofShape, 'flat'); // tag explicite respecté
assert.equal(explicitFlat.provenance.roofShape, 'mapped');
const frTower = World.buildingStyle({ building: 'apartments', 'building:levels': '14' }, 'pau4', { ...pauCtx, area: 600, height: 42 });
assert.equal(frTower.roofShape, 'flat'); // pas de pente absurde sur une tour
const hangar = World.buildingStyle({ building: 'warehouse' }, 'pau5', { ...pauCtx, area: 1800, height: 8 });
assert.equal(hangar.roofShape, 'flat');
const bigRetail = World.buildingStyle({ building: 'retail' }, 'pau6', { ...pauCtx, area: 2500, height: 6 });
assert.equal(bigRetail.roofShape, 'flat');
const parisFlat = World.buildingStyle({ building: 'apartments', 'building:levels': '6' }, 'paris1', { countryCode: 'FR', latitude: 48.86, longitude: 2.35, area: 420, aspect: 1.8, height: 19 });
assert.ok(parisFlat.roofShape !== 'flat');
assert.equal(parisFlat.roofMaterial, 'metal'); // zinc parisien
const brittany = World.buildingStyle({ building: 'house' }, 'bzh1', { countryCode: 'FR', latitude: 48.4, longitude: -4.5, area: 90, aspect: 1.6, height: 6 });
assert.ok(brittany.roofMaterial === 'slate' || brittany.roofMaterial === 'tiles' || brittany.roofMaterial === 'metal');
// Empreintes en L et en T : faîtage accepté.
const lShape = [{ x: 0, y: 0 }, { x: 14, y: 0 }, { x: 14, y: 6 }, { x: 7, y: 6 }, { x: 7, y: 12 }, { x: 0, y: 12 }];
assert.equal(World.roofPlan(lShape, 'gabled').kind, 'gabled');
const tShape = [{ x: 0, y: 0 }, { x: 16, y: 0 }, { x: 16, y: 6 }, { x: 11, y: 6 }, { x: 11, y: 12 }, { x: 5, y: 12 }, { x: 5, y: 6 }, { x: 0, y: 6 }];
assert.equal(World.roofPlan(tShape, 'hipped').kind, 'hipped');
// Maison quasi-carrée : faîtage aligné sur les murs, pas en diagonale.
const squarePlan = World.roofPlan([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 9 }, { x: 0, y: 9 }], 'hipped');
assert.ok(Math.abs(squarePlan.axis.y) < .01 && Math.abs(squarePlan.center.y - 4.5) < .01);
assert.equal(house.provenance.roofShape, 'mapped');
assert.equal(house.provenance.facadeColor, 'mapped');
assert.equal(World.buildingStyle({ building: 'house' }, 'k').provenance.roofShape, 'generated');
assert.equal(World.buildingLOD(100), 2);
assert.equal(World.buildingLOD(500), 1);
assert.equal(World.buildingLOD(2000), 0);

// Maillage de toiture : couverture exacte, aucun pan croisé, cas capture iPhone.
const roofCases = {
  rect, square: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 9 }, { x: 0, y: 9 }],
  long: [{ x: 0, y: 0 }, { x: 30, y: 0 }, { x: 30, y: 6 }, { x: 0, y: 6 }],
  lShape, tShape,
  irregular: [{ x: 0, y: 0 }, { x: 9, y: 1 }, { x: 15, y: 4 }, { x: 13, y: 9 }, { x: 7, y: 11 }, { x: 2, y: 8 }, { x: -1, y: 4 }],
  concave: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 12 }, { x: 8, y: 12 }, { x: 8, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 12 }, { x: 0, y: 12 }]
};
for (const [name, shape] of Object.entries(roofCases)) {
  for (const kind of ['gabled', 'hipped']) {
    const mesh = World.roofMesh(shape, kind, 3);
    assert.ok(mesh.faces.length > 0, name + ' ' + kind + ' faces');
    assert.ok(Math.abs(mesh.areaRatio - 1) < .01, name + ' ' + kind + ' couverture exacte: ' + mesh.areaRatio);
    for (const face of mesh.faces) {
      assert.equal(face.pts.length, 3);
      for (const pt of face.pts) assert.ok(Number.isFinite(pt.x + pt.y + pt.h) && pt.h >= 0 && pt.h <= 3.001, name + ' hauteur bornée');
    }
    // Bord en 4 pans à hauteur nulle ; pignons en 2 pans fermés par boundary.
    if (kind === 'hipped') assert.ok(mesh.boundary.every(seg => seg.a.h < .35 && seg.b.h < .35), name + ' égouts bas');
    if (kind === 'gabled') assert.ok(mesh.boundary.some(seg => Math.max(seg.a.h, seg.b.h) > 1), name + ' pignon présent');
    assert.ok(mesh.apex && mesh.apex.h > 1.2, name + ' ' + kind + ' faîtage visible');
  }
}
// Débord régulier : l'outline élargi reste simple et plus grand, sans distorsion radiale.
const offsetRect = World.offsetPolygon(rect, .35);
assert.ok(offsetRect.length >= 4 && Math.min(...offsetRect.map(p => p.x)) < -.3 && Math.max(...offsetRect.map(p => p.x)) > 16.3);
// Faîtage du rectangle 2 pans : arêtes hautes le long du grand axe.
const rectMesh = World.roofMesh(rect, 'gabled', 3);
assert.ok(rectMesh.creases.some(e => e.a.h > 2.9 && e.b.h > 2.9 && Math.abs(e.a.y - 5) < .6 && Math.abs(e.b.y - 5) < .6), 'faîtage centré');
assert.equal(World.roofMesh(rect, 'flat', 0).kind, 'flat');


// Géométrie globale simplifiée : 1 à 3 volumes rectangulaires lisibles,
// jamais le maillage détaillé de chaque polygone cadastral.
const noisy = [{x:0,y:0},{x:8,y:.2},{x:16,y:0},{x:16.2,y:5},{x:16,y:10},{x:9,y:9.8},{x:8,y:10.4},{x:0,y:10},{x:-.2,y:5}];
assert.ok(World.simplifyFootprint(noisy).length <= 6, 'simplification des sommets quasi-alignés');
const volCases = {
  square: [{x:0,y:0},{x:10,y:0},{x:10,y:9},{x:0,y:9}],
  long: [{x:0,y:0},{x:30,y:0},{x:30,y:8},{x:0,y:8}],
  lShape: [{x:0,y:0},{x:24,y:0},{x:24,y:9},{x:10,y:9},{x:10,y:20},{x:0,y:20}],
  tShape: [{x:0,y:0},{x:26,y:0},{x:26,y:8},{x:17,y:8},{x:17,y:20},{x:9,y:20},{x:9,y:8},{x:0,y:8}],
  irregular: [{x:0,y:0},{x:14,y:1},{x:15,y:4},{x:22,y:5},{x:21,y:12},{x:12,y:13},{x:11,y:18},{x:3,y:17},{x:1,y:9},{x:3,y:8}],
  capture: [{x:0,y:8},{x:16,y:8},{x:16,y:0},{x:34,y:0},{x:34,y:16},{x:10,y:16},{x:10,y:30},{x:0,y:30}]
};
for (const [name, shape] of Object.entries(volCases)) {
  const result = World.buildingVolumes(shape, 'gabled');
  assert.ok(result.volumes.length >= 1 && result.volumes.length <= 3, name + ' 1 à 3 volumes');
  assert.ok(result.coverage > .8, name + ' couverture globale: ' + result.coverage);
  for (const vol of result.volumes) {
    assert.equal(vol.corners.length, 4, name + ' volume rectangulaire');
    assert.ok(vol.kind === 'gabled' || vol.kind === 'hipped', name + ' toit simple');
    assert.ok(vol.coveredArea / vol.area > .55, name + ' volume pas trop vide');
    assert.ok(Math.hypot(vol.ridge[1].x - vol.ridge[0].x, vol.ridge[1].y - vol.ridge[0].y) <= vol.along * 2 + .01, name + ' faîtage borné');
  }
}
assert.equal(World.buildingVolumes(volCases.square, 'gabled').volumes[0].kind, 'hipped');
assert.equal(World.buildingVolumes(volCases.long, 'hipped').volumes[0].kind, 'gabled');
assert.ok(World.buildingVolumes(volCases.lShape, 'gabled').volumes.length >= 2, 'L décomposé');
assert.equal(World.buildingVolumes(volCases.long, 'flat').volumes[0].kind, 'flat');


// IGN BD TOPO : codes matériaux, mapping usage, conversion, fusion
assert.equal(World.ignRoofMaterial('10'), 'tiles');
assert.equal(World.ignRoofMaterial('20'), 'slate');
assert.equal(World.ignRoofMaterial('30'), 'metal');
assert.equal(World.ignRoofMaterial('90'), '');
assert.equal(World.ignRoofMaterial(null), '');
assert.equal(World.ignWallMaterial('10'), 'stone');
assert.equal(World.ignWallMaterial('23'), 'brick');
assert.equal(World.ignWallMaterial('00'), '');

const ignHouse = World.ignBuildingTags({ cleabs: 'BATIMENT1', nature: 'Indifférenciée', usage_1: 'Résidentiel', hauteur: 6.4, nombre_d_etages: 2, nombre_de_logements: 1, materiaux_de_la_toiture: '10', materiaux_des_murs: '10', altitude_minimale_toit: 210.1, altitude_maximale_toit: 213.3 });
assert.equal(ignHouse.building, 'residential');
assert.equal(ignHouse.height, '6.4');
assert.equal(ignHouse['building:levels'], '2');
assert.equal(ignHouse['roof:material'], 'tiles');
assert.equal(ignHouse['building:material'], 'stone');
assert.equal(ignHouse['roof:height'], '3.2');
assert.equal(ignHouse['source:building'], 'IGN BD TOPO');
assert.equal(World.ignBuildingTags({ usage_1: 'Résidentiel', nombre_d_etages: 7 }).building, 'apartments');
assert.equal(World.ignBuildingTags({ usage_1: 'Commercial et services' }).building, 'commercial');
assert.equal(World.ignBuildingTags({ usage_1: 'Industriel' }).building, 'industrial');
assert.equal(World.ignBuildingTags({ usage_1: 'Agricole' }).building, 'barn');
assert.equal(World.ignBuildingTags({ usage_1: 'Annexe', construction_legere: true }).building, 'shed');
assert.equal(World.ignBuildingTags({ nature: 'Église', usage_1: 'Religieux' }).building, 'church');
assert.equal(World.ignBuildingTags({ nature: 'Serre', usage_1: 'Agricole' }).building, 'greenhouse');
assert.equal(World.ignBuildingTags({ usage_1: 'Sportif' }).building, 'sports_hall');
assert.equal(World.ignBuildingTags({ usage_1: 'Indifférencié' }).building, 'yes');
assert.equal(World.ignBuildingTags({ hauteur: 0 })['height'], undefined);

// Hauteur de toit mesurée : pente prouvée, plat prouvé, provenance measured
const ignStyle = World.buildingStyle(ignHouse, 'ign1', { countryCode: 'FR', latitude: 43.33, longitude: -.327, area: 120, aspect: 1.5, height: 6.4, source: 'IGN' });
assert.equal(ignStyle.roofMaterial, 'tiles');
assert.ok(ignStyle.roofShape !== 'flat', 'faîtage mesuré 3,2 m = toit en pente');
assert.equal(ignStyle.provenance.height, 'measured');
assert.equal(ignStyle.provenance.roofShape, 'measured');
assert.equal(ignStyle.provenance.levels, 'measured');
assert.equal(ignStyle.provenance.footprint, 'measured');

// Mesure égout→faîtage : contour présent, contour absent (cas Pau), plat, aberrant
assert.deepEqual(World.ignRoofMeasure({ hauteur: 6.4, altitude_minimale_sol: 203.7, altitude_minimale_toit: 210.1, altitude_maximale_toit: 213.3 }),
  { eavesHeight: 6.4, roofHeight: 3.2, ridgeHeight: 9.6, measured: true });
assert.deepEqual(World.ignRoofMeasure({ hauteur: 4.1, altitude_minimale_sol: 207.2, altitude_minimale_toit: null, altitude_maximale_toit: 213.1 }),
  { eavesHeight: 4.1, roofHeight: 1.8, ridgeHeight: 5.9, measured: true }, 'faîtage sans altitude de contour : sol + hauteur');
assert.equal(World.ignRoofMeasure({ hauteur: 5, altitude_minimale_sol: 200, altitude_maximale_toit: 205.2 }).roofHeight, 0.2, 'plat mesuré');
assert.equal(World.ignRoofMeasure({ hauteur: 5, altitude_minimale_sol: 200, altitude_maximale_toit: 230 }).roofHeight, null, 'faîtage aberrant écarté');
assert.equal(World.ignRoofMeasure({ hauteur: 5 }).measured, false, 'hauteur seule : toit généré');
assert.equal(World.ignRoofMeasure({ hauteur: 6, altitude_minimale_sol: 200, altitude_minimale_toit: 0, altitude_maximale_toit: 0 }).roofHeight, null, 'sentinelles 0/0 rejetées');
assert.equal(World.ignRoofMeasure({ hauteur: 6, altitude_minimale_sol: 200, altitude_minimale_toit: 215, altitude_maximale_toit: 217 }).roofHeight, 11, 'contour incohérent : repli formule sol, pas le contour');
assert.equal(World.ignRoofMeasure({ hauteur: 6, altitude_minimale_sol: 200, altitude_minimale_toit: 206.2, altitude_maximale_toit: 209 }).eavesHeight, 6, 'hauteur fait foi pour les murs');
const ignPau = World.ignBuildingTags({ usage_1: 'Résidentiel', hauteur: 4.1, altitude_minimale_sol: 207.2, altitude_maximale_toit: 213.1 });
assert.equal(ignPau['roof:height'], '1.8');
assert.equal(ignPau['ign:ridge-height'], '5.9');
const ignLowRoof = World.buildingStyle({ building: 'residential', height: '4', 'roof:height': '0.6', 'source:building': 'IGN BD TOPO' }, 'ign3', { countryCode: 'FR', latitude: 43.33, longitude: -.327, area: 100, aspect: 1.5, height: 4, source: 'IGN' });
assert.ok(ignLowRoof.roofShape !== 'flat', 'pente mesurée 0,6 m respectée, pas aplatie');
assert.equal(ignLowRoof.roofHeight, 0.6);
assert.equal(ignLowRoof.roofMeasured, true);

const ignFlat = World.buildingStyle({ building: 'commercial', height: '5', 'roof:height': '0.1', 'source:building': 'IGN BD TOPO' }, 'ign2', { countryCode: 'FR', latitude: 43.33, longitude: -.327, area: 900, aspect: 1.4, height: 5, source: 'IGN' });
assert.equal(ignFlat.roofShape, 'flat', 'écart de toit mesuré ~0 = toit plat');

// Conversion GeoJSON MultiPolygon 3D -> éléments, déduplication par cleabs
const square = [[[-.33, 43.33, 200], [-.329, 43.33, 200], [-.329, 43.331, 200], [-.33, 43.331, 200], [-.33, 43.33, 200]]];
const feature = { type: 'Feature', properties: { cleabs: 'BATIMENT9', usage_1: 'Résidentiel', hauteur: 7 }, geometry: { type: 'MultiPolygon', coordinates: [square] } };
const converted = World.ignBuildingsToElements([feature, feature, { geometry: null }, null]);
assert.equal(converted.length, 1, 'doublon cleabs et géométries invalides écartés');
assert.equal(converted[0].tags.building, 'residential');
assert.equal(converted[0].geometry.length, 5);
assert.equal(converted[0].geometry[0].lat, 43.33);

// Fusion : IGN prioritaire, commerce OSM reporté, repli si IGN vide
const osmShop = { type: 'way', id: 42, tags: { building: 'retail', shop: 'bakery', name: 'Boulangerie' }, geometry: converted[0].geometry };
const osmRoad = { type: 'way', id: 7, tags: { highway: 'residential', name: 'Rue Test' }, geometry: converted[0].geometry };
const merged = World.mergeIgnBuildings([osmShop, osmRoad], World.ignBuildingsToElements([feature]));
assert.equal(merged.filter(e => e.tags.building).length, 1, 'un seul bâtiment, celui IGN');
assert.equal(merged.find(e => e.tags.building).tags.shop, 'bakery', 'commerce OSM reporté sur IGN');
assert.equal(merged.find(e => e.tags.building).tags.name, 'Boulangerie');
assert.ok(merged.some(e => e.tags.highway), 'routes OSM conservées');
assert.deepEqual(World.mergeIgnBuildings([osmShop], []), [osmShop], 'IGN vide = repli OSM intégral');

// ---- Conduite : vraie dérive et boost autonome (simulation headless) ----
const driveCar = { max: 44, acc: 15, turn: 2.5 };
function simulateDrive(input, seconds, state, env) {
  let s = state || { a: 0, vx: 25, vy: 0, boost: 50 };
  let maxSlip = 0, x = 0, y = 0;
  for (let t = 0; t < seconds; t += 1 / 60) {
    s = World.driveStep(s, typeof input === 'function' ? input(t, s) : input,
      driveCar, env || { road: true }, 1 / 60);
    maxSlip = Math.max(maxSlip, Math.abs(s.slip)); x += s.dx; y += s.dy;
    assert.ok(Number.isFinite(s.a + s.vx + s.vy + s.boost), 'état de conduite fini');
    assert.ok(Math.abs(s.slip) <= .95 + 1e-9, 'glisse bornée, pas de tête-à-queue');
    assert.ok(s.boost >= 0 && s.boost <= 100, 'jauge boost bornée');
  }
  return { ...s, maxSlip, x, y };
}
const deg = r => r * 180 / Math.PI;
// Entrée en dérive : glisse franche en 0,7 s, vitesse largement conservée
const driftEntry = simulateDrive({ steer: 1, gas: true, hand: true }, .7);
assert.ok(driftEntry.drifting, 'dérive active bouton + volant + vitesse');
assert.ok(deg(driftEntry.slip) > 30 && deg(driftEntry.slip) < 50,
  'angle de glisse arcade ~40°, obtenu ' + deg(driftEntry.slip).toFixed(1));
assert.ok(driftEntry.speed > 22, 'vitesse maintenue en dérive : ' + driftEntry.speed.toFixed(1));
assert.ok(driftEntry.boost > 58, 'dérive propre recharge le boost : ' + driftEntry.boost.toFixed(1));
// Virage normal plein volant : presque pas de glisse
const normalTurn = simulateDrive({ steer: 1, gas: true }, .7);
assert.ok(!normalTurn.drifting && deg(Math.abs(normalTurn.slip)) < 8, 'conduite normale sans glisse');
// Sortie progressive au relâcher, plus franche au contre-braquage
const exitRelease = simulateDrive({ steer: 0, gas: true }, .8, driftEntry);
assert.ok(deg(Math.abs(exitRelease.slip)) < 6, 'sortie de dérive progressive');
const exitCounter = simulateDrive({ steer: -.7, gas: true }, .8, driftEntry);
assert.ok(Math.abs(exitCounter.slip) < Math.abs(driftEntry.slip) / 4, 'contre-braquage referme la glisse');
// Pluie : glisse plus ample
const rainDrift = simulateDrive({ steer: 1, gas: true, hand: true }, .7, null, { road: true, rain: true });
assert.ok(rainDrift.slip > driftEntry.slip + .05, 'pluie = dérive plus facile/longue');
// Dérive assistée tactile : 2 pouces, sans bouton (direction franche tenue)
const assistEntry = simulateDrive({ steer: .9, gas: true, assistDrift: true }, .9);
assert.ok(assistEntry.assistDrift && assistEntry.drifting, 'dérive assistée sans bouton');
assert.ok(deg(Math.abs(assistEntry.slip)) > 25, 'glisse assistée franche : ' + deg(Math.abs(assistEntry.slip)).toFixed(1));
assert.ok(assistEntry.boost > 55, 'dérive assistée recharge le boost');
// Maintien avec hystérésis à direction modérée, sortie au recentrage
const assistHold = simulateDrive({ steer: .5, gas: true, assistDrift: true }, .6, assistEntry);
assert.ok(assistHold.assistDrift && assistHold.drifting, 'hystérésis : maintien dès 45 %');
const assistExit = simulateDrive({ steer: 0, gas: true, assistDrift: true }, .8, assistHold);
assert.ok(!assistExit.assistDrift && deg(Math.abs(assistExit.slip)) < 8, 'sortie assistée au recentrage');
// Contre-braquage franc : sortie aussi
const assistCounter = simulateDrive({ steer: -.6, gas: true, assistDrift: true }, .8, assistEntry);
assert.ok(!assistCounter.assistDrift && Math.abs(assistCounter.slip) < Math.abs(assistEntry.slip) / 3,
  'contre-braquage sort de la dérive assistée');
// Pas d\'entrée involontaire : sous seuil, trop lent, ou geste trop bref
const assistBelow = simulateDrive({ steer: .7, gas: true, assistDrift: true }, 1.2);
assert.ok(!assistBelow.assistDrift && !assistBelow.drifting, 'pas d\'assistance sous 78 % sec');
const assistSlow = simulateDrive({ steer: 1, assistDrift: true }, .5,
  { a: 0, vx: 9, vy: 0, boost: 50 });
assert.ok(!assistSlow.assistDrift, 'pas d\'assistance sous 14 m/s');
const assistBrief = simulateDrive(t => ({ steer: t < .1 ? 1 : .4, gas: true, assistDrift: true }), .6);
assert.ok(!assistBrief.assistDrift && !assistBrief.drifting, 'virage plein mais bref : pas de glisse');
// Réglage désactivé = ancien comportement (bouton nécessaire)
const assistOff = simulateDrive({ steer: 1, gas: true, assistDrift: false }, .9);
assert.ok(!assistOff.drifting && deg(Math.abs(assistOff.slip)) < 8, 'assistance désactivée : pas de dérive sans bouton');
// Pluie : seuil abaissé
const assistRain = simulateDrive({ steer: .72, gas: true, assistDrift: true }, .9, null,
  { road: true, rain: true });
assert.ok(assistRain.assistDrift && assistRain.drifting, 'pluie : assistance dès 70 %');
// Bouton dérive sans volant : frein à main, pas de glisse
const handOnly = simulateDrive({ hand: true }, 1);
assert.ok(!handOnly.drifting && handOnly.speed < 8 && Math.abs(handOnly.slip) < .02, 'frein à main sans volant');
// Boost autonome sans gaz, jauge consommée, plafond relevé puis doux
const boostAlone = simulateDrive({ boost: true }, 2, { a: 0, vx: 0, vy: 0, boost: 100 });
assert.ok(boostAlone.boosting && boostAlone.speed > 28, 'boost autonome dès la pression');
assert.ok(boostAlone.boost < 55 && boostAlone.boost > 40, 'jauge boost consommée ~26/s');
const boostCap = simulateDrive({ boost: true, gas: true }, 1.2, { a: 0, vx: 50, vy: 0, boost: 100 });
assert.ok(boostCap.speed > 55 && boostCap.speed <= 44 * 1.32 + .5, 'pointe boost x1,32 bornée');
const boostEnd = simulateDrive({ gas: true }, .5, { a: 0, vx: 58, vy: 0, boost: 0 });
assert.ok(boostEnd.speed < 58 && boostEnd.speed > 44, 'fin de boost : retour doux au plafond');
assert.ok(!simulateDrive({ boost: true, brake: true }, .5).boosting, 'pas de boost en freinant');
// Marche arrière et hors-route bornés
const reverse = simulateDrive({ brake: true }, 2, { a: 0, vx: 0, vy: 0, boost: 50 });
assert.ok(reverse.v >= -13.01 && reverse.v < -10, 'marche arrière bornée à -13 m/s');
const offroad = simulateDrive({ gas: true }, 3, { a: 0, vx: 20, vy: 0, boost: 0 }, { road: false });
assert.ok(offroad.speed < 44 * .56 + 6, 'hors-route plus lent que sur route');

// Terrain et relief réels : grille, interpolation, gradient, pose, sources
const rampValues = [];
for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) rampValues.push(100 + i * 3.125); // +50 m vers l'est
const ramp = World.makeTerrainGrid(0, 0, rampValues, { source: 'test', smooth: false });
assert.equal(ramp.min, 100); assert.equal(ramp.max, 150); assert.equal(ramp.relief, 50);
assert.ok(Math.abs(World.sampleTerrainGrid(ramp, 0, 500) - 100) < .01);
assert.ok(Math.abs(World.sampleTerrainGrid(ramp, 1000, 500) - 150) < .01);
assert.ok(Math.abs(World.sampleTerrainGrid(ramp, 500, 500) - 125) < .01, 'bilinéaire au centre');
assert.ok(Math.abs(World.sampleTerrainGrid(ramp, -400, 500) - 100) < .01, 'clamp hors grille, pas de falaise');
const rampGrad = World.terrainGradient(ramp, 500, 500);
assert.ok(Math.abs(rampGrad.gx - .05) < .002 && Math.abs(rampGrad.gy) < .002, 'gradient 5 % vers l\'est');
assert.ok(Math.abs(World.slopeAlong(rampGrad, 0) - .05) < .002, 'montée vers l\'est');
assert.ok(Math.abs(World.slopeAlong(rampGrad, Math.PI) + .05) < .002, 'descente vers l\'ouest');
assert.ok(Math.abs(World.slopeAlong(rampGrad, Math.PI / 2)) < .002, 'plat vers le sud');
// Lissage : intérieur adouci, bords intacts pour les coutures entre tuiles
const spike = new Array(289).fill(100); spike[8 * 17 + 8] = 190;
const smoothed = World.smoothTerrainValues(spike, 17, 2, .55);
assert.ok(smoothed[8 * 17 + 8] < 150 && smoothed[8 * 17 + 8] > 100, 'pic lissé cartoon');
assert.equal(smoothed[0], 100); assert.equal(smoothed[16], 100);
const withNoData = rampValues.slice(); withNoData[100] = -99999; withNoData[101] = NaN;
const cleaned = World.makeTerrainGrid(0, 0, withNoData, {});
assert.ok(cleaned && cleaned.values.every(Number.isFinite), 'no-data remplacé, grille valide');
assert.equal(World.makeTerrainGrid(0, 0, [1, 2, 3], {}), null, 'grille incomplète rejetée');
// Pose bâtiment sur pente : base en aval, sol médian
const pose = World.buildingBaseElevation([210, 212, 215, 218]);
assert.equal(pose.min, 210); assert.equal(pose.floor, 215);
assert.ok(pose.base < 210 && pose.drop === 8, 'murs prolongés en aval');
// Encodage Terrarium et tuiles slippy
assert.equal(World.terrariumHeight(128, 0, 0), 0);
assert.ok(Math.abs(World.terrariumHeight(128, 213, 128) - 213.5) < .01);
const pauTile = World.slippyTile(43.295, -.37, 14);
assert.deepEqual([pauTile.x, pauTile.y], [8175, 6001]);
const sfTile = World.slippyTile(37.7749, -122.4194, 14);
assert.deepEqual([sfTile.x, sfTile.y], [2620, 6332]);
const px = World.mercatorPixel(43.295, -.37, 14);
assert.equal(Math.floor(px.x / 256), 8175); assert.equal(Math.floor(px.y / 256), 6001);
const ll = World.worldToLatLon({ lat: 43.33028, lon: -.32726, cos: .727 }, 1000, -1000);
assert.ok(ll.lat > 43.33028 && ll.lon > -.32726, 'monde -> lat/lon cohérent');
assert.ok(World.terrainTileCacheKey({ lat: 43.33028, lon: -.32726 }, 1, -2, 'ign').startsWith('terrain1:ign:'));
// Conduite en pente : montée retient, descente lance, forte pente repart
const flatRun = simulateDrive({ gas: true }, 1.2, { a: 0, vx: 12, vy: 0, boost: 0 }, { road: true, grade: 0 });
const uphillRun = simulateDrive({ gas: true }, 1.2, { a: 0, vx: 12, vy: 0, boost: 0 }, { road: true, grade: .18 });
const downhillRun = simulateDrive({ gas: true }, 1.2, { a: 0, vx: 12, vy: 0, boost: 0 }, { road: true, grade: -.18 });
assert.ok(uphillRun.speed < flatRun.speed - 2, 'montée 18 % retient : ' + uphillRun.speed.toFixed(1) + ' vs ' + flatRun.speed.toFixed(1));
assert.ok(downhillRun.speed > flatRun.speed + 1, 'descente 18 % lance : ' + downhillRun.speed.toFixed(1));
const steepStop = simulateDrive({}, 1.2, { a: 0, vx: 0, vy: 0, boost: 0 }, { road: true, grade: .3 });
assert.ok(steepStop.v < -1, 'à l\'arrêt en forte pente, elle repart en arrière');
const steepCap = simulateDrive({ gas: true }, 3, { a: 0, vx: 43, vy: 0, boost: 0 }, { road: true, grade: -.3 });
assert.ok(steepCap.speed > 46 && steepCap.speed < 56, 'plafond relevé en descente, borné : ' + steepCap.speed.toFixed(1));



// ---- Franchissements dénivelés : ponts, tunnels, niveaux ----
// Tags OSM -> niveau : layer explicite prioritaire, sinon déduit.
assert.equal(World.structureFromTags({ bridge: 'yes', layer: '1' }).level, 1);
assert.equal(World.structureFromTags({ bridge: 'viaduct' }).level, 1);
assert.equal(World.structureFromTags({ tunnel: 'yes', layer: '-1' }).level, -1);
assert.equal(World.structureFromTags({ tunnel: 'building_passage' }).level, -1);
assert.equal(World.structureFromTags({ covered: 'yes' }).level, -1);
assert.equal(World.structureFromTags({ bridge: 'yes', layer: '0' }).level, 0, 'pont layer 0 au-dessus d\'un tunnel -1');
assert.equal(World.structureFromTags({ bridge: 'no', tunnel: 'no' }).level, 0);
assert.equal(World.structureFromTags({ layer: '2' }).level, 2);
assert.equal(World.structureFromTags({ maxheight: '4,5' }).maxheight, 4.5);
assert.equal(World.junctionLevel([0, 1]), 1, 'raccord d\'approche au niveau du tablier');
assert.equal(World.junctionLevel([-1, 0]), 0, 'portail de tunnel au sol');
assert.equal(World.junctionLevel([-1, -1]), -1, 'intérieur de tunnel');
assert.equal(World.junctionLevel([0]), 0);

// Profil de surface : rampe d'approche, tablier tenu, tunnel creusé.
const approach = { A: { x: -80, y: 0 }, B: { x: 0, y: 0 }, l: 80, width: 12, level: 0, hA: 0, hB: 1 };
assert.ok(World.edgeSurfaceLevel(approach, 0) < .05, 'approche au sol loin du pont');
assert.ok(World.edgeSurfaceLevel(approach, .5) < .1, 'approche encore au sol à mi-segment');
assert.ok(World.edgeSurfaceLevel(approach, 1) > .95, 'approche au niveau du tablier au raccord');
const deck = { A: { x: 0, y: 0 }, B: { x: 60, y: 0 }, l: 60, width: 12, level: 1, bridge: true, hA: 1, hB: 1 };
assert.ok(Math.abs(World.edgeSurfaceLevel(deck, .5) - 1) < .01, 'tablier à plat au centre');
const tunnelSeg = { A: { x: 0, y: 0 }, B: { x: 50, y: 0 }, l: 50, width: 8, level: -1, tunnel: true, hA: 0, hB: 0 };
assert.ok(World.edgeSurfaceLevel(tunnelSeg, 0) > -.05, 'portail de tunnel au sol');
assert.ok(World.edgeSurfaceLevel(tunnelSeg, .5) < -.95, 'intérieur de tunnel un niveau sous le sol');
assert.ok(World.edgeSurfaceLevel(tunnelSeg, 1) > -.05, 'sortie de tunnel au sol');

// Choix de route à un croisement dénivelé : la continuité verticale
// départage, pas la seule distance en plan (cas réel Buros/A64 : à 3 m
// d'écart latéral, l'ancien choix basculait sur le pont pendant 6-14 m).
const groundRoad = { A: { x: -60, y: 0 }, B: { x: 60, y: 0 }, l: 120, width: 15, level: 0, hA: 0, hB: 0, name: 'A64' };
const bridgeRoad = { A: { x: 0, y: -45 }, B: { x: 0, y: 45 }, l: 90, width: 12, level: 1, bridge: true, hA: 1, hB: 1, name: 'Pont' };
const cand = (edge, dist, surfaceLevel) => ({ edge, dist, t: .5, surfaceLevel });
assert.equal(
  World.pickRoad([cand(groundRoad, 5, 0), cand(bridgeRoad, 0, 1)], { level: 0, heading: 0, speed: 20 }).edge,
  groundRoad, 'sous le pont, on reste sur la route du dessous');
assert.equal(
  World.pickRoad([cand(groundRoad, 0, 0), cand(bridgeRoad, 5, 1)], { level: 1, heading: Math.PI / 2, speed: 12 }).edge,
  bridgeRoad, 'sur le pont, on reste sur le tablier');
assert.equal(
  World.pickRoad([cand(groundRoad, 0, 0), cand(bridgeRoad, 5, 1)], { level: null }).edge,
  groundRoad, 'sans historique, plus proche en plan');
assert.equal(
  World.pickRoad([cand(groundRoad, 20, 0)], { level: 0 }), null, 'hors chaussée, aucune route');
const tunnelRoad = { A: { x: -40, y: 0 }, B: { x: 40, y: 0 }, l: 80, width: 8, level: -1, tunnel: true, hA: 0, hB: 0 };
assert.equal(
  World.pickRoad([cand(groundRoad, 0, 0), cand(tunnelRoad, 4, -1)], { level: -1, heading: 0, speed: 10 }).edge,
  tunnelRoad, 'en tunnel, on reste dans le tunnel sous la route du dessus');

// Connecteurs de niveau : continuation oui, croisement perpendiculaire non.
assert.equal(World.levelConnectorAllowed([{ x: -1, y: 0 }], [{ x: 1, y: 0 }], false), true, 'rampe en continuation');
assert.equal(World.levelConnectorAllowed([{ x: -1, y: 0 }], [{ x: 0, y: 1 }], false), false, 'croisement dénivelé : pas de virage fantôme');
assert.equal(World.levelConnectorAllowed([{ x: -1, y: 0 }], [{ x: 0, y: 1 }], true), true, 'même route, coude doux');
assert.equal(World.levelConnectorAllowed([{ x: -1, y: 0 }], [{ x: -.2, y: .98 }], false), false, 'angle franc sans même nom refusé');

// Traversées simulées avec continuité de niveau (même logique que le
// moteur : niveau suivi en douceur vers la surface de la route choisie).
function simulateCrossing(pathPoints, edges, startLevel, heading) {
  let level = startLevel, current = null;
  const seen = [];
  for (const p of pathPoints) {
    const candidates = [];
    for (const e of edges) {
      const dx = e.B.x - e.A.x, dy = e.B.y - e.A.y;
      const t = Math.max(0, Math.min(1, ((p.x - e.A.x) * dx + (p.y - e.A.y) * dy) / (dx * dx + dy * dy || 1)));
      const dist = Math.hypot(p.x - e.A.x - t * dx, p.y - e.A.y - t * dy);
      if (dist < e.width * .75 + 2) candidates.push({ edge: e, dist, t, surfaceLevel: World.edgeSurfaceLevel(e, t) });
    }
    const picked = World.pickRoad(candidates, { level, heading, speed: 15, edge: current });
    current = picked?.edge || null;
    const target = picked ? picked.surfaceLevel : 0;
    level += (target - level) * (1 - Math.exp(-2.6 * .1));
    seen.push({ road: current?.name || null, level });
  }
  return seen;
}
const underPath = [];
for (let x = -50; x <= 50; x += 2) underPath.push({ x, y: 5 }); // voie décalée de 5 m
const underRun = simulateCrossing(underPath, [groundRoad, bridgeRoad], 0, 0);
assert.ok(underRun.every(s => s.road === 'A64'), 'passage sous le pont sans accrochage au tablier');
assert.ok(Math.max(...underRun.map(s => Math.abs(s.level))) < .2, 'niveau reste au sol sous le pont');
const underBack = simulateCrossing([...underPath].reverse(), [groundRoad, bridgeRoad], 0, Math.PI);
assert.ok(underBack.every(s => s.road === 'A64'), 'passage sous le pont, sens inverse');
const overPath = [];
for (let y = -44; y <= 44; y += 2) overPath.push({ x: 4, y }); // voie décalée sur le pont
const overRun = simulateCrossing(overPath, [groundRoad, bridgeRoad], 1, Math.PI / 2);
assert.ok(overRun.every(s => s.road === 'Pont'), 'traversée sur le pont sans chute sur la route du dessous');
assert.ok(Math.min(...overRun.map(s => s.level)) > .8, 'niveau reste sur le tablier');
const overBack = simulateCrossing([...overPath].reverse(), [groundRoad, bridgeRoad], 1, -Math.PI / 2);
assert.ok(overBack.every(s => s.road === 'Pont'), 'traversée sur le pont, sens inverse');
// Entrée et sortie de tunnel sous une route au sol perpendiculaire.
const tunnelApproach = { A: { x: -90, y: 0 }, B: { x: -40, y: 0 }, l: 50, width: 8, level: 0, hA: 0, hB: 0, name: 'Accès' };
const tunnelExit = { A: { x: 40, y: 0 }, B: { x: 90, y: 0 }, l: 50, width: 8, level: 0, hA: 0, hB: 0, name: 'Sortie' };
const crossAbove = { A: { x: 0, y: -50 }, B: { x: 0, y: 50 }, l: 100, width: 12, level: 0, hA: 0, hB: 0, name: 'Dessus' };
tunnelRoad.name = 'Tunnel';
const tunnelPath = [];
for (let x = -85; x <= 85; x += 2) tunnelPath.push({ x, y: 2 });
const tunnelRun = simulateCrossing(tunnelPath, [tunnelApproach, tunnelRoad, tunnelExit, crossAbove], 0, 0);
assert.ok(tunnelRun.some(s => s.road === 'Tunnel' && s.level < -.7), 'descente dans le tunnel');
assert.ok(!tunnelRun.some(s => s.road === 'Dessus'), 'pas d\'accrochage à la route au-dessus du tunnel');
assert.ok(tunnelRun.at(-1).level > -.2, 'ressorti du tunnel au sol');


// ---- Vie des rues : densité, activité, plafonds, traversée, esquive ----
assert.ok(World.poiWeight({ shop: 'bakery' }) > 0, 'commerce = attracteur piéton');
assert.ok(World.poiWeight({ railway: 'station' }) > World.poiWeight({ shop: 'bakery' }), 'gare > commerce');
assert.equal(World.poiWeight({ highway: 'residential' }), 0, 'route seule sans POI');
assert.equal(World.poiKind({ amenity: 'school' }), 'school');

const disc = Math.PI * 300 * 300;
const parisLike = World.densityScore({ areaM2: disc, buildingArea: disc * .34, floorArea: disc * 1.9,
  poiScore: 260, roadLength: 9500, roadClassScore: .55, commercialArea: disc * .3 });
const pauCentreLike = World.densityScore({ areaM2: disc, buildingArea: disc * .26, floorArea: disc * .8,
  poiScore: 120, roadLength: 7200, roadClassScore: .45, commercialArea: disc * .18 });
const pavillonLike = World.densityScore({ areaM2: disc, buildingArea: disc * .09, floorArea: disc * .13,
  poiScore: 6, roadLength: 4200, roadClassScore: .32, residentialArea: disc * .55 });
const ruralLike = World.densityScore({ areaM2: disc, buildingArea: disc * .008, floorArea: disc * .01,
  poiScore: 0, roadLength: 1600, roadClassScore: .3 });
const industrialLike = World.densityScore({ areaM2: disc, buildingArea: disc * .2, floorArea: disc * .24,
  poiScore: 4, roadLength: 3800, roadClassScore: .5, industrialArea: disc * .7 });
assert.ok(parisLike.ped > pauCentreLike.ped && pauCentreLike.ped > pavillonLike.ped &&
  pavillonLike.ped > ruralLike.ped, 'densité piétonne ordonnée centre > pavillonnaire > rural');
assert.ok(parisLike.ped >= .7 && ruralLike.ped <= .08, 'bornes centre animé / campagne');
assert.ok(industrialLike.traffic > industrialLike.ped + .15, 'zone industrielle : roule plus qu’elle ne marche');
assert.equal(ruralLike.label, 'campagne');

// Heure locale, nuit de centre, pluie, week-end
const evening = World.activityFactor(18.2, parisLike, {});
const nightCentre = World.activityFactor(3, parisLike, {});
const nightRural = World.activityFactor(3, ruralLike, {});
assert.ok(evening.ped > .8 && evening.traffic > .8, 'heure de pointe animée');
assert.ok(nightCentre.ped > nightRural.ped, 'le centre garde une vie la nuit');
assert.ok(nightRural.ped < .15, 'campagne endormie la nuit');
assert.ok(World.activityFactor(18.2, parisLike, { rain: true }).ped < evening.ped * .65, 'pluie vide les trottoirs');
assert.ok(World.activityFactor(18.2, parisLike, { rain: true }).traffic >= evening.traffic * .95, 'pluie ne vide pas les routes');

// Plafonds stricts par réglage, jamais dépassés même en densité max
for (const setting of ['off', 'calme', 'normale', 'animee']) {
  const t = World.streetLifeTargets({ ped: 1, traffic: 1 }, { ped: 1, traffic: 1 }, setting, 1);
  assert.ok(t.pedestrians <= World.STREET_LIFE_SETTINGS[setting].pedCap, 'plafond piétons ' + setting);
  assert.ok(t.traffic <= World.STREET_LIFE_SETTINGS[setting].trafficCap, 'plafond trafic ' + setting);
}
assert.equal(World.streetLifeTargets(parisLike, evening, 'off', 1).pedestrians, 0, 'désactivée = zéro piéton');
const centreTargets = World.streetLifeTargets(parisLike, evening, 'normale', 1);
const ruralTargets = World.streetLifeTargets(ruralLike, evening, 'normale', 1);
assert.ok(centreTargets.pedestrians >= 40 && ruralTargets.pedestrians <= 5, 'effectifs centre >> rural');
assert.ok(centreTargets.traffic > ruralTargets.traffic + 8, 'trafic centre >> rural');
assert.ok(World.streetLifeTargets(parisLike, evening, 'normale', .5).pedestrians <
  centreTargets.pedestrians, 'échelle adaptative réduit les effectifs');
assert.equal(World.streetLifeSetting('nimporte'), 'normale');

// Vitesse trafic par classe, limite taguée et densité
assert.ok(World.trafficSpeedForEdge({ highway: 'motorway' }, ruralLike) > 24, 'autoroute fluide');
assert.ok(World.trafficSpeedForEdge({ highway: 'residential' }, parisLike) <
  World.trafficSpeedForEdge({ highway: 'residential' }, ruralLike), 'centre dense plus lent');
assert.ok(World.trafficSpeedForEdge({ highway: 'primary', maxspeed: 30 }, ruralLike) <= 30 / 3.6 + .01,
  'maxspeed OSM respecté');
assert.ok(World.trafficSpeedForEdge({ highway: 'living_street' }, parisLike) < 4, 'zone de rencontre lente');

// Traversée : attente si véhicule approchant, libre sinon, niveau respecté
const crossingPoint = { x: 0, y: 0 };
assert.equal(World.crossingClear([], crossingPoint, 0), true, 'rue vide : on traverse');
assert.equal(World.crossingClear([{ x: -30, y: 0, vx: 12, vy: 0, speed: 12, level: 0 }], crossingPoint, 0),
  false, 'voiture approchante : on attend');
assert.equal(World.crossingClear([{ x: -30, y: 0, vx: -12, vy: 0, speed: 12, level: 0 }], crossingPoint, 0),
  true, 'voiture qui s’éloigne : on traverse');
assert.equal(World.crossingClear([{ x: -20, y: 0, vx: 14, vy: 0, speed: 14, level: 1 }], crossingPoint, 0),
  true, 'véhicule sur le pont au-dessus : aucun danger au sol');
assert.equal(World.crossingClear([{ x: -20, y: 0, vx: 14, vy: 0, speed: 14, level: 0 }], crossingPoint, -1),
  true, 'piéton en tunnel, voiture au sol : niveaux séparés');

// Esquive : joueur rapide en approche, côté opposé, niveau respecté
const threat = World.pedestrianThreat(
  { x: 0, y: 0, vx: 18, vy: 0, level: 0 }, { x: 10, y: 1, level: 0 });
assert.ok(threat && !threat.contact && threat.dodgeY > 0, 'esquive du bon côté');
assert.equal(World.pedestrianThreat(
  { x: 0, y: 0, vx: 18, vy: 0, level: 1 }, { x: 10, y: 1, level: 0 }), null,
  'joueur sur le pont, piéton dessous : pas de menace');
assert.equal(World.pedestrianThreat(
  { x: 0, y: 0, vx: -18, vy: 0, level: 0 }, { x: 10, y: 1, level: 0 }), null,
  'joueur qui s’éloigne : pas d’esquive');
assert.ok(World.pedestrianThreat(
  { x: 0, y: 0, vx: 3, vy: 0, level: 0 }, { x: 1.4, y: 0, level: 0 })?.contact,
  'contact basse vitesse détecté');


// ---- Météo et saisons réelles du lieu ----
// Réglage : migration anciens modes, défaut réel
assert.equal(World.weatherSetting('auto'), 'real');
assert.equal(World.weatherSetting('dry'), 'soleil');
assert.equal(World.weatherSetting('rain'), 'pluie');
assert.equal(World.weatherSetting('neige'), 'neige');
assert.equal(World.weatherSetting('nimporte'), 'real');
assert.equal(World.forcedWeatherState('real', {}), null, 'réel = pas d’état forcé');
// Codes WMO principaux -> kind/adhérence
const wClear = World.weatherStateFromCurrent(
  { weather_code: 0, temperature_2m: 24, cloud_cover: 4, is_day: 1 },
  { latitude: 43.3, month: 7 });
assert.equal(wClear.kind, 'clear'); assert.equal(wClear.grip, 1);
assert.equal(wClear.season.key, 'ete');
const wFog = World.weatherStateFromCurrent(
  { weather_code: 45, temperature_2m: 5.6, cloud_cover: 97, is_day: 0, relative_humidity_2m: 100 },
  { latitude: 43.3, month: 12, visibility: 36180 });
assert.equal(wFog.kind, 'fog'); assert.ok(wFog.intensity >= .35, 'brouillard codé malgré visibilité modèle haute');
assert.equal(wFog.season.key, 'hiver');
const wRain = World.weatherStateFromCurrent(
  { weather_code: 63, temperature_2m: 11, precipitation: 2.4, rain: 2.4, cloud_cover: 94, is_day: 1 },
  { latitude: 43.3, month: 11 });
assert.equal(wRain.kind, 'rain'); assert.ok(wRain.grip < .8 && wRain.wetness > .6, 'pluie mouille et glisse');
const wSnow = World.weatherStateFromCurrent(
  { weather_code: 73, temperature_2m: -2, snowfall: .9, precipitation: 1.2, cloud_cover: 95, is_day: 1 },
  { latitude: 64.1, month: 12 });
assert.equal(wSnow.kind, 'snow'); assert.ok(wSnow.snowCover > .8 && wSnow.grip <= .6, 'neige tient au sol');
const wIce = World.weatherStateFromCurrent(
  { weather_code: 66, temperature_2m: 0, precipitation: 1, rain: 1, relative_humidity_2m: 96, is_day: 0 },
  { latitude: 43.3, month: 1 });
assert.ok(wIce.iceRisk > .9 && wIce.grip <= .45, 'pluie verglaçante = verglas');
const wThunder = World.weatherStateFromCurrent(
  { weather_code: 95, temperature_2m: 19, precipitation: 3, rain: 2, showers: 1, cloud_cover: 100, is_day: 1, wind_gusts_10m: 64 },
  { latitude: -33.87, month: 12, visibility: 1400 });
assert.equal(wThunder.kind, 'thunder');
assert.equal(wThunder.season.key, 'ete', 'décembre à Sydney = été');
assert.equal(wThunder.season.hemisphere, 'sud');
const wHail = World.weatherStateFromCurrent(
  { weather_code: 96, temperature_2m: 14, precipitation: 2, is_day: 1 },
  { latitude: 43.3, month: 5 });
assert.equal(wHail.kind, 'hail');
// Altitude : neige persistante en montagne froide, pas en plaine chaude
const wMountain = World.weatherStateFromCurrent(
  { weather_code: 3, temperature_2m: -3, cloud_cover: 100, is_day: 0 },
  { latitude: 42.9, month: 12, elevation: 2115 });
assert.ok(wMountain.snowCover >= .5, 'Tourmalet froid = sol enneigé');
const wPlainWarm = World.weatherStateFromCurrent(
  { weather_code: 1, temperature_2m: 18, cloud_cover: 20, is_day: 1 },
  { latitude: 31.6, month: 12, elevation: 460 });
assert.equal(wPlainWarm.snowCover, 0);
// Saisons : hémisphères et tropiques
assert.equal(World.seasonFor(43, 1).key, 'hiver');
assert.equal(World.seasonFor(43, 4).key, 'printemps');
assert.equal(World.seasonFor(43, 10).key, 'automne');
assert.ok(World.seasonFor(43, 10).leafFall > .8, 'automne orangé/feuilles');
assert.ok(World.seasonFor(43, 1).bare > .8, 'hiver dénudé');
assert.equal(World.seasonFor(-33, 7).key, 'hiver');
assert.equal(World.seasonFor(-33, 1).key, 'ete');
assert.equal(World.seasonFor(5, 1).key, 'tropical');
assert.equal(World.seasonFor(-5, 7).bare, 0, 'tropiques sans faux hiver');
// Soleil daté : été plus haut et plus long que l’hiver, nuit polaire approchée
const sunSummerNoon = World.sunVector(12, 43, 172);
const sunWinterNoon = World.sunVector(12, 43, 355);
assert.ok(sunSummerNoon.elevation > sunWinterNoon.elevation + .5, 'soleil d’été bien plus haut');
assert.ok(World.sunVector(6, 43, 172).elevation > World.sunVector(6, 43, 355).elevation,
  'lever plus tôt en été');
assert.ok(World.sunVector(21, 43, 172, -2).elevation > 0, '21 h civile à Pau en été encore clair');
assert.ok(World.sunVector(21, 43, 355, -1).elevation < 0, 'soir d’hiver nuit');
assert.ok(World.sunVector(12, -33, 355).y < 0, 'midi au nord dans l’hémisphère sud');
assert.equal(World.dayOfYearFromISO('2026-12-24'), 358);
// États forcés complets
for (const setting of ['soleil', 'pluie', 'neige', 'brouillard', 'nuit']) {
  const st = World.forcedWeatherState(setting, { latitude: 43.3, month: 12 });
  assert.ok(st && st.source === 'forced' && st.season, 'forcé ' + setting);
}
assert.ok(World.forcedWeatherState('nuit', {}).forcedNight);
assert.ok(World.forcedWeatherState('neige', {}).snowCover > .8);
assert.ok(World.forcedWeatherState('brouillard', {}).visibility <= 300);
// Plafonds particules stricts, coût nul par beau temps
assert.equal(World.weatherParticleBudget('clear', 1, 1), 0);
assert.ok(World.weatherParticleBudget('rain', 1, 1) <= 150);
assert.ok(World.weatherParticleBudget('snow', 1, 1) <= 130);
assert.ok(World.weatherParticleBudget('rain', 1, .5) < World.weatherParticleBudget('rain', 1, 1));
// Adhérence en conduite : freinage et glisse ordonnés sec > pluie > neige > verglas
function brakingDistance(grip) {
  let st = { a: 0, vx: 30, vy: 0, boost: 0 }, dist = 0;
  for (let t = 0; t < 8 && Math.abs(st.vx) > .5; t += 1 / 60) {
    st = World.driveStep(st, { brake: true }, driveCar, { road: true, grip }, 1 / 60);
    dist += Math.abs(st.dx);
  }
  return dist;
}
const brakeDry = brakingDistance(1), brakeRain = brakingDistance(.75),
  brakeSnow = brakingDistance(.58), brakeIce = brakingDistance(.42);
assert.ok(brakeDry < brakeRain && brakeRain < brakeSnow && brakeSnow < brakeIce,
  'freinage allongé selon surface : ' + [brakeDry, brakeRain, brakeSnow, brakeIce].map(v => v.toFixed(0)).join('/'));
const snowDrift = simulateDrive({ steer: 1, gas: true, hand: true }, .7, null, { road: true, grip: .58 });
assert.ok(snowDrift.slip > rainDrift.slip, 'neige glisse plus que pluie');
const assistSnow = simulateDrive({ steer: .68, gas: true, assistDrift: true }, .9, null,
  { road: true, grip: .58 });
assert.ok(assistSnow.assistDrift, 'neige : seuil assisté encore abaissé');
// Activité et trafic selon météo
assert.ok(World.activityFactor(18.2, parisLike, { snow: true }).ped < evening.ped * .6,
  'neige vide les trottoirs');
assert.ok(World.activityFactor(18.2, parisLike, { fog: true }).traffic < evening.traffic,
  'brouillard ralentit la vie');
assert.ok(World.trafficSpeedForEdge({ highway: 'primary' }, ruralLike, .58) <
  World.trafficSpeedForEdge({ highway: 'primary' }, ruralLike, 1), 'trafic ralenti sur neige');

// Sols wet/wear (lot A) : sec discret, pluie trempée lisible, neige/verglas priment
const gsDry = World.groundSurfaceStyle(wClear);
assert.equal(gsDry.label, 'sol sec'); assert.equal(gsDry.puddleAlpha, 0);
assert.equal(gsDry.road, '#364448'); assert.ok(gsDry.sheenAlpha === 0);
const gsRain = World.groundSurfaceStyle(wRain);
assert.ok(gsRain.wet > .6 && gsRain.label === 'sol trempé', 'pluie = sol trempé');
assert.ok(gsRain.sheenAlpha > .25 && gsRain.puddleAlpha > .5 && gsRain.rippleAlpha > 0,
  'reflets, flaques et anneaux sous la pluie');
assert.ok(gsRain.wearAlpha > gsDry.wearAlpha && gsRain.markingAlpha < gsDry.markingAlpha,
  'usure révélée et marquage effacé quand mouillé');
assert.ok(gsRain.groundShade < 1 && gsRain.road !== gsDry.road, 'sols assombris');
const gsSnow = World.groundSurfaceStyle(wSnow);
assert.equal(gsSnow.label, 'neige'); assert.equal(gsSnow.road, '#9fb2b5');
const gsIce = World.groundSurfaceStyle(wIce);
assert.equal(gsIce.label, 'verglas');
const gsFog = World.groundSurfaceStyle(wFog);
assert.ok(gsFog.wet > 0 && gsFog.rippleAlpha === 0, 'brouillard humide sans anneaux');
assert.equal(World.groundSurfaceStyle(null).label, 'sol sec', 'état absent = sec sûr');
assert.equal(World.groundSurfaceStyle({ wetness: 5 }).wet, 1, 'wetness bornée');

console.log('OK world helpers: street labels, driving side, oneway, tiles, world address, tile cache, realistic buildings, IGN BD TOPO mapping/merge/fallback, drift/boost driving, real terrain, grade-separated bridges/tunnels, street life density/activity/caps/crossing/dodge, real weather/seasons/sun/grip, wet/wear ground style');
