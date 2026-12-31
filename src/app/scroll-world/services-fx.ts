// ============================================================
// services-fx.ts — Chorégraphie de la section Services
//
//  - Épinglé (écran large) : la zone .svc-stage reste à l'écran ;
//    le scroll fait tourner l'anneau de cartes (ring-layout.ts) et
//    s'arrête toujours sur une carte de face (snap). Le logo 3D
//    au-dessus prend la forme du service de face.
//  - Mobile : la zone s'épingle aussi, le scroll fait glisser les
//    cartes ; le logo reste au-dessus de sa carte et la suit.
//  - Animations réduites : carrousel au doigt, le logo se place
//    au-dessus de la carte active.
// Le logo est accroché à son emplacement (.svc-slot) et relu à
// chaque image : voir stage-layout.ts.
// Renvoie la fonction de nettoyage.
// ============================================================

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { easeInOut, plateau } from './morph-math';
import { ringLayout } from './ring-layout';
import { bindStage, currentScene } from './scene-bridge';
import { Box, placeIn } from './stage-layout';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, dispatchStage } from './stage-events';

gsap.registerPlugin(ScrollTrigger);

/** Part de l'emplacement occupée par le logo */
const PINNED_FILL = { w: 0.6, h: 0.8 };
/** Au-dessus d'une seule carte : w est la part de la largeur de cette carte */
const LIST_FILL = { w: 0.94, h: 0.86 };

const centerX = (el: Element): number => {
  const rect = el.getBoundingClientRect();
  return rect.left + rect.width / 2;
};

/** Espace libre au-dessus d'une carte : hauteur de l'emplacement, largeur de la carte */
const above = (slot: HTMLElement, card: HTMLElement): Box => {
  const { left, top, height } = slot.getBoundingClientRect();
  return { left, top, height, width: card.offsetWidth };
};

/** Mobile : haut de la zone épinglée, sous le header */
const SCRUB_TOP = 64;
/** Mobile : hauteur du logo, au moins 72px (petits téléphones) et au plus 28 % de l'écran */
const SLOT_MIN = 72;
const SLOT_MAX = 0.28;

/** Au-delà de cette profondeur, la carte n'a plus de flou (performances) */
const FLAT_DEPTH = 0.6;
const RING_PROPS = ['--ring-x', '--ring-y', '--ring-scale', 'opacity', 'z-index'];

export function initServicesFx(mode: { pinned: boolean; reduce: boolean }): () => void {
  const section = document.querySelector<HTMLElement>('#services');
  const stage = section?.querySelector<HTMLElement>('.svc-stage');
  const ring = stage?.querySelector<HTMLElement>('.svc-ring');
  const slot = stage?.querySelector<HTMLElement>('.svc-slot');
  if (!section || !stage || !ring || !slot) return () => {};

  const cards = gsap.utils.toArray<HTMLElement>('.svc-card', ring);
  const n = cards.length;
  const cleanups: (() => void)[] = [];

  let active = -1;
  const announce = (index: number) => {
    if (index === active) return;
    active = index;
    dispatchStage(section, STAGE_ACTIVE_EVENT, index);
  };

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
        announce(Math.round(proxy.rotation));
      },
    });
    cleanups.push(() => tween.scrollTrigger?.kill());
    cleanups.push(() => tween.kill());

    // Paliers : la forme reste nette autour de chaque carte de face
    cleanups.push(
      bindStage('svc', (view) => [
        placeIn(slot.getBoundingClientRect(), view, plateau(proxy.rotation, 0.25), PINNED_FILL),
      ]),
    );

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

    // Place du logo : ce qui reste entre le header et le dock du bas,
    // une fois posées la carte et les commandes. Mesurée (la hauteur des
    // cartes dépend de la largeur, de la langue et de la hauteur de
    // l'écran), puis écrite en px juste avant chaque recalcul : l'épinglage
    // fige la hauteur de la zone, et le logo ne doit pas être écrasé.
    const controls = stage.querySelector<HTMLElement>('.svc-controls');
    const outer = (el: HTMLElement | null) => {
      if (!el) return 0;
      const css = getComputedStyle(el);
      return el.offsetHeight + parseFloat(css.marginTop) + parseFloat(css.marginBottom);
    };
    const fitSlot = () => {
      const height = window.innerHeight;
      // Dock en bas d'écran (mobile) : on s'arrête 10px au-dessus.
      // offsetTop (élément fixe) ignore le transform de son animation
      // d'entrée, qui le montre plus bas qu'il ne sera.
      const dockTop = document.querySelector<HTMLElement>('.hud-dock')?.offsetTop ?? 0;
      const bottom = dockTop > height / 2 ? dockTop - 10 : height - 16;
      const free = bottom - SCRUB_TOP - outer(ring) - outer(controls);
      const size = Math.min(Math.max(free, SLOT_MIN), height * SLOT_MAX);
      stage.style.setProperty('--svc-slot', `${Math.round(size)}px`);
    };
    ScrollTrigger.addEventListener('refreshInit', fitSlot);
    fitSlot();
    cleanups.push(() => {
      ScrollTrigger.removeEventListener('refreshInit', fitSlot);
      stage.style.removeProperty('--svc-slot');
    });

    // Les cartes changent de hauteur sans que ScrollTrigger le sache
    // (téléphone qui passe sous 700px de haut, polices…) : on recalcule
    let lastRing = ring.offsetHeight;
    let refreshTimer = 0;
    const watch = new ResizeObserver(() => {
      if (ring.offsetHeight === lastRing) return;
      lastRing = ring.offsetHeight;
      clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    });
    watch.observe(ring);
    cleanups.push(() => {
      watch.disconnect();
      clearTimeout(refreshTimer);
    });

    // Décalage qui amène la carte i au centre de l'écran
    const centerOf = (i: number) => {
      const card = cards[i];
      return card.offsetLeft + card.offsetWidth / 2 - ring.clientWidth / 2;
    };

    const steps = n - 1;
    const proxy = { p: 0 };
    /** Carte de gauche du couple affiché (la suivante est à i + 1) */
    const leftIndex = () => Math.min(Math.floor(proxy.p), steps - 1);
    const render = () => {
      // Interpolation entre deux cartes voisines (les cartes ont la même largeur)
      const i = leftIndex();
      const t = proxy.p - i;
      gsap.set(ring, { x: -(centerOf(i) + (centerOf(i + 1) - centerOf(i)) * t) });
      announce(Math.round(proxy.p));
    };

    // Le logo suit sa carte ; en éclatant, il rejoint la carte suivante
    cleanups.push(
      bindStage('svc', (view) => {
        const i = leftIndex();
        const morph = plateau(proxy.p, 0.25);
        const from = centerX(cards[i]);
        const x = from + (centerX(cards[i + 1]) - from) * easeInOut(morph - i);
        return [placeIn(above(slot, cards[i]), view, morph, LIST_FILL, x)];
      }),
    );

    const tween = gsap.to(proxy, {
      p: steps,
      ease: 'none',
      scrollTrigger: {
        trigger: stage,
        // Centré dans l'écran, sous le header et au-dessus du dock du bas
        start: () => `top ${Math.max(SCRUB_TOP, (window.innerHeight - stage.offsetHeight - 24) / 2)}px`,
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
    // Liste (animations réduites) : le logo se place au-dessus de la carte active
    cleanups.push(
      bindStage('svc', (view) => {
        const index = Math.max(active, 0);
        return [placeIn(above(slot, cards[index]), view, index, LIST_FILL, centerX(cards[index]))];
      }),
    );

    // Sans boucle d'animation, la scène est redessinée à la demande
    const choose = (index: number) => {
      announce(index);
      currentScene()?.renderOnce();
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
      frame = requestAnimationFrame(() => {
        pick();
        currentScene()?.renderOnce();
      });
    };
    ring.addEventListener('scroll', onScroll, { passive: true });
    cleanups.push(() => {
      ring.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    });
    choose(0);
  }

  // Le composant change sa mise en page (épinglé / liste) au même
  // moment : on recalcule une fois qu'il a été rendu
  const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  cleanups.push(() => cancelAnimationFrame(raf));

  return () => cleanups.forEach((fn) => fn());
}
