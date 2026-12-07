/*
 * Landmärken (byggnader m.m.) och skogen runt vägarna.
 * Landmärkena placeras på närmaste lediga plats nära ett önskat mål; skogen
 * fyller resten av världen med träd som inte krockar med vägar eller kort.
 */
import { ROAD_W, WORLD_W, WORLD_H } from './config.js';
import { rng } from './util.js';

/** Landmärken: storlek, namn och SVG (draw får slumpgeneratorn som argument). */
export const LANDMARKS = {
  verkstad: {
    w: 260,
    h: 160,
    name: 'LEOB:s verkstad',
    draw() {
      let s = '<rect width="260" height="160" rx="6" fill="#363c38"/>';
      s += '<rect x="10" y="10" width="172" height="92" rx="2" fill="#5b778b"/>';
      for (let i = 0; i < 21; i++)
        s += `<rect x="${12 + i * 8}" y="10" width="3" height="92" fill="#6c889c"/>`;
      s += '<rect x="10" y="102" width="172" height="10" fill="#7c3a2c"/>';
      s +=
        '<rect x="38" y="40" width="116" height="30" rx="3" fill="#FFEA00"/><text x="96" y="62" text-anchor="middle" font-family="Barlow Condensed,Barlow,sans-serif" font-weight="800" font-size="21" fill="#15191c">LEOB AB</text>';
      s +=
        '<rect x="198" y="16" width="24" height="64" rx="4" fill="#eef0ec"/><rect x="200" y="40" width="20" height="38" fill="#2f5fb0"/><rect x="204" y="44" width="12" height="20" fill="#e45a1e"/>';
      s +=
        '<rect x="230" y="16" width="22" height="58" rx="4" fill="#eef0ec"/><rect x="232" y="36" width="18" height="34" fill="#c9cdc7"/>';
      for (let i = 0; i < 6; i++)
        s += `<rect x="${18 + i * 36}" y="122" width="2" height="30" fill="#8d938e"/>`;
      s +=
        '<rect x="58" y="126" width="26" height="22" rx="4" fill="#9a2a2a"/><rect x="130" y="126" width="26" height="22" rx="4" fill="#d6d9d4"/>';
      return s;
    },
  },
  villor: {
    w: 300,
    h: 226,
    name: 'Villakvarteret',
    draw(random) {
      const roofs = ['#8a3a2f', '#8a3a2f', '#a88a3a', '#5d6266', '#8a3a2f', '#3f3a36'];
      let s = '<rect x="0" y="104" width="300" height="16" rx="3" fill="#3d423e"/>';
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          const x = col * 102;
          const y = row ? 122 : 0;
          const roof = roofs[(col + row * 3 + Math.floor(random() * 6)) % 6];
          s += `<rect x="${x}" y="${y}" width="96" height="102" rx="4" fill="#2b4430"/>`;
          s += `<rect x="${x + 8}" y="${y + 6}" width="80" height="90" rx="3" fill="none" stroke="#3a5a3c" stroke-width="2" stroke-dasharray="3 3"/>`;
          const houseY = row ? y + 14 : y + 44;
          s += `<rect x="${x + 20}" y="${houseY}" width="56" height="38" rx="2" fill="${roof}"/><rect x="${x + 20}" y="${houseY + 18}" width="56" height="2" fill="rgba(255,255,255,.18)"/>`;
          s += `<rect x="${x + 20}" y="${houseY}" width="3" height="38" fill="#e9e6dc"/><rect x="${x + 73}" y="${houseY}" width="3" height="38" fill="#e9e6dc"/>`;
          s += `<rect x="${x + 58}" y="${houseY + 5}" width="7" height="7" fill="#3a2f2b"/>`;
          s += `<circle cx="${x + 80}" cy="${row ? y + 80 : y + 18}" r="9" fill="#3d6b44"/><circle cx="${x + 77}" cy="${row ? y + 77 : y + 15}" r="4" fill="#4f7f51"/>`;
        }
      }
      return s;
    },
  },
  sjo: {
    w: 280,
    h: 170,
    name: 'Sjön',
    draw() {
      return `<path d="M30 80 C30 20 120 0 170 18 C240 40 285 70 262 120 C240 165 140 172 80 150 C40 135 30 110 30 80Z" fill="#1d3f52"/>
        <path d="M60 82 C62 42 130 30 168 42 C220 58 245 80 232 110 C216 140 140 146 96 132 C70 122 58 104 60 82Z" fill="#245066" opacity=".8"/>
        <rect x="150" y="138" width="10" height="34" fill="#6b4f35"/><ellipse cx="118" cy="74" rx="12" ry="5" fill="#e9ece6"/><rect x="117" y="68" width="2" height="6" fill="#6b4f35"/>
        <g stroke="#3f6b45" stroke-width="2"><path d="M34 70 v-10M40 66 v-12M46 64 v-9M252 104 v-10M258 98 v-11"/></g>`;
    },
  },
  aker: {
    w: 240,
    h: 150,
    name: 'Åkern',
    draw() {
      let s = '<rect width="240" height="150" rx="4" fill="#4b4a2b"/>';
      for (let i = 0; i < 12; i++)
        s += `<rect x="0" y="${6 + i * 12}" width="240" height="5" fill="#57552f"/>`;
      for (let i = 0; i < 5; i++)
        s += `<circle cx="${40 + i * 40}" cy="${40 + (i % 2) * 60}" r="7" fill="#a8975c" stroke="#8a7a45" stroke-width="2"/>`;
      return s;
    },
  },
  by: {
    w: 220,
    h: 120,
    name: 'Byn',
    draw() {
      let s = '<rect width="220" height="120" rx="4" fill="#2b4430"/>';
      s +=
        '<rect x="14" y="16" width="70" height="44" rx="2" fill="#8a3a2f"/><rect x="14" y="37" width="70" height="2" fill="rgba(255,255,255,.18)"/>';
      s +=
        '<rect x="110" y="14" width="40" height="40" rx="2" fill="#a88a3a"/><rect x="164" y="20" width="42" height="34" rx="2" fill="#8a3a2f"/>';
      s +=
        '<rect x="30" y="74" width="60" height="34" rx="2" fill="#5d6266"/><rect x="118" y="70" width="86" height="40" rx="3" fill="#3d423e"/>';
      s +=
        '<rect x="128" y="78" width="20" height="10" rx="3" fill="#2f5fb0"/><rect x="160" y="88" width="20" height="10" rx="3" fill="#d6d9d4"/>';
      return s;
    },
  },
};

/**
 * Bygger landmärken och skog.
 * @param blocks  upptagna rektanglar {x, y, w, h} (kort, skyltar …) – fylls på med landmärkena
 * @param roadPts vägpunkter som platt lista [x0, y0, x1, y1, …]
 * @param targets önskade landmärken [{type, x, y}]
 * @returns {{svg: string, places: Array}}
 */
export function makeWorld(blocks, roadPts, targets) {
  const random = rng(1977);

  // vägpunkter sorterade i 100 px höga band för snabb avståndssökning
  const bands = new Map();
  for (let i = 0; i < roadPts.length; i += 2) {
    const band = Math.floor(roadPts[i + 1] / 100);
    if (!bands.has(band)) bands.set(band, []);
    bands.get(band).push(roadPts[i], roadPts[i + 1]);
  }
  /** Avstånd till närmaste vägpunkt (söker bara inom ±limit i y). */
  const roadDist = (x, y, limit) => {
    let best = 1e12;
    for (let band = Math.floor((y - limit) / 100); band <= Math.floor((y + limit) / 100); band++) {
      const pts = bands.get(band);
      if (!pts) continue;
      for (let i = 0; i < pts.length; i += 2) {
        const dx = pts[i] - x;
        const dy = pts[i + 1] - y;
        const d = dx * dx + dy * dy;
        if (d < best) best = d;
      }
    }
    return Math.sqrt(best);
  };

  const clearance = ROAD_W / 2 + 26; // fritt avstånd från vägens mitt
  const hitsBlock = (x, y, w, h, pad) =>
    blocks.some(
      (b) => x < b.x + b.w + pad && x + w > b.x - pad && y < b.y + b.h + pad && y + h > b.y - pad,
    );
  const rectFree = (x, y, w, h) => {
    if (x < 10 || x + w > WORLD_W - 10 || y < 10 || y + h > WORLD_H - 10) return false;
    if (hitsBlock(x, y, w, h, 18)) return false;
    for (let i = 0; i <= 4; i++) {
      for (let j = 0; j <= 4; j++) {
        if (roadDist(x + (w * i) / 4, y + (h * j) / 4, clearance + 40) < clearance + 8)
          return false;
      }
    }
    return true;
  };

  /* Landmärken: närmaste lediga plats till målet (rutnät med 30 px steg) */
  let out = '';
  const places = [];
  for (const target of targets) {
    const lm = LANDMARKS[target.type];
    const w = lm.w;
    const h = lm.h;
    const candidates = [];
    for (let y = 10; y < WORLD_H - h; y += 30) {
      for (let x = 10; x < WORLD_W - w; x += 30) {
        candidates.push([x, y, (x + w / 2 - target.x) ** 2 + (y + h / 2 - target.y) ** 2]);
      }
    }
    candidates.sort((a, b) => a[2] - b[2]);
    let found = null;
    for (const [x, y] of candidates) {
      if (rectFree(x, y, w, h)) {
        found = { x, y };
        break;
      }
    }
    if (!found) continue;
    out += `<g transform="translate(${found.x},${found.y})"><rect x="3" y="5" width="${lm.w}" height="${lm.h}" rx="6" fill="#000" opacity=".22"/>${lm.draw(random)}</g>`;
    blocks.push({ x: found.x, y: found.y, w, h });
    places.push({ t: lm.name, x: found.x + w / 2, y: found.y + h / 2 });
  }

  /* Skog: glest rutnät med slumpförskjutna, ganska stora träd (sett uppifrån) */
  const STEP = 175;
  let trees = '';
  const f1 = (n) => n.toFixed(1);
  const palettes = [
    ['#1f3d29', '#2c5236', '#3d6b45', '#5a8a57'],
    ['#29492f', '#36603d', '#4a7a4c', '#6e9a5c'],
    ['#3b5530', '#4c6a38', '#62844a', '#86a866'],
  ];
  for (let gy = 60; gy < WORLD_H; gy += STEP) {
    for (let gx = 0; gx < WORLD_W; gx += STEP) {
      // OBS: slumptalen dras i exakt samma ordning som originalet, annars flyttas skogen
      const x = gx + (random() - 0.5) * STEP * 0.85;
      const y = gy + (random() - 0.5) * STEP * 0.85;
      const r = 24 + random() * 16;
      const kind = random();
      const skip = random();
      if (skip < 0.885 || x < -6 || x > WORLD_W + 6) continue; // bara ~11 % av rutorna får ett träd
      if (hitsBlock(x - r, y - r, r * 2, r * 2, 6)) continue;
      if (roadDist(x, y, clearance + r + 50) < clearance + r) continue;

      if (kind < 0.55) {
        // gran: lager av taggiga stjärnor, ljusare mot toppen
        let t = `<ellipse cx="${f1(x + r * 0.5)}" cy="${f1(y + r * 0.6)}" rx="${f1(r * 1.05)}" ry="${f1(r * 0.9)}" fill="#000" opacity=".32"/>`;
        const rot = random() * Math.PI;
        [
          [1, '#16301f'],
          [0.82, '#1d3d27'],
          [0.62, '#26502f'],
          [0.42, '#2f6038'],
          [0.22, '#3e7446'],
        ].forEach(([scale, color], layer) => {
          let pts = '';
          const n = 16 + layer * 2;
          for (let i = 0; i < n * 2; i++) {
            const ang = rot + layer * 0.35 + (i / (n * 2)) * Math.PI * 2;
            const q = (i % 2 ? 0.74 : 1) * r * scale;
            pts += `${f1(x - layer * 1.2 + Math.cos(ang) * q)},${f1(y - layer * 1.2 + Math.sin(ang) * q)} `;
          }
          t += `<polygon points="${pts}" fill="${color}" stroke="#102419" stroke-width="${layer ? 0 : 1.2}" stroke-linejoin="round"/>`;
        });
        t += `<circle cx="${f1(x - 6)}" cy="${f1(y - 6)}" r="2.6" fill="#5b8f5a"/>`;
        trees += t;
      } else {
        // lövträd: krona av kluster med skugga, högdager och prickar
        const P = palettes[kind < 0.85 ? (random() < 0.5 ? 0 : 1) : 2];
        const n = 6 + Math.floor(random() * 3);
        let shadow = '';
        let base = '';
        let mid = '';
        let high = '';
        let dots = '';
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + random() * 0.5;
          const d = r * (0.42 + random() * 0.16);
          const cx = x + Math.cos(a) * d;
          const cy = y + Math.sin(a) * d;
          const cr = r * (0.46 + random() * 0.16);
          shadow += `<circle cx="${f1(cx + r * 0.5)}" cy="${f1(cy + r * 0.6)}" r="${f1(cr)}"/>`;
          base += `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(cr)}"/>`;
          mid += `<circle cx="${f1(cx - cr * 0.16)}" cy="${f1(cy - cr * 0.2)}" r="${f1(cr * 0.74)}"/>`;
          high += `<circle cx="${f1(cx - cr * 0.34)}" cy="${f1(cy - cr * 0.38)}" r="${f1(cr * 0.32)}"/>`;
        }
        base += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 0.6)}"/>`;
        for (let i = 0; i < 5; i++) {
          dots += `<circle cx="${f1(x + (random() - 0.5) * r * 1.2)}" cy="${f1(y + (random() - 0.5) * r * 1.2)}" r="${f1(1.6 + random() * 1.4)}"/>`;
        }
        trees += `<g fill="#000" opacity=".32">${shadow}</g><g fill="${P[0]}" stroke="#13261a" stroke-width="2.4">${base}</g><g fill="${P[0]}">${base}</g><g fill="${P[1]}">${mid}</g><g fill="${P[2]}">${high}</g><g fill="${P[3]}" opacity=".7">${dots}</g>`;
      }
    }
  }
  // OBS: precis som i originalet returneras inte `trees` – skogen ritas alltså inte ut.
  // Koden behålls oförändrad tills det beslutas om skogen ska visas.
  return { svg: out, places };
}
