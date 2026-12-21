// How a championship race plays out on screen: where each car is at every moment, so that the cars
// start on a shuffled grid, swap places along the way, and cross the line in exactly the order the
// simulation decided. A car that broke down slows to a stop at the side of the track. Pure: the same
// race always looks the same (the seed is the race's week). Distances are in car lengths, time in seconds.
import { next } from '../sim/rng.js';

export const RACE_SECONDS = 18;   // from the green light to the winner crossing the line
export const RACE_SPEED = 4;      // car lengths a second
export const RACE_LAPS = 5;       // shown on the lap counter
const GAP = 0.55;                 // car lengths between finishers, more or less
const GRID = 0.7;                 // car lengths between grid slots
const smooth = (x) => { const u = Math.max(0, Math.min(1, x)); return u * u * (3 - 2 * u); };

/**
 * @param order  every team id, first to last (from the race record)
 * @param dnfId  the team that broke down (it is last in `order`), or null
 * @param seed   any integer: the race's week
 * @returns { T, L, speed, laps, cars: [{ id, rank, lane, at(t), out(t), crossAt }], endAt }
 */
export function raceMotion(order, dnfId, seed) {
  let rng = (seed * 2654435761) | 0 || 1;
  let r;
  const T = RACE_SECONDS; const speed = RACE_SPEED; const L = T * speed;
  // A shuffled grid: slot 0 is the front row.
  const slots = order.map((_, i) => i);
  for (let i = slots.length - 1; i > 0; i -= 1) { [r, rng] = next(rng); const j = Math.floor(r * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
  const cars = order.map((id, rank) => {
    let a; let f; let ph; let extra; let stop;
    [a, rng] = next(rng); [f, rng] = next(rng); [ph, rng] = next(rng); [extra, rng] = next(rng); [stop, rng] = next(rng);
    const start = -slots[rank] * GRID;
    const gap = rank * GAP + (rank ? extra * 0.15 : 0);
    const amp = 0.45 + a * 0.5; const freq = 1 + Math.floor(f * 3); const phase = ph * Math.PI * 2;
    const run = (t) => {
      const k = Math.min(1, Math.max(0, t / T));
      return speed * t + start * (1 - smooth(k)) - gap * smooth(k) + amp * Math.sin((2 * Math.PI * freq * t) / T + phase) * Math.sin(Math.PI * k);
    };
    const out = id === dnfId ? T * (0.35 + stop * 0.3) : null;
    const at = (t) => {
      const tt = Math.max(0, t);
      if (out === null || tt <= out) return run(tt);
      // Broken down: it coasts to a stop.
      const v = speed * 0.9; const decay = 1.4;
      return run(out) + (v * (1 - Math.exp(-decay * (tt - out)))) / decay;
    };
    return {
      id, rank, lane: slots[rank], at,
      // How far it has pulled over to the side, 0 to 1.
      out: (t) => (out === null ? 0 : smooth((t - out) / 1.6)),
      crossAt: out === null ? T + gap / speed : Infinity,
    };
  });
  const finishers = cars.filter((c) => Number.isFinite(c.crossAt));
  return { T, L, speed, laps: RACE_LAPS, cars, endAt: Math.max(...finishers.map((c) => c.crossAt)) + 1.4 };
}

// The running order at time t: ids, leader first, a car that is out last.
export function runningOrder(motion, t) {
  return motion.cars.slice().sort((a, b) => (b.out(t) > 0.5 ? -1 : 0) - (a.out(t) > 0.5 ? -1 : 0) || b.at(t) - a.at(t)).map((c) => c.id);
}
