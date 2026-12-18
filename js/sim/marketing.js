// Marketing: campaigns made in the Ad Maker. Each lifts Awareness with its target group (and a little
// with everyone), works best when it tells the truth about the car, and backfires when it does not. Pure.
import { BALANCE as B } from '../data/balance.js';
import { RATINGS } from '../data/parts.js';
import { BUYERS, BUYER_GROUPS } from '../data/buyers.js';
import { carStats } from './car.js';
import { statsCtx } from './research.js';

const M = B.marketing;
export const CHANNELS = Object.keys(M.channels);
export const TONES = Object.keys(M.tones);

export const newMarketing = () => ({ campaigns: [], overclaims: [], seq: 0 });

export function validateMarketing(m) {
  if (!m || !Array.isArray(m.campaigns) || !Array.isArray(m.overclaims) || !Number.isInteger(m.seq)) return false;
  return m.campaigns.length <= M.campaignsMax && m.campaigns.every((c) => Number.isInteger(c.id) && CHANNELS.includes(c.channel) && Number.isInteger(c.model)
    && BUYER_GROUPS.includes(c.group) && RATINGS.includes(c.message) && TONES.includes(c.tone) && Number.isInteger(c.weeksLeft) && c.weeksLeft > 0
    && typeof c.region === 'string' && Number.isFinite(c.power))
    && m.overclaims.every((o) => RATINGS.includes(o.rating) && Number.isInteger(o.week));
}

export const channelOpen = (state, channel) => state.level >= M.channels[channel].level;
export const campaignCost = (channel) => M.channels[channel].perWeek * M.channels[channel].weeks;

/**
 * How an ad would land, before it is bought: { honesty: 'strength'|'fair'|'overclaim', liked, power, rating }.
 * power is the Awareness added a week with the target group.
 */
export function adPreview(state, { channel, model, group, message, tone }) {
  const m = state.models.find((x) => x.id === model);
  const rating = m ? carStats(m.design, statsCtx(state)).ratings[message] : 0;
  const honesty = rating >= M.honestAt ? 'strength' : rating < M.overclaimAt ? 'overclaim' : 'fair';
  const buyer = BUYERS.find((b) => b.id === group);
  const liked = !!buyer && buyer.likes.includes(message);
  const T = M.tones[tone] || M.tones.honest;
  const fit = honesty === 'strength' ? M.fitHonest : honesty === 'overclaim' ? M.fitOverclaim : 1;
  const power = Math.round(M.channels[channel].reach * T.reach * fit * (liked ? M.likedBoost : M.unlikedCut) * staffBoost(state) * 100) / 100;
  return { honesty, liked, power, rating };
}

// The Marketing team (when there is one) makes every ad work harder. Filled in by the staff phase.
export function staffBoost(state) {
  return state.staff && state.staff.marketing ? 1 + state.staff.marketing.boost : 1;
}

// Why an ad can or cannot run: { ok, cost, reason }
export function adInfo(state, ad) {
  const { channel, model, group, message, tone } = ad || {};
  if (!CHANNELS.includes(channel)) return { ok: false, reason: 'invalid' };
  const cost = campaignCost(channel);
  if (!channelOpen(state, channel)) return { ok: false, reason: 'locked', cost };
  if (!state.models.some((m) => m.id === model && m.onSale) || !BUYER_GROUPS.includes(group) || !RATINGS.includes(message) || !TONES.includes(tone)) return { ok: false, reason: 'invalid', cost };
  if (state.marketing.campaigns.some((c) => c.channel === channel)) return { ok: false, reason: 'busy', cost };
  if (state.marketing.campaigns.length >= M.campaignsMax) return { ok: false, reason: 'full', cost };
  if (state.cash < cost) return { ok: false, reason: 'cash', cost };
  return { ok: true, cost };
}

export function launchAd(state, ad, addNews) {
  const info = adInfo(state, ad);
  if (!info.ok) return state;
  const p = adPreview(state, ad);
  const id = state.marketing.seq + 1;
  const region = ad.region && state.meters.awareness[ad.region] ? ad.region : 'portside';
  const campaign = { id, channel: ad.channel, model: ad.model, group: ad.group, message: ad.message, tone: ad.tone, region, power: p.power, honesty: p.honesty, weeksLeft: M.channels[ad.channel].weeks };
  const overclaims = p.honesty === 'overclaim' ? [...state.marketing.overclaims, { rating: ad.message, week: state.week }].slice(-12) : state.marketing.overclaims;
  const s = { ...state, cash: state.cash - info.cost, weekSpend: { ...state.weekSpend, marketing: state.weekSpend.marketing + info.cost },
    marketing: { campaigns: [...state.marketing.campaigns, campaign], overclaims, seq: id } };
  return addNews(s, p.honesty === 'overclaim' ? 'info' : 'good', 'ad_launched', { channel: ad.channel, group: ad.group });
}

// One week of every running campaign. Works on the weekly step's own copies of the meters.
export function marketingWeek(state, meters, addNews) {
  const m = state.marketing;
  if (!m.campaigns.length && !m.overclaims.length) return state;
  const awareness = { ...meters.awareness };
  const reputation = { ...meters.reputation };
  let identity = meters.identity;
  const ended = [];
  const campaigns = [];
  for (const c of m.campaigns) {
    const ch = M.channels[c.channel];
    const T = M.tones[c.tone];
    const region = awareness[c.region] ? c.region : 'portside';
    const area = { ...awareness[region] };
    for (const g of Object.keys(area)) area[g] = Math.min(100, Math.round((area[g] + (g === c.group ? c.power : c.power * ch.spill * T.spill * 0.5)) * 100) / 100);
    awareness[region] = area;
    if (ch.reputation && c.honesty !== 'overclaim') reputation[c.group] = Math.min(100, reputation[c.group] + ch.reputation);
    if (ch.identity && c.honesty === 'strength') identity = Math.min(100, identity + ch.identity);
    if (c.honesty === 'overclaim') reputation[c.group] = Math.max(0, Math.round((reputation[c.group] - M.overclaimReputation * T.backfire) * 100) / 100);
    if (c.weeksLeft > 1) campaigns.push({ ...c, weeksLeft: c.weeksLeft - 1 });
    else ended.push(c);
  }
  const overclaims = m.overclaims.filter((o) => state.week - o.week < M.overclaimWeeks);
  let s = { ...state, meters: { ...meters, awareness, reputation, identity: Math.round(identity * 100) / 100 }, marketing: { ...m, campaigns, overclaims } };
  for (const c of ended) s = addNews(s, 'info', 'ad_ended', { channel: c.channel });
  return s;
}

// Claims the press still remembers that this car cannot back up: the ratings it is weak at.
export function brokenClaims(state, design) {
  const st = carStats(design, statsCtx(state));
  const recent = state.marketing.overclaims.filter((o) => state.week - o.week < M.overclaimWeeks).map((o) => o.rating);
  return [...new Set(recent)].filter((r) => st.ratings[r] < M.overclaimAt);
}
