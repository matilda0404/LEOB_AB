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
  Y,
  baseZoom,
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

/** Sätter kortets x i både CARDS och DOM. */
function setCardX(id, x) {
  CARDS[id][0] = x;
  byId(id).style.left = x + 'px';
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
    Object.assign(byId(id).style, {
      left: x + 'px',
      top: y + 'px',
      width: w + 'px',
      minHeight: h + 'px',
    });
  }
  if (innerWidth >= 900) return;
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
    CARDS[id][0] = x;
    CARDS[id][1] = y;
    CARDS[id][2] = w;
    Object.assign(byId(id).style, {
      left: x + 'px',
      top: y + 'px',
      width: w + 'px',
      minHeight: '0px',
    });
  }
}

/** Laptop (900–1199): egna lägen och bredder för några kort. */
export function applyLaptop() {
  if (innerWidth < 900 || innerWidth >= 1200) return;
  document.documentElement.style.setProperty('--z', baseZoom());
  const LAPTOP = {
    'c-hem': [1893, 700, 580],
    'c-om': [2390, 2290, 650],
    'c-utland': [1893, 3240, 590],
    'c-kontakt': [3500, 600, 600],
    'c-akut': [3400, 3395, 640],
  };
  for (const id in LAPTOP) {
    const [x, y, w] = LAPTOP[id];
    CARDS[id][0] = x;
    CARDS[id][1] = y;
    CARDS[id][2] = w;
    Object.assign(byId(id).style, { left: x + 'px', top: y + 'px', width: w + 'px' });
  }
  measureHeights();
  anchorAkut();
}

/** Platta 700–899: hero-texten börjar vid innehållsbredden (650 px). */
export function applyTablet() {
  const vw = innerWidth;
  if (vw < 700 || vw >= 900) return;
  const z = baseZoom();
  const x = Math.round(2400 + ((vw - 650) / 2 - vw / 2) / z);
  setCardX('c-hem', x);
}

/** Under 1200 px: Om-kortets högerkant linjerar mot menyns högerkant. */
export function applyOm() {
  const vw = innerWidth;
  if (vw >= 1200) return;
  const right = contentRight();
  if (right == null) return;
  const z = baseZoom();
  const camX = vw < 700 ? MOBILE_HOME_X : vw < 900 ? 2400 : 2500;
  setCardX('c-om', Math.round(screenToWorldX(camX, right, z) - CARDS['c-om'][2]));
}

/** Om-kortet centreras lodrätt kring y=2600 (mobil lite lägre). */
export function centerOm() {
  const el = byId('c-om');
  const h = el.offsetHeight;
  if (!h) return;
  const y = Math.round(2600 - h / 2 + (innerWidth < 700 ? 93 : 0));
  el.style.top = y + 'px';
  CARDS['c-om'][1] = y;
  CARDS['c-om'][3] = h;
}

/** Desktop/laptop: olyckskortets nederkant står vid y=3878 (ovanför vägen). */
function anchorAkut() {
  if (innerWidth < 900) return;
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
  if (innerWidth < 900) return;
  const left = contentLeft();
  if (left == null) return;
  setCardX('c-fordon', Math.round(screenToWorldX(1553, left, baseZoom())));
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
  const X = 4110; // kontorets vänsterkant
  const WIDTH = 740; // kontorets bredd
  const GAP = 16;
  const BOTTOM = 1056;
  if (!cards.length) return false;

  if (innerWidth < 900) {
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
  CARDS['c-kontakt'][1] = top;
  contact.style.top = top + 'px';
  CARDS['c-kontakt'][0] = Math.round(X - (ROAD_GAP + SHADOW) - contact.offsetWidth);
  contact.style.left = CARDS['c-kontakt'][0] + 'px';
  cards.forEach((card, i) =>
    Object.assign(card.style, {
      left: X + i * (w + GAP) + 'px',
      top: top + 'px',
      minHeight: h + 'px',
    }),
  );

  let officeMoved = false;
  if (state.officeY !== top) {
    state.officeY = top;
    officeMoved = true;
  }

  // slutläge: smala kort i rad under kontorets fönster (de vidgas vid inzoomning)
  const CARD_W = 168;
  const CARD_GAP = 12;
  const startX = 4440 - (3 * CARD_W + 2 * CARD_GAP) / 2;
  cards.forEach((card, i) => {
    card.style.top = top + 400 + 'px';
    card.style.width = CARD_W + 'px';
    card.style.left = startX + i * (CARD_W + CARD_GAP) + 'px';
  });
  return officeMoved;
}

/** Mobil: kort och skyltar på vänster sida linjerar mot innehållets vänsterkant (358 px-bredden). */
export function alignMobile() {
  if (innerWidth >= 700) return;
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
    const el = byId(id);
    if (!el || !CARDS[id]) return;
    setCardX(id, alignX(camX));
  });

  // olyckskortet går ut till menyns högerkant; tjänstekortet slutar före vägen (x=4300)
  const rightWorld = screenToWorldX(MOBILE_TJANSTER_X, contentRight() ?? innerWidth - 16, z);
  const leftWorld = alignX(MOBILE_TJANSTER_X);
  CARDS['c-akut'][2] = Math.round(rightWorld - leftWorld);
  byId('c-akut').style.width = CARDS['c-akut'][2] + 'px';
  const tjY = Y(4380);
  const tjW = Math.round(4300 - 75 - leftWorld);
  CARDS['c-tjanster'][0] = leftWorld;
  CARDS['c-tjanster'][1] = tjY;
  CARDS['c-tjanster'][2] = tjW;
  Object.assign(byId('c-tjanster').style, {
    left: leftWorld + 'px',
    top: tjY + 'px',
    width: tjW + 'px',
  });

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
