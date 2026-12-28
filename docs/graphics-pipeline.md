# WORLD OVERDRIVE — pipeline graphique

## État de la refonte

Le moteur de jeu principal reste un rendu Canvas 2D en 2,5D. La couche WebGL2 ajoutée est un post-traitement plein écran, optionnel et indépendant du gameplay : elle reçoit l'image du Canvas, applique les effets, puis l'affiche sur un canvas transparent superposé. Si WebGL2 n'est pas disponible ou si les shaders ne compilent pas, le rendu Canvas d'origine reste actif.

### Effets temps réel actuels

- Courbe de tonalité de type ACES, appliquée avec un dosage modéré pour préserver la palette stylisée.
- Bloom léger à seuil, calculé par échantillonnage local des hautes lumières.
- Flou directionnel écran à faible intensité, piloté par la vitesse du véhicule.
- Accumulation temporelle très légère pour adoucir les variations d'une image à l'autre ; ce n'est pas un TAA géométrique avec vecteurs de mouvement par objet.
- Brume colorimétrique discrète, vignettage et grain cinématographique fin.
- Résolution liée au facteur de résolution adaptatif déjà piloté par le FPS ; le coût du bloom est réduit lorsque la cadence baisse.
- Les effets sont appliqués à toute l'image du monde, donc routes, bâtiments, végétation, véhicules, dinosaures, météo et éclairages peints partagent le même traitement. Le HUD et la mini-carte restent nets et non post-traités.

### Limites assumées

Cette passe ne prétend pas ajouter un éclairage HDRI physique, des matériaux PBR, des cartes de normales/rugosité, des ombres de contact calculées depuis la géométrie, des réflexions ray-tracées ou un TAA avec reprojection : le moteur actuel ne possède ni maillage 3D ni buffers de profondeur/normales/vélocité. Les ombres et facettes existantes restent des éléments stylisés dessinés en 2D. Ces fonctionnalités appartiennent à une future migration du monde vers WebGL/Three.js avec éclairage image-based, matériaux standard/physical, shadow maps, environnement HDR, buffers G-buffer et pipeline de post-traitement dédié.

### Performance et compatibilité

- WebGL2 est facultatif : le jeu reste jouable sans lui.
- Les textures sont réallouées uniquement lors d'un changement de résolution, puis mises à jour avec `texSubImage2D`.
- Le post-traitement réutilise la résolution interne adaptative du jeu.
- Aucun changement des fonctions de simulation, de collision, de progression, de commandes ou de sauvegarde.
- Testé sur iPhone pour les parcours principaux du 24 décembre 2026 ; compatibilité WebGL2, consommation GPU, FPS et rendu nocturne/pluvieux restent à valider plus largement sur Android, tablette et navigateurs de bureau.


## Interface et interactions — correctifs du 23 décembre 2026

- Le bandeau de mission (dont le libellé « Conduite libre • explorez le quartier ») est repositionné dans le flux normal du HUD, centré et dimensionné de façon responsive. Il ne recouvre plus les jauges d'état du véhicule.
- Les dinosaures sont des rencontres amicales. Un contact effectif conserve la prime de 25 € et le grognement Web Audio, mais ne déclenche aucun appel à la fonction de dégâts : pas de perte d'intégrité, pas de recul, pas de tonneau et pas d'escalade de chaleur/poursuite.
- Les collisions avec les bâtiments et les autres obstacles conservent leur comportement existant.
- Le contact reste temporisé par l'état de proximité du dinosaure afin d'éviter de répéter la prime et le son à chaque frame.

Ces changements sont indépendants du post-traitement graphique et ne modifient ni les commandes, ni les missions, ni la sauvegarde.


## Intégrité et compteur de vitesse — 23 décembre 2026

- L'intégrité du véhicule récupère progressivement 1,5 point de pourcentage par seconde, après cinq secondes sans nouvel impact ; la valeur est plafonnée à 100 %.
- Chaque nouvel impact relance le délai de récupération. La régénération ne modifie ni les dégâts instantanés ni les collisions.
- Le compteur de vitesse réserve une largeur fixe à trois chiffres, aligne les chiffres à droite et conserve une largeur minimale au panneau inférieur gauche, pour éviter les variations de mise en page pendant l'accélération.


## Préchargement initial du décor — 23 décembre 2026

- Après le chargement du réseau routier de base, le menu principal est affiché immédiatement pendant que les couches décoratives se chargent en arrière-plan.
- Un indicateur discret affiche la progression des cinq étapes : espaces verts OSM, végétation IGN, bâtiments, réseau électrique, puis préparation des arbres et dinosaures procéduraux.
- Le joueur peut naviguer dans les menus pendant cette préparation. Le démarrage d'une partie sur le territoire Pau est différé jusqu'à la fin du préchargement afin d'éviter l'apparition progressive des décors pendant les premières secondes de conduite.
- Les couches facultatives qui échouent sont signalées dans la console, mais ne bloquent pas indéfiniment le jeu : la progression continue avec les données disponibles.
- Le préchargement est lancé une seule fois par initialisation de la page. Les structures procédurales des zones boisées, prairies et parcs sont préparées avant la conduite ; elles sont ensuite réutilisées par le rendu.
- Les zones personnalisées conservent leur chargement à la demande et ne sont pas soumises à l'attente des couches propres au territoire Pau.


## Manette — menu, boost et dérive

- Le bouton Start d'une manette Xbox 360 (ou d'une manette exposée par le navigateur avec le mapping Gamepad standard) ouvre le menu pendant la conduite, comme la touche Échap. Stick gauche : direction ; gâchettes : gaz/frein ; A : boost ; B ou RB : dérive.
- La détection utilise l'API Gamepad du navigateur et un déclenchement sur front montant : maintenir Start n'ouvre pas le menu en boucle. Le bouton n'a pas d'action lorsqu'un menu est déjà affiché.
- La lecture de la manette est effectuée dans la boucle de jeu ; aucune permission ni bibliothèque supplémentaire n'est requise. La prise en charge dépend du navigateur et du mapping qu'il expose.


## Cache persistant et démarrage

- Un Service Worker met en cache l'application (HTML, scripts et manifeste Pau) pour accélérer les lancements suivants et permettre le repli hors ligne des ressources déjà installées. Cache applicatif `overdrive-app-v25` au 28 décembre 2026 (menu pause PR #110 en v24, soutien PayPal PR #111 en v25), cache données `overdrive-data-v1`.
- Les réponses GET des services Overpass, IGN/GeoPF et Terrarium (S3) sont conservées dans Cache Storage pendant 14 jours, avec une stratégie cache-first et revalidation après expiration ; les réponses en cache restent utilisables si le réseau est indisponible.
- Le cache des données externes est plafonné à 80 entrées pour limiter l'occupation du stockage. Le cache applicatif est versionné et remplacé lors des mises à jour.
- IndexedDB, base historique `pau-overdrive-cache` en version 3, contient `maps` (huit territoires récents au maximum), `tiles` (tuiles streamées, 14 jours, 120 entrées, environ 40 Mo au total, 3 Mo par tuile), `places` (favoris et récents, repli `localStorage`) et `terrain` (grilles d'élévation, 30 jours, 240 tuiles). Le bouton « Vider le cache des données » des réglages efface cartes et tuiles IndexedDB ainsi que les réponses cartographiques externes, sans supprimer les fichiers de l'application ni la progression.
- Le premier lancement nécessite toujours une connexion pour installer le Service Worker et récupérer les données non encore présentes. La prise en charge du mode hors ligne dépend des ressources déjà mises en cache et de la politique de stockage du navigateur.


## Interface, noms de rues et choix du lieu — 24 décembre 2026

- Panneaux et noms de rues : rue courante dans le HUD, panneaux aux intersections proches et étiquettes sur les grands axes et la minimap, avec anti-collision écran.
- Sens de circulation local : le trafic roule du côté du pays du territoire et respecte les sens uniques OSM ; mention « conduite à gauche » dans le HUD le cas échéant.
- Choix du lieu simplifié : accueil avec lieu actuel et trois entrées lisibles, résultat d'adresse = chargement puis démarrage directs, options avancées repliées, gros boutons tactiles.
- Les tuiles streamées sont persistées dans IndexedDB et réutilisées au rechargement ; le cache applicatif du service worker est versionné (`overdrive-app-v25` au 28 décembre 2026, après les PR #110 menu pause et #111 soutien PayPal).

## Road visibility culling

Road segments are retained for rendering whenever their projected segment bounding box intersects the viewport (with a safety margin that includes road width). Visibility is tested against both projected endpoints, avoiding false culling when a long segment crosses the screen while both endpoints and its midpoint lie outside it.


## Bâtiments réalistes cartoon/manga — 24 décembre 2026

- Le style de chaque bâtiment vient de ses tags OpenStreetMap quand ils existent : type, `building:colour/material`, `roof:shape/colour/material/height/levels`, `building:levels`, commerce ou équipement au rez-de-chaussée. À défaut, des replis déterministes par hash stable de l'empreinte choisissent couleurs, matériaux et forme de toit selon le type : le même bâtiment garde le même aspect entre parties, rechargements et tuiles streamées, y compris pour les cartes déjà en cache sans tags exploitables.
- Toitures en géométrie globale simplifiée (retour terrain iPhone du 24 décembre : suivre chaque polygone cadastral, même avec un maillage exact, donnait des volumes illisibles en cartoon). L'empreinte est simplifiée (sommets proches fusionnés, points quasi-alignés supprimés, tolérance adaptée à la taille), puis décomposée par coupes guillotine dans le repère des murs dominants en 1 à 3 volumes rectangulaires couvrant l'essentiel du bâtiment ; les appendices et décrochements sont absorbés ou traités en volume secondaire simple. Chaque volume reçoit un toit propre : 2 pans avec pignons verticaux, 4 pans en croupe, ou plat à acrotère, débord régulier, murs verticaux cohérents sous tout le toit, encrage limité au faîtage, aux arêtiers, aux égouts et aux pignons — aucun trait de triangulation. Les collisions conservent l'empreinte réelle. Hauteur de toit proportionnée à la largeur du volume (~32°). **Pente par défaut en France** : OSM ne renseigne presque jamais `roof:shape` (à Pau, 62 bâtiments sur 31 008, et 94,5 % de `building=yes` sans type), donc sans tag explicite l'habitat bas et moyen et les bâtiments non typés de taille raisonnable reçoivent un toit en pente 2 pans (volume allongé) ou 4 pans (quasi-carré) ; le plat est réservé aux tours, hangars, grands commerces/industriels, très grandes empreintes et tags/matériaux plats explicites. Matériau deviné selon le lieu : tuiles terre cuite dans le Sud-Ouest, ardoise au nord/ouest, zinc pour l'immeuble parisien. Mesuré sur les données Pau du dépôt (29 863 bâtiments) : 96,4 % de toits en pente visibles, 97,5 % pour l'habitat et les non-typés, 1 volume pour 69 % des bâtiments, 2 pour 29 %, 3 pour 1 %, couverture moyenne de l'empreinte 98 %. Textures procédurales dessinées en canvas et partagées via un cache borné (tuiles, ardoise, zinc/tôle, gravier, végétal, brique, pierre, crépi, béton, verre, bois), aucun asset externe. Détails proches déterministes sur le volume principal seulement : cheminée, fenêtre de toit, panneaux solaires orientés côté soleil, blocs techniques.
- Façades : fenêtres en grille par étage réel avec appuis, volets des maisons, balcons des immeubles, rez-de-chaussée différencié (vitrines et auvent des commerces, porte d'entrée, garage), fenêtres éclairées le soir selon l'horloge locale du territoire.
- Lumière : soleil approximatif calculé depuis l'heure locale et la latitude du territoire ; ombrage de chaque façade et pan de toit selon son orientation, ombres portées directionnelles au sol, occlusion ambiante au pied des murs, arêtes de toit soulignées. Cohérent avec le post-traitement WebGL2 optionnel, qui s'applique à l'image entière.
- Performance mobile d'abord : trois niveaux de détail par distance (détails < 300 m, textures/fenêtres < 750 m, volume ombré au-delà), plafonds de fenêtres par façade, patterns en cache partagé borné, baisse automatique du niveau de détail quand l'échelle de rendu adaptative chute. Collisions, streaming, cache IndexedDB et sauvegardes inchangés ; hauteur visuelle plafonnée à 64 m pour les tours.
- Limites : la simplification absorbe volontairement les petits appendices et décrochements cadastraux (lecture cartoon prioritaire sur l'exactitude) ; un bâtiment très complexe est résumé en 3 volumes maximum, les ailes secondaires de moins de ~3,5 % de la surface peuvent disparaître visuellement ; pas de `building:part` multi-volumes ni de vraie 3D/PBR (migration géométrique ultérieure) ; soleil approché sans date/saison précise. Lisibilité des volumes validée sur iPhone le 24 décembre 2026 après simplification globale ; FPS en zone très dense et autres appareils à continuer de surveiller.

### Style cartoon/manga et provenance des données

- Direction artistique assumée : aplats de couleur saturée, ombrage cel en paliers nets (pas de dégradés photoréalistes), encrage marqué des arêtes de toit, façades et fenêtres, motifs procéduraux dessinés et répétitifs, ombres franches bleutées. Le réalisme visé est celui des formes, des données et de la lumière du lieu, dans l'esprit du projet open source OpenGeoWorld (urbangeoanalytics.com, MIT) dont on reprend l'approche — construire le quartier dans le navigateur depuis l'open data, soleil et ombres adaptés au lieu, géométrie économe en appels de dessin — sans copier ses assets ni ses photos de façades.
- Transparence measured / mapped / estimated / generated, comme OpenGeoWorld : chaque bâtiment porte une provenance par attribut (`style.provenance`) distinguant hauteur/étages/empreinte mesurés, type et matériaux cartographiés, étages estimés et toits/couleurs/détails générés par le jeu. Les détails générés (cheminées, panneaux, volets, balcons) sont assumés comme tels ; aucun réglage ne permet encore de les désactiver.
- **IGN BD TOPO intégré pour la France (PR #102, fusionnée et testée sur iPhone)** : WFS Géoplateforme `data.geopf.fr`, couche `BDTOPO_V3:batiment`, GeoJSON sans clé, pagination par pages de 5 000, chargement initial borné à 40 000 bâtiments et tuile streamée à 12 000. Empreintes, hauteurs, étages, nature/usage et matériaux alimentent le même rendu cartoon et la même géométrie globale simplifiée ; routes, noms, parcs, eau et commerces restent OpenStreetMap, avec report du commerce/nom OSM sur l'empreinte IGN. Repli automatique OpenStreetMap si l'IGN échoue, est trop lent ou quasi vide. Licence Ouverte Etalab 2.0, attribution © IGN / © IGN BD TOPO affichée. À Pau, mesure du 24 décembre 2026 : 31 337 bâtiments IGN, environ 98 % avec hauteur, contre 14 hauteurs explicites sur 31 008 bâtiments OSM. Toits égout→faîtage (PR #112, validée par Fred le 28 décembre 2026 ; concept Isard `bdtopoRoofs`, projet MIT, repris sans copie de code) : champs WFS `hauteur` (sol→gouttière), `altitude_minimale_sol`, `altitude_minimale_toit` (contour), `altitude_maximale_toit` (faîtage), pagination `SORTBY=cleabs`, mesure `ignRoofMeasure` — contour confronté au sol et à `hauteur`, sentinelles rejetées, sinon faîtage rapporté au sol moins hauteur d'égout ; pente mesurée respectée sans plancher cartoon (plat < 0,5 m), hauteur de toit plafonnée à 12 m, mesure rejetée au-delà de 15 m, cache tuiles streamées `tile3` pour ne pas resservir l'ancien format sans faîtage, aucun appel réseau ajouté. Couverture mesurée sur WFS réel le 28 décembre 2026 : Pau centre contour 96,8 %, faîtage 76,2 % ; Paris faîtage 0 %, toit généré contenu dans la hauteur d'égout (plafond moitié). Attribution HUD © IGN – BD TOPO®, Licence Ouverte Etalab 2.0, date d'extraction. Limites : couverture variable selon les villes, faîtage au 9e décile du modèle de surface, codes matériaux interprétés par famille, coordonnées manuelles sans pays connu d'abord en OSM puis streaming IGN une fois le pays résolu.
- Pistes ultérieures, non livrées : hauteurs estimées type GHS-BUILT-H hors France, densité population GHS-POP (évaluée : COG AWS lisible par Range avec CORS `*`, CC BY 4.0, mais parseur TIFF/COG et projection Mollweide à écrire pour le 100 m), réglage pour désactiver les détails générés.


## Conduite, dérive et boost — 24 décembre 2026

- Vraie dérive arcade : vecteur vitesse distinct du cap, angle de glisse borné, contre-braquage stabilisateur, sortie progressive, traces de pneus au sol, fumée cartoon et crissement proportionnel à la glisse. La caméra vise partiellement la trajectoire pour garder la glisse lisible.
- Dérive assistée tactile à deux pouces, activée par défaut et désactivable dans les réglages : direction au-delà de 78 % pendant 0,18 s à environ 50 km/h sur sec, 70 % et environ 43 km/h sous la pluie ; maintien dès 45 % dans le même sens, sortie au recentrage sous 30 % ou au contre-braquage franc. Le bouton DÉRIVE, espace au clavier et B/RB à la manette restent disponibles.
- Boost autonome et lisible : flammes d'échappement, étincelles, lignes de vitesse, léger recul de caméra, son dédié, bouton tactile et jauge HUD illuminés. Sur mobile, double-appui de moins de 380 ms en haut du joystick gaz pour verrouiller le boost à deux pouces ; re-double-appui, jauge vide ou freinage pour couper. La jauge se recharge surtout en dérivant proprement.
- Ces effets sont dessinés dans le Canvas 2,5D et partagent le post-traitement WebGL2 optionnel ; le HUD reste net. Parcours validé sur iPhone le 24 décembre 2026 (PR #103).


## Terrain et relief réels — 24 décembre 2026

- Modèle : une grille d'élévation 17 × 17 (pas de 62,5 m) par tuile de streaming de 1 km, lissée en intérieur seulement pour garder des bords identiques entre tuiles voisines (pas de couture), échantillonnée en bilinéaire avec prolongement du bord quand la tuile voisine n'est pas encore là (pas de falaise vers le plat). Chargement en arrière-plan, une tuile à la fois, priorité à la direction de déplacement, fondu d'arrivée du relief, repli plat propre en cas d'échec ou hors ligne.
- Sources vérifiées par appels réels (CORS `*` avec Origin GitHub Pages) : France, IGN RGE ALTI via l'API altimétrique Géoplateforme `data.geopf.fr/altimetrie/.../elevation.json`, ressource `ign_rge_alti_wld`, 289 points par tuile, environ 28 Ko et 1,1 s à Pau, Licence Ouverte Etalab 2.0, attribution © IGN RGE ALTI dans le HUD ; monde et repli France, tuiles Terrarium zoom 14 sur AWS Open Data (`s3.amazonaws.com/elevation-tiles-prod`), environ 75 à 117 Ko par tuile d'environ 1,9 km selon le relief, décodées en canvas puis échantillonnées sur la même grille. Open-Meteo Elevation écarté : altitudes entières, 100 points par requête, quota quotidien observé. Quotas IGN documentés : 5 requêtes/s/IP et 5 000 points par requête en altimétrie ; Terrarium sans quota/SLA documenté, attribution des sources Tilezen selon la zone (https://github.com/tilezen/joerd/blob/master/docs/attribution.md). Le modèle Terrarium, plus ancien et sensible aux bâtiments en zone urbaine européenne, est lissé avant usage ; l'IGN reste la référence en France.
- Rendu : la projection 2,5D pose chaque point sur le terrain réel, altitude relative à une caméra qui suit l'élévation en douceur, exagération verticale réglable (×1,35 par défaut, ×1 réel, plat désactivé dans les réglages). Maillage de sol cartoon en cellules de 25 m (50 m en vue aérienne ou cadence réduite), paliers de couleur selon altitude relative et pente, roche sur forte pente, neige au-delà de 2 400 m, courbes de niveau encrées tous les 10 m. Routes subdivisées tous les 26 m pour épouser crêtes et creux ; ponts OSM en tablier calé sur leurs extrémités avec parapets encrés, piles seulement hors chaussée du dessous et ombre du tablier au sol ; tunnels en creux avec portails, intérieur sombre et toit translucide ; le dessin est ordonné par niveau relatif au joueur, avec découpe du tablier/toit autour de la voiture quand elle passe dessous pour ne jamais la perdre de vue ; eau à surface plane au point bas du polygone ; bâtiments posés par altitude de base prolongée en aval et sol de référence médian ; arbres, décor, traces, particules et dinosaures au sol réel.
- Conduite : gradient d'élévation échantillonné au joueur, pente signée dans le sens de marche transmise à `driveStep` ; gravité bornée à ±4,2 m/s², plafond relevé en descente et abaissé en montée, repart en arrière à l'arrêt au-delà de 6 % sans frein, léger décollement sur dos-d'âne à vitesse élevée avec ombre restée au sol, trafic ralenti en montée et lancé en descente. Altitude et pente affichées dans le HUD.
- Mesures du 24 décembre 2026 : Pau gave/coteaux 172–211 m, relief 39,5 m/km, pente de grille max 33 % ; Bordeaux 6–17 m ; col du Tourmalet 2 089–2 875 m, relief 786 m/km ; San Francisco tuile Terrarium 6–75 m. Smoke test de rendu hors navigateur (stubs DOM/canvas) : scène en pente rendue et simulée sans erreur, repli hors ligne propre. Non testé sur iPhone réel à ce stade : lisibilité du relief, seuils de dos-d'âne et FPS en zone dense restent à valider par le test terrain.
- Limites : grille de 62,5 m, micro-reliefs et murs de soutènement lissés ; hauteur de tablier forfaitaire de 4,2 m par `layer` OSM, pas mesurée ; tunnels creusés d'un niveau sans voûte géométrique ; franchissement non tagué dans OSM lu comme croisement à plat ; pentes de grille de montagne bornées en conduite ; coordonnées manuelles sans pays connu d'abord en Terrarium même en France.
## Vie des rues — 24 décembre 2026

- Densité : proxy mesuré dans un rayon de 300 m (empreintes et planchers de bâtiments, POI pondérés commerces/écoles/transports, landuse par recouvrement, longueur et classe des routes, parcs), deux scores séparés piétons/trafic dans [0,1], libellé de quartier dans le HUD. Cache par cellule de 200 m invalidé à chaque indexation de tuile. Mesures réelles Overpass du 24 décembre 2026 : Pau centre piétons 0,77 / trafic 0,66, Paris Châtelet 0,79 / 0,71, Billère pavillonnaire 0,35 / 0,42, Lons industriel 0,13 / 0,75, Artiguelouve rural 0,04 / 0,14.
- Activité : facteur par heure locale du lieu (pointes matin, midi, soir), nuit calme sauf centre dense, week-end, pluie qui divise les piétons par deux sans vider les routes. Effectifs cibles bornés : réglage Normale, plafond 72 piétons et 24 véhicules, Animée 112/34, Calme 30/12, Désactivée 0 piéton et trafic minimal ; réduction par l'échelle de rendu adaptative, spawn hors champ immédiat, despawn lointain, convergence douce des effectifs.
- Piétons cartoon 2,5D : silhouettes variées (manteau, pantalon, peau, cheveux, taille), démarche animée, ombre au sol, LOD par distance, trottoirs clairs dessinés sur les rues urbaines proches, zébras aux passages piétons tagués OSM. Comportements : marche point à point le long des segments, petits groupes, flânerie, attente avant traversée si un véhicule approche au même niveau, traversée pressée si un véhicule arrive, sursaut et esquive latérale bras levés quand le joueur fonce, chute cartoon avec étoiles et malus de 5 € en contact basse vitesse, aucun gore. Niveau pont/tunnel respecté dans le tri painter : un piéton sur le tablier est dessiné après le tablier, un piéton dessous n'est menacé par aucun véhicule du dessus.
- Trafic proportionné : spawn pondéré par classe de route et densité locale, vitesse cible par classe, limite `maxspeed` OSM et densité (centre lent, autoroute fluide), congestion douce derrière un véhicule, freinage courtois devant un piéton en traversée ; sens de circulation, niveaux et poursuites inchangés.
- Coût mesuré hors navigateur : smoke moteur complet sur ville synthétique dense (52 piétons, 21 véhicules), 30 s de simulation en environ 0,5 s sous Node, soit environ 0,28 ms par pas de 1/60 s hors rendu ; rendu canvas stubbé non représentatif du GPU. Lisibilité des piétons et FPS en centre dense restent à valider sur iPhone réel.


## Météo et saisons — 24 décembre 2026, sols wet/wear le 26 décembre 2026

- Source : Open-Meteo Forecast (current + visibility horaire + sunrise/sunset), sans clé, CORS `*` vérifié par appels réels avec Origin GitHub Pages, CC BY 4.0, attribution dans le HUD. Cache 30 minutes par lieu arrondi, rafraîchissement au changement de région (~25 km), repli hors ligne propre.
- Ciel et lumière : dégradé selon élévation solaire réelle datée (déclinaison + correction longitude/fuseau), aube/crépuscule orangés, nuit étoilée avec lune quand la couverture le permet, nuages cartoon dérivant selon couverture et rafales, ombres directionnelles et fenêtres éclairées cohérentes avec le soleil du lieu.
- Précipitations à plafonds stricts (avant échelle adaptative : pluie ≤ 150 traits, neige ≤ 130 flocons, grêle ≤ 90, brouillard 7 nappes) : pluie inclinée par le vent avec éclaboussures, flaques déterministes et gerbes derrière les roues ; neige avec sol, terrain et toits blanchis ; brouillard en voile dégradé qui garde le centre lisible ; éclairs d'orage brefs et doux. Coût nul par beau temps.
- Saisons : palettes sol/parcs/forêts/arbres par saison et hémisphère (printemps fleuri, été dense, automne orangé, hiver dénudé, tropiques verts), sprites d'arbres cachés par saison et enneigement.
- Témoins réels du 24 décembre 2026 au soir : Pau code 45 brouillard 5,6 °C ; Reykjavik bruine 2,8 °C, jour 11 h 23–15 h 31 ; Tourmalet −2,9 °C couvert, sol enneigé ; Marrakech peu nuageux 13,3 °C ; Sydney orage d'été austral le 25 au matin, rafales 64 km/h.
- Sols cartoon « wet/wear » (lot A, PR #109, validé par Fred le 26 décembre 2026) : helper pur `groundSurfaceStyle` (`js/world.js`, testé) dérivant palette et intensités de la météo réelle (mouillage/neige/verglas) ; rendu borné près du joueur, chaussée et trottoirs assombris, reflets sur les trajectoires de roues, usure déterministe (rustines, fissures, raccords), marquage effacé, sols végétalisés saturés, flaques à anneaux de pluie ; aucun asset externe, style cartoon conservé ; badge HUD « LOT A · SOLS WET/WEAR » et état du sol dans la ligne météo.
