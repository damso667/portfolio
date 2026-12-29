import { ComponentFixture, TestBed } from '@angular/core/testing';

import { I18nService } from '../i18n/i18n.service';
import { WhatsappButton } from './whatsapp-button';

describe('WhatsappButton', () => {
  let fixture: ComponentFixture<WhatsappButton>;
  let link: HTMLAnchorElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WhatsappButton] }).compileComponents();
    fixture = TestBed.createComponent(WhatsappButton);
    fixture.detectChanges();
    link = fixture.nativeElement.querySelector('a');
  });

  it('ouvre la discussion WhatsApp du bon numéro', () => {
    expect(link.href).toBe('https://wa.me/237640497859');
  });

  it("s'ouvre dans un nouvel onglet, sans donner accès au portfolio", () => {
    expect(link.target).toBe('_blank');
    expect(link.rel).toContain('noopener');
  });

  it('a un nom lisible dans les deux langues', () => {
    const i18n = TestBed.inject(I18nService);
    const depart = i18n.lang();
    i18n.set('fr');
    fixture.detectChanges();
    expect(link.getAttribute('aria-label')).toBe('Discuter avec moi sur WhatsApp');
    i18n.set('en');
    fixture.detectChanges();
    expect(link.getAttribute('aria-label')).toBe('Chat with me on WhatsApp');
    i18n.set(depart);
  });
});
