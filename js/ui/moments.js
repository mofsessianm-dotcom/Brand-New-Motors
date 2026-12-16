// Moments that stop the game for a look: the first sale, a level-up, the year-end report.
import { STRINGS, t } from '../data/strings.js';
import { goalsForLevel, goalProgress } from '../sim/goals.js';
import { brandHexes } from '../sim/state.js';
import { formatMoney, formatNumber } from '../core/format.js';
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
