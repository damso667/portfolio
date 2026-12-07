// ============================================================
// services-fx.ts — Chorégraphie de la section Services
//
//  - Épinglé (écran large) : la zone .svc-stage reste à l'écran ;
//    le scroll fait tourner l'anneau de cartes (ring-layout.ts) et
//    s'arrête toujours sur une carte de face (snap). L'objet 3D
//    au-dessus prend la forme du service de face (state.svcMorph).
//  - Liste (mobile, animations réduites) : l'objet 3D se place dans
//    la zone libre (.svc-slot) et prend la forme de la carte au
//    centre du carrousel.
// Renvoie la fonction de nettoyage.
// ============================================================

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { plateau } from './morph-math';
import { ringLayout } from './ring-layout';
import { currentScene, whenScene } from './scene-bridge';
import type { ScrollScene } from './scroll-scene';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, dispatchStage } from './stage-events';

gsap.registerPlugin(ScrollTrigger);

/** Placement par défaut de l'objet 3D, restauré au nettoyage */
const DEFAULT_PLACE = { svcX: 0, svcY: 0, svcSize: 0.38 };
/** Épinglé : dans le tiers haut, au-dessus de l'anneau */
const PINNED_PLACE = { svcX: 0, svcY: 0.42, svcSize: 0.3 };
const LIST_SIZE = 0.24;

/** Au-delà de cette profondeur, la carte n'a plus de flou (performances) */
const FLAT_DEPTH = 0.6;
const RING_PROPS = ['--ring-x', '--ring-y', '--ring-scale', 'opacity', 'z-index'];

export function initServicesFx(mode: { pinned: boolean; reduce: boolean }): () => void {
  const section = document.querySelector<HTMLElement>('#services');
  const stage = section?.querySelector<HTMLElement>('.svc-stage');
  const ring = stage?.querySelector<HTMLElement>('.svc-ring');
  if (!section || !stage || !ring) return () => {};

  const cards = gsap.utils.toArray<HTMLElement>('.svc-card', ring);
  const n = cards.length;
  const cleanups: (() => void)[] = [];

  let active = -1;
  const announce = (index: number) => {
    if (index === active) return;
    active = index;
    dispatchStage(section, STAGE_ACTIVE_EVENT, index);
  };

  const place = mode.pinned ? PINNED_PLACE : { ...DEFAULT_PLACE, svcSize: LIST_SIZE };
  cleanups.push(whenScene((scene) => Object.assign(scene.state, place)));
  cleanups.push(() => {
    const scene = currentScene();
    if (scene) Object.assign(scene.state, DEFAULT_PLACE);
  });

  if (mode.pinned && n > 1) {
    // Place chaque carte sur l'anneau pour une rotation donnée
    const layout = (rotation: number) => {
      const rx = Math.min(window.innerWidth * 0.36, 520);
      cards.forEach((card, i) => {
        const slot = ringLayout(i, rotation, n, rx, 140);
        const style = card.style;
        style.setProperty('--ring-x', `${slot.x.toFixed(1)}px`);
        style.setProperty('--ring-y', `${slot.y.toFixed(1)}px`);
        style.setProperty('--ring-scale', slot.scale.toFixed(3));
        style.opacity = slot.opacity.toFixed(3);
        style.zIndex = String(slot.zIndex);
        card.dataset['depth'] = slot.depth.toFixed(2);
        // Cartes du fond : sans flou (performances) et sans titre (lisibilité)
        card.classList.toggle('glass--flat', slot.depth > FLAT_DEPTH);
        card.classList.toggle('is-far', slot.depth > FLAT_DEPTH);
      });
    };
    cleanups.push(() =>
      cards.forEach((card) => {
        RING_PROPS.forEach((prop) => card.style.removeProperty(prop));
        delete card.dataset['depth'];
        card.classList.remove('glass--flat', 'is-far');
      }),
    );

    // Valeur lissée par le scrub ; une carte par 60 % de hauteur d'écran
    const proxy = { rotation: 0 };
    const steps = n - 1;
    const tween = gsap.to(proxy, {
      rotation: steps,
      ease: 'none',
      scrollTrigger: {
        trigger: stage,
        start: 'top 88px',
        end: () => `+=${window.innerHeight * 0.6 * n}`,
        pin: true,
        scrub: 1,
        // Sans inertie : l'aimant vise la carte la plus proche, sans
        // prolonger l'élan (sinon un défilement doux vers une carte
        // demandée la dépasse de plusieurs crans)
        snap: { snapTo: 1 / steps, duration: { min: 0.3, max: 0.6 }, ease: 'power1.inOut', inertia: false },
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        layout(proxy.rotation);
        const scene = currentScene();
        // Paliers : la forme reste nette autour de chaque carte de face
        if (scene) scene.state.svcMorph = plateau(proxy.rotation, 0.25);
        announce(Math.round(proxy.rotation));
      },
    });
    cleanups.push(() => tween.scrollTrigger?.kill());
    cleanups.push(() => tween.kill());

    // Avant tout scroll : l'anneau est déjà en place
    layout(0);
    announce(0);

    // Flèches, clic, clavier : on fait défiler jusqu'au point de la carte
    const onGoto = (event: Event) => {
      const st = tween.scrollTrigger;
      if (!st) return;
      event.preventDefault();
      const index = (event as CustomEvent<number>).detail;
      window.scrollTo({ top: st.start + ((st.end - st.start) * index) / steps, behavior: 'smooth' });
    };
    section.addEventListener(STAGE_GOTO_EVENT, onGoto);
    cleanups.push(() => section.removeEventListener(STAGE_GOTO_EVENT, onGoto));
  } else if (!mode.reduce && n > 1) {
    // ── Mobile : la section s'épingle et le scroll fait défiler
    //    les cartes, comme la piste des projets ──
    stage.classList.add('is-scrub');
    cleanups.push(() => {
      stage.classList.remove('is-scrub');
      gsap.set(ring, { clearProps: 'x' });
    });

    const slot = stage.querySelector<HTMLElement>('.svc-slot');
    const follow = () => {
      const scene = currentScene();
      const rect = slot?.getBoundingClientRect();
      if (scene && rect && rect.height > 0) {
        scene.state.svcY = 1 - (2 * (rect.top + rect.height / 2)) / window.innerHeight;
      }
    };

    // Décalage qui amène la carte i au centre de l'écran
    const centerOf = (i: number) => {
      const card = cards[i];
      return card.offsetLeft + card.offsetWidth / 2 - ring.clientWidth / 2;
    };

    const steps = n - 1;
    const proxy = { p: 0 };
    const render = () => {
      // Interpolation entre deux cartes voisines (les cartes ont la même largeur)
      const i = Math.min(Math.floor(proxy.p), steps - 1);
      const t = proxy.p - i;
      gsap.set(ring, { x: -(centerOf(i) + (centerOf(i + 1) - centerOf(i)) * t) });
      const scene = currentScene();
      if (scene) scene.state.svcMorph = plateau(proxy.p, 0.25);
      announce(Math.round(proxy.p));
      follow();
    };

    const tween = gsap.to(proxy, {
      p: steps,
      ease: 'none',
      scrollTrigger: {
        trigger: stage,
        // Centré dans l'écran, sous le header et au-dessus du dock du bas
        start: () => `top ${Math.max(64, (window.innerHeight - stage.offsetHeight - 24) / 2)}px`,
        // Une carte par moitié de hauteur d'écran
        end: () => `+=${window.innerHeight * 0.5 * steps}`,
        pin: true,
        scrub: 0.6,
        snap: { snapTo: 1 / steps, duration: { min: 0.25, max: 0.5 }, ease: 'power1.inOut', inertia: false },
        invalidateOnRefresh: true,
        onRefresh: render,
      },
      onUpdate: render,
    });
    cleanups.push(() => tween.scrollTrigger?.kill());
    cleanups.push(() => tween.kill());
    render();

    // Flèches, clic sur une carte : on fait défiler jusqu'à sa position
    const onGoto = (event: Event) => {
      const st = tween.scrollTrigger;
      if (!st) return;
      event.preventDefault();
      const index = (event as CustomEvent<number>).detail;
      window.scrollTo({ top: st.start + ((st.end - st.start) * index) / steps, behavior: 'smooth' });
    };
    section.addEventListener(STAGE_GOTO_EVENT, onGoto);
    cleanups.push(() => section.removeEventListener(STAGE_GOTO_EVENT, onGoto));
  } else {
    // Liste (animations réduites) : l'objet suit la zone libre au-dessus du carrousel
    const slot = stage.querySelector<HTMLElement>('.svc-slot');
    const follow = () => {
      const scene = currentScene();
      if (!scene) return;
      const rect = slot?.getBoundingClientRect();
      if (rect && rect.height > 0) {
        scene.state.svcY = 1 - (2 * (rect.top + rect.height / 2)) / window.innerHeight;
      }
      if (mode.reduce) scene.renderOnce();
    };

    const morphTo = (scene: ScrollScene, index: number) => {
      gsap.to(scene.state, {
        svcMorph: index,
        duration: mode.reduce ? 0 : 1.2,
        ease: 'power2.inOut',
        overwrite: 'auto',
        onUpdate: follow,
        onComplete: follow,
      });
    };

    const choose = (index: number) => {
      announce(index);
      const scene = currentScene();
      if (scene) morphTo(scene, index);
    };

    // Flèches et clic : le composant choisit la carte (pas de preventDefault)
    const onGoto = (event: Event) => choose((event as CustomEvent<number>).detail);
    section.addEventListener(STAGE_GOTO_EVENT, onGoto);
    cleanups.push(() => section.removeEventListener(STAGE_GOTO_EVENT, onGoto));

    // Glissement du carrousel : tant que la carte de face reste entière
    // à l'écran, elle le reste (plusieurs cartes tiennent sur un grand
    // écran) ; sinon, la plus proche du centre la remplace
    const pick = () => {
      const box = ring.getBoundingClientRect();
      const current = cards[active]?.getBoundingClientRect();
      if (current && current.left >= box.left - 1 && current.right <= box.right + 1) return;
      const center = box.left + box.width / 2;
      let best = 0;
      let bestDist = Infinity;
      cards.forEach((card, i) => {
        const r = card.getBoundingClientRect();
        const dist = Math.abs(r.left + r.width / 2 - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = i;
        }
      });
      if (best !== active) choose(best);
    };
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(pick);
    };
    ring.addEventListener('scroll', onScroll, { passive: true });
    cleanups.push(() => {
      ring.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    });
    choose(0);

    // Suit le défilement de la page tant que la section est à l'écran
    const tracker = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: follow,
      onToggle: follow,
    });
    cleanups.push(() => tracker.kill());
  }

  // Le composant change sa mise en page (épinglé / liste) au même
  // moment : on recalcule une fois qu'il a été rendu
  const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  cleanups.push(() => cancelAnimationFrame(raf));

  return () => cleanups.forEach((fn) => fn());
}
