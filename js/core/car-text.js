// Plain-language explanations of a car's ratings. Pure: no DOM.
import { STRINGS, t } from '../data/strings.js';

// "Steel ladder frame" -> "steel ladder frame", but "4.6 L V8" stays as it is.
const lowerFirst = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

// One plain sentence for one reason a rating is what it is.
export function whySentence(reason, ratingId, bodyId) {
  const W = STRINGS.designer.why;
  let thing;
  if (reason.kind === 'part') {
    const name = reason.name || lowerFirst(STRINGS.parts[reason.id]);
    thing = t(reason.heavy && reason.amount < 0 ? 'designer.why.heavy' : 'designer.why.the', { part: name });
  } else {
    const phrase = W.shape[reason.id];
    thing = Array.isArray(phrase) ? phrase[reason.high ? 1 : 0] : phrase.replace('{body}', lowerFirst(STRINGS.bodies[bodyId]));
  }
  return t(reason.amount > 0 ? 'designer.why.partUp' : 'designer.why.partDown', { thing, rating: STRINGS.ratings[ratingId] });
}

// The top boosts and drags of one rating, ready for a "why" popover.
export function whyList(stats, ratingId, bodyId) {
  const w = stats.why[ratingId];
  const list = [...w.up.map((r) => ({ up: true, text: whySentence(r, ratingId, bodyId) })), ...w.down.map((r) => ({ up: false, text: whySentence(r, ratingId, bodyId) }))];
  return list.length ? list : [{ up: true, text: W_NOTHING() }];
}
const W_NOTHING = () => STRINGS.designer.why.nothing;
