// The guide bar. During the guided first build the mechanic says what to do next and points at it,
// following the saved guide step, so a returning player never sees that again. At Level 2 the same bar
// walks the player through a first factory run and a first prototype (`tour` in the state). Otherwise,
// on the hub, it is the advisor: the next step towards the level goals, with a button that goes there.
import { STRINGS, t } from '../data/strings.js';
import { GOALS } from '../data/goals.js';
import { formatMoney, formatNumber } from '../core/format.js';
import { nextStep } from '../sim/advice.js';
import { brandHexes } from '../sim/state.js';
import { tourPart, TOUR_PARTS } from '../sim/tour.js';
import { lineCost } from '../sim/factory.js';
import { FOUND } from '../sim/track.js';
import { portrait } from './portraits.js';
import { h } from './dom.js';
import { button } from './kit.js';

// For each step and screen: the line to say and what to point at.
const STEPS = {
  design: { hub: ['design_hub', '.tile[data-screen="design"]'], design: ['design_screen', '.dz-save'] },
  price: { hub: ['price_hub', '.tile[data-screen="design"]'], design: ['price_design', '.dz-sell'], price: ['price_screen', '.price-go'] },
  sell: { '*': ['sell_any', null] },
  brand: { hub: ['brand_hub', '.tile[data-screen="brand"]'], brand: ['brand_studio', '.studio-tabs .tab:nth-child(4)'] },
};
const PLAY = '.tb-speed .seg-icon';

// ---------- The Level 2 tour ----------
// The tour shows on the hub, the factory and the Test Track; while the player only has to wait, just on
// the hub and the screen where it happens. Design and the price screen show it only while building the
// first prototype, so it never gets in the way of designing otherwise.
const TOUR_SCREENS = ['hub', 'factory', 'track'];
const door = (id) => `.tile[data-screen="${id}"]`;
const factoryTab = (n) => `.factory .fx-tabs .tabs-bar .tab:nth-child(${n})`;
const trackTab = (n) => `.track .tk-tabs .tabs-bar .tab:nth-child(${n})`;

// What the bar says on this screen at this step of the tour: { key, vars, point, go, play, mood, label },
// or null where it stays hidden.
export function tourEntry(s, screen) {
  const part = tourPart(s.tour);
  if (!part) return null;
  const on = (id) => screen === id;
  // Away from the screen where the step happens: say where to go, with a button that goes there.
  const away = (key, target, mood) => ({ key, go: target, point: on('hub') ? [door(target)] : [], mood });
  let e = null;
  switch (s.tour) {
    case 'line': {
      const cost = lineCost(s, 0);
      if (s.cash < cost) e = { key: 'line_save', vars: { cost: formatMoney(cost) }, play: s.paused, screens: ['hub', 'factory'] };
      else e = on('factory') ? { key: 'line', point: ['.fx-buy-line'] } : away('line_hub', 'factory');
      break;
    }
    case 'model':
      e = on('factory') ? { key: 'model', point: ['.fx-pick .fx-model', '.fx-model-btn', factoryTab(1)] } : away('model_hub', 'factory');
      break;
    case 'run':
      e = s.paused ? { key: 'run_play', play: true } : { key: 'run_wait', screens: ['hub', 'factory'] };
      break;
    case 'neck':
      e = on('factory') ? { key: 'neck', point: ['.fx-station-row.is-neck', factoryTab(1)], mood: 'happy' } : away('neck_hub', 'factory', 'happy');
      break;
    case 'proto':
      if (on('design')) e = { key: 'proto_design', point: ['.dz-sell', '.dz-save'], screens: ['design'] };
      else if (on('price')) e = { key: 'proto_price', point: ['.price-proto'], screens: ['price'] };
      else if (on('track')) e = { key: 'proto_track', point: ['.tk-open-designer'] };
      else e = away('proto_hub', 'design');
      break;
    case 'test':
      e = on('track') ? { key: 'test', point: ['.tk-run-all', trackTab(1)] } : away('test_hub', 'track');
      break;
    case 'launch': {
      const p = s.prototype;
      if (!p) return null;
      if (p.faults.some((f) => f.s === FOUND)) e = on('track') ? { key: 'fix', point: ['.tk-fix', trackTab(2)], mood: 'worried' } : away('fix_hub', 'track', 'worried');
      else if (p.queue.length) e = s.paused ? { key: 'testing_play', play: true } : { key: 'testing_wait', screens: ['hub', 'track'] };
      else e = on('track') ? { key: 'launch', point: ['.tk-launch-go', trackTab(3)], mood: 'happy' } : away('launch_hub', 'track', 'happy');
      break;
    }
    default:
      return null;
  }
  if (!(e.screens || TOUR_SCREENS).includes(screen)) return null;
  const steps = TOUR_PARTS[part];
  return {
    point: [], mood: 'neutral', vars: {}, ...e, mood: e.mood || 'neutral',
    label: `${STRINGS.tour.parts[part]} · ${t('tour.count', { n: steps.indexOf(s.tour) + 1, total: steps.length })}`,
  };
}

// The advisor bar needs room: on a narrow screen, or a short one in the tall arrangement, the hub
// shows the next step at the top of its goals instead.
export const adviceInBar = (root) => root.dataset.narrow !== '1' && !(root.dataset.shape === 'tall' && window.innerHeight < 760);

export function adviceText(advice) {
  const goal = advice.goal && GOALS.find((g) => g.id === advice.goal);
  const target = goal ? (goal.cash ? formatMoney(goal.target) : formatNumber(goal.target || 0)) : '';
  return t(`advice.${advice.key}`, { target, count: advice.count ? formatNumber(advice.count) : '', model: advice.model || '' });
}

export function createGuide({ store, getScreen, root, onOpen, onPlay }) {
  const label = h('span.guide-label', { text: STRINGS.advice.title });
  const text = h('p.guide-text');
  let mode = null;        // 'guide' (the first build), 'tour' (Level 2) or 'advice'
  let current = null;     // where the button goes: { screen, play, key }
  let dismissed = null;   // advice the player closed; it stays away until the next step changes
  const go = button({ label: STRINGS.advice.play, variant: 'primary', className: 'guide-go', onClick: () => {
    if (!current) return;
    if (current.play) onPlay(); else if (current.screen) onOpen(current.screen);
  } });
  const skip = button({ iconName: 'close', variant: 'ghost', title: STRINGS.guide.skip, className: 'guide-skip', onClick: () => {
    if (mode === 'advice' && current) { dismissed = current.key; render(); } else if (mode === 'tour') store.dispatch({ type: 'skipTour' }); else store.dispatch({ type: 'skipGuide' });
  } });
  const setSkip = (title) => { skip.title = title; skip.setAttribute('aria-label', title); };
  const faceEl = h('span.guide-face');
  let faceKey = '';
  const setFace = (s, mood) => {
    const key = `${mood}|${s.brand.colours}|${JSON.stringify(s.brand.logo)}`;
    if (key !== faceKey) { faceKey = key; faceEl.innerHTML = portrait('mechanic', mood, { colours: brandHexes(s), logo: s.brand.logo }); }
  };
  const el = h('aside.guide', { hidden: true }, faceEl, h('div.guide-body', null, label, text), go, skip);

  // The glow on the thing to tap. Screens rebuild their panels as numbers change and tabs switch, so
  // the glow is put back whenever the page changes, on the next frame, without restarting its pulse.
  let pointAt = [];
  let frame = 0;
  function applyPoint() {
    frame = 0;
    let target = null;
    for (const sel of pointAt) { target = root.querySelector(sel); if (target) break; }
    root.querySelectorAll('.guide-pulse').forEach((e) => { if (e !== target) e.classList.remove('guide-pulse'); });
    if (target && !target.classList.contains('guide-pulse')) target.classList.add('guide-pulse');
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(applyPoint); };
  new MutationObserver(() => { if (pointAt.length) schedule(); }).observe(root, { childList: true, subtree: true });
  function point(selectors) { pointAt = selectors.filter(Boolean); schedule(); }

  function showGo() {
    go.hidden = !current || (!current.play && !current.screen);
    if (!go.hidden) go.querySelector('.btn-label').textContent = current.play ? STRINGS.advice.play : t('advice.go', { screen: STRINGS.screens[current.screen].name });
  }

  function render() {
    const s = store.get();
    const screen = getScreen();
    const step = STEPS[s.guide];
    const entry = step && (step[screen] || step['*']);
    current = null; mode = null;
    el.classList.remove('is-advice', 'is-tour');
    if (entry) {
      mode = 'guide';
      el.hidden = false;
      label.hidden = true; go.hidden = true;
      setSkip(STRINGS.guide.skip);
      text.textContent = STRINGS.guide[entry[0]];
      setFace(s, s.guide === 'sell' ? 'happy' : 'neutral');
      // Once the first car is on sale, the clock is what makes things happen: point at it while it is stopped.
      point([s.guide === 'sell' && s.paused ? PLAY : entry[1]]);
      return;
    }
    const advice = screen === 'hub' && s.guide === 'done' && adviceInBar(root) ? nextStep(s) : null;
    // Money trouble comes before the tour.
    const urgent = advice && (advice.key === 'rescue' || advice.key === 'overdraft');
    const tour = s.guide === 'done' && !urgent ? tourEntry(s, screen) : null;
    // On a narrow hub the tour leads the goals instead of taking the bar; the door it names still glows.
    if (tour && screen === 'hub' && !adviceInBar(root)) {
      el.hidden = true;
      point(tour.point);
      return;
    }
    if (tour) {
      mode = 'tour';
      el.hidden = false; el.classList.add('is-tour');
      label.hidden = false; label.textContent = tour.label;
      setSkip(STRINGS.tour.skip);
      text.textContent = t(`tour.${tour.key}`, tour.vars);
      setFace(s, tour.mood);
      current = { screen: tour.go && tour.go !== screen ? tour.go : null, play: !!tour.play, key: tour.key };
      showGo();
      point(tour.point.length ? tour.point : tour.play ? [PLAY] : []);
      return;
    }
    point([]);
    if (!advice || advice.key === dismissed) { el.hidden = true; return; }
    if (dismissed && advice.key !== dismissed) dismissed = null;
    mode = 'advice';
    current = { screen: advice.screen, play: !!advice.play, key: advice.key };
    el.hidden = false; el.classList.add('is-advice');
    label.hidden = false; label.textContent = STRINGS.advice.title;
    setSkip(STRINGS.guide.skip);
    text.textContent = adviceText(advice);
    setFace(s, advice.key === 'rescue' || advice.key === 'overdraft' ? 'worried' : advice.key === 'level_up_soon' || advice.key === 'order_ready' ? 'happy' : 'neutral');
    showGo();
    if (advice.play) point([PLAY]);
  }
  return { el, render };
}
