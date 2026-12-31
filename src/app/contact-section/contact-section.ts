// ============================================================
// contact-section.component.ts — Section "Entrons en contact"
//
// Rôle :
//  - Afficher un formulaire de contact (Nom, Email, Sujet, Message)
//  - Envoyer le message directement par email via EmailJS
//    (aucun backend nécessaire)
//  - Afficher l'état d'envoi (chargement, succès, erreur)
//  - Afficher les liens vers les réseaux sociaux et l'email direct
//  - Recevoir un sujet déjà écrit depuis la fenêtre des prix d'un
//    service (CONTACT_PREFILL_EVENT) : on descend au formulaire
//
// ⚠️ CONFIGURATION REQUISE :
//  Remplace les 3 constantes EMAILJS_* ci-dessous par tes propres
//  identifiants obtenus sur https://www.emailjs.com
//  → Voir le guide d'installation fourni avec ce composant.
// ============================================================

import { Component, HostListener, inject } from '@angular/core';
import { CONTACT_PREFILL_EVENT } from '../evenements';
import { I18nService } from '../i18n/i18n.service';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';

// Déclaration du SDK EmailJS chargé via CDN dans index.html
declare const emailjs: any;

// ── Interface décrivant les données du formulaire ──
interface ContactForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

// ── États possibles de l'envoi du formulaire ──
type SendStatus = 'idle' | 'sending' | 'success' | 'error';

@Component({
  selector: 'app-contact-section',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './contact-section.html',
  styleUrls: ['./contact-section.css'],
})
export class ContactSectionComponent {

  readonly i18n = inject(I18nService);

  // ============================================================
  // CONFIGURATION EMAILJS
  // ============================================================
  // 1. Crée un compte gratuit sur https://www.emailjs.com
  // 2. Ajoute un service email (ex: Gmail) → copie le SERVICE_ID
  // 3. Crée un template d'email → copie le TEMPLATE_ID
  // 4. Dans "Account" → "General" → copie ta PUBLIC_KEY
  //
  // Le guide complet est fourni dans le fichier EMAILJS_SETUP.md
  // ============================================================
  private readonly EMAILJS_SERVICE_ID  = 'service_senhbyg';
  private readonly EMAILJS_TEMPLATE_ID = 'template_iragdms';
  private readonly EMAILJS_PUBLIC_KEY  = 'REi58AEadkPdDseHv';

  // ── Modèle du formulaire (lié via ngModel) ──
  formData: ContactForm = {
    name: '',
    email: '',
    subject: '',
    message: '',
  };

  // ── État actuel de l'envoi ──
  sendStatus: SendStatus = 'idle';

  // ── Message d'erreur éventuel à afficher ──
  errorMessage = '';

  // ── Informations de contact direct ──
  contactInfo = [
    { icon: 'fa-solid fa-envelope',     labelKey: 'emailLabel',    value: 'njassineadrien@gmail.com', link: 'mailto:njassineadrien@gmail.com' },
    { icon: 'fa-solid fa-location-dot', labelKey: 'locationLabel', value: '',                         link: '' },
  ] as const;

  socialLinks = [
    { label: 'GitHub',   icon: 'fa-brands fa-github',      url: 'https://github.com/damso667',                         ariaKey: 'socialGithub' },
    { label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', url: 'https://linkedin.com/in/adrien-njassine-0b75a839a', ariaKey: 'socialLinkedin' },
    { label: 'TikTok',   icon: 'fa-brands fa-tiktok',      url: 'https://www.tiktok.com/@qalfdev',                     ariaKey: 'socialTiktok' },
    { label: 'Facebook', icon: 'fa-brands fa-facebook-f',  url: 'https://www.facebook.com/profile.php?id=61594694219637', ariaKey: 'socialFacebook' },
  ] as const;

  /** Depuis la fenêtre des prix : sujet prérempli, puis on descend au formulaire */
  @HostListener('window:' + CONTACT_PREFILL_EVENT, ['$event'])
  onPrefill(event: Event): void {
    this.formData.subject = (event as CustomEvent<string>).detail;
    const section = document.getElementById('contact');
    if (!section) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Même décalage que la navigation (header-component.ts)
    const offset = window.matchMedia('(max-width: 768px)').matches ? 28 : 96;
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - offset, behavior: reduce ? 'auto' : 'smooth' });
    const name = document.getElementById('name');
    if (name) this.focusWhenShown(name, document.activeElement);
  }

  /**
   * Le formulaire est masqué (visibility: hidden) jusqu'à son animation
   * d'entrée : on retente le focus à chaque image, jusqu'à ~3 s.
   * On abandonne si le visiteur a mis le focus ailleurs entre-temps.
   */
  private focusWhenShown(el: HTMLElement, start: Element | null, frames = 180): void {
    if (document.activeElement !== start || frames <= 0) return;
    el.focus({ preventScroll: true });
    if (document.activeElement !== el) requestAnimationFrame(() => this.focusWhenShown(el, start, frames - 1));
  }

  /**
   * Soumet le formulaire via EmailJS.
   * @param form - Référence au NgForm pour validation et reset
   */
  onSubmit(form: NgForm): void {
    // Vérifie que le formulaire est valide avant d'envoyer
    if (form.invalid) {
      Object.values(form.controls).forEach((control) => control.markAsTouched());
      return;
    }

    this.sendStatus = 'sending';
    this.errorMessage = '';

    // Vérifie que le SDK EmailJS est bien chargé (script CDN dans index.html)
    if (typeof emailjs === 'undefined') {
      this.sendStatus = 'error';
      this.errorMessage = this.i18n.t().contact.errService;
      return;
    }

    // ── Paramètres envoyés au template EmailJS ──
    // Ces noms (from_name, from_email, etc.) doivent correspondre
    // aux variables {{from_name}} etc. utilisées dans ton template EmailJS.
    const templateParams = {
      from_name:  this.formData.name,
      from_email: this.formData.email,
      subject:    this.formData.subject,
      message:    this.formData.message,
    };

    // ── Appel à l'API EmailJS ──
    emailjs
      .send(this.EMAILJS_SERVICE_ID, this.EMAILJS_TEMPLATE_ID, templateParams, this.EMAILJS_PUBLIC_KEY)
      .then(() => {
        this.sendStatus = 'success';
        this.resetForm(form);

        setTimeout(() => {
          if (this.sendStatus === 'success') this.sendStatus = 'idle';
        }, 5000);
      })
      .catch((error: any) => {
        console.error('Erreur EmailJS :', error);
        this.sendStatus = 'error';
        this.errorMessage = this.i18n.t().contact.errSend;
      });
  }

  /**
   * Réinitialise le formulaire après un envoi réussi.
   */
  private resetForm(form: NgForm): void {
    this.formData = { name: '', email: '', subject: '', message: '' };
    form.resetForm();
  }
}