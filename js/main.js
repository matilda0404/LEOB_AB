/*
 * Startpunkt för kartmotorn: initierar världen i rätt ordning, kopplar
 * inmatning (scroll, svep, tangenter, klick) och kör huvudloopen.
 *
 * OBS: ordningen på initieringen och på resize-lyssnarna är densamma som i
 * originalet – flera steg mäter DOM:en som tidigare steg har ändrat.
 */
import { REDUCE_MOTION } from './config.js';
import { $ } from './util.js';
import { state } from './state.js';
import { routes, MARKS, arcRoute, fullSegment, stopAt } from './routes.js';
import { CHOICES, signButtons, createSigns, alignSigns, snapSigns } from './signs.js';
import {
  positionCards,
  applyLaptop,
  applyTablet,
  applyOm,
  centerOm,
  layoutPeople,
  applyZ,
  alignFordon,
  alignMobile,
  measureCards,
} from './layout.js';
import { alignLot } from './parkingLot.js';
import { initWorldSize, drawWorld } from './world.js';
import { initScene, scenePlay } from './scene.js';
import { placeVehicle, renderCar, stepHeading } from './car.js';
import { applyCam, camTarget, nodeNow, viewport } from './camera.js';
import { onStop, fillSheet } from './stops.js';
import { drive, choose, goStop, driveStart, contact, jumpCameraToCar } from './driving.js';
import { renderParking, pick, hitchTrailer } from './parking.js';
import { openOffice, closeOffice, officeParkS, positionBackButton } from './office.js';
import { initMap, makeMap, updateMini, closeMap, isMapOpen } from './map.js';
import { initMenu } from './menu.js';

const onResize = (fn) => addEventListener('resize', fn);

/** Personkorten; ritar om världen om kontoret flyttats (efter första ritningen). */
function relayoutPeople() {
  if (layoutPeople() && state.worldDrawn) drawWorld();
}

/* ================= Layout av kort och skyltar ================= */

positionCards();
applyLaptop();
onResize(applyLaptop);
applyTablet();
onResize(applyTablet);
applyOm();
onResize(applyOm);
onResize(() => requestAnimationFrame(() => centerOm()));
relayoutPeople();
onResize(() => requestAnimationFrame(relayoutPeople));
addEventListener('load', relayoutPeople);
if (document.fonts) document.fonts.ready.then(relayoutPeople);
applyZ();
onResize(applyZ);
alignFordon();
onResize(alignFordon);
addEventListener('load', alignFordon);

initScene();

createSigns(choose);
alignSigns();
onResize(alignSigns);
alignMobile();
onResize(alignMobile);

initWorldSize();
snapSigns();
onResize(snapSigns);

/* ================= Karta och kontor ================= */

initMap();
onResize(positionBackButton);
$('#ofBack').addEventListener('click', () => closeOffice(true));
addEventListener('keydown', (e) => {
  if (state.officeOpen && e.key === 'Escape') closeOffice(true);
});

/* ================= Inmatning ================= */

/** Scroll ignoreras när kartan är öppen eller en animation pågår. */
const busy = () =>
  isMapOpen() ||
  state.mode !== 'scroll' ||
  state.parkAnim ||
  state.officeBusy ||
  state.officeReturn;

// mushjul: flyttar målpunkten längs vägen (max 160 px per händelse)
addEventListener(
  'wheel',
  (e) => {
    if (e.target.closest && e.target.closest('#sheet,#mapModal')) return;
    e.preventDefault();
    if (busy()) return;
    const delta = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY; // rader → px
    state.targetS += Math.max(-160, Math.min(160, delta));
  },
  { passive: false },
);

// svep på pekskärm: 2,2 px väg per px svep
const view = $('#view');
let touchY = null;
view.addEventListener(
  'touchstart',
  (e) => {
    if (e.target.closest('button,a,input,select,textarea')) return;
    touchY = e.touches[0].clientY;
  },
  { passive: true },
);
view.addEventListener(
  'touchmove',
  (e) => {
    if (touchY == null) return;
    e.preventDefault();
    const y = e.touches[0].clientY;
    if (!busy()) state.targetS += (touchY - y) * 2.2;
    touchY = y;
  },
  { passive: false },
);
view.addEventListener('touchend', () => {
  touchY = null;
});

// tangentbord
const KEY_STEP = { ArrowDown: 90, PageDown: 420, ' ': 420, ArrowUp: -90, PageUp: -420 };
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isMapOpen()) {
    closeMap();
    return;
  }
  if (e.target.closest('input,textarea,select') || busy()) return;
  const step = KEY_STEP[e.key];
  if (step) {
    e.preventDefault();
    state.targetS += step;
  }
});

// klick på länkar och knappar med data-go / data-act / data-pick
document.addEventListener('click', (e) => {
  const goLink = e.target.closest('[data-go]');
  if (goLink) {
    e.preventDefault();
    goStop(goLink.dataset.go);
    return;
  }
  const actEl = e.target.closest('[data-act]');
  if (actEl) {
    const act = actEl.dataset.act;
    if (act === 'kontakt') {
      contact();
    } else if (act === 'visit') {
      if (state.mode === 'scroll' && state.route === 'K' && !state.officeBusy)
        state.officeAuto = true;
    } else if (act === 'drivestart') {
      driveStart();
    } else if (act === 'replay') {
      scenePlay();
    } else if (act === 'unhitch') {
      if (state.hitched && !state.parkAnim && state.mode === 'scroll') hitchTrailer(false);
    }
    return;
  }
  const pickEl = e.target.closest('[data-pick]');
  if (pickEl) pick(pickEl.dataset.pick);
});

// kontaktformuläret är inte kopplat ännu
document.addEventListener('submit', (e) => {
  if (!e.target.matches('form.kform')) return;
  e.preventDefault();
  const message = e.target.querySelector('.formMsg');
  message.hidden = false;
  message.textContent = 'Formuläret är inte kopplat ännu – ring oss på 0493-108 51 så länge.';
});

onResize(() => {
  fillSheet(state.curStop, true);
});

/* ================= Huvudloop ================= */

let lastTime = 0;
let lastNode;
let lastChoosing = null;
let lastHint = null;
let chooseKey = null; // senaste position för "Välj väg"-etiketten
let carSayKey = null; // senaste position för bilens pratbubbla

/** Scrolläge: kör till nästa väg vid vägslut och flytta bilen mot målpunkten. */
function updateScroll(dt) {
  const L = routes[state.route].length;
  if (state.route === 'ring') {
    // ringen: scroll förbi slutet kör genom övre rondellen ned till Om-vägen
    if (state.targetS > L + 25) {
      state.nextLock = true;
      drive([fullSegment(arcRoute('RB1', 'N', 'S')), ['B', 0, 140]], ['B', 140]);
    } else {
      state.targetS = L;
      state.s = L;
    }
  } else {
    if (state.targetS < 0) {
      // scroll bakåt förbi vägens början
      if ((state.route === 'F' || state.route === 'T') && state.s < 2) {
        // tillbaka genom mittrondellen upp till slutet av B
        const arm = state.route === 'F' ? 'W' : 'E';
        state.targetS = 0;
        state.nextLock = true;
        drive(
          [fullSegment(arcRoute('RB2', arm, 'N')), ['B', routes.B.length, routes.B.length - 120]],
          ['B', routes.B.length - 120],
        );
      } else if (
        (state.route === 'B' || state.route === 'K') &&
        state.s < 2 &&
        state.targetS < -15
      ) {
        // tillbaka genom övre rondellen till Hem (bilen vänd)
        state.targetS = 0;
        const arm = state.route === 'B' ? 'S' : 'E';
        state.nextLock = true;
        drive([fullSegment(arcRoute('RB1', arm, 'N'))], ['ring', routes.ring.length], () => {
          state.heading = state.headingTarget = 1;
        });
      } else {
        // B/K: lite "övertänjning" innan vändningen utlöses
        state.targetS =
          state.route === 'B' || state.route === 'K' ? Math.max(-40, state.targetS) : 0;
      }
    }
    if (state.targetS > L) state.targetS = L;
  }
  if (state.mode !== 'scroll') return;

  // automatiska mål: tillbaka från kontoret / fram till kontoret
  if (state.officeReturn) {
    if (state.route === 'K' && state.s > MARKS.kontakt + 2) state.targetS = MARKS.kontakt;
    else state.officeReturn = false;
  }
  if (state.officeAuto) {
    if (state.route === 'K' && state.s < officeParkS() - 1) state.targetS = officeParkS();
    else state.officeAuto = false;
  }

  state.targetS = Math.max(state.s - 350, Math.min(state.s + 350, state.targetS));
  const prev = state.s;
  // mjuk fjäder (kritiskt dämpad): accelererar och bromsar jämnt i stället för tvärt
  if (REDUCE_MOTION) {
    state.s = state.targetS;
    state.speed = 0;
  } else {
    const K = 0.018;
    const C = 2 * Math.sqrt(K);
    state.speed += ((state.targetS - state.s) * K - state.speed * C) * dt;
    state.speed = Math.max(-14, Math.min(14, state.speed));
    state.s += state.speed * dt;
  }
  if (Math.abs(state.targetS - state.s) < 0.05 && Math.abs(state.speed) < 0.05) {
    state.s = state.targetS;
    state.speed = 0;
  }
  // backar man vänds bilen
  const velocity = state.s - prev;
  if (velocity > 0.5) state.headingTarget = 0;
  else if (velocity < -0.5) state.headingTarget = 1;
  stepHeading();
  state.poseRoute = state.route;
  state.poseS = Math.max(0, state.s);
}

/** Etiketter som följer bilen: "Välj väg", scrolltipset och pratbubblan. */
function updateLabels(p) {
  const node = nodeNow();
  if (node !== lastNode) {
    lastNode = node;
    for (const key in CHOICES)
      signButtons[key].classList.toggle('choose', CHOICES[key].node === node);
  }

  const choosing = node === 'RB2' || node === 'RB3' || node === 'J4';
  const chooseEl = $('#choose');
  if (choosing !== lastChoosing) {
    lastChoosing = choosing;
    chooseEl.style.opacity = choosing ? 1 : 0;
  }
  if (choosing) {
    const key = Math.round(p.x) + ',' + Math.round(p.y);
    if (key !== chooseKey) {
      chooseKey = key;
      chooseEl.style.left = p.x - 60 + 'px';
      chooseEl.style.top = p.y - 120 + 'px';
    }
  }

  const showHint = state.mode === 'scroll' && state.route === 'ring';
  if (showHint !== lastHint) {
    lastHint = showHint;
    const hint = $('#hint');
    hint.style.opacity = showHint ? 1 : 0;
    hint.style.left = '2330px';
    hint.style.top = '1125px';
  }

  // pratbubblan följer bilen medan den visas (och placeras en sista gång när den döljs)
  const carSay = $('#carSay');
  const sayOn = carSay.classList.contains('on');
  if (sayOn || carSayKey) {
    const key = Math.round(p.x) + ',' + Math.round(p.y);
    if (key !== carSayKey) {
      carSayKey = sayOn ? key : null;
      carSay.style.left = p.x + 30 + 'px';
      carSay.style.top = p.y - 60 + 'px';
    }
  }
}

function loop(t) {
  // dt i "bildrutor à 60 fps", begränsad till 0,25–3
  const dt = lastTime ? Math.min(3, Math.max(0.25, (t - lastTime) / 16.667)) : 1;
  lastTime = t || 0;

  if (state.officeOpen && (state.mode !== 'scroll' || state.route !== 'K')) closeOffice();
  if (state.mode === 'scroll') updateScroll(dt);

  // kontoret: zooma in när bilen kör förbi kontorsmarkeringen framåt
  if (state.mode === 'scroll' && state.route === 'K') {
    if (
      !state.officeOpen &&
      !state.officeReturn &&
      state.s > MARKS.kontor &&
      state.headingTarget === 0
    )
      openOffice();
    else if (state.officeOpen && state.s < MARKS.kontor - 70) closeOffice();
  }

  const p = placeVehicle();
  const stop = state.mode === 'drive' ? null : stopAt(state.route, state.s);
  if (stop !== state.curStop) {
    state.curStop = stop;
    onStop(stop);
  }

  // kameran glider mot målet (snabbare under körning)
  const [tx, ty, tz] = camTarget(p);
  const k = REDUCE_MOTION ? 1 : 1 - Math.pow(1 - (state.mode === 'drive' ? 0.1 : 0.05), dt);
  state.zoom += (tz - state.zoom) * k;
  if (Math.abs(tz - state.zoom) < 2e-4) state.zoom = tz;
  const cam = state.cam;
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  if (Math.abs(tx - cam.x) < 0.05) cam.x = tx;
  if (Math.abs(ty - cam.y) < 0.05) cam.y = ty;
  applyCam();

  updateLabels(p);
  updateMini(p);
  requestAnimationFrame(loop);
}

/* ================= Start ================= */

/** Ritar om allt som beror på layouten. */
function redrawAll() {
  alignLot();
  drawWorld();
  makeMap();
  renderParking();
  snapSigns();
}

alignLot();
measureCards();
renderCar();
drawWorld();
snapSigns();
state.worldDrawn = true;
renderParking();
makeMap();
if (document.fonts) {
  document.fonts.ready.then(() => {
    alignLot();
    measureCards();
    drawWorld();
    makeMap();
    renderParking();
    snapSigns();
  });
}
let resizeTimer;
onResize(() => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (state.parkAnim) return;
    redrawAll();
  }, 120);
});

viewport(); // sätter state.compact och startzoom innan första stoppet visas

// startläge: Hem, eller Kontakt om adressen slutar på #kontakt
if (location.hash === '#kontakt') {
  state.route = 'K';
  state.s = state.targetS = routes.K.length;
} else {
  state.route = 'ring';
  state.s = state.targetS = routes.ring.length;
}
state.poseRoute = state.route;
state.poseS = state.s;
jumpCameraToCar();
requestAnimationFrame(loop);

initMenu();
