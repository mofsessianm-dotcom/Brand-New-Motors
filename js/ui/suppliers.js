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
import { button, dialog, toast } from './kit.js';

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

  let drawn = '';
  function render() {
    const s = state();
    drawn = JSON.stringify([s.suppliers, s.level, s.week]);
    clear(list);
    if (s.level < S.unlockLevel) list.append(h('p.sup-intro', { text: K.level1 }));
    else list.append(h('div.sup-intro.row', null, h('span', { text: t('supplierDesk.starNote', { pct: pct(S.starDiscount), stars: S.exclusiveStars }) })));
    for (const sup of SUPPLIERS) list.append(card(sup));
    list.append(h('div.sup-intro.row', null, h('span', { text: K.workshop }),
      button({ label: STRINGS.workshop.open, iconName: s.level < B.engine.unlockLevel ? 'lock' : 'next', locked: s.level < B.engine.unlockLevel, className: 'open-workshop', onClick: onWorkshop })));
  }

  let seen = false;
  const stop = store.subscribe((s) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (JSON.stringify([s.suppliers, s.level, s.week]) !== drawn) render();
  });
  render();
  return { el, leave() { stop(); return true; } };
}
