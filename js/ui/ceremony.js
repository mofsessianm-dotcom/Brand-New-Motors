// The stage for awards night and the Legend ceremony (the `ceremony_stage` art slot, drawn in code until
// a file is supplied), confetti in the brand colours, a trophy, and awards night itself: the host opens
// one envelope per category, and the winner (the player's car, or a rival's) rolls onto the stage.
import { STRINGS, t } from '../data/strings.js';
import { AWARD_IDS } from '../sim/level4.js';
import { RIVAL_RACE_CARS } from '../data/rivals.js';
import { play } from '../core/audio.js';
import { artFile, getSvg, recolour } from '../core/assets.js';
import { mixHex } from '../data/palette.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, dialog } from './kit.js';
import { renderCar } from './car.js';
import { portrait } from './portraits.js';
import { newDesign, cleanDesign } from '../sim/car.js';
import { brandHexes } from '../sim/state.js';
import { musicMoment } from '../core/music.js';

let serial = 0;

// The stage: velvet curtains, a lit back wall washed in the brand colour, crossing spotlights and a glossy floor.
export function stageArt(colours) {
  const svg = getSvg('scenes', 'ceremony_stage');
  if (svg) return recolour(svg, colours[0], colours[1]);
  const file = artFile('scenes', 'ceremony_stage');
  if (file) return `<img src="${file.path}" alt="" draggable="false" class="stage-art">`;
  serial += 1;
  const u = `st${serial}`;
  const wash = mixHex(colours[0], '#16121f', 0.55);
  const folds = (x0, dir) => [0, 1, 2, 3, 4].map((i) => `<path d="M${x0 + dir * i * 14} 0V170" stroke="#000" stroke-opacity="${0.18 + (i % 2) * 0.12}" stroke-width="5"/>`).join('');
  return `<svg viewBox="0 0 400 200" class="stage-art" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <defs><radialGradient id="${u}w" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="${wash}"/><stop offset="1" stop-color="#0d0b12"/></radialGradient>
      <linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4a0f17"/><stop offset=".5" stop-color="#8c1c28"/><stop offset="1" stop-color="#5a1219"/></linearGradient>
      <linearGradient id="${u}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a22"/><stop offset="1" stop-color="#1a130f"/></linearGradient>
      <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8" stop-opacity=".32"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient></defs>
    <rect width="400" height="200" fill="url(#${u}w)"/>
    ${[...Array(11).keys()].map((i) => `<circle cx="${70 + i * 26}" cy="26" r="2.2" fill="#fff6d8" fill-opacity=".7"/>`).join('')}
    <rect y="150" width="400" height="50" fill="url(#${u}f)"/><rect y="150" width="400" height="2" fill="${colours[0]}" fill-opacity=".8"/>
    <path d="M150 0L120 150H200Z M250 0L200 150H280Z" fill="url(#${u}b)"/>
    <ellipse cx="200" cy="156" rx="78" ry="9" fill="#fff6d8" fill-opacity=".12"/>
    <path d="M0 0H70C64 60 58 120 66 170H0Z" fill="url(#${u}c)"/>${folds(10, 1)}
    <path d="M400 0H330C336 60 342 120 334 170H400Z" fill="url(#${u}c)"/>${folds(390, -1)}
    <path d="M0 0H400V16C330 26 270 20 200 26C130 20 70 26 0 16Z" fill="#6a141e"/><path d="M0 16C70 26 130 20 200 26C270 20 330 26 400 16" fill="none" stroke="#e2b13c" stroke-width="1.4"/>
  </svg>`;
}

// A cup: gold (the default), silver or bronze.
const METALS = { gold: ['#8a6416', '#f4d77a', '#d7a734', '#7a5612'], silver: ['#5e636b', '#f2f4f7', '#b9c0cc', '#4f545c'], bronze: ['#6b3d1e', '#e8a978', '#b86d3c', '#5a3218'] };
export function trophyArt(metal = 'gold') {
  serial += 1;
  const u = `tr${serial}`;
  const m = METALS[metal] || METALS.gold;
  return `<svg viewBox="0 0 60 80" class="trophy-art" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${m[0]}"/><stop offset=".4" stop-color="${m[1]}"/><stop offset=".7" stop-color="${m[2]}"/><stop offset="1" stop-color="${m[3]}"/></linearGradient></defs>
    <path d="M14 6H46V22C46 34 39 42 30 42C21 42 14 34 14 22Z" fill="url(#${u})"/>
    <path d="M14 10H6C6 22 11 28 16 29M46 10H54C54 22 49 28 44 29" fill="none" stroke="url(#${u})" stroke-width="3.4"/>
    <rect x="27" y="42" width="6" height="14" fill="url(#${u})"/><path d="M18 56H42L44 64H16Z" fill="url(#${u})"/><rect x="12" y="64" width="36" height="10" rx="1.5" fill="#2b2620"/>
    <path d="M19 9C19 20 21 30 26 36" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/></svg>`;
}

// Confetti over a stage, in the brand colours.
export function confetti(colours, count = 28) {
  const box = h('div.confetti', { 'aria-hidden': 'true' });
  const tones = [colours[0], colours[1], '#f4d77a', '#ffffff'];
  for (let i = 0; i < count; i += 1) {
    const p = h('span.confetti-bit');
    p.style.left = `${(i * 37) % 100}%`;
    p.style.background = tones[i % tones.length];
    p.style.animationDelay = `${((i * 73) % 100) / 70}s`;
    p.style.animationDuration = `${2.4 + ((i * 29) % 10) / 8}s`;
    box.append(p);
  }
  return box;
}

const rivalCarName = (id, year) => { const cars = STRINGS.rivals[id].cars; return cars[year % cars.length]; };
function rivalCar(id) {
  const base = newDesign('sedan');
  return cleanDesign({ ...base, name: 'Rival', style: { ...base.style, paint: RIVAL_RACE_CARS[id].paint, paintType: 'metallic' } });
}

/**
 * Awards night: the host opens one envelope per category, then the results.
 * Shown at the year end, before the year-end report. `onClose` runs when it ends or is closed.
 */
export function openAwards(state, { onClose } = {}) {
  const night = state.level4.night;
  if (!night) return null;
  const A = STRINGS.awardsNight;
  const colours = brandHexes(state);
  const results = AWARD_IDS.map((id) => night.results.find((r) => r.id === id) || { id, winner: 'none', model: null });
  const won = results.filter((r) => r.winner === 'player');
  // Steps: 0 welcome; 1..4 a category, first closed then opened; 5 the results.
  let step = 0; let opened = false;
  const onStage = h('div.stage-centre');
  const fx = h('div.stage-fx');
  const stage = h('div.ceremony-stage', { data: { clipped: '' } }, h('div.stage-back', { html: stageArt(colours) }), onStage, fx,
    h('span.stage-host', { html: portrait('host', 'happy'), title: A.host }));
  const words = h('div.ceremony-words');
  const primary = button({ label: A.open, variant: 'primary', className: 'aw-next', sound: null, onClick: () => advance() });
  const skip = button({ label: A.skip, className: 'aw-skip', onClick: () => { step = AWARD_IDS.length + 1; render(); } });
  musicMoment('awards', true);
  const d = dialog({ title: t('awardsNight.title', { year: night.year }), wide: true, solid: true, className: 'awards-dialog', body: h('div.ceremony-body', null, stage, words), actions: [skip, primary], onClose: () => { musicMoment('awards', false); if (onClose) onClose(); } });

  function winnerName(r) {
    if (r.winner === 'player') {
      const m = state.models.find((x) => x.id === r.model);
      return t('awardsNight.winnerYou', { model: m ? m.name : '', brand: state.brand.name });
    }
    return t('awardsNight.winnerRival', { car: rivalCarName(r.winner, night.year), rival: STRINGS.rivals[r.winner].name });
  }
  function carOnStage(r) {
    const m = r.winner === 'player' ? state.models.find((x) => x.id === r.model) : null;
    const design = m ? m.design : rivalCar(r.winner);
    return h('div.stage-car.is-rolling', { html: renderCar(design, { colours, logo: state.brand.logo, fit: true, ground: true }) });
  }
  function envelope() {
    return h('div.stage-envelope', { html: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="2" y="2" width="76" height="50" rx="4" fill="#efe6cf"/><path d="M2 6L40 32L78 6" fill="none" stroke="#c9b98f" stroke-width="2.4"/><circle cx="40" cy="31" r="7" fill="${colours[0]}"/><path d="M36 31h8" stroke="#fff" stroke-width="1.6"/></svg>` });
  }

  function render() {
    clear(onStage); clear(fx); clear(words);
    const last = AWARD_IDS.length + 1;
    skip.hidden = step === 0 || step >= last;
    if (step === 0) {
      onStage.append(h('div.stage-trophy', { html: trophyArt() }));
      words.append(h('p.ceremony-line', { text: A.welcome }));
      primary.querySelector('.btn-label').textContent = A.next;
      return;
    }
    if (step >= last) {
      onStage.append(h('div.stage-trophy', { html: trophyArt() }));
      if (won.length) fx.append(confetti(colours));
      words.append(h('p.ceremony-line', { text: won.length > 1 ? t('awardsNight.summaryMany', { count: won.length }) : won.length ? A.summaryOne : A.summaryNone }),
        h('p.list-head', { text: A.tonight }),
        h('ul.aw-list', null, results.map((r) => h(`li${r.winner === 'player' ? '.is-me' : ''}`, null, icon(r.winner === 'player' ? 'star' : 'check'),
          h('span', null, h('strong', { text: STRINGS.level4.awardNames[r.id] }), h('span.hint', { text: ` · ${winnerName(r)}` }))))));
      primary.querySelector('.btn-label').textContent = A.finish;
      return;
    }
    const r = results[step - 1];
    words.append(h('p.ceremony-cat', { text: t('awardsNight.category', { award: STRINGS.level4.awardNames[r.id] }) }), h('p.hint', { text: A.hints[r.id] }));
    if (!opened) {
      onStage.append(envelope());
      primary.querySelector('.btn-label').textContent = A.open;
      return;
    }
    onStage.append(carOnStage(r));
    const mine = r.winner === 'player';
    if (mine) fx.append(confetti(colours));
    words.append(h(`p.ceremony-winner${mine ? '.is-me' : ''}`, null, icon(mine ? 'star' : 'check'), h('span', { text: winnerName(r) })),
      h('p.hint', { text: mine ? A.youWon : A.rivalWon }));
    primary.querySelector('.btn-label').textContent = step === AWARD_IDS.length ? A.results : A.next;
  }

  function advance() {
    const last = AWARD_IDS.length + 1;
    if (step === 0) { step = 1; opened = false; play('ui_confirm'); render(); return; }
    if (step >= last) { d.close(); return; }
    if (!opened) {
      opened = true;
      const r = results[step - 1];
      play('review_drumroll');
      setTimeout(() => { if (r.winner === 'player') { play('awards_fanfare'); play('confetti_pop'); } play('crowd_applause'); }, 400);
      render();
      return;
    }
    step += 1; opened = false; play('ui_confirm'); render();
  }

  render();
  return d;
}
