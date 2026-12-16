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

export function goalText(goal) {
  const target = goal.cash ? formatMoney(goal.target) : formatNumber(goal.target || 0);
  return t(`goals.${goal.id}`, { target });
}

export function newsText(item) {
  const params = { ...item.params };
  if (params.goal) {
    const goal = GOALS.find((g) => g.id === params.goal);
    params.goalText = goal ? goalText(goal) : '';
  }
  if (params.a && STRINGS.focus[params.a]) params.aName = STRINGS.focus[params.a].name;
  if (params.b && STRINGS.focus[params.b]) params.bName = STRINGS.focus[params.b].name;
  if (typeof params.cost === 'number') params.cost = formatMoney(params.cost);
  return t(`news.${item.key}`, params);
}

export function createHub({ store, onOpen, onEditBrand }) {
  const sceneArt = h('div.hub-scene-art');
  const editBtn = button({ iconName: 'edit', variant: 'round', title: STRINGS.brandEdit.button, onClick: onEditBrand, className: 'sign-edit' });
  const scene = h('div.hub-scene', null, sceneArt, editBtn);
  const tiles = h('nav.hub-tiles');
  const goalsList = h('div.scroll.goal-list');
  const newsList = h('div.scroll.news-list');
  const side = tabs({
    className: 'hub-side panel',
    items: [
      { id: 'goals', label: STRINGS.hub.goals, iconName: 'goal', render: () => goalsList },
      { id: 'news', label: STRINGS.hub.news, iconName: 'news', render: () => newsList },
    ],
  });
  const el = h('div.screen.hub', null, scene, tiles, side);

  const tileButtons = new Map();
  for (const sc of SCREENS) {
    if (sc.id === 'hub') continue;
    const lockIcon = icon('lock', 'tile-lock');
    const b = h('button.tile', { type: 'button' }, icon(sc.icon, 'tile-icon'), h('span.tile-label', { text: STRINGS.screens[sc.id].name }), lockIcon);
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
  function drawScene() {
    const r = scene.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const s = store.get();
    const key = `${Math.round(r.width)}x${Math.round(r.height)}|${s.brand.name}|${JSON.stringify(s.brand.logo)}|${s.brand.colours}`;
    if (key === sceneKey) return;
    sceneKey = key;
    const built = garageScene(Math.round(r.width), Math.round(r.height), s);
    sceneArt.innerHTML = built.svg;
    // The edit button sits beside the sign, or under its right end when there is no room beside it.
    const size = editBtn.offsetWidth || 44;
    const gap = 6;
    let left = built.sign.x + built.sign.w + gap;
    let top = built.sign.y + built.sign.h / 2 - size / 2;
    if (left + size > r.width - gap) { left = Math.min(r.width - size - gap, built.sign.x + built.sign.w - size); top = built.sign.y + built.sign.h + gap; }
    editBtn.style.left = `${Math.max(gap, left)}px`;
    editBtn.style.top = `${Math.max(gap, Math.min(r.height - size - gap, top))}px`;
  }
  new ResizeObserver(drawScene).observe(scene);

  let lastGoals = null;
  let lastNews = null;
  let lastLevel = 0;

  function renderGoals(s) {
    clear(goalsList);
    const goals = goalsForLevel(s.level);
    goalsList.append(h('p.list-head', { text: goals.length ? `${t('hub.goalsFor', { level: s.level })} · ${STRINGS.levelNames[s.level]}` : STRINGS.hub.legend }));
    for (const goal of goals) {
      const done = goal.id in s.goalsDone;
      const { value, target } = goalProgress(s, goal);
      const count = goal.flag ? '' : goal.cash
        ? `${formatMoney(Math.min(value, target))} / ${formatMoney(target)}`
        : `${formatNumber(Math.min(value, target))} / ${formatNumber(target)}`;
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

  function render() {
    const s = store.get();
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
    const goalsKey = `${s.level}|${Object.keys(s.goalsDone).length}|${s.cash}|${JSON.stringify(s.stats)}|${JSON.stringify(s.flags)}`;
    if (goalsKey !== lastGoals) { lastGoals = goalsKey; renderGoals(s); }
    if (s.news !== lastNews) { lastNews = s.news; renderNews(s); }
    drawScene();
  }

  return { el, render, redraw() { sceneKey = ''; drawScene(); }, showTab: (id) => side.selectTab(id) };
}
