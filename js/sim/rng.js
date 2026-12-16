// Seeded random numbers (mulberry32). Pure: the generator state lives in the game state.
// next(s) returns [value in 0..1, new generator state].
export function next(s) {
  const n = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, n];
}

// Integer from 0 to count - 1.
export function nextInt(s, count) {
  const [v, n] = next(s);
  return [Math.min(count - 1, Math.floor(v * count)), n];
}

export function pick(s, list) {
  const [i, n] = nextInt(s, list.length);
  return [list[i], n];
}

export function seedFrom(value) {
  return (Number(value) | 0) || 1;
}
