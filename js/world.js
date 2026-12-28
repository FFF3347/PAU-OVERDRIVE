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

  // ---- Franchissements dénivelés : ponts, tunnels, niveaux ---------------
  // Le niveau (« level ») est l'unité verticale du jeu : 0 = sol,
  // +1 = tablier de pont au-dessus d'une route au sol, -1 = tunnel sous
  // une route au sol, ±2 = échangeurs empilés. Il vient des tags OSM
  // bridge/tunnel/covered/layer (layer explicite prioritaire, sinon
  // déduit : pont +1, tunnel/couvert -1). La hauteur visuelle d'un
  // niveau est LEVEL_HEIGHT mètres, assez pour passer dessous en lisant
  // le dégagement, sans transformer les ponts en viaducs cartoon.
  const LEVEL_HEIGHT = 4.2;

  function structureFromTags(tags) {
    const t = tags || {};
    const yes = v => v != null && String(v).trim().toLowerCase() !== 'no' &&
      String(v).trim() !== '';
    const bridge = yes(t.bridge);
    const tunnel = yes(t.tunnel);
    const covered = yes(t.covered);
    let layer = null;
    if (t.layer != null && String(t.layer).trim() !== '') {
      const parsed = Number(String(t.layer).split(';')[0]);
      if (Number.isFinite(parsed)) layer = Math.max(-5, Math.min(5, parsed));
    }
    const level = layer != null ? layer : bridge ? 1 : (tunnel || covered) ? -1 : 0;
    const maxheightRaw = Number(String(t.maxheight == null ? '' : t.maxheight).replace(',', '.'));
    return {
      bridge, tunnel, covered, layer, level,
      bridgeType: bridge ? String(t.bridge) : '',
      tunnelType: tunnel ? String(t.tunnel) : '',
      maxheight: Number.isFinite(maxheightRaw) && maxheightRaw > 0 ? maxheightRaw : null
    };
  }

  // Niveau d'un segment déjà construit (tags ou champs du moteur).
  function edgeLevel(edge) {
    if (!edge) return 0;
    if (Number.isFinite(edge.level)) return edge.level;
    if (Number.isFinite(edge.layer)) return edge.layer;
    return edge.bridge ? 1 : (edge.tunnel || edge.covered) ? -1 : 0;
  }

  function isStructureEdge(edge) {
    // Un segment simplement tagué layer≠0 (tranchée, remblai) suit le
    // même profil : niveau plein au centre, raccords aux extrémités.
    return !!(edge && (edge.bridge || edge.tunnel || edge.covered || edgeLevel(edge) !== 0));
  }

  /*
   * Niveau de surface le long d'un segment, en continu (rampe).
   * edge.hA / edge.hB : niveau de jonction aux extrémités (calculé par
   * le moteur : approche au sol qui rejoint un pont = 1 au raccord,
   * portail de tunnel = 0, intérieur de tunnel = -1...).
   * - Segment ordinaire : le niveau ne s'écarte du sol que près d'une
   *   jonction dénivelée (rampe d'approche sur ~26 m), pas sur tout le
   *   segment : la route d'accès reste au sol jusqu'au pied du pont.
   * - Pont/tunnel : le niveau plein est atteint dès qu'on s'éloigne des
   *   extrémités (~16 m ou 35 % du segment), ce qui creuse le tunnel
   *   entre ses deux portails et tient le tablier à plat.
   */
  function edgeSurfaceLevel(edge, t) {
    if (!edge) return 0;
    const level = edgeLevel(edge);
    const hA = Number.isFinite(edge.hA) ? edge.hA : level;
    const hB = Number.isFinite(edge.hB) ? edge.hB : level;
    const length = Math.max(1, edge.l || 1);
    const tt = Math.max(0, Math.min(1, Number(t) || 0));
    const dA = tt * length, dB = (1 - tt) * length;
    const smooth = v => { const u = Math.max(0, Math.min(1, v)); return u * u * (3 - 2 * u); };
    const ramp = 26;
    const wA = smooth(1 - dA / ramp), wB = smooth(1 - dB / ramp);
    let surface = (hA * wA + hB * wB) / Math.max(1, wA + wB);
    if (isStructureEdge(edge)) {
      const reach = Math.min(16, length * .35) || 1;
      const r = smooth(Math.min(dA, dB) / reach);
      surface = surface * (1 - r) + level * r;
    }
    return surface;
  }

  /*
   * Choix de la route courante parmi des candidates {edge, dist, t,
   * surfaceLevel} : la proximité en plan ne suffit pas à un croisement
   * dénivelé (les deux axes sont à distance ~0). Le niveau courant du
   * véhicule est une continuité verticale : s'écarter d'un niveau coûte
   * l'équivalent de ~9 m de distance latérale, donc on reste sur sa
   * route sous/sur le pont tant qu'elle est à portée de chaussée.
   * Le cap aide aussi : un axe perpendiculaire au déplacement est
   * pénalisé quand on roule, ce qui stabilise le choix aux croisements.
   * current = {level, heading, speed, edge} ; level null = pas
   * d'historique (apparition), on prend alors le plus proche en plan.
   */
  function pickRoad(candidates, current) {
    const cur = current || {};
    const hasLevel = Number.isFinite(cur.level);
    let best = null, bestScore = Infinity;
    for (const candidate of candidates || []) {
      const edge = candidate.edge;
      if (!edge) continue;
      const dist = candidate.dist;
      if (!(dist < edge.width * .75 + 2)) continue;
      let score = dist;
      if (hasLevel) {
        const surface = Number.isFinite(candidate.surfaceLevel)
          ? candidate.surfaceLevel : edgeLevel(edge);
        score += Math.abs(surface - cur.level) * 9;
      }
      if (cur.edge && edge === cur.edge) score -= 2.5; // inertie
      if (Number.isFinite(cur.heading) && (cur.speed || 0) > 3 && edge.A && edge.B) {
        const axis = Math.atan2(edge.B.y - edge.A.y, edge.B.x - edge.A.x);
        const align = Math.abs(Math.cos(cur.heading - axis));
        score += (1 - align) * 5;
      }
      if (score < bestScore) { bestScore = score; best = candidate; }
    }
    return best;
  }

  /*
   * Deux nœuds de même position mais de niveaux différents ne sont
   * raccordés (rampe) que si leurs routes se prolongent : directions
   * sortantes à peu près opposées (continuation) ou même nom/référence
   * sans angle franc. Un croisement dénivelé perpendiculaire ne crée
   * donc aucun virage fantôme entre le pont et la route du dessous.
   * dirsA/dirsB : vecteurs unitaires sortants des segments incidents.
   */
  function levelConnectorAllowed(dirsA, dirsB, sameRoad) {
    for (const a of dirsA || []) for (const b of dirsB || []) {
      const dot = a.x * b.x + a.y * b.y;
      if (dot < -.35) return true;              // continuation franche
      if (sameRoad && dot < .2) return true;    // même route, coude doux
    }
    return false;
  }

  // Niveau de jonction d'un raccord : le pont impose son niveau au
  // raccord d'approche, le portail de tunnel reste au sol, l'intérieur
  // d'un tunnel garde son niveau négatif.
  function junctionLevel(levels) {
    const vals = (levels || []).filter(Number.isFinite);
    if (!vals.length) return 0;
    return Math.max(...vals);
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

  // ---- Adresse mondiale : zone en kilomètres, antiméridien ----------------
  // Longitudes « déroulées » : une emprise peut dépasser ±180 (ouest < est
  // toujours), la projection utilise lonDelta pour rester continue.
  function normalizeLon(lon) {
    return ((Number(lon) + 540) % 360) - 180;
  }
  function lonDelta(lon, reference) {
    return normalizeLon(Number(lon) - Number(reference));
  }
  // Emprise [sud, ouest, nord, est] de widthKm × heightKm autour d'un point.
  function boundsAroundKm(lat, lon, widthKm, heightKm) {
    const la = Math.max(-85, Math.min(85, Number(lat) || 0));
    const lo = normalizeLon(lon);
    const w = Math.max(.2, Math.min(60, Number(widthKm) || 3));
    const h = Math.max(.2, Math.min(60, Number(heightKm) || w));
    const halfLat = (h / 2) / 111.32;
    const cos = Math.max(.12, Math.abs(Math.cos(la * Math.PI / 180)));
    const halfLon = Math.min(180, (w / 2) / (111.32 * cos));
    return [Math.max(-85, la - halfLat), lo - halfLon, Math.min(85, la + halfLat), lo + halfLon];
  }
  function boundsSizeKm(bounds) {
    const [s, w, n, e] = bounds;
    const midLat = (s + n) / 2;
    return {
      heightKm: (n - s) * 111.32,
      widthKm: (e - w) * 111.32 * Math.max(.12, Math.abs(Math.cos(midLat * Math.PI / 180)))
    };
  }
  function crossesAntimeridian(bounds) {
    return bounds[1] < -180 || bounds[3] > 180;
  }
  // Découpe une emprise déroulée en boîtes normalisées acceptées par Overpass.
  function splitBoundsForOverpass(bounds) {
    const [s, w, n, e] = bounds;
    if (!crossesAntimeridian(bounds)) return [[s, w, n, e]];
    if (e - w >= 360) return [[s, -180, n, 180]];
    const boxes = [];
    let start = w;
    while (start < e) {
      const segStart = normalizeLon(start);
      const room = 180 - segStart;
      const segEnd = Math.min(e, start + room);
      boxes.push([s, segStart, n, segStart + (segEnd - start)]);
      start = segEnd;
    }
    return boxes.filter(b => b[3] > b[1]);
  }

  // Résultat Nominatim -> lieu exploitable par l'UI (désambiguïsation).
  function parsePlaceResult(item) {
    if (!item) return null;
    const lat = Number(item.lat), lon = Number(item.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    const a = item.address || {};
    const label = String(item.display_name || item.name || '').trim();
    const locality = a.city || a.town || a.village || a.municipality || a.county || a.state || '';
    const detail = [a.postcode, locality, a.country].filter(Boolean).join(' · ');
    return {
      label, detail, lat, lon,
      countryCode: String(a.country_code || '').toUpperCase(),
      country: a.country || '', postcode: a.postcode || '', locality,
      type: item.type || '', osmType: item.osm_type || '', osmId: item.osm_id || null
    };
  }
  function placeKey(place) {
    if (!place) return '';
    return Number(place.lat).toFixed(5) + ',' + Number(place.lon).toFixed(5);
  }
  function upsertRecentPlace(list, place, max) {
    const key = placeKey(place);
    const out = [place, ...(list || []).filter(p => placeKey(p) !== key)];
    return out.slice(0, max || 8);
  }
  function toggleFavoritePlace(list, place, max) {
    const key = placeKey(place);
    const current = list || [];
    if (current.some(p => placeKey(p) === key)) return current.filter(p => placeKey(p) !== key);
    return [place, ...current].slice(0, max || 12);
  }

  // Fuseau approximatif sans API : décalage solaire par longitude, au format
  // Etc/GMT accepté par Intl (signe inversé, convention POSIX).
  function approxTimezoneForLon(lon) {
    const offset = Math.max(-12, Math.min(14, Math.round(normalizeLon(lon) / 15)));
    if (offset === 0) return 'Etc/GMT';
    return 'Etc/GMT' + (offset > 0 ? '-' : '+') + Math.abs(offset);
  }

  // ---- Persistance des tuiles streamées ------------------------------------
  // Clé stable par emprise géographique de la tuile (arrondie à ~1 m).
  function tileCacheKey(geoBounds) {
    return 'tile3:' + geoBounds.map(v => Number(v).toFixed(5)).join(',');
  }
  /*
   * Élagage du cache tuiles : entrées {key,cachedAt,bytes}. Renvoie les clés
   * à supprimer (expirées d'abord, puis plus anciennes au-delà des plafonds).
   */
  function pruneTileEntries(entries, options) {
    const opts = options || {};
    const now = opts.now || Date.now();
    const ttl = opts.ttlMs || 14 * 24 * 60 * 60 * 1000;
    const maxEntries = opts.maxEntries || 120;
    const maxBytes = opts.maxBytes || 40 * 1024 * 1024;
    const sorted = [...(entries || [])].sort((a, b) => (b.cachedAt || 0) - (a.cachedAt || 0));
    const remove = [];
    let kept = 0, bytes = 0;
    for (const entry of sorted) {
      const expired = now - (entry.cachedAt || 0) > ttl;
      if (expired || kept >= maxEntries || bytes + (entry.bytes || 0) > maxBytes) {
        remove.push(entry.key);
      } else {
        kept++; bytes += entry.bytes || 0;
      }
    }
    return remove;
  }

  // ---- Bâtiments réalistes -------------------------------------------------
  // Hash stable (FNV-1a) : le même bâtiment garde toujours le même style,
  // entre parties, rechargements et tuiles streamées.
  function stableHash(value) {
    const text = String(value == null ? '' : value);
    let hash = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return hash >>> 0;
  }
  function hash01(value) { return stableHash(value) / 4294967296; }
  function pickStable(list, seed) { return list[stableHash(seed) % list.length]; }

  const NAMED_COLORS = { white:'#f2efe8', black:'#2b2b2e', grey:'#8d9299', gray:'#8d9299', silver:'#c0c4c8', red:'#a8442f', brown:'#7a5238', orange:'#c97a3d', yellow:'#d9b84a', beige:'#d8c6a5', cream:'#efe3c8', pink:'#d9a0a8', blue:'#4a6b8a', green:'#5d7a52', slate:'#4c5866', terracotta:'#b06a48' };
  function parseCssColor(value) {
    const raw = String(value || '').trim().toLowerCase();
    if (!raw) return null;
    if (NAMED_COLORS[raw]) return NAMED_COLORS[raw];
    const hex = raw.replace(/^#/, '');
    if (/^[0-9a-f]{6}$/.test(hex)) return '#' + hex;
    if (/^[0-9a-f]{3}$/.test(hex)) return '#' + hex.split('').map(c => c + c).join('');
    return null;
  }
  function shadeHex(hex, factor) {
    const color = parseCssColor(hex) || '#999999';
    const n = parseInt(color.slice(1), 16);
    const channel = shift => Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * factor)));
    return '#' + [channel(16), channel(8), channel(0)].map(v => v.toString(16).padStart(2, '0')).join('');
  }

  function normalizeMaterial(value, fallback) {
    const raw = String(value || '').trim().toLowerCase();
    if (/brick/.test(raw)) return 'brick';
    if (/stone|limestone|granite|marble/.test(raw)) return 'stone';
    if (/glass|mirror/.test(raw)) return 'glass';
    if (/metal|steel|aluminium|aluminum|zinc|copper/.test(raw)) return 'metal';
    if (/tile|terracotta|ceramic|clay/.test(raw)) return 'tiles';
    if (/slate/.test(raw)) return 'slate';
    if (/concrete|cement/.test(raw)) return 'concrete';
    if (/wood|timber/.test(raw)) return 'wood';
    if (/grass|green|vegetat/.test(raw)) return 'vegetal';
    if (/gravel|asphalt|bitumen|felt|tar/.test(raw)) return 'gravel';
    if (/plaster|render|stucco/.test(raw)) return 'plaster';
    return fallback;
  }
  function normalizeRoofShape(value, fallback) {
    const raw = String(value || '').trim().toLowerCase();
    if (/flat/.test(raw)) return 'flat';
    if (/hipped|half-hipped|pyramidal/.test(raw)) return 'hipped';
    if (/gabled|gambrel|mansard|saltbox|round|onion|dome/.test(raw)) return 'gabled';
    if (/skillion|shed|lean/.test(raw)) return 'skillion';
    return fallback;
  }

  /*
   * Style d'un bâtiment depuis ses tags OSM, avec replis déterministes.
   * seedKey identifie l'empreinte (coordonnées arrondies) : stable partout.
   */
  function buildingStyle(tags, seedKey, context) {
    const t = tags || {};
    const ctx = context || {};
    const seed = String(seedKey || t['addr:street'] || t.name || 'building');
    const type = String(t.building || 'yes').trim().toLowerCase();
    const levels = Math.max(0, Math.min(24, Math.round(Number(t['building:levels']) || 0) || 0)); // 0 = inconnu, déduit de la hauteur
    const roofLevels = Math.max(0, Math.min(4, Math.round(Number(t['roof:levels']) || 0) || 0));
    const height = Number(ctx.height) || Number(t.height) || 0;
    const effectiveLevels = levels || (height ? Math.max(1, Math.round(height / 3)) : 0);
    const area = Number(ctx.area) || 0; // m², 0 = inconnu
    const aspect = Number(ctx.aspect) || 0; // grand côté / petit côté, 0 = inconnu
    const country = String(ctx.countryCode || '').trim().toUpperCase();
    const latitude = Number(ctx.latitude), longitude = Number(ctx.longitude);
    const houseLike = /^(house|detached|semidetached_house|terrace|bungalow|cabin|farm|residential)$/.test(type);
    const apartmentLike = /^(apartments|dormitory|hotel|residential)$/.test(type) || effectiveLevels >= 4;
    const commercial = /^(commercial|retail|supermarket|office|industrial|warehouse|hangar|manufacture)$/.test(type) || !!(t.shop || t.amenity);
    const church = /^(church|cathedral|chapel|mosque|temple|synagogue)$/.test(type);
    const small = /^(garage|garages|shed|hut|roof|carport|barn|stable|service)$/.test(type);

    /*
     * Toit en pente par défaut : en France, l'immense majorité des
     * toitures d'habitat sont en pente 2 ou 4 pans, mais OSM ne le dit
     * presque jamais (à Pau, 94,5 % des bâtiments sont building=yes et
     * seuls 62 sur 31 008 portent roof:shape). Sans tag explicite, on
     * devine donc « pente » pour l'habitat bas et moyen et les bâtiments
     * non typés de taille raisonnable, et on ne garde le plat que pour
     * les cas réellement plats : tours, grands volumes commerciaux /
     * industriels, très grandes empreintes, matériau plat explicite.
     */
    const flatType = /^(industrial|warehouse|hangar|manufacture|supermarket|parking|greenhouse|sports_hall|grandstand|transformer_tower|ruins|construction|roof|hospital)$/.test(type);
    const modernCommercial = /^(commercial|retail|office)$/.test(type) && (area === 0 || area >= 350 || effectiveLevels >= 4);
    const tower = effectiveLevels >= 8 || height >= 25;
    const hugeFootprint = area >= 1400 && !church;
    const largeFootprint = area >= 800 && !houseLike && !church;
    const explicitFlatMaterial = /^(gravel|vegetal)$/.test(normalizeMaterial(t['roof:material'], ''));
    const pitchedByDefault = !flatType && !modernCommercial && !tower && !hugeFootprint && !explicitFlatMaterial &&
      !(largeFootprint && hash01(seed + ':bigflat') < .8);
    // 2 pans (gabled) si l'empreinte est allongée, 4 pans (hipped) si
    // elle est proche du carré, comme les pavillons français ; mélange
    // déterministe quand l'empreinte est inconnue.
    const pitchedShape = () => {
      if (church) return 'gabled';
      if (small && area > 0 && area < 25 && hash01(seed + ':shed') < .45) return 'skillion';
      if (aspect >= 1.45) return hash01(seed + ':pans') < .82 ? 'gabled' : 'hipped';
      if (aspect > 0 && aspect < 1.2) return hash01(seed + ':pans') < .72 ? 'hipped' : 'gabled';
      return hash01(seed + ':pans') < .55 ? 'gabled' : 'hipped';
    };
    let roofShape = pitchedByDefault ? pitchedShape() : 'flat';
    // Hauteur de toit mesurée (IGN : altitude max-min du toit) : un
    // faîtage net prouve la pente, une différence nulle prouve le plat.
    const measuredRoofHeight = t['roof:height'] != null && t['roof:height'] !== '' && Number.isFinite(Number(t['roof:height'])) ? Number(t['roof:height']) : null;
    // Seuil Isard/BD TOPO : sous 0,5 m d'écart égout→faîtage, toit plat ;
    // au-delà, la pente mesurée fait foi, sans plancher cartoon.
    if (!t['roof:shape'] && measuredRoofHeight != null && measuredRoofHeight >= .5 && !tower) roofShape = pitchedShape();
    if (!t['roof:shape'] && measuredRoofHeight != null && measuredRoofHeight < .5) roofShape = 'flat';
    roofShape = normalizeRoofShape(t['roof:shape'], roofShape);
    // Matériau par défaut selon le lieu : tuiles terre cuite dans le
    // Sud-Ouest (Pau), ardoise au nord/ouest de la France, zinc pour
    // l'immeuble parisien, tuiles ailleurs en zone tempérée.
    const inParis = country === 'FR' && latitude > 48.6 && latitude < 49.1 && longitude > 2 && longitude < 2.7;
    const slateFrance = country === 'FR' && Number.isFinite(latitude) && (latitude >= 47 || (longitude < -1 && latitude >= 45.8));
    const defaultRoofMaterial = church ? 'slate'
      : roofShape === 'flat' ? pickStable(['gravel', 'gravel', 'vegetal', 'metal'], seed + ':roofmat')
      : inParis && (apartmentLike || effectiveLevels >= 4) ? pickStable(['metal', 'metal', 'metal', 'slate'], seed + ':roofmat')
      : slateFrance ? pickStable(['slate', 'slate', 'slate', 'tiles', 'metal'], seed + ':roofmat')
      : country === 'FR' || !country ? pickStable(['tiles', 'tiles', 'tiles', 'tiles', 'tiles', 'tiles', 'tiles', 'tiles', 'slate', 'metal'], seed + ':roofmat')
      : pickStable(['tiles', 'tiles', 'tiles', 'slate', 'metal'], seed + ':roofmat');
    const roofMaterial = normalizeMaterial(t['roof:material'], defaultRoofMaterial);
    const facadeMaterial = normalizeMaterial(t['building:material'], commercial && levels >= 5 ? 'glass' : pickStable(['plaster', 'plaster', 'brick', 'stone', 'concrete'], seed + ':facade'));
    const facadePalettes = {
      plaster: ['#f0d9a8', '#e8c48f', '#f6e7c3', '#e0b48f', '#eec9ae', '#d9c08a'],
      brick: ['#c25e3e', '#a84a30', '#cf7048', '#b85538'],
      stone: ['#d3bd8f', '#c2a878', '#dec79c'],
      concrete: ['#b9beb8', '#a3aaa4', '#c7ccc4'],
      glass: ['#57a8c8', '#3f8fb5', '#74bcd4'],
      wood: ['#9a7350', '#86603f', '#a9835c'],
      metal: ['#8d979e', '#7c878f']
    };
    const roofPalettes = {
      tiles: ['#c85a38', '#b04a2e', '#d66a42', '#a03e28'],
      slate: ['#46586e', '#38485e', '#546a82'],
      metal: ['#7e8a90', '#6d7a80', '#93a0a4'],
      gravel: ['#8b8b84', '#7d7f78', '#97958b'],
      vegetal: ['#5da24e', '#4c8c40'],
      wood: ['#7a5c40', '#6b4f36'],
      concrete: ['#8f918c', '#82847f']
    };
    // Provenance façon OpenGeoWorld : mapped = tag OSM présent,
    // generated = déduit/deviné par le jeu (désactivable à terme).
    const ign = ctx.source === 'IGN' || t['source:building'] === 'IGN BD TOPO';
    const provenance = {
      facadeColor: parseCssColor(t['building:colour'] || t['building:color']) ? 'mapped' : 'generated',
      roofColor: parseCssColor(t['roof:colour'] || t['roof:color']) ? 'mapped' : 'generated',
      facadeMaterial: t['building:material'] ? 'mapped' : 'generated',
      roofMaterial: t['roof:material'] ? 'mapped' : 'generated',
      roofShape: t['roof:shape'] ? 'mapped' : measuredRoofHeight != null ? 'measured' : 'generated',
      roofHeight: measuredRoofHeight != null ? 'measured' : 'generated',
      levels: levels ? (ign ? 'measured' : 'mapped') : 'estimated',
      height: Number(t.height) ? 'measured' : levels ? 'estimated' : 'generated',
      type: ign && type !== 'yes' ? 'mapped' : type !== 'yes' ? 'mapped' : 'generated',
      footprint: ign ? 'measured' : 'mapped'
    };
    return {
      type, seed: stableHash(seed), levels, roofLevels, houseLike, apartmentLike, commercial, church, small, provenance,
      roofShape, roofMaterial, facadeMaterial,
      facadeColor: parseCssColor(t['building:colour'] || t['building:color']) || pickStable(facadePalettes[facadeMaterial] || facadePalettes.plaster, seed + ':facadecolor'),
      roofColor: parseCssColor(t['roof:colour'] || t['roof:color']) || pickStable(roofPalettes[roofMaterial] || roofPalettes.tiles, seed + ':roofcolor'),
      roofHeight: Math.max(0, Math.min(15, measuredRoofHeight || 0)),
      roofMeasured: measuredRoofHeight != null,
      groundUse: t.shop ? 'shop' : t.amenity ? 'amenity' : commercial ? 'commercial' : houseLike ? 'house' : 'residential',
      litRatio: .35 + hash01(seed + ':lit') * .4
    };
  }

  /*
   * Soleil approximatif depuis l'heure locale et la latitude.
   * Coordonnées monde : x vers l'est, y vers le sud. Le vecteur pointe
   * vers le soleil ; elevation < 0 la nuit.
   */
  function sunVector(hour, latitude, dayOfYear, solarOffsetHours) {
    // solarOffsetHours = longitude/15 - décalage UTC du fuseau :
    // à Pau en été, 21 h civile ≈ 19 h solaire, encore clair.
    const h = ((Number(hour) || 0) + (Number(solarOffsetHours) || 0) % 24 + 24) % 24;
    const latDeg = Math.max(-85, Math.min(85, Number(latitude) || 0));
    const lat = latDeg * Math.PI / 180;
    // Déclinaison solaire selon le jour de l'année (défaut : équinoxe,
    // comportement historique proche).
    const doy = Number.isFinite(Number(dayOfYear)) && dayOfYear != null
      ? Math.max(1, Math.min(366, Number(dayOfYear))) : 80;
    const decl = -23.44 * Math.PI / 180 *
      Math.cos(2 * Math.PI * (doy + 10) / 365);
    const hourAngle = (h - 12) * 15 * Math.PI / 180;
    const sinEl = Math.sin(lat) * Math.sin(decl) +
      Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
    const elevation = Math.asin(Math.max(-1, Math.min(1, sinEl)));
    // Azimut depuis le nord, sens horaire ; midi au sud dans
    // l'hémisphère nord, au nord dans l'hémisphère sud.
    const cosAz = (Math.sin(decl) - Math.sin(elevation) * Math.sin(lat)) /
      Math.max(.0001, Math.cos(elevation) * Math.cos(lat));
    let azimuth = Math.acos(Math.max(-1, Math.min(1, cosAz)));
    if (hourAngle > 0) azimuth = 2 * Math.PI - azimuth;
    const cosEl = Math.cos(elevation);
    return {
      // Monde : x est, y sud. Le vecteur pointe vers le soleil.
      x: Math.sin(azimuth) * cosEl,
      y: -Math.cos(azimuth) * cosEl,
      z: Math.sin(elevation),
      elevation,
      azimuth,
      declination: decl,
      isDay: elevation > -.01,
      dusk: Math.abs(elevation) <= .16
    };
  }
  // Facteur d'éclairage d'une face de normale horizontale (nx, ny).
  function faceShade(nx, ny, sun) {
    if (!sun || !sun.isDay) return .72;
    const len = Math.hypot(nx, ny) || 1;
    const dot = (nx / len) * sun.x + (ny / len) * sun.y;
    return Math.max(.58, Math.min(1.16, .86 + dot * .34 * Math.min(1, sun.z * 2.2)));
  }

  /*
   * Plan de toiture : faîtage le long du grand axe de l'empreinte.
   * L'axe vient du rectangle orienté minimal (angles des murs), pas
   * d'une PCA qui part en diagonale sur les maisons quasi-carrées.
   * Rectangles, quasi-rectangles et empreintes en L/T acceptés ; repli
   * plat seulement si l'empreinte est minuscule ou très irrégulière.
   * Coordonnées monde {x, y}.
   */
  function roofPlan(poly, shape) {
    if (!Array.isArray(poly) || poly.length < 3 || shape === 'flat') return { kind: 'flat', ridge: null };
    let best = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < .8) continue;
      const axis = { x: dx / len, y: dy / len };
      const perp = { x: -axis.y, y: axis.x };
      let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
      for (const p of poly) {
        const u = p.x * axis.x + p.y * axis.y, v = p.x * perp.x + p.y * perp.y;
        if (u < uMin) uMin = u; if (u > uMax) uMax = u;
        if (v < vMin) vMin = v; if (v > vMax) vMax = v;
      }
      const area = (uMax - uMin) * (vMax - vMin);
      if (!best || area < best.area) best = { axis, perp, uMin, uMax, vMin, vMax, area };
    }
    if (!best) return { kind: 'flat', ridge: null };
    let { axis, perp, uMin, uMax, vMin, vMax } = best;
    // Grand axe = plus grande dimension du rectangle orienté.
    if (vMax - vMin > uMax - uMin) {
      const oldAxis = axis; axis = perp; perp = { x: -oldAxis.x, y: -oldAxis.y };
      const ou = [uMin, uMax]; uMin = vMin; uMax = vMax; vMin = -ou[1]; vMax = -ou[0];
    }
    const along = (uMax - uMin) / 2, across = (vMax - vMin) / 2;
    if (across < .75 || along < 1) return { kind: 'flat', ridge: null };
    // Empreintes en L/T acceptées : repli plat seulement si l'empreinte
    // remplit très peu son rectangle orienté (forme vraiment
    // irrégulière, où un faîtage unique serait absurde).
    let signedArea = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      signedArea += p.x * q.y - q.x * p.y;
    }
    const coverage = Math.abs(signedArea / 2) / Math.max(1, 4 * along * across);
    if (coverage < .2) return { kind: 'flat', ridge: null };
    const uMid = (uMin + uMax) / 2, vMid = (vMin + vMax) / 2;
    const cx = axis.x * uMid + perp.x * vMid, cy = axis.y * uMid + perp.y * vMid;
    // Faîtage : presque jusqu'aux pignons en 2 pans, raccourci d'environ
    // la demi-largeur en 4 pans (croupes à ~45°).
    const ridgeHalf = shape === 'hipped' ? Math.max(0, along - across) : Math.max(0, along - .35);
    return {
      kind: shape,
      center: { x: cx, y: cy },
      axis,
      across,
      along,
      coverage,
      ridge: [
        { x: cx - axis.x * ridgeHalf, y: cy - axis.y * ridgeHalf },
        { x: cx + axis.x * ridgeHalf, y: cy + axis.y * ridgeHalf }
      ]
    };
  }

  /*
   * Maillage de toiture robuste pour empreinte quelconque.
   *
   * L'ancien rendu reliait les sommets situés d'un même côté du
   * faîtage en un seul polygone : dès que l'empreinte n'était pas un
   * rectangle (L, longiligne, cadastre irrégulier), les pans se
   * croisaient en papillon et ne couvraient pas les murs.
   *
   * Ici, l'empreinte (élargie d'un débord régulier) est découpée en
   * tranches perpendiculaires à l'axe du toit, aux abscisses de tous
   * ses sommets : chaque tranche intersecte le polygone en intervalles
   * exacts, subdivisés puis triangulés. La hauteur d'un point est
   * fonction de sa distance aux égouts (4 pans : tous les bords ;
   * 2 pans : les bords parallèles à l'axe, les pignons restent
   * verticaux), plafonnée à la hauteur de toit. Le faîtage émerge de
   * ce champ de hauteur, suit les ailes en L/T et ne peut pas croiser :
   * chaque triangle est dans l'empreinte, leur union la couvre
   * exactement, et seules les arêtes de changement de pente sont
   * retournées pour l'encrage.
   */
  function cleanPolygon(poly) {
    const pts = [];
    for (const p of poly || []) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 1e-6) pts.push({ x: p.x, y: p.y });
    }
    if (pts.length > 1 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) <= 1e-6) pts.pop();
    return pts;
  }
  function polygonSignedArea(poly) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      area += p.x * q.y - q.x * p.y;
    }
    return area / 2;
  }
  function segmentsCross(a, b, c, d) {
    const orient = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
    const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
    return ((o1 > 1e-9 && o2 < -1e-9) || (o1 < -1e-9 && o2 > 1e-9)) &&
      ((o3 > 1e-9 && o4 < -1e-9) || (o3 < -1e-9 && o4 > 1e-9));
  }
  function polygonIsSimple(poly) {
    const n = poly.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        if (segmentsCross(poly[i], poly[(i + 1) % n], poly[j], poly[(j + 1) % n])) return false;
      }
    }
    return true;
  }
  // Débord régulier : décalage de chaque mur vers l'extérieur, coins
  // en onglet borné (biseau si l'onglet part trop loin). Repli sur
  // l'empreinte d'origine si le résultat n'est pas un polygone simple
  // plausible (concavité trop étroite pour le débord demandé).
  function offsetPolygon(poly, distance) {
    const pts = cleanPolygon(poly);
    if (pts.length < 3 || !distance) return pts;
    const area = polygonSignedArea(pts);
    if (!area) return pts;
    const normals = pts.map((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1;
      return area > 0 ? { x: dy / len, y: -dx / len } : { x: -dy / len, y: dx / len };
    });
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = (i + pts.length - 1) % pts.length;
      const n1 = normals[prev], n2 = normals[i];
      const p = pts[i];
      const a = { x: p.x + n1.x * distance, y: p.y + n1.y * distance };
      const b = { x: p.x + n2.x * distance, y: p.y + n2.y * distance };
      const d1 = { x: pts[i].x - pts[prev].x, y: pts[i].y - pts[prev].y };
      const d2 = { x: pts[(i + 1) % pts.length].x - p.x, y: pts[(i + 1) % pts.length].y - p.y };
      const denom = d1.x * d2.y - d1.y * d2.x;
      let miter = null;
      if (Math.abs(denom) > 1e-9) {
        const t = ((b.x - a.x) * d2.y - (b.y - a.y) * d2.x) / denom;
        miter = { x: a.x + d1.x * t, y: a.y + d1.y * t };
      }
      if (miter && Math.hypot(miter.x - p.x, miter.y - p.y) <= Math.abs(distance) * 3) out.push(miter);
      else out.push(a, b);
    }
    const cleaned = cleanPolygon(out);
    const outArea = polygonSignedArea(cleaned);
    if (cleaned.length < 3 || Math.sign(outArea) !== Math.sign(area)) return pts;
    const ratio = Math.abs(outArea) / Math.abs(area);
    if (distance > 0 && (ratio < 1 || ratio > 1.8)) return pts;
    if (distance < 0 && (ratio > 1 || ratio < .25)) return pts;
    return polygonIsSimple(cleaned) ? cleaned : pts;
  }
  function pointSegmentDistance(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
    return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
  }

  function roofMesh(poly, shape, roofH, options) {
    const opts = options || {};
    const footprint = cleanPolygon(poly);
    const plan = roofPlan(footprint, shape);
    const overhang = opts.overhang == null ? .35 : opts.overhang;
    const outline = offsetPolygon(footprint, overhang);
    if (plan.kind === 'flat' || !(roofH > 0)) {
      return {
        kind: 'flat', outline, faces: [{ pts: outline.map(p => ({ x: p.x, y: p.y, h: 0 })) }],
        creases: [], boundary: [], apex: null, axis: plan.axis || { x: 1, y: 0 },
        across: plan.across || 0, along: plan.along || 0, coverage: plan.coverage || 1, areaRatio: 1
      };
    }
    const axis = plan.axis, perp = { x: -axis.y, y: axis.x };
    const uv = outline.map(p => ({ u: p.x * axis.x + p.y * axis.y, v: p.x * perp.x + p.y * perp.y }));
    const uValues = uv.map(p => p.u), vValues = uv.map(p => p.v);
    const uMin = Math.min(...uValues), uMax = Math.max(...uValues);
    const vMin = Math.min(...vValues), vMax = Math.max(...vValues);
    const vMid = (vMin + vMax) / 2;
    const slope = roofH / Math.max(.8, plan.across);
    // Égouts : bords à peu près parallèles à l'axe en 2 pans (les
    // pignons, perpendiculaires, ne font pas chuter la hauteur) ;
    // tous les bords en 4 pans.
    const edges = outline.map((p, i) => ({ a: p, b: outline[(i + 1) % outline.length] }));
    let eaveEdges = edges;
    if (plan.kind === 'gabled') {
      const parallel = edges.filter(e => {
        const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, len = Math.hypot(dx, dy) || 1;
        return Math.abs((dx * axis.x + dy * axis.y) / len) > .5;
      });
      if (parallel.length) eaveEdges = parallel;
    }
    const heightAt = p => {
      if (plan.kind === 'skillion') {
        const v = p.x * perp.x + p.y * perp.y;
        return roofH * Math.max(0, Math.min(1, (v - vMin) / Math.max(.1, vMax - vMin)));
      }
      let d = Infinity;
      for (const e of eaveEdges) d = Math.min(d, pointSegmentDistance(p, e.a, e.b));
      return Math.min(roofH, slope * d);
    };
    const stepU = opts.stepU || 2.4, stepV = opts.stepV || 1.8;
    // Abscisses de coupe : tous les sommets, subdivisées si trop espacées.
    const critical = [...new Set(uValues.map(u => Math.round(u * 1e4) / 1e4))].sort((a, b) => a - b);
    const cuts = [];
    for (let i = 0; i < critical.length; i++) {
      if (i) {
        const span = critical[i] - critical[i - 1];
        const extra = Math.floor(span / stepU);
        for (let k = 1; k <= extra; k++) cuts.push(critical[i - 1] + span * k / (extra + 1));
      }
      cuts.push(critical[i]);
    }
    const vAtEdge = (edgeIndex, u) => {
      const a = uv[edgeIndex], b = uv[(edgeIndex + 1) % uv.length];
      const t = Math.abs(b.u - a.u) < 1e-9 ? 0 : Math.max(0, Math.min(1, (u - a.u) / (b.u - a.u)));
      return a.v + (b.v - a.v) * t;
    };
    const faces = [];
    let apex = null;
    const vertex = (u, v) => {
      const p = { x: axis.x * u + perp.x * v, y: axis.y * u + perp.y * v };
      const vertex3 = { x: p.x, y: p.y, h: heightAt(p) };
      if (!apex || vertex3.h > apex.h) apex = vertex3;
      return vertex3;
    };
    const addFace = pts => {
      const area2 = Math.abs((pts[1].x - pts[0].x) * (pts[2].y - pts[0].y) - (pts[2].x - pts[0].x) * (pts[1].y - pts[0].y)) / 2;
      if (area2 < 1e-4) return;
      const ux = pts[1].x - pts[0].x, uy = pts[1].y - pts[0].y, uz = pts[1].h - pts[0].h;
      const vx = pts[2].x - pts[0].x, vy = pts[2].y - pts[0].y, vz = pts[2].h - pts[0].h;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const len = Math.hypot(nx, ny, nz) || 1;
      faces.push({ pts, area: area2, normal: { x: nx / len, y: ny / len, z: nz / len } });
    };
    for (let s = 0; s + 1 < cuts.length; s++) {
      const u0 = cuts[s], u1 = cuts[s + 1];
      if (u1 - u0 < 1e-6) continue;
      const um = (u0 + u1) / 2;
      const crossings = [];
      for (let i = 0; i < uv.length; i++) {
        const a = uv[i], b = uv[(i + 1) % uv.length];
        if ((a.u <= um && b.u > um) || (b.u <= um && a.u > um)) crossings.push({ v: vAtEdge(i, um), edge: i });
      }
      crossings.sort((p, q) => p.v - q.v);
      for (let k = 0; k + 1 < crossings.length; k += 2) {
        const low = crossings[k], high = crossings[k + 1];
        if (high.v - low.v < 1e-6) continue;
        const lo0 = vAtEdge(low.edge, u0), hi0 = vAtEdge(high.edge, u0);
        const lo1 = vAtEdge(low.edge, u1), hi1 = vAtEdge(high.edge, u1);
        const width = Math.max(hi0 - lo0, hi1 - lo1, high.v - low.v);
        const rows = Math.max(1, Math.ceil(width / stepV));
        const fractions = [];
        for (let r = 0; r <= rows; r++) fractions.push(r / rows);
        // Le faîtage (v = vMid) est une ligne de coupe : les pans se
        // rejoignent exactement dessus, sans facette qui le traverse.
        const ridgeFraction = (vMid - low.v) / (high.v - low.v);
        if (ridgeFraction > .02 && ridgeFraction < .98) fractions.push(ridgeFraction);
        fractions.sort((a, b) => a - b);
        const grid = [u0, u1].map((u, side) => {
          const lo = side ? lo1 : lo0, hi = side ? hi1 : hi0;
          return fractions.map(f => vertex(u, lo + (hi - lo) * f));
        });
        for (let r = 0; r + 1 < fractions.length; r++) {
          addFace([grid[0][r], grid[1][r], grid[1][r + 1]]);
          addFace([grid[0][r], grid[1][r + 1], grid[0][r + 1]]);
        }
      }
    }
    // Arêtes à encrer : bord du toit et changements de pente nets.
    const edgeMap = new Map();
    const keyOf = p => Math.round(p.x * 1000) + ',' + Math.round(p.y * 1000);
    for (const face of faces) {
      for (let i = 0; i < 3; i++) {
        const a = face.pts[i], b = face.pts[(i + 1) % 3];
        const key = [keyOf(a), keyOf(b)].sort().join('|');
        if (!edgeMap.has(key)) edgeMap.set(key, { a, b, faces: [] });
        edgeMap.get(key).faces.push(face);
      }
    }
    const creases = [];
    for (const edge of edgeMap.values()) {
      if (edge.faces.length === 1) { creases.push({ a: edge.a, b: edge.b, boundary: true }); continue; }
      const [f, g] = edge.faces;
      const dot = f.normal.x * g.normal.x + f.normal.y * g.normal.y + f.normal.z * g.normal.z;
      if (dot < .80) creases.push({ a: edge.a, b: edge.b, boundary: false });
    }
    // Bord subdivisé avec hauteurs : remplissage des pignons et fascia.
    const boundary = [];
    for (const e of edges) {
      const len = Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y);
      const parts = Math.max(1, Math.ceil(len / 2));
      for (let i = 0; i < parts; i++) {
        const at = t => {
          const p = { x: e.a.x + (e.b.x - e.a.x) * t, y: e.a.y + (e.b.y - e.a.y) * t };
          return { x: p.x, y: p.y, h: heightAt(p) };
        };
        boundary.push({ a: at(i / parts), b: at((i + 1) / parts) });
      }
    }
    const meshArea = faces.reduce((sum, f) => sum + f.area, 0);
    return {
      kind: plan.kind, outline, faces, creases, boundary, apex, axis,
      across: plan.across, along: plan.along, coverage: plan.coverage,
      areaRatio: meshArea / Math.max(1e-6, Math.abs(polygonSignedArea(outline)))
    };
  }


  /*
   * Géométrie globale simplifiée (retour terrain iPhone, 24 déc.) :
   * suivre chaque polygone cadastral donne des toits illisibles en
   * cartoon, même quand le maillage est mathématiquement valide.
   * On simplifie donc l'empreinte, puis on la décompose en 1 à 3
   * volumes rectangulaires alignés sur les murs dominants. Chaque
   * volume reçoit UN toit propre (2 ou 4 pans), des murs verticaux
   * cohérents et un encrage limité au faîtage, aux arêtiers, aux
   * égouts et aux pignons. L'empreinte réelle reste celle des
   * collisions : seule la lecture visuelle est simplifiée.
   */
  function simplifyFootprint(poly, tolerance) {
    let pts = cleanPolygon(poly);
    if (pts.length < 3) return pts;
    const tol = tolerance == null ? 1.1 : tolerance;
    // Fusion des sommets proches (décrochements cadastraux).
    const merged = [];
    for (const p of pts) {
      const last = merged[merged.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= Math.max(.7, tol * .8)) merged.push(p);
    }
    if (merged.length > 1 && Math.hypot(merged[0].x - merged[merged.length - 1].x, merged[0].y - merged[merged.length - 1].y) < Math.max(.7, tol * .8)) merged.pop();
    pts = merged.length >= 3 ? merged : pts;
    // Suppression des points quasi-alignés et des micro-angles.
    let changed = true, guard = 0;
    while (changed && pts.length > 3 && guard++ < 8) {
      changed = false;
      const kept = [];
      for (let i = 0; i < pts.length; i++) {
        const prev = pts[(i + pts.length - 1) % pts.length], p = pts[i], next = pts[(i + 1) % pts.length];
        const d = pointSegmentDistance(p, prev, next);
        const legA = Math.hypot(p.x - prev.x, p.y - prev.y), legB = Math.hypot(next.x - p.x, next.y - p.y);
        if (d < tol && Math.min(legA, legB) < 14) { changed = true; continue; }
        kept.push(p);
      }
      if (kept.length >= 3) pts = kept; else break;
    }
    return pts;
  }
  // Orientation dominante : rectangle orienté minimal de l'empreinte
  // simplifiée, testé sur les angles des murs significatifs.
  function dominantFrame(pts) {
    let best = null;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < 2) continue;
      const axis = { x: dx / len, y: dy / len }, perp = { x: -axis.y, y: axis.x };
      let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity;
      for (const p of pts) {
        const u = p.x * axis.x + p.y * axis.y, v = p.x * perp.x + p.y * perp.y;
        uMin = Math.min(uMin, u); uMax = Math.max(uMax, u);
        vMin = Math.min(vMin, v); vMax = Math.max(vMax, v);
      }
      const area = (uMax - uMin) * (vMax - vMin);
      if (!best || area < best.area) best = { axis, perp, uMin, uMax, vMin, vMax, area };
    }
    return best;
  }
  // Aire de l'intersection polygone (coordonnées uv) ∩ rectangle,
  // par découpage de Sutherland–Hodgman.
  function clippedArea(uv, rect) {
    let poly = uv;
    const clips = [
      { inside: p => p.u >= rect.u0, at: (a, b) => ({ u: rect.u0, v: a.v + (b.v - a.v) * (rect.u0 - a.u) / (b.u - a.u || 1e-9) }) },
      { inside: p => p.u <= rect.u1, at: (a, b) => ({ u: rect.u1, v: a.v + (b.v - a.v) * (rect.u1 - a.u) / (b.u - a.u || 1e-9) }) },
      { inside: p => p.v >= rect.v0, at: (a, b) => ({ u: a.u + (b.u - a.u) * (rect.v0 - a.v) / (b.v - a.v || 1e-9), v: rect.v0 }) },
      { inside: p => p.v <= rect.v1, at: (a, b) => ({ u: a.u + (b.u - a.u) * (rect.v1 - a.v) / (b.v - a.v || 1e-9), v: rect.v1 }) }
    ];
    for (const clip of clips) {
      const out = [];
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length];
        if (clip.inside(q)) {
          if (!clip.inside(p)) out.push(clip.at(p, q));
          out.push(q);
        } else if (clip.inside(p)) out.push(clip.at(p, q));
      }
      poly = out;
      if (!poly.length) return { area: 0, poly };
    }
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      area += p.u * q.v - q.u * p.v;
    }
    return { area: Math.abs(area / 2), poly };
  }
  /*
   * Décomposition guillotine en au plus 3 rectangles : on coupe
   * récursivement le rectangle englobant (dans le repère dominant)
   * aux coordonnées des sommets simplifiés, en maximisant la surface
   * d'empreinte couverte et en pénalisant la surface hors empreinte
   * et le nombre de volumes. Un L donne 2 volumes, un T en donne 2
   * ou 3, un rectangle en donne 1 : jamais de maillage détaillé.
   */
  function buildingVolumes(poly, shape, options) {
    const opts = options || {};
    const maxVolumes = Math.max(1, Math.min(3, opts.maxVolumes || 3));
    const rawArea = Math.abs(polygonSignedArea(cleanPolygon(poly)));
    let tolerance = opts.tolerance == null ? Math.min(1.1, Math.max(.35, Math.sqrt(rawArea) / 7)) : opts.tolerance;
    let simplified = simplifyFootprint(poly, tolerance);
    // Empreinte très complexe : tolérance croissante, coût borné et
    // lecture globale plutôt que détail cadastral.
    while (simplified.length > 16 && tolerance < 4) { tolerance *= 1.6; simplified = simplifyFootprint(poly, tolerance); }
    if (simplified.length < 3) return { volumes: [], simplified, coverage: 0, axis: { x: 1, y: 0 } };
    const frame = dominantFrame(simplified);
    if (!frame) return { volumes: [], simplified, coverage: 0, axis: { x: 1, y: 0 } };
    const { axis, perp } = frame;
    const uv = simplified.map(p => ({ u: p.x * axis.x + p.y * axis.y, v: p.x * perp.x + p.y * perp.y }));
    const footprintArea = Math.abs(polygonSignedArea(simplified)) || 1;
    const root = { u0: frame.uMin, u1: frame.uMax, v0: frame.vMin, v1: frame.vMax };
    const scoreRect = rect => {
      const { area } = clippedArea(uv, rect);
      const rectArea = Math.max(0, (rect.u1 - rect.u0) * (rect.v1 - rect.v0));
      return { covered: area, outside: Math.max(0, rectArea - area), rectArea };
    };
    // Meilleure décomposition d'un rectangle en k volumes au plus.
    const decompose = (rect, k) => {
      const own = scoreRect(rect);
      // Un rectangle quasi vide vaut 0 : il sera écarté, pas pénalisé,
      // sinon la partition qui isole le vide d'un L ne gagne jamais.
      let best = { rects: [rect], value: Math.max(0, own.covered * 1.4 - own.outside * 1.1) };
      if (k <= 1 || own.covered < 6) return best;
      const uCuts = [...new Set(uv.map(p => p.u))].filter(u => u > rect.u0 + 1.6 && u < rect.u1 - 1.6);
      const vCuts = [...new Set(uv.map(p => p.v))].filter(v => v > rect.v0 + 1.6 && v < rect.v1 - 1.6);
      const trySplit = (a, b) => {
        for (let left = 1; left < k; left++) {
          const first = decompose(a, left), second = decompose(b, k - left);
          const value = first.value + second.value - footprintArea * .012; // pénalité par volume
          if (value > best.value) best = { rects: [...first.rects, ...second.rects], value };
        }
      };
      for (const u of uCuts) trySplit({ ...rect, u1: u }, { ...rect, u0: u });
      for (const v of vCuts) trySplit({ ...rect, v1: v }, { ...rect, v0: v });
      return best;
    };
    const { rects } = decompose(root, maxVolumes);
    const volumes = [];
    for (const rect of rects) {
      // Resserrer le volume sur l'empreinte réelle qu'il contient :
      // les appendices absorbés ne créent pas de mur dans le vide.
      const { area, poly: clipped } = clippedArea(uv, rect);
      if (!clipped.length || area < Math.max(2.2, footprintArea * .035)) continue;
      const us = clipped.map(p => p.u), vs = clipped.map(p => p.v);
      const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
      if (u1 - u0 < 1.05 || v1 - v0 < 1.05) continue;
      const rectArea = (u1 - u0) * (v1 - v0);
      if (area / rectArea < .42) continue; // volume trop vide : absorbé
      const toWorld = (u, v) => ({ x: axis.x * u + perp.x * v, y: axis.y * u + perp.y * v });
      const alongU = (u1 - u0) >= (v1 - v0);
      const volAxis = alongU ? axis : perp;
      const along = Math.max(u1 - u0, v1 - v0) / 2, across = Math.min(u1 - u0, v1 - v0) / 2;
      const center = toWorld((u0 + u1) / 2, (v0 + v1) / 2);
      const aspect = along / Math.max(.1, across);
      let kind = shape || 'gabled';
      if (kind !== 'flat' && kind !== 'skillion') kind = aspect >= 1.3 ? 'gabled' : kind === 'hipped' ? 'hipped' : aspect < 1.12 ? 'hipped' : 'gabled';
      const ridgeHalf = kind === 'hipped' ? Math.max(0, along - across) : Math.max(0, along - .01);
      volumes.push({
        corners: [toWorld(u0, v0), toWorld(u1, v0), toWorld(u1, v1), toWorld(u0, v1)],
        center, axis: volAxis, along, across, aspect, kind,
        area: rectArea, coveredArea: area,
        ridge: [
          { x: center.x - volAxis.x * ridgeHalf, y: center.y - volAxis.y * ridgeHalf },
          { x: center.x + volAxis.x * ridgeHalf, y: center.y + volAxis.y * ridgeHalf }
        ]
      });
    }
    volumes.sort((a, b) => b.area - a.area);
    const kept = volumes.slice(0, maxVolumes);
    const coverage = kept.reduce((sum, v) => sum + v.coveredArea, 0) / footprintArea;
    return { volumes: kept, simplified, coverage, axis, footprintArea };
  }

  // Niveau de détail bâtiment selon la distance au joueur (mètres monde).
  function buildingLOD(distance) {
    if (distance < 300) return 2;
    if (distance < 750) return 1;
    return 0;
  }


  // ---- IGN BD TOPO (France) ----------------------------------------------
  // Codes matériaux des fichiers fonciers repris par la BD TOPO :
  // premier chiffre = famille dominante. Toiture : 1 tuiles, 2 ardoises,
  // 3 zinc/aluminium, 4 béton (souvent plat). Murs : 1 pierre, 2 brique,
  // 3 béton/parpaing, 4 bois. 0/9 = indéterminé ou autre.
  function ignRoofMaterial(code) {
    const first = String(code || '').trim().charAt(0);
    return { '1': 'tiles', '2': 'slate', '3': 'metal', '4': 'concrete' }[first] || '';
  }
  function ignWallMaterial(code) {
    const first = String(code || '').trim().charAt(0);
    return { '1': 'stone', '2': 'brick', '3': 'concrete', '4': 'wood' }[first] || '';
  }

  /*
   * Mesure égout→faîtage BD TOPO (concept Isard bdtopoRoofs, code maison) :
   * hauteur = sol → gouttière (égout) ; altitude_maximale_toit = faîtage ;
   * altitude_minimale_toit = altitude du contour, souvent absente (Pau).
   * Priorité : altitudes contour+faîtage si présentes, sinon faîtage
   * rapporté au sol moins la hauteur d'égout. Valeurs aberrantes écartées,
   * repli hauteur seule (toit généré dans la hauteur, côté rendu).
   */
  function ignRoofMeasure(props) {
    const p = props || {};
    const num = v => (v == null || v === '' ? NaN : Number(v));
    const round1 = v => Math.round(v * 10) / 10;
    const hauteur = num(p.hauteur);
    const sol = num(p.altitude_minimale_sol);
    const eaveAlt = num(p.altitude_minimale_toit);
    const ridgeAlt = num(p.altitude_maximale_toit);
    let eavesHeight = Number.isFinite(hauteur) && hauteur > 0 ? round1(hauteur) : 0;
    let roofHeight = null, ridgeHeight = null;
    if (Number.isFinite(eaveAlt) && Number.isFinite(ridgeAlt) && !(eaveAlt <= 0 && ridgeAlt <= 0)) {
      const roof = ridgeAlt - eaveAlt;
      // Cohérence du contour : égout dérivé confronté au sol et à hauteur,
      // sinon contour non-égout ou sentinelle -> repli formule sol ci-dessous.
      const derivedEaves = Number.isFinite(sol) ? eaveAlt - sol : null;
      const coherent = derivedEaves == null
        || (derivedEaves >= 1.5 && derivedEaves <= 90
          && (!(hauteur > 0) || Math.abs(derivedEaves - hauteur) <= 2.5));
      if (coherent && roof >= -0.5 && roof <= 15) {
        roofHeight = round1(Math.max(0, roof));
        if (derivedEaves != null) {
          if (!(hauteur > 0)) eavesHeight = round1(derivedEaves);
          ridgeHeight = round1(ridgeAlt - sol);
        }
      }
    }
    if (roofHeight == null && Number.isFinite(ridgeAlt) && Number.isFinite(sol) && eavesHeight > 0) {
      const roof = ridgeAlt - sol - eavesHeight;
      if (roof >= -0.5 && roof <= 15) {
        roofHeight = round1(Math.max(0, roof));
        ridgeHeight = round1(ridgeAlt - sol);
      }
    }
    if (ridgeHeight != null && (ridgeHeight < 1.5 || ridgeHeight > 105)) ridgeHeight = null;
    return { eavesHeight, roofHeight, ridgeHeight, measured: roofHeight != null };
  }
  // Attributs BD TOPO -> tags façon OSM consommés par buildingStyle().
  function ignBuildingTags(props) {
    const p = props || {};
    const strip = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const nature = strip(p.nature), usage = strip(p.usage_1), usage2 = strip(p.usage_2);
    const levels = Math.round(Number(p.nombre_d_etages) || 0);
    const dwellings = Math.round(Number(p.nombre_de_logements) || 0);
    let type = 'yes';
    if (/eglise|chapelle|cathedrale|mosquee|temple|synagogue/i.test(nature) || /religieux/i.test(usage)) type = 'church';
    else if (/serre/i.test(nature)) type = 'greenhouse';
    else if (/tribune|sportif/i.test(nature + ' ' + usage)) type = 'sports_hall';
    else if (/silo/i.test(nature)) type = 'industrial';
    else if (/chateau/i.test(nature)) type = 'house';
    else if (/annexe/i.test(usage)) type = p.construction_legere ? 'shed' : 'garage';
    else if (/agricole/i.test(usage)) type = 'barn';
    else if (/industriel/i.test(usage)) type = 'industrial';
    else if (/commercial/i.test(usage)) type = 'commercial';
    else if (/residentiel/i.test(usage)) type = (levels >= 4 || dwellings >= 4) ? 'apartments' : 'residential';
    else if (/industriel, agricole ou commercial/i.test(nature)) type = 'industrial';
    const tags = { building: type, 'source:building': 'IGN BD TOPO' };
    if (p.cleabs) tags['ign:cleabs'] = String(p.cleabs);
    if (p.usage_1) tags['ign:usage'] = String(p.usage_1);
    if (p.nature) tags['ign:nature'] = String(p.nature);
    const measure = ignRoofMeasure(p);
    if (measure.eavesHeight > 0) tags.height = String(measure.eavesHeight);
    if (measure.roofHeight != null) tags['roof:height'] = String(measure.roofHeight);
    if (measure.ridgeHeight != null) tags['ign:ridge-height'] = String(measure.ridgeHeight);
    if (levels > 0) tags['building:levels'] = String(levels);
    const roofMat = ignRoofMaterial(p.materiaux_de_la_toiture);
    if (roofMat) tags['roof:material'] = roofMat;
    const wallMat = ignWallMaterial(p.materiaux_des_murs);
    if (wallMat) tags['building:material'] = wallMat;
    if (/commercial/i.test(usage2) && type === 'residential') tags.shop = 'yes';
    return tags;
  }
  // GeoJSON BD TOPO (MultiPolygon 3D) -> éléments façon Overpass.
  // Un élément par polygone extérieur ; les trous (cours) sont ignorés,
  // la géométrie globale simplifiée du rendu n'en a pas besoin.
  function ignBuildingsToElements(features) {
    const elements = [], seen = new Set();
    for (const feature of features || []) {
      const geom = feature?.geometry;
      if (!geom) continue;
      const polygons = geom.type === 'MultiPolygon' ? geom.coordinates
        : geom.type === 'Polygon' ? [geom.coordinates] : [];
      const tags = ignBuildingTags(feature.properties);
      polygons.forEach((polygon, index) => {
        const ring = Array.isArray(polygon) ? polygon[0] : null;
        if (!Array.isArray(ring) || ring.length < 4) return;
        const geometry = ring
          .filter(c => Array.isArray(c) && Number.isFinite(Number(c[0])) && Number.isFinite(Number(c[1])))
          .map(c => ({ lat: Number(c[1]), lon: Number(c[0]) }));
        if (geometry.length < 4) return;
        const id = (tags['ign:cleabs'] || 'ign') + ':' + index;
        if (seen.has(id)) return;
        seen.add(id);
        elements.push({ type: 'way', id, tags: { ...tags }, geometry });
      });
    }
    return elements;
  }
  /*
   * Fusion IGN prioritaire : les bâtiments OSM sont remplacés par les
   * empreintes IGN, mais un commerce/équipement/nom OSM proche est
   * reporté sur le bâtiment IGN correspondant (rez-de-chaussée vivant).
   * Sans bâtiment IGN, les éléments OSM sont conservés tels quels.
   */
  function mergeIgnBuildings(osmElements, ignElements) {
    const ign = (ignElements || []).filter(e => e.tags?.building);
    if (!ign.length) return (osmElements || []).slice();
    const others = (osmElements || []).filter(e => !e.tags?.building);
    const centroid = geometry => {
      let lat = 0, lon = 0;
      for (const p of geometry) { lat += p.lat; lon += p.lon; }
      return { lat: lat / geometry.length, lon: lon / geometry.length };
    };
    // Grille ~64 m en degrés pour retrouver le bâtiment IGN d'un commerce.
    const cell = .0006, grid = new Map();
    for (const element of ign) {
      const c = centroid(element.geometry);
      const key = Math.floor(c.lon / cell) + ',' + Math.floor(c.lat / cell);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push({ element, c });
    }
    for (const osm of osmElements || []) {
      const t = osm.tags || {};
      if (!t.building || !(t.shop || t.amenity || t.name)) continue;
      const c = centroid(osm.geometry || []);
      if (!Number.isFinite(c.lat)) continue;
      let best = null, bestDist = Infinity;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        const key = (Math.floor(c.lon / cell) + dx) + ',' + (Math.floor(c.lat / cell) + dy);
        for (const candidate of grid.get(key) || []) {
          const d = Math.hypot((candidate.c.lon - c.lon) * .73, candidate.c.lat - c.lat);
          if (d < bestDist) { bestDist = d; best = candidate.element; }
        }
      }
      if (best && bestDist < .00045) { // ~50 m
        if (t.shop && !best.tags.shop) best.tags.shop = t.shop;
        if (t.amenity && !best.tags.amenity) best.tags.amenity = t.amenity;
        if (t.name && !best.tags.name) best.tags.name = t.name;
      }
    }
    return [...others, ...ign];
  }



  // ---- Terrain et relief réels -------------------------------------------
  // Une grille d'élévation par tuile de streaming (1 km), 17 x 17 points
  // (pas de 62,5 m) : assez fin pour les coteaux et les rues pentues,
  // assez léger pour l'iPhone. France : IGN RGE ALTI (API altimétrique
  // Géoplateforme). Monde : tuiles Terrarium (AWS Open Data). Le modèle
  // est le même des deux côtés, seuls les échantillons changent.
  const TERRAIN_N = 17;

  // Lissage cartoon : moyenne pondérée 3x3, intérieur seulement pour que
  // les bords partagés entre tuiles voisines restent identiques (pas de
  // couture). Les valeurs aberrantes (no-data) sont remplacées par la
  // médiane des valeurs valides avant lissage.
  function smoothTerrainValues(values, n, passes, strength) {
    const size = n || TERRAIN_N;
    let grid = (values || []).map(v => Number(v));
    const valid = grid.filter(v => Number.isFinite(v) && v > -500 && v < 9000).sort((a, b) => a - b);
    const fill = valid.length ? valid[Math.floor(valid.length / 2)] : 0;
    grid = grid.map(v => (Number.isFinite(v) && v > -500 && v < 9000) ? v : fill);
    const rounds = passes == null ? 2 : passes;
    const k = strength == null ? .55 : Math.max(0, Math.min(1, strength));
    for (let pass = 0; pass < rounds; pass++) {
      const next = grid.slice();
      for (let j = 1; j < size - 1; j++) for (let i = 1; i < size - 1; i++) {
        const c = j * size + i;
        const avg = (grid[c - size - 1] + grid[c - size] * 2 + grid[c - size + 1] +
          grid[c - 1] * 2 + grid[c] * 4 + grid[c + 1] * 2 +
          grid[c + size - 1] + grid[c + size] * 2 + grid[c + size + 1]) / 16;
        next[c] = grid[c] + (avg - grid[c]) * k;
      }
      grid = next;
    }
    return grid;
  }

  function makeTerrainGrid(tx, ty, values, options) {
    const opts = options || {};
    const n = opts.n || TERRAIN_N;
    const size = opts.size || TILE_SIZE;
    if (!Array.isArray(values) || values.length !== n * n) return null;
    const smoothed = opts.smooth === false ? values.map(Number)
      : smoothTerrainValues(values, n, opts.passes, opts.strength);
    if (smoothed.some(v => !Number.isFinite(v))) return null;
    let min = Infinity, max = -Infinity, sum = 0;
    for (const v of smoothed) { if (v < min) min = v; if (v > max) max = v; sum += v; }
    return {
      tx, ty, key: tileKey(tx, ty), n, size, values: smoothed,
      source: opts.source || '', min, max, mean: sum / smoothed.length,
      relief: max - min
    };
  }

  // Échantillonnage bilinéaire, coordonnées monde en mètres. Hors grille,
  // on clamp : l'altitude du bord se prolonge, ce qui évite les falaises
  // quand la tuile voisine n'est pas encore chargée.
  function sampleTerrainGrid(grid, x, y) {
    if (!grid || !grid.values?.length) return null;
    const n = grid.n, size = grid.size;
    const fx = Math.max(0, Math.min(n - 1, ((x - grid.tx * size) / size) * (n - 1)));
    const fy = Math.max(0, Math.min(n - 1, ((y - grid.ty * size) / size) * (n - 1)));
    const i0 = Math.min(n - 2, Math.floor(fx)), j0 = Math.min(n - 2, Math.floor(fy));
    const txr = fx - i0, tyr = fy - j0;
    const v = grid.values;
    const top = v[j0 * n + i0] * (1 - txr) + v[j0 * n + i0 + 1] * txr;
    const bottom = v[(j0 + 1) * n + i0] * (1 - txr) + v[(j0 + 1) * n + i0 + 1] * txr;
    return top * (1 - tyr) + bottom * tyr;
  }

  // Gradient d'élévation (montée par mètre) en x (est) et y (sud).
  function terrainGradient(grid, x, y) {
    if (!grid) return { gx: 0, gy: 0, grade: 0 };
    const d = 18;
    const gx = (sampleTerrainGrid(grid, x + d, y) - sampleTerrainGrid(grid, x - d, y)) / (2 * d);
    const gy = (sampleTerrainGrid(grid, x, y + d) - sampleTerrainGrid(grid, x, y - d)) / (2 * d);
    return { gx, gy, grade: Math.hypot(gx, gy) };
  }

  // Pente signée dans la direction de déplacement : > 0 montée, < 0 descente.
  function slopeAlong(gradient, heading) {
    if (!gradient) return 0;
    return gradient.gx * Math.cos(heading || 0) + gradient.gy * Math.sin(heading || 0);
  }

  // Pose d'un bâtiment sur pente : sol de référence (médiane des coins),
  // base prolongée jusqu'au point le plus bas (murs en aval), toit calé
  // sur le sol de référence. Ni flottement, ni bâtiment enterré.
  function buildingBaseElevation(samples) {
    const vals = (samples || []).filter(v => Number.isFinite(v)).slice().sort((a, b) => a - b);
    if (!vals.length) return { base: 0, floor: 0, min: 0, max: 0, drop: 0 };
    const floor = vals[Math.floor(vals.length / 2)];
    const min = vals[0], max = vals[vals.length - 1];
    return { base: min - .35, floor, min, max, drop: max - min };
  }

  // Encodage Terrarium : hauteur = R*256 + G + B/256 - 32768.
  function terrariumHeight(r, g, b) {
    return r * 256 + g + b / 256 - 32768;
  }

  // Tuile slippy (Web Mercator) contenant un point, et position pixel
  // globale du point à ce zoom (pour échantillonner l'image Terrarium).
  function slippyTile(lat, lon, zoom) {
    const z = zoom || 14;
    const scale = Math.pow(2, z);
    const latRad = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
    const x = Math.floor(((normalizeLon(lon) + 180) / 360) * scale);
    const y = Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * scale);
    return { z, x: Math.max(0, Math.min(scale - 1, x)), y: Math.max(0, Math.min(scale - 1, y)) };
  }
  function mercatorPixel(lat, lon, zoom) {
    const z = zoom || 14;
    const scale = Math.pow(2, z) * 256;
    const latRad = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
    return {
      x: ((normalizeLon(lon) + 180) / 360) * scale,
      y: (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * scale
    };
  }

  // Monde (mètres, origine géographique) <-> lat/lon, convention moteur.
  function worldToLatLon(origin, x, y) {
    const cos = Math.max(.2, Math.abs(origin.cos || Math.cos(origin.lat * Math.PI / 180)));
    return {
      lat: origin.lat - y / 111320,
      lon: normalizeLon(origin.lon + x / (111320 * cos))
    };
  }

  function terrainTileCacheKey(origin, tx, ty, sourceKind) {
    const lat = Math.round((origin?.lat || 0) * 10000) / 10000;
    const lon = Math.round((origin?.lon || 0) * 10000) / 10000;
    return 'terrain1:' + (sourceKind || 'world') + ':' + lat + ',' + lon + ':' + tx + ',' + ty;
  }

  /*
   * Conduite arcade pure et testable : le vecteur vitesse (vx, vy) est
   * distinct du cap (a). L'angle de glisse (« slip ») est l'écart signé
   * entre le cap et la direction réelle de déplacement.
   * - Sans dérive, la glisse visée est quasi nulle et corrigée vite :
   *   conduite normale inchangée, vitesse préservée en virage.
   * - Bouton dérive + volant à vitesse suffisante : la glisse visée monte
   *   jusqu'à ~45° (plus sous la pluie), le cap tourne un peu plus vite,
   *   la voiture avance de travers en gardant l'essentiel de sa vitesse.
   *   Contre-braquer referme la glisse, relâcher le bouton la referme
   *   progressivement, sans retour brutal ni tête-à-queue (angle borné).
   * - Dérive assistée tactile (input.assistDrift) : à vitesse suffisante,
   *   direction poussée franchement et tenue un court instant (> 78 % sec,
   *   > 70 % pluie, 0,18 s) déclenche la glisse sans bouton, pour jouer à
   *   2 pouces. Hystérésis : elle se maintient dès 45 % dans le même sens,
   *   sort au recentrage (< 30 %) ou au contre-braquage franc.
   * - Boost autonome : dès la pression si la jauge > 0, même sans gaz
   *   (pensé tactile), sauf freinage/marche arrière. La jauge se recharge
   *   surtout en dérivant proprement, un peu en conduite propre rapide.
   * Entrées : state {a, vx, vy, boost}, input {steer -1..1, gas, brake,
   * hand, boost, assistDrift}, car {max, acc, turn, grip?, drift?, boostPower?},
   * env {road, rain, roll, grade}. Retourne le nouvel état + dx, dy du pas.
   */
  function driveStep(state, input, car, env, dt) {
    const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    const wrapAngle = v => Math.atan2(Math.sin(v), Math.cos(v));
    const step = clampN(Number(dt) || 0, 0, .05);
    const spec = car || {};
    const maxSpeed = spec.max || 44, accel = spec.acc || 15, turn = spec.turn || 2.5;
    const gripCar = spec.grip == null ? 1 : spec.grip;       // >1 : accroche
    const driftCar = spec.drift == null ? 1 : spec.drift;    // >1 : glisse facile
    const boostCar = spec.boostPower == null ? 1 : spec.boostPower;
    const road = !env || env.road !== false;
    // Adhérence de surface : 1 sec, ~0,78 pluie, ~0,58 neige,
    // ~0,42 verglas. env.rain historique = pluie modérée.
    const grip = clampN(env && env.grip != null ? Number(env.grip)
      : (env && env.rain ? .78 : 1), .35, 1);
    const rain = grip < .92;
    const roll = !!(env && env.roll);
    // Pente réelle dans le sens de marche (>0 montée) : la gravité
    // freine en montée, pousse en descente, plafond adapté en descente.
    const grade = clampN(Number(env && env.grade) || 0, -.45, .45);
    const steer = roll ? 0 : clampN(Number(input?.steer) || 0, -1, 1);
    const gas = !roll && !!(input && input.gas);
    const brake = !roll && !!(input && input.brake);
    const hand = !roll && !!(input && input.hand);
    let a = Number(state?.a) || 0;
    const vx0 = Number(state?.vx) || 0, vy0 = Number(state?.vy) || 0;
    let gauge = clampN(Number(state?.boost) || 0, 0, 100);
    const speed0 = Math.hypot(vx0, vy0);
    // Vitesse signée le long du cap et glisse actuelle déduites du vecteur.
    const longDot = vx0 * Math.cos(a) + vy0 * Math.sin(a);
    let q = (longDot < 0 ? -1 : 1) * speed0; // magnitude signée, glisse incluse
    let slip = 0;
    if (speed0 > .5) {
      slip = wrapAngle(a - Math.atan2(vy0, vx0));
      if (slip > Math.PI / 2) slip -= Math.PI;
      else if (slip < -Math.PI / 2) slip += Math.PI;
    }
    // Boost autonome (pas besoin de gaz), mais pas en freinant ni en marche arrière.
    const boosting = !roll && !!(input && input.boost) && gauge > 0 && !brake && q > -2;
    // Dérive assistée tactile : entrée franche et soutenue, maintien avec
    // hystérésis, sortie au recentrage ou au contre-braquage. L'état
    // (assistDrift/assistSign/assistTimer) transite par state/retour.
    const assistEnabled = !roll && !!(input && input.assistDrift);
    const assistEntrySteer = .78 - (1 - grip) * .28;
    const assistEntrySpeed = 14 - (1 - grip) * 7;
    let assistSign = Math.sign(Number(state?.assistSign) || 0);
    let assistTimer = Math.max(0, Number(state?.assistTimer) || 0);
    let assistActive = assistEnabled && !!(state && state.assistDrift) && assistSign !== 0;
    if (assistActive) {
      const sameWay = Math.sign(steer) === assistSign;
      if (speed0 <= 8 || q <= 4 || Math.abs(steer) < .30 ||
          (!sameWay && Math.abs(steer) > .25)) {
        assistActive = false; assistSign = 0; assistTimer = 0;
      }
    }
    if (assistEnabled && !assistActive) {
      if (Math.abs(steer) >= assistEntrySteer && speed0 >= assistEntrySpeed && q > 4) {
        if (assistSign !== Math.sign(steer)) { assistSign = Math.sign(steer); assistTimer = 0; }
        assistTimer += step;
        if (assistTimer >= .18) assistActive = true;
      } else { assistTimer = 0; assistSign = 0; }
    }
    if (!assistEnabled) { assistActive = false; assistSign = 0; assistTimer = 0; }
    // Dérive : bouton + volant + vitesse, ou assistance tactile active.
    // Une glisse installée au bouton se maintient même volant recentré.
    const manualDrift = hand && speed0 > 8 && q > 4 &&
      (Math.abs(steer) > .22 || Math.abs(slip) > .16);
    const drifting = manualDrift || assistActive;
    // --- Cap : un peu plus vif en dérive, contre-braquage stabilisateur.
    const speedFactor = .62 + .38 * clampN(speed0 / 22, 0, 1);
    let yaw = Math.sign(steer) * Math.pow(Math.abs(steer), .78) * turn * 1.35 *
      speedFactor * (q < -.5 ? -1 : 1) * (.82 + .18 * grip);
    if (drifting) {
      yaw *= .62 * driftCar; // le cap tourne moins que la glisse ne s'installe
      if (steer !== 0 && Math.sign(steer) !== Math.sign(slip) && Math.abs(slip) > .1) yaw *= .5;
    }
    if (speed0 < 1.2 && !gas && !boosting) yaw = 0; // pas de rotation à l'arrêt
    a = wrapAngle(a + clampN(yaw, -4.4, 4.4) * step);
    // --- Glisse : angle visé selon le mode, approche exponentielle bornée.
    const maxSlip = (.78 + (1 - grip) * .45) * driftCar;
    let slipTarget, slipRate;
    if (drifting) {
      slipTarget = Math.abs(steer) > .22
        ? steer * maxSlip * (.6 + .4 * clampN(speed0 / 26, 0, 1))
        : slip * .94; // bouton tenu, volant centré : la glisse se maintient
      slipRate = (3.1 + (1 - grip) * 1.6) * driftCar;
    } else if (Math.abs(slip) > .14 && speed0 > 8) {
      slipTarget = steer * .08; slipRate = 1.4 + 1.3 * grip; // sortie progressive
    } else {
      slipTarget = steer * .10 * clampN(speed0 / 20, 0, 1);
      slipRate = (3.2 + 4.8 * grip) * gripCar;
    }
    slip += (slipTarget - slip) * (1 - Math.exp(-slipRate * step));
    slip = clampN(slip, -.95, .95);
    // --- Vitesse longitudinale signée : gaz, frein, traînée, boost, dérive.
    const cap = maxSpeed * (road ? 1 : .56) * (boosting ? 1.32 : 1) *
      (1 + clampN(-grade, 0, .35) * .4 - clampN(grade, 0, .35) * .25);
    const qStart = q;
    const traction = .55 + .45 * grip;
    if (gas) q += accel * traction * (boosting ? 1.45 : 1) * (drifting ? .55 : 1) * step;
    if (boosting) q += accel * 1.05 * boostCar * traction * step; // poussée autonome
    if (brake) q -= accel * 1.35 * (.45 + .55 * grip) * step; // freinage allongé
    if (!gas && !boosting && !brake && !drifting) q *= Math.pow(roll ? .86 : .58, step);
    if (hand && !drifting && q > 0) q *= Math.pow(.32, step); // frein à main sans glisse
    if (drifting) q *= Math.exp(-(.12 + .30 * Math.sin(Math.min(Math.abs(slip), 1))) * step);
    if (!road && q > 0) q *= Math.exp(-.55 * step);
    // Gravité le long de la pente, bornée pour rester arcade : une rue
    // à 30 % (San Francisco) retient ou lance franchement la voiture.
    const slopeAccel = clampN(-9.81 * grade / Math.sqrt(1 + grade * grade), -4.2, 4.2);
    if (!roll && Math.abs(q) > .4) q += slopeAccel * step;
    else if (!roll && !gas && !brake && Math.abs(grade) > .06) q += slopeAccel * step * .55; // elle repart en arrière en forte pente
    q = Math.max(-13, q);
    if (q > cap) q = qStart > cap ? Math.max(cap, qStart - 22 * step) : cap; // plafond doux si déjà au-dessus (fin de boost)
    // Recomposition du vecteur vitesse : direction = cap - glisse.
    const travel = a - slip;
    const vx = q * Math.cos(travel), vy = q * Math.sin(travel);
    const speed = Math.abs(q);
    // --- Jauge boost : vidée en boost, rechargée par la dérive propre
    // et, plus lentement, par la conduite propre rapide sur route.
    let boostGain = 0;
    if (boosting) gauge -= 26 * step;
    else {
      const cleanDrift = drifting && road && speed > 10 &&
        Math.abs(slip) > .18 && Math.abs(slip) < .92;
      if (cleanDrift) boostGain = (7 + 13 * Math.min(1, Math.abs(slip) / .6)) * step;
      else if (road && speed > 16 && Math.abs(slip) < .12) boostGain = 3.5 * step;
      else boostGain = 1.2 * step;
      gauge += boostGain;
    }
    gauge = clampN(gauge, 0, 100);
    return {
      a, vx, vy, v: q, speed, slip, drifting, boosting,
      assistDrift: assistActive, assistSign, assistTimer,
      boost: gauge, boostGain, grade, slopeAccel, dx: vx * step, dy: vy * step
    };
  }


  // ---- Vie des rues : densité, activité, plafonds ----------------------
  // Proxy mesuré depuis les données déjà streamées (bâtiments IGN/OSM,
  // POI, landuse, classes de route) : ce n'est pas un recensement.
  // GHS-POP (JRC, CC BY 4.0) est lisible en navigateur par requêtes
  // Range sur le COG AWS (CORS * vérifié), mais exige un parseur
  // TIFF/COG et la projection Mollweide pour le 100 m : piste future,
  // pas forcée dans cette V1.
  const clamp01 = v => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
  // Échelle logarithmique douce : 0 -> 0, `full` -> 1, bornée.
  function logScale(value, full) {
    const v = Math.max(0, Number(value) || 0);
    if (!v || !(full > 0)) return 0;
    return clamp01(Math.log1p(v) / Math.log1p(full));
  }

  // Poids d'attraction piétonne d'un POI OSM (0 = ignoré).
  function poiWeight(tags) {
    const t = tags || {};
    if (t.railway === 'station' || t.public_transport === 'station' ||
        t.amenity === 'bus_station' || t.amenity === 'ferry_terminal') return 6;
    if (t.shop) return t.shop === 'supermarket' || t.shop === 'mall' ? 4 : 2.4;
    if (/^(cafe|restaurant|bar|pub|fast_food|bakery|marketplace)$/.test(t.amenity || '')) return 3;
    if (/^(school|university|college|kindergarten|hospital|clinic|library|theatre|cinema|place_of_worship|townhall|post_office|bank|pharmacy)$/.test(t.amenity || '')) return 2.6;
    if (t.tourism) return 2.2;
    if (t.leisure && t.leisure !== 'park' && t.leisure !== 'garden') return 1.8;
    if (t.public_transport || t.highway === 'bus_stop' || t.railway === 'tram_stop' || t.railway === 'halt') return 1.6;
    if (t.amenity) return 1.2;
    if (t.office) return 1.4;
    return 0;
  }

  function poiKind(tags) {
    const t = tags || {};
    if (t.shop) return 'shop';
    if (/^(cafe|restaurant|bar|pub|fast_food|bakery|marketplace)$/.test(t.amenity || '')) return 'food';
    if (/^(school|university|college|kindergarten)$/.test(t.amenity || '')) return 'school';
    if (t.public_transport || t.highway === 'bus_stop' || t.railway) return 'transit';
    if (t.tourism) return 'tourism';
    if (t.leisure) return 'leisure';
    if (t.office) return 'office';
    return 'amenity';
  }

  /*
   * Score de densité d'un quartier depuis des statistiques mesurées
   * dans un rayon (areaM2 = surface du disque échantillonné) :
   *   buildingArea  empreintes au sol (m2)
   *   floorArea     somme empreinte x étages (m2 de plancher)
   *   poiScore      somme des poiWeight
   *   roadLength    longueur de routes (m), roadClassScore pondéré classe
   *   parkArea, residentialArea, commercialArea, industrialArea (m2)
   * Retourne {ped, traffic, label} dans [0,1]. Piétons et trafic sont
   * séparés : une zone industrielle roule sans marcher, un parc marche
   * sans rouler, un centre-ville fait les deux.
   */
  function densityScore(stats) {
    const s = stats || {};
    const area = Math.max(1000, Number(s.areaM2) || 0);
    const km2 = area / 1e6;
    const coverage = clamp01((Number(s.buildingArea) || 0) / area);
    const far = Math.max(0, (Number(s.floorArea) || 0) / area); // plancher/sol
    const poiPerKm2 = Math.max(0, (Number(s.poiScore) || 0) / km2);
    const roadPerKm2 = Math.max(0, (Number(s.roadLength) || 0) / km2);
    const classScore = clamp01(Number(s.roadClassScore) || 0);
    const park = clamp01((Number(s.parkArea) || 0) / area);
    const residential = clamp01((Number(s.residentialArea) || 0) / area);
    const commercial = clamp01((Number(s.commercialArea) || 0) / area);
    const industrial = clamp01((Number(s.industrialArea) || 0) / area);
    // Échelles racine : les POI des centres (plusieurs milliers/km2)
    // ne doivent pas écraser la différence avec un pavillonnaire.
    const farScore = Math.pow(clamp01(far / 1.6), .75);
    const poiScore = clamp01(Math.sqrt(poiPerKm2 / 3000));
    let ped = .36 * farScore + .34 * poiScore +
      .14 * clamp01(coverage / .4) + .05 * logScale(roadPerKm2, 30000) +
      .13 * commercial + .05 * residential + .12 * clamp01(park / .35) -
      .38 * industrial;
    // Sans bâtiment ni POI (campagne, autoroute), presque personne à pied.
    if (coverage < .012 && poiPerKm2 < 12) ped = Math.min(ped, .06 + .2 * clamp01(park / .35));
    let traffic = .30 * farScore + .22 * poiScore +
      .18 * logScale(roadPerKm2, 30000) + .26 * classScore +
      .20 * industrial + .12 * commercial;
    if (coverage < .012 && poiPerKm2 < 12 && classScore < .35) traffic = Math.min(traffic, .14);
    ped = clamp01(ped); traffic = clamp01(traffic);
    const label = ped >= .72 ? 'centre animé' : ped >= .5 ? 'quartier vivant' :
      ped >= .32 ? 'quartier habité' : ped >= .16 ? 'pavillonnaire' :
      industrial >= .25 ? 'zone industrielle' : 'campagne';
    return { ped, traffic, label, coverage, far, poiPerKm2, roadPerKm2 };
  }

  /*
   * Facteur d'activité selon l'heure locale du lieu, la densité et la
   * météo. Matin/soir animés, nuit calme sauf centre dense, pluie qui
   * vide les trottoirs mais pas les routes.
   */
  function activityFactor(hour, density, options) {
    const o = options || {};
    const h = ((Number(hour) || 0) % 24 + 24) % 24;
    const pedDensity = clamp01(density && density.ped);
    const gauss = (center, width) => {
      let d = Math.abs(h - center); d = Math.min(d, 24 - d);
      return Math.exp(-(d * d) / (2 * width * width));
    };
    let ped = .16 + .62 * gauss(8.2, 1.5) + .55 * gauss(12.6, 1.4) +
      .78 * gauss(18.2, 1.9) + .30 * gauss(21.5, 1.6);
    // Nuit : le centre garde une vie, le pavillonnaire s'endort.
    const night = gauss(2.5, 2.6);
    ped *= 1 - night * (.82 - .5 * pedDensity);
    let traffic = .22 + .75 * gauss(8.2, 1.6) + .5 * gauss(12.6, 1.8) + .85 * gauss(17.8, 2.0);
    traffic *= 1 - night * .72;
    if (o.weekend) { ped = ped * .92 + .18 * gauss(11, 2.4) + .15 * gauss(16, 2.6); traffic *= .82; }
    if (o.rain) { ped *= .52; traffic *= 1.06; }
    if (o.snow) { ped *= .45; traffic *= .82; }
    if (o.fog) { ped *= .8; traffic *= .88; }
    if (o.cold) ped *= .78;
    if (o.wind) ped *= .85;
    return { ped: clamp01(ped), traffic: clamp01(traffic) };
  }

  const STREET_LIFE_SETTINGS = {
    off: { pedCap: 0, trafficCap: 6, label: 'Désactivée' },
    calme: { pedCap: 30, trafficCap: 12, label: 'Calme' },
    normale: { pedCap: 72, trafficCap: 24, label: 'Normale' },
    animee: { pedCap: 112, trafficCap: 34, label: 'Animée' }
  };
  function streetLifeSetting(value) {
    return STREET_LIFE_SETTINGS[value] ? value : 'normale';
  }

  // Effectifs cibles autour du joueur (plafonds stricts, jamais dépassés).
  function streetLifeTargets(density, activity, setting, adaptiveScale) {
    const cfg = STREET_LIFE_SETTINGS[streetLifeSetting(setting)];
    const pedD = clamp01(density && density.ped);
    const trafD = clamp01(density && density.traffic);
    const act = activity || { ped: .6, traffic: .6 };
    const perf = adaptiveScale == null ? 1 : Math.max(.45, Math.min(1, adaptiveScale));
    const pedestrians = cfg.pedCap === 0 ? 0 : Math.round(cfg.pedCap * perf *
      clamp01(.04 + .96 * Math.pow(pedD, 1.25)) * clamp01(.15 + .85 * act.ped));
    const traffic = Math.round(Math.min(cfg.trafficCap,
      3 + cfg.trafficCap * clamp01(.08 + .92 * Math.pow(trafD, 1.1)) * clamp01(.25 + .75 * act.traffic)));
    return { pedestrians: Math.min(cfg.pedCap, pedestrians), traffic: Math.min(cfg.trafficCap, traffic) };
  }

  // Vitesse cible d'un véhicule selon la classe de route, la limite
  // taguée et la densité : centre dense lent, autoroute fluide.
  function trafficSpeedForEdge(edge, density, grip) {
    const highway = String((edge && edge.highway) || '');
    const base = { motorway: 27, motorway_link: 17, trunk: 21, trunk_link: 14,
      primary: 14.5, primary_link: 11, secondary: 11.5, secondary_link: 9,
      tertiary: 9.5, tertiary_link: 8, unclassified: 8.5, residential: 7,
      living_street: 4, service: 5, road: 8 }[highway] || 8.5;
    let speed = base;
    const maxspeed = Number(edge && edge.maxspeed);
    if (Number.isFinite(maxspeed) && maxspeed > 0) speed = Math.min(speed, maxspeed / 3.6);
    const d = clamp01(density && density.traffic);
    const urban = /^(residential|living_street|tertiary|secondary|unclassified|service)/.test(highway);
    speed *= 1 - (urban ? .38 : .16) * d;
    if (grip != null) speed *= .55 + .45 * Math.max(.35, Math.min(1, Number(grip) || 1));
    return Math.max(2.6, speed);
  }

  // Un piéton peut-il traverser ? Véhicules approchants au même niveau.
  function crossingClear(vehicles, point, level) {
    for (const v of vehicles || []) {
      if (Math.abs((v.level || 0) - (level || 0)) > .6) continue;
      const dx = point.x - v.x, dy = point.y - v.y;
      const d = Math.hypot(dx, dy);
      const speed = Math.abs(v.speed != null ? v.speed : (v.v || 0));
      if (d < 7) return false;
      if (speed > 2 && d < 46) {
        const vx = v.vx != null ? v.vx : Math.cos(v.a || 0) * speed;
        const vy = v.vy != null ? v.vy : Math.sin(v.a || 0) * speed;
        const approaching = (vx * dx + vy * dy) / (d || 1);
        if (approaching > 2 && d / approaching < 3.4) return false;
      }
    }
    return true;
  }

  // Esquive : le joueur fonce sur le piéton au même niveau ?
  function pedestrianThreat(player, ped) {
    if (!player || !ped) return null;
    if (Math.abs((player.level || 0) - (ped.level || 0)) > .6) return null;
    const dx = ped.x - player.x, dy = ped.y - player.y;
    const d = Math.hypot(dx, dy);
    const speed = Math.hypot(player.vx || 0, player.vy || 0);
    if (d > 16 || speed < 4) return d < 2.2 ? { distance: d, speed, contact: true } : null;
    const approaching = ((player.vx || 0) * dx + (player.vy || 0) * dy) / (d || 1);
    if (approaching < speed * .45 && d >= 2.2) return null;
    // Côté d'esquive : perpendiculaire à la trajectoire, loin du joueur.
    const px = -(player.vy || 0) / (speed || 1), py = (player.vx || 0) / (speed || 1);
    const sign = (dx * px + dy * py) >= 0 ? 1 : -1;
    return { distance: d, speed, contact: d < 2.2, dodgeX: px * sign, dodgeY: py * sign };
  }


  /* ------------------------------------------------------------------
   * Météo et saisons réelles du lieu (helpers purs, testables).
   * Source : Open-Meteo Forecast (current + hourly visibility +
   * daily sunrise/sunset), sans clé, CORS ouvert, CC BY 4.0.
   * Le moteur ne consomme que l'état normalisé ci-dessous.
   * ------------------------------------------------------------------ */
  const WEATHER_SETTINGS = {
    real: 'Réelle', soleil: 'Soleil', pluie: 'Pluie',
    neige: 'Neige', brouillard: 'Brouillard', nuit: 'Nuit'
  };
  function weatherSetting(value) {
    // Migration des anciens réglages : auto/dry/rain -> réel/soleil/pluie.
    if (value === 'auto' || value == null) return 'real';
    if (value === 'dry') return 'soleil';
    if (value === 'rain') return 'pluie';
    return WEATHER_SETTINGS[value] ? value : 'real';
  }

  // Saison selon mois et hémisphère ; tropiques sans faux hiver.
  function seasonFor(latitude, month, temperature) {
    const lat = Number(latitude) || 0;
    const m = Math.max(1, Math.min(12, Math.round(Number(month) || 1)));
    const temp = temperature == null ? null : Number(temperature);
    if (Math.abs(lat) < 23.5) {
      return { key: 'tropical', label: 'tropicale', hemisphere: lat < 0 ? 'sud' : 'nord',
        grass: '#5f8f57', park: '#55854f', forest: '#2f5f3c', tree: '#3f7a44',
        leafFall: 0, bare: 0, flowers: .5 };
    }
    const shifted = lat < 0 ? ((m + 5) % 12) + 1 : m;
    const key = shifted === 12 || shifted <= 2 ? 'hiver'
      : shifted <= 5 ? 'printemps' : shifted <= 8 ? 'ete' : 'automne';
    const palettes = {
      printemps: { grass: '#74a05e', park: '#67975a', forest: '#356845', tree: '#5d9a52', leafFall: 0, bare: .1, flowers: 1 },
      ete: { grass: '#71836a', park: '#63865a', forest: '#315b3d', tree: '#3e7a45', leafFall: 0, bare: 0, flowers: .25 },
      automne: { grass: '#8a8a5c', park: '#7d8652', forest: '#6b6138', tree: '#c07a35', leafFall: 1, bare: .35, flowers: 0 },
      hiver: { grass: '#7d8a72', park: '#71806a', forest: '#3d5747', tree: '#6b5a4a', leafFall: .25, bare: 1, flowers: 0 }
    };
    const out = { key, label: key === 'ete' ? 'été' : key,
      hemisphere: lat < 0 ? 'sud' : 'nord', ...palettes[key] };
    if (temp != null && temp >= 24 && key === 'hiver') { out.bare = .25; }
    return out;
  }

  function dayOfYearFromISO(iso) {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    const start = Date.UTC(Number(m[1]), 0, 0);
    const day = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return Math.round((day - start) / 86400000);
  }

  /*
   * État météo normalisé depuis le bloc `current` Open-Meteo.
   * options : {latitude, month, elevation, visibility (m), sunrise,
   * sunset, source:'real'|'forced'|'fallback'}.
   * kind : clear|cloud|fog|drizzle|rain|snow|hail|thunder.
   */
  function weatherStateFromCurrent(current, options) {
    const c = current || {}, o = options || {};
    const code = Number(c.weather_code);
    const temp = c.temperature_2m == null ? null : Number(c.temperature_2m);
    const precip = Math.max(0, Number(c.precipitation) || 0);
    const rainMm = Math.max(0, Number(c.rain) || 0) + Math.max(0, Number(c.showers) || 0);
    const snowfall = Math.max(0, Number(c.snowfall) || 0);
    const cloudCover = clamp01((Number(c.cloud_cover) || 0) / 100);
    const humidity = c.relative_humidity_2m == null ? null : Number(c.relative_humidity_2m);
    const windKmh = Math.max(0, Number(c.wind_speed_10m) || 0);
    const gustKmh = Math.max(windKmh, Number(c.wind_gusts_10m) || 0);
    const visibility = o.visibility == null ? null : Math.max(30, Number(o.visibility) || 0);
    const isDay = c.is_day == null ? true : !!Number(c.is_day);
    let kind = 'cloud', label = 'Couvert', icon = '☁️';
    if (code === 95 || code === 96 || code === 99) { kind = 'thunder'; label = 'Orage'; icon = '⛈️'; }
    else if (code === 96 || code === 99) { kind = 'hail'; }
    else if ([71, 73, 75, 77, 85, 86].includes(code) || snowfall > .02) { kind = 'snow'; label = 'Neige'; icon = '🌨️'; }
    else if ([51, 53, 55, 56, 57].includes(code)) { kind = 'drizzle'; label = code >= 56 ? 'Bruine verglaçante' : 'Bruine'; icon = '🌦️'; }
    else if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code) || rainMm > .05) {
      kind = 'rain'; label = code >= 80 ? 'Averses' : (code === 66 || code === 67) ? 'Pluie verglaçante' : 'Pluie'; icon = '🌧️';
    }
    else if (code === 45 || code === 48 || (visibility != null && visibility < 1000)) { kind = 'fog'; label = 'Brouillard'; icon = '🌫️'; }
    else if (code === 0) { kind = 'clear'; label = 'Ciel dégagé'; icon = isDay ? '☀️' : '🌙'; }
    else if (code === 1) { kind = 'cloud'; label = 'Peu nuageux'; icon = isDay ? '🌤️' : '🌙'; }
    else if (code === 2) { kind = 'cloud'; label = 'Partiellement nuageux'; icon = isDay ? '⛅' : '🌙☁️'; }
    else if (code === 3) { kind = 'cloud'; label = 'Couvert'; icon = '☁️'; }
    else if (precip > .05) { kind = 'rain'; label = 'Précipitations'; icon = '🌧️'; }
    if ((code === 96 || code === 99) && precip > 0) { kind = 'hail'; label = 'Grêle'; icon = '🌨️'; }
    const codeIntensity = { 51: .25, 53: .45, 55: .65, 56: .4, 57: .6, 61: .4, 63: .65, 65: .95,
      66: .5, 67: .75, 71: .4, 73: .65, 75: .95, 77: .35, 80: .45, 81: .7, 82: 1,
      85: .5, 86: .85, 95: .8, 96: .9, 99: 1 }[code] || 0;
    const precipIntensity = clamp01(Math.max(rainMm, precip) / 4);
    const snowIntensity = clamp01(snowfall / 1.2);
    const intensity = ['rain', 'drizzle', 'thunder', 'hail'].includes(kind)
      ? clamp01(Math.max(codeIntensity, precipIntensity, .3))
      : kind === 'snow' ? clamp01(Math.max(codeIntensity, snowIntensity, .35))
      : kind === 'fog' ? clamp01(Math.max(.35, visibility == null ? .55 : 1 - visibility / 4000))
      : cloudCover;
    const freezing = [56, 57, 66, 67].includes(code);
    const iceRisk = freezing ? .95
      : temp != null && temp <= 1 && humidity != null && humidity >= 75 &&
        (precip > 0 || kind === 'fog' || kind === 'snow') ? .8
      : temp != null && temp <= -2 && humidity != null && humidity >= 85 ? .45 : 0;
    const elevation = o.elevation == null ? null : Number(o.elevation);
    const season = seasonFor(o.latitude, o.month, temp);
    let snowCover = 0;
    if (kind === 'snow') snowCover = .65 + .35 * intensity;
    else if (elevation != null && elevation > 2400 && (temp == null || temp < 6)) snowCover = .9;
    else if (elevation != null && elevation > 1500 && temp != null && temp <= 2) snowCover = .55;
    else if (season.key === 'hiver' && temp != null && temp <= 0) snowCover = .35;
    const wetness = ['rain', 'drizzle', 'thunder', 'hail'].includes(kind)
      ? clamp01(.45 + .55 * intensity)
      : kind === 'fog' ? .35 : snowCover > 0 ? .5 : 0;
    let grip = 1;
    if (iceRisk > .6) grip = .42;
    else if (kind === 'snow' || snowCover > .5) grip = .58;
    else if (kind === 'hail') grip = .62;
    else if (wetness > 0) grip = .86 - .2 * wetness;
    else if (snowCover > 0) grip = .72;
    return {
      kind, label, icon, code: Number.isFinite(code) ? code : null,
      temp, intensity, cloudCover, humidity, windKmh, gustKmh,
      windDir: Number(c.wind_direction_10m) || 0,
      visibility, isDay, precipMm: precip, rainMm, snowfallCm: snowfall,
      wetness, snowCover, iceRisk, grip, season,
      sunrise: o.sunrise || null, sunset: o.sunset || null,
      source: o.source || 'real',
      particles: weatherParticleBudget(kind, intensity, 1)
    };
  }

  // Plafonds particules stricts (avant échelle adaptative du rendu).
  function weatherParticleBudget(kind, intensity, adaptiveScale) {
    const scale = adaptiveScale == null ? 1 : Math.max(.35, Math.min(1, adaptiveScale));
    const base = { rain: 150, drizzle: 70, thunder: 170, hail: 90, snow: 130, fog: 26 }[kind] || 0;
    return Math.round(base * clamp01(.25 + .75 * (Number(intensity) || 0)) * scale);
  }

  // État forcé par le réglage (test / jouer comme on veut).
  function forcedWeatherState(setting, base) {
    const b = base || {};
    const common = { latitude: b.latitude, month: b.month, elevation: b.elevation, source: 'forced' };
    switch (weatherSetting(setting)) {
      case 'soleil':
        return weatherStateFromCurrent({ weather_code: 0, temperature_2m: b.temp ?? 22,
          cloud_cover: 8, is_day: 1, wind_speed_10m: 8 }, common);
      case 'pluie':
        return weatherStateFromCurrent({ weather_code: 63, temperature_2m: b.temp ?? 12,
          precipitation: 2.2, rain: 2.2, cloud_cover: 92, relative_humidity_2m: 94,
          is_day: b.isDay === false ? 0 : 1, wind_speed_10m: 18, wind_gusts_10m: 32 }, common);
      case 'neige':
        return weatherStateFromCurrent({ weather_code: 73, temperature_2m: -2,
          precipitation: 1.4, snowfall: .9, cloud_cover: 95, relative_humidity_2m: 90,
          is_day: b.isDay === false ? 0 : 1, wind_speed_10m: 14, wind_gusts_10m: 26 }, common);
      case 'brouillard':
        return weatherStateFromCurrent({ weather_code: 45, temperature_2m: b.temp ?? 6,
          cloud_cover: 100, relative_humidity_2m: 98,
          is_day: b.isDay === false ? 0 : 1, wind_speed_10m: 4 },
          { ...common, visibility: 260 });
      case 'nuit': {
        const st = weatherStateFromCurrent({ weather_code: 1, temperature_2m: b.temp ?? 14,
          cloud_cover: 18, is_day: 0, wind_speed_10m: 7 }, common);
        st.label = 'Nuit'; st.icon = '🌙'; st.forcedNight = true;
        return st;
      }
      default:
        return null; // 'real' : l'appelant utilise la météo réelle
    }
  }

  /*
   * Style de sol cartoon « wet/wear » (lot A vivier) : palette et
   * intensités déterministes dérivées de l'état météo normalisé.
   * Aucun asset, aucun photoréalisme : aplats sombres saturés quand
   * le sol est mouillé, reflets clairs en bandes, usure (raccords,
   * fissures, peinture effacée) toujours présente mais plus lisible
   * sous la pluie. Le rendu borne le coût (près du joueur seulement).
   */
  function groundSurfaceStyle(state) {
    const ws = state || {};
    const wet = clamp01(Number(ws.wetness) || 0);
    const snow = clamp01(Number(ws.snowCover) || 0);
    const ice = clamp01(Number(ws.iceRisk) || 0);
    const raining = ['rain', 'drizzle', 'thunder', 'hail'].includes(ws.kind);
    const mix = (dry, soaked, t) => {
      const a = parseInt((parseCssColor(dry) || '#000000').slice(1), 16);
      const b = parseInt((parseCssColor(soaked) || '#000000').slice(1), 16);
      const ch = shift => Math.round(((a >> shift) & 255) +
        (((b >> shift) & 255) - ((a >> shift) & 255)) * t)
        .toString(16).padStart(2, '0');
      return '#' + ch(16) + ch(8) + ch(0);
    };
    // Neige et verglas priment sur le mouillé pour la chaussée.
    const road = snow > .55 ? '#9fb2b5'
      : ice > .6 ? mix('#364448', '#7d99a8', .55)
      : mix('#364448', '#1d2b33', wet);
    const shoulder = snow > .4 ? '#e6ebe8' : mix('#c2bbab', '#8d8674', wet);
    const sidewalk = mix('#d8cfba', '#a79c84', wet);
    return {
      wet, snow, ice, raining,
      road, shoulder, sidewalk,
      // Assombrissement/saturation des sols végétalisés mouillés.
      groundShade: 1 - .3 * wet * (1 - snow),
      parkShade: 1 - .26 * wet * (1 - snow),
      // Reflets cartoon : bandes claires sur les trajectoires de roues.
      sheenAlpha: raining || wet > .3 ? .1 + .34 * wet : .16 * wet,
      puddleAlpha: wet > .3 ? .3 + .42 * wet : 0,
      rippleAlpha: raining ? .25 + .45 * clamp01(Number(ws.intensity) || 0) : 0,
      // Usure : raccords sombres et peinture claire effacée, révélés
      // par le contraste du sol mouillé, discrets par temps sec.
      wearAlpha: .16 + .5 * wet,
      patchAlpha: .12 + .34 * wet,
      markingAlpha: .88 - .38 * wet,
      label: snow > .55 ? 'neige' : ice > .6 ? 'verglas'
        : wet > .65 ? 'sol trempé' : wet > .3 ? 'sol mouillé'
        : wet > .05 ? 'sol humide' : 'sol sec'
    };
  }

  const api = { TILE_SIZE, tileForPoint, tileKey, parseTileKey, tileCenter, desiredTiles, tileGeoBounds, tilesIntersecting, evictionCandidates, streetLabel, truncateLabel, selectStreetSigns, LEFT_HAND_COUNTRIES, drivingSideForCountry, parseOneway, allowedDirections, trafficOffsetSign, LEVEL_HEIGHT, structureFromTags, edgeLevel, isStructureEdge, edgeSurfaceLevel, pickRoad, levelConnectorAllowed, junctionLevel, normalizeLon, lonDelta, boundsAroundKm, boundsSizeKm, crossesAntimeridian, splitBoundsForOverpass, parsePlaceResult, placeKey, upsertRecentPlace, toggleFavoritePlace, approxTimezoneForLon, tileCacheKey, pruneTileEntries, stableHash, hash01, parseCssColor, shadeHex, normalizeMaterial, normalizeRoofShape, buildingStyle, sunVector, faceShade, roofPlan, roofMesh, offsetPolygon, simplifyFootprint, buildingVolumes, buildingLOD, ignRoofMaterial, ignWallMaterial, ignRoofMeasure, ignBuildingTags, ignBuildingsToElements, mergeIgnBuildings, TERRAIN_N, smoothTerrainValues, makeTerrainGrid, sampleTerrainGrid, terrainGradient, slopeAlong, buildingBaseElevation, terrariumHeight, slippyTile, mercatorPixel, worldToLatLon, terrainTileCacheKey, driveStep, poiWeight, poiKind, densityScore, activityFactor, STREET_LIFE_SETTINGS, streetLifeSetting, streetLifeTargets, trafficSpeedForEdge, crossingClear, pedestrianThreat, WEATHER_SETTINGS, weatherSetting, seasonFor, dayOfYearFromISO, weatherStateFromCurrent, weatherParticleBudget, forcedWeatherState, groundSurfaceStyle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.OverdriveWorld = api;
})(typeof window !== 'undefined' ? window : globalThis);
