# WORLD OVERDRIVE

**Roule chez toi. Roule partout.**

Jeu de conduite arcade sur cartes réelles OpenStreetMap : pars de Pau, territoire d’origine et par défaut, ou choisis n’importe quelle adresse dans le monde. Le dépôt GitHub conserve pour l’instant son nom historique **PAU-OVERDRIVE**.

## Accès et distributions

| Format | Cible | État |
|---|---|---|
| Web | Navigateur, hébergement GitHub Pages | Disponible |
| Web autonome | Serveur statique personnel ou autre hébergeur | Compatible : servir la racine du dépôt |
| PC Windows | Exécutable portable x64 (Electron) | Prototype généré par GitHub Actions |
| macOS | Application desktop | Prévu, non construit ni testé |
| Téléphone / tablette | Navigateur mobile, interface tactile | Fonctionnel, testé sur iPhone ; optimisations continues |
| Application mobile installable | PWA, puis wrapper natif si utile | À étudier |

**Version web :** https://fff3347.github.io/PAU-OVERDRIVE/

**Télécharger le prototype Windows :** ouvrir [la dernière compilation](https://github.com/FFF3347/PAU-OVERDRIVE/actions/workflows/build-windows.yml), choisir une exécution réussie, puis télécharger l'artefact `OVERDRIVE-Windows-x64`. L'artefact est temporaire (14 jours). Ce n'est pas encore une version de distribution signée.

## Comment jouer

1. **Jouer à Pau** : un tap sur l'écran d'accueil, le territoire d'origine démarre immédiatement.
2. **Choisir une adresse** : tape une adresse, une ville ou un lieu, n'importe où dans le monde, puis touche le bon résultat — la carte se charge et la partie démarre directement, sur la route la plus proche de l'adresse. Le trafic respecte le côté de conduite du pays et les sens uniques ; les panneaux affichent les noms de rues.
3. **Mes lieux** : tes favoris et adresses récentes se relancent en un tap, depuis l'accueil ou la page des lieux.
4. En roulant, la carte se prolonge toute seule par tuiles de 1 km (streaming) : pas de bord de carte, même loin de la zone de départ.
5. Les réglages fins (taille de zone en km, ajustement sur la carte, coordonnées, import/export) sont dans **Options avancées**, repliées par défaut.
6. **Dérive et boost** : sur portable, **2 pouces suffisent** — gaz à droite et direction poussée franchement à gauche, tenue un instant à vitesse suffisante, déclenchent la **dérive assistée** sans bouton ; recentrer la direction ou contre-braquer pour en sortir (réglable dans Réglages, activée par défaut sur tactile). Le bouton **DÉRIVE** (ou espace) reste disponible pour la précision. Vraie glisse de travers, traces de pneus, fumée et crissement ; dériver proprement recharge la jauge. **Boost** : bouton **BOOST** (ou Maj), ou **double-appui rapide en haut du joystick gaz** pour le verrouiller à 2 pouces (re-double-appui pour couper) ; poussée autonome même sans gaz, flammes, lignes de vitesse et son dédié. Sous la pluie, la glisse est plus facile et plus longue. Chaque voiture a son caractère (la RALLY X glisse volontiers, la VOLT S accroche, la NIGHT GT booste fort).

### Lancer sur PC

- Web local : `python -m http.server 8000`, puis ouvrir `http://localhost:8000`.
- Desktop développeur : installer Node.js 22+, lancer `npm install`, puis `npm start`.
- Build portable Windows : `npm run dist:win` (Windows x64).
- Les données cartographiques dynamiques et les services de recherche nécessitent Internet.
- Tests automatisés : `node scripts/validate-game.mjs` et `node scripts/test-world.mjs`.

## État actuel

- Jeu 2,5D Canvas : conduite libre et mode Aventure Dino.
- Pau reste le territoire de référence, défini par `data/territories/pau.json`.
- Choix du lieu simplifié, pensé mobile : l'accueil affiche le lieu actuel et trois entrées lisibles (« Jouer à Pau », « Choisir une adresse », « Mes lieux »), avec rejeu des favoris/récents en un tap. Taper un résultat d'adresse (recherche mondiale, désambiguïsation par pays/code postal) charge la carte et démarre directement la partie, avec progression et annulation ; zone en kilomètres, ajustement Leaflet, coordonnées et import/export sont repliés dans « Options avancées ». Départ sur la route la plus proche de l'adresse, fuseau horaire et horloge locale détectés automatiquement.
- Import OSM à la demande en quatre secteurs, avec endpoints de repli, déduplication et cache local des territoires.
- Shell Electron Windows portable avec serveur HTTP local limité à loopback et configuration de fenêtre sécurisée.
- Validation statique JavaScript, manifestes territoriaux et configuration desktop dans GitHub Actions.
- Panneaux et noms de rues : rue courante dans le HUD, panneaux aux intersections proches, étiquettes sur les grands axes et la minimap.
- Sens de circulation local : côté de conduite selon le pays du territoire (recherche d'adresse ou géocodage inverse), sens uniques OSM (`oneway`, ronds-points, autoroutes) respectés par le trafic et les itinéraires de poursuite.
- Bâtiments réalistes, style cartoon/manga : aplats saturés, ombrage cel en paliers nets, contours encrés, motifs dessinés plutôt que photos ; réalisme des formes, des données et de la lumière, pas photoréalisme. Style déduit des tags OpenStreetMap (type, couleurs et matériaux de façade/toit, forme de toit, étages, commerce au rez-de-chaussée) avec replis déterministes par empreinte ; toitures en pente 2 ou 4 pans par défaut pour l'habitat français (OSM ne dit presque jamais roof:shape : à Pau, 94,5 % des bâtiments sont building=yes, le jeu devine donc la pente sauf preuve contraire — tour, hangar, grand commerce, toit plat explicite), tuiles terre cuite dans le Sud-Ouest, ardoise au nord/ouest, zinc pour l'immeuble parisien ; géométrie globale simplifiée : l'empreinte cadastrale est simplifiée puis décomposée en 1 à 3 volumes rectangulaires alignés sur les murs dominants, chacun avec un toit propre 2 ou 4 pans lisible en cartoon (les collisions gardent l'empreinte réelle), toit plat à acrotère pour les volumes réellement plats, textures procédurales (tuiles, ardoise, zinc, brique, pierre, verre…), fenêtres par étage éclairées le soir, volets, balcons, vitrines, cheminées, fenêtres de toit et panneaux solaires ; ombrage des façades et pans de toit selon le soleil de l'heure locale, ombres portées au sol, niveau de détail par distance pour protéger les FPS mobiles.
- Bâtiments mesurés IGN en France : pour Pau et tout territoire français choisi par adresse, les empreintes, hauteurs réelles, nombre d'étages, nature/usage et matériaux proviennent de la BD TOPO IGN (WFS Géoplateforme `data.geopf.fr`, couche `BDTOPO_V3:batiment`, sans clé, Licence Ouverte Etalab 2.0, attribution © IGN dans le HUD). À Pau, 31 337 bâtiments IGN dont 98 % avec hauteur mesurée, contre 14 hauteurs explicites sur 31 008 bâtiments OSM. Routes, noms de rues et commerces restent OpenStreetMap (le commerce OSM est reporté sur l'empreinte IGN correspondante) ; hors France, OSM seul ; si l'IGN est indisponible, lent ou vide, repli automatique et transparent sur les bâtiments OSM. La hauteur de toit mesurée (altitudes IGN) prouve la pente ou le plat quand elle existe ; sinon pente 2/4 pans par défaut pour l'habitat français. Le style cartoon/manga et la géométrie globale simplifiée (1 à 3 volumes) sont inchangés : ce sont les données qui deviennent mesurées. Chargement paginé en arrière-plan (la partie démarre sur les routes), streaming de tuiles français également en IGN, tuiles persistées avec les empreintes IGN.
- Conduite arcade : vecteur vitesse distinct du cap, angle de glisse piloté au volant et au bouton dérive (borné, sortie progressive, contre-braquage stabilisateur, pluie plus glissante), traces de pneus et fumée cartoon, crissement proportionnel à la glisse ; boost autonome sans gaz, flammes d'échappement, lignes de vitesse, léger recul de caméra, jauge rechargée par la dérive propre. Physique pure et testée en simulation headless (`driveStep` dans `js/world.js`).
- Streaming de tuiles : la carte OSM se charge progressivement par tuiles de 1 km autour du joueur, en anticipant la direction de déplacement, pour rouler au-delà de la zone initiale sans bord apparent. Les tuiles téléchargées sont persistées dans IndexedDB (14 jours, plafonds de nombre et de volume) et réutilisées au rechargement.

Le prototype géographique dépend encore de services publics OSM/Overpass/Nominatim et de services externes. Ils ne constituent pas une infrastructure garantie ni une API commerciale gratuite et illimitée. La version desktop actuelle reste connectée pour les fonctions cartographiques.

## Pipeline graphique

- Post-traitement WebGL2 facultatif : tonalité cinématographique, bloom léger, flou directionnel lié à la vitesse, accumulation temporelle douce, brume colorimétrique, vignettage et grain subtil.
- Repli automatique sur le rendu Canvas si WebGL2 est indisponible ; HUD et mini-carte restent nets.
- Le moteur étant 2,5D Canvas, l'éclairage HDRI, les matériaux PBR et les réflexions physiques nécessitent une migration géométrique ultérieure. Voir [la documentation du pipeline](docs/graphics-pipeline.md).

## Performances graphiques

- Compteur FPS intégré au HUD, actualisé en continu.
- Résolution interne du Canvas ajustée automatiquement selon la cadence mesurée : baisse progressive si elle reste sous 48 FPS, remontée graduelle au-dessus de 57 FPS.
- Densité des arbres affichés, détails du sol et particules de pluie réduits automatiquement lorsque la cadence chute, puis restaurés progressivement.
- Échelle de rendu bornée entre 55 % et 100 % de la résolution d'écran (avec prise en compte du ratio de pixels de l'appareil) ; le jeu conserve ainsi une interface nette tout en réduisant la charge graphique lorsque nécessaire.

## Modes de jeu

### Conduite libre
Exploration de la carte, conduite arcade et interactions avec l'environnement.

### Aventure Dino
- 8 œufs et 5 coffres à collecter.
- Collection de quatre espèces : T-Rex, Tricératops, Stégosaure et Brachiosaure.
- Rencontre avec un dinosaure : aucune perte d'intégrité, aucun recul ni tonneau ; chaque contact effectif rapporte 25 € et déclenche un grognement.
- Garage avec couleurs et décoration à débloquer.
- Dinosaure copilote, missions et parcours à checkpoints.
- Progression enregistrée localement dans le navigateur ; elle n'est pas synchronisée entre appareils.

## Architecture et documentation

- `index.html` : interface web et point d'entrée.
- `js/world.js` : helpers purs testables (noms de rues, sens de circulation, tuiles de streaming, style/toiture/soleil des bâtiments), chargés avant le moteur.
- `js/main.js` : moteur principal Canvas 2D.
- `adventure.js` : mode Aventure Dino.
- `electron/main.cjs` : shell desktop Electron.
- `data/territories/` : manifestes territoriaux.
- `data/` : données géographiques et assets Pau.
- `scripts/` : validation et préparation des assets desktop.
- `docs/architecture-overdrive.md` : architecture cible et stratégie de migration.
- `docs/distribution-and-platforms.md` : stratégie multi-appareils et multi-formats.
- `docs/graphics-pipeline.md` : pipeline graphique, interface, cache et streaming.
- `docs/audit-technique-initial.md` : audit technique historique (ancien nom PAU OVERDRIVE).

## Limites connues

- La recherche d'adresse et la première traversée d'une zone dépendent de services publics (Nominatim, Overpass) sans garantie de disponibilité ni de débit ; le cache local (territoires, tuiles, réponses cartographiques) prend le relais ensuite.
- Les zones très denses peuvent différer les bâtiments pour garder le jeu fluide ; le streaming complète en roulant.
- Le décor IGN/Enedis reste propre au territoire de Pau ; ailleurs, le décor vient d'OpenStreetMap.
- La progression est locale au navigateur, sans synchronisation entre appareils, et il n'y a pas encore de multijoueur.
- Le joueur reste libre de rouler à contresens : seul le trafic respecte le sens de circulation (arcade oblige).
- Le dépôt GitHub et l'URL GitHub Pages conservent le nom historique PAU-OVERDRIVE ; les clés de sauvegarde et de cache locales aussi, pour ne perdre aucune donnée.

## Principes de développement

1. Un même cœur de jeu et des interfaces adaptées aux différents supports.
2. Préserver la version web GitHub Pages et permettre l'auto-hébergement statique.
3. Garder la distribution desktop indépendante du mode web.
4. Ne pas confondre hébergement du jeu et serveur multijoueur : le second sera un service distinct.
5. Conserver les sauvegardes locales existantes pendant la migration.
6. Tester sur écran tactile, clavier/souris et manette avant d'annoncer une compatibilité.
7. Ne pas engager de frais, comptes externes ou publication commerciale sans validation.

## Données et attribution

Les données OpenStreetMap sont sous licence ODbL 1.0 ; afficher l'attribution requise et respecter les obligations applicables. Certaines couches peuvent provenir d'autres sources (notamment IGN et données ouvertes Enedis) et conservent leurs propres conditions.

- © OpenStreetMap contributors — https://www.openstreetmap.org/copyright
- IGN — https://www.ign.fr/


### Rencontres avec les dinosaures
Chaque contact effectif rapporte 25 € et déclenche un grognement synthétisé via Web Audio. Le contact est sans danger : il ne réduit pas l'intégrité du véhicule, ne provoque ni recul ni tonneau et n'augmente pas le niveau de poursuite. La récompense et le son ne se répètent pas tant que le véhicule reste au contact du même dinosaure.

### HUD et bandeau de mission
Le bandeau de mission/conduite libre est placé dans le flux normal de l'interface et non plus en superposition absolue. Il ne doit pas recouvrir les jauges d'intégrité/énergie, y compris sur les petits écrans.


### Cache local et mode hors ligne

WORLD OVERDRIVE installe un Service Worker sur HTTPS (GitHub Pages) ou localhost. Il conserve les fichiers de l'application et met en cache les réponses cartographiques Overpass/IGN pendant 14 jours (maximum 80 réponses). Les cartes importées sont également conservées dans IndexedDB. Le cache est réutilisé au prochain lancement ; les données expirées sont actualisées lorsque le réseau est disponible. Un bouton de vidage est disponible dans **Réglages**. Le premier lancement et les nouvelles zones nécessitent une connexion. Voir [le détail technique](docs/graphics-pipeline.md#cache-persistant-et-demarrage--23-decembre-2026).

### Streaming de tuiles et limites connues

Sur les cartes OSM (Pau et territoires choisis par adresse), les tuiles de 1 km autour du joueur sont téléchargées via Overpass au fil de la conduite, une à la fois, puis fusionnées dans la carte (déduplication des segments et bâtiments, origine géographique stable au centre du territoire). Garde-fous : plafond d'objets par tuile (les bâtiments sont différés dans les zones très denses), éviction des tuiles lointaines au-delà de 70 000 segments ou 45 000 bâtiments, pause entre requêtes et repli sur trois serveurs Overpass. Les tuiles streamées sont persistées dans IndexedDB avec expiration à 14 jours et plafonds (120 tuiles, environ 40 Mo, 3 Mo par tuile maximum) ; le cache du service worker accélère aussi les rechargements. Les zones traversant l'antiméridien sont découpées pour Overpass et projetées sans discontinuité. Limites : la première traversée d'une zone dépend du réseau et de la disponibilité d'Overpass, le décor végétation/réseau IGN-Enedis reste propre au territoire initial (les bâtiments IGN, eux, suivent le streaming en France), et les missions continuent de cibler le réseau déjà chargé.
