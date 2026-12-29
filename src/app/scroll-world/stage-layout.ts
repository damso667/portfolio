// ============================================================
// stage-layout.ts — Où dessiner les objets 3D, à partir de la page
//
// Les logos en particules (Certifications, Services) sont accrochés
// à un emplacement réel de la page (.cert-visual, .cert-slot,
// .svc-slot). Leur place est relue à chaque image : elle ne dépend
// que de ce qui est à l'écran, jamais du sens du défilement ni d'un
// événement "entrée / sortie de section" qui pourrait être manqué.
//
// Calculs purs, sans Three.js ni DOM (voir stage-layout.spec.ts).
// ============================================================

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Un objet 3D à l'écran. x, y : −1…1 (y vers le haut) ; size, maxWidth : fractions de la hauteur du canvas */
export interface StageItem {
  x: number;
  y: number;
  /** Hauteur souhaitée */
  size: number;
  /** Largeur à ne pas dépasser (voir fitSize) */
  maxWidth: number;
  /** Forme affichée (0 = première ; 1.5 = entre la deuxième et la troisième) */
  morph: number;
}

/** Part de l'emplacement que l'objet peut occuper */
export interface Fill {
  w: number;
  h: number;
}

/**
 * Centre un objet dans son emplacement, aussi grand que `fill` le permet.
 * `centerX` (pixels) remplace le centre horizontal de l'emplacement.
 */
export function placeIn(slot: Box, view: Box, morph: number, fill: Fill, centerX = slot.left + slot.width / 2): StageItem {
  const centerY = slot.top + slot.height / 2;
  return {
    x: (2 * (centerX - view.left)) / view.width - 1,
    y: 1 - (2 * (centerY - view.top)) / view.height,
    size: (slot.height * fill.h) / view.height,
    maxWidth: (slot.width * fill.w) / view.height,
    morph,
  };
}

/**
 * Hauteur réelle d'un objet : réduite si la forme affichée est trop large
 * pour son emplacement. `aspects` : largeur / hauteur de référence de
 * chaque forme (un nuage est bien plus large qu'un téléphone).
 */
export function fitSize(item: StageItem, aspects: readonly number[]): number {
  const m = Math.min(Math.max(item.morph, 0), aspects.length - 1);
  const i = Math.floor(m);
  const from = aspects[i];
  const aspect = from + ((aspects[i + 1] ?? from) - from) * (m - i);
  return aspect > 0 ? Math.min(item.size, item.maxWidth / aspect) : item.size;
}

/** Hauteurs (|y|) entre lesquelles un objet grandit en entrant dans l'écran */
const EDGE_FULL = 0.72;
const EDGE_GONE = 1.2;

/** Échelle selon la hauteur à l'écran : 1 au milieu, 0 hors de l'écran (identique en montant et en descendant) */
export function edgeReveal(y: number): number {
  const t = Math.min(Math.max((EDGE_GONE - Math.abs(y)) / (EDGE_GONE - EDGE_FULL), 0), 1);
  return t * t * (3 - 2 * t);
}

/** Section en cours : la dernière dont le haut a passé la ligne `line` (0 si aucune) */
export function chapterAt(tops: readonly number[], line: number): number {
  let index = 0;
  tops.forEach((top, i) => {
    if (top <= line) index = i;
  });
  return index;
}
