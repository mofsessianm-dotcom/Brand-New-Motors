// Takes screenshots of the game at every size in the test matrix and checks each one for
// page scrolling, elements off screen, small text, small touch targets, overlapping controls
// and cut-off text. Needs the game served locally (npm start) and Playwright installed.
//   node tools/screenshots.mjs [outDir] [baseUrl]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const outDir = resolve(process.argv[2] || 'screenshots');
const base = process.argv[3] || 'http://localhost:8080/';
const PHONE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const TABLET_UA = 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

export const MATRIX = [
  ['phone-portrait', 360, 640, 'phone'], ['phone-portrait', 390, 844, 'phone'], ['phone-portrait', 430, 932, 'phone'],
  ['phone-landscape', 844, 390, 'phone'], ['phone-landscape', 915, 412, 'phone'],
  ['tablet', 768, 1024, 'tablet'], ['tablet', 1024, 768, 'tablet'],
  ['square', 640, 640, 'desktop'],
  ['desktop-iframe', 800, 450, 'desktop'], ['desktop-iframe', 1280, 720, 'desktop'],
  ['desktop-full', 1366, 768, 'desktop'], ['desktop-full', 1920, 1080, 'desktop'], ['desktop-full', 2560, 1440, 'desktop'],
  ['extreme-tall', 360, 840, 'phone'], ['extreme-wide', 840, 360, 'phone'],
];

// What to show for each shot. Each runs in the page through the debug hooks.
// The Level 2 tour at one step, on one screen, in a brand of its own.
const tourView = (step, screen, then = '') => `() => { BNM.goto('hub'); BNM.newGame(150); BNM.tourReady('${step}'); setTimeout(() => { BNM.closeDialogs(); BNM.clearToasts(); BNM.goto('${screen}'); ${then} }, 150); }`;

const VIEWS = {
  hub: () => { BNM.goto('hub'); },
  home: () => { BNM.goto('hub'); BNM.showHome(); },
  'home-continue': () => { BNM.goto('hub'); BNM.dispatch({ type: 'skipGuide' }); BNM.factoryReady(4); BNM.goto('hub'); BNM.showHome(); setTimeout(() => BNM.closeDialogs(), 150); },
  intro: () => { BNM.goto('hub'); BNM.showIntro(); },
  help: () => { BNM.goto('factory'); BNM.openHelp('factory'); },
  'help-hub': () => { BNM.goto('hub'); BNM.openHelp('hub'); },
  'first-sale': () => { BNM.factoryReady(4); BNM.goto('hub'); BNM.closeDialogs(); BNM.showFirstSale(); },
  'hub-advice': () => { BNM.factoryReady(9); BNM.dispatch({ type: 'skipGuide' }); BNM.goto('hub'); BNM.closeDialogs(); },
  design: () => { BNM.goto('design'); },
  settings: () => { BNM.goto('hub'); BNM.openSettings(); },
  kit: () => { BNM.goto('kit'); },
  debug: () => { BNM.goto('hub'); BNM.openDebug(); },
  'studio-logo': () => { BNM.studioTab('logo'); },
  'studio-name': () => { BNM.studioTab('name'); },
  'studio-colours': () => { BNM.studioTab('colours'); },
  'studio-focus': () => { BNM.dispatch({ type: 'skipGuide' }); BNM.state().stats.carsSold || BNM.setStat('carsSold', 1); BNM.studioTab('focus'); setTimeout(() => BNM.closeDialogs(), 120); },
  'studio-card': () => { BNM.studioTab('card'); },
  picker: () => { BNM.studioTab('logo'); document.querySelector('.studio-controls .btn-wide').click(); },
  'quick-edit': () => { BNM.goto('hub'); document.querySelector('.sign-edit').click(); },
  logos: () => { BNM.goto('logos'); },
  'designer-body': () => { BNM.setLevel(2); BNM.designerTab('body'); },
  'designer-parts': () => { BNM.designerTab('parts'); },
  'designer-styling': () => { BNM.designerTab('styling'); },
  'designer-ratings': () => { BNM.designerTab('ratings'); },
  'part-picker': () => { BNM.designerTab('parts'); document.querySelectorAll('.slot-row')[2].click(); },
  'body-picker': () => { BNM.designerTab('body'); document.querySelector('.dz-form .btn-wide').click(); },
  designs: () => { BNM.designerTab('body'); BNM.designer().save(); document.querySelector('.dz-designs').click(); },
  compare: () => { BNM.designerTab('body'); BNM.designer().save(); const id = BNM.state().designs[0].id; const d = BNM.designer().draft(); d.body = 'pickup'; d.parts.powertrain = 'en_v8_46'; BNM.designer().set(d); BNM.designer().compareWith(id); },
  cars: () => { BNM.goto('cars'); },
  pricing: () => { BNM.designerTab('body'); document.querySelector('.dz-sell').click(); },
  'hub-noguide': () => { BNM.dispatch({ type: 'skipGuide' }); BNM.goto('design'); BNM.goto('hub'); },
  'hub-cars': () => { BNM.designerTab('body'); BNM.designer().save(); BNM.dispatch({ type: 'launchModel', design: BNM.state().designs[0], price: 8000 }); BNM.goto('hub'); BNM.skipWeeks(30); BNM.closeDialogs(); BNM.dispatch({ type: 'closeReport' }); document.querySelector('.hub-side .tab').click(); },
  money: () => { BNM.goto('money'); },
  marketing: () => { BNM.goto('marketing'); },
  market: () => { BNM.marketTab('regions'); },
  report: () => { BNM.goto('hub'); BNM.skipWeeks(48 - (BNM.state().week % 48)); },
  'workshop-design': () => { BNM.setLevel(2); BNM.addCash(80000); BNM.workshopTab('design'); },
  'workshop-outputs': () => { BNM.workshopTab('outputs'); },
  'workshop-dyno': () => { BNM.workshopTab('dyno'); BNM.workshop().runDyno(); },
  'engine-picker': () => { BNM.workshopTab('design'); BNM.workshop().toolUp(); BNM.designerTab('parts'); document.querySelectorAll('.slot-row')[2].click(); },
  'factory-setup': () => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.goto('factory'); },
  'factory-line': () => { BNM.factoryReady(8); BNM.dispatch({ type: 'setLineTarget', line: BNM.state().factory.lines[0].id, target: 5 }); BNM.skipWeeks(1); BNM.factoryTab('line'); setTimeout(() => BNM.closeDialogs(), 120); },
  'factory-parts': () => { BNM.factoryReady(8); BNM.factoryTab('parts'); setTimeout(() => BNM.closeDialogs(), 120); },
  'factory-stock': () => { BNM.factoryReady(8); BNM.factoryTab('stock'); setTimeout(() => BNM.closeDialogs(), 120); },
  'factory-report': () => { BNM.factoryReady(8); BNM.factoryTab('report'); setTimeout(() => BNM.closeDialogs(), 120); },
  'factory-station': () => { BNM.factoryReady(8); BNM.factoryTab('line'); setTimeout(() => { BNM.closeDialogs(); BNM.factory().openStation(1); }, 120); },
  'factory-model': () => { BNM.factoryReady(8); BNM.factoryTab('line'); setTimeout(() => { BNM.closeDialogs(); BNM.factory().chooseModel(); }, 120); },
  'factory-lines': () => { BNM.factoryReady(8); BNM.setLevel(4); BNM.addCash(900000); BNM.dispatch({ type: 'buyLine' }); BNM.goto('hub'); BNM.factoryTab('line'); setTimeout(() => BNM.closeDialogs(), 120); },
  'track-empty': () => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.state().prototype && BNM.dispatch({ type: 'scrapPrototype' }); BNM.goto('track'); },
  'track-tests': () => { BNM.trackReady('new'); BNM.trackTab('tests'); },
  'track-running': () => { BNM.trackReady('running'); BNM.pause(false); BNM.trackTab('tests'); },
  'track-done': () => { BNM.trackReady('found'); BNM.trackTab('tests'); },
  'track-faults': () => { BNM.trackReady('found'); BNM.trackTab('faults'); },
  'track-launch': () => { BNM.trackReady('found'); BNM.trackTab('launch'); },
  'track-confirm': () => { BNM.trackReady('running'); BNM.trackTab('launch'); BNM.track().confirmLaunch(); },
  'track-reveal': () => { BNM.state().models.forEach((m) => BNM.dispatch({ type: 'setOnSale', id: m.id, onSale: false })); BNM.trackReady('fixed'); BNM.dispatch({ type: 'launchPrototype' }); },
  'track-review': () => { BNM.state().models.forEach((m) => BNM.dispatch({ type: 'setOnSale', id: m.id, onSale: false })); BNM.trackReady('found'); BNM.dispatch({ type: 'launchPrototype' }); setTimeout(() => { document.querySelector('.reveal-go').click(); document.querySelector('.reveal-go').click(); }, 150); },
  'track-press': () => { BNM.state().models.some((m) => m.review) || (BNM.state().models.forEach((m) => BNM.dispatch({ type: 'setOnSale', id: m.id, onSale: false })), BNM.trackReady('fixed'), BNM.dispatch({ type: 'launchPrototype' }), BNM.dispatch({ type: 'closeReview' })); BNM.closeDialogs(); BNM.trackTab('press'); },
  'pricing-proto': () => { BNM.setLevel(2); BNM.addCash(30000); BNM.designerTab('body'); document.querySelector('.dz-sell').click(); },
  overdraft: () => { BNM.brokeReady('overdraft'); setTimeout(() => { BNM.closeDialogs(); BNM.showOverdraftForShot(); }, 150); },
  rescue: () => { BNM.brokeReady('due'); setTimeout(() => { BNM.closeDialogs(); BNM.showRescue(); }, 150); },
  'money-broke': () => { BNM.brokeReady('due'); setTimeout(() => { BNM.closeDialogs(); BNM.goto('money'); }, 150); },
  'money-investor': () => { BNM.brokeReady('investor'); setTimeout(() => { BNM.closeDialogs(); BNM.goto('money'); }, 150); },
  grant: () => { BNM.dispatch({ type: 'skipGuide' }); BNM.setRewarded('rewarded'); BNM.goto('hub'); BNM.skipWeeks(48 - (BNM.state().week % 48)); },
  'parts-l1': () => { BNM.goto('parts'); },
  parts: () => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.dispatch({ type: 'signContract', supplier: 'quillmore', weeks: 48 }); BNM.goto('hub'); BNM.goto('parts'); },
  'parts-sign': () => { BNM.setLevel(2); BNM.goto('hub'); BNM.goto('parts'); document.querySelector('.sup-sign-marrowcote').click(); },
  'part-picker-exclusive': () => { BNM.setLevel(2); BNM.designerTab('parts'); document.querySelectorAll('.slot-row')[4].click(); },
  research: () => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.goto('research'); },
  'research-busy': () => { BNM.setLevel(3); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.state().research.project || BNM.dispatch({ type: 'startResearch', branch: 'electric' }); BNM.skipWeeks(2); BNM.goto('hub'); BNM.goto('research'); setTimeout(() => BNM.closeDialogs(), 120); },
  'marketing-l2': () => { BNM.factoryReady(2); BNM.goto('hub'); BNM.dispatch({ type: 'launchAd', ad: { channel: 'billboards', model: BNM.state().models[0].id, group: 'families', message: 'safety', tone: 'honest' } }); BNM.goto('marketing'); setTimeout(() => BNM.closeDialogs(), 120); },
  'admaker-group': () => { BNM.factoryReady(2); setTimeout(() => { BNM.closeDialogs(); BNM.adMaker('radio'); }, 150); },
  'admaker-message': () => { BNM.factoryReady(2); setTimeout(() => { BNM.closeDialogs(); BNM.adMaker('radio'); document.querySelectorAll('.mk-choice')[1].click(); }, 150); },
  'admaker-tone': () => { BNM.factoryReady(2); setTimeout(() => { BNM.closeDialogs(); BNM.adMaker('radio'); document.querySelectorAll('.mk-choice')[1].click(); document.querySelectorAll('.mk-choice')[0].click(); }, 150); },
  'team-l2': () => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(60000); BNM.dispatch({ type: 'changeTeam', team: 'design', what: 'hire' }); BNM.researchTab('team'); },
  'team-stars': () => { BNM.setLevel(3); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(90000); BNM.dispatch({ type: 'hireStar', star: 'okafor' }); BNM.researchTab('team'); setTimeout(() => { const l = document.querySelector('.st-list'); l.scrollTop = l.scrollHeight; }, 50); },
  'market-regions': () => { BNM.setLevel(3); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(200000); BNM.dispatch({ type: 'openDealer', region: 'highlands' }); BNM.marketTab('regions'); },
  'market-buyers': () => { BNM.setLevel(3); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(200000); BNM.dispatch({ type: 'openDealer', region: 'highlands' }); BNM.marketTab('buyers'); },
  'market-rivals': () => { BNM.setLevel(3); BNM.marketTab('rivals'); },
  'market-rankings': () => { BNM.dispatch({ type: 'skipGuide' }); BNM.skipWeeks(48 - (BNM.state().week % 48)); BNM.closeDialogs(); BNM.dispatch({ type: 'closeReport' }); BNM.marketTab('rankings'); },
  'parts-l3': () => { BNM.setLevel(3); BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(200000); BNM.setResearch('chassis', 3); BNM.skipWeeks(6); BNM.closeDialogs(); BNM.goto('hub'); BNM.goto('parts'); },
  event: () => { BNM.dispatch({ type: 'skipGuide' }); BNM.addCash(20000); BNM.openEvent('film'); },
  'money-loan': () => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.goto('hub'); BNM.goto('money'); },
  'money-loan-taken': () => { BNM.setLevel(2); BNM.dispatch({ type: 'skipGuide' }); BNM.dispatch({ type: 'takeLoan', amount: 10000 }); BNM.goto('hub'); BNM.goto('money'); },
  'market-orders': () => { BNM.ordersReady('offer'); BNM.marketTab('orders'); setTimeout(() => BNM.closeDialogs(), 150); },
  'market-order-active': () => { BNM.ordersReady('active'); BNM.marketTab('orders'); setTimeout(() => BNM.closeDialogs(), 150); },
  'order-pick': () => { BNM.ordersReady('offer'); BNM.marketTab('orders'); setTimeout(() => { BNM.closeDialogs(); document.querySelector('.ord-pick').click(); }, 150); },
  'hub-order': () => { BNM.ordersReady('active'); BNM.goto('hub'); setTimeout(() => BNM.closeDialogs(), 150); },
  'money-buildings': () => { BNM.buildingsReady(); BNM.moneyTab('buildings'); setTimeout(() => BNM.closeDialogs(), 150); },
  'building-confirm': () => { BNM.buildingsReady(); BNM.moneyTab('buildings'); setTimeout(() => { BNM.closeDialogs(); document.querySelector('.bld-buy:not(.is-locked)').click(); }, 150); },
  'marketing-l4': () => { BNM.factoryReady(2); BNM.setLevel(4); BNM.addCash(200000); BNM.goto('hub'); BNM.goto('marketing'); setTimeout(() => { BNM.closeDialogs(); const l = document.querySelector('.mk-list'); l.scrollTop = l.scrollHeight; }, 150); },
  'marketing-team': () => { BNM.factoryReady(2); BNM.setLevel(4); BNM.addCash(200000); BNM.dispatch({ type: 'enterTeam', model: BNM.state().models[0].id, budget: 1 }); BNM.skipWeeks(12); BNM.goto('hub'); BNM.goto('marketing'); setTimeout(() => { BNM.closeDialogs(); const l = document.querySelector('.mk-list'); l.scrollTop = l.scrollHeight; }, 150); },
  'market-rules': () => { BNM.factoryReady(2); BNM.setLevel(4); BNM.skipWeeks(30); BNM.marketTab('regions'); setTimeout(() => BNM.closeDialogs(), 150); },
  recall: () => { BNM.factoryReady(2); BNM.setLevel(4); BNM.openEvent('recall'); },
  'race-start': () => { BNM.raceReady(2); setTimeout(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); BNM.watchRace(BNM.state().level4.season.races.length - 1); }, 150); },
  'race-finish': () => { BNM.raceReady(2); setTimeout(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); BNM.watchRace(BNM.state().level4.season.races.length - 1); setTimeout(() => document.querySelector('.race-skip').click(), 100); }, 150); },
  'marketing-races': () => { BNM.raceReady(2); setTimeout(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); BNM.goto('marketing'); setTimeout(() => document.querySelector('[data-card="motorsport"]').scrollIntoView(), 50); }, 150); },
  'awards-reveal': () => { BNM.awardsReady(2); setTimeout(() => { BNM.closeDialogs(); BNM.showAwards(); document.querySelector('.aw-next').click(); document.querySelector('.aw-next').click(); }, 150); },
  'awards-results': () => { BNM.awardsReady(1); setTimeout(() => { BNM.closeDialogs(); BNM.showAwards(); document.querySelector('.aw-next').click(); document.querySelector('.aw-skip').click(); }, 150); },
  showroom: () => { BNM.showroomReady(); setTimeout(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); BNM.openShowroom(); }, 150); },
  'showroom-empty': () => { BNM.goto('hub'); BNM.newGame(140); BNM.pause(true); setTimeout(() => { BNM.closeDialogs(); BNM.openShowroom(); }, 100); },
  trophies: () => { BNM.trophiesReady(); setTimeout(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); BNM.openTrophies(); }, 150); },
  'hub-trophies': () => { BNM.trophiesReady(); BNM.goto('hub'); setTimeout(() => { BNM.closeDialogs(); document.querySelectorAll('.toast').forEach((x) => x.remove()); }, 150); },
  legend: () => { BNM.factoryReady(4); BNM.setLevel(5); setTimeout(() => { BNM.closeDialogs(); BNM.showLegend(); }, 150); },
  'legend-end': () => { BNM.factoryReady(4); BNM.setLevel(5); setTimeout(() => { BNM.closeDialogs(); BNM.showLegend(); for (let i = 0; i < 4; i += 1) document.querySelector('.legend-next').click(); }, 150); },
  museum: () => { BNM.factoryReady(4); BNM.setLevel(5); setTimeout(() => { BNM.closeDialogs(); BNM.showMuseum(); }, 150); },
  'hub-challenge': () => { BNM.factoryReady(4); BNM.setLevel(4); BNM.meetGoals(); setTimeout(() => { BNM.closeDialogs(); BNM.goto('hub'); document.querySelectorAll('.hub-side .tab')[1].click(); }, 200); },
  news: () => { BNM.goto('hub'); BNM.skipWeeks(60); document.querySelectorAll('.hub-side .tab')[1].click(); },
  'tour-hub': tourView('line', 'hub'),
  'tour-factory': tourView('line', 'factory'),
  'tour-model': tourView('model', 'factory', "BNM.factory().chooseModel();"),
  'tour-neck': tourView('neck', 'factory'),
  'tour-design': tourView('proto', 'design'),
  'tour-price': tourView('proto', 'design', "setTimeout(() => { BNM.closeDialogs(); document.querySelector('.dz-sell').click(); }, 50);"),
  'tour-track': tourView('test', 'track'),
  'tour-fix': tourView('fix', 'track'),
  'tour-testing': tourView('testing', 'hub'),
  'level-up': () => { BNM.goto('hub'); BNM.newGame(151); BNM.dispatch({ type: 'skipGuide' }); BNM.firstCar(); BNM.pause(true); BNM.setLevel(2); setTimeout(() => { BNM.closeDialogs(); BNM.clearToasts(); BNM.showLevelUp(2); }, 120); },
  'level-up-4': () => { BNM.goto('hub'); BNM.newGame(152); BNM.dispatch({ type: 'skipGuide' }); BNM.firstCar(); BNM.pause(true); BNM.setLevel(4); setTimeout(() => { BNM.closeDialogs(); BNM.clearToasts(); BNM.showLevelUp(4); }, 120); },
  'hub-sam': () => { BNM.goto('hub'); BNM.newGame(153); BNM.dispatch({ type: 'skipGuide' }); BNM.firstCar(); BNM.pause(true); setTimeout(() => { BNM.closeDialogs(); BNM.clearToasts(); BNM.goto('hub'); setTimeout(() => { const m = document.querySelector('.hub-mech:not([hidden])'); if (m) m.click(); }, 60); }, 120); },
  'reveal-off': () => { BNM.goto('hub'); BNM.newGame(154); BNM.trackReady('fixed'); setTimeout(() => { BNM.closeDialogs(); BNM.clearToasts(); BNM.dispatch({ type: 'launchPrototype' }); setTimeout(() => { const g = document.querySelector('.reveal-go'); if (g) g.click(); }, 150); }, 120); },
};
const wanted = (process.env.VIEWS || 'hub,design').split(',');
const large = process.env.LARGE === '1';

// Runs inside the page. Returns a list of problems.
function audit() {
  const problems = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const doc = document.scrollingElement;
  if (doc.scrollWidth > vw || doc.scrollHeight > vh) problems.push(`page scrolls: ${doc.scrollWidth}x${doc.scrollHeight}`);
  const app = document.getElementById('app');
  const visible = (e) => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const name = (e) => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ').filter(Boolean).join('.')}` + (e.textContent ? ` "${e.textContent.trim().slice(0, 24)}"` : '');
  const scrollParent = (e) => e.closest('.scroll, .dialog-body, .stage');
  // A dialog, or the home screen, covers everything under it.
  const topMost = [...app.querySelectorAll('.shade')].pop() || [...app.querySelectorAll('.home')].find((e) => !e.hidden);
  const all = [...app.querySelectorAll('*')].filter((e) => !e.closest('svg') || e.tagName === 'svg');
  for (const e of all) {
    if (!visible(e)) continue;
    if (topMost && !topMost.contains(e) && !e.contains(topMost)) continue; // covered by a dialog
    // Moving pictures (the race track, the ceremony stage) are clipped by their frame on purpose, and a car
    // driving out of the garage leaves the scene: the frame itself is still checked.
    if (e.closest('[data-clipped] *') || e.closest('[data-moving]')) continue;
    const r = e.getBoundingClientRect();
    const sp = scrollParent(e);
    const inScroll = sp && sp !== e;
    if (!inScroll && (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5)) problems.push(`off screen: ${name(e)} [${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}]`);
    if (inScroll) {
      const s = sp.getBoundingClientRect();
      if (r.left < s.left - 1 || r.right > s.right + 1) problems.push(`wider than its scroll panel: ${name(e)}`);
    }
    const hasText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const cs = getComputedStyle(e);
    if (hasText && parseFloat(cs.fontSize) < 14) problems.push(`text ${cs.fontSize}: ${name(e)}`);
    if (hasText && cs.overflow !== 'visible' && e.scrollWidth > e.clientWidth + 1 && !e.classList.contains('tb-name')) problems.push(`text cut off: ${name(e)}`);
    if (hasText && !inScroll && e.scrollHeight > e.clientHeight + 2 && cs.overflowY === 'hidden') problems.push(`text clipped: ${name(e)}`);
    // Text that spills out of its own box, where a neighbour can sit on top of it.
    if (hasText && cs.overflowX === 'visible' && cs.display !== 'inline' && e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1) problems.push(`text wider than its box: ${name(e)}`);
    if ((e.tagName === 'BUTTON' || e.tagName === 'INPUT' || e.tagName === 'TEXTAREA') && !e.classList.contains('term')) {
      if (r.width < 43.5 || r.height < 43.5) problems.push(`target ${Math.round(r.width)}x${Math.round(r.height)}: ${name(e)}`);
    }
  }
  // Text drawn inside the scene
  for (const tx of app.querySelectorAll('svg text')) {
    // Lettering inside the player's own badge is part of the badge picture (on a cap, a car, a poster): the
    // brand's name is always on screen as real text too, in the top bar and on the garage sign.
    if (tx.closest('svg.logo')) continue;
    const r = tx.getBoundingClientRect();
    if (r.height && r.height < 14) problems.push(`scene text ${r.height.toFixed(1)}px high: "${tx.textContent}"`);
    const host = tx.closest('.hub-scene');
    if (host) {
      const hr = host.getBoundingClientRect();
      if (r.left < hr.left || r.right > hr.right) problems.push(`scene text outside the scene: "${tx.textContent}"`);
    }
  }
  // Controls must not overlap each other
  const controls = all.filter((e) => visible(e) && (e.matches('button, input, .chip, .tb-badge, .tb-name')) && (!topMost || topMost.contains(e)) && !scrollParent(e));
  for (let i = 0; i < controls.length; i += 1) {
    for (let j = i + 1; j < controls.length; j += 1) {
      const a = controls[i]; const b = controls[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect();
      const ox = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
      const oy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
      if (ox > 1 && oy > 1) problems.push(`overlap: ${name(a)} and ${name(b)}`);
    }
  }
  // The screen must use the room it has: nothing may collapse into a corner.
  const host = app.querySelector('.screen-host');
  if (host) { const r = host.getBoundingClientRect(); if (r.height < vh * 0.45) problems.push(`the screen area is only ${Math.round(r.height)}px of ${vh}px high`); }
  // Main blocks of the hub must each have a usable size
  for (const sel of ['.hub-scene', '.hub-side .tabs-body']) {
    const e = app.querySelector(sel);
    if (e && visible(e)) { const r = e.getBoundingClientRect(); if (r.height < 80) problems.push(`${sel} is only ${Math.round(r.height)}px high`); }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const report = [];
let failed = 0;
// SIZES=1280x720,390x844 limits the run to those sizes (for quick looks); the default is the whole matrix.
const onlySizes = process.env.SIZES ? process.env.SIZES.split(',') : null;
for (const [label, width, height, device] of MATRIX.filter(([, w, h]) => !onlySizes || onlySizes.includes(`${w}x${h}`))) {
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: 1,
    hasTouch: device !== 'desktop', isMobile: device !== 'desktop',
    userAgent: device === 'phone' ? PHONE_UA : device === 'tablet' ? TABLET_UA : undefined,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
  await page.goto(base);
  await page.waitForFunction(() => window.BNM && window.BNM.metrics().timeToPlayableMs !== null);
  await page.waitForFunction(() => !document.getElementById('loading-overlay'), null, { timeout: 10000 }).catch(() => {});
  await page.evaluate((isLarge) => { BNM.newGame(2026); BNM.pause(true); BNM.setSetting('reducedMotion', true); if (isLarge) BNM.setSetting('textSize', 'large'); }, large);
  for (const view of wanted) {
    await page.evaluate(`(${VIEWS[view]})()`);
    await page.evaluate(() => BNM.clearToasts());
    await page.waitForTimeout(/^(factory|track|overdraft|rescue|money-|tour-|level-up|hub-sam|reveal-off)/.test(view) ? 520 : 250);
    const file = `${view}-${width}x${height}${large ? '-large' : ''}.png`;
    await page.screenshot({ path: join(outDir, file) });
    const problems = [...await page.evaluate(audit), ...errors.splice(0)];
    const input = await page.evaluate(() => `${BNM.metrics().platform.device}/${document.getElementById('app').dataset.input}/${BNM.layout().shape}`);
    failed += problems.length;
    report.push({ view, label, size: `${width}x${height}`, input, file, problems });
    console.log(`${problems.length ? 'FAIL' : 'ok  '} ${view.padEnd(9)} ${`${width}x${height}`.padEnd(10)} ${input.padEnd(22)} ${problems.join(' | ')}`);
    await page.evaluate(() => BNM.closeDialogs());
  }
  await context.close();
}
await browser.close();
writeFileSync(join(outDir, `report${large ? '-large' : ''}.json`), JSON.stringify(report, null, 1));
console.log(`\n${report.length} screenshots in ${outDir}. Problems: ${failed}.`);
process.exitCode = failed ? 1 : 0;
