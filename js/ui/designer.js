// The Car Designer: shape a body, fit parts, style it, and watch the ratings react.
// The player works on a draft. Every change redraws the car and recalculates the ratings at once.
import { BALANCE as B } from '../data/balance.js';
import { partUnlocked } from '../sim/suppliers.js';
import { isTooled } from '../sim/materials.js';
import { brokenRules } from '../sim/level4.js';
import { statsCtx } from '../sim/research.js';
import { STRINGS, t } from '../data/strings.js';
import { BODIES, bodyById, shapeValues, presetShape } from '../data/bodies.js';
import { SLOTS, partById, partsForSlot, RATINGS } from '../data/parts.js';
import { STYLING, PAINT_TYPES, CAR_PAINTS, stylingAllowed } from '../data/styling.js';
import { NAME_MAX } from '../data/names.js';
import { brandHexes } from '../sim/state.js';
import { carStats, cleanDesign, newDesign, freeDesignName, partOf } from '../sim/car.js';
import { engineStats } from '../sim/engine.js';
import { describeEngine } from './workshop.js';
import { checkText } from '../sim/text-filter.js';
import { suggestName } from '../sim/names.js';
import { formatMoney, formatSpeed, formatFuelUse, formatWeight, formatLength, formatSmallLength, formatPower, formatTorque, formatRange } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, slider, segmented, ratingBar, statTile, toast, dialog } from './kit.js';
import { getLayout, onLayout } from './layout.js';
import { renderCar, renderWheel } from './car.js';
import { problemText } from './studio.js';
import { whyList } from '../core/car-text.js';

const copy = (o) => JSON.parse(JSON.stringify(o));
const D = STRINGS.designer;
const DRAFT_SAVE_MS = 1500;

export function createDesigner({ store, getSettings, newSeed, onSell, onWorkshop }) {
  const level = () => store.get().level;
  const ctx = () => statsCtx(store.get()); // the level plus what the brand has researched
  const firstBody = () => BODIES.find((b) => b.level <= level()).id;
  const startNew = (bodyId) => ({ ...newDesign(bodyId), name: freeDesignName(store.get().designs, '') });
  let draft = store.get().draft ? copy(store.get().draft) : startNew(firstBody());
  if (!draft.name) draft.name = freeDesignName(store.get().designs, '');
  let stats = carStats(draft, ctx());
  let rng = newSeed();
  let tab = 'body';
  let bodyGroup = 'size';
  let styleGroup = 'paint';
  let paintSlot = 'paint';
  let saveTimer = null;
  let frame = 0;

  const units = () => getSettings().units;
  const colours = () => brandHexes(store.get());
  const logo = () => store.get().brand.logo;
  const draw = (design, opts = {}) => renderCar(design, { colours: colours(), logo: logo(), ...opts });
  const savedCopy = () => store.get().designs.find((d) => d.id === draft.id) || null;
  const isDirty = () => { const s = savedCopy(); return !s || JSON.stringify(cleanDesign(draft)) !== JSON.stringify(s); };

  const el = h('div.screen.designer');
  // Pieces that are updated in place when the design changes.
  const stage = h('div.dz-stage');
  const nameText = h('span.btn-label');
  const nameBtn = h('button.btn.btn-secondary.dz-name', { type: 'button', title: D.rename }, nameText, icon('edit'));
  const dirtyChip = h('span.chip.dz-dirty', { text: D.unsaved });
  const costTile = statTile({ label: D.cost, value: '', iconName: 'cash' });
  const hints = h('div.dz-hints');
  const ratingsBox = h('div.dz-ratings-list');
  const numbersBox = h('div.stat-grid.dz-numbers');
  let controlsHost = h('div.dz-controls');

  function refresh() {
    stats = carStats(draft, ctx());
    stage.innerHTML = draw(draft, { title: draft.name, podium: true });
    nameText.textContent = draft.name;
    dirtyChip.hidden = !isDirty();
    costTile.setValue(formatMoney(stats.numbers.cost));
    clear(hints);
    if (!stats.warnings.length) hints.append(h('p.dz-hint.is-ok', null, icon('check'), h('span', { text: D.allGood })));
    for (const w of stats.warnings) hints.append(h(`p.dz-hint${w.severe ? '.is-severe' : ''}`, null, icon('warning'), h('span', { text: D.warnings[w.id] })));
    // The standards board's rules, in force or announced: a car below them will be fined once on sale.
    for (const r of brokenRules(store.get(), stats.ratings, true)) hints.append(h('p.dz-hint', null, icon('warning'), h('span', { text: t('designer.ruleHint', { rating: STRINGS.ratings[r.rating], min: r.min }) })));
    clear(ratingsBox);
    for (const r of RATINGS) ratingsBox.append(ratingBar({ label: STRINGS.ratings[r], value: stats.ratings[r], why: whyList(stats, r, draft.body) }));
    const n = stats.numbers;
    const imperial = units() === 'imperial';
    clear(numbersBox).append(
      statTile({ label: D.numbers.topSpeed, value: formatSpeed(n.topSpeed, units()) }),
      statTile({ label: imperial ? D.numbers.accel60 : D.numbers.accel100, value: t('designer.seconds', { value: (imperial ? n.accel60 : n.accel100).toFixed(1) }) }),
      n.range ? statTile({ label: D.numbers.range, value: formatRange(n.range, units()) }) : statTile({ label: D.numbers.fuelUse, value: formatFuelUse(n.fuelUse, units()) }),
      statTile({ label: D.numbers.weight, value: formatWeight(n.weight, units()) }),
      statTile({ label: D.numbers.power, value: formatPower(n.power, units()) }));
  }

  // Every change goes through here.
  function change(mutate, { rebuild = false } = {}) {
    mutate(draft);
    draft = { ...cleanDesign(draft), id: draft.id, name: draft.name };
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(refresh);
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.dispatch({ type: 'setDraft', design: draft }), DRAFT_SAVE_MS);
    if (rebuild) renderControls();
  }

  function lockedToast(thing, lvl) {
    play('ui_denied');
    toast(t('designer.lockedToast', { thing, level: lvl }), 'warn');
  }

  // ---------- Pickers ----------
  // A dialog with a grid of picture choices.
  function picturePicker(title, options, current, onPick, { small } = {}) {
    const grid = h(`div.pick-grid${small ? '' : '.pick-grid-wide'}`);
    let d = null;
    for (const o of options) {
      const b = h(`button.pick.pick-car${o.id === current ? '.is-active' : ''}${o.locked ? '.is-locked' : ''}`, { type: 'button', 'aria-label': o.label },
        h('span.pick-art', { html: o.art }), h('span.pick-label', { text: o.label }), o.locked ? h('span.pick-lock', null, icon('lock'), h('span', { text: t('designer.locked', { level: o.locked }) })) : null);
      b.addEventListener('click', () => {
        if (o.locked) { lockedToast(o.label, o.locked); return; }
        play('part_fit'); d.close(); onPick(o.id);
      });
      grid.append(b);
    }
    d = dialog({ title, body: grid, wide: true });
  }

  function pickBody() {
    picturePicker(D.pickBody, BODIES.map((b) => ({
      id: b.id, label: STRINGS.bodies[b.id], locked: b.level > level() ? b.level : 0,
      art: draw({ ...newDesign(b.id), style: draft.style }, { fit: true, logo: null }),
    })), draft.body, (id) => {
      const fresh = newDesign(id);
      change((d) => { d.body = id; d.shape = fresh.shape; d.parts = { ...d.parts, ...(bodyById(id).starter || {}) }; }, { rebuild: true });
    });
  }

  function pickStyle(key) {
    const body = bodyById(draft.body);
    const options = STYLING[key].filter((o) => stylingAllowed(key, o.id, body)).map((o) => ({
      id: o.id, label: STRINGS.styling.options[key][o.id],
      art: key === 'wheels' ? renderWheel(o.id) : draw({ ...draft, style: { ...draft.style, [key]: o.id } }, { fit: true }),
    }));
    picturePicker(STRINGS.styling[key], options, draft.style[key], (id) => change((d) => { d.style[key] = id; }, { rebuild: true }), { small: key === 'wheels' });
  }

  const effectChips = (part) => {
    const chips = Object.entries(part.fx).map(([r, pts]) => h(`span.fx.${pts > 0 ? 'fx-up' : 'fx-down'}`, { text: `${pts > 0 ? '+' : '−'}${Math.abs(pts)} ${STRINGS.ratings[r]}` }));
    return chips.length ? chips : [h('span.fx', { text: D.noEffect })];
  };

  function pickPart(slot) {
    const list = h('div.part-list');
    let d = null;
    if (slot === 'powertrain') {
      // The brand's own engines come first (hybrid and electric units too, once researched), then the suppliers'.
      const bonus = ctx().bonus || {};
      const own = store.get().engines.filter((e) => e.kind === 'engine' || (e.kind === 'hybrid' && bonus.hybrid) || (e.kind === 'electric' && bonus.electric));
      if (level() >= B.engine.unlockLevel) list.append(h('p.list-head.part-section', { text: STRINGS.workshop.yourEngines }));
      for (const e of own) {
        const st = engineStats(e);
        const current = draft.parts.powertrain === 'own' && draft.ownEngine && draft.ownEngine.id === e.id;
        const b = h(`button.part-card${current ? '.is-active' : ''}`, { type: 'button' },
          h('span.part-head', null, h('strong.part-name', { text: e.name }), h('span.part-tier', { text: current ? D.current : STRINGS.workshop.inHouse })),
          h('span.part-line', { text: `${describeEngine(e)} · ${t('designer.partLine', { cost: formatMoney(st.unitCost), weight: formatWeight(st.weight, units()) })}` }),
          h('span.part-line', { text: t('designer.engineLine', { power: formatPower(st.power, units()), torque: formatTorque(st.torque, units()) }) }));
        b.addEventListener('click', () => { play('part_fit'); d.close(); change((dr) => { dr.parts.powertrain = 'own'; dr.ownEngine = { ...e }; }, { rebuild: true }); });
        list.append(b);
      }
      if (level() >= B.engine.unlockLevel) {
        list.append(button({ label: STRINGS.workshop.open, iconName: 'next', className: 'btn-wide part-workshop', onClick: () => { d.close(); onWorkshop(); } }),
          h('p.list-head.part-section', { text: STRINGS.workshop.supplierEngines }));
      }
    }
    for (const p of partsForSlot(slot)) {
      // Exclusive parts are listed only once the brand can see them coming: at Level 2 and above.
      if (p.exclusive && level() < p.level) continue;
      // In-house bodies and chassis appear once the body shop has tooled up for them.
      if (p.inhouse && !isTooled(store.get(), p.id)) continue;
      const shut = !partUnlocked(store.get().suppliers, p);
      const locked = p.level > level() || shut;
      const current = draft.parts[slot] === p.id;
      const line = t('designer.partLine', { cost: formatMoney(p.cost), weight: formatWeight(p.weight, units()) });
      const b = h(`button.part-card${current ? '.is-active' : ''}${locked ? '.is-locked' : ''}`, { type: 'button' },
        h('span.part-head', null, h('strong.part-name', { text: STRINGS.parts[p.id] }),
          h('span.part-tier', { text: shut ? D.exclusiveTag : locked ? t('designer.locked', { level: p.level }) : current ? D.current : STRINGS.tiers[p.tier] })),
        h('span.part-line', { text: `${line} · ${p.inhouse ? STRINGS.inhouse.tag : STRINGS.suppliers[p.supplier]}` }),
        p.kw ? h('span.part-line', { text: t('designer.engineLine', { power: formatPower(p.kw, units()), torque: formatTorque(p.nm, units()) }) }) : null,
        h('span.fx-row', null, effectChips(p)));
      b.addEventListener('click', () => {
        if (shut) { play('ui_denied'); toast(t('designer.exclusiveLocked', { part: STRINGS.parts[p.id], supplier: STRINGS.suppliers[p.supplier], stars: B.suppliers.exclusiveStars }), 'warn'); return; }
        if (locked) { lockedToast(STRINGS.parts[p.id], p.level); return; }
        play('part_fit'); d.close();
        change((dr) => { dr.parts[slot] = p.id; if (slot === 'powertrain') delete dr.ownEngine; }, { rebuild: true });
      });
      list.append(b);
    }
    d = dialog({ title: t('designer.pick', { slot: STRINGS.slots[slot] }), body: list, wide: true });
  }

  // ---------- Tabs ----------
  const SHAPE_GROUPS = { size: ['length', 'wheelbase', 'height', 'clearance'], front: ['bonnet', 'slope', 'rake'], rear: ['roof', 'tail'], wheels: ['wheel', 'arch'] };

  function shapeLabel(key) {
    const style = bodyById(draft.body).style;
    if (key === 'tail' && style === 'pickup') return STRINGS.shape.tailPickup;
    if (key === 'tail' && (style === 'sedan' || style === 'convertible')) return STRINGS.shape.tailSedan;
    return STRINGS.shape[key];
  }

  function shapeText(key, tValue) {
    const v = shapeValues({ ...draft, shape: { ...draft.shape, [key]: tValue } });
    if (['length', 'wheelbase', 'height'].includes(key)) return formatLength(v[key], units());
    if (key === 'clearance' || key === 'wheel') return formatSmallLength(v[key], units());
    if (key === 'bonnet') return formatLength(v.bonnet * v.length, units());
    const style = bodyById(draft.body).style;
    const endsKey = key === 'tail' && style === 'pickup' ? 'tailPickup' : key === 'tail' && (style === 'sedan' || style === 'convertible') ? 'tailSedan' : key;
    const ends = STRINGS.shape.ends[endsKey];
    return tValue < 0.34 ? ends[0] : tValue > 0.66 ? ends[1] : `${Math.round(tValue * 100)}%`;
  }

  function bodyTab() {
    const body = bodyById(draft.body);
    const keys = SHAPE_GROUPS[bodyGroup].filter((k) => body.shape[k].max > body.shape[k].min);
    return h('div.scroll.dz-form', null,
      button({ label: `${D.bodyType}: ${STRINGS.bodies[draft.body]}`, iconName: 'next', className: 'btn-wide', onClick: pickBody }),
      segmented({ ariaLabel: D.tabs.body, value: bodyGroup, options: Object.keys(SHAPE_GROUPS).map((id) => ({ id, label: STRINGS.shape.groups[id] })), onChange: (id) => { bodyGroup = id; renderControls(); } }),
      keys.map((key) => slider({
        label: shapeLabel(key), value: Math.round(draft.shape[key] * 100), min: 0, max: 100, step: 1,
        format: (v) => shapeText(key, v / 100),
        onInput: (v) => change((d) => { d.shape[key] = v / 100; }),
      })),
      button({ label: D.reset, iconName: 'undo', onClick: () => change((d) => { d.shape = presetShape(d.body); }, { rebuild: true }) }));
  }

  function partsTab() {
    const list = h('div.scroll.dz-form.slot-list');
    for (const slot of SLOTS) {
      const p = partOf(draft, slot);
      // An electric car's gearbox is its motor's own single-speed unit: shown, but not changed here.
      const fixed = p.fixed;
      list.append(h(`button.slot-row${fixed ? '.is-fixed' : ''}`, { type: 'button', on: { click: () => { if (fixed) { play('ui_denied'); toast(D.singleSpeed, 'info'); return; } play('ui_tap'); pickPart(slot); } } },
        h('span.slot-main', null, h('span.slot-name', { text: p.own ? `${STRINGS.slots[slot]} · ${STRINGS.workshop.inHouse}` : STRINGS.slots[slot] }), h('strong.slot-part', { text: p.own ? p.name : STRINGS.parts[p.id] })),
        h('span.slot-cost', { text: fixed ? '' : formatMoney(p.cost) }), icon(fixed ? 'lock' : 'next')));
    }
    return list;
  }

  function choiceRow(key) {
    return button({ label: `${STRINGS.styling[key]}: ${STRINGS.styling.options[key][draft.style[key]]}`, iconName: 'next', className: 'btn-wide', onClick: () => pickStyle(key) });
  }

  function stylingTab() {
    const body = bodyById(draft.body);
    const groups = h('div.scroll.dz-form');
    groups.append(segmented({ ariaLabel: D.tabs.styling, value: styleGroup, options: ['paint', 'wheels', 'lights', 'extras'].map((id) => ({ id, label: STRINGS.styling.groups[id] })), onChange: (id) => { styleGroup = id; renderControls(); } }));
    if (styleGroup === 'paint') {
      groups.append(segmented({ ariaLabel: STRINGS.styling.paint, value: draft.style.paintType, options: PAINT_TYPES.map((p) => ({ id: p.id, label: STRINGS.styling.paintTypes[p.id] })),
        onChange: (id) => { if (id !== 'twotone') paintSlot = 'paint'; play('paint_spray'); change((d) => { d.style.paintType = id; }, { rebuild: true }); } }));
      if (draft.style.paintType === 'twotone') {
        groups.append(segmented({ ariaLabel: STRINGS.styling.paint, value: paintSlot, options: [{ id: 'paint', label: STRINGS.styling.mainPaint }, { id: 'paint2', label: STRINGS.styling.secondPaint }], onChange: (id) => { paintSlot = id; renderControls(); } }));
      }
      const grid = h('div.colour-grid', { role: 'group', 'aria-label': STRINGS.styling.paint });
      const brand = colours();
      for (const c of CAR_PAINTS) {
        const hex = c.id === 'brand1' ? brand[0] : c.id === 'brand2' ? brand[1] : c.hex;
        grid.append(h(`button.swatch.swatch-big${draft.style[paintSlot] === c.id ? '.is-active' : ''}${c.hex ? '' : '.swatch-brand'}`, { type: 'button', title: STRINGS.styling.paints[c.id], 'aria-label': STRINGS.styling.paints[c.id], style: { background: hex },
          on: { click: () => { play('paint_spray'); change((d) => { d.style[paintSlot] = c.id; }, { rebuild: true }); } } },
        c.hex ? null : icon('brand_studio')));
      }
      groups.append(grid);
    } else if (styleGroup === 'wheels') {
      groups.append(choiceRow('wheels'));
      groups.append(slider({ label: STRINGS.shape.wheel, value: Math.round(draft.shape.wheel * 100), format: (v) => shapeText('wheel', v / 100), onInput: (v) => change((d) => { d.shape.wheel = v / 100; }) }));
    } else if (styleGroup === 'lights') {
      groups.append(choiceRow('headlights'), choiceRow('taillights'), choiceRow('grille'));
    } else {
      groups.append(choiceRow('spoiler'));
      if (stylingAllowed('rack', 'rails', body)) groups.append(choiceRow('rack'));
      groups.append(choiceRow('stripe'), choiceRow('decal'));
    }
    return groups;
  }

  // The number tiles sit under the car when there is room, otherwise below the ratings.
  let numbersUnderCar = false;
  const ratingsPanel = () => h('div.scroll.dz-form.dz-ratings', null, ratingsBox, numbersUnderCar ? null : numbersBox);

  function renderControls() {
    const build = { body: bodyTab, parts: partsTab, styling: stylingTab, ratings: ratingsPanel }[tab];
    const host = controlsHost.querySelector('.tabs-body');
    if (host) clear(host).append(build());
  }

  // ---------- Name, save, designs, compare ----------
  function rename() {
    const input = h('input.text-input', { type: 'text', maxlength: NAME_MAX, value: draft.name, 'aria-label': D.nameLabel, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
    const msg = h('p.field-msg');
    const check = () => {
      const c = checkText(input.value, { max: NAME_MAX });
      let suggestion;
      [suggestion, rng] = suggestName(rng);
      msg.textContent = c.ok ? '' : problemText(c.reason, NAME_MAX, suggestion);
      msg.classList.toggle('is-bad', !c.ok);
      return c;
    };
    input.addEventListener('input', check);
    const apply = () => { const c = check(); if (!c.ok) return; d.close(); change((dr) => { dr.name = c.text; }); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
    const d = dialog({ title: D.renameTitle, body: h('div.form', null, h('div.field', null, h('span.field-label', { text: D.nameLabel }), input, msg)),
      actions: [button({ label: D.done, variant: 'primary', sound: 'ui_confirm', onClick: apply })] });
    input.focus();
  }

  function save() {
    const s = store.get();
    if (draft.id === null && s.designs.length >= B.designsMax) { toast(D.saveFull, 'warn'); return false; }
    const before = s.designSeq;
    store.dispatch({ type: 'saveDesign', design: draft });
    const now = store.get();
    const savedOne = draft.id !== null ? now.designs.find((x) => x.id === draft.id) : now.designSeq > before ? now.designs[now.designs.length - 1] : null;
    if (!savedOne) return false;
    draft = copy(savedOne);
    store.dispatch({ type: 'setDraft', design: draft });
    toast(D.saved, 'good');
    refresh();
    return true;
  }

  function openDesign(design) {
    draft = copy(design);
    store.dispatch({ type: 'setDraft', design: draft });
    refresh(); renderControls();
  }

  function designsDialog() {
    const body = h('div.form');
    let d = null;
    const fill = () => {
      clear(body);
      const s = store.get();
      body.append(h('div.row', null,
        button({ label: D.newDesign, iconName: 'plus', variant: 'primary', onClick: () => { d.close(); draft = startNew(firstBody()); refresh(); renderControls(); pickBody(); } })));
      if (!s.designs.length) body.append(h('p.hint', { text: D.noDesigns }));
      for (const design of s.designs) {
        const st = carStats(design, ctx());
        body.append(h(`div.design-row${design.id === draft.id ? '.is-active' : ''}`, null,
          h('span.design-art', { html: draw(design, { fit: true, ground: false }) }),
          h('span.design-main', null, h('strong.design-name', { text: design.name }), h('span.design-sub', { text: `${STRINGS.bodies[design.body]} · ${formatMoney(st.numbers.cost)}` })),
          h('span.design-actions', null,
            button({ label: D.open, onClick: () => { d.close(); openDesign(design); } }),
            button({ label: D.compare, onClick: () => { d.close(); compare(design); } }),
            button({ label: D.duplicate, onClick: () => { store.dispatch({ type: 'saveDesign', design: { ...design, id: null, name: freeDesignName(store.get().designs, design.name) } }); if (store.get().designs.length === s.designs.length) toast(D.saveFull, 'warn'); fill(); } }),
            button({ label: D.remove, className: 'btn-danger', onClick: () => {
              const c = dialog({ title: t('designer.deleteTitle', { name: design.name }), body: h('p.dialog-text', { text: D.deleteBody }), actions: [
                button({ label: D.deleteNo, onClick: () => c.close() }),
                button({ label: D.deleteYes, variant: 'primary', className: 'btn-danger', sound: 'ui_confirm', onClick: () => { c.close(); store.dispatch({ type: 'deleteDesign', id: design.id }); if (draft.id === design.id) draft.id = null; refresh(); fill(); } })] });
            } }))));
      }
    };
    fill();
    d = dialog({ title: D.designsTitle, body, wide: true });
  }

  // Two designs side by side: pictures, ratings, numbers, cost.
  function compare(other) {
    const a = { design: draft, stats, label: draft.name };
    const b = { design: other, stats: carStats(other, ctx()), label: other.name };
    const better = (x, y, lowerIsBetter) => (x === y ? '' : (x > y) !== !!lowerIsBetter ? 'is-better' : 'is-worse');
    const row = (label, va, vb, ta, tb, lowerIsBetter) => h('div.cmp-row', null,
      h(`span.cmp-val.${better(va, vb, lowerIsBetter) || 'is-same'}`, { text: ta }), h('span.cmp-label', { text: label }), h(`span.cmp-val.${better(vb, va, lowerIsBetter) || 'is-same'}`, { text: tb }));
    const u = units();
    const imperial = u === 'imperial';
    const na = a.stats.numbers; const nb = b.stats.numbers;
    const accel = (n) => (imperial ? n.accel60 : n.accel100);
    const body = h('div.cmp', null,
      h('div.cmp-head', null,
        h('div.cmp-car', null, h('span.cmp-art', { html: draw(a.design, { fit: true }) }), h('strong', { text: a.label })),
        h('div.cmp-car', null, h('span.cmp-art', { html: draw(b.design, { fit: true }) }), h('strong', { text: b.label }))),
      RATINGS.map((r) => row(STRINGS.ratings[r], a.stats.ratings[r], b.stats.ratings[r], String(a.stats.ratings[r]), String(b.stats.ratings[r]))),
      row(D.numbers.topSpeed, na.topSpeed, nb.topSpeed, formatSpeed(na.topSpeed, u), formatSpeed(nb.topSpeed, u)),
      row(imperial ? D.numbers.accel60 : D.numbers.accel100, accel(na), accel(nb), t('designer.seconds', { value: accel(na).toFixed(1) }), t('designer.seconds', { value: accel(nb).toFixed(1) }), true),
      row(D.numbers.fuelUse, na.fuelUse, nb.fuelUse, formatFuelUse(na.fuelUse, u), formatFuelUse(nb.fuelUse, u), true),
      row(D.numbers.weight, na.weight, nb.weight, formatWeight(na.weight, u), formatWeight(nb.weight, u), true),
      row(D.cost, na.cost, nb.cost, formatMoney(na.cost), formatMoney(nb.cost), true));
    dialog({ title: D.compareTitle, body, wide: true });
  }

  // ---------- Layout: wide has the ratings beside the car; tall keeps them in a tab ----------
  function build() {
    const wide = getLayout().shape === 'wide';
    const ids = wide ? ['body', 'parts', 'styling'] : ['ratings', 'body', 'parts', 'styling'];
    if (!ids.includes(tab)) tab = 'body';
    controlsHost = tabs({ className: 'dz-controls', items: ids.map((id) => ({ id, label: D.tabs[id], render: () => h('span') })), initial: tab, onChange: (id) => { tab = id; renderControls(); } });
    const head = h('div.dz-head', null, nameBtn, dirtyChip, costTile,
      button({ label: D.save, variant: 'primary', sound: 'ui_confirm', onClick: save, className: 'dz-save' }),
      button({ label: D.designs, onClick: designsDialog, className: 'dz-designs' }),
      button({ label: STRINGS.pricing.sell, iconName: 'cash', className: 'dz-sell', onClick: () => {
        if (!stats.buildable) { toast(STRINGS.pricing.notBuildable, 'warn'); return; }
        if ((isDirty() || draft.id === null) && !save()) return;
        onSell(copy(draft));
      } }));
    numbersUnderCar = wide && getLayout().height / getLayout().rem >= 38;
    const car = h('section.scroll.dz-car', null, head, stage, hints, numbersUnderCar ? numbersBox : null);
    clear(el);
    el.dataset.wide = wide ? '1' : '0';
    if (wide) el.append(controlsHost, car, h('aside.panel.dz-side', null, ratingsPanel()));
    else el.append(car, controlsHost);
    renderControls();
    refresh();
  }

  nameBtn.addEventListener('click', () => { play('ui_tap'); rename(); });
  const stopLayout = onLayout(build);
  build();

  return {
    el,
    leave() {
      stopLayout();
      clearTimeout(saveTimer);
      cancelAnimationFrame(frame);
      store.dispatch({ type: 'setDraft', design: draft });
      return true;
    },
    debug: {
      draft: () => copy(draft), stats: () => stats, dirty: isDirty, save,
      set: (design) => { draft = { ...cleanDesign(design), id: draft.id, name: design.name || draft.name }; refresh(); renderControls(); return stats; },
      setTab: (id) => { if ([...controlsHost.querySelectorAll('.tab')].length && (getLayout().shape !== 'wide' || id !== 'ratings')) controlsHost.selectTab(id); return tab; },
      compareWith: (id) => { const o = store.get().designs.find((x) => x.id === id); if (o) compare(o); },
    },
  };
}
