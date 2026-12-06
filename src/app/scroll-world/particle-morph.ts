// ============================================================
// particle-morph.ts — Nuage de particules qui passe d'une forme
// à l'autre en "éclatant"
//
// `morph` (flottant) désigne la forme : 0 = première, 1 = deuxième…
// Entre deux formes, chaque particule glisse de sa position de
// départ à sa position d'arrivée, poussée vers l'extérieur par un
// vecteur aléatoire fixe (au maximum à mi-chemin) : la forme
// éclate puis se reforme.
//
// Le matériau est fourni par la scène (couleur du thème partagée)
// et n'est pas détruit ici.
// ============================================================

import { BufferAttribute, BufferGeometry, Points, PointsMaterial } from 'three';

export const BURST_RADIUS = 2.5;

/** Accélération puis décélération (cubique) */
function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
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

export class ParticleMorph {
  readonly object: Points;
  /** Forme visée (pilotée de l'extérieur) */
  morph = 0;

  private shapes: Float32Array[] = [];
  private positions: Float32Array;
  private burst: Float32Array;
  private geometry = new BufferGeometry();
  private lastMorph = Number.NaN;

  constructor(count: number, material: PointsMaterial, random: () => number = Math.random) {
    this.positions = new Float32Array(count * 3);
    this.burst = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Direction uniforme sur la sphère, longueur ≤ BURST_RADIUS
      const u = random() * 2 - 1;
      const a = random() * Math.PI * 2;
      const ring = Math.sqrt(1 - u * u);
      const len = BURST_RADIUS * (0.35 + 0.65 * random());
      this.burst[i * 3] = ring * Math.cos(a) * len;
      this.burst[i * 3 + 1] = u * len;
      this.burst[i * 3 + 2] = ring * Math.sin(a) * len;
    }
    this.geometry.setAttribute('position', new BufferAttribute(this.positions, 3));
    this.object = new Points(this.geometry, material);
    this.object.visible = false;
    this.object.frustumCulled = false;
  }

  setShapes(shapes: Float32Array[]): void {
    this.shapes = shapes;
    this.object.visible = shapes.length > 0;
    this.lastMorph = Number.NaN; // force le recalcul
  }

  update(time: number): void {
    this.object.rotation.y = Math.sin(time * 0.3) * 0.35;
    if (this.morph === this.lastMorph || this.shapes.length === 0) return;
    this.lastMorph = this.morph;
    morphInto(this.positions, this.shapes, this.burst, this.morph);
    this.geometry.getAttribute('position').needsUpdate = true;
  }

  dispose(): void {
    this.geometry.dispose();
  }
}
