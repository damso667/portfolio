import { PointsMaterial } from 'three';
import { BURST_RADIUS, morphInto, ParticleMorph, plateau } from './particle-morph';
import { rng } from './shapes';

// 2 points par forme
const A = new Float32Array([0, 0, 0, 1, 1, 1]);
const B = new Float32Array([2, 0, 0, 3, 3, 3]);
const BURST = new Float32Array([1, 0, 0, 1, 0, 0]);

function close(a: Float32Array, b: ArrayLike<number>) {
  expect(a.length).toBe(b.length);
  for (let i = 0; i < a.length; i++) expect(a[i]).toBeCloseTo(b[i], 5);
}

describe('morphInto', () => {
  it('morph 0 → forme 0 exacte ; morph 1 → forme 1 exacte', () => {
    const out = new Float32Array(6);
    morphInto(out, [A, B], BURST, 0);
    close(out, A);
    morphInto(out, [A, B], BURST, 1);
    close(out, B);
  });

  it('morph 0.5 → milieu + burst (écart au milieu = |burst|)', () => {
    const out = new Float32Array(6);
    morphInto(out, [A, B], BURST, 0.5);
    // milieu (1, 0, 0) et (2, 2, 2), décalés de (1, 0, 0) car sin(π/2) = 1
    close(out, [2, 0, 0, 3, 2, 2]);
  });

  it('morph hors bornes est borné (−1 → forme 0, 9 → dernière forme)', () => {
    const out = new Float32Array(6);
    morphInto(out, [A, B], BURST, -1);
    close(out, A);
    morphInto(out, [A, B], BURST, 9);
    close(out, B);
  });

  it('une seule forme : out = forme, quelle que soit la valeur de morph', () => {
    const out = new Float32Array(6);
    morphInto(out, [A], BURST, 0.5);
    close(out, A);
  });

  it('sans forme : out inchangé', () => {
    const out = new Float32Array([9, 9, 9, 9, 9, 9]);
    morphInto(out, [], BURST, 0.5);
    close(out, [9, 9, 9, 9, 9, 9]);
  });
});

describe('plateau', () => {
  it('garde la forme entière au début et à la fin de chaque transition', () => {
    expect(plateau(0, 0.3)).toBe(0);
    expect(plateau(0.2, 0.3)).toBe(0);
    expect(plateau(0.8, 0.3)).toBe(1);
    expect(plateau(1.85, 0.3)).toBe(2);
  });

  it('passe par le milieu au milieu de la transition', () => {
    expect(plateau(0.5, 0.3)).toBeCloseTo(0.5, 6);
    expect(plateau(1.5, 0.3)).toBeCloseTo(1.5, 6);
  });

  it('est croissante et continue entre deux formes', () => {
    let prev = 0;
    for (let v = 0; v <= 2; v += 0.01) {
      const p = plateau(v, 0.3);
      expect(p).toBeGreaterThanOrEqual(prev);
      expect(p - prev).toBeLessThan(0.05);
      prev = p;
    }
  });

  it('valeur entière : inchangée', () => {
    expect(plateau(2, 0.3)).toBe(2);
  });
});

describe('ParticleMorph', () => {
  it('utilise le matériau fourni (même instance) et ne le détruit pas', () => {
    const mat = new PointsMaterial();
    const m = new ParticleMorph(8, mat, rng(2));
    expect(m.object.material).toBe(mat);
    spyOn(mat, 'dispose');
    m.dispose();
    expect(mat.dispose).not.toHaveBeenCalled();
  });

  it('invisible sans formes, visible après setShapes', () => {
    const m = new ParticleMorph(2, new PointsMaterial(), rng(2));
    expect(m.object.visible).toBeFalse();
    m.setShapes([A, B]);
    expect(m.object.visible).toBeTrue();
  });

  it('update place les particules sur la forme visée par morph', () => {
    const m = new ParticleMorph(2, new PointsMaterial(), rng(2));
    m.setShapes([A, B]);
    m.morph = 1;
    m.update(0);
    const pos = m.object.geometry.getAttribute('position').array as Float32Array;
    close(pos, B);
  });

  it('les vecteurs d’éclatement ne dépassent pas BURST_RADIUS', () => {
    const m = new ParticleMorph(500, new PointsMaterial(), rng(4));
    m.setShapes([new Float32Array(1500), new Float32Array(1500)]);
    m.morph = 0.5;
    m.update(0);
    const pos = m.object.geometry.getAttribute('position').array as Float32Array;
    for (let i = 0; i < pos.length; i += 3) {
      expect(Math.hypot(pos[i], pos[i + 1], pos[i + 2])).toBeLessThanOrEqual(BURST_RADIUS + 1e-5);
    }
  });
});
