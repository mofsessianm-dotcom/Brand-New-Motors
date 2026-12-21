// The guided first factory run and first prototype. When the brand reaches Level 2, the mechanic walks
// the player through setting up a production line and taking a first car through the Test Track, one
// step at a time, like the guided first build at Level 1. Each step ends by itself once the player has
// done it, so a player who goes ahead on their own simply skips steps. Pure: the step follows the state.
import { BALANCE as B } from '../data/balance.js';

export const TOUR_STEPS = ['wait', 'line', 'model', 'run', 'neck', 'proto', 'test', 'launch', 'done'];
// The two halves, for the "2 of 4" on the bar.
export const TOUR_PARTS = { factory: ['line', 'model', 'run', 'neck'], track: ['proto', 'test', 'launch'] };
// Steps the player ends by looking rather than by changing anything: the interface sends `tourNext`.
export const TOUR_LOOK = ['neck'];

export const tourActive = (s) => s.tour !== 'wait' && s.tour !== 'done';
export const tourPart = (step) => (TOUR_PARTS.factory.includes(step) ? 'factory' : TOUR_PARTS.track.includes(step) ? 'track' : null);

// A car that went through the Test Track has a review (cars launched at Level 1 have none).
const launched = (s) => s.pendingReview !== null || s.models.some((m) => m.review !== null);
const stationChanged = (s) => s.factory.lines.some((l) => l.stations.some((st) => st.level > 1 || st.workers > 1 || st.robots));
const testsBooked = (p) => p && (p.done.length > 0 || p.queue.length > 0);

export function nextTour(s) {
  let t = s.tour;
  if (t === 'wait' && s.level >= B.factory.unlockLevel && s.guide === 'done') t = 'line';
  if (t === 'line' && s.factory.lines.length) t = 'model';
  if (t === 'model' && s.factory.lines.some((l) => l.modelId !== null)) t = 'run';
  if (t === 'run' && s.stats.carsBuiltOnLine > 0) t = 'neck';
  if (t === 'neck' && stationChanged(s)) t = 'proto';
  if (t === 'proto' && (s.prototype || launched(s))) t = 'test';
  if (t === 'test' && (launched(s) || testsBooked(s.prototype))) t = 'launch';
  if (t === 'launch' && launched(s)) t = 'done';
  // The prototype was scrapped before it was launched: back to building one.
  if ((t === 'test' || t === 'launch') && !s.prototype) t = 'proto';
  // The factory was sold in a rescue during the factory tour: back to setting up a line.
  if ((t === 'model' || t === 'run' || t === 'neck') && !s.factory.lines.length) t = 'line';
  return t === s.tour ? s : { ...s, tour: t };
}

// A step the player ends by looking (the slowest station): on to the next.
export function tourNext(s, from) {
  if (!TOUR_LOOK.includes(s.tour) || s.tour !== from) return s;
  return { ...s, tour: TOUR_STEPS[TOUR_STEPS.indexOf(s.tour) + 1] };
}

// A save from before the walk-through: a brand still at Level 1 will get it; a brand already at Level 2
// starts it and skips whatever it has done; a brand past Level 2 never sees it.
export const tourForSave = (d) => (d.level >= 3 ? 'done' : nextTour({ ...d, tour: 'wait' }).tour);
