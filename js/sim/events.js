// Random events: something happens, the game pauses, the player chooses. Pure.
import { BALANCE as B } from '../data/balance.js';
import { EVENTS, eventById } from '../data/events.js';
import { BUYER_GROUPS } from '../data/buyers.js';
import { TEAMS } from './staff.js';
import { nextInt } from './rng.js';
import { recallCost, raise } from './level4.js';

const E = B.events;
export const newEvents = () => ({ next: E.firstWeek, open: null, seen: {} });
export function validateEvents(e) {
  return !!e && Number.isInteger(e.next) && (e.open === null || (e.open && !!eventById(e.open.id) && Number.isInteger(e.open.week) && (e.open.id !== 'recall' || Number.isInteger(e.open.model))))
    && e.seen && typeof e.seen === 'object' && Object.entries(e.seen).every(([id, n]) => eventById(id) && Number.isInteger(n));
}

function eligible(state, ev) {
  if (state.level < ev.level) return false;
  if (ev.need === 'sale' && state.stats.carsSold < 1) return false;
  if (ev.need === 'factory' && !state.factory.lines.length) return false;
  if (ev.need === 'engineers' && !(state.staff && state.staff.teams.engineering.size > 0)) return false;
  return true;
}

// Once a week: when it is time, pick an event the brand has seen least, and open it.
export function eventsWeek(state, addNews) {
  const ev = state.events;
  if (!ev || ev.open || state.week < ev.next || state.guide !== 'done') return state;
  const pool = EVENTS.filter((x) => !x.special && eligible(state, x));
  let rng = state.rng; let gap; let pick;
  [gap, rng] = nextInt(rng, E.gap[1] - E.gap[0] + 1);
  if (!pool.length) return { ...state, rng, events: { ...ev, next: state.week + E.gap[0] + gap } };
  const least = Math.min(...pool.map((x) => ev.seen[x.id] || 0));
  const fresh = pool.filter((x) => (ev.seen[x.id] || 0) === least);
  [pick, rng] = nextInt(rng, fresh.length);
  const chosen = fresh[pick];
  return { ...state, rng, events: { ...ev, next: state.week + E.gap[0] + gap, open: { id: chosen.id, week: state.week }, seen: { ...ev.seen, [chosen.id]: (ev.seen[chosen.id] || 0) + 1 } } };
}

const groupsOf = (key) => (key === 'all' ? BUYER_GROUPS : [key]);
export function optionCost(option) { return Math.max(0, -(option.cash || 0)); }
// A choice that costs nothing is always possible, even in debt.
// A choice the player can take: free, affordable, or the cheapest choice of its event. The cheapest is
// always allowed, even in debt (it may push cash into the overdraft), so no event can leave the player stuck.
export function optionOk(state, option, ev = null) {
  const cost = optionCost(option);
  if (cost === 0 || state.cash >= cost) return true;
  return !!ev && ev.options && cost <= Math.min(...ev.options.map(optionCost));
}

// The player's choice. Effects are applied, and the event closes.
export function chooseEvent(state, optionId, addNews) {
  const open = state.events.open;
  if (!open) return state;
  const ev = eventById(open.id);
  if (ev.id === 'recall') return chooseRecall(state, optionId, addNews);
  const option = ev.options.find((o) => o.id === optionId);
  if (!option || !optionOk(state, option, ev)) return state;
  let s = { ...state, cash: state.cash + (option.cash || 0), events: { ...state.events, open: null } };
  if (option.cash < 0) s = { ...s, weekSpend: { ...s.weekSpend, other: s.weekSpend.other + -option.cash } };
  const meters = { ...s.meters, awareness: Object.fromEntries(Object.entries(s.meters.awareness).map(([k, v]) => [k, { ...v }])), reputation: { ...s.meters.reputation } };
  for (const [key, v] of Object.entries(option.awareness || {})) {
    for (const area of Object.values(meters.awareness)) for (const g of groupsOf(key)) area[g] = Math.max(0, Math.min(100, Math.round((area[g] + v) * 100) / 100));
  }
  for (const [key, v] of Object.entries(option.reputation || {})) for (const g of groupsOf(key)) meters.reputation[g] = Math.max(0, Math.min(100, Math.round((meters.reputation[g] + v) * 100) / 100));
  if (option.identity) meters.identity = Math.max(0, Math.min(100, meters.identity + option.identity));
  s = { ...s, meters };
  for (const [team, n] of Object.entries(option.team || {})) {
    if (!TEAMS.includes(team) || !s.staff) continue;
    const t = s.staff.teams[team];
    const size = Math.max(0, t.size + n);
    s = { ...s, staff: { ...s.staff, teams: { ...s.staff.teams, [team]: { size, skill: size ? t.skill : 1 } } } };
  }
  return addNews(s, 'info', 'event_done', { event: open.id, option: optionId });
}

// A recall: pay to fix every car sold, or keep quiet and lose face.
function chooseRecall(state, optionId, addNews) {
  const R = B.recalls;
  const open = state.events.open;
  const model = state.models.find((m) => m.id === open.model);
  const recalled = [...state.level4.recalled, open.model];
  let s = { ...state, events: { ...state.events, open: null }, level4: { ...state.level4, recalled } };
  if (optionId === 'recall') {
    const cost = recallCost(state, open.model);
    if (cost > 0 && state.cash < cost) return state;
    s = { ...s, cash: s.cash - cost, weekSpend: { ...s.weekSpend, other: s.weekSpend.other + cost }, models: s.models.map((m) => (m.id === open.model ? { ...m, hiddenFaults: 0 } : m)) };
    s = { ...s, meters: raise(s.meters, BUYER_GROUPS, 0, R.reputationRecall) };
  } else if (optionId === 'quiet') {
    s = { ...s, meters: raise(s.meters, BUYER_GROUPS, 0, -R.reputationIgnore) };
  } else return state;
  return addNews(s, optionId === 'recall' ? 'info' : 'bad', optionId === 'recall' ? 'recall_done' : 'recall_ignored', { model: model ? model.name : '' });
}

// ---------- The bank loan ----------
// What the bank will lend: { ok, max, reason }
export function loanInfo(state, brandValue) {
  const L = B.loan;
  const max = Math.max(L.min, Math.floor((brandValue * L.valueShare) / L.step) * L.step);
  if (state.level < L.level) return { ok: false, reason: 'level', max };
  if (state.money.loan) return { ok: false, reason: 'busy', max };
  if (state.money.rescueDue) return { ok: false, reason: 'rescue', max };
  return { ok: true, max };
}
export function loanTerms(amount) {
  const L = B.loan;
  const total = Math.round(amount * (1 + L.interest));
  return { amount, total, weekly: Math.ceil(total / L.weeks), weeks: L.weeks };
}
export function takeLoan(state, amount, brandValue, addNews) {
  const info = loanInfo(state, brandValue);
  const a = Math.round(amount / B.loan.step) * B.loan.step;
  if (!info.ok || !Number.isFinite(a) || a < B.loan.step || a > info.max) return state;
  const terms = loanTerms(a);
  const s = { ...state, cash: state.cash + a, money: { ...state.money, loan: { amount: a, left: terms.total, weekly: terms.weekly } } };
  return addNews(s, 'info', 'loan_taken', { cash: a, weekly: terms.weekly });
}
// Paying the rest off early: no further interest is charged beyond what is left.
export function repayLoan(state, addNews) {
  const l = state.money.loan;
  if (!l || state.cash < l.left) return state;
  return addNews({ ...state, cash: state.cash - l.left, money: { ...state.money, loan: null } }, 'good', 'loan_repaid');
}
// The weekly repayment, taken with the bills. Returns { money, paid }.
export function loanWeek(money) {
  const l = money.loan;
  if (!l) return { money, paid: 0 };
  const paid = Math.min(l.weekly, l.left);
  const left = l.left - paid;
  return { money: { ...money, loan: left > 0 ? { ...l, left } : null }, paid };
}
