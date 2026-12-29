import { chapterAt, edgeReveal, fitSize, placeIn } from './stage-layout';

const VIEW = { left: 0, top: 0, width: 400, height: 800 };
const FILL = { w: 0.5, h: 0.8 };

describe('placeIn', () => {
  it('emplacement centré dans le canvas → (0, 0)', () => {
    const item = placeIn({ left: 100, top: 300, width: 200, height: 200 }, VIEW, 2, FILL);
    expect(item.x).toBeCloseTo(0);
    expect(item.y).toBeCloseTo(0);
    expect(item.morph).toBe(2);
  });

  it('emplacement en haut à gauche → x négatif, y positif', () => {
    const item = placeIn({ left: 0, top: 0, width: 200, height: 200 }, VIEW, 0, FILL);
    expect(item.x).toBeCloseTo(-0.5);
    expect(item.y).toBeCloseTo(0.75);
  });

  it('hauteur souhaitée et largeur maximale suivent l’emplacement', () => {
    const item = placeIn({ left: 0, top: 0, width: 400, height: 200 }, VIEW, 0, FILL);
    expect(item.size).toBeCloseTo(160 / 800);
    expect(item.maxWidth).toBeCloseTo(200 / 800);
  });

  it('centerX place l’objet au-dessus d’une carte précise', () => {
    const item = placeIn({ left: 0, top: 0, width: 400, height: 200 }, VIEW, 0, FILL, 300);
    expect(item.x).toBeCloseTo(0.5);
  });

  it('tient compte du décalage du canvas', () => {
    const item = placeIn({ left: 100, top: 340, width: 200, height: 200 }, { ...VIEW, top: 40 }, 0, FILL);
    expect(item.y).toBeCloseTo(0);
  });
});

describe('fitSize', () => {
  const item = (morph: number) => ({ x: 0, y: 0, size: 0.25, maxWidth: 0.3, morph });

  it('forme étroite → toute la hauteur prévue', () => {
    expect(fitSize(item(0), [0.5, 2])).toBeCloseTo(0.25);
  });

  it('forme large → réduite pour tenir en largeur', () => {
    const size = fitSize(item(1), [0.5, 2]);
    expect(size).toBeCloseTo(0.15);
    expect(size * 2).toBeCloseTo(0.3);
  });

  it('entre deux formes, la taille change sans saut', () => {
    expect(fitSize(item(0.999), [0.5, 2])).toBeCloseTo(fitSize(item(1), [0.5, 2]), 2);
    expect(fitSize(item(5), [0.5, 2])).toBeCloseTo(0.15);
  });
});

describe('edgeReveal', () => {
  it('entier à l’écran, nul en dehors', () => {
    expect(edgeReveal(0)).toBe(1);
    expect(edgeReveal(0.7)).toBe(1);
    expect(edgeReveal(1.2)).toBe(0);
    expect(edgeReveal(-3)).toBe(0);
  });

  it('même valeur en haut et en bas de l’écran', () => {
    expect(edgeReveal(0.95)).toBeCloseTo(edgeReveal(-0.95));
  });
});

describe('chapterAt', () => {
  // Sections de 1000 px, dont une épinglée qui en occupe 5000
  const starts = [0, 1000, 6000, 7000];
  const at = (scroll: number) =>
    chapterAt(
      starts.map((s) => s - scroll),
      500,
    );

  it('reste sur la section épinglée pendant tout l’épinglage', () => {
    expect([1000, 2500, 4000, 5400].map(at)).toEqual([1, 1, 1, 1]);
  });

  it('même section en descendant et en remontant', () => {
    const scrolls = [0, 700, 3000, 5600, 6600, 8000];
    const down = scrolls.map(at);
    const up = [...scrolls].reverse().map(at).reverse();
    expect(up).toEqual(down);
    expect(down).toEqual([0, 1, 1, 2, 3, 3]);
  });

  it('avant la première section → 0', () => {
    expect(chapterAt([900, 1900], 500)).toBe(0);
  });
});
