// Monthly targets: two or three short goals each month, set from how the brand did last month,
// each paying a cash bonus when met (cash only, so they never shortcut a level goal). Meeting every target in a month
// builds a streak that raises the bonus. They start once the first car is sold.
import { BALANCE as B } from '../data/balance.js';
import { nextInt } from './rng.js';
import { overallAwareness } from './meters.js';

const T = B.targets;
export const TARGET_KINDS = ['sell', 'profit', 'awareness', 'build'];

export const newTargets = () => ({ month: -1, list: [], streak: 0, met: 0, mark: null });

export function validateTargets(x) {
  return !!x && Number.isInteger(x.month) && Array.isArray(x.list) && Number.isInteger(x.streak) && Number.isInteger(x.met)
    && x.list.every((t) => TARGET_KINDS.includes(t.kind) && Number.isFinite(t.goal) && Number.isFinite(t.base) && Number.isFinite(t.reward) && typeof t.done === 'boolean');
}

// The month a week belongs to (weeks are counted from 1 in the books).
const monthOfWeek = (week) => Math.floor((week - 1) / B.weeksPerMonth);
const monthProfit = (state, m) => { const e = state.ledger.months.find((x) => x.m === m); return e ? e.income - e.costs : 0; };
const round = (v, to) => Math.round(v / to) * to;

// Where a target stands now: { value, goal, met }.
export function targetProgress(state, t) {
  let value = 0;
  if (t.kind === 'sell') value = state.stats.carsSold - t.base;
  else if (t.kind === 'build') value = state.stats.carsBuiltOnLine - t.base;
  else if (t.kind === 'profit') value = Math.round(monthProfit(state, state.targets.month));
  else if (t.kind === 'awareness') value = Math.round((overallAwareness(state) - t.base) * 10) / 10;
  return { value, goal: t.goal, met: value >= t.goal };
}

export const targetReward = (state) => round(T.reward[state.level - 1] * (1 + T.streakBonus * Math.min(state.targets.streak, T.streakMax)), 50);

// Sets the targets for the month that starts after week `state.week`, from how the month just ended went.
function setTargets(state) {
  const mark = state.targets.mark;
  const level = state.level;
  const lastSold = mark ? state.stats.carsSold - mark.sold : 0;
  const lastBuilt = mark ? state.stats.carsBuiltOnLine - mark.built : 0;
  const lastProfit = monthProfit(state, monthOfWeek(state.week));
  const goals = {
    sell: Math.max(T.sellMin, lastSold + Math.max(1, Math.round(lastSold * T.sellGrowth))),
    profit: Math.max(T.profitMin[level - 1], round(Math.max(0, lastProfit) * (1 + T.profitGrowth), 100)),
    awareness: T.awarenessGain[level - 1],
    build: Math.max(T.buildMin, lastBuilt + Math.max(1, Math.round(lastBuilt * T.buildGrowth))),
  };
  const pool = ['sell', 'profit'];
  if (overallAwareness(state) < T.awarenessCap) pool.push('awareness');
  if (state.factory && state.factory.lines.length) pool.push('build');
  let rng = state.rng; let pick;
  const kinds = [];
  while (kinds.length < Math.min(T.perMonth[level - 1], pool.length)) {
    const left = pool.filter((k) => !kinds.includes(k));
    [pick, rng] = nextInt(rng, left.length);
    kinds.push(left[pick]);
  }
  const reward = targetReward(state);
  const base = (k) => (k === 'sell' ? state.stats.carsSold : k === 'build' ? state.stats.carsBuiltOnLine : k === 'awareness' ? overallAwareness(state) : 0);
  const list = kinds.map((kind) => ({ kind, goal: goals[kind], base: base(kind), reward, done: false }));
  return { ...state, rng, targets: { ...state.targets, month: monthOfWeek(state.week) + 1, list, mark: { sold: state.stats.carsSold, built: state.stats.carsBuiltOnLine } } };
}

// Run at the end of every week: pays targets as they are met, and at a month's end closes the month
// (a streak grows only if every target was met) and sets the next month's targets.
export function targetsWeek(state, addNews) {
  if (state.stats.carsSold < T.startAfterSales) return state;
  let s = state;
  let tg = s.targets;
  if (tg.list.some((t) => !t.done)) {
    let cash = s.cash; let met = tg.met;
    const list = tg.list.map((t) => {
      if (t.done || !targetProgress(s, t).met) return t;
      cash += t.reward; met += 1;
      s = addNews(s, 'good', 'target_met', { target: t.kind, goal: t.goal, cash: t.reward });
      return { ...t, done: true };
    });
    tg = { ...tg, list, met };
    s = { ...s, cash, targets: tg };
  }
  if (s.week % B.weeksPerMonth !== 0) return s;
  if (tg.list.length) {
    const all = tg.list.every((t) => t.done);
    s = { ...s, targets: { ...tg, streak: all ? tg.streak + 1 : 0 } };
    if (!all) s = addNews(s, 'info', 'targets_missed', {});
    else if (s.targets.streak > 1) s = addNews(s, 'good', 'targets_streak', { months: s.targets.streak });
  }
  return setTargets(s);
}
