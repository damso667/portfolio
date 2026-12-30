// ============================================================
// theme-transition.ts — Passage du thème sombre au thème clair
//
// La page entière est photographiée avant et après le changement
// (View Transitions API), puis la lumière passe d'une image à
// l'autre : elle se diffuse depuis le bouton vers le clair, et se
// retire vers le bouton vers le sombre. Textes, verre, ombres et
// scène 3D changent donc ensemble.
//
// L'animation est dans styles.css ("CHANGEMENT DE THÈME").
// Navigateur sans View Transitions : le thème change d'un coup.
// ============================================================

/** Largeur du dégradé entre les deux thèmes, en part de la distance à parcourir */
const DOUCEUR = 0.6;

let enCours: ViewTransition | undefined;

/**
 * @param appliquer change le thème dans la page et renvoie le nouveau
 * @param bouton    point de départ de la lumière
 */
export function changerTheme(appliquer: () => 'dark' | 'light', bouton: HTMLElement): void {
  if (!('startViewTransition' in document)) {
    appliquer();
    return;
  }

  const racine = document.documentElement;
  const { left, top, width, height } = bouton.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  // Distance entre le bouton et le coin de l'écran le plus éloigné
  const portee = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  racine.style.setProperty('--theme-x', `${x}px`);
  racine.style.setProperty('--theme-y', `${y}px`);
  racine.style.setProperty('--theme-bord', `${portee * DOUCEUR}px`);
  racine.style.setProperty('--theme-fin', `${portee * (1 + DOUCEUR)}px`);

  const transition = document.startViewTransition(() => {
    racine.dataset['bascule'] = appliquer();
  });
  enCours = transition;
  document.addEventListener('click', transmettreClic, true);

  // Interrompue par un nouveau clic ou un onglet masqué : le thème est quand même appliqué
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    if (enCours !== transition) return;
    enCours = undefined;
    document.removeEventListener('click', transmettreClic, true);
    delete racine.dataset['bascule'];
    ['--theme-x', '--theme-y', '--theme-bord', '--theme-fin'].forEach((nom) => racine.style.removeProperty(nom));
  });
}

/**
 * Pendant l'animation, le navigateur envoie tous les clics à <html> :
 * on termine l'animation et on rend le clic au bouton ou au lien visé.
 */
function transmettreClic(event: MouseEvent): void {
  if (event.target !== document.documentElement) return;
  enCours?.skipTransition();
  requestAnimationFrame(() => {
    document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('a, button')?.click();
  });
}
