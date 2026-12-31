// ============================================================
// tarifs.ts — TES PRIX (fenêtre qui s'ouvre au clic sur une carte
// de la section Services)
//
// Un bloc par service. Tu écris les textes en FRANÇAIS seulement :
// l'anglais est généré par `npm run traduire` (voir GUIDE-CONTENU.md).
//
// ── Les prix ──
//  En FCFA, sans espace : 150_000 = 150 000 FCFA (le _ aide à lire).
//    prix: { min: 150_000, max: 350_000 }   → 150 000 – 350 000 FCFA
//    prix: { min: 200_000, max: 400_000, parMois: true } → … / mois
//  Plafond : toujours un min et un max, et aucun montant au-dessus
//  de 500 000 FCFA (PRIX_PLAFOND, en bas du fichier). Les tests
//  échouent si un prix le dépasse.
//
// ── Les deux présentations ──
//  affichage: 'modeles'  → modèles d'applications et prix de fabrication
//  affichage: 'formules' → grille par niveau de difficulté
//
//  niveau : 'simple' | 'intermediaire' | 'avance' | 'expert'
//  recommande: true → badge « Recommandé » sur l'offre
//  exemple: 'presencencl' → bouton « Voir un exemple réalisé » qui
//    ouvre ce projet (identifiant pris dans projets.ts)
// ============================================================

export type ServiceId = 'web' | 'mobile' | 'video' | 'cicd' | 'api' | 'bdd' | 'uiux' | 'cloud' | 'n8n';

export type Niveau = 'simple' | 'intermediaire' | 'avance' | 'expert';

export interface Prix {
  min: number;
  /** Sans max : « À partir de » */
  max?: number;
  /** Prix mensuel (abonnement, pack) */
  parMois?: boolean;
}

export interface Offre {
  niveau: Niveau;
  nom: string;
  /** Pour qui, pour quoi faire (une phrase) */
  description: string;
  prix: Prix;
  delai: string;
  inclus: string[];
  recommande?: boolean;
  /** Identifiant d'un projet de projets.ts à montrer en exemple */
  exemple?: string;
}

export interface Tarif {
  /** Phrase en haut de la fenêtre */
  accroche: string;
  affichage: 'modeles' | 'formules';
  offres: Offre[];
  /** Ce qui est compris dans toutes les offres du service */
  compris: string[];
  /** Remarque sous la grille (frais non compris…) */
  note?: string;
  /** Projet à montrer pour tout le service (identifiant de projets.ts) */
  projet?: string;
}

export const TARIFS: Record<ServiceId, Tarif> = {

  // ────────────────────────────────────────────────────────────
  web: {
    accroche: "Choisissez le modèle le plus proche de votre projet : le prix de fabrication comprend la conception, le développement et la mise en ligne.",
    affichage: 'modeles',
    offres: [
      {
        niveau: 'simple',
        nom: 'Site vitrine',
        description: 'Pour présenter votre activité : accueil, services, galerie et contact.',
        prix: { min: 150_000, max: 250_000 },
        delai: '1 à 2 semaines',
        inclus: [
          "Jusqu'à 5 pages",
          'Adapté au téléphone',
          'Formulaire de contact et bouton WhatsApp',
          'Référencement Google de base',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Site bilingue avec blog',
        description: 'Pour publier vos actualités vous-même, en français et en anglais.',
        prix: { min: 200_000, max: 350_000 },
        delai: '2 à 4 semaines',
        inclus: [
          "Jusqu'à 10 pages en français et en anglais",
          "Espace d'administration pour vos articles",
          'Statistiques de visites',
          'Prise en main expliquée',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Boutique en ligne',
        description: 'Pour vendre en ligne et encaisser par Mobile Money.',
        prix: { min: 300_000, max: 450_000 },
        delai: '3 à 6 semaines',
        inclus: [
          'Catalogue, panier et suivi des commandes',
          'Paiement Orange Money et MTN MoMo',
          'Gestion du stock',
          'Tableau de bord des ventes',
        ],
        recommande: true,
        exemple: 'qalf-shop',
      },
      {
        niveau: 'avance',
        nom: 'Plateforme de réservation',
        description: 'Hôtel, salon, clinique, location : vos clients réservent et paient en ligne.',
        prix: { min: 350_000, max: 500_000 },
        delai: '4 à 8 semaines',
        inclus: [
          'Calendrier des disponibilités',
          'Confirmation par email ou WhatsApp',
          "Paiement d'un acompte en ligne",
          'Espace de gestion pour votre équipe',
        ],
      },
      {
        niveau: 'avance',
        nom: 'Application de gestion',
        description: 'École, pharmacie, laboratoire, stock : toute votre activité dans un seul outil.',
        prix: { min: 400_000, max: 500_000 },
        delai: '6 à 12 semaines',
        inclus: [
          'Comptes et rôles (administrateur, employé…)',
          'Rapports et export Excel ou PDF',
          'Facturation',
          'Sauvegardes automatiques',
        ],
        exemple: 'labo',
      },
    ],
    compris: [
      'Maquette validée avec vous avant le développement',
      'Mise en ligne sur votre nom de domaine',
      'Code source remis à la fin du projet',
    ],
    note: "Nom de domaine et hébergement payés directement par vous auprès de l'hébergeur.",
  },

  // ────────────────────────────────────────────────────────────
  mobile: {
    accroche: "Choisissez le modèle d'application le plus proche de votre idée : Android et iOS à partir d'une seule base de code, donc un seul prix de fabrication.",
    affichage: 'modeles',
    offres: [
      {
        niveau: 'simple',
        nom: 'Application vitrine ou catalogue',
        description: 'Vos produits ou vos services dans une application, toujours à jour.',
        prix: { min: 200_000, max: 300_000 },
        delai: '2 à 4 semaines',
        inclus: [
          "Jusqu'à 6 écrans",
          "Contenu modifiable sans republier l'application",
          "Boutons d'appel et WhatsApp",
          'Version Android (iOS en option)',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Application de pointage par QR code',
        description: "Vos employés pointent à l'arrivée et au départ, vous suivez les présences en direct.",
        prix: { min: 250_000, max: 400_000 },
        delai: '4 à 8 semaines',
        inclus: [
          'Pointage par QR code et géolocalisation',
          'Tableau de bord des présences',
          'Export des heures pour la paie',
          'Android et iOS',
        ],
        exemple: 'presencencl',
      },
      {
        niveau: 'intermediaire',
        nom: 'Application de commande',
        description: 'Restaurant, boutique, supermarché : vos clients commandent et paient depuis leur téléphone.',
        prix: { min: 300_000, max: 450_000 },
        delai: '6 à 10 semaines',
        inclus: [
          'Catalogue, panier et suivi de commande',
          'Paiement Orange Money et MTN MoMo',
          'Notifications',
          'Back-office pour gérer les commandes',
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Application de réservation',
        description: "Rendez-vous, chambres, places de bus : réservation et paiement dans l'application.",
        prix: { min: 350_000, max: 500_000 },
        delai: '8 à 12 semaines',
        inclus: [
          'Calendrier en temps réel',
          'Rappels automatiques',
          "Paiement d'un acompte",
          'Espace prestataire',
        ],
      },
      {
        niveau: 'avance',
        nom: 'Application de livraison',
        description: 'Trois applications reliées : client, livreur et administration, avec suivi GPS.',
        prix: { min: 450_000, max: 500_000 },
        delai: '3 à 5 mois',
        inclus: [
          'Suivi du livreur sur la carte',
          'Paiement à la livraison ou par Mobile Money',
          'Preuve de livraison (photo, signature)',
          'Gestion des livreurs et statistiques',
        ],
      },
    ],
    compris: [
      'Maquette validée avec vous avant le développement',
      'Publication sur Google Play (et App Store si iOS)',
      'Code source remis à la fin du projet',
    ],
    note: 'Comptes développeur des stores payés par vous : Google Play 25 $ une seule fois, Apple 99 $ par an.',
  },

  // ────────────────────────────────────────────────────────────
  video: {
    accroche: 'Des vidéos aux couleurs de votre marque, réalisées avec QALF DEV Motion Studio, mon propre studio de montage (plugin Claude Code et Remotion).',
    affichage: 'formules',
    projet: 'qalf-motion-studio',
    offres: [
      {
        niveau: 'simple',
        nom: 'Montage de vidéo filmée',
        description: 'Vous filmez, je monte : face caméra, interview ou tutoriel.',
        prix: { min: 30_000, max: 80_000 },
        delai: '2 à 4 jours',
        inclus: [
          "Jusqu'à 5 minutes",
          'Coupes, sous-titres et habillage',
          'Musique et son nettoyé',
          'Format vertical ou horizontal',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Story ou publicité animée',
        description: '15 à 45 secondes de motion design pour vos réseaux sociaux.',
        prix: { min: 60_000, max: 150_000 },
        delai: '4 à 6 jours',
        inclus: [
          'Logo, couleurs et polices de votre marque',
          'Script et scénario plan par plan',
          'Voix off en français ou en anglais',
          'Bruitages et musique',
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Film de présentation ou démo',
        description: '1 à 2 minutes pour expliquer votre service ou montrer votre logiciel.',
        prix: { min: 150_000, max: 400_000 },
        delai: '1 à 2 semaines',
        inclus: [
          "Animation de l'interface de votre logiciel",
          'Chiffres clés et schémas animés',
          'Voix off et habillage sonore',
          '4 formats : 9:16, 16:9, 1:1 et 4:5',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Pack réseaux sociaux',
        description: 'Une présence régulière : 8 vidéos courtes par mois.',
        prix: { min: 200_000, max: 400_000, parMois: true },
        delai: 'Livraison chaque semaine',
        inclus: [
          'Calendrier de publication',
          'Montages et motion design',
          'Sous-titres sur chaque vidéo',
          'Formats TikTok, Instagram, Facebook et YouTube',
        ],
      },
    ],
    compris: [
      "Scénario validé avec vous avant l'animation",
      'Deux séries de retouches',
      'Fichiers MP4 prêts à publier',
    ],
  },

  // ────────────────────────────────────────────────────────────
  cicd: {
    accroche: "Chaque modification de votre code est testée puis mise en ligne toute seule : moins d'erreurs en production, plus de temps pour le reste.",
    affichage: 'formules',
    offres: [
      {
        niveau: 'simple',
        nom: 'Essentiel',
        description: 'Un dépôt testé à chaque push.',
        prix: { min: 75_000, max: 150_000 },
        delai: '2 à 3 jours',
        inclus: [
          'Pipeline GitHub Actions : installation, build et tests',
          'Badge de statut dans le README',
          "Alerte en cas d'échec",
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Standard',
        description: 'Du push à la mise en ligne, sans intervention.',
        prix: { min: 150_000, max: 300_000 },
        delai: '1 semaine',
        inclus: [
          'Tout ce que contient Essentiel',
          'Image Docker construite et publiée',
          'Déploiement automatique en préproduction et en production',
          "Secrets et variables d'environnement protégés",
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Avancé',
        description: 'Plusieurs services et plusieurs environnements.',
        prix: { min: 300_000, max: 500_000 },
        delai: '2 semaines',
        inclus: [
          'Tout ce que contient Standard',
          'Monorepo ou plusieurs dépôts',
          'Retour à la version précédente en un clic',
          'Analyse de sécurité des dépendances',
        ],
      },
    ],
    compris: [
      'Documentation du pipeline',
      'Explication à votre équipe',
    ],
  },

  // ────────────────────────────────────────────────────────────
  api: {
    accroche: "Le moteur de votre application : données, comptes, paiements et sécurité, documentés pour que n'importe quel développeur puisse reprendre.",
    affichage: 'formules',
    offres: [
      {
        niveau: 'simple',
        nom: 'Essentiel',
        description: 'Une API propre pour un site ou une application simple.',
        prix: { min: 150_000, max: 250_000 },
        delai: '1 à 2 semaines',
        inclus: [
          "Jusqu'à 5 ressources (création, lecture, modification, suppression)",
          'Authentification JWT',
          'Documentation Swagger',
          'Validation des données',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Standard',
        description: "Pour une application avec plusieurs types d'utilisateurs.",
        prix: { min: 250_000, max: 400_000 },
        delai: '3 à 5 semaines',
        inclus: [
          'Rôles et permissions',
          "Envoi d'emails et de fichiers",
          'Paiement Mobile Money',
          'Tests automatisés',
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Avancé',
        description: 'Pour un produit qui doit tenir la charge.',
        prix: { min: 400_000, max: 500_000 },
        delai: '6 à 10 semaines',
        inclus: [
          'Architecture en modules',
          'Temps réel (WebSocket)',
          "Intégration d'API externes",
          'Journaux et suivi des erreurs',
        ],
      },
    ],
    compris: [
      'Code source et documentation remis',
      "Mise en ligne de l'API",
    ],
  },

  // ────────────────────────────────────────────────────────────
  bdd: {
    accroche: "Une base bien pensée dès le départ, c'est une application rapide et des données qui ne se perdent pas.",
    affichage: 'formules',
    offres: [
      {
        niveau: 'simple',
        nom: 'Modélisation',
        description: 'Partir sur de bonnes bases.',
        prix: { min: 75_000, max: 150_000 },
        delai: '2 à 4 jours',
        inclus: [
          'Modèle conceptuel et logique (MCD, MLD)',
          "Jusqu'à 10 tables",
          'Script de création de la base',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Mise en place',
        description: 'Une base prête pour la production.',
        prix: { min: 150_000, max: 300_000 },
        delai: '1 à 2 semaines',
        inclus: [
          'Tout ce que contient Modélisation',
          'Contraintes, index et données de test',
          'Sauvegardes automatiques',
          "Comptes et droits d'accès",
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Migration et optimisation',
        description: 'Vos fichiers Excel ou votre ancienne base, remis à plat.',
        prix: { min: 300_000, max: 500_000 },
        delai: '2 à 4 semaines',
        inclus: [
          'Reprise des données (Excel, ancienne base)',
          'Optimisation des requêtes lentes',
          'Plan de sauvegarde et de restauration testé',
        ],
      },
    ],
    compris: [
      'Schéma de la base remis',
      'Explication à votre équipe',
    ],
  },

  // ────────────────────────────────────────────────────────────
  uiux: {
    accroche: 'Voir votre application avant de la payer : on dessine les écrans, on les teste, puis on développe.',
    affichage: 'formules',
    offres: [
      {
        niveau: 'simple',
        nom: 'Maquette express',
        description: 'Visualiser votre idée avant de la financer.',
        prix: { min: 75_000, max: 150_000 },
        delai: '3 à 5 jours',
        inclus: [
          '3 à 5 écrans',
          'Version téléphone ou ordinateur',
          'Une série de retouches',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Prototype complet',
        description: 'Un prototype cliquable à montrer à vos clients ou à vos investisseurs.',
        prix: { min: 150_000, max: 300_000 },
        delai: '2 semaines',
        inclus: [
          '10 à 20 écrans, téléphone et ordinateur',
          'Prototype cliquable',
          'Deux séries de retouches',
          'Fichiers prêts pour le développement',
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Design system',
        description: 'Pour une équipe ou un produit qui va grandir.',
        prix: { min: 300_000, max: 500_000 },
        delai: '3 à 5 semaines',
        inclus: [
          'Parcours utilisateurs',
          'Plus de 30 écrans',
          'Bibliothèque de composants et charte graphique',
          'Tests avec de vrais utilisateurs',
        ],
      },
    ],
    compris: [
      'Fichiers sources remis',
      'Prototype partageable par lien',
    ],
  },

  // ────────────────────────────────────────────────────────────
  cloud: {
    accroche: 'Votre site ou votre application en ligne, en HTTPS, sur votre nom de domaine, et surveillé.',
    affichage: 'formules',
    offres: [
      {
        niveau: 'simple',
        nom: 'Mise en ligne simple',
        description: 'Un site statique en ligne avec votre nom de domaine.',
        prix: { min: 30_000, max: 75_000 },
        delai: '1 jour',
        inclus: [
          'Hébergement sur Vercel',
          'Nom de domaine branché',
          'HTTPS',
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Application complète',
        description: 'Interface, API et base de données en ligne.',
        prix: { min: 100_000, max: 250_000 },
        delai: '2 à 4 jours',
        inclus: [
          'Interface sur Vercel, API sur Render, base sur Supabase',
          "Variables d'environnement sécurisées",
          'Mise en ligne automatique à chaque mise à jour',
          'HTTPS',
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Serveur et surveillance',
        description: 'Pour les applications qui ne doivent pas tomber.',
        prix: { min: 250_000, max: 500_000 },
        delai: '1 à 2 semaines',
        inclus: [
          'Conteneurs Docker sur un serveur (VPS)',
          'Sauvegardes automatiques',
          'Surveillance et alertes',
          'Migration depuis votre hébergeur actuel',
        ],
      },
    ],
    compris: [
      'Accès administrateur remis',
      'Fiche des accès et des abonnements',
    ],
    note: "Nom de domaine et abonnements d'hébergement payés directement par vous.",
  },

  // ────────────────────────────────────────────────────────────
  n8n: {
    accroche: 'Les tâches que votre équipe refait chaque jour tournent toutes seules : relances, rapports, factures, messages.',
    affichage: 'formules',
    offres: [
      {
        niveau: 'simple',
        nom: 'Un workflow',
        description: 'Une tâche répétitive automatisée.',
        prix: { min: 50_000, max: 120_000 },
        delai: '1 à 3 jours',
        inclus: [
          'Par exemple : formulaire, puis Google Sheets, puis notification',
          'Déclenchement à heure fixe ou par webhook',
          "Alerte en cas d'erreur",
        ],
      },
      {
        niveau: 'intermediaire',
        nom: 'Pack automatisation',
        description: "Plusieurs outils de l'entreprise reliés entre eux.",
        prix: { min: 150_000, max: 300_000 },
        delai: '1 à 2 semaines',
        inclus: [
          '3 à 5 workflows reliés',
          'Relances clients, factures et rapports programmés',
          'Connexion à votre base ou à votre CRM',
          'Documentation des workflows',
        ],
        recommande: true,
      },
      {
        niveau: 'avance',
        nom: 'Agent IA',
        description: 'Un assistant qui répond à vos clients sur WhatsApp.',
        prix: { min: 300_000, max: 500_000 },
        delai: '2 à 4 semaines',
        inclus: [
          'Chatbot WhatsApp avec IA',
          'Prise de commandes et de rendez-vous',
          'Connexion à vos données (catalogue, stock)',
          'Installation de n8n sur votre serveur',
        ],
      },
    ],
    compris: [
      'Workflows remis dans votre compte n8n',
      'Explication à votre équipe',
    ],
    note: 'Abonnements des outils (WhatsApp Business, IA, serveur) payés directement par vous.',
  },
};

/** Aucun montant ne dépasse ce plafond (en FCFA) */
export const PRIX_PLAFOND = 500_000;

/** Le plus petit prix d'un service (affiché sur sa carte) */
export function prixDepart(t: Tarif): number {
  return Math.min(...t.offres.map((o) => o.prix.min));
}

/** Tous les textes d'un tarif (lu par scripts/traduire.mjs) */
export function textesDuTarif(t: Tarif): string[] {
  return [
    t.accroche,
    t.note,
    ...t.compris,
    ...t.offres.flatMap((o) => [o.nom, o.description, o.delai, ...o.inclus]),
  ].filter((s): s is string => !!s);
}
