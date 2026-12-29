// ============================================================
// morph-math.ts — Calculs purs du morphing de particules
//
// Sans Three.js : ce fichier peut être importé par la chorégraphie
// GSAP (bundle initial) sans y entraîner la librairie 3D, qui reste
// dans le chunk chargé à la demande.
// ============================================================

export const BURST_RADIUS = 2.5;

/** Accélération puis décélération (cubique) */
export function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Paliers : convertit une avancée linéaire (0 → n−1) pour que chaque
 * forme reste entière pendant une part `hold` de la transition au
 * début et à la fin (ex. 0.3 : 30 % net, 40 % d'éclatement, 30 % net).
 */
export function plateau(value: number, hold: number): number {
  const i = Math.floor(value);
  const t = value - i;
  return i + Math.min(Math.max((t - hold) / (1 - 2 * hold), 0), 1);
}

/**
 * Écrit dans `out` les positions pour la valeur `morph`
 * (bornée entre 0 et le nombre de formes − 1).
 */
export function morphInto(out: Float32Array, shapes: Float32Array[], burst: Float32Array, morph: number): void {
  const n = shapes.length;
  if (n === 0) return;
  const m = Math.min(Math.max(morph, 0), n - 1);
  const i = Math.min(Math.floor(m), n - 1);
  const t = m - i;
  if (t === 0 || i === n - 1) {
    out.set(shapes[i].subarray(0, out.length));
    return;
  }
  const from = shapes[i];
  const to = shapes[i + 1];
  const e = easeInOut(t);
  const push = Math.sin(Math.PI * t);
  for (let k = 0; k < out.length; k++) {
    out[k] = from[k] + (to[k] - from[k]) * e + burst[k] * push;
  }
}
