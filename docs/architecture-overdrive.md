# WORLD OVERDRIVE — architecture cible et stratégie de migration

**Statut :** architecture cible et état livré, mise à jour le 24 décembre 2026 après fusion des PR #98 à #103  
**Base technique auditée :** WORLD OVERDRIVE (anciennement PAU OVERDRIVE), branche `main`  
**Principe :** faire évoluer le jeu existant sans interrompre la version Pau publiée ni imposer une réécriture immédiate.

## 1. Vision produit

WORLD OVERDRIVE est un jeu de conduite arcade dont les territoires sont choisis par les joueurs ; le multijoueur reste une cible ultérieure, pas une fonction livrée.

Chaque joueur doit pouvoir :
- rechercher une ville, une commune, un quartier ou une adresse par son nom ;
- sélectionner ou ajuster une zone sur une carte interactive ;
- charger les données géographiques de cette zone à la demande via Internet ;
- à terme, rejoindre une session multijoueur utilisant exactement le même territoire et la même version de carte.

Pau reste le territoire d'origine et par défaut. Le jeu s'appelle désormais **WORLD OVERDRIVE** (« Roule chez toi. Roule partout. ») ; le dépôt GitHub conserve pour l'instant son nom historique PAU-OVERDRIVE, décision séparée.

## 2. Principes d'architecture

1. **Préserver l'existant :** ne pas supprimer la version Pau, son gameplay ni ses sauvegardes pendant les premières étapes.
2. **Séparer les responsabilités :** moteur de jeu, données géographiques, services cartographiques, services en ligne et distribution PC doivent avoir des interfaces explicites.
3. **Géographie indépendante :** aucune coordonnée, bbox, URL ou identifiant de ville ne doit être codé en dur dans le moteur générique.
4. **Chargement à la demande :** le client ne télécharge que les tuiles nécessaires à la zone et au voisinage du joueur.
5. **Versionner les territoires :** une session multijoueur référence un territoire et une version immuable de ses données.
6. **Serveur autoritaire :** les résultats de course, récompenses, inventaires et états partagés sont validés côté serveur.
7. **Fournisseurs interchangeables :** géocodage, données OSM, tuiles cartographiques et hébergement doivent pouvoir changer sans réécrire le jeu.
8. **Licences et coûts maîtrisés :** ne pas dépendre des serveurs publics communautaires comme d'une infrastructure de production garantie.

## 3. Architecture logique cible

```text
WORLD OVERDRIVE
├── Clients
│   ├── Web (prototype et accès navigateur)
│   └── Desktop (Electron / Steam, cible PC)
│
├── Packages partagés
│   ├── game-core          Conduite, physique arcade, véhicules, règles locales
│   ├── game-renderer      Rendu monde, caméra, effets et interface graphique
│   ├── map-engine         Graphe routier, coordonnées locales, chargement des tuiles
│   ├── map-contracts      Modèles Territory, Tile, MapVersion et métadonnées
│   ├── multiplayer-client Protocole réseau et interpolation des joueurs
│   └── shared             Types, validation et utilitaires communs
│
├── Services en ligne
│   ├── api                Comptes, profils, progression et catalogue des territoires
│   ├── map-service        Recherche, géocodage, validation et génération des cartes
│   ├── tile-storage       Stockage et distribution des tuiles versionnées
│   └── session-server     Matchmaking, sessions et simulation réseau autoritaire
│
└── Données
    ├── PostgreSQL + PostGIS (catalogue géographique et index spatiaux)
    └── Stockage objet / CDN (tuiles générées et versionnées)
```

Cette arborescence est une cible logique, pas une obligation de créer immédiatement tous ces dépôts, packages ou services. Le premier incrément doit rester simple : modularisation progressive dans le dépôt existant, puis extraction seulement lorsque les interfaces sont stabilisées.

## 4. Parcours de sélection d'un territoire

### 4.1 Recherche par nom

Parcours livré (décembre 2026), pensé mobile et minimal en taps :

1. L'accueil affiche le lieu actuel et trois entrées : « Jouer à Pau », « Choisir une adresse », « Mes lieux » (favoris/récents relançables en un tap).
2. Le joueur saisit une adresse ; Nominatim renvoie jusqu'à cinq résultats désambiguïsés (code postal, localité, pays, conduite à gauche le cas échéant).
3. Toucher un résultat charge la zone (3 × 3 km par défaut, en kilomètres partout sur le globe, antiméridien géré) et démarre directement la partie, départ sur la route la plus proche de l'adresse, avec progression et annulation.
4. L'ajustement fin (taille de zone, rectangle Leaflet, coordonnées, import/export) vit dans « Options avancées », repliées par défaut.

### 4.2 Sélection sur carte

1. Le joueur déplace et zoome la carte.
2. Il dessine ou ajuste un rectangle/polygone de jeu.
3. Le client envoie les coordonnées géographiques au service de carte.
4. Le service contrôle la surface, la couverture et les limites techniques.
5. Le jeu présente un aperçu et les informations de disponibilité avant génération.

**État livré :** recherche Nominatim désambiguïsée (cinq résultats maximum), fond Leaflet/OpenStreetMap dans les options avancées, chargement initial Overpass en quatre secteurs avec serveurs de repli, bâtiments IGN BD TOPO en France avec repli OpenStreetMap, puis streaming de tuiles de 1 km autour du joueur. Cela ne remplace pas encore un service cartographique de production ni un cache tuilé CDN.

Les deux parcours convergent vers le même objet de territoire. La recherche par nom n'est donc pas une voie technique distincte de la sélection manuelle.

### 4.3 Contrat conceptuel d'un territoire

```json
{
  "territoryId": "stable-id",
  "displayName": "Pau — centre",
  "bounds": {
    "south": 43.30,
    "west": -0.38,
    "north": 43.36,
    "east": -0.27
  },
  "mapVersion": "version-id",
  "dataLicense": "ODbL-1.0",
  "attribution": "© OpenStreetMap contributors"
}
```

Exemple de structure uniquement : les coordonnées ci-dessus illustrent le format et ne définissent pas les limites d'un futur territoire commercial.

## 5. Pipeline cartographique

Le pipeline de génération doit être côté service, pas dans la boucle de rendu du jeu.

1. **Résoudre la zone :** normaliser la bbox ou le polygone et appliquer des limites de taille.
2. **Collecter :** obtenir les routes, bâtiments et autres couches utiles auprès de fournisseurs autorisés.
3. **Normaliser :** convertir les géométries, attributs et systèmes de coordonnées dans un format interne stable.
4. **Nettoyer :** filtrer les voies non jouables, corriger les géométries invalides et gérer les éléments incomplets.
5. **Projeter :** convertir les coordonnées géographiques vers un repère local métrique adapté à la zone.
6. **Construire le graphe :** nœuds, segments, intersections, sens de circulation disponibles et propriétés de route.
7. **Tuiler :** découper les données en secteurs spatiaux avec identifiants déterministes.
8. **Versionner :** publier un manifeste immuable associant territoire, version, attribution, licence et liste des tuiles.
9. **Distribuer :** fournir manifeste et tuiles via HTTP(S), idéalement depuis un stockage objet/CDN.
10. **Charger :** le client charge d'abord la tuile du joueur, puis les voisines nécessaires, et libère les secteurs éloignés.

### Tuiles et niveaux de détail

Le prototype livré utilise des tuiles de **1 km**, anticipées selon la vitesse et la direction, avec une requête à la fois, des plafonds d'objets et une éviction des tuiles lointaines. Une future distribution serveur/CDN devra revalider cette taille par des mesures de densité, de complexité des bâtiments et de débit réseau ; elle n'est pas un contrat définitif.

Chaque tuile doit porter au minimum :
- son identifiant spatial et sa version ;
- son système de coordonnées / origine locale ;
- les segments routiers et intersections ;
- les bâtiments et couches de décor disponibles ;
- les références de provenance et de licence ;
- une empreinte de contenu permettant cache et vérification d'intégrité.

Les détails visuels doivent être simplifiés à distance. Le chargement progressif doit éviter les blocages de la boucle de jeu.

## 6. Contrat de carte et compatibilité multijoueur

Une session référence au minimum :
- `territoryId` ;
- `mapVersion` ;
- `rulesetVersion` ;
- `sessionId`.

Un client ne rejoint pas une session tant qu'il ne dispose pas de la version cartographique requise. Si elle manque, il télécharge les tuiles nécessaires avant de rejoindre.

La version de carte ne doit pas être remplacée sous une session active. Une mise à jour crée une nouvelle version ; les sessions existantes terminent avec leur version initiale.

## 7. Multijoueur — cible de départ

Pour le premier prototype réseau :
- sessions privées, puis publiques ;
- cible initiale de 4 à 8 joueurs par session, à valider par tests ;
- WebSocket ou protocole temps réel équivalent ;
- serveur autoritaire pour état partagé, validation des courses et récompenses ;
- interpolation côté client pour l'affichage fluide des autres véhicules ;
- prédiction locale limitée pour le véhicule du joueur ;
- reconnexion et gestion explicite des pertes réseau.

Le serveur ne doit pas transmettre toutes les données cartographiques à chaque joueur : il transmet les états dynamiques de session. Les cartes statiques sont chargées depuis le service cartographique et mises en cache côté client.

## 8. Stockage local et cache

Le jeu utilise `localStorage` pour la progression et IndexedDB pour le cache cartographique. La base historique `pau-overdrive-cache`, en version 3, contient les magasins `maps`, `tiles`, `places` et `terrain` : huit territoires récents au maximum, tuiles streamées persistées 14 jours avec plafonds de 120 entrées, environ 40 Mo au total et 3 Mo par tuile, favoris et récents avec repli `localStorage`, grilles d'élévation persistées 30 jours avec plafond de 240 tuiles. Le service worker conserve l'application (`overdrive-app-v25` au 28 décembre 2026) et jusqu'à 80 réponses GET Overpass/IGN/Terrarium pendant 14 jours. Une carte Pau déjà mise en cache peut être restaurée si son fichier réseau est inaccessible. Le modèle cible doit encore distinguer :
- sauvegarde locale de profil et préférences ;
- progression synchronisée côté compte, si le joueur est connecté ;
- cache de tuiles livré côté client : tuiles streamées persistées dans IndexedDB (expiration 14 jours, plafonds 120 tuiles / ~40 Mo), clé par emprise géographique — décaler la zone initiale peut donc changer l'alignement de grille et limiter le partage entre territoires voisins ; favoris et récents persistés dans le même IndexedDB ;
- cache HTTP avec durée de validité et contrôle d'intégrité.

Le mode de fonctionnement visé est **connecté pour rechercher et télécharger les cartes**. Le cache permet de ne pas re-télécharger inutilement les tuiles déjà obtenues. Il ne faut pas promettre un mode hors ligne complet tant que les règles de cache, les sessions et les droits des fournisseurs n'ont pas été conçus et testés.

## 9. Technologies proposées — à valider par prototypes

| Domaine | Candidat | Décision |
|---|---|---|
| Application PC | Electron 45 | Shell Windows x64 portable ajouté ; à tester avant distribution |
| Rendu 3D | Three.js / WebGL | Évaluation nécessaire ; le moteur actuel est Canvas 2D |
| Carte de sélection | Leaflet + tuiles OpenStreetMap livrés dans les options avancées ; MapLibre GL JS candidat | Réévaluer seulement si l'aperçu doit devenir un vrai éditeur cartographique |
| Données routières | OpenStreetMap via fichiers locaux et Overpass | Livré ; infrastructure de production et conditions d'usage à traiter avant diffusion commerciale |
| Géocodage | Nominatim public livré pour la recherche et le pays | Fournisseur interchangeable à prévoir ; ne pas dépendre du Nominatim public en production |
| Backend | Node.js / TypeScript | Candidat cohérent avec le code existant |
| Données spatiales | PostgreSQL + PostGIS | Candidat pour emprises, recherche spatiale et catalogue |
| Temps réel | WebSocket | Candidat pour sessions initiales |
| Tuiles | Stockage objet + CDN | À choisir selon coûts et volume |

Ces choix ne sont pas des dépendances installées ni des services déjà déployés. Aucun compte, abonnement ou coût d'infrastructure ne doit être engagé avant les prototypes et une estimation de charge.

## 10. Données géographiques, licences et exploitation

OpenStreetMap est sous ODbL 1.0 : attribution © OpenStreetMap contributors affichée dans le HUD et sur l'aperçu Leaflet, obligations applicables aux bases dérivées ou redistribuées à respecter. En France, les bâtiments IGN BD TOPO proviennent du WFS Géoplateforme sous Licence Ouverte Etalab 2.0, avec attribution © IGN / © IGN BD TOPO quand la couche est active et repli OpenStreetMap en cas d'échec. Nominatim sert à la recherche et au pays, Open-Meteo (CC BY 4.0, attribution HUD) à la météo réelle du lieu par défaut, au fuseau et à l'heure locale, Enedis Open Data au seul réseau HTA de Pau. Le traitement juridique exact dépendra de la façon dont les données sont transformées et fournies avec le jeu ; aucun fichier `LICENSE` racine ne précise encore la licence du code.

Les serveurs publics de tuiles et de géocodage communautaires ne constituent pas une API de production gratuite et illimitée. Le projet devra choisir un fournisseur dont les conditions autorisent l'usage commercial, ou héberger les données nécessaires.

Les couches relief, bâtiments, végétation, orthophotographies et points d'intérêt peuvent relever de sources et licences différentes. Chaque couche doit avoir une provenance et des conditions enregistrées séparément.

## 11. Sécurité, fiabilité et coûts

- Validation côté serveur des entrées géographiques et de la taille des zones.
- Limitation de débit sur recherche et génération.
- Mise en file des générations coûteuses et déduplication des demandes identiques.
- Cache partagé des territoires déjà générés.
- Limites de surface et de complexité par requête.
- Mesure des coûts de génération, stockage, transfert et sessions.
- Journaux techniques sans données personnelles superflues.
- Versionnement et possibilité de retirer une source devenue indisponible.

## 12. Plan de migration incrémental

### Lot 1 — Fondation documentaire

**Statut : implémenté et fusionné.**

- Documenter l'architecture cible et les contrats conceptuels.
- Inventorier les composants actuels réutilisables et les dépendances à Pau.
- Ne modifier aucun comportement du jeu.

### Lot 2 — Séparation du territoire Pau

**Statut : implémenté et fusionné.**

- Manifeste `data/territories/pau.json` : identifiant, emprise, centre, point de départ, fuseau horaire, sources, couches et chemins des ressources.
- Le moteur lit l'emprise pour le graphe routier, les couches OSM/IGN/Enedis et les bâtiments ; météo et point de départ utilisent le centre/point de départ du manifeste.
- Le workflow de génération des bâtiments lit la même emprise et le même chemin de sortie.
- Les fichiers de données Pau restent inchangés ; la clé `pau-overdrive-v1`, les identifiants de véhicules et le gameplay sont conservés.
- Le contrat reste volontairement simple : `territoryConfig`, `territoryBounds()` et les chemins `data.roads` / `data.buildings`.
- Cette étape ne propose pas encore de sélection d'une autre ville : elle prépare l'interface générique sans activer de territoire supplémentaire.

### Lot 3 — Sélection et chargement d'une zone

**Statut : implémenté et fusionné** — PR #99 (adresse mondiale, désambiguïsation, zone en km, antiméridien, fuseau horaire, favoris/récents, tuiles persistées) et PR #100 (parcours simplifié, nom WORLD OVERDRIVE). Reste à terme : un service cartographique de production plutôt que les services publics.

### Lot 4 — Tuilage et performances

**Statut : streaming client implémenté et fusionné** — PR #98 (tuiles de 1 km anticipées selon la direction, fusion incrémentale, éviction lointaine, noms de rues et sens de circulation) et PR #99 (persistance IndexedDB des tuiles). Restent à terme : tuiles versionnées côté serveur/CDN, grille mondiale fixe pour partager le cache entre territoires voisins, et mesures systématiques de latence/volume.

### Lot 4 bis — Bâtiments cartoon et données mesurées France

**Statut : implémenté et fusionné** — PR #101 (bâtiments cartoon/manga, toits en pente par défaut en France, géométrie globale simplifiée en 1 à 3 volumes) PR #102 (bâtiments mesurés IGN BD TOPO en France, fusion avec les commerces/noms OpenStreetMap, repli automatique, streaming IGN par tuile) et PR #112 (toits BD TOPO égout→faîtage mesurés, concept Isard MIT sans copie de code, validée par Fred le 28 décembre 2026 : champs `hauteur`/`altitude_minimale_sol`/`altitude_minimale_toit`/`altitude_maximale_toit` du WFS Géoplateforme, contour confronté au sol, pente mesurée sans plancher, plat sous 0,5 m, toit plafonné à 12 m, couverture variable — faîtage 76,2 % à Pau centre, 0 % à Paris avec repli toit généré dans la hauteur d'égout — Licence Ouverte Etalab 2.0, attribution datée dans le HUD, badge « TOITS BD TOPO · ÉGOUT→FAÎTAGE », service worker v26). La provenance measured/mapped/estimated/generated est portée par attribut. Restent à terme : hauteurs estimées hors France, réglage pour désactiver les détails générés et validation des quotas d'un service de production.

### Lot 4 ter — Conduite arcade deux pouces

**Statut : implémenté, testé sur iPhone et fusionné** — PR #103 : vraie dérive à vecteur vitesse distinct du cap, dérive assistée tactile (direction au-delà de 78 % pendant 0,18 s à environ 50 km/h sur sec, 70 % et environ 43 km/h sous la pluie), boost autonome et verrouillable par double-appui de moins de 380 ms en haut du joystick gaz. La physique pure vit dans `driveStep` (`js/world.js`) et est couverte par `scripts/test-world.mjs`, à lancer localement tant que l'étape n'est pas dans la CI distante.

### Lot 4 quater — Terrain et relief réels

**Statut : implémenté, testé sur iPhone et fusionné (PR #105)** — grille d'élévation 17 × 17 par tuile de 1 km, IGN RGE ALTI en France (API altimétrique Géoplateforme, Licence Ouverte), Terrarium/Tilezen AWS Open Data dans le monde et en repli, cache IndexedDB `terrain` 30 jours, sol cartoon en paliers avec courbes de niveau, routes et bâtiments posés sur le relief, ponts en tablier, pente active en conduite (gravité bornée, dos-d'âne, trafic), exagération réglable et repli plat hors ligne. Franchissements dénivelés : nœuds du graphe séparés par niveau (position + `layer` OSM), raccords de rampe explicites seulement quand les routes se prolongent, niveau de surface continu le long des segments (rampe d'approche, tablier, tunnel creusé entre portails), route courante du joueur choisie par continuité verticale avec hystérésis, parapets et murs de tunnel, rendu painter par niveau relatif avec découpe autour du joueur. Helpers purs dans `js/world.js`, couverts par `scripts/test-world.mjs` ; traversées vérifiées en smoke hors navigateur sur le croisement réel avenue de Buros / A64 à Pau et un tunnel synthétique.

### Lot 4 quinquies — Vie des rues : piétons et densité réelle

**Statut : implémenté et fusionné dans `main`** — densité proxy mesurée dans un rayon de 300 m depuis les données streamées (empreintes/étages bâtiments IGN/OSM, POI, landuse, classes de route), cachée par cellule de 200 m et invalidée à chaque indexation ; scores piétons et trafic séparés (une zone industrielle roule sans marcher), facteur d'activité par heure locale, week-end et pluie, effectifs cibles bornés par réglage Calme/Normale/Animée/Désactivée et réduits par l'échelle adaptative. Piétons cartoon sur trottoirs avec traversées prudentes aux passages tagués ou intersections, groupes, flânerie, esquive et chute cartoon sans gore, niveau pont/tunnel respecté ; trafic pondéré par classe et densité, vitesse par classe/`maxspeed`/densité, congestion douce. Les clauses Overpass POI/passages/landuse/cheminements piétons voyagent dans les mêmes requêtes que les routes, au chargement initial et en streaming, avec éviction par tuile. GHS-POP évalué par appels réels (COG AWS, CORS `*`, Range, CC BY 4.0) mais écarté en V1 : parseur TIFF/COG et Mollweide requis pour le 100 m. Helpers purs dans `js/world.js`, tests dans `scripts/test-world.mjs`, smoke moteur complet hors navigateur sur ville synthétique dense.

### Lot 4 sexies — Météo et saisons réelles du lieu

**Statut : implémenté et fusionné dans `main`** — Open-Meteo Forecast sans clé (current : code WMO, température, humidité, précipitations/pluie/neige, nuages, vent/rafales, is_day ; hourly visibility ; daily sunrise/sunset ; timezone auto), CORS `*` vérifié par appels réels le 24 décembre 2026 (Pau brouillard, Reykjavik bruine, Tourmalet couvert froid, Marrakech sec, Sydney orage d'été austral), CC BY 4.0 avec attribution HUD. Cache `localStorage` 30 minutes par lieu arrondi (0,1°), rafraîchissement en streaming au-delà d'environ 25 km, repli hors ligne sur dernière météo connue puis saison/heure seules, démarrage jamais bloqué. Helpers purs `weatherStateFromCurrent`/`forcedWeatherState`/`seasonFor`/`sunVector` daté dans `js/world.js` : kind/intensité/mouillage/enneigement/risque verglas/adhérence normalisés, saisons inversées en hémisphère sud et tropiques sans faux hiver, soleil avec déclinaison et correction longitude/fuseau. Rendu cartoon : ciel dégradé aube/nuit, étoiles/lune, nuages dérivants, pluie/neige/grêle à plafonds particules stricts, brouillard en nappes, éclairs brefs, flaques/gerbes, sol et toits enneigés, végétation saisonnière (arbres dénudés l'hiver, orangés l'automne). Conduite : adhérence sec 1 → pluie ~0,75 → neige ~0,58 → verglas ~0,42 dans `driveStep` (freinage, traction, glisse, seuils assistés), trafic ralenti, piétons réduits avec parapluies. Réglage Réglages → Météo : Réelle (défaut), Soleil/Pluie/Neige/Brouillard/Nuit forcés signalés dans le HUD ; anciens modes auto/sec/pluie migrés. Lot A wet/wear (PR #109, validé par Fred le 26 décembre 2026) : helper pur `groundSurfaceStyle` dans `js/world.js` dérivant palette et intensités wet/wear de la météo réelle (mouillage, neige, verglas), rendu borné près du joueur — chaussée/trottoirs assombris, reflets sur les trajectoires de roues, usure déterministe (rustines, fissures, raccords), marquage effacé, sols végétalisés saturés, flaques à anneaux de pluie — sans asset externe, style cartoon conservé ; badge HUD « LOT A · SOLS WET/WEAR », état du sol dans la ligne météo, service worker `overdrive-app-v23`.

### Lot 4 septies — Menu pause plein écran et soutien PayPal

**Statut : implémenté et fusionné dans `main` le 28 décembre 2026 (PR #110 et #111)** — pause plein écran à onglets Carte/Contrôles/Réglages/Sortie, scène figée derrière, résumé de session, actions permanentes avec Reprendre mis en avant, recommencer en deux taps ; entrées bouton Ⅱ, Échap, Start manette et retour d'arrière-plan. Volumes musique/effets séparés et persistés, qualité graphique Auto/Haute/Éco persistée, joysticks inversables (gaucher). Carte de pause schématique (position, objectif, patrouilles, ponts/tunnels), sans noms de rues ni zoom. Onglet Sortie : bouton discret « ❤️ Soutenir via PayPal » (nouvel onglet, `rel="noopener noreferrer"`), mention « Facultatif. Le jeu reste gratuit. » Service worker `overdrive-app-v25`.

### Lot 5 — Prototype graphique PC
- Évaluer Three.js par rapport au rendu Canvas existant.
- Construire une scène test à partir des mêmes données géographiques.
- Mesurer le coût de migration avant toute décision de réécriture.

### Lot 6 — Comptes et multijoueur
- Ajouter profils, sessions et matchmaking.
- Synchroniser les véhicules sur une même version de carte.
- Tester d'abord 4 joueurs, puis augmenter la capacité si les résultats le permettent.

### Lot 7 — Préparation Steam
- Application desktop, contrôles, paramètres, sauvegardes.
- Intégration Steamworks et succès.
- Tests, présentation commerciale et conformité.

## 13. Critères d'acceptation du prototype géographique

État au 24 décembre 2026 : les critères 1 à 10 sont couverts par le prototype client livré et testé sur iPhone pour les parcours principaux, sans que cela vaille validation d'une infrastructure de production. Le prototype était considéré concluant lorsque :
1. Une ville peut être trouvée par recherche textuelle.
2. La même zone peut être sélectionnée manuellement sur la carte.
3. Le joueur peut ajuster le périmètre et visualiser sa surface.
4. Les données routières sont chargées depuis une source générique, sans bbox Pau codée en dur.
5. Le graphe routier généré est jouable.
6. Le chargement d'une autre zone ne nécessite pas de modification du code.
7. Une zone urbaine et une zone rurale sont testées.
8. Les erreurs de fournisseur, zones vides et limites de taille sont gérées proprement.
9. L'attribution et la provenance des données sont affichées.
10. La version web Pau actuelle et ses sauvegardes restent fonctionnelles.

## 14. Hors périmètre de cette fondation

Cette documentation ne crée pas encore :
- de serveur ou compte utilisateur ;
- de service cartographique en production ;
- de véritable rendu 3D ;
- de multijoueur ;
- de version Steam ;
- de garantie de fonctionnement hors connexion.

Ces éléments seront développés après validation des prototypes correspondants.


## 15. Décision de plateforme et de distribution

La cible est désormais explicitement **multi-appareils** (téléphone, tablette, PC et potentiellement Mac) et **multi-formats**. Le détail opérationnel est maintenu dans [docs/distribution-and-platforms.md](distribution-and-platforms.md).

Principes retenus :
- conserver un seul cœur de jeu web réutilisable ;
- maintenir une version navigateur sur GitHub Pages et permettre l'auto-hébergement sur serveur statique ;
- distribuer le même client dans un conteneur desktop Windows portable, puis Mac après tests ;
- privilégier le navigateur mobile responsive avant PWA ou wrapper natif ;
- abstraire les commandes tactiles, clavier/souris et manette ;
- prévoir un backend multijoueur distinct : GitHub Pages et le serveur local de l'EXE ne sont pas des serveurs de sessions.

### État vérifié au 24 décembre 2026

- Web GitHub Pages : publié, nom et URL historiques PAU-OVERDRIVE conservés.
- Serveur statique tiers : architecture compatible, validation sur hébergement externe à faire.
- Windows x64 portable : build CI réussi ; artefact de test `OVERDRIVE-Windows-x64`, non signé et non testé sur PC utilisateur. Le nom de l'artefact n'a pas suivi le renommage du produit en WORLD OVERDRIVE.
- macOS : configuration présente, non construit/non testé sur Mac.
- Téléphone : parcours adresse, bâtiments IGN, toits cartoon et conduite deux pouces testés sur iPhone ; tablette et autres navigateurs mobiles non validés de façon systématique.
- PWA installable / applications mobiles natives : non implémentées, malgré le service worker de cache.
- CI distante : `scripts/validate-game.mjs` seulement ; `scripts/test-world.mjs` est à lancer localement ou à ajouter manuellement au workflow, l'App GitHub utilisée n'ayant pas la permission `workflows`.
- Multijoueur : architecture cible documentée, aucun serveur actif.

### Entretien du dépôt et assets

Les gros fichiers cartographiques sont des données de runtime : ne pas les supprimer sur la seule base de leur taille. Les assets JSON sont compactés à la volée avant le packaging desktop ; les sources suivies dans Git restent lisibles et inchangées. Le workflow de génération OSM doit également produire du JSON compact pour éviter de regonfler les assets lors d'une future mise à jour.
