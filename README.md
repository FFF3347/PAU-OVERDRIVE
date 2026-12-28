# WORLD OVERDRIVE

**Roule chez toi. Roule partout.**

Jeu de conduite arcade 2,5D sur cartes réelles : pars de Pau, territoire d'origine et par défaut, ou choisis n'importe quelle adresse dans le monde. Routes, noms de rues et trafic viennent d'OpenStreetMap ; en France, les bâtiments mesurés viennent de l'IGN BD TOPO et le relief de l'IGN RGE ALTI, avec replis ouverts ; ailleurs, le relief vient des tuiles Terrarium (Tilezen/AWS Open Data). Le rendu reste volontairement **cartoon / dessin animé / manga** : aplats saturés, ombrage cel en paliers nets, contours encrés et motifs dessinés, plutôt que photoréalisme.

Le dépôt GitHub et l'URL GitHub Pages conservent pour l'instant leur nom historique **PAU-OVERDRIVE**. Les clés locales de sauvegarde et de cache conservent aussi leurs anciens noms afin de ne perdre aucune donnée.

**Version web :** https://fff3347.github.io/PAU-OVERDRIVE/

## Accès et distributions

| Format | Cible | État |
|---|---|---|
| Web | Navigateur, hébergement GitHub Pages | Disponible |
| Web autonome | Serveur statique personnel ou autre hébergeur | Compatible : servir la racine du dépôt ; validation sur hébergement tiers à faire |
| Téléphone / tablette | Navigateur mobile, interface tactile | Fonctionnel et testé en mobilité (tactile), y compris adresse mondiale, bâtiments IGN et conduite à deux pouces |
| PC Windows | Exécutable portable x64 (Electron) | Prototype généré par GitHub Actions, non signé et non testé sur un poste utilisateur |
| macOS | Application desktop Electron | Configuration présente, non construite ni testée sur Mac |
| Application mobile installable | PWA, puis wrapper natif si utile | Non implémentée : le service worker accélère les relancements, mais il n'y a pas encore de manifeste PWA ni d'icônes d'installation |

**Télécharger le prototype Windows :** ouvrir [la dernière compilation](https://github.com/FFF3347/PAU-OVERDRIVE/actions/workflows/build-windows.yml), choisir une exécution réussie, puis télécharger l'artefact `OVERDRIVE-Windows-x64`. L'artefact est temporaire (14 jours). Incohérence connue : le produit et le fichier Electron portent le nom WORLD OVERDRIVE, mais l'artefact GitHub Actions conserve encore l'ancien nom `OVERDRIVE-Windows-x64`, défini dans un workflow qui n'a pas été renommé.

## Comment jouer

### Choisir le lieu

1. **Jouer à Pau** : un tap sur l'écran d'accueil, le territoire d'origine démarre immédiatement.
2. **Choisir une adresse** : environ **quatre taps plus la saisie** — « Choisir une adresse », champ de recherche, « Chercher », puis le bon résultat. La recherche mondiale renvoie jusqu'à cinq résultats désambiguïsés par localité, code postal, pays et conduite à gauche le cas échéant. Toucher un résultat charge la carte et démarre directement la partie, sur la route la plus proche de l'adresse exacte, avec progression et annulation réelle du chargement.
3. **Mes lieux** : favoris (12 maximum) et adresses récentes (8 maximum) se relancent en un tap, depuis l'accueil ou la page des lieux. L'étoile bascule un lieu en favori.
4. En roulant, la carte se prolonge toute seule par **tuiles de 1 km** (streaming anticipé selon la vitesse et la direction) : pas de bord dur à la limite de la zone initiale, sous réserve du réseau lors de la première traversée.
5. Les réglages fins sont repliés dans **Options avancées** : taille de zone initiale (2, 3, 4 ou 6 km de côté, 3 km par défaut ; ajustement Leaflet borné à environ 0,5–6,5 km), rectangle et point de départ sur la carte, coordonnées, bâtiments, import/export JSON et quartier fictif.
6. Si aucune route n'est à moins de 250 m de l'adresse, le jeu avertit et recale le départ sur la route la plus proche de la zone ; si aucune route exploitable n'est trouvée, il repart du centre ou propose d'agrandir la zone. Le fuseau horaire et l'horloge locale du territoire sont détectés automatiquement quand le service météo répond, avec repli approximatif par longitude.

Le trafic respecte le côté de conduite du pays, les sens uniques OpenStreetMap, les ronds-points et les autoroutes. La rue courante s'affiche dans le HUD, des panneaux nomment les intersections proches et les grands axes sont étiquetés sur la carte et la minimap. Le joueur, lui, reste libre de rouler à contresens : arcade oblige.

### Contrôles

#### Mobile, deux pouces

| Action | Geste |
|---|---|
| Direction | Joystick gauche |
| Gaz / frein / marche arrière | Joystick droit, vers le haut / vers le bas |
| Dérive assistée | Gaz maintenu à droite et direction poussée franchement avec le pouce gauche, tenue un court instant à vitesse suffisante. Seuils actuels : direction au-delà de **78 % pendant 0,18 s** et au moins environ **50 km/h** sur sec ; **70 %** et environ **43 km/h** sous la pluie. La glisse se maintient dès 45 % de direction dans le même sens ; recentrer sous 30 % ou contre-braquer franchement en sort progressivement. Activée par défaut sur tactile, désactivable dans **Réglages → Dérive assistée tactile** |
| Boost verrouillé | **Double-appui rapide, en moins de 380 ms, en haut du joystick gaz** : le boost reste actif sans maintenir gaz ni bouton, la direction reste libre à l'autre pouce. Re-double-appui pour couper ; coupure automatique si la jauge est vide ou en freinant |
| Boost / dérive au bouton | Boutons **BOOST** et **DÉRIVE** toujours disponibles, mais ils demandent un appui supplémentaire |
| Pause / caméra | Boutons du HUD |

**Menu pause plein écran** (bouton Ⅱ, Échap ou Start manette) : la scène reste figée derrière un menu à onglets **Carte / Contrôles / Réglages / Sortie**, résumé de session en haut (vitesse et maximum, distance de la session, temps, objectif), actions permanentes en bas avec **Reprendre** mis en avant, recommencer (confirmation en deux taps) et retour menu. Réglages : musique et effets avec volumes séparés, qualité graphique Auto/Haute/Éco, commandes standard ou gaucher (joysticks inversés), caméra, dérive assistée, météo, vie des rues et relief. La carte de pause montre position, objectif, patrouilles, ponts et tunnels. Dans l'onglet **Sortie**, un bouton discret **❤️ Soutenir via PayPal** permet de soutenir le jeu (nouvel onglet) : facultatif, le jeu reste gratuit.

La dérive est une vraie glisse : le vecteur vitesse est distinct du cap, la voiture avance de travers en gardant l'essentiel de sa vitesse, avec traces de pneus, fumée cartoon et crissement proportionnel. Dériver proprement recharge la jauge de boost. Le boost est autonome, même sans gaz, sauf freinage ou marche arrière ; flammes d'échappement, étincelles, lignes de vitesse, son dédié et bouton/jauge illuminés le rendent lisible. Chaque voiture a son caractère : la RALLY X glisse volontiers, la VOLT S accroche, la NIGHT GT booste fort, les POMPIERS 4x4 restent stables.

#### Clavier

- Flèches, ZQSD ou WASD : direction, gaz et frein.
- **Espace + direction** : dérive au bouton.
- **Maj** : boost autonome, sans gaz.
- **C** : changer de caméra.
- **Échap** : pause / menu.

#### Manette

- Stick gauche : direction.
- Gâchettes : gaz et frein.
- **A** : boost ; **B** ou **RB** : dérive.
- **Start** : menu pendant la conduite.

La prise en charge exacte dépend du mapping Gamepad exposé par le navigateur.

### Lancer en local

- Web local : `python -m http.server 8000`, puis ouvrir `http://localhost:8000`.
- Desktop développeur : installer Node.js 22 ou plus, lancer `npm install`, puis `npm start`.
- Build portable Windows : `npm run dist:win` (Windows x64).
- Les données cartographiques dynamiques et les services de recherche nécessitent Internet lors du premier chargement d'une zone.
- Tests automatisés : `node scripts/validate-game.mjs` et `node scripts/test-world.mjs`.

## État actuel

- Jeu 2,5D Canvas : conduite libre, missions arcade et mode Aventure Dino.
- Pau reste le territoire de référence, défini par `data/territories/pau.json`.
- Choix du lieu simplifié et pensé mobile : accueil avec lieu actuel, « Jouer à Pau », « Choisir une adresse », « Mes lieux », favoris/récents en un tap, résultat d'adresse = chargement puis démarrage directs, options avancées repliées, gros boutons tactiles.
- Adresse mondiale : Nominatim limité à cinq résultats, zone en kilomètres partout sur le globe, antiméridien géré pour la sélection et le chargement, départ recalé sur la route proche, fuseau horaire détecté, favoris et récents persistés.
- Import OpenStreetMap initial en quatre secteurs via Overpass, serveurs de repli, déduplication et cache local des territoires.
- Streaming de tuiles de 1 km autour du joueur, voisinage anticipé selon vitesse et direction, une requête à la fois, fusion incrémentale, origine géographique stable, éviction des tuiles lointaines au-delà des plafonds mémoire.
- Panneaux et noms de rues : rue courante dans le HUD, panneaux aux intersections proches, étiquettes sur les grands axes et la minimap.
- Sens de circulation local : côté de conduite selon le pays, sens uniques, ronds-points et autoroutes respectés par le trafic et les itinéraires de poursuite.
- Bâtiments cartoon/manga : style déduit des données disponibles — type, couleurs et matériaux de façade/toit, forme de toit, étages, commerce au rez-de-chaussée — avec replis déterministes par empreinte quand les données manquent. Toitures en pente 2 ou 4 pans par défaut pour l'habitat français, sauf preuve contraire (tour, hangar, grand commerce/industriel, très grande empreinte, toit plat explicite). Géométrie globale simplifiée : empreinte nettoyée puis décomposée en 1 à 3 volumes rectangulaires alignés sur les murs dominants, chacun avec un toit propre et lisible ; les collisions gardent l'empreinte réelle. Textures procédurales dessinées, fenêtres par étage éclairées le soir, volets, balcons, vitrines, cheminées, fenêtres de toit et panneaux solaires selon le niveau de détail. Soleil approximatif selon l'heure locale et la latitude, ombrage cel par orientation, ombres portées franches.
- Bâtiments mesurés IGN en France : pour Pau et tout territoire français choisi par adresse, empreintes, hauteurs, étages, nature/usage et matériaux proviennent de la BD TOPO IGN quand elle répond, toits compris : la pente égout→faîtage est mesurée quand les altitudes de toit sont présentes (PR #112, validée par Fred le 28 décembre 2026), sinon le toit généré reste contenu dans la hauteur d'égout ; routes, noms de rues, parcs, eau et commerces restent OpenStreetMap, avec report du commerce ou du nom OSM sur l'empreinte IGN correspondante. Hors France, OpenStreetMap seul. Si l'IGN est indisponible, trop lent ou quasi vide, repli automatique et transparent sur les bâtiments OSM. Le streaming français demande aussi ses bâtiments à l'IGN, tuile par tuile, avec repli OSM par tuile.
- Terrain et relief réels : grille d'élévation 17 × 17 par tuile de 1 km (pas de 62,5 m), lissée en lecture cartoon, chargée en arrière-plan autour du joueur sans bloquer le démarrage. France : IGN RGE ALTI via l'API altimétrique Géoplateforme ; monde et repli France : tuiles Terrarium zoom 14 décodées dans le navigateur. Sol en paliers de couleur avec courbes de niveau encrées, routes subdivisées qui épousent crêtes et creux, bâtiments posés sur pente (base prolongée en aval, sol de référence médian), eau à surface plane en fond de vallée, ponts OSM en tablier au-dessus du creux avec piles, arbres et décor au sol réel. Franchissements dénivelés conscients du niveau (tags OSM `bridge`/`tunnel`/`covered`/`layer`) : on passe sous un pont d'autoroute sans accrochage au tablier, on roule sur le pont sans tomber sur la route du dessous (parapets), on entre en tunnel par le portail et on en ressort, voiture toujours visible sous le tablier ou le toit du tunnel grâce à une découpe du dessin autour d'elle ; aucun virage fantôme du trafic ou des poursuites à un croisement dénivelé, indication pont/tunnel dans le HUD et sur la minimap. La pente influence la conduite : gravité bornée en montée/descente, plafond relevé en descente, repart en arrière à l'arrêt en forte pente, léger décollement sur dos-d'âne, trafic ralenti en montée. Réglage **Réglages → Relief réel** : accentué (×1,35, par défaut), réel (×1) ou plat. Altitude et pente affichées dans le HUD. Échec ou hors ligne : sol plat propre, partie inchangée.
- Vie des rues : piétons cartoon et trafic proportionnés à la densité mesurée du lieu. La densité est un proxy calculé dans un rayon de 300 m depuis les données déjà streamées — empreintes et étages des bâtiments (IGN en France, OSM ailleurs), POI commerces/écoles/transports, landuse, classes de route — pas un recensement. Heure locale du lieu, week-end et pluie modulent l'activité : matin et soir animés, nuit calme sauf centre, trottoirs vidés sous la pluie. Les piétons marchent sur les trottoirs, traversent aux passages piétons tagués OSM ou aux intersections après avoir attendu que la voie soit libre, flânent, marchent en petits groupes, sursautent et esquivent quand le joueur arrive vite ; un contact à basse vitesse donne une chute cartoon et un malus de 5 €, jamais de gore. Le trafic suit la classe de route, la limite `maxspeed` taguée et la densité : centre dense lent et nombreux, rural rare, autoroute fluide, congestion douce et freinage courtois devant un piéton en traversée. Réglage **Réglages → Vie des rues** : Calme, Normale (défaut), Animée ou Désactivée, avec plafonds stricts et réduction automatique si la cadence chute. Libellé de densité affiché dans le HUD.
- Météo et saisons réelles du lieu : par défaut, le ciel, la lumière, le sol et l'adhérence suivent la météo réelle de l'adresse (Open-Meteo Forecast, sans clé, CC BY 4.0, attribution dans le HUD), l'heure locale, la date et la latitude. Soleil daté (déclinaison saisonnière, correction longitude/fuseau : 21 h civile à Pau en été reste claire), aube/crépuscule/nuit avec étoiles et lune, nuages selon couverture, brouillard qui voile le lointain sans rendre injouable, pluie/bruine/averses avec flaques à anneaux, éclaboussures et gerbes, sols cartoon « wet/wear » (chaussée et trottoirs assombris, reflets sur les trajectoires de roues, usure/raccords/fissures révélés, marquage effacé, sols végétalisés saturés ; badge HUD « LOT A · SOLS WET/WEAR » et état du sol dans la ligne météo), neige avec sol et toits blanchis, grêle et orage brefs, verglas quand le froid humide le justifie. Saisons des deux hémisphères : printemps vert tendre et fleurs, été dense, automne orangé, hiver dénudé, tropiques sans faux hiver, neige persistante en montagne froide. Adhérence cohérente : freinage allongé et glisse amplifiée du sec (1) à la pluie (~0,75), la neige (~0,58) et le verglas (~0,42), seuils de dérive assistée abaissés en conséquence, trafic ralenti, piétons moins nombreux avec parapluies. Cache 30 minutes par lieu arrondi, rafraîchissement quand on change de région, repli hors ligne sur la dernière météo connue ou la saison/heure seules, jamais de blocage du démarrage. Réglage **Réglages → Météo** : Réelle (défaut), Soleil, Pluie, Neige, Brouillard ou Nuit forcés, signalés « (forcée) » dans le HUD avec icône, température et saison.
- Conduite arcade : vraie dérive à vecteur vitesse distinct du cap, dérive assistée tactile à deux pouces, boost autonome et verrouillable au double-appui, jauge rechargée par la dérive propre, physique pure testée en simulation (`driveStep` dans `js/world.js`).
- Menu pause plein écran à onglets **Carte / Contrôles / Réglages / Sortie** (bouton Ⅱ, Échap ou Start manette, scène figée derrière, résumé de session, **Reprendre** mis en avant, recommencer en deux taps) : fusionné le 28 décembre 2026 (PR #110). Dans l'onglet **Sortie**, bouton discret **❤️ Soutenir via PayPal** (nouvel onglet) : facultatif, le jeu reste gratuit (PR #111, fusionnée le 28 décembre 2026).
- Shell Electron Windows portable avec serveur HTTP local limité à loopback et configuration de fenêtre sécurisée.
- Validation statique JavaScript, manifestes territoriaux et configuration desktop par `scripts/validate-game.mjs` ; helpers monde, bâtiments, IGN et conduite par `scripts/test-world.mjs`.

### Évolutions fusionnées récentes (24 au 28 décembre 2026)

| PR | Livraison |
|---|---|
| [#98](https://github.com/FFF3347/PAU-OVERDRIVE/pull/98) | Streaming de tuiles sans bord de carte, panneaux et noms de rues, sens de circulation local |
| [#99](https://github.com/FFF3347/PAU-OVERDRIVE/pull/99) | Adresse mondiale désambiguïsée, départ sur route proche, zone en km, antiméridien, fuseau horaire, favoris/récents, tuiles streamées persistées |
| [#100](https://github.com/FFF3347/PAU-OVERDRIVE/pull/100) | UX de choix du lieu simplifiée, nom WORLD OVERDRIVE, documentation |
| [#101](https://github.com/FFF3347/PAU-OVERDRIVE/pull/101) | Bâtiments cartoon/manga, toits en pente par défaut en France, géométrie globale simplifiée en 1 à 3 volumes |
| [#102](https://github.com/FFF3347/PAU-OVERDRIVE/pull/102) | Bâtiments mesurés IGN BD TOPO en France, fusion avec OpenStreetMap et repli automatique |
| [#103](https://github.com/FFF3347/PAU-OVERDRIVE/pull/103) | Boost lisible et autonome, vraie dérive, dérive assistée tactile à deux pouces, boost verrouillé au double-appui |
| [#104](https://github.com/FFF3347/PAU-OVERDRIVE/pull/104) | Documentation alignée sur les PR #98 à #103 |
| [#105](https://github.com/FFF3347/PAU-OVERDRIVE/pull/105) | Terrain et relief réels (IGN RGE ALTI, Terrarium), franchissements dénivelés ponts/tunnels conscients du niveau |
| [#106](https://github.com/FFF3347/PAU-OVERDRIVE/pull/106) | Vie des rues : piétons cartoon et trafic selon la densité mesurée du lieu |
| [#107](https://github.com/FFF3347/PAU-OVERDRIVE/pull/107) | Météo et saisons réelles du lieu (Open-Meteo, soleil daté, adhérence selon le sol) |
| [#108](https://github.com/FFF3347/PAU-OVERDRIVE/pull/108) | Musique activée par défaut et conservée en jeu |
| [#109](https://github.com/FFF3347/PAU-OVERDRIVE/pull/109) | Lot A — sols cartoon « wet/wear » sous pluie réelle (validé le 26 décembre 2026) |
| [#110](https://github.com/FFF3347/PAU-OVERDRIVE/pull/110) | Menu pause plein écran à onglets Carte/Contrôles/Réglages/Sortie, résumé de session, réglages musique/effets/qualité/commandes |
| [#111](https://github.com/FFF3347/PAU-OVERDRIVE/pull/111) | Soutien PayPal discret dans l'onglet Sortie de la pause (facultatif, jeu gratuit) |
| [#112](https://github.com/FFF3347/PAU-OVERDRIVE/pull/112) | Toits BD TOPO égout→faîtage mesurés (concept Isard, code maison), badge « TOITS BD TOPO · ÉGOUT→FAÎTAGE », service worker v26 (validée le 28 décembre 2026) |

Le prototype géographique dépend encore de services publics et ouverts. Ils ne constituent pas une infrastructure garantie ni une API commerciale gratuite et illimitée. La version desktop actuelle reste connectée pour les fonctions cartographiques dynamiques.

## Bâtiments : chiffres de référence

Mesures du 24 décembre 2026, à relire comme des ordres de grandeur datés plutôt que des garanties permanentes :

- À Pau, le fichier OpenStreetMap du dépôt contient 31 008 bâtiments : 94,5 % sont typés simplement `building=yes`, seuls 62 portent `roof:shape`, 14 une hauteur explicite et 464 un nombre d'étages. C'est pourquoi, hors données mesurées, le jeu déduit prudemment type, matériaux et pente de toit.
- Sur les données Pau du dépôt, après simplification globale, 96,4 % des bâtiments affichent un toit en pente visible, 97,5 % pour l'habitat et les bâtiments non typés ; 69 % tiennent en un volume, 29 % en deux, 1 % en trois, avec une couverture moyenne de l'empreinte de 98 %.
- Dans l'emprise du jeu à Pau, l'IGN BD TOPO a renvoyé 31 337 bâtiments, dont 30 755 avec hauteur renseignée, soit environ 98 %, contre 14 hauteurs explicites côté OpenStreetMap. La moitié environ porte un nombre d'étages et 14 013 un matériau de toiture.
- Toits égout→faîtage, mesures WFS réelles du 28 décembre 2026 : à Pau centre (3 845 bâtiments), altitude de contour présente à 96,8 % et faîtage mesuré à 76,2 % ; à Paris (2 579 bâtiments), faîtage mesuré à 0 %, le toit généré reste alors contenu dans la hauteur d'égout (plafond moitié). La couverture varie donc fortement selon les villes.
- La provenance est distinguée par attribut : hauteur, étages et empreinte IGN sont mesurés ; type et matériaux cartographiés viennent des données ; forme de toit, couleurs ou détails absents des données sont estimés ou générés de façon déterministe. Il n'y a pas encore de réglage pour désactiver les détails générés.

## Relief : chiffres de référence

Mesures du 24 décembre 2026, appels réels depuis un Origin GitHub Pages (CORS `*` vérifié des deux côtés) :

- Pau, gave et coteaux (grille IGN 17 × 17 sur 1 km) : altitudes 172 à 211 m, relief 39,5 m, pente de grille maximale 33 % ; réponse d'environ 28 Ko en environ 1,1 s.
- Bordeaux, témoin plat : 6 à 17 m, relief 10,5 m sur 1 km.
- Col du Tourmalet : 2 089 à 2 875 m, relief 786 m sur 1 km, pentes de grille au-delà de 100 % (gravité de conduite bornée).
- San Francisco, tuile Terrarium zoom 14 : environ 91 Ko, altitudes 6 à 75 m sur la tuile d'environ 1,9 km.
- Open-Meteo Elevation a été écarté pour le relief : altitudes entières, 100 points par requête et quota quotidien, alors qu'il reste utilisé pour météo et fuseau. Quotas IGN documentés : altimétrie 5 requêtes/s/IP et 5 000 points par requête, largement au-dessus du streaming tuile par tuile du jeu ; aucun quota/SLA documenté côté bucket Terrarium AWS Open Data.

## Vie des rues : chiffres de référence

Mesures du 24 décembre 2026, rayon de 300 m, données OpenStreetMap réelles via Overpass, cibles à 18 h en réglage Normale :

| Lieu | Couverture bâtie | Plancher/sol | POI pondérés/km² | Densité piétons | Densité trafic | Cibles 18 h (piétons/véhicules) |
|---|---:|---:|---:|---:|---:|---:|
| Pau centre | 0,39 | 0,90 | 4 033 | 0,77 | 0,66 | 51 / 19 |
| Paris centre (Châtelet) | 0,22 | 1,12 | 3 321 | 0,79 | 0,71 | 53 / 20 |
| Billère pavillonnaire | 0,21 | 0,41 | 269 | 0,35 | 0,42 | 21 / 13 |
| Lons, zone industrielle | 0,26 | 0,52 | 191 | 0,13 | 0,75 | 8 / 21 |
| Artiguelouve rural | 0,00 | 0,00 | 0 | 0,04 | 0,14 | 4 / 7 |

À 3 h, les mêmes lieux tombent à environ 12–13 piétons en centre, 4 en pavillonnaire, 1 en rural. GHS-POP (JRC, CC BY 4.0, grille 100 m) a été évalué par appels réels : le COG sur AWS Open Data répond avec CORS `*` et requêtes Range, sans clé, mais son usage navigateur exige un parseur TIFF/COG et la projection Mollweide pour le 100 m, pour environ 0,1 à 1,2 Mo par lieu ; piste future, le proxy mesuré ci-dessus est la V1 livrée et documentée comme tel.

## Météo : chiffres de référence

Appels réels Open-Meteo du 24 décembre 2026 au soir (CORS `*` vérifié avec un Origin GitHub Pages, sans clé) :

| Lieu | Heure locale | Source | État déduit |
|---|---|---|---|
| Pau | 21 h 30 | code 45, 5,6 °C, nuages 97 %, humidité 100 % | Brouillard, hiver, nuit |
| Reykjavik | 20 h 30 | code 51, 2,8 °C, rafales 38,5 km/h, soleil 11 h 23–15 h 31 | Bruine, hiver, nuit longue |
| Col du Tourmalet | 21 h 30 | code 3, −2,9 °C, nuages 100 % | Couvert, sol enneigé d'altitude |
| Marrakech | 20 h 30 | code 1, 13,3 °C, nuages 22 % | Peu nuageux, sec |
| Sydney | 7 h 30 le 25 déc. | code 95, 14,6 °C, pluie 1,7 mm, rafales 64,1 km/h, visibilité 1 400 m | Orage, été austral, matin |

Quotas Open-Meteo documentés pour l'usage non commercial : environ 10 000 appels par jour et par IP ; le jeu met en cache 30 minutes par lieu arrondi et ne rafraîchit qu'en changeant de région, très en dessous. Attribution CC BY 4.0 affichée dans le HUD.

## Pipeline graphique et performances

- Post-traitement WebGL2 facultatif : tonalité cinématographique, bloom léger, flou directionnel lié à la vitesse, accumulation temporelle douce, brume colorimétrique, vignettage et grain subtil. Repli automatique sur le rendu Canvas si WebGL2 est indisponible ; HUD et minimap restent nets.
- Le moteur étant 2,5D Canvas, l'éclairage HDRI, les matériaux PBR et les réflexions physiques nécessitent une migration géométrique ultérieure. Voir [la documentation du pipeline](docs/graphics-pipeline.md).
- Compteur FPS intégré au HUD.
- Résolution interne ajustée automatiquement : baisse progressive si la cadence reste sous 48 FPS, remontée graduelle au-dessus de 57 FPS, échelle bornée entre 55 % et 100 %.
- Densité des arbres, détails du sol, particules de pluie et niveau de détail des bâtiments réduits lorsque la cadence chute, puis restaurés progressivement.

## Modes de jeu

### Conduite libre et missions

Exploration de la carte, conduite arcade, trafic, poursuites virtuelles et missions de livraison, chrono ou survie selon le mode choisi.

### Aventure Dino

- 8 œufs et 5 coffres à collecter.
- Collection de quatre espèces : T-Rex, Tricératops, Stégosaure et Brachiosaure.
- Rencontre avec un dinosaure : aucune perte d'intégrité, aucun recul ni tonneau ; chaque contact effectif rapporte 25 € et déclenche un grognement. La récompense et le son ne se répètent pas tant que le véhicule reste au contact du même dinosaure.
- Garage avec couleurs et décoration à débloquer, dinosaure copilote, missions et parcours à checkpoints.
- Progression enregistrée localement dans le navigateur ; elle n'est pas synchronisée entre appareils.

Le bandeau de mission est placé dans le flux normal de l'interface, pas en superposition absolue, afin de ne pas recouvrir les jauges d'intégrité et de boost, y compris sur les petits écrans.

## Cache local et mode hors ligne

Sur HTTPS (GitHub Pages) ou localhost, un service worker conserve les fichiers de l'application — cache applicatif `overdrive-app-v26` au 28 décembre 2026 — et met en cache les réponses GET Overpass/IGN/Terrarium pendant 14 jours, dans la limite de 80 réponses. IndexedDB, base historique `pau-overdrive-cache` en version 3, conserve quatre magasins :

- `maps` : territoires importés, huit récents au maximum ;
- `tiles` : tuiles streamées, 14 jours, 120 tuiles, environ 40 Mo au total et 3 Mo par tuile au maximum ;
- `places` : favoris et récents, avec repli `localStorage` si IndexedDB est indisponible ;
- `terrain` : grilles d'élévation par tuile, 30 jours, 240 tuiles au maximum.

Le bouton **Réglages → Vider le cache des données** efface les cartes et tuiles IndexedDB ainsi que les réponses cartographiques externes du service worker, sans supprimer la progression. Le premier lancement et la première traversée d'une nouvelle zone nécessitent une connexion ; le hors ligne complet n'est pas promis. Voir [le détail technique](docs/graphics-pipeline.md#cache-persistant-et-démarrage).

### Streaming : garde-fous

Une requête de tuile à la fois, pause de politesse entre requêtes, trois serveurs Overpass en repli pour le streaming, plafond d'objets par tuile — dans les zones très denses, les bâtiments peuvent être différés pour garder le jeu fluide — et éviction des tuiles lointaines au-delà de 70 000 segments ou 45 000 bâtiments. Les zones traversant l'antiméridien sont découpées pour Overpass et projetées sans discontinuité. Les missions continuent de cibler le réseau déjà chargé.

## Sources de données et attribution

| Source | Usage dans le jeu | Conditions / attribution |
|---|---|---|
| OpenStreetMap, via fichiers locaux et Overpass | Routes, noms de rues, sens de circulation, parcs, eau, commerces et bâtiments hors France ou en repli | Données sous ODbL 1.0 ; © OpenStreetMap contributors, attribution affichée dans le HUD |
| Nominatim | Recherche d'adresse mondiale et géocodage inverse du pays | Service public OpenStreetMap, sans garantie de débit ni de disponibilité |
| IGN BD TOPO, via le WFS Géoplateforme `data.geopf.fr` | Bâtiments mesurés en France ; végétation et réseau électrique du territoire Pau | Licence Ouverte Etalab 2.0 ; © IGN – BD TOPO®, Licence Ouverte Etalab 2.0, date d'extraction affichée dans le HUD quand la couche est active |
| IGN RGE ALTI, via l'API altimétrique Géoplateforme | Relief réel en France, grille 17 × 17 par tuile de 1 km | Licence Ouverte Etalab 2.0 ; © IGN RGE ALTI affiché quand le relief est chargé |
| Terrarium, AWS Open Data / Tilezen | Relief réel hors France et repli en France, tuiles d'élévation zoom 14 | Pas de licence unique : créditer les sources Tilezen/Mapzen selon la zone (SRTM/USGS, EU-DEM/Copernicus, USGS 3DEP notamment), voir https://github.com/tilezen/joerd/blob/master/docs/attribution.md ; mention RELIEF TILEZEN/AWS dans le HUD |
| Open-Meteo | Météo réelle du lieu (défaut), fuseau et heure locale | CC BY 4.0, attribution HUD ; cache 30 min, repli hors ligne |
| Leaflet et tuiles OpenStreetMap | Aperçu cartographique des options avancées | Bibliothèque chargée depuis un CDN ; attribution © OpenStreetMap contributors sur la carte |
| Enedis Open Data | Réseau électrique HTA du territoire Pau | Conditions propres à la source, couche locale à Pau |

- © OpenStreetMap contributors — https://www.openstreetmap.org/copyright
- IGN — https://www.ign.fr/

Aucun fichier `LICENSE` racine ne précise encore la licence du code du jeu ; les licences ci-dessus concernent les données et services, pas automatiquement le code source.

## Limites connues

- La recherche d'adresse et la première traversée d'une zone dépendent de services publics ou ouverts (Nominatim, Overpass, IGN, Open-Meteo) sans garantie de disponibilité, de débit ni de complétude ; le cache local prend le relais ensuite, dans ses plafonds.
- Les zones très denses peuvent différer les bâtiments pour garder le jeu fluide ; le streaming complète en roulant. Le chargement initial IGN est paginé et borné à 40 000 bâtiments, une tuile streamée à 12 000 : au-delà, la réponse est tronquée puis complétée par le streaming ou le repli.
- En France, toits BD TOPO égout→faîtage (PR #112 ; concept Isard `bdtopoRoofs`, projet MIT, repris sans copie de code) via le WFS Géoplateforme IGN `data.geopf.fr`, couche `BDTOPO_V3:batiment`, GeoJSON sans clé, pagination `SORTBY=cleabs` : `hauteur` = sol→gouttière, `altitude_maximale_toit` = faîtage, `altitude_minimale_toit` = contour, `altitude_minimale_sol` = sol. Le contour est confronté au sol et à `hauteur` avant usage, les valeurs sentinelles ou incohérentes sont rejetées ; sans contour cohérent, le faîtage est rapporté au sol. Pente mesurée respectée sans plancher cartoon, plat sous 0,5 m d'écart, hauteur de toit plafonnée à 12 m en lecture cartoon (églises et tours écrêtées) et mesure rejetée au-delà de 15 m d'écart égout→faîtage. Couverture variable selon les villes (mesures du 28 décembre 2026 : faîtage mesuré 76,2 % à Pau centre, 0 % à Paris) ; sans faîtage, toit généré contenu dans la hauteur d'égout, murs raccourcis d'autant. Le faîtage BD TOPO est au 9e décile du modèle de surface, pas une arête relevée au sol. Données IGN sous Licence Ouverte Etalab 2.0, attribution avec date d'extraction dans le HUD (date recalculée au jour d'affichage, approximative sur données en cache). Les codes matériaux sont interprétés par famille, avec repli déterministe si le code est inconnu.
- Des coordonnées saisies manuellement sans pays connu démarrent avec les bâtiments OpenStreetMap ; une fois le pays résolu, le streaming français prend le relais en IGN avec déduplication.
- Relief : la grille de 62,5 m lisse les micro-reliefs, les falaises urbaines, murs de soutènement et tranchées ; les ponts sont calés sur l'altitude de leurs extrémités plus un niveau forfaitaire de 4,2 m par `layer` OSM, sans hauteur mesurée de tablier ; les tunnels sont creusés d'un niveau sous le sol avec portails, intérieur sombre et toit translucide découpé autour du joueur, mais sans géométrie de voûte réelle. Un franchissement non tagué `bridge`/`tunnel`/`layer` dans OSM reste lu comme un croisement à plat. En montagne, les pentes de grille peuvent dépasser 100 % : la gravité de conduite est bornée pour rester arcade. Des coordonnées manuelles sans pays connu démarrent le relief en Terrarium, même en France, jusqu'au rechargement du territoire.
- Le décor végétation/réseau IGN-Enedis reste propre au territoire initial de Pau ; ailleurs, le décor vient d'OpenStreetMap, même si les bâtiments français suivent le streaming IGN.
- La simplification cartoon absorbe volontairement les petits appendices cadastraux : une aile de moins d'environ 3,5 % de la surface peut disparaître visuellement, un bâtiment très complexe est résumé en trois volumes maximum et les volumes d'un même bâtiment partagent la hauteur de mur. Pas de `building:part` multi-volumes ni de vraie 3D/PBR.
- Les tuiles persistées sont indexées par emprise géographique : décaler la zone initiale peut changer l'alignement de grille et donc la réutilisation du cache entre territoires voisins. Sur l'antiméridien, le rectangle Leaflet d'aperçu reste clampé à ±180°, alors que la sélection et le chargement sont corrects. Le fuseau de repli par longitude est approximatif et ignore l'heure d'été.
- La progression est locale au navigateur, sans synchronisation entre appareils, et il n'y a pas encore de multijoueur.
- Le dépôt GitHub, l'URL GitHub Pages, les clés de sauvegarde/cache et l'artefact Windows GitHub Actions conservent des noms historiques ; les renommer est une décision séparée.
- La CI distante exécute `scripts/validate-game.mjs`. L'étape `node scripts/test-world.mjs` existe localement mais n'est pas poussée dans le workflow distant, faute de permission `workflows` pour l'App GitHub utilisée ; elle doit être lancée localement ou ajoutée manuellement dans GitHub.

## Architecture et documentation

- `index.html` : interface web et point d'entrée.
- `js/world.js` : helpers purs testables — noms de rues, sens de circulation, tuiles, lieux, style et volumes des bâtiments, conversion IGN, terrain/relief, conduite et dérive, densité de vie des rues, météo/saisons/soleil/adhérence — chargés avant le moteur.
- `js/main.js` : moteur principal Canvas 2D, menus, chargement cartographique, streaming, HUD et contrôles.
- `adventure.js` : mode Aventure Dino.
- `electron/main.cjs` : shell desktop Electron.
- `data/territories/` : manifestes territoriaux.
- `data/` : données géographiques et assets Pau.
- `scripts/` : validation, tests des helpers et préparation des assets desktop.
- [Architecture et stratégie de migration](docs/architecture-overdrive.md)
- [Distribution et plateformes](docs/distribution-and-platforms.md)
- [Pipeline graphique](docs/graphics-pipeline.md)
- [Audit technique initial](docs/audit-technique-initial.md) — document historique, ancien nom PAU OVERDRIVE, conservé tel quel avec une note d'actualisation.

## Principes de développement

1. Un même cœur de jeu et des interfaces adaptées aux différents supports.
2. Préserver la version web GitHub Pages et permettre l'auto-hébergement statique.
3. Garder la distribution desktop indépendante du mode web.
4. Ne pas confondre hébergement du jeu et serveur multijoueur : le second sera un service distinct.
5. Conserver les sauvegardes locales existantes pendant la migration.
6. Tester sur écran tactile, clavier/souris et manette avant d'annoncer une compatibilité.
7. Ne pas engager de frais, comptes externes ou publication commerciale sans validation.
