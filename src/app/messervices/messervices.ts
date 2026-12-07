// ============================================================
// messervices.ts — Section "Mes services"
//
// Anneau de cartes de verre autour d'un objet 3D en particules
// (scène Three.js partagée) qui prend la forme du service de face :
// écran, téléphone, boucle CI/CD, serveurs, base de données…
//
// Deux modes (STAGE_PINNED) :
//  - épinglé (écran large) : la section reste à l'écran, le scroll
//    fait tourner l'anneau (scroll-world/services-fx.ts calcule la
//    place de chaque carte) ; la carte de face montre le détail
//  - liste (mobile, animations réduites) : l'objet 3D au-dessus
//    d'un carrousel horizontal de cartes complètes
// Navigation : flèches ← → (boutons et clavier), clic sur une carte.
// ============================================================

import { AfterViewInit, Component, ElementRef, OnDestroy, computed, inject, signal } from '@angular/core';

import { I18nService } from '../i18n/i18n.service';
import { whenScene } from '../scroll-world/scene-bridge';
import type { ShapeSource } from '../scroll-world/shapes';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, STAGE_PINNED, dispatchStage } from '../scroll-world/stage-events';

/** Ce qui ne dépend pas de la langue (les textes sont dans content.ts) */
interface ServiceMeta {
  icon: string;
  /** Forme de l'objet 3D quand ce service est de face */
  shape: ShapeSource;
  tags: string[];
}

@Component({
  selector: 'app-messervices',
  standalone: true,
  templateUrl: './messervices.html',
  styleUrl: './messervices.css',
})
export class Messervices implements AfterViewInit, OnDestroy {

  readonly i18n = inject(I18nService);
  private host: ElementRef<HTMLElement> = inject(ElementRef);

  /** Mode épinglé (écran large, animations autorisées) ou liste */
  readonly pinned = inject(STAGE_PINNED);

  /** Même ordre que services.items dans content.ts */
  private readonly meta: ServiceMeta[] = [
    { icon: 'fa-solid fa-code', shape: 'monitor', tags: ['Angular', 'React', 'TypeScript'] },
    { icon: 'fa-solid fa-mobile-screen-button', shape: 'phone', tags: ['Ionic', 'Flutter', 'Capacitor'] },
    { icon: 'fa-solid fa-arrows-spin', shape: 'loop', tags: ['GitHub Actions', 'Docker'] },
    { icon: 'fa-solid fa-server', shape: 'servers', tags: ['Spring Boot', 'Node.js', 'JWT'] },
    { icon: 'fa-solid fa-database', shape: 'database', tags: ['PostgreSQL', 'MySQL', 'MongoDB'] },
    { icon: 'fa-solid fa-palette', shape: 'mockup', tags: ['Wireframes', 'Prototypes', 'Design system'] },
    { icon: 'fa-solid fa-cloud-arrow-up', shape: 'cloud', tags: ['Vercel', 'Render', 'Supabase'] },
    { icon: 'si si-n8n', shape: { svg: '/icons/n8n.svg' }, tags: ['n8n', 'Webhooks', 'API'] },
  ];

  readonly services = computed(() =>
    this.i18n.t().services.items.map((text, i) => ({ ...text, ...this.meta[i] })),
  );

  /** Service de face */
  readonly active = signal(0);

  private offScene?: () => void;

  ngAfterViewInit(): void {
    this.section()?.addEventListener(STAGE_ACTIVE_EVENT, this.onActive);
    this.offScene = whenScene((scene) => scene.setMorphShapes('svc', this.meta.map((m) => m.shape)));
  }

  ngOnDestroy(): void {
    this.section()?.removeEventListener(STAGE_ACTIVE_EVENT, this.onActive);
    this.offScene?.();
  }

  /**
   * Aller à un service. Si la chorégraphie est active, elle fait
   * défiler la page et annonce le service une fois arrivée
   * (STAGE_ACTIVE_EVENT) : active() ne change qu'à ce moment-là.
   * Renvoie le service visé.
   */
  goTo(index: number): number {
    const n = this.meta.length;
    const target = (index + n) % n;
    const section = this.section();
    if (!section || !dispatchStage(section, STAGE_GOTO_EVENT, target)) return target;
    this.active.set(target);
    // Liste : on amène la carte au centre du carrousel
    if (!this.pinned()) this.card(target)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    return target;
  }

  next(): number {
    return this.goTo(this.active() + 1);
  }

  prev(): number {
    return this.goTo(this.active() - 1);
  }

  onKey(event: KeyboardEvent): void {
    let target: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') target = this.next();
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') target = this.prev();
    else return;
    event.preventDefault();
    // Le focus suit la carte visée (pas active(), en retard pendant le défilement)
    this.card(target)?.querySelector<HTMLButtonElement>('.svc-card-hit')?.focus({ preventScroll: true });
  }

  /** Le focus clavier sur une carte de l'anneau l'amène de face */
  onFocus(index: number, event: FocusEvent): void {
    if ((event.target as HTMLElement).matches(':focus-visible') && index !== this.active()) this.goTo(index);
  }

  pad(n: number): string {
    return String(n).padStart(2, '0');
  }

  private onActive = (event: Event): void => {
    this.active.set((event as CustomEvent<number>).detail);
  };

  private section(): HTMLElement | null {
    return this.host.nativeElement.querySelector('section');
  }

  private card(index: number): HTMLElement | null {
    return this.host.nativeElement.querySelector(`.svc-card[data-index="${index}"]`);
  }
}
