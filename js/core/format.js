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

// Car measurements. Values are always stored metric.
export function formatLength(metres, units) {
  return units === 'imperial' ? `${(metres * 3.28084).toFixed(1)} ft` : `${metres.toFixed(2)} m`;
}
export function formatSmallLength(metres, units) {
  return units === 'imperial' ? `${(metres * 39.3701).toFixed(1)} in` : `${Math.round(metres * 1000)} mm`;
}
export function formatPower(kw, units) {
  return units === 'imperial' ? t('designer.hp', { value: Math.round(kw * 1.341) }) : t('designer.kw', { value: Math.round(kw) });
}
export function formatTorque(nm, units) {
  return units === 'imperial' ? t('designer.lbft', { value: Math.round(nm * 0.7376) }) : t('designer.nm', { value: Math.round(nm) });
}

// An electric car's range, in km or miles.
export function formatRange(km, units) {
  return units === 'imperial' ? t('units.miles', { value: Math.round(km * 0.621371) }) : t('units.km', { value: Math.round(km) });
}
