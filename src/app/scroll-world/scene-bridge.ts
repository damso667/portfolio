// ============================================================
// scene-bridge.ts — Partage de la scène 3D
//
// La scène Three.js est chargée à la demande par ScrollWorld (et
// peut ne jamais exister : WebGL absent). Les sections et la
// chorégraphie GSAP passent par ce module pour l'utiliser dès
// qu'elle est prête, sans dépendre de l'ordre de chargement.
// Import "type" uniquement : Three.js reste hors du bundle initial.
// ============================================================

import type { ScrollScene, StageId, StagePlacer } from './scroll-scene';

let scene: ScrollScene | null = null;
const waiting = new Set<(scene: ScrollScene) => void>();

/** Appelé par ScrollWorld quand la scène est créée (null à la destruction) */
export function provideScene(next: ScrollScene | null): void {
  scene = next;
  if (!next) return;
  waiting.forEach((cb) => cb(next));
}

/**
 * Rappelle `cb` avec la scène dès qu'elle existe (tout de suite si
 * elle est déjà là, et à nouveau si elle est recréée).
 * Renvoie la fonction de désinscription.
 */
export function whenScene(cb: (scene: ScrollScene) => void): () => void {
  waiting.add(cb);
  if (scene) cb(scene);
  return () => waiting.delete(cb);
}

export function currentScene(): ScrollScene | null {
  return scene;
}

/**
 * Accroche les logos en particules d'une section à la page, dès que
 * la scène existe (et à nouveau si elle est recréée).
 * Renvoie la fonction qui les retire.
 */
export function bindStage(id: StageId, place: StagePlacer): () => void {
  const off = whenScene((ready) => ready.setStage(id, place));
  return () => {
    off();
    scene?.setStage(id, null);
  };
}
