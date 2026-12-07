/*
 * Rena hjälpfunktioner för banor (vägar).
 * En bana mäts upp en gång till en uppslagstabell (LUT) med punkter var ~4:e px,
 * så att positioner längs banan kan räknas fram snabbt i varje bildruta.
 */
import { SVG_NS, f2, toDeg } from './util.js';

/*
 * Litet, osynligt SVG-element som bara används för mätning. Att mäta i den stora
 * vägkartan (#roadSvg) gör varje mätning dyrare, eftersom den har tusentals former.
 */
let measureSvg = null;
function measureRoot() {
  if (!measureSvg) {
    measureSvg = document.createElementNS(SVG_NS, 'svg');
    measureSvg.setAttribute('width', '0');
    measureSvg.setAttribute('height', '0');
    measureSvg.setAttribute('aria-hidden', 'true');
    measureSvg.style.position = 'absolute';
    measureSvg.style.overflow = 'hidden';
    document.body.appendChild(measureSvg);
  }
  return measureSvg;
}

/** Banan som enkla delbanor "M<start> <kommando>", eller null om den inte går att dela. */
function splitPath(d) {
  // bara absoluta kommandon där sista talparet är slutpunkten (L, C, Q, A)
  if (/[^MLCQA\d\s,.\-e]/.test(d)) return null;
  const parts = d.match(/[MLCQA][^MLCQA]*/g) || [];
  const pieces = [];
  let start = null;
  for (const part of parts) {
    // tal som "-12.5", ".5" eller "1e-3" (även utan mellanrum, t.ex. "10-5")
    const nums = part.slice(1).match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
    if (nums.length < 2 || nums.length % 2) return null; // oväntat format: mät banan hel
    if (part[0] !== 'M') {
      if (start === null) return null;
      pieces.push(`M${start} ${part.trim()}`);
    }
    start = nums[nums.length - 2] + ',' + nums[nums.length - 1];
  }
  return pieces.length ? pieces : null;
}

/** Lägger en bana i mätelementet. */
function measurePath(d) {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  measureRoot().appendChild(path);
  return path;
}

/**
 * Mäter upp en SVG-bana.
 * Varje delbana (linje/kurva) mäts för sig: getPointAtLength() räknar annars från
 * banans början vid varje anrop, vilket blir kvadratiskt dyrt för långa vägar.
 * @returns {{length:number, segments:number, pts:Float32Array, d:string}}
 *   pts innehåller segments+1 punkter som [x0, y0, x1, y1, …].
 */
export function buildLut(d) {
  const pieces = (splitPath(d) || [d]).map((pieceD) => {
    const path = measurePath(pieceD);
    return { path, length: path.getTotalLength(), from: 0 };
  });
  let length = 0;
  for (const piece of pieces) {
    piece.from = length;
    length += piece.length;
  }
  const segments = Math.max(2, Math.ceil(length / 4));
  const pts = new Float32Array((segments + 1) * 2);
  let k = 0;
  for (let i = 0; i <= segments; i++) {
    const at = (length * i) / segments;
    while (k < pieces.length - 1 && at > pieces[k].from + pieces[k].length) k++;
    const piece = pieces[k];
    const q = piece.path.getPointAtLength(Math.min(piece.length, at - piece.from));
    pts[i * 2] = q.x;
    pts[i * 2 + 1] = q.y;
  }
  for (const piece of pieces) piece.path.remove();
  return { length, segments, pts, d };
}

/**
 * Position och riktning (grader) vid sträckan s.
 * Riktningen mäts över ±3–4 punkter för att bli jämn.
 */
export function posAt(lut, s) {
  s = Math.max(0, Math.min(lut.length, s));
  const f = (s / lut.length) * lut.segments;
  const i = Math.min(lut.segments - 1, Math.floor(f));
  const k = f - i;
  const P = lut.pts;
  const x = P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * k;
  const y = P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * k;
  const a = Math.max(0, i - 3);
  const b = Math.min(lut.segments, i + 4);
  return {
    x,
    y,
    ang: toDeg(Math.atan2(P[b * 2 + 1] - P[a * 2 + 1], P[b * 2] - P[a * 2])),
  };
}

/** Sträckan till den punkt på banan som ligger närmast (x, y). */
export function nearestS(lut, x, y) {
  let best = 1e12;
  let bestIndex = 0;
  for (let i = 0; i <= lut.segments; i++) {
    const dx = lut.pts[i * 2] - x;
    const dy = lut.pts[i * 2 + 1] - y;
    const d = dx * dx + dy * dy;
    if (d < best) {
      best = d;
      bestIndex = i;
    }
  }
  return (bestIndex / lut.segments) * lut.length;
}

/** Sträckan till första punkten där test({x, y}) är sant (annars banans slut). */
export function firstS(lut, test) {
  for (let i = 0; i <= lut.segments; i++) {
    if (test({ x: lut.pts[i * 2], y: lut.pts[i * 2 + 1] })) return (i / lut.segments) * lut.length;
  }
  return lut.length;
}

/** SVG-bana (polyline) för delen s0–s1 av banan. */
export function subPath(lut, s0, s1) {
  let d = '';
  const i0 = Math.floor((s0 / lut.length) * lut.segments);
  const i1 = Math.ceil((s1 / lut.length) * lut.segments);
  for (let i = i0; i <= i1; i++) {
    d += (i === i0 ? 'M' : 'L') + f2(lut.pts[i * 2]) + ',' + f2(lut.pts[i * 2 + 1]);
  }
  return d;
}

/**
 * Sträckor [s0, s1] där banan svänger skarpt (riktningsändring > 0,2 rad
 * över ±15 punkter), utökade 90 px åt båda håll. Där blir mittlinjen heldragen.
 */
export function curveSpans(lut) {
  const STEP = 15;
  const P = lut.pts;
  const out = [];
  let current = null;
  for (let i = STEP; i <= lut.segments - STEP; i += 2) {
    const before = Math.atan2(P[i * 2 + 1] - P[(i - STEP) * 2 + 1], P[i * 2] - P[(i - STEP) * 2]);
    const after = Math.atan2(P[(i + STEP) * 2 + 1] - P[i * 2 + 1], P[(i + STEP) * 2] - P[i * 2]);
    let turn = Math.abs(after - before);
    if (turn > Math.PI) turn = 2 * Math.PI - turn;
    const s = (i / lut.segments) * lut.length;
    if (turn > 0.2) {
      if (!current) current = [s - 90, s];
      current[1] = s + 90;
    } else if (current) {
      out.push(current);
      current = null;
    }
  }
  if (current) out.push(current);
  return out.map(([a, b]) => [Math.max(0, a), Math.min(lut.length, b)]);
}
