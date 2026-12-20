# PAU OVERDRIVE

Jeu de conduite arcade 2,5D situé à Pau (France).

## État du projet

- Version de départ : branche `qa/v1.6-pau` du dépôt historique [GAME-DOCK](https://github.com/FFF3347/GAME-DOCK/tree/qa/v1.6-pau).
- Version affichée dans le jeu : 1.1.
- Dépôt autonome : développement et évolution de PAU OVERDRIVE indépendamment de GAME-DOCK.
- Visibilité : privée.

## Lancement

Ouvrir `index.html` dans un navigateur moderne. Le jeu est conçu pour fonctionner localement, sans serveur applicatif.

## Données cartographiques

La carte intégrée provient d'OpenStreetMap. Les empreintes de bâtiments et espaces verts sont récupérées par le workflow GitHub Actions `Fetch Pau OSM buildings`.

© OpenStreetMap contributors — données sous licence Open Database License (ODbL) 1.0.
https://www.openstreetmap.org/copyright

Le fichier `data/pau-map.json` conserve également la source cartographique utilisée pour cette version.

## Organisation

- `index.html` : jeu autonome (interface, moteur et carte embarquée).
- `data/pau-touyas-osm.json` : réseau routier OpenStreetMap du périmètre Touyas.
- `data/pau-buildings-osm.json` : empreintes de bâtiments, parcs et eau, générées par GitHub Actions depuis OpenStreetMap.
- `README.md` : documentation du projet.

## Principes de développement

- Préserver l'autonomie du jeu.
- Tester le fonctionnement hors connexion après chaque évolution.
- Ne pas réintégrer dans GAME-DOCK sans validation explicite.
