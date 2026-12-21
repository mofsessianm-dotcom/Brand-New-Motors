// The top bar: brand badge, level, cash, date, time controls, mute and settings.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { brandHexes } from '../sim/state.js';
import { allowedSpeed, effectiveSpeed } from '../sim/reduce.js';
import { formatMoney, formatMoneyShort, formatDate } from '../core/format.js';
import { h } from './dom.js';
import { icon, iconMarkup } from './icons.js';
import { renderLogo } from './logo.js';
import { button } from './kit.js';
import { getLayout } from './layout.js';

export function createTopbar({ store, getSettings, onHome, onSettings, onMute, onDebug, onHelp, showKeys }) {
  const key = (text) => (showKeys ? text : '');

  const home = button({ iconName: 'garage', variant: 'round', title: STRINGS.nav.home, onClick: onHome, className: 'tb-home' });
  const badge = h('span.tb-badge');
  const name = h('span.tb-name');
  const level = h('span.chip.tb-level', null, icon('star'), h('span.tb-level-text'));
  const cashText = h('span.tb-cash-text');
  const cash = h('span.chip.tb-cash', null, icon('cash'), cashText);
  const dateText = h('span.tb-date-text');
  const weekFill = h('span.tb-week-fill');
  const date = h('span.chip.tb-date', null, icon('calendar'), h('span.tb-date-col', null, dateText, h('span.tb-week', null, weekFill)));

  const pause = h('button.seg.seg-icon', { type: 'button' });
  const speedButtons = B.speeds.map((speed, i) => h('button.seg', {
    type: 'button', text: t('time.speed', { speed }), data: { speed },
    title: t('time.speed', { speed }) + key(t('time.keySpeed', { key: i + 1 })),
  }));
  const speed = h('div.segmented.tb-speed', { role: 'group' }, pause, speedButtons);

  const mute = button({ iconName: 'sound_on', variant: 'round', sound: null, onClick: onMute, className: 'tb-mute' });
  const settings = button({ iconName: 'settings', variant: 'round', title: STRINGS.nav.settings, onClick: onSettings });
  const help = onHelp ? button({ iconName: 'help', variant: 'round', title: STRINGS.helpUi.button, onClick: onHelp, className: 'tb-help' }) : null;
  const debug = onDebug ? button({ iconName: 'bug', variant: 'round', title: 'Test tools', onClick: onDebug }) : null;

  const el = h('header.topbar', null,
    h('div.tb-row.tb-row1', null,
      h('div.tb-brand', null, home, badge, name),
      cash,
      h('div.tb-tools', null, help, mute, settings, debug)),
    h('div.tb-row.tb-row2', null, level, date, speed));

  let lastBadge = '';
  let lastSpeedKey = '';
  let lastMuted = null;

  // Cash rolls to its new value instead of jumping, and glows green or red as it goes.
  let shownCash = null; let targetCash = null; let cashFrame = 0;
  const cashLabel = (v) => { const l = getLayout(); cashText.textContent = l.narrow || l.compact ? formatMoneyShort(v) : formatMoney(v); };
  function rollCash(to) {
    const still = document.getElementById('app')?.dataset.motion === 'reduced';
    if (shownCash === null || still || Math.abs(to - shownCash) < 2) { cancelAnimationFrame(cashFrame); shownCash = to; targetCash = to; cashLabel(to); return; }
    if (to === targetCash) { cashLabel(shownCash); return; }
    const from = shownCash; targetCash = to;
    cash.classList.remove('is-up', 'is-down'); void cash.offsetWidth; cash.classList.add(to > from ? 'is-up' : 'is-down');
    cancelAnimationFrame(cashFrame);
    let start = null;
    const step = (now) => {
      if (start === null) start = now;
      const f = Math.min(1, (now - start) / 650);
      shownCash = Math.round(from + (to - from) * (1 - (1 - f) ** 3));
      cashLabel(shownCash);
      if (f < 1) cashFrame = requestAnimationFrame(step); else shownCash = to;
    };
    cashFrame = requestAnimationFrame(step);
  }

  function render() {
    const s = store.get();
    const layout = getLayout();
    const [one, two] = brandHexes(s);
    const badgeKey = `${JSON.stringify(s.brand.logo)}|${one}|${two}`;
    if (badgeKey !== lastBadge) { badge.innerHTML = renderLogo(s.brand.logo, { colours: [one, two] }); lastBadge = badgeKey; }
    name.textContent = s.brand.name;
    level.querySelector('.tb-level-text').textContent = t(layout.roomy ? 'level' : 'levelShort', { level: s.level });
    level.title = `${t('level', { level: s.level })}: ${STRINGS.levelNames[s.level]}`;
    rollCash(s.cash);
    cash.classList.toggle('is-negative', s.cash < 0);
    dateText.textContent = formatDate(s.week, !layout.roomy);

    const eff = effectiveSpeed(s);
    const speedKey = `${s.paused}|${eff}|${s.level}`;
    if (speedKey !== lastSpeedKey) {
      lastSpeedKey = speedKey;
      pause.innerHTML = iconMarkup(s.paused ? 'play' : 'pause');
      pause.classList.toggle('is-active', s.paused);
      const label = (s.paused ? STRINGS.time.resume : STRINGS.time.pause);
      pause.title = label + key(STRINGS.time.keyPause);
      pause.setAttribute('aria-label', label);
      for (const b of speedButtons) {
        const v = Number(b.dataset.speed);
        b.hidden = !allowedSpeed(s, v);
        b.classList.toggle('is-active', !s.paused && v === eff);
      }
    }
    const muted = getSettings().muted;
    if (muted !== lastMuted) {
      lastMuted = muted;
      mute.querySelector('.icon').innerHTML = iconMarkup(muted ? 'sound_off' : 'sound_on');
      mute.title = muted ? STRINGS.sound.unmute : STRINGS.sound.mute;
      mute.setAttribute('aria-label', mute.title);
      mute.classList.toggle('is-off', muted);
    }
  }

  pause.addEventListener('click', () => store.dispatch({ type: 'setPaused', paused: !store.get().paused }));
  for (const b of speedButtons) b.addEventListener('click', () => store.dispatch({ type: 'setSpeed', speed: Number(b.dataset.speed) }));

  return {
    el,
    render,
    setHomeVisible(v) { home.hidden = !v; el.classList.toggle('has-home', v); },
    // A sale: the week's takings float up from the cash readout for a moment.
    popCash(text) { const p = h('span.tb-pop', { text, 'aria-hidden': 'true' }); cash.append(p); setTimeout(() => p.remove(), 1500); },
    setWeekProgress(f, running) {
      weekFill.style.transform = `scaleX(${Math.max(0, Math.min(1, f)).toFixed(3)})`;
      date.classList.toggle('is-stopped', !running);
    },
  };
}
