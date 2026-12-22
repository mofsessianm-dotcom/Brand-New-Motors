// Loads the game after the Bridge is ready, builds the interface and wires everything together.
import { BALANCE as B } from './data/balance.js';
import { STRINGS, GAME_TITLE, t } from './data/strings.js';
import { GOALS } from './data/goals.js';
import { createNewGame } from './sim/state.js';
import { reduce } from './sim/reduce.js';
import { createStore } from './core/store.js';
import { createClock } from './core/clock.js';
import { setPauseReason, onPauseChange } from './core/pause.js';
import * as save from './core/save.js';
import * as audio from './core/audio.js';
import { preloadArt, fontFile } from './core/assets.js';
import * as platform from './platform/platform.js';
import { h } from './ui/dom.js';
import { formatMoney } from './core/format.js';
import { initKit, toast, closeAllDialogs, dialog, coinBurst } from './ui/kit.js';
import { initLayout, onLayout } from './ui/layout.js';
import { applyTheme, applyThemeColours } from './ui/theme.js';
import { createStudio } from './ui/studio.js';
import { openBrandQuickEdit } from './ui/brand-quick.js';
import { buildLogoSheet } from './ui/logo-sheet.js';
import { createDesigner } from './ui/designer.js';
import { buildCarSheet } from './ui/car-sheet.js';
import { brandHexes } from './sim/state.js';
import { createPricing } from './ui/pricing.js';
import { createMoney, createMarketing, createMarket } from './ui/loop-screens.js';
import { createGuide } from './ui/guide.js';
import { tourActive } from './sim/tour.js';
import { musicPlan, currentMoment, onMusicMoment } from './core/music.js';
import { createHome, hasProgress, heroDesign } from './ui/home.js';
import { openIntro } from './ui/intro.js';
import { openHelp as openHelpDialog, hasHelp } from './ui/help.js';
import { portrait } from './ui/portraits.js';
import { nextStep } from './sim/advice.js';
import { createWorkshop } from './ui/workshop.js';
import { createFactory } from './ui/factory.js';
import { createTrack } from './ui/track.js';
import { createSuppliers } from './ui/suppliers.js';
import { createResearch } from './ui/research.js';
import { icon } from './ui/icons.js';
import { button } from './ui/kit.js';
import { openYearReport, openLevelUp, openFirstSale, openReveal, openReview, openOverdraft, openRescue, openEvent, openLegend, openMuseum } from './ui/moments.js';
import { openRace } from './ui/race.js';
import { openAwards } from './ui/ceremony.js';
import { openTrophies } from './ui/trophies.js';
import { openShowroom } from './ui/showroom.js';
import { rebrandCost } from './sim/reduce.js';
import { applyArtFrames } from './ui/art-frames.js';
import { createTopbar } from './ui/topbar.js';
import { createHub, goalText } from './ui/hub.js';
import { createScreens } from './ui/screens.js';
import { openSettings } from './ui/settings-panel.js';
import { buildKitGallery } from './ui/kit-gallery.js';
import { installDebug } from './ui/debug.js';

const freshSeed = () => ((Date.now() % 2147483647) ^ Math.floor(Math.random() * 2147483647)) | 0;

function loadStyles(href) {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.onload = resolve;
    link.onerror = resolve;
    document.head.append(link);
  });
}

async function loadFonts() {
  const jobs = [];
  // Each face covers every weight, so the browser never fakes bold: the display face is one heavy cut,
  // and the body face is a variable font from regular to bold.
  for (const [slot, variable] of [['display', '--font-display'], ['body', '--font-body']]) {
    const file = fontFile(slot);
    if (!file || !window.FontFace) continue;
    const face = new FontFace(`bnm-${slot}`, `url(${file})`, { display: 'swap', weight: '100 900' });
    jobs.push(face.load().then((f) => {
      document.fonts.add(f);
      document.documentElement.style.setProperty(variable, `"bnm-${slot}", var(--font-system)`);
    }).catch(() => {}));
  }
  await Promise.all(jobs);
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

export async function loadGame(report, startedAt) {
  report(5);
  const [saved] = await Promise.all([save.loadAll(), loadStyles('css/game.css')]);
  report(45);
  let artSteps = 0;
  await Promise.all([preloadArt(() => { artSteps += 1; report(Math.min(75, 45 + artSteps)); }), loadFonts()]);
  report(80);

  // ---- State ----
  let settings = saved.settings;
  const store = createStore(reduce, saved.game || createNewGame(freshSeed()));
  // Music follows the screen, the brand's level and any big moment on show (see js/core/music.js).
  // It starts only once the game is playable.
  let musicOn = false;
  let musicScreen = () => 'hub';
  let musicHome = () => false;
  function updateMusic() {
    if (!musicOn) return;
    const moment = currentMoment() || (musicHome() ? 'home' : null);
    audio.setPlaylist(musicPlan({ screen: musicScreen(), level: store.get().level, moment }));
  }
  save.attach(() => store.get(), () => settings);
  if (!saved.game) save.markDirty('game');

  // ---- Page ----
  const app = document.getElementById('app');
  const host = h('main.screen-host');
  const overlay = h('div.overlay');
  const toasts = h('div.toasts', { 'aria-live': 'polite' });
  const touch = platform.isTouchDevice();
  app.dataset.input = touch ? 'touch' : 'mouse';
  document.documentElement.lang = 'en'; // English is the only language so far; the Bridge language is read for later
  document.title = GAME_TITLE;
  initKit(overlay, toasts);

  const applySettings = () => {
    app.dataset.motion = settings.reducedMotion ? 'reduced' : 'full';
    app.dataset.text = settings.textSize;
    audio.setVolumes(settings.sound / 100, settings.music / 100);
    audio.setSilence('player', settings.muted);
  };

  function changeSetting(key, value, commit) {
    if (settings[key] === value && !commit) return;
    settings = { ...settings, [key]: value };
    applySettings();
    if (key === 'textSize') relayout();
    if (key === 'units' && ['kit', 'design'].includes(screens.current())) { const at = screens.current(); screens.show('hub'); screens.show(at); }
    topbar.render();
    if (commit) save.saveSettings();
  }

  const openHelp = (id) => openHelpDialog(id, { face: portrait('mechanic', 'neutral', { colours: brandHexes(store.get()), logo: store.get().brand.logo }) });

  const TOUR_HELP = ['factory', 'track'];
  // A screen's help opens by itself the first time it is visited, once the guided first build is over
  // (the intro covers the garage). Automated test browsers skip it unless a check asks for it.
  function helpOnFirstVisit(id) {
    if (id === 'hub' || !hasHelp(id) || settings.autoHelp === false || (settings.helpSeen || []).includes(id)) return;
    if (store.get().guide !== 'done' || (navigator.webdriver && !window.BNM_AUTO_HELP)) return;
    changeSetting('helpSeen', [...(settings.helpSeen || []), id], true);
    // The Level 2 tour explains the factory and the Test Track by doing, so their help waits for the ? button.
    if (tourActive(store.get()) && TOUR_HELP.includes(id)) return;
    setTimeout(() => { if (screens.current() === id) openHelp(id); }, 250);
  }

  // A new brand. Players get the intro; the test tools skip it.
  function startNewGame(seed, { intro = true } = {}) {
    closeAllDialogs();
    store.replace(createNewGame(seed == null ? freshSeed() : seed));
    save.replaceSnapshot(null);
    home.hide();
    screens.show('hub');
    save.saveGame('new_game');
    if (intro) showIntro(); else toast(STRINGS.settings.newGameDone, 'good');
  }
  const showIntro = (onDone) => openIntro({ colours: brandHexes(store.get()), logo: store.get().brand.logo, design: heroDesign(store.get()), onDone });

  function loadSave(data) {
    closeAllDialogs();
    settings = data.settings;
    applySettings();
    relayout();
    store.replace(data.game);
    save.replaceSnapshot(data.snapshot);
    save.markDirty('settings');
    save.saveGame('import');
  }

  const showSettings = () => openSettings({
    getSettings: () => settings, changeSetting, getBrandName: () => store.get().brand.name, onNewGame: () => startNewGame(), onHowTo: () => showIntro(),
    desktopApp: platform.getDesktopApp(),
  });
  // The home screen: Continue picks up where the player left off (paused); a new brand starts with the intro.
  const home = createHome({
    store,
    onContinue: () => { home.hide(); screens.show('hub'); showPending(400); },
    onNewGame: () => {
      if (!hasProgress(store.get())) { home.hide(); screens.show('hub'); showIntro(); return; }
      const H = STRINGS.home;
      const c = dialog({ title: H.newGameTitle, body: h('p.dialog-text', { text: t('home.newGameText', { brand: store.get().brand.name }) }), actions: [
        button({ label: H.keep, onClick: () => c.close() }),
        button({ label: H.newGameYes, variant: 'primary', className: 'btn-danger', onClick: () => { c.close(); startNewGame(); } }),
      ] });
    },
    onHowTo: () => showIntro(),
    onSettings: () => showSettings(),
    onQuit: platform.getDesktopApp() && (() => platform.getDesktopApp().quit()),
  });

  // Test tools: ?debug=1, or #debug where the address cannot carry a query (the claude.ai preview).
  // The claude.ai test build (made by tools/pack-artifact.mjs) also switches them on.
  const debugOn = new URLSearchParams(location.search).get('debug') === '1' || location.hash === '#debug' || window.BNM_TEST_TOOLS === true;
  const bootInfo = { timeToPlayableMs: null, initialDownloadBytes: null, initialRequests: null };
  let debugTools = null;

  const topbar = createTopbar({
    store,
    getSettings: () => settings,
    showKeys: !touch,
    onHome: () => screens.show('hub'),
    onSettings: showSettings,
    onMute: () => { changeSetting('muted', !settings.muted, true); if (!settings.muted) audio.play('ui_toggle'); },
    onDebug: debugOn ? () => debugTools.openPanel() : null,
    onHelp: () => openHelp(hasHelp(screens.current()) ? screens.current() : 'hub'),
  });
  let studio = null;
  let designer = null;
  let pricing = null;
  let workshop = null;
  let factory = null;
  let track = null;
  let priceTarget = null;
  const openPricing = (target) => { priceTarget = target; if (screens.current() === 'price') screens.show('hub', true); screens.show('price'); };
  const hub = createHub({
    onOpenOrders: () => openMarketTab('orders'),
    onOpenTrophies: () => openTrophies(store.get()),
    onOpenShowroom: (id) => openShowroom(store.get(), { modelId: Number.isInteger(id) ? id : null, onDesign: () => screens.show('design') }),
    store,
    onOpen: (id) => screens.show(id),
    onOpenModel: (id) => openPricing({ modelId: id }),
    onPlay: () => store.dispatch({ type: 'setPaused', paused: false }),
    // The sign's edit button: a quick rename or reroll while changes are free, the full studio once they cost.
    onEditBrand: () => {
      if (rebrandCost(store.get()) > 0) screens.show('brand');
      else openBrandQuickEdit({ store, newSeed: freshSeed, onStudio: () => screens.show('brand') });
    },
  });
  const screens = createScreens({
    host, hub,
    onChange: (id) => { topbar.setHomeVisible(id !== 'hub'); app.dataset.screen = id; if (guide) guide.render(); helpOnFirstVisit(id); updateMusic(); },
  });
  screens.register('kit', () => buildKitGallery(() => settings));
  screens.register('logos', () => buildLogoSheet(() => store.get().brand.name));
  screens.register('price', () => {
    if (!priceTarget) return h('div.screen');
    pricing = createPricing({ store, target: priceTarget, onDone: () => screens.show('hub'), onPrototype: () => screens.show('track') });
    return pricing;
  });
  screens.register('engines', () => {
    workshop = createWorkshop({ store, getSettings: () => settings, newSeed: freshSeed });
    const leave = workshop.leave;
    workshop.leave = () => { const ok = leave(); workshop = null; return ok; };
    return workshop;
  });
  // Parts: the supplier desk, and the way in to the Engine Workshop.
  screens.register('parts', () => createSuppliers({ store, onWorkshop: () => {
    if (store.get().level < B.engine.unlockLevel) { toast(t('workshop.lockedNote', { level: B.engine.unlockLevel }), 'warn'); return; }
    screens.show('engines');
  } }));
  let research = null;
  screens.register('research', () => { research = createResearch({ store }); return research; });
  screens.register('factory', () => {
    factory = createFactory({ store, getSettings: () => settings, onOpenModel: (id) => openPricing({ modelId: id }) });
    const leave = factory.leave;
    factory.leave = () => { const ok = leave(); factory = null; return ok; };
    return factory;
  });
  screens.register('track', () => {
    track = createTrack({ store, getSettings: () => settings, onDesign: () => screens.show('design') });
    const leave = track.leave;
    track.leave = () => { const ok = leave(); track = null; return ok; };
    return track;
  });
  let money = null;
  screens.register('money', () => { money = createMoney({ store, onRescue: () => showRescue() }); return money; });
  let marketing = null;
  screens.register('marketing', () => { marketing = createMarketing({ store, onWatchRace: (i) => openRace(store.get(), i) }); return marketing; });
  let market = null;
  // The Market screen can be opened straight at a tab (the hub's order card opens the Orders tab).
  let marketTab = null;
  const openMarketTab = (id) => { marketTab = id; if (screens.current() === 'market') screens.show('hub', true); screens.show('market'); };
  screens.register('market', () => { market = createMarket({ store, initialTab: marketTab, onDesign: () => screens.show('design') }); marketTab = null; return market; });
  screens.register('cars', () => buildCarSheet(() => ({ colours: brandHexes(store.get()), logo: store.get().brand.logo })));
  screens.register('design', () => {
    designer = createDesigner({ store, getSettings: () => settings, newSeed: freshSeed, onWorkshop: () => screens.show('engines'), onSell: (design) => {
      const same = store.get().models.find((m) => JSON.stringify({ ...m.design, name: '' }) === JSON.stringify({ ...design, name: '' }));
      openPricing(same ? { modelId: same.id } : { design });
    } });
    const leave = designer.leave;
    designer.leave = () => { const ok = leave(); designer = null; return ok; };
    return designer;
  });
  screens.register('brand', () => {
    studio = createStudio({
      store,
      newSeed: freshSeed,
      // While the studio is open the interface wears the draft colours; leaving puts the saved ones back.
      previewColours: (hexes) => { if (hexes) applyThemeColours(app, hexes); else retheme(); },
      onLeft: () => { studio = null; },
      onMuseum: () => showMuseum(),
    });
    return studio;
  });

  const guide = createGuide({ store, getScreen: () => screens.current(), root: app, onOpen: (id) => screens.show(id), onPlay: () => store.dispatch({ type: 'setPaused', paused: false }) });
  app.append(topbar.el, guide.el, host, home.el, overlay, toasts);
  const relayout = initLayout(app, () => settings);
  new ResizeObserver(() => app.style.setProperty('--topbar-h', `${topbar.el.offsetHeight}px`)).observe(topbar.el);
  onLayout(() => { topbar.render(); hub.render(); guide.render(); });

  const retheme = () => { applyTheme(app, store.get()); applyArtFrames(app, store.get()); };
  retheme();
  applySettings();

  debugTools = installDebug({
    store, screens, getSettings: () => settings, changeSetting, loadSave, newGame: (seed) => startNewGame(seed, { intro: false }), openSettings: showSettings, bootInfo,
    skipHome: () => { if (home.isOpen()) { home.hide(); showPending(400); } }, showHome: () => home.show(), showIntro: () => showIntro(), openHelp: (id) => openHelp(id),
    getStudio: () => studio,
    getDesigner: () => designer,
    getPricing: () => pricing,
    getWorkshop: () => workshop,
    getFactory: () => factory,
    getTrack: () => track,
    showRescue: () => showRescue(),
    getMarketing: () => marketing,
    getResearch: () => research,
    getMarket: () => market,
    getMoney: () => money,
    showLegend: () => showLegend(),
    showMuseum: () => showMuseum(),
    showFirstSale: () => { const s = store.get(); openFirstSale(s.models[0] || null, brandHexes(s), s.brand.logo); },
    showLevelUp: (level) => openLevelUp(Number(level) || 2, null, store.get()),
    watchRace: (i) => openRace(store.get(), i),
    showAwards: () => showAwards(null),
    driveOut: () => hub.driveOut(store.get().models[0]),
    openTrophies: () => openTrophies(store.get()),
    openShowroom: (id = null) => openShowroom(store.get(), { modelId: id, onDesign: () => screens.show('design') }),
    showOverdraft: () => showOverdraft(),
    openPricing,
  });

  // ---- What happens when the state changes ----
  store.subscribe((s, prev, action) => {
    save.markDirty('game');
    if (action.type === 'replace' || s.brand !== prev.brand) retheme();
    if (action.type === 'replace') clock.reset();
    if (action.type === 'setSpeed' || action.type === 'setPaused') audio.play('ui_speed');

    let worthSaving = null;
    if (action.type === 'setBrand' || action.type === 'setFocus') worthSaving = 'brand';
    if (action.type !== 'replace') {
      for (const id of Object.keys(s.goalsDone)) {
        if (!(id in prev.goalsDone)) {
          const goal = GOALS.find((g) => g.id === id);
          toast(t('goalDoneToast', { goal: goal ? goalText(goal) : id }), 'good');
          audio.play('goal_done');
          worthSaving = 'goal';
        }
      }
      if (s.level > prev.level) {
        toast(t('levelUpToast', { level: s.level, name: STRINGS.levelNames[s.level] }), 'good');
        audio.play('celebrate_big');
        worthSaving = 'level_up';
        const reached = s.level;
        // The celebration, then an ad break once it is closed.
        // Level 5 is the win: the Legend ceremony instead of the usual celebration.
        if (action.type !== 'debugSetLevel') {
          celebrating = true;
          setTimeout(() => (reached >= B.maxLevel ? showLegend(celebrated) : openLevelUp(reached, celebrated, store.get())), 50);
        }
      } else if (s.level !== prev.level) worthSaving = 'level';
      if (s.history.length > prev.history.length) {
        save.takeSnapshot();
        audio.play('year_end');
        worthSaving = 'year_end';
      } else if (s.news.length && (!prev.news.length || s.news[0].id !== prev.news[0].id) && !worthSaving) {
        audio.play('event_alert');
      }
    }
    // New trophies: one message, with a button to the cabinet.
    const wonBefore = prev.trophies ? Object.keys(prev.trophies.earned) : [];
    const wonNow = s.trophies ? Object.keys(s.trophies.earned).filter((id) => !wonBefore.includes(id)) : [];
    if (action.type !== 'replace' && wonNow.length) {
      audio.play('celebrate_small');
      worthSaving = worthSaving || 'trophy';
      toast(wonNow.length > 1 ? t('trophies.toastMany', { count: wonNow.length }) : t('trophies.toast', { name: STRINGS.trophies.names[wonNow[0]] }), 'good', { label: STRINGS.trophies.see, onClick: () => openTrophies(store.get()) });
    }
    // A championship race has just been run: offer to watch it, without stopping the game.
    const racesNow = s.level4.season ? s.level4.season.races.length : 0;
    const racesBefore = prev.level4.season && s.level4.season && prev.level4.season.year === s.level4.season.year ? prev.level4.season.races.length : 0;
    if (action.type === 'tick' && racesNow > racesBefore) {
      const index = racesNow - 1;
      const r = s.level4.season.races[index];
      const text = r.pos === 1 ? t('race.toastWin', { race: r.n + 1 }) : r.pos ? t('race.toastPlaced', { race: r.n + 1, posName: STRINGS.ordinals[r.pos] }) : t('race.toastDnf', { race: r.n + 1 });
      toast(text, r.pos === 1 ? 'good' : r.pos ? 'info' : 'warn', { label: STRINGS.race.watch, onClick: () => openRace(store.get(), index) });
    }
    if (action.type !== 'replace' && prev.stats.carsSold === 0 && s.stats.carsSold > 0) {
      audio.play('celebrate_small'); audio.play('confetti_pop');
      worthSaving = 'first_sale';
      setTimeout(() => openFirstSale(s.models.find((m) => m.sold > 0), brandHexes(s), s.brand.logo), 50);
    } else if (action.type === 'tick' && s.stats.carsSold > prev.stats.carsSold) {
      audio.play('cash_in');
      // On the hub, the car that sold most this week drives out of the garage.
      if (screens.current() === 'hub') {
        const gain = (m) => m.sold - ((prev.models.find((x) => x.id === m.id) || { sold: 0 }).sold);
        const sold = s.models.filter((m) => gain(m) > 0).sort((a, b) => gain(b) - gain(a))[0];
        if (sold) hub.driveOut(sold);
      }
      const week = s.ledger.weeks[s.ledger.weeks.length - 1];
      if (week && week.income > 0) {
        topbar.popCash(`+${formatMoney(week.income)}`);
        // On the hub, coins fly from the car on the lift up to the cash.
        if (screens.current() === 'hub') coinBurst(document.querySelector('.hub-lift-car:not([hidden])') || document.querySelector('.hub-scene'), document.querySelector('.tb-cash'), Math.min(8, 3 + Math.round(Math.log10(1 + week.income))));
      }
    }
    if (['launchModel', 'setPrice', 'setOnSale', 'buyUpgrade', 'buyFlyers', 'saveDesign', 'deleteDesign', 'closeReport', 'skipGuide', 'skipTour', 'saveEngine', 'renameEngine', 'deleteEngine',
      'buyLine', 'setLineModel', 'changeStation', 'trainLine', 'setAutoReorder',
      'buildPrototype', 'runTests', 'fixFault', 'scrapPrototype', 'launchPrototype', 'closeReview',
      'takeRescue', 'buyBackShare', 'takeGrant', 'signContract', 'cancelContract', 'startResearch', 'cancelResearch', 'launchAd', 'changeTeam', 'hireStar', 'letStarGo', 'openDealer', 'closeDealer', 'chooseEvent', 'takeLoan', 'repayLoan', 'buyAhead', 'toolUp', 'enterTeam', 'leaveTeam', 'bookShow'].includes(action.type)) worthSaving = worthSaving || action.type;
    if (s.report && (!prev.report || action.type === 'replace')) setTimeout(showReport, 60);
    if (s.pendingReview !== null && (prev.pendingReview === null || action.type === 'replace')) setTimeout(showLaunch, 80);
    // Going broke: the overdraft is explained once when it opens, and the rescue deals when it runs out.
    if (action.type !== 'replace' && s.money.overdraft && !prev.money.overdraft) {
      audio.play('overdraft_warning');
      worthSaving = worthSaving || 'overdraft';
      if (s.money.explain) setTimeout(showOverdraft, 70);
      else toast(t('overdraft.again', { weeks: B.money.overdraftWeeks }), 'warn');
    }
    if (s.money.rescueDue && (!prev.money.rescueDue || action.type === 'replace')) { worthSaving = worthSaving || 'rescue_due'; setTimeout(showRescue, 90); }
    if (s.events.open && (!prev.events.open || action.type === 'replace')) setTimeout(showEvent, 100);
    if (action.type === 'chooseEvent') { const last = s.news[0]; if (last && last.key === 'event_done') toast(STRINGS.events[last.params.event].done[last.params.option], 'info'); if (last && (last.key === 'recall_done' || last.key === 'recall_ignored')) toast(STRINGS.events.recall.done[last.key === 'recall_done' ? 'recall' : 'quiet'], 'info'); }
    // Pressing play while a rescue is waiting brings the choice back up.
    if (s.money.rescueDue && s.cash < 0 && (action.type === 'setSpeed' || (action.type === 'setPaused' && !s.paused))) setTimeout(showRescue, 30);
    if (worthSaving) save.saveGame(worthSaving);
    topbar.render();
    if (screens.current() === 'hub') hub.render();
    // During the Level 2 tour the bar follows the factory and the prototype closely, so it redraws on every change.
    if (s.level !== prev.level) updateMusic();
    if (s.guide !== prev.guide || s.tour !== prev.tour || tourActive(s) || action.type === 'replace' || s.paused !== prev.paused || nextStep(s).key !== nextStep(prev).key) guide.render();
  });

  // What was left waiting when the game was last closed: shown once the player continues.
  function showPending(delay) {
    if (store.get().report) setTimeout(showReport, delay);
    else if (store.get().pendingReview !== null) setTimeout(showLaunch, delay);
    else if (store.get().money.rescueDue) setTimeout(showRescue, delay);
    else if (store.get().events.open) setTimeout(showEvent, delay);
    else if (store.get().level4.night && !store.get().level4.night.seen) setTimeout(() => showAwards(null), delay);
  }

  // The year-end report pauses the game. An ad break follows it, except in the first game year.
  let reportOpen = false;
  // Awards night (from Level 4) comes first: the ceremony, then the year-end report.
  let awardsOpen = false;
  function showAwards(then) {
    const n = store.get().level4.night;
    if (!n || n.seen || awardsOpen) return false;
    awardsOpen = true;
    audio.play('awards_fanfare');
    openAwards(store.get(), { onClose: () => { awardsOpen = false; store.dispatch({ type: 'closeAwards' }); if (then) setTimeout(then, 60); } });
    return true;
  }
  // A level-up in the week the year ends is celebrated first. The report follows, and brings its own ad break.
  let celebrating = false;
  function celebrated() {
    celebrating = false;
    if (store.get().report) setTimeout(showReport, 60);
    else platform.adBreak('level_up');
  }
  function showReport() {
    const r = store.get().report;
    if (!r || reportOpen || awardsOpen || celebrating) return;
    if (showAwards(showReport)) return;
    reportOpen = true;
    let rewardedShown = !!r.grant;
    openYearReport(store.get(), () => {
      reportOpen = false;
      store.dispatch({ type: 'closeReport' });
      // No interstitial straight after a rewarded ad, whether it was watched or closed early.
      if (r.year > 1 && store.get().guide === 'done' && !rewardedShown) platform.adBreak('year_end');
    }, {
      supported: platform.isRewardedSupported(),
      watch: async () => {
        const before = platform.getCounters().adsOpened;
        const earned = await platform.rewardedAd('investor_grant');
        if (platform.getCounters().adsOpened > before) rewardedShown = true;
        if (!earned) return false; // closed early or failed: nothing is paid
        store.dispatch({ type: 'takeGrant' });
        return true;
      },
    });
  }

  // Launch day: the cover comes off, then the magazine's road test. An ad break follows the review.
  let launchOpen = false;
  function showLaunch() {
    const s = store.get();
    const model = s.models.find((m) => m.id === s.pendingReview);
    if (!model || launchOpen) return;
    launchOpen = true;
    const done = () => {
      launchOpen = false;
      store.dispatch({ type: 'closeReview' });
      if (store.get().guide === 'done') platform.adBreak('launch_review');
    };
    openReveal(s, model, { reducedMotion: settings.reducedMotion, onSkip: done, onRead: () => openReview(store.get(), model, done) });
  }

  // The Legend ceremony, and the museum it leads to.
  function showMuseum() { openMuseum(store.get(), { onReplay: () => showLegend() }); }
  function showLegend(onClose = () => platform.adBreak('level_up')) { openLegend(store.get(), { onMuseum: showMuseum, onClose }); }

  // A random event, one at a time.
  let eventOpen = false;
  function showEvent() {
    if (eventOpen || !store.get().events.open) return;
    eventOpen = true;
    openEvent(store.get(), (option) => { eventOpen = false; store.dispatch({ type: 'chooseEvent', option }); });
  }

  // The overdraft explained, never more than one at a time.
  let overdraftOpen = false;
  function showOverdraft() {
    if (overdraftOpen || !store.get().money.overdraft) return;
    overdraftOpen = true;
    openOverdraft(store.get(), () => { overdraftOpen = false; });
  }

  // The rescue deals. Time cannot move on until one is taken, but the choice can be put off.
  let rescueOpen = false;
  function showRescue() {
    const s = store.get();
    if (!s.money.rescueDue || s.cash >= 0 || rescueOpen) return;
    rescueOpen = true;
    openRescue(s, {
      hasSnapshot: !!save.getSnapshot(),
      onClose: () => { rescueOpen = false; },
      onChoose: (id) => {
        rescueOpen = false;
        if (id === 'snapshot') {
          const old = save.getSnapshot();
          if (!old) return;
          closeAllDialogs();
          store.replace(old);
          screens.show('hub');
          save.saveGame('rescue_snapshot');
        } else {
          store.dispatch({ type: 'takeRescue', id });
          if (id === 'garage') screens.show('hub');
        }
        audio.play('cash_big');
        toast(STRINGS.rescue.done[id], 'good');
      },
    });
  }

  // ---- Reasons to stop time and sound ----
  const syncPlatform = () => {
    setPauseReason('platform', platform.isPlatformPaused());
    setPauseReason('ad', platform.isAdOpen());
    audio.setSilence('pause', platform.isPlatformPaused());
    audio.setSilence('ad', platform.isAdOpen());
    audio.setSilence('platform', !platform.isAudioEnabled());
  };
  platform.on('pause', syncPlatform);
  platform.on('ad', syncPlatform);
  platform.on('audio', syncPlatform);
  syncPlatform();

  const syncVisibility = () => {
    const hidden = document.visibilityState === 'hidden';
    setPauseReason('hidden', hidden);
    audio.setSilence('hidden', hidden);
    if (hidden) save.flush('hidden');
  };
  document.addEventListener('visibilitychange', syncVisibility);
  window.addEventListener('pagehide', () => save.flush('pagehide'));
  syncVisibility();

  // ---- Input rules ----
  const editable = (target) => target && target.closest && target.closest('input, textarea');
  document.addEventListener('contextmenu', (e) => { if (!editable(e.target)) e.preventDefault(); });
  document.addEventListener('selectstart', (e) => { if (!editable(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => e.preventDefault());
  if (!touch) {
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || editable(e.target)) return;
      const onControl = e.target && e.target.closest && e.target.closest('button, [role="tab"], [role="switch"]');
      if (e.code === 'KeyP' || (e.code === 'Space' && !onControl)) {
        e.preventDefault();
        store.dispatch({ type: 'setPaused', paused: !store.get().paused });
      } else if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        store.dispatch({ type: 'setSpeed', speed: B.speeds[Number(e.code.slice(5)) - 1] });
      } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !onControl) {
        e.preventDefault(); // keep the page around the game from scrolling
      }
    });
  }

  // ---- Go ----
  audio.initAudio();
  audio.preload(audio.slotsUpToPhase(1, ['sfx'])); // small files; not waited for
  const clock = createClock(store, (fraction, running) => topbar.setWeekProgress(fraction, running));
  onPauseChange(() => topbar.render());
  musicScreen = () => screens.current();
  musicHome = () => home.isOpen();
  onPauseChange(updateMusic);
  onMusicMoment(updateMusic);
  // Every start opens on the home screen, with the game paused until the player chooses to go on.
  if (saved.game && !store.get().paused) store.dispatch({ type: 'setPaused', paused: true });
  screens.show('hub');
  topbar.render();
  guide.render();
  home.show();
  report(95);
  await nextFrame();
  await nextFrame();
  report(100);

  bootInfo.timeToPlayableMs = Math.round(performance.now() - startedAt);
  const entries = performance.getEntriesByType('resource');
  bootInfo.initialRequests = entries.length + 1;
  bootInfo.initialDownloadBytes = entries.reduce((n, e) => n + (e.encodedBodySize || 0), 0)
    + ((performance.getEntriesByType('navigation')[0] || {}).encodedBodySize || 0);

  // Music is fetched only after the game is playable.
  return () => { musicOn = true; updateMusic(); };
}
