// The one place state changes. reduce(state, action) returns a new state and never touches the DOM.
import { BALANCE as B } from '../data/balance.js';
import { FLAVOUR_NEWS } from '../data/news.js';
import { next, nextInt } from './rng.js';
import { applyGoals } from './goals.js';

export function addNews(state, kind, key, params = {}) {
  const id = state.newsSeq + 1;
  const news = [{ id, week: state.week, kind, key, params }, ...state.news].slice(0, B.newsMax);
  return { ...state, news, newsSeq: id };
}

function tickWeek(state) {
  let s = { ...state, week: state.week + 1 };
  let rng = s.rng;
  let roll;
  [roll, rng] = next(rng); // one draw every week keeps later systems in step with the calendar
  void roll;

  if (s.week >= s.nextFlavourWeek) {
    const pool = FLAVOUR_NEWS[s.level];
    let gap;
    [gap, rng] = nextInt(rng, B.flavourGapMax - B.flavourGapMin + 1);
    s.nextFlavourWeek = s.week + B.flavourGapMin + gap;
    if (pool && pool.length) {
      let index;
      [index, rng] = nextInt(rng, pool.length);
      s = addNews(s, 'info', pool[index]);
    }
  }
  s.rng = rng;

  if (s.week % B.weeksPerYear === 0) {
    const year = s.week / B.weeksPerYear; // the year that just ended
    const history = [...s.history, { year, cash: Math.round(s.cash), level: s.level, sold: s.stats.carsSold }]
      .slice(-B.historyMaxYears);
    s = addNews({ ...s, history }, 'info', 'year_begins', { year: year + 1 });
  }
  return s;
}

export function allowedSpeed(state, speed) {
  if (!B.speeds.includes(speed)) return false;
  if (speed === 4 && state.level < B.speed4UnlockLevel) return false;
  return true;
}

// Speed actually used by the clock. Cash below zero caps it at 1x.
export function effectiveSpeed(state) {
  if (state.cash < 0) return 1;
  return allowedSpeed(state, state.speed) ? state.speed : 1;
}

export function reduce(state, action) {
  let s = state;
  switch (action.type) {
    case 'tick':
      s = tickWeek(state);
      break;
    case 'setSpeed':
      if (!allowedSpeed(state, action.speed)) return state;
      s = { ...state, speed: action.speed, paused: false };
      break;
    case 'setPaused':
      if (state.paused === !!action.paused) return state;
      s = { ...state, paused: !!action.paused };
      break;
    case 'debugAddCash':
      if (!Number.isFinite(action.amount)) return state;
      s = { ...state, cash: state.cash + Math.round(action.amount) };
      break;
    case 'debugSetLevel': {
      const level = Math.max(1, Math.min(B.maxLevel, Math.round(action.level)));
      if (!Number.isFinite(level) || level === state.level) return state;
      s = { ...state, level, speed: allowedSpeed({ ...state, level }, state.speed) ? state.speed : 1 };
      s = addNews(s, 'info', 'debug_level', { level });
      break;
    }
    default:
      return state;
  }
  return applyGoals(s, addNews);
}
