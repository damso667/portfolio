// ============================================================
// whatsapp-button.ts — Bouton WhatsApp flottant
//
// Toujours visible en bas à droite. Un clic ouvre une discussion
// avec Adrien : l'application sur téléphone, WhatsApp Web ou
// l'application de bureau sur ordinateur.
//
// La place qu'il occupe est réservée par --wa-space (styles.css) :
// les commandes placées en bas à droite se décalent d'autant.
// ============================================================

import { Component, inject } from '@angular/core';
import { I18nService } from '../i18n/i18n.service';

/** Numéro au format international, chiffres seuls (237 = Cameroun) */
export const WHATSAPP_NUMBER = '237640497859';

@Component({
  selector: 'app-whatsapp-button',
  standalone: true,
  templateUrl: './whatsapp-button.html',
  styleUrls: ['./whatsapp-button.css'],
})
export class WhatsappButton {
  readonly i18n = inject(I18nService);
  readonly url = `https://wa.me/${WHATSAPP_NUMBER}`;
}
