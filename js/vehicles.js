/*
 * Fordonen: namn, storlek och SVG-grafik (sett uppifrån, fronten uppåt).
 */
import { COLOR } from './colors.js';

/** Orange varningsljus på taket. */
const beacon = (x, y) => `<circle class="beacon" cx="${x}" cy="${y}" r="3.8" fill="#ff9b1a"/>`;

/** Alla fordon. w/h är storleken i världspixlar; svg() ger SVG-innehållet. */
export const VEHICLES = {
  montage1: {
    name: 'Montagebil 1',
    desc: 'Montagebil',
    w: 46,
    h: 88,
    svg: () => `
    <rect x="3" y="2" width="40" height="82" rx="8" fill="#f3f4f0" stroke="#bfc3bc"/>
    <rect x="6" y="2.6" width="8" height="3" rx="1.5" fill="#fff7c2"/><rect x="32" y="2.6" width="8" height="3" rx="1.5" fill="#fff7c2"/>
    <rect x="7" y="11" width="32" height="13" rx="4" fill="#1d2731"/>
    <rect x="0" y="16" width="4" height="7" rx="2" fill="#2a2f33"/><rect x="42" y="16" width="4" height="7" rx="2" fill="#2a2f33"/>
    <rect x="6" y="26" width="34" height="14" rx="3" fill="#e4e6e1"/>${beacon(23, 31)}
    <rect x="3" y="42" width="40" height="3" fill="${COLOR.accent}"/>
    <rect x="6" y="46" width="34" height="32" rx="2" fill="#d9dcd7" stroke="#b8bcb5"/>
    <rect x="8" y="53" width="30" height="15" rx="2.5" fill="#1f2529"/><text x="23" y="64.2" font-size="10.5" font-weight="800" letter-spacing=".6" font-family="Barlow Condensed, Barlow, sans-serif" text-anchor="middle" fill="${COLOR.accent}">LEOB</text>
    <rect x="3" y="79" width="40" height="5" fill="${COLOR.accent}"/>
    <path d="M7 79h4l-4 5H3zM15 79h4l-4 5h-4zM23 79h4l-4 5h-4zM31 79h4l-4 5h-4zM39 79h4l-4 5h-4z" fill="#15191c"/>
    <rect x="4" y="83" width="6" height="2.5" rx="1" fill="#d42020"/><rect x="36" y="83" width="6" height="2.5" rx="1" fill="#d42020"/>`,
  },
  pryl: {
    name: 'Prylbil',
    desc: 'Lastbil med hydraulhammare',
    w: 50,
    h: 130,
    svg: () => `
    <rect x="3" y="2" width="44" height="34" rx="7" fill="#f3f4f0" stroke="#bfc3bc"/>
    <rect x="7" y="2.6" width="8" height="3" rx="1.5" fill="#fff7c2"/><rect x="35" y="2.6" width="8" height="3" rx="1.5" fill="#fff7c2"/>
    <rect x="7" y="8" width="36" height="11" rx="3" fill="#1d2731"/>
    <rect x="0" y="12" width="4" height="8" rx="2" fill="#2a2f33"/><rect x="46" y="12" width="4" height="8" rx="2" fill="#2a2f33"/>${beacon(25, 27)}
    <rect x="4" y="38" width="42" height="90" rx="2" fill="#2f5fb0"/>
    <path d="M4 60h42M4 84h42M4 106h42" stroke="#244c8f" stroke-width="2"/>
    <rect x="8" y="40" width="34" height="26" rx="3" fill="${COLOR.accent}"/><rect x="21" y="42" width="8" height="22" fill="#c9b805"/>
    <rect x="17" y="68" width="16" height="56" rx="2" fill="#2a2d30"/><rect x="20" y="70" width="10" height="20" fill="${COLOR.accent}"/><rect x="22" y="96" width="6" height="26" fill="#41464a"/>
    <rect x="4" y="125" width="7" height="3" fill="#d42020"/><rect x="39" y="125" width="7" height="3" fill="#d42020"/>`,
  },
  tma: {
    name: 'TMA-bil',
    desc: 'Lastbil med TMA-skydd',
    w: 50,
    h: 142,
    svg: () => `
    <rect x="3" y="2" width="44" height="34" rx="7" fill="#f3f4f0" stroke="#bfc3bc"/>
    <rect x="7" y="2.6" width="8" height="3" rx="1.5" fill="#fff7c2"/><rect x="35" y="2.6" width="8" height="3" rx="1.5" fill="#fff7c2"/>
    <rect x="7" y="8" width="36" height="11" rx="3" fill="#1d2731"/>
    <rect x="0" y="12" width="4" height="8" rx="2" fill="#2a2f33"/><rect x="46" y="12" width="4" height="8" rx="2" fill="#2a2f33"/>${beacon(25, 27)}
    <rect x="6" y="38" width="38" height="22" rx="3" fill="#e2552a"/><rect x="20" y="40" width="10" height="18" fill="#b8411d"/>
    <rect x="4" y="62" width="42" height="50" rx="2" fill="#c9cdc7"/><rect x="4" y="62" width="4" height="50" fill="#2f5fb0"/><rect x="42" y="62" width="4" height="50" fill="#2f5fb0"/>
    <rect x="4" y="113" width="42" height="27" rx="3" fill="${COLOR.accent}"/>
    <path d="M8 113h6l-8 12v-6zM20 113h6l-12 18h-6zM32 113h6l-17 27h-6zM44 113h2v5l-14 22h-6zM46 128v8l-3 4h-5z" fill="#15191c"/>
    <rect x="12" y="116" width="26" height="8" rx="2" fill="#15191c"/><path d="M18 120h12m-4-3l4 3l-4 3" stroke="#ffd21a" stroke-width="1.6" fill="none"/>`,
  },
  montage2: {
    name: 'Montagebil 2',
    desc: 'Montagebil',
    w: 46,
    h: 88,
    svg: null, // sätts nedan
  },
  slap: {
    name: 'Lastbilssläp',
    desc: 'För transport av material och maskiner',
    w: 44,
    h: 100,
    trailer: true, // kopplas efter dragbilen
    svg: () => `
    <path d="M22 2 L10 24 M22 2 L34 24" stroke="#2a2f33" stroke-width="3" fill="none"/><circle cx="22" cy="3" r="3" fill="#2a2f33"/>
    <rect x="2" y="56" width="5" height="22" rx="2" fill="#1b1e21"/><rect x="37" y="56" width="5" height="22" rx="2" fill="#1b1e21"/>
    <rect x="5" y="22" width="34" height="76" rx="2" fill="#9aa0a4"/>
    <rect x="5" y="22" width="34" height="4" fill="#2f5fb0"/><rect x="5" y="94" width="34" height="4" fill="#2f5fb0"/>
    <rect x="5" y="22" width="3" height="76" fill="#2f5fb0"/><rect x="36" y="22" width="3" height="76" fill="#2f5fb0"/>
    <path d="M8 40h28M8 58h28M8 76h28" stroke="#878d91" stroke-width="2"/>
    <rect x="7" y="95" width="6" height="3" fill="#d42020"/><rect x="31" y="95" width="6" height="3" fill="#d42020"/>`,
  },
  lastmaskin: {
    name: 'Lastmaskin',
    desc: 'Hjullastare',
    w: 58,
    h: 104,
    svg: () => `
    <rect x="1" y="2" width="56" height="14" rx="3" fill="#8a9095"/><path d="M4 2v-2M14 2v-2M24 2v-2M34 2v-2M44 2v-2M54 2v-2" stroke="#6b7176" stroke-width="3"/>
    <rect x="12" y="14" width="6" height="22" fill="#d4c205"/><rect x="40" y="14" width="6" height="22" fill="#d4c205"/>
    <rect x="1" y="26" width="11" height="24" rx="3" fill="#1b1e21"/><rect x="46" y="26" width="11" height="24" rx="3" fill="#1b1e21"/>
    <rect x="1" y="72" width="11" height="24" rx="3" fill="#1b1e21"/><rect x="46" y="72" width="11" height="24" rx="3" fill="#1b1e21"/>
    <rect x="10" y="30" width="38" height="72" rx="7" fill="${COLOR.accent}"/>
    <rect x="15" y="44" width="28" height="26" rx="3" fill="#1d2731"/><rect x="17" y="46" width="24" height="22" rx="2" fill="#2c3a46"/>${beacon(29, 57)}
    <rect x="14" y="88" width="30" height="12" rx="3" fill="#3a3f44"/>`,
  },
};

/* Montagebil 2 ser likadan ut som Montagebil 1 */
VEHICLES.montage2.svg = VEHICLES.montage1.svg;

/** Platsernas ordning på parkeringen (vänster till höger). */
export const PARKING_ORDER = ['montage1', 'montage2', 'pryl', 'tma', 'slap', 'lastmaskin'];

/** Komplett <svg> för ett fordon (dekor: knappar och bilen har egna namn). */
export function vehicleSvg(id) {
  const v = VEHICLES[id];
  return `<svg viewBox="0 0 ${v.w} ${v.h}" width="${v.w}" height="${v.h}" aria-hidden="true" focusable="false">${v.svg()}</svg>`;
}
