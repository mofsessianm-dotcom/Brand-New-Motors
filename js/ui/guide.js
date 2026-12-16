// The guided first build, in a basic form: the mechanic says what to do next and points at it.
// It follows the saved guide step, so a returning player never sees it again.
import { STRINGS } from '../data/strings.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { button } from './kit.js';

// For each step and screen: the line to say and what to point at.
const STEPS = {
  design: { hub: ['design_hub', '.tile[data-screen="design"]'], design: ['design_screen', '.dz-save'] },
  price: { hub: ['price_hub', '.tile[data-screen="design"]'], design: ['price_design', '.dz-sell'], price: ['price_screen', '.price-go'] },
  sell: { '*': ['sell_any', null] },
  brand: { hub: ['brand_hub', '.tile[data-screen="brand"]'], brand: ['brand_studio', '.studio-tabs .tab:nth-child(4)'] },
};

export function createGuide({ store, getScreen, root }) {
  const text = h('p.guide-text');
  const skip = button({ iconName: 'close', variant: 'ghost', title: STRINGS.guide.skip, onClick: () => store.dispatch({ type: 'skipGuide' }), className: 'guide-skip' });
  const el = h('aside.guide', { hidden: true }, h('span.guide-face', null, icon('parts_shop')), text, skip);
  function render() {
    root.querySelectorAll('.guide-pulse').forEach((e) => e.classList.remove('guide-pulse'));
    const step = STEPS[store.get().guide];
    const entry = step && (step[getScreen()] || step['*']);
    el.hidden = !entry;
    if (!entry) return;
    text.textContent = STRINGS.guide[entry[0]];
    if (entry[1]) requestAnimationFrame(() => { const target = root.querySelector(entry[1]); if (target) target.classList.add('guide-pulse'); });
  }
  return { el, render };
}
