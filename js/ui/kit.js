// The interface kit. Every screen is built from these pieces, and each piece is drawn in CSS
// first, with a supplied art file from assets/art/ui/ replacing the drawing when one exists.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { play } from '../core/audio.js';
import { setPauseReason } from '../core/pause.js';
import { h, add, clear } from './dom.js';
import { icon } from './icons.js';

let overlayRoot = null;
let toastRoot = null;
let dialogSeq = 0;
const openDialogs = new Set();
let openPopover = null;

export function initKit(overlay, toasts) {
  overlayRoot = overlay;
  toastRoot = toasts;
  // Tapping anywhere else closes an open popover.
  document.addEventListener('pointerdown', (e) => {
    if (openPopover && !openPopover.el.contains(e.target) && !openPopover.anchor.contains(e.target)) closePopover();
  }, true);
}

// ---- Buttons ----
// variant: 'primary' | 'secondary' | 'round' | 'ghost'
export function button({ label, iconName, variant = 'secondary', onClick, sound = 'ui_tap', title, ariaLabel, className, locked }) {
  const b = h(`button.btn.btn-${variant}`, { type: 'button', title, 'aria-label': ariaLabel || (label ? null : title), class: className });
  if (iconName) b.append(icon(iconName));
  if (label) b.append(h('span.btn-label', { text: label }));
  if (locked) b.classList.add('is-locked');
  b.addEventListener('click', (e) => {
    if (sound) play(b.classList.contains('is-locked') ? 'ui_denied' : sound);
    if (onClick) onClick(e);
  });
  return b;
}

// ---- Panels ----
export function panel({ title, className, raised } = {}, ...kids) {
  const p = h(`section.panel${raised ? '.panel-raised' : ''}`, { class: className });
  if (title) p.append(h('h2.panel-title', { text: title }));
  return add(p, kids);
}

// ---- Tabs ----
// tabs: [{ id, label, render() -> element }]
export function tabs({ items, initial, onChange, className }) {
  const bar = h('div.tabs-bar', { role: 'tablist' });
  const body = h('div.tabs-body');
  const root = h('div.tabs', { class: className }, bar, body);
  const buttons = new Map();
  let active = null;
  const select = (id, quiet) => {
    if (id === active) return;
    active = id;
    for (const [key, btn] of buttons) {
      btn.classList.toggle('is-active', key === id);
      btn.setAttribute('aria-selected', key === id ? 'true' : 'false');
    }
    const item = items.find((i) => i.id === id);
    clear(body).append(item.render());
    if (!quiet) play('ui_tab');
    if (onChange && !quiet) onChange(id);
  };
  for (const item of items) {
    const b = h('button.tab', { type: 'button', role: 'tab', on: { click: () => select(item.id) } },
      item.iconName ? icon(item.iconName) : null, h('span', { text: item.label }));
    buttons.set(item.id, b);
    bar.append(b);
  }
  select(initial || items[0].id, true);
  root.selectTab = select;
  root.activeTab = () => active;
  return root;
}

// ---- Segmented choice ----
export function segmented({ options, value, onChange, ariaLabel, className }) {
  const root = h('div.segmented', { role: 'group', 'aria-label': ariaLabel, class: className });
  const set = (id) => [...root.children].forEach((c) => c.classList.toggle('is-active', c.dataset.id === id));
  for (const o of options) {
    root.append(h('button.seg', { type: 'button', text: o.label, data: { id: o.id }, on: { click: () => { set(o.id); play('ui_toggle'); onChange(o.id); } } }));
  }
  set(value);
  root.setValue = set;
  return root;
}

// ---- Slider ----
export function slider({ label, value, min = 0, max = 100, step = 1, format = (v) => String(v), onInput, onChange }) {
  const out = h('span.slider-value', { text: format(value) });
  const input = h('input.slider-input', { type: 'range', min, max, step, value, 'aria-label': label });
  let last = Number(value);
  input.addEventListener('input', () => {
    const v = Number(input.value);
    out.textContent = format(v);
    if (Math.abs(v - last) >= (max - min) / 20) { play('ui_slider'); last = v; }
    if (onInput) onInput(v);
  });
  input.addEventListener('change', () => { if (onChange) onChange(Number(input.value)); });
  return h('label.field.slider', null, h('span.field-head', null, h('span.field-label', { text: label }), out), input);
}

// ---- Toggle ----
export function toggle({ label, value, onChange }) {
  const b = h('button.toggle', { type: 'button', role: 'switch', 'aria-checked': value ? 'true' : 'false' }, h('span.toggle-knob'));
  b.addEventListener('click', () => {
    const next = b.getAttribute('aria-checked') !== 'true';
    b.setAttribute('aria-checked', next ? 'true' : 'false');
    play('ui_toggle');
    onChange(next);
  });
  return h('div.field.field-row', null, h('span.field-label', { text: label }), b);
}

// A labelled row holding any control.
export function field(label, control) {
  return h('div.field', null, h('span.field-label', { text: label }), control);
}

// ---- Rating bar: 0 to 100, tap to see why ----
// why: [{ up: true|false, text }]
// extra: optional function returning more content for the popover (such as a breakdown).
export function ratingBar({ label, value, why = [], extra }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const row = h('button.rating', { type: 'button', 'aria-label': `${label} ${v}. ${STRINGS.why.title}` },
    h('span.rating-label', { text: label }),
    h('span.rating-track', null, h('span.rating-fill', { style: { width: `${v}%` } })),
    h('span.rating-value', { text: String(v) }),
    icon('info', 'rating-info'));
  row.addEventListener('click', () => {
    play('ui_open');
    const list = h('ul.why-list');
    for (const item of why) {
      list.append(h(`li.why-item.${item.up ? 'why-up' : 'why-down'}`, null,
        icon(item.up ? 'plus' : 'minus'),
        h('span', null, h('span.sr', { text: `${item.up ? STRINGS.why.up : STRINGS.why.down}: ` }), item.text)));
    }
    popover(row, `${label}: ${v}`, extra ? h('div', null, list, extra()) : list);
  });
  return row;
}

// ---- Stat tile ----
export function statTile({ label, value, iconName }) {
  const val = h('span.stat-value', { text: value });
  const tile = h('div.stat', null, iconName ? icon(iconName) : null, h('span.stat-text', null, h('span.stat-label', { text: label }), val));
  tile.setValue = (text) => { val.textContent = text; };
  return tile;
}

// ---- Toasts ----
// action (optional): { label, onClick } adds a button, and the toast stays a little longer.
export function toast(text, kind = 'info', action = null) {
  if (!toastRoot) return;
  const el = h(`div.toast.toast-${kind}${action ? '.has-action' : ''}`, { role: 'status' }, icon(kind === 'good' ? 'check' : kind === 'warn' ? 'warning' : 'info'), h('span', { text }));
  if (action) el.append(button({ label: action.label, variant: 'primary', className: 'toast-action', onClick: () => { el.remove(); action.onClick(); } }));
  toastRoot.append(el);
  while (toastRoot.children.length > 3) toastRoot.firstChild.remove();
  setTimeout(() => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 250); }, action ? B.toastMs * 2 : B.toastMs);
}

// ---- Dialogs: always closable, and time stops while one is open ----
// solid: a plain dark backdrop instead of the blurred one, for dialogs with moving pictures (blurring
// what is behind them again every frame is slow on many devices).
export function dialog({ title, body, actions = [], onClose, className, wide, solid }) {
  const id = `dialog${dialogSeq += 1}`;
  closePopover();
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    play('ui_close');
    shade.remove();
    openDialogs.delete(api);
    setPauseReason(id, false);
    if (onClose) onClose();
  };
  const closeBtn = button({ iconName: 'close', variant: 'round', title: STRINGS.nav.close, sound: null, onClick: close, className: 'dialog-close' });
  const box = h(`div.panel.panel-raised.dialog${wide ? '.dialog-wide' : ''}`, { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, class: className },
    h('header.dialog-head', null, h('h2.dialog-title', { text: title }), closeBtn),
    h('div.dialog-body', null, body),
    actions.length ? h('footer.dialog-actions', null, actions) : null);
  const shade = h(`div.shade${solid ? '.is-solid' : ''}`, null, box);
  const api = { close, el: box };
  overlayRoot.append(shade);
  openDialogs.add(api);
  setPauseReason(id, true);
  play('ui_open');
  closeBtn.focus({ preventScroll: true });
  return api;
}

export function clearToasts() {
  if (toastRoot) toastRoot.replaceChildren();
}

export function closeAllDialogs() {
  for (const d of [...openDialogs]) d.close();
  closePopover();
}
export const dialogCount = () => openDialogs.size;

// ---- Popovers: small explanations anchored to what was tapped ----
export function popover(anchor, title, content) {
  closePopover();
  const closeBtn = button({ iconName: 'close', variant: 'ghost', title: STRINGS.nav.close, sound: 'ui_close', onClick: closePopover, className: 'popover-close' });
  const el = h('div.popover', { role: 'dialog', 'aria-label': title },
    h('div.popover-head', null, h('strong.popover-title', { text: title }), closeBtn), content);
  overlayRoot.append(el);
  openPopover = { el, anchor };
  const host = overlayRoot.getBoundingClientRect();
  const a = anchor.getBoundingClientRect();
  const p = el.getBoundingClientRect();
  const gap = 8;
  let left = a.left - host.left + a.width / 2 - p.width / 2;
  left = Math.max(gap, Math.min(host.width - p.width - gap, left));
  let top = a.bottom - host.top + gap;
  if (top + p.height > host.height - gap) top = a.top - host.top - p.height - gap;
  top = Math.max(gap, Math.min(host.height - p.height - gap, top));
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
}

export function closePopover() {
  if (!openPopover) return;
  openPopover.el.remove();
  openPopover = null;
}

// ---- Glossary words: tap for a plain explanation ----
export function term(key, labelOverride) {
  const entry = STRINGS.glossary[key];
  if (!entry) return document.createTextNode(labelOverride || key);
  const b = h('button.term', { type: 'button', text: labelOverride || entry.term });
  b.addEventListener('click', () => { play('ui_open'); popover(b, entry.term, h('p.popover-text', { text: entry.text })); });
  return b;
}

// Builds a sentence from a template, swapping {name} for an element: rich('Your {reputation} grows', { reputation: term('reputation') })
export function rich(template, parts) {
  const out = h('span.rich');
  template.split(/(\{\w+\})/).forEach((piece) => {
    const m = piece.match(/^\{(\w+)\}$/);
    out.append(m && parts[m[1]] ? parts[m[1]] : document.createTextNode(m ? t(piece) : piece));
  });
  return out;
}

// Progress bar used by goals and loading-style displays.
export function progress(fraction, className) {
  const f = Math.max(0, Math.min(1, fraction));
  return h('span.progress', { class: className }, h('span.progress-fill', { style: { width: `${Math.round(f * 100)}%` } }));
}

// ---- Coins ----
// A handful of coins fly from one element to another (a sale on the lift to the cash readout), each on a
// little arc, then vanish. Real time, via Web Animations; nothing happens with reduced motion.
export function coinBurst(from, to, count = 5) {
  const app = document.getElementById('app');
  if (!from || !to || !app || app.dataset.motion === 'reduced' || !Element.prototype.animate) return;
  const a = from.getBoundingClientRect(); const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const sx = a.left + a.width / 2; const sy = a.top + a.height * 0.4;
  const ex = b.left + b.width * 0.25; const ey = b.top + b.height / 2;
  for (let i = 0; i < count; i += 1) {
    const coin = document.createElement('span');
    coin.className = 'coin';
    coin.setAttribute('aria-hidden', 'true');
    const jitter = (i - (count - 1) / 2) * 14;
    const midX = (sx + ex) / 2 + jitter * 2; const midY = Math.min(sy, ey) - 50 - (i % 3) * 18;
    coin.style.left = `${sx}px`; coin.style.top = `${sy}px`;
    app.append(coin);
    const run = coin.animate([
      { transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0 },
      { transform: `translate(calc(-50% + ${jitter}px), calc(-50% - 24px)) scale(1)`, opacity: 1, offset: 0.18 },
      { transform: `translate(calc(-50% + ${midX - sx}px), calc(-50% + ${midY - sy}px)) scale(1.05)`, opacity: 1, offset: 0.55 },
      { transform: `translate(calc(-50% + ${ex - sx}px), calc(-50% + ${ey - sy}px)) scale(0.55)`, opacity: 0.2 },
    ], { duration: 950 + i * 60, delay: i * 70, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' });
    run.onfinish = () => coin.remove();
    run.oncancel = () => coin.remove();
  }
}
