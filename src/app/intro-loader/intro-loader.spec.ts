import { ComponentFixture, TestBed } from '@angular/core/testing';

import { I18nService } from '../i18n/i18n.service';
import { INTRO_DONE_EVENT, IntroLoader, SESSION_KEY } from './intro-loader';

describe('IntroLoader', () => {
  let fixture: ComponentFixture<IntroLoader>;
  let site: HTMLElement;
  let fins: number;
  let vueAvant: string | null;
  const compter = () => fins++;
  const html = document.documentElement;
  const intro = () => fixture.nativeElement.querySelector('.intro') as HTMLElement | null;

  beforeEach(async () => {
    vueAvant = sessionStorage.getItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    fins = 0;
    window.addEventListener(INTRO_DONE_EVENT, compter);
    site = document.createElement('div');
    site.className = 'app-wrapper';
    document.body.prepend(site);
    await TestBed.configureTestingModule({ imports: [IntroLoader] }).compileComponents();
  });

  afterEach(() => {
    fixture.destroy();
    site.remove();
    document.getElementById('amorce')?.remove();
    window.removeEventListener(INTRO_DONE_EVENT, compter);
    if (vueAvant === null) sessionStorage.removeItem(SESSION_KEY);
    else sessionStorage.setItem(SESSION_KEY, vueAvant);
  });

  const ouvrir = () => {
    fixture = TestBed.createComponent(IntroLoader);
    fixture.detectChanges();
  };

  it("s'affiche à la première ouverture et bloque le site derrière", () => {
    ouvrir();
    expect(intro()).not.toBeNull();
    expect(html.classList).toContain('intro-running');
    expect(site.hasAttribute('inert')).toBeTrue();
    expect(fins).toBe(0);
  });

  it('dessine le logo dans le bon espace de noms SVG', () => {
    ouvrir();
    const lettres = fixture.nativeElement.querySelectorAll('.nom .trace .lettre');
    expect(lettres.length).toBe(7);
    expect(lettres[0] instanceof SVGPathElement).toBeTrue();
  });

  it('ne se rejoue pas dans la même session', () => {
    sessionStorage.setItem(SESSION_KEY, '1');
    ouvrir();
    expect(intro()).toBeNull();
    expect(html.classList).not.toContain('intro-running');
    expect(site.hasAttribute('inert')).toBeFalse();
    expect(fins).toBe(1);
  });

  it("remplace l'amorce de index.html", () => {
    const amorce = document.createElement('div');
    amorce.id = 'amorce';
    document.body.prepend(amorce);
    html.classList.add('intro-amorce');
    ouvrir();
    expect(document.getElementById('amorce')).toBeNull();
    expect(html.classList).not.toContain('intro-amorce');
  });

  it('Échap ouvre le site, une seule fois, et retire le loader', async () => {
    ouvrir();
    for (let i = 0; i < 2; i++) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await new Promise((ok) => setTimeout(ok, 1300));
    fixture.detectChanges();
    expect(fins).toBe(1);
    expect(sessionStorage.getItem(SESSION_KEY)).toBe('1');
    expect(site.hasAttribute('inert')).toBeFalse();
    expect(html.classList).not.toContain('intro-running');
    expect(intro()).toBeNull();
  });

  it("masque la main si son image est introuvable", () => {
    ouvrir();
    const main = fixture.nativeElement.querySelector('.main') as HTMLImageElement;
    main.dispatchEvent(new Event('error'));
    expect(main.style.visibility).toBe('hidden');
  });

  it('annonce le chargement dans les deux langues', () => {
    const i18n = TestBed.inject(I18nService);
    const depart = i18n.lang();
    i18n.set('fr');
    ouvrir();
    const q = () => fixture.nativeElement.querySelector('[role=progressbar]').getAttribute('aria-label');
    expect(q()).toBe('Chargement du portfolio');
    i18n.set('en');
    fixture.detectChanges();
    expect(q()).toBe('Loading the portfolio');
    i18n.set(depart);
  });
});
