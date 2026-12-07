/*
 * Minikartan (#minimap) och helskärmskartan (#mapModal).
 * Kartbilden är en kopia av världens SVG, med fordon och olyckan förenklade.
 */
import { WORLD_W, WORLD_H } from './config.js';
import { $, SVG_NS } from './util.js';
import { PARKING_ORDER } from './vehicles.js';
import { LOT, stallX, stallY } from './parkingLot.js';
import { CARDS } from './layout.js';
import { SCENE } from './scene.js';
import { viewport } from './camera.js';
import { goStop } from './driving.js';
import { state } from './state.js';

const minimap = $('#minimap');
const miniImg = $('#mmImg');
const miniCar = $('#mmCar');
const modal = $('#mapModal');

let miniWidth = 0; // minikartans bredd (mäts om efter storleksändring)
let miniSizeKey = '';

/** Kopplar klick på minikartan, stängknappen och bakgrunden. */
export function initMap() {
  addEventListener('resize', () => {
    miniWidth = 0;
  });
  minimap.addEventListener('click', openMap);
  $('#mapClose').addEventListener('click', closeMap);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeMap();
  });
}

/** Är helskärmskartan öppen? */
export const isMapOpen = () => !modal.hidden;

/** Skapar kartbilden från världens SVG. */
export function makeMap() {
  const copy = $('#roadSvg').cloneNode(true);
  copy.removeAttribute('id');
  copy.setAttribute('xmlns', SVG_NS);
  const extras = document.createElementNS(SVG_NS, 'g');
  extras.innerHTML =
    PARKING_ORDER.map((id) => {
      const fill = id === 'slap' ? '#9aa0a4' : id === 'lastmaskin' ? '#FFEA00' : '#eef0ec';
      return `<rect x="${stallX(id) - 18}" y="${stallY(id) - 40}" width="36" height="80" rx="6" fill="${fill}"/>`;
    }).join('') +
    `<rect x="${SCENE.x - 140}" y="${SCENE.y - 60}" width="280" height="14" fill="#FFEA00"/>`;
  copy.appendChild(extras);
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }),
  );
  miniImg.src = url;
  $('#fmImg').src = url;
}

/** Centrerar minikartan på bilen och vrider bilsymbolen. */
export function updateMini(p) {
  if (!miniWidth) miniWidth = minimap.clientWidth;
  const scale = miniWidth / (state.compact ? 1500 : 1100); // kartan visar 1100 (mobil 1500) världs-px
  const sizeKey = WORLD_W * scale + '|' + WORLD_H * scale;
  if (sizeKey !== miniSizeKey) {
    miniSizeKey = sizeKey;
    miniImg.style.width = WORLD_W * scale + 'px';
    miniImg.style.height = WORLD_H * scale + 'px';
  }
  miniImg.style.transform = `translate(${(miniWidth / 2 - p.x * scale).toFixed(1)}px,${(miniWidth / 2 - p.y * scale).toFixed(1)}px)`;
  miniCar.style.transform = `rotate(${p.rot.toFixed(1)}deg)`;
}

/** Öppnar helskärmskartan med klickbara platser, bilens läge och synfältet. */
function openMap() {
  modal.hidden = false;
  document.body.classList.add('map-open');
  const availW = innerWidth - 32 - 52;
  const availH = innerHeight - 80 - 16 - modal.querySelector('.map-head').offsetHeight - 40;
  const scale = Math.min(availW / WORLD_W, availH / WORLD_H);
  const mapWorld = $('#fmWorld');
  mapWorld.style.width = WORLD_W * scale + 'px';
  mapWorld.style.height = WORLD_H * scale + 'px';

  const labels = $('#fmLabels');
  labels.innerHTML = '';
  const addLabel = (text, x, y, onClick) => {
    const el = document.createElement('button');
    el.className = 'mlabel';
    el.textContent = text;
    el.style.left = x * scale + 'px';
    el.style.top = y * scale + 'px';
    el.addEventListener('click', () => {
      closeMap();
      setTimeout(onClick, 120);
    });
    labels.appendChild(el);
  };
  const cardCenter = (id) => {
    const [x, y, w, h] = CARDS[id];
    return [x + w / 2, y + h / 2];
  };
  addLabel('Hem', ...cardCenter('c-hem'), () => goStop('hem'));
  addLabel('Om oss', ...cardCenter('c-om'), () => goStop('om'));
  addLabel('Sverige & utlandet', ...cardCenter('c-utland'), () => goStop('utland'));
  addLabel('Olycka', ...cardCenter('c-akut'), () => goStop('akut'));
  addLabel('Tjänster', ...cardCenter('c-tjanster'), () => goStop('tjanster'));
  addLabel('Fordon', ...cardCenter('c-fordon'), () => goStop('fordon'));
  addLabel('Parkering', LOT.x + LOT.w / 2, LOT.y + LOT.h / 2, () => goStop('parkering'));
  addLabel('Kontakt', ...cardCenter('c-kontakt'), () => goStop('kontakt'));

  const p = state.carPos;
  $('#fmCar').style.left = p.x * scale + 'px';
  $('#fmCar').style.top = p.y * scale + 'px';
  $('#fmYou').style.left = p.x * scale + 'px';
  $('#fmYou').style.top = p.y * scale + 'px';

  // rektangel som visar vad som syns på skärmen just nu
  const v = viewport();
  const view = $('#fmView').style;
  view.left = (state.cam.x - v.ax / v.z) * scale + 'px';
  view.top = (state.cam.y - v.ay / v.z) * scale + 'px';
  view.width = (v.vw / v.z) * scale + 'px';
  view.height = (v.vh / v.z) * scale + 'px';
  $('#mapClose').focus({ preventScroll: true });
}

export function closeMap() {
  modal.hidden = true;
  document.body.classList.remove('map-open');
}
