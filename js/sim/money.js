// Going broke without a game over: the overdraft, the four rescue deals, investors and their
// shares, brand value, and the investor grant on the year-end report. Pure: no DOM.
import { BALANCE as B } from '../data/balance.js';
import { overallAwareness, overallReputation } from './meters.js';
import { newFactory } from './factory.js';
import { mothballAll } from './regions.js';

const M = B.money;
const F = B.factory;
const G = B.garage;
const round50 = (v) => Math.round(v / 50) * 50;

// lastStart: the week the most recent overdraft began, so the full explanation is not repeated every time cash dips.
// explain: whether the interface should show the full explanation for the overdraft now open.
export const newMoney = () => ({ overdraft: null, rescueDue: false, shares: 0, rescues: 0, factoryLost: false, lastStart: null, explain: false, loan: null });

export function validateMoney(m) {
  if (!m || typeof m !== 'object') return false;
  const o = m.overdraft;
  if (o !== null && !(o && Number.isInteger(o.start) && Number.isInteger(o.ends) && o.ends > o.start)) return false;
  return typeof m.rescueDue === 'boolean' && Number.isInteger(m.shares) && m.shares >= 0 && m.shares <= M.sharesMax
    && Number.isInteger(m.rescues) && m.rescues >= 0 && typeof m.factoryLost === 'boolean' && (m.lastStart === null || Number.isInteger(m.lastStart)) && typeof m.explain === 'boolean'
    && (m.loan == null || (Number.isInteger(m.loan.amount) && Number.isFinite(m.loan.left) && m.loan.left > 0 && Number.isInteger(m.loan.weekly)));
}

// ---------- Brand value ----------
// What the name is worth, and the three things it is made of.
export function brandValueParts(state) {
  const weeks = state.ledger.weeks;
  // Operating profit: what selling cars earns, after parts, wages, bills, buildings' running costs and
  // warranty. Investments (research, equipment, tooling, ads, buying a building) do not make a brand worth less.
  const profit = weeks.length ? weeks.reduce((n, w) => n + w.income - w.parts - w.fixed - (w.warranty || 0) - (w.buildings || 0), 0) / weeks.length : 0;
  return {
    level: state.level * M.valuePerLevel,
    meters: Math.round((overallAwareness(state) + overallReputation(state)) * M.valuePerMeterPoint * state.level),
    profit: Math.round(Math.max(0, profit) * M.valueProfitWeeks),
  };
}
export function brandValue(state) {
  const p = brandValueParts(state);
  return round50(p.level + p.meters + p.profit);
}

// ---------- The overdraft ----------
export const overdraftWeeksLeft = (state) => (state.money.overdraft ? Math.max(0, state.money.overdraft.ends - state.week) : 0);

// Run once a week, after everything else. Opens the overdraft when cash drops below zero,
// closes it when cash is back, and calls time when the weeks run out.
export function overdraftWeek(state, addNews) {
  const m = state.money;
  if (state.cash < 0) {
    if (!m.overdraft) return addNews({ ...state, money: { ...m, overdraft: { start: state.week, ends: state.week + M.overdraftWeeks }, lastStart: state.week, explain: m.lastStart === null || state.week - m.lastStart >= M.explainGapWeeks } }, 'bad', 'overdraft_start', { weeks: M.overdraftWeeks });
    if (state.week >= m.overdraft.ends && !m.rescueDue) return addNews({ ...state, money: { ...m, rescueDue: true } }, 'bad', 'overdraft_end');
    return state;
  }
  if (m.overdraft || m.rescueDue) return addNews({ ...state, money: { ...m, overdraft: null, rescueDue: false } }, 'good', 'overdraft_clear');
  return state;
}

// ---------- Investors ----------
// The investors' cut of one week's profit.
export function investorCut(state, weekProfit) {
  return state.money.shares > 0 && weekProfit > 0 ? Math.round(weekProfit * M.shareOfProfit * state.money.shares) : 0;
}
export const investorOffer = (state) => round50(Math.max(-state.cash + M.investorCushion * state.level, -state.cash + brandValue(state) * M.investorValueShare));
export const buyBackPrice = (state) => round50(Math.max(M.buyBackMin, brandValue(state) * M.shareOfProfit * M.buyBackPremium));

export function buyBackShare(state, addNews) {
  const price = buyBackPrice(state);
  if (state.money.shares < 1 || state.cash < price) return state;
  const s = { ...state, cash: state.cash - price, money: { ...state.money, shares: state.money.shares - 1 }, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + price } };
  return addNews(s, 'good', 'share_bought_back', { left: s.money.shares });
}

// ---------- Selling equipment ----------
// What the factory's machines, robots and extra lines would fetch. The first line and its level 1 machines stay.
export function equipmentValue(state) {
  let paid = 0;
  state.factory.lines.forEach((line, i) => {
    if (i > 0) paid += F.lineCost[i];
    for (const st of line.stations) {
      for (let lvl = 1; lvl < st.level; lvl += 1) paid += F.upgradeCost[lvl - 1];
      if (st.robots) paid += F.robotCost;
    }
  });
  return round50(paid * M.resaleShare);
}

// ---------- The rescue deals ----------
/**
 * The four ways out when the overdraft runs out: [{ id, ok, reason, amount }].
 * `hasSnapshot` comes from the save system, which keeps last year's snapshot.
 */
export function rescueOptions(state, hasSnapshot) {
  const debt = Math.max(0, -state.cash);
  const sale = equipmentValue(state);
  return [
    { id: 'investor', ok: state.money.shares < M.sharesMax, reason: 'max', amount: investorOffer(state) },
    { id: 'sell', ok: sale >= debt && sale > 0, reason: sale > 0 ? 'short' : 'nothing', amount: sale },
    { id: 'snapshot', ok: !!hasSnapshot, reason: 'none', amount: 0 },
    { id: 'garage', ok: true, reason: null, amount: M.garageGrant },
  ];
}

const settle = (state, patch) => ({ ...state, ...patch, money: { ...state.money, ...(patch.money || {}), overdraft: null, rescueDue: false, rescues: state.money.rescues + 1 } });

// Takes one of the deals. 'snapshot' is handled by the save system, not here.
export function takeRescue(state, id, addNews) {
  if (!state.money.rescueDue) return state;
  const option = rescueOptions(state, false).find((o) => o.id === id);
  if (!option || !option.ok) return state;
  if (id === 'investor') {
    const s = settle(state, { cash: state.cash + option.amount, money: { shares: state.money.shares + 1 } });
    return addNews(s, 'info', 'rescue_investor', { cash: option.amount, share: Math.round(M.shareOfProfit * 100 * s.money.shares) });
  }
  if (id === 'sell') {
    const first = state.factory.lines[0];
    const lines = first ? [{ ...first, target: Math.min(first.target, F.levelCapacity[0]), stations: first.stations.map(() => ({ level: 1, workers: 1, robots: false })) }] : [];
    // Lines that are sold hand their model back to the garage, with the buyers who were waiting.
    const gone = state.factory.lines.slice(1).map((l) => l.modelId).filter((x) => x !== null);
    const backlog = { ...state.factory.backlog };
    const models = state.models.map((m) => {
      if (!gone.includes(m.id)) return m;
      const waiting = (backlog[m.id] || []).map((o) => o[0]);
      delete backlog[m.id];
      return { ...m, queue: [...m.queue, ...waiting].slice(0, F.backlogMax) };
    });
    const s = settle(state, { cash: state.cash + option.amount, models, factory: { ...state.factory, lines, backlog } });
    return addNews(s, 'info', 'rescue_sell', { cash: option.amount });
  }
  if (id === 'garage') {
    // The bank takes the factory and clears the debt. Buyers who were waiting for line cars wait for the garage instead.
    const models = state.models.map((m) => {
      const waiting = (state.factory.backlog[m.id] || []).map((o) => o[0]);
      return waiting.length ? { ...m, queue: [...m.queue, ...waiting].slice(0, G.capacity * G.queueWeeks) } : m;
    });
    const reputation = Object.fromEntries(Object.entries(state.meters.reputation).map(([g, v]) => [g, Math.round(v * M.garageReputationKeep * 100) / 100]));
    const hadFactory = state.factory.lines.length > 0;
    const s = settle(state, {
      cash: M.garageGrant, models, factory: newFactory(), garage: { ...state.garage, helper: false },
      regions: state.regions ? mothballAll(state.regions) : state.regions,
      meters: { ...state.meters, reputation }, money: { factoryLost: state.money.factoryLost || hadFactory },
    });
    return addNews(s, 'info', hadFactory ? 'rescue_garage' : 'rescue_garage_small', { cash: M.garageGrant });
  }
  return state;
}

// ---------- The investor grant on the year-end report (the one rewarded offer) ----------
export function grantAmount(state) {
  const r = state.report;
  if (!r) return 0;
  return round50(Math.min(M.grantMax, M.grantPerLevel * state.level + Math.max(0, r.income) * M.grantIncomeShare));
}

// Pays the grant once per report. The interface calls this only after a rewarded ad was watched to the end.
export function takeGrant(state, addNews) {
  if (!state.report || state.report.grant) return state;
  const amount = grantAmount(state);
  const s = { ...state, cash: state.cash + amount, report: { ...state.report, grant: amount } };
  return addNews(s, 'good', 'investor_grant', { cash: amount });
}
