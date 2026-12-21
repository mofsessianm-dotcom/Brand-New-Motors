// The guide bar. During the guided first build the mechanic says what to do next and points at it,
// following the saved guide step, so a returning player never sees that again. After it, on the hub,
// the same bar becomes the advisor: the next step towards the level goals, with a button that goes there.
import { STRINGS, t } from '../data/strings.js';
import { GOALS } from '../data/goals.js';
import { formatMoney, formatNumber } from '../core/format.js';
import { nextStep } from '../sim/advice.js';
import { brandHexes } from '../sim/state.js';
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
  let current = null;     // the advice on show
  let dismissed = null;   // advice the player closed; it stays away until the next step changes
  const go = button({ label: STRINGS.advice.play, variant: 'primary', className: 'guide-go', onClick: () => {
    if (!current) return;
    if (current.play) onPlay(); else if (current.screen) onOpen(current.screen);
  } });
  const skip = button({ iconName: 'close', variant: 'ghost', title: STRINGS.guide.skip, className: 'guide-skip', onClick: () => {
    if (current) { dismissed = current.key; render(); } else store.dispatch({ type: 'skipGuide' });
  } });
  const faceEl = h('span.guide-face');
  let faceKey = '';
  const setFace = (s, mood) => {
    const key = `${mood}|${s.brand.colours}|${JSON.stringify(s.brand.logo)}`;
    if (key !== faceKey) { faceKey = key; faceEl.innerHTML = portrait('mechanic', mood, { colours: brandHexes(s), logo: s.brand.logo }); }
  };
  const el = h('aside.guide', { hidden: true }, faceEl, h('div.guide-body', null, label, text), go, skip);

  function point(selector) {
    if (selector) requestAnimationFrame(() => { const target = root.querySelector(selector); if (target) target.classList.add('guide-pulse'); });
  }
  function render() {
    root.querySelectorAll('.guide-pulse').forEach((e) => e.classList.remove('guide-pulse'));
    const s = store.get();
    const step = STEPS[s.guide];
    const entry = step && (step[getScreen()] || step['*']);
    current = null;
    if (entry) {
      el.hidden = false; el.classList.remove('is-advice');
      label.hidden = true; go.hidden = true;
      text.textContent = STRINGS.guide[entry[0]];
      setFace(s, s.guide === 'sell' ? 'happy' : 'neutral');
      // Once the first car is on sale, the clock is what makes things happen: point at it while it is stopped.
      point(s.guide === 'sell' && s.paused ? PLAY : entry[1]);
      return;
    }
    const advice = getScreen() === 'hub' && s.guide === 'done' && adviceInBar(root) ? nextStep(s) : null;
    if (!advice || advice.key === dismissed) { el.hidden = true; return; }
    if (dismissed && advice.key !== dismissed) dismissed = null;
    current = advice;
    el.hidden = false; el.classList.add('is-advice');
    label.hidden = false;
    text.textContent = adviceText(advice);
    setFace(s, advice.key === 'rescue' || advice.key === 'overdraft' ? 'worried' : advice.key === 'level_up_soon' || advice.key === 'order_ready' ? 'happy' : 'neutral');
    go.hidden = !advice.play && !advice.screen;
    go.querySelector('.btn-label').textContent = advice.play ? STRINGS.advice.play : advice.screen ? t('advice.go', { screen: STRINGS.screens[advice.screen].name }) : '';
    if (advice.play) point(PLAY);
  }
  return { el, render };
}
