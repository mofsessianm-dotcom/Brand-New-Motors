// The factory floor: a conveyor through five stations, cars moving along it in the player's
// paint, workers and robot arms, the slowest station glowing with a queue behind it, and
// finished cars rolling out under a sign with the brand badge.
//
// Art slots (assets/art/scenes/): factory_wall and factory_floor replace the drawn hall when
// supplied. Everything else here is the first code-drawn version.
//
// The animation moves a small, fixed pool of car elements with transforms only (the belt's
// stripes are the one exception: a thin strip whose background slides). Each car's
// picture is drawn once by renderCar and reused, so a frame costs a handful of style writes.
import { STATIONS, lineCapacities, bottleneck } from '../sim/factory.js';
import { brandHexes } from '../sim/state.js';
import { effectiveSpeed } from '../sim/reduce.js';
import { isHeld } from '../core/pause.js';
import { artFile, getSvg, recolour } from '../core/assets.js';
import { mixHex } from '../data/palette.js';
import { factoryWall } from './backdrops.js';
import { renderCar } from './car.js';
import { renderLogo } from './logo.js';
import { h } from './dom.js';
import { icon } from './icons.js';

const POOL = 8;
const FIRST = 0.1;           // where the first station sits, as a share of the scene's width
const PITCH = 0.155;         // distance between stations
const GAP = 0.142;           // closest two cars may sit
const ENTER = -0.09; const LEAVE = 1.1;
const SPEED = 0.13;          // belt speed, scene widths a second
const DWELL = 6;             // seconds of work at a station that handles one car a week
const CLEAR = GAP / SPEED;   // time for the next car to roll into a station
const PAINT = 1;
const stationAt = (i) => FIRST + i * PITCH;

function slotImage(name, colours) {
  const svg = getSvg('scenes', name);
  if (svg) return `url("data:image/svg+xml,${encodeURIComponent(recolour(svg, colours[0], colours[1]))}")`;
  const file = artFile('scenes', name);
  return file ? `url("${file.path}")` : null;
}

// A worker in the brand's overalls, shaded from the upper left. First code-drawn version.
function workerArt([one, two]) {
  const dark = mixHex(one, '#000000', 0.38);
  return `<svg viewBox="0 0 20 44" aria-hidden="true"><path d="M6 43V30h8v13" fill="#22252b"/><path d="M10 30v13" stroke="#000" stroke-opacity=".5" stroke-width=".6"/>`
    + `<path d="M3.5 30V19a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v11z" fill="${one}"/><path d="M10 15h2.5a4 4 0 0 1 4 4v11H10z" fill="${dark}" fill-opacity=".55"/>`
    + `<path d="M6 21h8" stroke="#e9b84d" stroke-opacity=".8" stroke-width="1.1"/>`
    + `<circle cx="10" cy="9" r="4.4" fill="#d8b48f"/><path d="M10 4.6a4.4 4.4 0 0 1 0 8.8z" fill="#000" fill-opacity=".16"/>`
    + `<path d="M4.6 8.2a5.4 5.4 0 0 1 10.8 0z" fill="${two}"/><path d="M4.2 8.2h11.6" stroke="#000" stroke-opacity=".45" stroke-width=".8"/></svg>`;
}

// A robot arm hanging from the gantry. The whole picture swings about its top.
function robotArt([one]) {
  return `<svg viewBox="0 0 40 60" aria-hidden="true"><defs><linearGradient id="fxSteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d5f65"/><stop offset="1" stop-color="#26272b"/></linearGradient></defs>`
    + `<rect x="12" y="1" width="16" height="7" rx="1.6" fill="url(#fxSteel)"/>`
    + `<path d="M20 8v20l9 12" fill="none" stroke="#0b0c0e" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M20 8v20l9 12" fill="none" stroke="${one}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<path d="M19 9v18" stroke="#ffffff" stroke-opacity=".3" stroke-width="1.2" stroke-linecap="round"/>`
    + `<circle cx="20" cy="28" r="3.4" fill="#c9ccd2"/><circle cx="20" cy="28" r="1.3" fill="#3a3c41"/>`
    + `<path d="M25 44l4-4 5 3M29 40l1 8" fill="none" stroke="#c9ccd2" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}

/**
 * @param store        the game store
 * @param getLine      returns the line to show, or null when there is none yet
 * @param getSettings  for reduced motion
 * @param describe     returns the status line for the current line
 */
export function createFactoryScene({ store, getLine, getSettings, describe }) {
  const wall = h('div.fx-wall.has-hall', { html: factoryWall() });
  const floor = h('div.fx-floor');
  const door = h('div.fx-door');
  const beltMove = h('div.fx-belt-move');
  const belt = h('div.fx-belt', null, beltMove);
  const signArt = h('div.fx-sign-art');
  const sign = h('div.fx-sign', null, signArt);
  const status = h('p.fx-status');
  const back = h('div.fx-layer');
  const carsHost = h('div.fx-layer');
  const front = h('div.fx-layer');
  const stations = STATIONS.map((id) => {
    const pips = h('span.fx-pips');
    const arch = h('div.fx-arch');
    const plate = h('div.fx-plate', null, icon(`station_${id}`), pips);
    const el = h('div.fx-station', { data: { station: id } }, arch, plate);
    const crew = h('div.fx-crew');
    back.append(el); front.append(crew);
    return { el, pips, crew, crewKey: '', moving: null, swing: 0 };
  });
  const cars = [];
  for (let i = 0; i < POOL; i += 1) {
    const el = h('div.fx-car', { hidden: true });
    carsHost.append(el);
    cars.push({ el, on: false, u: 0, stage: 0, wait: 0, at: -1, painted: false, shownX: null, shownPaint: null });
  }
  const el = h('div.fx-scene', { role: 'img' }, wall, floor, door, back, belt, carsHost, front, sign);

  let W = 0; let H = 0;
  let carKey = ''; let signKey = ''; let hallKey = '';
  let mode = 'empty';          // 'run' | 'stop' | 'ghost' | 'empty'
  let caps = [1, 1, 1, 1, 1];
  let rate = 1;                 // cars a week the line is trying to start
  let spawnTimer = 0; let beltAt = 0; let clock = 0;
  let placedFor = '';
  let everConnected = false; let waited = 0;

  function layout() {
    W = el.clientWidth; H = el.clientHeight;
    if (W < 20 || H < 20) return;
    const pitch = W * PITCH;
    const beltTop = Math.round(H * 0.74);
    const archH = Math.round(Math.min(H * 0.46, pitch * 1.05));
    const carW = Math.round(pitch * 0.82);
    el.style.setProperty('--fx-belt-top', `${beltTop}px`);
    el.style.setProperty('--fx-car-w', `${carW}px`);
    el.style.setProperty('--fx-pitch', `${Math.round(pitch)}px`);
    const plate = Math.round(Math.max(22, Math.min(pitch * 0.5, H * 0.2)));
    stations.forEach((st, i) => {
      const x = stationAt(i) * W;
      Object.assign(st.el.style, { left: `${Math.round(x - pitch * 0.46)}px`, width: `${Math.round(pitch * 0.92)}px`, top: `${beltTop - archH}px`, height: `${archH}px` });
      st.el.style.setProperty('--fx-plate', `${plate}px`);
      Object.assign(st.crew.style, { left: `${Math.round(x - pitch * 0.46)}px`, width: `${Math.round(pitch * 0.92)}px`, top: `${beltTop - archH}px`, height: `${H - (beltTop - archH)}px` });
      st.crew.style.setProperty('--fx-arch-h', `${archH}px`);
    });
    // The way out: a doorway at the end of the belt, with the brand's badge on a sign above it.
    const doorTop = beltTop - archH;
    const signSize = Math.round(Math.max(28, Math.min(doorTop - 8, pitch * 0.95)));
    Object.assign(sign.style, { width: `${signSize}px`, height: `${signSize}px`, left: `${Math.round(Math.min(W - signSize - 4, 0.915 * W - signSize / 2))}px`, top: `${Math.max(3, Math.round(doorTop - signSize - 5))}px` });
    Object.assign(door.style, { left: `${Math.round(0.835 * W)}px`, top: `${doorTop}px`, height: `${archH}px` });
    for (const car of cars) car.shownX = null;
    placedFor = '';
    update();
  }

  const running = () => { const s = store.get(); return !s.paused && !isHeld(); };

  function place(car, u) { car.u = u; }
  function show(car) {
    const x = Math.round(car.u * W * 10) / 10;
    if (x !== car.shownX) { car.el.style.transform = `translate3d(${x}px,0,0) translateX(-50%)`; car.shownX = x; }
    if (car.painted !== car.shownPaint) { car.el.classList.toggle('is-bare', !car.painted); car.shownPaint = car.painted; }
  }
  function setOn(car, on) { if (car.on !== on) { car.on = on; car.el.hidden = !on; } }

  // A still picture of the line: one car at each station. Used at the start, when the line is
  // stopped, and all the time with reduced motion.
  function placeStill() {
    cars.forEach((car, i) => {
      const on = mode !== 'empty' && mode !== 'ghost' && i < STATIONS.length;
      setOn(car, on);
      if (!on) return;
      place(car, stationAt(i));
      car.stage = i + 1; car.at = i; car.wait = (DWELL / caps[i]) * (0.3 + 0.12 * i); car.painted = i > PAINT;
      show(car);
    });
    spawnTimer = 0;
  }

  function step(dt) {
    const speed = [1, 1, 1.45, 1.45, 1.9][effectiveSpeed(store.get())] || 1;
    const t = dt * speed;
    clock += t;
    beltAt = (beltAt + t * SPEED * W) % 24;
    beltMove.style.backgroundPositionX = `${Math.round(beltAt)}px`; // a thin strip: the one thing here that repaints
    const live = cars.filter((c) => c.on).sort((a, b) => b.u - a.u);
    let ahead = null;
    for (const st of stations) st.busy = false;
    for (const car of live) {
      if (car.wait > 0) {
        car.wait -= t;
        if (car.at >= 0) stations[car.at].busy = true;
        if (car.wait <= 0) { if (car.at === PAINT) car.painted = true; car.at = -1; }
      } else {
        const stop = car.stage < STATIONS.length ? stationAt(car.stage) : LEAVE;
        const next = Math.max(car.u, Math.min(car.u + t * SPEED, stop, ahead ? ahead.u - GAP : Infinity));
        car.u = next;
        if (car.stage < STATIONS.length && next >= stop - 1e-4) { car.at = car.stage; car.wait = DWELL / caps[car.stage]; car.stage += 1; }
        if (next >= LEAVE) { setOn(car, false); continue; }
      }
      show(car);
      ahead = car;
    }
    // A new shell joins the line when the target says so and there is room for it.
    spawnTimer += t;
    const last = live.length ? live[live.length - 1] : null;
    if (spawnTimer >= DWELL / rate + CLEAR && (!last || !last.on || last.u >= ENTER + GAP)) {
      const free = cars.find((c) => !c.on);
      if (free) {
        Object.assign(free, { stage: 0, wait: 0, at: -1, painted: false });
        place(free, ENTER); setOn(free, true); show(free);
        spawnTimer = 0;
      }
    }
    // Arms swing and workers bob only where a car is being worked on.
    stations.forEach((st, i) => {
      const value = st.busy ? Math.round(Math.sin(clock * 5 + i * 1.7) * 100) / 100 : 0;
      if (value !== st.swing) { st.swing = value; st.crew.style.setProperty('--fx-swing', String(value)); }
    });
  }

  let raf = 0; let lastTime = 0;
  function frame(now) {
    if (el.isConnected) everConnected = true;
    else if (everConnected || (waited += 1) > 300) { raf = 0; return; } // the screen was left, or never shown
    raf = requestAnimationFrame(frame);
    const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 0;
    lastTime = now;
    if (mode !== 'run' || getSettings().reducedMotion || !running() || W < 20) return;
    step(dt);
  }

  // Reads the state and redraws whatever changed. Cheap enough to call on every state change.
  function update() {
    if (W < 20) return;
    const s = store.get();
    const colours = brandHexes(s);
    const line = getLine();
    const model = line ? s.models.find((m) => m.id === line.modelId) : null;

    const hall = colours.join();
    if (hall !== hallKey) {
      hallKey = hall;
      const wallArt = slotImage('factory_wall', colours); const floorArt = slotImage('factory_floor', colours);
      wall.classList.toggle('has-art', !!wallArt); floor.classList.toggle('has-art', !!floorArt);
      wall.style.backgroundImage = wallArt || ''; floor.style.backgroundImage = floorArt || '';
    }
    const sk = `${JSON.stringify(s.brand.logo)}|${colours}`;
    if (sk !== signKey) { signKey = sk; signArt.innerHTML = renderLogo(s.brand.logo, { colours }); }

    const ck = model ? `${JSON.stringify(model.design)}|${colours}|${JSON.stringify(s.brand.logo)}` : '';
    if (ck !== carKey) {
      carKey = ck;
      const art = model ? renderCar(model.design, { colours, logo: s.brand.logo, fit: true, ground: false }) : '';
      for (const car of cars) car.el.innerHTML = art;
    }

    const neck = line ? bottleneck(line) : null;
    caps = line ? lineCapacities(line).map((c) => Math.max(1, c)) : [1, 1, 1, 1, 1];
    const last = line ? line.last : null;
    const building = !!(line && model && last && last.built > 0);
    const warming = !!(line && model && model.onSale && !last && line.downtime === 0 && line.target > 0);
    mode = !line ? 'ghost' : !model ? 'empty' : building || warming ? 'run' : 'stop';
    rate = line ? Math.max(1, Math.min(line.target, last && last.limit !== 'station' && last.built > 0 ? last.built : line.target)) : 1;
    const queueing = mode === 'run' && line.target > neck.capacity;
    el.dataset.mode = mode;
    stations.forEach((st, i) => {
      const data = line ? line.stations[i] : null;
      st.el.classList.toggle('is-neck', !!neck && neck.index === i);
      st.el.classList.toggle('is-queue', queueing && neck.index === i);
      const level = data ? data.level : 0;
      if (st.pips.dataset.level !== String(level)) { st.pips.dataset.level = String(level); st.pips.replaceChildren(...[1, 2, 3, 4, 5].map((n) => h(`i${n <= level ? '.is-on' : ''}`))); }
      const key = data ? `${data.robots ? 'r' : Math.min(3, data.workers)}|${colours}` : '';
      if (key !== st.crewKey) {
        st.crewKey = key;
        st.crew.replaceChildren();
        if (data && data.robots) st.crew.append(h('div.fx-robot', { html: robotArt(colours) }));
        else if (data) for (let n = 0; n < Math.min(3, data.workers); n += 1) st.crew.append(h(`div.fx-worker.fx-worker-${n}`, { html: workerArt(colours) }));
      }
    });
    const text = describe();
    if (status.textContent !== text) { status.textContent = text; el.setAttribute('aria-label', text); }
    status.dataset.mode = mode;

    const still = mode !== 'run' || getSettings().reducedMotion;
    const key = `${mode}|${still}|${line ? line.id : ''}|${ck.length}|${W}`;
    if (key !== placedFor) {
      placedFor = key;
      placeStill();
      if (still) for (const st of stations) { if (st.swing !== 0) { st.swing = 0; st.crew.style.setProperty('--fx-swing', '0'); } }
    }
  }

  const watch = new ResizeObserver(layout);
  watch.observe(el);
  raf = requestAnimationFrame(frame);

  return {
    el,
    status, // the line of text that says what the line is doing; the screen places it under the scene
    update,
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; watch.disconnect(); },
    // For the browser check: where the cars are right now.
    debug: () => ({ mode, cars: cars.filter((c) => c.on).map((c) => ({ u: Math.round(c.u * 1000) / 1000, painted: c.painted })), neck: stations.findIndex((st) => st.el.classList.contains('is-neck')), queue: stations.some((st) => st.el.classList.contains('is-queue')), raf: !!raf }),
  };
}
