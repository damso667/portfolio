import { currentScene, provideScene, whenScene } from './scene-bridge';
import type { ScrollScene } from './scroll-scene';

const fakeScene = { id: 'scene' } as unknown as ScrollScene;

describe('scene-bridge', () => {
  afterEach(() => provideScene(null));

  it('whenScene avant provideScene : rappelé à la fourniture', () => {
    const cb = jasmine.createSpy('cb');
    whenScene(cb);
    expect(cb).not.toHaveBeenCalled();
    provideScene(fakeScene);
    expect(cb).toHaveBeenCalledOnceWith(fakeScene);
  });

  it('whenScene après provideScene : rappelé immédiatement', () => {
    provideScene(fakeScene);
    const cb = jasmine.createSpy('cb');
    whenScene(cb);
    expect(cb).toHaveBeenCalledOnceWith(fakeScene);
  });

  it('désinscription : plus de rappel', () => {
    const cb = jasmine.createSpy('cb');
    const off = whenScene(cb);
    off();
    provideScene(fakeScene);
    expect(cb).not.toHaveBeenCalled();
  });

  it('provideScene(null) : aucun rappel, currentScene() === null', () => {
    const cb = jasmine.createSpy('cb');
    whenScene(cb);
    provideScene(null);
    expect(cb).not.toHaveBeenCalled();
    expect(currentScene()).toBeNull();
  });

  it('currentScene() renvoie la scène fournie', () => {
    provideScene(fakeScene);
    expect(currentScene()).toBe(fakeScene);
  });
});
