// First drawn version of the icon set: 24x24, 2px rounded strokes, one colour.
// A supplied file at assets/art/icons/<name>.svg replaces the drawing here.
import { getSvg } from '../core/assets.js';

const F = 'fill="currentColor" stroke="none"';
const ICONS = {
  pause: `<rect x="6" y="5" width="4.5" height="14" rx="1.2" ${F}/><rect x="13.5" y="5" width="4.5" height="14" rx="1.2" ${F}/>`,
  play: `<path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.4-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z" ${F}/>`,
  sound_on: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18 6.5a8 8 0 0 1 0 11"/>',
  sound_off: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/><circle cx="12" cy="12" r="6.8"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  garage: '<path d="M3 11l9-6.5 9 6.5v9H3z"/><path d="M7 20v-6h10v6M7 17h10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.4v.2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 0 1 5.2 1c0 1.9-2.6 2.3-2.6 4M12 17.4v.2"/>',
  lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  warning: '<path d="M12 4l9.5 16h-19z"/><path d="M12 10v4.5M12 17.4v.2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  goal: '<path d="M6 21V4"/><path d="M6 5h12l-2.5 3.5L18 12H6"/>',
  cash: '<circle cx="12" cy="12" r="9"/><path d="M14.6 9.3c-.5-.8-1.5-1.2-2.6-1.2-1.5 0-2.6.7-2.6 1.9 0 2.8 5.3 1.2 5.3 4 0 1.2-1.2 1.9-2.7 1.9-1.2 0-2.2-.4-2.7-1.2M12 6.3v1.8M12 15.9v1.8"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  news: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9.5h8M8 13h8M8 16.5h4.5"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
  trophy: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3.4 3.8M16.5 6h3a3 3 0 0 1-3.4 3.8M12 13.5v3.5M8.5 20.5h7M9.5 17h5"/>',
  bug: '<rect x="8" y="8" width="8" height="11" rx="4"/><path d="M9.5 8a2.5 2.5 0 0 1 5 0M4 13h4M16 13h4M5 7.5l3 2.5M19 7.5l-3 2.5M5 19l3-2.5M19 19l-3-2.5"/>',
  edit: '<path d="M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="M14 6.5l3.5 3.5"/>',
  reroll: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.5 8.5v.1M15.5 8.5v.1M12 12v.1M8.5 15.5v.1M15.5 15.5v.1" stroke-width="2.6"/>',
  undo: '<path d="M8 5L4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  redo: '<path d="M16 5l4 4-4 4"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  centre: '<circle cx="12" cy="12" r="3"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>',
  text: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  focus_speed: '<path d="M4.5 16a8 8 0 1 1 15 0"/><path d="M12 14l4-5"/><circle cx="12" cy="14.5" r="1.2"/>',
  focus_safety: '<path d="M12 3l7.5 3v5.5c0 4.7-3 7.8-7.5 9.5-4.5-1.7-7.5-4.8-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  focus_eco: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19c2-5 5-8 9-10"/>',
  focus_luxury: '<path d="M7 5h10l4 5-9 10L3 10z"/><path d="M3 10h18M9.5 5L8 10l4 10 4-10-1.5-5"/>',
  focus_tough: '<path d="M3 19l6-11 3.5 5 2.5-3 6 9z"/>',
  focus_style: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 16v4M16.5 18h4"/>',
  focus_reliability: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  focus_value: '<path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.5" cy="8.5" r="1.3"/>',
  thumb_up: '<path d="M7 11v9H4v-9zM7 11l4-7c1.5 0 2.5 1 2.5 2.5V10h4.5a2 2 0 0 1 2 2.3l-1 6a2 2 0 0 1-2 1.7H7"/>',
  thumb_down: '<path d="M7 13V4H4v9zM7 13l4 7c1.5 0 2.5-1 2.5-2.5V14h4.5a2 2 0 0 0 2-2.3l-1-6a2 2 0 0 0-2-1.7H7"/>',
  brand_studio: '<path d="M12 3l7.5 3v5.5c0 4.7-3 7.8-7.5 9.5-4.5-1.7-7.5-4.8-7.5-9.5V6z"/><path d="M12 8.2l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>',
  car_designer: '<path d="M2.5 15.5v-2.3c0-.7.5-1.3 1.2-1.4l2.3-.3 2.2-3.3c.3-.4.7-.7 1.2-.7h5.2c.5 0 1 .2 1.3.6l2.8 3.4 1.8.3c.6.1 1 .6 1 1.2v2.5"/><circle cx="7.5" cy="16" r="2"/><circle cx="16.5" cy="16" r="2"/><path d="M9.5 16h5M2.5 15.5h3M18.5 15.5h3"/>',
  parts_shop: '<path d="M14.7 5.3a4.2 4.2 0 0 0-5.2 5.2L4 16l2.5 2.5 5.5-5.5a4.2 4.2 0 0 0 5.2-5.2l-2.6 2.6-2.5-.5-.5-2.5z"/>',
  factory: '<path d="M3 20V10.5l5.5 3.5v-3.5L14 14V5h5v15z"/><path d="M7 17h2M12 17h2"/>',
  market: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.5 2.5-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.2c2.8.3 4.5 2.3 4.5 5.8"/>',
  marketing: '<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M18 9.3a3.8 3.8 0 0 1 0 5.4M7.5 14v4.5h2.5V15.5"/>',
  research: '<path d="M9 3.5h6M10 3.5v6L5.2 18a1.6 1.6 0 0 0 1.4 2.5h10.8a1.6 1.6 0 0 0 1.4-2.5L14 9.5v-6M7.8 15h8.4"/>',
  station_body: '<path d="M3 16v-3.5l3-4.5h7.5l4 4.5H21V16"/><path d="M3 16h18M9.5 8v4.5h8"/>',
  station_paint: '<path d="M4 6h9v4H4zM13 8h3M8.5 10v3.5h-2V19h5v-5.5h-1"/><path d="M19 5v.01M21 8v.01M19 11v.01"/>',
  station_powertrain: '<path d="M6 9h9v8H8l-2-2zM9 9V6.5h4V9M7.5 6.5h7M15 11.5h3v4h-3M3.5 11v4M3.5 13H6"/>',
  station_assembly: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M5.6 18.4l2.2-2.2M16.2 7.8l2.2-2.2"/>',
  station_inspection: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M7.8 10.6l1.9 1.9 3.3-3.6"/>',
  worker: '<circle cx="12" cy="8" r="3"/><path d="M8 7h8M9.5 5a2.8 2.8 0 0 1 5 0M5.5 20c0-4 2.6-6.5 6.5-6.5s6.5 2.5 6.5 6.5"/>',
  robot: '<path d="M4 20h7M7.5 20v-4l4-6 5 2M16.5 12l2.5-2M16.5 12l3 1"/><circle cx="7.5" cy="16" r="1.4"/><circle cx="11.5" cy="10" r="1.4"/>',
  test_track: '<path d="M5 21V4"/><path d="M5 4.5h13v8H5"/><path d="M9.3 4.5v8M13.7 4.5v8M5 8.5h13"/>',
  test_brakes: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6"/><path d="M12 4v2.5M12 17.5V20M4 12h2.5M17.5 12H20"/>',
  test_handling: '<path d="M8 20l4-15 4 15"/><path d="M5 20h14M9.4 15h5.2M10.6 10.5h2.8"/>',
  test_endurance: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.8 2M9.5 3h5M12 3v2.5"/>',
  test_rough: '<path d="M2.5 17c1.6 0 1.6-3 3.2-3s1.6 3 3.2 3 1.6-3 3.2-3 1.6 3 3.2 3 1.6-3 3.2-3 1.4 3 3 3"/><path d="M8 5.5l-1.2 3.2M12.6 4.5l-1.2 3.2M17.2 5.5L16 8.7"/>',
  test_crash: '<path d="M19 4v16"/><path d="M19 7l-3 2M19 12l-3 2M19 17l-3 2"/><path d="M3 15.5v-2.2l2.2-.4 1.8-2.6h4.4l2.4 2.9V15.5"/><circle cx="6.3" cy="16" r="1.7"/><circle cx="11.7" cy="16" r="1.7"/>',
  engine_workshop: '<path d="M7 8h8l2 2h2v6h-2l-2 2H8l-2-2H4v-6h3z"/><path d="M9 8V5.5h4V8M10 12h3"/>',
  money: '<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
};

export function hasIcon(name) {
  return name in ICONS || !!getSvg('icons', name);
}

export function iconMarkup(name) {
  const supplied = getSvg('icons', name);
  if (supplied) return supplied;
  const body = ICONS[name] || ICONS.info;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function icon(name, extraClass) {
  const span = document.createElement('span');
  span.className = extraClass ? `icon ${extraClass}` : 'icon';
  span.innerHTML = iconMarkup(name);
  return span;
}
