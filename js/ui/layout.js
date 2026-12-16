// The responsive layout. The game fills its container at any size or shape, with no bars.
// It picks a wide or a tall arrangement from the shape of the window, sizes everything
// from the short side, and stays inside the safe area the platform reports.
import * as platform from '../platform/platform.js';

const WIDE_RATIO = 1.25;   // width / height at or above this uses the wide arrangement
const BASE_PX = 14;        // text size at the smallest phone
const BASE_AT = 360;       // short side that gets BASE_PX
const GROW = 0.0085;       // extra pixels of text per extra pixel of short side
const MAX_PX = 30;
const LARGE_TEXT = 1.15;
const OWN_MARGIN_PX = 0;   // added on top of the platform's safe area

const listeners = new Set();
let current = { width: 0, height: 0, shape: 'wide', rem: 16, compact: false, narrow: false };

export function initLayout(root, getSettings) {
  const apply = () => {
    const rect = root.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const safe = platform.getSafeArea();
    const width = rect.width - safe.left - safe.right;
    const height = rect.height - safe.top - safe.bottom;
    const short = Math.min(width, height);
    const shape = width >= height * WIDE_RATIO ? 'wide' : 'tall';
    let rem = BASE_PX + Math.max(0, short - BASE_AT) * GROW;
    if (getSettings().textSize === 'large') rem *= LARGE_TEXT;
    rem = Math.round(Math.min(MAX_PX, rem) * 100) / 100;
    document.documentElement.style.fontSize = `${rem}px`;
    for (const side of ['top', 'right', 'bottom', 'left']) {
      root.style.setProperty(`--safe-${side}`, `${safe[side] + OWN_MARGIN_PX}px`);
    }
    const next = {
      width, height, shape, rem,
      compact: shape === 'wide' && height / rem < 30,  // little height: phone on its side
      narrow: shape === 'tall' && width / rem < 30,    // little width: phone upright
      roomy: shape === 'wide' && width / rem >= 62,
      short: shape === 'tall' && height / rem < 40,    // tall arrangement without much height: a square window, or large text
    };
    root.dataset.shape = shape;
    root.dataset.compact = next.compact ? '1' : '0';
    root.dataset.narrow = next.narrow ? '1' : '0';
    root.dataset.roomy = next.roomy ? '1' : '0';
    root.dataset.short = next.short ? '1' : '0';
    const changed = JSON.stringify(next) !== JSON.stringify(current);
    current = next;
    if (changed) for (const fn of listeners) fn(current);
  };
  new ResizeObserver(apply).observe(root);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
  platform.on('resize', apply);
  apply();
  return apply;
}

export const getLayout = () => current;
export function onLayout(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
