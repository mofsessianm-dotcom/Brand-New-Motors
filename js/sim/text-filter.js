// Checks text the player types: brand, model and engine names, slogans, logo text. Pure.
import { REAL_MAKERS } from '../data/makers.js';
import { RUDE_ANYWHERE, RUDE_WHOLE } from '../data/blocklist.js';

const LOOKALIKES = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };
const ALLOWED = /^[A-Za-z0-9 .'&\-]*$/;

export function tidy(text) {
  return String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
}

const plain = (s) => s.toLowerCase().replace(/[013457 8@$!]/g, (c) => (c === ' ' ? ' ' : LOOKALIKES[c]));

// Returns { ok, text, reason }. reason is one of: empty, long, chars, rude, maker.
export function checkText(input, { max, allowEmpty = false }) {
  const text = tidy(input);
  if (!text) return allowEmpty ? { ok: true, text } : { ok: false, text, reason: 'empty' };
  if (text.length > max) return { ok: false, text, reason: 'long' };
  if (!ALLOWED.test(text)) return { ok: false, text, reason: 'chars' };
  const lower = plain(text);
  const words = lower.split(/[^a-z]+/).filter(Boolean);
  const joined = lower.replace(/[^a-z]/g, '');
  if (RUDE_ANYWHERE.some((w) => joined.includes(w)) || RUDE_WHOLE.some((w) => words.includes(w))) return { ok: false, text, reason: 'rude' };
  for (const maker of REAL_MAKERS) {
    if (maker.length >= 5 ? joined.includes(maker) : words.includes(maker) || joined === maker) return { ok: false, text, reason: 'maker' };
  }
  return { ok: true, text };
}
