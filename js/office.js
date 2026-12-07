/*
 * Inzoomning på kontoret i slutet av Kontakt-vägen: kameran zoomar in på
 * personkorten och bakgrunden dämpas (klasserna ofz/ofz2 på body).
 */
import { $, byId, contentRight } from './util.js';
import { firstS } from './geometry.js';
import { routes } from './routes.js';
import { state, officeY } from './state.js';

const world = byId('world');
const backButton = byId('ofBack');

/** Sträckan där bilen parkerar framför kontoret. */
export const officeParkS = () => firstS(routes.K, (p) => p.x > 4400 && p.y <= officeY() + 300);

/** "Tillbaka till vägen"-knappen linjerar mot menyns högerkant. */
export function positionBackButton() {
  const right = contentRight();
  if (right != null) backButton.style.right = Math.max(12, innerWidth - right) + 'px';
}

export function openOffice() {
  positionBackButton();
  if (state.officeOpen) return;
  state.officeOpen = true;
  state.officeBusy = true;
  state.officeCam = true;
  state.targetS = officeParkS();
  document.body.classList.add('ofz');
  world.style.willChange = 'auto'; // skarp text vid inzoomning
  state.officeCardKey = null;
  // vänta tills bilen parkerat, visa sedan korten (ofz2)
  const token = ++state.officeToken;
  (function check() {
    if (token !== state.officeToken || !state.officeOpen) return;
    if (officeParkS() - state.s < 3) {
      state.officeBusy = false;
      document.body.classList.add('ofz2');
    } else {
      setTimeout(check, 120);
    }
  })();
}

/** Stänger inzoomningen. back = true: bilen kör tillbaka till Kontakt-stoppet. */
export function closeOffice(back) {
  if (!state.officeOpen) return;
  state.officeOpen = false;
  state.officeBusy = false;
  state.officeCam = false;
  state.officeToken++;
  $('#driver').classList.remove('on', 'step');
  document.body.classList.remove('ofz', 'ofz2');
  setTimeout(() => {
    if (!state.officeOpen) world.style.willChange = 'transform';
  }, 1800);
  if (back === true) state.officeReturn = true;
}
