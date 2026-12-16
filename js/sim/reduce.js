// The one place state changes. reduce(state, action) returns a new state and never touches the DOM.
import { BALANCE as B } from '../data/balance.js';
import { FLAVOUR_NEWS } from '../data/news.js';
import { next, nextInt } from './rng.js';
import { applyGoals } from './goals.js';
import { PALETTE } from '../data/palette.js';
import { FOCUS_IDS } from '../data/focus.js';
import { NAME_MAX, SLOGAN_MAX } from '../data/names.js';
import { LOGO_LIMITS } from '../data/logo-parts.js';
import { STAT_KEYS } from '../data/goals.js';
import { checkText } from './text-filter.js';
import { validateLogo, clampLayer } from './logo.js';
import { cleanDesign, freeDesignName } from './car.js';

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

// What a rebrand would cost right now. Free up to the level set in the balance file.
export function rebrandCost(state) {
  return state.level > B.rebrandFreeUntilLevel ? B.rebrandFee : 0;
}

// Cleans up a brand the player has edited. Returns null if any part of it is not allowed.
export function checkBrand(input) {
  if (!input) return null;
  const name = checkText(input.name, { max: NAME_MAX });
  const slogan = checkText(input.slogan, { max: SLOGAN_MAX, allowEmpty: true });
  if (!name.ok || !slogan.ok) return null;
  if (!input.logo || !Array.isArray(input.logo.layers)) return null;
  const logo = { layers: input.logo.layers.map((l) => (l.kind === 'text' ? { ...clampLayer(l), text: String(l.text || '').trim() } : clampLayer(l))) };
  if (validateLogo(logo).length) return null;
  const text = logo.layers.find((l) => l.kind === 'text');
  if (text && !checkText(text.text, { max: LOGO_LIMITS.textMax }).ok) return null;
  const colours = input.colours;
  if (!Array.isArray(colours) || colours.length !== 2 || colours[0] === colours[1]
    || !colours.every((id) => PALETTE.some((c) => c.id === id))) return null;
  return { name: name.text, slogan: slogan.text, logo, colours: [...colours] };
}

function setBrand(state, input) {
  const clean = checkBrand(input);
  if (!clean) return state;
  const before = state.brand;
  const same = clean.name === before.name && clean.slogan === before.slogan
    && JSON.stringify(clean.logo) === JSON.stringify(before.logo) && clean.colours.join() === before.colours.join();
  if (same) return state;
  const cost = rebrandCost(state);
  if (cost > state.cash) return state;
  let s = { ...state, brand: { ...before, ...clean } };
  if (cost > 0) {
    const keep = 1 - B.rebrandAwarenessLoss;
    const awareness = Object.fromEntries(Object.entries(state.meters.awareness)
      .map(([region, groups]) => [region, Object.fromEntries(Object.entries(groups).map(([g, v]) => [g, Math.round(v * keep * 100) / 100]))]));
    s = { ...s, cash: state.cash - cost, meters: { ...state.meters, awareness } };
    s = addNews(s, 'info', 'rebrand', { brand: clean.name, cost });
  }
  return s;
}

// Why a focus change is or is not allowed: { ok, first, cost, reason, weeksLeft }
export function focusChange(state, focus) {
  const valid = Array.isArray(focus) && focus.length === 2 && focus[0] !== focus[1] && focus.every((f) => FOCUS_IDS.includes(f));
  if (!valid) return { ok: false, reason: 'invalid' };
  if (state.stats.carsSold < 1) return { ok: false, reason: 'no_sale' };
  const now = state.brand.focus;
  if (now.length < 2) return { ok: true, first: true, cost: 0 };
  const changed = focus.filter((f) => !now.includes(f)).length;
  if (changed === 0) return { ok: false, reason: 'same' };
  if (changed > 1) return { ok: false, reason: 'one_at_a_time' };
  const last = state.brand.lastFocusSwapWeek;
  if (last !== null && state.week - last < B.focusSwapGapWeeks) return { ok: false, reason: 'too_soon', weeksLeft: B.focusSwapGapWeeks - (state.week - last) };
  if (state.cash < B.focusSwapFee) return { ok: false, reason: 'cash', cost: B.focusSwapFee };
  return { ok: true, first: false, cost: B.focusSwapFee };
}

function setFocus(state, focus) {
  const verdict = focusChange(state, focus);
  if (!verdict.ok) return state;
  if (verdict.first) {
    const s = { ...state, brand: { ...state.brand, focus: [...focus] }, flags: { ...state.flags, brandIdentity: true } };
    return addNews(s, 'good', 'focus_chosen', { a: focus[0], b: focus[1] });
  }
  const s = {
    ...state,
    cash: state.cash - verdict.cost,
    brand: { ...state.brand, focus: [...focus], lastFocusSwapWeek: state.week },
    meters: { ...state.meters, identity: Math.round(state.meters.identity * B.focusSwapIdentityKeep * 100) / 100 },
  };
  return addNews(s, 'info', 'focus_swapped', { a: focus[0], b: focus[1] });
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
    case 'setBrand':
      s = setBrand(state, action.brand);
      if (s === state) return state;
      break;
    case 'setFocus':
      s = setFocus(state, action.focus);
      if (s === state) return state;
      break;
    case 'saveDesign': {
      // Saves a new design (no id) or replaces the saved one with the same id.
      const d = cleanDesign(action.design);
      const named = checkText(d.name, { max: NAME_MAX });
      const exists = d.id !== null && state.designs.some((x) => x.id === d.id);
      if (!exists && state.designs.length >= B.designsMax) return state;
      const others = state.designs.filter((x) => x.id !== d.id);
      const name = named.ok && !others.some((x) => x.name === named.text) ? named.text : freeDesignName(others, named.ok ? named.text : '');
      if (exists) {
        s = { ...state, designs: state.designs.map((x) => (x.id === d.id ? { ...d, name } : x)) };
      } else {
        const id = state.designSeq + 1;
        s = { ...state, designSeq: id, designs: [...state.designs, { ...d, id, name }] };
      }
      break;
    }
    case 'deleteDesign':
      if (!state.designs.some((x) => x.id === action.id)) return state;
      s = { ...state, designs: state.designs.filter((x) => x.id !== action.id), draft: state.draft && state.draft.id === action.id ? { ...state.draft, id: null } : state.draft };
      break;
    case 'setDraft': {
      const d = action.design ? cleanDesign(action.design) : null;
      if (JSON.stringify(d) === JSON.stringify(state.draft)) return state;
      s = { ...state, draft: d };
      break;
    }
    case 'debugSetStat':
      if (!STAT_KEYS.includes(action.key) || !Number.isFinite(action.value)) return state;
      s = { ...state, stats: { ...state.stats, [action.key]: Math.max(0, Math.round(action.value)) } };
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
