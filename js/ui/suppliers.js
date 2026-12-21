// The Parts screen: the supplier desk. Every supplier the brand can deal with, its stars, its
// discount and its contract, and the way in to the Engine Workshop.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { SUPPLIERS } from '../data/suppliers.js';
import { starsOf, nextStarAt, contractOf, discountOf, onTimeOf, exclusivePartOf, partUnlocked, cancelCost } from '../sim/suppliers.js';
import { formatMoney } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, dialog, toast, segmented } from './kit.js';
import { MATERIALS, INHOUSE_PARTS, inhouseId } from '../data/materials.js';
import { buyAheadInfo, toolInfo, marketOpen } from '../sim/materials.js';
import { statsCtx } from '../sim/research.js';
import { partsForSlot } from '../data/parts.js';
import { formatWeight, formatNumber } from '../core/format.js';
import { portrait } from './portraits.js';

const S = B.suppliers;
const K = STRINGS.supplierDesk;
const pct = (v) => Math.round(v * 1000) / 10;

function starRow(count) {
  const row = h('span.sup-stars', { role: 'img', 'aria-label': t('supplierDesk.stars', { count }) });
  for (let i = 0; i < 5; i += 1) row.append(icon('star', `sup-star${i < count ? ' is-on' : ''}`));
  return row;
}

export function createSuppliers({ store, onWorkshop }) {
  const state = () => store.get();
  const list = h('div.scroll.sup-list');
  const el = h('div.screen.suppliers', null,
    h('header.screen-head', null, icon('parts_shop', 'screen-icon'),
      h('div.screen-head-text', null, h('h1.screen-title', { text: K.title }), h('p.screen-blurb', { text: K.blurb }))),
    list);

  function signDialog(id) {
    const name = STRINGS.suppliers[id];
    const d = dialog({ title: t('supplierDesk.signTitle', { supplier: name }),
      body: h('div.moment-body', null, h('p.dialog-text', { text: t('supplierDesk.signText', { minimum: formatMoney(S.contractMinimum) }) }),
        h('div.sup-options', null, S.contractWeeks.map((weeks, i) => button({ label: t('supplierDesk.option', { weeks, pct: pct(S.contractDiscount[i]) }), variant: i === 1 ? 'primary' : 'secondary', sound: 'contract_sign', className: `sup-sign-${weeks}`, onClick: () => {
          store.dispatch({ type: 'signContract', supplier: id, weeks });
          d.close(); toast(K.signed, 'good');
        } })))),
      actions: [button({ label: K.keep, onClick: () => d.close() })] });
  }

  function cancelDialog(id) {
    const cost = cancelCost(state(), id);
    const d = dialog({ title: K.cancelTitle,
      body: h('p.dialog-text', { text: t('supplierDesk.cancelText', { cost: formatMoney(cost) }) }),
      actions: [button({ label: K.keep, onClick: () => d.close() }), button({ label: t('supplierDesk.cancelYes', { cost: formatMoney(cost) }), className: 'btn-danger sup-cancel-yes', onClick: () => {
        if (state().cash < cost) { play('ui_denied'); toast(t('supplierDesk.cannotAfford', { cost: formatMoney(cost) }), 'warn'); return; }
        store.dispatch({ type: 'cancelContract', supplier: id });
        d.close(); toast(K.cancelled, 'info');
      } })] });
  }

  function card(sup) {
    const s = state();
    const locked = s.level < sup.level;
    const stars = starsOf(s.suppliers, sup.id);
    const contract = contractOf(s.suppliers, sup.id);
    const ex = exclusivePartOf(sup.id);
    const head = h('div.sup-head', null, h('strong.sup-name', { text: STRINGS.suppliers[sup.id] }), locked ? h('span.chip', null, icon('lock'), h('span', { text: t('supplierDesk.locked', { level: sup.level }) })) : starRow(stars));
    const body = [head, h('p.sup-text', { text: K.speciality[sup.id] }),
      h('p.sup-meta', { text: `${K.price[sup.price]} · ${K.quality[sup.quality]} · ${t('supplierDesk.onTime', { pct: Math.round(onTimeOf(s.suppliers, sup.id) * 100) })}` })];
    if (!locked) {
      const next = nextStarAt(s.suppliers, sup.id);
      const spend = (s.suppliers[sup.id] || { spend: 0 }).spend;
      body.push(h('p.sup-meta', { text: `${t('supplierDesk.discount', { pct: pct(discountOf(s.suppliers, sup.id)) })} · ${next === null ? K.maxStars : t('supplierDesk.nextStar', { amount: formatMoney(next - spend) })}` }));
      if (ex) body.push(h(`p.sup-meta.sup-ex${partUnlocked(s.suppliers, ex) ? '.is-open' : ''}`, null, icon(partUnlocked(s.suppliers, ex) ? 'check' : 'lock'), h('span', { text: t(partUnlocked(s.suppliers, ex) ? 'supplierDesk.exclusive' : 'supplierDesk.exclusiveLocked', { part: STRINGS.parts[ex.id], stars: S.exclusiveStars }) })));
      if (s.level >= S.unlockLevel) {
        body.push(h('div.sup-contract', null,
          h('span', { text: contract ? t('supplierDesk.contract', { weeks: Math.max(0, contract.ends - s.week) }) : K.noContract }),
          contract ? button({ label: K.cancel, className: 'btn-danger sup-cancel', onClick: () => cancelDialog(sup.id) })
            : button({ label: K.sign, variant: 'primary', className: `sup-sign sup-sign-${sup.id}`, onClick: () => signDialog(sup.id) })));
      }
    }
    return h(`section.sup-card${locked ? '.is-locked' : ''}`, { data: { supplier: sup.id } }, body);
  }

  // ---------- Materials market ----------
  function marketCard() {
    const s = state();
    const T = STRINGS.materialsMarket;
    const open = marketOpen(s);
    const card = h(`section.sup-card.mat-card${open ? '' : '.is-locked'}`, null,
      h('div.sup-head', null, h('strong.sup-name', { text: T.title })),
      h('p.sup-text', { text: open ? T.text : T.locked }));
    if (open) {
      for (const m of MATERIALS) {
        const p = s.materials.prices[m];
        const prev = s.materials.history.length > 4 ? s.materials.history[s.materials.history.length - 5][MATERIALS.indexOf(m) + 1] : p;
        const info = buyAheadInfo(s, m);
        card.append(h('div.mat-row', { data: { material: m } },
          h('span.mat-name', { text: STRINGS.materials[m] }),
          h(`span.mat-price${p > prev + 0.005 ? '.is-up' : p < prev - 0.005 ? '.is-down' : ''}`, null, icon(p > prev + 0.005 ? 'up' : p < prev - 0.005 ? 'down' : 'minus'), h('span', { text: t('materialsMarket.price', { pct: Math.round(p * 100) }) })),
          h('span.mat-stock', { text: t('materialsMarket.stock', { amount: formatMoney(s.materials.stock[m]) }) }),
          button({ label: t('materialsMarket.buy', { amount: formatMoney(B.materials.lot), cost: formatMoney(info.cost) }), locked: !info.ok, sound: null, className: `mat-buy mat-buy-${m}`, onClick: () => {
            const now = buyAheadInfo(state(), m);
            if (!now.ok) { play('ui_denied'); toast(now.reason === 'full' ? T.full : t('materialsMarket.cannotAfford', { cost: formatMoney(now.cost) }), 'warn'); return; }
            play('cash_out'); store.dispatch({ type: 'buyAhead', material: m }); toast(T.bought, 'good');
          } })));
      }
    }
    return card;
  }

  // ---------- Body shop: in-house bodies and chassis ----------
  const shop = { slot: 'chassis', material: 'steel', quality: 1 };
  function shopCard() {
    const s = state();
    const T = STRINGS.inhouse;
    const open = !!(statsCtx(s).bonus || {}).inhouse;
    const card = h(`section.sup-card.shop-card${open ? '' : '.is-locked'}`, null,
      h('div.sup-head', null, h('strong.sup-name', { text: T.title }), open ? null : h('span.chip', null, icon('lock'))),
      h('p.sup-text', { text: T.text }));
    const mine = s.materials.tooled.map((id) => STRINGS.parts[id]);
    card.append(h('p.sup-meta', { text: mine.length ? t('inhouse.yours', { list: mine.join(', ') }) : T.none }));
    if (!open) { card.append(h('p.sup-meta', { text: T.locked })); return card; }
    const redraw = () => card.replaceWith(shopCard());
    card.append(
      segmented({ ariaLabel: T.slots.chassis, value: shop.slot, options: ['chassis', 'panels'].map((id) => ({ id, label: T.slots[id] })), onChange: (id) => { shop.slot = id; redraw(); } }),
      h('span.field-label', { text: T.material }),
      segmented({ ariaLabel: T.material, value: shop.material, options: ['steel', 'aluminium', 'carbon'].map((id) => ({ id, label: STRINGS.materials[id] })), onChange: (id) => { shop.material = id; redraw(); } }),
      h('span.field-label', { text: T.quality }),
      segmented({ ariaLabel: T.quality, value: String(shop.quality), options: [1, 2, 3].map((q) => ({ id: String(q), label: T.qualities[q] })), onChange: (id) => { shop.quality = Number(id); redraw(); } }));
    const id = inhouseId(shop.slot, shop.material, shop.quality);
    const part = INHOUSE_PARTS.find((p) => p.id === id);
    const info = toolInfo(s, id, open);
    const effects = Object.entries(part.fx).filter(([, v]) => v).map(([r, v]) => `${v > 0 ? '+' : '−'}${Math.abs(v)} ${STRINGS.ratings[r]}`).join(', ');
    const similar = partsForSlot(shop.slot).filter((p) => !p.inhouse && !p.fixed && Math.abs(p.weight - part.weight) < 90).sort((a, b) => Math.abs(a.weight - part.weight) - Math.abs(b.weight - part.weight))[0];
    card.append(h('p.sup-text', { text: `${STRINGS.parts[id]}: ${t('inhouse.stats', { weight: formatWeight(part.weight, 'metric'), cost: formatMoney(part.cost), effects })}` }));
    if (similar) card.append(h('p.sup-meta', { text: t('inhouse.compare', { cost: formatMoney(similar.cost) }) }));
    card.append(info.reason === 'tooled' ? h('p.chip', null, icon('check'), h('span', { text: T.tooled }))
      : button({ label: t('inhouse.tool', { cost: formatMoney(info.cost) }), variant: 'primary', locked: !info.ok, sound: null, className: 'shop-tool', onClick: () => {
        const now = toolInfo(state(), id, open);
        if (!now.ok) { play('ui_denied'); if (now.reason === 'cash') toast(t('inhouse.cannotAfford', { cost: formatMoney(now.cost) }), 'warn'); return; }
        play('station_upgrade'); store.dispatch({ type: 'toolUp', part: id }); toast(T.done, 'good');
      } }));
    return card;
  }

  let drawn = '';
  function render() {
    const s = state();
    drawn = JSON.stringify([s.suppliers, s.level, s.week, s.materials.tooled, s.materials.stock, s.research.done.chassis]);
    clear(list);
    if (s.level >= 3) list.append(marketCard(), shopCard());
    if (s.level < S.unlockLevel) list.append(h('div.sup-intro.sup-counter', null, h('span.mini-face', { html: portrait('shopkeeper', 'happy'), title: STRINGS.cast.shopkeeper }), h('div.moment-said', null, h('span.moment-who', { text: STRINGS.cast.shopkeeper }), h('span', { text: K.level1 }))));
    else list.append(h('div.sup-intro.row', null, h('span', { text: t('supplierDesk.starNote', { pct: pct(S.starDiscount), stars: S.exclusiveStars }) })));
    for (const sup of SUPPLIERS) list.append(card(sup));
    list.append(h('div.sup-intro.row', null, h('span', { text: K.workshop }),
      button({ label: STRINGS.workshop.open, iconName: s.level < B.engine.unlockLevel ? 'lock' : 'next', locked: s.level < B.engine.unlockLevel, className: 'open-workshop', onClick: onWorkshop })));
  }

  let seen = false;
  const stop = store.subscribe((s) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (JSON.stringify([s.suppliers, s.level, s.week, s.materials.tooled, s.materials.stock, s.research.done.chassis]) !== drawn) render();
  });
  render();
  return { el, leave() { stop(); return true; } };
}
