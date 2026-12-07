/*
 * Parkeringen: ritar de parkerade fordonen och sköter fordonsbyte
 * (kör in, föraren går till nya fordonet, kör ut) och släpkoppling.
 */
import { REDUCE_MOTION, Y } from './config.js';
import { $, $$ } from './util.js';
import { buildLut, nearestS } from './geometry.js';
import { routes, MARKS, fullSegment } from './routes.js';
import { PARKING_ORDER, VEHICLES, vehicleSvg } from './vehicles.js';
import { AISLE_Y, STALL_Y, STALL_Y_UPPER, stallRow, stallX, stallY } from './parkingLot.js';
import { placeVehicle, renderCar } from './car.js';
import { drive, teleport } from './driving.js';
import { fillSheet } from './stops.js';
import { state } from './state.js';

/** Ritar etiketter, målade platsnamn och klickbara parkerade fordon. */
export function renderParking() {
  const lot = $('#parking');
  lot.innerHTML = '';
  PARKING_ORDER.forEach((id) => {
    const v = VEHICLES[id];
    const cx = stallX(id);
    const cy = stallY(id);
    const upperRow = stallRow(id) < 0;
    const inUse = id === state.driving || (id === 'slap' && state.hitched);

    const label = document.createElement('div');
    label.className = 'stall-label' + (inUse ? ' me' : '');
    label.textContent = inUse ? (id === 'slap' ? 'Kopplat' : 'Du kör') : v.name;
    label.style.left = cx + 'px';
    label.style.top = (upperRow ? STALL_Y_UPPER - 110 - 34 : cy + 112) + 'px';
    lot.appendChild(label);

    if (inUse) {
      // tom plats: fordonets namn målat på asfalten (inte medan bilen står där)
      if (state.carInLot && id === state.driving) return;
      const paint = document.createElement('div');
      paint.className = 'paint';
      paint.textContent = v.name;
      paint.style.left = cx + 'px';
      paint.style.top = cy + 'px';
      lot.appendChild(paint);
      return;
    }

    const button = document.createElement('button');
    button.className = 'parked';
    button.title = `${v.name} – ${v.desc}`;
    button.setAttribute('aria-label', `Kör ${v.name}`);
    button.innerHTML = vehicleSvg(id);
    Object.assign(button.style, {
      left: cx - v.w / 2 + 'px',
      top: cy - v.h / 2 + 'px',
      width: v.w + 'px',
      height: v.h + 'px',
    });
    if (upperRow) button.firstElementChild.style.transform = 'rotate(180deg)';
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      pick(id);
    });
    lot.appendChild(button);
  });
  $$('[data-act="unhitch"]').forEach((b) => {
    b.hidden = !state.hitched;
  });
  if (state.compact && state.curStop && state.curStop.id === 'parkering')
    fillSheet(state.curStop, true);
}

/** Val av fordon (klick på parkerat fordon eller knapp i bottenpanelen). */
export function pick(id) {
  if (id === 'slap') {
    if (state.parkAnim || state.mode !== 'scroll') return;
    if (!state.hitched) hitchTrailer(true);
    return;
  }
  swapTo(id);
}

/** Förkörning ned till parkeringens infart om bilen står på Fordon-vägen. */
function approachSegments() {
  const sIn = nearestS(routes.F, 2000, Y(5150));
  return state.route === 'F' ? [['F', state.s, sIn, state.s > sIn ? 0 : undefined]] : [];
}

/** Kör ifrån infarten in längs körbanan till x = endX. */
const entryPath = (endX) =>
  `M2000,${Y(5150)} C2000,${Y(5240)} 1960,${AISLE_Y} 1880,${AISLE_Y} L${endX},${AISLE_Y}`;

/** Byter fordon: parkera nuvarande, föraren går över, kör ut med det nya. */
function swapTo(id) {
  if (state.mode !== 'scroll' || state.parkAnim || id === state.driving) return;
  const go = () => {
    state.parkAnim = true;
    if (state.hitched) {
      state.hitched = false;
      renderCar();
      renderParking();
      toast('Släpet ställs tillbaka på sin plats');
    }
    const oldX = stallX(state.driving);
    const newX = stallX(id);
    const AY = AISLE_Y;
    const oldY = stallY(state.driving);
    const newY = stallY(id);
    const oldRow = stallRow(state.driving);
    const newRow = stallRow(id);
    // in i körbanan, backa in på gamla platsen, och ut från nya platsen
    routes.pin = buildLut(entryPath(oldX - 62));
    routes.pout = buildLut(
      `M${oldX},${oldY} L${oldX},${AY + oldRow * 80} C${oldX},${AY + oldRow * 32} ${oldX - 14},${AY} ${oldX - 62},${AY}`,
    );
    routes.pex = buildLut(
      `M${newX},${newY} L${newX},${AY + newRow * 80} C${newX},${AY + newRow * 32} ${newX + 14},${AY} ${newX + 62},${AY} L1880,${AY} C1960,${AY} 2000,${Y(5310)} 2000,${Y(5400)}`,
    );
    drive(
      [...approachSegments(), fullSegment('pin'), ['pout', routes.pout.length, 0, 0]],
      ['pout', 0],
      () => {
        state.mode = 'anim';
        state.carInLot = true;
        renderParking();
        const walk = [
          [oldX - 31, oldY - oldRow * 14],
          [oldX - 31, AY + oldRow * 6],
          [newX - 31, AY + newRow * 6],
          [newX - 31, newY - newRow * 14],
        ];
        walkDriver(walk, () => {
          state.driving = id;
          renderCar();
          state.poseRoute = 'pex';
          state.poseS = 0;
          state.heading = state.headingTarget = 0;
          placeVehicle();
          renderParking();
          toast(`Nu kör du ${VEHICLES[id].name}!`);
          setTimeout(() => {
            state.carInLot = false;
            drive([fullSegment('pex')], ['F', nearestS(routes.F, 2000, Y(5400))], () => {
              state.parkAnim = false;
            });
            setTimeout(renderParking, 500);
          }, 450);
        });
      },
    );
  };
  if (state.route !== 'F') teleport('F', MARKS.parkering, go);
  else go();
}

/** Backar fram till släpet och kopplar (attach = true) eller kopplar av. */
export function hitchTrailer(attach = true) {
  const go = () => {
    state.parkAnim = true;
    const trailerX = stallX('slap');
    const AY = AISLE_Y;
    const v = VEHICLES[state.driving];
    const hitchY = STALL_Y - VEHICLES.slap.h / 2 - v.h / 2 - 4; // bilens mitt när den står framför släpet
    const base = Y(5700);
    routes.pin = buildLut(entryPath(trailerX - 95));
    routes.hin = buildLut(
      `M${trailerX},${base} L${trailerX},${hitchY} C${trailerX},${AY + 8} ${trailerX - 20},${AY} ${trailerX - 95},${AY}`,
    );
    routes.hex = buildLut(
      `M${trailerX},${base} L${trailerX},${hitchY} C${trailerX},${AY + 8} ${trailerX + 20},${AY} ${trailerX + 95},${AY} L1880,${AY} C1960,${AY} 2000,${Y(5330)} 2000,${Y(5420)}`,
    );
    const sHitch = base - hitchY;
    drive(
      [...approachSegments(), fullSegment('pin'), ['hin', routes.hin.length, sHitch, 0]],
      ['hin', sHitch],
      () => {
        state.mode = 'anim';
        setTimeout(() => {
          state.hitched = attach;
          renderCar();
          renderParking();
          placeVehicle();
          toast(
            attach
              ? 'Klick! Släpet är kopplat – kör försiktigt!'
              : 'Släpet är avkopplat och parkerat',
          );
          setTimeout(
            () =>
              drive(
                [['hex', sHitch, routes.hex.length]],
                ['F', nearestS(routes.F, 2000, Y(5420))],
                () => {
                  state.parkAnim = false;
                },
              ),
            700,
          );
        }, 350);
      },
    );
  };
  if (state.route !== 'F') teleport('F', MARKS.parkering, go);
  else go();
}

/** Föraren (#driver) går mellan punkterna och anropar done när den är framme. */
function walkDriver(points, done) {
  const el = $('#driver');
  let i = 0;
  let x = points[0][0];
  let y = points[0][1];
  el.style.transform = `translate(${x}px,${y}px)`;
  el.classList.add('on');
  const speed = REDUCE_MOTION ? 99999 : 0.16; // px/ms
  let last = performance.now();
  setTimeout(function step() {
    const now = performance.now();
    const dt = now - last;
    last = now;
    if (i >= points.length - 1) {
      el.classList.remove('on');
      setTimeout(done, 250);
      return;
    }
    const [tx, ty] = points[i + 1];
    const dx = tx - x;
    const dy = ty - y;
    const d = Math.hypot(dx, dy);
    const move = speed * dt;
    if (d <= move) {
      x = tx;
      y = ty;
      i++;
    } else {
      x += (dx / d) * move;
      y += (dy / d) * move;
    }
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    el.style.transform = `translate(${x}px,${y}px) rotate(${ang}deg)`;
    el.classList.toggle('step', Math.floor(now / 180) % 2 === 0); // benen växlar var 180:e ms
    requestAnimationFrame(step);
  }, 350);
}

let toastTimer;
/** Kort meddelande längst ned. */
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}
