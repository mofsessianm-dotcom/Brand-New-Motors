// The Engine Workshop: turn a dial, see and hear the difference, learn the trade-off.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { NAME_MAX } from '../data/names.js';
import { brandHexes } from '../sim/state.js';
import { newEngine, cleanEngine, engineStats, toolingFor, dynoCurve, coachTip, makeOrBuy, soundSlot, layoutsFor, litres, FUELS, INDUCTIONS, BLOCKS, KINDS } from '../sim/engine.js';
import { freeDesignName } from '../sim/car.js';
import { checkText } from '../sim/text-filter.js';
import { suggestName } from '../sim/names.js';
import { formatMoney, formatWeight, formatFuelUse, formatPower, formatTorque } from '../core/format.js';
import { play, startLoop, preload } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, slider, segmented, field, ratingBar, statTile, toast, dialog } from './kit.js';
import { getLayout, onLayout } from './layout.js';
import { renderEngine } from './engine-art.js';
import { problemText } from './studio.js';
import { statsCtx } from '../sim/research.js';

const W = STRINGS.workshop;
const E = B.engine;
const copy = (o) => JSON.parse(JSON.stringify(o));
const DYNO_MS = 3200;

// "1.5 L four-cylinder turbo diesel"
export function describeEngine(d) {
  if (d.kind === 'electric') return W.kinds.electric;
  const key = `${d.layout === 'vee' ? 'v' : 'i'}${d.cylinders}`;
  return t('workshop.describe', { size: t('workshop.litres', { value: litres(d).toFixed(1) }), layout: W.describeLayout[key], boost: W.describeBoost[d.induction] }) + (d.fuel === 'diesel' ? W.describeDiesel : '') + (d.kind === 'hybrid' ? ` ${W.kinds.hybrid.toLowerCase()}` : '');
}

// Plain reasons for an engine's Reliability or Smoothness.
export function engineWhy(d, stats, rating) {
  const list = stats.why[rating].map((r) => {
    const phrase = W.why[r.id];
    const thing = Array.isArray(phrase) ? phrase[(r.id === 'tune' ? d.tune > 0.4 : r.amount > 0) ? 1 : 0] : phrase;
    return { up: r.amount > 0, text: t(r.amount > 0 ? 'workshop.why.up' : 'workshop.why.down', { thing, rating: W.out[rating] }), amount: r.amount };
  }).sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).slice(0, 6);
  return list.length ? list : [{ up: true, text: W.why.nothing }];
}

export function createWorkshop({ store, getSettings, newSeed }) {
  const state = () => store.get();
  const fresh = () => ({ ...newEngine(state().tech), name: freeDesignName(state().engines, W.newName) });
  let draft = fresh();
  let stats = engineStats(draft);
  let rng = newSeed();
  let tab = 'design';
  let dyno = { progress: 0, ran: false, timer: 0, loop: null, last: 0 };

  const units = () => getSettings().units;
  const el = h('div.screen.workshop');
  const art = h('div.ws-art');
  const nameText = h('span.btn-label');
  const nameBtn = h('button.btn.btn-secondary.dz-name', { type: 'button', title: W.renameEngine }, nameText, icon('edit'));
  const describe = h('p.ws-describe');
  const outputs = h('div.ws-outputs');
  const dynoBox = h('div.ws-dyno');
  const toolBtn = button({ label: W.newName, variant: 'primary', sound: 'ui_confirm', className: 'ws-tool', onClick: () => toolUp() });
  let controlsHost = h('div');

  const savedTwin = () => state().engines.find((e) => JSON.stringify({ ...e, id: null, name: '', familyId: null }) === JSON.stringify({ ...cleanEngine(draft), id: null, name: '', familyId: null }));

  function refresh() {
    draft = { ...cleanEngine({ ...draft, tech: state().tech }), name: draft.name };
    stats = engineStats(draft);
    preload([soundSlot(draft), 'dyno_start']); // so the first dyno run already has its sound
    art.innerHTML = renderEngine(draft, { colours: brandHexes(state()), title: draft.name });
    nameText.textContent = draft.name;
    describe.textContent = describeEngine(draft);
    const tool = toolingFor(draft, state().engines);
    toolBtn.querySelector('.btn-label').textContent = t(tool.variantOf ? 'workshop.toolVariant' : 'workshop.tool', { cost: formatMoney(tool.cost) });
    toolBtn.classList.toggle('is-locked', !!savedTwin() || state().cash < tool.cost);
    renderOutputs(tool);
  }

  function renderOutputs(tool) {
    const u = units();
    clear(outputs);
    const s = stats;
    const tiles = [statTile({ label: W.out.power, value: formatPower(s.power, u) }), statTile({ label: W.out.torque, value: formatTorque(s.torque, u) }), statTile({ label: W.out.weight, value: formatWeight(s.weight, u) })];
    if (s.kind === 'electric') {
      tiles.push(statTile({ label: W.out.range, value: u === 'imperial' ? t('workshop.mi', { value: Math.round(s.range * 0.621) }) : t('workshop.km', { value: s.range }) }), statTile({ label: W.out.chargeTime, value: t('workshop.minutes', { value: s.chargeMinutes }) }));
    } else tiles.push(statTile({ label: W.out.thirst, value: formatFuelUse(s.thirst, u) }));
    tiles.push(statTile({ label: W.out.unitCost, value: formatMoney(s.unitCost) }), statTile({ label: W.out.tooling, value: formatMoney(tool.cost) }));
    outputs.append(h('div.stat-grid.ws-tiles', null, tiles),
      ratingBar({ label: W.out.reliability, value: s.reliability, why: engineWhy(draft, s, 'reliability') }),
      ratingBar({ label: W.out.smoothness, value: s.smoothness, why: engineWhy(draft, s, 'smoothness') }));
    if (s.kind !== 'electric') {
      outputs.append(ratingBar({ label: W.out.stress, value: Math.min(100, (s.stress / 1.6) * 100), why: [{ up: false, text: s.capped ? t('workshop.capped', { cap: s.cap }) : W.why.stress + '.' }] }));
      if (s.capped) outputs.append(h('p.dz-hint', null, icon('warning'), h('span', { text: t('workshop.capped', { cap: s.cap }) })));
    }
    outputs.append(h('p.hint', { text: t('workshop.bulk', { bodies: W.bulkNames[s.bulk] }) }));
    // Make or buy
    const months = state().ledger.months.slice(-3);
    const perMonth = months.length ? months.reduce((n, m) => n + m.built, 0) / months.length : 0;
    const mb = makeOrBuy(draft, state().engines, state().level, perMonth);
    const lines = [h('p.list-head', { text: W.makeOrBuy }), h('p.hint', { text: tool.variantOf ? t('workshop.variantNote', { engine: tool.variantOf.name }) : W.newNote })];
    if (s.kind !== 'engine') lines.push(h('p.hint', { text: W.notFitYet }));
    else if (!mb.matched) lines.push(h('p', { text: W.noMatch }));
    else {
      lines.push(h('p.hint', { text: t('workshop.versus', { rival: STRINGS.parts[mb.rival.id], cost: formatMoney(mb.rival.cost) }) }));
      lines.push(h('p.ws-verdict', { text: mb.cars === null ? W.neverCheaper : `${t('workshop.saving', { amount: formatMoney(mb.saving) })} ${t('workshop.cheaperAfter', { cars: mb.cars })}${mb.months ? ` ${t('workshop.cheaperMonths', { months: mb.months })}` : ''}` }));
    }
    outputs.append(h('div.panel.ws-mob', null, lines));
  }

  function change(mutate, rebuild) {
    mutate(draft);
    dyno.ran = false; stopDyno(); renderDyno();
    refresh();
    if (rebuild) renderControls();
  }

  // ---------- Controls ----------
  const pct = (ends) => (v) => (v < 34 ? ends[0] : v > 66 ? ends[1] : `${v}%`);
  // Hybrid and electric units open with Electric research tiers 2 and 3 (and Levels 3 and 4).
  const unitOpen = (id) => !!(statsCtx(state()).bonus || {})[id];
  function designTab() {
    const box = h('div.scroll.dz-form');
    const lvl = state().level;
    box.append(segmented({ ariaLabel: W.title, value: draft.kind, options: KINDS.map((id) => ({ id, label: W.kinds[id] })), onChange: (id) => {
      if (id !== 'engine' && !unitOpen(id)) { play('ui_denied'); toast(W.kindLocked[id], 'warn'); renderControls(); return; }
      change((d) => { d.kind = id; }, true);
    } }));
    for (const id of ['hybrid', 'electric']) {
      if (!unitOpen(id)) box.append(h('p.chip.ws-locked', null, icon('lock'), h('span', { text: W.kindLocked[id] })));
    }
    if (draft.kind === 'electric') {
      const real = (range, v) => Math.round(range[0] + (range[1] - range[0]) * (v / 100));
      box.append(
        slider({ label: W.motor, value: Math.round(draft.motor * 100), format: (v) => formatPower(real(E.motorRange, v), units()), onInput: (v) => change((d) => { d.motor = v / 100; }) }),
        slider({ label: W.battery, value: Math.round(draft.battery * 100), format: (v) => t('workshop.kwh', { value: real(E.batteryRange, v) }), onInput: (v) => change((d) => { d.battery = v / 100; }) }),
        slider({ label: W.charge, value: Math.round(draft.charge * 100), format: (v) => formatPower(real(E.chargeRange, v), units()), onInput: (v) => change((d) => { d.charge = v / 100; }) }));
      return box;
    }
    const sizeOf = (v) => t('workshop.litres', { value: litres({ ...draft, size: v / 100 }).toFixed(1) });
    box.append(
      field(W.fuel, segmented({ ariaLabel: W.fuel, value: draft.fuel, options: FUELS.map((id) => ({ id, label: W.fuels[id] })), onChange: (id) => change((d) => { d.fuel = id; }) })),
      field(W.cylinders, segmented({ ariaLabel: W.cylinders, value: String(draft.cylinders), options: E.cylinders.map((n) => ({ id: String(n), label: String(n) })), onChange: (id) => change((d) => { d.cylinders = Number(id); d.layout = layoutsFor(d.cylinders)[0]; }, true) })));
    if (layoutsFor(draft.cylinders).length > 1) box.append(field(W.layout, segmented({ ariaLabel: W.layout, value: draft.layout, options: layoutsFor(draft.cylinders).map((id) => ({ id, label: W.layouts[id] })), onChange: (id) => change((d) => { d.layout = id; }) })));
    box.append(
      slider({ label: W.size, value: Math.round(draft.size * 100), format: sizeOf, onInput: (v) => change((d) => { d.size = v / 100; }) }),
      field(W.induction, segmented({ ariaLabel: W.induction, value: draft.induction, options: INDUCTIONS.map((id) => ({ id, label: W.inductions[id] })), onChange: (id) => change((d) => { d.induction = id; }) })),
      field(W.block, segmented({ ariaLabel: W.block, value: draft.block, options: BLOCKS.map((id) => ({ id, label: W.blocks[id] })), onChange: (id) => change((d) => { d.block = id; }) })),
      slider({ label: W.tune, value: Math.round(draft.tune * 100), format: pct(W.tuneEnds), onInput: (v) => change((d) => { d.tune = v / 100; }) }),
      slider({ label: W.quality, value: Math.round(draft.quality * 100), format: pct(W.qualityEnds), onInput: (v) => change((d) => { d.quality = v / 100; }) }));
    if (draft.kind === 'hybrid') box.append(slider({ label: W.pack, value: Math.round(draft.pack * 100), format: (v) => t('workshop.kwh', { value: Math.round(E.packRange[0] + (E.packRange[1] - E.packRange[0]) * (v / 100)) }), onInput: (v) => change((d) => { d.pack = v / 100; }) }));
    return box;
  }

  // ---------- Dyno ----------
  function chart(progress) {
    const curve = dynoCurve(draft);
    const maxP = Math.max(...curve.map((p) => p.power)); const maxT = Math.max(...curve.map((p) => p.torque)); const maxR = curve[curve.length - 1].rpm;
    const upTo = Math.max(1, Math.round((curve.length - 1) * progress));
    const pts = (key, max) => curve.slice(0, upTo + 1).map((p) => `${(8 + (p.rpm / maxR) * 88).toFixed(1)},${(56 - (p[key] / max) * 48).toFixed(1)}`).join(' ');
    const needle = -120 + 240 * progress;
    return `<svg viewBox="0 0 150 64" class="dyno-svg" role="img" aria-label="${W.tabs.dyno}">
      <rect x="8" y="6" width="88" height="50" rx="2" fill="#141b2c" stroke="${'#0b1220'}" stroke-width="1"/>
      ${[0.25, 0.5, 0.75].map((f) => `<line x1="8" x2="96" y1="${6 + 50 * f}" y2="${6 + 50 * f}" stroke="#2b3550" stroke-width=".5"/>`).join('')}
      ${progress > 0 ? `<polyline points="${pts('torque', maxT)}" fill="none" stroke="var(--warn)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/><polyline points="${pts('power', maxP)}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
      <circle cx="124" cy="34" r="22" fill="#141b2c" stroke="#0b1220" stroke-width="2"/>
      ${Array.from({ length: 9 }, (_, i) => { const a = ((-120 + i * 30 - 90) * Math.PI) / 180; return `<line x1="${124 + Math.cos(a) * 17}" y1="${34 + Math.sin(a) * 17}" x2="${124 + Math.cos(a) * 20}" y2="${34 + Math.sin(a) * 20}" stroke="${i >= 7 ? 'var(--bad)' : '#a3afc7'}" stroke-width="1.4"/>`; }).join('')}
      <line x1="124" y1="34" x2="124" y2="16" stroke="var(--bad)" stroke-width="2" stroke-linecap="round" transform="rotate(${needle.toFixed(1)} 124 34)"/><circle cx="124" cy="34" r="2.6" fill="#eef2fa"/>
    </svg>`;
  }

  function stopDyno() {
    cancelAnimationFrame(dyno.timer);
    if (dyno.loop) { dyno.loop.stop(); dyno.loop = null; }
    dyno.running = false;
  }

  function renderDyno() {
    clear(dynoBox);
    const curve = dynoCurve(draft);
    const peak = curve.reduce((a, b) => (b.power > a.power ? b : a));
    const tip = coachTip(draft);
    dynoBox.append(h('div.dyno-chart', { html: chart(dyno.ran ? 1 : dyno.progress) }),
      h('div.dyno-legend', null, h('span.dyno-key.is-power', { text: W.out.power }), h('span.dyno-key.is-torque', { text: W.out.torque })),
      dyno.ran ? h('p.ws-verdict', { text: t('workshop.dynoPeak', { power: formatPower(peak.power, units()), rpm: peak.rpm }) }) : h('p.hint', { text: W.dynoIdle }),
      dyno.ran ? h('p.dz-hint.ws-coach', null, icon(tip.id === 'balanced' ? 'check' : 'info'), h('span', { text: t(`workshop.coach.${tip.id}`, { value: Math.round(tip.value || 0) }) })) : null,
      dyno.silent ? h('p.hint', { text: W.silent }) : null,
      button({ label: dyno.ran ? W.dynoAgain : W.dyno, variant: 'primary', iconName: 'play', className: 'ws-run', onClick: runDyno }));
  }

  function runDyno() {
    stopDyno();
    play('dyno_start');
    // The recorded loop for this engine family, pitched with the revs. Silent if there is no file.
    dyno.loop = startLoop(soundSlot(draft), { rate: 0.6, gain: 0.9 });
    dyno.silent = !dyno.loop;
    if (getSettings().reducedMotion) {
      // No sweep: show the result at once, with a short burst of sound.
      dyno.progress = 1; dyno.ran = true;
      if (dyno.loop) { dyno.loop.setRate(1.2); const l = dyno.loop; setTimeout(() => l.stop(), 1200); dyno.loop = null; }
      renderDyno();
      return;
    }
    dyno.progress = 0; dyno.ran = false; dyno.running = true; dyno.last = 0;
    renderDyno();
    const host = dynoBox.querySelector('.dyno-chart');
    const step = (now) => {
      if (!dyno.running) return;
      if (!dyno.last) dyno.last = now;
      dyno.progress = Math.min(1, dyno.progress + Math.min(100, now - dyno.last) / DYNO_MS);
      dyno.last = now;
      if (dyno.loop) dyno.loop.setRate(0.6 + dyno.progress * 1.3);
      host.innerHTML = chart(dyno.progress);
      if (dyno.progress >= 1) { stopDyno(); dyno.ran = true; renderDyno(); return; }
      dyno.timer = requestAnimationFrame(step);
    };
    dyno.timer = requestAnimationFrame(step);
  }

  // ---------- Name, tool up, engine shelf ----------
  function rename() {
    const input = h('input.text-input', { type: 'text', maxlength: NAME_MAX, value: draft.name, 'aria-label': W.renameEngine, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
    const msg = h('p.field-msg');
    const check = () => { const c = checkText(input.value, { max: NAME_MAX }); let s; [s, rng] = suggestName(rng); msg.textContent = c.ok ? '' : problemText(c.reason, NAME_MAX, s); msg.classList.toggle('is-bad', !c.ok); return c; };
    input.addEventListener('input', check);
    const apply = () => { const c = check(); if (!c.ok) return; d.close(); draft.name = c.text; refresh(); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') apply(); });
    const d = dialog({ title: W.renameEngine, body: h('div.form', null, h('div.field', null, input, msg)), actions: [button({ label: STRINGS.designer.done, variant: 'primary', onClick: apply })] });
    input.focus();
  }

  function toolUp() {
    const s = state();
    if (savedTwin()) { play('ui_denied'); return false; }
    if (s.engines.length >= E.enginesMax) { toast(W.full, 'warn'); return false; }
    const tool = toolingFor(draft, s.engines);
    if (s.cash < tool.cost) { toast(t('workshop.cannotAfford', { cost: formatMoney(tool.cost) }), 'warn'); return false; }
    const before = s.engineSeq;
    store.dispatch({ type: 'saveEngine', engine: draft });
    if (state().engineSeq === before) return false;
    const saved = state().engines[state().engines.length - 1];
    draft = copy(saved);
    toast(`${t('workshop.tooled', { engine: saved.name })} ${saved.kind === 'engine' ? W.fitNote : W.notFitYet}`, 'good');
    refresh();
    return true;
  }

  function shelf() {
    const body = h('div.form');
    let d = null;
    const fill = () => {
      clear(body);
      const list = state().engines;
      body.append(h('div.row', null, button({ label: STRINGS.designer.newDesign, iconName: 'plus', variant: 'primary', onClick: () => { d.close(); draft = fresh(); dyno.ran = false; refresh(); renderControls(); renderDyno(); } })));
      if (!list.length) body.append(h('p.hint', { text: W.noEngines }));
      for (const e of list) {
        const st = engineStats(e);
        body.append(h('div.design-row', null,
          h('span.design-art.engine-thumb', { html: renderEngine(e, { colours: brandHexes(state()) }) }),
          h('span.design-main', null, h('strong.design-name', { text: e.name }), h('span.design-sub', { text: `${describeEngine(e)} · ${formatPower(st.power, units())} · ${t('workshop.family', { id: e.familyId })}` })),
          h('span.design-actions', null,
            button({ label: W.openEngine, onClick: () => { d.close(); draft = copy(e); dyno.ran = false; refresh(); renderControls(); renderDyno(); } }),
            button({ label: W.deleteEngine, className: 'btn-danger', onClick: () => { store.dispatch({ type: 'deleteEngine', id: e.id }); fill(); refresh(); } }))));
      }
    };
    fill();
    d = dialog({ title: W.engines, body, wide: true });
  }

  function renderControls() {
    const host = controlsHost.querySelector('.tabs-body');
    if (!host) return;
    clear(host).append(tab === 'design' ? designTab() : tab === 'outputs' ? h('div.scroll.dz-form', null, outputs) : h('div.scroll.dz-form', null, dynoBox));
  }

  function build() {
    const wide = getLayout().shape === 'wide';
    const ids = wide ? ['design', 'dyno'] : ['design', 'outputs', 'dyno'];
    if (!ids.includes(tab)) tab = 'design';
    controlsHost = tabs({ className: 'dz-controls', items: ids.map((id) => ({ id, label: W.tabs[id], render: () => h('span') })), initial: tab, onChange: (id) => { tab = id; renderControls(); } });
    const centre = h('section.scroll.dz-car', null,
      h('div.dz-head', null, nameBtn, toolBtn, button({ label: W.engines, onClick: shelf, className: 'ws-shelf' })),
      art, describe);
    clear(el);
    el.dataset.wide = wide ? '1' : '0';
    if (wide) el.append(controlsHost, centre, h('aside.panel.dz-side', null, h('div.scroll.dz-form', null, outputs)));
    else el.append(centre, controlsHost);
    renderControls(); renderDyno(); refresh();
  }

  nameBtn.addEventListener('click', () => { play('ui_tap'); rename(); });
  const stopLayout = onLayout(build);
  const stopStore = store.subscribe((s, prev) => { if (s.cash !== prev.cash || s.engines !== prev.engines) refresh(); });
  build();

  return {
    el,
    editor: true,
    leave() { stopLayout(); stopStore(); stopDyno(); return true; },
    debug: {
      draft: () => copy(draft), stats: () => stats, toolUp, runDyno,
      set: (e) => { draft = { ...cleanEngine({ ...draft, ...e }), name: e.name || draft.name }; dyno.ran = false; refresh(); renderControls(); renderDyno(); return stats; },
      setTab: (id) => { if (getLayout().shape !== 'wide' || id !== 'outputs') controlsHost.selectTab(id); return tab; },
      dyno: () => ({ ran: dyno.ran, progress: dyno.progress, silent: !!dyno.silent, coach: dyno.ran ? dynoBox.querySelector('.ws-coach')?.textContent : null }),
    },
  };
}
