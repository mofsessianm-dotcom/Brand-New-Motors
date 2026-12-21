// The next step: one clear thing to do now, worked out from the state. The hub shows it in the
// advisor bar with a button that goes there, so the player always knows what they are working towards.
// Pure: returns { key, screen, play } where key names the line in STRINGS.advice.
import { goalsForLevel } from './goals.js';
import { orderFit, orderPlan } from './orders.js';

// For each level goal: the screen where the player works on it.
const GOAL_SCREENS = {
  first_sale: null, brand_identity: 'brand', sell_12: 'marketing', factory_deposit: 'money',
  line_100: 'factory', review_7: 'design', own_engine: 'parts', reputation_40: 'marketing',
  highlands_500: 'market', three_models: 'design', in_house_part: 'parts', ranking_top3: 'market',
  all_regions: 'market', eco_review_8: 'design', motorsport_win: 'marketing', ranking_first: 'market',
};

export function nextStep(state) {
  const s = state;
  if (s.money.rescueDue && s.cash < 0) return { key: 'rescue', screen: 'money' };
  if (s.money.overdraft) return { key: 'overdraft', screen: 'money' };
  if (!s.models.length && !s.prototype) return { key: s.designs.length ? 'first_price' : 'first_design', screen: 'design' };
  if (!s.models.some((m) => m.onSale) && !s.prototype) return { key: 'nothing_on_sale', screen: 'design' };
  if (s.paused) return { key: 'press_play', screen: null, play: true };
  // A special order one of the cars on sale can take and finish in time: an easy win, so it comes first.
  if (s.orders && !s.orders.active) {
    for (const o of s.orders.offers) {
      const m = s.models.find((x) => x.onSale && orderFit(s, o, x).ok && orderPlan(s, o, x).ok);
      if (m) return { key: 'order_ready', screen: 'market', count: o.count, model: m.name };
    }
  }
  if (s.legend && s.legend.week !== null) return { key: 'challenge', screen: null };
  const goal = goalsForLevel(s.level).find((g) => !(g.id in s.goalsDone));
  if (goal) return { key: `goal_${goal.id}`, screen: GOAL_SCREENS[goal.id] ?? null, goal: goal.id };
  return { key: 'level_up_soon', screen: null };
}
