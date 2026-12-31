// ============================================================
// evenements.ts — Messages entre sections (événements window)
//
// La fenêtre des prix (Services) peut ouvrir un projet en exemple
// ou préremplir le formulaire de contact : ces sections ne se
// connaissent pas, elles s'écoutent par ces événements.
// ============================================================

/** Ouvre la fenêtre d'un projet. detail : id du projet (projets.ts) */
export const OPEN_PROJECT_EVENT = 'portfolio-open-project';

/** Préremplit le sujet du formulaire de contact et y descend. detail : le sujet */
export const CONTACT_PREFILL_EVENT = 'portfolio-contact-prefill';
