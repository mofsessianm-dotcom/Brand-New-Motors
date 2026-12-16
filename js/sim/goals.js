// Goal checking. Pure.
import { GOALS } from '../data/goals.js';
import { BALANCE as B } from '../data/balance.js';
import { meterValue } from './meters.js';

export function goalsForLevel(level) {
  return GOALS.filter((g) => g.level === level);
}

// Current value and target of a goal, for progress bars. Flags count as 0 or 1.
export function goalProgress(state, goal) {
  if (goal.flag) return { value: state.flags[goal.flag] ? 1 : 0, target: 1 };
  if (goal.cash) return { value: Math.max(0, state.cash), target: goal.target };
  if (goal.meter) return { value: Math.floor(meterValue(state, goal.meter)), target: goal.target };
  return { value: state.stats[goal.stat] || 0, target: goal.target };
}

export function isGoalMet(state, goal) {
  const { value, target } = goalProgress(state, goal);
  return value >= target;
}

// Marks newly met goals of the current level as done, and levels up when all are done.
// Returns the same state object when nothing changed.
export function applyGoals(state, addNews) {
  let s = state;
  const current = goalsForLevel(s.level);
  for (const goal of current) {
    if (!(goal.id in s.goalsDone) && isGoalMet(s, goal)) {
      s = { ...s, goalsDone: { ...s.goalsDone, [goal.id]: s.week } };
      s = addNews(s, 'good', 'goal_done', { goal: goal.id });
    }
  }
  const allDone = current.length > 0 && current.every((g) => g.id in s.goalsDone);
  if (allDone && s.level < B.maxLevel) {
    s = { ...s, level: s.level + 1 };
    s = addNews(s, 'good', 'level_up', { level: s.level });
  }
  return s;
}
