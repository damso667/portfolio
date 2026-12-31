// ============================================================
// service-modal.ts — Fenêtre des prix d'un service
//
// S'ouvre au clic sur une carte de la section Services. Deux
// présentations (donnees/tarifs.ts) :
//  - 'modeles'  : modèles d'applications et prix de fabrication
//  - 'formules' : grille par niveau de difficulté
// Chaque offre a son bouton « Demander ce devis » : WhatsApp
// s'ouvre avec un message déjà écrit (service + offre).
//
// Même mécanique que la fenêtre des projets (project-modal.ts) :
// <dialog> natif, Échap et clic sur le fond ferment, le focus
// revient sur la carte.
// ============================================================

import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

import { PROJETS } from '../../donnees/projets';
import type { Niveau, Offre, Prix, Tarif } from '../../donnees/tarifs';
import { CONTACT_PREFILL_EVENT, OPEN_PROJECT_EVENT } from '../../evenements';
import { I18nService } from '../../i18n/i18n.service';
import { WHATSAPP_NUMBER } from '../../whatsapp-button/whatsapp-button';

/** Ce que la section Services passe à la fenêtre (textes déjà traduits) */
export interface ServiceView {
  title: string;
  icon: string;
  tarif: Tarif;
}

const NIVEAUX: Niveau[] = ['simple', 'intermediaire', 'avance', 'expert'];

@Component({
  selector: 'app-service-modal',
  standalone: true,
  templateUrl: './service-modal.html',
  styleUrl: './service-modal.css',
})
export class ServiceModal implements AfterViewInit, OnDestroy {

  readonly service = input.required<ServiceView>();
  readonly closed = output<void>();

  readonly i18n = inject(I18nService);

  @ViewChild('dialog', { static: true }) private dialog!: ElementRef<HTMLDialogElement>;

  readonly t = computed(() => this.i18n.t().pricing);
  readonly isModels = computed(() => this.service().tarif.affichage === 'modeles');

  /** « Délai : » en français (espace insécable), « Lead time: » en anglais */
  readonly colon = computed(() => (this.i18n.lang() === 'fr' ? '\u00a0: ' : ': '));

  /** Graduations de la jauge de difficulté */
  readonly steps = [1, 2, 3, 4];

  /** Les offres prêtes à afficher : prix formaté, lien WhatsApp, exemple */
  readonly offers = computed(() =>
    this.service().tarif.offres.map((offre) => ({
      ...offre,
      rank: NIVEAUX.indexOf(offre.niveau) + 1,
      price: this.price(offre.prix),
      whatsapp: this.whatsapp(offre),
      example: offre.exemple ? this.project(offre.exemple) : null,
    })),
  );

  /** Projet à montrer pour tout le service (le studio vidéo…) */
  readonly showcase = computed(() => {
    const id = this.service().tarif.projet;
    return id ? this.project(id) : null;
  });

  readonly whatsappAll = computed(() => this.whatsapp());

  readonly closing = signal(false);
  private previousOverflow = '';

  ngAfterViewInit(): void {
    const html = document.documentElement;
    this.previousOverflow = html.style.overflow;
    html.style.overflow = 'hidden';
    this.dialog.nativeElement.showModal();
  }

  ngOnDestroy(): void {
    document.documentElement.style.overflow = this.previousOverflow;
    if (this.dialog.nativeElement.open) this.dialog.nativeElement.close();
  }

  // ── Fermeture animée (bouton, Échap, clic sur le fond) ──
  /** `then` : à faire une fois la fenêtre fermée (ouvrir un projet…) */
  close(then?: () => void): void {
    if (this.closing()) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.closing.set(true);
    setTimeout(() => {
      this.dialog.nativeElement.close();
      this.closed.emit();
      // Un tick plus tard : après le retour du focus sur la carte, sinon
      // il reprendrait le focus donné au formulaire ou au projet
      if (then) setTimeout(then);
    }, reduce ? 0 : 200);
  }

  onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog.nativeElement) this.close();
  }

  /** Ferme, puis ouvre la fenêtre du projet donné en exemple */
  openProject(id: string): void {
    this.close(() => window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: id })));
  }

  /** Ferme, puis descend au formulaire de contact avec le sujet déjà écrit */
  writeForm(): void {
    const subject = this.t().formSubject.replace('{service}', this.service().title);
    this.close(() => window.dispatchEvent(new CustomEvent(CONTACT_PREFILL_EVENT, { detail: subject })));
  }

  // ── Mise en forme ──
  private price(prix: Prix): { prefix: string; amount: string; suffix: string } {
    const t = this.t();
    const fmt = new Intl.NumberFormat(this.i18n.lang() === 'fr' ? 'fr-FR' : 'en-US');
    return {
      prefix: prix.max ? '' : t.from,
      amount: prix.max ? `${fmt.format(prix.min)} – ${fmt.format(prix.max)}` : fmt.format(prix.min),
      suffix: prix.parMois ? `FCFA ${t.perMonth}` : 'FCFA',
    };
  }

  /** Lien WhatsApp avec un message déjà écrit (le service, et l'offre si donnée) */
  private whatsapp(offre?: Offre): string {
    const t = this.t();
    const service = this.service().title;
    const text = offre
      ? t.waOffer.replace('{service}', service).replace('{offre}', offre.nom)
      : t.waService.replace('{service}', service);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  }

  private project(id: string): { id: string; title: string } | null {
    const p = PROJETS.find((x) => x.id === id);
    return p ? { id, title: this.i18n.tr(p.titre) } : null;
  }
}
