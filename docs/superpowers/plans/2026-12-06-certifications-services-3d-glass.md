# Certifications + Services 3D et glassmorphism — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer les sections Certifications et Services par des mises en scène 3D épinglées (morphing de particules, anneau de cartes de verre) et ajouter une classe de verre unique aux éléments stratégiques.

**Architecture:** La scène Three.js existante (`ScrollScene`) gagne deux objets `ParticleMorph` pilotés par des valeurs de `state`. Les composants Angular gardent le texte et l'état actif. Deux fichiers de chorégraphie GSAP (`cert-fx.ts`, `services-fx.ts`), appelés depuis `initScrollFx`, gèrent l'épinglage. Composants et chorégraphie communiquent par deux événements DOM. La scène est partagée via un petit module `scene-bridge.ts`.

**Tech Stack:** Angular 20 (standalone, signals), GSAP 3 + ScrollTrigger, Three.js 0.186 (`SVGLoader` des addons), Jasmine/Karma (`@angular/build:karma`).

**Spec:** `docs/superpowers/specs/2026-12-06-certifications-services-3d-glass-design.md`

## Global Constraints

- Aucune nouvelle dépendance npm.
- Un seul renderer WebGL et une seule boucle de rendu (ceux de `ScrollScene`).
- Monochrome : couleurs uniquement via les variables de thème existantes (`--code-accent-rgb`, `--bg-primary`, `--glass-*`, `--text-*`).
- Mode « épinglé » = `(min-width: 901px) and (prefers-reduced-motion: no-preference)` ; sinon mode « liste ».
- Textes : uniquement dans `src/app/i18n/content.ts` (FR) ; l'anglais vient de `npm run traduire`.
- Tout le texte reste dans le DOM ; canvas et objets 3D `aria-hidden`.
- Budget build : initial < 1 MB (erreur), la scène reste dans son chunk dynamique.
- Commentaires de code en français, dans le style des fichiers existants (bandeau d'en-tête `// ====`).
- Lancer les tests : `npx ng test --watch=false --browsers=ChromeHeadless --include='<glob>'`.

## Review Focus

1. Redimensionnement de la fenêtre au-delà de 900 px (ou rotation de tablette) pendant qu'une section est épinglée : la mise en page doit basculer proprement entre épinglé et liste, sans panneau caché ni carte figée (test dans la Task 1 sur `mediaSignal`, vérification manuelle dans la Task 11).
2. Changement de langue pendant l'épinglage : la hauteur des textes change, les positions de scroll doivent être recalculées (`ScrollTrigger.refresh` sur `LANG_CHANGE_EVENT`), sans saut de certificat (vérification dans la Task 11).
3. Changement de thème : les particules doivent changer de couleur comme les étoiles (test dans la Task 3 : `ParticleMorph` utilise le matériau fourni).
4. WebGL indisponible, ou scène pas encore chargée quand la section s'initialise : les sections doivent rester complètes et utilisables, et les formes doivent être posées dès que la scène arrive (tests dans la Task 1 sur `whenScene` / `provideScene(null)`).
5. Clic sur une pastille ou scroll rapide pendant la transition du panneau certificat : le panneau affiché finit toujours sur le dernier certificat demandé (test dans la Task 7).

---

## Fichiers

| Fichier | Rôle |
|---|---|
| `src/app/scroll-world/stage-events.ts` (créé) | Constantes partagées (`PINNED_QUERY`, noms d'événements) + `mediaSignal()` |
| `src/app/scroll-world/scene-bridge.ts` (créé) | Partage de l'instance `ScrollScene` entre scroll-world, composants et fx |
| `src/app/scroll-world/shapes.ts` (créé) | Génération des nuages de points (procéduraux + SVG), RNG déterministe |
| `src/app/scroll-world/particle-morph.ts` (créé) | `morphInto()` (calcul pur) + classe `ParticleMorph` (objet Three.js) |
| `src/app/scroll-world/ring-layout.ts` (créé) | Calcul pur de la position d'une carte dans l'anneau |
| `src/app/scroll-world/cert-fx.ts` (créé) | Chorégraphie GSAP des certifications |
| `src/app/scroll-world/services-fx.ts` (créé) | Chorégraphie GSAP des services |
| `src/app/scroll-world/scroll-scene.ts` (modifié) | Ajout des deux `ParticleMorph`, état, placement, `setMorphShapes` |
| `src/app/scroll-world/scroll-world.ts` (modifié) | `provideScene`, champ `stage` dans `CHAPTERS` |
| `src/app/scroll-world/scroll-fx.ts` (modifié) | Appel de `initCertFx` / `initServicesFx` |
| `src/app/certifications-section/*` (réécrits) | Vitrine : panneau de verre, pastilles, liste mobile |
| `src/app/messervices/*` (réécrits) | Anneau de cartes / liste mobile |
| `src/app/i18n/content.ts` (modifié) | Clés de texte ajoutées / retirées |
| `src/styles.css` + CSS du header, du hero, des projets, de la modale et du contact (modifiés) | Classe `.glass` et son application |
| Specs `*.spec.ts` existants (réparés) | Compilation de la suite |

---

### Task 0: Branche, spec committée, suite de tests qui compile

**Files:**
- Modify: `src/app/about-section/about-section.spec.ts`, `src/app/app.spec.ts`, `src/app/contact-section/contact-section.spec.ts`, `src/app/footer/footer.spec.ts`, `src/app/hero-section/hero-section.spec.ts`, `src/app/projects-section/projects-section.spec.ts`

- [ ] **Step 1:** `git checkout -b feat/certifs-services-3d-glass`
- [ ] **Step 2:** Corriger les imports et les références aux classes : `AboutSection`→`AboutSectionComponent`, `App`→`AppComponent`, `ContactSection`→`ContactSectionComponent`, `Footer`→`FooterComponent`, `HeroSection`→`HeroSectionComponent`. Dans `app.spec.ts`, ne garder que le test `should create` (supprimer le test du titre `h1`, qui ne correspond plus à rien).
- [ ] **Step 3:** Lancer `npx ng test --watch=false --browsers=ChromeHeadless`. Attendu : compilation OK. Si des tests `should create` échouent à l'exécution (dépendances manquantes comme `HttpClient` ou `matchMedia`), ajouter le provider manquant dans le `TestBed` du test concerné ; ne pas supprimer de test.
- [ ] **Step 4:** Commit :
```bash
git add docs/superpowers src/app/**/*.spec.ts src/app/app.spec.ts
git commit -m "chore: répare les specs existants et ajoute la conception 3D/verre"
```

### Task 1: Événements partagés, `mediaSignal` et pont vers la scène

**Files:**
- Create: `src/app/scroll-world/stage-events.ts`, `src/app/scroll-world/scene-bridge.ts`
- Test: `src/app/scroll-world/stage-events.spec.ts`, `src/app/scroll-world/scene-bridge.spec.ts`

**Interfaces:**
- Produces (`stage-events.ts`) :
  - `export const PINNED_QUERY = '(min-width: 901px) and (prefers-reduced-motion: no-preference)'`
  - `export const STAGE_ACTIVE_EVENT = 'stage:active'` : `CustomEvent<number>` envoyé par la fx sur l'élément `<section>`, avec l'index actif.
  - `export const STAGE_GOTO_EVENT = 'stage:goto'` : `CustomEvent<number>` **annulable**, envoyé par le composant sur sa `<section>`. La fx qui le gère appelle `preventDefault()`.
  - `export function mediaSignal(query: string, mql?: MediaQueryList): Signal<boolean>` : suit `change` ; `mql` est injectable pour les tests (par défaut `window.matchMedia(query)`). À appeler dans un contexte d'injection, avec nettoyage via `DestroyRef`.
- Produces (`scene-bridge.ts`) :
  - `export function provideScene(scene: ScrollScene | null): void`
  - `export function whenScene(cb: (scene: ScrollScene) => void): () => void` : appel immédiat si la scène est déjà fournie, sinon au moment de `provideScene`. Renvoie la fonction de désinscription. Jamais appelé avec `null`.
  - `export function currentScene(): ScrollScene | null`
  - Utiliser `import type { ScrollScene }` pour ne pas tirer Three.js dans le bundle initial.

- [ ] **Step 1: Tests**
```ts
// stage-events.spec.ts — faux MediaQueryList : { matches, addEventListener, removeEventListener, dispatch(matches) }
it('mediaSignal reflète matches puis suit les changements', () => {
  const fake = fakeMql(true);
  const s = TestBed.runInInjectionContext(() => mediaSignal(PINNED_QUERY, fake));
  expect(s()).toBeTrue();
  fake.dispatch(false);
  expect(s()).toBeFalse();
});
// scene-bridge.spec.ts — remettre à zéro entre les tests avec provideScene(null)
it('whenScene avant provideScene : rappelé à la fourniture', ...)   // cb appelé 1 fois avec la scène
it('whenScene après provideScene : rappelé immédiatement', ...)
it('désinscription : plus de rappel', ...)
it('provideScene(null) : aucun rappel, currentScene() === null', ...)
```
- [ ] **Step 2:** `npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/scroll-world/{stage-events,scene-bridge}.spec.ts'` → FAIL (modules absents).
- [ ] **Step 3:** Implémenter les deux fichiers.
- [ ] **Step 4:** Relancer → PASS.
- [ ] **Step 5:** `git add src/app/scroll-world/stage-events* src/app/scroll-world/scene-bridge* && git commit -m "feat(scene): événements de scène partagés et pont vers ScrollScene"`

### Task 2: Formes en nuages de points

**Files:**
- Create: `src/app/scroll-world/shapes.ts`
- Test: `src/app/scroll-world/shapes.spec.ts`

**Interfaces:**
- Produces :
  - `export type ProceduralShape = 'monitor' | 'phone' | 'loop' | 'servers' | 'database' | 'mockup' | 'cloud'`
  - `export type ShapeSource = ProceduralShape | { svg: string }` (`svg` = URL, ex. `'/icons/n8n.svg'`)
  - `export const SHAPE_HEIGHT = 2.4`, `export const SHAPE_DEPTH = 0.15`
  - `export function rng(seed: number): () => number` (mulberry32, valeurs dans [0, 1))
  - `export function proceduralShape(name: ProceduralShape, count: number, random?: () => number): Float32Array` (longueur `count*3`)
  - `export function svgShape(svgText: string, count: number, random?: () => number): Float32Array` : `SVGLoader().parse(svgText)`, puis `SVGLoader.createShapes(path)` pour chaque chemin, `ShapeGeometry`, tirage au prorata de l'aire des triangles, Y inversé (repère SVG), profondeur aléatoire ±`SHAPE_DEPTH`.
  - `export async function loadShape(source: ShapeSource, count: number): Promise<Float32Array>` (`fetch` pour un SVG)
  - Toutes les formes sont **normalisées** : boîte englobante centrée sur l'origine, hauteur Y = `SHAPE_HEIGHT` (pour `loop`, la plus grande dimension vaut `SHAPE_HEIGHT`). Profondeur Z ≤ 0,6 pour les procédurales (volume lisible de face).
- Dessin des formes procédurales (les points sont tirés **sur les surfaces/arêtes**, pas dans le volume) : `monitor` = cadre d'écran 16:10 + pied ; `phone` = rectangle arrondi 9:19 + encoche ; `loop` = huit couché (lemniscate) en tube ; `servers` = 3 boîtes empilées avec une fente horizontale chacune ; `database` = 3 cylindres aplatis empilés ; `mockup` = cadre + 3 blocs internes (en-tête, colonne, carte) ; `cloud` = union de 4 sphères aplaties, base plate.

- [ ] **Step 1: Tests**
```ts
const NAMES: ProceduralShape[] = ['monitor','phone','loop','servers','database','mockup','cloud'];
for (const name of NAMES) it(`${name} : count*3 valeurs finies, centrée, normalisée`, () => {
  const p = proceduralShape(name, 1200, rng(1));
  expect(p.length).toBe(3600);
  expect(p.every(Number.isFinite)).toBeTrue();
  const b = bounds(p);                      // helper du spec : min/max par axe
  expect(Math.abs(b.cx)).toBeLessThan(0.05); expect(Math.abs(b.cy)).toBeLessThan(0.05);
  expect(Math.max(b.h, name === 'loop' ? b.w : 0)).toBeCloseTo(2.4, 1);
});
it('même graine → même nuage ; graines différentes → nuages différents', ...)
it('deux formes différentes ne sont pas identiques (monitor ≠ phone)', ...)
it('svgShape sur un carré <path d="M0 0H24V24H0Z"/> : hauteur 2.4, largeur 2.4, |z| ≤ 0.15', ...)
```
- [ ] **Step 2:** Lancer avec `--include='src/app/scroll-world/shapes.spec.ts'` → FAIL.
- [ ] **Step 3:** Implémenter `shapes.ts` (import `SVGLoader` depuis `three/examples/jsm/loaders/SVGLoader.js`).
- [ ] **Step 4:** Relancer → PASS.
- [ ] **Step 5:** Commit `feat(scene): génération des formes en particules`.

### Task 3: Moteur de morphing `ParticleMorph`

**Files:**
- Create: `src/app/scroll-world/particle-morph.ts`
- Test: `src/app/scroll-world/particle-morph.spec.ts`

**Interfaces:**
- Consumes : `Float32Array` de la Task 2.
- Produces :
  - `export const BURST_RADIUS = 2.5`
  - `export function morphInto(out: Float32Array, shapes: Float32Array[], burst: Float32Array, morph: number): void`. Pour `morph = i + t` (borné à [0, n−1]) : `out = mix(shapes[i], shapes[i+1], e(t)) + burst · sin(π·t)`, avec `e(t) = t < .5 ? 4t³ : 1 − (−2t+2)³/2`. Avec une seule forme, `out = shapes[0]`.
  - `export class ParticleMorph { readonly object: Points; morph: number; constructor(count: number, material: PointsMaterial, random?: () => number); setShapes(shapes: Float32Array[]): void; update(time: number): void; dispose(): void }`
    - `burst` : vecteurs aléatoires fixes, de norme ≤ `BURST_RADIUS`, tirés une fois à la construction.
    - `update` ne recalcule les positions que si `morph` a changé depuis le dernier appel ou si une respiration est active (amplitude 0,02, sinus du temps) ; met alors `needsUpdate` sur l'attribut position. Rotation lente : `object.rotation.y = time * 0.15`.
    - Sans formes : `object.visible = false`.
    - Le `material` n'est **pas** détruit par `dispose()` (il appartient à la scène).

- [ ] **Step 1: Tests**
```ts
// a, b = nuages de 4 points connus ; burst = vecteurs (1,0,0)
it('morph 0 → forme 0 exacte ; morph 1 → forme 1 exacte', ...)
it('morph 0.5 → milieu + burst (écart au milieu = |burst|)', ...)
it('morph hors bornes est borné (−1 → forme 0, 9 → dernière forme)', ...)
it('une seule forme : out = forme, quelle que soit la valeur de morph', ...)
it('ParticleMorph utilise le matériau fourni (même instance) et ne le détruit pas', () => {
  const mat = new PointsMaterial(); const m = new ParticleMorph(8, mat, rng(2));
  expect(m.object.material).toBe(mat); spyOn(mat, 'dispose'); m.dispose(); expect(mat.dispose).not.toHaveBeenCalled();
});
it('invisible sans formes, visible après setShapes', ...)
```
- [ ] **Step 2:** Lancer avec `--include='src/app/scroll-world/particle-morph.spec.ts'` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5:** Commit `feat(scene): moteur de morphing de particules`.

### Task 4: Intégration dans la scène et dans scroll-world

**Files:**
- Modify: `src/app/scroll-world/scroll-scene.ts`, `src/app/scroll-world/scroll-world.ts`

**Interfaces:**
- Consumes : `ParticleMorph`, `loadShape`, `ShapeSource`, `provideScene`.
- Produces (sur `ScrollScene`) :
  - Champs ajoutés à `state` : `certMorph: 0, certVisible: 0, certX: -0.5, certY: 0, svcMorph: 0, svcVisible: 0, svcX: 0, svcY: 0`. `*X` / `*Y` sont en coordonnées d'écran normalisées (−1…1, Y vers le haut).
  - `setMorphShapes(target: 'cert' | 'svc', sources: ShapeSource[]): Promise<void>` : charge, puis `setShapes`. Les erreurs de chargement sont journalisées par `console.warn` ; l'objet reste alors invisible.
  - `renderOnce()` existe déjà (à utiliser en mode animations réduites).
- Détails :
  - Deux `ParticleMorph` partageant **un nouveau** `PointsMaterial` monochrome (taille 0.05 desktop / 0.07 mobile, opacité 0.9), coloré dans `setTheme` comme les autres matériaux. Particules : 2 400 desktop, 1 200 mobile (`opts.mobile`).
  - Placement dans `update()` : distance `D = 7` devant la caméra ; `halfH = tan(fov/2) · D`, `halfW = halfH · aspect` ; position monde = position de la caméra + (`X·halfW`, `Y·halfH`, `−D`), dans le repère de la caméra (utiliser `camera.localToWorld` sur un vecteur). Échelle = `*Visible ×` (desktop : `0.45 · 2·halfH / SHAPE_HEIGHT` pour cert, `0.38 · …` pour svc ; mobile : `0.28 · …`). `object.visible = *Visible > 0.001`. L'opacité du matériau n'est pas modifiée (matériau partagé).
  - `morph` de chaque objet = `state.certMorph` / `state.svcMorph`.
  - `scroll-world.ts` : appeler `provideScene(scene)` après la création ; `provideScene(null)` dans `ngOnDestroy`. Ajouter `stage?: 'cert' | 'svc'` aux entrées `certifications` (stage `cert`) et `services` (stage `svc`) de `CHAPTERS`, avec `s: 0` (noyau masqué) en desktop et en mobile. Dans `onToggle` actif, tween de `certVisible` et `svcVisible` vers `1` ou `0` selon le `stage`, dans le même `gsap.to` que le noyau.

- [ ] **Step 1:** Implémenter les modifications.
- [ ] **Step 2:** `npx ng build` → succès, aucun avertissement de budget ; `three` reste hors du chunk initial (vérifier dans le tableau « Initial chunk files » qu'aucun chunk initial ne dépasse la taille d'avant).
- [ ] **Step 3:** Vérification provisoire dans le navigateur (`npm start`). Exposer temporairement `window.__scene = scene` derrière `isDevMode()` dans `scroll-world.ts`, puis exécuter dans la console `__scene.setMorphShapes('svc', ['monitor','phone']); __scene.state.svcVisible = 1; __scene.state.svcMorph = 0.5`. Attendu : un nuage dispersé au centre ; avec `svcMorph = 1`, un téléphone net. Retirer l'exposition avant le commit.
- [ ] **Step 4:** Relancer tous les specs `scroll-world` → PASS.
- [ ] **Step 5:** Commit `feat(scene): objets de morphing certificats et services dans la scène`.

### Task 5: Disposition de l'anneau

**Files:**
- Create: `src/app/scroll-world/ring-layout.ts`
- Test: `src/app/scroll-world/ring-layout.spec.ts`

**Interfaces:**
- Produces :
```ts
export interface RingSlot { x: number; y: number; scale: number; opacity: number; zIndex: number; depth: number; /* 0 = face, 1 = dos */ }
export function ringLayout(index: number, rotation: number, count: number, rx: number, ry: number): RingSlot
```
  - `Δ` = `index − rotation` ramené dans (−count/2, count/2] ; `θ = Δ · 2π / count`.
  - `x = sin θ · rx` ; `y = −ry · (1 − cos θ)/2` ; `scale = 0.6 + 0.4 · (1 + cos θ)/2` ; `depth = (1 − cos θ)/2` ; `opacity = 1 − 0.65 · depth` ; `zIndex = round(100 · (1 − depth))`.

- [ ] **Step 1: Tests**
```ts
it('carte de face : x 0, y 0, scale 1, depth 0, zIndex 100', () => expect(ringLayout(2, 2, 8, 400, 120)).toEqual(jasmine.objectContaining({ x: 0, y: 0, scale: 1, depth: 0, zIndex: 100 })));
it('carte opposée (Δ = 4 sur 8) : scale 0.6, depth 1, y = −ry, opacité 0.35', ...)
it('voisins symétriques : x(+1) = −x(−1), même scale', ...)
it('passage par zéro : index 7, rotation 0 sur 8 → Δ = −1 (x < 0)', ...)
it('rotation fractionnaire : index 3, rotation 2.5 → x > 0 et scale entre 0.6 et 1', ...)
```
- [ ] **Step 2:** → FAIL. **Step 3:** Implémenter. **Step 4:** → PASS.
- [ ] **Step 5:** Commit `feat(services): calcul de la disposition en anneau`.

### Task 6: Classe `.glass` et éléments stratégiques

**Files:**
- Modify: `src/styles.css` (jetons sombre/clair + utilitaire), `src/app/header-component/header-component.css` (`.hud-island`), `src/app/hero-section/hero-section.html` (`.hero-info-block`, `.hero-follow-block`), `src/app/projects-section/projects-section.html` (`.project-card`), `src/app/projects-section/project-modal/project-modal.html` (`.pm-sheet`), `src/app/contact-section/contact-section.html` (`.contact-info`, `.contact-form-wrapper`), et le CSS de ces composants pour retirer les `background` / `border` qui écraseraient le verre.

**Interfaces:**
- Produces : classe globale `.glass` ; jetons `--glass-bg`, `--glass-border`, `--glass-highlight`, `--glass-blur-size` (sombre : `rgba(255,255,255,.05)`, `rgba(255,255,255,.10)`, `rgba(255,255,255,.18)`, `18px` ; clair : `rgba(255,255,255,.55)`, `rgba(0,0,0,.08)`, `rgba(255,255,255,.9)`, `18px` ; `≤ 900px` : `10px`). Variante `.glass--flat` (sans flou, fond `color-mix(in srgb, var(--bg-card) 85%, transparent)`) pour les cartes de l'anneau à l'arrière (Task 10).
- Règles : `background: var(--glass-bg)`, `border: 1px solid var(--glass-border)`, `backdrop-filter: blur(var(--glass-blur-size)) saturate(140%)` (+ préfixe `-webkit-`), reflet `::before` (dégradé linéaire `var(--glass-highlight)` → transparent sur 1 px en haut, appliqué par `mask` sur la bordure), `box-shadow: inset 0 1px 0 var(--glass-highlight), var(--shadow-card)`. `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` → fond `color-mix(in srgb, var(--bg-card) 85%, transparent)`.
- Le header garde son comportement actuel ; on harmonise seulement ses valeurs avec les jetons.

- [ ] **Step 1:** Implémenter.
- [ ] **Step 2:** `npx ng build` → succès.
- [ ] **Step 3:** Vérification visuelle (`npm start`, thèmes sombre et clair, 1440 px et 390 px) : chaque élément listé montre le flou de la scène derrière lui, et son texte reste lisible. Contraste mesuré avec DevTools (sélecteur de couleur → contraste) : texte principal ≥ 4,5:1 sur le verre dans les deux thèmes ; sinon, augmenter l'opacité de `--glass-bg` du thème concerné.
- [ ] **Step 4:** Commit `feat(ui): verre dépoli sur les éléments stratégiques`.

### Task 7: Composant Certifications (vitrine)

**Files:**
- Modify: `src/app/certifications-section/certifications-section.{ts,html,css}`, `src/app/i18n/content.ts`
- Test: `src/app/certifications-section/certifications-section.spec.ts` (créé)

**Interfaces:**
- Consumes : `PINNED_QUERY`, `STAGE_ACTIVE_EVENT`, `STAGE_GOTO_EVENT`, `mediaSignal`, `whenScene`, `.glass`.
- Produces (pour la Task 8) :
  - DOM : `<section id="certifications" class="certifications-section section">` contenant `.cert-stage` (zone épinglée) → `.cert-visual` (zone vide à gauche, `aria-hidden`), `.cert-panels` (un `<article class="cert-panel glass" data-index>` par certificat), `.cert-dots` (un bouton par certificat).
  - Classes d'état : `.is-pinned` sur `.cert-stage` quand `pinned()` ; `.is-shown` sur le panneau affiché. En mode épinglé, les panneaux non affichés ont `inert` et sont superposés (grille, `grid-area: 1/1`) ; en mode liste, tous sont visibles et empilés.
  - Chaque ligne animable du panneau porte `data-line` (badge, nom, organisme·date, chaque étape, méta, actions).
  - Composant : `active = signal(0)` (demandé), `shown = signal(0)` (affiché), `pinned = mediaSignal(PINNED_QUERY)`, `goTo(index: number): void`, `copy(id)` et `shortId(id)` conservés.
- Comportement :
  - `meta` : `{ logo, shape: ShapeSource, id, url, holder, isoDate }` (n8n : `{ svg: '/icons/n8n.svg' }` ; fcc : `{ svg: '/icons/freecodecamp.svg' }`). Tri par `isoDate` décroissant (inchangé).
  - `whenScene(s => s.setMorphShapes('cert', certs().map(c => c.shape)))` dans `ngAfterViewInit` ; désinscription dans `ngOnDestroy`.
  - Écoute `STAGE_ACTIVE_EVENT` sur la `<section>` → `active.set(detail)`.
  - `goTo(i)` : envoie `STAGE_GOTO_EVENT` (annulable) sur la `<section>` ; si l'événement n'a pas été annulé, fait `active.set(i)` puis `scrollIntoView({ block: 'center' })` sur le panneau `i` en mode liste.
  - Transition (dans un `effect`) quand `active() !== shown()` : tuer la timeline en cours ; si `pinned()` et pas d'animations réduites : sortie des `[data-line]` du panneau affiché (`autoAlpha 0, y −16, filter blur(6px)`, 0.35 s, stagger 0.03), puis `shown.set(active())`, puis entrée des `[data-line]` du nouveau panneau (de `y 20, blur(6px), autoAlpha 0`, 0.6 s, stagger 0.05, `expo.out`). Sinon `shown.set(active())` directement.
  - Panneau : badge « Vérifié » (icône `fa-solid fa-circle-check`), nom (`h3`), logo `.si` + organisme · `<time>`, frise des 3 `steps` (titre + détail), `dl` titulaire + ID (abrégé + bouton copier, `aria-live` conservé), bouton « Vérifier le certificat » (lien externe, comme aujourd'hui).
  - Pastilles : `<button>` avec `aria-label` « {goTo} {i+1} {of} {n} : {name} » et `aria-current="true"` sur l'actif ; compteur `0{shown+1} / 0{n}` `aria-hidden`. `.cert-panels` porte `aria-live="polite"` en mode épinglé.
  - `content.ts`, `certifications` : retirer `item`, `status`, `tests`, `testsPassed`, et `status` dans chaque item ; ajouter `verified: 'Vérifié'`, `goTo: 'Afficher le certificat'`, `of: 'sur'`, `stepsLabel: 'Parcours'`.
  - CSS : mode liste par défaut (colonne de panneaux de verre, `max-width: 640px`, centrés) ; `.is-pinned` → grille deux colonnes `1fr 1fr`, hauteur `calc(100vh - 88px)`, `.cert-visual` vide à gauche, panneau centré verticalement à droite, pastilles en bas à droite. Supprimer tout le CSS des anciennes mises en scène (workflow n8n, IDE fcc).

- [ ] **Step 1: Tests** (TestBed avec `CertificationsSection` ; l'app utilise zone.js, donc `fixture.detectChanges()` après chaque action)
```ts
it('un panneau par certificat, le plus récent en premier (freeCodeCamp puis n8n)', ...)
it('chaque panneau a un lien Vérifier vers l’URL du certificat, target _blank, rel noopener', ...)
it('autant de pastilles que de certificats, aria-current sur la première', ...)
it('STAGE_ACTIVE_EVENT(1) sur la section → active() === 1', ...)
it('goTo non intercepté → active() change ; intercepté (preventDefault) → active() inchangé', ...)
it('deux changements rapides (1 puis 0) → shown() finit à 0', fakeAsync(() => { ...; tick(2000); expect(shown()).toBe(0); }))
it('copy() met copiedId puis le remet à null après 2 s', fakeAsync(...))
```
- [ ] **Step 2:** `--include='src/app/certifications-section/**/*.spec.ts'` → FAIL.
- [ ] **Step 3:** Implémenter template, composant, CSS, textes.
- [ ] **Step 4:** → PASS ; `npx ng build` → succès.
- [ ] **Step 5:** Commit `feat(certifications): vitrine en verre avec pastilles et transitions`.

### Task 8: Chorégraphie des certifications

**Files:**
- Create: `src/app/scroll-world/cert-fx.ts`
- Modify: `src/app/scroll-world/scroll-fx.ts` (appel dans le callback de `mm.add`, après la piste des projets)

**Interfaces:**
- Consumes : DOM de la Task 7, `currentScene()` / `whenScene`, événements de la Task 1.
- Produces : `export function initCertFx(mode: { pinned: boolean; reduce: boolean }): () => void`.
- Comportement :
  - **Épinglé** (`desktop && !reduce`) : ajouter un `ScrollTrigger` sur `.cert-stage` avec `pin: true`, `start: 'top 88px'`, `end: '+=' + innerHeight · n` (fonction, `invalidateOnRefresh`), `scrub: 1`. `onUpdate` : `morph = progress · (n − 1)` → `scene.state.certMorph = morph` ; index arrondi → `STAGE_ACTIVE_EVENT` quand il change. Avec un seul certificat, pas d'épinglage.
  - Écouter `STAGE_GOTO_EVENT` : `preventDefault()`, puis `window.scrollTo({ top: st.start + (st.end − st.start) · i/(n−1), behavior: 'smooth' })`.
  - `.cert-panels` et `.cert-dots` n'ont pas `animate-on-scroll` (Task 7) ; seul `.cert-header` la garde.
  - **Liste** (mobile ou réduit) : `state.certX = 0`, `state.certY = 0.55` ; pour chaque panneau, un `ScrollTrigger` (`start: 'top 55%'`, `end: 'bottom 55%'`) dont `onToggle` (actif) envoie `STAGE_ACTIVE_EVENT` et anime `certMorph` vers `i` (`gsap.to`, 1.2 s, `power2.inOut`, `overwrite: true` ; durée 0 et `renderOnce()` si `reduce`).
  - Note : le callback `reduce` de `mm.add` retourne aujourd'hui tôt. Le modifier pour que, en `reduce`, seuls `initCertFx({ pinned: false, reduce: true })` et `initServicesFx(…)` (Task 10) soient appelés.
  - Nettoyage : tuer les triggers, retirer les écouteurs, remettre `certX = -0.5`, `certY = 0`.
  - `LANG_CHANGE_EVENT` → `ScrollTrigger.refresh()` (déjà fait par les grands titres de section : vérifier que ça couvre ce cas, sinon l'ajouter).

- [ ] **Step 1:** Implémenter.
- [ ] **Step 2:** `npx ng build` → succès ; specs `scroll-world` et `certifications` → PASS.
- [ ] **Step 3:** Vérification dans le navigateur, 1440 px, thème sombre : la section reste épinglée ; au scroll, le logo freeCodeCamp en particules éclate et se reforme en n8n à mi-course ; le panneau change de certificat avec la sortie/entrée ligne par ligne ; un clic sur une pastille fait défiler jusqu'au bon certificat ; la section Services suit sans chevauchement. À 390 px : liste de panneaux, le logo en haut change au passage de chaque panneau. Animations réduites activées (DevTools → Rendering → `prefers-reduced-motion`) : pas d'épinglage, logo net.
- [ ] **Step 4:** Commit `feat(certifications): épinglage et morphing au scroll`.

### Task 9: Composant Services (anneau)

**Files:**
- Modify: `src/app/messervices/messervices.{ts,html,css}`, `src/app/i18n/content.ts`
- Test: `src/app/messervices/messervices.spec.ts` (créé)

**Interfaces:**
- Consumes : événements, `mediaSignal`, `whenScene`, `.glass`, `.glass--flat`.
- Produces (pour la Task 10) :
  - DOM : `<section id="services">` → `.svc-top` (en-tête avec `animate-on-scroll`, compteur `0{active+1} / 08`, boutons ← →) ; `.svc-stage` (zone épinglée) → `.svc-ring` (liste `<ul>`) → `<li class="svc-card glass" data-index>` × 8. Chaque carte contient un `<button class="svc-card-hit">` (icône + titre, `aria-label` « {goTo} : {title} ») et un bloc `.svc-card-body` (description + technos).
  - Classes : `.is-pinned` sur `.svc-stage` en mode épinglé ; `.is-front` sur la carte active. En mode épinglé, le CSS place les cartes en `position: absolute` au centre de `.svc-ring` et les positionne avec `translate: var(--ring-x) var(--ring-y)`, `scale: var(--ring-scale)`, `opacity`, `z-index` écrits par la fx. `.svc-card-body` n'est visible que sur `.is-front`.
  - Composant : `active = signal(0)`, `pinned = mediaSignal(PINNED_QUERY)`, `goTo(i)`, `next()`, `prev()` (avec retour au début et à la fin), `onKey(e)` (← → ↑ ↓), `pad(n)`.
- Comportement :
  - `meta` : `{ icon, shape: ShapeSource, tags }` dans l'ordre : `monitor`, `phone`, `loop`, `servers`, `database`, `mockup`, `cloud`, `{ svg: '/icons/n8n.svg' }`. Supprimer `image`, l'avance automatique, la pause, la barre de progression et les signaux `hovered` / `focused` / `offscreen` / `userPaused`.
  - `whenScene(s => s.setMorphShapes('svc', shapes))`.
  - `STAGE_ACTIVE_EVENT` → `active.set(detail)`. `goTo(i)` fonctionne comme dans la Task 7 (sans transition de panneau) ; en mode liste, `scrollIntoView({ block: 'center' })` sur la carte.
  - Le focus clavier sur une carte de l'anneau appelle `goTo(i)`.
  - `content.ts`, `services` : retirer `pause` et `play` ; ajouter `goTo: 'Afficher le service'`.
  - CSS : liste par défaut (une colonne, cartes de verre complètes, icône, titre, description, technos) ; `.is-pinned` → `.svc-stage` de hauteur `calc(100vh - 88px)`, `.svc-ring` centré, carte de face 420 px de large. Les cartes avec `data-depth > 0.6` (attribut écrit par la fx) passent en `.glass--flat`. Supprimer le CSS de l'accordéon.

- [ ] **Step 1: Tests**
```ts
it('8 cartes avec les titres de content.ts, dans l’ordre', ...)
it('next() depuis 7 → 0 ; prev() depuis 0 → 7', ...)
it('ArrowRight → next, ArrowLeft → prev, autre touche ignorée (pas de preventDefault)', ...)
it('STAGE_ACTIVE_EVENT(3) → active() 3 et carte 3 .is-front', ...)
it('goTo intercepté → active() inchangé ; non intercepté → active() = i', ...)
it('plus de bouton pause ni de barre de progression', ...)
```
- [ ] **Step 2:** → FAIL. **Step 3:** Implémenter. **Step 4:** → PASS ; build OK.
- [ ] **Step 5:** Commit `feat(services): cartes de verre en anneau, liste sur mobile`.

### Task 10: Chorégraphie des services

**Files:**
- Create: `src/app/scroll-world/services-fx.ts`
- Modify: `src/app/scroll-world/scroll-fx.ts`

**Interfaces:**
- Consumes : DOM de la Task 9, `ringLayout`, scène, événements.
- Produces : `export function initServicesFx(mode: { pinned: boolean; reduce: boolean }): () => void`.
- Comportement :
  - **Épinglé** : `ScrollTrigger` sur `.svc-stage`, `pin: true`, `start: 'top 88px'`, `end: () => '+=' + innerHeight · 0.6 · 8`, `scrub: 1`, `snap: { snapTo: 1 / 7, duration: { min: 0.3, max: 0.6 }, ease: 'power1.inOut' }`. `onUpdate` : `rotation = progress · 7` ; pour chaque carte, `ringLayout(i, rotation, 8, rx, ry)` avec `rx = min(innerWidth · 0.36, 520)` et `ry = 140`, puis écrire `--ring-x`, `--ring-y`, `--ring-scale`, `opacity`, `z-index`, `data-depth` (arrondi à 0.01). `scene.state.svcMorph = rotation`. Index arrondi → `STAGE_ACTIVE_EVENT` quand il change. Appliquer une première fois la disposition à l'initialisation (avant tout scroll).
  - `STAGE_GOTO_EVENT` → `preventDefault()` et `scrollTo` vers `st.start + (st.end − st.start) · i/7`.
  - **Liste** : `svcX = 0`, `svcY = 0.55` ; triggers par carte comme dans la Task 8 (`svcMorph` vers `i`).
  - Nettoyage : retirer les propriétés inline et `data-depth` des cartes, tuer les triggers, remettre `svcX = 0`, `svcY = 0`.

- [ ] **Step 1:** Implémenter.
- [ ] **Step 2:** Build + tous les specs ajoutés → PASS.
- [ ] **Step 3:** Vérification dans le navigateur, 1440 px : l'anneau tourne au scroll, le scroll s'arrête toujours sur une carte de face, l'objet central passe d'écran à téléphone, puis boucle, serveurs, base de données, maquette, nuage et n8n ; seules les cartes avant sont floutées ; clavier : Tab parcourt les 8 cartes et chaque focus amène la carte de face ; les boutons ← → fonctionnent. Thème clair : les cartes restent lisibles. À 390 px : liste de cartes, objet en haut qui change.
- [ ] **Step 4:** Commit `feat(services): anneau 3D piloté par le scroll`.

### Task 11: Traductions et vérification finale

**Files:**
- Modify: `src/app/i18n/traductions.en.json` (généré)

- [ ] **Step 1:** `npm run traduire` ; relire les nouvelles entrées (`Vérifié`, `Afficher le certificat`, `sur`, `Parcours`, `Afficher le service`) dans `traductions.en.json` et corriger à la main si besoin (« Verified », « Show certificate », « of », « Path », « Show service »).
- [ ] **Step 2:** `npx ng build` → succès, aucun avertissement de budget.
- [ ] **Step 3:** Tous les nouveaux specs : `npx ng test --watch=false --browsers=ChromeHeadless --include='src/app/{scroll-world,certifications-section,messervices}/**/*.spec.ts'` → PASS.
- [ ] **Step 4:** Parcours manuel (vérifications de la Review Focus) :
  - Redimensionner la fenêtre de 1440 à 800 px puis revenir **pendant** que chaque section est épinglée : bascule propre vers la liste puis retour à l'épinglage, aucun panneau caché.
  - Passer en anglais pendant l'épinglage des certificats : textes traduits, pastilles toujours alignées sur le bon certificat.
  - Changer de thème pendant chaque section : les particules changent de couleur.
  - Désactiver WebGL (`chrome://flags` → WebGL, ou lancer Chrome avec `--disable-webgl`) : les deux sections sont complètes et utilisables.
  - Performance (DevTools → Performance, 1440 px) : scroll dans les deux sections, images > 50 fps.
- [ ] **Step 5:** Commit `chore(i18n): traductions des nouvelles sections`.
