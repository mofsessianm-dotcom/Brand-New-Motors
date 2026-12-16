// Who buys a car and why. With no rivals yet, buyers compare a new car with a used one. Pure.
import { BALANCE as B } from '../data/balance.js';
import { BUYERS } from '../data/buyers.js';
import { awarenessOfGroup } from './meters.js';

const M = B.market;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// How well a car's ratings suit a group, 0 to 100.
export function ratingFit(ratings, buyer) {
  return buyer.likes.reduce((n, r, i) => n + ratings[r] * M.likeWeights[i], 0);
}

/**
 * One group's view of one car at one price.
 * Returns { appeal 0..1, perMonth, thumbs 0..3, fit, worth, reason: { id, best, worst } }.
 * awareness and reputation are 0 to 100.
 */
export function verdict(ratings, price, buyer, awareness, reputation) {
  const fit = ratingFit(ratings, buyer);
  const want = clamp((fit - M.usedCarFit) / (M.fitFull - M.usedCarFit), 0, 1);
  const [low, high] = buyer.budget;
  const worth = low * M.payLowShare + (high - low * M.payLowShare) * want;
  const ratio = price / worth;
  let priceScore = clamp((M.priceDear - ratio) / (M.priceDear - M.priceCheap), 0, 1);
  const overBudget = price > high * M.budgetStretch;
  if (overBudget) priceScore = 0;
  const appeal = want * priceScore;
  const reach = clamp(M.reachBase + awareness * M.reachPerPoint, 0, 1);
  const trust = M.reputationBase + reputation * M.reputationGain;
  const perMonth = buyer.portside * appeal * reach * trust;

  const sorted = [...buyer.likes].sort((a, b) => ratings[b] - ratings[a]);
  const best = ratings[sorted[0]] >= M.loveAt ? sorted[0] : null;
  const worst = ratings[sorted[2]] < M.wantAt ? sorted[2] : null;
  let id;
  if (want <= 0.05) id = 'used';
  else if (overBudget) id = 'budget';
  else if (priceScore < 0.45) id = best ? 'love_pricey' : worst ? 'want_pricey' : 'pricey';
  else if (best && worst) id = 'love_want';
  else if (best) id = priceScore > 0.85 ? 'love_bargain' : 'love';
  else if (worst) id = 'want';
  else id = priceScore > 0.85 ? 'fair_bargain' : 'fair';
  const thumbs = appeal >= M.thumbs[2] ? 3 : appeal >= M.thumbs[1] ? 2 : appeal >= M.thumbs[0] ? 1 : 0;
  return { appeal, perMonth, thumbs, fit, worth, reason: { id, best, worst }, unheard: reach < 0.15 && appeal > 0.2 };
}

// Every group's verdict for a car at a price, using the brand's current Awareness and Reputation in Portside.
export function verdicts(state, ratings, price) {
  // A brand with a factory has cars ready to drive away, and more of the town comes looking.
  const pull = state.factory && state.factory.lines.length ? M.factoryPull : 1;
  return BUYERS.map((buyer) => {
    const v = verdict(ratings, price, buyer, awarenessOfGroup(state, buyer.id), state.meters.reputation[buyer.id]);
    return pull === 1 ? { buyer, ...v } : { buyer, ...v, perMonth: v.perMonth * pull };
  });
}

export function monthlyDemand(state, ratings, price) {
  return verdicts(state, ratings, price).reduce((n, v) => n + v.perMonth, 0);
}

// The price range that earns the most each month, given what the garage can build.
// Returns { low, high, best, min, max } rounded to the price step.
export function suggestPrice(state, ratings, cost, capacityPerMonth) {
  const step = M.priceStep;
  const min = Math.ceil((cost * 0.9) / step) * step;
  const max = Math.ceil((cost * M.priceMaxShare) / step) * step;
  let bestProfit = -Infinity; let best = min;
  const rows = [];
  for (let p = Math.ceil(cost / step) * step; p <= max; p += step) {
    const sold = Math.min(capacityPerMonth, monthlyDemand(state, ratings, p));
    // A tiny pull toward the lower price keeps the suggestion honest when the garage is the limit.
    const profit = (p - cost) * sold;
    rows.push([p, profit]);
    if (profit > bestProfit + 1e-6) { bestProfit = profit; best = p; }
  }
  if (bestProfit <= 0) return { low: min, high: min, best: Math.max(min, Math.ceil((cost * 1.15) / step) * step), min, max, none: true };
  const good = rows.filter(([, profit]) => profit >= bestProfit * M.suggestKeep).map(([p]) => p);
  return { low: good[0], high: good[good.length - 1], best, min, max, none: false };
}
