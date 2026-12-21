// Level 1 screens: Money, Marketing and Market.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { BUYERS } from '../data/buyers.js';
import { awarenessOfGroup, overallAwareness } from '../sim/meters.js';
import { formatMoney, formatMoneyShort, formatNumber } from '../core/format.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, statTile, toast, progress, popover, dialog, segmented, slider, toggle } from './kit.js';
import { RATINGS } from '../data/parts.js';
import { REGIONS_DATA } from '../data/regions.js';
import { RIVALS } from '../data/rivals.js';
import { REGION_IDS, regionOpen, coverage, regionBuyers, regionBudget, dealerInfo, entered, sellingIn } from '../sim/regions.js';
import { competition, activeRivals, rivalValue } from '../sim/rivals.js';
import { CHANNELS, TONES, channelOpen, campaignCost, adPreview, adInfo } from '../sim/marketing.js';
import { play } from '../core/audio.js';
import { brandValue, brandValueParts, overdraftWeeksLeft, buyBackPrice } from '../sim/money.js';
import { loanInfo, loanTerms } from '../sim/events.js';
import { teamInfo, teamPace, teamExperience, rivalPace, showInfo, rulePenalties } from '../sim/level4.js';
import { weekCosts } from '../sim/week.js';
import { buildingsPane } from './buildings.js';
import { watchableRaces } from './race.js';
import { ordersPane } from './orders.js';
import { portrait } from './portraits.js';

const head = (id, iconName) => h('header.screen-head', null, icon(iconName, 'screen-icon'),
  h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens[id].name }), h('p.screen-blurb', { text: STRINGS.screens[id].blurb })));

// A small bar chart of profit. Charts are always drawn in code.
function profitChart(rows) {
  const values = rows.map((r) => r.profit);
  const peak = Math.max(1, ...values.map(Math.abs));
  const w = 100 / Math.max(rows.length, 1);
  const bars = rows.map((r, i) => {
    const hgt = (Math.abs(r.profit) / peak) * 44;
    return `<rect x="${(i * w + w * 0.15).toFixed(2)}" y="${(r.profit >= 0 ? 50 - hgt : 50).toFixed(2)}" width="${(w * 0.7).toFixed(2)}" height="${Math.max(0.6, hgt).toFixed(2)}" rx="0.8" fill="${r.profit >= 0 ? 'var(--good)' : 'var(--bad)'}"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${STRINGS.money.chart}"><line x1="0" y1="50" x2="100" y2="50" stroke="#56628a" stroke-width="0.6"/>${bars}</svg>`;
}

export function createMoney({ store, onRescue, initialTab = null }) {
  const M = STRINGS.money;
  let borrow = null; // the amount chosen on the loan slider
  const render = (mode) => {
    const s = store.get();
    const rows = mode === 'weeks'
      ? s.ledger.weeks.slice(-12).map((w) => ({ label: t('money.weekLabel', { week: w.w }), income: w.income, costs: weekCosts(w), built: w.built }))
      : s.ledger.months.slice(-12).map((m) => ({ label: t('money.monthLabel', { year: Math.floor(m.m / 12) + 1, month: (m.m % 12) + 1 }), income: m.income, costs: m.costs, built: m.built }));
    for (const r of rows) r.profit = r.income - r.costs;
    if (!rows.length) return h('p.hint', { text: M.empty });
    const list = h('div.scroll.money-list');
    list.append(h('div.money-row.money-row-head', null, h('span'), h('span', { text: M.income }), h('span', { text: M.costs }), h('span', { text: M.profit })));
    for (const r of [...rows].reverse()) {
      list.append(h('div.money-row', null, h('span.money-when', { text: r.label }), h('span', { text: formatMoneyShort(r.income) }), h('span', { text: formatMoneyShort(r.costs) }),
        h(`strong.${r.profit >= 0 ? 'is-up' : 'is-down'}`, { text: formatMoneyShort(r.profit) })));
    }
    return h('div.money-pane', null, h('div.money-chart', { html: profitChart(rows) }), list);
  };
  // The screen is drawn again whenever the week, the cash or the overdraft changes, keeping the open tab.
  const el = h('div.screen.money');
  let tab = initialTab || 'weeks';
  let drawn = '';
  const keyOf = (st) => `${st.week}|${st.cash}|${JSON.stringify(st.money)}|${st.level}|${st.ledger.weeks.length}|${JSON.stringify(st.buildings)}`;
  let tabsHost = null;
  function build() {
  const s = store.get();
  drawn = keyOf(s);
  const last = s.ledger.weeks[s.ledger.weeks.length - 1];
  const month = s.ledger.months[s.ledger.months.length - 1];
  clear(el);
  el.append(head('money', 'money'),
    h('div.scroll.money-top', null, h('div.stat-grid.money-tiles', null,
      statTile({ label: M.cash, value: formatMoney(s.cash), iconName: 'cash' }),
      statTile({ label: M.lastWeek, value: last ? formatMoney(last.income - weekCosts(last)) : formatMoney(0) }),
      statTile({ label: M.thisMonth, value: month ? formatMoney(month.income - month.costs) : formatMoney(0) }),
      valueTile(s)),
    standing(s), loanCard(s)),
    tabsHost = tabs({ className: 'panel money-tabs', initial: tab, onChange: (id) => { tab = id; }, items: [{ id: 'weeks', label: M.weeks, render: () => render('weeks') }, { id: 'months', label: M.months, render: () => render('months') }, { id: 'buildings', label: STRINGS.buildings.tab, iconName: 'garage', render: () => buildingsPane(store) }] }),
    h('p.hint', { text: t('money.rentNote', { rent: formatMoney(B.garage.rent) }) }));
  }
  let seen = false;
  const stop = store.subscribe((st) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (keyOf(st) !== drawn) build();
  });
  build();
  return { el, leave() { stop(); return true; }, debug: { setTab: (id) => { tab = id; tabsHost.selectTab(id); return id; } } };

  // Brand value, with what it is made of one tap away.
  function valueTile(st) {
    const p = brandValueParts(st);
    const b = h('button.stat.money-value', { type: 'button' }, icon('star'), h('span.stat-text', null, h('span.stat-label', { text: M.brandValue }), h('span.stat-value', { text: formatMoney(brandValue(st)) })));
    b.addEventListener('click', () => {
      play('ui_open');
      popover(b, M.valueTitle, h('div', null,
        h('div.review-why', null, [['level', p.level], ['meters', p.meters], ['profit', p.profit]].map(([id, v]) => h('div.review-why-row', null, h('span', { text: t(`money.valueParts.${id}`, { level: st.level }) }), h('strong', { text: formatMoney(v) })))),
        h('p.popover-text', { text: M.valueNote })));
    });
    return b;
  }

  // The bank loan: borrow up to half the brand value, repaid weekly.
  function loanCard(st) {
    const L = STRINGS.loan;
    const box = h('section.money-alert.loan-card');
    const info = loanInfo(st, brandValue(st));
    box.append(h('span.mini-face', { html: portrait('banker', 'neutral') }), h('strong', { text: L.title }));
    if (st.money.loan) {
      const l = st.money.loan;
      box.append(h('span', { text: t('loan.current', { left: formatMoney(l.left), weekly: formatMoney(l.weekly) }) }),
        button({ label: t('loan.repay', { left: formatMoney(l.left) }), locked: st.cash < l.left, sound: null, className: 'loan-repay', onClick: () => {
          if (store.get().cash < l.left) { play('ui_denied'); toast(t('loan.cannotAfford', { cost: formatMoney(l.left) }), 'warn'); return; }
          play('cash_out'); store.dispatch({ type: 'repayLoan' }); toast(L.repaid, 'good');
        } }));
      return box;
    }
    if (info.reason === 'level') { box.append(h('span', { text: L.locked })); return box; }
    borrow = Math.min(info.max, borrow || Math.min(info.max, Math.max(B.loan.min, Math.round(info.max / 2 / B.loan.step) * B.loan.step)));
    const terms = h('span.loan-terms');
    const show = () => { const k = loanTerms(borrow); terms.textContent = t('loan.terms', { amount: formatMoney(k.amount), weekly: formatMoney(k.weekly), weeks: k.weeks, total: formatMoney(k.total) }); };
    box.append(h('span', { text: t('loan.text', { weeks: B.loan.weeks, pct: Math.round(B.loan.interest * 100) }) }),
      slider({ label: `${L.amount} (${t('loan.max', { amount: formatMoney(info.max) })})`, value: borrow, min: B.loan.step, max: info.max, step: B.loan.step, format: formatMoney, onInput: (v) => { borrow = v; show(); } }),
      terms,
      button({ label: L.take, variant: 'primary', locked: !info.ok, className: 'loan-take', onClick: () => {
        if (!loanInfo(store.get(), brandValue(store.get())).ok) { play('ui_denied'); return; }
        play('cash_big'); store.dispatch({ type: 'takeLoan', amount: borrow }); toast(L.taken, 'good');
      } }));
    show();
    return box;
  }

  // The overdraft, the rescue waiting to be chosen, and the investors' shares.
  function standing(st) {
    const rows = [];
    if (st.money.rescueDue && st.cash < 0) {
      rows.push(h('div.money-alert.is-bad', null, icon('warning'), h('span', { text: M.rescueDue }),
        button({ label: M.rescueOpen, variant: 'primary', className: 'money-rescue', onClick: () => onRescue() })));
    } else if (st.money.overdraft) {
      const weeks = overdraftWeeksLeft(st);
      rows.push(h('div.money-alert', null, h('span.mini-face', { html: portrait('banker', 'worried') }), h('span', { text: t('money.overdraft', { weeks: weeks === 1 ? M.weeksOne : t('money.weeksMany', { count: weeks }) }) })));
    }
    if (st.money.shares > 0) {
      const price = buyBackPrice(st);
      rows.push(h('div.money-alert', null, h('span.mini-face', { html: portrait('investor', 'neutral') }), h('span', { text: t('money.investors', { share: Math.round(B.money.shareOfProfit * 100 * st.money.shares) }) }),
        button({ label: t('money.buyBack', { cost: formatMoney(price) }), locked: st.cash < price, sound: null, className: 'money-buyback', onClick: () => {
          if (store.get().cash < price) { play('ui_denied'); toast(t('money.cannotAfford', { cost: formatMoney(price) }), 'warn'); return; }
          play('cash_big');
          store.dispatch({ type: 'buyBackShare' });
          toast(M.buyBackDone, 'good');
        } })));
    }
    return rows.length ? h('div.money-standing', null, rows) : null;
  }
}

export function createMarketing({ store, onWatchRace }) {
  const K = STRINGS.marketingScreen;
  const box = h('div.scroll.loop-list.mk-list');
  const el = h('div.screen.loop-screen', null, head('marketing', 'marketing'), box);
  const M = B.marketing;

  // ---- The Ad Maker: four steps, about eight choices on screen at a time ----
  function adMaker(channel) {
    const A = K.maker;
    const onSale = store.get().models.filter((m) => m.onSale);
    const ad = { channel, model: onSale.length === 1 ? onSale[0].id : null, group: null, message: null, tone: 'honest' };
    let step = ad.model ? 1 : 0;
    const body = h('div.mk-maker');
    const d = dialog({ title: t('marketingScreen.maker.title', { channel: K.channels[channel] }), wide: true, className: 'mk-dialog', body });
    const choice = (label, sub, active, onClick, extra = null, cls = '') => {
      const b = h(`button.mk-choice${active ? '.is-active' : ''}${cls}`, { type: 'button' }, h('span.mk-choice-main', null, h('strong', { text: label }), sub ? h('span.mk-choice-sub', { text: sub }) : null), extra);
      b.addEventListener('click', () => { play('ui_tap'); onClick(); });
      return b;
    };
    function render() {
      clear(body);
      const s = store.get();
      body.append(h('p.list-head', { text: t('marketingScreen.maker.step', { n: step + 1, name: A.steps[step] }) }));
      const grid = h('div.mk-grid');
      if (step === 0) {
        body.append(h('p', { text: A.car }));
        for (const m of onSale) grid.append(choice(m.name, `${formatMoney(m.price)} · ${STRINGS.bodies[m.design.body]}`, ad.model === m.id, () => { ad.model = m.id; step = 1; render(); }));
      } else if (step === 1) {
        body.append(h('p', { text: A.group }));
        const where = sellingIn(s);
        if (!ad.region || !where.includes(ad.region)) ad.region = 'portside';
        if (where.length > 1) body.append(h('div.row.mk-region-pick', null, h('span.field-label', { text: K.whereRegion }), segmented({ ariaLabel: K.whereRegion, value: ad.region, options: where.map((id) => ({ id, label: STRINGS.regions[id].name })), onChange: (id) => { ad.region = id; } })));
        for (const b of BUYERS) grid.append(choice(STRINGS.buyers[b.id], t('marketingScreen.maker.groupLikes', { list: b.likes.map((r) => STRINGS.ratings[r].toLowerCase()).join(', ') }), ad.group === b.id, () => { ad.group = b.id; step = 2; render(); }));
      } else if (step === 2) {
        body.append(h('p', { text: A.message }), h('p.hint', { text: A.messageNote }));
        const buyer = BUYERS.find((b) => b.id === ad.group);
        for (const r of RATINGS) {
          const p = adPreview(s, { ...ad, message: r });
          const tag = h(`span.mk-tag.is-${p.honesty}`, { text: `${p.rating} · ${A[p.honesty]}` });
          grid.append(choice(STRINGS.ratings[r], buyer.likes.includes(r) ? A.liked : '', ad.message === r, () => { ad.message = r; step = 3; render(); }, tag));
        }
      } else {
        body.append(h('p', { text: A.tone }));
        for (const tone of TONES) grid.append(choice(A.tones[tone], A.toneText[tone], ad.tone === tone, () => { ad.tone = tone; render(); }));
      }
      body.append(grid);
      if (step === 3) {
        const p = adPreview(s, ad);
        const car = s.models.find((m) => m.id === ad.model);
        const vars = { group: STRINGS.buyers[ad.group], rating: STRINGS.ratings[ad.message].toLowerCase(), car: car ? car.name : '' };
        body.append(h('p.mk-preview', { text: t('marketingScreen.maker.preview', { power: p.power.toFixed(1), group: vars.group, weeks: M.channels[channel].weeks }) }));
        if (p.honesty === 'overclaim') body.append(h('p.tk-warn', null, icon('warning'), h('span', { text: t('marketingScreen.maker.warnOverclaim', vars) })));
        else if (!p.liked) body.append(h('p.hint', { text: t('marketingScreen.maker.warnUnliked', vars) }));
      }
      const nav = h('div.row.mk-nav');
      if (step > 0) nav.append(button({ label: A.back, iconName: 'undo', onClick: () => { step -= 1; render(); } }));
      if (step === 3) {
        const cost = campaignCost(channel);
        nav.append(button({ label: t('marketingScreen.maker.launch', { cost: formatMoney(cost) }), variant: 'primary', sound: 'ad_launch', className: 'mk-launch', onClick: () => {
          const info = adInfo(store.get(), ad);
          if (info.reason === 'cash') { play('ui_denied'); toast(t('marketingScreen.maker.cannotAfford', { cost: formatMoney(cost) }), 'warn'); return; }
          if (!info.ok) { play('ui_denied'); toast(info.reason === 'full' ? K.full : K.needCar, 'warn'); return; }
          store.dispatch({ type: 'launchAd', ad });
          d.close(); toast(A.launched, 'good'); render2();
        } }));
      }
      body.append(nav);
    }
    render();
    return d;
  }

  function render2() {
    const s = store.get();
    clear(box);
    // Running campaigns
    const running = s.marketing.campaigns;
    box.append(h('section.panel.loop-card.mk-running', null,
      h('div.loop-card-head', null, icon('marketing', 'loop-icon'), h('h2.panel-title', { text: K.nowRunning })),
      running.length ? running.map((c) => {
        const car = s.models.find((m) => m.id === c.model);
        return h('div.mk-row', null, h('strong', { text: K.channels[c.channel] }),
          h('span.mk-row-text', { text: t('marketingScreen.adRow', { car: car ? car.name : '', group: STRINGS.buyers[c.group], message: STRINGS.ratings[c.message], weeks: c.weeksLeft }) }),
          h(`span.mk-tag.is-${c.honesty}`, { text: K.honesty[c.honesty] }));
      }) : h('p.hint', { text: K.noneRunning })));
    // Flyers: still one button.
    const flyersOn = s.flyers.weeksLeft > 0;
    box.append(h('section.panel.loop-card', null,
      h('div.loop-card-head', null, icon('marketing', 'loop-icon'), h('h2.panel-title', { text: K.flyers })),
      h('p', { text: t('marketingScreen.flyersText', { weeks: B.flyers.weeks }) }),
      h('div.field', null, h('span.field-label', { text: `${K.awareness}: ${Math.round(overallAwareness(s))}` }), progress(overallAwareness(s) / 100)),
      flyersOn ? h('p.chip', null, icon('check'), h('span', { text: t('marketingScreen.running', { weeks: s.flyers.weeksLeft }) }))
        : button({ label: t('marketingScreen.print', { cost: formatMoney(B.flyers.cost) }), variant: 'primary', sound: 'ad_launch', className: 'flyers-go', onClick: () => {
          if (store.get().cash < B.flyers.cost) { toast(t('marketingScreen.cannotAfford', { cost: formatMoney(B.flyers.cost) }), 'warn'); return; }
          store.dispatch({ type: 'buyFlyers' }); toast(K.printed, 'good'); render2();
        } })));
    // Paid channels
    for (const ch of CHANNELS) {
      const cfg = M.channels[ch];
      const open = channelOpen(s, ch);
      const live = running.find((c) => c.channel === ch);
      const card = h(`section.panel.loop-card${open ? '' : '.is-locked'}`, { data: { channel: ch } },
        h('div.loop-card-head', null, icon(open ? 'marketing' : 'lock', 'loop-icon'), h('h2.panel-title', { text: K.channels[ch] })),
        h('p', { text: K.channelText[ch] }),
        h('p.hint', { text: t('marketingScreen.channelMeta', { cost: formatMoney(campaignCost(ch)), weeks: cfg.weeks }) }));
      if (!open) card.append(h('p.hint', { text: t('locked', { level: cfg.level }) }));
      else if (live) card.append(h('p.chip', null, icon('check'), h('span', { text: t('marketingScreen.onAir', { weeks: live.weeksLeft }) })));
      else card.append(button({ label: K.makeAd, variant: 'primary', className: `mk-make mk-make-${ch}`, onClick: () => {
        const st = store.get();
        if (!st.models.some((m) => m.onSale)) { play('ui_denied'); toast(K.needCar, 'warn'); return; }
        if (st.marketing.campaigns.length >= M.campaignsMax) { play('ui_denied'); toast(K.full, 'warn'); return; }
        adMaker(ch);
      } }));
      box.append(card);
    }
    box.append(...level4Cards());
  }

  // ---- Level 4: the racing team and the auto show ----
  const pick = { car: null, budget: 1, stand: 'small', concept: false, design: null };
  function level4Cards() {
    const s = store.get();
    const L = STRINGS.level4;
    const open = s.level >= B.motorsport.level;
    const cars = s.models.filter((m) => m.onSale);
    if (!pick.car || !cars.some((m) => m.id === pick.car)) pick.car = cars.length ? cars[0].id : null;
    const carPick = () => (cars.length > 1 ? segmented({ ariaLabel: L.raceCar, value: String(pick.car), options: cars.map((m) => ({ id: String(m.id), label: m.name })), onChange: (id) => { pick.car = Number(id); render2(); } }) : null);
    // Motorsport
    const team = s.level4.team;
    const ms = h(`section.panel.loop-card.l4-card${open ? '' : '.is-locked'}`, { data: { card: 'motorsport' } },
      h('div.loop-card-head', null, icon(open ? 'star' : 'lock', 'loop-icon'), h('h2.panel-title', { text: L.motorsport })),
      h('p', { text: L.motorsportText }));
    if (!open) ms.append(h('p.hint', { text: L.locked }));
    else if (team) {
      const car = s.models.find((m) => m.id === team.model);
      ms.append(h('p.chip.l4-chip', null, icon('check'), h('span', { text: t('level4.entered', { model: car ? car.name : '', budget: L.budgets[team.budget], cost: formatMoney(B.motorsport.budgets[team.budget]) }) })));
      if (s.level4.season) {
        const season = s.level4.season;
        const last = season.races.length ? season.races[season.races.length - 1].n + 1 : 0;
        ms.append(h('p.hint', { text: t('level4.season', { year: season.year, done: last, total: B.motorsport.races }) }));
        const table = Object.entries(season.points).sort((x, y) => y[1] - x[1]).slice(0, 4);
        ms.append(h('div.l4-table', null, table.map(([id, pts], i) => h(`div.rk-row${id === 'player' ? '.is-me' : ''}`, null, h('strong.rk-pos', { text: String(i + 1) }), h('span.rk-name', { text: id === 'player' ? L.you : STRINGS.rivals[id].name }), h('span.rk-value', { text: String(pts) })))));
      }
      ms.append(h('p.hint', { text: t('level4.pace', { pace: Math.round(teamPace(s)), rival: Math.round(rivalPace(RIVALS[4], s.week)) }) }),
        h('p.hint', { text: t('level4.experience', { seasons: s.level4.seasons || 0, pace: teamExperience(s), max: B.motorsport.experienceMax }) }),
        button({ label: L.leave, className: 'btn-danger l4-leave', onClick: () => store.dispatch({ type: 'leaveTeam' }) }));
    } else if (!cars.length) ms.append(h('p.hint', { text: L.noCar }));
    else {
      ms.append(h('span.field-label', { text: L.raceCar }), carPick() || h('p.hint', { text: cars[0].name }),
        h('span.field-label', { text: `${L.budget} · ${t('level4.budgetCost', { cost: formatMoney(B.motorsport.budgets[pick.budget]) })}` }),
        segmented({ ariaLabel: L.budget, value: String(pick.budget), options: L.budgets.map((name, i) => ({ id: String(i), label: name })), onChange: (id) => { pick.budget = Number(id); render2(); } }),
        button({ label: t('level4.enter', { cost: formatMoney(B.motorsport.entry) }), variant: 'primary', className: 'l4-enter', onClick: () => {
          const info = teamInfo(store.get(), pick.car, pick.budget);
          if (!info.ok) { play('ui_denied'); if (info.reason === 'cash') toast(t('level4.cannotAfford', { cost: formatMoney(info.cost) }), 'warn'); return; }
          play('race_start'); store.dispatch({ type: 'enterTeam', model: pick.car, budget: pick.budget });
        } }));
    }
    // This season's races, each one can be watched again.
    const races = open ? watchableRaces(s) : [];
    if (races.length && onWatchRace) {
      const RS = STRINGS.race;
      ms.append(h('span.field-label', { text: RS.replays }), h('div.race-replays', null, races.slice(-8).map((r) => button({
        label: t('race.replayRow', { race: r.n + 1, result: r.pos === 1 ? RS.replayWin : r.pos ? t('race.replayPlaced', { posName: STRINGS.ordinals[r.pos] }) : RS.replayOut }),
        iconName: 'play', className: `race-watch race-watch-${r.index}`, onClick: () => onWatchRace(r.index) }))));
    }
    if (open && s.level4.titles) ms.append(h('p.hint', { text: t('level4.titles', { count: s.level4.titles }) }));
    // The auto show
    const year = Math.floor(s.week / B.weeksPerYear) + 1;
    const as = h(`section.panel.loop-card.l4-card${open ? '' : '.is-locked'}`, { data: { card: 'show' } },
      h('div.loop-card-head', null, icon(open ? 'star' : 'lock', 'loop-icon'), h('h2.panel-title', { text: L.autoShow })),
      h('p', { text: L.autoShowText }));
    if (!open) as.append(h('p.hint', { text: L.locked }));
    else if (s.level4.show) { const car = Number.isInteger(s.level4.show.design) ? s.designs.find((d) => d.id === s.level4.show.design) : s.models.find((m) => m.id === s.level4.show.model); as.append(h('p.chip.l4-chip', null, icon('check'), h('span', { text: t('level4.booked', { model: car ? car.name : '', stand: L.stands[s.level4.show.stand].toLowerCase() }) }))); }
    else if (s.level4.shows.includes(year) || s.week % B.weeksPerYear > B.autoShow.week) as.append(h('p.hint', { text: L.shown }));
    else if (!cars.length) as.append(h('p.hint', { text: L.noCar }));
    else {
      // At Level 5 a saved design can go on show as a concept car.
      const concepts = s.level >= B.maxLevel ? s.designs : [];
      if (concepts.length) as.append(h('div.row', null, toggle({ label: L.concept, value: !!pick.concept, onChange: (on) => { pick.concept = on; if (on && !concepts.some((d) => d.id === pick.design)) pick.design = concepts[0].id; render2(); } })));
      const conceptPick = pick.concept && concepts.length ? segmented({ ariaLabel: L.concept, value: String(pick.design), options: concepts.slice(0, 6).map((d) => ({ id: String(d.id), label: d.name })), onChange: (id) => { pick.design = Number(id); render2(); } }) : null;
      as.append(conceptPick || carPick() || h('p.hint', { text: cars[0].name }),
        segmented({ ariaLabel: L.autoShow, value: pick.stand, options: ['small', 'large'].map((id) => ({ id, label: L.stands[id] })), onChange: (id) => { pick.stand = id; render2(); } }),
        button({ label: t('level4.book', { stand: L.stands[pick.stand].toLowerCase(), cost: formatMoney(B.autoShow.stands[pick.stand]) }), variant: 'primary', className: 'l4-book', onClick: () => {
          const concept = !!(pick.concept && concepts.length);
          const which = concept ? pick.design : pick.car;
          const info = showInfo(store.get(), which, pick.stand, concept);
          if (!info.ok) { play('ui_denied'); if (info.reason === 'cash') toast(t('level4.cannotAfford', { cost: formatMoney(info.cost) }), 'warn'); return; }
          play('ad_launch'); store.dispatch({ type: 'bookShow', model: which, stand: pick.stand, concept });
        } }));
    }
    if (open && s.level4.shows.length) as.append(h('p.hint', { text: t('level4.showsDone', { count: s.level4.shows.length }) }));
    return [ms, as];
  }

  let drawn = '';
  const keyOf = (st) => JSON.stringify([st.marketing.campaigns, st.flyers, st.level, st.models.filter((m) => m.onSale).length, Math.round(overallAwareness(st)), st.level4.team, st.level4.season, st.level4.show, st.level4.shows.length, Math.floor(st.week / 4)]);
  let seen = false;
  const stop = store.subscribe((st) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (keyOf(st) !== drawn) { drawn = keyOf(st); render2(); }
  });
  drawn = keyOf(store.get());
  render2();
  return { el, leave() { stop(); return true; }, debug: { adMaker } };
}

export function createMarket({ store, onDesign, initialTab = null }) {
  const K = STRINGS.marketScreen;
  const state = () => store.get();
  // Special orders lead once they have started (Level 2).
  let tab = initialTab || (state().level >= B.orders.level ? 'orders' : 'regions');
  let buyerRegion = 'portside';
  const panes = { orders: h('div.mk-orders'), regions: h('div.scroll.loop-list.loop-grid.mk-pane'), buyers: h('div.mk-buyers'), rivals: h('div.scroll.loop-list.loop-grid.mk-pane'), rankings: h('div.scroll.loop-list.mk-pane') };
  const tabsHost = tabs({ className: 'panel market-tabs', initial: tab, onChange: (id) => { tab = id; render(); }, items: [
    { id: 'orders', label: K.tabs.orders, iconName: 'goal', render: () => panes.orders },
    { id: 'regions', label: K.tabs.regions, iconName: 'market', render: () => panes.regions },
    { id: 'buyers', label: K.tabs.buyers, iconName: 'thumb_up', render: () => panes.buyers },
    { id: 'rivals', label: K.tabs.rivals, iconName: 'car_designer', render: () => panes.rivals },
    { id: 'rankings', label: K.tabs.rankings, iconName: 'star', render: () => panes.rankings },
  ] });
  const el = h('div.screen.market', null, h('header.screen-head', null, icon('market', 'screen-icon'), h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens.market.name }), h('p.screen-blurb', { text: K.intro }))), tabsHost);

  function closeDialog(id) {
    const d = dialog({ title: K.closeTitle, body: h('p.dialog-text', { text: K.closeText }),
      actions: [button({ label: K.keep, onClick: () => d.close() }), button({ label: K.closeYes, className: 'btn-danger mk-close-yes', onClick: () => { d.close(); store.dispatch({ type: 'closeDealer', region: id }); } })] });
  }

  function rulesCard(s) {
    const L = STRINGS.level4;
    const card = h('section.panel.loop-card.rg-rules', null,
      h('div.loop-card-head', null, s.level >= B.rules.level ? h('span.mini-face', { html: portrait('inspector', rulePenalties(s).models.length ? 'worried' : 'neutral'), title: STRINGS.cast.inspector }) : icon('lock', 'loop-icon'), h('h2.panel-title', { text: L.rules })),
      h('p', { text: t('level4.rulesText', { fine: formatMoney(B.rules.fine) }) }));
    if (!s.level4.rules.length) card.append(h('p.hint', { text: L.rulesNone }));
    for (const r of s.level4.rules) {
      const live = s.week >= r.from;
      const yr = Math.floor(r.from / B.weeksPerYear) + 1; const mo = Math.floor((r.from % B.weeksPerYear) / B.weeksPerMonth) + 1;
      card.append(h('p.hint', { text: `${t('level4.rule', { rating: STRINGS.ratings[r.rating], min: r.min })} · ${live ? L.ruleLive : t('level4.ruleFrom', { year: yr, month: mo })}` }));
    }
    const pen = rulePenalties(s);
    if (pen.models.length) card.append(h('p.tk-warn', null, icon('warning'), h('span', { text: t('level4.breaking', { count: pen.models.length }) })));
    return card;
  }

  function regionsPane() {
    const s = state();
    const box = clear(panes.regions);
    if (s.level >= B.rules.level) box.append(rulesCard(s));
    for (const r of REGIONS_DATA) {
      const T = STRINGS.regions[r.id];
      const open = regionOpen(s, r.id);
      const d = r.home ? null : s.regions.dealers[r.id];
      const buyers = BUYERS.reduce((n, b) => n + regionBuyers(r.id, b.id), 0);
      const aw = s.meters.awareness[r.id] ? Math.round(Object.values(s.meters.awareness[r.id]).reduce((a, b) => a + b, 0) / BUYERS.length) : 0;
      const card = h(`section.panel.loop-card.rg-card${open ? '' : '.is-locked'}`, { data: { region: r.id } },
        h('div.loop-card-head', null, icon(open ? 'market' : 'lock', 'loop-icon'), h('h2.panel-title', { text: T.name })),
        h('p', { text: T.text }),
        h('p.hint', { text: `${t('marketScreen.buyersHere', { count: Math.round(buyers) })} · ${t('marketScreen.soldHere', { count: formatNumber(s.regions.sold[r.id] || 0) })}` }));
      if (r.home) card.append(h('p.hint', { text: K.home }));
      if (s.meters.awareness[r.id]) card.append(h('div.field', null, h('span.field-label', { text: t('marketScreen.awarenessHere', { value: aw }) }), progress(aw / 100)));
      const war = s.rivals.war[r.id];
      if (war > 0) card.append(h('p.tk-warn', null, icon('warning'), h('span', { text: t('marketScreen.war', { region: T.name, pct: Math.round(war * 100) }) })));
      if (!r.home) {
        if (!open) card.append(h('p.hint', { text: r.after ? K.sunreachLocked : t('marketScreen.regionLocked', { level: r.level }) }));
        else {
          const info = dealerInfo(s, r.id);
          card.append(h('p.hint', { text: `${d.open ? t('marketScreen.dealers', { count: d.open }) : K.dealersNone} · ${t('marketScreen.reach', { pct: Math.round(coverage(s, r.id) * 100) })} · ${t('marketScreen.upkeep', { cost: formatMoney(r.dealer.upkeep) })}` }),
            h('div.row.st-buttons', null,
              info.reason === 'max' ? h('p.hint', { text: K.maxDealers }) : button({ label: t(info.reopen ? 'marketScreen.reopenDealer' : 'marketScreen.openDealer', { cost: formatMoney(info.cost) }), variant: 'primary', locked: !info.ok, sound: null, className: `rg-open rg-open-${r.id}`, onClick: () => {
                const now = dealerInfo(state(), r.id);
                if (!now.ok) { play('ui_denied'); if (now.reason === 'cash') toast(t('marketScreen.cannotAfford', { cost: formatMoney(now.cost) }), 'warn'); return; }
                play('dealer_open'); store.dispatch({ type: 'openDealer', region: r.id }); toast(K.opened, 'good');
              } }),
              d.open ? button({ label: K.closeDealer, className: `btn-danger rg-close-${r.id}`, onClick: () => closeDialog(r.id) }) : null));
        }
      }
      box.append(card);
    }
  }

  function buyersPane() {
    const s = state();
    const box = clear(panes.buyers);
    const regions = REGION_IDS.filter((id) => entered(s, id));
    if (!regions.includes(buyerRegion)) buyerRegion = 'portside';
    if (regions.length > 1) box.append(h('div.row.mk-region-pick', null, h('span.field-label', { text: K.region }), segmented({ ariaLabel: K.region, value: buyerRegion, options: regions.map((id) => ({ id, label: STRINGS.regions[id].name })), onChange: (id) => { buyerRegion = id; buyersPane(); } })));
    const grid = h('div.scroll.loop-list.loop-grid.mk-pane');
    const area = s.meters.awareness[buyerRegion] || {};
    for (const b of BUYERS) {
      const comp = competition(s, buyerRegion, b.id);
      grid.append(h('section.panel.loop-card', null,
        h('div.loop-card-head', null, h('span.mini-face', { html: portrait(`buyer_${b.id}`, (s.meters.reputation[b.id] || 0) >= 50 ? 'happy' : 'neutral') }), h('h2.panel-title', { text: STRINGS.buyers[b.id] })),
        h('p', { text: t('marketScreen.budget', { low: formatMoney(b.budget[0] * regionBudget(buyerRegion)), high: formatMoney(b.budget[1] * regionBudget(buyerRegion)) }) }),
        h('p.hint', { text: `${K.likes}: ${b.likes.map((r) => STRINGS.ratings[r]).join(', ')}` }),
        h('p.hint', { text: t('marketScreen.perMonth', { count: regionBuyers(buyerRegion, b.id) }) }),
        comp.rival ? h('p.hint', { text: t('pricing.reasons.rival', { group: STRINGS.buyers[b.id], rival: STRINGS.rivals[comp.rival].name }) }) : null,
        h('div.row', null, h('span.chip', { text: t('marketScreen.aware', { value: Math.round(area[b.id] || 0) }) }), h('span.chip', { text: t('marketScreen.rep', { value: Math.round(s.meters.reputation[b.id]) }) }))));
    }
    box.append(grid);
  }

  function rivalsPane() {
    const s = state();
    const box = clear(panes.rivals);
    box.append(h('p.sup-intro', { text: K.rivalsIntro }));
    for (const r of RIVALS) {
      const T = STRINGS.rivals[r.id];
      const active = REGION_IDS.some((id) => entered(s, id) && activeRivals(s, id).includes(r));
      const best = Object.keys(r.fit).sort((a, b) => r.fit[b] - r.fit[a]).map((g) => STRINGS.buyers[g]).join(', ');
      box.append(h(`section.panel.loop-card${active ? '.is-active' : ''}`, { data: { rival: r.id } },
        h('div.loop-card-head', null, icon('car_designer', 'loop-icon'), h('h2.panel-title', { text: T.name })),
        h('p', { text: T.motto }),
        h('p.hint', { text: t('marketScreen.rivalBest', { list: best }) }),
        h('p.hint', { text: `${t('marketScreen.rivalHome', { region: STRINGS.regions[r.home].name })} · ${t('marketScreen.rivalValue', { value: formatMoneyShort(rivalValue(s, r.id)) })}` }),
        h(`p.chip${active ? '.mk-active' : ''}`, null, icon(active ? 'warning' : 'check'), h('span', { text: active ? K.rivalsActive : K.rivalsQuiet }))));
    }
  }

  function rankingsPane() {
    const s = state();
    const box = clear(panes.rankings);
    box.append(h('p.sup-intro', { text: K.rankingsIntro }));
    const r = s.rivals.rankings;
    if (!r) { box.append(h('p.hint', { text: K.rankingsNone })); return; }
    const table = h('section.panel.loop-card.rk-table', null, h('h2.panel-title', { text: t('marketScreen.rankingsYear', { year: r.year }) }));
    r.list.forEach((row, i) => {
      const me = row.id === 'player';
      table.append(h(`div.rk-row${me ? '.is-me' : ''}`, null, h('strong.rk-pos', { text: String(i + 1) }), h('span.rk-name', { text: me ? `${s.brand.name} (${K.you})` : STRINGS.rivals[row.id].name }), h('span.rk-value', { text: formatMoneyShort(row.value) })));
    });
    box.append(table);
    const best = s.rivals.ranks.reduce((m, x) => Math.min(m, x.rank), 99);
    if (best < 99) box.append(h('p.hint', { text: t('marketScreen.yourBest', { rank: best }) }));
    if (s.level >= B.awards.level) {
      const L = STRINGS.level4;
      const won = s.level4.awards.map((x) => `${L.awardNames[x.id]} (${t('dateYear', { year: x.year })})`);
      box.append(h('section.panel.loop-card.rk-table', null, h('div.loop-card-head', null, icon('star', 'loop-icon'), h('h2.panel-title', { text: L.awards })),
        h('p', { text: L.awardsText }), h('p.hint', { text: won.length ? t('level4.awardsWon', { list: won.slice(-6).join(', ') }) : L.awardsNone })));
    }
  }

  function render() {
    if (tab === 'orders') clear(panes.orders).append(ordersPane(store, { onDesign }));
    else if (tab === 'regions') regionsPane();
    else if (tab === 'buyers') buyersPane();
    else if (tab === 'rivals') rivalsPane();
    else rankingsPane();
  }
  let drawn = '';
  const keyOf = (st) => JSON.stringify([st.orders, st.models.length, st.regions, st.rivals.war, st.rivals.rankings ? st.rivals.rankings.year : 0, st.level, Math.floor(st.cash / 5000), Object.keys(st.meters.awareness).length, Math.floor(st.week / 4), st.level4.rules.length, st.level4.awards.length]);
  let seen = false;
  const stop = store.subscribe((st) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (keyOf(st) !== drawn) { drawn = keyOf(st); render(); }
  });
  drawn = keyOf(state());
  render();
  return { el, leave() { stop(); return true; }, debug: { setTab: (id) => { tabsHost.selectTab(id); return id; } } };
}
