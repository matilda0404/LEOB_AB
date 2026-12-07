/*
 * Kameran: räknar ut var den ska titta (målpunkt och zoom) och flyttar världen.
 * I scrolläge är kameran vågrätt låst per "sida" och följer bilen lodrätt så
 * att aktuellt kort syns. Under automatisk körning tittar den framåt längs vägen.
 */
import {
  HEADER_H,
  MOBILE_HOME_X,
  MOBILE_AKUT_X,
  MOBILE_TJANSTER_X,
  WORLD_W,
  WORLD_H,
  Y,
  baseZoom,
} from './config.js';
import { $, $$, byId, contentLeft, contentRight, toRad } from './util.js';
import { routes } from './routes.js';
import { CHOICES } from './signs.js';
import { CARDS } from './layout.js';
import { LOT } from './parkingLot.js';
import { SCENE } from './scene.js';
import { state, officeY } from './state.js';

const world = byId('world');

/** Fönstrets mått, zoom och skärmpunkten (ax, ay) som kameran centrerar på (mitten under sidhuvudet). */
export function viewport() {
  const vw = innerWidth;
  const vh = innerHeight;
  state.compact = vw < 900;
  if (state.zoom == null) state.zoom = baseZoom();
  return { vw, vh, z: state.zoom, ax: vw / 2, ay: HEADER_H + (vh - HEADER_H) / 2, visH: vh };
}

/** Vägslut → korsning. */
const END_NODE = { B: 'RB2', F: 'RB3', T: 'J4', K: 'Kend', ring: 'RB1' };

/** Korsningen bilen står vid (inom 60 px från vägens slut), annars null. */
export function nodeNow() {
  if (state.mode !== 'scroll') return null;
  if (routes[state.route].length - state.s > 60) return null;
  return END_NODE[state.route] || null;
}

const rect = (x, y, w, h) => ({ x, y, w, h });

/** Kort som hör till respektive stopp (stopp som har ett eget fall listas inte). */
const STOP_CARD = { om: 'c-om', utland: 'c-utland', tjanster: 'c-tjanster', fordon: 'c-fordon' };

/** Rektanglar (världskoordinater) som kameran ska försöka visa just nu. */
function focusRects() {
  const card = (id) => {
    const [x, y, w, h] = CARDS[id];
    return rect(x, y, w, h);
  };
  if (state.parkAnim) return [LOT, rect(1880, Y(5200), 180, 220)];
  const node = nodeNow();
  if (node === 'RB2') return [CHOICES.R2F.rect, CHOICES.R2T.rect];
  if (node === 'RB3') return [CHOICES.R3S.rect, CHOICES.R3T.rect];
  if (node === 'J4') return [CHOICES.J4F.rect];
  if (!state.curStop) return null;
  switch (state.curStop.id) {
    case 'hem': {
      if (state.route === 'B') return null;
      const [hx, , hw, hh] = CARDS['c-hem'];
      return [innerWidth < 700 ? rect(hx, 1100, hw, hh) : card('c-hem'), CHOICES.K.rect];
    }
    case 'akut':
      return state.compact
        ? [card('c-akut'), rect(SCENE.x - 300, SCENE.y - 150, 700, 240)]
        : [card('c-akut'), rect(SCENE.x - 300, SCENE.y - 150, 1000, 400)];
    case 'parkering':
      return [LOT];
    case 'kontakt':
      return state.compact
        ? [card('c-kontakt')]
        : [card('c-kontakt'), rect(4110, officeY(), 740, 250)];
    case 'kontor':
      return [rect(4110, officeY() - 20, 740, 1660 - officeY())];
    default:
      return [card(STOP_CARD[state.curStop.id])];
  }
}

/** Kamerans vågräta låsning per sida: [hem, fordon, tjänster, kontakt]. */
function lockPositions() {
  if (state.compact) {
    return {
      home: innerWidth < 700 ? MOBILE_HOME_X : 2400,
      fordon: 1700,
      tjanster: innerWidth < 700 ? MOBILE_TJANSTER_X : 4200,
      kontakt: 4016,
    };
  }
  if (innerWidth < 1200) return { home: 2500, fordon: 1553, tjanster: 4016, kontakt: 4100 };
  return { home: 2400, fordon: 1553, tjanster: 4016, kontakt: 4016 };
}

/** Vågrät kameraposition för bilens läge p. */
function lockedX(lock, p) {
  const node = nodeNow();
  if (node === 'RB1' || node === 'RB2') return lock.home;
  if (node === 'RB3') return lock.fordon;
  if (node === 'J4') return lock.tjanster;
  if (node === 'Kend') return lock.kontakt;
  if (p.x >= 3112 && p.y < 2500) return lock.kontakt;
  if (p.y < Y(3975) && p.x < 3112) return lock.home;
  if (p.x < 2780) return lock.fordon;
  if (innerWidth < 700) return p.x < 4150 && p.y < Y(4100) ? MOBILE_AKUT_X : MOBILE_TJANSTER_X;
  return lock.tjanster;
}

/**
 * Inzoomat på kontoret: rymmer personkorten. På desktop breddas korten till
 * innehållets bredd och linjerna från fönstren dras om till kortens mitt.
 */
function officeTarget(v, bz) {
  const oy = officeY();
  const cards = $$('.pcard');
  const y0 = oy + 140;
  let y1 = oy + 360;
  cards.forEach((card) => {
    if (card.offsetHeight) y1 = Math.max(y1, card.offsetTop + card.offsetHeight + 10);
  });
  const zoom = Math.min(
    (v.vw - 40) / (innerWidth < 900 ? 740 : 560),
    (v.vh - HEADER_H - 40) / (y1 - y0),
    3,
  );
  if (innerWidth >= 900) {
    const left = contentLeft() ?? v.vw * 0.11;
    const right = contentRight() ?? v.vw - left;
    const gap = 14 / zoom;
    const w = ((right - left) / zoom - 2 * gap) / 3;
    const x0 = 4440 + (left - v.vw / 2) / zoom;
    const key = Math.round(w * 10);
    cards.forEach((card, i) => {
      card.style.width = w + 'px';
      card.style.left = x0 + i * (w + gap) + 'px';
    });
    // utjämna kortens höjd bara när bredden faktiskt ändrats
    if (state.officeCardKey !== key) {
      state.officeCardKey = key;
      cards.forEach((card) => {
        card.style.height = '';
      });
      const h = Math.max(...cards.map((card) => card.offsetHeight));
      cards.forEach((card) => {
        card.style.height = h + 'px';
      });
    }
    // linjer från de tända fönstren (1, 3, 5) ned till respektive kort
    const winStep = (740 * 0.69 - 170) / 7;
    const winW = winStep - 14;
    const line = $('.ofline');
    if (line) {
      let d = '';
      [1, 3, 5].forEach((i, k) => {
        const windowCenter = 4110 + 150 + i * winStep + winW / 2;
        const cardCenter = x0 + k * (w + gap) + w / 2;
        d += `M${windowCenter} ${oy + 236}V${oy + 362}H${cardCenter}V${oy + 396} `;
      });
      line.setAttribute('d', d);
    }
  }
  return [innerWidth < 900 ? 4480 : 4440, (y0 + y1) / 2, Math.max(zoom, bz)];
}

/** Kamerans mål [x, y, zoom] för bilens pose p. */
export function camTarget(p) {
  const v = viewport();
  const bz = baseZoom();
  const rects = state.parkAnim || state.mode !== 'drive' ? focusRects() : null;
  const lock = lockPositions();
  const lockX = lockedX(lock, p);

  if (state.officeOpen && state.officeCam && state.mode === 'scroll' && state.route === 'K') {
    return officeTarget(v, bz);
  }

  if (state.mode === 'scroll' || state.parkAnim) {
    // skärmen låser sig vågrätt per sida och följer bara lodrätt
    const marginTop = state.compact ? 14 : 24;
    const marginBottom = state.compact ? 14 : 24;
    const availH = (v.vh - HEADER_H) / bz - (marginTop + marginBottom) / bz;
    let cy;
    if (rects) {
      // rymma bilen (±110) och alla fokusrektanglar (+16 marginal)
      let y0 = p.y - 110;
      let y1 = p.y + 110;
      for (const r of rects) {
        y0 = Math.min(y0, r.y - 16);
        y1 = Math.max(y1, r.y + r.h + 16);
      }
      cy = (y0 + y1) / 2;
      if (y1 - y0 > availH) {
        // får inte plats: sikta på första rektangeln men håll bilen i bild
        const first = rects[0];
        const firstCy = first.y + first.h / 2;
        const limit = Math.max(0, availH / 2 - 130 / bz);
        cy = Math.max(p.y - limit, Math.min(p.y + limit, firstCy));
        if (!state.compact) {
          const cyTop = first.y - (HEADER_H + marginTop - v.ay) / bz; // rektangelns överkant under sidhuvudet
          const carMin = p.y - (v.vh - 40 - v.ay) / bz; // bilen minst 40 px ovanför nederkanten
          cy = Math.max(cyTop, carMin);
        }
      }
    } else {
      cy = clampCam(v, p.x, p.y, p)[1];
    }
    return [lockX, cy, bz];
  }

  if (state.mode === 'drive' && state.hLock) {
    // låst vågrätt under körningen, tittar lite framåt i höjdled
    const a = toRad(p.ang);
    const ahead = 1 - 2 * p.e;
    return [lock.home, clampCam(v, p.x, p.y + Math.sin(a) * 120 * ahead, p)[1], bz];
  }

  if (rects && state.compact) {
    // mobil/platta: fast zoom per skärmstorlek, sidan ska rymmas i bildrutan
    let x0 = p.x - 110;
    let y0 = p.y - 110;
    let x1 = p.x + 110;
    let y1 = p.y + 110;
    for (const r of rects) {
      x0 = Math.min(x0, r.x - 16);
      y0 = Math.min(y0, r.y - 16);
      x1 = Math.max(x1, r.x + r.w + 16);
      y1 = Math.max(y1, r.y + r.h + 16);
    }
    const marginX = 8;
    const marginY = 14;
    const availW = v.vw / bz - (2 * marginX) / bz;
    const availH = (v.vh - HEADER_H) / bz - (marginY + marginY) / bz;
    let cx = (x0 + x1) / 2;
    let cy = (y0 + y1) / 2;
    if (x1 - x0 > availW || y1 - y0 > availH) {
      // får inte plats: håll första rektangeln i bild, förskjut så mycket det går mot resten
      const first = rects[0];
      const qx = first.x + first.w / 2;
      const qy = first.y + first.h / 2;
      const hx = Math.max(0, availW / 2 - first.w / 2);
      const hy = Math.max(0, availH / 2 - first.h / 2);
      cx = qx + Math.max(-hx, Math.min(hx, (x0 + x1) / 2 - qx));
      cy = qy + Math.max(-hy, Math.min(hy, (y0 + y1) / 2 - qy));
    }
    return [cx, cy, bz];
  }

  // fri körning: titta 120 px framåt i färdriktningen
  const ahead = 1 - 2 * p.e;
  const a = toRad(p.ang);
  const [tx, ty] = clampCam(v, p.x + Math.cos(a) * 120 * ahead, p.y + Math.sin(a) * 120 * ahead, p);
  return [tx, ty, bz];
}

/** Håller bilen inom en säker zon i bild och kameran innanför världens kanter. */
function clampCam(v, tx, ty, p) {
  const halfW = (v.vw / 2 - 120) / v.z;
  const up = (v.ay - HEADER_H - 100) / v.z;
  const down = (v.visH - v.ay - 110) / v.z;
  if (p.x - tx > halfW) tx = p.x - halfW;
  if (tx - p.x > halfW) tx = p.x + halfW;
  if (p.y - ty > down) ty = p.y - down;
  if (ty - p.y > up) ty = p.y + up;
  const mx = v.vw / 2 / v.z;
  const my = v.ay / v.z;
  const my2 = (v.vh - v.ay) / v.z;
  tx = Math.max(mx, Math.min(WORLD_W - mx, tx));
  ty = Math.max(my - 40, Math.min(WORLD_H - my2 + 40, ty));
  return [tx, ty];
}

/** Flyttar och skalar världen så att state.cam hamnar i skärmens fokuspunkt. */
export function applyCam() {
  const v = viewport();
  const cam = state.cam;
  const mx = v.vw / 2 / v.z;
  const my = v.ay / v.z;
  const my2 = (v.vh - v.ay) / v.z;
  cam.x = Math.max(mx, Math.min(WORLD_W - mx, cam.x));
  cam.y = Math.max(my - 40, Math.min(WORLD_H - my2 + 40, cam.y));
  world.style.transform = `translate(${v.ax - cam.x * v.z}px,${v.ay - cam.y * v.z}px) scale(${v.z})`;
}
