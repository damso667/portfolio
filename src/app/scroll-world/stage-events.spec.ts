import { TestBed } from '@angular/core/testing';
import { mediaSignal, PINNED_QUERY } from './stage-events';

/** Faux MediaQueryList : on déclenche `change` à la main */
function fakeMql(initial: boolean) {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const mql = {
    matches: initial,
    media: PINNED_QUERY,
    addEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: (e: MediaQueryListEvent) => void) => listeners.delete(fn),
    dispatch(matches: boolean) {
      mql.matches = matches;
      listeners.forEach((fn) => fn({ matches } as MediaQueryListEvent));
    },
    listenerCount: () => listeners.size,
  };
  return mql;
}

describe('mediaSignal', () => {
  it('reflète matches puis suit les changements', () => {
    const fake = fakeMql(true);
    const s = TestBed.runInInjectionContext(() => mediaSignal(PINNED_QUERY, fake as unknown as MediaQueryList));
    expect(s()).toBeTrue();
    fake.dispatch(false);
    expect(s()).toBeFalse();
    fake.dispatch(true);
    expect(s()).toBeTrue();
  });

  it("retire l'écouteur à la destruction de l'injecteur", () => {
    const fake = fakeMql(false);
    TestBed.runInInjectionContext(() => mediaSignal(PINNED_QUERY, fake as unknown as MediaQueryList));
    expect(fake.listenerCount()).toBe(1);
    TestBed.resetTestingModule();
    expect(fake.listenerCount()).toBe(0);
  });
});
