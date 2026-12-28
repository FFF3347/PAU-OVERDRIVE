# WORLD OVERDRIVE — stratégie multi-plateforme et multi-distribution

**Roule chez toi. Roule partout.** Le produit desktop porte le nom WORLD OVERDRIVE ; le dépôt GitHub et l'URL GitHub Pages conservent le nom historique PAU-OVERDRIVE tant que Fred n'a pas décidé leur renommage.

**Décision produit :** un jeu, un cœur fonctionnel partagé, plusieurs surfaces d'exécution et plusieurs modes de diffusion. La cible comprend téléphone, tablette, PC et potentiellement Mac.

## 1. Deux axes indépendants

### Supports d'exécution

- **Téléphone et tablette :** navigateur mobile en priorité, interface tactile pensée mobile d'abord — Pau et favoris en un tap, adresse en environ quatre taps plus la saisie, conduite à deux pouces avec dérive assistée et boost verrouillé au double-appui — testée sur iPhone. Une PWA installable reste une évolution possible, non livrée. Un wrapper natif (par exemple Capacitor) sera évalué si les limites du navigateur le justifient.
- **PC :** navigateur web et application desktop autonome.
- **Mac :** navigateur web dès maintenant ; application desktop Electron à construire et tester sur macOS.
- **Manette :** cible de confort commune aux versions desktop, sans remplacer tactile et clavier/souris.

### Modes de diffusion

| Mode | Description | État |
|---|---|---|
| GitHub Pages | Version web statique publique, mise à jour par push sur la branche publiée | Actif |
| Serveur statique autonome | Copie du site servie depuis n'importe quel hébergeur HTTP compatible | Compatible, à tester sur hébergement tiers |
| EXE portable Windows | Shell Electron, serveur local loopback, fichier portable x64 | Prototype généré et build CI réussi ; artefact GitHub Actions encore nommé `OVERDRIVE-Windows-x64`, non signé, non testé sur poste utilisateur |
| macOS desktop | Application Electron (.dmg/.zip) | Configuration présente, non construite ni testée sur Mac |
| Mobile installable | PWA puis éventuellement paquet natif iOS/Android | Non implémentée : service worker de cache présent, mais pas de manifeste PWA ni d'icônes d'installation |

Ces deux axes ne doivent pas être confondus : GitHub Pages n'est pas un format d'application, et un EXE portable n'est pas un serveur de jeu.

## 2. Architecture à préserver

- Le gameplay et les règles doivent rester indépendants du conteneur (navigateur, Electron, futur wrapper mobile).
- Les entrées doivent être abstraites : tactile, clavier/souris, manette.
- Les dimensions, menus, cadrans et interactions doivent s'adapter au viewport et à l'orientation.
- Les données cartographiques doivent être chargées par URL/configuration, sans supposer un chemin propre à GitHub Pages.
- Les sauvegardes locales doivent être versionnées et migrables. La synchronisation multi-appareils demandera ultérieurement un compte et un backend.
- Les fonctionnalités natives (fichiers, notifications, achats, etc.) doivent passer par une couche d'adaptation facultative, jamais être requises par le cœur web.

## 3. Hébergement web : GitHub Pages et serveur autonome

Le jeu web reste un site statique : HTML, CSS, JavaScript et données publiques. Il peut être servi depuis GitHub Pages ou copié sur un serveur statique tiers.

À respecter :
- chemins relatifs pour les ressources locales ;
- aucun secret ni clé privée dans le client ;
- configuration explicite de la base URL si un hébergement impose un sous-chemin ;
- headers MIME corrects pour JSON, JavaScript et manifestes ;
- HTTPS recommandé pour les APIs et fonctionnalités PWA ;
- attribution et conditions d'utilisation des fournisseurs cartographiques.

GitHub Pages héberge les fichiers du client. Il ne fournit pas à lui seul un serveur multijoueur, une base de données applicative ni une API cartographique à la demande.

## 4. Desktop et Mac

Electron est un conteneur desktop autour du même client web. Le prototype Windows utilise un serveur HTTP local lié à `127.0.0.1`, une fenêtre isolée et un accès Node désactivé dans le renderer.

- Windows : build portable x64 déjà produit par GitHub Actions ; produit et fichier Electron nommés WORLD OVERDRIVE, mais artefact Actions encore nommé `OVERDRIVE-Windows-x64` ; non signé et non encore testé sur un poste utilisateur.
- macOS : prévoir build Apple Silicon et Intel si la demande le justifie ; produire .dmg et/ou .zip ; tester sur macOS réel et traiter signature/notarisation avant distribution publique.
- Les builds desktop ne doivent pas embarquer de secrets ou dépendre d'un chemin absolu local.
- Les assets JSON volumineux sont compactés dans l'étape de préparation desktop, sans modifier les sources suivies dans Git.

## 5. Mobile

Priorité : rendre la version web réellement confortable sur téléphone et tablette avant de créer des applications natives. Le parcours principal est validé sur iPhone au 24 décembre 2026 ; Android, tablette et navigateurs mobiles variés restent à valider systématiquement.

Étapes :
1. audit responsive portrait/paysage et tailles d'écran ;
2. commandes tactiles, zones cliquables et menus rétractables ;
3. performances CPU/GPU, mémoire et consommation batterie ;
4. sauvegarde locale robuste et reprise après mise en arrière-plan ;
5. manifest PWA, icônes et stratégie de cache si les tests le justifient ;
6. wrapper natif uniquement si besoin d'intégration système ou de distribution via stores.

Le moteur actuel Canvas 2D est réutilisable sur ces supports ; la compatibilité iPhone est constatée pour les parcours testés, sans l'étendre sans preuve à tous les téléphones, tablettes et navigateurs.

## 6. Multijoueur : service distinct

Le mode multijoueur nécessitera un backend indépendant des hébergeurs statiques :
- API de comptes/profils et matchmaking ;
- serveur de session autoritaire (WebSocket ou équivalent) ;
- synchronisation des états de véhicules et règles partagées ;
- version de carte commune à chaque session ;
- authentification, limitation de débit, observabilité et maîtrise des coûts.

Les clients web, Windows, Mac et mobile devront utiliser le même protocole. GitHub Pages ou un EXE portable ne remplace pas ce backend.

## 7. Ordre de réalisation

1. Stabiliser le socle web et documenter les contrats d'entrée/sortie.
2. Continuer à tester l'interface tactile, d'abord iPhone validé, puis Android et tablette.
3. Valider le serveur statique autonome hors GitHub Pages.
4. Faire tester le prototype Windows portable.
5. Ajouter le build macOS après retour utilisateur et vérification sur Mac.
6. PWA et éventuel wrapper mobile.
7. Backend multijoueur commun à tous les clients.

Aucun coût d'hébergement, abonnement, compte développeur Apple/Google ou frais de publication ne doit être engagé sans décision explicite.


## État vérifié au 28 décembre 2026

- Web GitHub Pages actif sous le nom et l'URL historiques PAU-OVERDRIVE ; produit nommé WORLD OVERDRIVE.
- iPhone : adresse mondiale, favoris/récents, streaming, bâtiments cartoon, bâtiments mesurés IGN en France, vraie dérive à deux pouces et boost verrouillé testés.
- Windows : prototype portable généré par GitHub Actions, artefact temporaire `OVERDRIVE-Windows-x64` conservé 14 jours, non signé et non testé sur poste utilisateur.
- macOS, PWA installable et paquets natifs : non livrés.
- CI distante : `scripts/validate-game.mjs` seulement. `scripts/test-world.mjs` couvre les helpers monde, bâtiments, IGN et conduite, mais son étape n'est pas poussée dans le workflow distant faute de permission `workflows` pour l'App GitHub utilisée ; lancement local ou ajout manuel dans GitHub.
- Relief réel (IGN RGE ALTI en France, Terrarium ailleurs) et franchissements dénivelés (passage sous pont, tablier avec parapets, tunnel avec portails) : implémentés, testés sur iPhone et fusionnés (PR #105).
- Vie des rues (piétons cartoon, densité proxy mesurée, trafic proportionné, réglage Calme/Normale/Animée/Désactivée) : implémentée et fusionnée dans `main`, smoke-testée hors navigateur sur ville synthétique dense, chiffres témoins mesurés sur données OSM réelles (Pau centre, Paris, pavillonnaire, industriel, rural).
- Météo et saisons réelles du lieu (Open-Meteo CC BY 4.0, soleil daté, pluie/neige/brouillard, adhérence, réglage forcé) : implémentées et fusionnées dans `main`, témoins réels mesurés le 24 décembre 2026 (Pau, Reykjavik, Tourmalet, Marrakech, Sydney). Sols cartoon « wet/wear » sous pluie réelle (lot A, PR #109, badge HUD « LOT A · SOLS WET/WEAR », service worker `overdrive-app-v23`) : validés par Fred le 26 décembre 2026 et fusionnés dans `main` le même soir.
- Menu pause plein écran à onglets (Carte/Contrôles/Réglages/Sortie) et soutien PayPal discret dans l'onglet Sortie (facultatif, jeu gratuit) : fusionnés dans `main` le 28 décembre 2026 (PR #110 et #111), service worker `overdrive-app-v25`.
