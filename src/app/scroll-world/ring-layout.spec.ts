import { ringLayout } from './ring-layout';

describe('ringLayout', () => {
  it('carte de face : x 0, y 0, scale 1, depth 0, zIndex 100, opacité 1', () => {
    const s = ringLayout(2, 2, 8, 400, 120);
    expect(s.x).toBeCloseTo(0, 6);
    expect(s.y).toBeCloseTo(0, 6);
    expect(s.scale).toBeCloseTo(1, 6);
    expect(s.depth).toBeCloseTo(0, 6);
    expect(s.opacity).toBeCloseTo(1, 6);
    expect(s.zIndex).toBe(100);
  });

  it('carte opposée (Δ = 4 sur 8) : scale 0.6, depth 1, y = −ry, opacité 0.35, zIndex 0', () => {
    const s = ringLayout(4, 0, 8, 400, 120);
    expect(s.scale).toBeCloseTo(0.6, 6);
    expect(s.depth).toBeCloseTo(1, 6);
    expect(s.y).toBeCloseTo(-120, 6);
    expect(s.opacity).toBeCloseTo(0.35, 6);
    expect(s.zIndex).toBe(0);
  });

  it('voisins symétriques : x(+1) = −x(−1), même scale', () => {
    const right = ringLayout(3, 2, 8, 400, 120);
    const left = ringLayout(1, 2, 8, 400, 120);
    expect(right.x).toBeGreaterThan(0);
    expect(right.x).toBeCloseTo(-left.x, 6);
    expect(right.scale).toBeCloseTo(left.scale, 6);
  });

  it('passage par zéro : index 7, rotation 0 sur 8 → Δ = −1 (x < 0)', () => {
    const s = ringLayout(7, 0, 8, 400, 120);
    expect(s.x).toBeCloseTo(-400 * Math.sin(Math.PI / 4), 6);
  });

  it('rotation fractionnaire : index 3, rotation 2.5 → x > 0 et scale entre 0.6 et 1', () => {
    const s = ringLayout(3, 2.5, 8, 400, 120);
    expect(s.x).toBeGreaterThan(0);
    expect(s.scale).toBeGreaterThan(0.6);
    expect(s.scale).toBeLessThan(1);
  });
});
