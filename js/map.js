/*
 * Minikartan (#minimap) och helskärmskartan (#mapModal).
 * Kartbilden är en kopia av världens SVG, med fordon och olyckan förenklade.
 */
import { WORLD_W, WORLD_H } from './config.js';
import { COLOR } from './colors.js';
import { $, $$, SVG_NS } from './util.js';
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
const closeButton = $('#mapClose');
const fullImg = $('#fmImg');

/** Allt utanför dialogen görs inert medan kartan är öppen (fokus stannar i dialogen). */
const outside = $$('header.top, #view, #minimap, #ofBack');

let miniWidth = 0; // minikartans bredd (mäts om efter storleksändring)
let miniSizeKey = '';
let mapUrl = null; // blob-adressen till kartbilden (släpps när en ny skapas)
let opener = null; // elementet som hade fokus när kartan öppnades

/** Kopplar klick på minikartan, stängknappen, bakgrunden och Escape. */
export function initMap() {
  addEventListener('resize', () => {
    miniWidth = 0;
  });
  minimap.addEventListener('click', openMap);
  closeButton.addEventListener('click', () => closeMap());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeMap();
  });
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isMapOpen()) return;
    e.preventDefault(); // markerar att Escape är använd (kontoret stängs inte samtidigt)
    closeMap();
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
      const fill = id === 'slap' ? '#9aa0a4' : id === 'lastmaskin' ? COLOR.accent : '#eef0ec';
      return `<rect x="${stallX(id) - 18}" y="${stallY(id) - 40}" width="36" height="80" rx="6" fill="${fill}"/>`;
    }).join('') +
    `<rect x="${SCENE.x - 140}" y="${SCENE.y - 60}" width="280" height="14" fill="${COLOR.accent}"/>`;
  copy.appendChild(extras);
  if (mapUrl) URL.revokeObjectURL(mapUrl);
  mapUrl = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }),
  );
  miniImg.src = mapUrl;
  fullImg.src = mapUrl;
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
  opener = document.activeElement;
  modal.hidden = false;
  document.body.classList.add('map-open');
  outside.forEach((el) => {
    el.inert = true;
  });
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
      closeMap(false);
      setTimeout(onClick, 120);
    });
    labels.appendChild(el);
  };
  const cardCenter = (id) => {
    const [x, y, w, h] = CARDS[id];
    return [x + w / 2, y + h / 2];
  };
  // åk till stoppet och flytta fokus till målkortets rubrik
  const go = (id) => () => {
    goStop(id);
    focusHeading(id);
  };
  addLabel('Hem', ...cardCenter('c-hem'), go('hem'));
  addLabel('Om oss', ...cardCenter('c-om'), go('om'));
  addLabel('Sverige & utlandet', ...cardCenter('c-utland'), go('utland'));
  addLabel('Olycka', ...cardCenter('c-akut'), go('akut'));
  addLabel('Tjänster', ...cardCenter('c-tjanster'), go('tjanster'));
  addLabel('Fordon', ...cardCenter('c-fordon'), go('fordon'));
  addLabel('Parkering', LOT.x + LOT.w / 2, LOT.y + LOT.h / 2, go('parkering'));
  addLabel('Kontakt', ...cardCenter('c-kontakt'), go('kontakt'));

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
  closeButton.focus({ preventScroll: true });
}

/** Stänger kartan. restoreFocus = false när fokus flyttas någon annanstans (val av plats). */
function closeMap(restoreFocus = true) {
  modal.hidden = true;
  document.body.classList.remove('map-open');
  outside.forEach((el) => {
    el.inert = false;
  });
  if (restoreFocus && opener && opener.isConnected) opener.focus({ preventScroll: true });
  opener = null;
}

/** Fokus till rubriken i stoppets kort (rubriken blir fokuserbar från JS). */
function focusHeading(id) {
  const heading = $(`[data-stop="${id}"] :is(h1, h2)`);
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
