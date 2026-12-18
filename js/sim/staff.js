// Staff: four teams with a size and a skill, and up to three star hires. Pure.
import { BALANCE as B } from '../data/balance.js';
import { STARS, starById } from '../data/stars.js';

const S = B.staff;
export const TEAMS = ['engineering', 'design', 'factory', 'marketing'];

export const newStaff = () => ({ teams: Object.fromEntries(TEAMS.map((t) => [t, { size: 0, skill: 1 }])), stars: [] });

export function validateStaff(st) {
  if (!st || !st.teams || !Array.isArray(st.stars)) return false;
  return TEAMS.every((t) => st.teams[t] && Number.isInteger(st.teams[t].size) && st.teams[t].size >= 0 && st.teams[t].size <= S.teamMax
    && Number.isInteger(st.teams[t].skill) && st.teams[t].skill >= 1 && st.teams[t].skill <= S.skillMax)
    && st.stars.length <= S.starSlots && st.stars.every((id) => !!starById(id)) && new Set(st.stars).size === st.stars.length;
}

const teamOf = (state, team) => (state.staff ? state.staff.teams[team] : { size: 0, skill: 1 });
// How much a team does: its size, made more effective by its skill.
export const teamPower = (state, team) => { const t = teamOf(state, team); return t.size * (1 + S.skillStep * (t.skill - 1)); };
const starValue = (state, perk) => (state.staff ? state.staff.stars.map(starById).filter((x) => x && x.perk === perk).reduce((n, x) => n + x.value, 0) : 0);

// ---------- What the staff do ----------
export const researchSpeed = (state) => (1 + teamPower(state, 'engineering') * S.engineering) * (1 + starValue(state, 'research'));
export const adBoost = (state) => teamPower(state, 'marketing') * S.marketing + starValue(state, 'ads');
export const staffFaultCut = (state) => teamPower(state, 'factory') * S.factory + starValue(state, 'faults');
export const testWeeksOff = (state) => starValue(state, 'tests');
export const reviewBonus = (state) => starValue(state, 'review');
// Points the staff add to every car's ratings.
export function staffRatings(state) {
  return { style: Math.round(teamPower(state, 'design') * S.design) + starValue(state, 'style'), comfort: starValue(state, 'comfort'), handling: starValue(state, 'handling') };
}

// ---------- Costs ----------
export const wageOf = (skill) => Math.round(S.wage * (1 + S.wageSkillStep * (skill - 1)));
export function staffWeeklyCost(state) {
  if (!state.staff) return 0;
  const teams = TEAMS.reduce((n, t) => n + state.staff.teams[t].size * wageOf(state.staff.teams[t].skill), 0);
  return teams + state.staff.stars.reduce((n, id) => n + starById(id).wage, 0);
}

const pay = (state, cost) => ({ ...state, cash: state.cash - cost, weekSpend: { ...state.weekSpend, other: state.weekSpend.other + cost } });
const withTeam = (state, team, change) => ({ ...state, staff: { ...state.staff, teams: { ...state.staff.teams, [team]: change(state.staff.teams[team]) } } });

// What each change would cost, and whether it is allowed: { hire, fire, train } each { ok, cost }.
export function teamOptions(state, team) {
  const t = teamOf(state, team);
  const open = state.level >= S.unlockLevel;
  const trainCost = S.trainCost * Math.max(1, t.size) * t.skill;
  return {
    hire: { ok: open && t.size < S.teamMax && state.cash >= S.hireCost, cost: S.hireCost, max: t.size >= S.teamMax },
    fire: { ok: t.size > 0 },
    train: { ok: open && t.size > 0 && t.skill < S.skillMax && state.cash >= trainCost, cost: trainCost, max: t.skill >= S.skillMax },
  };
}

export function changeTeam(state, team, what, addNews) {
  if (!TEAMS.includes(team)) return state;
  const o = teamOptions(state, team);
  if (what === 'hire' && o.hire.ok) return withTeam(pay(state, o.hire.cost), team, (t) => ({ ...t, size: t.size + 1 }));
  if (what === 'fire' && o.fire.ok) return withTeam(state, team, (t) => ({ ...t, size: t.size - 1, skill: t.size - 1 === 0 ? 1 : t.skill }));
  if (what === 'train' && o.train.ok) {
    const s = withTeam(pay(state, o.train.cost), team, (t) => ({ ...t, skill: t.skill + 1 }));
    return addNews(s, 'good', 'team_trained', { team, skill: s.staff.teams[team].skill });
  }
  return state;
}

// ---------- Star hires ----------
export const starSlots = (state) => (state.level >= S.starsLevel ? S.starSlots : 0);
export function starInfo(state, id) {
  const star = starById(id);
  if (!star) return { ok: false, reason: 'invalid' };
  if (state.staff.stars.includes(id)) return { ok: false, reason: 'hired', star };
  if (state.level < S.starsLevel) return { ok: false, reason: 'level', star };
  if (state.staff.stars.length >= starSlots(state)) return { ok: false, reason: 'full', star };
  if (state.cash < star.fee) return { ok: false, reason: 'cash', star };
  return { ok: true, star };
}
export function hireStar(state, id, addNews) {
  const info = starInfo(state, id);
  if (!info.ok) return state;
  const s = { ...pay(state, info.star.fee), staff: { ...state.staff, stars: [...state.staff.stars, id] } };
  return addNews(s, 'good', 'star_hired', { star: id });
}
export function letStarGo(state, id, addNews) {
  if (!state.staff.stars.includes(id)) return state;
  return addNews({ ...state, staff: { ...state.staff, stars: state.staff.stars.filter((x) => x !== id) } }, 'info', 'star_left', { star: id });
}
export { STARS };
