// Watching a championship race: start lights, then the field on a scrolling circuit, the camera
// following the player's car, a lap counter and the player's position, the finish gantry, and the
// results with points. The backdrop is the `race_backdrop` art slot (drawn in code until a file is
// supplied). Animation runs on measured frame time, so it plays the same at 60, 144 or 165 Hz.
import { STRINGS, t } from '../data/strings.js';
import { BALANCE as B } from '../data/balance.js';
import { RIVAL_RACE_CARS } from '../data/rivals.js';
import { play } from '../core/audio.js';
import { artFile, getSvg, recolour } from '../core/assets.js';
import { h, clear } from './dom.js';
import { button, dialog } from './kit.js';
import { icon } from './icons.js';
import { renderCar } from './car.js';
import { newDesign, cleanDesign } from '../sim/car.js';
import { brandHexes } from '../sim/state.js';
import { raceMotion, runningOrder } from './race-motion.js';
import { musicMoment } from '../core/music.js';

const R = () => STRINGS.race;
const VIEW = 5.6;          // car lengths across the screen
const LEAD = 0.42;         // where the followed car sits, from the left
const LIGHTS = 2.6;        // seconds of start lights before the green
const teamName = (id) => (id === 'player' ? R().you : STRINGS.rivals[id].name);
const posName = (n) => STRINGS.ordinals[n] || String(n);

// An SVG string as an image: drawn once and moved as a picture, which is much cheaper than live SVG.
const asImg = (svg, w, h0) => `<img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}" alt="" draggable="false" style="width:${w}px;height:${h0}px">`;

// The scenery, as tiles that repeat sideways. Far: hills and floodlights; stand: the grandstand and crowd.
function farTile(w, h0) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" width="${w}" height="${h0}" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 120C40 96 80 104 120 92S200 70 240 86S330 100 400 84V200H0Z" fill="#2a3346"/>
    <path d="M0 132C60 118 110 124 170 112S290 104 400 118V200H0Z" fill="#232b3b"/>
    ${[60, 210, 350].map((x) => `<rect x="${x}" y="40" width="3" height="90" fill="#3c4558"/><rect x="${x - 9}" y="34" width="21" height="9" rx="1.5" fill="#4a5468"/><path d="M${x - 8} 43L${x - 40} 140H${x + 44}L${x + 12} 43Z" fill="#fff6d8" fill-opacity=".05"/>${[0, 1, 2, 3].map((i) => `<circle cx="${x - 6 + i * 5}" cy="38.5" r="1.7" fill="#fff6d8"/>`).join('')}`).join('')}
  </svg>`;
}
function standTile(w, h0, colours) {
  let crowd = '';
  let n = 7;
  const tones = ['#e8d6c0', '#c98f6a', '#8d5b3e', '#f2f2f2', colours[0], colours[1], '#d63a3a', '#55b8f0'];
  for (let row = 0; row < 5; row += 1) for (let x = 6 + (row % 2) * 5; x < 400; x += 10) { n = (n * 9301 + 49297) % 233280; crowd += `<circle cx="${x}" cy="${104 + row * 9}" r="3.3" fill="${tones[n % tones.length]}" fill-opacity=".85"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" width="${w}" height="${h0}" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 96H400V150H0Z" fill="#30384a"/>${crowd}
    <path d="M-10 92L20 70H380L410 92Z" fill="#454f63"/><rect x="0" y="92" width="400" height="4" fill="#5a6478"/>
    ${[40, 140, 240, 340].map((x, i) => `<rect x="${x}" y="70" width="3" height="80" fill="#5a6478"/><path d="M${x + 3} 74h22l-5 6 5 6h-22z" fill="${i % 2 ? colours[1] : colours[0]}"/>`).join('')}
    <rect x="0" y="150" width="400" height="14" fill="#262d3b"/>${[...Array(20).keys()].map((i) => `<rect x="${i * 20}" y="152" width="14" height="10" rx="1" fill="${i % 2 ? '#e8edf4' : colours[0]}" fill-opacity=".8"/>`).join('')}
  </svg>`;
}
function trackTile(w, h0) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="${w}" height="${h0}" preserveAspectRatio="none" aria-hidden="true">
    <rect width="200" height="100" fill="#2c3038"/><rect width="200" height="6" fill="#3b6b46"/>
    ${[0, 1, 2, 3, 4].map((i) => `<rect x="${i * 40}" y="6" width="20" height="4" fill="#d63a3a"/><rect x="${i * 40 + 20}" y="6" width="20" height="4" fill="#f2f4f7"/>`).join('')}
    ${[38, 66].map((y) => `<rect x="10" y="${y}" width="60" height="1.4" fill="#e8edf4" fill-opacity=".4"/><rect x="110" y="${y}" width="60" height="1.4" fill="#e8edf4" fill-opacity=".4"/>`).join('')}
    <rect y="94" width="200" height="6" fill="#3b6b46"/>
  </svg>`;
}
function gantry(chequered, colours) {
  const cells = chequered ? [...Array(16).keys()].map((i) => `<rect x="${4 + i * 6}" y="${i % 2 ? 6 : 12}" width="6" height="6" fill="#f2f4f7"/>`).join('') : '';
  return `<svg viewBox="0 0 104 140" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
    <rect x="2" y="4" width="4" height="136" fill="#5a6478"/><rect x="98" y="4" width="4" height="136" fill="#5a6478"/>
    <rect x="2" y="4" width="100" height="16" fill="${chequered ? '#1b1e27' : colours[0]}"/>${cells}
    ${chequered ? '' : [0, 1, 2, 3, 4].map((i) => `<circle class="race-light" data-light="${i}" cx="${22 + i * 15}" cy="12" r="4.6" fill="#3a1414"/>`).join('')}
  </svg>`;
}

// The design each team races: the player's car, or a rival's race car in its own paint.
function teamCar(state, id, modelId) {
  if (id === 'player') {
    const m = state.models.find((x) => x.id === modelId) || state.models[0];
    return renderCar(m.design, { colours: brandHexes(state), logo: state.brand.logo, fit: true, ground: true });
  }
  const look = RIVAL_RACE_CARS[id];
  const base = newDesign(look.body);
  const style = { ...base.style, paint: look.paint, paintType: 'metallic', stripe: 'band', spoiler: look.spoiler, decal: look.decal, wheels: look.wheels };
  return renderCar(cleanDesign({ ...base, name: teamName(id), style }), { colours: ['#d9dde4', '#22252d'], fit: true, ground: true });
}

/**
 * Opens the replay of one race of the current season.
 * @param index  the race's place in state.level4.season.races
 */
export function openRace(state, index, { onClose } = {}) {
  const season = state.level4.season;
  const race = season && season.races[index];
  if (!race || !Array.isArray(race.order)) return null;
  const dnf = race.pos === 0 ? 'player' : null;
  const motion = raceMotion(race.order, dnf, race.week);
  const colours = brandHexes(state);
  const reduced = document.documentElement.dataset.motion === 'reduced' || document.getElementById('app')?.dataset.motion === 'reduced';

  const backdrop = getSvg('scenes', 'race_backdrop') ? recolour(getSvg('scenes', 'race_backdrop'), colours[0], colours[1]) : null;
  const backFile = artFile('scenes', 'race_backdrop');
  const far = h('div.race-layer.race-far'); const stand = h('div.race-layer.race-stand'); const road = h('div.race-layer.race-road');
  const startG = h('div.race-gantry.race-start', { html: gantry(false, colours) });
  const finishG = h('div.race-gantry.race-finish', { html: gantry(true, colours) });
  const carEls = motion.cars.map((c) => {
    const el = h(`div.race-car${c.id === 'player' ? '.is-player' : ''}`, { data: { team: c.id }, html: teamCar(state, c.id, race.model) });
    el.append(h('span.race-smoke'));
    return el;
  });
  const lights = h('div.race-call', { text: R().lights });
  const stage = h('div.race-stage', { data: { clipped: '' } }, far, stand, road, startG, finishG, ...carEls, lights);
  // Nearer lanes are drawn on top.
  carEls.forEach((el, i) => { el.style.zIndex = String(10 + motion.cars[i].lane); });
  const lapEl = h('span.chip.race-lap'); const posEl = h('span.chip.race-pos');
  const head = h('div.row.race-head', null, h('span.race-track', { text: R().tracks[race.n % R().tracks.length] }), lapEl, posEl);
  const results = h('div.race-results', { hidden: true });
  const body = h('div.race-body', null, head, stage, results);

  const skip = button({ label: R().skip, className: 'race-skip', onClick: () => { time = motion.endAt; } });
  const done = button({ label: R().done, variant: 'primary', className: 'race-done', onClick: () => d.close() });
  done.hidden = true;
  musicMoment('race', true);
  const d = dialog({ title: t('race.title', { race: race.n + 1, races: B.motorsport.races }), wide: true, solid: true, className: 'race-dialog', body, actions: [skip, done], onClose: () => { running = false; watcher.disconnect(); musicMoment('race', false); if (onClose) onClose(); } });

  // Scenery sized to the stage, rebuilt when the window changes.
  let W = 0; let H = 0; let px = 0; let tileFar = 0; let tileRoad = 0;
  function layout() {
    const r = stage.getBoundingClientRect();
    if (!r.width || (r.width === W && r.height === H)) return;
    W = r.width; H = r.height; px = W / VIEW;
    tileFar = Math.round(H * 2.2); tileRoad = Math.round(px * 2);
    const count = (tile) => Math.ceil(W / tile) + 2;
    if (backdrop || backFile) {
      far.innerHTML = [...Array(count(tileFar)).keys()].map(() => (backdrop ? backdrop.replace('<svg ', `<svg width="${tileFar}" height="${H}" `) : `<img src="${backFile.path}" alt="" draggable="false" style="width:${tileFar}px;height:${H}px">`)).join('');
      stand.innerHTML = '';
    } else {
      const f = asImg(farTile(tileFar, H), tileFar, H); const st = asImg(standTile(tileFar, Math.round(H * 0.62), colours), tileFar, Math.round(H * 0.62));
      far.innerHTML = f.repeat(count(tileFar));
      stand.innerHTML = st.repeat(count(tileFar));
    }
    road.innerHTML = asImg(trackTile(tileRoad, Math.round(H * 0.42)), tileRoad, Math.round(H * 0.42)).repeat(count(tileRoad));
    const carW = px * 0.95;
    for (const el of carEls) el.style.width = `${carW}px`;
    startG.style.height = finishG.style.height = `${H * 0.78}px`;
  }

  // The stage is measured again only when its size changes.
  let dirty = true;
  const watcher = new ResizeObserver(() => { dirty = true; if (finished) { dirty = false; layout(); draw(0); } });
  watcher.observe(stage);
  let time = reduced ? motion.endAt : -LIGHTS;
  let cam = 1.1 - VIEW * 0.86;
  let litLights = -1;
  let last = null; let running = true; let lastRank = null; let passbyAt = 0; let started = false; let finished = false;
  const player = motion.cars.find((c) => c.id === 'player');

  function frame(now) {
    if (!running || !stage.isConnected) return;
    const dt = last === null ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    time = Math.min(motion.endAt, time + dt);
    if (dirty) { dirty = false; layout(); }
    draw(dt);
    if (time >= motion.endAt) { finish(); return; }
    requestAnimationFrame(frame);
  }

  function draw(dt) {
    const tt = Math.max(0, time);
    // The camera follows the player's car, or the leader once the player is out.
    const out = player.out(tt) > 0.5;
    // Under the start lights the camera shows the front of the grid and the gantry; then it follows the player.
    const target = time < 0.4 ? 1.1 - VIEW * 0.86 : out ? Math.max(...motion.cars.map((c) => c.at(tt))) - 0.6 * VIEW : player.at(tt) - LEAD * VIEW;
    cam = dt > 0 && time < motion.endAt ? cam + (target - cam) * Math.min(1, dt * 3) : target;
    const shift = (layer, rate, tile) => { layer.style.transform = `translate3d(${-((cam * px * rate) % tile + tile) % tile - tile}px,0,0)`; };
    shift(far, 0.12, tileFar); shift(stand, 0.4, tileFar); shift(road, 1, tileRoad);
    startG.style.transform = `translate3d(${(0.4 - cam) * px}px,0,0)`;
    finishG.style.transform = `translate3d(${(motion.L + 0.5 - cam) * px}px,0,0)`;
    const top = H * 0.6; const band = H * 0.34;
    motion.cars.forEach((c, i) => {
      const lane = c.lane / 6;
      const pull = c.out(tt);
      const x = (c.at(tt) - cam) * px;
      const y = top + band * (0.12 + lane * 0.88) + pull * band * 0.25 + (time > 0 && pull < 0.5 ? Math.sin(time * 15 + i) * 0.6 : 0);
      const s = 0.82 + 0.18 * lane;
      carEls[i].style.transform = `translate3d(${x}px,${y}px,0) translate(0,-100%) scale(${s})`;
      carEls[i].classList.toggle('is-out', pull > 0.05);
    });
    // Start lights, then the green.
    if (time < 0) {
      const on = Math.min(5, Math.floor(((time + LIGHTS) / (LIGHTS - 0.4)) * 5) + 1);
      if (on !== litLights) { litLights = on; startG.querySelectorAll('.race-light').forEach((l, k) => l.setAttribute('fill', k < on ? '#ff3b30' : '#3a1414')); }
    } else if (!started) {
      started = true;
      startG.querySelectorAll('.race-light').forEach((l) => l.setAttribute('fill', '#2bd16f'));
      lights.textContent = R().go;
      play('race_start');
      setTimeout(() => { if (!finished) lights.hidden = true; }, 900);
    }
    const order = runningOrder(motion, tt);
    const rank = order.indexOf('player') + 1;
    const lapText = t('race.lap', { lap: Math.min(motion.laps, 1 + Math.floor((tt / motion.T) * motion.laps)), laps: motion.laps });
    const posText = out ? R().out : t('race.position', { posName: posName(rank) });
    if (lapEl.textContent !== lapText) lapEl.textContent = lapText;
    if (posEl.textContent !== posText) posEl.textContent = posText;
    if (lastRank !== null && rank < lastRank && time > passbyAt) { play('track_passby'); passbyAt = time + 1.5; }
    lastRank = rank;
  }

  function finish() {
    if (finished) return;
    finished = true;
    draw(0);
    lights.textContent = R().finish; lights.hidden = false;
    play(race.pos >= 1 && race.pos <= 3 ? 'crowd_roar' : 'crowd_applause');
    clear(results);
    const summary = race.pos === 1 ? R().won : race.pos ? t('race.placed', { posName: posName(race.pos) }) : R().dnf;
    results.append(h('p.race-summary', null, icon(race.pos === 1 ? 'star' : race.pos ? 'check' : 'warning'), h('span', { text: summary })),
      h('p.list-head', { text: R().results }),
      h('ol.race-table', null, race.order.map((id, i) => h(`li${id === 'player' ? '.is-me' : ''}`, null,
        h('strong.rk-pos', { text: id === dnf ? R().dnfShort : String(i + 1) }),
        h('span.rk-name', { text: teamName(id) }),
        h('span.rk-value', { text: (id === dnf ? 0 : B.motorsport.points[i]) === 1 ? R().pointsOne : t('race.points', { points: id === dnf ? 0 : B.motorsport.points[i] }) })))));
    const table = Object.entries(season.points).sort((a, b) => b[1] - a[1]);
    const mine = table.findIndex((r) => r[0] === 'player');
    if (mine >= 0) results.append(h('p.hint', { text: t('race.standing', { posName: posName(mine + 1), points: table[mine][1] }) }));
    results.hidden = false;
    // The track shrinks so the results are in view, even on a short screen.
    body.classList.add('is-done');
    skip.hidden = true; done.hidden = false;
  }

  requestAnimationFrame(() => { layout(); draw(0); if (reduced) finish(); else requestAnimationFrame(frame); });
  return d;
}

// The races of the current season that can be watched: [{ index, n, pos }].
export function watchableRaces(state) {
  const season = state.level4 && state.level4.season;
  return season ? season.races.map((r, index) => ({ index, n: r.n, pos: r.pos, ok: Array.isArray(r.order) })).filter((r) => r.ok) : [];
}
