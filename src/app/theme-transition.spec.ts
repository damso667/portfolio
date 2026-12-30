import { changerTheme } from './theme-transition';

describe('changerTheme', () => {
  const racine = document.documentElement;
  let bouton: HTMLButtonElement;
  let theme: 'dark' | 'light';

  const basculer = () => (theme = theme === 'dark' ? 'light' : 'dark');
  const attendre = async (condition: () => boolean) => {
    for (let i = 0; i < 100 && !condition(); i++) await new Promise((r) => setTimeout(r, 30));
  };

  beforeEach(() => {
    theme = 'dark';
    bouton = document.body.appendChild(document.createElement('button'));
  });

  afterEach(() => {
    bouton.remove();
  });

  it('applique le thème, puis ne laisse aucune trace sur <html>', async () => {
    changerTheme(basculer, bouton);
    await attendre(() => theme === 'light' && !racine.dataset['bascule']);
    expect(theme).toBe('light');
    expect(racine.dataset['bascule']).toBeUndefined();
    expect(racine.style.getPropertyValue('--theme-fin')).toBe('');
  });

  it('deux changements rapides : retour au thème de départ', async () => {
    const appliquer = jasmine.createSpy('appliquer').and.callFake(basculer);
    changerTheme(appliquer, bouton);
    changerTheme(appliquer, bouton);
    await attendre(() => appliquer.calls.count() === 2 && !racine.dataset['bascule']);
    expect(appliquer).toHaveBeenCalledTimes(2);
    expect(theme).toBe('dark');
    expect(racine.dataset['bascule']).toBeUndefined();
  });

  it('sans View Transitions : le thème change tout de suite', () => {
    const natif = Object.getOwnPropertyDescriptor(Document.prototype, 'startViewTransition');
    delete (Document.prototype as { startViewTransition?: unknown }).startViewTransition;
    try {
      changerTheme(basculer, bouton);
      expect(theme).toBe('light');
      expect(racine.dataset['bascule']).toBeUndefined();
    } finally {
      if (natif) Object.defineProperty(Document.prototype, 'startViewTransition', natif);
    }
  });
});
