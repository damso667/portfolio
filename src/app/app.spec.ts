import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('le bouton de thème change le thème, son icône et le choix enregistré', async () => {
    const html = document.documentElement;
    const avant = { theme: html.getAttribute('data-theme'), choix: localStorage.getItem('portfolio-theme') };
    localStorage.setItem('portfolio-theme', 'dark');
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const bouton = fixture.nativeElement.querySelector('.hud-theme') as HTMLButtonElement;
    expect(bouton.querySelector('.fa-moon')).toBeTruthy();

    bouton.click();
    for (let i = 0; i < 100 && (html.dataset['theme'] !== 'light' || html.dataset['bascule']); i++) {
      await new Promise((r) => setTimeout(r, 30));
    }
    expect(html.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('portfolio-theme')).toBe('light');
    expect(bouton.querySelector('.fa-sun')).toBeTruthy();

    if (avant.theme) html.setAttribute('data-theme', avant.theme);
    else html.removeAttribute('data-theme');
    if (avant.choix) localStorage.setItem('portfolio-theme', avant.choix);
    else localStorage.removeItem('portfolio-theme');
  });
});
