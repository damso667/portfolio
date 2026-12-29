// ============================================================
// shapes.ts — Formes en nuages de points pour le morphing
//
// Chaque forme est un Float32Array de `count` positions (x, y, z),
// centrée sur l'origine et normalisée (hauteur SHAPE_HEIGHT ; pour
// les formes larges — boucle, logos SVG — la plus grande dimension).
// Les points sont tirés sur les surfaces et les arêtes, pas dans le
// volume : la forme reste lisible en particules.
//
//  - proceduralShape : objets des services (écran, téléphone…)
//  - svgShape        : logos (fichiers de public/icons)
//  - rng             : hasard déterministe (tests, rendu stable)
// ============================================================

import { ShapeGeometry } from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';

export type ProceduralShape = 'monitor' | 'phone' | 'loop' | 'servers' | 'database' | 'mockup' | 'cloud';
export type ShapeSource = ProceduralShape | { svg: string };

export const SHAPE_HEIGHT = 2.4;
export const SHAPE_DEPTH = 0.15;
/** Profondeur maximale d'une forme procédurale (volume lisible de face) */
const MAX_DEPTH = 0.6;

type Random = () => number;
type Vec3 = [number, number, number];

/** Générateur pseudo-aléatoire mulberry32 : valeurs dans [0, 1) */
export function rng(seed: number): Random {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Échantillonnage pondéré : chaque "partie" reçoit des points au prorata de son poids ──

interface Part {
  weight: number;
  sample: (r: Random) => Vec3;
}

function sampleParts(parts: Part[], count: number, r: Random): Float32Array {
  const total = parts.reduce((sum, p) => sum + p.weight, 0);
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    let pick = r() * total;
    let part = parts[parts.length - 1];
    for (const p of parts) {
      if (pick < p.weight) {
        part = p;
        break;
      }
      pick -= p.weight;
    }
    out.set(part.sample(r), i * 3);
  }
  return out;
}

/** Centre la boîte englobante et met la forme à l'échelle */
function normalize(p: Float32Array, by: 'height' | 'max', maxDepth = Infinity): Float32Array {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], p[i + a]);
      max[a] = Math.max(max[a], p[i + a]);
    }
  }
  const w = max[0] - min[0];
  const h = max[1] - min[1];
  const size = by === 'height' ? h : Math.max(w, h);
  const s = size > 0 ? SHAPE_HEIGHT / size : 1;
  const depth = (max[2] - min[2]) * s;
  const sz = depth > maxDepth ? maxDepth / (max[2] - min[2]) : s;
  for (let i = 0; i < p.length; i += 3) {
    p[i] = (p[i] - (min[0] + max[0]) / 2) * s;
    p[i + 1] = (p[i + 1] - (min[1] + max[1]) / 2) * s;
    p[i + 2] = (p[i + 2] - (min[2] + max[2]) / 2) * sz;
  }
  return p;
}

/** Largeur d'une forme normalisée, rapportée à SHAPE_HEIGHT */
export function shapeAspect(p: Float32Array): number {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < p.length; i += 3) {
    min = Math.min(min, p[i]);
    max = Math.max(max, p[i]);
  }
  return max > min ? (max - min) / SHAPE_HEIGHT : 0;
}

// ── Primitives ──

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Segment de a à b */
function line(a: Vec3, b: Vec3): Part {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  return { weight: len, sample: (r) => { const t = r(); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } };
}

/** Contour d'un rectangle dans le plan z */
function rectEdge(cx: number, cy: number, w: number, h: number, z = 0): Part[] {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  return [
    line([x0, y0, z], [x1, y0, z]),
    line([x1, y0, z], [x1, y1, z]),
    line([x1, y1, z], [x0, y1, z]),
    line([x0, y1, z], [x0, y0, z]),
  ];
}

/** Surface pleine d'un rectangle (densité réduite par `density`) */
function rectFill(cx: number, cy: number, w: number, h: number, z = 0, density = 0.35): Part {
  return { weight: w * h * density, sample: (r) => [cx + (r() - 0.5) * w, cy + (r() - 0.5) * h, z] };
}

/** Rectangle aux coins arrondis (contour) */
function roundedRectEdge(w: number, h: number, radius: number): Part {
  const straightW = w - 2 * radius;
  const straightH = h - 2 * radius;
  const arc = (Math.PI / 2) * radius;
  const perimeter = 2 * straightW + 2 * straightH + 4 * arc;
  return {
    weight: perimeter,
    sample: (r) => {
      let d = r() * perimeter;
      const corners: [number, number, number][] = [
        [w / 2 - radius, h / 2 - radius, 0],
        [-w / 2 + radius, h / 2 - radius, Math.PI / 2],
        [-w / 2 + radius, -h / 2 + radius, Math.PI],
        [w / 2 - radius, -h / 2 + radius, (3 * Math.PI) / 2],
      ];
      const sides: [Vec3, Vec3][] = [
        [[w / 2 - radius, h / 2, 0], [-w / 2 + radius, h / 2, 0]],
        [[-w / 2, h / 2 - radius, 0], [-w / 2, -h / 2 + radius, 0]],
        [[-w / 2 + radius, -h / 2, 0], [w / 2 - radius, -h / 2, 0]],
        [[w / 2, -h / 2 + radius, 0], [w / 2, h / 2 - radius, 0]],
      ];
      for (let k = 0; k < 4; k++) {
        if (d < arc) {
          const [cx, cy, start] = corners[k];
          const a = start + (d / arc) * (Math.PI / 2);
          return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, 0];
        }
        d -= arc;
        const len = k % 2 === 0 ? straightW : straightH;
        if (d < len) {
          const [a, b] = sides[k];
          const t = d / len;
          return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), 0];
        }
        d -= len;
      }
      return [w / 2, 0, 0];
    },
  };
}

/** Ellipse horizontale (plan XZ) à la hauteur y */
function ringXZ(y: number, rx: number, rz: number): Part {
  return { weight: Math.PI * (rx + rz), sample: (r) => { const a = r() * Math.PI * 2; return [Math.cos(a) * rx, y, Math.sin(a) * rz]; } };
}

/** Flanc d'un cylindre elliptique entre y0 et y1 */
function cylinderSide(y0: number, y1: number, rx: number, rz: number, density = 0.5): Part {
  return {
    weight: Math.PI * (rx + rz) * (y1 - y0) * density,
    sample: (r) => { const a = r() * Math.PI * 2; return [Math.cos(a) * rx, lerp(y0, y1, r()), Math.sin(a) * rz]; },
  };
}

/** Arêtes d'une boîte */
function boxEdges(cx: number, cy: number, w: number, h: number, d: number): Part[] {
  const x = [cx - w / 2, cx + w / 2], y = [cy - h / 2, cy + h / 2], z = [-d / 2, d / 2];
  const parts: Part[] = [];
  for (const zi of z) parts.push(...rectEdge(cx, cy, w, h, zi));
  for (const xi of x) for (const yi of y) parts.push(line([xi, yi, z[0]], [xi, yi, z[1]]));
  return parts;
}

/** Petit amas de points (LED, pastille) */
function dot(c: Vec3, radius: number, weight: number): Part {
  return { weight, sample: (r) => { const a = r() * Math.PI * 2; const d = Math.sqrt(r()) * radius; return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, c[2]]; } };
}

// ── Formes des services ──

function monitor(): Part[] {
  return [
    ...rectEdge(0, 0.25, 3.2, 2),
    ...rectEdge(0, 0.3, 2.9, 1.7),
    rectFill(0, 0.3, 2.9, 1.7, 0, 0.12),
    ...rectEdge(0, -0.95, 0.3, 0.4),
    ringXZ(-1.15, 0.85, 0.25),
    ringXZ(-1.15, 0.6, 0.16),
  ];
}

function phone(): Part[] {
  return [
    roundedRectEdge(1.15, 2.4, 0.2),
    ...rectEdge(0, -0.02, 0.98, 2.0),
    rectFill(0, -0.02, 0.98, 2.0, 0, 0.1),
    rectFill(0, 1.08, 0.34, 0.06, 0, 6),
    line([-0.2, -1.1, 0], [0.2, -1.1, 0]),
  ];
}

function loop(): Part[] {
  // Huit couché (lemniscate de Bernoulli) en tube
  const a = 1.6;
  const tube = 0.12;
  return [{
    weight: 1,
    sample: (r) => {
      const t = r() * Math.PI * 2;
      const s = Math.sin(t), c = Math.cos(t);
      const k = 1 + s * s;
      const ang = r() * Math.PI * 2;
      return [(a * c) / k + Math.cos(ang) * tube * 0.4, (a * s * c) / k + Math.sin(ang) * tube, Math.cos(ang) * tube * 2];
    },
  }];
}

function servers(): Part[] {
  const parts: Part[] = [];
  [-0.82, 0, 0.82].forEach((cy) => {
    parts.push(...boxEdges(0, cy, 2.6, 0.7, 0.5));
    parts.push(line([-1.0, cy, 0.25], [0.5, cy, 0.25]));
    parts.push(dot([0.85, cy, 0.25], 0.06, 0.2), dot([1.05, cy, 0.25], 0.06, 0.2));
  });
  return parts;
}

function database(): Part[] {
  const rx = 1.2, rz = 0.35;
  const parts: Part[] = [];
  [[-1.2, -0.45], [-0.4, 0.35], [0.4, 1.15]].forEach(([y0, y1]) => {
    parts.push(ringXZ(y0, rx, rz), ringXZ(y1, rx, rz), cylinderSide(y0, y1, rx, rz, 0.35));
  });
  return parts;
}

function mockup(): Part[] {
  return [
    ...rectEdge(0, 0, 3, 2.2),
    rectFill(0, 0.88, 3, 0.25, 0, 1.2),
    ...rectEdge(-1.05, -0.15, 0.6, 1.6),
    ...rectEdge(0.4, 0.3, 1.9, 0.6),
    ...rectEdge(-0.08, -0.6, 0.9, 0.65),
    ...rectEdge(0.88, -0.6, 0.9, 0.65),
  ];
}

function cloud(): Part[] {
  // Union de sphères aplaties : on garde les points de surface qui ne
  // sont dans aucune autre sphère, au-dessus d'une base plate
  const spheres: Vec3[] = [[-1.0, -0.1, 0.65], [-0.25, 0.35, 0.9], [0.65, 0.15, 0.75], [1.25, -0.25, 0.5]];
  const base = -0.55;
  const squash = 0.35;
  const inside = (p: Vec3, skip: number) =>
    spheres.some(([cx, cy, rad], j) => j !== skip && (p[0] - cx) ** 2 + (p[1] - cy) ** 2 + (p[2] / squash) ** 2 < rad * rad);
  const surface: Part = {
    weight: 3,
    sample: (r) => {
      let last: Vec3 = [0, base, 0];
      for (let attempt = 0; attempt < 40; attempt++) {
        const j = Math.floor(r() * spheres.length);
        const [cx, cy, rad] = spheres[j];
        const u = r() * 2 - 1;
        const a = r() * Math.PI * 2;
        const ring = Math.sqrt(1 - u * u);
        const p: Vec3 = [cx + rad * ring * Math.cos(a), cy + rad * u, rad * ring * Math.sin(a) * squash];
        last = p;
        if (p[1] >= base && !inside(p, j)) return p;
      }
      return [last[0], Math.max(last[1], base), last[2]];
    },
  };
  return [surface, line([-1.6, base, 0], [1.7, base, 0])];
}

const BUILDERS: Record<ProceduralShape, () => Part[]> = { monitor, phone, loop, servers, database, mockup, cloud };

export function proceduralShape(name: ProceduralShape, count: number, random: Random = Math.random): Float32Array {
  const points = sampleParts(BUILDERS[name](), count, random);
  return normalize(points, name === 'loop' ? 'max' : 'height', MAX_DEPTH);
}

// ── Logos SVG ──

export function svgShape(svgText: string, count: number, random: Random = Math.random): Float32Array {
  const data = new SVGLoader().parse(svgText);
  const shapes = data.paths.flatMap((path) => path.toShapes());
  const geometry = new ShapeGeometry(shapes);
  const pos = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const tri = (k: number) => (index ? index.getX(k) : k);
  const triangleCount = (index ? index.count : pos.count) / 3;

  // Aire cumulée des triangles : tirage au prorata de l'aire
  const cumulative = new Float64Array(triangleCount);
  let total = 0;
  for (let t = 0; t < triangleCount; t++) {
    const a = tri(t * 3), b = tri(t * 3 + 1), c = tri(t * 3 + 2);
    const area = Math.abs(
      (pos.getX(b) - pos.getX(a)) * (pos.getY(c) - pos.getY(a)) -
      (pos.getX(c) - pos.getX(a)) * (pos.getY(b) - pos.getY(a)),
    ) / 2;
    total += area;
    cumulative[t] = total;
  }

  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const pick = random() * total;
    let lo = 0, hi = triangleCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cumulative[mid] < pick) lo = mid + 1;
      else hi = mid;
    }
    const a = tri(lo * 3), b = tri(lo * 3 + 1), c = tri(lo * 3 + 2);
    let u = random(), v = random();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const x = pos.getX(a) + u * (pos.getX(b) - pos.getX(a)) + v * (pos.getX(c) - pos.getX(a));
    const y = pos.getY(a) + u * (pos.getY(b) - pos.getY(a)) + v * (pos.getY(c) - pos.getY(a));
    // Y inversé : en SVG l'axe descend
    out[i * 3] = x;
    out[i * 3 + 1] = -y;
    out[i * 3 + 2] = 0;
  }
  geometry.dispose();

  normalize(out, 'max');
  // Profondeur ajoutée après la normalisation : épaisseur fixe
  for (let i = 0; i < count; i++) out[i * 3 + 2] = (random() * 2 - 1) * SHAPE_DEPTH;
  return out;
}

export async function loadShape(source: ShapeSource, count: number): Promise<Float32Array> {
  if (typeof source === 'string') return proceduralShape(source, count);
  const response = await fetch(source.svg);
  if (!response.ok) throw new Error(`${source.svg} : ${response.status}`);
  return svgShape(await response.text(), count);
}
