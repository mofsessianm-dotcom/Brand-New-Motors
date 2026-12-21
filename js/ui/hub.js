// The garage hub: the scene, the doors to every other screen, the goals and the news.
import { STRINGS, t } from '../data/strings.js';
import { SCREENS } from '../data/screens.js';
import { GOALS } from '../data/goals.js';
import { goalsForLevel, goalProgress } from '../sim/goals.js';
import { formatMoney, formatNumber, formatDate } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { tabs, toast, progress, button } from './kit.js';
import { garageScene } from './scene-garage.js';
import { BALANCE as B } from '../data/balance.js';
import { brandHexes, dateOf } from '../sim/state.js';
import { garageCapacity, upgradeInfo } from '../sim/reduce.js';
import { renderCar } from './car.js';
import { lineOfModel, finishedOf, backlogOf } from '../sim/factory.js';
import { TESTS } from '../data/faults.js';
import { challengeProgress } from '../sim/legend.js';
import { targetProgress } from '../sim/targets.js';
import { getSvg } from '../core/assets.js';
import { doorArt } from './door-art.js';
import { heroDesign } from './home.js';
import { nextStep } from '../sim/advice.js';
import { adviceText, adviceInBar, tourEntry } from './guide.js';
import { hubOrderCard, customerName } from './orders.js';
import { mechanicFigure, quipFor, weatherFor } from './garage-life.js';

export function goalText(goal) {
  const target = goal.cash ? formatMoney(goal.target) : formatNumber(goal.target || 0);
  return t(`goals.${goal.id}`, { target });
}

// A monthly target as a sentence: "Sell 6 cars this month".
export function targetText(kind, goal) {
  const g = kind === 'profit' ? formatMoney(goal) : kind === 'awareness' ? String(goal) : formatNumber(goal);
  return t(`targets.kinds.${kind}`, { goal: g });
}

// The Road to Legend: five stops, the current one lit, and what the next level opens.
export function roadToLegend(s) {
  const R = STRINGS.road;
  const stops = [1, 2, 3, 4, 5].map((lv) => h(`span.road-stop${lv < s.level ? '.is-past' : lv === s.level ? '.is-now' : ''}`, { title: STRINGS.levelNames[lv] },
    h('span.road-pip', { text: String(lv) })));
  return h('div.road', null,
    h('div.road-head', null, h('strong.road-title', { text: R.title }), h('span.road-now', { text: t('road.now', { level: s.level, name: STRINGS.levelNames[s.level] }) })),
    h('div.road-track', null, ...stops),
    h('p.road-next', { text: s.level < B.maxLevel ? t('road.next', { unlocks: R.unlocks[s.level + 1] }) : R.last }));
}

export function newsText(item) {
  const params = { ...item.params };
  if (item.key === 'target_met') params.targetText = targetText(params.target, params.goal);
  if (params.goal) {
    const goal = GOALS.find((g) => g.id === params.goal);
    params.goalText = goal ? goalText(goal) : '';
  }
  if (params.a && STRINGS.focus[params.a]) params.aName = STRINGS.focus[params.a].name;
  if (params.b && STRINGS.focus[params.b]) params.bName = STRINGS.focus[params.b].name;
  if (typeof params.cost === 'number') params.cost = formatMoney(params.cost);
  if (typeof params.cash === 'number') params.cash = formatMoney(params.cash);
  if (params.station && STRINGS.factory.stations[params.station]) params.stationName = STRINGS.factory.stations[params.station];
  if (params.slot && STRINGS.slots[params.slot]) params.slotName = STRINGS.slots[params.slot].toLowerCase();
  if (params.test && STRINGS.track.tests[params.test]) params.testName = STRINGS.track.tests[params.test].name;
  if (item.key === 'review_out') params.magazine = STRINGS.review.magazine;
  if (params.channel && STRINGS.marketingScreen.channels[params.channel]) params.channelName = STRINGS.marketingScreen.channels[params.channel].toLowerCase();
  if (params.group && STRINGS.buyers[params.group]) params.groupName = STRINGS.buyers[params.group];
  if (params.customer) params.customerName = customerName(params.customer);
  if (params.building && STRINGS.buildings.names[params.building]) params.buildingName = STRINGS.buildings.names[params.building];
  if (params.trophy && STRINGS.trophies.names[params.trophy]) params.trophyName = STRINGS.trophies.names[params.trophy];
  if (params.event && STRINGS.events[params.event]) { params.eventTitle = STRINGS.events[params.event].title; params.eventResult = STRINGS.events[params.event].done[params.option] || ''; }
  if (typeof params.weekly === 'number') params.weekly = formatMoney(params.weekly);
  if (Number.isInteger(params.pos)) params.posName = STRINGS.ordinals[params.pos] || String(params.pos);
  if (params.award && STRINGS.level4.awardNames[params.award]) params.awardName = STRINGS.level4.awardNames[params.award];
  if (params.rating && STRINGS.ratings[params.rating]) params.ratingName = STRINGS.ratings[params.rating];
  if (params.region && STRINGS.regions[params.region]) params.regionName = STRINGS.regions[params.region].name;
  if (params.rival && STRINGS.rivals[params.rival]) { params.rivalName = STRINGS.rivals[params.rival].name; if (Number.isInteger(params.car)) params.carName = STRINGS.rivals[params.rival].cars[params.car]; }
  if (params.team && STRINGS.staff.teams[params.team]) params.teamName = STRINGS.staff.teams[params.team];
  if (params.star && STRINGS.stars[params.star]) { params.starName = STRINGS.stars[params.star].name; params.starRole = STRINGS.stars[params.star].role.toLowerCase(); }
  if (params.branch && STRINGS.research.branches[params.branch]) params.branchName = STRINGS.research.branches[params.branch];
  if (params.supplier && STRINGS.suppliers[params.supplier]) params.supplierName = STRINGS.suppliers[params.supplier];
  if (params.part && STRINGS.parts[params.part]) params.partName = STRINGS.parts[params.part].toLowerCase();
  return t(`news.${item.key}`, params);
}

export function createHub({ store, onOpen, onEditBrand, onOpenModel, onPlay, onOpenOrders, onOpenTrophies, onOpenShowroom }) {
  const sceneArt = h('div.hub-scene-art');
  const editBtn = button({ iconName: 'edit', variant: 'round', title: STRINGS.brandEdit.button, onClick: onEditBrand, className: 'sign-edit' });
  // The car on the lift opens the showroom, with that car on show.
  const liftCar = h('button.hub-lift-car', { type: 'button', hidden: true });
  liftCar.addEventListener('click', () => { play('ui_open'); if (onOpenShowroom) onOpenShowroom(Number(liftCar.dataset.model)); });
  // The trophy cabinet opens from the shelves (or the corner of the scene when there is no room for them).
  const trophyCountEl = h('span.trophy-count');
  const trophyBtn = h('button.trophy-btn', { type: 'button', title: STRINGS.trophies.title, 'aria-label': STRINGS.trophies.title }, icon('trophy'), trophyCountEl);
  trophyBtn.addEventListener('click', () => { play('ui_open'); if (onOpenTrophies) onOpenTrophies(); });
  // Sam the mechanic stands by the lift; every tap brings a one-liner in a speech bubble.
  const mech = h('button.hub-mech', { type: 'button', hidden: true, title: STRINGS.cast.chat, 'aria-label': STRINGS.cast.chat });
  const bubble = h('p.hub-bubble', { hidden: true, role: 'status' });
  let quipCount = 0; let bubbleTimer = 0;
  function placeBubble() {
    const r = scene.getBoundingClientRect(); const m = mech.getBoundingClientRect();
    const bw = Math.min(17 * parseFloat(getComputedStyle(bubble).fontSize || '16'), r.width - 16);
    bubble.style.width = `${bw}px`;
    bubble.style.left = `${Math.max(8, Math.min(r.width - bw - 8, m.left - r.left + m.width / 2 - 26))}px`;
    bubble.style.top = `${Math.max(6, m.top - r.top - bubble.offsetHeight - 8)}px`;
  }
  mech.addEventListener('click', () => {
    play('ui_tap');
    bubble.textContent = quipFor(store.get(), quipCount);
    quipCount += 1;
    bubble.hidden = false;
    bubble.classList.remove('is-in'); void bubble.offsetWidth; bubble.classList.add('is-in');
    placeBubble();
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { bubble.hidden = true; }, 5000);
  });
  const scene = h('div.hub-scene', null, sceneArt, liftCar, mech, editBtn, trophyBtn, bubble);
  const tiles = h('nav.hub-tiles');
  const goalsList = h('div.scroll.goal-list');
  const newsList = h('div.scroll.news-list');
  const carsList = h('div.scroll.cars-list');
  const side = tabs({
    className: 'hub-side panel',
    items: [
      { id: 'cars', label: STRINGS.showroom.tab, iconName: 'car_designer', render: () => carsList },
      { id: 'goals', label: STRINGS.hub.goals, iconName: 'goal', render: () => goalsList },
      { id: 'news', label: STRINGS.hub.news, iconName: 'news', render: () => newsList },
    ],
    initial: 'goals',
  });
  const el = h('div.screen.hub', null, scene, tiles, side);

  const tileButtons = new Map();
  for (const sc of SCREENS) {
    if (sc.id === 'hub') continue;
    const lockIcon = icon('lock', 'tile-lock');
    // A picture for the door, unless an icon file has been supplied for it.
    const art = getSvg('icons', sc.icon) ? icon(sc.icon, 'tile-icon') : h('span.icon.tile-icon.tile-art', { data: { door: sc.id } });
    const b = h('button.tile', { type: 'button', data: { screen: sc.id } }, art, h('span.tile-label', { text: STRINGS.screens[sc.id].name }), lockIcon);
    b.addEventListener('click', () => {
      if (store.get().level < sc.level) {
        play('ui_denied');
        toast(`${STRINGS.screens[sc.id].name}: ${t('locked', { level: sc.level })}`, 'warn');
      } else {
        play('ui_tap');
        onOpen(sc.id);
      }
    });
    tileButtons.set(sc.id, b);
    tiles.append(b);
  }

  let sceneKey = '';
  let lastBuilt = null;
  function drawScene() {
    const r = scene.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const s = store.get();
    const working = s.models.find((m) => m.queue.length) || s.models[s.models.length - 1] || null;
    mech.classList.toggle('is-working', s.models.some((m) => m.queue.length > 0));
    const key = `${Math.round(r.width)}x${Math.round(r.height)}|${s.brand.name}|${JSON.stringify(s.brand.logo)}|${s.brand.colours}|${working ? JSON.stringify(working.design) : ''}|${s.trophies ? Object.keys(s.trophies.earned).length : 0}|${weatherFor(dateOf(s.week).month)}`;
    if (key === sceneKey) return;
    sceneKey = key;
    const built = garageScene(Math.round(r.width), Math.round(r.height), s);
    lastBuilt = built;
    sceneArt.innerHTML = built.svg;
    // The edit button sits beside the sign, or under its right end when there is no room beside it.
    const size = editBtn.offsetWidth || 44;
    const gap = 6;
    let left = built.sign.x + built.sign.w + gap;
    let top = built.sign.y + built.sign.h / 2 - size / 2;
    if (left + size > r.width - gap) { left = Math.min(r.width - size - gap, built.sign.x + built.sign.w - size); top = built.sign.y + built.sign.h + gap; }
    editBtn.style.left = `${Math.max(gap, left)}px`;
    editBtn.style.top = `${Math.max(gap, Math.min(r.height - size - gap, top))}px`;
    // The trophy button sits on the shelves, or in the bottom left corner.
    trophyCountEl.textContent = String(s.trophies ? Object.keys(s.trophies.earned).length : 0);
    const tbH = trophyBtn.offsetHeight || 44; const tbW = trophyBtn.offsetWidth || 44;
    if (built.shelves) { trophyBtn.style.left = `${Math.max(gap, built.shelves.x + built.shelves.w / 2 - tbW / 2)}px`; trophyBtn.style.top = `${Math.max(gap, built.shelves.y - tbH - 4)}px`; }
    else { trophyBtn.style.left = `${gap}px`; trophyBtn.style.top = `${Math.max(gap, r.height - tbH - gap)}px`; }
    // The car being built, or the latest model, sits on the lift.
    liftCar.hidden = !working;
    if (working) {
      const w = Math.min(built.lift.w * 1.08, r.width * 0.55);
      liftCar.style.width = `${w}px`;
      liftCar.style.left = `${built.lift.x + built.lift.w / 2 - w / 2}px`;
      liftCar.style.bottom = `${r.height - built.lift.top}px`;
      liftCar.innerHTML = renderCar(working.design, { colours: brandHexes(s), logo: s.brand.logo, fit: true, ground: false, title: working.name });
      liftCar.dataset.model = String(working.id);
      liftCar.setAttribute('aria-label', t('showroomHall.liftHint', { model: working.name }));
      liftCar.title = t('showroomHall.liftHint', { model: working.name });
    }
    // Sam stands on the floor just left of the car on the lift, about as tall beside it as a person would
    // be, never over the car or the trophy button (both can be tapped). With no room, Sam stays out of sight.
    const carW = Math.min(built.lift.w * 1.08, r.width * 0.55);
    const carLeft = built.lift.x + built.lift.w / 2 - carW / 2;
    const figH = Math.min(r.height * 0.5, carW * 0.46);
    const boxW = Math.max(44, (figH * 40) / 84);
    const boxLeft = carLeft - boxW - 2;
    const boxBottom = Math.max(2, r.height - built.lift.top - r.height * 0.045);
    const boxTop = r.height - boxBottom - figH;
    const tb = { left: parseFloat(trophyBtn.style.left) || 0, top: parseFloat(trophyBtn.style.top) || 0, w: tbW, h: tbH };
    const hitsTrophy = boxLeft < tb.left + tb.w && boxLeft + boxW > tb.left && boxTop < tb.top + tb.h && boxTop + figH > tb.top;
    mech.hidden = boxLeft < 2 || figH < 44 || hitsTrophy;
    if (!mech.hidden) {
      mech.innerHTML = mechanicFigure(brandHexes(s));
      mech.style.height = `${figH}px`; mech.style.width = `${boxW}px`;
      mech.style.left = `${boxLeft}px`;
      mech.style.bottom = `${boxBottom}px`;
    } else bubble.hidden = true;
  }
  new ResizeObserver(drawScene).observe(scene);

  // The showroom shelf: every model launched, and what the garage can build.
  let lastCars = null;
  function renderCars(s) {
    clear(carsList);
    const R = STRINGS.showroom;
    if (s.models.length) carsList.append(button({ label: STRINGS.showroomHall.openLong, iconName: 'star', className: 'cars-showroom', onClick: () => { if (onOpenShowroom) onOpenShowroom(null); } }));
    if (!s.models.length) carsList.append(h('p.list-head', { text: R.empty }));
    if (s.prototype) {
      const p = s.prototype;
      const b = h('button.shelf-car.shelf-proto', { type: 'button' },
        h('span.shelf-art', { html: renderCar(p.design, { colours: brandHexes(s), logo: s.brand.logo, fit: true, ground: false }) }),
        h('span.shelf-main', null, h('strong.shelf-name', { text: `${p.name} · ${R.prototype}` }),
          h('span.shelf-sub', { text: R.prototypeSub }),
          h('span.shelf-sub', { text: t('showroom.prototypeTests', { done: p.done.length, total: TESTS.length }) })),
        icon('next'));
      b.addEventListener('click', () => { play('ui_tap'); onOpen('track'); });
      carsList.append(b);
    }
    for (const m of s.models) {
      const b = h(`button.shelf-car${m.onSale ? '' : '.is-off'}`, { type: 'button' },
        h('span.shelf-art', { html: renderCar(m.design, { colours: brandHexes(s), logo: s.brand.logo, fit: true, ground: false }) }),
        h('span.shelf-main', null, h('strong.shelf-name', { text: m.name }),
          h('span.shelf-sub', { text: `${formatMoney(m.price)} · ${t('showroom.sold', { count: m.sold })}` }),
          h('span.shelf-sub', { text: !m.onSale ? R.offSale : lineOfModel(s, m.id) ? t('showroom.lineStock', { stock: finishedOf(s, m.id), waiting: backlogOf(s, m.id) }) : t('showroom.waiting', { count: m.queue.length }) })),
        icon('next'));
      b.addEventListener('click', () => { play('ui_tap'); onOpenModel(m.id); });
      carsList.append(b);
    }
    const cap = garageCapacity(s);
    carsList.append(h('p.list-head.garage-line', { text: cap === 1 ? R.garageOne : t('showroom.garage', { count: cap }) }));
    for (const id of ['tools', 'helper']) {
      const u = upgradeInfo(s, id);
      const label = u.owned ? R.owned : t(id === 'tools' ? 'showroom.buy' : 'showroom.hire', { cost: formatMoney(u.cost) });
      carsList.append(h(`div.upgrade${u.owned ? '.is-owned' : ''}`, null,
        h('span.shelf-main', null, h('strong', { text: R[id] }), h('span.shelf-sub', { text: id === 'tools' ? R.toolsText : t('showroom.helperText', { wage: formatMoney(B.garage.helperWage) }) })),
        button({ label, variant: u.owned ? 'secondary' : 'primary', locked: u.owned || !u.ready || s.cash < u.cost, sound: 'cash_big', className: `upgrade-${id}`, onClick: () => {
          if (u.owned) return;
          if (!u.ready) { toast(R.helperNeedsTools, 'warn'); return; }
          if (store.get().cash < u.cost) { toast(t('showroom.cannotAfford', { cost: formatMoney(u.cost) }), 'warn'); return; }
          store.dispatch({ type: 'buyUpgrade', id });
        } })));
    }
  }

  let lastGoals = null;
  let lastNews = null;
  let lastLevel = 0;

  function renderGoals(s) {
    clear(goalsList);
    // A narrow screen has no room for the advisor bar: the next step leads the goals instead.
    const app = document.getElementById('app');
    if (app && !adviceInBar(app) && s.guide === 'done') {
      const adv = nextStep(s);
      // The Level 2 tour, unless money trouble comes first.
      const tour = adv.key !== 'rescue' && adv.key !== 'overdraft' ? tourEntry(s, 'hub') : null;
      if (tour) {
        const go = tour.play || tour.go ? button({ label: tour.play ? STRINGS.advice.play : t('advice.go', { screen: STRINGS.screens[tour.go].name }), variant: 'primary', className: 'next-go', onClick: () => (tour.play ? onPlay() : onOpen(tour.go)) }) : null;
        const skip = button({ iconName: 'close', variant: 'ghost', title: STRINGS.tour.skip, className: 'next-skip', onClick: () => store.dispatch({ type: 'skipTour' }) });
        goalsList.append(h('div.next-card.is-tour', null, h('div.next-head', null, h('strong.next-title', { text: tour.label }), skip), h('p', { text: t(`tour.${tour.key}`, tour.vars) }), go));
      } else {
        const go = adv.play || adv.screen ? button({ label: adv.play ? STRINGS.advice.play : t('advice.go', { screen: STRINGS.screens[adv.screen].name }), variant: 'primary', className: 'next-go', onClick: () => (adv.play ? onPlay() : onOpen(adv.screen)) }) : null;
        goalsList.append(h('div.next-card', null, h('strong.next-title', { text: STRINGS.advice.title }), h('p', { text: adviceText(adv) }), go));
      }
    }
    goalsList.append(roadToLegend(s));
    // This month's targets: short goals that pay a bonus, with the streak for meeting them all.
    const T = STRINGS.targets;
    const card = h('div.targets', null, h('div.targets-head', null, icon('star'), h('strong', { text: T.title })));
    if (!s.targets.list.length) card.append(h('p.hint', { text: T.none }));
    for (const tg of s.targets.list) {
      const p = targetProgress(s, tg);
      const shown = tg.kind === 'profit' ? `${formatMoney(Math.max(0, Math.min(p.value, p.goal)))} / ${formatMoney(p.goal)}` : `${formatNumber(Math.max(0, Math.min(p.value, p.goal)))} / ${formatNumber(p.goal)}`;
      card.append(h(`div.target${tg.done ? '.is-done' : ''}`, null,
        h('span.target-main', null, h('span.target-text', { text: targetText(tg.kind, tg.goal) }),
          tg.done ? null : h('span.goal-meter', null, progress(Math.max(0, p.value) / p.goal), h('span.goal-count', { text: shown }))),
        h('span.target-reward', { text: tg.done ? T.done : t('targets.reward', { cash: formatMoney(tg.reward) }) })));
    }
    if (s.targets.streak > 0) card.append(h('p.target-streak', { text: t(s.targets.streak === 1 ? 'targets.streakOne' : 'targets.streak', { months: s.targets.streak, bonus: Math.round(B.targets.streakBonus * Math.min(s.targets.streak, B.targets.streakMax) * 100) }) }));
    goalsList.append(card);
    // The special order in progress, or a nudge when one is waiting.
    const order = hubOrderCard(store, { onSee: () => (onOpenOrders ? onOpenOrders() : onOpen('market')) });
    if (order) goalsList.append(order);
    const goals = goalsForLevel(s.level);
    goalsList.append(h('p.list-head', { text: goals.length ? `${t('hub.goalsFor', { level: s.level })} · ${STRINGS.levelNames[s.level]}` : STRINGS.hub.legend }));
    // After the Legend ceremony: one endless challenge at a time.
    const ch = s.legend && s.legend.challenge;
    if (!goals.length && ch) {
      const p = challengeProgress(s);
      const def = B.legend.challenges.find((c) => c.id === ch.id);
      const target = ch.id === 'review_95' ? String(def.target) : formatNumber(def.target);
      goalsList.append(h('div.goal', null, h('span.goal-mark', null),
        h('span.goal-main', null,
          h('span.goal-text', { text: `${t('challenges.head', { n: s.legend.done + 1 })}: ${t(`challenges.${ch.id}`, { target })}` }),
          h('span.goal-meter', null, progress(Math.min(1, p.value / p.target)), h('span.goal-count', { text: `${ch.id === 'review_95' ? p.value.toFixed(1) : formatNumber(Math.min(p.value, p.target))} / ${target}` })),
          h('span.hint', { text: t('challenges.reward', { cash: formatMoney(def.reward) }) }))));
    }
    for (const goal of goals) {
      const done = goal.id in s.goalsDone;
      const { value, target } = goalProgress(s, goal);
      const count = goal.flag ? '' : goal.cash
        ? `${formatMoney(Math.min(value, target))} / ${formatMoney(target)}`
        : `${Number.isInteger(value) ? formatNumber(Math.min(value, target)) : Math.min(value, target).toFixed(1)} / ${formatNumber(target)}`; // a review of 6.8 must not read as 7
      goalsList.append(h(`div.goal${done ? '.is-done' : ''}`, null,
        h('span.goal-mark', null, done ? icon('check') : null),
        h('span.goal-main', null,
          h('span.goal-text', { text: goalText(goal) }),
          !done && !goal.flag ? h('span.goal-meter', null, progress(value / target), h('span.goal-count', { text: count })) : null)));
    }
  }

  function renderNews(s) {
    clear(newsList);
    if (!s.news.length) newsList.append(h('p.list-head', { text: STRINGS.hub.noNews }));
    for (const item of s.news) {
      newsList.append(h(`div.news.news-${item.kind}`, null,
        h('span.news-dot'),
        h('span.news-main', null, h('span.news-text', { text: newsText(item) }), h('span.news-when', { text: formatDate(item.week, true) }))));
    }
  }

  let doorKey = '';
  function render() {
    const s = store.get();
    const latest = s.models[s.models.length - 1];
    const key = `${JSON.stringify(s.brand.logo)}|${s.brand.colours}|${latest ? latest.id : ''}`;
    if (key !== doorKey) {
      doorKey = key;
      const look = { colours: brandHexes(s), logo: s.brand.logo, design: heroDesign(s) };
      for (const el of tiles.querySelectorAll('.tile-art')) el.innerHTML = doorArt(el.dataset.door, look) || '';
    }
    if (s.level !== lastLevel) {
      lastLevel = s.level;
      for (const sc of SCREENS) {
        const b = tileButtons.get(sc.id);
        if (!b) continue;
        const locked = s.level < sc.level;
        b.classList.toggle('is-locked', locked);
        b.setAttribute('aria-label', locked ? `${STRINGS.screens[sc.id].name}. ${t('locked', { level: sc.level })}` : STRINGS.screens[sc.id].name);
      }
    }
    const goalsKey = `${adviceInBar(document.getElementById('app'))}|${s.guide}|${s.tour}|${s.prototype ? JSON.stringify([s.prototype.faults, s.prototype.queue]) : ''}|${s.paused}|${nextStep(s).key}|${s.level}|${s.week}|${Object.keys(s.goalsDone).length}|${s.cash}|${JSON.stringify(s.stats)}|${JSON.stringify(s.flags)}|${JSON.stringify(s.legend)}|${JSON.stringify(s.targets)}|${JSON.stringify(s.orders)}`;
    if (goalsKey !== lastGoals) { lastGoals = goalsKey; renderGoals(s); }
    if (s.news !== lastNews) { lastNews = s.news; renderNews(s); }
    const carsKey = `${JSON.stringify(s.models.map((m) => [m.id, m.price, m.sold, m.queue.length, m.onSale, finishedOf(s, m.id), backlogOf(s, m.id), !!lineOfModel(s, m.id)]))}|${s.garage.tools}|${s.garage.helper}|${s.cash >= B.garage.toolsCost}|${s.cash >= B.garage.helperCost}|${s.brand.colours}|${s.prototype ? `${s.prototype.name}${s.prototype.done.length}` : ''}`;
    if (carsKey !== lastCars) { lastCars = carsKey; renderCars(s); }
    drawScene();
  }

  // A car that has just been sold drives off the lift and out through the roller door.
  let drivingUntil = 0;
  function driveOut(model) {
    const r = scene.getBoundingClientRect();
    const app = document.getElementById('app');
    if (!model || !lastBuilt || !scene.isConnected || r.width < 10 || performance.now() < drivingUntil || (app && app.dataset.motion === 'reduced')) return false;
    const s = store.get();
    // On the floor in front of the lift, a little bigger because it is nearer.
    const w = Math.min(lastBuilt.lift.w * 1.1, r.width * 0.55);
    const car = h('div.hub-driveout', { data: { moving: '' }, html: renderCar(model.design, { colours: brandHexes(s), logo: s.brand.logo, fit: true, ground: true }) });
    car.style.width = `${w}px`;
    car.style.left = `${lastBuilt.lift.x + lastBuilt.lift.w / 2 - w / 2}px`;
    car.style.bottom = `${Math.max(4, (r.height - lastBuilt.lift.top) * 0.28)}px`;
    scene.append(car);
    const ms = 2600;
    drivingUntil = performance.now() + ms + 400;
    play('car_done');
    // The Web Animations clock runs on real time, so the drive takes the same time at any refresh rate.
    const anim = car.animate([
      { transform: 'translateX(-12%) scale(0.96)', opacity: 0 },
      { transform: 'translateX(0) scale(1)', opacity: 1, offset: 0.18 },
      { transform: 'translateX(4%) scale(1)', opacity: 1, offset: 0.32 },
      { transform: `translateX(${r.width}px) scale(1)`, opacity: 1 },
    ], { duration: ms, easing: 'cubic-bezier(0.5, 0, 0.75, 0.4)', fill: 'forwards' });
    anim.onfinish = () => car.remove();
    return true;
  }

  // Drawn again on the next frame too: the advisor bar can appear in the same moment and change the scene's size.
  return { el, render, driveOut, redraw() { sceneKey = ''; drawScene(); requestAnimationFrame(drawScene); }, showTab: (id) => side.selectTab(id) };
}
