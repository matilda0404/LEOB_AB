/*
 * Byte av stopp (sida): markerar aktivt kort och menyval, meddelar skärmläsare
 * var bilen är och startar olycksscenen första gången.
 */
import { $, $$ } from './util.js';
import { playSceneOnce } from './scene.js';

/** Stoppens namn som läses upp ("Du är vid: …"). */
const STOP_NAMES = {
  hem: 'Hem',
  om: 'Om LEOB',
  utland: 'Sverige och utlandet',
  akut: 'Olycka',
  tjanster: 'Tjänster',
  fordon: 'Fordon',
  parkering: 'Parkering',
  kontakt: 'Kontakt',
  kontor: 'Kontoret',
};

const cards = $$('.wcard');
const menuLinks = $$('header nav a');
const status = $('#stopStatus');

/** Hör kortet till stoppet med id `stopId` (eget stopp eller listat i data-lit)? */
const cardBelongsTo = (card, stopId) =>
  card.dataset.stop === stopId || (card.dataset.lit || '').split(' ').includes(stopId);

/** Anropas när bilen kommer till ett nytt stopp (eller lämnar alla, stop = null). */
export function onStop(stop) {
  cards.forEach((card) => {
    card.classList.toggle('lit', !!stop && cardBelongsTo(card, stop.id));
  });
  menuLinks.forEach((link) => {
    const on = !!stop && (link.dataset.sec || '').split(' ').includes(stop.id);
    link.classList.toggle('on', on);
    if (on) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  if (stop) {
    // samma text igen (t.ex. efter en körning tillbaka) läses inte upp på nytt
    const text = `Du är vid: ${STOP_NAMES[stop.id]}`;
    if (status && status.textContent !== text) status.textContent = text;
    if (stop.id === 'akut') playSceneOnce();
  }
}
