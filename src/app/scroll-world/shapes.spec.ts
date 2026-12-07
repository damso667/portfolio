import { ProceduralShape, proceduralShape, rng, SHAPE_DEPTH, SHAPE_HEIGHT, svgShape } from './shapes';

/** Boîte englobante d'un nuage de points */
function bounds(p: Float32Array) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) {
    for (let a = 0; a < 3; a++) {
      min[a] = Math.min(min[a], p[i + a]);
      max[a] = Math.max(max[a], p[i + a]);
    }
  }
  return {
    w: max[0] - min[0],
    h: max[1] - min[1],
    d: max[2] - min[2],
    cx: (max[0] + min[0]) / 2,
    cy: (max[1] + min[1]) / 2,
    zMax: Math.max(Math.abs(min[2]), Math.abs(max[2])),
  };
}

const NAMES: ProceduralShape[] = ['monitor', 'phone', 'loop', 'servers', 'database', 'mockup', 'cloud'];

describe('shapes', () => {
  for (const name of NAMES) {
    it(`${name} : count*3 valeurs finies, centrée, normalisée`, () => {
      const p = proceduralShape(name, 1200, rng(1));
      expect(p.length).toBe(3600);
      expect(p.every(Number.isFinite)).toBeTrue();
      const b = bounds(p);
      expect(Math.abs(b.cx)).toBeLessThan(0.05);
      expect(Math.abs(b.cy)).toBeLessThan(0.05);
      expect(Math.max(b.h, name === 'loop' ? b.w : 0)).toBeCloseTo(SHAPE_HEIGHT, 1);
      expect(b.d).toBeLessThanOrEqual(0.6 + 1e-6);
    });
  }

  it('rng : même graine → même suite, valeurs dans [0, 1)', () => {
    const a = rng(42);
    const b = rng(42);
    for (let i = 0; i < 50; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('même graine → même nuage ; graines différentes → nuages différents', () => {
    expect(proceduralShape('cloud', 300, rng(7))).toEqual(proceduralShape('cloud', 300, rng(7)));
    expect(proceduralShape('cloud', 300, rng(7))).not.toEqual(proceduralShape('cloud', 300, rng(8)));
  });

  it('deux formes différentes ne sont pas identiques (monitor ≠ phone)', () => {
    const m = bounds(proceduralShape('monitor', 600, rng(3)));
    const p = bounds(proceduralShape('phone', 600, rng(3)));
    // L'écran est plus large que haut, le téléphone plus haut que large
    expect(m.w).toBeGreaterThan(m.h);
    expect(p.h).toBeGreaterThan(p.w);
  });

  it('svgShape sur un carré : hauteur 2.4, largeur 2.4, |z| ≤ profondeur', () => {
    const svg = '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M0 0H24V24H0Z"/></svg>';
    const p = svgShape(svg, 500, rng(5));
    expect(p.length).toBe(1500);
    const b = bounds(p);
    expect(b.h).toBeCloseTo(SHAPE_HEIGHT, 1);
    expect(b.w).toBeCloseTo(SHAPE_HEIGHT, 1);
    expect(b.zMax).toBeLessThanOrEqual(SHAPE_DEPTH + 1e-6);
    expect(Math.abs(b.cx)).toBeLessThan(0.05);
  });

  it("svgShape respecte l'orientation : un triangle pointe vers le haut", () => {
    // En SVG, Y descend : la pointe (12, 2) est en haut
    const svg = '<svg viewBox="0 0 24 24"><path d="M12 2L22 22H2Z"/></svg>';
    const p = svgShape(svg, 2000, rng(9));
    // Les points du haut (y > 0.9) sont près de l'axe central
    let topSpread = 0;
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] > 0.9) topSpread = Math.max(topSpread, Math.abs(p[i]));
    expect(topSpread).toBeLessThan(0.6);
  });
});
