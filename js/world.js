'use strict';
/*
 * OVERDRIVE — helpers « monde » purs et testables (aucun accès DOM).
 * Chargé avant js/main.js dans le navigateur (window.OverdriveWorld)
 * et importable sous Node pour les tests (module.exports).
 */
(function (global) {
  // ---- Noms de rues -------------------------------------------------------
  // Étiquette lisible d'un segment : nom OSM, sinon référence (A64, D817…).
  function streetLabel(edge) {
    if (!edge) return '';
    const name = String(edge.name || '').trim();
    if (name) return name;
    const ref = String(edge.ref || '').trim();
    return ref ? ref : '';
  }

  // Tronque proprement pour un panneau / une étiquette.
  function truncateLabel(text, maxChars) {
    const value = String(text || '').trim();
    const max = Math.max(4, maxChars || 28);
    if (value.length <= max) return value;
    return value.slice(0, max - 1).trimEnd() + '…';
  }

  /*
   * Choisit les panneaux à dessiner parmi des candidats
   * {x, y, labels:[...], distance} déjà projetés à l'écran.
   * Anti-collision simple : rectangles englobants, plus proches d'abord,
   * nombre maximal borné pour protéger les performances.
   */
  function selectStreetSigns(candidates, options) {
    const opts = options || {};
    const maxSigns = opts.maxSigns == null ? 6 : opts.maxSigns;
    const charWidth = opts.charWidth || 6.4;
    const lineHeight = opts.lineHeight || 15;
    const padding = opts.padding == null ? 8 : opts.padding;
    const placed = [];
    const sorted = (candidates || [])
      .filter(c => c && Array.isArray(c.labels) && c.labels.length)
      .slice()
      .sort((a, b) => (a.distance || 0) - (b.distance || 0));
    for (const candidate of sorted) {
      if (placed.length >= maxSigns) break;
      const labels = candidate.labels.slice(0, 2).map(l => truncateLabel(l, 30));
      const width = Math.max(...labels.map(l => l.length)) * charWidth + padding * 2;
      const height = labels.length * lineHeight + padding;
      const rect = {
        x: candidate.x - width / 2,
        y: candidate.y - height,
        width,
        height,
        labels,
        distance: candidate.distance || 0,
        node: candidate.node
      };
      const collides = placed.some(other =>
        rect.x < other.x + other.width + 6 &&
        rect.x + rect.width + 6 > other.x &&
        rect.y < other.y + other.height + 6 &&
        rect.y + rect.height + 6 > other.y);
      if (!collides) placed.push(rect);
    }
    return placed;
  }


  // ---- Sens de circulation ------------------------------------------------
  // Pays/territoires où l'on conduit à gauche (codes ISO 3166-1 alpha-2).
  const LEFT_HAND_COUNTRIES = new Set((
    'GB IE IM JE GG MT CY ' +              // Europe
    'JP AU NZ IN PK BD LK NP BT TH MY SG ID BN HK MO TL ' + // Asie-Pacifique
    'KE TZ UG ZM ZW BW NA ZA LS SZ MW MZ MU SC ' +          // Afrique
    'GY SR FK BM BS BB JM TT LC VC GD DM AG KN AI VG KY TC MS ' // Caraïbes/Atlantique
  ).trim().split(/\s+/));

  function drivingSideForCountry(countryCode) {
    const code = String(countryCode || '').trim().toUpperCase();
    return LEFT_HAND_COUNTRIES.has(code) ? 'left' : 'right';
  }

  /*
   * Sens unique OSM -> 0 (double sens), 1 (sens de la géométrie),
   * -1 (sens inverse de la géométrie).
   * Gère oneway=yes/true/1/-1/reverse/no, junction=roundabout et
   * l'implication motorway (sauf oneway=no explicite).
   */
  function parseOneway(tags) {
    const t = tags || {};
    const raw = String(t.oneway == null ? '' : t.oneway).trim().toLowerCase();
    if (raw === '-1' || raw === 'reverse') return -1;
    if (raw === 'yes' || raw === 'true' || raw === '1') return 1;
    if (raw === 'no' || raw === 'false' || raw === '0') return 0;
    if (String(t.junction || '').toLowerCase() === 'roundabout') return 1;
    if (/^motorway/.test(String(t.highway || ''))) return 1;
    return 0;
  }

  // Directions de circulation autorisées sur un segment {a,b,oneway}.
  function allowedDirections(edge) {
    if (!edge) return [];
    if (edge.oneway === 1) return [[edge.a, edge.b]];
    if (edge.oneway === -1) return [[edge.b, edge.a]];
    return [[edge.a, edge.b], [edge.b, edge.a]];
  }

  // Décalage latéral du trafic : +1 = côté droit du sens de marche
  // (convention historique du moteur), -1 = côté gauche.
  function trafficOffsetSign(countryCode) {
    return drivingSideForCountry(countryCode) === 'left' ? -1 : 1;
  }


  // ---- Streaming de tuiles --------------------------------------------------
  // Grille régulière en mètres monde, ancrée sur l'origine géographique
  // stable du territoire (0,0 = centre initial). Une tuile fait 1 km.
  const TILE_SIZE = 1000;

  function tileForPoint(point, size) {
    const s = size || TILE_SIZE;
    return { tx: Math.floor(point.x / s), ty: Math.floor(point.y / s) };
  }
  function tileKey(tx, ty) { return tx + ',' + ty; }
  function parseTileKey(key) {
    const [tx, ty] = String(key).split(',').map(Number);
    return { tx, ty };
  }
  function tileCenter(tx, ty, size) {
    const s = size || TILE_SIZE;
    return { x: (tx + .5) * s, y: (ty + .5) * s };
  }

  /*
   * Tuiles souhaitées autour du joueur : sa tuile et le voisinage 3x3,
   * recentré sur un point d'anticipation dans la direction de déplacement
   * (jusqu'à ~700 m à pleine vitesse), triées par priorité décroissante.
   */
  function desiredTiles(player, heading, speed, size) {
    const s = size || TILE_SIZE;
    const lookahead = Math.min(700, Math.abs(speed || 0) * 9);
    const focus = {
      x: player.x + Math.cos(heading || 0) * lookahead,
      y: player.y + Math.sin(heading || 0) * lookahead
    };
    const centers = [tileForPoint(player, s), tileForPoint(focus, s)];
    const wanted = new Map();
    for (const center of centers) {
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const tx = center.tx + dx, ty = center.ty + dy;
        const key = tileKey(tx, ty);
        if (wanted.has(key)) continue;
        const c = tileCenter(tx, ty, s);
        const distance = Math.hypot(c.x - focus.x, c.y - focus.y);
        const playerDistance = Math.hypot(c.x - player.x, c.y - player.y);
        wanted.set(key, { tx, ty, key, distance, playerDistance, priority: -distance - playerDistance * .35 });
      }
    }
    return [...wanted.values()].sort((a, b) => b.priority - a.priority);
  }

  // Emprise géographique [sud, ouest, nord, est] d'une tuile.
  // Convention moteur : x = (lon-lon0)*111320*cos, y = (lat0-lat)*111320.
  function tileGeoBounds(origin, tx, ty, size) {
    const s = size || TILE_SIZE;
    const cos = Math.max(.2, Math.abs(origin.cos || Math.cos(origin.lat * Math.PI / 180)));
    const north = origin.lat - (ty * s) / 111320;
    const south = origin.lat - ((ty + 1) * s) / 111320;
    const west = origin.lon + (tx * s) / (111320 * cos);
    const east = origin.lon + ((tx + 1) * s) / (111320 * cos);
    return [south, west, north, east];
  }

  // Tuiles intersectant une emprise monde {minX,minY,maxX,maxY}.
  function tilesIntersecting(bounds, size) {
    const s = size || TILE_SIZE;
    const out = [];
    const tx0 = Math.floor(bounds.minX / s), tx1 = Math.floor(bounds.maxX / s);
    const ty0 = Math.floor(bounds.minY / s), ty1 = Math.floor(bounds.maxY / s);
    for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) out.push(tileKey(tx, ty));
    return out;
  }

  /*
   * Tuiles candidates à l'éviction : chargées, loin du joueur,
   * les plus lointaines d'abord. Ne propose jamais une tuile proche.
   */
  function evictionCandidates(loadedKeys, player, minDistance, size) {
    const s = size || TILE_SIZE;
    return (loadedKeys || [])
      .map(key => {
        const { tx, ty } = parseTileKey(key);
        const c = tileCenter(tx, ty, s);
        return { key, distance: Math.hypot(c.x - player.x, c.y - player.y) };
      })
      .filter(t => t.distance > (minDistance || 3400))
      .sort((a, b) => b.distance - a.distance);
  }

  const api = { TILE_SIZE, tileForPoint, tileKey, parseTileKey, tileCenter, desiredTiles, tileGeoBounds, tilesIntersecting, evictionCandidates, streetLabel, truncateLabel, selectStreetSigns, LEFT_HAND_COUNTRIES, drivingSideForCountry, parseOneway, allowedDirections, trafficOffsetSign };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.OverdriveWorld = api;
})(typeof window !== 'undefined' ? window : globalThis);
