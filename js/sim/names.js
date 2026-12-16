// Name and slogan generators. Pure: they take and return the random generator state.
import { NAME_STARTS, NAME_ENDS, NAME_SKIP, SLOGAN_STARTS, SLOGAN_ENDS, NAME_MAX, SLOGAN_MAX } from '../data/names.js';
import { pick } from './rng.js';

export function allGeneratedNames() {
  const out = [];
  for (const a of NAME_STARTS) {
    for (const b of NAME_ENDS) {
      const name = a + b;
      if (name.length <= NAME_MAX && !NAME_SKIP.includes(name) && a.toLowerCase() !== b) out.push(name);
    }
  }
  return out;
}

const NAMES = allGeneratedNames();

export function suggestName(rng, avoid) {
  let name; let r = rng;
  for (let i = 0; i < 6; i += 1) {
    [name, r] = pick(r, NAMES);
    if (name !== avoid) break;
  }
  return [name, r];
}

export function suggestSlogan(rng) {
  let a; let b; let r = rng;
  for (let i = 0; i < 6; i += 1) {
    [a, r] = pick(r, SLOGAN_STARTS);
    [b, r] = pick(r, SLOGAN_ENDS);
    if (`${a} ${b}.`.length <= SLOGAN_MAX) break;
  }
  return [`${a} ${b}.`, r];
}
