/* Små, allmänna hjälpfunktioner. */

export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];
export const byId = (id) => document.getElementById(id);

export const SVG_NS = 'http://www.w3.org/2000/svg';

/** Tal med två decimaler (för SVG-koordinater). */
export const f2 = (n) => n.toFixed(2);

export const toRad = (deg) => (deg * Math.PI) / 180;
export const toDeg = (rad) => (rad * 180) / Math.PI;

/** Begränsar value till intervallet min–max. */
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** Enhetsvektor för en vinkel i grader. */
export const unitVec = (deg) => [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];

/** Mjuk 0→1-kurva (smoothstep). */
export const smoothstep = (t) => t * t * (3 - 2 * t);

/** Enkel deterministisk slumpgenerator (LCG): samma följd 0–1 för samma frö. */
export function lcg(seed) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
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
