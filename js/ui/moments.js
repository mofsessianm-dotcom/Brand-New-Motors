// Moments that stop the game for a look: the first sale, a level-up, the year-end report.
import { STRINGS, t } from '../data/strings.js';
import { goalsForLevel, goalProgress } from '../sim/goals.js';
import { brandHexes } from '../sim/state.js';
import { formatMoney, formatNumber, formatDate } from '../core/format.js';
import { play } from '../core/audio.js';
import { scoreBand, reviewBreakdown, buzzOf, buzzWeeksLeft } from '../sim/track.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { button, dialog, statTile, progress } from './kit.js';
import { renderCar } from './car.js';
import { goalText } from './hub.js';

export function openFirstSale(model, colours, logo) {
  const F = STRINGS.firstSale;
  const d = dialog({ title: F.title, className: 'moment',
    body: h('div.moment-body', null, model ? h('div.moment-car', { html: renderCar(model.design, { colours, logo, fit: true }) }) : null,
      h('p.dialog-text', { text: t('firstSale.body', { model: model ? model.name : '' }) })),
    actions: [button({ label: F.close, variant: 'primary', sound: 'ui_confirm', onClick: () => d.close() })] });
  return d;
}

export function openLevelUp(level, onClose) {
  const L = STRINGS.levelUp;
  const list = L[`list${level}`];
  const d = dialog({ title: t('levelUp.title', { level, name: STRINGS.levelNames[level] }), className: 'moment', onClose,
    body: h('div.moment-body', null, h('span.moment-star', null, icon('star')),
      h('p.dialog-text', { text: L[level] || L.generic }),
      list ? h('div', null, h('p.list-head', { text: L.opens }), h('ul.moment-list', null, list.map((x) => h('li', null, icon('check'), h('span', { text: x }))))) : null,
      level === 2 ? h('p.hint', { text: L.note }) : null),
    actions: [button({ label: L.close, variant: 'primary', sound: 'ui_confirm', onClick: () => d.close() })] });
  return d;
}

export function openYearReport(state, onClose) {
  const R = STRINGS.report;
  const r = state.report;
  const best = r.best ? state.models.find((m) => m.id === r.best.id) : null;
  const goals = goalsForLevel(state.level);
  const d = dialog({ title: t('report.title', { year: r.year }), wide: true, className: 'moment', onClose,
    body: h('div.moment-body', null,
      h('div.stat-grid', null,
        statTile({ label: R.sold, value: formatNumber(r.sold), iconName: 'car_designer' }),
        statTile({ label: R.income, value: formatMoney(r.income) }),
        statTile({ label: R.costs, value: formatMoney(r.costs) }),
        statTile({ label: R.profit, value: formatMoney(r.profit), iconName: 'cash' })),
      h('div.report-best', null, h('p.list-head', { text: R.best }),
        best ? h('div.report-best-row', null, h('span.report-car', { html: renderCar(best.design, { colours: brandHexes(state), logo: state.brand.logo, fit: true, ground: false }) }),
          h('strong', { text: t('report.bestLine', { name: r.best.name, count: r.best.sold }) })) : h('p.hint', { text: R.none })),
      goals.length ? h('div', null, h('p.list-head', { text: R.goals }), goals.map((g) => {
        const done = g.id in state.goalsDone;
        const { value, target } = goalProgress(state, g);
        return h(`div.goal${done ? '.is-done' : ''}`, null, h('span.goal-mark', null, done ? icon('check') : null),
          h('span.goal-main', null, h('span.goal-text', { text: goalText(g) }), !done && !g.flag ? progress(value / target) : null));
      })) : null),
    actions: [button({ label: t('report.close', { year: r.year + 1 }), variant: 'primary', sound: 'ui_confirm', onClick: () => d.close() })] });
  return d;
}

// ---------- Launch day: the cover comes off, then the magazine has its say ----------
export function reviewHeadline(state, model) {
  const band = scoreBand(model.review.score);
  const list = STRINGS.review.headlines[band];
  return t(`review.headlines.${band}.${model.review.v % list.length}`, { model: model.name, brand: state.brand.name });
}

// The car under a dust sheet. One tap pulls it off. `onRead` runs when the player asks for the review,
// `onSkip` when the dialog is closed any other way.
export function openReveal(state, model, { onRead, onSkip, reducedMotion }) {
  const V = STRINGS.reveal;
  let shown = false; let read = false;
  const text = h('p.dialog-text.reveal-text', { text: V.text });
  const stage = h('div.reveal-stage', null,
    h('div.moment-car.reveal-car', { html: renderCar(model.design, { colours: brandHexes(state), logo: state.brand.logo, fit: true }) }),
    h('div.reveal-cover', { 'aria-hidden': 'true' }));
  if (reducedMotion) stage.classList.add('is-still');
  const act = button({ label: V.pull, variant: 'primary', sound: null, className: 'reveal-go', onClick: () => {
    if (!shown) {
      shown = true;
      stage.classList.add('is-off');
      play('celebrate_small'); play('crowd_cheer_small');
      text.textContent = t('reveal.shown', { model: model.name });
      act.querySelector('.btn-label').textContent = V.read;
      return;
    }
    read = true;
    d.close();
    onRead();
  } });
  const d = dialog({ title: V.title, className: 'moment reveal', onClose: () => { if (!read) onSkip(); },
    body: h('div.moment-body', null, stage, text), actions: [act] });
  return d;
}

const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`;

// The road test as a page from the magazine. `again` is a cutting re-read from the Press tab.
export function openReview(state, model, onClose, { again = false } = {}) {
  const V = STRINGS.review;
  const r = model.review;
  const band = scoreBand(r.score);
  const parts = reviewBreakdown(r);
  const weeks = buzzWeeksLeft(model, state.week);
  const buzz = buzzOf(r.score);
  const lines = [
    h('p.review-line.is-up', null, icon('plus'), h('span', { text: V.best[r.best] })),
    h('p.review-line.is-down', null, icon('minus'), h('span', { text: V.worst[r.worst] })),
    ...r.seen.map((id) => h('p.review-line.is-down', null, icon('warning'), h('span', { text: STRINGS.track.faults[id].press }))),
    r.clean ? h('p.review-line.is-up', null, icon('check'), h('span', { text: V.clean })) : null,
    h(`p.review-line.${r.value === 'pricey' ? 'is-down' : 'is-up'}`, null, icon('cash'), h('span', { text: t(`review.value.${r.value}`, { price: formatMoney(model.price) }) })),
  ];
  const why = [['car', parts.car, parts.car.toFixed(1)], ['value', parts.value, signed(parts.value)], ['faults', parts.faults, signed(parts.faults)], ['clean', parts.clean, signed(parts.clean)]]
    .filter(([id, v]) => id === 'car' || v !== 0)
    .map(([id, v, text]) => h('div.review-why-row', null, h('span', { text: V.parts[id] }), h(`strong.${id === 'car' ? '' : v > 0 ? 'is-up' : 'is-down'}`, { text })));
  const d = dialog({ title: `${V.magazine} · ${V.roadTest}`, wide: true, className: 'moment review', onClose,
    body: h(`div.moment-body.review-page.review-${band}`, null,
      h('div.review-top', null,
        h('div.review-heading', null, h('h3.review-headline', { text: reviewHeadline(state, model) }), h('p.hint', { text: formatDate(r.week) })),
        h('div.review-stamp', { role: 'img', 'aria-label': t('review.score', { score: r.score.toFixed(1) }) }, h('strong', { text: r.score.toFixed(1) }), h('span', { text: V.outOf }))),
      h('div.moment-car.review-car', { html: renderCar(model.design, { colours: brandHexes(state), logo: state.brand.logo, fit: true }) }),
      h('div.review-lines', null, lines),
      h('p.review-verdict', { text: V.verdict[band] }),
      h('div.review-why', null, h('p.list-head', { text: V.why }), why),
      !again && weeks > 0 ? h('p.chip.review-buzz', null, icon(buzz < 0 ? 'thumb_down' : 'thumb_up'), h('span', { text: buzz > 0.01 ? t('review.buzzUp', { weeks }) : buzz < -0.01 ? t('review.buzzDown', { weeks }) : V.buzzNone })) : null),
    actions: [button({ label: again ? V.again : V.close, variant: 'primary', sound: 'ui_confirm', className: 'review-close', onClick: () => d.close() })] });
  if (!again) { play('review_drumroll'); setTimeout(() => play('review_stamp'), 1200); }
  return d;
}
