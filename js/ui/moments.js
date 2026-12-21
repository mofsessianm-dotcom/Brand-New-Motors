// Moments that stop the game for a look: the first sale, a level-up, the year-end report.
import { STRINGS, t } from '../data/strings.js';
import { goalsForLevel, goalProgress } from '../sim/goals.js';
import { brandHexes } from '../sim/state.js';
import { formatMoney, formatNumber, formatDate } from '../core/format.js';
import { play } from '../core/audio.js';
import { scoreBand, reviewBreakdown, buzzOf, buzzWeeksLeft } from '../sim/track.js';
import { BALANCE as B } from '../data/balance.js';
import { rescueOptions, grantAmount, overdraftWeeksLeft } from '../sim/money.js';
import { toast } from './kit.js';
import { EVENTS as EVENT_LIST } from '../data/events.js';
import { optionOk } from '../sim/events.js';
import { portrait } from './portraits.js';
import { stageArt, trophyArt, confetti } from './ceremony.js';
import { recallCost } from '../sim/level4.js';
import { legendStory } from '../sim/legend.js';
import { renderLogo } from './logo.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, dialog, statTile, progress } from './kit.js';
import { renderCar } from './car.js';
import { goalText } from './hub.js';
import { musicMoment } from '../core/music.js';

// A character speaking: their portrait, who they are, and what they say.
export function say(faceHtml, who, text) {
  return h('div.moment-say', null, h('span.moment-face', { html: faceHtml }), h('div.moment-said', null, who ? h('span.moment-who', { text: who }) : null, h('p.dialog-text', { text })));
}

// Who speaks for each random event (the art slot and the mood).
const EVENT_FACES = {
  paper: ['reviewer', 'happy'], school: ['buyer_families', 'happy'], shed: ['mechanic', 'happy'], rally: ['buyer_adventurers', 'happy'],
  rumour: ['mechanic', 'worried'], star_post: ['buyer_thrill', 'happy'], flood: ['mechanic', 'worried'], open_day: ['buyer_families', 'happy'],
  poach: ['mechanic', 'worried'], trade_fair: ['investor', 'neutral'], film: ['host', 'happy'], eco_award: ['buyer_eco', 'happy'],
  heirloom: ['mechanic', 'happy'], recall: ['inspector', 'worried'], gala: ['host', 'happy'],
};

export function openFirstSale(model, colours, logo) {
  const F = STRINGS.firstSale;
  const d = dialog({ title: F.title, className: 'moment',
    body: h('div.moment-body', null, model ? h('div.moment-car', { html: renderCar(model.design, { colours, logo, fit: true }) }) : null,
      say(portrait('mechanic', 'happy', { colours, logo }), STRINGS.cast.mechanic, t('firstSale.body', { model: model ? model.name : '' }))),
    actions: [button({ label: F.close, variant: 'primary', sound: 'ui_confirm', onClick: () => d.close() })] });
  return d;
}

// The biggest moment of a level: a spinning burst of light, a medal with the new level on it, Sam's
// congratulations and each thing the level opens, popping in one after another. Confetti on top.
export function openLevelUp(level, onClose, state = null) {
  const L = STRINGS.levelUp;
  const list = L[`list${level}`];
  const colours = state ? brandHexes(state) : ['#c8372d', '#f4f6fa'];
  const logo = state ? state.brand.logo : null;
  const d = dialog({ title: t('levelUp.title', { level, name: STRINGS.levelNames[level] }), wide: true, solid: true, className: 'moment levelup', onClose,
    body: h('div.moment-body.lu-body', null,
      h('div.lu-stage', { data: { clipped: '' } },
        h('span.lu-rays'),
        h('div.lu-medal', null, h('span.lu-medal-word', { text: L.levelWord }), h('strong.lu-medal-num', { text: String(level) })),
        h('div.stage-fx', null, confetti(colours, 32))),
      say(portrait('mechanic', 'happy', { colours, logo }), STRINGS.cast.mechanic, L[level] || L.generic),
      list ? h('div.lu-unlocks', null, h('p.list-head', { text: L.opens }), h('ul.lu-cards', null, list.map((x, i) => h('li.lu-card', { style: `--i:${i}` }, h('span.lu-card-icon', null, icon('check')), h('span', { text: x }))))) : null,
      level === 2 ? h('p.hint', { text: L.note }) : null),
    actions: [button({ label: L.close, variant: 'primary', sound: 'ui_confirm', className: 'lu-close', onClick: () => d.close() })] });
  return d;
}

// grant: { supported, watch() -> Promise<true when the ad was watched to the end and the grant paid> }
export function openYearReport(state, onClose, grant) {
  const R = STRINGS.report;
  const r = state.report;
  const best = r.best ? state.models.find((m) => m.id === r.best.id) : null;
  const goals = goalsForLevel(state.level);
  const d = dialog({ title: t('report.title', { year: r.year }), wide: true, className: 'moment', onClose,
    body: h('div.moment-body', null,
      h('div.stat-grid', null,
        statTile({ label: R.sold, value: formatNumber(r.sold), iconName: 'car_designer' }),
        statTile({ label: R.income, value: formatMoney(r.income) }),
        statTile({ label: R.costs, value: formatMoney(r.costs) }),
        statTile({ label: R.profit, value: formatMoney(r.profit), iconName: 'cash' })),
      h('div.report-best', null, h('p.list-head', { text: R.best }),
        best ? h('div.report-best-row', null, h('span.report-car', { html: renderCar(best.design, { colours: brandHexes(state), logo: state.brand.logo, fit: true, ground: false }) }),
          h('strong', { text: t('report.bestLine', { name: r.best.name, count: r.best.sold }) })) : h('p.hint', { text: R.none })),
      grantPanel(state, grant),
      goals.length ? h('div', null, h('p.list-head', { text: R.goals }), goals.map((g) => {
        const done = g.id in state.goalsDone;
        const { value, target } = goalProgress(state, g);
        return h(`div.goal${done ? '.is-done' : ''}`, null, h('span.goal-mark', null, done ? icon('check') : null),
          h('span.goal-main', null, h('span.goal-text', { text: goalText(g) }), !done && !g.flag ? progress(value / target) : null));
      })) : null),
    actions: [button({ label: t('report.close', { year: r.year + 1 }), variant: 'primary', sound: 'ui_confirm', onClick: () => d.close() })] });
  return d;
}

// ---------- Launch day: the cover comes off, then the magazine has its say ----------
export function reviewHeadline(state, model) {
  const band = scoreBand(model.review.score);
  const list = STRINGS.review.headlines[band];
  return t(`review.headlines.${band}.${model.review.v % list.length}`, { model: model.name, brand: state.brand.name });
}

// The car under a dust sheet. One tap pulls it off. `onRead` runs when the player asks for the review,
// `onSkip` when the dialog is closed any other way.
// The press at a launch: a row of people, some holding cameras up. Where the flashes go off.
const FLASHES = [[12, 0.2], [27, 1.3], [41, 0.7], [58, 1.9], [71, 0.4], [86, 1.1]];
function crowdArt() {
  let out = '';
  for (let i = 0; i < 30; i += 1) {
    const x = 4 + i * 13.6 + ((i * 37) % 5) - 2; const top = 6 + ((i * 53) % 5);
    out += `<g fill="${i % 2 ? '#0b0c0f' : '#101116'}"><circle cx="${x}" cy="${top + 3}" r="3.3"/><path d="M${x - 7} 24C${x - 7} ${top + 9} ${x - 4} ${top + 7} ${x} ${top + 7}C${x + 4} ${top + 7} ${x + 7} ${top + 9} ${x + 7} 24Z"/></g>`;
  }
  for (const [x] of FLASHES) { const cx = x * 4; out += `<rect x="${cx - 3.4}" y="1.6" width="6.8" height="4.6" rx="1" fill="#181a20"/><circle cx="${cx}" cy="3.9" r="1.5" fill="#3a4250"/><path d="M${cx - 2.2} 6.2L${cx - 3.4} 12M${cx + 2.2} 6.2L${cx + 3.4} 12" stroke="#0b0c0f" stroke-width="2" stroke-linecap="round"/>`; }
  return `<svg viewBox="0 0 400 24" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${out}</svg>`;
}

export function openReveal(state, model, { onRead, onSkip, reducedMotion }) {
  const V = STRINGS.reveal;
  let shown = false; let read = false;
  const text = h('p.dialog-text.reveal-text', { text: V.text });
  // A launch party: spotlights sweep the covered car on its stand, the press waits with cameras flashing,
  // and pulling the cover off sets off a flash, a sweep of light across the paint and confetti.
  const fx = h('div.stage-fx.reveal-fx');
  const stage = h('div.reveal-stage', { data: { clipped: '' } },
    h('span.reveal-beam.is-left'), h('span.reveal-beam.is-right'),
    h('span.reveal-podium'),
    h('div.moment-car.reveal-car', { html: renderCar(model.design, { colours: brandHexes(state), logo: state.brand.logo, fit: true }) }),
    h('div.reveal-cover', { 'aria-hidden': 'true' }),
    h('span.reveal-sweep'),
    h('div.reveal-crowd', { html: crowdArt() }),
    h('div.reveal-flashes', null, FLASHES.map(([x, delay]) => h('span.reveal-flash', { style: `--x:${x}%;--d:${delay}s` }))),
    fx);
  if (reducedMotion) stage.classList.add('is-still');
  const act = button({ label: V.pull, variant: 'primary', sound: null, className: 'reveal-go', onClick: () => {
    if (!shown) {
      shown = true;
      stage.classList.add('is-off');
      fx.append(confetti(brandHexes(state), 30));
      play('celebrate_small'); play('crowd_cheer_small');
      text.textContent = t('reveal.shown', { model: model.name });
      act.querySelector('.btn-label').textContent = V.read;
      return;
    }
    read = true;
    d.close();
    onRead();
  } });
  const d = dialog({ title: V.title, wide: true, solid: true, className: 'moment reveal', onClose: () => { if (!read) onSkip(); },
    body: h('div.moment-body', null, stage, text), actions: [act] });
  return d;
}

// Counts a number up from zero to `to` (one decimal), starting after `delay` ms and taking `ms`, on real time.
function countUp(el, to, delay, ms) {
  el.textContent = '0.0';
  let start = null;
  const step = (now) => {
    if (!el.isConnected && start !== null) return;
    if (start === null) start = now + delay;
    const f = Math.max(0, Math.min(1, (now - start) / ms));
    el.textContent = (to * (1 - (1 - f) ** 3)).toFixed(1);
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const signed = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`;

// The road test as a page from the magazine. `again` is a cutting re-read from the Press tab.
export function openReview(state, model, onClose, { again = false } = {}) {
  const V = STRINGS.review;
  const r = model.review;
  const band = scoreBand(r.score);
  const parts = reviewBreakdown(r);
  const weeks = buzzWeeksLeft(model, state.week);
  const buzz = buzzOf(r.score);
  const lines = [
    h('p.review-line.is-up', null, icon('plus'), h('span', { text: V.best[r.best] })),
    h('p.review-line.is-down', null, icon('minus'), h('span', { text: V.worst[r.worst] })),
    ...r.seen.map((id) => h('p.review-line.is-down', null, icon('warning'), h('span', { text: STRINGS.track.faults[id].press }))),
    r.clean ? h('p.review-line.is-up', null, icon('check'), h('span', { text: V.clean })) : null,
    ...(r.claims || []).map((rating) => h('p.review-line.is-down', null, icon('marketing'), h('span', { text: t('review.claim', { rating: STRINGS.ratings[rating].toLowerCase() }) }))),
    h(`p.review-line.${r.value === 'pricey' ? 'is-down' : 'is-up'}`, null, icon('cash'), h('span', { text: t(`review.value.${r.value}`, { price: formatMoney(model.price) }) })),
  ];
  const why = [['car', parts.car, parts.car.toFixed(1)], ['value', parts.value, signed(parts.value)], ['faults', parts.faults, signed(parts.faults)], ['clean', parts.clean, signed(parts.clean)], ['ads', parts.ads, signed(parts.ads)], ['press', parts.press, signed(parts.press)]]
    .filter(([id, v]) => id === 'car' || v !== 0)
    .map(([id, v, text]) => h('div.review-why-row', null, h('span', { text: V.parts[id] }), h(`strong.${id === 'car' ? '' : v > 0 ? 'is-up' : 'is-down'}`, { text })));
  // The score counts up as the stamp lands (straight to the number when motion is reduced or re-reading).
  const scoreEl = h('strong', { text: r.score.toFixed(1) });
  if (!again && !document.querySelector('[data-motion="reduced"]')) countUp(scoreEl, r.score, 1150, 650);
  const d = dialog({ title: `${V.magazine} · ${V.roadTest}`, wide: true, className: 'moment review', onClose,
    body: h(`div.moment-body.review-page.review-${band}`, null,
      h('div.review-top', null,
        h('span.review-face', { html: portrait('reviewer', band === 'great' || band === 'good' ? 'happy' : band === 'poor' || band === 'bad' ? 'worried' : 'neutral'), title: V.tester }),
        h('div.review-heading', null, h('h3.review-headline', { text: reviewHeadline(state, model) }), h('p.hint', { text: formatDate(r.week) })),
        h('div.review-stamp', { role: 'img', 'aria-label': t('review.score', { score: r.score.toFixed(1) }) }, scoreEl, h('span', { text: V.outOf }))),
      h('div.moment-car.review-car', { html: renderCar(model.design, { colours: brandHexes(state), logo: state.brand.logo, fit: true }) }),
      h('div.review-lines', null, lines),
      h('p.review-verdict', { text: V.verdict[band] }),
      h('div.review-why', null, h('p.list-head', { text: V.why }), why),
      !again && weeks > 0 ? h('p.chip.review-buzz', null, icon(buzz < 0 ? 'thumb_down' : 'thumb_up'), h('span', { text: buzz > 0.01 ? t('review.buzzUp', { weeks }) : buzz < -0.01 ? t('review.buzzDown', { weeks }) : V.buzzNone })) : null),
    actions: [button({ label: again ? V.again : V.close, variant: 'primary', sound: 'ui_confirm', className: 'review-close', onClick: () => d.close() })] });
  if (!again) { play('review_drumroll'); setTimeout(() => play('review_stamp'), 1200); }
  return d;
}

// The one rewarded offer: an investor grant on the year-end report. The button says an ad will play
// and what it pays. It is not shown where rewarded ads are not supported, or once the grant is taken.
function grantPanel(state, grant) {
  const R = STRINGS.report;
  if (!grant || !grant.supported || !state.report || state.report.grant) return null;
  const amount = formatMoney(grantAmount(state));
  const text = h('p', { text: t('report.grantText', { amount }) });
  let busy = false;
  const go = button({ label: t('report.grantButton', { amount }), iconName: 'cash', variant: 'primary', sound: 'ui_confirm', className: 'grant-go', onClick: async () => {
    if (busy) return;
    busy = true;
    go.classList.add('is-locked');
    const paid = await grant.watch();
    if (paid) { go.remove(); text.textContent = t('report.grantDone', { amount }); play('cash_big'); } else { busy = false; go.classList.remove('is-locked'); toast(R.grantMissed, 'warn'); }
  } });
  return h('section.grant-offer', null, h('span.mini-face.grant-face', { html: portrait('investor', 'happy') }), h('div.grant-main', null, h('p.list-head', { text: R.grantTitle }), text, go));
}

// ---------- Going broke ----------
export function openOverdraft(state, onClose) {
  const O = STRINGS.overdraft;
  const weeks = overdraftWeeksLeft(state) || B.money.overdraftWeeks;
  const d = dialog({ title: O.title, className: 'moment overdraft', onClose,
    body: h('div.moment-body', null,
      say(portrait('banker', 'worried'), STRINGS.cast.banker, O.text),
      h('ul.moment-list.overdraft-points', null, O.points.map((x) => h('li', null, icon('next'), h('span', { text: x.replace('{weeks}', weeks) })))),
      h('p.hint', { text: O.tip })),
    actions: [button({ label: O.close, variant: 'primary', sound: 'ui_confirm', onClick: () => d.close() })] });
  return d;
}

// Who stands behind each rescue deal.
const RESCUE_FACES = { investor: ['investor', 'happy'], sell: ['banker', 'neutral'], snapshot: ['mechanic', 'neutral'], garage: ['mechanic', 'happy'] };

// The four rescue deals. `onChoose(id)` takes one; closing without choosing leaves time stopped.
export function openRescue(state, { hasSnapshot, onChoose, onClose }) {
  const R = STRINGS.rescue;
  const sharePct = Math.round(B.money.shareOfProfit * 100);
  const cards = rescueOptions(state, hasSnapshot).map((o) => {
    const S = R.options[o.id];
    const amount = formatMoney(o.amount);
    let text;
    if (o.ok) text = t(`rescue.options.${o.id}.${o.id === 'garage' && !state.factory.lines.length ? 'textSmall' : 'text'}`, { amount, share: sharePct });
    else if (o.id === 'sell') text = o.reason === 'short' ? t('rescue.options.sell.noShort', { amount }) : S.noNothing;
    else text = S.no;
    const [who, mood] = RESCUE_FACES[o.id];
    return h(`div.rescue-option${o.ok ? '' : '.is-off'}`, { data: { rescue: o.id } },
      h('span.mini-face.rescue-face', { html: portrait(who, mood, { colours: brandHexes(state), logo: state.brand.logo }) }),
      h('span.rescue-main', null, h('strong', { text: S.name }), h('span.rescue-text', { text })),
      button({ label: R.choose, variant: o.ok ? 'primary' : 'secondary', locked: !o.ok, sound: o.ok ? 'ui_confirm' : 'ui_denied', className: `rescue-go rescue-${o.id}`, onClick: () => { if (!o.ok) return; chosen = true; d.close(); onChoose(o.id); } }));
  });
  let chosen = false;
  const d = dialog({ title: R.title, wide: true, className: 'moment rescue', onClose: () => { if (!chosen && onClose) onClose(); },
    body: h('div.moment-body', null, say(portrait('banker', 'worried'), STRINGS.cast.banker, t('rescue.text', { debt: formatMoney(Math.max(0, -state.cash)) })), h('div.rescue-list', null, cards)),
    actions: [button({ label: R.later, onClick: () => d.close() })] });
  return d;
}

// ---------- Random events ----------
// Closing the dialog without choosing takes the last option, which is always the cautious one.
export function openEvent(state, onChoose) {
  const open = state.events.open;
  const ev = EVENT_LIST.find((x) => x.id === open.id);
  const T = STRINGS.events[ev.id];
  // A recall names the car and what fixing every one sold would cost.
  const model = open.model ? state.models.find((m) => m.id === open.model) : null;
  const recall = ev.id === 'recall' ? recallCost(state, open.model) : 0;
  const vars = { model: model ? model.name : '', cost: formatMoney(recall) };
  let chose = false;
  const buttons = ev.options.map((o, i) => {
    const cost = ev.id === 'recall' && o.id === 'recall' ? recall : Math.max(0, -(o.cash || 0));
    // The cheapest choice of an event is always open, even in debt; a recall's cost is checked on its own.
    const blocked = ev.id === 'recall' ? cost > 0 && state.cash < cost : !optionOk(state, o, ev);
    return button({ label: t(`events.${ev.id}.options.${o.id}`, vars), variant: i === 0 ? 'primary' : 'secondary', locked: blocked, sound: i === 0 ? 'ui_confirm' : 'ui_tap', className: `ev-opt ev-opt-${o.id}`, onClick: () => {
      if (blocked) { play('ui_denied'); toast(t('loan.cannotAfford', { cost: formatMoney(cost) }), 'warn'); return; }
      chose = true; d.close(); onChoose(o.id);
    } });
  });
  const d = dialog({ title: t(`events.${ev.id}.title`, vars), className: 'moment event', onClose: () => { if (!chose) onChoose(ev.options[ev.options.length - 1].id); },
    body: h('div.moment-body', null, EVENT_FACES[ev.id]
      ? say(portrait(EVENT_FACES[ev.id][0], EVENT_FACES[ev.id][1], { colours: brandHexes(state), logo: state.brand.logo }), EVENT_FACES[ev.id][0] === 'mechanic' ? STRINGS.cast.mechanic : EVENT_FACES[ev.id][0] === 'inspector' ? STRINGS.cast.inspector : null, t(`events.${ev.id}.text`, vars))
      : h('div', null, h('span.moment-star', null, icon('news')), h('p.dialog-text', { text: t(`events.${ev.id}.text`, vars) }))),
    actions: buttons });
  play('event_alert');
  return d;
}

// ---------- The Legend ceremony: the brand's own story, page by page ----------
export function openLegend(state, { onMuseum, onClose } = {}) {
  const T = STRINGS.legend;
  const story = legendStory(state);
  const vars = {
    brand: story.brand, years: story.years,
    first: story.first ? story.first.name : T.noFirst,
    best: story.best ? story.best.name : T.noBest, score: story.best ? story.best.score.toFixed(1) : '—',
    seller: story.seller ? story.seller.name : T.noSeller, sold: formatNumber(story.seller ? story.seller.sold : 0),
    carsSold: formatNumber(story.carsSold), models: story.models, regions: story.regions,
    awards: story.awards, titles: story.titles, rank: story.bestRank || 7,
  };
  const carOf = [story.first, story.best, story.seller].map((x) => (x ? state.models.find((m) => m.id === x.id) : null));
  let page = 0;
  const body = h('div.moment-body.legend-body');
  const nextBtn = button({ label: T.next, variant: 'primary', sound: 'ui_confirm', className: 'legend-next', onClick: () => {
    if (page < T.pages.length - 1) { page += 1; render(); return; }
    d.close();
  } });
  const museumBtn = button({ label: T.museum, className: 'legend-museum', onClick: () => { d.close(); if (onMuseum) onMuseum(); } });
  // The ceremony takes place on the stage: the host opens it, the cars roll on, the trophies come out,
  // and the last page brings the confetti down on the brand's badge.
  const colours = brandHexes(state);
  function render() {
    clear(body);
    const P = T.pages[page];
    const car = carOf[page] || null;
    const lastPage = page === T.pages.length - 1;
    const centre = h('div.stage-centre');
    if (car && !lastPage) centre.append(h('div.stage-car.is-rolling', { html: renderCar(car.design, { colours, logo: state.brand.logo, fit: true, ground: true }) }));
    else if (page === 3) centre.append(h('div.stage-trophy', { html: trophyArt() }));
    else centre.append(h('div.stage-logo', { html: renderLogo(state.brand.logo, { colours }) }));
    const stage = h('div.ceremony-stage.legend-stage', { data: { clipped: '' } }, h('div.stage-back', { html: stageArt(colours) }), centre,
      h('div.stage-fx', null, lastPage ? confetti(colours, 36) : null), page === 0 ? h('span.stage-host', { html: portrait('host', 'happy') }) : null);
    body.append(...[
      h('p.list-head', { text: `${page + 1} / ${T.pages.length}` }),
      stage,
      page === 0 ? h('p.ceremony-line', { text: T.host }) : null,
      h('h3.review-headline', { text: P.head }),
      h('p.dialog-text', { text: t(`legend.pages.${page}.text`, vars) })].filter(Boolean));
    if (lastPage) play('confetti_pop');
    nextBtn.querySelector('.btn-label').textContent = page < T.pages.length - 1 ? T.next : T.keepPlaying;
    museumBtn.hidden = page < T.pages.length - 1;
  }
  musicMoment('legend', true);
  const d = dialog({ title: T.title, wide: true, solid: true, className: 'moment legend', onClose: () => { musicMoment('legend', false); if (onClose) onClose(); }, body, actions: [museumBtn, nextBtn] });
  render();
  play('celebrate_big'); play('crowd_applause');
  return d;
}

// ---------- The brand museum ----------
export function openMuseum(state, { onReplay } = {}) {
  const T = STRINGS.museum;
  const colours = brandHexes(state);
  const cars = state.models.slice().sort((a, b) => a.launchedWeek - b.launchedWeek).map((m) => h('div.museum-car', null,
    h('span.museum-art', { html: renderCar(m.design, { colours, logo: state.brand.logo, fit: true, ground: false }) }),
    h('strong', { text: m.name }),
    h('span.hint', { text: [formatDate(m.launchedWeek, true), t('museum.sold', { count: formatNumber(m.sold) }), m.review ? t('museum.review', { score: m.review.score.toFixed(1) }) : null].filter(Boolean).join(' · ') })));
  const levels = Object.entries(state.goalsDone).length ? [2, 3, 4, 5].filter((l) => state.level >= l).map((l) => t('museum.level', { level: l, name: STRINGS.levelNames[l] })) : [];
  const awards = state.level4 ? state.level4.awards.map((a) => `${STRINGS.level4.awardNames[a.id]} · ${t('dateYear', { year: a.year })}`) : [];
  const d = dialog({ title: t('museum.title', { brand: state.brand.name }), wide: true, className: 'museum',
    body: h('div.moment-body', null,
      h('p.list-head', { text: T.cars }), h('div.museum-cars', null, cars),
      h('p.list-head', { text: T.milestones }), h('ul.moment-list', null, [T.founded, ...levels].map((x) => h('li', null, icon('check'), h('span', { text: x })))),
      h('p.list-head', { text: T.trophies }),
      h('p', { text: t('museum.titles', { count: state.level4 ? state.level4.titles : 0 }) }),
      awards.length ? h('ul.moment-list', null, awards.map((x) => h('li', null, icon('star'), h('span', { text: x })))) : h('p.hint', { text: T.awardsNone })),
    actions: [state.legend && state.legend.week !== null ? button({ label: T.replay, className: 'museum-replay', onClick: () => { d.close(); if (onReplay) onReplay(); } }) : null].filter(Boolean) });
  return d;
}
