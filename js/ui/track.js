// The Test Track screen: the prototype out on the track, and four tabs to work on it
// (tests, the problems they find, the launch, and the press cuttings of cars already launched).
//
// Art slots (assets/art/scenes/): track_backdrop replaces the drawn sky, hills and tarmac, and
// crash_barrier the drawn crash block. Everything else here is the first code-drawn version.
import { trackBackdrop } from './backdrops.js';
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { TESTS, faultById } from '../data/faults.js';
import { brandHexes } from '../sim/state.js';
import { priceLimits, modelsOnSale, modelsMax, effectiveSpeed } from '../sim/reduce.js';
import { riskInfo, testsLeft, testsCost, fixCost, launchSummary, testResult, scoreBand, FOUND, FIXED } from '../sim/track.js';
import { formatMoney, formatNumber, formatDate } from '../core/format.js';
import { play } from '../core/audio.js';
import { isHeld } from '../core/pause.js';
import { artFile } from '../core/assets.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, statTile, toast, dialog, popover, slider } from './kit.js';
import { getLayout, onLayout } from './layout.js';
import { renderCar } from './car.js';
import { openReview, reviewHeadline } from './moments.js';
import { statsCtx } from '../sim/research.js';
import { portrait } from './portraits.js';

const T = B.track;
const K = STRINGS.track;
const TAB_IDS = ['tests', 'faults', 'launch', 'press'];
const TAB_ICONS = { tests: 'test_track', faults: 'warning', launch: 'star', press: 'news' };
const weeksText = (count) => (count === 1 ? K.weeksOne : t('track.weeksMany', { count }));
const lapText = (seconds) => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;

// The measured result of a finished test, in the player's units.
export function resultText(test, design, level, units) {
  const r = testResult(test, design, level);
  const imperial = units === 'imperial';
  if (test === 'brakes') return imperial ? t('track.result.brakesImperial', { value: Math.round(r.metres * 3.28084 * 0.93) }) : t('track.result.brakesMetric', { value: r.metres });
  if (test === 'handling') return t('track.result.handling', { value: lapText(r.seconds) });
  if (test === 'endurance') return imperial ? t('track.result.enduranceImperial', { value: formatNumber(Math.round((r.km * 0.621371) / 100) * 100) }) : t('track.result.enduranceMetric', { value: formatNumber(r.km) });
  if (test === 'rough') return t('track.result.rough', { value: r.outOf10 });
  return t('track.result.crash', { value: r.stars });
}

export function createTrack({ store, getSettings, onDesign }) {
  const state = () => store.get();
  const proto = () => state().prototype;
  let tab = 'tests';
  let tabsHost = null;
  let builtFor = '';
  const keys = {};
  const pay = (cost) => { if (state().cash >= cost) return true; play('ui_denied'); toast(t('track.cannotAfford', { cost: formatMoney(cost) }), 'warn'); return false; };

  // ---------- The scene ----------
  const carHost = h('div.tk-car');
  const board = h('div.tk-board');
  const road = h('div.tk-road', null, h('div.tk-road-move'));
  const props = h('div.tk-props', null, h('span.tk-cone'), h('span.tk-cone'), h('span.tk-cone'), h('span.tk-bump'), h('span.tk-bump'), h('span.tk-bump'), h('span.tk-barrier'), h('span.tk-skid'));
  const sceneEl = h('div.tk-scene', null, h('div.tk-sky'), h('div.tk-hills', { html: trackBackdrop() }), road, props, carHost, board);
  const status = h('p.fx-status.tk-status');
  const backdrop = artFile('scenes', 'track_backdrop');
  if (backdrop) { sceneEl.style.backgroundImage = `url("${backdrop.path}")`; sceneEl.classList.add('has-art'); }
  const barrier = artFile('scenes', 'crash_barrier');
  if (barrier) { const b = props.querySelector('.tk-barrier'); b.style.backgroundImage = `url("${barrier.path}")`; b.classList.add('has-art'); }

  let carKey = '';
  function updateScene() {
    const s = state(); const p = proto();
    const running = p && p.queue.length ? p.queue[0] : null;
    const moving = !!running && !s.paused && !isHeld();
    sceneEl.dataset.test = running || 'none';
    sceneEl.dataset.run = moving && !getSettings().reducedMotion ? '1' : '0';
    sceneEl.dataset.speed = String(effectiveSpeed(s));
    sceneEl.dataset.empty = p ? '0' : '1';
    const key = p ? `${JSON.stringify(p.design)}|${s.brand.colours}|${JSON.stringify(s.brand.logo)}` : '';
    if (key !== carKey) {
      carKey = key;
      carHost.innerHTML = p ? renderCar(p.design, { colours: brandHexes(s), logo: s.brand.logo, fit: true, ground: false, title: p.name }) : '';
    }
    clear(board);
    if (running) board.append(icon(`test_${running}`), h('span', { text: K.tests[running].name }));
    board.hidden = !running;
    let text; let mode = 'idle';
    if (!p) text = K.status.empty;
    else if (running) {
      text = moving || !s.paused ? t('track.status.running', { test: K.tests[running].name, weeks: weeksText(p.left) }) : t('track.status.paused', { test: K.tests[running].name });
      mode = moving ? 'run' : 'idle';
    } else if (p.done.length === TESTS.length) { text = t('track.status.allDone', { model: p.name }); mode = 'run'; }
    else text = t('track.status.idle', { model: p.name });
    status.textContent = text;
    status.dataset.mode = mode;
  }

  // ---------- Tests ----------
  function riskChip(p) {
    const info = riskInfo(p.design, statsCtx(state()));
    const b = h(`button.tk-risk.tk-risk-${info.band}`, { type: 'button' }, icon('info'), h('span', { text: `${K.risk.label} ${K.risk[info.band]}` }));
    b.addEventListener('click', () => {
      play('ui_open');
      const reasons = ['base', ...info.reasons];
      popover(b, K.risk.title, h('ul.why-list', null, reasons.map((id) => h(`li.why-item.${id === 'solid' ? 'why-up' : 'why-down'}`, null, icon(id === 'solid' ? 'plus' : 'minus'), h('span', { text: K.risk.reasons[id] })))));
    });
    return b;
  }

  function emptyPanel() {
    return h('div.scroll.tk-empty', null,
      h('h2.panel-title', { text: K.empty.title }),
      h('p', { text: K.empty.text }),
      h('ul.fx-points', null, K.empty.points.map((x) => h('li', null, icon('check'), h('span', { text: x })))),
      h('p.hint', { text: K.empty.how }),
      button({ label: K.empty.open, iconName: 'car_designer', variant: 'primary', className: 'tk-open-designer', onClick: onDesign }));
  }

  function testsPane() {
    const p = proto();
    if (!p) return emptyPanel();
    const s = state();
    const list = h('div.scroll.tk-list');
    list.append(riskChip(p));
    for (const id of TESTS) {
      const done = p.done.includes(id);
      const at = p.queue.indexOf(id);
      const found = p.faults.filter((f) => faultById(f.id).test === id && f.s !== 0).length;
      let side; let line = K.tests[id].text;
      if (done) {
        line = resultText(id, p.design, statsCtx(s), getSettings().units);
        side = h(`span.tk-tag.${found ? 'is-bad' : 'is-good'}`, null, icon(found ? 'warning' : 'check'), h('span', { text: found === 0 ? K.clear : found === 1 ? K.foundOne : t('track.foundMany', { count: found }) }));
      } else if (at === 0) {
        side = h('span.tk-tag.is-run', null, h('span', { text: `${K.running} · ${t('track.left', { weeks: weeksText(p.left) })}` }));
      } else if (at > 0) {
        side = h('span.tk-tag', null, h('span', { text: K.queued }));
      } else {
        const cost = T.tests[id].cost;
        line = `${line} ${t('track.takes', { weeks: weeksText(T.tests[id].weeks) })}.`;
        side = button({ label: t('track.run', { cost: formatMoney(cost) }), variant: 'primary', locked: s.cash < cost, sound: null, className: `tk-run tk-run-${id}`, onClick: () => {
          if (!pay(cost)) return;
          play(id === 'crash' ? 'crash_test' : id === 'handling' ? 'track_squeal' : 'track_passby');
          store.dispatch({ type: 'runTests', tests: [id] });
          toast(K.booked, 'good');
        } });
      }
      // The crash test has its own star: the dummy, dizzy after a bad crash and cheerful after a good one.
      const dummyMood = done ? (found || testResult('crash', p.design, statsCtx(s)).stars < 3 ? 'worried' : 'happy') : 'neutral';
      list.append(h(`div.fx-row.tk-test${done ? '.is-done' : ''}`, { data: { test: id } },
        id === 'crash' ? h('span.mini-face.tk-dummy', { html: portrait('dummy', dummyMood), title: STRINGS.cast.dummy }) : icon(`test_${id}`, 'fx-row-icon'),
        h('span.tk-main', null, h('strong', { text: K.tests[id].name }), h('span.tk-sub', { text: line })),
        side));
    }
    const left = testsLeft(p);
    if (left.length > 1) {
      const cost = testsCost(left);
      list.append(button({ label: t('track.runAll', { cost: formatMoney(cost) }), locked: s.cash < cost, sound: null, className: 'tk-run-all', onClick: () => {
        if (!pay(cost)) return;
        play('track_passby');
        store.dispatch({ type: 'runTests', tests: left });
        toast(K.booked, 'good');
      } }));
    }
    return list;
  }

  // ---------- Problems ----------
  function faultsPane() {
    const p = proto();
    if (!p) return emptyPanel();
    const s = state();
    const list = h('div.scroll.tk-list');
    const known = p.faults.filter((f) => f.s !== 0);
    const summary = launchSummary(p);
    if (!known.length) list.append(h('p.list-head', { text: summary.untested.length ? K.faultsNone : K.faultsAllClear }));
    for (const f of known) {
      const fault = faultById(f.id);
      const cost = fixCost(f.id);
      const side = f.s === FIXED
        ? h('span.tk-tag.is-good', null, icon('check'), h('span', { text: K.fixed }))
        : button({ label: t('track.fix', { cost: formatMoney(cost) }), variant: 'primary', locked: s.cash < cost, sound: null, className: 'tk-fix', onClick: () => {
          if (!pay(cost)) return;
          play('tool_ratchet');
          store.dispatch({ type: 'fixFault', fault: f.id });
          toast(K.fixedToast, 'good');
        } });
      list.append(h(`div.fx-row.tk-fault.tk-size-${fault.size}${f.s === FIXED ? '.is-done' : ''}`, { data: { fault: f.id } },
        h('span.tk-main', null,
          h('span.tk-fault-head', null, h('strong', { text: K.faults[f.id].name }), h(`span.tk-size`, { text: K.size[fault.size] })),
          h('span.tk-sub', { text: `${K.faults[f.id].note} ${K.sizeNote[fault.size]}` })),
        side));
    }
    if (summary.untested.length) list.append(h('p.hint.tk-untested', { text: t('track.notTested', { list: summary.untested.map((id) => K.tests[id].name).join(', ') }) }));
    else if (known.length && known.every((f) => f.s === FIXED)) list.append(h('p.hint', { text: K.faultsAllClear }));
    return list;
  }

  // ---------- Launch ----------
  function confirmLaunch() {
    const p = proto();
    const sum = launchSummary(p);
    const doIt = () => {
      if (modelsOnSale(state()) >= modelsMax(state())) { play('ui_denied'); toast(t('track.launch.full', { max: modelsMax(state()) }), 'warn'); return; }
      store.dispatch({ type: 'launchPrototype' });
    };
    if (!sum.untested.length && !sum.open.length) { doIt(); return; }
    const L = K.launch;
    const d = dialog({ title: L.confirmTitle,
      body: h('div.moment-body', null,
        h('p.dialog-text', { text: L.confirmBody }),
        sum.untested.length ? h('p.tk-warn', null, icon('warning'), h('span', { text: t('track.notTested', { list: sum.untested.map((id) => K.tests[id].name).join(', ') }) })) : null,
        sum.open.length ? h('p.tk-warn', null, icon('warning'), h('span', { text: sum.open.length === 1 ? L.openOne : t('track.launch.openMany', { count: sum.open.length }) })) : null,
        h('p.hint', { text: L.warranty })),
      actions: [button({ label: L.keep, onClick: () => d.close() }), button({ label: L.confirmYes, variant: 'primary', sound: 'ui_confirm', className: 'tk-launch-yes', onClick: () => { d.close(); doIt(); } })] });
  }

  function confirmScrap() {
    const L = K.launch;
    const d = dialog({ title: L.scrapTitle,
      body: h('p.dialog-text', { text: t('track.launch.scrapBody', { model: proto().name }) }),
      actions: [button({ label: L.keep, onClick: () => d.close() }), button({ label: L.scrapYes, className: 'btn-danger tk-scrap-yes', onClick: () => { d.close(); store.dispatch({ type: 'scrapPrototype' }); } })] });
  }

  function launchPane() {
    const p = proto();
    if (!p) return emptyPanel();
    const L = K.launch;
    const sum = launchSummary(p);
    const limits = priceLimits(riskInfo(p.design, statsCtx(state())).stats.numbers.cost);
    const open = sum.open.length;
    return h('div.scroll.tk-list.tk-launch', null,
      h('div.stat-grid.tk-tiles', null,
        statTile({ label: K.tabs.tests, value: t('track.launch.tested', { done: sum.tested, total: sum.total }), iconName: 'test_track' }),
        statTile({ label: K.tabs.faults, value: open === 0 ? L.openNone : open === 1 ? L.openOne : t('track.launch.openMany', { count: open }), iconName: open ? 'warning' : 'check' })),
      sum.untested.length ? h('p.tk-warn', null, icon('warning'), h('span', { text: t('track.notTested', { list: sum.untested.map((id) => K.tests[id].name).join(', ') }) })) : null,
      slider({ label: L.price, value: p.price, min: limits.min, max: limits.max, step: B.market.priceStep, format: formatMoney, onChange: (v) => store.dispatch({ type: 'setPrototypePrice', price: v }) }),
      h('p.hint', { text: L.warranty }),
      h('div.row.tk-actions', null,
        button({ label: t('track.launch.go', { model: p.name }), iconName: 'star', variant: 'primary', sound: 'ui_confirm', className: 'tk-launch-go', onClick: confirmLaunch }),
        button({ label: L.scrap, className: 'btn-danger tk-scrap', onClick: confirmScrap })));
  }

  // ---------- Press ----------
  function pressPane() {
    const s = state();
    const list = h('div.scroll.tk-list');
    const reviewed = s.models.filter((m) => m.review).sort((a, b) => b.review.week - a.review.week).slice(0, T.clippingsMax);
    if (!reviewed.length) list.append(h('p.list-head', { text: K.pressEmpty }));
    for (const m of reviewed) {
      const b = h(`button.tk-clip.tk-band-${scoreBand(m.review.score)}`, { type: 'button', data: { model: m.id } },
        h('span.tk-clip-score', { text: m.review.score.toFixed(1) }),
        h('span.tk-main', null, h('strong', { text: reviewHeadline(s, m) }), h('span.tk-sub', { text: `${STRINGS.review.magazine} · ${formatDate(m.review.week, true)}` })),
        icon('next'));
      b.addEventListener('click', () => { play('ui_tap'); openReview(store.get(), m, null, { again: true }); });
      list.append(b);
    }
    return list;
  }

  const PANES = { tests: testsPane, faults: faultsPane, launch: launchPane, press: pressPane };
  const paneHosts = Object.fromEntries(TAB_IDS.map((id) => [id, h('div.tk-pane')]));

  function refreshTab(force) {
    const s = state();
    const key = JSON.stringify([s.prototype, s.cash >= 0 ? Math.min(s.cash, 6000) : -1, s.models.map((m) => (m.review ? m.id : 0)), modelsOnSale(s), getSettings().units, s.level]);
    if (!force && keys[tab] === key) return;
    keys[tab] = key;
    clear(paneHosts[tab]).append(PANES[tab]());
  }

  const el = h('div.screen.track');
  const head = () => h('header.screen-head.fx-head', null, icon('test_track', 'screen-icon'),
    h('div.screen-head-text', null, h('h1.screen-title', { text: K.title }), h('p.screen-blurb', { text: STRINGS.screens.track.blurb })));

  function build() {
    const wide = getLayout().shape === 'wide';
    builtFor = `${wide}`;
    clear(el);
    el.dataset.wide = wide ? '1' : '0';
    for (const id of TAB_IDS) delete keys[id];
    tabsHost = tabs({
      className: 'panel fx-tabs tk-tabs', initial: tab,
      items: TAB_IDS.map((id) => ({ id, label: K.tabs[id], iconName: TAB_ICONS[id], render: () => paneHosts[id] })),
      onChange: (id) => { tab = id; refreshTab(true); },
    });
    if (wide) el.append(h('div.fx-left', null, head(), sceneEl, status), tabsHost);
    else el.append(h('div.fx-top', null, sceneEl, status), tabsHost);
    refresh(true);
  }

  function refresh(force) { updateScene(); refreshTab(force); }

  const stopLayout = onLayout(build);
  let seen = false;
  const stopStore = store.subscribe((s, prev, action) => {
    if (!el.isConnected) { if (seen) cleanUp(); return; }
    seen = true;
    // A finished test makes itself heard, and the problems it found are one tap away.
    if (action.type === 'tick' && prev.prototype && s.prototype && s.prototype.done.length > prev.prototype.done.length) {
      const found = s.prototype.faults.some((f, i) => f.s === FOUND && prev.prototype.faults[i].s === 0);
      play(found ? 'event_bad' : 'event_good');
    }
    if (!!s.prototype !== !!prev.prototype && !s.prototype && tab !== 'press') { tab = 'tests'; tabsHost.selectTab('tests', true); }
    refresh(action.type === 'replace');
  });
  function cleanUp() { stopLayout(); stopStore(); }
  build();

  return {
    el,
    leave() { cleanUp(); return true; },
    debug: {
      setTab: (id) => { if (TAB_IDS.includes(id)) { tab = id; tabsHost.selectTab(id, true); refreshTab(true); } return tab; },
      scene: () => ({ test: sceneEl.dataset.test, run: sceneEl.dataset.run, status: status.textContent, car: !!carHost.firstChild }),
      confirmLaunch: () => { confirmLaunch(); return true; },
    },
  };
}
