// Every reason time is stopped, other than the player's own pause button.
// Time runs only when this set is empty.
const reasons = new Set();
const listeners = new Set();

export function setPauseReason(reason, on) {
  const had = reasons.has(reason);
  if (on) reasons.add(reason); else reasons.delete(reason);
  if (had !== on) for (const fn of listeners) fn();
}

export const isHeld = () => reasons.size > 0;
export const pauseReasons = () => [...reasons];
export function onPauseChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
