// Turning numbers into text for the player. No DOM.
import { STRINGS, t } from '../data/strings.js';
import { dateOf } from '../sim/state.js';

export function formatNumber(n) {
  const v = Math.round(n);
  const s = String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (v < 0 ? '-' : '') + s;
}

export function formatMoney(n) {
  const v = Math.round(n);
  return (v < 0 ? '-' : '') + STRINGS.currency + formatNumber(Math.abs(v));
}

// Short money for tight spaces: $12.4k, $3.2M
export function formatMoneyShort(n) {
  const v = Math.round(n);
  const a = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (a >= 1e6) return sign + STRINGS.currency + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M';
  if (a >= 1e5) return sign + STRINGS.currency + Math.round(a / 1e3) + 'k';
  return formatMoney(v);
}

export function formatDate(week, short) {
  return t(short ? 'dateShort' : 'dateLong', dateOf(week));
}

// Values are always stored metric. `units` is 'metric' or 'imperial'.
export function formatSpeed(kmh, units) {
  return units === 'imperial'
    ? t('units.mph', { value: Math.round(kmh * 0.621371) })
    : t('units.kmh', { value: Math.round(kmh) });
}

// Litres per 100 km, or miles per US gallon.
export function formatFuelUse(l100, units) {
  return units === 'imperial'
    ? t('units.mpg', { value: Math.round(235.215 / l100) })
    : t('units.l100', { value: (Math.round(l100 * 10) / 10).toFixed(1) });
}

export function formatWeight(kg, units) {
  return units === 'imperial'
    ? t('units.lb', { value: formatNumber(kg * 2.20462) })
    : t('units.kg', { value: formatNumber(kg) });
}
