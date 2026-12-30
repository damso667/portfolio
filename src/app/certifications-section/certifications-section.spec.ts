import { ComponentFixture, TestBed, fakeAsync, flushMicrotasks, tick } from '@angular/core/testing';
import { signal } from '@angular/core';

import { CertificationsSection } from './certifications-section';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, STAGE_PINNED, dispatchStage } from '../scroll-world/stage-events';

function setup(pinned: boolean): ComponentFixture<CertificationsSection> {
  TestBed.configureTestingModule({
    imports: [CertificationsSection],
    providers: [{ provide: STAGE_PINNED, useValue: signal(pinned) }],
  });
  const fixture = TestBed.createComponent(CertificationsSection);
  fixture.detectChanges();
  return fixture;
}

const section = (f: ComponentFixture<CertificationsSection>) =>
  (f.nativeElement as HTMLElement).querySelector('section') as HTMLElement;

describe('CertificationsSection', () => {
  it('un panneau par certificat, le plus récent en premier, et à date égale le dernier ajouté', () => {
    const f = setup(false);
    const names = Array.from(f.nativeElement.querySelectorAll('.cert-panel .cert-name'), (el: Element) => el.textContent!.trim());
    expect(names.length).toBe(4);
    expect(names[0]).toContain('DevOps');
    expect(names[1]).toContain('Agent Development Kit');
    expect(names[2]).toContain('JavaScript');
    expect(names[3]).toContain('n8n');
  });

  it('chaque certificat a son propre logo, dans le panneau et en particules', () => {
    const certs = setup(false).componentInstance.certs();
    expect(new Set(certs.map((c) => c.logo)).size).toBe(certs.length);
    expect(new Set(certs.map((c) => JSON.stringify(c.shape))).size).toBe(certs.length);
  });

  it("chaque panneau a un lien Vérifier vers l'URL du certificat, target _blank, rel noopener", () => {
    const f = setup(false);
    const links = f.nativeElement.querySelectorAll('.cert-panel a.cert-verify') as NodeListOf<HTMLAnchorElement>;
    expect(links.length).toBe(4);
    expect(links[0].href).toContain('credly.com/badges/3d0ca5b0');
    expect(links[1].href).toContain('credly.com/badges/530e71d1');
    expect(links[2].href).toContain('freecodecamp.org/certification/');
    expect(links[3].href).toContain('learn.n8n.io/certificates/');
    links.forEach((a) => {
      expect(a.target).toBe('_blank');
      expect(a.rel).toContain('noopener');
    });
  });

  it('autant de pastilles que de certificats, aria-current sur la première', () => {
    const f = setup(true);
    const dots = f.nativeElement.querySelectorAll('.cert-dot') as NodeListOf<HTMLButtonElement>;
    expect(dots.length).toBe(4);
    expect(dots[0].getAttribute('aria-current')).toBe('true');
    expect(dots[1].getAttribute('aria-current')).toBeNull();
  });

  it('mode épinglé : seul le panneau affiché est accessible, les autres sont inertes', () => {
    const f = setup(true);
    const panels = f.nativeElement.querySelectorAll('.cert-panel') as NodeListOf<HTMLElement>;
    expect(panels[0].classList).toContain('is-shown');
    expect(panels[0].hasAttribute('inert')).toBeFalse();
    expect(panels[1].hasAttribute('inert')).toBeTrue();
  });

  it('mode liste : aucun panneau inerte', () => {
    const f = setup(false);
    const panels = f.nativeElement.querySelectorAll('.cert-panel') as NodeListOf<HTMLElement>;
    panels.forEach((p) => expect(p.hasAttribute('inert')).toBeFalse());
  });

  it('STAGE_ACTIVE_EVENT(1) sur la section → active() === 1', () => {
    const f = setup(false);
    dispatchStage(section(f), STAGE_ACTIVE_EVENT, 1);
    expect(f.componentInstance.active()).toBe(1);
  });

  it('goTo non intercepté → active() change ; intercepté (preventDefault) → active() inchangé', () => {
    const f = setup(false);
    f.componentInstance.goTo(1);
    expect(f.componentInstance.active()).toBe(1);

    const stop = (e: Event) => e.preventDefault();
    section(f).addEventListener(STAGE_GOTO_EVENT, stop);
    f.componentInstance.goTo(0);
    expect(f.componentInstance.active()).toBe(1);
    section(f).removeEventListener(STAGE_GOTO_EVENT, stop);
  });

  it('deux changements rapides (1 puis 0) en mode épinglé → shown() finit à 0', async () => {
    const f = setup(true);
    const c = f.componentInstance;
    c.goTo(1);
    f.detectChanges();
    c.goTo(0);
    f.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 1600));
    f.detectChanges();
    expect(c.shown()).toBe(0);
    const shown = f.nativeElement.querySelector('.cert-panel.is-shown') as HTMLElement;
    expect(shown.dataset['index']).toBe('0');
  });

  it('copy() met copiedId puis le remet à null après 2 s', fakeAsync(() => {
    const f = setup(false);
    spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    f.componentInstance.copy('abc');
    flushMicrotasks();
    expect(f.componentInstance.copiedId()).toBe('abc');
    tick(2000);
    expect(f.componentInstance.copiedId()).toBeNull();
  }));
});
