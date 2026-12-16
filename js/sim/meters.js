// The three brand meters. Awareness is kept per region and buyer group, Reputation per buyer group,
// Identity as one number. The player sees one overall figure for each, with a breakdown by group. Pure.
import { BUYER_GROUPS } from '../data/buyers.js';
import { BALANCE as B } from '../data/balance.js';

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);

export function newMeters() {
  return {
    identity: B.startIdentity,
    reputation: Object.fromEntries(BUYER_GROUPS.map((g) => [g, B.startReputation])),
    awareness: { portside: Object.fromEntries(BUYER_GROUPS.map((g) => [g, B.startAwareness])) },
  };
}

// Awareness of one buyer group, averaged over the regions the brand has entered.
export function awarenessOfGroup(state, group) {
  return mean(Object.values(state.meters.awareness).map((region) => region[group] || 0));
}

export const overallAwareness = (state) => mean(BUYER_GROUPS.map((g) => awarenessOfGroup(state, g)));
export const overallReputation = (state) => mean(BUYER_GROUPS.map((g) => state.meters.reputation[g] || 0));
export const overallIdentity = (state) => state.meters.identity;

export function meterValue(state, meter) {
  if (meter === 'awareness') return overallAwareness(state);
  if (meter === 'reputation') return overallReputation(state);
  return overallIdentity(state);
}

export function validateMeters(m) {
  const pct = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
  if (!m || !pct(m.identity)) return false;
  if (!m.reputation || !BUYER_GROUPS.every((g) => pct(m.reputation[g]))) return false;
  if (!m.awareness || !m.awareness.portside) return false;
  return Object.values(m.awareness).every((region) => BUYER_GROUPS.every((g) => pct(region[g])));
}
