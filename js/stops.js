/*
 * Byte av stopp (sida): markerar aktivt kort och menyval, fyller mobilens
 * bottenpanel (#sheet) och startar olycksscenen första gången.
 */
import { $, $$ } from './util.js';
import { PARKING_ORDER, VEHICLES } from './vehicles.js';
import { playSceneOnce } from './scene.js';
import { state } from './state.js';

/** Mobil/platta: kopierar aktuellt korts innehåll till bottenpanelen. */
export function fillSheet(stop, keepScroll) {
  const sheet = $('#sheet');
  if (!state.compact) return;
  if (!stop) return;
  const card = document.querySelector(`[data-stop="${stop.id}"]`);
  if (!card) return;
  let html = card.innerHTML;
  if (stop.id === 'parkering') {
    // knappar för att välja fordon (motsvarar att klicka på de parkerade fordonen)
    const buttons = PARKING_ORDER.map((id) => {
      const active = id === state.driving || (id === 'slap' && state.hitched);
      return `<button class="btn small ${active ? '' : 'ghost'}" data-pick="${id}">${VEHICLES[id].name}</button>`;
    }).join('');
    html += `<div class="row" style="margin-top:12px">${buttons}</div>`;
  }
  sheet.innerHTML = html;
  if (!keepScroll) sheet.scrollTop = 0;
}

/** Anropas när bilen kommer till ett nytt stopp (eller lämnar alla, stop = null). */
export function onStop(stop) {
  $$('.wcard').forEach((card) => {
    const lit =
      !!stop &&
      (card.dataset.stop === stop.id || (card.dataset.lit || '').split(' ').includes(stop.id));
    card.classList.toggle('lit', lit);
  });
  $$('header nav a').forEach((link) => {
    link.classList.toggle('on', !!stop && (link.dataset.sec || '').split(' ').includes(stop.id));
  });
  fillSheet(stop);
  if (stop && stop.id === 'akut') playSceneOnce();
}
