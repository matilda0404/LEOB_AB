/*
 * Byte av stopp (sida): markerar aktivt kort och menyval, meddelar skärmläsare
 * var bilen är och startar olycksscenen första gången.
 */
import { $, $$ } from './util.js';
import { playSceneOnce } from './scene.js';
import { CHOICES, signButtons } from './signs.js';

/**
 * Stoppens namn: `name` läses upp ("Du är vid: …"), `map` är den kortare etiketten
 * på helskärmskartan om den skiljer sig. Ordningen är kartetiketternas ordning.
 */
export const STOP_NAMES = {
  hem: { name: 'Hem' },
  om: { name: 'Om LEOB', map: 'Om oss' },
  utland: { name: 'Sverige och utlandet', map: 'Sverige & utlandet' },
  akut: { name: 'Olycka' },
  tjanster: { name: 'Tjänster' },
  fordon: { name: 'Fordon' },
  parkering: { name: 'Parkering' },
  kontakt: { name: 'Kontakt' },
  kontor: { name: 'Kontoret' },
};

/** Etiketten för stoppet på helskärmskartan. */
export const mapLabel = (id) => STOP_NAMES[id].map ?? STOP_NAMES[id].name;

/** Fokus till rubriken i stoppets kort, utan scroll (rubriken blir fokuserbar från JS). */
export function focusStopHeading(id) {
  const heading = $(`[data-stop="${id}"] :is(h1, h2)`);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

const cards = $$('.wcard');
const menuLinks = $$('header nav a');
const status = $('#stopStatus');

/** Hör kortet till stoppet med id `stopId` (eget stopp eller listat i data-lit)? */
const cardBelongsTo = (card, stopId) =>
  card.dataset.stop === stopId || (card.dataset.lit || '').split(' ').includes(stopId);

/** Menyvalets stopp (data-sec) som stoppet hör till, t.ex. akut → [akut, tjanster]. */
const pageOf = (stopId) =>
  (
    menuLinks.find((link) => (link.dataset.sec || '').split(' ').includes(stopId))?.dataset.sec ||
    ''
  )
    .split(' ')
    .filter(Boolean);

/**
 * Skyltar som leder till sidan man redan är på döljs (klass .here). Uppdateras bara vid
 * ett stopp, så skyltarna inte blinkar till under körning.
 */
function hideSignsToCurrentPage(stopId) {
  const page = pageOf(stopId);
  for (const key in CHOICES) {
    const el = signButtons[key];
    if (!el) continue;
    const here = page.includes(CHOICES[key].target);
    el.classList.toggle('here', here);
    el.toggleAttribute('aria-hidden', here);
    if (here) el.tabIndex = -1;
    else el.removeAttribute('tabindex');
  }
}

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
    hideSignsToCurrentPage(stop.id);
    // samma text igen (t.ex. efter en körning tillbaka) läses inte upp på nytt
    const text = `Du är vid: ${STOP_NAMES[stop.id].name}`;
    if (status && status.textContent !== text) status.textContent = text;
    if (stop.id === 'akut') playSceneOnce();
  }
}
