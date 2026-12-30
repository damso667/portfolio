// ============================================================
// intro-loader.ts — Ouverture QALF DEV
//
// La signature de fin des vidéos, jouée en ouverture du site :
//  1. La lumière trace le Q. Son arc suit le VRAI chargement
//     (polices, photo du hero, main, scène 3D)
//  2. À 100 %, elle file dans la queue du Q et écrit QALF DEV
//  3. « Vie sur vous ! », et la main salue
//  4. « Le Trait » balaie l'écran de haut en bas et découvre le site
//
//  - Se joue une seule fois par session (sessionStorage)
//  - Peut être passée (bouton, Échap, Entrée, Espace, clic)
//  - Animations réduites : mêmes étapes, en simples fondus
//  - Ne bloque jamais le site : un fichier absent ou trop lent
//    n'arrête pas l'ouverture (voir ATTENTE_MAX)
//  - Pendant l'intro, la classe .intro-running sur <html> met en
//    pause les animations du site (voir styles.css)
//
// Avant Angular, src/index.html affiche déjà le début de l'arc
// (#amorce) ; ce composant reprend le tracé là où il en est.
// ============================================================

import {
  AfterViewInit, Component, ElementRef, HostListener, NgZone, OnDestroy, OnInit, ViewChild, inject, signal,
} from '@angular/core';
import { gsap } from 'gsap';

import { I18nService } from '../i18n/i18n.service';
import { whenScene } from '../scroll-world/scene-bridge';
import { LETTRES, Q, VIE_SUR_VOUS } from './marque';

// Événement global écouté par le hero pour lancer ses effets
export const INTRO_DONE_EVENT = 'intro-done';

/** Aussi lue par le script de src/index.html */
export const SESSION_KEY = 'portfolio-intro-seen';

/** Au-delà (ms), on ouvre le site même si tout n'est pas chargé */
const ATTENTE_MAX = 6000;
/** Durée minimale (s) d'un tour complet de l'arc, si tout est déjà en cache */
const TOUR_MIN = 1.1;

// Courbes de la charte des vidéos : entrée, caméra (aucun rebond)
const ENTREE = 'expo.out';
const CAMERA = 'power2.inOut';
const CAMERA_CSS = 'cubic-bezier(0.65, 0, 0.35, 1)';
/** Le site s'installe derrière la signature immobile, puis le trait le découvre (ms) */
const INSTALLATION = 260;

@Component({
  selector: 'app-intro-loader',
  standalone: true,
  templateUrl: './intro-loader.html',
  styleUrl: './intro-loader.css',
})
export class IntroLoader implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('racine') racine?: ElementRef<HTMLElement>;

  readonly visible = signal(false);
  readonly i18n = inject(I18nService);
  private zone = inject(NgZone);

  readonly q = Q;
  readonly lettres = LETTRES;
  readonly vieSurVous = VIE_SUR_VOUS;

  private readonly reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  private charge = 0;   // chargement réel (0 → 1)
  private avance = 0;   // chargement affiché, qui rattrape le réel
  private temps = 0;
  private sortie = false;
  private annonce = false;
  private detruit = false;
  private film?: gsap.core.Timeline;
  private finScene?: () => void;
  private timers: ReturnType<typeof setTimeout>[] = [];

  ngOnInit(): void {
    if (this.dejaVue()) {
      this.retirerAmorce();
      this.announceDone();
      return;
    }
    this.visible.set(true);
    document.documentElement.classList.add('intro-running');
  }

  ngAfterViewInit(): void {
    if (!this.racine) return;
    this.avance = this.retirerAmorce();
    this.bloquerSite(true);

    // Tout tourne hors de la zone Angular : pas de change detection à chaque frame
    this.zone.runOutsideAngular(() => {
      this.centrerQ();
      window.addEventListener('resize', this.centrerQ);
      this.afficher();
      this.suivreChargement();
      gsap.ticker.add(this.avancer);
    });
  }

  ngOnDestroy(): void {
    this.detruit = true;
    this.nettoyer();
    this.bloquerSite(false);
    document.documentElement.classList.remove('intro-running');
  }

  // ── Raccourcis clavier : Échap / Entrée / Espace pour passer ──
  @HostListener('document:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (!this.visible() || this.sortie) return;
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.skip();
    }
  }

  skip(): void {
    this.zone.runOutsideAngular(() => this.sortir(0));
  }

  // ============================================================
  // 1. CHARGEMENT — l'arc du Q
  // ============================================================

  /** Chaque élément prêt fait avancer l'arc de sa part */
  private suivreChargement(): void {
    const pret = (part: number) => () => { this.charge = Math.min(1, this.charge + part); };

    // Le code du site est déjà là, sinon on ne serait pas ici
    pret(0.25)();
    document.fonts.ready.then(pret(0.2), pret(0.2));
    this.image('/photo-adrien.webp').then(pret(0.2));
    this.image('/marque/main-vie.webp').then(pret(0.1));
    new Promise<void>((ok) => { this.finScene = whenScene(() => ok()); }).then(pret(0.25));

    this.timers.push(setTimeout(() => (this.charge = 1), ATTENTE_MAX));
  }

  /** Attend une image ; une erreur compte comme « prête » (on ne bloque pas) */
  private image(src: string): Promise<void> {
    const img = new Image();
    img.src = src;
    return img.decode().catch(() => undefined);
  }

  /** À chaque frame : l'arc affiché rattrape le chargement réel, sans à-coup */
  private avancer = (_t: number, delta: number): void => {
    const dt = Math.min(delta, 64) / 1000;
    this.temps += dt;

    const complet = this.charge > 0.999;
    // En attente d'un fichier : l'arc continue de glisser un peu, sans jamais mentir de beaucoup
    const cible = complet ? 1 : this.charge + (1 - this.charge) * 0.12;
    const vitesse = Math.min(1, this.temps / 0.35) / TOUR_MIN;
    const pas = Math.max(0, cible - this.avance) * (1 - Math.exp(-8 * dt));

    this.avance += Math.min(pas, vitesse * dt);
    if (complet && 1 - this.avance < 0.004) this.avance = 1;
    this.afficher();

    if (this.avance === 1) {
      gsap.ticker.remove(this.avancer);
      this.signer();
    }
  };

  private afficher(): void {
    const el = this.racine!.nativeElement;
    const p = this.avance;
    el.style.setProperty('--p', p.toFixed(4));

    // La tête lumineuse, au bout de l'arc (de -45° sur 270°, sens inverse des aiguilles)
    const a = ((-45 - p * 270) * Math.PI) / 180;
    this.placerTete(64 + 43 * Math.cos(a), 64 + 43 * Math.sin(a));

    const pct = Math.round(p * 100);
    el.querySelector('.pourcent')!.textContent = String(pct);
    // Par dizaines pour les lecteurs d'écran : pas une annonce par frame
    el.querySelector('.q')!.setAttribute('aria-valuenow', String(pct === 100 ? 100 : Math.floor(pct / 10) * 10));
  }

  private placerTete(x: number, y: number): void {
    this.racine!.nativeElement.querySelector('.tete')!.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  }

  /** Pendant le chargement, le Q est seul au centre de l'écran */
  private centrerQ = (): void => {
    if (this.film || this.reduit || !this.racine) return;
    const el = this.racine.nativeElement;
    const signature = el.querySelector<HTMLElement>('.signature')!;
    const q = el.querySelector<HTMLElement>('.q')!;
    gsap.set(signature, { y: (signature.offsetHeight - q.offsetHeight) / 2 });
  };

  // ============================================================
  // 2 et 3. SIGNATURE — QALF DEV, « Vie sur vous ! », la main
  // ============================================================
  private signer(): void {
    const $ = gsap.utils.selector(this.racine!.nativeElement);
    const tl = gsap.timeline({ onComplete: () => this.sortir(INSTALLATION) });
    this.film = tl;

    if (this.reduit) {
      gsap.set($('.queue, .lettre'), { strokeDashoffset: 0 });
      gsap.set($('.trace'), { stroke: '#f4f4f1' });
      gsap.set($('.lueur'), { opacity: 0.25 });
      tl.to($('.pourcent, .tete, .piste'), { opacity: 0, duration: 0.3 }, 0)
        .to($('.queue, .lettre, .vie, .main'), { opacity: 1, duration: 0.5 }, 0.1)
        .to({}, { duration: 1.3 });
      return;
    }

    // La lumière file dans la queue du Q
    const tete = { x: 94.4, y: 94.4 };
    tl.to($('.pourcent'), { opacity: 0, duration: 0.2, ease: 'none' }, 0)
      .to($('.piste'), { opacity: 0, duration: 0.3 }, 0)
      .set($('.queue'), { opacity: 1 }, 0)
      .to($('.queue'), { strokeDashoffset: 0, duration: 0.3, ease: ENTREE }, 0)
      .to(tete, { x: 109, y: 109, duration: 0.3, ease: ENTREE, onUpdate: () => this.placerTete(tete.x, tete.y) }, 0)
      .to($('.tete'), { opacity: 0, duration: 0.25 }, 0.15)
      // La signature monte à sa place pendant que le nom s'écrit
      .to($('.signature'), { y: 0, duration: 0.95, ease: CAMERA }, 0.1);

    // Chaque lettre existe deux fois : sa lueur et son trait
    const [lueurs, traits] = [$('.nom .lueur .lettre'), $('.nom .trace .lettre')];
    traits.forEach((trait, i) => {
      const t = 0.22 + i * 0.075;
      tl.set([lueurs[i], trait], { opacity: 1 }, t)
        .to([lueurs[i], trait], { strokeDashoffset: 0, duration: 0.55, ease: CAMERA }, t);
    });

    // La lumière retombe : le logo devient blanc
    tl.to($('.trace'), { stroke: '#f4f4f1', duration: 0.8, ease: ENTREE }, 1)
      .to($('.lueur'), { opacity: 0.25, duration: 0.9, ease: 'power2.out' }, 1)
      .fromTo($('.vie'),
        { opacity: 0, y: 28, scale: 0.92, filter: 'blur(8px)' },
        { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.7, ease: ENTREE, immediateRender: false }, 0.95)
      .fromTo($('.main'),
        { opacity: 0, y: 44, scale: 0.72, rotation: -14 },
        { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.65, ease: ENTREE, immediateRender: false }, 1.15)
      // Elle salue
      .to($('.main'), { keyframes: { rotation: [0, 7, -5, 3, 0] }, duration: 0.95, ease: 'sine.inOut' }, 1.6);
  }

  // ============================================================
  // 4. SORTIE — « Le Trait » découvre le site
  // ============================================================
  private sortir(delai: number): void {
    if (this.sortie || !this.racine) return;
    this.sortie = true;
    this.nettoyer();
    try { sessionStorage.setItem(SESSION_KEY, '1'); } catch { /* mode privé */ }

    const el = this.racine.nativeElement;
    el.style.pointerEvents = 'none';
    // fill 'both' : pendant le délai, tout reste à sa place de départ
    const options: KeyframeAnimationOptions = { duration: 850, delay: delai, easing: CAMERA_CSS, fill: 'both' };

    // Web Animations sur transform : le balayage reste fluide même si
    // la mise en place du site (GSAP, 3D) occupe le fil principal
    let fin: Animation;
    if (this.reduit) {
      fin = el.animate({ opacity: [1, 0] }, { ...options, duration: 400 });
    } else {
      const [rideau, scene, trait] = ['.rideau', '.scene', '.trait'].map((s) => el.querySelector<HTMLElement>(s)!);
      fin = rideau.animate({ transform: ['translateY(0)', 'translateY(100%)'] }, options);
      scene.animate({ transform: ['translateY(0)', 'translateY(-100%)'] }, options);
      trait.animate({ transform: ['translateY(0)', `translateY(${el.clientHeight}px)`] }, options);
      trait.animate({ opacity: [0, 1, 1, 0], offset: [0, 0.2, 0.8, 1] }, { ...options, easing: 'linear' });
    }

    // Juste après : les animations ci-dessus sont déjà confiées au navigateur
    this.timers.push(setTimeout(() => this.announceDone(), 40));
    fin.onfinish = () => {
      if (!this.detruit) this.zone.run(() => this.visible.set(false));
    };
  }

  private announceDone(): void {
    if (this.annonce) return;
    this.annonce = true;
    this.bloquerSite(false);
    document.documentElement.classList.remove('intro-running');
    window.dispatchEvent(new CustomEvent(INTRO_DONE_EVENT));
  }

  // ============================================================
  // OUTILS
  // ============================================================

  /** Retire l'amorce de index.html et renvoie où en était son arc (0 → 1) */
  private retirerAmorce(): number {
    const amorce = document.getElementById('amorce');
    const arc = amorce?.querySelector('.amorce-arc');
    const reste = arc ? parseFloat(getComputedStyle(arc).strokeDashoffset) : 1;
    document.documentElement.classList.remove('intro-amorce');
    amorce?.remove();
    return Number.isFinite(reste) ? Math.min(0.25, Math.max(0, 1 - reste)) : 0;
  }

  /** Le site derrière l'intro n'est ni cliquable ni atteignable au clavier */
  private bloquerSite(bloque: boolean): void {
    document.querySelector('.app-wrapper')?.toggleAttribute('inert', bloque);
  }

  private dejaVue(): boolean {
    try {
      return sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  }

  private nettoyer(): void {
    gsap.ticker.remove(this.avancer);
    this.film?.kill();
    this.finScene?.();
    window.removeEventListener('resize', this.centrerQ);
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
}
