# PAU OVERDRIVE — inventaire technique initial

> **Note historique (24 décembre 2026) :** ce document est l'audit d'origine, conservé tel quel dans son corps. Le jeu s'appelle désormais **WORLD OVERDRIVE** (« Roule chez toi. Roule partout. »), Pau restant le territoire d'origine/par défaut, et le dépôt comme l'URL GitHub Pages gardent le nom historique PAU-OVERDRIVE. Depuis cet audit, les PR #98 à #103 ont livré et fusionné le streaming de tuiles persistant, les noms de rues/panneaux, le sens de circulation local, l'adresse mondiale avec favoris/récents, le choix du lieu simplifié, les bâtiments cartoon à géométrie globale simplifiée, les bâtiments mesurés IGN BD TOPO en France, puis le boost lisible et la vraie dérive à deux pouces, testés sur iPhone. Voir le [README](../README.md) et [architecture-overdrive.md](architecture-overdrive.md) pour l'état actuel. Les clés `pau-overdrive-v1` / `pau-overdrive-cache` citées ici sont volontairement conservées pour la compatibilité des sauvegardes et du cache.

**Date de l'audit :** 21 décembre 2026  
**Périmètre :** branche `main`, fichiers `index.html`, `adventure.js`, données et workflow GitHub Actions.  
**Objectif :** identifier ce qui peut être conservé pour le projet OVERDRIVE générique.

## 1. Vue d'ensemble

Le projet est actuellement une application web monolithique. L'interface HTML/CSS est dans `index.html`. Le moteur Canvas 2D, le gameplay, la cartographie et les appels réseau sont désormais chargés depuis `js/main.js` ; `adventure.js` conserve le mode Aventure Dino. Cette première séparation ne constitue pas encore une modularisation interne du moteur. Le snapshot OSM Pau de 4 466 éléments, auparavant incorporé dans le JavaScript sans être consommé, a été retiré : la carte réelle est chargée depuis le manifeste et les ressources territoriales.

Le jeu reste une base de prototype utile. La principale dette technique pour OVERDRIVE est le couplage entre le moteur de carte et les coordonnées/données fixes de Pau, puis l'absence de services de compte et de réseau multijoueur.

## 2. Composants identifiés

| Composant | État observé | Potentiel de réutilisation |
|---|---|---|
| Rendu principal | Canvas 2D dans `index.html` | Gameplay et interface à conserver dans un premier temps |
| Graphe routier | `graph()`, `node()`, `edge()` | Bonne base de modèle routier, à extraire |
| Import OSM | `parseOSM(data, name, bounds)` | Base réutilisable après suppression des hypothèses territoriales |
| Rendu bâtiments | Géométries intégrées au modèle de carte | À conserver, puis adapter au tuilage et aux niveaux de détail |
| Végétation / espaces verts | Données OSM et fonctions dédiées à Pau | Algorithmes potentiellement réutilisables ; requêtes et emprises à généraliser |
| Véhicules / conduite | Boucle de jeu et simulation dans `index.html` | Candidat principal pour le futur `game-core` |
| Garage / véhicules spéciaux | Système existant dans le jeu | Réutilisable, à tester dans le nouveau shell |
| Aventure Dino | `adventure.js` | Gameplay réutilisable, mais progression à découpler de la carte fixe |
| Sauvegarde | `localStorage`, clé `pau-overdrive-v1` | À migrer sans perte ; versionner le format |
| Cache carte | IndexedDB, base `pau-overdrive-cache`, store `maps`, clé versionnée par territoire + emprise ; huit territoires récents | Prototype en place ; à faire évoluer vers des tuiles versionnées et un cache LRU mesuré |
| Météo | URL Open-Meteo avec coordonnées de Pau codées en dur | À rendre optionnelle et dépendante du territoire |
| Données Enedis | Requête géographique fixe dans la fonction dédiée | Couche spécifique à retirer du cœur générique ou à rendre optionnelle |
| Multijoueur | Aucun client WebSocket ou serveur identifié | À concevoir et créer |
| Distribution desktop | Pas de configuration Electron identifiée dans l'inventaire | À ajouter après stabilisation du prototype web |

## 3. Dépendances territoriales à traiter

Les exemples suivants sont des points de couplage repérés dans le code :

- Emprise Pau : bbox `[43.2956, -0.3762, 43.3656, -0.2762]` réutilisée par les chargements cartographiques.
- Coordonnées météo de Pau : latitude `43.33028`, longitude `-0.32726`.
- Import des bâtiments : fichier `data/pau-buildings-osm.json`.
- Données cartographiques de Pau conservées dans `data/pau-map.json` et autres ressources locales.
- Workflow `.github/workflows/pau-buildings.yml` : récupération de bâtiments et végétation sur une emprise fixe de Pau.
- Cache IndexedDB : une seule entrée `current`, sans identifiant de territoire ni version.
- Clé de sauvegarde : `pau-overdrive-v1`, à préserver pour compatibilité ascendante.

Ces éléments ne doivent pas être supprimés brutalement. Ils doivent être remplacés par une configuration de territoire et des adaptateurs, tout en conservant une voie de chargement historique pour Pau pendant la transition.

## 4. Contraintes de migration

1. **Sauvegardes :** lire l'ancien format `pau-overdrive-v1` et migrer de manière non destructive ; ne pas changer les identifiants des véhicules existants.
2. **Gameplay :** conserver les fonctions de conduite, missions, garage et récompenses avant d'entreprendre une refonte du rendu.
3. **Géométrie :** définir clairement le système de coordonnées du graphe et l'origine locale de chaque tuile.
4. **Découpage :** éviter de charger toute une ville dans un seul objet JavaScript ; introduire un manifeste et des tuiles.
5. **Données externes :** centraliser les URL, fournisseurs, limites de requêtes et politiques de cache.
6. **Enedis :** les données du réseau électrique sont une fonctionnalité thématique optionnelle, pas une dépendance du moteur OVERDRIVE générique.
7. **Déploiement :** garder GitHub Pages fonctionnel pendant la transition et ne pas fusionner de migration risquée sans tests.

## 5. Vérifications déjà réalisées

- Lecture du `README.md`.
- Lecture de `index.html` (environ 1,8 Mo au moment de l'audit).
- Lecture de `adventure.js`.
- Lecture du workflow `.github/workflows/pau-buildings.yml`.
- Repérage des fonctions de graphe et de parsing OSM.
- Repérage des mécanismes localStorage et IndexedDB.
- Repérage d'appels réseau et de coordonnées fixes Pau.

Cet inventaire est statique : il ne remplace pas encore un audit d'exécution dans plusieurs navigateurs, un profilage de performances ou des tests automatisés.

## 6. Résultat du lot 2 — manifeste territorial

Le manifeste `data/territories/pau.json` devient la source de vérité pour l'emprise, le centre, le point de départ, le fuseau horaire, les couches et les chemins des données. Le moteur et le workflow de génération des bâtiments consomment cette configuration. Les données cartographiques locales restent les mêmes ; aucune conversion ni régénération de la carte n'est nécessaire pour cette étape.

La météo, le point de départ, les requêtes OSM/IGN/Enedis et les chargements de bâtiments ne dépendent plus de coordonnées Pau dupliquées dans le moteur. La clé de sauvegarde existante et les identifiants de véhicules sont conservés.

## 7. Limite assumée et étape suivante

Le jeu démarre encore sur le territoire Pau défini par défaut et utilise ses ressources locales. La recherche d'une ville, la sélection d'un quartier et le téléchargement d'un territoire inédit restent le lot 3. Le présent lot ne prétend donc pas encore rendre n'importe quelle ville jouable.
