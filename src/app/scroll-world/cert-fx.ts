// ============================================================
// cert-fx.ts — Chorégraphie de la section Certifications
//
//  - Épinglé (écran large) : la zone .cert-stage reste à l'écran
//    pendant 100vh par certificat. Le scroll choisit le certificat
//    actif et l'annonce au composant ; le logo 3D éclate et se
//    reforme en même temps que le panneau change. Où que le
//    défilement s'arrête, le logo est entier et c'est le bon.
//  - Liste (mobile, animations réduites) : chaque certificat garde
//    son propre logo 3D, fixé au-dessus de son panneau.
// Les logos sont accrochés à leur emplacement (.cert-visual,
// .cert-slot) et relus à chaque image : voir stage-layout.ts.
// Renvoie la fonction de nettoyage.
// ============================================================

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { bindStage } from './scene-bridge';
import { placeIn } from './stage-layout';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, dispatchStage } from './stage-events';

gsap.registerPlugin(ScrollTrigger);

/** Part de l'emplacement occupée par le logo */
const PINNED_FILL = { w: 0.72, h: 0.6 };
const LIST_FILL = { w: 0.6, h: 0.76 };
/** Durée de la transformation d'un logo : celle du changement de panneau */
const MORPH_DURATION = 1;

export function initCertFx(mode: { pinned: boolean; reduce: boolean }): () => void {
  const section = document.querySelector<HTMLElement>('#certifications');
  const stage = section?.querySelector<HTMLElement>('.cert-stage');
  const visual = stage?.querySelector<HTMLElement>('.cert-visual');
  if (!section || !stage || !visual) return () => {};

  const panels = gsap.utils.toArray<HTMLElement>('.cert-panel', stage);
  const n = panels.length;
  const cleanups: (() => void)[] = [];

  let active = -1;
  const announce = (index: number) => {
    if (index === active) return;
    active = index;
    dispatchStage(section, STAGE_ACTIVE_EVENT, index);
  };

  if (mode.pinned && n > 1) {
    // Valeur lissée par le scrub
    const proxy = { morph: 0 };
    // Forme affichée : rejoint le certificat actif
    const logo = { morph: 0 };
    const tween = gsap.to(proxy, {
      morph: n - 1,
      ease: 'none',
      scrollTrigger: {
        trigger: stage,
        start: 'top 88px',
        end: () => `+=${window.innerHeight * n}`,
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
      },
      onUpdate: () => {
        const index = Math.round(proxy.morph);
        if (index === active) return;
        announce(index);
        gsap.to(logo, { morph: index, duration: MORPH_DURATION, ease: 'none', overwrite: true });
      },
    });
    cleanups.push(() => tween.scrollTrigger?.kill());
    cleanups.push(() => tween.kill());

    cleanups.push(() => gsap.killTweensOf(logo));
    cleanups.push(
      bindStage('cert', (view) => [placeIn(visual.getBoundingClientRect(), view, logo.morph, PINNED_FILL)]),
    );

    // Pastilles : on fait défiler jusqu'au point du certificat demandé
    const onGoto = (event: Event) => {
      const st = tween.scrollTrigger;
      if (!st) return;
      event.preventDefault();
      const index = (event as CustomEvent<number>).detail;
      window.scrollTo({ top: st.start + ((st.end - st.start) * index) / (n - 1), behavior: 'smooth' });
    };
    section.addEventListener(STAGE_GOTO_EVENT, onGoto);
    cleanups.push(() => section.removeEventListener(STAGE_GOTO_EVENT, onGoto));
  } else {
    // Un logo par certificat, chacun au-dessus de son panneau
    // (un seul certificat sur grand écran : son logo est dans .cert-visual)
    const slots = mode.pinned ? [visual] : gsap.utils.toArray<HTMLElement>('.cert-slot', stage);
    const fill = mode.pinned ? PINNED_FILL : LIST_FILL;
    cleanups.push(
      bindStage('cert', (view) => slots.map((slot, i) => placeIn(slot.getBoundingClientRect(), view, i, fill))),
    );

    // Le panneau au centre de l'écran devient le certificat actif
    panels.forEach((panel, index) => {
      const st = ScrollTrigger.create({
        trigger: panel,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && announce(index),
      });
      cleanups.push(() => st.kill());
    });
  }

  // Le composant change sa mise en page (épinglé / liste) au même
  // moment : on recalcule une fois qu'il a été rendu
  const raf = requestAnimationFrame(() => ScrollTrigger.refresh());
  cleanups.push(() => cancelAnimationFrame(raf));

  return () => cleanups.forEach((fn) => fn());
}
