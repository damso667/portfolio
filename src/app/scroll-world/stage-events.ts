// ============================================================
// stage-events.ts — Ce que partagent les sections "mises en scène"
// (Certifications, Services) et leur chorégraphie GSAP
//
//  - PINNED_QUERY : écran large sans réduction des animations →
//    la section est épinglée ; sinon elle s'affiche en liste.
//  - STAGE_ACTIVE_EVENT : la chorégraphie annonce à la section
//    l'élément actif (detail = index).
//  - STAGE_GOTO_EVENT : la section demande d'aller à un élément
//    (detail = index). Annulable : la chorégraphie qui s'en charge
//    (en faisant défiler la page) appelle preventDefault().
// ============================================================

import { DestroyRef, InjectionToken, Signal, inject, signal } from '@angular/core';

export const PINNED_QUERY = '(min-width: 901px) and (prefers-reduced-motion: no-preference)';

export const STAGE_ACTIVE_EVENT = 'stage:active';
export const STAGE_GOTO_EVENT = 'stage:goto';

/** Envoie un événement de scène (index en detail) sur l'élément ; renvoie false s'il a été annulé */
export function dispatchStage(target: EventTarget, type: string, index: number): boolean {
  return target.dispatchEvent(new CustomEvent<number>(type, { detail: index, cancelable: true }));
}

/**
 * Signal qui suit une media query. À appeler dans un contexte
 * d'injection : l'écouteur est retiré à la destruction.
 * `mql` est injectable pour les tests.
 */
export function mediaSignal(query: string, mql: MediaQueryList = window.matchMedia(query)): Signal<boolean> {
  const value = signal(mql.matches);
  const onChange = (event: MediaQueryListEvent) => value.set(event.matches);
  mql.addEventListener('change', onChange);
  inject(DestroyRef).onDestroy(() => mql.removeEventListener('change', onChange));
  return value.asReadonly();
}

/** Mode épinglé (true) ou liste (false). Remplaçable dans les tests. */
export const STAGE_PINNED = new InjectionToken<Signal<boolean>>('STAGE_PINNED', {
  providedIn: 'root',
  factory: () => mediaSignal(PINNED_QUERY),
});
