// The Factory screen: the animated floor, and four tabs to run it (the line and its stations,
// parts stock, finished cars and waiting buyers, the weekly report).
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { SLOTS } from '../data/parts.js';
import { brandHexes } from '../sim/state.js';
import {
  STATIONS, lineStatus, stationCapacity, machineCapacity, bottleneck, nextLineInfo, retoolInfo, stationOptions, trainingInfo,
  partsOrderInfo, finishedOf, backlogOf, lineOfModel, wageAt, defectRate, lineCost,
} from '../sim/factory.js';
import { formatMoney, formatNumber } from '../core/format.js';
import { play, startLoop } from '../core/audio.js';
import { isHeld } from '../core/pause.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, toggle, statTile, toast, dialog, segmented, term, rich } from './kit.js';
import { getLayout, onLayout } from './layout.js';
import { renderCar } from './car.js';
import { createFactoryScene } from './scene-factory.js';

const F = B.factory;
const K = STRINGS.factory;
const TAB_IDS = ['line', 'parts', 'stock', 'report'];
const TAB_ICONS = { line: 'factory', parts: 'parts_shop', stock: 'car_designer', report: 'news' };
const perWeek = (count) => t('factory.perWeek', { count });
const weeksText = (count) => (count === 1 ? K.weeksOne : t('factory.weeksMany', { count }));
const lineName = (n) => t('factory.lineN', { n });
const crewText = (st) => (st.robots ? K.robots : st.workers === 1 ? K.workerOne : t('factory.workers', { count: st.workers }));

export function createFactory({ store, getSettings, onOpenModel }) {
  const state = () => store.get();
  let selected = 0;      // which line is shown
  let tab = 'line';
  let openStation = null; // the station dialog, while it is open
  let loop = null;        // the factory hum

  const lines = () => state().factory.lines;
  const line = () => lines()[Math.min(selected, lines().length - 1)] || null;
  const lineNumber = () => Math.min(selected, lines().length - 1) + 1;
  const car = (design, title) => renderCar(design, { colours: brandHexes(state()), logo: state().brand.logo, fit: true, ground: false, title });
  const pay = (cost) => { if (state().cash >= cost) return true; play('ui_denied'); toast(t('factory.cannotAfford', { cost: formatMoney(cost) }), 'warn'); return false; };

  // ---------- The status line under the scene's sign ----------
  function describe() {
    const l = line();
    const S = K.status;
    if (!l) return S.empty;
    const model = state().models.find((m) => m.id === l.modelId);
    if (!model) return S.idle;
    if (l.downtime > 0) return t('factory.status.retool', { weeks: weeksText(l.downtime) });
    if (!model.onSale) return S.offsale;
    const last = l.last;
    if (!last) return l.target > 0 ? S.starting : S.targetZero;
    const part = last.slot ? STRINGS.slots[last.slot].toLowerCase() : '';
    if (last.limit === 'parts') return last.built ? t('factory.status.partsShort', { part, count: last.built }) : t('factory.status.parts', { part });
    if (last.limit === 'yard') return S.yard;
    if (last.limit === 'retool') return S.starting;
    if (last.limit === 'station') return t('factory.status.station', { count: last.built, station: K.stations[STATIONS[bottleneck(l).index]] });
    if (last.limit === 'target') return last.built ? t('factory.status.target', { count: last.built }) : S.targetZero;
    return last.limit === 'offsale' ? S.offsale : S.idle;
  }

  const scene = createFactoryScene({ store, getLine: line, getSettings, describe });

  // ---------- Dialogs ----------
  function chooseModel() {
    const l = line();
    if (!l) return;
    const body = h('div.fx-pick');
    const models = state().models.filter((m) => m.onSale);
    if (!models.length) body.append(h('p.dialog-text', { text: K.noModels }));
    let d = null;
    for (const m of models) {
      const info = retoolInfo(state(), l, m.id);
      const current = l.modelId === m.id;
      const note = current ? K.modelNow
        : info.ok || info.reason === 'cash' ? (info.first ? t('factory.modelFirst', { weeks: info.weeks }) : t('factory.modelSwitch', { cost: formatMoney(info.cost), weeks: info.weeks })) : '';
      const b = h(`button.shelf-car.fx-model${current ? '.is-current' : ''}`, { type: 'button', data: { model: m.id } },
        h('span.shelf-art', { html: car(m.design) }),
        h('span.shelf-main', null, h('strong.shelf-name', { text: m.name }), h('span.shelf-sub', { text: note }),
          !current && info.refund ? h('span.shelf-sub', { text: t('factory.modelRefund', { refund: formatMoney(info.refund) }) }) : null),
        current ? icon('check') : icon('next'));
      b.addEventListener('click', () => {
        if (current) { play('ui_tap'); d.close(); return; }
        if (!info.ok) { play('ui_denied'); toast(t('factory.modelCash', { cost: formatMoney(info.cost || 0) }), 'warn'); return; }
        play('tool_impact');
        store.dispatch({ type: 'setLineModel', line: l.id, model: m.id });
        toast(t('factory.modelSet', { line: lineName(lineNumber()), model: m.name }), 'good');
        d.close();
      });
      body.append(b);
    }
    d = dialog({ title: t('factory.chooseModel', { line: lineName(lineNumber()) }), body, wide: true, className: 'fx-dialog' });
  }

  function stationDialog(index) {
    // The Level 2 tour's slowest-station step ends when the player looks at a station.
    if (state().tour === 'neck') store.dispatch({ type: 'tourNext', from: 'neck' });
    const body = h('div.fx-station-box');
    const lineId = line().id;
    const n = lineNumber();
    const fill = () => {
      const l = lines().find((x) => x.id === lineId);
      if (!l) return;
      const st = l.stations[index];
      const id = STATIONS[index];
      const neck = bottleneck(l);
      const options = stationOptions(state(), l, index);
      const act = (what, sound, done) => () => {
        const o = stationOptions(state(), lines().find((x) => x.id === lineId), index)[what];
        if (!o.ok) { if (o.cost) pay(o.cost); else play('ui_denied'); return; }
        play(sound);
        store.dispatch({ type: 'changeStation', line: lineId, station: index, what });
        if (done) toast(done, 'good');
        fill();
      };
      clear(body);
      body.append(
        h('div.fx-station-head', null, icon(`station_${id}`, 'fx-station-icon'),
          h('div', null, h('p', { text: K.stationDoes[id] }),
            h('p.fx-strong', { text: `${t('factory.stationSub', { level: st.level, crew: crewText(st), count: stationCapacity(st) })}` }))),
        h(`p.fx-note${neck.index === index ? '.is-neck' : ''}`, null, icon(neck.index === index ? 'warning' : 'info'),
          h('span', { text: neck.index === index ? t('factory.isSlowest', { count: neck.capacity }) : K.notSlowest })),
        // Machines
        h('section.fx-option', null,
          h('p', { text: `${t('factory.machines', { level: st.level, count: machineCapacity(st) })} ${st.robots ? t('factory.robotsCan', { count: stationCapacity(st) }) : t('factory.crewCan', { count: st.workers * F.perWorker })}` }),
          options.upgrade.max ? h('p.chip', null, icon('check'), h('span', { text: K.upgradeMax }))
            : h('div.fx-option-row', null,
              h('p.hint', { text: t('factory.upgradeText', { level: st.level + 1, count: F.levelCapacity[st.level] }) }),
              button({ label: t('factory.upgrade', { level: st.level + 1, cost: formatMoney(options.upgrade.cost) }), variant: 'primary', locked: !options.upgrade.ok, sound: null, className: 'fx-upgrade',
                onClick: act('upgrade', 'station_upgrade', t('factory.upgraded', { station: K.stations[id], level: st.level + 1 })) }))),
        // Crew or robots
        st.robots
          ? h('section.fx-option', null, h('p.chip', null, icon('robot'), h('span', { text: K.robots })), h('p', { text: t('factory.robotsDone', { upkeep: formatMoney(F.robotUpkeep * st.level) }) }))
          : h('section.fx-option', null,
            h('p', { text: t('factory.crewText', { count: F.perWorker, wage: formatMoney(wageAt(st)), cost: formatMoney(F.hireCost) }) }),
            h('div.fx-stepper', null,
              button({ iconName: 'minus', variant: 'round', title: K.fire, locked: !options.fire.ok, sound: null, className: 'fx-fire', onClick: () => { if (!options.fire.ok) { play('ui_denied'); toast(K.crewMin, 'warn'); return; } act('fire', 'ui_tap')(); } }),
              h('strong.fx-stepper-value', null, icon('worker'), h('span', { text: crewText(st) })),
              button({ iconName: 'plus', variant: 'round', title: K.hire, locked: !options.hire.ok, sound: null, className: 'fx-hire', onClick: () => { if (options.hire.max) { play('ui_denied'); toast(t('factory.crewFull', { count: F.workersMax }), 'warn'); return; } act('hire', 'ui_confirm', t('factory.hired', { station: K.stations[id] }))(); } })),
            h('p.hint', { text: t('factory.robotsText', { upkeep: formatMoney(F.robotUpkeep * st.level) }) }),
            button({ label: t('factory.fitRobots', { cost: formatMoney(F.robotCost) }), iconName: 'robot', locked: !options.robots.ok, sound: null, className: 'fx-robots',
              onClick: act('robots', 'robot_move', t('factory.robotsFitted', { station: K.stations[id] })) })));
    };
    fill();
    openStation = dialog({ title: t('factory.stationTitle', { station: K.stations[STATIONS[index]], line: lineName(n) }), body, wide: true, className: 'fx-dialog', onClose: () => { openStation = null; } });
  }

  // ---------- Tabs. Each has one scrolling pane that is refilled when its numbers change ----------
  const panes = Object.fromEntries(TAB_IDS.map((id) => [id, h(`div.scroll.fx-pane.fx-pane-${id}`)]));
  const keys = {};

  function fillLine(pane, s) {
    const l = line();
    const info = lineStatus(s, l);
    const neck = info.bottleneck;
    const modelBtn = h('button.shelf-car.fx-model-btn', { type: 'button' },
      info.model ? h('span.shelf-art', { html: car(info.model.design) }) : icon('car_designer', 'fx-model-empty'),
      h('span.shelf-main', null, h('span.shelf-sub', { text: K.building }), h('strong.shelf-name', { text: info.model ? info.model.name : K.noModel })),
      icon('next'));
    modelBtn.addEventListener('click', () => { play('ui_tap'); chooseModel(); });
    const setTarget = (v) => store.dispatch({ type: 'setLineTarget', line: l.id, target: v });
    const targetRow = h('div.fx-row', null,
      h('span.shelf-main', null, h('strong', { text: K.target }),
        h('span.shelf-sub', { text: l.target > neck.capacity ? t('factory.targetOver', { count: neck.capacity }) : t('factory.targetHint', { count: neck.capacity }) })),
      h('div.fx-stepper', null,
        button({ iconName: 'minus', variant: 'round', title: K.less, locked: l.target <= 0, className: 'fx-target-less', onClick: () => setTarget(l.target - 1) }),
        h('strong.fx-stepper-value.fx-target', { text: String(l.target) }),
        button({ iconName: 'plus', variant: 'round', title: K.more, locked: l.target >= F.targetMax, className: 'fx-target-more', onClick: () => setTarget(l.target + 1) })));
    pane.append(modelBtn, targetRow);
    l.stations.forEach((st, i) => {
      const isNeck = neck.index === i;
      const b = h(`button.shelf-car.fx-station-row${isNeck ? '.is-neck' : ''}`, { type: 'button', data: { station: STATIONS[i] } },
        icon(st.robots ? 'robot' : `station_${STATIONS[i]}`, 'fx-row-icon'),
        h('span.shelf-main', null, h('strong.shelf-name', { text: K.stations[STATIONS[i]] }),
          h('span.shelf-sub', { text: t('factory.stationSub', { level: st.level, crew: crewText(st), count: info.caps[i] }) })),
        isNeck ? h('span.fx-tag', { text: K.slowest }) : null,
        icon('next'));
      b.addEventListener('click', () => { play('ui_tap'); stationDialog(i); });
      pane.append(b);
    });
    const tr = trainingInfo(s, l);
    pane.append(h('div.fx-row', null,
      h('span.shelf-main', null, h('strong', { text: `${K.training}: ${t('factory.trainingLevel', { level: l.training, max: F.trainingMax })}` }), h('span.shelf-sub', { text: K.trainingText })),
      tr.max ? h('span.chip', null, icon('check'), h('span', { text: K.trainMax }))
        : button({ label: t('factory.train', { cost: formatMoney(tr.cost) }), variant: 'primary', locked: !tr.ok, sound: null, className: 'fx-train', onClick: () => {
          if (!pay(tr.cost)) return;
          play('ui_confirm'); store.dispatch({ type: 'trainLine', line: l.id }); toast(K.trained, 'good');
        } })));
    pane.append(h('p.hint', { text: t('factory.weeklyCost', { cost: formatMoney(info.weeklyCost) }) }));
    if (lines().length < F.linesMax && s.level < F.extraLinesLevel) pane.append(h('p.hint', { text: t('factory.addLineLevel', { level: F.extraLinesLevel }) }));
  }

  function fillParts(pane, s) {
    const l = line();
    const info = lineStatus(s, l);
    if (!info.model) { pane.append(h('p.list-head', { text: K.partsNoModel })); return; }
    const batch = Math.max(1, l.target);
    const order = (slot) => () => {
      const o = partsOrderInfo(state(), line(), slot, batch);
      if (!o.ok) { play('ui_denied'); toast(t('factory.orderCash', { cost: formatMoney(o.cost || 0) }), 'warn'); return; }
      play('delivery');
      store.dispatch({ type: 'orderParts', line: l.id, slot, count: batch });
      toast(K.ordered, 'good');
    };
    const auto = toggle({ label: K.autoReorder, value: l.auto, onChange: (on) => store.dispatch({ type: 'setAutoReorder', line: l.id, on }) });
    auto.classList.add('fx-auto');
    const all = partsOrderInfo(s, l, null, batch);
    pane.append(auto, h('p.hint', { text: l.auto ? K.autoOn : K.autoOff }),
      button({ label: t('factory.orderWeek', { cost: formatMoney(all.cost || 0) }), variant: l.auto ? 'secondary' : 'primary', locked: !all.ok, sound: null, className: 'fx-order-all', onClick: order(null) }));
    SLOTS.forEach((slot, i) => {
      const weeks = info.weeksLeft[i];
      const have = l.stock[i]; const coming = l.incoming[i];
      const low = l.target > 0 && have < l.target;
      const left = l.target <= 0 ? K.weeksIdle : have + coming <= 0 ? K.weeksNone : t('factory.weeksLeft', { weeks: (Math.round(weeks * 10) / 10).toFixed(1) });
      pane.append(h(`div.fx-row.fx-part${low ? '.is-low' : ''}`, { data: { slot } },
        h('span.shelf-main', null, h('strong', { text: STRINGS.slots[slot] }),
          h('span.shelf-sub', { text: `${t('factory.inStock', { count: have })}${coming ? ` · ${t('factory.coming', { count: coming })}` : ''}` })),
        h('span.fx-weeks', { text: left }),
        button({ iconName: 'plus', variant: 'round', title: t('factory.orderOne', { count: batch, part: STRINGS.slots[slot] }), sound: null, className: 'fx-order', onClick: order(slot) })));
    });
    pane.append(h('p.hint', { text: K.partsNote }));
  }

  function fillStock(pane, s) {
    const shown = s.models.filter((m) => lineOfModel(s, m.id) || finishedOf(s, m.id) || backlogOf(s, m.id));
    if (!shown.length) pane.append(h('p.list-head', { text: K.stockEmpty }));
    for (const m of shown) {
      pane.append(h('div.fx-row.fx-stock', { data: { model: m.id } },
        h('span.shelf-art', { html: car(m.design) }),
        h('span.shelf-main', null, h('strong.shelf-name', { text: m.name }),
          h('span.shelf-sub', { text: t('factory.stockLine', { stock: finishedOf(s, m.id), waiting: backlogOf(s, m.id) }) }),
          h('span.shelf-sub', { text: formatMoney(m.price) })),
        button({ label: K.price, className: 'fx-price', onClick: () => onOpenModel(m.id) })));
    }
    pane.append(h('p.hint', { text: t('factory.yard', { free: F.yardFree, cost: formatMoney(F.storageCost), max: F.yardMax }) }),
      h('p.hint', { text: t('factory.waitNote', { weeks: F.backlogWeeks }) }));
  }

  function tipText(tip) {
    return t(`factory.tips.${tip.id}`, {
      line: tip.line ? lineName(tip.line) : '', station: tip.station ? K.stations[tip.station] : '', part: tip.slot ? STRINGS.slots[tip.slot].toLowerCase() : '',
    });
  }

  function fillReport(pane, s) {
    const r = s.factory.report;
    if (!r) { pane.append(h('p.list-head', { text: K.reportNone })); return; }
    pane.append(h('p.fx-report-lead', { text: t('factory.reportBuilt', { built: r.built, sold: r.sold }) }),
      h('p', { text: t('factory.reportStock', { stock: r.stock, backlog: r.backlog }) }));
    if (r.lost) pane.append(h('p.fx-bad', { text: t('factory.reportLost', { lost: r.lost }) }));
    if (r.storage) pane.append(h('p.fx-bad', { text: t('factory.reportStorage', { cost: formatMoney(r.storage) }) }));
    lines().forEach((l, i) => {
      const neck = bottleneck(l);
      const model = s.models.find((m) => m.id === l.modelId);
      pane.append(h('p', null, rich(t('factory.reportNeck', { line: lineName(i + 1), station: K.stations[STATIONS[neck.index]], count: neck.capacity }), { bottleneck: term('bottleneck', K.slowestStation) })));
      pane.append(h('p', { text: t('factory.reportQuality', { line: lineName(i + 1), percent: (Math.round((defectRate(l) + (model ? model.hiddenFaults || 0 : 0)) * 1000) / 10).toFixed(1) }) }));
    });
    const due = s.factory.warranty.due.reduce((a, b) => a + b, 0) + s.factory.warranty.carry;
    pane.append(h('p', null, rich(t('factory.reportWarranty', { count: Math.round(due) }), { warranty: term('warranty') })));
    pane.append(h('section.fx-tip', null, h('strong.fx-tip-head', null, icon('info'), h('span', { text: K.suggestion })), h('p.fx-tip-text', { text: tipText(r.tip) })));
  }

  const fillers = { line: fillLine, parts: fillParts, stock: fillStock, report: fillReport };
  const afford = (s, costs) => costs.map((c) => (s.cash >= c ? 1 : 0)).join('');
  function keyOf(id, s) {
    const l = line();
    const models = JSON.stringify(s.models.map((m) => [m.id, m.name, m.onSale, m.price]));
    if (id === 'line') return `${selected}|${JSON.stringify([l.id, l.modelId, l.target, l.training, l.stations])}|${models}|${s.level}|${afford(s, [F.trainingCost[l.training] || 0])}|${s.brand.colours}`;
    if (id === 'parts') return `${selected}|${JSON.stringify([l.id, l.modelId, l.target, l.auto, l.stock, l.incoming])}|${partsOrderInfo(s, l, null, Math.max(1, l.target)).ok}`;
    if (id === 'stock') return `${JSON.stringify([s.factory.finished, Object.entries(s.factory.backlog).map(([k, v]) => [k, v.length]), s.factory.lines.map((x) => x.modelId)])}|${models}|${s.brand.colours}`;
    return `${JSON.stringify([s.factory.report, s.factory.lines.map((x) => [x.stations, x.training]), Math.round(s.factory.warranty.due.reduce((a, b) => a + b, 0))])}`;
  }
  function refreshTab(force) {
    const s = state();
    if (!line()) return;
    const key = keyOf(tab, s);
    if (!force && keys[tab] === key) return;
    keys[tab] = key;
    const pane = panes[tab];
    const top = pane.scrollTop;
    clear(pane);
    fillers[tab](pane, s);
    pane.scrollTop = top;
  }

  // ---------- The screen ----------
  const el = h('div.screen.factory');
  const tiles = h('div.stat-grid.fx-tiles');
  const tile = Object.fromEntries(['built', 'sold', 'stock', 'waiting'].map((id) => [id, statTile({ label: K.tiles[id], value: '0' })]));
  tiles.append(tile.built, tile.sold, tile.stock, tile.waiting);
  // In the wide arrangement the week's suggestion is always in view under the floor.
  const sideTipText = h('p.fx-tip-text');
  const sideTip = h('section.fx-tip', null, h('strong.fx-tip-head', null, icon('info'), h('span', { text: K.suggestion })), sideTipText);
  let tabsHost = null;
  let builtFor = '';

  function refreshTiles() {
    const s = state();
    const r = s.factory.report;
    tile.built.setValue(formatNumber(r ? r.built : 0));
    tile.sold.setValue(formatNumber(r ? r.sold : 0));
    tile.stock.setValue(formatNumber(Object.values(s.factory.finished).reduce((n, v) => n + v[0], 0)));
    tile.waiting.setValue(formatNumber(Object.values(s.factory.backlog).reduce((n, v) => n + v.length, 0)));
    const tip = r ? tipText(r.tip) : K.reportNone;
    if (sideTipText.textContent !== tip) sideTipText.textContent = tip;
  }

  function lineBar() {
    const s = state();
    const next = nextLineInfo(s);
    const canAdd = next.reason !== 'max' && next.reason !== 'level';
    if (lines().length < 2 && !canAdd) return null;
    const bar = h('div.fx-linebar');
    if (lines().length > 1) {
      bar.append(segmented({ ariaLabel: K.lines, value: String(lineNumber() - 1), options: lines().map((l, i) => ({ id: String(i), label: lineName(i + 1) })), onChange: (id) => { selected = Number(id); refresh(true); } }));
    }
    if (canAdd) {
      bar.append(button({ label: t('factory.addLine', { cost: formatMoney(next.cost) }), iconName: 'plus', locked: !next.ok, sound: null, className: 'fx-add-line', onClick: () => {
        const info = nextLineInfo(state());
        if (!info.ok) { play('ui_denied'); toast(t('factory.addLineCash', { cost: formatMoney(info.cost) }), 'warn'); return; }
        play('cash_big');
        store.dispatch({ type: 'buyLine' });
        selected = lines().length - 1;
        toast(K.addLineDone, 'good');
        build();
      } }));
    }
    return bar;
  }

  const head = () => h('header.screen-head.fx-head', null, icon('factory', 'screen-icon'),
    h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens.factory.name }), h('p.screen-blurb', { text: STRINGS.screens.factory.blurb })));

  function setupPanel() {
    const cost = lineCost(state(), 0);
    return h('section.panel.fx-setup', null,
      h('div.scroll.fx-setup-text', null,
        h('h2.panel-title', { text: K.setup.title }),
        h('p', { text: K.setup.text }),
        h('ul.fx-points', null, K.setup.points.map((p) => h('li', null, icon('check'), h('span', { text: p }))))),
      button({ label: t('factory.setup.buy', { cost: formatMoney(cost) }), iconName: 'factory', variant: 'primary', locked: state().cash < cost, sound: null, className: 'fx-buy-line', onClick: () => {
        if (!nextLineInfo(state()).ok) { play('ui_denied'); toast(t('factory.setup.cannotAfford', { cost: formatMoney(cost) }), 'warn'); return; }
        play('cash_big');
        store.dispatch({ type: 'buyLine' });
        toast(K.setup.done, 'good');
        build();
        chooseModel();
      } }));
  }

  function build() {
    const wide = getLayout().shape === 'wide';
    const has = lines().length > 0;
    builtFor = `${wide}|${has}|${lines().length}|${state().level}`;
    clear(el);
    el.dataset.wide = wide ? '1' : '0';
    el.dataset.setup = has ? '0' : '1';
    for (const id of TAB_IDS) delete keys[id];
    if (!has) {
      tabsHost = null;
      if (wide) el.append(h('div.scroll.fx-left', null, head(), scene.el, scene.status), setupPanel());
      else el.append(h('div.fx-top', null, scene.el, scene.status), setupPanel());
    } else {
      tabsHost = tabs({
        className: 'panel fx-tabs', initial: tab,
        items: TAB_IDS.map((id) => ({ id, label: K.tabs[id], iconName: TAB_ICONS[id], render: () => panes[id] })),
        onChange: (id) => { tab = id; refreshTab(true); },
      });
      const bar = lineBar();
      if (wide) el.append(h('div.scroll.fx-left', null, head(), bar, scene.el, scene.status, tiles, sideTip), tabsHost);
      else el.append(h('div.fx-top', null, bar, scene.el, scene.status), tabsHost);
    }
    refresh(true);
  }

  function hum() {
    const s = state();
    const want = lines().some((l) => l.last && l.last.built > 0) && !s.paused && !isHeld();
    if (want && !loop) loop = startLoop('factory_loop', { gain: 0.6 });
    else if (!want && loop) { loop.stop(); loop = null; }
  }

  function refresh(force) {
    scene.update();
    if (lines().length) { refreshTiles(); refreshTab(force); }
    else {
      const b = el.querySelector('.fx-buy-line');
      if (b) b.classList.toggle('is-locked', state().cash < lineCost(state(), 0));
    }
    hum();
  }

  const stopLayout = onLayout(build);
  let seen = false;
  const stopStore = store.subscribe((s, prev, action) => {
    if (!el.isConnected) { if (seen) cleanUp(); return; } // left without being asked, as a new game does
    seen = true;
    if (`${el.dataset.wide === '1'}|${s.factory.lines.length > 0}|${s.factory.lines.length}|${s.level}` !== builtFor || action.type === 'replace') { selected = Math.min(selected, Math.max(0, s.factory.lines.length - 1)); build(); return; }
    // A line that stops makes itself heard.
    if (action.type === 'tick') {
      s.factory.lines.forEach((l, i) => { const before = prev.factory.lines[i]; if (l.last && l.last.built === 0 && l.last.limit === 'parts' && before && before.last && before.last.built > 0) play('line_stop'); });
    }
    refresh(false);
  });
  function cleanUp() { stopLayout(); stopStore(); scene.stop(); if (loop) { loop.stop(); loop = null; } }
  build();

  return {
    el,
    leave() { cleanUp(); if (openStation) openStation.close(); return true; },
    debug: {
      scene: () => scene.debug(),
      status: () => describe(),
      setTab: (id) => { if (tabsHost && TAB_IDS.includes(id)) tabsHost.selectTab(id); return tab; },
      selectLine: (i) => { selected = Math.max(0, Math.min(lines().length - 1, Number(i) || 0)); build(); return selected; },
      openStation: (i) => { stationDialog(Number(i) || 0); return true; },
      chooseModel: () => { chooseModel(); return true; },
    },
  };
}
