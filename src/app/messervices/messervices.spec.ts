import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';

import { Messervices } from './messervices';
import { CONTENT_FR } from '../i18n/content';
import { STAGE_ACTIVE_EVENT, STAGE_GOTO_EVENT, STAGE_PINNED, dispatchStage } from '../scroll-world/stage-events';

function setup(pinned: boolean): ComponentFixture<Messervices> {
  TestBed.configureTestingModule({
    imports: [Messervices],
    providers: [{ provide: STAGE_PINNED, useValue: signal(pinned) }],
  });
  const fixture = TestBed.createComponent(Messervices);
  fixture.detectChanges();
  return fixture;
}

const section = (f: ComponentFixture<Messervices>) =>
  (f.nativeElement as HTMLElement).querySelector('section') as HTMLElement;

const key = (k: string) => new KeyboardEvent('keydown', { key: k, cancelable: true });

describe('Messervices', () => {
  it("8 cartes avec les titres de content.ts, dans l'ordre", () => {
    const f = setup(true);
    const titles = Array.from(f.nativeElement.querySelectorAll('.svc-card .svc-card-title'), (el: Element) => el.textContent!.trim());
    expect(titles).toEqual(CONTENT_FR.services.items.map((s) => s.title));
  });

  it('next() depuis 7 → 0 ; prev() depuis 0 → 7', () => {
    const f = setup(true);
    const c = f.componentInstance;
    c.active.set(7);
    c.next();
    expect(c.active()).toBe(0);
    c.prev();
    expect(c.active()).toBe(7);
  });

  it('ArrowRight → next, ArrowLeft → prev, autre touche ignorée (pas de preventDefault)', () => {
    const f = setup(true);
    const c = f.componentInstance;
    const right = key('ArrowRight');
    c.onKey(right);
    expect(c.active()).toBe(1);
    expect(right.defaultPrevented).toBeTrue();
    c.onKey(key('ArrowLeft'));
    expect(c.active()).toBe(0);
    const other = key('a');
    c.onKey(other);
    expect(c.active()).toBe(0);
    expect(other.defaultPrevented).toBeFalse();
  });

  it('STAGE_ACTIVE_EVENT(3) → active() 3 et carte 3 .is-front', () => {
    const f = setup(true);
    dispatchStage(section(f), STAGE_ACTIVE_EVENT, 3);
    f.detectChanges();
    expect(f.componentInstance.active()).toBe(3);
    const front = f.nativeElement.querySelectorAll('.svc-card.is-front') as NodeListOf<HTMLElement>;
    expect(front.length).toBe(1);
    expect(front[0].dataset['index']).toBe('3');
  });

  it('goTo intercepté → active() inchangé ; non intercepté → active() = i', () => {
    const f = setup(true);
    const c = f.componentInstance;
    const stop = (e: Event) => e.preventDefault();
    section(f).addEventListener(STAGE_GOTO_EVENT, stop);
    c.goTo(4);
    expect(c.active()).toBe(0);
    section(f).removeEventListener(STAGE_GOTO_EVENT, stop);
    c.goTo(4);
    expect(c.active()).toBe(4);
  });

  it('ArrowRight intercepté par la chorégraphie → le focus passe quand même à la carte suivante', () => {
    const f = setup(true);
    document.body.appendChild(f.nativeElement);
    const stop = (e: Event) => e.preventDefault();
    section(f).addEventListener(STAGE_GOTO_EVENT, stop);
    f.componentInstance.onKey(key('ArrowRight'));
    const focused = document.activeElement?.closest('.svc-card') as HTMLElement | null;
    expect(focused?.dataset['index']).toBe('1');
    f.nativeElement.remove();
  });

  it('plus de bouton pause ni de barre de progression', () => {
    const f = setup(true);
    expect(f.nativeElement.querySelector('[aria-pressed]')).toBeNull();
    expect(f.nativeElement.querySelector('.svc-progress')).toBeNull();
  });

  it('chaque carte a un bouton accessible nommé avec le service', () => {
    const f = setup(false);
    const hits = f.nativeElement.querySelectorAll('.svc-card-hit') as NodeListOf<HTMLButtonElement>;
    expect(hits.length).toBe(8);
    expect(hits[0].getAttribute('aria-label')).toContain(CONTENT_FR.services.items[0].title);
  });
});
