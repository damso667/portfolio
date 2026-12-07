# Certifications + Services en 3D, et glassmorphism stratégique

Date : 2026-12-06 · Portfolio Angular 20 (standalone, signals), GSAP 3 + ScrollTrigger, Three.js 0.186

## 1. Intention

Adrien trouve :
- la section **Certifications** « flasque » (plate) et la transition d'un certificat à l'autre prévisible (cartes empilées qui apparaissent toutes de la même façon) ;
- la section **Services** trop simple (accordéon de 8 panneaux photo qui avance seul) ;
- et veut du **glassmorphism dans les parties stratégiques** du portfolio.

But : que ces deux sections deviennent des moments forts du site (effet « wow » pour un recruteur ou un client), dans l'identité existante : monochrome, univers développeur, scène 3D en fil de fer et particules.

## 2. Objectifs, non-objectifs, anti-objectifs

**Objectifs**
- Certifications : vitrine 3D épinglée. Le logo de l'organisme est formé de particules 3D ; au scroll, il éclate et se reforme en le certificat suivant.
- Services : anneau de 8 cartes de verre qui tourne au scroll autour d'un objet 3D central, qui se transforme selon le service de face.
- Une classe de verre unique, réutilisée sur les éléments stratégiques.
- Mobile et « animations réduites » : versions simples, lisibles, sans épinglage.

**Non-objectifs**
- Pas de refonte des autres sections (hero, à propos, projets, contact) au-delà de l'ajout du verre.
- Pas de nouvelle palette : on reste monochrome (noir/blanc selon le thème).
- Pas de nouvelle dépendance npm.

**Anti-objectifs (échec même si « ça marche »)**
- Le site saccade sur un portable moyen ou un téléphone.
- Une information disparaît : ID du certificat, bouton « Vérifier », copie de l'ID, titre/description/technos d'un service.
- Contenu inaccessible au clavier ou au lecteur d'écran (la 3D est décorative, le texte reste dans le DOM).
- Deuxième contexte WebGL ou deuxième boucle de rendu.

## 3. Contraintes (état actuel du code)

- Une scène Three.js unique, fixe derrière la page : `scroll-world/scroll-scene.ts` (classe `ScrollScene`, objet `state` piloté par GSAP, boucle `tick`, thème lu depuis `--code-accent-rgb` / `--bg-primary`). Chargée en import dynamique par `scroll-world.ts`, qui crée un ScrollTrigger par section (`CHAPTERS`) et déplace le logo « noyau » (Angular/Java).
- La chorégraphie de contenu est dans `scroll-world/scroll-fx.ts` (`initScrollFx`, `gsap.matchMedia` desktop ≥ 901 px / mobile / reduce). Elle déplace via les variables `--fx-*` (jamais `transform`), ajoute un grand titre en contour par section et épingle la piste des projets.
- Textes dans `i18n/content.ts` ; l'anglais est généré par `npm run traduire` (traductions.en.json). Toute nouvelle clé de texte passe par `content.ts`.
- Logos locaux : `public/icons/*.svg` (Simple Icons, `viewBox 0 0 24 24`, un seul `<path>`).
- Thème : `[data-theme]` sur `<html>` ; jetons `--glass-bg`, `--glass-border`, `--glass-blur` déjà définis pour sombre et clair.
- Ordre des sections : … Projets → Certifications → Services → Contact.

## 4. Approches envisagées

**Certifications**
1. **Vitrine 3D + morphing de particules** — choisie par Adrien. Spectaculaire, transition imprévisible ; plus de travail.
2. Pile de cartes de verre qui s'envolent — plus légère, mais Three.js réduit au décor.
3. Garder les histoires (workflow n8n, IDE freeCodeCamp) dans des panneaux de verre — conserve le concept, moins de rupture.

**Services**
1. **Anneau de cartes de verre + objet central qui mute** — choisie par Adrien. Le plus immersif.
2. Bento en verre vivant — plus lisible d'un coup d'œil, moins théâtral.
3. (Écartée) Piste horizontale épinglée : déjà utilisée par la section Projets, répétitif.

**Technique (choix de Claude)**
- **Réutiliser la scène 3D existante** plutôt qu'un canvas par section : un seul contexte WebGL, une seule boucle, et le verre a déjà la scène à flouter derrière lui.
- **Anneau en pseudo-3D calculé par GSAP** (translate / scale / opacité / z-index par carte selon son angle) plutôt qu'un vrai `transform-style: preserve-3d` : `backdrop-filter` se comporte mal dans un contexte preserve-3d sous Chromium, et le calcul permet de ne flouter que les cartes de devant.
- **Un seul moteur de morphing de particules** partagé par les deux sections : identité visuelle commune (« les particules se réassemblent ») et un seul code à maintenir.

## 5. Conception

### 5.1 Moteur `ParticleMorph` (nouveau, `scroll-world/particle-morph.ts`)

- Un `Points` de N particules (desktop 2 400, mobile 1 200), `PointsMaterial` monochrome partagé avec la couleur du thème (même logique que les étoiles).
- Reçoit une liste de **formes cibles** : `Float32Array` de N positions chacune.
- Valeur pilotée `morph` (flottant 0 … nbFormes − 1). Pour `morph = i + t` : position = `mix(forme[i], forme[i+1], easeInOut(t)) + burst * sin(π·t)`, où `burst` est un décalage aléatoire fixe par particule (sphère de rayon ~2,5). À mi-chemin, les particules sont dispersées : c'est « l'éclatement ».
- Calcul CPU dans `update()` (N ≤ 2 400 : négligeable), `needsUpdate` sur l'attribut position seulement quand `morph` ou le temps change.
- Légère respiration (bruit sinusoïdal faible) et rotation lente autour de Y pour garder du volume.
- Méthodes : `setShapes(shapes)`, `dispose()`.

**Génération des formes**
- Depuis un SVG (`SVGLoader` de `three/examples/jsm/loaders/SVGLoader.js`) : on charge le fichier, on convertit les chemins en `ShapeGeometry`, on tire N points répartis sur les triangles au prorata de l'aire, on centre/normalise (~2,4 unités de haut) et on ajoute une petite profondeur aléatoire (±0,15) pour l'effet volume.
- Procédurales (services) : fonctions qui échantillonnent des surfaces simples (boîtes, cylindres, tores, sphères) ; voir 5.3.

### 5.2 Certifications

**Desktop (≥ 901 px, sans réduction des animations)**
- La section est épinglée (`pin: true`) sur une durée de `100vh × nombre de certificats`, `scrub: 1`.
- Mise en page plein écran sous le header :
  - moitié gauche : zone vide transparente où la scène affiche le `ParticleMorph` des certificats (logo de l'organisme en particules) ;
  - moitié droite : **panneau de verre** avec nom du certificat, organisme, date, titulaire, les 3 étapes (`steps`) en mini-frise verticale, ID abrégé + bouton copier, bouton « Vérifier le certificat » ;
  - en bas : pastilles de progression (une par certificat, cliquables) + compteur `01 / 02`.
- Au scroll : `morph` va de 0 à n − 1. Quand on franchit la moitié d'une transition, le contenu du panneau bascule vers le certificat suivant avec une timeline GSAP : sortie (flou + décalage vers le haut + fondu, 0,35 s), entrée ligne par ligne (stagger 0,05 s, `expo.out`). La transition du panneau est déclenchée (pas « scrubbée ») pour que le texte soit toujours lisible net.
- Les pastilles et les flèches clavier font défiler jusqu'au point du certificat visé (`scrollTo` sur la position calculée du ScrollTrigger), donc scroll et état restent cohérents.
- Ordre : par date, le plus récent en premier (comme aujourd'hui).

**Mobile (≤ 900 px)**
- Pas d'épinglage. Les certificats sont une liste verticale de panneaux de verre. Le `ParticleMorph` reste en haut de l'écran (dans la scène) et se transforme en le logo du certificat dont le panneau passe au centre de l'écran (transition animée 1,2 s, non scrubbée).

**Animations réduites**
- Liste verticale de panneaux, pas de morphing animé : la scène affiche directement la forme du certificat actif (rendu unique).

**Données**
- `meta` de `certifications-section.ts` garde : `logo` (classe `.si` pour l'icône du panneau), `id`, `url`, `holder`, `isoDate` ; ajoute `shape: '/icons/n8n.svg'` (fichier SVG utilisé pour les particules). Les champs `kind`, `code`, `file`, `icons` disparaissent.
- Ajouter un certificat = un bloc dans `content.ts` + une entrée `meta` (+ un SVG dans `public/icons/` si nouvel organisme).

**Ce qui disparaît** : la mise en scène workflow n8n et l'éditeur/tests freeCodeCamp, ainsi que leurs clés de texte inutilisées (`item`, `tests`, `testsPassed`, `status` par certificat si non réutilisé). Le badge de statut est remplacé par un badge « Vérifié ».

### 5.3 Services

**Desktop**
- Section épinglée sur `8 × 60vh` (`scrub: 1`), avec un `snap` léger sur chaque service (`snap: 1/7`, durée 0,3–0,6 s) pour que le scroll s'arrête toujours sur un service de face.
- Centre : l'objet 3D du `ParticleMorph` des services, qui se transforme d'un service au suivant.
- Autour : les 8 cartes de verre en anneau elliptique. Chaque carte a un angle `θ = (i − rotation) × 45°`. GSAP calcule pour chaque carte : `x = sin θ · Rx`, `y = −Ry · (1 − cos θ)/2` (carte de face à 0, celles de derrière plus haut), `scale = 0,6 + 0,4 · (1 + cos θ)/2`, `opacity`, `z-index` selon `cos θ`. La carte de face est la plus grande et lisible (icône, titre, description, technos) ; les autres montrent seulement icône + titre.
- Seules les 3 cartes de devant ont `backdrop-filter` ; celles de derrière ont un fond plus opaque sans flou (performance).
- En haut : titre + compteur `03 / 08` + boutons ← → (défilent jusqu'au service voisin). Clic sur une carte = défiler jusqu'à elle.
- L'avance automatique et le bouton pause disparaissent : c'est le scroll qui fait tourner l'anneau.

**Les 8 formes de l'objet central** (procédurales, en particules) :
1. Web : écran d'ordinateur (cadre + pied)
2. Mobile : téléphone (rectangle arrondi + encoche)
3. CI/CD : boucle infinie / tore torsadé
4. API : pile de 3 serveurs (boîtes empilées avec fentes)
5. Bases de données : 3 disques empilés (cylindre)
6. UI/UX : grille de maquette (cadres imbriqués) 
7. Cloud : nuage (union de sphères aplaties)
8. n8n : logo n8n (depuis `/icons/n8n.svg`, déjà chargé pour les certificats)

**Mobile** : liste verticale de cartes de verre (contenu complet). L'objet central reste en haut de l'écran et se transforme au passage de chaque carte au centre.

**Animations réduites** : liste verticale, forme fixe du service visible.

**Données** : `meta` garde `icon`, `tags` ; ajoute `shape` (nom de la forme procédurale ou chemin SVG) ; `image` disparaît (les photos `service-*.jpg` ne sont plus utilisées par cette section ; les fichiers restent dans `public/`). Clés de texte `pause`/`play` retirées.

### 5.4 Intégration à la scène existante

- `ScrollScene` gagne deux instances `ParticleMorph` (certificats, services) et des valeurs `state.certMorph`, `state.certVisible`, `state.svcMorph`, `state.svcVisible` (0 → 1).
- Comme le noyau, ces objets sont placés **relativement à la caméra** (position fixe à l'écran) : certificats au centre de la moitié gauche, services au centre de l'écran.
- Pendant les sections Certifications et Services, le noyau Angular/Java est masqué (`coreScale → 0` dans `CHAPTERS`) ; les `ParticleMorph` apparaissent par `*Visible` (échelle + opacité).
- Les sections pilotent la scène sans dépendre du timing de chargement : `scroll-world.ts` expose la scène via un petit service Angular (ou un événement global) que les composants certifications et services utilisent quand elle est prête ; si WebGL est indisponible, les sections fonctionnent sans 3D (panneaux et cartes seulement).
- Les ScrollTriggers épinglés des deux sections sont créés dans `initScrollFx` (à côté de la piste des projets), dans le même `gsap.matchMedia`, et sont nettoyés par son `revert`.
- Les éléments à l'intérieur des zones épinglées n'ont pas la classe `animate-on-scroll` (sinon l'apparition « depuis la droite » de l'étape 4 de `initScrollFx` entrerait en conflit avec l'épinglage) ; seul l'en-tête de section la garde. Le grand titre en contour (`fx-marquee`) est conservé.
- Placement à l'écran : la position des objets 3D est calculée à partir du champ de vision de la caméra (largeur visible à la distance de l'objet) pour rester alignée avec la moitié gauche / le centre quel que soit le format d'écran.

### 5.5 Glassmorphism stratégique

Classe utilitaire globale `.glass` dans `styles.css` :
- fond `--glass-bg`, bordure 1 px `--glass-border`, `backdrop-filter: blur(var(--glass-blur-size)) saturate(140%)` ;
- reflet : bordure supérieure plus claire (dégradé en `::before`, masqué) et ombre intérieure légère ;
- jetons ajustés pour les deux thèmes (`--glass-bg` sombre ~ `rgba(255,255,255,.05)`, clair ~ `rgba(255,255,255,.55)`) ; flou 18 px desktop, 10 px mobile ;
- `@supports not (backdrop-filter: blur(1px))` → fond plus opaque (`--bg-card` à 85 %).

Appliquée à : header (déjà flouté, harmonisé), blocs d'info du hero, cartes projets et fenêtre de détail projet, panneau des certificats, cartes des services, formulaire et carte d'infos du contact. Pas sur les grands blocs de texte ni sur les sections entières.

Contraste : texte des surfaces de verre ≥ 4,5:1 dans les deux thèmes (vérifié sur fond le plus clair possible derrière).

### 5.6 Accessibilité

- Tout le texte reste dans le DOM ; la 3D est `aria-hidden`.
- Certificats : le panneau est une région `aria-live="polite"` qui annonce le certificat affiché ; tous les certificats restent accessibles au clavier via les pastilles (boutons avec `aria-label` « Certificat 2 sur 2 : … », `aria-current`).
- Services : les cartes de derrière restent atteignables au Tab ; le focus d'une carte fait défiler jusqu'à elle. Flèches ← → conservées.
- Cibles tactiles ≥ 44 px, anneaux de focus visibles sur le verre.
- `prefers-reduced-motion` : aucune animation d'épinglage ni de morphing.

### 5.7 Performance

- 1 seul renderer ; particules ≤ 2 400 par objet, objets invisibles non mis à jour (`visible = false` quand `*Visible = 0`).
- Au plus ~5 éléments `backdrop-filter` visibles en même temps dans une section.
- La scène est déjà coupée quand l'onglet est masqué.

## 6. Laissé au constructeur

- Valeurs fines : rayons de l'anneau, courbes d'easing, densité de particules par forme, taille des particules.
- Détail du dessin de chaque forme procédurale, tant qu'elle reste reconnaissable en particules.
- Découpage exact des fichiers CSS (les styles propres à chaque section restent dans leur composant).

## 7. Vérification

- `ng build` sans erreur ni dépassement du budget (initial < 1 MB ; la scène reste dans son chunk dynamique).
- Vérification visuelle dans le navigateur : desktop sombre et clair, mobile (390 px), animations réduites, WebGL désactivé.
- Clavier : parcours complet des deux sections au Tab et aux flèches.
- Fluidité : pas de saccade visible au scroll dans les deux sections épinglées (profil Performance de Chrome, images > 50 fps sur desktop).
