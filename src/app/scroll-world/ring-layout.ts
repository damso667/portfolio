// ============================================================
// ring-layout.ts — Position d'une carte dans l'anneau des services
//
// Les cartes sont réparties sur un cercle vu en légère plongée.
// `rotation` (flottant) indique la carte de face : 0 = première,
// 2.5 = entre la troisième et la quatrième… La carte de face est
// au centre, en grand ; celles de derrière remontent, rétrécissent
// et s'estompent. Calcul en 2D (translate / scale) : pas de
// preserve-3d, pour que le verre dépoli (backdrop-filter) marche.
// ============================================================

export interface RingSlot {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  zIndex: number;
  /** 0 = de face, 1 = tout au fond */
  depth: number;
}

export function ringLayout(index: number, rotation: number, count: number, rx: number, ry: number): RingSlot {
  // Écart ramené dans (−count/2, count/2] : la dernière carte est voisine de la première
  let delta = (index - rotation) % count;
  if (delta > count / 2) delta -= count;
  if (delta <= -count / 2) delta += count;

  const theta = (delta * 2 * Math.PI) / count;
  const cos = Math.cos(theta);
  const depth = (1 - cos) / 2;

  return {
    x: Math.sin(theta) * rx,
    y: -ry * depth,
    scale: 0.6 + 0.4 * (1 - depth),
    opacity: 1 - 0.65 * depth,
    zIndex: Math.round(100 * (1 - depth)),
    depth,
  };
}
