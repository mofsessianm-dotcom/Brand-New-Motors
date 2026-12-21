// Special orders on screen: the Orders tab of the Market screen (offers and the order being delivered),
// the dialog that picks which car takes an order, and the small card on the hub's Goals tab.
import { STRINGS, t } from '../data/strings.js';
import { BALANCE as B } from '../data/balance.js';
import { formatMoney, formatNumber } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, toast, dialog, progress } from './kit.js';
import { brandHexes } from '../sim/state.js';
import { orderFit, orderPlan } from '../sim/orders.js';
import { unitCost } from '../sim/factory.js';
import { renderCar } from './car.js';

const O = () => STRINGS.orders;
export const customerName = (id) => O().customers[id] || id;
const oneDecimal = (v) => (Math.round(v * 10) / 10).toString();

// The brief as short chips: "Efficiency 55 or more", "A Sedan".
function briefChips(order) {
  const chips = order.needs.map(([rating, min]) => h('span.chip.ord-need', { text: t('orders.needRating', { rating: STRINGS.ratings[rating], min }) }));
  if (order.body) chips.push(h('span.chip.ord-need', { text: t('orders.needBody', { body: STRINGS.bodies[order.body] }) }));
  return h('div.row.ord-needs', null, ...chips);
}

// An offer waiting for an answer.
function offerCard(store, order, onDesign) {
  const s = store.get();
  const left = order.expires - s.week;
  return h('section.panel.loop-card.ord-card', { data: { order: order.id } },
    h('div.loop-card-head', null, icon('goal', 'loop-icon'), h('h2.panel-title', { text: t('orders.wants', { customer: customerName(order.cust), count: formatNumber(order.count) }) })),
    h('p.hint', { text: t('orders.group', { group: STRINGS.buyers[order.group] }) }),
    h('span.field-label', { text: O().needs }), briefChips(order),
    h('p.ord-pay', { text: t('orders.pays', { price: formatMoney(order.price) }) }),
    h('p.hint', { text: t('orders.total', { total: formatMoney(order.price * order.count), bonus: formatMoney(order.bonus) }) }),
    h('p.hint', { text: `${t('orders.deadline', { weeks: order.weeks })} · ${left <= 1 ? O().expiresOne : t('orders.expires', { weeks: left })}` }),
    h('div.row.st-buttons', null,
      button({ label: O().pick, variant: 'primary', className: 'ord-pick', onClick: () => {
        if (store.get().orders.active) { play('ui_denied'); toast(O().busy, 'warn'); return; }
        openOrderPick(store, order, { onDesign });
      } }),
      button({ label: O().decline, className: 'ord-decline', onClick: () => { store.dispatch({ type: 'declineOrder', id: order.id }); toast(O().declined); } })));
}

// The order being delivered: how far along it is, and whether the spare cars will finish it in time.
export function activeOrderCard(store, { compact = false } = {}) {
  const s = store.get();
  const a = s.orders.active;
  if (!a) return null;
  const model = s.models.find((m) => m.id === a.model);
  const left = Math.max(0, a.due - s.week);
  const plan = model ? orderPlan(s, a, model) : null;
  const onLine = s.factory.lines.some((l) => l.modelId === a.model);
  const card = h(`section.panel.loop-card.ord-active${compact ? '.is-compact' : ''}`, { data: { order: a.id } },
    h('div.loop-card-head', null, icon('factory', 'loop-icon'), h('h2.panel-title', { text: compact ? t('orders.wants', { customer: customerName(a.cust), count: formatNumber(a.count) }) : O().active })),
    compact ? null : h('p', { text: t('orders.wants', { customer: customerName(a.cust), count: formatNumber(a.count) }) }),
    model ? h('p.hint', { text: t('orders.building', { model: model.name }) }) : null,
    h('div.field', null, h('span.field-label', { text: `${t('orders.progress', { done: formatNumber(a.delivered), count: formatNumber(a.count) })} · ${left <= 1 ? O().weekLeft : t('orders.weeksLeft', { weeks: left })}` }), progress(a.delivered / a.count)));
  if (a.extended) card.append(h('p.hint', { text: O().extended }));
  if (plan) card.append(plan.ok ? h('p.chip.ord-ok', null, icon('check'), h('span', { text: O().onTrack })) : h('p.tk-warn', null, icon('warning'), h('span', { text: t('orders.behind', { need: oneDecimal(Math.max(0.1, plan.need - plan.spare)) }) })));
  if (!compact) card.append(h('p.hint', { text: onLine ? O().how : O().garageHow }));
  return card;
}

export function ordersPane(store, { onDesign } = {}) {
  const s = store.get();
  const box = h('div.scroll.loop-list.ord-pane');
  box.append(h('p.sup-intro', { text: O().intro }));
  if (s.level < B.orders.level) { box.append(h('p.hint.ord-locked', null, icon('lock'), h('span', { text: O().locked }))); return box; }
  const active = activeOrderCard(store);
  if (active) box.append(active);
  const grid = h('div.loop-grid.ord-grid');
  for (const o of s.orders.offers) grid.append(offerCard(store, o, onDesign));
  if (s.orders.offers.length) box.append(grid);
  else if (!active) box.append(h('p.hint.ord-none', { text: O().none }));
  if (s.orders.done || s.orders.failed) box.append(h('p.hint', { text: t('orders.stats', { done: s.orders.done, failed: s.orders.failed }) }));
  return box;
}

// Which car takes the order: every model on sale, with how it meets the brief, what each car earns,
// and whether there are enough spare cars to finish in time.
export function openOrderPick(store, order, { onDesign } = {}) {
  const s = store.get();
  const models = s.models.filter((m) => m.onSale);
  let chosen = null;
  const take = button({ label: O().take, variant: 'primary', locked: true, className: 'ord-take', sound: null, onClick: () => {
    if (chosen === null) { play('ui_denied'); return; }
    const before = store.get();
    store.dispatch({ type: 'acceptOrder', id: order.id, model: chosen });
    if (store.get() === before) { play('ui_denied'); return; }
    play('contract_sign');
    d.close();
    toast(O().taken, 'good');
  } });
  const rows = [];
  const choose = (row) => {
    chosen = Number(row.dataset.pick);
    for (const r of rows) r.setAttribute('aria-pressed', r === row ? 'true' : 'false');
    take.classList.remove('is-locked');
  };
  const list = h('div.ord-models');
  let anyFit = false;
  for (const m of models) {
    const fit = orderFit(s, order, m);
    const cost = unitCost(s, m.design);
    const profit = order.price - cost;
    const plan = orderPlan(s, order, m);
    if (fit.ok) anyFit = true;
    const checks = h('div.row.ord-checks', null, ...fit.checks.map((c) => h(`span.chip${c.ok ? '.ord-yes' : '.ord-no'}`, null, icon(c.ok ? 'check' : 'close'),
      h('span', { text: c.kind === 'rating' ? `${STRINGS.ratings[c.rating]} ${c.value}` : STRINGS.bodies[m.design.body] }))));
    const row = h(`button.ord-model${fit.ok ? '' : '.is-off'}`, { type: 'button', data: { model: m.id }, 'aria-pressed': 'false', disabled: fit.ok ? null : true },
      h('span.ord-car', { html: renderCar(m.design, { colours: brandHexes(s), logo: s.brand.logo, fit: true, ground: false }) }),
      h('span.ord-model-text', null,
        h('strong', { text: m.name }),
        checks,
        h('span.hint', { text: fit.ok ? (profit >= 0 ? t('orders.profitEach', { profit: formatMoney(profit) }) : t('orders.lossEach', { profit: formatMoney(-profit) })) : O().misses }),
        fit.ok ? h('span.hint', { text: t('orders.plan', { pace: oneDecimal(plan.pace), buyers: oneDecimal(plan.buyers), spare: oneDecimal(plan.spare), need: oneDecimal(plan.need) }) }) : null,
        fit.ok && !plan.ok ? h('span.tk-warn', null, icon('warning'), h('span', { text: O().tooSlow })) : null));
    row.dataset.pick = String(m.id);
    if (fit.ok) row.addEventListener('click', () => { play('ui_tap'); choose(row); });
    rows.push(row);
    list.append(row);
  }
  // The best car that fits and can finish in time is picked already, so the button is ready to press.
  const best = rows.find((r) => !r.disabled && !r.querySelector('.tk-warn')) || rows.find((r) => !r.disabled);
  if (best) choose(best);
  const body = h('div.ord-pick-body', null, briefChips(order), h('p.hint', { text: `${t('orders.pays', { price: formatMoney(order.price) })} · ${t('orders.deadline', { weeks: order.weeks })}` }));
  if (!anyFit) body.append(h('p.dialog-text.ord-nonefit', { text: O().noneFit }));
  body.append(h('div.scroll.ord-models-scroll', null, list));
  const actions = [button({ label: O().cancel, onClick: () => d.close() })];
  if (anyFit) actions.push(take);
  else if (onDesign) actions.push(button({ label: O().design, variant: 'primary', className: 'ord-design', onClick: () => { d.close(); onDesign(); } }));
  const d = dialog({ title: t('orders.pickTitle', { customer: customerName(order.cust) }), wide: true, className: 'ord-pick-dialog', body, actions });
  return d;
}

// The hub's Goals tab: the order in progress, or a nudge when offers are waiting.
export function hubOrderCard(store, { onSee }) {
  const s = store.get();
  if (s.level < B.orders.level) return null;
  if (s.orders.active) {
    const card = activeOrderCard(store, { compact: true });
    card.append(button({ label: O().see, className: 'ord-see', onClick: onSee }));
    return card;
  }
  if (!s.orders.offers.length) return null;
  const n = s.orders.offers.length;
  return h('section.panel.loop-card.ord-nudge', null,
    h('div.loop-card-head', null, icon('goal', 'loop-icon'), h('h2.panel-title', { text: n > 1 ? t('orders.hubOffers', { count: n }) : O().hubOffer })),
    h('p.hint', { text: t('orders.wants', { customer: customerName(s.orders.offers[0].cust), count: formatNumber(s.orders.offers[0].count) }) }),
    button({ label: O().see, variant: 'primary', className: 'ord-see', onClick: onSee }));
}

export function clearInto(host, el) { clear(host); if (el) host.append(el); }
