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
    return 'tile:' + geoBounds.map(v => Number(v).toFixed(5)).join(',');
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
    const provenance = {
      facadeColor: parseCssColor(t['building:colour'] || t['building:color']) ? 'mapped' : 'generated',
      roofColor: parseCssColor(t['roof:colour'] || t['roof:color']) ? 'mapped' : 'generated',
      facadeMaterial: t['building:material'] ? 'mapped' : 'generated',
      roofMaterial: t['roof:material'] ? 'mapped' : 'generated',
      roofShape: t['roof:shape'] ? 'mapped' : 'generated',
      levels: levels ? 'mapped' : 'estimated',
      height: Number(t.height) ? 'measured' : levels ? 'estimated' : 'generated'
    };
    return {
      type, seed: stableHash(seed), levels, roofLevels, houseLike, apartmentLike, commercial, church, small, provenance,
      roofShape, roofMaterial, facadeMaterial,
      facadeColor: parseCssColor(t['building:colour'] || t['building:color']) || pickStable(facadePalettes[facadeMaterial] || facadePalettes.plaster, seed + ':facadecolor'),
      roofColor: parseCssColor(t['roof:colour'] || t['roof:color']) || pickStable(roofPalettes[roofMaterial] || roofPalettes.tiles, seed + ':roofcolor'),
      roofHeight: Math.max(0, Math.min(12, Number(t['roof:height']) || 0)),
      groundUse: t.shop ? 'shop' : t.amenity ? 'amenity' : commercial ? 'commercial' : houseLike ? 'house' : 'residential',
      litRatio: .35 + hash01(seed + ':lit') * .4
    };
  }

  /*
   * Soleil approximatif depuis l'heure locale et la latitude.
   * Coordonnées monde : x vers l'est, y vers le sud. Le vecteur pointe
   * vers le soleil ; elevation < 0 la nuit.
   */
  function sunVector(hour, latitude) {
    const h = ((Number(hour) || 0) % 24 + 24) % 24;
    const lat = Math.max(-70, Math.min(70, Number(latitude) || 43));
    const dayAngle = (h - 6) / 12 * Math.PI; // 6h lever, 18h coucher (approx.)
    const maxElevation = Math.max(.18, (72 - Math.abs(lat - 12)) * Math.PI / 180);
    const elevation = Math.sin(dayAngle) * maxElevation;
    const hemisphere = lat < 0 ? -1 : 1;
    const azimuth = Math.PI + (h - 12) / 12 * Math.PI * hemisphere; // midi au sud (nord)
    const cosEl = Math.cos(Math.max(-.2, Math.min(1.2, elevation)));
    return {
      x: Math.sin(azimuth) * cosEl,
      y: -Math.cos(azimuth) * cosEl,
      z: Math.sin(elevation),
      elevation,
      isDay: elevation > .02,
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

  // Niveau de détail bâtiment selon la distance au joueur (mètres monde).
  function buildingLOD(distance) {
    if (distance < 300) return 2;
    if (distance < 750) return 1;
    return 0;
  }


  const api = { TILE_SIZE, tileForPoint, tileKey, parseTileKey, tileCenter, desiredTiles, tileGeoBounds, tilesIntersecting, evictionCandidates, streetLabel, truncateLabel, selectStreetSigns, LEFT_HAND_COUNTRIES, drivingSideForCountry, parseOneway, allowedDirections, trafficOffsetSign, normalizeLon, lonDelta, boundsAroundKm, boundsSizeKm, crossesAntimeridian, splitBoundsForOverpass, parsePlaceResult, placeKey, upsertRecentPlace, toggleFavoritePlace, approxTimezoneForLon, tileCacheKey, pruneTileEntries, stableHash, hash01, parseCssColor, shadeHex, normalizeMaterial, normalizeRoofShape, buildingStyle, sunVector, faceShade, roofPlan, buildingLOD };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.OverdriveWorld = api;
})(typeof window !== 'undefined' ? window : globalThis);
