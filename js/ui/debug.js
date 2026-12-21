// Test tools. The panel appears only with ?debug=1 in the address.
// The hooks on window.BNM are always there, so a headless browser can drive the game.
// Text here is for testers, not players, so it is not in the strings file.
import { BALANCE as B } from '../data/balance.js';
import { SCREENS } from '../data/screens.js';
import { STRINGS } from '../data/strings.js';
import { EVENTS } from '../data/events.js';
import { validateState } from '../sim/state.js';
import { newDesign } from '../sim/car.js';
import * as save from '../core/save.js';
import * as platform from '../platform/platform.js';
import { frameStats } from '../core/clock.js';
import { audioState, play, setMusic } from '../core/audio.js';
import { pauseReasons } from '../core/pause.js';
import { h } from './dom.js';
import { button, dialog, tabs, toast, closeAllDialogs, clearToasts, dialogCount } from './kit.js';
import { getLayout } from './layout.js';

export function installDebug(game) {
  const { store, screens, getSettings, changeSetting, loadSave, newGame, bootInfo, getStudio, getDesigner, getPricing, openPricing, getWorkshop, getFactory, getTrack } = game;

  const api = {
    state: () => store.get(),
    settings: () => ({ ...getSettings() }),
    addCash(amount) { store.dispatch({ type: 'debugAddCash', amount: Number(amount) }); return store.get().cash; },
    skipWeeks(weeks) {
      const n = Math.max(0, Math.min(5000, Math.round(Number(weeks) || 0)));
      // Events met while skipping take their cautious (last) choice, so a skip is never stopped by one.
      for (let i = 0; i < n; i += 1) {
        store.dispatch({ type: 'tick' });
        const open = store.get().events.open;
        if (open) { const ev = EVENTS.find((x) => x.id === open.id); store.dispatch({ type: 'chooseEvent', option: ev.options[ev.options.length - 1].id }); }
      }
      return store.get().week;
    },
    setResearch(branch, tier) { store.dispatch({ type: 'debugSetResearch', branch, tier: Number(tier) }); return store.get().research.done[branch]; },
    setFlag(key, value = true) { store.dispatch({ type: 'debugSetFlag', key, value }); return store.get().flags[key]; },
    // Meets every goal of the current level through the test hooks, so the next level arrives as in play.
    meetGoals() { const lv = store.get().level; if (lv === 4) { api.setFlag('motorsportSeasonWon'); api.setFlag('rankedFirst'); api.setStat('bestEcoReview', 9); api.setStat('regionsSoldIn', 4); } return store.get().level; },
    setStat(key, value) { store.dispatch({ type: 'debugSetStat', key, value: Number(value) }); return store.get().stats[key]; },
    studio: () => (getStudio() ? getStudio().debug : null),
    designer: () => (getDesigner() ? getDesigner().debug : null),
    pricing: () => (getPricing() ? getPricing().debug : null),
    workshop: () => (getWorkshop() ? getWorkshop().debug : null),
    factory: () => (getFactory() ? getFactory().debug : null),
    // A car on sale, if there is none yet.
    firstCar() {
      if (store.get().models.length) return;
      if (!store.get().designs.length) api.dispatch({ type: 'saveDesign', design: { ...newDesign('hatchback'), name: 'Finch' } });
      const wasPaused = store.get().paused;
      api.dispatch({ type: 'launchModel', design: store.get().designs[0], price: 8000 });
      // A saved design that cannot go on sale at that price (an earlier screen changed it): use a plain car.
      if (!store.get().models.length) api.dispatch({ type: 'launchModel', design: { ...newDesign('hatchback'), name: 'Finch' }, price: 8000 });
      // The first car on sale starts the clock for players; the test tools leave the pause as it was.
      if (wasPaused) api.dispatch({ type: 'setPaused', paused: true });
    },
    // The Level 2 tour at a given step, on a brand that has just reached Level 2 with a car on sale:
    // 'line', 'model', 'run', 'neck', 'proto', 'test', 'testing' (tests booked, clock stopped),
    // 'fix' (problems found) or 'launch' (all fixed). Returns the tour step.
    tourReady(step = 'line') {
      const order = ['line', 'model', 'run', 'neck', 'proto', 'test', 'testing', 'fix', 'launch'];
      const upTo = Math.max(0, order.indexOf(step));
      api.dispatch({ type: 'skipGuide' });
      if (store.get().level < 2) api.setLevel(2);
      if (store.get().cash < 150000) api.addCash(150000);
      api.firstCar();
      api.dispatch({ type: 'setPaused', paused: true });
      api.dispatch({ type: 'debugSetTour', step: 'wait' });
      if (upTo >= 1 && !store.get().factory.lines.length) api.dispatch({ type: 'buyLine' });
      const line = () => store.get().factory.lines[0];
      if (upTo >= 2 && line().modelId === null) api.dispatch({ type: 'setLineModel', line: line().id, model: store.get().models[0].id });
      for (let i = 0; upTo >= 3 && i < 8 && !store.get().stats.carsBuiltOnLine; i += 1) api.skipWeeks(1);
      if (upTo >= 4) api.dispatch({ type: 'tourNext', from: 'neck' });
      if (upTo >= 5 && !store.get().prototype) {
        const base = newDesign('hatchback');
        api.dispatch({ type: 'buildPrototype', design: { ...base, name: 'Wren', parts: { ...base.parts, suspension: 'su_sport', tyres: 'ty_sport', brakes: 'br_drum', tech: 'tk_premium' } }, price: 9500 });
      }
      if (upTo >= 6) api.dispatch({ type: 'runTests', tests: ['brakes', 'handling', 'endurance', 'rough', 'crash'] });
      if (upTo >= 7) api.skipWeeks(6);
      if (upTo >= 8) for (const f of store.get().prototype.faults) api.dispatch({ type: 'fixFault', fault: f.id });
      closeAllDialogs();
      if (store.get().report) api.dispatch({ type: 'closeReport' });
      return store.get().tour;
    },
    // Jumps to a running factory: Level 2, money, a car on sale, a line building it, a few weeks in.
    factoryReady(weeks = 6) {
      if (store.get().level < 2) api.setLevel(2);
      api.dispatch({ type: 'skipGuide' });
      if (store.get().cash < 150000) api.addCash(150000);
      api.firstCar();
      if (!store.get().factory.lines.length) api.dispatch({ type: 'buyLine' });
      const line = store.get().factory.lines[0];
      if (line.modelId === null) api.dispatch({ type: 'setLineModel', line: line.id, model: store.get().models[0].id });
      api.skipWeeks(weeks);
      closeAllDialogs();
      if (store.get().report) api.dispatch({ type: 'closeReport' });
      return store.get().factory.lines[0];
    },
    track: () => (getTrack() ? getTrack().debug : null),
    // Jumps to the Test Track with a prototype on it. stage: 'new' (nothing tested), 'running' (two tests
    // booked, one week in), 'found' (every test done, problems waiting), 'fixed' (ready to launch).
    trackReady(stage = 'new') {
      if (store.get().level < 2) api.setLevel(2);
      api.dispatch({ type: 'skipGuide' });
      if (store.get().cash < 60000) api.addCash(60000);
      if (store.get().prototype) api.dispatch({ type: 'scrapPrototype' });
      const base = newDesign('hatchback');
      api.dispatch({ type: 'buildPrototype', design: { ...base, name: 'Wren', parts: { ...base.parts, suspension: 'su_sport', tyres: 'ty_sport', brakes: 'br_drum', tech: 'tk_premium' } }, price: 9500 });
      if (stage === 'running') { api.dispatch({ type: 'runTests', tests: ['handling', 'crash'] }); api.skipWeeks(1); }
      if (stage === 'found' || stage === 'fixed') { api.dispatch({ type: 'runTests', tests: ['brakes', 'handling', 'endurance', 'rough', 'crash'] }); api.skipWeeks(6); }
      if (stage === 'fixed') for (const f of store.get().prototype.faults) api.dispatch({ type: 'fixFault', fault: f.id });
      closeAllDialogs();
      if (store.get().report) api.dispatch({ type: 'closeReport' });
      api.goto('track');
      return store.get().prototype;
    },
    // Test tools only: make rewarded ads exist locally and end as watched ('rewarded') or closed early ('closed').
    setRewarded: (mode) => { platform.setTestRewarded(mode); return platform.isRewardedSupported(); },
    showRescue: () => game.showRescue(),
    showLegend: () => game.showLegend(),
    showMuseum: () => game.showMuseum(),
    showFirstSale: () => game.showFirstSale(),
    showLevelUp: (level = 2) => game.showLevelUp(level),
    // A Level 4 brand racing in the championship, a few races into the season. Returns the races run.
    raceReady(races = 2) {
      api.factoryReady(4);
      api.dispatch({ type: 'skipGuide' });
      if (store.get().level < 4) api.setLevel(4);
      api.addCash(400000);
      if (!store.get().level4.team) api.dispatch({ type: 'enterTeam', model: store.get().models[0].id, budget: 2 });
      // On to the week after the wanted race (races are in weeks 3, 9, 15... of the year).
      const inYear = store.get().week % 48;
      const want = 3 + (races - 1) * 6 + 1;
      api.skipWeeks(inYear < want ? want - inYear : 48 - inYear + want);
      closeAllDialogs();
      if (store.get().report) api.dispatch({ type: 'closeReport' });
      return store.get().level4.season ? store.get().level4.season.races.length : 0;
    },
    watchRace: (i) => { const r = game.watchRace(i); return !!r; },
    showAwards: () => game.showAwards(),
    driveOut: () => game.driveOut(),
    openTrophies: () => !!game.openTrophies(),
    openShowroom: (id = null) => !!game.openShowroom(id),
    // A brand with several cars launched over the years, of different shapes, one of them reviewed.
    showroomReady() {
      api.factoryReady(4);
      api.dispatch({ type: 'skipGuide' });
      if (store.get().level < 4) api.setLevel(4);
      api.addCash(300000);
      for (const [body, name, price] of [['sedan', 'Meridian', 14000], ['pickup', 'Ridgeway', 12500], ['coupe', 'Velocette', 19000]]) {
        api.skipWeeks(6);
        const d = newDesign(body);
        api.dispatch({ type: 'launchModel', design: { ...d, name }, price });
      }
      api.skipWeeks(3);
      closeAllDialogs();
      if (store.get().report) api.dispatch({ type: 'closeReport' });
      return store.get().models.length;
    },
    // A brand with a few trophies won (the test tools give the cash and sales they need).
    trophiesReady() {
      api.factoryReady(4);
      api.dispatch({ type: 'skipGuide' });
      api.addCash(1100000);
      if (store.get().stats.carsSold < 100) api.setStat('carsSold', 120);
      api.skipWeeks(1);
      closeAllDialogs();
      return Object.keys(store.get().trophies.earned);
    },
    // Awards night: a Level 4 brand at a year end with an award-winning car (wins: how many categories to win, 0 to 4).
    awardsReady(wins = 2, withReport = false) {
      api.factoryReady(4);
      api.dispatch({ type: 'skipGuide' });
      if (store.get().level < 4) api.setLevel(4);
      const s = store.get();
      const ids = ['car_of_year', 'greenest', 'safest', 'best_value'];
      const rivals = { car_of_year: 'ashcombe', greenest: 'verdale', safest: 'oldfield', best_value: 'brennick' };
      const year = Math.floor(s.week / 48) + 1;
      const night = { year, seen: false, results: ids.map((id, i) => (i < wins ? { id, winner: 'player', model: s.models[0].id } : { id, winner: rivals[id], model: null })) };
      const report = withReport ? { year, sold: 120, income: 1200000, costs: 900000, profit: 300000, best: null } : s.report;
      store.replace({ ...s, report, level4: { ...s.level4, night } });
      closeAllDialogs();
      return night;
    },
    // Opens a random event now (test tools only).
    openEvent(id = 'paper') { store.dispatch({ type: 'debugOpenEvent', id }); return !!store.get().events.open; },
    marketTab(id) { api.goto('market'); return game.getMarket().debug.setTab(id); },
    moneyTab(id) { api.goto('money'); return game.getMoney().debug.setTab(id); },
    // Special orders. stage: 'offer' (one order a car on sale fits, and one it may not), 'active' (the fitting one just taken).
    ordersReady(stage = 'offer') {
      api.factoryReady(4);
      api.dispatch({ type: 'skipGuide' });
      let o = store.get().orders;
      for (const x of o.offers) api.dispatch({ type: 'declineOrder', id: x.id });
      const model = store.get().factory.lines[0].modelId;
      api.dispatch({ type: 'debugOrderOffer', fit: model });
      api.dispatch({ type: 'debugOrderOffer' });
      o = store.get().orders;
      if (stage === 'active' && !o.active) {
        api.dispatch({ type: 'acceptOrder', id: o.offers[0].id, model });
      }
      closeAllDialogs();
      if (store.get().report) api.dispatch({ type: 'closeReport' });
      return store.get().orders;
    },
    // Company buildings: a Level 4 brand with money and a few buildings up.
    buildingsReady() {
      api.factoryReady(4);
      api.dispatch({ type: 'skipGuide' });
      if (store.get().level < 4) api.setLevel(4);
      api.addCash(4000000);
      for (const id of ['design_studio', 'design_studio', 'showroom', 'headquarters']) api.dispatch({ type: 'buyBuilding', building: id });
      closeAllDialogs();
      return store.get().buildings;
    },
    researchTab(id) { api.goto('research'); return game.getResearch().debug.setTab(id); },
    adMaker: (channel = 'radio') => { api.goto('marketing'); return !!game.getMarketing().debug.adMaker(channel); },
    showOverdraftForShot: () => game.showOverdraft(),
    // Jumps to a brand in trouble. stage: 'overdraft' (just overdrawn), 'due' (the overdraft has run out), 'investor' (one investor on board).
    brokeReady(stage = 'due') {
      api.factoryReady(6);
      const s0 = store.get();
      for (let i = 0; i < 3; i += 1) { const id = s0.factory.lines[0].id; api.dispatch({ type: 'changeStation', line: id, station: i, what: 'upgrade' }); }
      // Deep enough in debt that a few sales cannot rescue it.
      api.addCash(-store.get().cash - (stage === 'overdraft' ? 3000 : 60000));
      for (let i = 0; i < 40; i += 1) {
        if (stage === 'overdraft' ? store.get().money.overdraft : store.get().money.rescueDue) break;
        api.skipWeeks(1);
      }
      closeAllDialogs();
      if (store.get().report) api.dispatch({ type: 'closeReport' });
      if (stage === 'investor') { api.dispatch({ type: 'takeRescue', id: 'investor' }); api.addCash(40000); api.skipWeeks(4); closeAllDialogs(); if (store.get().report) api.dispatch({ type: 'closeReport' }); }
      return store.get().money;
    },
    trackTab(id) { api.goto('track'); return getTrack().debug.setTab(id); },
    factoryTab(id) { api.goto('factory'); return getFactory().debug.setTab(id); },
    workshopTab(id) { api.goto('engines'); return getWorkshop().debug.setTab(id); },
    openPricing: (target) => openPricing(target),
    dispatch: (action) => { store.dispatch(action); return true; },
    designerTab(id) { api.goto('design'); return getDesigner().debug.setTab(id); },
    studioTab(id) { api.goto('brand'); getStudio().selectTab(id); return id; },
    setLevel(level) { store.dispatch({ type: 'debugSetLevel', level: Number(level) }); return store.get().level; },
    setSpeed(speed) { store.dispatch({ type: 'setSpeed', speed: Number(speed) }); return store.get().speed; },
    pause(on = true) { store.dispatch({ type: 'setPaused', paused: !!on }); return store.get().paused; },
    goto(id) { closeAllDialogs(); game.skipHome(); screens.show(id); return screens.current(); },
    skipHome: () => game.skipHome(),
    showHome: () => game.showHome(),
    showIntro: () => game.showIntro(),
    openHelp: (id) => game.openHelp(id || 'hub'),
    screens: () => screens.ids(),
    setSetting(key, value) { changeSetting(key, value, true); return api.settings(); },
    exportSave: () => save.exportText(),
    importSave(text) { const data = save.parseImport(text); if (!data) return false; loadSave(data); return true; },
    newGame(seed) { newGame(seed); return store.get().brand.name; },
    saveNow: () => save.saveGame('debug'),
    adBreak: (placement = 'year_end') => platform.adBreak(placement),
    playSound(name) { play(name); return audioState(); },
    setMusic(name) { setMusic(name); return audioState(); },
    openSettings: () => game.openSettings(),
    openDebug: () => openPanel(),
    closeDialogs: () => closeAllDialogs(),
    clearToasts: () => clearToasts(),
    valid: () => validateState(store.get()),
    layout: () => ({ ...getLayout() }),
    metrics: () => ({
      timeToPlayableMs: bootInfo.timeToPlayableMs,
      initialDownloadBytes: bootInfo.initialDownloadBytes,
      initialRequests: bootInfo.initialRequests,
      frame: frameStats(),
      storage: platform.getCounters(),
      rewardedSupported: platform.isRewardedSupported(),
      saves: save.getSaveLog(),
      saveBytes: save.exportText().length,
      saveBudgetBytes: B.saveBudgetBytes,
      audio: audioState(),
      pauseReasons: pauseReasons(),
      dialogsOpen: dialogCount(),
      platform: { id: platform.getPlatformId(), device: platform.getDeviceType(), language: platform.getLanguage(), bridge: platform.isOnline() },
      layout: getLayout(),
    }),
  };
  window.BNM = api;

  function openPanel() {
    const info = h('pre.debug-info');
    const refresh = () => { info.textContent = JSON.stringify(api.metrics(), null, 1); };
    const area = h('textarea.debug-text', { rows: 6, spellcheck: 'false', 'aria-label': 'Save text' });
    const row = (...kids) => h('div.row', null, kids);
    const cheats = () => h('div.form', null,
      row(button({ label: '+ $10,000', onClick: () => api.addCash(10000) }), button({ label: '- $10,000', onClick: () => api.addCash(-10000) })),
      row(button({ label: 'Skip 4 weeks', onClick: () => api.skipWeeks(4) }), button({ label: 'Skip 48 weeks', onClick: () => api.skipWeeks(48) })),
      row(button({ label: 'Level down', onClick: () => api.setLevel(store.get().level - 1) }), button({ label: 'Level up', onClick: () => api.setLevel(store.get().level + 1) })),
      row(button({ label: 'Pretend the first car sold', onClick: () => api.setStat('carsSold', Math.max(1, store.get().stats.carsSold)) })),
      row(button({ label: 'Request an ad break', onClick: async () => { d.close(); toast(`Ad shown: ${await api.adBreak()}`); } })));
    const jump = () => h('div.form', null,
      h('div.row', null, [...SCREENS.map((s) => ({ id: s.id, label: STRINGS.screens[s.id].name })), { id: 'kit', label: STRINGS.kit.title }, { id: 'logos', label: STRINGS.logos.title }, { id: 'cars', label: STRINGS.designer.cars.title }, { id: 'engines', label: STRINGS.workshop.title }]
        .map((s) => button({ label: s.label, onClick: () => { d.close(); screens.show(s.id); } }))));
    const saves = () => h('div.form', null,
      area,
      row(button({ label: 'Export', onClick: () => { area.value = api.exportSave(); area.select(); } }),
        button({ label: 'Import', variant: 'primary', onClick: () => { toast(api.importSave(area.value) ? 'Save imported.' : 'That text is not a save.', api.valid().length ? 'warn' : 'good'); } }),
        button({ label: 'Save now', onClick: async () => { await api.saveNow(); toast('Saved.'); } })));
    const numbers = () => { refresh(); return h('div.form', null, h('div.scroll.debug-scroll', null, info), row(button({ label: 'Refresh', onClick: refresh }))); };
    const d = dialog({
      title: 'Test tools', wide: true,
      body: tabs({ items: [
        { id: 'cheats', label: 'Cheats', render: cheats },
        { id: 'jump', label: 'Screens', render: jump },
        { id: 'save', label: 'Save', render: saves },
        { id: 'info', label: 'Numbers', render: numbers },
      ] }),
    });
    return d;
  }

  return { openPanel };
}
