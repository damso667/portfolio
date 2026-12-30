// ============================================================
// certifications-section.ts — Section "Certifications"
//
// Vitrine : à gauche, le logo de l'organisme dessiné en
// particules 3D (scène Three.js partagée) ; à droite, un panneau
// de verre avec le certificat. Au scroll (section épinglée, voir
// scroll-world/cert-fx.ts), le logo éclate et se reforme en le
// certificat suivant, et le panneau change ligne par ligne.
//
// Deux modes (STAGE_PINNED) :
//  - épinglé : un seul panneau visible, pastilles pour naviguer
//  - liste (mobile, animations réduites) : tous les panneaux
//    empilés ; le logo 3D suit le panneau au centre de l'écran
//
// Textes : content.ts (certifications). Ajouter un certificat =
// un bloc dans content.ts + une entrée dans `meta` ci-dessous
// (+ le logo SVG de l'organisme dans public/icons/).
// ============================================================

import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { gsap } from 'gsap';

import { I18nService } from '../i18n/i18n.service';
import { whenScene } from '../scroll-world/scene-bridge';
import type { ShapeSource } from '../scroll-world/shapes';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, STAGE_PINNED, dispatchStage } from '../scroll-world/stage-events';

/** Ce qui ne dépend pas de la langue */
interface CertMeta {
  /** Logo de l'organisme ou du sujet (classe .si) affiché dans le panneau */
  logo: string;
  /** Forme des particules 3D (même logo, en SVG) */
  shape: ShapeSource;
  id: string;
  url: string;
  holder: string;
  /** Date ISO pour <time datetime> et le tri */
  isoDate: string;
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

  /** Mode épinglé (écran large, animations autorisées) ou liste */
  readonly pinned = inject(STAGE_PINNED);

  /** Même ordre que certifications.items dans content.ts */
  private readonly meta: CertMeta[] = [
    {
      logo: 'si si-n8n',
      shape: { svg: '/icons/n8n.svg' },
      id: '32e05ffa63854a40b94f81589f2da64f',
      url: 'https://learn.n8n.io/certificates/32e05ffa63854a40b94f81589f2da64f',
      holder: 'NOUBAM Njassine Adrien',
      isoDate: '2026-11-20',
    },
    {
      logo: 'si si-freecodecamp',
      shape: { svg: '/icons/freecodecamp.svg' },
      id: 'fcc-5cee84b0-02d0-4075-92b5-500fa8396308',
      url: 'https://www.freecodecamp.org/certification/fcc-5cee84b0-02d0-4075-92b5-500fa8396308/javascript-v9',
      holder: 'NOUBAM ADRIEN',
      isoDate: '2026-11-27',
    },
    {
      // Agents IA : un robot, pour ne pas répéter le nuage Google Cloud
      logo: 'si si-robot',
      shape: { svg: '/icons/robot.svg' },
      id: '530e71d1-95c1-4205-bfc1-c9eeee571004',
      url: 'https://www.credly.com/badges/530e71d1-95c1-4205-bfc1-c9eeee571004',
      holder: 'Adrien Noubam',
      isoDate: '2026-12-30',
    },
    {
      logo: 'si si-googlecloud',
      shape: { svg: '/icons/googlecloud.svg' },
      id: '3d0ca5b0-9e53-4a0e-9274-e7bceb48f7c7',
      url: 'https://www.credly.com/badges/3d0ca5b0-9e53-4a0e-9274-e7bceb48f7c7',
      holder: 'Adrien Noubam',
      isoDate: '2026-12-30',
    },
  ];

  /** Certificats triés par date d'obtention, le plus récent en premier (à date égale, le dernier ajouté) */
  readonly certs = computed(() =>
    this.i18n
      .t()
      .certifications.items.map((text, i) => ({ ...text, ...this.meta[i] }))
      .reverse()
      .sort((a, b) => b.isoDate.localeCompare(a.isoDate)),
  );

  /** Certificat demandé (scroll, pastilles) */
  readonly active = signal(0);
  /** Certificat affiché dans le panneau (suit `active` après la transition) */
  readonly shown = signal(0);
  /** ID copié récemment (retour visuel sur le bouton) */
  readonly copiedId = signal<string | null>(null);

  private copyTimer?: ReturnType<typeof setTimeout>;
  private swap?: gsap.core.Timeline;
  private offScene?: () => void;

  constructor() {
    effect(() => {
      const target = this.active();
      untracked(() => this.transitionTo(target));
    });
  }

  ngAfterViewInit(): void {
    this.section()?.addEventListener(STAGE_ACTIVE_EVENT, this.onActive);
    this.offScene = whenScene((scene) => scene.setMorphShapes('cert', this.certs().map((c) => c.shape)));
  }

  ngOnDestroy(): void {
    this.section()?.removeEventListener(STAGE_ACTIVE_EVENT, this.onActive);
    this.offScene?.();
    this.swap?.kill();
    clearTimeout(this.copyTimer);
  }

  /** Aller à un certificat : la chorégraphie fait défiler la page si elle est active */
  goTo(index: number): void {
    const section = this.section();
    if (!section || !dispatchStage(section, STAGE_GOTO_EVENT, index)) return;
    this.active.set(index);
    if (!this.pinned()) this.panel(index)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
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

  pad(n: number): string {
    return String(n).padStart(2, '0');
  }

  private onActive = (event: Event): void => {
    this.active.set((event as CustomEvent<number>).detail);
  };

  /**
   * Change le panneau affiché. En mode épinglé : les lignes du
   * panneau courant sortent (flou + montée), puis celles du suivant
   * entrent une à une. Une nouvelle demande interrompt la précédente.
   */
  private transitionTo(target: number): void {
    this.swap?.kill();
    this.swap = undefined;
    const from = this.shown();
    if (target === from) {
      // Transition interrompue sur place : on rend au panneau son état normal
      const lines = this.lines(from);
      if (lines.length) gsap.set(lines, { clearProps: 'all' });
      return;
    }
    if (!this.pinned()) {
      this.shown.set(target);
      return;
    }

    const outgoing = this.lines(from);
    const incoming = this.lines(target);
    this.swap = gsap
      .timeline({ onComplete: () => (this.swap = undefined) })
      .to(outgoing, { autoAlpha: 0, y: -16, filter: 'blur(6px)', duration: 0.35, stagger: 0.03, ease: 'power2.in' })
      .add(() => {
        gsap.set(outgoing, { clearProps: 'all' });
        gsap.set(incoming, { autoAlpha: 0, y: 20, filter: 'blur(6px)' });
        this.shown.set(target);
      })
      .to(incoming, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.6, stagger: 0.05, ease: 'expo.out', clearProps: 'all' });
  }

  private section(): HTMLElement | null {
    return this.host.nativeElement.querySelector('section');
  }

  private panel(index: number): HTMLElement | null {
    return this.host.nativeElement.querySelector(`.cert-panel[data-index="${index}"]`);
  }

  private lines(index: number): HTMLElement[] {
    return Array.from(this.panel(index)?.querySelectorAll<HTMLElement>('[data-line]') ?? []);
  }
}
