// Level 1 screens: Money, Marketing and Market.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { BUYERS } from '../data/buyers.js';
import { awarenessOfGroup, overallAwareness } from '../sim/meters.js';
import { formatMoney, formatMoneyShort } from '../core/format.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, statTile, toast, progress, popover } from './kit.js';
import { play } from '../core/audio.js';
import { brandValue, brandValueParts, overdraftWeeksLeft, buyBackPrice } from '../sim/money.js';

const head = (id, iconName) => h('header.screen-head', null, icon(iconName, 'screen-icon'),
  h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens[id].name }), h('p.screen-blurb', { text: STRINGS.screens[id].blurb })));

// A small bar chart of profit. Charts are always drawn in code.
function profitChart(rows) {
  const values = rows.map((r) => r.profit);
  const peak = Math.max(1, ...values.map(Math.abs));
  const w = 100 / Math.max(rows.length, 1);
  const bars = rows.map((r, i) => {
    const hgt = (Math.abs(r.profit) / peak) * 44;
    return `<rect x="${(i * w + w * 0.15).toFixed(2)}" y="${(r.profit >= 0 ? 50 - hgt : 50).toFixed(2)}" width="${(w * 0.7).toFixed(2)}" height="${Math.max(0.6, hgt).toFixed(2)}" rx="0.8" fill="${r.profit >= 0 ? 'var(--good)' : 'var(--bad)'}"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${STRINGS.money.chart}"><line x1="0" y1="50" x2="100" y2="50" stroke="#56628a" stroke-width="0.6"/>${bars}</svg>`;
}

export function createMoney({ store, onRescue }) {
  const M = STRINGS.money;
  const render = (mode) => {
    const s = store.get();
    const rows = mode === 'weeks'
      ? s.ledger.weeks.slice(-12).map((w) => ({ label: t('money.weekLabel', { week: w.w }), income: w.income, costs: w.parts + w.fixed + w.marketing + (w.other || 0) + (w.warranty || 0) + (w.investors || 0), built: w.built }))
      : s.ledger.months.slice(-12).map((m) => ({ label: t('money.monthLabel', { year: Math.floor(m.m / 12) + 1, month: (m.m % 12) + 1 }), income: m.income, costs: m.costs, built: m.built }));
    for (const r of rows) r.profit = r.income - r.costs;
    if (!rows.length) return h('p.hint', { text: M.empty });
    const list = h('div.scroll.money-list');
    list.append(h('div.money-row.money-row-head', null, h('span'), h('span', { text: M.income }), h('span', { text: M.costs }), h('span', { text: M.profit })));
    for (const r of [...rows].reverse()) {
      list.append(h('div.money-row', null, h('span.money-when', { text: r.label }), h('span', { text: formatMoneyShort(r.income) }), h('span', { text: formatMoneyShort(r.costs) }),
        h(`strong.${r.profit >= 0 ? 'is-up' : 'is-down'}`, { text: formatMoneyShort(r.profit) })));
    }
    return h('div.money-pane', null, h('div.money-chart', { html: profitChart(rows) }), list);
  };
  // The screen is drawn again whenever the week, the cash or the overdraft changes, keeping the open tab.
  const el = h('div.screen.money');
  let tab = 'weeks';
  let drawn = '';
  const keyOf = (st) => `${st.week}|${st.cash}|${JSON.stringify(st.money)}|${st.level}|${st.ledger.weeks.length}`;
  function build() {
  const s = store.get();
  drawn = keyOf(s);
  const last = s.ledger.weeks[s.ledger.weeks.length - 1];
  const month = s.ledger.months[s.ledger.months.length - 1];
  clear(el);
  el.append(head('money', 'money'),
    h('div.scroll.money-top', null, h('div.stat-grid.money-tiles', null,
      statTile({ label: M.cash, value: formatMoney(s.cash), iconName: 'cash' }),
      statTile({ label: M.lastWeek, value: last ? formatMoney(last.income - last.parts - last.fixed - last.marketing - (last.other || 0) - (last.warranty || 0) - (last.investors || 0)) : formatMoney(0) }),
      statTile({ label: M.thisMonth, value: month ? formatMoney(month.income - month.costs) : formatMoney(0) }),
      valueTile(s)),
    standing(s)),
    tabs({ className: 'panel money-tabs', initial: tab, onChange: (id) => { tab = id; }, items: [{ id: 'weeks', label: M.weeks, render: () => render('weeks') }, { id: 'months', label: M.months, render: () => render('months') }] }),
    h('p.hint', { text: t('money.rentNote', { rent: formatMoney(B.garage.rent) }) }));
  }
  let seen = false;
  const stop = store.subscribe((st) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (keyOf(st) !== drawn) build();
  });
  build();
  return { el, leave() { stop(); return true; } };

  // Brand value, with what it is made of one tap away.
  function valueTile(st) {
    const p = brandValueParts(st);
    const b = h('button.stat.money-value', { type: 'button' }, icon('star'), h('span.stat-text', null, h('span.stat-label', { text: M.brandValue }), h('span.stat-value', { text: formatMoney(brandValue(st)) })));
    b.addEventListener('click', () => {
      play('ui_open');
      popover(b, M.valueTitle, h('div', null,
        h('div.review-why', null, [['level', p.level], ['meters', p.meters], ['profit', p.profit]].map(([id, v]) => h('div.review-why-row', null, h('span', { text: t(`money.valueParts.${id}`, { level: st.level }) }), h('strong', { text: formatMoney(v) })))),
        h('p.popover-text', { text: M.valueNote })));
    });
    return b;
  }

  // The overdraft, the rescue waiting to be chosen, and the investors' shares.
  function standing(st) {
    const rows = [];
    if (st.money.rescueDue && st.cash < 0) {
      rows.push(h('div.money-alert.is-bad', null, icon('warning'), h('span', { text: M.rescueDue }),
        button({ label: M.rescueOpen, variant: 'primary', className: 'money-rescue', onClick: () => onRescue() })));
    } else if (st.money.overdraft) {
      const weeks = overdraftWeeksLeft(st);
      rows.push(h('div.money-alert', null, icon('warning'), h('span', { text: t('money.overdraft', { weeks: weeks === 1 ? M.weeksOne : t('money.weeksMany', { count: weeks }) }) })));
    }
    if (st.money.shares > 0) {
      const price = buyBackPrice(st);
      rows.push(h('div.money-alert', null, icon('market'), h('span', { text: t('money.investors', { share: Math.round(B.money.shareOfProfit * 100 * st.money.shares) }) }),
        button({ label: t('money.buyBack', { cost: formatMoney(price) }), locked: st.cash < price, sound: null, className: 'money-buyback', onClick: () => {
          if (store.get().cash < price) { play('ui_denied'); toast(t('money.cannotAfford', { cost: formatMoney(price) }), 'warn'); return; }
          play('cash_big');
          store.dispatch({ type: 'buyBackShare' });
          toast(M.buyBackDone, 'good');
        } })));
    }
    return rows.length ? h('div.money-standing', null, rows) : null;
  }
}

export function createMarketing({ store }) {
  const K = STRINGS.marketingScreen;
  const box = h('div.scroll.loop-list');
  const render = () => {
    const s = store.get();
    clear(box);
    const running = s.flyers.weeksLeft > 0;
    box.append(h('section.panel.loop-card', null,
      h('div.loop-card-head', null, icon('marketing', 'loop-icon'), h('h2.panel-title', { text: K.flyers })),
      h('p', { text: t('marketingScreen.flyersText', { weeks: B.flyers.weeks }) }),
      h('div.field', null, h('span.field-label', { text: `${K.awareness}: ${Math.round(overallAwareness(s))}` }), progress(overallAwareness(s) / 100)),
      running ? h('p.chip', null, icon('check'), h('span', { text: t('marketingScreen.running', { weeks: s.flyers.weeksLeft }) }))
        : button({ label: t('marketingScreen.print', { cost: formatMoney(B.flyers.cost) }), variant: 'primary', sound: 'ad_launch', className: 'flyers-go', onClick: () => {
          if (store.get().cash < B.flyers.cost) { toast(t('marketingScreen.cannotAfford', { cost: formatMoney(B.flyers.cost) }), 'warn'); return; }
          store.dispatch({ type: 'buyFlyers' }); toast(K.printed, 'good'); render();
        } })));
    for (const [id, level] of [['radio', 2], ['billboards', 2], ['magazines', 3], ['tv', 3]]) {
      box.append(h('section.panel.loop-card.is-locked', null, h('div.loop-card-head', null, icon('lock', 'loop-icon'), h('h2.panel-title', { text: K.later[id] })), h('p.hint', { text: t('locked', { level }) })));
    }
  };
  render();
  return { el: h('div.screen.loop-screen', null, head('marketing', 'marketing'), box) };
}

export function createMarket({ store }) {
  const K = STRINGS.marketScreen;
  const s = store.get();
  const box = h('div.scroll.loop-list.loop-grid');
  for (const b of BUYERS) {
    box.append(h('section.panel.loop-card', null,
      h('h2.panel-title', { text: STRINGS.buyers[b.id] }),
      h('p', { text: t('marketScreen.budget', { low: formatMoney(b.budget[0]), high: formatMoney(b.budget[1]) }) }),
      h('p.hint', { text: `${K.likes}: ${b.likes.map((r) => STRINGS.ratings[r]).join(', ')}` }),
      h('p.hint', { text: t('marketScreen.perMonth', { count: b.portside }) }),
      h('div.row', null, h('span.chip', { text: t('marketScreen.aware', { value: Math.round(awarenessOfGroup(s, b.id)) }) }), h('span.chip', { text: t('marketScreen.rep', { value: Math.round(s.meters.reputation[b.id]) }) }))));
  }
  return { el: h('div.screen.loop-screen', null, h('header.screen-head', null, icon('market', 'screen-icon'), h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens.market.name }), h('p.screen-blurb', { text: K.intro }))), box) };
}
