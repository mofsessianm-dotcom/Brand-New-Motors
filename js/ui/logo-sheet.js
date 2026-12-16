// A test page: twenty random logos at a glance, each in full colour, one colour and chrome.
// Opened from the test tools.
import { STRINGS } from '../data/strings.js';
import { paletteHex } from '../data/palette.js';
import { randomLogo } from '../sim/logo.js';
import { h, clear } from './dom.js';
import { button } from './kit.js';
import { renderLogo } from './logo.js';

export function buildLogoSheet(getBrandName) {
  let page = 0;
  const grid = h('div.scroll.sheet-grid');
  const fill = () => {
    clear(grid);
    for (let i = 1; i <= 20; i += 1) {
      const n = page * 20 + i;
      const [logo, ids] = randomLogo(n * 7919, getBrandName());
      grid.append(h('div.sheet-cell', null,
        h('span.sheet-main', { html: renderLogo(logo, { colours: ids.map(paletteHex) }) }),
        h('span.sheet-pair', null,
          h('span', { html: renderLogo(logo, { mode: 'mono', colour: '#eef2fa' }) }),
          h('span', { html: renderLogo(logo, { mode: 'chrome' }) })),
        h('span.sheet-n', { text: String(n) })));
    }
    grid.scrollTop = 0;
  };
  fill();
  return h('div.screen.gallery', null,
    h('header.screen-head', null, h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.logos.title })),
      button({ label: STRINGS.logos.more, iconName: 'reroll', sound: 'ui_reroll', onClick: () => { page += 1; fill(); } })),
    grid);
}
