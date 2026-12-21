// The pricing screen: slide the price and watch each buyer group react.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { brandHexes } from '../sim/state.js';
import { carStats } from '../sim/car.js';
import { verdicts, suggestPrice } from '../sim/market.js';
import { priceLimits, buildCapacityPerMonth, modelsOnSale, modelsMax, trackOpen } from '../sim/reduce.js';
import { prototypeInfo } from '../sim/track.js';
import { formatMoney } from '../core/format.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, slider, statTile, toast } from './kit.js';
import { renderCar } from './car.js';
import { statsCtx } from '../sim/research.js';
import { portrait } from './portraits.js';

const P = STRINGS.pricing;

// One line on why a group will or will not buy.
export function verdictText(v) {
  const text = t(`pricing.reasons.${v.reason.id}`, {
    group: STRINGS.buyers[v.buyer.id],
    best: v.reason.best ? STRINGS.ratings[v.reason.best] : '',
    worst: v.reason.worst ? STRINGS.ratings[v.reason.worst] : '',
    rival: v.reason.rival && STRINGS.rivals[v.reason.rival] ? STRINGS.rivals[v.reason.rival].name : '',
  });
  return v.unheard ? `${text} ${P.unheard}` : text;
}

export const formatBuyers = (n) => (n >= 9.5 ? String(Math.round(n)) : n >= 0.05 ? n.toFixed(1) : '0');

// target: { design } for a new model, or { modelId } for one already launched.
export function createPricing({ store, target, onDone, onPrototype }) {
  const state = () => store.get();
  const model = () => (target.modelId ? state().models.find((m) => m.id === target.modelId) : null);
  const design = model() ? model().design : target.design;
  const stats = carStats(design, statsCtx(state()));
  const cost = stats.numbers.cost;
  const limits = priceLimits(cost);
  const capMonth = () => buildCapacityPerMonth(state(), target.modelId || null);
  const suggestion = () => suggestPrice(state(), stats.ratings, cost, capMonth());
  let price = model() ? model().price : suggestion().best;

  const cards = h('div.scroll.verdicts');
  const profit = statTile({ label: P.profitPerCar, value: '', iconName: 'cash' });
  const total = h('p.hint.price-total');
  const hint = h('p.hint.price-suggest');
  const actions = h('div.row.price-actions');
  let priceSlider = null;

  // Each buyer group's face, made once and moved into the new card on every refresh (the slider refreshes often).
  const faces = new Map();
  const faceOf = (id, mood) => {
    const key = `${id}|${mood}`;
    if (!faces.has(key)) faces.set(key, h('span.mini-face.verdict-face', { html: portrait(`buyer_${id}`, mood) }));
    return faces.get(key);
  };

  function refresh() {
    const list = verdicts(state(), stats.ratings, price);
    clear(cards);
    for (const v of list.sort((a, b) => b.perMonth - a.perMonth)) {
      const thumbs = h('span.thumbs', { role: 'img', 'aria-label': P.thumbs[v.thumbs] });
      if (v.thumbs === 0) thumbs.append(icon('thumb_down', 'thumb is-down'));
      else for (let i = 0; i < 3; i += 1) thumbs.append(icon('thumb_up', `thumb${i < v.thumbs ? ' is-on' : ''}`));
      cards.append(h(`div.verdict.verdict-${v.thumbs}`, null,
        h('div.verdict-head', null, faceOf(v.buyer.id, v.thumbs >= 2 ? 'happy' : 'neutral'), h('strong.verdict-name', { text: STRINGS.buyers[v.buyer.id] }), thumbs),
        h('p.verdict-why', { text: verdictText(v) }),
        h('p.verdict-count', { text: v.perMonth >= 0.05 ? t('pricing.perMonth', { count: formatBuyers(v.perMonth) }) : P.perMonthNone })));
    }
    const margin = price - cost;
    profit.querySelector('.stat-label').textContent = margin >= 0 ? P.profitPerCar : P.lossPerCar;
    profit.setValue(formatMoney(Math.abs(margin)));
    profit.classList.toggle('is-loss', margin < 0);
    total.textContent = t('pricing.total', { count: formatBuyers(list.reduce((n, v) => n + v.perMonth, 0)), capacity: capMonth() });
    const s = suggestion();
    hint.textContent = s.none ? P.suggestedNone : s.low === s.high ? t('pricing.suggestedOne', { low: formatMoney(s.low) }) : t('pricing.suggested', { low: formatMoney(s.low), high: formatMoney(s.high) });
  }

  function renderActions() {
    clear(actions);
    const m = model();
    actions.append(button({ label: P.useSuggested, onClick: () => { price = suggestion().best; priceSlider.querySelector('input').value = price; priceSlider.querySelector('.slider-value').textContent = formatMoney(price); refresh(); } }));
    if (!m && trackOpen(state())) {
      // From Level 2 a new car goes to the Test Track first.
      const info = prototypeInfo(state(), design);
      actions.append(button({ label: t('pricing.prototype', { cost: formatMoney(info.cost) }), iconName: 'test_track', variant: 'primary', sound: 'ui_confirm', className: 'price-go price-proto', locked: !info.ok, onClick: () => {
        const now = prototypeInfo(state(), design);
        if (now.reason === 'not_buildable') { toast(P.notBuildable, 'warn'); return; }
        if (now.reason === 'busy') { toast(P.prototypeBusy, 'warn'); return; }
        if (now.reason === 'cash') { toast(t('pricing.prototypeCannotAfford', { cost: formatMoney(now.cost) }), 'warn'); return; }
        store.dispatch({ type: 'buildPrototype', design, price });
        if (!state().prototype) return;
        toast(t('pricing.prototypeBuilt', { model: state().prototype.name }), 'good');
        onPrototype();
      } }));
    } else if (!m) {
      actions.append(button({ label: P.launch, variant: 'primary', sound: 'ui_confirm', className: 'price-go', onClick: () => {
        if (!stats.buildable) { toast(P.notBuildable, 'warn'); return; }
        if (modelsOnSale(state()) >= modelsMax(state())) { toast(t('pricing.full', { max: modelsMax(state()) }), 'warn'); return; }
        const before = state().modelSeq;
        store.dispatch({ type: 'launchModel', design, price });
        if (state().modelSeq === before) return;
        toast(t('pricing.launched', { model: state().models[state().models.length - 1].name }), 'good');
        onDone();
      } }));
    } else {
      actions.append(button({ label: P.update, variant: 'primary', sound: 'ui_confirm', className: 'price-go', onClick: () => { store.dispatch({ type: 'setPrice', id: m.id, price }); toast(P.updated, 'good'); onDone(); } }));
      actions.append(m.onSale
        ? button({ label: P.retire, className: 'btn-danger', onClick: () => { store.dispatch({ type: 'setOnSale', id: m.id, onSale: false }); toast(t('pricing.retired', { model: m.name }), 'info'); onDone(); } })
        : button({ label: P.relaunch, onClick: () => {
          if (modelsOnSale(state()) >= modelsMax(state())) { toast(t('pricing.full', { max: modelsMax(state()) }), 'warn'); return; }
          store.dispatch({ type: 'setOnSale', id: m.id, onSale: true }); onDone();
        } }));
    }
  }

  priceSlider = slider({ label: P.price, value: price, min: limits.min, max: limits.max, step: B.market.priceStep, format: formatMoney, onInput: (v) => { price = v; refresh(); } });
  const name = model() ? model().name : design.name;
  const el = h('div.screen.pricing', null,
    h('section.scroll.price-main', null,
      h('header.screen-head', null, h('div.screen-head-text', null, h('h1.screen-title', { text: name }), h('p.screen-blurb', { text: t('pricing.buildCost', { cost: formatMoney(cost) }) }))),
      h('div.price-car', { html: renderCar(design, { colours: brandHexes(state()), logo: state().brand.logo, fit: true, title: name }) }),
      priceSlider, h('div.row', null, profit, hint),
      !model() && trackOpen(state()) ? h('p.hint.price-proto-note', { text: P.prototypeNote }) : null,
      model() && model().review ? h('p.chip.price-review', null, icon('star'), h('span', { text: t('pricing.review', { score: model().review.score.toFixed(1) }) })) : null,
      actions),
    h('section.price-side', null, total, cards));
  refresh();
  renderActions();
  return { el, debug: { setPrice: (v) => { price = v; refresh(); return price; }, price: () => price, verdicts: () => verdicts(state(), stats.ratings, price).map((v) => ({ id: v.buyer.id, thumbs: v.thumbs, perMonth: v.perMonth, text: verdictText(v) })) } };
}
