# PAU OVERDRIVE

Jeu de conduite arcade 2,5D situé à Pau (France).

## État du projet

- Version de départ : branche `qa/v1.6-pau` du dépôt historique [GAME-DOCK](https://github.com/FFF3347/GAME-DOCK/tree/qa/v1.6-pau).
- Version affichée dans le jeu : 1.1.
- Dépôt autonome : développement et évolution de PAU OVERDRIVE indépendamment de GAME-DOCK.
- Visibilité : privée.

## Lancement

Pour tester localement dans un navigateur, lancer un serveur statique à la racine (par exemple `python -m http.server 8000`) puis ouvrir `http://localhost:8000`. Les chargements cartographiques nécessitent une connexion Internet.

Le jeu est également publié avec GitHub Pages :
https://fff3347.github.io/PAU-OVERDRIVE/

## Territoire et données cartographiques

Le territoire de référence est défini dans `data/territories/pau.json` : emprise, centre, point de départ, fuseau horaire, sources, couches et chemins des données. Le moteur et le workflow de récupération des bâtiments lisent ce manifeste plutôt que de maintenir leurs propres coordonnées Pau.

Le sélecteur territorial est intégré : recherche par nom, sélection manuelle sur carte et rectangle ajustable. Le chargement d'un quartier est effectué à la demande en quatre secteurs, avec cache local par territoire/emprise. Les endpoints OSM communautaires restent des sources de prototype et ne garantissent pas un service commercial illimité.

## Prototype desktop Windows\n\nUn shell Electron permet de tester le jeu dans une fenêtre PC. Après installation de Node.js, lancer `npm install` puis `npm start`. Le build portable Windows x64 est produit avec `npm run dist:win`. GitHub Actions publie également un artefact de test lors des PR et des changements du shell. Cette version n'est ni signée ni intégrée à Steam ; elle utilise encore les services cartographiques Internet du prototype.\n\n## Modes de jeu

### Conduite libre

Le mode de conduite libre conserve l'expérience arcade habituelle : exploration de la carte de Pau, conduite et interactions avec l'environnement.

### Aventure Dino

Le mode **Aventure Dino** ajoute une progression ludique pensée pour les jeunes joueurs, sans vies à perdre ni pénalités :

- **Exploration et collecte** : 8 œufs de dinosaures et 5 coffres au trésor sont répartis sur les routes de la carte. Leur collecte rapporte respectivement 25 et 50 crédits.
- **Collection** : carnet de quatre espèces (T-Rex, Tricératops, Stégosaure et Brachiosaure). Le Stégosaure se débloque après 3 œufs et le Brachiosaure après 6 œufs.
- **Garage** : choix parmi sept couleurs de carrosserie ; les nouvelles couleurs coûtent 100 crédits. Une décoration dinosaure est disponible pour 150 crédits.
- **Copilote** : sélection d'un dinosaure compagnon affiché près du véhicule.
- **Missions** : quatre objectifs progressifs (collecter des œufs, ouvrir des coffres, découvrir des espèces et terminer un parcours), avec récompenses en crédits.
- **Parcours** : circuit à quatre checkpoints, sans chronomètre obligatoire ; le passage d'un checkpoint recharge le boost. La réussite rapporte 150 crédits.

Les crédits, objets collectés, découvertes, couleurs achetées, décoration, copilote et récompenses de missions sont conservés dans la sauvegarde locale du navigateur. La progression n'est donc pas synchronisée entre appareils ou navigateurs.

Le parcours utilise les routes de la carte courante : il ne s'agit pas encore d'une aire de jeu séparée avec rampes ou tunnels dédiés. Les dinosaures débloqués dans la collection servent de compagnons ; ils ne correspondent pas à de nouveaux modèles 3D ajoutés au monde.

## Données cartographiques

La carte intégrée provient d'OpenStreetMap. Les empreintes de bâtiments et espaces verts sont récupérées par le workflow GitHub Actions `Fetch Pau OSM buildings`.

© OpenStreetMap contributors — données sous licence Open Database License (ODbL) 1.0.
https://www.openstreetmap.org/copyright

Le fichier `data/pau-map.json` conserve également la source cartographique utilisée pour cette version.

## Organisation

- `index.html` : interface HTML/CSS et point d'entrée web.
- `js/main.js` : moteur principal Canvas 2D, conduite, carte et appels réseau.
- `adventure.js` : mode Aventure Dino (collectibles, collection, garage, copilote, missions et parcours).
- `data/pau-touyas-osm.json` : réseau routier OpenStreetMap du périmètre Touyas.
- `data/pau-buildings-osm.json` : empreintes de bâtiments, parcs et eau, générées par GitHub Actions depuis OpenStreetMap.
- `README.md` : documentation du projet.
- `docs/architecture-overdrive.md` : architecture cible pour l'évolution vers OVERDRIVE (territoires au choix, cartes chargées à la demande et multijoueur).
- `docs/audit-technique-initial.md` : inventaire technique initial et dépendances actuelles à Pau.

## Évolution vers OVERDRIVE

Le projet explore une évolution vers un jeu de conduite arcade multijoueur permettant de rechercher une ville par son nom, de sélectionner un quartier sur une carte interactive et de charger les données géographiques à la demande.

Cette évolution est documentée et planifiée, mais n'est pas encore implémentée. La version Pau actuelle reste la version de référence pendant la migration.

## Principes de développement

- Préserver l'autonomie du jeu.
- Tester le fonctionnement hors connexion après chaque évolution.
- Vérifier le rendu et les commandes sur écran tactile, notamment sur iPhone.
- Ne pas réintégrer dans GAME-DOCK sans validation explicite.
