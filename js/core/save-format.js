// How saves are wrapped, versioned and migrated. Pure: no storage and no DOM, so tests can run it.
import { GAME_VERSION, validateState } from '../sim/state.js';
import { newMeters } from '../sim/meters.js';
import { newFactory } from '../sim/factory.js';
import { newMoney } from '../sim/money.js';
import { newSuppliers } from '../sim/suppliers.js';
import { newResearch } from '../sim/research.js';
import { newMarketing } from '../sim/marketing.js';
import { newStaff } from '../sim/staff.js';
import { newRegions } from '../sim/regions.js';
import { newRivals } from '../sim/rivals.js';
import { newOrders } from '../sim/orders.js';
import { newBuildings } from '../sim/buildings.js';
import { newTrophies } from '../sim/trophies.js';
import { tourForSave } from '../sim/tour.js';
import { newMaterials } from '../sim/materials.js';
import { newEvents } from '../sim/events.js';
import { newLevel4 } from '../sim/level4.js';
import { newTargets } from '../sim/targets.js';
import { newLegend } from '../sim/legend.js';
import { makeLayer } from '../sim/logo.js';
import { shapeById } from '../data/logo-parts.js';

export const SAVE_KEYS = { game: 'bnm_game', settings: 'bnm_settings', snapshot: 'bnm_snapshot' };
export const SETTINGS_VERSION = 1;

export const DEFAULT_SETTINGS = {
  sound: 80, music: 60, muted: false, units: 'metric', reducedMotion: false, textSize: 'normal',
  autoHelp: true, helpSeen: [],   // screen help opens once by itself on each screen (session 8)
};

// Each entry upgrades data from that version to the next one. Add one whenever a shape changes.
export const GAME_MIGRATIONS = {
  // Version 1 had a two-part badge and no brand meters. Version 2 has a layered logo and the three meters.
  1: (d) => {
    const badge = (d.brand && d.brand.badge) || { shape: 'shield', emblem: 'bolt' };
    const shape = shapeById(badge.shape);
    const { badge: dropped, ...brand } = d.brand;
    void dropped;
    const { reputation, ...stats } = d.stats || {};
    void reputation;
    return {
      ...d,
      brand: {
        ...brand,
        logo: { layers: [makeLayer('shape', shape.id, { c: 'b1' }), makeLayer('emblem', badge.emblem, { c: 'b2', s: shape.fit, y: shape.dy })] },
        foundedWeek: 0,
        lastFocusSwapWeek: null,
      },
      stats,
      meters: newMeters(),
    };
  },
  // Version 3 adds saved car designs and the design being worked on.
  2: (d) => ({ ...d, designs: [], designSeq: 0, draft: null }),
  // Version 4 adds models on sale, the garage, flyers, the books, the year-end report and the guided start.
  3: (d) => ({
    ...d,
    models: [], modelSeq: 0, garage: { tools: false, helper: false }, flyers: { weeksLeft: 0 },
    ledger: { weeks: [], months: [] }, year: { sold: 0, income: 0, costs: 0, byModel: {} }, weekSpend: { marketing: 0, other: 0 },
    report: null, cashWarned: false,
    guide: d.brand && d.brand.focus && d.brand.focus.length === 2 ? 'done' : d.stats && d.stats.carsSold > 0 ? 'brand' : d.designs && d.designs.length ? 'price' : 'design',
  }),
  // Version 5 adds in-house engines and the brand's tech level.
  4: (d) => ({ ...d, engines: [], engineSeq: 0, tech: 1 }),
  // Version 6 adds the factory, and a place on every model for faults the test track will find.
  5: (d) => ({ ...d, factory: newFactory(), models: (d.models || []).map((m) => ({ hiddenFaults: 0, ...m })) }),
  // Version 7 adds the Test Track: a prototype in testing, and a review on every model launched from it.
  6: (d) => ({ ...d, prototype: null, pendingReview: null, models: (d.models || []).map((m) => ({ review: null, ...m })) }),
  // Version 8 adds the overdraft, rescue deals and investors.
  7: (d) => ({ ...d, money: newMoney() }),
  // (Version 8 saves made before lastStart and explain existed are filled in by readGame below.)
  // Version 9 adds suppliers: spend and contracts.
  8: (d) => ({ ...d, suppliers: newSuppliers() }),
  // Version 10 adds research.
  9: (d) => ({ ...d, research: newResearch() }),
  // Version 11 adds ad campaigns.
  10: (d) => ({ ...d, marketing: newMarketing() }),
  // Version 12 adds staff.
  11: (d) => ({ ...d, staff: newStaff() }),
  // Version 13 adds regions, dealerships and rival brands.
  12: (d) => ({ ...d, regions: { ...newRegions(), sold: { ...newRegions().sold, portside: (d.stats && d.stats.carsSold) || 0 } }, rivals: newRivals(d.seed) }),
  // Version 14 adds the materials market and in-house bodies and chassis.
  13: (d) => ({ ...d, materials: newMaterials() }),
  // Version 15 adds random events and the bank loan.
  14: (d) => ({ ...d, events: { ...newEvents(), next: (d.week || 0) + 16 }, money: { ...d.money, loan: null } }),
  // Version 16 adds Level 4: motorsport, the auto show, awards, rules and recalls.
  15: (d) => ({ ...d, level4: newLevel4() }),
  // Version 17 adds the Legend ceremony and the endless challenges.
  16: (d) => ({ ...d, legend: newLegend() }),
  // Version 18 adds monthly targets.
  17: (d) => ({ ...d, targets: newTargets() }),
  // Version 19 adds special orders and company buildings. A brand already at Level 2 or above
  // gets its first offer a few weeks after loading.
  18: (d) => ({ ...d, orders: newOrders(), buildings: newBuildings() }),
  // Version 20 adds the trophy cabinet; trophies already deserved are given at the next check.
  19: (d) => ({ ...d, trophies: newTrophies() }),
  // Version 21 adds the guided first factory run and first prototype: a brand at Level 2 starts it
  // and skips what it has done already; a brand past Level 2 never sees it.
  20: (d) => ({ ...d, tour: tourForSave(d) }),
};
export const SETTINGS_MIGRATIONS = {};

export function wrap(version, data) {
  return JSON.stringify({ v: version, data });
}

// Returns migrated data, or null when the value is missing, unreadable or from a newer build.
export function unwrap(raw, currentVersion, migrations) {
  if (raw == null || raw === '') return null;
  let env = raw;
  if (typeof raw === 'string') {
    try { env = JSON.parse(raw); } catch { return null; }
  }
  if (!env || typeof env !== 'object' || !Number.isInteger(env.v) || env.data == null) return null;
  if (env.v > currentVersion || env.v < 0) return null;
  let { v, data } = env;
  try {
    while (v < currentVersion) {
      if (typeof migrations[v] !== 'function') return null;
      data = migrations[v](data);
      v += 1;
    }
  } catch { return null; }
  return data;
}

export function readGame(raw) {
  const data = unwrap(raw, GAME_VERSION, GAME_MIGRATIONS);
  if (data && data.money && !('explain' in data.money)) data.money = { lastStart: null, explain: false, ...data.money };
  return data && validateState(data).length === 0 ? data : null;
}

export function readSettings(raw) {
  const data = unwrap(raw, SETTINGS_VERSION, SETTINGS_MIGRATIONS);
  const s = { ...DEFAULT_SETTINGS };
  if (!data || typeof data !== 'object') return s;
  const pct = (v, d) => (Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : d);
  s.sound = pct(data.sound, s.sound);
  s.music = pct(data.music, s.music);
  s.muted = data.muted === true;
  s.units = data.units === 'imperial' ? 'imperial' : 'metric';
  s.reducedMotion = data.reducedMotion === true;
  s.textSize = data.textSize === 'large' ? 'large' : 'normal';
  s.autoHelp = data.autoHelp !== false;
  s.helpSeen = Array.isArray(data.helpSeen) ? data.helpSeen.filter((x) => typeof x === 'string' && /^[a-z]{2,12}$/.test(x)).slice(0, 24) : [];
  return s;
}

export const writeGame = (state) => wrap(GAME_VERSION, state);
export const writeSettings = (settings) => wrap(SETTINGS_VERSION, settings);
