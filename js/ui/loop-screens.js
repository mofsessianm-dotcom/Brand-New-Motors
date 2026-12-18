// Level 1 screens: Money, Marketing and Market.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { BUYERS } from '../data/buyers.js';
import { awarenessOfGroup, overallAwareness } from '../sim/meters.js';
import { formatMoney, formatMoneyShort } from '../core/format.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, statTile, toast, progress, popover, dialog } from './kit.js';
import { RATINGS } from '../data/parts.js';
import { CHANNELS, TONES, channelOpen, campaignCost, adPreview, adInfo } from '../sim/marketing.js';
import { play } from '../core/audio.js';
import { brandValue, brandValueParts, overdraftWeeksLeft, buyBackPrice } from '../sim/money.js';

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

export function createMoney({ store, onRescue }) {
  const M = STRINGS.money;
  const render = (mode) => {
    const s = store.get();
    const rows = mode === 'weeks'
      ? s.ledger.weeks.slice(-12).map((w) => ({ label: t('money.weekLabel', { week: w.w }), income: w.income, costs: w.parts + w.fixed + w.marketing + (w.other || 0) + (w.warranty || 0) + (w.investors || 0), built: w.built }))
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
  let tab = 'weeks';
  let drawn = '';
  const keyOf = (st) => `${st.week}|${st.cash}|${JSON.stringify(st.money)}|${st.level}|${st.ledger.weeks.length}`;
  function build() {
  const s = store.get();
  drawn = keyOf(s);
  const last = s.ledger.weeks[s.ledger.weeks.length - 1];
  const month = s.ledger.months[s.ledger.months.length - 1];
  clear(el);
  el.append(head('money', 'money'),
    h('div.scroll.money-top', null, h('div.stat-grid.money-tiles', null,
      statTile({ label: M.cash, value: formatMoney(s.cash), iconName: 'cash' }),
      statTile({ label: M.lastWeek, value: last ? formatMoney(last.income - last.parts - last.fixed - last.marketing - (last.other || 0) - (last.warranty || 0) - (last.investors || 0)) : formatMoney(0) }),
      statTile({ label: M.thisMonth, value: month ? formatMoney(month.income - month.costs) : formatMoney(0) }),
      valueTile(s)),
    standing(s)),
    tabs({ className: 'panel money-tabs', initial: tab, onChange: (id) => { tab = id; }, items: [{ id: 'weeks', label: M.weeks, render: () => render('weeks') }, { id: 'months', label: M.months, render: () => render('months') }] }),
    h('p.hint', { text: t('money.rentNote', { rent: formatMoney(B.garage.rent) }) }));
  }
  let seen = false;
  const stop = store.subscribe((st) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (keyOf(st) !== drawn) build();
  });
  build();
  return { el, leave() { stop(); return true; } };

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

  // The overdraft, the rescue waiting to be chosen, and the investors' shares.
  function standing(st) {
    const rows = [];
    if (st.money.rescueDue && st.cash < 0) {
      rows.push(h('div.money-alert.is-bad', null, icon('warning'), h('span', { text: M.rescueDue }),
        button({ label: M.rescueOpen, variant: 'primary', className: 'money-rescue', onClick: () => onRescue() })));
    } else if (st.money.overdraft) {
      const weeks = overdraftWeeksLeft(st);
      rows.push(h('div.money-alert', null, icon('warning'), h('span', { text: t('money.overdraft', { weeks: weeks === 1 ? M.weeksOne : t('money.weeksMany', { count: weeks }) }) })));
    }
    if (st.money.shares > 0) {
      const price = buyBackPrice(st);
      rows.push(h('div.money-alert', null, icon('market'), h('span', { text: t('money.investors', { share: Math.round(B.money.shareOfProfit * 100 * st.money.shares) }) }),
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

export function createMarketing({ store }) {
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
  }

  let drawn = '';
  const keyOf = (st) => JSON.stringify([st.marketing.campaigns, st.flyers, st.level, st.models.filter((m) => m.onSale).length, Math.round(overallAwareness(st))]);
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

export function createMarket({ store }) {
  const K = STRINGS.marketScreen;
  const s = store.get();
  const box = h('div.scroll.loop-list.loop-grid');
  for (const b of BUYERS) {
    box.append(h('section.panel.loop-card', null,
      h('h2.panel-title', { text: STRINGS.buyers[b.id] }),
      h('p', { text: t('marketScreen.budget', { low: formatMoney(b.budget[0]), high: formatMoney(b.budget[1]) }) }),
      h('p.hint', { text: `${K.likes}: ${b.likes.map((r) => STRINGS.ratings[r]).join(', ')}` }),
      h('p.hint', { text: t('marketScreen.perMonth', { count: b.portside }) }),
      h('div.row', null, h('span.chip', { text: t('marketScreen.aware', { value: Math.round(awarenessOfGroup(s, b.id)) }) }), h('span.chip', { text: t('marketScreen.rep', { value: Math.round(s.meters.reputation[b.id]) }) }))));
  }
  return { el: h('div.screen.loop-screen', null, h('header.screen-head', null, icon('market', 'screen-icon'), h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens.market.name }), h('p.screen-blurb', { text: K.intro }))), box) };
}
