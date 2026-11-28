// ============================================================
// certifications-section.ts — Section "Certifications"
//
// Chaque certificat est présenté comme l'exécution d'un workflow
// n8n : trois nœuds (formation → évaluation → certificat) reliés
// par des connexions. Quand la carte entre dans l'écran, les nœuds
// "s'exécutent" l'un après l'autre, puis la barre de statut
// affiche l'exécution réussie, l'ID et le lien de vérification.
//
// Deux mises en scène, selon `kind` :
//  - 'n8n' : le workflow n8n décrit ci-dessus
//  - 'fcc' : un défi freeCodeCamp. Un éditeur affiche le certificat
//    sous forme d'objet JavaScript, ligne après ligne, puis le
//    panneau de tests passe chaque test au vert.
//
// Textes : content.ts (certifications). Ajouter un certificat =
// un bloc dans content.ts + une entrée dans `meta` ci-dessous.
// ============================================================

import { AfterViewInit, Component, ElementRef, OnDestroy, computed, inject, signal } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';

/** Un morceau de code coloré : [type de jeton, texte] */
type Token = [kind: 'kw' | 'fn' | 'prop' | 'str' | 'num' | 'punc' | 'com' | 'txt', text: string];

/** Ce qui ne dépend pas de la langue */
interface CertMeta {
  /** Mise en scène de la carte */
  kind: 'n8n' | 'fcc';
  /** Logo de l'organisme (classe .si) dans la barre de statut */
  logo: string;
  /** Carte 'fcc' : lignes de code affichées dans l'éditeur */
  code?: Token[][];
  /** Carte 'fcc' : nom du fichier ouvert */
  file?: string;
  id: string;
  url: string;
  holder: string;
  /** Date ISO pour <time datetime> */
  isoDate: string;
  /** Icône de chaque nœud, dans l'ordre des étapes */
  icons: string[];
}

@Component({
  selector: 'app-certifications-section',
  standalone: true,
  templateUrl: './certifications-section.html',
  styleUrl: './certifications-section.css',
})
export class CertificationsSection implements AfterViewInit, OnDestroy {

  readonly i18n = inject(I18nService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);

  /** Même ordre que certifications.items dans content.ts */
  private readonly meta: CertMeta[] = [
    {
      kind: 'n8n',
      logo: 'si si-n8n',
      id: '32e05ffa63854a40b94f81589f2da64f',
      url: 'https://learn.n8n.io/certificates/32e05ffa63854a40b94f81589f2da64f',
      holder: 'NOUBAM Njassine Adrien',
      isoDate: '2026-11-20',
      icons: ['si si-n8n', 'fa-solid fa-list-check', 'fa-solid fa-award'],
    },
    {
      kind: 'fcc',
      logo: 'si si-freecodecamp',
      file: 'certification.js',
      id: 'fcc-5cee84b0-02d0-4075-92b5-500fa8396308',
      url: 'https://www.freecodecamp.org/certification/fcc-5cee84b0-02d0-4075-92b5-500fa8396308/javascript-v9',
      holder: 'NOUBAM ADRIEN',
      isoDate: '2026-11-27',
      icons: [],
      code: [
        [['kw', 'const'], ['txt', ' certification '], ['punc', '= {']],
        [['prop', '  holder'], ['punc', ': '], ['str', '"NOUBAM ADRIEN"'], ['punc', ',']],
        [['prop', '  track'], ['punc', ': '], ['str', '"JavaScript Developer"'], ['punc', ',']],
        [['prop', '  issuer'], ['punc', ': '], ['str', '"freeCodeCamp"'], ['punc', ',']],
        [['prop', '  hours'], ['punc', ': '], ['num', '300'], ['punc', ',']],
        [['prop', '  exam'], ['punc', ': '], ['str', '"passed"'], ['punc', ',']],
        [['prop', '  date'], ['punc', ': '], ['str', '"2026-11-27"'], ['punc', ',']],
        [['punc', '};']],
        [],
        [['fn', 'submit'], ['punc', '('], ['txt', 'certification'], ['punc', ');']],
      ],
    },
  ];

  /** Certificats triés par date d'obtention, le plus récent en premier
   *  (même sens que le parcours). L'ordre dans content.ts n'a pas d'effet. */
  readonly certs = computed(() =>
    this.i18n
      .t()
      .certifications.items.map((text, i) => ({ ...text, ...this.meta[i] }))
      .sort((a, b) => b.isoDate.localeCompare(a.isoDate)),
  );

  /** Index des cartes déjà "exécutées" (l'animation ne se rejoue pas) */
  readonly ran = signal<ReadonlySet<number>>(new Set());
  /** ID copié récemment (retour visuel sur le bouton) */
  readonly copiedId = signal<string | null>(null);

  private observer?: IntersectionObserver;
  private copyTimer?: ReturnType<typeof setTimeout>;

  ngAfterViewInit(): void {
    const cards = this.host.nativeElement.querySelectorAll<HTMLElement>('.cert-run');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !('IntersectionObserver' in window)) {
      this.ran.set(new Set(Array.from(cards, (_, i) => i)));
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = Number((entry.target as HTMLElement).dataset['index']);
          this.ran.update((set) => new Set(set).add(index));
          this.observer?.unobserve(entry.target);
        }
      },
      { threshold: 0.45 },
    );
    cards.forEach((card) => this.observer!.observe(card));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    clearTimeout(this.copyTimer);
  }

  async copy(id: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(id);
    } catch {
      return; // Presse-papiers indisponible : l'ID reste sélectionnable à la main
    }
    this.copiedId.set(id);
    clearTimeout(this.copyTimer);
    this.copyTimer = setTimeout(() => this.copiedId.set(null), 2000);
  }

  /** "32e05ffa…2da64f" : l'ID complet reste dans le title et le presse-papiers */
  shortId(id: string): string {
    return `${id.slice(0, 8)}…${id.slice(-6)}`;
  }
}
