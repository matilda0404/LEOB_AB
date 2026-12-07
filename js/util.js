/* Små, allmänna hjälpfunktioner. */

export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];
export const byId = (id) => document.getElementById(id);

export const SVG_NS = 'http://www.w3.org/2000/svg';

/** Tal med två decimaler (för SVG-koordinater). */
export const f2 = (n) => n.toFixed(2);

export const toRad = (deg) => (deg * Math.PI) / 180;

/** Enhetsvektor för en vinkel i grader. */
export const unitVec = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

/** Mjuk 0→1-kurva (smoothstep). */
export const smoothstep = (t) => t * t * (3 - 2 * t);

/** Deterministisk slumpgenerator (mulberry32) – samma skog vid varje laddning. */
export function rng(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Skärm-x för logotypens vänsterkant (innehållets vänsterkant), eller null. */
export function contentLeft() {
  const logo = $('header.top .brand img');
  return logo ? logo.getBoundingClientRect().left : null;
}

/** Skärm-x för menyns högerkant (innehållets högerkant), eller null. */
export function contentRight() {
  const nav = $('header.top nav');
  return nav ? nav.getBoundingClientRect().right : null;
}
