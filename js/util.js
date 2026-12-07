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
export const unitVec = (deg) => [Math.cos(toRad(deg)), Math.sin(toRad(deg))];

/** Mjuk 0→1-kurva (smoothstep). */
export const smoothstep = (t) => t * t * (3 - 2 * t);

/** Enkel deterministisk slumpgenerator (LCG): samma följd 0–1 för samma frö. */
export function lcg(seed) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

/*
 * Innehållets kanter (logotypen och menyn i sidhuvudet). Vid storleksändring läses de
 * EN gång innan korten flyttas (holdContentEdges) – annars tvingar varje läsning fram
 * en ny layout mitt bland skrivningarna. Sidhuvudet påverkas inte av kartans kort.
 */
let heldEdges = null;

/** Läser kanterna nu och återanvänder dem tills releaseContentEdges(). */
export function holdContentEdges() {
  heldEdges = null; // läs de verkliga måtten, inte förra omgångens
  heldEdges = { left: contentLeft(), right: contentRight() };
}

export function releaseContentEdges() {
  heldEdges = null;
}

/** Skärm-x för logotypens vänsterkant (innehållets vänsterkant), eller null. */
export function contentLeft() {
  if (heldEdges) return heldEdges.left;
  const logo = $('header.top .brand img');
  return logo ? logo.getBoundingClientRect().left : null;
}

/** Skärm-x för menyns högerkant (innehållets högerkant), eller null. */
export function contentRight() {
  if (heldEdges) return heldEdges.right;
  const nav = $('header.top nav');
  return nav ? nav.getBoundingClientRect().right : null;
}
