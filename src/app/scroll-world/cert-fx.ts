// ============================================================
// cert-fx.ts — Chorégraphie de la section Certifications
//
//  - Épinglé (écran large) : la zone .cert-stage reste à l'écran
//    pendant 100vh par certificat. Le scroll fait passer le logo
//    3D d'un certificat à l'autre (state.certMorph : il éclate
//    puis se reforme) et annonce le certificat actif au composant.
//  - Liste (mobile, animations réduites) : le logo 3D se place
//    en haut de l'écran et prend la forme du certificat dont le
//    panneau passe au centre.
// Renvoie la fonction de nettoyage.
// ============================================================

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { plateau } from './morph-math';
import { currentScene, whenScene } from './scene-bridge';
import type { ScrollScene } from './scroll-scene';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, dispatchStage } from './stage-events';

gsap.registerPlugin(ScrollTrigger);

/** Placement par défaut du logo 3D (mode épinglé), restauré au nettoyage */
const PINNED_PLACE = { certX: -0.5, certY: 0, certSize: 0.45 };
const LIST_PLACE = { certX: 0, certY: 0.55, certSize: 0.24 };

export function initCertFx(mode: { pinned: boolean; reduce: boolean }): () => void {
  const section = document.querySelector<HTMLElement>('#certifications');
  const stage = section?.querySelector<HTMLElement>('.cert-stage');
  if (!section || !stage) return () => {};

  const panels = gsap.utils.toArray<HTMLElement>('.cert-panel', stage);
  const n = panels.length;
  const cleanups: (() => void)[] = [];

  let active = -1;
  const announce = (index: number) => {
    if (index === active) return;
    active = index;
    dispatchStage(section, STAGE_ACTIVE_EVENT, index);
  };

  const place = mode.pinned ? PINNED_PLACE : LIST_PLACE;
  cleanups.push(whenScene((scene) => Object.assign(scene.state, place)));
  cleanups.push(() => {
    const scene = currentScene();
    if (scene) Object.assign(scene.state, PINNED_PLACE);
  });

  if (mode.pinned && n > 1) {
    // Valeur lissée par le scrub, recopiée dans la scène à chaque mise à jour
    const proxy = { morph: 0 };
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
        const scene = currentScene();
        // Paliers : chaque logo reste net 30 % du trajet avant d'éclater
        if (scene) scene.state.certMorph = plateau(proxy.morph, 0.3);
        announce(Math.round(proxy.morph));
      },
    });
    cleanups.push(() => tween.scrollTrigger?.kill());
    cleanups.push(() => tween.kill());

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
    // Liste : le panneau au centre de l'écran choisit la forme du logo.
    // Le logo se place dans l'espace libre au-dessus de ce panneau
    // (.cert-slot) et glisse vers le suivant pendant qu'il se transforme.
    const slots = gsap.utils.toArray<HTMLElement>('.cert-slot', stage);
    const slotY = (index: number) => {
      const rect = slots[index]?.getBoundingClientRect();
      if (!rect) return LIST_PLACE.certY;
      return 1 - (2 * (rect.top + rect.height / 2)) / window.innerHeight;
    };
    const follow = () => {
      const scene = currentScene();
      if (!scene || !slots.length) return;
      const m = scene.state.certMorph;
      const i = Math.min(Math.floor(m), slots.length - 1);
      const t = m - i;
      scene.state.certY = t > 0 && slots[i + 1] ? slotY(i) + (slotY(i + 1) - slotY(i)) * t : slotY(i);
      if (mode.reduce) scene.renderOnce();
    };

    const morphTo = (scene: ScrollScene, index: number) => {
      gsap.to(scene.state, {
        certMorph: index,
        duration: mode.reduce ? 0 : 1.2,
        ease: 'power2.inOut',
        overwrite: 'auto',
        onUpdate: follow,
      });
    };
    panels.forEach((panel, index) => {
      const st = ScrollTrigger.create({
        trigger: panel,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          if (!self.isActive) return;
          announce(index);
          const scene = currentScene();
          if (scene) morphTo(scene, index);
        },
      });
      cleanups.push(() => st.kill());
    });

    // Suit le défilement tant que la section est à l'écran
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
