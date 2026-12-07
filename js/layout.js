/*
 * Innehållskorten i världen: positioner per skärmstorlek och linjering mot
 * logotypen/menyn så att korten hamnar i innehållets kanter på skärmen.
 */
import {
  IS_MOBILE,
  MOBILE_HOME_X,
  MOBILE_AKUT_X,
  MOBILE_TJANSTER_X,
  STRETCH_Y,
  FORDON_CUT_Y,
  OFFICE,
  Y,
  baseZoom,
  homeCamX,
  isCompact,
  isDesktop,
  isLaptop,
  isMobile,
  screenToWorldX,
} from './config.js';
import { $$, byId, contentLeft, contentRight } from './util.js';
import { state } from './state.js';
import { CHOICES, signButtons, SIGN_SCALE } from './signs.js';

/** Kortens rektanglar i världen: [x, y, bredd, höjd]. Höjden mäts upp efter rendering. */
export const CARDS = {
  'c-hem': [1530, 700, 700, 620],
  'c-om': [2390, 2380, 680, 0],
  'c-utland': [1530, 3240, 640, 440],
  'c-akut': [3280, 3510, 640, 360],
  'c-tjanster': [3750, 4250, 700, 610],
  'c-fordon': [1000, 4240, 780, 0],
  'c-kontakt': [3180, 600, 880, 0],
  'c-lot': [1042, 5160, 620, 84],
};

/**
 * Placerar ett kort: uppdaterar CARDS och kortets stil. Bara angivna värden ändras.
 * minHeight påverkar bara stilen (höjden i CARDS mäts upp separat).
 */
export function placeCard(id, { x, y, w, minHeight }) {
  const rect = CARDS[id];
  const style = byId(id).style;
  if (x !== undefined) {
    rect[0] = x;
    style.left = x + 'px';
  }
  if (y !== undefined) {
    rect[1] = y;
    style.top = y + 'px';
  }
  if (w !== undefined) {
    rect[2] = w;
    style.width = w + 'px';
  }
  if (minHeight !== undefined) style.minHeight = minHeight + 'px';
}

/** Uppdaterar höjden i CARDS från DOM (parkeringsskylten har fast höjd). */
function measureHeights() {
  for (const id in CARDS) {
    const el = byId(id);
    if (id !== 'c-lot' && el.offsetHeight) CARDS[id][3] = el.offsetHeight;
  }
}

/** Grundplacering vid sidladdning (desktop, sedan mobil/platta). */
export function positionCards() {
  for (const id in CARDS) {
    const [x, y, w, h] = CARDS[id];
    placeCard(id, { x, y, w, minHeight: h });
  }
  if (!isCompact()) return;
  // mobil/platta: [x, y, bredd]
  const SMALL = {
    'c-hem': [2040, 700, 480],
    'c-om': [2230, 2420, 600],
    'c-utland': [2030, 3020, IS_MOBILE ? 600 : 395],
    'c-akut': [3780, 2990, IS_MOBILE ? 740 : 520],
    'c-tjanster': [3790, 4130, IS_MOBILE ? 560 : 590],
    'c-fordon': [1280, 4240, 520],
    'c-kontakt': [3600, 600, 470],
    'c-lot': [1042, 5160, 620],
  };
  for (const id in SMALL) {
    const [x, y0, w] = SMALL[id];
    let y = y0;
    if (IS_MOBILE) {
      // mobil: följ den utsträckta världen (några kort har egna lägen)
      if (id === 'c-fordon') y = Y(FORDON_CUT_Y) + 10;
      else if (id === 'c-utland') y = 3520;
      else if (id === 'c-akut') y = y0 + STRETCH_Y + 220;
      else y = Y(y0);
    }
    placeCard(id, { x, y, w, minHeight: 0 });
  }
}

/** Laptop (900–1199): egna lägen och bredder för några kort. */
export function applyLaptop() {
  if (!isLaptop()) return;
  const LAPTOP = {
    'c-hem': [1893, 700, 580],
    'c-om': [2390, 2290, 650],
    'c-utland': [1893, 3240, 590],
    'c-kontakt': [3500, 600, 600],
    'c-akut': [3400, 3395, 640],
  };
  for (const id in LAPTOP) {
    const [x, y, w] = LAPTOP[id];
    placeCard(id, { x, y, w });
  }
  measureHeights();
  anchorAkut();
}

/** Platta 700–899: hero-texten börjar vid innehållsbredden (650 px). */
export function applyTablet() {
  if (isMobile() || !isCompact()) return;
  const vw = innerWidth;
  const z = baseZoom();
  placeCard('c-hem', { x: Math.round(2400 + ((vw - 650) / 2 - vw / 2) / z) });
}

/** Under 1200 px: Om-kortets högerkant linjerar mot menyns högerkant. */
export function applyOm() {
  if (isDesktop()) return;
  const right = contentRight();
  if (right == null) return;
  const x = screenToWorldX(homeCamX(), right, baseZoom()) - CARDS['c-om'][2];
  placeCard('c-om', { x: Math.round(x) });
}

/** Om-kortet centreras lodrätt kring y=2600 (mobil lite lägre). */
export function centerOm() {
  const el = byId('c-om');
  const h = el.offsetHeight;
  if (!h) return;
  const y = Math.round(2600 - h / 2 + (isMobile() ? 93 : 0));
  el.style.top = y + 'px';
  CARDS['c-om'][1] = y;
  CARDS['c-om'][3] = h;
}

/** Desktop/laptop: olyckskortets nederkant står vid y=3878 (ovanför vägen). */
function anchorAkut() {
  if (isCompact()) return;
  const el = byId('c-akut');
  const h = el.offsetHeight;
  if (!h) return;
  const y = 3878 - h;
  el.style.top = y + 'px';
  CARDS['c-akut'][1] = y;
  CARDS['c-akut'][3] = h;
}

/** Mäter alla kort och förankrar de som beror på sin höjd. */
export function measureCards() {
  measureHeights();
  anchorAkut();
  centerOm();
}

/** CSS-variabeln --z (används för att hålla text skarp i rätt storlek). */
export function applyZ() {
  document.documentElement.style.setProperty('--z', baseZoom());
}

/** Från 900 px: Fordon-kortet börjar vid logotypens vänsterkant. */
export function alignFordon() {
  if (isCompact()) return;
  const left = contentLeft();
  if (left == null) return;
  placeCard('c-fordon', { x: Math.round(screenToWorldX(1553, left, baseZoom())) });
}

/**
 * Personkorten (.pcard) vid kontoret.
 * Mobil/platta: staplade nedifrån ovanför vägen. Desktop: tre i rad ovanpå
 * kontoret; kontaktkortet hamnar till vänster och kontorets y följer med.
 * @returns {boolean} true om kontorets y ändrades (världen behöver ritas om)
 */
export function layoutPeople() {
  const contact = byId('c-kontakt');
  if (contact && contact.offsetHeight) CARDS['c-kontakt'][3] = contact.offsetHeight;
  const cards = $$('.pcard');
  const X = OFFICE.x;
  const WIDTH = OFFICE.w;
  const GAP = 16;
  const BOTTOM = 1056;
  if (!cards.length) return false;

  if (isCompact()) {
    let y = BOTTOM;
    for (let i = cards.length - 1; i >= 0; i--) {
      const card = cards[i];
      Object.assign(card.style, { left: X + 'px', width: WIDTH + 'px' });
      y -= card.offsetHeight;
      card.style.top = y + 'px';
      y -= GAP;
    }
    return false;
  }

  // mät korten i tredjedelsbredd och ge alla samma höjd
  const w = (WIDTH - 2 * GAP) / 3;
  cards.forEach((card) => {
    card.style.width = w + 'px';
    card.style.minHeight = '0px';
  });
  const h = Math.max(...cards.map((card) => card.offsetHeight));

  // kontaktkortet står till vänster om kontoret, med nederkanten strax ovanför vägen
  const ROAD_Y = 1330;
  const ROAD_GAP = 14;
  const SHADOW = 16;
  const top = Math.round(ROAD_Y - ROAD_GAP - SHADOW - contact.offsetHeight);
  placeCard('c-kontakt', {
    x: Math.round(X - (ROAD_GAP + SHADOW) - contact.offsetWidth),
    y: top,
  });
  cards.forEach((card) => {
    card.style.minHeight = h + 'px';
  });

  let officeMoved = false;
  if (state.officeY !== top) {
    state.officeY = top;
    officeMoved = true;
  }

  // slutläge: smala kort i rad under kontorets fönster (de vidgas vid inzoomning)
  const CARD_W = 168;
  const CARD_GAP = 12;
  const startX = OFFICE.roadX - (3 * CARD_W + 2 * CARD_GAP) / 2;
  cards.forEach((card, i) => {
    card.style.top = top + 400 + 'px';
    card.style.width = CARD_W + 'px';
    card.style.left = startX + i * (CARD_W + CARD_GAP) + 'px';
  });
  return officeMoved;
}

/** Mobil: kort och skyltar på vänster sida linjerar mot innehållets vänsterkant (358 px-bredden). */
export function alignMobile() {
  if (!isMobile()) return;
  const left = contentLeft();
  if (left == null) return;
  const z = baseZoom();
  const alignX = (camX) => Math.round(screenToWorldX(camX, left, z));

  [
    ['c-hem', MOBILE_HOME_X],
    ['c-utland', MOBILE_HOME_X],
    ['c-akut', MOBILE_AKUT_X],
    ['c-tjanster', MOBILE_TJANSTER_X],
    ['c-fordon', 1700],
    ['c-kontakt', 4016],
  ].forEach(([id, camX]) => {
    if (!byId(id) || !CARDS[id]) return;
    placeCard(id, { x: alignX(camX) });
  });

  // olyckskortet går ut till menyns högerkant; tjänstekortet slutar före vägen (x=4300)
  const rightWorld = screenToWorldX(MOBILE_TJANSTER_X, contentRight() ?? innerWidth - 16, z);
  const leftWorld = alignX(MOBILE_TJANSTER_X);
  placeCard('c-akut', { w: Math.round(rightWorld - leftWorld) });
  placeCard('c-tjanster', { x: leftWorld, y: Y(4380), w: Math.round(4300 - 75 - leftWorld) });

  // vänsterpilarna (Fordon) linjerar mot samma kant
  [
    ['R2F', MOBILE_HOME_X],
    ['J4F', MOBILE_TJANSTER_X],
  ].forEach(([key, camX]) => {
    const c = CHOICES[key];
    const el = signButtons[key];
    if (!c || !el || !c.rect) return;
    const boxLeft = alignX(camX) - 8 * SIGN_SCALE;
    c.at[0] = Math.round(boxLeft + c.postX);
    el.style.left = boxLeft + 'px';
    c.rect.x = boxLeft;
  });
}
