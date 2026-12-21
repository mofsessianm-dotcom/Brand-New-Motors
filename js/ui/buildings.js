// The Buildings tab of the Money screen: every company building with its picture, what its current and
// next level do, what the next level costs to buy and to run, and a button to build or upgrade it.
import { STRINGS, t } from '../data/strings.js';
import { BALANCE as B } from '../data/balance.js';
import { BUILDING_IDS } from '../data/buildings.js';
import { formatMoney } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, toast, dialog } from './kit.js';
import { brandHexes } from '../sim/state.js';
import { buildingInfo, tierEffect, buildingsUpkeep } from '../sim/buildings.js';
import { buildingArt } from './building-art.js';

// One level's effect as a short phrase: "+3 Style and +1 Comfort on every car".
export function effectText(id, tier) {
  const E = STRINGS.buildings.effects;
  const fx = tierEffect(id, tier);
  const parts = [];
  if (fx.ratings) parts.push(t('buildings.effects.ratings', { list: Object.entries(fx.ratings).map(([r, v]) => `+${v} ${STRINGS.ratings[r]}`).join(', ') }));
  if (fx.demand) parts.push(t('buildings.effects.demand', { pct: Math.round(fx.demand * 100) }));
  if (fx.faultCut) parts.push(t('buildings.effects.faultCut', { pct: Math.round(fx.faultCut * 100) }));
  if (fx.models) parts.push(fx.models === 1 ? E.modelsOne : t('buildings.effects.models', { count: fx.models }));
  if (fx.reputation) parts.push(E.reputation);
  return parts.join('; ');
}

export function buildingsPane(store) {
  const S = STRINGS.buildings;
  const s = store.get();
  const box = h('div.scroll.loop-list.bld-pane');
  box.append(h('p.sup-intro', { text: S.intro }));
  if (s.level < B.buildings.design_studio.level[0]) box.append(h('p.hint.bld-locked', null, icon('lock'), h('span', { text: S.locked })));
  const upkeep = buildingsUpkeep(s);
  box.append(h('p.chip.bld-total', null, icon('cash'), h('span', { text: upkeep ? t('buildings.total', { cost: formatMoney(upkeep) }) : S.none })));
  const grid = h('div.loop-grid.bld-grid');
  for (const id of BUILDING_IDS) grid.append(card(id));
  box.append(grid);
  return box;

  function card(id) {
    const st = store.get();
    const info = buildingInfo(st, id);
    const name = S.names[id];
    const locked = info.reason === 'level';
    const c = h(`section.panel.loop-card.bld-card${info.tier ? '.is-built' : ''}${locked && !info.tier ? '.is-locked' : ''}`, { data: { building: id } },
      h('div.bld-art', { html: buildingArt(id, info.tier, { colours: brandHexes(st), logo: st.brand.logo }) }),
      h('div.loop-card-head', null, h('h2.panel-title', { text: name }), h('span.chip.bld-tier', { text: info.tier ? t('buildings.tier', { tier: info.tier }) : S.notBuilt })),
      h('p', { text: S.blurbs[id] }));
    if (info.tier) c.append(h('p.bld-now', null, icon('check'), h('span', { text: t('buildings.now', { effect: effectText(id, info.tier) }) })));
    if (info.max) {
      c.append(h('p.hint', { text: t('buildings.upkeep', { cost: formatMoney(B.buildings[id].upkeep[info.tier - 1]) }) }), h('p.chip.bld-max', null, icon('star'), h('span', { text: S.max })));
      return c;
    }
    const nx = info.next;
    c.append(h('p.bld-next', null, icon('up'), h('span', { text: t('buildings.next', { effect: effectText(id, nx.tier) }) })),
      h('p.hint', { text: t(info.tier ? 'buildings.upkeepNext' : 'buildings.upkeep', { cost: formatMoney(nx.upkeep) }) }));
    if (locked) { c.append(h('p.hint.bld-lock', null, icon('lock'), h('span', { text: t('buildings.lockedAt', { level: nx.level }) }))); return c; }
    c.append(button({ label: t(info.tier ? 'buildings.upgrade' : 'buildings.build', { cost: formatMoney(nx.cost) }), variant: 'primary', locked: !info.ok, sound: null, className: `bld-buy bld-buy-${id}`, onClick: () => confirmBuy(id) }));
    return c;
  }

  function confirmBuy(id) {
    const now = buildingInfo(store.get(), id);
    if (!now.ok) { play('ui_denied'); if (now.reason === 'cash') toast(t('buildings.cannotAfford', { cost: formatMoney(now.next.cost) }), 'warn'); return; }
    play('ui_open');
    const name = S.names[id];
    const d = dialog({ title: t(now.tier ? 'buildings.confirmUpgradeTitle' : 'buildings.confirmTitle', { name }), className: 'bld-confirm',
      body: h('div', null, h('div.bld-art.bld-art-big', { html: buildingArt(id, now.next.tier, { colours: brandHexes(store.get()), logo: store.get().brand.logo }) }),
        h('p.dialog-text', { text: effectText(id, now.next.tier) }),
        h('p.dialog-text', { text: t('buildings.confirmText', { cost: formatMoney(now.next.cost), upkeep: formatMoney(now.next.upkeep) }) })),
      actions: [button({ label: S.no, onClick: () => d.close() }), button({ label: S.yes, variant: 'primary', className: 'bld-yes', sound: null, onClick: () => {
        d.close();
        const before = store.get();
        store.dispatch({ type: 'buyBuilding', building: id });
        if (store.get() === before) { play('ui_denied'); return; }
        play('cash_out');
        toast(now.tier ? t('buildings.upgraded', { name, tier: now.next.tier }) : t('buildings.built', { name }), 'good');
      } })] });
  }
}

export function refreshBuildings(host, store) {
  clear(host).append(buildingsPane(store));
}
